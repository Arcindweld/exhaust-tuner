// the idle with the fixed-pressure manifold against the idle manifold volume (intake.idleMan), at a held speed
//   node tools/sound/idle/probe.js SPEC.json|rs660|outback [plenum|itb] [cycles]
const path = require('path'), fs = require('fs'); const { WS, wsndSpeedRun, cloneState } = require('../irregular/lib.js');
const which = process.argv[2], mode = process.argv[3] || 'plenum', nc = +(process.argv[4] || 12);
let s, rpm; if (which === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; } else if (which === 'outback') { s = JSON.parse(fs.readFileSync(process.env.OB || '/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/irr/outback_spec.json', 'utf8')); rpm = 735; } else { s = JSON.parse(fs.readFileSync(which, 'utf8')); rpm = s.idle || 750; }
const N = s.opt.phases.length, eng = WS.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now();
const o = wsndSpeedRun(WS, eng, rpm, { dx: 0.02, load: 'none' }, null), h0 = o.y.history[o.y.history.length - 1];
const rhoRef = WS.PATM / (eng.gas.Rair * WS.TATM), mAir = h0.ve * rhoRef * eng.Vd * N * rpm / 120, A0 = mAir / WS.orificeFlow(1, WS.PATM, WS.TATM, o.pIn, WS.gasR ? WS.gasR(eng.gasIn, 1) : 287, 1.4);
const vols = mode === 'itb' ? s.opt.phases.map((_, k) => ({ cyls: [k], V: 5e-5, CdA: A0 / N })) : [{ cyls: s.opt.phases.map((_, k) => k), V: eng.Vd * N, CdA: A0 }];
const eng2 = WS.makeEngine(s.e, Object.assign({}, s.intake, { idleMan: { vols } }), s.exhaust, s.opt);
let st = cloneState(o.y.state); st.plen = null; const rows = [];
for (let c = 0; c < nc; c++) { const g0 = st.im ? st.im.g.map(g => Object.assign({}, g.acc, { m: g.m, b: g.m * (1 - g.x) })) : null;
  const r = WS.runSpeed(eng2, { rpm, cycles: 1, dx: 0.02, state: st, pIn: o.pIn }); st = r.state; const h = r.history[0];
  const G = st.im.g, d = G.map((g, i) => { const a = g.acc, z = g0 ? g0[i] : { air: 0, airOut: 0, mOut: 0, bOut: 0, mIn: 0, bIn: 0, clip: 0, m: 0, b: 0 }; return { air: a.air - z.air, mOut: a.mOut - z.mOut, bOut: a.bOut - z.bOut, mIn: a.mIn - z.mIn, bIn: a.bIn - z.bIn, p: g.p, x: g.x }; });
  const S = k => d.reduce((p, q) => p + q[k], 0);
  rows.push({ c, imep: +(h.imep / 1e5).toFixed(3), resid: +h.resid.toFixed(3), ve: +h.ve.toFixed(3), pEvo: +(h.pEvo / 1e5).toFixed(3), pMan: Math.round(d.reduce((p, q) => p + q.p, 0) / d.length), xMan: +(d.reduce((p, q) => p + q.x, 0) / d.length).toFixed(4), air_g: +(1e3 * S('air')).toFixed(3), pushed_g: +(1e3 * S('mOut')).toFixed(3), burnedPushed_g: +(1e3 * S('bOut')).toFixed(3), burnedReturned_g: +(1e3 * S('bIn')).toFixed(3) }); console.error(JSON.stringify(rows[rows.length - 1])); }
console.log(JSON.stringify({ which, mode, rpm, pIn0: Math.round(o.pIn), base: { imep: +(h0.imep / 1e5).toFixed(3), resid: +h0.resid.toFixed(3), ve: +h0.ve.toFixed(3), pEvo: +(h0.pEvo / 1e5).toFixed(3) }, A0_mm2: +(A0 * 1e6).toFixed(2), s: ((Date.now() - t0) / 1000).toFixed(0) }));
