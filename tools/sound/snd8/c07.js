// c07.js (sound round eight, item 6) - packing as a momentum sink in the annulus (the solver's perforate, perfOf c.Rf: a
// Darcy loss R u taken implicitly in every annulus cell), on C07 silencer A (Kirby 2001: 74 mm (2.91 in) airway, 152.4 mm
// (6.00 in) shell, 315 mm (12.4 in) long, 26.3 % open 3.5 mm (0.138 in) holes in a 1 mm (0.039 in) wall, E-glass 30,716
// Pa s/m2) against validation/muffler-cases/c07_tmm_packed_models.csv (TL_Darcy_time_domain_form_dB, the same law in the
// frequency domain; porosity 0.95 there, 1 here) and the bare can (Rf 0). Room air, no flow, tl.js's two-station test.
//   node tools/sound/snd8/c07.js [--dx 0.005]
const L = require('../irregular/lib.js'), T = require('../snd6/tl.js'), fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), dx = +(argv[argv.indexOf('--dx') + 1] || 0.005) || 0.005;
const F = [250, 500, 750, 1000, 1150]; const T0 = 293.15;
const csv = fs.readFileSync(path.join(L.ROOT, 'validation', 'muffler-cases', 'c07_tmm_packed_models.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(',').map(Number));
const tgt = f => csv.reduce((b, q) => Math.abs(q[0] - f) < Math.abs(b[0] - f) ? q : b, csv[0]);
const out = {};
for (const Rf of [0, 30716]) { const t0 = Date.now(), M = { d: 0.074, T0, segs: [{ L: 0.315, d0: 0.074, d1: 0.074 }], perfs: [{ x: 0, L: 0.315, D: 0.1524, d: 0.074, tw: 0.001, dh: 0.0035, por: 0.263, Rf }] };
  const r = T.tl(M, F, { dx }); out[Rf ? 'packed' : 'bare'] = { tl: r.tl, s: (Date.now() - t0) / 1000 }; console.error(Rf, JSON.stringify(r.tl)); }
out.f = F; out.darcyTarget = F.map(f => tgt(f)[2]); out.dbTarget = F.map(f => tgt(f)[1]); out.diff = F.map((f, i) => +(out.packed.tl[i] - out.darcyTarget[i]).toFixed(2));
fs.writeFileSync(path.join(__dirname, 'results', 'c07.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
