// render4.js (round 4) - plays cached runs (runcache.js) through the page's sound path with or without the engine layer,
// and writes WAVs (48 kHz 16-bit mono, peak-normalised to 0.9) and their info.
//   node tools/sound/round4/render4.js CACHE.json OUT_DIR JOBS.json [--sets SETS.json]
// JOBS.json: [{name, how: hold|show|rev|blip, rpm, seconds, eng: null | 'page' (the page's bundled set for the case) | KEY in
//   SETS.json ('rs660.loo'...), cyc: true|false (the set's cycle statistics), listen: {...SND_L}, ft, blip: {top, hold, lead},
//   set: 'chambered'|'glasspack' (v8muf)}]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { wav16 } = require('../render_page.js'), { mustang } = require('../ablate.js');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [cacheF, out, jobsF] = argv;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const C = JSON.parse(fs.readFileSync(cacheF, 'utf8')), jobs = JSON.parse(fs.readFileSync(jobsF, 'utf8')), sets = opt('--sets') ? JSON.parse(fs.readFileSync(opt('--sets'), 'utf8')) : {};
  const b = await chromium.launch(); const pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => console.error('page error:', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  await pg.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900);
  if (C.kase === 'mustang' || C.kase === 'v8muf') await mustang(pg, chg);
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'pagecases.js'), 'utf8') });
  const info = [];
  for (const J of jobs) {
    const set = J.eng && J.eng !== 'page' ? (k => { const [a, c] = k.split('.'); return sets[a][c === 'loo' ? 'loo' : 'all']; })(J.eng) : null;
    const r = await pg.evaluate(([C, J, set]) => {
      const X = window.__wsnd, dx = C.dx; X.WSND.dx = dx; let E = window.__r4.entries(C); if (C.kase === 'v8muf') E = E.find(z => z.key === (J.set || 'chambered')).runs;
      const S = J.eng === 'page' ? X.ENG_SETS.find(s => s.id === J.engId) : set;
      const L = Object.assign({}, X.SND_L, J.listen || {}), P = Object.assign({}, X.WSND.play, { rpm: J.rpm || E[0].rpm, ft: J.ft || 25, seconds: J.seconds, listen: L, eng: S || null, engCyc: J.cyc !== false });
      let R;
      if (J.how === 'blip' && J.blip) { const ok = E.slice().sort((a, b) => a.rpm - b.rpm), R0 = ok.map(w => X.sndPrep(w, dx, { fine: L.fine, shell: L.shell, flow: L.flow })); R = X.sndBlip3(ok, R0, P, L, X.sndListenFt(P, L) * 0.3048, J.blip); }
      else R = X.wsndRender(J.how === 'blip' ? E : E.filter(e => J.how !== 'hold' || e.rpm === P.rpm || (e.mode || 'idle') === 'idle'), J.how, P);
      const inf = R.info; if (inf.blip && inf.blip.track) inf.blip.track = inf.blip.track.filter((_, i) => i % 4 === 0);
      return { x: Array.from(R.x), info: inf };
    }, [C, J, set]);
    fs.writeFileSync(path.join(out, J.name), wav16(r.x, 48000)); info.push({ name: J.name, job: J, info: r.info }); console.log(J.name, (r.x.length / 48000).toFixed(1) + ' s', r.info.eng ? JSON.stringify(r.info.eng) : '');
  }
  fs.writeFileSync(path.join(out, path.basename(jobsF).replace(/\.json$/, '') + '_info.json'), JSON.stringify(info, null, 1)); await b.close();
})();
