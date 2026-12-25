//! Second-order tetrahedral meshes in Gmsh's MSH 2.2 text format (gmsh -3 -order 2 -format msh22): 10-node tetrahedra (type
//! 11) carrying a named volume, 6-node triangles (type 9) carrying a port's name.
use std::collections::HashMap;

/// local mid-edge nodes 4..9 of a 10-node tetrahedron, as (corner, corner), in Gmsh's order
pub const TET_EDGES: [(usize, usize); 6] = [(0, 1), (1, 2), (2, 0), (3, 0), (2, 3), (1, 3)];
/// a tetrahedron's four faces as 6 local nodes each: three corners, then the mid-edges 01, 12, 20 of those corners
pub const TET_FACES: [[usize; 6]; 4] = [[0, 1, 2, 4, 5, 6], [0, 1, 3, 4, 9, 7], [1, 2, 3, 5, 8, 9], [0, 2, 3, 6, 8, 7]];

pub struct Mesh {
    pub x: Vec<[f64; 3]>,
    pub tets: Vec<[u32; 10]>,
    /// index into `volumes` for each tetrahedron
    pub vol: Vec<usize>,
    pub volumes: Vec<String>,
    /// the surface triangles of each named port
    pub ports: HashMap<String, Vec<[u32; 6]>>,
}

impl Mesh {
    pub fn read(path: &str) -> Result<Mesh, String> {
        Mesh::parse(&std::fs::read_to_string(path).map_err(|e| format!("{path}: {e}"))?)
    }

    pub fn parse(s: &str) -> Result<Mesh, String> {
        let mut it = s.lines();
        let mut names: HashMap<(u32, u32), String> = HashMap::new();
        let mut id: HashMap<u64, u32> = HashMap::new();
        let mut m = Mesh { x: vec![], tets: vec![], vol: vec![], volumes: vec![], ports: HashMap::new() };
        let mut vi: HashMap<u32, usize> = HashMap::new();
        let count = |l: Option<&str>| -> Result<usize, String> { l.and_then(|v| v.trim().parse().ok()).ok_or_else(|| "mesh file: a section without its count".to_string()) };
        while let Some(l) = it.next() {
            match l.trim() {
                "$MeshFormat" => {
                    let v = it.next().unwrap_or("");
                    if !v.starts_with("2.2 0") {
                        return Err(format!("mesh format \"{v}\": MSH 2.2 text is needed (gmsh -format msh22)"));
                    }
                }
                "$PhysicalNames" => {
                    for _ in 0..count(it.next())? {
                        let l = it.next().unwrap_or("");
                        let mut p = l.splitn(3, ' ');
                        let (d, t, n) = (p.next().and_then(|v| v.parse().ok()), p.next().and_then(|v| v.parse().ok()), p.next());
                        if let (Some(d), Some(t), Some(n)) = (d, t, n) {
                            names.insert((d, t), n.trim().trim_matches('"').to_string());
                        }
                    }
                }
                "$Nodes" => {
                    for _ in 0..count(it.next())? {
                        let v: Vec<f64> = it.next().unwrap_or("").split_whitespace().filter_map(|v| v.parse().ok()).collect();
                        if v.len() != 4 {
                            return Err("mesh file: a node line without four numbers".into());
                        }
                        id.insert(v[0] as u64, m.x.len() as u32);
                        m.x.push([v[1], v[2], v[3]]);
                    }
                }
                "$Elements" => {
                    for _ in 0..count(it.next())? {
                        let v: Vec<u64> = it.next().unwrap_or("").split_whitespace().filter_map(|v| v.parse().ok()).collect();
                        if v.len() < 4 {
                            return Err("mesh file: a short element line".into());
                        }
                        let (ty, nt) = (v[1], v[2] as usize);
                        let (phys, nd) = (v[3] as u32, &v[3 + nt..]);
                        let at = |i: usize| nd.get(i).and_then(|n| id.get(n)).copied().ok_or_else(|| "mesh file: an element names a node that is not there".to_string());
                        match ty {
                            11 => {
                                let mut t = [0u32; 10];
                                for (i, q) in t.iter_mut().enumerate() {
                                    *q = at(i)?;
                                }
                                let n = match vi.get(&phys) {
                                    Some(&n) => n,
                                    None => {
                                        m.volumes.push(names.get(&(3, phys)).cloned().ok_or("mesh file: a tetrahedron outside every named volume")?);
                                        vi.insert(phys, m.volumes.len() - 1);
                                        m.volumes.len() - 1
                                    }
                                };
                                m.tets.push(t);
                                m.vol.push(n);
                            }
                            9 => {
                                let mut t = [0u32; 6];
                                for (i, q) in t.iter_mut().enumerate() {
                                    *q = at(i)?;
                                }
                                let n = names.get(&(2, phys)).cloned().ok_or("mesh file: a triangle outside every named surface")?;
                                m.ports.entry(n).or_default().push(t);
                            }
                            4 | 2 => return Err("the mesh is first order: make it with gmsh -order 2".into()),
                            _ => {}
                        }
                    }
                }
                _ => {}
            }
        }
        if m.tets.is_empty() {
            return Err("the mesh holds no tetrahedra".into());
        }
        Ok(m)
    }

