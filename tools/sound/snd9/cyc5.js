// cyc5.js (sound round nine, item 5) - the default V8 (spec9.js's v8_spec.json: 4-Stroke tab default, open headers, the
// sound path) in Node, the tip source as the Sound tab's monopole sees it: the summed d(mdot)/dt of the open ends over one
// engine cycle, its half orders 0.5 ... 12 (complex, per cycle).
//   W (warm-up): runSpeed from a cold start, one cycle at a time (each recorded), at RPM (default 2,500 and 4,500, full
//      throttle): the cycle after which the overall level and every order within 30 dB of the loudest stay within 0.5 dB of
//      the settled cycles (the mean of cycles 36-40), against the cycles wsndSpeedRun waits (VE within 0.3 %);
//   K (weak cylinder): the e.cyc fixed share of fuel (q0 = 1 - d) on one cylinder, d = 0 / 0.1 / 0.3 / 1 (e.dead), at
//      2,500 RPM full throttle: every order against order 4, both tips summed in phase (one pipe, as the brief's formula).
//   node tools/sound/snd9/cyc5.js W|K > tools/sound/snd9/results/cyc5_<part>.json
const L = require('../irregular/lib.js'), WS = L.WS, fs = require('fs'), path = require('path');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'results', 'v8_spec.json'), 'utf8')), part = process.argv[2] || 'W', dx = 0.02;
const mk = f => { const s = JSON.parse(JSON.stringify(V.spec)); if (f) f(s); return { s, eng: WS.makeEngine(s.e, s.intake, s.exhaust, s.opt) }; };
// half orders of one recorded cycle: X_o = sum d(mdot)/dt e^{-i o theta} dt over the cycle (theta from the record's angle)
function orders(rec) { const t = rec.time, a = L.unwrap(rec.angle), n = t.length, X = [];
  const d = new Float64Array(n); for (let i = 1; i < n; i++) { let s = 0; for (const q of rec.outs) s += (q.mdot[i] - q.mdot[i - 1]) / (t[i] - t[i - 1]); d[i] = s; }
  const a0 = a[0]; for (let k = 1; k <= 24; k++) { const o = k / 2; let re = 0, im = 0; for (let i = 1; i < n; i++) { const th = (a[i] - a0) * Math.PI / 180 * o, w = t[i] - t[i - 1]; re += d[i] * Math.cos(th) * w; im -= d[i] * Math.sin(th) * w; } X.push([re, im]); }
  return X; }
const dB = X => X.map(([r, i]) => 10 * Math.log10(r * r + i * i + 1e-30)), tot = X => 10 * Math.log10(X.reduce((s, [r, i]) => s + r * r + i * i, 0) + 1e-30);
const out = { part, rows: [] };
if (part === 'W') for (const rpm of (process.env.RPMS || '2500,4500').split(',').map(Number)) { const t0 = Date.now(), { eng } = mk(); let st = null; const cyc = [];
    for (let c = 0; c < 40; c++) { const r = WS.runSpeed(eng, { rpm, cycles: 1, dx, state: st, record: true, recordCycles: 1 }); st = r.state; const X = orders(r.rec); cyc.push({ c: c + 1, ve: +r.ve.toFixed(4), tot: +tot(X).toFixed(2), o: dB(X).map(v => +v.toFixed(2)) }); }
    const ref = cyc.slice(35), mo = k => ref.reduce((s, x) => s + x.o[k], 0) / ref.length, mt = ref.reduce((s, x) => s + x.tot, 0) / ref.length, oRef = cyc[0].o.map((_, k) => mo(k)), top = Math.max(...oRef);
    const keys = oRef.map((v, k) => v >= top - 30 ? k : -1).filter(k => k >= 0);
    const okAt = x => Math.abs(x.tot - mt) <= 0.5 && keys.every(k => Math.abs(x.o[k] - oRef[k]) <= 0.5);
    let settle = null; for (let i = 0; i < 35; i++) if (cyc.slice(i, 35).every(okAt)) { settle = i + 1; break; }
    let settleTot = null; for (let i = 0; i < 35; i++) if (cyc.slice(i, 35).every(x => Math.abs(x.tot - mt) <= 0.5)) { settleTot = i + 1; break; }
    // what the Sound tab's run waits: wsndSpeedRun from cold (8 cycles, then 2 at a time until VE moves under 0.3 %), then 7, the last 6 recorded
    let n = 8, r = WS.runSpeed(mk().eng, { rpm, cycles: 8, dx, state: null }); for (let k = 0; k < 6; k++) { const h = r.history, m = h.length; if (m >= 2 && Math.abs(h[m - 1].ve - h[m - 2].ve) < 0.003 * h[m - 1].ve) break; r = WS.runSpeed(mk().eng, { rpm, cycles: 2, dx, state: r.state }); n += 2; }
    const row = { rpm, settleAll: settle, settleTotal: settleTot, keys: keys.map(k => (k + 1) / 2), wsndConverged: n, wsndFirstRecorded: n + 2, cycles: cyc, s: (Date.now() - t0) / 1000 };
    out.rows.push(row); console.error(rpm, 'settled (all orders within 0.5 dB) after cycle', settle, '; total', settleTot, '; wsndSpeedRun converges at', n, 'and records from', n + 2, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
if (part === 'K') { const rpm = +(process.env.RPM || 2500), N = 8, base = mk();
  for (const d of [0, 0.1, 0.3, 1]) { const t0 = Date.now(), { eng } = mk(s => { if (d >= 1) s.e.dead = [2]; else if (d > 0) s.e.cyc = Array.from({ length: N }, (_, k) => k === 2 ? { q0: 1 - d } : {}); });
    const y = L.wsndSpeedRun(WS, eng, rpm, { dx, load: 'wot' }, null).y, X = orders(y.rec);   // the six recorded cycles (whole cycles: the half orders stay orthogonal)
    const o = dB(X), o4 = o[7], rel = o.map(v => +(v - o4).toFixed(1)), pred = d > 0 ? +(20 * Math.log10(Math.min(d, 1) / (N - Math.min(d, 1)))).toFixed(1) : null;
    const pc = (y.perCyl || []).map(z => +(z.imep / 1e5).toFixed(2));
    out.rows.push({ d, rel, half: [0, 2, 4, 6].map(k => rel[k]), integer: [1, 3, 5].map(k => rel[k]), pred, imepBar: pc, s: (Date.now() - t0) / 1000 });
    console.error('d', d, 'orders 0.5/1.5/2.5/3.5 re order 4:', [0, 2, 4, 6].map(k => rel[k]).join(' '), '; 1/2/3:', [1, 3, 5].map(k => rel[k]).join(' '), '; brief', pred, '; IMEP by cylinder', pc.join(' '), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } }
console.log(JSON.stringify(out, null, 1));
