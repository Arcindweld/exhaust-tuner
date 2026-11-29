// mass18.js (round eighteen): the trust check's mass balance on a spec with side branches (the chambered stand-in's tuning chamber), now
// that the branches' gas is in the record (rec.mS): valves in = tails out + what the pipes and branches gained, %.
//   SPEC=spec.json RPM=2300 [PIN=Pa] node tools/sound/r18/mass18.js
const fs = require('fs'); const { kernel, pageFn } = require('../r17/k17.js');
const WS = kernel('web/index.html'), F = pageFn('web/index.html', ['sndTrustOf']);
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), rpm = +(process.env.RPM || 2300), pIn = +(process.env.PIN || 0);
let r = WS.runSpeed(eng, Object.assign({ rpm, cycles: 6, dx: 0.02 }, pIn ? { pIn } : {})); r = WS.runSpeed(eng, Object.assign({ rpm, cycles: 3, dx: 0.02, state: r.state, record: true, recordCycles: 2 }, pIn ? { pIn } : {}));
const T = F.sndTrustOf(r.rec, null, 0.02, rpm); console.log(JSON.stringify({ rpm, mass_pct: T.mass, settle_pct: T.settle, branches: r.rec.net.other.chambers }));
