/* Cone Builder exports: part codes and file names, flat patterns laid out on a sheet, DXF R12, SVG at 1:1, a PDF writer
   of our own (vector, 1:1, tiled over A4 / A3 / Letter / Tabloid with overlap and alignment marks and a check square on
   every page), a store-only ZIP with CRC-32 for .xlsx spreadsheets, and CSV. Pure functions, no DOM.
   window.ConeExport in a page; require() in Node (needs cone_core.js, cone_flat.js and cone_font.js beside it). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'), require('./cone_flat.js'), require('./cone_font.js'));
  else root.ConeExport = factory(root.ConeCore, root.ConeFlat, root.ConeFont);
}(typeof self !== 'undefined' ? self : this, function (C, F, FONT) {
  'use strict';
  const MM_PT = 72 / 25.4;

  /* AutoCAD colour index 1 to 7 and the colour each is drawn in on paper and screen (7 is black on white) */
  const ACI = { 1: ['red', '#FF0000'], 2: ['yellow', '#FFFF00'], 3: ['green', '#00FF00'], 4: ['cyan', '#00FFFF'], 5: ['blue', '#0000FF'], 6: ['magenta', '#FF00FF'], 7: ['white / black', '#000000'] };

  /* ---------------- part codes and file names ---------------- */
  /* tokens: {code} project code, {n} part number, {nn} two digits, {nnn} three, {index} the project index; a token
     with nothing to say drops out together with the one separator before it */
  const CODE_TEMPLATES = ['{nn}', '{nn}_{index}', '{code} {nn}', '{code} {nn}_{index}', '{code}-{nn}', '{code}-{nn}_{index}',
    '{code} P{nn}', '{code} P{nn}_{index}', '{code} Pos{nn}', '{code} Pos{nn}_{index}'];
  function ceFill(tpl, vals) {
    let s = String(tpl);
    Object.keys(vals).forEach(k => {
      const v = vals[k] == null ? '' : String(vals[k]);
      s = v ? s.split('{' + k + '}').join(v) : s.replace(new RegExp('[ _\\-]?\\{' + k + '\\}'), '').split('{' + k + '}').join('');
    });
    return s.replace(/^[ _\-]+|[ _\-]+$/g, '');
  }
  function ceCodeFor(tpl, design, i, part) {
    if (tpl === 'manual') return (part && part.code) || String(i + 1);
    const n = i + 1;
    return ceFill(tpl || '{nn}', { code: design.code || '', index: design.index || '', nnn: String(n).padStart(3, '0'), nn: String(n).padStart(2, '0'), n: String(n) });
  }
  /* a file name from a template with a prefix and postfix; characters files cannot hold become _ */
  function ceFileName(tpl, design, i, ext, o) {
    o = o || {};
    const base = (o.prefix || '') + (i == null ? (design.code || design.name || 'design') : ceCodeFor(tpl, design, i)) + (o.postfix || '');
    return base.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim() + '.' + ext;
  }

  /* ---------------- patterns as drawing entities ---------------- */
  /* the entities of one part's pattern at offset (ox, oy): the outline on CUT, ticks and the code on MARK.
     opt: textMode 'text' (a TEXT entity) or 'strokes' (the code drawn with the single-stroke font), textH (mm),
     textOffset (mm along the sheet's generator from the pattern's middle), cutColor, markColor (1 to 7) */
  function cePartEntities(pat, code, ox, oy, opt) {
    opt = opt || {};
    const cut = opt.cutColor || 1, mark = opt.markColor || 3, h = opt.textH > 0 ? opt.textH : 6;
    const mv = q => [q[0] + ox, q[1] + oy];
    const ents = [{ type: 'poly', layer: 'CUT', color: cut, pts: pat.outline.map(mv), closed: true }];
    (pat.marks || []).forEach(m => ents.push({ type: 'poly', layer: 'MARK', color: mark, pts: m.pts.map(mv), closed: false }));
    if (code) {
      const up = pat.text.up, off = opt.textOffset || 0;
      const at = [pat.text.at[0] + up[0] * off + ox, pat.text.at[1] + up[1] * off + oy];
      const ang = Math.atan2(up[1], up[0]) * 180 / Math.PI - 90;
      if (opt.textMode === 'strokes') FONT.strokes(code, { h, x: at[0], y: at[1], angle: ang, align: 'center' }).forEach(st => ents.push({ type: 'poly', layer: 'MARK', color: mark, pts: st, closed: false }));
      else {
        const a = ang * Math.PI / 180, w = FONT.width(code, h);
        const x = at[0] - (w / 2) * Math.cos(a) + (h / 2) * Math.sin(a), y = at[1] - (w / 2) * Math.sin(a) - (h / 2) * Math.cos(a);
        ents.push({ type: 'text', layer: 'MARK', color: mark, x, y, h, rot: ang, text: code });
      }
    }
    return ents;
  }
  /* the cone parts of a design (or a selection) with their codes and patterns */
  function cePatterns(design, sel, opt) {
    opt = opt || {};
    const idx = sel && sel.length ? sel.slice().sort((a, b) => a - b) : design.parts.map((_, i) => i);
    const out = [];
    idx.forEach(i => {
      const p = design.parts[i];
      if (!p || p.kind === 'bend') return;
      const pat = F.pattern(p, design, opt.flat);
      if (!pat || pat.error) { out.push({ i, code: ceCodeFor(opt.codeTpl, design, i, p), error: pat ? pat.error : 'no pattern' }); return; }
      out.push({ i, code: ceCodeFor(opt.codeTpl, design, i, p), pat });
    });
    return out;
  }
  /* shelf layout of several patterns on one sheet: rows left to right, a gap between, rows no wider than maxW */
  function ceLayout(items, opt) {
    opt = opt || {};
    const gap = opt.gap != null ? opt.gap : 10, maxW = opt.maxW > 0 ? opt.maxW : Math.max(1000, ...items.map(it => it.pat ? it.pat.info.width : 0));
    let x = 0, y = 0, rowH = 0, W = 0;
    const placed = [];
    items.filter(it => it.pat).forEach(it => {
      const w = it.pat.info.width, h = it.pat.info.height;
      if (x > 0 && x + w > maxW) { y += rowH + gap; x = 0; rowH = 0; }
      placed.push(Object.assign({}, it, { ox: x, oy: y }));
      x += w + gap; rowH = Math.max(rowH, h); W = Math.max(W, x - gap);
    });
    return { placed, width: W, height: y + rowH };
  }
  function ceSheetEntities(layout, opt) {
    const ents = [];
    layout.placed.forEach(pl => ents.push(...cePartEntities(pl.pat, opt && opt.noCode ? '' : pl.code, pl.ox, pl.oy, opt)));
    return ents;
  }
  function ceExtents(ents) {
    let a = [Infinity, Infinity], b = [-Infinity, -Infinity];
    ents.forEach(e => {
      const pts = e.type === 'text' ? [[e.x, e.y], [e.x + FONT.width(e.text, e.h) * Math.cos(e.rot * Math.PI / 180), e.y + FONT.width(e.text, e.h) * Math.sin(e.rot * Math.PI / 180)]] : e.pts;
      pts.forEach(q => { a = [Math.min(a[0], q[0]), Math.min(a[1], q[1])]; b = [Math.max(b[0], q[0]), Math.max(b[1], q[1])]; });
    });
    if (!isFinite(a[0])) { a = [0, 0]; b = [0, 0]; }
    return { min: a, max: b };
  }

  /* ---------------- DXF R12 (ASCII) ---------------- */
  /* entities in mm; units 'in' writes inches (every coordinate / 25.4) and says so in the header ($INSUNITS 1, else 4) */
  function ceDxf(ents, opt) {
    opt = opt || {};
    const inch = opt.units === 'in', k = inch ? 1 / 25.4 : 1, f = v => (+(v * k).toFixed(6)).toString();
    const L = [];
    const g = (c, v) => { L.push(String(c)); L.push(String(v)); };
    const ex = ceExtents(ents);
    const layers = opt.layers || [{ name: 'CUT', color: opt.cutColor || 1 }, { name: 'MARK', color: opt.markColor || 3 }];
    g(0, 'SECTION'); g(2, 'HEADER');
    g(9, '$ACADVER'); g(1, 'AC1009');
    g(9, '$INSUNITS'); g(70, inch ? 1 : 4);
    g(9, '$MEASUREMENT'); g(70, inch ? 0 : 1);
    g(9, '$EXTMIN'); g(10, f(ex.min[0])); g(20, f(ex.min[1])); g(30, 0);
    g(9, '$EXTMAX'); g(10, f(ex.max[0])); g(20, f(ex.max[1])); g(30, 0);
    g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'TABLES');
    g(0, 'TABLE'); g(2, 'LTYPE'); g(70, 1);
    g(0, 'LTYPE'); g(2, 'CONTINUOUS'); g(70, 0); g(3, 'Solid line'); g(72, 65); g(73, 0); g(40, 0.0);
    g(0, 'ENDTAB');
    g(0, 'TABLE'); g(2, 'LAYER'); g(70, layers.length);
    layers.forEach(l => { g(0, 'LAYER'); g(2, l.name); g(70, 0); g(62, l.color); g(6, 'CONTINUOUS'); });
    g(0, 'ENDTAB');
    g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'ENTITIES');
    ents.forEach(e => {
      if (e.type === 'poly') {
        g(0, 'POLYLINE'); g(8, e.layer); g(62, e.color); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, e.closed ? 1 : 0);
        e.pts.forEach(q => { g(0, 'VERTEX'); g(8, e.layer); g(10, f(q[0])); g(20, f(q[1])); g(30, 0); });
        g(0, 'SEQEND'); g(8, e.layer);
      } else if (e.type === 'line') {
        g(0, 'LINE'); g(8, e.layer); g(62, e.color); g(10, f(e.a[0])); g(20, f(e.a[1])); g(30, 0); g(11, f(e.b[0])); g(21, f(e.b[1])); g(31, 0);
      } else if (e.type === 'text') {
        g(0, 'TEXT'); g(8, e.layer); g(62, e.color); g(10, f(e.x)); g(20, f(e.y)); g(30, 0); g(40, f(e.h)); g(1, String(e.text).replace(/[\r\n]/g, ' ')); g(50, (+e.rot.toFixed(6)).toString());
      }
    });
    g(0, 'ENDSEC'); g(0, 'EOF');
    return L.join('\r\n') + '\r\n';
  }

  /* ---------------- SVG at 1:1 ---------------- */
  function ceSvg(ents, opt) {
    opt = opt || {};
    const ex = ceExtents(ents), pad = opt.pad != null ? opt.pad : 5;
    const W = ex.max[0] - ex.min[0] + 2 * pad, H = ex.max[1] - ex.min[1] + 2 * pad;
    const X = x => (x - ex.min[0] + pad).toFixed(4), Y = y => (ex.max[1] - y + pad).toFixed(4);
    const col = c => opt.black ? '#000000' : (ACI[c] || ACI[7])[1];
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const out = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http' + '://www.w3.org/2000/svg" width="' + W.toFixed(3) + 'mm" height="' + H.toFixed(3) + 'mm" viewBox="0 0 ' + W.toFixed(3) + ' ' + H.toFixed(3) + '">',
      '<title>' + esc(opt.title || 'Flat patterns, 1:1, millimetres') + '</title>'];
    ents.forEach(e => {
      if (e.type === 'poly') out.push('<path data-layer="' + e.layer + '" fill="none" stroke="' + col(e.color) + '" stroke-width="0.2" d="M' + e.pts.map(q => X(q[0]) + ' ' + Y(q[1])).join(' L') + (e.closed ? ' Z' : '') + '"/>');
      else if (e.type === 'text') out.push('<text data-layer="' + e.layer + '" x="' + X(e.x) + '" y="' + Y(e.y) + '" font-size="' + (e.h * 1.4).toFixed(3) + '" font-family="sans-serif" fill="' + col(e.color) + '" transform="rotate(' + (-e.rot).toFixed(4) + ' ' + X(e.x) + ' ' + Y(e.y) + ')">' + esc(e.text) + '</text>');
      else if (e.type === 'line') out.push('<line data-layer="' + e.layer + '" x1="' + X(e.a[0]) + '" y1="' + Y(e.a[1]) + '" x2="' + X(e.b[0]) + '" y2="' + Y(e.b[1]) + '" stroke="' + col(e.color) + '" stroke-width="0.2"/>');
    });
    out.push('</svg>');
    return out.join('\n');
  }

  /* ---------------- PDF, written here (vector, no library) ---------------- */
  const PAPER = { A4: [210, 297], A3: [297, 420], Letter: [215.9, 279.4], Tabloid: [279.4, 431.8] };
  function ceLatin1(s) {
    const map = { '\u2013': '-', '\u2014': '-', '\u2018': '\'', '\u2019': '\'', '\u201c': '"', '\u201d': '"', '\u2026': '...', '\u2264': '<=', '\u2265': '>=', '\u2248': '~', '\u00b1': '\u00b1' };
    return String(s).replace(/[^\x00-\xff]/g, ch => map[ch] || '?');
  }
  function cePdfStr(s) { return '(' + ceLatin1(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[\x80-\xff]/g, ch => '\\' + ch.charCodeAt(0).toString(8)) + ')'; }
  function ceBytes(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
  /* a PDF document: pages of content-stream text, two standard fonts (Helvetica, Helvetica-Bold: named, not embedded),
     JPEG pictures as image XObjects. build() gives the bytes with a correct cross-reference table. */
  function cePdfDoc(opt) {
    const objs = [null, null, null, null];
    const pages = [], images = [];
    const add = parts => { objs.push(parts); return objs.length; };
    const doc = {
      addImage(jpeg, w, h) { const id = add(['<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n', jpeg, '\nendstream']); const name = 'Im' + (images.length + 1); images.push({ id, name }); return name; },
      addPage(wPt, hPt, content) {
        const cid = add(['<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream']);
        const xo = images.length ? ' /XObject << ' + images.map(im => '/' + im.name + ' ' + im.id + ' 0 R').join(' ') + ' >>' : '';
        const pid = add(['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + wPt.toFixed(4) + ' ' + hPt.toFixed(4) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' + xo + ' >> /Contents ' + cid + ' 0 R >>']);
        pages.push(pid); return pid;
      },
      get pageCount() { return pages.length; },
      build() {
        objs[0] = ['<< /Type /Catalog /Pages 2 0 R >>'];
        objs[1] = ['<< /Type /Pages /Kids [' + pages.map(p => p + ' 0 R').join(' ') + '] /Count ' + pages.length + ' >>'];
        objs[2] = ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
        objs[3] = ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
        const info = add(['<< /Producer ' + cePdfStr('Exhaust Tuner Cone Builder') + ' /Title ' + cePdfStr((opt && opt.title) || 'Cone Builder') + ' >>']);
        const chunks = [], offs = [];
        let n = 0;
        const push = x => { const b = typeof x === 'string' ? ceBytes(x) : x; chunks.push(b); n += b.length; };
        push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
        objs.forEach((parts, i) => { offs.push(n); push((i + 1) + ' 0 obj\n'); parts.forEach(push); push('\nendobj\n'); });
        const xref = n;
        let x = 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
        offs.forEach(o => { x += String(o).padStart(10, '0') + ' 00000 n \n'; });
        x += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
        push(x);
        const out = new Uint8Array(n); let k = 0; chunks.forEach(c => { out.set(c, k); k += c.length; });
        return out;
      }
    };
    return doc;
  }
  /* page-content helpers (points) */
  const cePt = v => (+v.toFixed(4)).toString();
  function ceRgb(hex) { const v = parseInt(hex.slice(1), 16); return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255].map(x => (+x.toFixed(3)).toString()).join(' '); }
  function cePdfText(x, y, size, s, bold) { return 'BT /' + (bold ? 'F2' : 'F1') + ' ' + cePt(size) + ' Tf ' + cePt(x) + ' ' + cePt(y) + ' Td ' + cePdfStr(s) + ' Tj ET\n'; }
  /* the check square: 100 mm, or 4 in when the units are inches, drawn as four lines from its lower-left corner */
  function ceCheckSquare(x, y, units) {
    const side = units === 'in' ? 4 * 25.4 * MM_PT : 100 * MM_PT;
    return '% check square ' + (units === 'in' ? '4 in' : '100 mm') + '\nq 0.5 g 0.5 G 0.4 w [3 2] 0 d ' + cePt(x) + ' ' + cePt(y) + ' m ' + cePt(x + side) + ' ' + cePt(y) + ' l ' + cePt(x + side) + ' ' + cePt(y + side) + ' l ' + cePt(x) + ' ' + cePt(y + side) + ' l h S Q\n' +
      cePdfText(x + 2, y + side + 3, 6, (units === 'in' ? '4 in (101.6 mm)' : '100 mm (3.937 in)') + ' check square: measure it before cutting');
  }
  /* entities (mm) printed at 1:1 over as many pages as they need. opt: paper (A4, A3, Letter, Tabloid), orient
     ('auto', 'portrait', 'landscape'), margin (mm), overlap (mm), info (lines of text for every page), black (all lines
     black), units ('mm' or 'in': the check square), title. Returns {doc, tiles: [cols, rows], pageMm}. */
  function ceTiledPages(doc, ents, opt) {
    opt = opt || {};
    const paper = PAPER[opt.paper || 'A4'] || PAPER.A4, margin = opt.margin != null ? opt.margin : 10, ov = opt.overlap != null ? opt.overlap : 15;
    const ex = ceExtents(ents), W = Math.max(1, ex.max[0] - ex.min[0]), H = Math.max(1, ex.max[1] - ex.min[1]);
    const head = 14;
    const fit = (pw, ph) => { const aw = pw - 2 * margin, ah = ph - 2 * margin - head; const nx = W <= aw ? 1 : Math.ceil((W - ov) / (aw - ov)), ny = H <= ah ? 1 : Math.ceil((H - ov) / (ah - ov)); return { pw, ph, aw, ah, nx, ny }; };
    const por = fit(paper[0], paper[1]), lan = fit(paper[1], paper[0]);
    const L = opt.orient === 'portrait' ? por : opt.orient === 'landscape' ? lan : (lan.nx * lan.ny < por.nx * por.ny ? lan : por);
    const sx = L.aw - ov, sy = L.ah - ov;
    const col = c => opt.black ? '#000000' : (ACI[c] || ACI[7])[1];
    for (let r = 0; r < L.ny; r++) for (let c = 0; c < L.nx; c++) {
      const x0 = ex.min[0] + c * sx, y0 = ex.max[1] - L.ah - r * sy;
      const P = (x, y) => [(margin + (x - x0)) * MM_PT, (margin + (y - y0)) * MM_PT];
      let s = '';
      s += 'q ' + cePt(margin * MM_PT) + ' ' + cePt(margin * MM_PT) + ' ' + cePt(L.aw * MM_PT) + ' ' + cePt(L.ah * MM_PT) + ' re W n\n';
      s += '0.3 w 1 J 1 j\n';
      ents.forEach(e => {
        if (e.type === 'poly') {
          s += ceRgb(col(e.color)) + ' RG ';
          e.pts.forEach((q, i) => { const p = P(q[0], q[1]); s += cePt(p[0]) + ' ' + cePt(p[1]) + (i ? ' l ' : ' m '); });
          s += (e.closed ? 'h S' : 'S') + '\n';
        } else if (e.type === 'line') { const a = P(e.a[0], e.a[1]), b = P(e.b[0], e.b[1]); s += ceRgb(col(e.color)) + ' RG ' + cePt(a[0]) + ' ' + cePt(a[1]) + ' m ' + cePt(b[0]) + ' ' + cePt(b[1]) + ' l S\n'; }
        else if (e.type === 'text') {
          const p = P(e.x, e.y), a = e.rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), sz = e.h * MM_PT * 1.4;
          s += ceRgb(col(e.color)) + ' rg BT /F1 ' + cePt(sz) + ' Tf ' + [ca, sa, -sa, ca].map(v => cePt(v)).join(' ') + ' ' + cePt(p[0]) + ' ' + cePt(p[1]) + ' Tm ' + cePdfStr(e.text) + ' Tj ET\n';
        }
      });
      /* alignment marks: crosses in the middle of each overlap, along every inside page edge */
      s += '0 G 0.3 w\n';
      const cross = (x, y) => { const p = P(x, y), k = 4 * MM_PT; return cePt(p[0] - k) + ' ' + cePt(p[1]) + ' m ' + cePt(p[0] + k) + ' ' + cePt(p[1]) + ' l ' + cePt(p[0]) + ' ' + cePt(p[1] - k) + ' m ' + cePt(p[0]) + ' ' + cePt(p[1] + k) + ' l S\n'; };
      for (let k = 1; k < L.nx; k++) { const xm = ex.min[0] + k * sx + ov / 2; for (let y = ex.min[1]; y <= ex.max[1] + 1e-9; y += Math.min(50, sy / 2)) s += cross(xm, y); }
      for (let k = 0; k + 1 < L.ny; k++) { const ym = ex.max[1] - L.ah - k * sy + ov / 2; for (let x = ex.min[0]; x <= ex.max[0] + 1e-9; x += Math.min(50, sx / 2)) s += cross(x, ym); }
      s += 'Q\n';
      s += ceCheckSquare(margin * MM_PT, margin * MM_PT, opt.units);
      const top = (L.ph - margin) * MM_PT;
      s += cePdfText(margin * MM_PT, top - 8, 9, (opt.title || 'Flat patterns') + '  -  page ' + (r * L.nx + c + 1) + ' of ' + (L.nx * L.ny) + ' (row ' + (r + 1) + ', column ' + (c + 1) + '), print at 100 % (actual size)', true);
      if (opt.info) opt.info.slice(0, 2).forEach((ln, i) => { s += cePdfText(margin * MM_PT, top - 18 - 8 * i, 7, ln); });
      if (L.nx * L.ny > 1) s += cePdfText(margin * MM_PT, (margin - 6) * MM_PT, 6, 'Pages overlap ' + ov + ' mm (' + (ov / 25.4).toFixed(2) + ' in): lay the crosses of neighbouring pages over each other.');
      doc.addPage(L.pw * MM_PT, L.ph * MM_PT, s);
    }
    return { tiles: [L.nx, L.ny], pageMm: [L.pw, L.ph] };
  }
  function cePatternPdf(ents, opt) { const doc = cePdfDoc(opt); const t = ceTiledPages(doc, ents, opt); return { bytes: doc.build(), tiles: t.tiles, pageMm: t.pageMm, pages: doc.pageCount }; }

  /* ---------------- ZIP (stored, no compression) and .xlsx ---------------- */
  const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function ceCrc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function ceUtf8(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    return ceBytes(unescape(encodeURIComponent(s)));
  }
  /* files: [{name, data: string (UTF-8) or Uint8Array}]; a fixed date (1980-01-01) so the same input gives the same bytes */
  function ceZip(files) {
    const parts = [], cen = [];
    let off = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach(f => {
      const name = ceUtf8(f.name), data = typeof f.data === 'string' ? ceUtf8(f.data) : f.data, crc = ceCrc32(data);
      const head = new Uint8Array([].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)));
      parts.push(head, name, data);
      cen.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
      off += head.length + name.length + data.length;
    });
    const cenLen = cen.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cenLen), u32(off), u16(0)));
    const all = parts.concat(cen, [end]), n = all.reduce((a, b) => a + b.length, 0), out = new Uint8Array(n);
    let k = 0; all.forEach(b => { out.set(b, k); k += b.length; });
    return out;
  }
  function ceXml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''); }
  function ceColName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  /* sheets: [{name, rows: [[cell, ...]], widths: [chars]}]; a cell is a number or a string; bold first row */
  function ceXlsx(sheets) {
    const files = [];
    const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http' + '://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>';
    files.push({ name: '[Content_Types].xml', data: ct });
    files.push({ name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http' + '://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http' + '://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    const nm = s => ceXml(String(s.name || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
    files.push({ name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http' + '://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http' + '://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map((s, i) => '<sheet name="' + nm(s) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>' });
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http' + '://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http' + '://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http' + '://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    files.push({ name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http' + '://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' });
    sheets.forEach((s, si) => {
      const cols = s.widths ? '<cols>' + s.widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>' : '';
      const rows = s.rows.map((row, ri) => '<row r="' + (ri + 1) + '">' + row.map((v, ci) => {
        const ref = ceColName(ci) + (ri + 1), st = ri === 0 && s.boldFirst !== false ? ' s="1"' : '';
        if (v == null || v === '') return '';
        if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + st + '><v>' + (+v.toPrecision(12)) + '</v></c>';
        return '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + ceXml(v) + '</t></is></c>';
      }).join('') + '</row>').join('');
      files.push({ name: 'xl/worksheets/sheet' + (si + 1) + '.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http' + '://schemas.openxmlformats.org/spreadsheetml/2006/main">' + cols + '<sheetData>' + rows + '</sheetData></worksheet>' });
    });
    return ceZip(files);
  }
  function ceCsv(rows) {
    return rows.map(r => r.map(v => { if (v == null) return ''; const s = typeof v === 'number' ? String(+v.toPrecision(12)) : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n') + '\r\n';
  }

  /* ---------------- the flat-pattern export in one call ---------------- */
  /* opt: per ('part' one file each, or 'all' one sheet), format ('dxf', 'svg', 'pdf'), units, codeTpl, fileTpl,
     prefix, postfix, textMode, textH, textOffset, cutColor, markColor, flat (cone_flat options), paper, overlap,
     black, info. Returns [{name, data (string or Uint8Array), type}] */
  function ceExportPatterns(design, sel, opt) {
    opt = opt || {};
    const items = cePatterns(design, sel, opt);
    const ok = items.filter(it => it.pat);
    const files = [];
    const ext = opt.format || 'dxf';
    const mime = { dxf: 'application/dxf', svg: 'image/svg+xml', pdf: 'application/pdf' }[ext];
    const info = opt.info || ['Sheet ' + design.t + ' mm (' + (design.t / 25.4).toFixed(3) + ' in), developed on the neutral line; sizes entered as ' + design.sizes + '.'];
    const write = (ents, name, title) => {
      if (ext === 'dxf') files.push({ name, data: ceDxf(ents, opt), type: mime });
      else if (ext === 'svg') files.push({ name, data: ceSvg(ents, Object.assign({ title }, opt)), type: mime });
      else { const r = cePatternPdf(ents, Object.assign({}, opt, { title, info })); files.push({ name, data: r.bytes, type: mime, pages: r.pages, tiles: r.tiles }); }
    };
    if (opt.per === 'part') ok.forEach(it => write(cePartEntities(it.pat, it.code, 0, 0, opt), ceFileName(opt.fileTpl || opt.codeTpl, design, it.i, ext, opt), 'Part ' + it.code));
    else if (ok.length) { const lay = ceLayout(ok, opt); write(ceSheetEntities(lay, opt), ceFileName(null, design, null, ext, opt), (design.name || 'Design') + ': ' + ok.length + ' flat patterns'); }
    return { files, skipped: items.filter(it => !it.pat) };
  }

  return { ACI, MM_PT, PAPER, CODE_TEMPLATES, fill: ceFill, codeFor: ceCodeFor, fileName: ceFileName, partEntities: cePartEntities, patterns: cePatterns,
    layout: ceLayout, sheetEntities: ceSheetEntities, extents: ceExtents, dxf: ceDxf, svg: ceSvg, pdfDoc: cePdfDoc, pdfStr: cePdfStr, pdfText: cePdfText,
    pt: cePt, rgb: ceRgb, checkSquare: ceCheckSquare, tiledPages: ceTiledPages, patternPdf: cePatternPdf, crc32: ceCrc32, utf8: ceUtf8, zip: ceZip,
    xlsx: ceXlsx, csv: ceCsv, xml: ceXml, latin1: ceLatin1, exportPatterns: ceExportPatterns };
}));
