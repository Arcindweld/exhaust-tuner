// render5.js (round 5) - before/after listening pairs at the SAME gain within a pair (the pair's common peak to 0.9), from
// runcache.js run sets (kind 'runs') or idle/seq.js sequence caches (kind 'seq'), through the page's own sound path;
// each side sets the monopole source (SND_L.src: 'mass' before, 'volume' after) before its entries are made.
//   node tools/sound/snd5/render5.js OUT_DIR JOBS.json
// JOBS: [{name, how: hold|blip, rpm, seconds, eng: null|id, where: 'mic'|'behind', set (v8muf key), blip: {top,hold,lead},
//   before: {cache, kind, src}, after: {cache, kind, src}}]; writes NAME_before.wav, NAME_after.wav and JOBS_info.json
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { wav16 } = require('../render_page.js'), { mustang } = require('../ablate.js');
const ROOT = path.resolve(__dirname, '..', '..', '..'), [out, jobsF] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true }); const jobs = JSON.parse(fs.readFileSync(jobsF, 'utf8')), info = [];
  const b = await chromium.launch(); let pg = null, pgV8 = null;
  const chg = p => async (id, v) => { await p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await p.waitForTimeout(250); };
  const page = async v8 => { if (v8 && pgV8) return pgV8; if (!v8 && pg) return pg; const p = await (await b.newContext()).newPage(); p.on('pageerror', e => console.error('page error:', e.message));
    await p.goto('file://' + path.join(ROOT, 'web', 'index.html') + '#four-stroke'); await p.waitForTimeout(900); if (v8) await mustang(p, chg(p));
    await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'round4', 'pagecases.js'), 'utf8') }); if (v8) pgV8 = p; else pg = p; return p; };
  for (const J of jobs) { const sides = {};
    for (const side of ['before', 'after']) { const D = J[side], C = JSON.parse(fs.readFileSync(D.cache, 'utf8')), v8 = C.kase === 'mustang' || C.kase === 'v8muf' || (D.kind === 'seq' && C.kase !== 'rs660' && C.kase !== 'outback'), p = await page(v8);
      sides[side] = await p.evaluate(([C, J, D]) => { const X = window.__wsnd; X.WSND.dx = C.dx; X.SND_L.src = D.src || 'volume';
        const L = Object.assign({}, X.SND_L, J.where === 'mic' ? { pos: 'road', earFt: 0.17, tipFt: 1.0 } : { pos: 'behind', behindFt: 6 });
        const Eset = J.eng ? X.ENG_SETS.find(s => s.id === J.eng) : null; let R, stats = null;
        if (D.kind === 'seq') { const f64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, A = (s, T) => Array.from(new T(f64(s)));
          const rec = R => ({ angle: A(R.angle, Float64Array), time: A(R.time, Float64Array), outs: R.outs.map(q => ({ mdot: A(q.mdot, Float32Array), u: A(q.u, Float32Array), T: A(q.T, Float32Array), rho: A(q.rho, Float32Array) })) });
          const m = Object.assign({}, C.idle, { rec: rec(C.idle.rec) }); let q, S;
          if (C.kase === 'rs660') { const Db = Math.sqrt(4 * 0.010 / 0.33 / Math.PI), dO = 0.040 * Math.sqrt(2), Sb = Math.PI / 4 * Db * Db; q = { cyl: 2 }; S = { nIn: 2, whole: true, pack: null, spec: { opt: { phases: [0, 270] } }, flow: [{ what: 'catalyst into the box', Ac: Math.PI / 4 * 0.085 * 0.085, S: Sb, D: Db, tr: Math.pow(0.058 / Db, 2) * Math.pow(dO / Db, 2) }, { what: 'hole into the second chamber', Ac: Math.PI / 4 * 0.058 * 0.058, S: Sb, D: Db, tr: Math.pow(dO / Db, 2) }] }; }
          else if (C.kase === 'outback') { q = { cyl: 4 }; S = { nIn: 4, whole: true, pack: null, spec: { opt: { phases: C.phases } } }; }
          else { q = X.simInp(); const AS = X.wsndAutoSys(q); S = X.wsndSpec(q, AS.W ? { sys: AS.W, whole: true } : { line: false, whole: true }); }
          const w = X.wsndEntry(m, q, S, 'seq'); const Q = Object.assign({}, C.seq, { raw: { g: A(C.seq.raw.g, Float64Array), t: A(C.seq.raw.t, Float64Array), outs: C.seq.raw.outs.map(o => ({ mdot: A(o.mdot, Float32Array), u: A(o.u, Float32Array), T: A(o.T, Float32Array), rho: A(o.rho, Float32Array) })) } });
          w.seq = X.sndSeqBuild(Q, q, S, w); stats = w.seq.stats;
          const P = Object.assign({}, X.WSND.play, { rpm: w.rpm, ft: J.where === 'mic' ? 3 : 25, seconds: J.seconds || 10, listen: L, eng: Eset, engCyc: true, seq: true });
          X.SND_Q.on = 'auto'; R = X.wsndRender([w], 'hold', P); }
        else { let E = window.__r4.entries(C); if (C.kase === 'v8muf') E = E.find(z => z.key === (J.set || 'chambered')).runs;
          const P = Object.assign({}, X.WSND.play, { rpm: J.rpm || E[0].rpm, ft: J.where === 'mic' ? 3 : 25, seconds: J.seconds, listen: L, eng: Eset, engCyc: true });
          X.SND_Q.on = 'off';
          if (J.how === 'blip') { const ok = E.slice().sort((a, b) => a.rpm - b.rpm), R0 = ok.map(w => X.sndPrep(w, C.dx, { fine: L.fine, shell: L.shell, flow: L.flow })); R = X.sndBlip3(ok, R0, P, L, X.sndListenFt(P, L) * 0.3048, J.blip); }
          else if (J.how === 'blip') R = X.wsndRender(E, 'blip', P);
          else R = X.wsndRender(E.filter(e => e.rpm === P.rpm && (!J.mode || (e.mode || 'idle') === J.mode)), 'hold', P);
          X.SND_Q.on = 'auto'; }
        X.SND_L.src = 'volume'; const inf = R.info; if (inf.blip && inf.blip.track) inf.blip.track = inf.blip.track.filter((_, i) => i % 8 === 0);
        let s2 = 0; for (const v of R.x) s2 += v * v; return { x: Array.from(R.x), rms: Math.sqrt(s2 / R.x.length), info: inf, stats }; }, [C, J, D]); }
    let pk = 0; for (const s of ['before', 'after']) for (const v of sides[s].x) pk = Math.max(pk, Math.abs(v)); const g = 0.9 / (pk || 1);
    for (const s of ['before', 'after']) fs.writeFileSync(path.join(out, J.name + '_' + s + '.wav'), wav16(sides[s].x.map(v => v * g), 48000));
    const lv = s => 20 * Math.log10(sides[s].rms);
    info.push({ name: J.name, job: J, gain: g, levelAfterMinusBefore_dB: +(lv('after') - lv('before')).toFixed(1), rmsDbfs: { before: +(20 * Math.log10(sides.before.rms * g)).toFixed(1), after: +(20 * Math.log10(sides.after.rms * g)).toFixed(1) }, stats: { before: sides.before.stats, after: sides.after.stats }, fLim: { before: sides.before.info.fLim, after: sides.after.info.fLim } });
    console.log(J.name, 'after - before', (lv('after') - lv('before')).toFixed(1), 'dB'); }
  fs.writeFileSync(path.join(out, path.basename(jobsF).replace(/\.json$/, '') + '_info.json'), JSON.stringify(info, null, 1)); await b.close();
})();