    /// Names as a port the flat outer face of volume `body` nearest to the point `at`: the triangle there and every one joined to
    /// it in the same plane.
    pub fn port_at(&mut self, name: &str, body: &str, at: [f64; 3]) -> Result<(), String> {
        let v = self.volumes.iter().position(|n| n == body).ok_or_else(|| format!("no volume named \"{body}\" in the mesh"))?;
        let mut seen: HashMap<[u32; 3], (u8, usize, [u32; 6])> = HashMap::new();
        for (t, &w) in self.tets.iter().zip(&self.vol) {
            for f in TET_FACES {
                let n = f.map(|i| t[i]);
                let mut k = [n[0], n[1], n[2]];
                k.sort_unstable();
                seen.entry(k).and_modify(|e| e.0 += 1).or_insert((1, w, n));
            }
        }
        let outer: Vec<[u32; 6]> = seen.into_values().filter(|e| e.0 == 1 && e.1 == v).map(|e| e.2).collect();
        let x = |n: u32| self.x[n as usize];
        let sub = |a: [f64; 3], b: [f64; 3]| [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
        let dot = |a: [f64; 3], b: [f64; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        let far = |t: &[u32; 6]| {
            let c = [0, 1, 2].map(|i| (x(t[0])[i] + x(t[1])[i] + x(t[2])[i]) / 3.0);
            dot(sub(c, at), sub(c, at))
        };
        let near = outer.iter().min_by(|a, b| far(a).total_cmp(&far(b))).ok_or_else(|| format!("volume \"{body}\" has no outer face"))?;
        let (u, w) = (sub(x(near[1]), x(near[0])), sub(x(near[2]), x(near[0])));
        let nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        let len = dot(nrm, nrm).sqrt();
        let (o, tol) = (x(near[0]), 1e-4 * dot(u, u).sqrt());
        let flat = |t: &[u32; 6]| t.iter().all(|&n| (dot(sub(x(n), o), nrm) / len).abs() < tol);
        let plane: Vec<&[u32; 6]> = outer.iter().filter(|t| flat(t)).collect();
        // joined to the nearest one through shared nodes
        let mut inside: std::collections::HashSet<u32> = near.iter().copied().collect();
        let mut taken = vec![false; plane.len()];
        loop {
            let mut grew = false;
            for (t, on) in plane.iter().zip(&mut taken) {
                if !*on && t.iter().any(|n| inside.contains(n)) {
                    *on = true;
                    grew = true;
                    inside.extend(t.iter());
                }
            }
            if !grew {
                break;
            }
        }
        let tris: Vec<[u32; 6]> = plane.into_iter().zip(taken).filter(|t| t.1).map(|t| *t.0).collect();
        self.ports.insert(name.to_string(), tris);
        Ok(())
    }

    /// Faces shared by tetrahedra of two different volumes: (volume a, volume b, the 6 nodes), a < b, each once.
    pub fn interfaces(&self) -> Vec<(usize, usize, [u32; 6])> {
        let mut seen: HashMap<[u32; 3], (usize, [u32; 6])> = HashMap::new();
        let mut out = vec![];
        for (t, &v) in self.tets.iter().zip(&self.vol) {
            for f in TET_FACES {
                let n = f.map(|i| t[i]);
                let mut k = [n[0], n[1], n[2]];
                k.sort_unstable();
                match seen.remove(&k) {
                    None => {
                        seen.insert(k, (v, n));
                    }
                    Some((w, _)) if w == v => {}
                    Some((w, m)) => out.push(if w < v { (w, v, m) } else { (v, w, m) }),
                }
            }
        }
        out.sort_unstable();
        out
    }
}
