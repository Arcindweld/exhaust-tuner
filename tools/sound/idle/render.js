// (copy of irregular/seqrender.js; C.open: the open-headers case) plays a seqcache.js / idle/seq.js case through the page's sound path (wsndRender) with and without the sequence run, writes WAVs
// (48 kHz 16-bit mono, peak-normalised to 0.9) and their info
//   node tools/sound/irregular/seqrender.js CACHE.json OUT_DIR JOBS.json
// JOBS: [{name, how: 'hold', seconds, seq: true|false, eng: null|'rs660'|'outback', where: 'mic'|'behind', seed}]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { wav16 } = require('../render_page.js');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const [cacheF, out, jobsF] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const C = JSON.parse(fs.readFileSync(cacheF, 'utf8')), jobs = JSON.parse(fs.readFileSync(jobsF, 'utf8'));
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  await pg.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900);
  const sameNow = () => pg.evaluate(sp => { const X = window.__wsnd, q = X.simInp(), AS = X.wsndAutoSys(q); return JSON.stringify(X.wsndSpec(q, AS.W ? { sys: AS.W, whole: true } : { line: false, whole: true }).spec) === JSON.stringify(Object.assign({}, sp, { idle: undefined })); }, C.spec);
  if (C.spec && C.kase !== 'rs660' && C.kase !== 'outback' && (C.open || !(await sameNow()))) { const c = C.spec.e.cam;
    await pg.evaluate(c => { const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
      set('f-ivo', c.ivo); set('f-ivc', c.ivc); set('f-evo', c.evo); set('f-evc', c.evc); set('f-camat', 'seat'); }, c); await pg.waitForTimeout(400); }
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'round4', 'pagecases.js'), 'utf8') });
  const info = [];
  for (const J of jobs) {
    const r = await pg.evaluate(([C, J]) => {
      const X = window.__wsnd; X.WSND.dx = C.dx;
      const f64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
      const A = (s, T) => Array.from(new T(f64(s))), rec = R => ({ angle: A(R.angle, Float64Array), time: A(R.time, Float64Array), outs: R.outs.map(q => ({ mdot: A(q.mdot, Float32Array), u: A(q.u, Float32Array), T: A(q.T, Float32Array), rho: A(q.rho, Float32Array) })) });
      if (!window.__seqC) { const m = Object.assign({}, C.idle, { rec: rec(C.idle.rec) });
        let q, S;
        if (C.kase === 'rs660') { const Db = Math.sqrt(4 * 0.010 / 0.33 / Math.PI), dO = 0.040 * Math.sqrt(2), Sb = Math.PI / 4 * Db * Db;
          q = { cyl: 2 }; S = { nIn: 2, whole: true, pack: null, spec: { opt: { phases: [0, 270] } }, label: 'RS 660 stock (est.)', flow: [{ what: 'catalyst into the box', Ac: Math.PI / 4 * 0.085 * 0.085, S: Sb, D: Db, tr: Math.pow(0.058 / Db, 2) * Math.pow(dO / Db, 2) }, { what: 'hole into the second chamber', Ac: Math.PI / 4 * 0.058 * 0.058, S: Sb, D: Db, tr: Math.pow(dO / Db, 2) }] }; }
        else if (C.kase === 'outback') { q = { cyl: 4 }; S = { nIn: 4, whole: true, pack: null, spec: { opt: { phases: C.phases } }, label: 'Outback (OpenWAM spec)' }; }
        else { q = X.simInp(); const AS = X.wsndAutoSys(q); S = X.wsndSpec(q, AS.W && !C.open ? { sys: AS.W, whole: true } : { line: false, whole: true }); S.label = 'V8'; S.same = JSON.stringify(S.spec) === JSON.stringify(Object.assign({}, C.spec, { idle: undefined })); }
        const w = X.wsndEntry(m, q, S, S.label);
        if (C.seq) { const Q = Object.assign({}, C.seq, { raw: { g: A(C.seq.raw.g, Float64Array), t: A(C.seq.raw.t, Float64Array), outs: C.seq.raw.outs.map(o => ({ mdot: A(o.mdot, Float32Array), u: A(o.u, Float32Array), T: A(o.T, Float32Array), rho: A(o.rho, Float32Array) })) } });
          w.seq = X.sndSeqBuild(Q, q, S, w); }
        window.__seqC = { w, same: S.same }; }
      const w = window.__seqC.w, L = Object.assign({}, X.SND_L, J.where === 'mic' ? { pos: 'road', earFt: 0.17, tipFt: 1.0 } : { pos: 'behind', behindFt: 6 }, J.seed ? { seed: J.seed } : {});
      const E = J.eng ? X.ENG_SETS.find(s => s.id === J.eng) : null;
      const P = Object.assign({}, X.WSND.play, { rpm: w.rpm, ft: J.where === 'mic' ? 3 : 25, seconds: J.seconds || 10, listen: L, eng: E, engCyc: true, seq: !!J.seq });
      X.SND_Q.on = J.seq ? 'auto' : 'off';
      const R = X.wsndRender([w], J.how || 'hold', P); X.SND_Q.on = 'auto';
      return { x: Array.from(R.x), info: R.info, same: window.__seqC.same, stats: w.seq ? w.seq.stats : null };
    }, [C, J]);
    let pk = 0; r.x.forEach(v => { pk = Math.max(pk, Math.abs(v)); }); const g = 0.9 / (pk || 1);
    fs.writeFileSync(path.join(out, J.name), wav16(r.x.map(v => v * g), 48000));
    info.push({ name: J.name, job: J, info: r.info, same: r.same, stats: r.stats }); console.log(J.name, (r.x.length / 48000).toFixed(1) + ' s', r.info.seq ? 'sequence ' + JSON.stringify(r.info.seq) : 'no sequence', r.same === false ? 'SPEC DIFFERS' : '');
  }
  fs.writeFileSync(path.join(out, path.basename(jobsF).replace(/\.json$/, '') + '_info.json'), JSON.stringify(info, null, 1)); await b.close();
})();
