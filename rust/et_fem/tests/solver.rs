//! The solver held to closed solutions, to conservation laws, to another factorization, to tools/muffler/model.js and to a
//! published measurement. The meshes are made by tools/muffler3d/*.geo (tests/data/README.md has the commands).
use et_fem::fem::{Flow, Join, Point, System};
use et_fem::media::{fibre, perf_z, FlowLaw, Gas, Grazing, Pack, Perf};
use et_fem::{c64, exact, mesh::Mesh, run};
use std::collections::HashMap;
use std::f64::consts::PI;

const HOT: Gas = Gas { c: 520.2, rho: 0.5245 };
const ROOM: Gas = Gas { c: 343.7, rho: 1.2 };

fn mesh(n: &str) -> Mesh {
    Mesh::read(&format!("{}/tests/data/{n}.msh", env!("CARGO_MANIFEST_DIR"))).unwrap()
}
fn open(a: &str, b: &str) -> Join {
    Join::Open(a.into(), b.into())
}
fn chamber(n: &str, parts: f64) -> System {
    System::new(&mesh(n), HOT, &HashMap::new(), &[open("chamber", "in"), open("chamber", "out")], [("port1", 0.06), ("port2", 0.06)], parts, None).unwrap()
}
fn can(pack: Option<Pack>, perf: Perf) -> System {
    let packs = pack.map(|p| ("annulus".to_string(), p)).into_iter().collect();
    let j = [open("core", "in"), open("core", "out"), Join::Perforated("annulus".into(), "core".into(), perf)];
    System::new(&mesh("can_c08_quarter"), ROOM, &packs, &j, [("port1", 0.06), ("port2", 0.06)], 4.0, None).unwrap()
}
fn all(s: &System, f: impl Iterator<Item = f64>) -> Vec<Point> {
    let f: Vec<f64> = f.collect();
    run::sweep(s, &f, std::thread::available_parallelism().map_or(2, |n| n.get()), &|_, _| {}).unwrap()
}
fn close(a: c64, re: f64, im: f64, tol: f64) {
    assert!((a - c64::new(re, im)).norm() < tol, "{a} against {re} {im}");
}

/// Stage 1's pass mark: within 0.1 dB of the exact answer from 100 to 3,000 Hz (the first radial mode is at 4,163 Hz).
#[test]
fn chamber_on_axis_is_the_exact_solution() {
    let s = chamber("chamber_quarter", 4.0);
    let mut worst: (f64, f64) = (0.0, 0.0);
    for p in all(&s, (1..=30).map(|i| i as f64 * 100.0)) {
        let e = -20.0 * exact::chamber_axis(0.0508, 0.1524, 0.3, HOT.c, p.f, 14).norm().log10();
        if (p.tl - e).abs() > worst.0 {
            worst = ((p.tl - e).abs(), p.f);
        }
    }
    println!("largest difference {:.3} dB at {} Hz, {} unknowns", worst.0, worst.1, s.unknowns());
    assert!(worst.0 < 0.1, "{worst:?}");
}

#[test]
fn exact_solution_is_the_plane_wave_one_at_low_frequency_and_converged() {
    for f in [50.0, 100.0] {
        let e = -20.0 * exact::chamber_axis(0.0508, 0.1524, 0.3, HOT.c, f, 14).norm().log10();
        assert!((e - exact::chamber_plane(9.0, 0.3, HOT.c, f)).abs() < 0.06, "{e}");
    }
    for f in [900.0, 3000.0] {
        let e = |n| -20.0 * exact::chamber_axis(0.0508, 0.1524, 0.3, HOT.c, f, n).norm().log10();
        assert!((e(14) - e(24)).abs() < 0.01);
    }
    assert!((exact::bessel(0, 2.404_825_557_695_773)).abs() < 1e-13);
    assert!((exact::j1_zero(1) - 3.831_705_970_207_512).abs() < 1e-12);
}

