//! Assembly on curved 10-node tetrahedra, the two ports, and the solution as scattering and transfer matrices.
use crate::ldlt::{Factor, Symbolic};
use crate::media::{fibre, perf_z, perf_z_flow, Gas, Grazing, Pack, Perf, J};
use crate::mesh::{Mesh, TET_EDGES};
use faer::c64;
use std::collections::HashMap;

const ONE: c64 = c64::new(1.0, 0.0);
const ZERO: c64 = c64::new(0.0, 0.0);

/// What a surface between two named volumes is. A pair that is not listed is a rigid wall of no thickness.
#[derive(Clone, Debug)]
pub enum Join {
    Open(String, String),
    /// a perforated sheet; when either side is packed the packed form of the sheet's impedance is used
    Perforated(String, String, Perf),
}

/// Gas flowing straight and evenly through named volumes from port 1 to port 2 (the pipe and a straight core); still elsewhere.
#[derive(Clone, Debug)]
pub struct Flow {
    pub volumes: Vec<String>,
    /// direction, from port 1 to port 2
    pub along: [f64; 3],
    pub grazing: Grazing,
}

pub struct Port {
    pub area: f64,
    /// integral of each shape function over the port
    f: Vec<(u32, f64)>,
    /// pipe between the port's plane and the muffler, taken off the result (m)
    pub ext: f64,
    vol: usize,
}

/// One region's stiffness and mass on the shared pattern
struct Region {
    name: String,
    gas: Gas,
    pack: Option<Pack>,
    k: Vec<f64>,
    m: Vec<f64>,
    /// where the gas flows: integrals of dN_i/ds dN_j/ds, and of N_i dN_j/ds - N_j dN_i/ds (s along the flow)
    flow: Option<(Vec<f64>, Vec<f64>)>,
    pub volume: f64,
}

struct Sheet {
    perf: Perf,
    /// the volume whose gas is at the holes: the one without packing
    side: usize,
    pack: Option<Pack>,
    v: Vec<f64>,
    /// gas flowing on one side: the parts of the sheet's integral that go with M / jk and (M / jk)^2
    flow: Option<(Vec<f64>, Vec<f64>)>,
}

pub struct System {
    colptr: Vec<usize>,
    row: Vec<u32>,
    regions: Vec<Region>,
    sheets: Vec<Sheet>,
    /// each port's boundary mass on the pattern
    b: [Vec<f64>; 2],
    pub ports: [Port; 2],
    pub gas: Gas,
    sym: Symbolic,
    pub longest_edge: f64,
    /// the mesh is one of this many equal parts of the muffler, cut on its planes of symmetry (rigid walls, exactly)
    pub parts: f64,
    pub walls: Vec<(String, String)>,
    pub flow: Option<Grazing>,
    /// where entry (j, i) of the pattern stands, for entry (i, j)
    mate: Vec<usize>,
}

#[derive(Clone, Copy, Debug)]
pub struct Point {
    pub f: f64,
    /// scattering of the pressure waves at the muffler's own ends: s[to][from]
    pub s: [[c64; 2]; 2],
    /// [p; q]_in = t [p; q]_out: t11, t12, t21, t22
    pub t: [c64; 4],
    pub tl: f64,
    pub residual: f64,
}

// 14-point rule of degree 5 on the tetrahedron (Walkington), weights summing to 1
const Q3: [(f64, f64); 2] = [(0.310_885_919_263_300_6, 0.112_687_925_718_015_85), (0.092_735_250_310_891_23, 0.073_493_043_116_361_95)];
const Q3E: (f64, f64) = (0.045_503_704_125_649_65, 0.042_546_020_777_081_47);
// 7-point rule of degree 5 on the triangle (Dunavant), weights summing to 1
const Q2: [(f64, f64); 2] = [(0.470_142_064_105_115_1, 0.132_394_152_788_506_18), (0.101_286_507_323_456_34, 0.125_939_180_544_827_15)];

fn tet_points() -> Vec<([f64; 4], f64)> {
    let mut q = vec![];
    for (a, w) in Q3 {
        for i in 0..4 {
            let mut l = [a; 4];
            l[i] = 1.0 - 3.0 * a;
            q.push((l, w));
        }
    }
    let (a, w) = Q3E;
    for i in 0..4 {
        for j in i + 1..4 {
            let mut l = [a; 4];
            l[i] = 0.5 - a;
            l[j] = 0.5 - a;
            q.push((l, w));
        }
    }
    q
}

