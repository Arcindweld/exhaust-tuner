//! Gas, packing and perforated sheets. The formulas are tools/muffler/model.js's (fibre, resistivity, perfZ), where each one's
//! source and range is written beside it; tests/media.rs holds the two to each other.
use faer::c64;

pub const J: c64 = c64::new(0.0, 1.0);
const ONE: c64 = c64::new(1.0, 0.0);

#[derive(Clone, Copy, Debug, PartialEq)]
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

/// Gas flowing past a sheet: its Mach number, the wall's friction velocity over the sound speed, the gas's kinematic viscosity
/// over the sound speed (m), and the law for the holes' resistance.
#[derive(Clone, Copy, Debug)]
pub struct Grazing {
    pub mach: f64,
    pub u_star: f64,
    pub nu_c: f64,
    pub law: FlowLaw,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum FlowLaw {
    /// 7.337e-3 x 72.23 M more resistance (Munjal 1987 eq. 3.155; stated for M 0.05-0.2, 3-10 % open), as model.js
    RaoMunjal,
    /// Kirby and Cummings 1998 as Kirby 2001 eqs. 45-48 restates it, by the friction velocity: measured on plates 20-27 % open, wall over
    /// hole diameter 0.286-0.536, friction velocity 0.48-2.19 m/s
    KirbyCummings,
}

/// the sheet's impedance over rho0 c with gas flowing past one side
pub fn perf_z_flow(p: &Perf, k: f64, behind: Option<(c64, c64)>, g: &Grazing) -> c64 {
    if g.law == FlowLaw::RaoMunjal {
        return perf_z(p, k, behind) + 7.337e-3 * 72.23 * g.mach / p.open;
    }
    let th = (26.16 * (p.t / p.dh).powf(-0.169) - 20.0) * g.u_star - 0.6537 * k * p.dh + p.t / p.dh * (8.0 * k * g.nu_c).sqrt();
    // The flow side's end correction goes once u*/(f t) passes 0.18 d/t (Kirby's threshold): it falls by about one side's, 0.425 d
    // (Dickey, Selamet and Ciray 2001). Kirby's eq. 49 has a smooth fall; its constants could not be read from the copy at hand.
    let f_t = k * p.t / (2.0 * std::f64::consts::PI);
    let front = if g.u_star / f_t <= 0.18 * p.dh / p.t { 0.425 * p.dh } else { 0.0 };
    let back = behind.map_or(ONE, |(zm, km)| zm * km) * (0.425 * p.dh);
    (c64::new(th, 0.0) + J * (back + p.t + front) * k) / p.open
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
