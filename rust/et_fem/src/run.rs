//! A case file (JSON) to a result (JSON): the program's interface.
use crate::fem::{Join, Point, System};
use crate::media::{Gas, Pack, Perf};
use crate::mesh::Mesh;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;

fn num(v: &Value, k: &str) -> Result<f64, String> {
    v[k].as_f64().filter(|x| x.is_finite()).ok_or_else(|| format!("\"{k}\" is missing or not a number"))
}
fn above(v: &Value, k: &str) -> Result<f64, String> {
    num(v, k).and_then(|x| if x > 0.0 { Ok(x) } else { Err(format!("\"{k}\" must be above zero")) })
}
fn pair(v: &Value) -> Result<(String, String), String> {
    match (v[0].as_str(), v[1].as_str()) {
        (Some(a), Some(b)) if a != b => Ok((a.into(), b.into())),
        _ => Err("a joint needs the names of two different volumes".into()),
    }
}

pub fn system(case: &Value, mesh: &Mesh) -> Result<System, String> {
    let gas = Gas { c: above(&case["gas"], "c")?, rho: above(&case["gas"], "rho")? };
    let mut packs = HashMap::new();
    for (n, p) in case["packing"].as_object().into_iter().flatten() {
        let roving = match p["fit"].as_str() {
            Some("roving") => true,
            Some("db") => false,
            _ => return Err(format!("packing \"{n}\": \"fit\" is \"db\" or \"roving\"")),
        };
        packs.insert(n.clone(), Pack { sigma: above(p, "resistivity")?, roving });
    }
    let mut joins = vec![];
    for j in case["open"].as_array().into_iter().flatten() {
        let (a, b) = pair(j)?;
        joins.push(Join::Open(a, b));
    }
    for j in case["perforated"].as_array().into_iter().flatten() {
        let (a, b) = pair(&j["between"])?;
        let open = above(j, "open")?;
        if open >= 1.0 {
            return Err("\"open\" is a fraction below 1".into());
        }
        let or = |k: &str, d: f64| if j[k].is_null() { Ok(d) } else { num(j, k) };
        joins.push(Join::Perforated(a, b, Perf { open, t: above(j, "t")?, dh: above(j, "dh")?, r0: or("r0", 0.006)?, ec: or("ec", 0.75)? }));
    }
    let port = |i: usize| -> Result<(&str, f64), String> {
        let p = &case["ports"][i];
        Ok((p["name"].as_str().ok_or("\"ports\" needs two entries with a \"name\"")?, if p["pipe"].is_null() { 0.0 } else { num(p, "pipe")? }))
    };
    let parts = if case["parts"].is_null() { 1.0 } else { above(case, "parts")? };
    System::new(mesh, gas, &packs, &joins, [port(0)?, port(1)?], parts)
}

fn freqs(v: &Value) -> Result<Vec<f64>, String> {
    let f: Vec<f64> = if let Some(a) = v.as_array() {
        a.iter().map(|x| x.as_f64().ok_or("\"freqs\" holds something that is not a number")).collect::<Result<_, _>>()?
    } else {
        let (a, b, s) = (above(v, "from")?, above(v, "to")?, above(v, "step")?);
        (0..=((b - a) / s + 1e-9).floor().max(-1.0) as i64).map(|i| a + i as f64 * s).collect()
    };
    if f.is_empty() || f.iter().any(|x| !(*x > 0.0)) {
        return Err("\"freqs\" needs at least one frequency, all above zero".into());
    }
    if f.len() > 20_000 {
        return Err("\"freqs\" asks for more than 20,000 frequencies".into());
    }
    Ok(f)
}

/// Solves every frequency on `threads` threads; progress(done, all) after each.
pub fn sweep(sys: &System, f: &[f64], threads: usize, progress: &(dyn Fn(usize, usize) + Sync)) -> Result<Vec<Point>, String> {
    let (next, done) = (AtomicUsize::new(0), AtomicUsize::new(0));
    let out: Mutex<Vec<Option<Point>>> = Mutex::new(vec![None; f.len()]);
    let bad: Mutex<Option<String>> = Mutex::new(None);
    std::thread::scope(|sc| {
        for _ in 0..threads.clamp(1, f.len().max(1)) {
            sc.spawn(|| loop {
                let i = next.fetch_add(1, Ordering::Relaxed);
                if i >= f.len() || bad.lock().unwrap().is_some() {
                    return;
                }
                match sys.solve(f[i]) {
                    Ok(p) => out.lock().unwrap()[i] = Some(p),
                    Err(e) => {
                        bad.lock().unwrap().get_or_insert(e);
                        return;
                    }
                }
                progress(done.fetch_add(1, Ordering::Relaxed) + 1, f.len());
            });
        }
    });
    if let Some(e) = bad.into_inner().unwrap() {
        return Err(e);
    }
    Ok(out.into_inner().unwrap().into_iter().flatten().collect())
}

/// mem: bytes the run may use.
pub fn run(case: &Value, mesh: &Mesh, threads: usize, mem: usize, progress: &(dyn Fn(usize, usize) + Sync)) -> Result<Value, String> {
    let f = freqs(&case["freqs"])?;
    let sys = system(case, mesh)?;
    let need = sys.bytes_per_solve();
    if need > mem {
        return Err(format!("one frequency needs about {:.1} GB and {:.1} GB may be used: make the mesh coarser", need as f64 / 1e9, mem as f64 / 1e9));
    }
    let threads = threads.min(mem / need.max(1)).max(1);
    let fmax = f.iter().copied().fold(0.0, f64::max);
    let mut notes = vec![];
    let epw = sys.elements_per_wave(fmax);
    if epw < 3.0 {
        notes.push(format!("The mesh is coarse for {fmax:.0} Hz: {epw:.1} elements a wavelength at its longest edge, 3 or more wanted. Check the top of the range on a finer mesh."));
    }
    let lim = sys.pipe_limit();
    if fmax > lim {
        notes.push(format!("Above {lim:.0} Hz the pipes carry more than the plane wave, which the ports leave out: not a prediction there."));
    }
    let p = sweep(&sys, &f, threads, progress)?;
    let c = |z: faer::c64| json!([z.re, z.im]);
    Ok(json!({
        "what": "3-D muffler acoustics (et_fem): transfer matrix [p; q]_in = T [p; q]_out, exp(+jwt), SI. No mean flow, rigid lossless walls.",
        "unknowns": sys.unknowns(), "tetrahedra": mesh.tets.len(), "threads": threads,
        "gb_per_frequency": need as f64 / 1e9,
        "longest_edge_m": sys.longest_edge, "elements_per_wave_at_top": epw, "pipe_limit_hz": lim,
        "volumes_m3": mesh.volumes.iter().cloned().zip(sys.volumes().into_iter().map(|v| v * sys.parts)).collect::<HashMap<_, _>>(),
        "parts": sys.parts, "port_areas_m2": sys.ports.each_ref().map(|q| q.area * sys.parts),
        "rigid_between": sys.walls, "notes": notes,
        "worst_residual": p.iter().map(|q| q.residual).fold(0.0, f64::max),
        "gas": case["gas"],
        // rigid and empty: the answer depends on the wavelength alone
        "scales": sys.is_empty(),
        // S: pressure waves at the muffler's ends, [[s11, s12], [s21, s22]], to = row, from = column
        "points": p.iter().map(|q| json!({"f": q.f, "tl": q.tl, "T": q.t.map(c), "S": q.s.map(|r| r.map(c))})).collect::<Vec<_>>(),
    }))
}
