// trust17.js (round seventeen, item A): the trust checks' numbers (sndTrustOf in the page) on a played system's speed runs, in Node:
// the run as wsndSpeedRun makes it, and the time step's check (wsndConvCheck: two cycles at 0.8, two at 0.4) from where it left off.
//   SPEC=spec.json [RPMS=800,2300] [PIN=25938 for the first] OUT=results/trust17_x.json node tools/sound/r17/trust17.js
const fs = require('fs'); const { kernel, pageFn } = require('./k17.js');
const PAGE = process.env.PAGE || 'web/index.html', WS = kernel(PAGE), F = pageFn(PAGE, ['wsndSpeedRun', 'sndTrustOf', 'sndValveAvg', 'wsndConvCheck']);
globalThis.sndTrustOf = F.sndTrustOf; globalThis.sndValveAvg = F.sndValveAvg;
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, dx = +(process.env.DX || 0.02);
const rpms = (process.env.RPMS || [D.plan.idle].concat(D.plan.wot).join(',')).split(',').map(Number), out = [];
const eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null;
rpms.forEach((rpm, i) => { const t0 = Date.now(), load = i === 0 && process.env.PIN ? 'fixed' : 'wot';
  const o = F.wsndSpeedRun(WS, eng, rpm, { dx, load, pFix: +(process.env.PIN || 0), trust: true }, st), y = o.y; st = y.state;
  const T = y.rec.trust, C = F.wsndConvCheck(WS, eng, st, rpm, o.pIn, dx); out.push({ rpm, load, secs: (Date.now() - t0) / 1000, imep: y.imep, chatMax: T.chatMax, chat: T.chat, mass_pct: T.mass, conv: C, vavgCycles: y.rec.vavg.n });
  console.log(JSON.stringify(out[out.length - 1])); });
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ page: 'web/index.html', dx, runs: out }, null, 1));
