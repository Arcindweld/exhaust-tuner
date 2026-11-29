// fric18.js (round eighteen, item B): the page's friction law against a component friction correlation, at the no-load idle and at
// 2,000 and 4,000 RPM, for five presets; and the idle manifold pressure against published idle vacuum.
//   node tools/sound/r18/fric18.js OUT.json
// The page's law (wsndSpeedRun, the blip's sndFmep): FMEP = 0.5 + 0.012 x RPM / 60 bar.
// The component law: Patton, Nitschke and Heywood, SAE 890836 (1989), in the form it is commonly restated, with the two speed and
// roughness changes Sandoval and Heywood (SAE 2003-01-0725; MIT thesis 2002, dspace.mit.edu/handle/1721.1/80657) describe: the rings'
// speed function (1 + 500 / N) for (1 + 1000 / N) and the gas-loading constant K doubled to 2.38e-2 s/m; the oil viscosity factor
// gamma = 1 (oil at its reference temperature). kPa, B S Db Lb Lv in mm, N in RPM, Sp m/s:
//   crankshaft     1.22e5 Db / (B^2 S nc) + 3.03e-4 N Db^3 Lb nb / (B^2 S nc) + 1.35e-10 Db^2 N^2 nb / nc
//   reciprocating  2.94e2 Sp / B + 4.06e4 (1 + 500 / N) / B^2 + 6.89 (pi / pa) (0.088 rc + 0.182 rc^(1.33 - 2.38e-2 Sp))
//   con-rods       3.03e-4 N Dr^3 Lr nr / (B^2 S nc)
//   valve train    244 N nb / (B^2 S nc) + Cff (1 + 500 / N) nv / (S nc) + Com (1 + 500 / N) Lv nv / (S nc)
//                  + Coh Lv^1.5 N^0.5 nv / (B S nc) (Cff, Com, Coh by layout as the thesis' table: OHV 400, 32.1, 0.5; DOHC direct acting
//                  133, 10.7, 0.5); the roller follower's rolling term is left out (flat followers assumed: the higher figure)
//   auxiliaries    6.23 + 5.22e-3 N - 1.79e-7 N^2
// ASSUMED (no preset carries them): main bearings Db = 0.62 B, Lb = 0.26 Db, one more than the cylinders in line (or than the
// crank throws); con-rod bearings Dr = 0.5 B, Lr = 0.25 Dr, one a cylinder; valve lift the preset's. The paper itself could not be
// read here (SAE, closed); the coefficient layout of this restatement was not checked against it, so the result is a check of size,
// not a ruling. The idle manifold is the page's no-load idle (results/evo18_bisect.json for the Camaro).
const fs = require('fs');
const E = [
  { name: '1967-69 Camaro SS 350 (V8, OHV)', B: 101.6, S: 88.39, nc: 8, throws: 4, rc: 11, nv: 2, Lv: 11.4, vt: 'OHV', idle: 800, pIdle: { now: 27.26, r18: 28.02 } },
  { name: 'Milwaukee-Eight 107 (45-degree twin, OHV)', B: 100, S: 111.1, nc: 2, throws: 1, rc: 10, nv: 4, Lv: 12.7, vt: 'OHV', idle: 850, pIdle: null },
  { name: '1999-2000 Civic Si base of the 4A-GE build (four, DOHC)', B: 81, S: 77, nc: 4, throws: 4, rc: 10.2, nv: 4, Lv: 10, vt: 'DOHC', idle: 800, pIdle: null },
  { name: '2004 Outback 2.5i (flat four, SOHC)', B: 99.5, S: 79, nc: 4, throws: 4, rc: 10, nv: 4, Lv: 9.5, vt: 'DOHC', idle: 735, pIdle: null },
  { name: '2021-24 RS 660 (parallel twin, DOHC)', B: 81, S: 63.93, nc: 2, throws: 2, rc: 13.5, nv: 4, Lv: 9, vt: 'DOHC', idle: 1442, pIdle: null }];
const VT = { OHV: [400, 32.1, 0.5], DOHC: [133, 10.7, 0.5] };
const page = N => (0.5 + 0.012 * N / 60) * 100;
function pnh(e, N, piPa) {
  const { B, S, nc, rc, nv, Lv } = e, nb = e.throws + 1, Db = 0.62 * B, Lb = 0.26 * Db, Dr = 0.5 * B, Lr = 0.25 * Dr, nr = nc, Sp = 2 * S / 1000 * N / 60, [Cff, Com, Coh] = VT[e.vt];
  const crank = 1.22e5 * Db / (B * B * S * nc) + 3.03e-4 * N * Db ** 3 * Lb * nb / (B * B * S * nc) + 1.35e-10 * Db * Db * N * N * nb / nc;
  const recip = 2.94e2 * Sp / B + 4.06e4 * (1 + 500 / N) / (B * B) + 6.89 * piPa * (0.088 * rc + 0.182 * Math.pow(rc, 1.33 - 2.38e-2 * Sp));
  const rods = 3.03e-4 * N * Dr ** 3 * Lr * nr / (B * B * S * nc);
  const valve = 244 * N * nb / (B * B * S * nc) + Cff * (1 + 500 / N) * nv / (S * nc) + Com * (1 + 500 / N) * Lv * nv / (S * nc) + Coh * Math.pow(Lv, 1.5) * Math.sqrt(N) * nv / (B * S * nc);
  const aux = 6.23 + 5.22e-3 * N - 1.79e-7 * N * N;
  const r = x => +x.toFixed(1); return { crank: r(crank), recip: r(recip), rods: r(rods), valve: r(valve), aux: r(aux), total: r(crank + recip + rods + valve + aux) };
}
const rows = E.map(e => ({ engine: e.name, at: [e.idle, 2000, 4000].map(N => { const pi = N === e.idle ? 0.27 : 0.27; const c = pnh(e, N, pi); return { rpm: N, page_kPa: +page(N).toFixed(1), pnh_kPa: c.total, parts: c, diff_kPa: +(page(N) - c.total).toFixed(1) }; }), idleManifold_kPa: e.pIdle }));
const out = { what: 'the page\'s FMEP against the Patton-Nitschke-Heywood components (no-load manifold 27 % of the atmosphere at every speed shown: the no-load runs\' order)', pageLaw: '0.5 + 0.012 RPM/60 bar', rows,
  publishedIdle: [{ src: 'cars on a vacuum gauge, warm idle (workshop practice)', inHg: '18-22', kPa_abs: '27-40' }, { src: 'GM V8 scan data, warm idle (typical)', kPa_abs: '29-48' }, { src: 'Harley-Davidson 2004 Touring EFI service manual, hot idle 990 RPM', kPa_abs: '35-45' }, { src: 'small fours (Suzuki service data)', kPa_abs: '28-48' }] };
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); rows.forEach(r => console.log(r.engine.padEnd(56), r.at.map(a => a.rpm + ': page ' + a.page_kPa + ' PNH ' + a.pnh_kPa).join(' | ')));
