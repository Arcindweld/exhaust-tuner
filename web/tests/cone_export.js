// Cone Builder marking and exports (web/cone/cone_font.js, web/cone/cone_export.js): the single-stroke font, part codes,
// DXF R12 re-read by a small reader here (same geometry back, layers, colours, units), SVG at 1:1, the PDF writer's
// cross-reference table re-parsed (page sizes in points, the 100 mm check square 283.465 pt, tiling), the .xlsx zip
// re-read with an independent CRC-32, CSV quoting.   node web/tests/cone_export.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const F = require(path.join(__dirname, '..', 'cone', 'cone_flat.js'));
const FONT = require(path.join(__dirname, '..', 'cone', 'cone_font.js'));
const X = require(path.join(__dirname, '..', 'cone', 'cone_export.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

// ---- font
{
  const need = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_./# ';
  ok([...need].every(ch => FONT.has(ch)), 'font: every digit, A-Z, a-z, - _ . / # and space has a glyph');
  let inside = true;
  Object.keys(FONT.glyphs).forEach(ch => FONT.glyphs[ch].forEach(st => st.forEach(([x, y]) => { inside = inside && x >= 0 && x <= 4 && y >= -2 && y <= 6; })));
  ok(inside, 'font: every stroke stays on the 4 x 6 grid (descenders to -2)');
  ok(Object.keys(FONT.glyphs).every(ch => ch === ' ' || FONT.glyphs[ch].length > 0 && FONT.glyphs[ch].every(st => st.length >= 2)), 'font: every glyph but space has strokes of two points or more');
  const st = FONT.strokes('A1', { h: 6, x: 0, y: 0 });
  ok(st.length === 4 && Math.abs(FONT.width('A1', 6) - 9.5) < 1e-12, 'font: "A1" at 6 mm is 4 strokes, 9.5 mm wide');
  const r = FONT.strokes('I', { h: 12, x: 10, y: 20, angle: 90 });
  // turned 90 deg counter-clockwise the baseline runs up +y and the glyph's up points to -x: the stem (4,12)-(4,0) lands at (-2,24)-(10,24)
  ok(r.some(s => Math.abs(s[0][0] + 2) < 1e-9 && Math.abs(s[0][1] - 24) < 1e-9 && Math.abs(s[1][0] - 10) < 1e-9 && Math.abs(s[1][1] - 24) < 1e-9), 'font: turned 90 deg the I\'s stem lies across, from (-2, 24) to (10, 24)');
  const ctr = FONT.strokes('HH', { h: 6, x: 0, y: 0, align: 'center' }).flat();
  const xs = ctr.map(q => q[0]), ys = ctr.map(q => q[1]);
  ok(Math.abs(Math.min(...xs) + Math.max(...xs)) < 1e-9 && Math.abs(Math.min(...ys) + Math.max(...ys)) < 1e-9, 'font: centred text sits on its point');
}
// ---- codes and file names
{
  const d = C.newDesign({ code: 'CB7', index: 'B' });
  const want = ['04', '04_B', 'CB7 04', 'CB7 04_B', 'CB7-04', 'CB7-04_B', 'CB7 P04', 'CB7 P04_B', 'CB7 Pos04', 'CB7 Pos04_B'];
  ok(X.CODE_TEMPLATES.every((t, i) => X.codeFor(t, d, 3) === want[i]), 'codes: the ten templates for part 4 (' + X.CODE_TEMPLATES.map(t => X.codeFor(t, d, 3)).join(' | ') + ')');
  const e = C.newDesign({ code: '', index: '' });
  ok(X.codeFor('{code} P{nn}_{index}', e, 0) === 'P01' && X.codeFor('{code}-{nn}', e, 11) === '12', 'codes: an empty code or index drops out with its separator');
  ok(X.codeFor('manual', d, 2, { code: 'Left belly' }) === 'Left belly', 'codes: a manual code');
  ok(X.fileName('{code}-{nn}', d, 0, 'dxf', { prefix: 'Job ', postfix: ' cut' }) === 'Job CB7-01 cut.dxf' && X.fileName('{nn}', C.newDesign({ code: 'a/b' }), null, 'pdf') === 'a_b.pdf', 'file names: template, prefix, postfix, unsafe characters');
}

// a design with cones and a tube for the files
function design() {
  const d = C.newDesign({ name: 'Export test', code: 'T1', index: 'A', sizes: 'outside', t: 1.0 });
  d.parts = [C.makePart({ id: 1, d1: 40, d2: 70, len: 160, a2: 6, seam: 0 }), C.makePart({ id: 2, d1: 70, d2: 120, len: 260, a1: 6, a2: 4, seam: 90 }),
    C.makeBend({ id: 3, od: 50.8, wall: 1.65, angle: 45, clr: 80 }, d), C.makePart({ id: 4, d1: 120, d2: 30, len: 220, a1: 4, seam: 180 })];
  return d;
}
// ---- DXF: a small reader that gets the geometry back
function readDxf(text) {
  const L = text.split(/\r?\n/), pairs = [];
  for (let i = 0; i + 1 < L.length; i += 2) pairs.push([+L[i].trim(), L[i + 1]]);
  /* cut the file into records, each from one 0 code to the next, with the section each lies in */
  const recs = [];
  let sec = null;
  for (let k = 0; k < pairs.length; k++) {
    const [c, v] = pairs[k];
    if (c === 0 && v === 'SECTION') { sec = pairs[k + 1][1]; k++; continue; }
    if (c === 0 && v === 'ENDSEC') { sec = null; continue; }
    if (c === 0 || c === 9) recs.push({ sec, type: v, kind: c, g: {} });
    else if (recs.length) { const r = recs[recs.length - 1]; (r.g[c] = r.g[c] || []).push(v); }
  }
  const out = { header: {}, layers: {}, polys: [], texts: [], lines: [] };
  let poly = null;
  recs.forEach(r => {
    if (r.sec === 'HEADER' && r.kind === 9) { const h = {}; Object.keys(r.g).forEach(c => { h[c] = r.g[c][0]; }); out.header[r.type] = h; }
    else if (r.sec === 'TABLES' && r.type === 'LAYER' && r.g[2]) out.layers[r.g[2][0]] = +r.g[62][0];
    else if (r.sec === 'ENTITIES') {
      if (r.type === 'POLYLINE') poly = { layer: r.g[8][0], color: +r.g[62][0], closed: (+r.g[70][0] & 1) === 1, pts: [] };
      else if (r.type === 'VERTEX') poly.pts.push([+r.g[10][0], +r.g[20][0]]);
      else if (r.type === 'SEQEND') { out.polys.push(poly); poly = null; }
      else if (r.type === 'TEXT') out.texts.push({ layer: r.g[8][0], color: +r.g[62][0], x: +r.g[10][0], y: +r.g[20][0], h: +r.g[40][0], s: r.g[1][0], rot: +r.g[50][0] });
      else if (r.type === 'LINE') out.lines.push({ layer: r.g[8][0], a: [+r.g[10][0], +r.g[20][0]], b: [+r.g[11][0], +r.g[21][0]] });
    }
  });
  return out;
}
{
  const d = design();
  for (const per of ['part', 'all']) for (const units of ['mm', 'in']) for (const textMode of ['text', 'strokes']) {
    const opt = { per, units, textMode, codeTpl: '{code}-{nn}_{index}', textH: 8, cutColor: 1, markColor: 5, flat: { n: 360, marks: true } };
    const r = X.exportPatterns(d, null, opt);
    const items = X.patterns(d, null, opt);
    let allOk = true, msg = '';
    const k = units === 'in' ? 25.4 : 1;
    const expect = per === 'part' ? items.map(it => X.partEntities(it.pat, it.code, 0, 0, opt)) : [X.sheetEntities(X.layout(items, opt), opt)];
    ok(r.files.length === expect.length && r.skipped.length === 0, 'DXF ' + per + ' ' + units + ' ' + textMode + ': ' + r.files.length + ' file(s) for 3 cones (the bend has none)');
    r.files.forEach((f, fi) => {
      const back = readDxf(f.data), ents = expect[fi];
      const polys = ents.filter(e => e.type === 'poly'), texts = ents.filter(e => e.type === 'text');
      if (back.header.$ACADVER[1] !== 'AC1009' || +back.header.$INSUNITS[70] !== (units === 'in' ? 1 : 4)) { allOk = false; msg = 'header'; }
      if (back.layers.CUT !== 1 || back.layers.MARK !== 5) { allOk = false; msg = 'layers'; }
      if (back.polys.length !== polys.length || back.texts.length !== texts.length) { allOk = false; msg = 'counts ' + back.polys.length + '/' + polys.length; return; }
      back.polys.forEach((p, i) => {
        const e = polys[i];
        if (p.layer !== e.layer || p.color !== e.color || p.closed !== e.closed || p.pts.length !== e.pts.length) { allOk = false; msg = 'poly ' + i; return; }
        p.pts.forEach((q, j) => { if (Math.abs(q[0] * k - e.pts[j][0]) > 2e-5 || Math.abs(q[1] * k - e.pts[j][1]) > 2e-5) { allOk = false; msg = 'vertex'; } });
      });
      back.texts.forEach((t, i) => { const e = texts[i]; if (t.s !== e.text || Math.abs(t.x * k - e.x) > 2e-5 || Math.abs(t.h * k - e.h) > 2e-5 || t.layer !== 'MARK') { allOk = false; msg = 'text'; } });
      const cut = back.polys.filter(p => p.layer === 'CUT');
      if (!cut.every(p => p.closed)) { allOk = false; msg = 'open cut'; }
    });
    ok(allOk, 'DXF ' + per + ' ' + units + ' ' + textMode + ': re-read, the same closed cut outlines, marks and codes come back' + (units === 'in' ? ' (in inches, x 25.4 = mm)' : '') + (msg ? ' [' + msg + ']' : ''));
  }
  const one = X.exportPatterns(d, [1], { per: 'part', codeTpl: '{code}-{nn}', fileTpl: '{code}-{nn}' });
  ok(one.files.length === 1 && one.files[0].name === 'T1-02.dxf', 'DXF: a selection exports just its part, named from the template');
}
// ---- SVG
{
  const d = design(), items = X.patterns(d, null, { codeTpl: '{nn}' });
  const ents = X.sheetEntities(X.layout(items, {}), {});
  const svg = X.svg(ents, { pad: 5 }), ex = X.extents(ents);
  const m = /width="([\d.]+)mm" height="([\d.]+)mm" viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  ok(m && Math.abs(+m[1] - (ex.max[0] - ex.min[0] + 10)) < 1e-3 && +m[1] === +m[3] && +m[2] === +m[4], 'SVG: sized in mm with a viewBox in mm, so it prints at 1:1 (' + (m ? m[1] + ' x ' + m[2] + ' mm' : '') + ')');
  ok((svg.match(/<path /g) || []).length === ents.filter(e => e.type === 'poly').length && /stroke="#FF0000"/.test(svg), 'SVG: one path per outline and mark, cut lines red');
}
// ---- PDF: re-parse the cross-reference table, page sizes, the check square, tiling
function parsePdf(bytes) {
  const s = Buffer.from(bytes).toString('latin1');
  const sx = s.lastIndexOf('startxref'), off = parseInt(s.slice(sx + 9).trim(), 10);
  const res = { s, ok: s.slice(off, off + 4) === 'xref', objs: {}, pages: [] };
  const lines = s.slice(off).split('\n'), [, n] = lines[1].split(' ').map(Number);
  for (let i = 1; i < n; i++) { const e = lines[2 + i]; const o = parseInt(e.slice(0, 10), 10); const head = s.slice(o, o + 20); const m = /^(\d+) 0 obj/.exec(head); res.objs[i] = { off: o, ok: !!m && +m[1] === i }; }
  res.count = n - 1;
  const re = /\/Type \/Page \/Parent 2 0 R \/MediaBox \[0 0 ([\d.]+) ([\d.]+)\][^]*?\/Contents (\d+) 0 R/g; let m;
  while ((m = re.exec(s))) res.pages.push({ w: +m[1], h: +m[2], contents: +m[3] });
  res.content = id => { const o = res.objs[id].off, a = s.indexOf('stream\n', o) + 7, b = s.indexOf('\nendstream', a); return s.slice(a, b); };
  res.length = id => { const o = res.objs[id].off; return +/\/Length (\d+)/.exec(s.slice(o, o + 80))[1]; };
  return res;
}
{
  const sizes = { A4: [595.276, 841.89], A3: [841.89, 1190.551], Letter: [612, 792], Tabloid: [792, 1224] };
  const d = design(), items = X.patterns(d, null, { codeTpl: '{nn}' }), ents = X.sheetEntities(X.layout(items, { maxW: 2000 }), {});
  const ex = X.extents(ents), W = ex.max[0] - ex.min[0], H = ex.max[1] - ex.min[1];
  for (const paper of Object.keys(sizes)) {
    const r = X.patternPdf(ents, { paper, overlap: 15, margin: 10, title: 'Test', info: ['Sheet 1 mm'] });
    const P = parsePdf(r.bytes);
    const allObj = Object.values(P.objs).every(o => o.ok);
    ok(P.ok && allObj && P.count >= 4 + 2 * r.pages, 'PDF ' + paper + ': startxref points at the xref table and every entry at its "n 0 obj" (' + P.count + ' objects)');
    const want = sizes[paper], dims = P.pages.map(p => [p.w, p.h]);
    ok(P.pages.length === r.pages && dims.every(([w, h]) => (Math.abs(w - want[0]) < 1e-3 && Math.abs(h - want[1]) < 1e-3) || (Math.abs(w - want[1]) < 1e-3 && Math.abs(h - want[0]) < 1e-3)),
      'PDF ' + paper + ': ' + r.pages + ' pages of ' + want[0] + ' x ' + want[1] + ' pt (' + r.tiles.join(' x ') + ' tiles, ' + (r.pageMm[0] > r.pageMm[1] ? 'landscape' : 'portrait') + ')');
    const lensOk = P.pages.every(p => P.length(p.contents) === P.content(p.contents).length);
    ok(lensOk, 'PDF ' + paper + ': every content stream\'s /Length is its byte count');
    const sq = P.pages.map(p => { const c = P.content(p.contents), i = c.indexOf('% check square 100 mm'); if (i < 0) return null; const m = /([\d.]+) ([\d.]+) m ([\d.]+) ([\d.]+) l ([\d.]+) ([\d.]+) l/.exec(c.slice(i)); return m ? [+m[3] - +m[1], +m[6] - +m[4]] : null; });
    ok(sq.every(v => v && Math.abs(v[0] - 283.465) < 0.001 && Math.abs(v[1] - 283.465) < 0.001), 'PDF ' + paper + ': the 100 mm check square on every page, its sides 283.465 pt');
    const aw = r.pageMm[0] - 20, ah = r.pageMm[1] - 20 - 14;
    ok((r.tiles[0] - 1) * (aw - 15) + aw >= W - 1e-6 && (r.tiles[1] - 1) * (ah - 15) + ah >= H - 1e-6 && (r.tiles[0] === 1 || (r.tiles[0] - 2) * (aw - 15) + aw < W), 'PDF ' + paper + ': the tiles cover the ' + W.toFixed(0) + ' x ' + H.toFixed(0) + ' mm sheet with 15 mm overlaps and no spare column');
  }
  // one part on one page at 1:1: an outline point's position in points is its mm times 72 / 25.4 from the page margin
  const small = X.partEntities(F.pattern(C.makePart({ d1: 30, d2: 40, len: 50 }), C.newDesign(), {}), '', 0, 0, {});
  const r1 = X.patternPdf(small, { paper: 'A4', margin: 10 }), P1 = parsePdf(r1.bytes), c1 = P1.content(P1.pages[0].contents);
  const m1 = /1 0 0 RG ([\d.]+) ([\d.]+) m/.exec(c1), ex1 = X.extents(small), q0 = small[0].pts[0];
  const top1 = ex1.max[1] - (r1.pageMm[1] - 20 - 14);
  ok(r1.pages === 1 && m1 && Math.abs(+m1[1] - (10 + q0[0] - ex1.min[0]) * 72 / 25.4) < 1e-3 && Math.abs(+m1[2] - (10 + q0[1] - top1) * 72 / 25.4) < 1e-3, 'PDF: a small part on one page from its top-left corner, drawn at exactly 72/25.4 pt per mm');
  const rin = X.patternPdf(small, { paper: 'Letter', units: 'in' }), Pi = parsePdf(rin.bytes), ci = Pi.content(Pi.pages[0].contents);
  const mi = /% check square 4 in\n[^\n]*?([\d.]+) ([\d.]+) m ([\d.]+) ([\d.]+) l/.exec(ci);
  ok(mi && Math.abs(+mi[3] - +mi[1] - 288) < 1e-3, 'PDF: in inches the check square is 4 in, 288 pt');
  const bl = X.patternPdf(small, { black: true }), Pb = parsePdf(bl.bytes);
  ok(!/1 0 0 RG/.test(Pb.content(Pb.pages[0].contents)) && /0 0 0 RG/.test(Pb.content(Pb.pages[0].contents)), 'PDF: the black-lines option draws every line black');
}
// ---- XLSX and CSV: unzip with a reader here, CRC-32 by an independent bitwise routine
function crcBitwise(b) { let c = -1; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return (c ^ -1) >>> 0; }
function unzip(z) {
  const v = new DataView(z.buffer, z.byteOffset, z.byteLength), files = {};
  let e = z.length - 22; while (e > 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
  for (let i = 0; i < n; i++) {
    const crc = v.getUint32(p + 16, true), size = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = Buffer.from(z.slice(p + 46, p + 46 + nl)).toString('utf8');
    const lnl = v.getUint16(lo + 26, true), lxl = v.getUint16(lo + 28, true), method = v.getUint16(lo + 8, true);
    const data = z.slice(lo + 30 + lnl + lxl, lo + 30 + lnl + lxl + size);
    files[name] = { crc, data, method, sig: v.getUint32(lo, true) === 0x04034b50 };
    p += 46 + nl + xl + cl;
  }
  return files;
}
{
  const sheets = [{ name: 'Sheet metal cones', rows: [['Part', 'D1 mm', 'Note'], ['01', 76.2, 'a & b <c>'], ['02', 1e-3, 'ünïcode 1/2"']], widths: [10, 12, 20] }, { name: 'Bending table', rows: [['Point', 'X'], ['Start', 0]] }];
  const z = X.xlsx(sheets), files = unzip(z);
  const names = Object.keys(files);
  ok(['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml'].every(n => names.indexOf(n) >= 0), 'xlsx: the zip holds the workbook, its relations, styles and two sheets');
  ok(names.every(n => files[n].sig && files[n].method === 0 && crcBitwise(files[n].data) === files[n].crc), 'xlsx: every entry stored, its CRC-32 right by an independent bitwise routine');
  ok(X.crc32(X.utf8('The quick brown fox jumps over the lazy dog')) === 0x414FA339, 'CRC-32 of the standard test sentence is 414FA339');
  const s1 = Buffer.from(files['xl/worksheets/sheet1.xml'].data).toString('utf8'), wb = Buffer.from(files['xl/workbook.xml'].data).toString('utf8');
  ok(/<c r="B2"><v>76.2<\/v><\/c>/.test(s1) && /a &amp; b &lt;c&gt;/.test(s1) && /ünïcode 1\/2&quot;/.test(s1) && /name="Sheet metal cones"/.test(wb) && /name="Bending table"/.test(wb), 'xlsx: numbers as numbers, text escaped and in UTF-8, sheet names kept');
  ok(X.csv([['a', 'b,c', 'say "hi"'], [1.5, null, 'x\ny']]) === 'a,"b,c","say ""hi"""\r\n1.5,,"x\ny"\r\n', 'CSV: commas, quotes and line breaks quoted');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
