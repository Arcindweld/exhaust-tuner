//! Closed solutions the solver is held to: a round chamber with both pipes on its axis, by matching the cylinder's modes at
//! the two steps (the method of Selamet and Radavich, J. Sound Vib. 201(4), 1997), and the plane-wave formulas.
use faer::prelude::*;
use faer::{c64, Mat};
use std::f64::consts::PI;

/// Bessel J_n by its integral (the trapezoid rule converges geometrically on a periodic integrand)
pub fn bessel(n: i32, x: f64) -> f64 {
    let m = 40 + x.abs() as usize * 2;
    (0..m)
        .map(|i| {
            let t = PI * (i as f64 + 0.5) / m as f64;
            (n as f64 * t - x * t.sin()).cos()
        })
        .sum::<f64>()
        / m as f64
}

/// the i-th zero of J1 (i = 0: zero itself, the plane wave)
pub fn j1_zero(i: usize) -> f64 {
    if i == 0 {
        return 0.0;
    }
    let b = (i as f64 + 0.25) * PI;
    let mut x = b - 3.0 / (8.0 * b);
    for _ in 0..20 {
        let d = bessel(1, x) / (bessel(0, x) - bessel(1, x) / x);
        x -= d;
        if d.abs() < 1e-14 {
            break;
        }
    }
    x
}

/// Pressure transmitted by a chamber (bore, length) between equal pipes on its axis, unit wave in; both ends anechoic.
pub fn chamber_axis(pipe: f64, bore: f64, len: f64, c: f64, f: f64, modes: usize) -> c64 {
    let (r, rr, k) = (pipe / 2.0, bore / 2.0, 2.0 * PI * f / c);
    let (n, m) = (modes, (modes as f64 * bore / pipe) as usize);
    let an: Vec<f64> = (0..n).map(|i| j1_zero(i) / r).collect();
    let am: Vec<f64> = (0..m).map(|i| j1_zero(i) / rr).collect();
    // integral over the pipe of J0(an x) J0(am x) x dx (Lommel), and each mode's own norm
    let cross = |i: usize, j: usize| {
        let (a, b) = (an[i], am[j]);
        if (a - b).abs() < 1e-9 * (a + b + 1e-9) {
            return r * r / 2.0 * (bessel(0, a * r).powi(2) + bessel(1, a * r).powi(2));
        }
        // J1(a r) = 0 for the pipe's modes
        r * (-b * bessel(0, a * r) * bessel(1, b * r)) / (a * a - b * b)
    };
    let x = Mat::<f64>::from_fn(n, m, cross);
    let np: Vec<f64> = an.iter().map(|a| r * r / 2.0 * bessel(0, a * r).powi(2)).collect();
    let nc: Vec<f64> = am.iter().map(|a| rr * rr / 2.0 * bessel(0, a * rr).powi(2)).collect();
    let kz = |a: f64| if k >= a { c64::new((k * k - a * a).sqrt(), 0.0) } else { c64::new(0.0, -(a * a - k * k).sqrt()) };
    let (kp, kc): (Vec<_>, Vec<_>) = (an.iter().map(|&a| kz(a)).collect(), am.iter().map(|&a| kz(a)).collect());
    let e: Vec<c64> = kc.iter().map(|&q| (c64::new(0.0, -1.0) * q * len).exp()).collect();
    // unknowns: reflected (n), chamber waves from each step (m, m), transmitted (n)
    let (o1, o2, o3, tot) = (n, n + m, n + 2 * m, 2 * n + 2 * m);
    let mut a = Mat::<c64>::zeros(tot, tot);
    let mut b = Mat::<c64>::zeros(tot, 1);
    for i in 0..n {
        a[(i, i)] = np[i].into();
        for j in 0..m {
            a[(i, o1 + j)] = (-x[(i, j)]).into();
            a[(i, o2 + j)] = -x[(i, j)] * e[j];
            a[(n + j, i)] = -x[(i, j)] * kp[i];
            a[(n + m + i, o1 + j)] = x[(i, j)] * e[j];
            a[(n + m + i, o2 + j)] = x[(i, j)].into();
            a[(2 * n + m + j, o3 + i)] = -x[(i, j)] * kp[i];
        }
        a[(n + m + i, o3 + i)] = (-np[i]).into();
    }
    for j in 0..m {
        let q = kc[j] * nc[j];
        a[(n + j, o1 + j)] = -q;
        a[(n + j, o2 + j)] = q * e[j];
        a[(2 * n + m + j, o1 + j)] = q * e[j];
        a[(2 * n + m + j, o2 + j)] = -q;
        b[(n + j, 0)] = (-x[(0, j)] * k).into();
    }
    b[(0, 0)] = (-np[0]).into();
    a.partial_piv_lu().solve(&b)[(o3, 0)]
}

/// Plane-wave loss of a chamber of area ratio m and length len between equal pipes (dB)
pub fn chamber_plane(m: f64, len: f64, c: f64, f: f64) -> f64 {
    10.0 * (1.0 + 0.25 * (m - 1.0 / m).powi(2) * (2.0 * PI * f / c * len).sin().powi(2)).log10()
}
