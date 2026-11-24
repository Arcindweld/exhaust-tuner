// render7.js (round seven; round six's render6.js with its cases replaced) - the listening files and their levels, written by the SAME script so they cannot drift: every
// WAV this script writes gets its line in levels.txt from the very samples written (RMS and peak in dBFS after the pair's
// gain, and the model's level at the listener before it, dB re 20 uPa), appended in the same step.
//   node tools/sound/snd7/render7.js OUT_DIR [cases: glass,xpipe,valve,cat]   (from the repository root)
// Every case: full-throttle runs on the 20 mm grid, played as a 5 s pull through the page's own sound path (wsndRender,
// which now mixes the intake mouth: sndInMix), heard 6 ft behind the tips. A pair shares one gain (its common peak to 0.9).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { wav16raw } = require('../render_page.js'), { spec: rsSpec } = require('../rs660_stock.js');
const ROOT = path.resolve(__dirname, '..', '..', '..'), out = process.argv[2], want = (process.argv[3] || 'glass,xpipe,valve,cat').split(',');
fs.mkdirSync(out, { recursive: true });
const LV = path.join(out, 'levels.txt');
if (!fs.existsSync(LV)) fs.writeFileSync(LV, '# written by tools/sound/snd7/render7.js with each WAV, from the samples written\n# file\tgain_dB\trms_dBFS\tpeak_dBFS\tmodel_dB_re_20uPa_at_listener\tnote\n');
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
  if (want.includes('glass')) { const p = await page(), s = {};
    await p.evaluate(() => { const c = document.getElementById('m-core'); c.value = 'round'; c.dispatchEvent(new Event('change', { bubbles: true })); });
    for (const k of ['slices', 'line']) { await p.evaluate(k => { window.__wsnd.SND_Q.perf = k; }, k);
      await runsOf(p, { parts: { sys: line({ d: 63.5, L: 3250, mufKind: 'packed', mufDims: { D: 102, L: 584, la: 0, lb: 0, rev: false, type: 'straight' } }), line: true, whole: false }, rpms: [2500, 4000] });
      s['perf_' + k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    writePair('v8_glasspack', s, { perf_slices: 'before: the annulus as separate lumped slices (round six), 4 x 23 in can, round holes 10 % 3 mm, the Mufflers tab packing', perf_line: 'after: the annulus as its own pipe coupled hole by hole (round seven), same can' }); await p.close(); }
  if (want.includes('valve')) { const p = await page(), s = {};
    for (const k of ['closed', 'open']) { await p.evaluate(k => { window.__wsnd.SND_Q.valve = k; }, k);
      await runsOf(p, { parts: { sys: line({ d: 76.2, L: 2500, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers' } }), line: true, whole: false }, rpms: [2500, 4000, 5500] });
      s['valve_' + k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    await p.evaluate(() => { window.__wsnd.SND_Q.valve = 'none'; });
    writePair('v8_valve_bypass', s, { valve_closed: 'a bypass round a generic 179 x 330 mm two-chamber muffler, butterfly closed (10 % leak)', valve_open: 'the same, butterfly open' }); await p.close(); }
  if (want.includes('cat')) { const p = await page(), s = {};
    for (const k of ['off', 'auto']) { await p.evaluate(k => { window.__wsnd.SND_Q.cat = k; }, k);
      await runsOf(p, { parts: { sys: line({ d: 76.2, L: 2500, mufKind: 'chamber', mufDims: { D: 179, L: 330, la: 0, lb: 0, rev: false, type: 'chambered', says: 'two chambers' } }), line: true, whole: false }, rpms: [2500, 4000, 5500] });
      s['cat_' + k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    writePair('v8_converter', s, { cat_off: 'no converter in the sound', cat_auto: 'the Cats tab default converter (200 cpsi high-flow) in the line' }); await p.close(); }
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
    for (const k of ['point', 'mom']) { await p.evaluate(k => { window.__wsnd.SND_Q.xmodel = k; }, k); await runsOf(p, { parts: { sys: W, whole: true }, rpms: [3000, 5600] }); s[k] = (await play(p, { pos: 'off', play: 'ex' })).x; }
    writePair('ls3_xpipe7', s, { point: 'before: the X as one ideal point, both tips the same flow', mom: 'after: each bank straight through, coupled by the momentum-carrying node (round seven default); listener as the page default' }); await p.close(); }
  await b.close(); })();
