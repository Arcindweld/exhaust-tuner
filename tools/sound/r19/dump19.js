// dump19.js (round nineteen, item B): one settled run of a spec on the page's own solver (web/index.html, read only), with every
// exhaust cell's state at every recorded step, for the offline broadband-source laws (laws19.py). The kernel is the page's
// wsFactory as in round seventeen's k17.js; one line is added IN MEMORY ONLY after the solver's own record step (the cells as the
// step began, read only: the solver's arithmetic untouched): opts.hist(netP, dt) when given.
//   SPEC=tools/sound/r19/selamet_v6_spec.json RPM=4500 [PIN=101325] [DX=0.02] [WARM=8] [REC=3] OUT=<scratch>/x node tools/sound/r19/dump19.js
// Writes OUT.json (geometry, the network record, the tail's and valves' histories, the mean state) and OUT.f32 (per recorded step,
// per exhaust cell in pipe order: u, rho, T as float32). No machine path is written into OUT.json.
const fs = require('fs'); const { kernel } = require('../r17/k17.js');
const PAGE = process.env.PAGE || 'web/index.html';
const A = '{ let ms=0; for(const P of netP) for(let i=0;i<P.n;i++) ms+=P.q1[i]*P.dx; rec.mS.push(ms); }';
const WS = kernel(PAGE, [[A, A + ' if(opts.hist) opts.hist(netP,dt);']]);
const D = JSON.parse(fs.readFileSync(process.env.SPEC, 'utf8')), s = D.spec, dx = +(process.env.DX || 0.02), rpm = +(process.env.RPM || 3000), pIn = +(process.env.PIN || 0), WARM = +(process.env.WARM || 8), RECN = +(process.env.REC || 3);
const t0 = Date.now(), eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt);
let r = WS.runSpeed(eng, { rpm, cycles: WARM, dx, pIn });
for (let k = 0; k < 6; k++) { const h = r.history, n = h.length; if (n >= 2 && Math.abs(h[n - 1].ve - h[n - 2].ve) < 0.003 * h[n - 1].ve) break; r = WS.runSpeed(eng, { rpm, cycles: 2, dx, state: r.state, pIn }); }
const chunks = []; let ncell = 0, nstep = 0;
const hist = (netP, dt) => { if (!ncell) ncell = netP.reduce((a, P) => a + P.n, 0); const b = new Float32Array(3 * ncell); let o = 0;
  for (const P of netP) for (let i = 0; i < P.n; i++) { b[o] = P.u[i]; b[o + ncell] = P.r[i]; b[o + 2 * ncell] = P.p[i] / (P.Rm[i] * P.r[i]); o++; }
  chunks.push(Buffer.from(b.buffer)); nstep++; };
const z = WS.runSpeed(eng, { rpm, cycles: RECN + 1, dx, state: r.state, record: true, recordCycles: RECN, pIn, hist });
const rec = z.rec, net = rec.net;
fs.writeFileSync(process.env.OUT + '.f32', Buffer.concat(chunks));
const out = { case: D.case || null, page: 'web/index.html', rpm, pIn, dx, warm: WARM, recCycles: RECN, secs: (Date.now() - t0) / 1000, imep: z.imep, ve: (z.history[z.history.length - 1] || {}).ve,
  ncell, nstep, layout: 'per step: u[ncell], rho[ncell], T[ncell] (float32), cells in pipe order',
  pipes: net.pipes.map(P => ({ n: P.n, dx: P.dx, D: P.D, Tm: P.T, um: P.u, rm: P.r })), chain: net.chain, nodes: net.nodes, ports: net.ports, tails: net.tails,
  time: rec.time, angle: rec.angle, outs: rec.outs, valves: rec.valves.map(v => ({ m: v.m })) };
fs.writeFileSync(process.env.OUT + '.json', JSON.stringify(out));
console.log(JSON.stringify({ rpm, pIn, dx, secs: out.secs, imep_kPa: +(z.imep / 1000).toFixed(1), ve: out.ve, ncell, nstep, pipes: net.pipes.length, tails: net.tails }));
