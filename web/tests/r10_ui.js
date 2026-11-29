// Round ten (docs/ROUND10_2026-11-24.md): one check group per item, each failing on the page before the round.
//   res    1  the packed resonator flag (QB_RES.on, the Quick control #q-res) is part of the build: a build-sheet row (size in
//            both units, where, how built), the order list, the traveller's joints, the back-pressure budget, Quick's note,
//            saved with a project, shown when printing
//   muf    2  the preview's first line says which muffler is played: the ordered part's case with the assumed layout for
//            its type, or (round eighteen) the representative chambered layout in the stated case, not the part ordered
//   bike   3  a motorcycle's intake length and cam default per class, shown as an ESTIMATE with range, source and
//            "measure yours"; a typed value wins; car presets keep their inputs
//   r41    4  the bike stationary panel reads the test as written (hold, then the closed-throttle fall to idle, the
//            highest fast reading), shows the hold and the maximum
//   leak   5  the closed valve's leak from a measured plate-to-bore gap (4 x gap / bore) as an Expert input
//   eng    6  the big-block presets are not shown under the small-block Chevy's engine name
//   fold   7  the traveller's sections fold to one line each; expand all and printing open them
//   node tests/r10_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
(async () => {
  const b = await chromium.launch();
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async (w, hash) => { const ctx = await b.newContext({ viewport: { width: w || 1280, height: 900 } }); const pg = await ctx.newPage();
    pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };
  const pick = async (pg, cls, name) => pg.evaluate(async ([cls, name]) => { const w = t => new Promise(r => setTimeout(r, t));
    const c = document.getElementById('v-class'); if (cls && c) { const o = [...c.options].find(o => o.textContent.includes(cls)); if (o) { c.value = o.value; c.dispatchEvent(new Event('change', { bubbles: true })); await w(300); } }
    const s = document.getElementById('v-pick'); const o = [...s.options].find(o => o.textContent.includes(name)); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await w(1200); return true; }, [cls, name]);

  // ---------- 1 ----------
  if (want('res')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const R = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), out = {};
      const el = document.getElementById('q-res'); out.control = !!el && el.tagName === 'SELECT';
      const Lg = window.__legal; if (!Lg || !Lg.QB_RES) return out;
      Lg.QB_RES.on = true; if (el) el.dispatchEvent(new Event('change', { bubbles: true })); else window.dispatchEvent(new Event('resize'));
      location.hash = 'sound'; await w(300); location.hash = 'quick'; await w(800);
      out.ctlOn = !!el && el.value === '1';
      const li = [...document.querySelectorAll('#panel-quick ol.sheet li')].find(l => /^Packed resonator/.test(l.dataset.part || ''));
      out.row = li ? li.textContent : null;
      out.buy = [...document.querySelectorAll('#panel-quick ul.buy li')].map(l => l.dataset.item).filter(t => /resonator/i.test(t || ''));
      out.joints = [...document.querySelectorAll('#panel-quick table.jobj td')].map(t => t.textContent).filter(t => /packed resonator/i.test(t));
      out.steps = [...document.querySelectorAll('#panel-quick ol.steps li')].map(l => l.textContent).filter(t => /packed resonator/i.test(t));
      const n = document.getElementById('q-res-on'); out.note = n ? n.textContent : null;
      const Q = window.__quick, p = Q.quickParams(), r = Q.calcQuick(p), sh = Q.quickSheet(p, r); out.text = /Packed resonator/.test(Q.sheetText(sh));
      location.hash = 'mufflers'; await w(800);
      const bud = document.querySelector('#m-bud-tab tr[data-k="res"]'); out.bud = bud ? bud.textContent : null;
      location.hash = 'quick'; await w(500);
      return out; });
    ok(R.control, 'res: Quick has a "Packed resonator in the line" control (#q-res)');
    ok(R.ctlOn, 'res: QB_RES.on = true sets the Quick control');
    ok(R.row && /\d\.\d+ in \(\d+\.\d mm\) ID shell|\d+\.\d mm \(\d\.\d+ in\) ID shell/.test(R.row) &&   // (round eleven, item 4) the shell is sized by the pipe (3.5 in, 88.9 mm, on the default 2.37 in pipe; r11_ui res checks the size)
       /14(\.0)? in \(356 mm\)|356 mm \(14/.test(R.row) && /ahead of the muffler/.test(R.row) && /perforated core/.test(R.row) && /packing/.test(R.row) && /shell/.test(R.row), 'res: the build sheet has a packed resonator row with its size in both units, where it goes and how it is built (' + (R.row || 'none').slice(0, 160) + ')');
    ok(R.buy && R.buy.length >= 3, 'res: the order list has the shell, the perforated core and the packing (' + (R.buy || []).join(', ') + ')');
    ok(R.joints && R.joints.length >= 1, 'res: the traveller numbers its joints (' + (R.joints || []).join(' | ').slice(0, 120) + ')');
    ok(R.steps && R.steps.length === 1, 'res: the build order has its step');
    ok(R.text, 'res: the copied build sheet text has it');
    ok(R.bud && /Packed resonator/.test(R.bud), 'res: the back-pressure budget has a packed resonator row (' + (R.bud || 'none') + ')');
    ok(R.note && /on the build sheet/.test(R.note) && !/not on the build sheet|add it to your parts by hand/.test(R.note), 'res: Quick’s note says it is on the sheet (' + (R.note || 'none').slice(0, 120) + ')');
    // saved with a project, and loaded back off when the project has it off
    const P = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)); const el = document.getElementById('q-res'); if (!el || !window.__proj) return { none: true };
      const snap = window.__proj.snapshot('r10'); el.value = '0'; el.dispatchEvent(new Event('change', { bubbles: true })); await w(300);
      window.__proj.apply(snap); await w(800); const on = el.value === '1'; return { saved: snap.vals['q-res'] && snap.vals['q-res'].v, on }; });
    ok(!P.none && P.saved === '1' && P.on, 'res: the control is saved with a project and loads back (' + JSON.stringify(P) + ')');
    // printing shows the row
    const pr = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)); window.dispatchEvent(new Event('beforeprint')); await w(300);
      const li = [...document.querySelectorAll('#panel-quick ol.sheet li')].find(l => /^Packed resonator/.test(l.dataset.part || ''));
      let vis = false; if (li) { const r = li.getBoundingClientRect(); vis = r.height > 0 && getComputedStyle(li).display !== 'none'; let e = li; while (e) { if (e.tagName === 'DETAILS' && !e.open) vis = false; e = e.parentElement; } }
      window.dispatchEvent(new Event('afterprint')); return vis; });
    await pg.emulateMedia({ media: 'print' });
    const pv = await pg.evaluate(() => { const li = [...document.querySelectorAll('#panel-quick ol.sheet li')].find(l => /^Packed resonator/.test(l.dataset.part || '')); return !!li && li.getBoundingClientRect().height > 0; });
    await pg.emulateMedia({ media: 'screen' });
    ok(pr && pv, 'res: printing shows the resonator row');
    await ctx.close();
  }

  // ---------- 2 ----------
  if (want('muf')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const say = async () => pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); const A = q ? X.wsndAutoSys(q) : null; return A ? { say: A.mufSay || '', kind: A.W && A.W.mufKind, dims: A.W && A.W.mufDims } : null; });
    const d0 = await say();
    ok(d0 && /^The muffler played is the one the build sheet orders, Flowmaster 40 Series/.test(d0.say) && /9\.75 × 4 × 13 in \(248 × 102 × 330 mm\)/.test(d0.say) && /assumed layout for its type/.test(d0.say), 'muf: the default build plays its ordered chambered part’s published case, said with "assumed layout for its type" (' + (d0 && d0.say || '').slice(0, 200) + ')');
    await pg.evaluate(async () => { const el = document.getElementById('q-loud'); el.value = '5'; el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 800)); });
    const d4 = await say();
    ok(d4 && d4.kind === 'packed' && d4.dims && Math.abs(d4.dims.por - 0.25) < 1e-9 && d4.dims.dh === 3 && /straight-through, packed: a perforated core 25 % open/.test(d4.say), 'muf: a straight-through part plays its family’s core (25 % open, 3 mm holes), said so (' + (d4 && d4.say || '').slice(0, 220) + ')');
    await pg.evaluate(async () => { const el = document.getElementById('q-loud'); el.value = '3'; el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 500)); });
    await pick(pg, '', 'Camaro SS 350');
    const dc = await say();
    // (round eighteen, changed expectation) a chambered part with no published case plays the representative chambered layout in the
    // Mufflers tab's case (the chambered stand-in), not an empty chamber: the line says so, that it is not validated, and the part it is not
    ok(dc && /^The muffler played is a representative chambered layout in the stated 6\.00 in \(152\.4 mm\) × 14\.0 in \(356 mm\) case/.test(dc.say) && /not that of the Flowmaster 50 Series Delta Flow/.test(dc.say) && /not validated/.test(dc.say) && /width is not in the catalogue/.test(dc.say), 'muf: a part with no published case: "a representative chambered layout in the stated case … not that of the part ordered" (' + (dc && dc.say || '').slice(0, 200) + ')');
    // the preview's message says it in its first line (one wave run)
    const pm = await pg.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(x => /Hear a quick preview/.test(x.textContent)); if (!b) return { none: true }; b.click();
      const t0 = Date.now(); while (Date.now() - t0 < 240000) { const m = document.getElementById('wsnd-msg'); if (m && /Quick preview: your build/.test(m.textContent)) return { t: m.textContent }; await new Promise(r => setTimeout(r, 500)); } return { t: (document.getElementById('wsnd-msg') || {}).textContent || 'timeout' }; });
    ok(pm.t && /^(Pipe length not entered: [^.]*?\(\d[\d,]* mm\)[^.]*\. )?The muffler played is a representative chambered layout in the stated/.test(pm.t), 'muf: the preview’s first line names the representative chambered layout (round eighteen) (' + (pm.t || '').slice(0, 220) + ')');
    await ctx.close();
  }

  // ---------- 3 ----------
  if (want('bike')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const car = await pg.evaluate(() => { const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); return { L: q.intakeL, ivo: q.ivo }; });
    ok(Math.abs(car.L - 300) < 0.01 && car.ivo === null, 'bike: the default car keeps the 300 mm (11.8 in) runner and its cam estimate (' + JSON.stringify(car) + ')');
    const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || o.textContent.includes(v)); if (!o) return false; e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 500)); return true; }, [id, v]);
    const read = async () => pg.evaluate(async () => { location.hash = 'four-stroke'; await new Promise(r => setTimeout(r, 600)); const X = window.__wsnd; X.simInpRefresh(); const q = X.simInp();
      const h = id => { const e = document.getElementById(id); return e && !e.hidden ? e.textContent : null; };
      return { L: q.intakeL, cam: [q.ivo, q.ivc, q.evo, q.evc], field: document.getElementById('f-intl').value, hin: h('f-bikein-hint'), hcam: h('f-bikecam-hint') }; });
    await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Yamaha'); await chg('v-pick', '2014+ Yamaha MT-07');
    const mt = await read();
    ok(Math.abs(mt.L - 200) < 0.01 && /ESTIMATE/.test(mt.hin || '') && /7\.9 in \(200 mm\)/.test(mt.hin) && /5\.9 to 11\.8 in \(150 to 300 mm\)/.test(mt.hin) && /derived/.test(mt.hin) && /Measure yours/.test(mt.hin), 'bike: a middleweight twin runs a 200 mm (7.9 in) intake, shown as an ESTIMATE with its range, its source tag and "Measure yours" (' + (mt.hin || 'none').slice(0, 140) + ')');
    ok(mt.cam[0] === 28 && mt.cam[1] === 58 && mt.cam[2] === 48 && mt.cam[3] === 28 && /ESTIMATE/.test(mt.hcam || '') && /checking height not stated/.test(mt.hcam) && /Measure yours/.test(mt.hcam) && /Kawasaki/.test(mt.hcam), 'bike: the mild twin runs the class cam 28 / 58 / 48 / 28 with the checking-height caveat (' + JSON.stringify(mt.cam) + ')');
    await pg.click('#m-expert'); await pg.waitForTimeout(400);
    await pg.fill('#f-intl', String(+(250 / 25.4).toFixed(4))); await pg.press('#f-intl', 'Tab'); await pg.waitForTimeout(600);
    const typed = await read();
    ok(Math.abs(typed.L - 250) < 0.5, 'bike: a typed intake length wins (' + typed.L + ' mm)');
    await chg('v-make', 'Aprilia'); await chg('v-pick', '2021–24 Aprilia RS 660');
    const rs = await read();
    ok(rs.cam[0] === null && rs.cam[1] === null && rs.cam[2] === 60 && rs.cam[3] === null && /high-output twin/.test(rs.hcam || '') && /Measure yours/.test(rs.hcam || ''), 'bike: the high-output RS 660 keeps the fallback cam, said so, with "Measure yours" (' + JSON.stringify(rs.cam) + ')');
    await ctx.close();
  }

  // ---------- 5 ----------
  if (want('leak')) {
    const { ctx, pg } = await fresh(1280, 'sound');
    await pg.click('#m-expert'); await pg.waitForTimeout(400); await pg.click('#u-met'); await pg.waitForTimeout(400);
    const blank = await pg.evaluate(() => { const h = document.getElementById('wsnd-vgap-hint'), R = window.__r10; return { has: !!document.getElementById('wsnd-vgap'), h: h ? h.textContent : null, f: R && R.vleakOf ? R.vleakOf(63.5).f : null }; });
    ok(blank.has && /ASSUMPTION/.test(blank.h || '') && /10 %/.test(blank.h) && /0\.01 %/.test(blank.h) && /20 %/.test(blank.h) && Math.abs(blank.f - 0.10) < 1e-12, 'leak: blank, the closed valve stays the assumed 10 %, labelled an assumption with the range (' + (blank.h || 'none').slice(0, 120) + ')');
    if (blank.has) { await pg.fill('#wsnd-vgap', '0.5'); await pg.press('#wsnd-vgap', 'Tab'); await pg.waitForTimeout(600); }
    const g = await pg.evaluate(() => { const h = document.getElementById('wsnd-vgap-hint'); return { h: h ? h.textContent : null, f: window.__r10 && window.__r10.vleakOf ? window.__r10.vleakOf(63.5).f : NaN }; });
    ok(Math.abs(g.f - 4 * 0.5 / 63.5) < 1e-9 && /4 × gap ÷ bore = 4 × 0\.50 mm/.test(g.h || ''), 'leak: a measured 0.5 mm (0.020 in) gap gives 4 × gap ÷ bore (3.1 % in a 63.5 mm, 2.5 in, bore), the arithmetic on the page (' + (g.h || 'none').slice(0, 160) + ')');
    await ctx.close();
  }

  // ---------- 6 ----------
  if (want('eng')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const L = [['1967–69 Chevrolet Camaro SS 396 (L78)', /^Chevy big-block V8/, false], ['1969 Chevrolet Camaro COPO 427 (L72)', /^Chevy big-block V8/, false], ['1970 Chevrolet Chevelle SS 454 (LS6)', /^Chevy big-block V8/, false],
      ['1969 Pontiac GTO Ram Air IV (400)', /^Pontiac V8/, false], ['1968 Dodge Charger R/T (440 Magnum)', /^Chrysler big-block V8/, true], ['1970 Plymouth Hemi ’Cuda 426', /^Chrysler 426 Hemi V8/, true]];
    for (const [nm, re, asm] of L) { await pick(pg, '', nm);
      const r = await pg.evaluate(() => { const e = document.getElementById('q-eng'), X = window.__wsnd; X.simInpRefresh(); const q = X.simInp(); return { en: e.options[e.selectedIndex].text, cyl: q && q.cyl }; });
      ok(re.test(r.en) && !/small-block Chevy/.test(r.en) && /1-8-4-3-6-5-7-2/.test(r.en) && (!asm || /assumed/.test(r.en)) && r.cyl === 8, 'eng: ' + nm + ' is "' + r.en + '"'); }
    await ctx.close();
  }

  // ---------- 7 ----------
  if (want('fold')) {
    const { ctx, pg } = await fresh(400, 'quick');
    await pg.waitForTimeout(800);
    const F = await pg.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), q = () => [...document.querySelectorAll('#panel-quick details.qfold[data-qf^="trav-"]')];
      const H = () => document.getElementById('panel-quick').getBoundingClientRect().height;
      const d0 = q(), closed = d0.filter(d => !d.open).length, sum = d0.map(d => d.querySelector('summary').getBoundingClientRect().height), h0 = H();
      const tblInFold = !!document.querySelector('#panel-quick details.qfold table.jobj') && !document.querySelector('#panel-quick ol.sheet') .closest('details.qfold');
      window.__expandAll(true); await w(400); const openAll = q().every(d => d.open), h1 = H(); window.__expandAll(false); await w(400);
      const back = q().every(d => !d.open);
      window.dispatchEvent(new Event('beforeprint')); await w(200); const pr = q().every(d => d.open); window.dispatchEvent(new Event('afterprint')); await w(200);
      return { n: d0.length, closed, sumMax: Math.max(0, ...sum), h0: Math.round(h0), h1: Math.round(h1), openAll, back, pr, tblInFold }; });
    ok(F.n >= 6 && F.closed === F.n, 'fold: the traveller’s sections fold, closed to start (' + F.closed + ' of ' + F.n + ')');
    ok(F.n && F.sumMax <= 90, 'fold: each folded section is a short line or two at 400 px (tallest summary ' + Math.round(F.sumMax) + ' px)');
    ok(F.tblInFold, 'fold: the joints table is behind a fold, the build sheet’s cut list is not');
    ok(F.n > 0 && F.openAll && F.h1 > F.h0, 'fold: "expand all" (__expandAll) opens every traveller fold (' + F.h0 + ' -> ' + F.h1 + ' px)');
    ok(F.n > 0 && F.back, 'fold: and closing expand-all closes them again');
    ok(F.n > 0 && F.pr, 'fold: printing opens every traveller fold');
    console.log('INFO Quick at 400 px: ' + F.h0 + ' px folded, ' + F.h1 + ' px expanded');
    await ctx.close();
  }

  // ---------- 4 ----------
  if (want('r41')) {
    const { ctx, pg } = await fresh(1280, 'quick');
    const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || o.textContent.includes(v)); if (!o) return false; e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 500)); return true; }, [id, v]);
    await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia'); await chg('v-pick', '2021–24 Aprilia RS 660'); await chg('q-loud', '1');
    await pg.evaluate(() => { const Lg = window.__legal; Lg.where('eu'); window.__wsnd.WSND.sets = []; Lg.LEGAL.res = null; location.hash = 'quick'; }); await settle(pg);
    await pg.click('#q-legal-run'); await pg.waitForTimeout(1000);
    const R = await pg.evaluate(() => new Promise(res => { const Lg = window.__legal, t0 = Date.now();
      const t = setInterval(() => { if (Lg.LEGAL.busy && Date.now() - t0 < 600000) return; clearInterval(t); const r = Lg.LEGAL.res; location.hash = 'sound';
        setTimeout(() => { const rel = document.getElementById('legal-release'); res({ ev: r && r.ev || null, html: Lg.html(), rel: rel ? rel.textContent : '', secs: (Date.now() - t0) / 1000 }); }, 800); }, 500); }));
    console.log('INFO r41 event: ' + JSON.stringify(R.ev) + ' in ' + R.secs.toFixed(0) + ' s');
    ok(R.ev && Number.isFinite(R.ev.hold) && Number.isFinite(R.ev.max) && R.ev.max >= R.ev.hold - 0.01, 'r41: the check models the test as written, the hold and then the release, and keeps the highest (' + JSON.stringify(R.ev) + ')');
    ok(/the highest over the hold and the release \(hold \d+\)/.test(R.html) && /hold \d+ dB\(A\); highest over the hold and the release \d+ dB\(A\)/.test(R.rel), 'r41: the panel shows both figures, the hold and the highest with the release (' + R.rel.slice(0, 200) + ')');
    ok(/Cannot show a pass/.test(R.html) && !/>Well under</.test(R.html), 'r41: a bike still reads "Cannot show a pass"');
    await ctx.close();
  }

  console.log('\n' + pass + ' PASS, ' + fails.length + ' FAIL');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