/// No losses: what goes in comes back or goes through, the same both ways, on and above the case's cross mode.
#[test]
fn lossless_chamber_keeps_energy_and_is_reciprocal() {
    let s = chamber("chamber_offset_half", 2.0);
    for p in all(&s, [300.0, 1900.0, 2200.0, 2500.0, 3800.0].into_iter()) {
        let e = p.s[0][0].norm_sqr() + p.s[1][0].norm_sqr();
        // the ports take up what little of the pipe's cross waves is left after 60 mm: 1.4e-5 of the energy
        // at 1,900 Hz, 7e-4 at 3,800 Hz, nearer the pipe's own cross mode
        assert!((e - 1.0).abs() < 1e-3, "{} Hz: energy {e}", p.f);
        // the two ports' meshed areas differ in the fifth figure
        assert!((p.s[0][1] * s.ports[0].area - p.s[1][0] * s.ports[1].area).norm() < 1e-9 * s.ports[0].area);
        let det = p.t[0] * p.t[3] - p.t[1] * p.t[2];
        close(det, 1.0, 0.0, 1e-8);
        assert!(p.residual < 1e-10);
    }
}

/// Offset pipes above the cross mode (2,001 Hz): the plane-wave formula says 13 dB at 2,200 Hz, the chamber passes nearly all.
/// 0.01 dB is from the first trial, a separate Python solver on a finer mesh.
#[test]
fn offset_chamber_leaves_the_plane_wave_answer() {
    let p = chamber("chamber_offset_half", 2.0).solve(2200.0).unwrap();
    assert!(exact::chamber_plane(9.0, 0.3, HOT.c, 2200.0) > 13.0);
    assert!(p.tl < 0.3, "{}", p.tl);
}

/// The transfer matrix against model.js's step (with its end correction, itself an approximation), duct and step at 200 Hz
/// (values from it)
#[test]
fn transfer_matrix_is_the_plane_wave_one_at_low_frequency() {
    let p = chamber("chamber_quarter", 4.0).solve(200.0).unwrap();
    close(p.t[0], 0.567_182_169_603_095_9, 0.0, 0.02);
    close(p.t[1] / 15304.652_063_801_24, 0.0, 1.0, 0.04);
    close(p.t[2] / 4.432_014_420_560_786e-5, 0.0, 1.0, 0.02);
    close(p.t[3], 0.567_182_169_603_095_9, 0.0, 0.02);
}

/// Values printed by tools/muffler/model.js
#[test]
fn packing_and_perforate_are_model_js_s() {
    let w = |f: f64| 2.0 * PI * f / ROOM.c;
    let pf = Perf { open: 0.084, t: 0.0009, dh: 0.00249, r0: 0.006, ec: 0.75 };
    let (zm, km) = fibre(&Pack { sigma: 4896.0, roving: true }, 500.0, ROOM);
    close(zm, 1.464183316647412, -0.3953488207546252, 1e-13);
    close(km, 1.5372361204385587, -0.6589439994657146, 1e-13);
    close(perf_z(&pf, w(500.0), Some((zm, km))), 0.19790712015781292, 0.3384379020507087, 1e-13);
    let (zm, km) = fibre(&Pack { sigma: 30716.0, roving: false }, 1000.0, ROOM);
    close(zm, 1.6582735445951644, -0.9339196449056787, 1e-13);
    close(km, 1.946383682925732, -1.3011606921116305, 1e-13);
    close(perf_z(&pf, w(1000.0), None), 0.07142857142857142, 0.6022941982078607, 1e-13);
}

/// Lee and Selamet 2006 (validation/muffler-cases/C08): packed cans measured to 3 kHz, 8.4 % and 25.7 % open. The plane-wave
/// model is up to 26 dB off on these points; read-off error of the figure 1.5 dB.
#[test]
fn packed_cans_are_the_measured_ones() {
    let runs: [(f64, &[(f64, f64)]); 2] = [
        (0.084, &[(500.0, 22.0), (1000.0, 30.0), (1450.0, 37.5), (2000.0, 27.0), (2500.0, 21.0), (3000.0, 18.0)]),
        (0.257, &[(500.0, 20.0), (1000.0, 27.0), (1900.0, 40.0), (2500.0, 32.0), (3000.0, 27.0)]),
    ];
    for (o, m) in runs {
        let s = can(Some(Pack { sigma: 4896.0, roving: true }), Perf { open: o, t: 0.0009, dh: 0.00249, r0: 0.006, ec: 0.75 });
        for (p, &(f, want)) in all(&s, m.iter().map(|v| v.0)).iter().zip(m) {
            println!("{:.1} % open, {f} Hz: {:.1} dB, measured {want}", o * 100.0, p.tl);
            assert!((p.tl - want).abs() < 3.0, "{f} Hz: {} against {want}", p.tl);
        }
    }
}

