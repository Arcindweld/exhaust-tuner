//! 3-D muffler acoustics: the Helmholtz equation inside the muffler by finite elements, for the shapes and frequencies the
//! plane-wave model (tools/muffler/model.js) flags but cannot correct (above the case's first cross mode).
//!
//! Conventions, the same as tools/muffler/model.js: SI units, time factor exp(+j w t), state [p; q] with q = S u, and an
//! element's matrix T maps the downstream state to the upstream one, [p; q]_in = T [p; q]_out.
//!
//! What is solved: div((1/rho_r) grad p) + k0^2 (1/kappa_r) p = 0 in each region, rho_r and kappa_r the region's density and
//! compressibility relative to the gas (1 for gas; complex for packing), rigid walls, plane waves in and out at the two ports,
//! and a perforated sheet as a pressure jump p1 - p2 = rho0 c zeta u. Gas may flow straight and evenly through
//! the pipe and a core of its bore (a straight-through muffler); it cannot yet spread into a chamber. Lossless walls.
//!
//! mesh.rs reads a second-order Gmsh mesh, fem.rs assembles, ldlt.rs factorizes, exact.rs has the closed solutions the tests
//! hold it to, step.rs meshes
//! STEP bodies with Gmsh, run.rs runs a case file.
pub mod exact;
pub mod fem;
pub mod ldlt;
pub mod media;
pub mod mesh;
pub mod run;
pub mod step;
pub use faer::c64;
