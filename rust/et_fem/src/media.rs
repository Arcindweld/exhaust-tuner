//! Gas, packing and perforated sheets. The formulas are tools/muffler/model.js's (fibre, resistivity, perfZ), where each one's
//! source and range is written beside it; tests/media.rs holds the two to each other.
use faer::c64;

pub const J: c64 = c64::new(0.0, 1.0);
const ONE: c64 = c64::new(1.0, 0.0);

#[derive(Clone, Copy, Debug)]
pub struct Gas {
    pub c: f64,
    pub rho: f64,
}

/// Packing: flow resistivity (Pa s/m2) and which fit. 'db' Delany and Bazley; 'roving' the texturized-roving fit.
#[derive(Clone, Copy, Debug)]
pub struct Pack {
    pub sigma: f64,
    pub roving: bool,
}

/// normalized impedance Zm and wavenumber km of the packing at f
pub fn fibre(p: &Pack, f: f64, g: Gas) -> (c64, c64) {
    let x = g.rho * f / p.sigma;
    let a = if p.roving { [0.09534, 0.754, 0.08504, 0.732, 0.16, 0.577, 0.18897, 0.595] } else { [0.0571, 0.754, 0.087, 0.732, 0.0978, 0.700, 0.189, 0.595] };
    (c64::new(1.0 + a[0] * x.powf(-a[1]), -a[2] * x.powf(-a[3])), c64::new(1.0 + a[4] * x.powf(-a[5]), -a[6] * x.powf(-a[7])))
}

/// A perforated sheet: open area (fraction), wall and hole diameter (m); still gas both sides, or packing behind.
#[derive(Clone, Copy, Debug)]
pub struct Perf {
    pub open: f64,
    pub t: f64,
    pub dh: f64,
    pub r0: f64,
    /// end correction in hole diameters, both sides together, gas on both sides (0.75: Sullivan and Crocker)
    pub ec: f64,
}

/// the sheet's impedance over rho0 c, on the wall's area
pub fn perf_z(p: &Perf, k: f64, behind: Option<(c64, c64)>) -> c64 {
    let s = p.open;
    match behind {
        None => c64::new(p.r0, k * (p.t + p.ec * p.dh)) / s,
        Some((zm, km)) => {
            let f = ((1.0 - 0.7 * s.sqrt()) + (1.0 - 1.41 * s.sqrt() + 0.34 * s.powf(1.5) + 0.07 * s.powf(2.5))) / 2.0;
            let end = (ONE + zm * km) * (0.425 * p.dh * f) + p.t;
            (c64::new(p.r0, 0.0) + J * end * k) / s
        }
    }
}