/// A sheet that is nearly all hole and has no weight or loss is no sheet
#[test]
fn an_empty_sheet_is_an_opening() {
    let s = can(None, Perf { open: 0.999, t: 1e-9, dh: 1e-9, r0: 1e-9, ec: 0.75 });
    let j = ["core", "in", "out", "annulus"].map(String::from);
    let o = System::new(&mesh("can_c08_quarter"), ROOM, &HashMap::new(), &[open(&j[0], &j[1]), open(&j[0], &j[2]), open(&j[0], &j[3])], [("port1", 0.06), ("port2", 0.06)], 4.0, None).unwrap();
    assert!(o.unknowns() < s.unknowns());
    for f in [400.0, 1500.0] {
        assert!((s.solve(f).unwrap().tl - o.solve(f).unwrap().tl).abs() < 1e-3);
    }
}

/// Our factorization against faer's sparse LU, on the packed can (complex, two gases, a sheet)
#[test]
fn factorization_is_the_library_s() {
    use faer::prelude::*;
    use faer::sparse::{SparseColMat, Triplet};
    let s = can(Some(Pack { sigma: 17378.0, roving: true }), Perf { open: 0.084, t: 0.0009, dh: 0.00249, r0: 0.006, ec: 0.75 });
    let (a, (cp, ri)) = (s.matrix(1300.0), s.pattern());
    let n = s.unknowns();
    let tr: Vec<_> = (0..n).flat_map(|j| (cp[j]..cp[j + 1]).map(move |p| (p, j))).map(|(p, j)| Triplet::new(ri[p] as usize, j, a[p])).collect();
    let m = SparseColMat::<usize, c64>::try_new_from_triplets(n, n, &tr).unwrap();
    let b = s.load(0, 1300.0);
    let x = m.sp_lu().unwrap().solve(faer::Mat::from_fn(n, 1, |i, _| b[i]));
    let ([y, _], _) = s.fields(1300.0).unwrap();
    let (mut d, mut t) = (0.0, 0.0);
    for i in 0..n {
        d += (x[(i, 0)] - y[i]).norm_sqr();
        t += y[i].norm_sqr();
    }
    assert!((d / t).sqrt() < 1e-9, "{}", (d / t).sqrt());
}

#[test]
fn case_file_runs_and_bad_ones_say_why() {
    let m = mesh("chamber_quarter");
    let good = serde_json::json!({"gas": {"c": 520.2, "rho": 0.5245}, "parts": 4, "open": [["chamber", "in"], ["chamber", "out"]],
        "ports": [{"name": "port1", "pipe": 0.06}, {"name": "port2", "pipe": 0.06}], "freqs": {"from": 200, "to": 400, "step": 100}});
    let r = run::run(&good, &m, 2, 1 << 32, &|_, _| {}).unwrap();
    assert_eq!(r["points"].as_array().unwrap().len(), 3);
    assert_eq!(r["points"][2]["f"], 400.0);
    let v = r["volumes_m3"]["chamber"].as_f64().unwrap() / (PI / 4.0 * 0.1524f64.powi(2) * 0.3);
    assert!((v - 1.0).abs() < 1e-3, "{v}");
    let bad = |f: &dyn Fn(&mut serde_json::Value)| {
        let mut c = good.clone();
        f(&mut c);
        run::run(&c, &m, 1, 1 << 32, &|_, _| {}).unwrap_err()
    };
    assert!(bad(&|c| c["open"][0][1] = "inn".into()).contains("no volume named \"inn\""));
    assert!(bad(&|c| c["open"] = serde_json::json!([["in", "out"]])).contains("do not touch"));
    assert!(bad(&|c| c["ports"][0]["name"] = "x".into()).contains("no surface named"));
    assert!(bad(&|c| c["freqs"] = serde_json::json!([0])).contains("above zero"));
    assert!(bad(&|c| c["gas"]["c"] = serde_json::Value::Null).contains("\"c\""));
    assert!(run::run(&good, &m, 1, 1000, &|_, _| {}).unwrap_err().contains("GB"));
}

