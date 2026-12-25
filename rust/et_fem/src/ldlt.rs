//! A x = b for the finite-element matrix: complex, symmetric (not Hermitian), one pattern for every frequency. Multifrontal
//! L D L^T on a nested dissection of the mesh. No pivoting between unknowns: the matrix is symmetric and has the ports' damping,
//! and every solution is checked by its residual (fem.rs) and refined, so a bad factor shows as an error, never as a number.
//! With gas flowing the matrix loses its symmetry but keeps its pattern: the same tree then carries L U.
use faer::linalg::matmul::triangular::{matmul as tri_matmul, BlockStructure};
use faer::{c64, Accum, Mat, Par};

/// Symmetric pattern as adjacency lists (no diagonal), and one point per unknown for the dissection.
pub struct Symbolic {
    n: usize,
    /// perm[new] = old, inv[old] = new
    perm: Vec<u32>,
    inv: Vec<u32>,
    fronts: Vec<Front>,
    pub factor_entries: usize,
    pub peak_entries: usize,
}

struct Front {
    /// pivots are new indices first..first + np
    first: usize,
    np: usize,
    /// the rest of the front's rows, new indices, ascending, all beyond the pivots
    rows: Vec<u32>,
    children: Vec<usize>,
}

const LEAF: usize = 48;

impl Symbolic {
    pub fn new(adj: &[Vec<u32>], at: &[[f64; 3]]) -> Symbolic {
        let n = adj.len();
        let mut s = Symbolic { n, perm: Vec::with_capacity(n), inv: vec![0; n], fronts: vec![], factor_entries: 0, peak_entries: 0 };
        let mut side = vec![0u8; n];
        let mut tree: Vec<(usize, usize, Vec<usize>)> = vec![];
        s.dissect(adj, at, (0..n as u32).collect(), &mut side, &mut tree);
        for (new, &old) in s.perm.iter().enumerate() {
            s.inv[old as usize] = new as u32;
        }
        // a front's rows: what its pivots touch beyond themselves, and what its children pass up
        let mut mark = vec![u32::MAX; n];
        for (i, (first, np, children)) in tree.into_iter().enumerate() {
            let end = (first + np) as u32;
            let mut rows = vec![];
            let mut put = |r: u32, rows: &mut Vec<u32>| {
                if r >= end && mark[r as usize] != i as u32 {
                    mark[r as usize] = i as u32;
                    rows.push(r);
                }
            };
            for p in first..first + np {
                for &a in &adj[s.perm[p] as usize] {
                    put(s.inv[a as usize], &mut rows);
                }
            }
            for &c in &children {
                let f: &Front = &s.fronts[c];
                for &r in &f.rows {
                    put(r, &mut rows);
                }
            }
            rows.sort_unstable();
            s.fronts.push(Front { first, np, rows, children });
        }
        // storage: factors kept, and the contribution blocks alive at once in this order
        let (mut live, mut kept, mut peak) = (0usize, 0usize, 0usize);
        for f in &s.fronts {
            let (m, b) = (f.np + f.rows.len(), f.rows.len());
            peak = peak.max(kept + live + m * m);
            live -= f.children.iter().map(|&c| s.fronts[c].rows.len().pow(2)).sum::<usize>();
            kept += m * f.np;
            live += b * b;
        }
        s.factor_entries = kept;
        s.peak_entries = peak;
        s
    }

    /// Splits a set across its longest extent; the separator is ordered after both halves. Returns the subtree's top front.
    fn dissect(&mut self, adj: &[Vec<u32>], at: &[[f64; 3]], mut set: Vec<u32>, side: &mut [u8], tree: &mut Vec<(usize, usize, Vec<usize>)>) -> Option<usize> {
        if set.is_empty() {
            return None;
        }
        let leaf = |me: &mut Symbolic, set: &[u32], tree: &mut Vec<_>, ch: Vec<usize>| {
            tree.push((me.perm.len(), set.len(), ch));
            me.perm.extend_from_slice(set);
            Some(tree.len() - 1)
        };
        if set.len() <= LEAF {
            return leaf(self, &set, tree, vec![]);
        }
        let (mut lo, mut hi) = ([f64::MAX; 3], [f64::MIN; 3]);
        for &u in &set {
            for d in 0..3 {
                lo[d] = lo[d].min(at[u as usize][d]);
                hi[d] = hi[d].max(at[u as usize][d]);
            }
        }
        let d = (0..3).max_by(|&a, &b| (hi[a] - lo[a]).total_cmp(&(hi[b] - lo[b]))).unwrap_or(0);
        let mid = set.len() / 2;
        set.select_nth_unstable_by(mid, |&a, &b| at[a as usize][d].total_cmp(&at[b as usize][d]).then(a.cmp(&b)));
        let b = set.split_off(mid);
        for &u in &b {
            side[u as usize] = 1;
        }
        let (sep, a): (Vec<u32>, Vec<u32>) = set.iter().partition(|&&u| adj[u as usize].iter().any(|&v| side[v as usize] == 1));
        for &u in &b {
            side[u as usize] = 0;
        }
        let ch: Vec<usize> = [self.dissect(adj, at, a, side, tree), self.dissect(adj, at, b, side, tree)].into_iter().flatten().collect();
        if sep.is_empty() {
            // two parts that do not touch: join them under an empty front
            return leaf(self, &[], tree, ch);
        }
        leaf(self, &sep, tree, ch)
    }

