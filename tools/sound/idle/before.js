// the burned-gas budget at the runner mouths of the previous round's idle (the fixed-pressure manifold, base commit's solver)
// after its no-load search, over 4 cycles: what the runners push out of their mouths, its burned part (all of it lost:
// fresh air replaces it), what they draw in (all fresh), the trapped burned-gas share and pEVO
//   node tools/sound/idle/before.js CASE [base commit]   (CASE: rs660 | outback | spec JSON)
const fs = require('fs'), path = require('path'), cp = require('child_process'), ROOT = path.resolve(__dirname, '..', '..', '..');
const kase = process.argv[2], base = process.argv[3] || 'a786ac9';
const html = cp.execSync('git show ' + base + ':web/index.html', { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')).replace('      st.th+=dth;\n', '      if(opts.hook) opts.hook({st,all,dt,dth,cyls,ins,outs,chambers});\n      st.th+=dth;\n');
const W = new Function(src + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
let s, rpm; if (kase === 'rs660') { s = require('../rs660_stock.js').spec(false); rpm = 1442; } else if (kase === 'outback') { s = require('../round4/runcache.js').outbackSpec('/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/irr/outback_spec.json'); rpm = 735; } else { s = JSON.parse(fs.readFileSync(kase, 'utf8')); rpm = s.idle || 750; }
const e = W.makeEngine(s.e, s.intake, s.exhaust, s.opt), t0 = Date.now(), o = wsndSpeedRun(W, e, rpm, { dx: 0.02, load: 'none' }, null);
let out = 0, bOut = 0, inn = 0, bIn = 0; const nc = 4;
const r = W.runSpeed(e, { rpm, cycles: nc, dx: 0.02, state: o.y.state, pIn: o.pIn, hook: c => { for (const L of c.ins) { const P = L[0], f1 = P.f1[0], f4 = P.f4[0]; if (f1 < 0) { out -= f1 * c.dt; bOut -= (f1 - f4) * c.dt; } else { inn += f1 * c.dt; bIn += (f1 - f4) * c.dt; } } } });
const H = r.history, m = k => H.reduce((a, h) => a + h[k], 0) / H.length;
console.log(JSON.stringify({ kase, base, rpm, pMan_kPa: +(o.pIn / 1e3).toFixed(1), xb: +m('resid').toFixed(4), pEvo_bar: +(m('pEvo') / 1e5).toFixed(3), imep_bar: +(m('imep') / 1e5).toFixed(3), burn: s.e.burn, afr: s.e.afr,
  budget_g_per_cycle: { drawnIn: +(1e3 * inn / nc).toFixed(3), pushedOut: +(1e3 * out / nc).toFixed(3), burnedPushedOut_lost: +(1e3 * bOut / nc).toFixed(3), burnedReturned: +(1e3 * bIn / nc).toFixed(4), lostShareOfInflow: +(bOut / inn).toFixed(3) }, s: Math.round((Date.now() - t0) / 1000) }));