fn grazing(mach: f64, u_star: f64, law: FlowLaw) -> Flow {
    Flow { volumes: ["in", "core", "out"].map(String::from).to_vec(), along: [0.0, 0.0, 2.0], grazing: Grazing { mach, u_star: u_star / ROOM.c, nu_c: 1.5e-5 / ROOM.c, law } }
}
fn blown(pack: Option<Pack>, perf: Option<Perf>, fl: &Flow) -> System {
    let packs = pack.map(|p| ("annulus".to_string(), p)).into_iter().collect();
    let mut j = vec![open("core", "in"), open("core", "out")];
    j.extend(perf.map(|p| Join::Perforated("core".into(), "annulus".into(), p)));
    System::new(&mesh("can_c08_quarter"), ROOM, &packs, &j, [("port1", 0.06), ("port2", 0.06)], 4.0, Some(fl)).unwrap()
}

/// A pipe with gas flowing in it: nothing comes back, and the waves run at c + U and c - U (Munjal 1987 eq. 2.40)
#[test]
fn flow_in_a_plain_pipe_is_the_convected_wave() {
    for m in [0.05, 0.2] {
        // a sheet with next to no holes is a wall
        let s = blown(None, Some(Perf { open: 1e-9, t: 0.001, dh: 0.003, r0: 0.006, ec: 0.75 }), &grazing(m, 1.0, FlowLaw::RaoMunjal));
        for f in [300.0, 2000.0] {
            let (p, kl) = (s.solve(f).unwrap(), 2.0 * PI * f / ROOM.c * 0.2572);
            let w = |x: f64| c64::new(x.cos(), -x.sin());
            assert!((p.s[1][0] - w(kl / (1.0 + m))).norm() < 2e-3, "{m} {f}: {}", p.s[1][0]);
            assert!((p.s[0][1] - w(kl / (1.0 - m))).norm() < 2e-3, "{m} {f}: {}", p.s[0][1]);
            assert!(p.s[0][0].norm() < 1e-3 && p.s[1][1].norm() < 1e-3);
            // det T of the convected duct: exp(-2 j M k L / (1 - M^2)) (T12 and T21 the same but for the wave impedance)
            close(p.t[0] * p.t[3] - p.t[1] * p.t[2], (2.0 * m * kl / (1.0 - m * m)).cos(), -(2.0 * m * kl / (1.0 - m * m)).sin(), 5e-3);
        }
    }
}

#[test]
fn flow_that_all_but_stops_is_no_flow() {
    let (pk, pf) = (Some(Pack { sigma: 4896.0, roving: true }), Perf { open: 0.084, t: 0.0009, dh: 0.00249, r0: 0.006, ec: 0.75 });
    let (a, b) = (blown(pk, Some(pf), &grazing(1e-9, 1.0, FlowLaw::RaoMunjal)), can(pk, pf));
    for f in [500.0, 2000.0] {
        assert!((a.solve(f).unwrap().tl - b.solve(f).unwrap().tl).abs() < 1e-6);
    }
}

#[test]
fn factorization_with_flow_is_the_library_s() {
    use faer::prelude::*;
    use faer::sparse::{SparseColMat, Triplet};
    let s = blown(Some(Pack { sigma: 17378.0, roving: true }), Some(Perf { open: 0.25, t: 0.0012, dh: 0.003, r0: 0.006, ec: 0.75 }), &grazing(0.15, 2.2, FlowLaw::KirbyCummings));
    let (a, (cp, ri)) = (s.matrix(1300.0), s.pattern());
    let n = s.unknowns();
    let tr: Vec<_> = (0..n).flat_map(|j| (cp[j]..cp[j + 1]).map(move |p| (p, j))).map(|(p, j)| Triplet::new(ri[p] as usize, j, a[p])).collect();
    let b = s.load(0, 1300.0);
    let x = SparseColMat::<usize, c64>::try_new_from_triplets(n, n, &tr).unwrap().sp_lu().unwrap().solve(faer::Mat::from_fn(n, 1, |i, _| b[i]));
    let ([y, _], _) = s.fields(1300.0).unwrap();
    let (d, t) = (0..n).fold((0.0, 0.0), |(d, t), i| (d + (x[(i, 0)] - y[i]).norm_sqr(), t + y[i].norm_sqr()));
    assert!((d / t).sqrt() < 1e-9, "{}", (d / t).sqrt());
}