    pub fn n(&self) -> usize {
        self.n
    }
}

pub struct Factor<'a> {
    s: &'a Symbolic,
    /// per front, (np + rows) x np: unit lower L below the diagonal, D (or U's diagonal) on it
    l: Vec<Mat<c64>>,
    /// with flow, per front: U's rows laid as columns, (np + rows) x np, the part right of the diagonal
    u: Option<Vec<Mat<c64>>>,
}

impl<'a> Factor<'a> {
    /// col(j): the rows and values of old column j, both triangles. row(i): old row i's values in the order of col(i)'s rows
    /// (the pattern is symmetric), given only for a matrix that is not symmetric.
    pub fn new<'b>(s: &'a Symbolic, col: impl Fn(usize) -> (&'b [u32], &'b [c64]), row: Option<&dyn Fn(usize) -> Vec<c64>>) -> Result<Factor<'a>, String> {
        let mut us = row.map(|_| Vec::with_capacity(s.fronts.len()));
        let zero = c64::new(0.0, 0.0);
        let mut l = Vec::with_capacity(s.fronts.len());
        let mut up: Vec<Option<Mat<c64>>> = Vec::with_capacity(s.fronts.len());
        let mut loc = vec![0u32; s.n];
        for f in &s.fronts {
            let m = f.np + f.rows.len();
            let end = f.first + f.np;
            for (i, &r) in f.rows.iter().enumerate() {
                loc[r as usize] = (f.np + i) as u32;
            }
            let local = |r: u32| if (r as usize) < end { r as usize - f.first } else { loc[r as usize] as usize };
            let mut a = Mat::<c64>::zeros(m, m);
            for p in 0..f.np {
                let (ri, v) = col(s.perm[f.first + p] as usize);
                for (&r, &v) in ri.iter().zip(v) {
                    let r = s.inv[r as usize];
                    if r as usize >= f.first + p {
                        a[(local(r), p)] += v;
                    }
                }
                if let Some(row) = row {
                    for (&r, v) in ri.iter().zip(row(s.perm[f.first + p] as usize)) {
                        let r = s.inv[r as usize];
                        if r as usize > f.first + p {
                            a[(p, local(r))] += v;
                        }
                    }
                }
            }
            for &c in &f.children {
                let Some(u) = up[c].take() else { continue };
                let at: Vec<usize> = s.fronts[c].rows.iter().map(|&r| local(r)).collect();
                for j in 0..at.len() {
                    let (cj, src) = (at[j], u.col(j));
                    let mut dst = a.col_mut(cj);
                    for i in if row.is_some() { 0 } else { j }..at.len() {
                        dst[at[i]] += src[i];
                    }
                }
            }
            if row.is_some() {
                partial_lu(&mut a, f.np)?;
            } else {
                partial(&mut a, f.np)?;
            }
            if let Some(us) = &mut us {
                us.push(Mat::<c64>::from_fn(m, f.np, |i, j| if i > j { a[(j, i)] } else { zero }));
            }
            let b = f.rows.len();
            let mut k = Mat::<c64>::zeros(m, f.np);
            k.copy_from(a.as_ref().subcols(0, f.np));
            l.push(k);
            up.push(if b > 0 {
                let mut u = Mat::<c64>::from_fn(b, b, |_, _| zero);
                u.copy_from(a.as_ref().submatrix(f.np, f.np, b, b));
                Some(u)
            } else {
                None
            });
        }
        Ok(Factor { s, l, u: us })
    }

    pub fn solve(&self, b: &[c64]) -> Vec<c64> {
        let s = self.s;
        let mut x: Vec<c64> = s.perm.iter().map(|&o| b[o as usize]).collect();
        for (f, l) in s.fronts.iter().zip(&self.l) {
            for p in 0..f.np {
                let (xp, c) = (x[f.first + p], l.col(p));
                for i in p + 1..f.np {
                    x[f.first + i] -= c[i] * xp;
                }
                for (i, &r) in f.rows.iter().enumerate() {
                    x[r as usize] -= c[f.np + i] * xp;
                }
            }
        }
        for (n, (f, l)) in s.fronts.iter().zip(&self.l).enumerate().rev() {
            for p in (0..f.np).rev() {
                let c = self.u.as_ref().map_or(l, |u| &u[n]).col(p);
                // L D L^T divides by D before the transposed sweep, L U after it
                let lu = self.u.is_some();
                let mut v = if lu { x[f.first + p] } else { x[f.first + p] / l[(p, p)] };
                for i in p + 1..f.np {
                    v -= c[i] * x[f.first + i];
                }
                for (i, &r) in f.rows.iter().enumerate() {
                    v -= c[f.np + i] * x[r as usize];
                }
                x[f.first + p] = if lu { v / l[(p, p)] } else { v };
            }
        }
        let mut out = vec![c64::new(0.0, 0.0); s.n];
        for (v, &o) in x.iter().zip(&s.perm) {
            out[o as usize] = *v;
        }
        out
    }
}