fn tri_points() -> Vec<([f64; 3], f64)> {
    let mut q = vec![([1.0 / 3.0; 3], 0.225)];
    for (a, w) in Q2 {
        for i in 0..3 {
            let mut l = [a; 3];
            l[i] = 1.0 - 2.0 * a;
            q.push((l, w));
        }
    }
    q
}

/// shape functions of the 10-node tetrahedron and their derivatives by the four barycentric coordinates
fn tet_shape(l: &[f64; 4]) -> ([f64; 10], [[f64; 4]; 10]) {
    let (mut n, mut d) = ([0.0; 10], [[0.0; 4]; 10]);
    for i in 0..4 {
        n[i] = l[i] * (2.0 * l[i] - 1.0);
        d[i][i] = 4.0 * l[i] - 1.0;
    }
    for (e, &(a, b)) in TET_EDGES.iter().enumerate() {
        n[4 + e] = 4.0 * l[a] * l[b];
        d[4 + e][a] = 4.0 * l[b];
        d[4 + e][b] = 4.0 * l[a];
    }
    (n, d)
}

fn tri_shape(l: &[f64; 3]) -> ([f64; 6], [[f64; 3]; 6]) {
    let (mut n, mut d) = ([0.0; 6], [[0.0; 3]; 6]);
    for i in 0..3 {
        n[i] = l[i] * (2.0 * l[i] - 1.0);
        d[i][i] = 4.0 * l[i] - 1.0;
        let (a, b) = (i, (i + 1) % 3);
        n[3 + i] = 4.0 * l[a] * l[b];
        d[3 + i][a] = 4.0 * l[b];
        d[3 + i][b] = 4.0 * l[a];
    }
    (n, d)
}

/// integral of N_i N_j over a curved triangle, and of N_i
fn tri_mass(x: &[[f64; 3]; 6], qp: &[([f64; 3], f64)]) -> ([[f64; 6]; 6], [f64; 6]) {
    let (mut m, mut f) = ([[0.0; 6]; 6], [0.0; 6]);
    for (l, w) in qp {
        let (n, d) = tri_shape(l);
        let (mut u, mut v) = ([0.0; 3], [0.0; 3]);
        for i in 0..6 {
            for c in 0..3 {
                u[c] += x[i][c] * (d[i][1] - d[i][0]);
                v[c] += x[i][c] * (d[i][2] - d[i][0]);
            }
        }
        let cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        let da = 0.5 * (cr[0] * cr[0] + cr[1] * cr[1] + cr[2] * cr[2]).sqrt() * w;
        for i in 0..6 {
            f[i] += n[i] * da;
            for j in 0..6 {
                m[i][j] += n[i] * n[j] * da;
            }
        }
    }
    (m, f)
}