/// The potential's reciprocity in moving gas (flow turned round, ports exchanged): holds with the sheet moved by its displacement
#[test]
fn flow_turned_round_gives_the_other_direction() {
    let (pk, pf) = (Some(Pack { sigma: 4896.0, roving: true }), Some(Perf { open: 0.25, t: 0.0012, dh: 0.003, r0: 0.006, ec: 0.75 }));
    let f = grazing(0.15, 2.2, FlowLaw::KirbyCummings);
    let s = blown(pk, pf, &f);
    let r = System::new(&mesh("can_c08_quarter"), ROOM, &[("annulus".to_string(), pk.unwrap())].into(), &[open("core", "in"), open("core", "out"), Join::Perforated("core".into(), "annulus".into(), pf.unwrap())],
        [("port2", 0.06), ("port1", 0.06)], 4.0, Some(&Flow { along: [0.0, 0.0, -1.0], ..f.clone() })).unwrap();
    let (a, b) = (s.solve(1000.0).unwrap(), r.solve(1000.0).unwrap());
    assert!((a.tl - b.tl).abs() < 0.02, "the can is the same from either end: {} {}", a.tl, b.tl);
}

#[test]
fn flow_that_cannot_be_modelled_is_refused() {
    let fl = Flow { volumes: vec!["in".into(), "out".into()], ..grazing(0.1, 1.0, FlowLaw::RaoMunjal) };
    let go = |fl: &Flow| System::new(&mesh("chamber_quarter"), HOT, &HashMap::new(), &[open("chamber", "in"), open("chamber", "out")], [("port1", 0.06), ("port2", 0.06)], 4.0, Some(fl)).err().unwrap();
    assert!(go(&fl).contains("would spread into \"chamber\""), "{}", go(&fl));
    let side = Flow { volumes: ["in", "out", "chamber"].map(String::from).to_vec(), along: [1.0, 0.0, 0.0], ..fl };
    assert!(go(&side).contains("square through port"), "{}", go(&side));
}

/// Kirby 2001 silencer A with gas at Mach 0.15 (validation/muffler-cases/C07), read off the figure to 3 dB; without flow in the
/// model the same can reads up to 14 dB over below 1.5 kHz. Kirby gives his method as reliable to 1.5 kHz.
#[test]
fn packed_can_with_gas_flowing_is_the_measured_one() {
    let meas = [(250.0, 5.0), (500.0, 13.0), (750.0, 19.0), (1000.0, 23.0), (1250.0, 27.0), (1500.0, 26.0)];
    let s = System::new(&mesh("can_c07_quarter"), ROOM, &[("annulus".to_string(), Pack { sigma: 30716.0, roving: false })].into(),
        &[open("core", "in"), open("core", "out"), Join::Perforated("core".into(), "annulus".into(), Perf { open: 0.263, t: 0.001, dh: 0.0035, r0: 0.006, ec: 0.75 })],
        [("port1", 0.06), ("port2", 0.06)], 4.0, Some(&grazing(0.15, 2.56, FlowLaw::KirbyCummings))).unwrap();
    for (p, (f, want)) in all(&s, meas.iter().map(|m| m.0)).iter().zip(meas) {
        println!("{f} Hz: {:.1} dB, measured {want}", p.tl);
        assert!((p.tl - want).abs() < 4.0, "{f} Hz: {} against {want}", p.tl);
    }
}

