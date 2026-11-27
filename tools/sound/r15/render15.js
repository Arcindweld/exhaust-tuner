// render15.js (round fifteen, item 2): tools/sound/r14/render14.js with its pair's names and notes for this round's change, the
// choked collector node (the default V8's full-throttle pull reaches it: guard15, 2,900 RPM). Below, render14.js's header:
// render14.js (round fourteen; round eleven's render11.js with its cases replaced) - the listening pair and its levels, written by
// the SAME script so they cannot drift: every WAV gets its line in levels.txt from the very samples written (RMS and peak in
// dBFS after the pair's gain, and the model's level at the listener before it, dB re 20 uPa).
//   BEFORE=<the page before the round> node tools/sound/r14/render14.js OUT_DIR [cases: piston]   (from the repository root)
// Every case: full-throttle runs on the 20 mm grid, played as a 5 s pull through the page's own sound path (wsndRender),
// heard 6 ft behind the tips, exhaust only (the intake mouth off). A pair shares one gain (its common peak to 0.9); each side
// is rendered by its own page (before / after), nothing else changed.
//   piston: the default V8 as the page opens: the piston's work as the start pressure times dvol dtheta (before) against the
//           mean of the step's start and end pressures times the exact volume change (after, item 4a); 2,500 / 4,000 / 5,500 RPM
//   vtwin:  the same change on the 45-degree V-twin preset (2017+ Milwaukee-Eight 107, the guard's largest played move);
//           1,900 / 3,000 / 4,500 RPM
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { wav16raw } = require('../render_page.js');
const ROOT = path.resolve(__dirname, '..', '..', '..'), out = process.argv[2], want = (process.argv[3] || 'piston').split(','), BEFORE = path.resolve(process.env.BEFORE || '');
fs.mkdirSync(out, { recursive: true });
const LV = path.join(out, 'levels.txt');
{ const HEAD = '# written by tools/sound/r15/render15.js with each WAV, from the samples written\n# file\tgain_dB\trms_dBFS\tpeak_dBFS\tmodel_dB_re_20uPa_at_listener\tnote\n', PFX = { piston: 'v8_node_choke_', vtwin: 'vtwin_piston_work_' };
  // the lines of the cases rendered now are replaced; the other cases' lines are kept
  const keep = fs.existsSync(LV) ? fs.readFileSync(LV, 'utf8').split('\n').filter(l => l && !l.startsWith('#') && !want.some(k => l.startsWith(PFX[k]))) : [];
  fs.writeFileSync(LV, HEAD + keep.map(l => l + '\n').join('')); }
const db = v => 20 * Math.log10(Math.max(1e-12, v));
function writePair(name, sides, notes) { let pk = 0; for (const k in sides) for (const v of sides[k]) pk = Math.max(pk, Math.abs(v)); const g = 0.9 / (pk || 1);
  for (const k in sides) { const x = sides[k], y = x.map(v => v * g), f = name + '_' + k + '.wav', W = wav16raw(y, 48000); fs.writeFileSync(path.join(out, f), W.buf);
    let s2 = 0, p = 0, s0 = 0; for (const q of W.q) { const v = q / 32767; s2 += v * v; p = Math.max(p, Math.abs(v)); } for (const v of x) s0 += v * v;
    fs.appendFileSync(LV, [f, db(g).toFixed(1), db(Math.sqrt(s2 / y.length)).toFixed(1), db(p).toFixed(1), db(Math.sqrt(s0 / x.length) / 20e-6).toFixed(1), (notes && notes[k]) || ''].join('\t') + '\n'); console.log(f); } }
(async () => {
  const b = await chromium.launch();
  const page = async f => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => console.error('page error:', e.message));
    await p.goto('file://' + (f || path.join(ROOT, 'web', 'index.html')) + '#quick'); await p.waitForTimeout(1500); return p; };
  const chg = async (p, id, v) => p.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || o.textContent.includes(v)); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 600)); }, [id, v]);
  const runsOf = (p, how) => p.evaluate(how => { const X = window.__wsnd; X.WSND.dx = 0.02; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), W = JSON.parse(JSON.stringify(A.W));
    if (how.famCore === false && W.mufDims) { delete W.mufDims.por; delete W.mufDims.dh; delete W.mufDims.tw; }
    const S = X.wsndSpec(q, { sys: W, whole: true }), s = S.spec, eng = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null; const E = [];
    for (const rpm of how.rpms) { const o = X.wsndSpeedRun(X.WS, eng, rpm, { dx: 0.02, load: 'wot' }, st); st = o.y.state; E.push(X.wsndEntry({ rec: o.y.rec, rpm, pIn: o.pIn, imep: o.y.imep, Vd: eng.Vd, ve: o.y.ve, mode: 'wot' }, q, S, 'r10')); }
    window.__E = E; return { what: S.what, intakeL: s.intake.segs.map(g => g.L) }; }, how);
  const play = p => p.evaluate(() => { const X = window.__wsnd, E = window.__E; Object.assign(X.SND_IN, { pos: 'off', play: 'ex', lvIn: 0, lvEx: 0, shield: 0, ahead: null, h: null });
    const P = Object.assign({}, X.WSND.play, { pull0: E[0].rpm, pull1: E[E.length - 1].rpm, seconds: 5, listen: Object.assign({}, X.SND_L, { pos: 'behind', behindFt: 6 }), eng: null, noIntake: true });
    const R = X.wsndRender(E, 'pull', P); return Array.from(R.x); });
  if (want.includes('piston')) { const s = {};
    for (const [k, f] of [['before', BEFORE], ['after', null]]) { const p = await page(f); const w = await runsOf(p, { rpms: [2500, 4000, 5500] }); console.log(k, w.what); s[k] = await play(p); await p.close(); }
    writePair('v8_node_choke', s, { before: 'before: the default V8; the collector node as round fourteen left it', after: 'after: the same; the collector node choked where an end would leave it faster than sound (round fifteen, item 2)' }); }
  if (want.includes('vtwin')) { const s = {};
    for (const [k, f] of [['before', BEFORE], ['after', null]]) { const p = await page(f); await chg(p, 'v-mode', 'veh'); await chg(p, 'v-class', 'bike');
      const mk = await p.evaluate(() => [...document.getElementById('v-make').options].map(o => o.value).find(v => /Harley/.test(v))); await chg(p, 'v-make', mk);
      await chg(p, 'v-pick', 'Milwaukee-Eight 107'); await p.waitForTimeout(1200);
      const w = await runsOf(p, { rpms: [1900, 3000, 4500] }); console.log(k, w.what); s[k] = await play(p); await p.close(); }
    writePair('vtwin_piston_work', s, { before: 'before: the 45-degree V-twin preset; the piston work as p_start x dvol dtheta', after: 'after: the same; the work as the mean of the start and end pressures x the exact volume change (round fourteen, item 4a)' }); }
  await b.close(); })();
