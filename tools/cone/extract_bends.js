// Writes web/cone/bends.json (and web/cone/bends_data.js, the same data as a script for the page opened from disk) from
// the mandrel bends already in web/index.html: the Parts tab's bends (PARTS and the arrays pushed onto it, kind 'bend',
// not straight tube), the extra stock list BEND_STOCK_DATA, and the availability table BEND_AVAIL (sizes and the
// suppliers that sell them, no part numbers: one entry per angle listed; rows whose angle is not known are left out).
// Our own data only.
//   node tools/cone/extract_bends.js
const fs = require('fs'), path = require('path');
const { load } = require('./page_fn.js');
const P = load(['PARTS', 'PARTS_MORE', 'PARTS_INTAKE', 'PARTS_CHARGE', 'PARTS_BENDS2', 'BEND_STOCK_DATA', 'BEND_AVAIL']);
function matClass(m) {
  const s = String(m || '').toLowerCase();
  if (/titan|^ti\b|\bti\b|cp1|grade 2/.test(s)) return 'titanium';
  if (/inconel|nickel|625|718/.test(s)) return 'nickel alloy';
  if (/alum|606|6063|^al$/.test(s)) return 'aluminium';
  if (/mild|aluminized|carbon|^ms$|steel(?!.*stain)/.test(s) && !/stain|30[0-9]|31[0-9]|321|409|439/.test(s)) return 'mild steel';
  if (/stain|30[0-9]|31[0-9]|321|409|439|inox/.test(s)) return 'stainless';
  return 'other';
}
const r4 = v => v == null || !isFinite(v) ? null : +(+v).toFixed(4);
const out = [], seen = new Set();
const all = [].concat(P.PARTS, P.PARTS_MORE, P.PARTS_INTAKE, P.PARTS_CHARGE, P.PARTS_BENDS2);
all.filter(q => q && q.kind === 'bend' && q.type !== 'straight' && q.od > 0 && q.clr > 0 && q.angle > 0).forEach(q => {
  const key = (q.brand || '') + '|' + (q.pn || q.model);
  if (seen.has(key)) return; seen.add(key);
  out.push({ brand: q.brand || '', pn: q.pn || '', od_in: r4(q.od), wall_in: q.wall != null ? r4(q.wall) : (q.wall_mm != null ? r4(q.wall_mm / 25.4) : null), clr_in: r4(q.clr), angle: +q.angle,
    material: q.mat || '', legs_in: Array.isArray(q.leg) ? q.leg.map(r4) : (q.leg != null ? [r4(q.leg), r4(q.leg)] : null), from: 'parts' });
});
P.BEND_STOCK_DATA.filter(q => q.od > 0 && q.clr > 0 && q.angle > 0).forEach(q => {
  const key = (q.supplier || '') + '|' + q.pn;
  if (seen.has(key)) return; seen.add(key);
  out.push({ brand: q.supplier || '', pn: q.pn || '', od_in: r4(q.od), wall_in: r4(q.wall), clr_in: r4(q.clr), angle: +q.angle, material: q.mat || '', legs_in: Array.isArray(q.legs) ? q.legs.map(r4) : null, from: 'stock' });
});
let noAngle = 0;
P.BEND_AVAIL.forEach(r => {
  const [mat, od, clr, angs, who] = r;
  const list = String(angs).split(/\s+/).filter(a => a && isFinite(+a) && +a > 0);
  if (!list.length) { noAngle++; return; }
  list.forEach(a => {
    out.push({ brand: who, pn: '', od_in: r4(od), wall_in: null, clr_in: r4(clr), angle: +a, material: /^\d/.test(mat) ? mat + ' stainless' : mat, legs_in: null, from: 'availability' });
  });
});
out.forEach((e, i) => {
  e.id = 'b' + String(i + 1).padStart(4, '0');
  e.matClass = matClass(e.material);
  e.od_mm = r4(e.od_in * 25.4); e.clr_mm = r4(e.clr_in * 25.4); e.wall_mm = e.wall_in != null ? r4(e.wall_in * 25.4) : null;
});
const doc = { format: 'cone-builder-bends', note: 'Mandrel bends from the Parts data of web/index.html (tools/cone/extract_bends.js). Sizes in inches as listed, mm worked out. Entries from the availability table have no part number: they say which suppliers sell that size. Check every bought part against its supplier.', count: out.length, bends: out };
const dir = path.join(__dirname, '..', '..', 'web', 'cone');
fs.writeFileSync(path.join(dir, 'bends.json'), JSON.stringify(doc) + '\n');
fs.writeFileSync(path.join(dir, 'bends_data.js'), '/* the same data as bends.json, for the page opened from disk (written by tools/cone/extract_bends.js) */\nwindow.CONE_BENDS = ' + JSON.stringify(doc) + ';\n');
const by = {}; out.forEach(e => { by[e.from] = (by[e.from] || 0) + 1; });
console.log('bends: ' + out.length + ' (' + Object.keys(by).map(k => by[k] + ' ' + k).join(', ') + '); materials: ' + [...new Set(out.map(e => e.matClass))].join(', ') + '; ' + noAngle + ' availability rows left out (no angle listed)');
