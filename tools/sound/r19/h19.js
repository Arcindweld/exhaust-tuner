// h19.js (round nineteen, item H): the Milwaukee-Eight 107's time-step check (wsndConvCheck: two cycles at Courant 0.8 against two at
// 0.4 from the same state, the tip's octave levels compared up to half the grid's limit) at each of its "Hear my exhaust" speeds, on
// the page's own kernel and functions; optional changes to the kernel by text (REPL='[["a","b"]]') for diagnosis only.
//   SPEC=<spec.json from tools/sound/r16/spec16.js> [DX=0.02] [ONLY=idle|wot|motor] [NOPERF=1] [REPL=...] OUT=x.json node tools/sound/r19/h19.js
// ONLY=idle: the no-load run at the idle speed (wsndSpeedRun, load 'none'), the job whose check fails on the page
const fs = require('fs'); const { kernel, pageFn } = require('../r17/k17.js');
const PAGE = process.env.PAGE || 'web/index.html', WS = kernel(PAGE, process.env.REPL ? JSON.parse(process.env.REPL) : []);
globalThis.SND_L = { src: 'mass' };
const F = pageFn(PAGE, ['wsndSpeedRun', 'wsndConvCheck', 'sndTrustOf', 'sndValveAvg', 'sndPortY'], []);
for (const k of Object.keys(F)) globalThis[k] = F[k];
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = JSON.parse(JSON.stringify(D.spec)), dx = +(process.env.DX || 0.02), P = D.plan;
if (process.env.NOPERF === '1') { const c = s.opt.collector || s.opt.collectors[0]; delete c.perfs; }   // diagnosis: the core left out (a plain can)
const out = { page: 'web/index.html', dx, noperf: process.env.NOPERF === '1', repl: !!process.env.REPL, rows: [] };
const O = process.env.ONLY, runs = O === 'idle' ? [[P.idle, 'none']] : [].concat(O === 'motor' ? [] : P.wot.map(r => [r, 'wot']), O === 'wot' ? [] : P.motor.map(r => [r, 'motor']));
let st = null, pRef = null; const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
if (runs.some(q => q[1] === 'motor') && O !== 'idle') { const o = F.wsndSpeedRun(WS, eng, P.idle, { dx, load: 'none' }, null); pRef = { rpm: P.idle, p: o.pIn }; st = o.y.state; }
for (const [rpm, load] of runs) {
  const t0 = Date.now(), o = F.wsndSpeedRun(WS, eng, rpm, { dx, load, pRef }, st); st = o.y.state;
  const C = F.wsndConvCheck(WS, eng, st, rpm, o.pIn, dx);
  out.rows.push({ rpm, load, pIn: Math.round(o.pIn), secs: (Date.now() - t0) / 1000, dmax: C ? C.dmax : null, fg: C ? C.fg : null, bands: C ? C.rows : null });
  console.log(JSON.stringify(out.rows[out.rows.length - 1]));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
