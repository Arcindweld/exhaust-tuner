// render11.js (round eleven; round ten's render10.js with its cases replaced) - the listening pairs and their levels, written by
// the SAME script so they cannot drift: every WAV gets its line in levels.txt from the very samples written (RMS and peak in
// dBFS after the pair's gain, and the model's level at the listener before it, dB re 20 uPa).
//   BEFORE=<the page before the round> node tools/sound/r11/render11.js OUT_DIR [cases: race,res]   (from the repository root)
// Every case: full-throttle runs on the 20 mm grid, played as a 5 s pull through the page's own sound path (wsndRender),
// heard 6 ft behind the tips, exhaust only (the intake mouth off). A pair shares one gain (its common peak to 0.9); each side
// is rendered by its own page (before / after), nothing else changed.
//   race: the default V8 at How loud "Race" (a straight-through packed part, the straight-through family's 25 % open core):
//         the packing filter's loss as the old matrix-exponential solve gave it (before) against the modal solve (after);
//         2,500 / 4,000 / 5,500 RPM
//   res:  the default V8 with the packed resonator on: 4 x 14 in (102 x 356 mm) on every pipe (before) against the size for
//         this build's 2.37 in (60.2 mm) pipe, 3.5 x 14 in (89 x 356 mm), sized by rule (after); 2,500 / 4,000 / 5,500 RPM
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { wav16raw } = require('../render_page.js');
const ROOT = path.resolve(__dirname, '..', '..', '..'), out = process.argv[2], want = (process.argv[3] || 'race,res').split(','), BEFORE = path.resolve(process.env.BEFORE || '');
fs.mkdirSync(out, { recursive: true });
const LV = path.join(out, 'levels.txt');
{ const HEAD = '# written by tools/sound/r11/render11.js with each WAV, from the samples written\n# file\tgain_dB\trms_dBFS\tpeak_dBFS\tmodel_dB_re_20uPa_at_listener\tnote\n', PFX = { race: 'v8_race_packing_solve_', res: 'v8_resonator_size_' };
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
  if (want.includes('race')) { const s = {};
    for (const [k, f] of [['before', BEFORE], ['after', null]]) { const p = await page(f); await chg(p, 'q-loud', '5'); const w = await runsOf(p, { rpms: [2500, 4000, 5500] }); console.log(k, w.what); s[k] = await play(p); await p.close(); }
    writePair('v8_race_packing_solve', s, { before: 'before: the default V8, How loud Race, straight-through part on its family core (25 % open); packing loss from the old matrix-exponential solve', after: 'after: the same; packing loss from the modal solve' }); }
  if (want.includes('res')) { const s = {};
    for (const [k, f] of [['before', BEFORE], ['after', null]]) { const p = await page(f); await chg(p, 'q-res', '1'); const w = await runsOf(p, { rpms: [2500, 4000, 5500] }); console.log(k, w.what); s[k] = await play(p); await p.close(); }
    writePair('v8_resonator_size', s, { before: 'before: the default V8 with the packed resonator, 4 x 14 in (102 x 356 mm) on its 2.37 in (60.2 mm) pipe', after: 'after: the resonator sized for the pipe by rule, 3.5 x 14 in (89 x 356 mm)' }); }
  await b.close(); })();
