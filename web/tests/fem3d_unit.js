'use strict';
/* The 3-D muffler result (rust/et_fem) as an element of tools/muffler/model.js's chain: tools/muffler3d/element.js.
   fixtures/fem3d_chamber.json is exhaust-tuner-fem's own output for a plain 6.0 x 11.8 in (152.4 x 300 mm) chamber on 2.0 in
   (50.8 mm) pipes (tools/muffler3d/chamber.json). Run: node tests/fem3d_unit.js */
const path = require('path'), M = require('../../tools/muffler/model.js'), { element } = require('../../tools/muffler3d/element.js');
const res = require(path.join(__dirname, 'fixtures', 'fem3d_chamber.json'));
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return re.test(e.message); } };
const d = 0.0508, D = 0.1524, L = 0.3, g = { c: 520.2, rho: 0.5245, nu: 0, gamma: 1.4, Pr: 0.71 }, e = element(res);

const at = res.points.map(p => { const T = e(p.f, g); return { tl: Math.abs(M.TL(T, g, d) - p.tl), t: Math.max(...T.map((v, i) => M.abs(M.sub(v, M.cx(...p.T[i]))) / (1e-9 + M.abs(M.cx(...p.T[i]))) * (M.abs(v) > 1e-6 * M.abs(T[i === 1 || i === 2 ? i : 0]) ? 1 : 0))) }; });
ok(Math.max(...at.map(q => q.tl)) < 0.02, 'TL through the chain is the solver\'s own (' + Math.max(...at.map(q => q.tl)).toExponential(1) + ' dB)');
const plane = M.chain([M.step(d, D, { K: 0, ec: true }), M.duct(L, D, { loss: false }), M.step(D, d, { K: 0, ec: true })]);
const sys = m => M.chain([M.duct(0.5, d, { loss: false }), m, M.duct(0.7, d, { loss: false }), M.shunt(M.closedTubeY(M.area(d), 0.2)), M.duct(0.3, d, { loss: false })]);
let w = 0; for (let f = 100; f <= 500; f += 20) w = Math.max(w, Math.abs(M.TL(sys(e)(f, g), g, d) - M.TL(sys(plane)(f, g), g, d)));
ok(w < 0.6, 'in a system with pipes and a side branch, 100-500 Hz: within ' + w.toFixed(2) + ' dB of the plane-wave chamber');
const hot = { ...g, c: g.c * 1.1, rho: g.rho / 1.21 };
ok(Math.abs(M.TL(e(660, hot), hot, d) - res.points.find(p => p.f === 600).tl) < 0.02, 'an empty muffler in hotter gas is the same answer at the same wavelength');
ok(throws(() => element({ ...res, scales: false })(660, hot), /solve it again/), 'a packed one in another gas is refused');
ok(throws(() => e(20, g), /outside the solved range/) && throws(() => e(9000, g), /outside the solved range/), 'outside the solved range is refused');
process.exit(bad ? 1 : 0);