/// over a curved triangle: integrals of N_i dN_j/ds and of dN_i/ds dN_j/ds, s along dir (which lies in the surface)
fn tri_slope(x: &[[f64; 3]; 6], dir: [f64; 3], qp: &[([f64; 3], f64)]) -> ([[f64; 6]; 6], [[f64; 6]; 6]) {
    let dot = |a: &[f64; 3], b: &[f64; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let (mut nd, mut dd) = ([[0.0; 6]; 6], [[0.0; 6]; 6]);
    for (l, w) in qp {
        let (n, d) = tri_shape(l);
        let (mut u, mut v) = ([0.0; 3], [0.0; 3]);
        for i in 0..6 {
            for c in 0..3 {
                u[c] += x[i][c] * (d[i][1] - d[i][0]);
                v[c] += x[i][c] * (d[i][2] - d[i][0]);
            }
        }
        let (uu, uv, vv) = (dot(&u, &u), dot(&u, &v), dot(&v, &v));
        let g = uu * vv - uv * uv;
        let (su, sv) = (dot(&u, &dir), dot(&v, &dir));
        let (cu, cv) = ((vv * su - uv * sv) / g, (uu * sv - uv * su) / g);
        let s: [f64; 6] = std::array::from_fn(|i| cu * (d[i][1] - d[i][0]) + cv * (d[i][2] - d[i][0]));
        let da = 0.5 * g.sqrt() * w;
        for i in 0..6 {
            for j in 0..6 {
                nd[i][j] += n[i] * s[j] * da;
                dd[i][j] += s[i] * s[j] * da;
            }
        }
    }
    (nd, dd)
}

struct Union(Vec<u32>);
impl Union {
    fn find(&mut self, mut a: u32) -> u32 {
        while self.0[a as usize] != a {
            self.0[a as usize] = self.0[self.0[a as usize] as usize];
            a = self.0[a as usize];
        }
        a
    }
    fn join(&mut self, a: u32, b: u32) {
        let (a, b) = (self.find(a), self.find(b));
        self.0[a.max(b) as usize] = a.min(b);
    }
}

impl System {
    /// parts: the mesh is one of this many equal parts (1: the whole muffler). packs: packing by volume name. ports: the two port names, each with the pipe length between its plane and the muffler.
    pub fn new(mesh: &Mesh, gas: Gas, packs: &HashMap<String, Pack>, joins: &[Join], ports: [(&str, f64); 2], parts: f64, flow: Option<&Flow>) -> Result<System, String> {
        let nv = mesh.volumes.len();
        let vol = |n: &str| mesh.volumes.iter().position(|v| v == n).ok_or_else(|| format!("no volume named \"{n}\" in the mesh (it has {})", mesh.volumes.join(", ")));
        for n in packs.keys() {
            vol(n)?;
        }
        let mut kind: HashMap<(usize, usize), Option<Perf>> = HashMap::new();
        for j in joins {
            let (a, b, p) = match j {
                Join::Open(a, b) => (vol(a)?, vol(b)?, None),
                Join::Perforated(a, b, p) => (vol(a)?, vol(b)?, Some(*p)),
            };
            kind.insert((a.min(b), a.max(b)), p);
        }
        let mut moves = vec![false; nv];
        let mut dir = [0.0; 3];
        if let Some(fl) = flow {
            let n = fl.along.iter().map(|c| c * c).sum::<f64>().sqrt();
            if !(n > 0.0) || !(fl.grazing.mach >= 0.0 && fl.grazing.mach < 0.4) {
                return Err("flow needs a direction and a Mach number from 0 to 0.4".into());
            }
            dir = fl.along.map(|c| c / n);
            for v in &fl.volumes {
                moves[vol(v)?] = true;
                if packs.contains_key(v) {
                    return Err(format!("gas cannot flow through the packed volume \"{v}\""));
                }
            }
            for (&(a, b), p) in &kind {
                if p.is_none() && moves[a] != moves[b] {
                    return Err(format!("gas flowing in \"{}\" would spread into \"{}\": only straight-through flow in a pipe and a core of its bore is modelled", mesh.volumes[if moves[a] { a } else { b }], mesh.volumes[if moves[a] { b } else { a }]));
                }
                if p.is_some() && moves[a] && moves[b] {
                    return Err("a perforated sheet with gas flowing on both sides is not modelled".into());
                }
            }
        }
        // every volume has its own copy of a node; the copies are one unknown where the two volumes are open to each other
        let mut slot: HashMap<(usize, u32), u32> = HashMap::new();
        for (t, &v) in mesh.tets.iter().zip(&mesh.vol) {
            for &n in t {
                let k = slot.len() as u32;
                slot.entry((v, n)).or_insert(k);
            }
        }
        let mut un = Union((0..slot.len() as u32).collect());
        let faces = mesh.interfaces();
        let mut touched = std::collections::HashSet::new();
        for (a, b, n) in &faces {
            touched.insert((*a, *b));
            if let Some(None) = kind.get(&(*a, *b)) {
                for q in n {
                    un.join(slot[&(*a, *q)], slot[&(*b, *q)]);
                }
            }
        }
        for (a, b) in kind.keys() {
            if !touched.contains(&(*a, *b)) {
                return Err(format!("volumes \"{}\" and \"{}\" do not touch in the mesh", mesh.volumes[*a], mesh.volumes[*b]));
            }
        }
        let mut num = vec![u32::MAX; slot.len()];
        let mut n = 0u32;
        let mut at = vec![];
        let mut keys: Vec<_> = slot.iter().map(|(&(v, q), &s)| (s, v, q)).collect();
        keys.sort_unstable();
        for &(s, _, q) in &keys {
            let r = un.find(s) as usize;
            if num[r] == u32::MAX {
                num[r] = n;
                n += 1;
                at.push(mesh.x[q as usize]);
            }
        }
        let mut dof = |v: usize, q: u32| num[un.find(slot[&(v, q)]) as usize];
        let nd = n as usize;

        // element unknowns, and the pattern
        let el: Vec<[u32; 10]> = mesh.tets.iter().zip(&mesh.vol).map(|(t, &v)| t.map(|q| dof(v, q))).collect();
        let sheets_el: Vec<((usize, usize), [u32; 12], [[f64; 3]; 6])> = faces
            .iter()
            .filter(|(a, b, _)| matches!(kind.get(&(*a, *b)), Some(Some(_))))
            .map(|&(a, b, q)| {
                let mut d = [0u32; 12];
                for i in 0..6 {
                    d[i] = dof(a, q[i]);
                    d[6 + i] = dof(b, q[i]);
                }
                ((a, b), d, q.map(|i| mesh.x[i as usize]))
            })
            .collect();
        let mut cols: Vec<Vec<u32>> = vec![vec![]; nd];
        for e in &el {
            for &i in e {
                cols[i as usize].extend_from_slice(e);
            }
        }
        for (_, e, _) in &sheets_el {
            for &i in e {
                cols[i as usize].extend_from_slice(e);
            }
        }
        for c in &mut cols {
            c.sort_unstable();
            c.dedup();
        }
        let mut colptr = vec![0usize];
        let mut row = vec![];
        for c in &cols {
            row.extend_from_slice(c);
            colptr.push(row.len());
        }
        let nz = row.len();
        let find = |i: u32, j: u32| -> usize {
            let (a, b) = (colptr[j as usize], colptr[j as usize + 1]);
            a + row[a..b].binary_search(&i).expect("in the pattern")
        };

        let mut regions: Vec<Region> = mesh.volumes.iter().map(|v| Region { name: v.clone(), gas, pack: packs.get(v).copied(), k: vec![0.0; nz], m: vec![0.0; nz], flow: None, volume: 0.0 }).collect();
        for (r, _) in regions.iter_mut().zip(&moves).filter(|q| *q.1) {
            r.flow = Some((vec![0.0; nz], vec![0.0; nz]));
        }
        let mut longest: f64 = 0.0;
        let shapes: Vec<_> = tet_points().iter().map(|(l, w)| (tet_shape(l), *w)).collect();
        for ((t, &v), e) in mesh.tets.iter().zip(&mesh.vol).zip(&el) {
            let x = t.map(|q| mesh.x[q as usize]);
            for (a, b) in TET_EDGES {
                longest = longest.max((0..3).map(|c| (x[a][c] - x[b][c]).powi(2)).sum::<f64>().sqrt());
            }
            let (mut ke, mut me, mut se, mut ce) = ([[0.0; 10]; 10], [[0.0; 10]; 10], [[0.0; 10]; 10], [[0.0; 10]; 10]);
            for ((n, d), w) in &shapes {
                let mut jm = [[0.0; 3]; 3];
                for i in 0..10 {
                    for r in 0..3 {
                        let dr = d[i][r + 1] - d[i][0];
                        for c in 0..3 {
                            jm[r][c] += dr * x[i][c];
                        }
                    }
                }
                let cof = |a: usize, b: usize, c: usize, d: usize| jm[a][c] * jm[b][d] - jm[a][d] * jm[b][c];
                let det = jm[0][0] * cof(1, 2, 1, 2) - jm[0][1] * cof(1, 2, 0, 2) + jm[0][2] * cof(1, 2, 0, 1);
                if det.abs() < 1e-30 {
                    return Err("the mesh holds a flat tetrahedron".into());
                }
                let inv = [
                    [cof(1, 2, 1, 2) / det, -cof(0, 2, 1, 2) / det, cof(0, 1, 1, 2) / det],
                    [-cof(1, 2, 0, 2) / det, cof(0, 2, 0, 2) / det, -cof(0, 1, 0, 2) / det],
                    [cof(1, 2, 0, 1) / det, -cof(0, 2, 0, 1) / det, cof(0, 1, 0, 1) / det],
                ];
                let dv = det.abs() / 6.0 * w;
                let mut g = [[0.0; 3]; 10];
                for i in 0..10 {
                    for (c, gc) in g[i].iter_mut().enumerate() {
                        *gc = (0..3).map(|r| inv[c][r] * (d[i][r + 1] - d[i][0])).sum();
                    }
                }
                regions[v].volume += dv;
                if moves[v] {
                    let gs: [f64; 10] = std::array::from_fn(|i| g[i][0] * dir[0] + g[i][1] * dir[1] + g[i][2] * dir[2]);
                    for i in 0..10 {
                        for j in 0..10 {
                            se[i][j] += gs[i] * gs[j] * dv;
                            ce[i][j] += (n[i] * gs[j] - n[j] * gs[i]) * dv;
                        }
                    }
                }
                for i in 0..10 {
                    for j in 0..10 {
                        ke[i][j] += (g[i][0] * g[j][0] + g[i][1] * g[j][1] + g[i][2] * g[j][2]) * dv;
                        me[i][j] += n[i] * n[j] * dv;
                    }
                }
            }
            let r = &mut regions[v];
            for i in 0..10 {
                for j in 0..10 {
                    let p = find(e[i], e[j]);
                    r.k[p] += ke[i][j];
                    r.m[p] += me[i][j];
                    if let Some((a, b)) = &mut r.flow {
                        a[p] += se[i][j];
                        b[p] += ce[i][j];
                    }
                }
            }
        }

        let tq = tri_points();
        let mut sheets: Vec<((usize, usize), Sheet)> = vec![];
        for (ab, e, x) in &sheets_el {
            let i = match sheets.iter().position(|s| s.0 == *ab) {
                Some(i) => i,
                None => {
                    let perf = kind[ab].expect("a sheet");
                    let f = (moves[ab.0] || moves[ab.1]).then(|| (vec![0.0; nz], vec![0.0; nz]));
                    let side = if regions[ab.0].pack.is_some() || moves[ab.1] { ab.1 } else { ab.0 };
                    sheets.push((*ab, Sheet { perf, side, pack: regions[ab.0].pack.or(regions[ab.1].pack), v: vec![0.0; nz], flow: f }));
                    sheets.len() - 1
                }
            };
            let (m, _) = tri_mass(x, &tq);
            for r in 0..12 {
                for c in 0..12 {
                    let sg = if (r < 6) == (c < 6) { 1.0 } else { -1.0 };
                    sheets[i].1.v[find(e[r], e[c])] += sg * m[r % 6][c % 6];
                }
            }
            if let Some((f1, f2)) = &mut sheets[i].1.flow {
                // The holes' air moves the flowing side by its displacement, and that side's pressure is (1 + (M / jk) d/ds) of the
                // unknown: with E that operator, the sheet adds (E- v1 - v2)(E+ P1 - P2), E- by parts (no displacement at the ends)
                let o = if moves[ab.0] { 0 } else { 6 };
                let (nd, dd) = tri_slope(x, dir, &tq);
                for r in 0..6 {
                    for c in 0..6 {
                        let (rf, cf, rs, cs) = (e[r + o], e[c + o], e[r + 6 - o], e[c + 6 - o]);
                        // v1 E P1: N_r dN_c - dN_r N_c with M/jk, - dN_r dN_c with its square
                        f1[find(rf, cf)] += nd[r][c] - nd[c][r];
                        f2[find(rf, cf)] -= dd[r][c];
                        // - (E- v1) P2 and - v2 (E+ P1)
                        f1[find(rf, cs)] += nd[c][r];
                        f1[find(rs, cf)] -= nd[r][c];
                    }
                }
            }
        }

        // the ports: which volume each triangle bounds, its mass and its integral
        let mut owner: HashMap<[u32; 3], usize> = HashMap::new();
        for (t, &v) in mesh.tets.iter().zip(&mesh.vol) {
            for f in crate::mesh::TET_FACES {
                let mut k = [t[f[0]], t[f[1]], t[f[2]]];
                k.sort_unstable();
                owner.insert(k, v);
            }
        }
        let mut b = [vec![0.0; nz], vec![0.0; nz]];
        let mut made = vec![];
        for ((name, ext), b) in ports.into_iter().zip(&mut b) {
            let mut pv = 0;
            let tris = mesh.ports.get(name).ok_or_else(|| format!("no surface named \"{name}\" in the mesh"))?;
            let mut f: HashMap<u32, f64> = HashMap::new();
            for t in tris {
                let mut k = [t[0], t[1], t[2]];
                k.sort_unstable();
                let v = *owner.get(&k).ok_or_else(|| format!("surface \"{name}\" is not on the mesh's volumes"))?;
                pv = v;
                let e = t.map(|q| dof(v, q));
                let (m, fe) = tri_mass(&t.map(|q| mesh.x[q as usize]), &tq);
                for i in 0..6 {
                    *f.entry(e[i]).or_default() += fe[i];
                    for j in 0..6 {
                        b[find(e[i], e[j])] += m[i][j];
                    }
                }
            }
            let mut f: Vec<_> = f.into_iter().collect();
            f.sort_unstable_by_key(|v| v.0);
            if let Some(fl) = flow {
                let on = tris.iter().all(|t| {
                    let mut k = [t[0], t[1], t[2]];
                    k.sort_unstable();
                    let x = [0, 1, 2].map(|i| mesh.x[t[i] as usize]);
                    let h = |i: usize| (0..3).map(|c| (x[i][c] - x[0][c]) * dir[c]).sum::<f64>().abs();
                    moves[owner[&k]] && h(1).max(h(2)) < 1e-6
                });
                if !on {
                    return Err(format!("the flow does not run square through port \"{name}\" ({} named volumes flow)", fl.volumes.len()));
                }
            }
            made.push(Port { area: f.iter().map(|v| v.1).sum(), f, ext, vol: pv });
        }
        // sound must be able to reach every volume
        let mut reach = vec![false; nv];
        let mut todo = vec![made[0].vol];
        while let Some(v) = todo.pop() {
            if !std::mem::replace(&mut reach[v], true) {
                todo.extend(kind.keys().filter(|k| k.0 == v || k.1 == v).map(|k| if k.0 == v { k.1 } else { k.0 }));
            }
        }
        if let Some(v) = reach.iter().position(|r| !r) {
            return Err(format!("volume \"{}\" is shut off: nothing listed as open or perforated joins it to the first port", mesh.volumes[v]));
        }
        let adj: Vec<Vec<u32>> = cols.iter().enumerate().map(|(i, c)| c.iter().copied().filter(|&r| r as usize != i).collect()).collect();
        let sym = Symbolic::new(&adj, &at);
        let mut walls: Vec<_> = touched.iter().filter(|k| !kind.contains_key(k)).map(|&(a, b)| (mesh.volumes[a].clone(), mesh.volumes[b].clone())).collect();
        walls.sort();
        let mate: Vec<usize> = (0..nd).flat_map(|j| (colptr[j]..colptr[j + 1]).map(move |p| (p, j))).map(|(p, j)| find(j as u32, row[p])).collect();
        debug_assert_eq!(regions.len(), nv);
        let p2 = made.pop().ok_or("no port")?;
        let p1 = made.pop().ok_or("no port")?;
        Ok(System { colptr, row, regions, sheets: sheets.into_iter().map(|s| s.1).collect(), b, ports: [p1, p2], gas, sym, longest_edge: longest, parts, walls, flow: flow.map(|f| f.grazing), mate })
    }

    /// Another gas in one volume (a cooler or hotter stretch), at the same pressure. The volumes not set hold `gas`.
    pub fn set_gas(&mut self, volume: &str, gas: Gas) -> Result<(), String> {
        if self.flow.is_some() {
            return Err("different gases together with flow are not modelled".into());
        }
        let r = self.regions.iter_mut().find(|r| r.name == volume).ok_or_else(|| format!("no volume named \"{volume}\" in the mesh"))?;
        r.gas = gas;
        Ok(())
    }
    /// takes the whole of the volume port i ends in as its straight pipe
    pub fn whole_pipe(&mut self, i: usize) {
        self.ports[i].ext = self.regions[self.ports[i].vol].volume / self.ports[i].area;
    }
    /// rho c of the reference gas over that of a volume's
    fn rc(&self, v: usize) -> f64 {
        let g = self.regions[v].gas;
        self.gas.rho * self.gas.c / (g.rho * g.c)
    }

    pub fn unknowns(&self) -> usize {
        self.sym.n()
    }
    /// no packing, no perforated sheet, no flow
    pub fn is_empty(&self) -> bool {
        self.flow.is_none() && self.sheets.is_empty() && self.regions.iter().all(|r| r.pack.is_none() && r.gas == self.gas)
    }
    pub fn volumes(&self) -> Vec<f64> {
        self.regions.iter().map(|r| r.volume).collect()
    }
    /// memory one frequency needs at its peak (bytes)
    pub fn bytes_per_solve(&self) -> usize {
        (self.sym.peak_entries * if self.flow.is_some() { 2 } else { 1 } + 2 * self.row.len()) * 16
    }
    /// elements along the shortest wave at f (the packing's wave is the shorter one), by the longest edge
    pub fn elements_per_wave(&self, f: f64) -> f64 {
        let c = self.regions.iter().map(|r| r.gas.c / r.pack.map_or(1.0, |p| fibre(&p, f, r.gas).1.re.max(1.0))).fold(f64::MAX, f64::min);
        c / (f * self.longest_edge)
    }
    /// highest frequency at which only the plane wave travels in both pipes (first cross mode of the larger, 1.8412 c / pi d)
    pub fn pipe_limit(&self) -> f64 {
        self.ports.iter().map(|p| 1.841_183_78 * self.regions[p.vol].gas.c / (std::f64::consts::PI * (4.0 * p.area * self.parts / std::f64::consts::PI).sqrt())).fold(f64::MAX, f64::min)
    }

    pub fn matrix(&self, f: f64) -> Vec<c64> {
        let k = 2.0 * std::f64::consts::PI * f / self.gas.c;
        let y = self.ports.each_ref().map(|p| k * self.rc(p.vol));
        let mut a: Vec<c64> = self.b[0].iter().zip(&self.b[1]).map(|(&b, &c)| c64::new(0.0, y[0] * b + y[1] * c)).collect();
        for r in &self.regions {
            let (kc, mc) = match &r.pack {
                None => (ONE, ONE),
                Some(p) => {
                    let (zm, km) = fibre(p, f, r.gas);
                    ((zm * km).inv(), km / zm)
                }
            };
            let (g0, g) = (self.gas, r.gas);
            let (kc, mc) = (kc * (g0.rho / g.rho), mc * (g0.rho * g0.c * g0.c / (g.rho * g.c * g.c)));
            for ((a, &kv), &mv) in a.iter_mut().zip(&r.k).zip(&r.m) {
                *a += kc * kv - mc * (k * k * mv);
            }
            if let (Some((s2, c1)), Some(g)) = (&r.flow, &self.flow) {
                for ((a, &s), &c) in a.iter_mut().zip(s2).zip(c1) {
                    *a += c64::new(-g.mach * g.mach * s, k * g.mach * c);
                }
            }
        }
        for s in &self.sheets {
            let g = self.regions[s.side].gas;
            let (behind, ks) = (s.pack.map(|p| fibre(&p, f, g)), k * self.gas.c / g.c);
            let y = J * k * self.rc(s.side) / match (&s.flow, &self.flow) {
                (Some(_), Some(g)) => perf_z_flow(&s.perf, ks, behind, g),
                _ => perf_z(&s.perf, ks, behind),
            };
            for (a, &v) in a.iter_mut().zip(&s.v) {
                *a += y * v;
            }
            if let (Some((f1, f2)), Some(g)) = (&s.flow, &self.flow) {
                let e = c64::new(0.0, -g.mach / k);
                for ((a, &v), &w) in a.iter_mut().zip(f1).zip(f2) {
                    *a += y * (e * v + e * e * w);
                }
            }
        }
        a
    }
    pub fn pattern(&self) -> (&[usize], &[u32]) {
        (&self.colptr, &self.row)
    }
    /// right-hand side for a unit plane wave coming in at port i
    pub fn load(&self, i: usize, f: f64) -> Vec<c64> {
        let k = 2.0 * std::f64::consts::PI * f / self.gas.c;
        let k = k * self.rc(self.ports[i].vol);
        let mut b = vec![ZERO; self.unknowns()];
        for &(d, v) in &self.ports[i].f {
            b[d as usize] = c64::new(0.0, 2.0 * k * v);
        }
        b
    }
    fn residual(&self, a: &[c64], x: &[c64], b: &[c64]) -> Vec<c64> {
        let mut r = b.to_vec();
        for (j, &xj) in x.iter().enumerate() {
            for p in self.colptr[j]..self.colptr[j + 1] {
                r[self.row[p] as usize] -= a[p] * xj;
            }
        }
        r
    }

    /// The pressure field for a wave in at each port, with the larger relative residual.
    pub fn fields(&self, f: f64) -> Result<([Vec<c64>; 2], f64), String> {
        let a = self.matrix(f);
        let row = |i: usize| -> Vec<c64> { (self.colptr[i]..self.colptr[i + 1]).map(|p| a[self.mate[p]]).collect() };
        let fac = Factor::new(&self.sym, |j| (&self.row[self.colptr[j]..self.colptr[j + 1]], &a[self.colptr[j]..self.colptr[j + 1]]), self.flow.is_some().then_some(&row))?;
        let norm = |v: &[c64]| v.iter().map(|c| c.norm_sqr()).sum::<f64>().sqrt();
        let mut worst: f64 = 0.0;
        let mut out = [vec![], vec![]];
        for (i, o) in out.iter_mut().enumerate() {
            let b = self.load(i, f);
            let nb = norm(&b);
            let mut x = fac.solve(&b);
            let mut r = self.residual(&a, &x, &b);
            for _ in 0..3 {
                if norm(&r) < 1e-12 * nb {
                    break;
                }
                for (x, d) in x.iter_mut().zip(fac.solve(&r)) {
                    *x += d;
                }
                r = self.residual(&a, &x, &b);
            }
            worst = worst.max(norm(&r) / nb);
            *o = x;
        }
        if !(worst < 1e-8) {
            return Err(format!("the solution at {f} Hz did not settle (residual {worst:.1e})"));
        }
        Ok((out, worst))
    }

    pub fn solve(&self, f: f64) -> Result<Point, String> {
        if !(f > 0.0) {
            return Err("a frequency must be above zero".into());
        }
        let ([x1, x2], residual) = self.fields(f)?;
        let mean = |x: &[c64], p: &Port| p.f.iter().fold(ZERO, |s, &(d, v)| s + x[d as usize] * v) / p.area;
        let [p1, p2] = &self.ports;
        let [g1, g2] = [p1, p2].map(|p| self.regions[p.vol].gas);
        // the pipes' lengths in waves of the first one's gas
        let k = 2.0 * std::f64::consts::PI * f / g1.c;
        let (l1, l2) = (p1.ext, p2.ext * g1.c / g2.c);
        // The unknown P is j w rho0 times the velocity potential's negative: the pressure is P over 1 + M in a wave going with the
        // flow and over 1 - M against it, and the waves run k / (1 + M) and k / (1 - M).
        let m = self.flow.map_or(0.0, |g| g.mach);
        let (d, u) = (1.0 / (1.0 + m), 1.0 / (1.0 - m));
        let ph = |x: f64| (J * (k * x)).exp();
        let s = [
            [(mean(&x1, p1) - ONE) * ph(l1 * (d + u)) * (u / d), mean(&x2, p1) * ph((l1 + l2) * u)],
            [mean(&x1, p2) * ph((l1 + l2) * d), (mean(&x2, p2) - ONE) * ph(l2 * (d + u)) * (d / u)],
        ];
        let (z1, z2) = (g1.rho * g1.c / (p1.area * self.parts), g2.rho * g2.c / (p2.area * self.parts));
        let col = |p: f64, q: f64| {
            let (b2, a2) = (c64::new((p + z2 * q) / 2.0, 0.0), c64::new((p - z2 * q) / 2.0, 0.0));
            let a1 = (b2 - s[1][1] * a2) / s[1][0];
            let b1 = s[0][0] * a1 + s[0][1] * a2;
            (a1 + b1, (a1 - b1) / z1)
        };
        // q on the scale of p / z2, so both columns are formed from numbers of the same size
        let ((t11, t21), (t12, t22)) = (col(1.0, 0.0), col(0.0, 1.0 / z2));
        let tl = -10.0 * (s[1][0].norm_sqr() * z1 / z2).log10();
        Ok(Point { f, s, t: [t11, t12 * z2, t21, t22 * z2], tl, residual })
    }
}
