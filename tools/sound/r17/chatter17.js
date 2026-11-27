// chatter17.js (round seventeen, item A): the valve check catches round sixteen's fault. The page's kernel with its valveFlow swapped
// for the one before round sixteen (frozen end cell: the flow reversing every step), against the page as it is; the count the trust
// check makes (sndTrustOf: reversals a cycle a valve, a dead band of 2 % of the valve's largest flow).
//   SPEC=spec.json OLD=page_before_round16.html [RPM=800 PIN=25938] OUT=results/chatter17.json node tools/sound/r17/chatter17.js
const fs = require('fs'), path = require('path'); const { kernel, pageFn } = require('./k17.js');
const PAGE = 'web/index.html', html = fs.readFileSync(PAGE, 'utf8'), old = fs.readFileSync(process.env.OLD, 'utf8');
const fnText = (h, name) => { const i = h.indexOf('\nfunction ' + name + '('); let d = 0, j = h.indexOf('{', i); for (; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}' && !--d) break; } return h.slice(i + 1, j + 1); };
const F = pageFn(PAGE, ['sndTrustOf']), D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, rpm = +(process.env.RPM || 800), pIn = +(process.env.PIN || 25938), out = {};
for (const [lab, repl] of [['now', []], ['round fifteen valve', [[fnText(html, 'valveFlow'), fnText(old, 'valveFlow')]]]]) {
  const WS = kernel(PAGE, repl), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let r = WS.runSpeed(eng, { rpm, cycles: 6, dx: 0.02, pIn });
  const y = WS.runSpeed(eng, { rpm, cycles: 2, dx: 0.02, state: r.state, record: true, recordCycles: 2, pIn }), T = F.sndTrustOf(y.rec, null, 0.02, rpm);
  out[lab] = { chatMax: T.chatMax, chat: T.chat, imep: y.imep }; console.log(lab, JSON.stringify(out[lab]));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ page: 'web/index.html', rpm, pIn, runs: out }, null, 1));
