// tl_cases.js (round six) - the published muffler tests (validation/muffler-cases) built from the page's own element rules
// for tl.js: the chamber as pipes with sudden steps (the solver's junction), the extended tubes' pockets as the Sound tab
// builds them (wsndExt: lumped volume A l on a neck of the annulus area, Le = 4 l / pi^2, POCKET_LE), the Helmholtz can as
// the Sound tab's fix ('helm': Le = neck length + 0.6133 x neck diameter, HELM_END) and the perforate as the packed can's
// slices (wsndExt 'packed': about 50 mm slices of the annulus, open area sigma x the slice's core wall, Le = t + 0.85 d_h).
// Tolerances: the case files' reading error of the figures (+-1.5 dB, +-3 dB near sharp peaks, +-4 dB at a peak).
const POCKET_LE = l => 4 * l / Math.PI ** 2, HELM_END = 0.6133;
function perfSlices(x0, L, d, D, tw, dh, por, cc) { const n = Math.max(3, Math.round(L / 0.05)), ls = L / n, Aan = Math.PI / 4 * (D * D - (d + 2 * tw) ** 2), Af = Math.PI * d * ls, b = [];
  for (let k = 0; k < n; k++) b.push({ x: x0 + (k + 0.5) * ls, V: Math.max(1e-7, Aan * ls), CdA: por * Af, Le: tw + 0.85 * dh, cc }); return b; }
module.exports = J => {
  const C = {};
  { const c1 = J('C01_simple_expansion_chamber_length_series.json'), g = c1.geometry, d = g.pipe_d.mm / 1000, D = g.chamber_d.mm / 1000, l = 0.540, m = (D / d) ** 2;
    const pts = c1.measured['features_l_over_d_3.525'].filter(p => p.f_Hz && p.f_Hz <= 1500);
    // the troughs (c/2l: 0 dB in 1-D) between the domes, checked against 1-D theory only
    C.c01 = { what: 'C01 simple expansion chamber, l/d 3.525 (540 mm), dome maxima', model: { d, T0: 343.7 ** 2 / (1.4 * 287.05), segs: [{ L: l, d0: D, d1: D }] },
      f: pts.map(p => p.f_Hz).concat([318, 636]), meas: pts.map(p => p.value_dB).concat([null, null]), tol: 1.5, theory: (f, c) => 10 * Math.log10(1 + 0.25 * (m - 1 / m) ** 2 * Math.sin(2 * Math.PI * f / c * l) ** 2),
      note: 'the last two frequencies are the 1-D troughs c/2l (theory 0 dB; not read from the figure)' }; }
  { const c2 = J('C02_extended_inlet_outlet_chamber.json'), d = 0.0486, D = 0.1532, L = 0.2823, la = 0.131, lb = 0.061, Aan = Math.PI / 4 * (D * D - (d + 2 * 0.0016) ** 2), Lc = L - la - lb;
    const pts = c2.measured.double_tuned_131_61.filter(p => p.f_Hz <= 2200);
    C.c02 = { what: 'C02 chamber 282.3 mm with extended inlet 131 mm and outlet 61 mm (pockets as the Sound tab builds them)', model: { d, T0: 346.1 ** 2 / (1.4 * 287.05), segs: [{ L: Lc, d0: D, d1: D }],
      branches: [{ x: 1e-4, V: Aan * la, CdA: Aan, Le: POCKET_LE(la) }, { x: Lc - 1e-4, V: Aan * lb, CdA: Aan, Le: POCKET_LE(lb) }] }, f: pts.map(p => p.f_Hz), meas: pts.map(p => p.value_dB), tol: 3 }; }
  { const c3 = J('C03_concentric_helmholtz_side_branch.json'), d = 0.04859, hd = 0.04044, hl = 0.085, V = 4.5e-3, A = Math.PI * hd * hd / 4;
    const pts = c3.measured['TL_l_over_d_1.59'];
    C.c03 = { what: 'C03 Helmholtz side branch, 4,500 cm3, neck 40.44 x 85 mm, cavity l/d 1.59 (lumped, as the Sound tab builds it)', model: { d, T0: 293.15, segs: [{ L: 0.3, d0: d, d1: d }], branches: [{ x: 0.15, V, CdA: A, Le: hl + HELM_END * hd }] },
      f: pts.map(p => p.f_Hz), meas: pts.map(p => p.value_dB), tol: 2, opt: { Lu: 120, Ld: 120 }, note: 'peak point tolerance 4 dB in the case file' }; }
  { const c3 = J('C03_concentric_helmholtz_side_branch.json'), d = 0.04859, hd = 0.04044, hl = 0.085, pts = c3.measured['TL_l_over_d_1.59'];
    // the 1-D axial side branch (round six): the neck and the cavity as a closed stub off a constant-pressure node
    // (lineWithPieces / junctionN), the neck lengthened by the Sound tab's end correction 0.6133 x its diameter (HELM_END)
    C.c03s = { what: 'C03 Helmholtz side branch as a 1-D stub (neck + 0.6133 d, cavity 153.19 x 244.2 mm)', model: { d, T0: 293.15, segs: [{ L: 0.3, d0: d, d1: d }],
      pieces: [{ x: 0.15, stub: [{ L: hl + HELM_END * hd, d0: hd, d1: hd }, { L: 0.2442, d0: 0.15319, d1: 0.15319 }] }] }, f: pts.map(p => p.f_Hz), meas: pts.map(p => p.value_dB), tol: 2, opt: { Lu: 120, Ld: 120 } }; }
  { const c2 = J('C02_extended_inlet_outlet_chamber.json'), d = 0.0486, D = 0.1532, L = 0.2823, la = 0.131, lb = 0.061, Aan = Math.PI / 4 * (D * D - (d + 2 * 0.0016) ** 2), Lc = L - la - lb, da = Math.sqrt(4 * Aan / Math.PI), e = 0.6 * d / 2;
    const pts = c2.measured.double_tuned_131_61.filter(p => p.f_Hz <= 2200);
    // the pockets as closed quarter-wave stubs of the annulus's area (round six), each lengthened by the paper's 0.6 a
    C.c02s = { what: 'C02 extended inlet 131 / outlet 61 mm, the pockets as 1-D closed stubs (+0.6 a each)', model: { d, T0: 346.1 ** 2 / (1.4 * 287.05), segs: [{ L: Lc, d0: D, d1: D }],
      pieces: [{ x: 1e-3, stub: [{ L: la + e, d0: da, d1: da }] }, { x: Lc - 1e-3, stub: [{ L: lb + e, d0: da, d1: da }] }] }, f: pts.map(p => p.f_Hz), meas: pts.map(p => p.value_dB), tol: 3 }; }
  { const c4 = J('C04_concentric_tube_resonator_long_and_short.json'), g = c4.geometry.long, d = g.pipe_d.mm / 1000, D = g.shell_d.mm / 1000, L = g.perforated_length.mm / 1000, tw = g.wall.mm / 1000, dh = g.hole_d.mm / 1000;
    const pts = c4.measured.long_resonator;
    C.c04 = { what: 'C04 concentric-tube resonator, long (257.2 mm, 2 % open, 2.49 mm holes), as the Sound tab\'s packed-can slices with no packing', model: { d, T0: 293.15, segs: [{ L, d0: d, d1: d }], branches: perfSlices(0, L, d, D, tw, dh, g.porosity, 0.61) },
      f: pts.map(p => p.f_Hz), meas: pts.map(p => p.value_dB), tol: 4 }; }
  return C;
};
