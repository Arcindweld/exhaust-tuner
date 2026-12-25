//! From solid bodies to a mesh: one STEP file for each volume of gas or packing, meshed together by Gmsh (run as its own
//! program, GPL). The bodies touch where sound can pass or a wall or sheet stands between them; they never overlap.
use crate::media::{fibre, Gas, Pack};
use crate::mesh::Mesh;
use crate::run;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::process::Command;

struct Scratch(PathBuf);
impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

/// a string as it may stand in a Gmsh script
fn quoted(s: &str) -> Result<String, String> {
    if s.is_empty() || s.contains(['"', '\n', '\r']) {
        return Err(format!("a name or path Gmsh cannot take: {s:?}"));
    }
    Ok(format!("\"{}\"", s.replace('\\', "/")))
}

/// The bodies of a case, name and file, the files beside the case.
fn bodies(case: &Value, dir: &Path) -> Result<Vec<(String, PathBuf)>, String> {
    let b = case["bodies"].as_object().filter(|b| b.len() > 1).ok_or("\"bodies\" needs a STEP file for each volume: {\"inlet\": \"inlet.step\", ...}")?;
    b.iter()
        .map(|(n, f)| {
            let p = dir.join(f.as_str().ok_or_else(|| format!("body \"{n}\" needs a file name"))?);
            if p.is_file() { Ok((n.clone(), p)) } else { Err(format!("body \"{n}\": no file {}", p.display())) }
        })
        .collect()
}

/// Largest element for three and a half elements in the shortest wave
fn size(case: &Value, fmax: f64) -> Result<f64, String> {
    let gas = |g: &Value| Some(Gas { c: g["c"].as_f64()?, rho: g["rho"].as_f64()? });
    let g0 = gas(&case["gas"]).ok_or("\"gas\" needs \"c\" and \"rho\"")?;
    let mut c = case["gas_in"].as_object().into_iter().flatten().filter_map(|(_, g)| gas(g)).map(|g| g.c).fold(g0.c, f64::min);
    let slow = c;
    for (_, p) in case["packing"].as_object().into_iter().flatten() {
        if let Some(sigma) = p["resistivity"].as_f64().filter(|s| *s > 0.0) {
            c = c.min(slow / fibre(&Pack { sigma, roving: p["fit"] == "roving" }, fmax, g0).1.re.max(1.0));
        }
    }
    Ok(c / (3.5 * fmax))
}

