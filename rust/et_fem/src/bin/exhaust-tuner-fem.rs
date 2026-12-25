//! exhaust-tuner-fem CASE.json [--mesh FILE.msh] [--out FILE.json] [--threads N] [--memory-gb G]
//! or, for a case with "bodies" (a STEP file for each volume): exhaust-tuner-fem CASE.json --gmsh PATH [--quick] ...
//! Progress goes to standard error, one line a frequency: "progress 12 200". Exit code 1 and one line on an error.
use et_fem::{mesh::Mesh, run, step};
use std::path::Path;

fn main() {
    if let Err(e) = go() {
        eprintln!("error: {e}");
        std::process::exit(1);
    }
}

fn go() -> Result<(), String> {
    let mut a = std::env::args().skip(1);
    let (mut case, mut mesh, mut out) = (None, None, None);
    let mut threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(1);
    let mut gb = 4.0f64;
    let (mut gmsh, mut quick) = ("gmsh".to_string(), false);
    while let Some(k) = a.next() {
        let mut val = || a.next().ok_or(format!("{k} needs a value"));
        match k.as_str() {
            "--gmsh" => gmsh = val()?,
            "--quick" => quick = true,
            "--mesh" => mesh = Some(val()?),
            "--out" => out = Some(val()?),
            "--threads" => threads = val()?.parse().ok().filter(|&n| n > 0).ok_or("--threads needs a whole number above zero")?,
            "--memory-gb" => gb = val()?.parse().ok().filter(|&n: &f64| n > 0.0).ok_or("--memory-gb needs a number above zero")?,
            _ if k.starts_with("--") => return Err(format!("unknown option {k}")),
            _ => case = Some(k),
        }
    }
    let path = case.ok_or("usage: exhaust-tuner-fem CASE.json [--mesh FILE.msh] [--out FILE.json] [--threads N] [--memory-gb G]")?;
    let case: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(&path).map_err(|e| format!("{path}: {e}"))?).map_err(|e| format!("{path}: {e}"))?;
    let dir = Path::new(&path).parent().unwrap_or(Path::new("."));
    let (mem, prog) = ((gb * 1e9) as usize, |i, n| eprintln!("progress {i} {n}"));
    let r = if mesh.is_none() && !case["bodies"].is_null() {
        step::run(&case, dir, &gmsh, quick, threads, mem, &prog)?
    } else {
        let mesh = match (mesh, case["mesh"].as_str()) {
            (Some(m), _) => m,
            // a mesh named in the case is beside the case
            (None, Some(m)) => dir.join(m).to_string_lossy().into_owned(),
            _ => return Err("no mesh: name it in the case (\"mesh\") or with --mesh".into()),
        };
        run::run(&case, &Mesh::read(&mesh)?, threads, mem, &prog)?
    };
    let s = serde_json::to_string(&r).map_err(|e| e.to_string())?;
    match out {
        Some(o) => std::fs::write(&o, s).map_err(|e| format!("{o}: {e}")),
        None => {
            println!("{s}");
            Ok(())
        }
    }
}
