// Round three (docs/SOUND_TARGET_2026-11-22.md, "Round three"): the standard metrics (the page's SQM block, read out of
// web/index.html and run in node) on the cached benchmark's full runs (round two's bench_ENGINE.ndjson and _meta.json, every
// design's wave runs at idle, cruise and the top), with no new wave runs. Writes the compact fixture the tests and the
// ranking comparison read (web/tests/fixtures/target_bench_m.json: per design and speed the old card's figures and the new
// metrics) and prints the spread of each metric over the designs (the bands of the description sliders are set from it).
//   node tools/sound/target/metrics_bench.js BENCH_DIR [OUT_JSON]      (from the repository root; about a minute)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [, , DIR, OUT] = process.argv; if (!DIR) { console.error('BENCH_DIR: the folder with bench_ENGINE.ndjson'); process.exit(2); }
const root = path.join(__dirname, '..', '..', '..'), html = fs.readFileSync(path.join(root, 'web', 'index.html'), 'utf8');
const a = html.indexOf('/* ===== SQM: standard sound-quality metrics'), b = html.indexOf('/* ===== SQM end ===== */'); const S = new Function(html.slice(a, b) + ';return SQM;')();
const FX = JSON.parse(fs.readFileSync(path.join(root, 'web', 'tests', 'fixtures', 'target_bench.json'), 'utf8'));
const out = {}, pct = (v, p) => { const s = v.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
for (const eng of ['rs', 'four', 'v8']) { const f = path.join(DIR, 'bench_' + eng + '.ndjson'), mf = path.join(DIR, 'bench_' + eng + '_meta.json'); if (!fs.existsSync(f)) continue;
  const meta = JSON.parse(fs.readFileSync(mf, 'utf8')), X = FX[eng].X, runs = {};
  fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).forEach(l => { const o = JSON.parse(l); if (o.m !== 'f20') return; (runs[o.k] = runs[o.k] || {})[o.a] = o.run; });
  meta.list.forEach(d => { d.k = crypto.createHash('md5').update(JSON.stringify([d.fam, d.dim, d.W, d.prim])).digest('hex').slice(0, 12); });   // (bench.js's design key)
  const keys = meta.list.map(d => d.k).filter(k => runs[k] && runs[k].idle && runs[k].cruise && runs[k].top);
  const D = []; let chk = 0, chkN = 0;
  for (const k of keys) { const R = runs[k], d = { k, m: {} };
    for (const an of ['idle', 'cruise', 'top']) { const x = R[an];
      for (const o in x.cx) { const z = x.cx[o], p = x.rpm * 2 * (+o) / 120 * Math.hypot(z[0], z[1]), L = 20 * Math.log10(p / Math.SQRT2 / 20e-6); if (Number.isFinite(x.lev[o]) && x.lev[o] > 0) { chk = Math.max(chk, Math.abs(L - x.lev[o])); chkN++; } }
      const c = S.engineCard(x.lev, x.cx, x.rpm, X.kf, X.ft, x.fMax || 2500, { fluct: an === 'idle', rough: an !== 'idle' });
      d.m[an] = c && { LN: +c.LN.toFixed(2), N: +c.N.toFixed(3), S: +c.S.toFixed(3), LA: +c.LA.toFixed(2), LC: +c.LC.toFixed(2), D: c.D == null ? null : +c.D.toFixed(2), Do: c.Do, half: c.half == null ? null : +c.half.toFixed(4), half28: c.half28 == null ? null : +c.half28.toFixed(2), aud: c.aud,
        dC: c.drone ? +c.drone.LC.toFixed(2) : null, dF: c.drone ? +c.drone.f.toFixed(1) : null, pr: c.pr ? +c.pr.PR.toFixed(2) : null, F: c.F == null ? null : +c.F.toFixed(4), R: c.R == null ? null : +c.R.toFixed(4), jetLa: x.jetLa == null ? null : +x.jetLa.toFixed(1), la: +x.la.toFixed(2) }; }
    D.push(d); }
  const md = meta.list; out[eng] = { X, n: D.length, designs: D.map(d => { const m = md.find(z => (z.k || z.key) === d.k) || {}; return { k: d.k, dim: m.dim || null, fam: m.fam || null, m: d.m }; }) };
  console.log(eng + ': ' + D.length + ' designs; lev from cx agrees within ' + chk.toFixed(3) + ' dB (' + chkN + ' lines)');
  for (const an of ['idle', 'cruise', 'top']) { const v = q => D.map(d => d.m[an] && d.m[an][q]);
    console.log('  ' + an + ': ' + ['LN', 'S', 'D', 'F', 'R', 'dC', 'aud', 'half28', 'LA'].map(q => q + ' ' + [0.05, 0.25, 0.5, 0.75, 0.95].map(p => { const x = pct(v(q), p); return x == null ? '-' : (+x).toFixed(q === 'S' || q === 'F' || q === 'R' ? 2 : 1); }).join('/')).join('  ')); } }
if (OUT) { fs.writeFileSync(OUT, JSON.stringify(out)); console.log('wrote ' + OUT + ' (' + (fs.statSync(OUT).size / 1024).toFixed(0) + ' kB)'); }