/// L D L^T of the first np columns of the lower triangle of a, and the Schur complement left in the rest (lower triangle)
fn partial(a: &mut Mat<c64>, np: usize) -> Result<(), String> {
    const NB: usize = 32;
    let m = a.nrows();
    let mut k = 0;
    while k < np {
        let e = (k + NB).min(np);
        for j in k..e {
            let d = a[(j, j)];
            if !(d.re.is_finite() && d.im.is_finite()) || d.norm_sqr() == 0.0 {
                return Err("the matrix could not be factorized (a zero pivot)".into());
            }
            let inv = d.inv();
            // columns j+1..e of this block take the update with the unscaled column, then the column is scaled
            for q in j + 1..e {
                let w = a[(q, j)] * inv;
                let (l, mut r) = a.as_mut().split_at_col_mut(q);
                let (cj, mut cq) = (l.as_ref().col(j), r.as_mut().col_mut(0));
                for i in q..m {
                    cq[i] -= cj[i] * w;
                }
            }
            let mut cj = a.col_mut(j);
            for i in j + 1..m {
                cj[i] *= inv;
            }
        }
        if e < m {
            let r = m - e;
            let panel = a.as_ref().submatrix(e, k, r, e - k).to_owned();
            let ld = Mat::<c64>::from_fn(e - k, r, |i, j| panel[(j, i)] * a[(k + i, k + i)]);
            tri_matmul(
                a.as_mut().submatrix_mut(e, e, r, r),
                BlockStructure::TriangularLower,
                Accum::Add,
                panel.as_ref(),
                BlockStructure::Rectangular,
                ld.as_ref(),
                BlockStructure::Rectangular,
                c64::new(-1.0, 0.0),
                Par::Seq,
            );
        }
        k = e;
    }
    Ok(())
}

/// L U of the first np columns and rows of a (unit L), and the Schur complement left in the rest
fn partial_lu(a: &mut Mat<c64>, np: usize) -> Result<(), String> {
    const NB: usize = 32;
    let m = a.nrows();
    let mut k = 0;
    while k < np {
        let e = (k + NB).min(np);
        for j in k..e {
            let d = a[(j, j)];
            if !(d.re.is_finite() && d.im.is_finite()) || d.norm_sqr() == 0.0 {
                return Err("the matrix could not be factorized (a zero pivot)".into());
            }
            let inv = d.inv();
            let mut cj = a.col_mut(j);
            for i in j + 1..m {
                cj[i] *= inv;
            }
            // this block's columns take the whole update; the rows right of the block theirs just below
            for q in j + 1..e {
                let w = a[(j, q)];
                let (l, mut r) = a.as_mut().split_at_col_mut(q);
                let (cj, mut cq) = (l.as_ref().col(j), r.as_mut().col_mut(0));
                for i in j + 1..m {
                    cq[i] -= cj[i] * w;
                }
            }
        }
        if e < m {
            for q in e..m {
                for j in k..e {
                    let w = a[(j, q)];
                    for i in j + 1..e {
                        let l = a[(i, j)];
                        a[(i, q)] -= l * w;
                    }
                }
            }
            let r = m - e;
            let low = a.as_ref().submatrix(e, k, r, e - k).to_owned();
            let up = a.as_ref().submatrix(k, e, e - k, r).to_owned();
            faer::linalg::matmul::matmul(a.as_mut().submatrix_mut(e, e, r, r), Accum::Add, low.as_ref(), up.as_ref(), c64::new(-1.0, 0.0), Par::Seq);
        }
        k = e;
    }
    Ok(())
}
