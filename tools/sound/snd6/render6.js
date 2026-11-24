// render6.js (round six) - the listening files and their levels, written by the SAME script so they cannot drift: every
// WAV this script writes gets its line in levels.txt from the very samples written (RMS and peak in dBFS after the pair's
// gain, and the model's level at the listener before it, dB re 20 uPa), appended in the same step.
//   node tools/sound/snd6/render6.js OUT_DIR [cases: rs660,v8,glass,xpipe,muf]   (from the repository root)
// Every case: full-throttle runs on the 20 mm grid, played as a 5 s pull through the page's own sound path (wsndRender,
// which now mixes the intake mouth: sndInMix), heard 6 ft behind the tips. A pair shares one gain (its common peak to 0.9).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { wav16raw } = require('../render_page.js'), { spec: rsSpec } = require('../rs660_stock.js');
const ROOT = path.resolve(__dirname, '..', '..', '..'), out = process.argv[2], want = (process.argv[3] || 'rs660,v8,glass,xpipe,muf').split(',');
fs.mkdirSync(out, { recursive: true });
const LV = path.join(out, 'levels.txt');
if (!fs.existsSync(LV)) fs.writeFileSync(LV, '# written by tools/sound/snd6/render6.js with each WAV, from the samples written\n# file\tgain_dB\trms_dBFS\tpeak_dBFS\tmodel_dB_re_20uPa_at_listener\tnote\n');
const db = v => 20 * Math.log10(Math.max(1e-12, v));
function writePair(name, sides, notes) { let pk = 0; for (const k in sides) for (const v of sides[k]) pk = Math.max(pk, Math.abs(v)); const g = 0.9 / (pk || 1);
  for (const k in sides) { const x = sides[k], y = x.map(v => v * g), f = name + '_' + k + '.wav', W = wav16raw(y, 48000); fs.writeFileSync(path.join(out, f), W.buf);
    // the levels from the very int16 samples written (wav16raw does not rescale; the old wav16 did, per file)
    let s2 = 0, p = 0, s0 = 0; for (const q of W.q) { const v = q / 32767; s2 += v * v; p = Math.max(p, Math.abs(v)); } for (const v of x) s0 += v * v;
    fs.appendFileSync(LV, [f, db(g).toFixed(1), db(Math.sqrt(s2 / y.length)).toFixed(1), db(p).toFixed(1), db(Math.sqrt(s0 / x.length) / 20e-6).toFixed(1), (notes && notes[k]) || ''].join('\t') + '\n'); console.log(f); } }