pub fn mesh(case: &Value, dir: &Path, gmsh: &str, h: f64, curve: u32) -> Result<Mesh, String> {
    let b = bodies(case, dir)?;
    static N: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
    let tmp = Scratch(std::env::temp_dir().join(format!("exhaust-tuner-fem-{}-{}", std::process::id(), N.fetch_add(1, std::sync::atomic::Ordering::Relaxed))));
    std::fs::create_dir(&tmp.0).map_err(|e| format!("no scratch folder: {e}"))?;
    let mut g = String::from("SetFactory(\"OpenCASCADE\");\nGeometry.OCCTargetUnit = \"M\";\n");
    for (i, (n, p)) in b.iter().enumerate() {
        let p = std::path::absolute(p).map_err(|e| e.to_string())?;
        g += &format!("b{i}() = ShapeFromFile({});\nIf (#b{i}() != 1)\n  Error({}); Exit;\nEndIf\n", quoted(&p.to_string_lossy())?, quoted(&format!("body {n} is not one solid"))?);
    }
    let rest: Vec<String> = (1..b.len()).map(|i| format!("b{i}()")).collect();
    g += &format!("v() = BooleanFragments{{ Volume{{b0()}}; Delete; }}{{ Volume{{{}}}; Delete; }};\nIf (#v() != {})\n  Error(\"the bodies overlap\"); Exit;\nEndIf\n", rest.join(","), b.len());
    for (i, (n, _)) in b.iter().enumerate() {
        g += &format!("Physical Volume({}) = {{b{i}()}};\n", quoted(n)?);
    }
    g += &format!("Mesh.MeshSizeMax = {h};\nMesh.MeshSizeFromCurvature = {curve};\nMesh.ElementOrder = 2;\nMesh.HighOrderOptimize = 1;\nMesh.MshFileVersion = 2.2;\n");
    let (geo, msh) = (tmp.0.join("m.geo"), tmp.0.join("m.msh"));
    std::fs::write(&geo, g).map_err(|e| e.to_string())?;
    let o = Command::new(gmsh).arg("-3").arg(&geo).args(["-v", "2", "-o"]).arg(&msh).stdin(std::process::Stdio::null()).output()
        .map_err(|e| format!("the mesher ({gmsh}) could not be started: {e}"))?;
    let said = format!("{}{}", String::from_utf8_lossy(&o.stdout), String::from_utf8_lossy(&o.stderr));
    if let Some(e) = said.lines().find_map(|l| l.split_once("Error").map(|e| e.1.trim_start_matches([' ', ':']).trim().to_string())) {
        return Err(format!("the mesher: {e}"));
    }
    if !o.status.success() || !msh.is_file() {
        return Err("the mesher stopped without a mesh".into());
    }
    let mut m = Mesh::read(&msh.to_string_lossy())?;
    for i in 0..2 {
        let p = &case["ports"][i];
        let body = p["body"].as_str().ok_or("each of the two \"ports\" needs the \"body\" of its pipe")?;
        let a = p["at_mm"].as_array().filter(|a| a.len() == 3).map(|a| [0, 1, 2].map(|i| a[i].as_f64().unwrap_or(f64::NAN) / 1000.0)).filter(|a| a.iter().all(|c| c.is_finite()));
        let a = a.ok_or("each port needs \"at_mm\", a point on its open end: [x, y, z]")?;
        m.port_at(p["name"].as_str().unwrap_or(body), body, a)?;
    }
    Ok(m)
}

/// Meshes the case's bodies and solves it; then once more on a finer mesh, unless `quick`, to say how far the answer moved.
pub fn run(case: &Value, dir: &Path, gmsh: &str, quick: bool, threads: usize, mem: usize, progress: &(dyn Fn(usize, usize) + Sync)) -> Result<Value, String> {
    let f = run::freqs(&case["freqs"])?;
    let h = size(case, f.iter().copied().fold(0.0, f64::max))?;
    let all = if quick { f.len() } else { 2 * f.len() };
    let coarse = run::run(case, &mesh(case, dir, gmsh, h, 12)?, threads, mem, &|i, _| progress(i, all))?;
    if quick {
        return Ok(coarse);
    }
    let mut fine = run::run(case, &mesh(case, dir, gmsh, 0.7 * h, 18)?, threads, mem, &|i, n| progress(n + i, all))?;
    let tl = |r: &Value| r["points"].as_array().into_iter().flatten().filter_map(|p| Some((p["f"].as_f64()?, p["tl"].as_f64()?))).collect::<Vec<_>>();
    let d: Vec<(f64, f64)> = tl(&coarse).iter().zip(tl(&fine)).map(|(a, b)| (b.0, (a.1 - b.1).abs())).collect();
    let (at, most) = d.iter().copied().fold((0.0, 0.0), |m, v| if v.1 > m.1 { v } else { m });
    let mean = d.iter().map(|v| v.1).sum::<f64>() / d.len() as f64;
    fine["mesh_check"] = json!({"coarser_unknowns": coarse["unknowns"], "mean_change_db": mean, "largest_change_db": most, "at_hz": at});
    if mean > 0.5 {
        if let Some(n) = fine["notes"].as_array_mut() {
            n.push(json!(format!("The answer moved {mean:.1} dB on average between two meshes ({most:.1} dB at {at:.0} Hz): not settled.")));
        }
    }
    Ok(fine)
}