/// Hot gas meeting cold in one pipe: the plane-wave step in rho c (at one pressure, the ratio of the sound speeds)
#[test]
fn a_change_of_gas_is_the_plane_wave_step() {
    let j = [open("core", "in"), open("core", "out"), Join::Perforated("core".into(), "annulus".into(), Perf { open: 1e-9, t: 0.001, dh: 0.003, r0: 0.006, ec: 0.75 })];
    let hot = Gas { c: 560.0, rho: ROOM.rho * (ROOM.c / 560.0f64).powi(2) };
    let mut s = System::new(&mesh("can_c08_quarter"), hot, &HashMap::new(), &j, [("port1", 0.06), ("port2", 0.06)], 4.0, None).unwrap();
    for v in ["core", "out", "annulus"] {
        s.set_gas(v, ROOM).unwrap();
    }
    let (z1, z2) = (hot.rho * hot.c, ROOM.rho * ROOM.c);
    for f in [200.0, 1500.0] {
        let p = s.solve(f).unwrap();
        let kl = 2.0 * PI * f / ROOM.c * 0.2572;
        close(p.s[0][0], (z2 - z1) / (z2 + z1), 0.0, 2e-3);
        let t = 2.0 * z2 / (z1 + z2);
        close(p.s[1][0], t * kl.cos(), -t * kl.sin(), 3e-3);
        assert!((p.s[0][0].norm_sqr() + 10f64.powf(-p.tl / 10.0) - 1.0).abs() < 1e-6);
        close(p.t[0] * p.t[3] - p.t[1] * p.t[2], 1.0, 0.0, 1e-6);
    }
}

fn gmsh() -> Option<String> {
    let g = std::env::var("EXHAUST_TUNER_GMSH").unwrap_or("gmsh".into());
    std::process::Command::new(&g).arg("--version").output().ok().map(|_| g)
}

/// STEP bodies in millimetres, one a volume, meshed here (needs Gmsh; EXHAUST_TUNER_GMSH names it)
#[test]
fn step_bodies_mesh_and_solve() {
    let Some(g) = gmsh() else {
        println!("no Gmsh here; skipped");
        return;
    };
    let dir = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/data/step");
    let case: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(dir.join("oval.json")).unwrap()).unwrap();
    let r = et_fem::step::run(&case, &dir, &g, false, 2, 1 << 32, &|_, _| {}).unwrap();
    // 9.76 x 4.02 x 13.0 in (248 x 102 x 330 mm) flat oval
    let v = r["volumes_m3"]["case"].as_f64().unwrap() / ((0.146 * 0.102 + PI / 4.0 * 0.102f64.powi(2)) * 0.330);
    assert!((v - 1.0).abs() < 1e-3, "{v}");
    let a = r["port_areas_m2"][0].as_f64().unwrap() / (PI / 4.0 * 0.0603f64.powi(2));
    assert!((a - 1.0).abs() < 2e-3, "{a}");
    println!("{}", r["mesh_check"]);
    assert!(r["mesh_check"]["mean_change_db"].as_f64().unwrap() < 0.2);
    let m = (0.146 * 0.102 + PI / 4.0 * 0.102f64.powi(2)) / (PI / 4.0 * 0.0603f64.powi(2));
    let p = &r["points"][0];
    assert!((p["tl"].as_f64().unwrap() - exact::chamber_plane(m, 0.330, 520.2, p["f"].as_f64().unwrap())).abs() < 0.3);

    let bad = |f: &dyn Fn(&mut serde_json::Value)| {
        let mut c = case.clone();
        f(&mut c);
        et_fem::step::run(&c, &dir, &g, true, 1, 1 << 32, &|_, _| {}).unwrap_err()
    };
    assert!(bad(&|c| c["bodies"]["inlet"] = "case.step".into()).contains("overlap"));
    assert!(bad(&|c| c["bodies"]["inlet"] = "none.step".into()).contains("no file"));
    assert!(bad(&|c| c["open"] = serde_json::json!([["case", "inlet"]])).contains("shut off"));
    assert!(bad(&|c| c["ports"][0]["at_mm"] = serde_json::Value::Null).contains("at_mm"));
    assert!(et_fem::step::run(&case, &dir, "/no/such/gmsh", true, 1, 1 << 32, &|_, _| {}).unwrap_err().contains("could not be started"));
}