(async () => {
  const b = await chromium.launch();
  const page = async () => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => console.error('page error:', e.message));
    await p.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#sound'); await p.waitForTimeout(1000); return p; };
  // runs of a spec at full throttle -> entries (in the page)
  const runsOf = (p, how) => p.evaluate(how => { const X = window.__wsnd; X.WSND.dx = 0.02; const q = X.simInp(); let S, s;
    if (how.rs) { s = how.rs; S = { nIn: 2, whole: true, pack: null, spec: { opt: { phases: [0, 270] } }, flow: [] }; }
    else { S = X.wsndSpec(q, how.parts); s = S.spec; }
    const eng = X.WS.makeEngine(s.e, s.intake, s.exhaust, s.opt); let st = null; const E = [];
    for (const rpm of how.rpms) { const o = X.wsndSpeedRun(X.WS, eng, rpm, { dx: 0.02, load: 'wot' }, st); st = o.y.state;
      E.push(X.wsndEntry({ rec: o.y.rec, rpm, pIn: o.pIn, imep: o.y.imep, Vd: eng.Vd, ve: o.y.ve, mode: 'wot' }, how.rs ? { cyl: 2 } : q, S, 'r6')); }
    window.__E = E; return { what: S.what || 'RS 660 stock estimate', n: E.length }; }, how);
  const play = (p, o) => p.evaluate(o => { const X = window.__wsnd, E = window.__E; Object.assign(X.SND_IN, { pos: o.pos || 'auto', play: o.play || 'both', lvIn: 0, lvEx: 0, shield: 0, ahead: null, h: null });
    const P = Object.assign({}, X.WSND.play, { pull0: E[0].rpm, pull1: E[E.length - 1].rpm, seconds: 5, listen: Object.assign({}, X.SND_L, { pos: 'behind', behindFt: 6 }), eng: null });
    const R = X.wsndRender(E, 'pull', P); return { x: Array.from(R.x), info: R.info.intake || null }; }, o);
  const line = o => Object.assign({ on: true, muf: 1, mufKind: 'volume', tail: 300, fix: 'none', x: 0, qL: 0, qd: 0, hV: 0, hL: 0, hd: 0, par: 'none', px: 0, xo: 'none', d: 63.5, L: 2000 }, o);
  if (want.includes('rs660')) { const p = await page(); await runsOf(p, { rs: rsSpec(false), rpms: [3000, 4500, 6000] }); const s = {}, n = {};
    for (const k of ['ex', 'in', 'both']) { const r = await play(p, { pos: 'seat', play: k }); s[k] = r.x; n[k] = r.info ? (r.info.heard ? 'intake ' + r.info.where + ', ' + r.info.dM + ' m, intake re exhaust ' + r.info.inReEx_dB + ' dB' : 'intake ' + r.info.why) : ''; }
    writePair('rs660_wot_pull', s, n); await p.close(); }
  if (want.includes('v8')) { const p = await page(); await p.evaluate(() => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q); window.__AW = A.W; });
    await p.evaluate(() => { window.__parts = { sys: window.__AW, whole: true }; });
    const parts = await p.evaluate(() => window.__parts); await runsOf(p, { parts, rpms: [2500, 4000, 5500] }); const s = {}, n = {};
    for (const k of ['ex', 'in', 'both']) { const r = await play(p, { pos: 'bay', play: k }); s[k] = r.x; n[k] = r.info ? (r.info.heard ? 'intake ' + r.info.where + ', ' + r.info.dM + ' m, intake re exhaust ' + r.info.inReEx_dB + ' dB' : 'intake ' + r.info.why) : ''; }
    writePair('v8_wot_pull', s, n); await p.close(); }
  if (want.includes('glass')) { const p = await page(), s = {};
    for (const [k, por, ph] of [['roundhole_10pct', 10, 3], ['louvred_3pct', 3, 2.97]]) {
      await p.evaluate(([por, ph]) => { const c = document.getElementById('m-core'); c.value = por === 3 ? 'louvre' : 'round'; c.dispatchEvent(new Event('change', { bubbles: true })); }, [por, ph]);   // the Mufflers tab's own core-pattern rule sets 3 % / 2.97 mm / 1 mm or 10 % / 3 mm / 1 mm
      console.log('core', await p.evaluate(() => { const X = window.__wsnd; return ['m-por', 'm-ph', 'm-pw', 'm-pack'].map(X.val).join(' '); }));
      await runsOf(p, { parts: { sys: line({ d: 63.5, L: 3250, mufKind: 'packed', mufDims: { D: 102, L: 584, la: 0, lb: 0, rev: false, type: 'straight' } }), line: true, whole: false }, rpms: [2500, 4000] });
      s[k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    writePair('v8_glasspack', s, { roundhole_10pct: 'Thrush-size 4 x 23 in can, the Mufflers tab packing, round holes 10 % open 3 mm', louvred_3pct: 'the same can, louvred core 3 % open, 2.97 mm effective' }); await p.close(); }
  if (want.includes('muf')) { const p = await page(), s = {};
    for (const [k, ty, says] of [['chambered', 'chambered', 'two chambers'], ['threepass_generic', 'turbo', '']]) {
      await runsOf(p, { parts: { sys: line({ d: 63.5, L: 2000, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: ty, says } }), line: true, whole: false }, rpms: [2500, 4000] });
      s[k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    writePair('v8_muffler', s, { chambered: 'generic two-chamber 179 x 330 mm', threepass_generic: 'the same case as the generic turbo-style layout (two reversing chambers; not the published perforated three-pass)' }); await p.close(); }
  if (want.includes('xpipe')) { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => console.error('page error:', e.message));
    const chg = async (id, v) => { await p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await p.waitForTimeout(250); };
    const go = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(400); };
    await p.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#quick'); await p.waitForTimeout(1200);
    await go('quick'); await chg('v-mode', 'veh'); await chg('v-class', 'car'); await chg('v-make', 'Chevrolet');
    const v = await p.evaluate(() => { const o = [...document.getElementById('v-pick').options].find(o => /Corvette C6 \(LS3\)/.test(o.text)); return o ? o.value : null; });
    await chg('v-pick', v); await chg('q-sys', '170'); await p.click('button[data-qapply]'); await p.waitForTimeout(900);
    await go('four-stroke'); await chg('f-cr', '0.68'); await chg('f-er', '1'); await go('headers'); await chg('h-grp', 'bank'); await go('sound');
    const W = line({ d: 72.9, L: 2600, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers', w: 247.65, h: 101.6 }, xo: 'quick', xoC: { type: 'x', pos: 700, dc: 72.9, tube: 100, name: 'X-pipe' } });
    const s = {};
    for (const [k, xl] of [['point', 0], ['crossing_120mm', 0.12]]) { await p.evaluate(xl => { window.__wsnd.SND_Q.xlen = xl; }, xl); await runsOf(p, { parts: { sys: W, whole: true }, rpms: [3000, 5600] }); s[k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    writePair('ls3_xpipe', s, { point: 'X as one ideal node; both tips carry the same flow, heard from the centre line', crossing_120mm: 'X with a 120 mm crossing (two nodes); both tips still the same flow' }); await p.close(); }
  await b.close(); })();
