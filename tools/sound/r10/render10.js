// render10.js (round ten; round nine's render9.js with its cases replaced) - the listening pairs and their levels, written by
// the SAME script so they cannot drift: every WAV gets its line in levels.txt from the very samples written (RMS and peak in
// dBFS after the pair's gain, and the model's level at the listener before it, dB re 20 uPa).
//   node tools/sound/r10/render10.js OUT_DIR [cases: twin,core]   (from the repository root)
// Every case: full-throttle runs on the 20 mm grid, played as a 5 s pull through the page's own sound path (wsndRender),
// heard 6 ft behind the tips, exhaust only (the intake mouth off, so the pair differs only in what changed). A pair shares
// one gain (its common peak to 0.9). levels.txt keeps the lines of the cases not rendered in this run and replaces the others'.
//   twin: the 2021-24 660 twin preset on its played Stock quiet system, the intake runner 300 mm (11.8 in, the car example the
//         page used before this round) against 200 mm (7.9 in, the middleweight-twin class estimate); 6,000 / 8,000 / 10,400 RPM
//   core: the default V8 at How loud "Race" (the build orders a straight-through packed part), its core the Mufflers tab's
//         (10 % open, 3 mm holes, 1 mm wall: before) against the straight-through family's (25 %, 3 mm, 1.2 mm: after);
//         2,500 / 4,000 / 5,500 RPM
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { wav16raw } = require('../render_page.js');
const ROOT = path.resolve(__dirname, '..', '..', '..'), out = process.argv[2], want = (process.argv[3] || 'twin,core').split(',');
fs.mkdirSync(out, { recursive: true });
const LV = path.join(out, 'levels.txt');
{ const HEAD = '# written by tools/sound/r10/render10.js with each WAV, from the samples written\n# file\tgain_dB\trms_dBFS\tpeak_dBFS\tmodel_dB_re_20uPa_at_listener\tnote\n', PFX = { twin: 'twin660_intake_', core: 'v8_race_straight_core_' };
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
  const page = async () => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => console.error('page error:', e.message));
    await p.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#quick'); await p.waitForTimeout(1500); return p; };
  const chg = async (p, id, v) => p.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || o.textContent.includes(v)); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 600)); }, [id, v]);
  const runsOf = (p, how) => p.evaluate(how => { const X = window.__wsnd; X.WSND.dx = 0.02; X.simInpRefresh(); const q = X.simInp(), A = X.wsndAutoSys(q), W = JSON.parse(JSON.stringify(A.W));
    if (how.famCore === false && W.mufDims) { delete W.mufDims.por; delete W.mufDims.dh; delete W.mufDims.tw; }
    const S = X.wsndSpec(q, { sys: W, whole: true }), s = S.spec, eng = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null; const E = [];
    for (const rpm of how.rpms) { const o = X.wsndSpeedRun(X.WS, eng, rpm, { dx: 0.02, load: 'wot' }, st); st = o.y.state; E.push(X.wsndEntry({ rec: o.y.rec, rpm, pIn: o.pIn, imep: o.y.imep, Vd: eng.Vd, ve: o.y.ve, mode: 'wot' }, q, S, 'r10')); }
    window.__E = E; return { what: S.what, intakeL: s.intake.segs.map(g => g.L) }; }, how);
  const play = p => p.evaluate(() => { const X = window.__wsnd, E = window.__E; Object.assign(X.SND_IN, { pos: 'off', play: 'ex', lvIn: 0, lvEx: 0, shield: 0, ahead: null, h: null });
    const P = Object.assign({}, X.WSND.play, { pull0: E[0].rpm, pull1: E[E.length - 1].rpm, seconds: 5, listen: Object.assign({}, X.SND_L, { pos: 'behind', behindFt: 6 }), eng: null, noIntake: true });
    const R = X.wsndRender(E, 'pull', P); return Array.from(R.x); });
  if (want.includes('twin')) { const p = await page(), s = {};
    await chg(p, 'v-mode', 'veh'); await chg(p, 'v-class', 'bike'); await chg(p, 'v-make', 'Aprilia'); await chg(p, 'v-pick', '2021–24 Aprilia RS 660'); await chg(p, 'q-loud', '1');
    for (const [k, mm] of [['runner300', 300], ['runner200', 200]]) { await p.evaluate(mm => { const e = document.getElementById('f-intl'), imp = !document.getElementById('u-met').getAttribute('aria-pressed') || document.getElementById('u-met').getAttribute('aria-pressed') === 'false'; e.value = String(imp ? mm / 25.4 : mm); e.dispatchEvent(new Event('input', { bubbles: true })); }, mm); await p.waitForTimeout(500);
      const w = await runsOf(p, { rpms: [6000, 8000, 10400] }); console.log(k, JSON.stringify(w.intakeL)); s[k] = await play(p); }
    writePair('twin660_intake', s, { runner300: 'before: the 660 twin on the 4-Stroke tab’s car example intake runner, 300 mm (11.8 in); Stock quiet can; full-throttle pull 6,000-10,400 RPM', runner200: 'after: the middleweight-twin class estimate, 200 mm (7.9 in); the same' }); await p.close(); }
  if (want.includes('core')) { const p = await page(), s = {}; await chg(p, 'q-loud', '5');
    for (const [k, fam] of [['tabcore', false], ['famcore', true]]) { const w = await runsOf(p, { rpms: [2500, 4000, 5500], famCore: fam }); console.log(k, w.what); s[k] = await play(p); }
    writePair('v8_race_straight_core', s, { tabcore: 'before: the default V8, How loud Race, its straight-through part with the Mufflers tab’s core (10 % open, 3 mm holes, 1 mm wall)', famcore: 'after: the same part with the straight-through family’s core (25 % open, 3 mm holes, 1.2 mm wall)' }); await p.close(); }
  await b.close(); })();
