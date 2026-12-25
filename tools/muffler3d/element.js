'use strict';
/* tools/muffler3d/element.js: a result of exhaust-tuner-fem (rust/et_fem) as one element of tools/muffler/model.js's chain.

   element(result) returns (f, g) => T with [p; q]_in = T [p; q]_out, as every element there. Between the solved frequencies the
   scattering matrix is interpolated, not T: S stays bounded and smooth where T runs to infinity (a side branch's notch). The
   result belongs to the gas it was solved in; another sound speed is taken by running the same wavelength (f c0 / c), which is
   exact for an empty muffler with rigid walls. A packed or perforated result, or one with flow, does not scale so, and another
   gas is refused. A result with flow holds for the Mach number it was solved at (result.flow.mach). */
const { cx, add, sub, mul, div, sc, m2 } = require('../muffler/model.js');
const z = v => cx(v[0], v[1]);

function element(res, o = {}) {
  const P = res.points, g0 = res.gas, [S1, S2] = res.port_areas_m2, tol = o.gasTol != null ? o.gasTol : 0.005;
  if (!P || !P.length) throw new Error('muffler3d: the result holds no points');
  return (f, g) => {
    const same = Math.abs(g.c / g0.c - 1) <= tol && Math.abs(g.rho / g0.rho - 1) <= tol;
    if (!same && !res.scales) throw new Error('muffler3d: solved for c ' + g0.c + ' m/s and rho ' + g0.rho + ' kg/m3, asked for c ' + g.c + ', rho ' + g.rho + ': solve it again for this gas');
    const x = f * g0.c / g.c, eps = 1e-9 * x;
    if (x < P[0].f - eps || x > P[P.length - 1].f + eps) throw new Error('muffler3d: ' + x.toFixed(0) + ' Hz is outside the solved range, ' + P[0].f + ' to ' + P[P.length - 1].f + ' Hz');
    let i = 0, j = P.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (P[m].f <= x) i = m; else j = m; }
    const u = i === j ? 0 : Math.min(1, Math.max(0, (x - P[i].f) / (P[j].f - P[i].f)));
    const s = (r, c) => add(sc(z(P[i].S[r][c]), 1 - u), sc(z(P[j].S[r][c]), u));
    const s11 = s(0, 0), s12 = s(0, 1), s21 = s(1, 0), s22 = s(1, 1), Z1 = g.rho * g.c / S1, Z2 = g.rho * g.c / S2;
    const col = (p, w) => {   // p and w = Z2 q at the outlet
      const b2 = cx((p + w) / 2), a2 = cx((p - w) / 2), a1 = div(sub(b2, mul(s22, a2)), s21), b1 = add(mul(s11, a1), mul(s12, a2));
      return [add(a1, b1), sc(sub(a1, b1), 1 / Z1)]; };
    const [a, c] = col(1, 0), [b, d] = col(0, 1);
    return m2(a, sc(b, Z2), c, sc(d, Z2));
  };
}
module.exports = { element };
