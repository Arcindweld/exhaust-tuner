/* Cone Builder production document: the parts list of sheet-metal cones, the list of tubes, pie cuts and bends, the
   order list of bends, and the tube-bending table (start point, the meeting points of the extended tube axes at each
   bend, end point; radius, angle, straight before, plane rotation, developed centreline length), in both units, as HTML,
   PDF and spreadsheet. Pure functions, no DOM. window.ConeDoc in a page; require() in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'), require('./cone_flat.js'), require('./cone_export.js'));
  else root.ConeDoc = factory(root.ConeCore, root.ConeFlat, root.ConeExport);
}(typeof self !== 'undefined' ? self : this, function (C, F, X) {
  'use strict';
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, V = C.vec;

  /* ---------------- units: every length in both ---------------- */
  function cdNum(v, dp) { return (Math.abs(v) < 0.5 * Math.pow(10, -dp) ? 0 : v).toFixed(dp); }
  /* a length in both units, the chosen one first: "76.2 mm (3.000 in)" or "3.000 in (76.2 mm)" */
  function cdBothLen(mm, units, dp) {
    if (mm == null || !isFinite(mm)) return '-';
    const m = cdNum(mm, dp != null ? dp : 1) + ' mm', i = cdNum(mm / 25.4, 3) + ' in';
    return units === 'in' ? i + ' (' + m + ')' : m + ' (' + i + ')';
  }
  function cdVol(mm3, units) { const cc = mm3 / 1000, ci = mm3 / 16387.064; return units === 'in' ? cdNum(ci, 2) + ' in³ (' + cdNum(cc, 1) + ' cm³)' : cdNum(cc, 1) + ' cm³ (' + cdNum(ci, 2) + ' in³)'; }
  function cdDeg(d) { return cdNum(d, 1) + '°'; }

  /* ---------------- cut lengths of a tube piece ---------------- */
  /* the length of a cut tube along its outside: the longest and shortest lines between the two cuts, the centreline,
     and where the short side sits from the seam (degrees clockwise looking along the flow, and as arc length) */
  function cdCutLengths(p, design) {
    const R = C.radii(p, design, 'outside'), k = (R.r2 - R.r1) / p.len, T1 = Math.tan(p.a1 * D2R), T2 = Math.tan(p.a2 * D2R);
    let lo = Infinity, hi = -Infinity, phLo = 0;
    for (let i = 0; i < 720; i++) {
      const ph = 2 * Math.PI * i / 720, c = Math.cos(ph);
      const z0 = R.r1 * c * T1 / (1 - k * c * T1), z1 = (p.len - R.r1 * c * T2) / (1 + k * c * T2);
      const L = (z1 - z0) * Math.sqrt(1 + k * k);
      if (L < lo) { lo = L; phLo = ph; }
      hi = Math.max(hi, L);
    }
    const fromSeam = C.wrapDeg(phLo * R2D - (p.seam || 0));
    return { long: hi, mid: p.len, short: lo, shortDeg: fromSeam, shortArc: ((fromSeam + 360) % 360) * D2R * R.r1, od: 2 * R.r1 };
  }

  /* ---------------- parts lists ---------------- */
  function cdConeRows(design, opt) {
    opt = opt || {};
    const rows = [];
    design.parts.forEach((p, i) => {
      if (p.kind === 'bend' || (p.tube && !opt.tubesAsCones)) return;
      const pat = F.pattern(p, design, Object.assign({ n: 360 }, opt.flat || {}));
      rows.push({ i, code: X.codeFor(opt.codeTpl || '{nn}', design, i, p), d1: p.d1, d2: p.d2, len: p.len, a1: p.a1, a2: p.a2, rot: p.rot, seam: p.seam,
        volume: C.volume(p, design), t: design.t, flatW: pat && pat.info ? pat.info.width : null, flatH: pat && pat.info ? pat.info.height : null, pat: pat && pat.outline ? pat : null,
        locked: p.locked, group: (design.groups.find(g => g.id === p.group) || {}).name || '' });
    });
    return rows;
  }
  function cdTubeRows(design, opt) {
    opt = opt || {};
    const rows = [];
    design.parts.forEach((p, i) => {
      const code = X.codeFor(opt.codeTpl || '{nn}', design, i, p);
      if (p.kind === 'bend') {
        rows.push({ i, code, type: 'Mandrel bend', od: p.od, wall: p.wall, clr: p.clr, angle: p.angle, cut: p.clr * p.angle * D2R, rot: p.rot,
          lib: p.libId != null ? (p.note || String(p.libId)) : '', modified: C.bendModified(p), libAngle: p.libAngle });
      } else if (p.tube) {
        const cl = cdCutLengths(p, design), wall = p.wall != null ? p.wall : design.t;
        rows.push({ i, code, type: (Math.abs(p.a1) > 1e-9 || Math.abs(p.a2) > 1e-9) ? 'Pie cut' : 'Straight tube', od: cl.od, wall, clr: null, angle: p.a1 + p.a2, a1: p.a1, a2: p.a2,
          cut: cl.long, mid: cl.mid, short: cl.short, shortDeg: cl.shortDeg, shortArc: cl.shortArc, rot: p.rot, lib: '', modified: false });
      }
    });
    return rows;
  }
  /* bends to buy, counted by size and part number */
  function cdOrderList(design) {
    const m = new Map();
    design.parts.forEach(p => {
      if (p.kind !== 'bend') return;
      const key = [p.note || '', p.od.toFixed(2), (p.wall || 0).toFixed(2), p.clr.toFixed(1), p.angle.toFixed(1)].join('|');
      const e = m.get(key) || { what: p.note || 'Mandrel bend (own size)', od: p.od, wall: p.wall, clr: p.clr, angle: p.angle, libAngle: p.libAngle, qty: 0 };
      e.qty++; m.set(key, e);
    });
    return [...m.values()];
  }

  /* ---------------- tube-bending table ---------------- */
  /* the centreline as straights and bends: every mandrel bend (bends of 180 degrees or more split into equal partial
     bends), and every kink where two straight parts meet at an angle (radius 0: it cannot be bent). Points relative to
     the start point, axes as in the 3D view. L: straight before the bend (tangent point to tangent point); R: the turn of
     this bend's plane from the last one's, about the tube (right-hand rule looking along the flow). */
  function cdBendTable(design, opt) {
    opt = opt || {};
    const tolDeg = opt.kinkTol != null ? opt.kinkTol : 0.01;
    const pl = C.place(design);
    if (!pl.length) return { rows: [], developed: 0, kinks: 0, bends: 0 };
    const o0 = pl[0].o, rel = q => V.sub(q, o0);
    const items = [];
    const tanIn = f => f.part.kind === 'bend' ? f.start.n : f.z, tanOut = f => f.part.kind === 'bend' ? f.end.n : f.z;
    pl.forEach((f, i) => {
      if (i > 0) {
        const a = tanOut(pl[i - 1]), b = tanIn(f), ang = V.angle(a, b) * R2D;
        if (ang > tolDeg) items.push({ kind: 'kink', label: 'Kink (part ' + i + ' to ' + (i + 1) + ')', part: i, pi: f.o, clr: 0, angle: ang, tIn: a, tOut: b, t0: f.o, t1: f.o, arc: 0 });
      }
      if (f.part.kind === 'bend') {
        const p = f.part, A = p.angle, m = A >= 180 ? Math.floor(A / 180) + 1 : 1, a = A / m;
        const n0 = f.start.n, t = f.t, R = p.clr;
        for (let j = 0; j < m; j++) {
          const th0 = A * j / m * D2R, th1 = A * (j + 1) / m * D2R;
          const pt = th => V.add(f.o, V.add(V.scale(n0, R * Math.sin(th)), V.scale(t, R * (1 - Math.cos(th)))));
          const tg = th => V.add(V.scale(n0, Math.cos(th)), V.scale(t, Math.sin(th)));
          const s = pt(th0), ts = tg(th0);
          items.push({ kind: 'bend', label: 'Bend ' + '' + (m > 1 ? String.fromCharCode(97 + j) : ''), part: i, pi: V.add(s, V.scale(ts, R * Math.tan(a / 2 * D2R))), clr: R, angle: a,
            tIn: ts, tOut: tg(th1), t0: s, t1: pt(th1), arc: R * a * D2R, lib: p.note || '', split: m > 1 });
        }
      }
    });
    let nb = 0, prevPart = -1;
    items.forEach(it => { if (it.kind === 'bend') { if (it.part !== prevPart) nb++; prevPart = it.part; it.label = 'Bend ' + nb + (it.split ? it.label.slice(5) : ''); } });
    const last = pl[pl.length - 1];
    const rows = [{ label: 'Start', p: [0, 0, 0], clr: null, angle: null, L: null, R: null }];
    let prevT = pl[0].o, prevPlane = null, dev = 0;
    items.forEach(it => {
      const L = V.dist(prevT, it.t0);
      const plane = V.cross(it.tIn, it.tOut);
      let Rr = null;
      if (V.len(plane) > 1e-12) {
        const pn = V.norm(plane);
        if (prevPlane) Rr = C.wrapDeg(V.angleAbout(prevPlane, V.sub(pn, V.scale(it.tIn, V.dot(pn, it.tIn))), it.tIn) * R2D);
        prevPlane = pn;
      }
      rows.push({ label: it.label, kind: it.kind, p: rel(it.pi), clr: it.clr, angle: it.angle, L, R: Rr, arc: it.arc, lib: it.lib || '' });
      dev += L + it.arc; prevT = it.t1;
    });
    const Lend = V.dist(prevT, last.e);
    dev += Lend;
    rows.push({ label: 'End', p: rel(last.e), clr: null, angle: null, L: Lend, R: null });
    return { rows, developed: dev, kinks: items.filter(i => i.kind === 'kink').length, bends: items.filter(i => i.kind === 'bend').length };
  }

  /* ---------------- the document as tables ---------------- */
  /* each table: {title, note, head: [..], rows: [[..]]} with text cells in both units */
  function cdTables(design, opt) {
    opt = opt || {};
    const u = opt.units || 'mm', L = v => cdBothLen(v, u), out = [];
    const cones = cdConeRows(design, opt);
    out.push({ title: 'Parts list: sheet-metal cones', id: 'cones', note: 'Diameters ' + design.sizes + ' the cone; sheet ' + L(design.t) + ', flat patterns on the neutral line (mid-wall). Angle 1 is the start cut, angle 2 the end cut, from square. Rotation turns the part about the flow (clockwise looking along it). The seam angle is measured from the side the cuts lean toward.',
      head: ['Part', 'Group', 'Ø 1', 'Ø 2', 'Length', 'Angle 1', 'Angle 2', 'Rotation', 'Seam', 'Volume', 'Sheet', 'Flat pattern'],
      rows: cones.map(r => [r.code, r.group, L(r.d1), L(r.d2), L(r.len), cdDeg(r.a1), cdDeg(r.a2), cdDeg(r.rot), cdDeg(r.seam), cdVol(r.volume, u), L(r.t), r.flatW != null ? L(r.flatW) + ' × ' + L(r.flatH) : '-']), pats: cones.map(r => r.pat) });
    const tubes = cdTubeRows(design, opt);
    out.push({ title: 'Parts list: tubes, pie cuts and bends', id: 'tubes', note: 'Pie cuts and straight tube are cut from tube; mandrel bends are bought. Long and short side: the longest and shortest lines along the outside between the two cuts; the short side sits at the given angle from the seam. A bend\'s length is its centreline arc.',
      head: ['Part', 'Type', 'Tube (OD × wall)', 'CLR', 'Angle', 'Long side', 'Centreline', 'Short side', 'Short side from seam', 'Library part'],
      rows: tubes.map(r => [r.code, r.type, L(r.od) + ' × ' + L(r.wall, 2), r.clr != null ? L(r.clr) : '-', cdDeg(r.angle), r.type === 'Mandrel bend' ? '-' : L(r.cut), r.type === 'Mandrel bend' ? L(r.cut) : L(r.mid), r.type === 'Mandrel bend' ? '-' : L(r.short),
        r.type === 'Mandrel bend' ? '-' : cdDeg(r.shortDeg) + ' / ' + L(r.shortArc), r.lib ? r.lib + (r.modified ? ' (angle changed from ' + cdDeg(r.libAngle) + ')' : '') : (r.type === 'Mandrel bend' ? 'own size, not from the library' : '')]) });
    const ord = cdOrderList(design);
    if (ord.length) out.push({ title: 'Order list: mandrel bends', id: 'order', note: 'Check every bought part against its supplier before ordering.', head: ['Qty', 'Bend', 'OD × wall', 'CLR', 'Angle'],
      rows: ord.map(e => [String(e.qty), e.what, L(e.od) + ' × ' + L(e.wall || 0, 2), L(e.clr), cdDeg(e.angle) + (e.libAngle != null && Math.abs(e.libAngle - e.angle) > 1e-6 ? ' (cut from ' + cdDeg(e.libAngle) + ')' : '')]) });
    const bt = cdBendTable(design, opt);
    out.push({ title: 'Tube-bending table', id: 'bending', note: 'Start point, the meeting point of the extended tube axes at each bend, end point; coordinates from the start point, axes as in the 3D view. A kink (CLR 0) is a joint of two straight parts at an angle: it cannot be bent. Bends of 180° or more are split into equal partial bends of the same radius. Developed centreline length ' + L(bt.developed) + '.',
      head: ['Point', 'X', 'Y', 'Z', 'CLR', 'Angle', 'Straight before', 'Plane rotation'],
      rows: bt.rows.map(r => [r.label, L(r.p[0]), L(r.p[1]), L(r.p[2]), r.clr == null ? '-' : r.clr === 0 ? '0 (kink)' : L(r.clr), r.angle == null ? '-' : cdDeg(r.angle), r.L == null ? '-' : L(r.L), r.R == null ? '-' : cdDeg(r.R)]),
      developed: bt.developed });
    return out;
  }
  function cdEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  /* small SVG of a flat pattern for the HTML list */
  function cdPatSvg(pat, w, h) {
    if (!pat) return '';
    const W = pat.info.width, H = pat.info.height, s = Math.min(w / W, h / H);
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="flat pattern"><path fill="none" stroke="currentColor" stroke-width="1" d="M' +
      pat.outline.filter((_, i) => i % 4 === 0).map(q => (q[0] * s + (w - W * s) / 2).toFixed(1) + ' ' + (h - q[1] * s - (h - H * s) / 2).toFixed(1)).join(' L') + ' Z"/></svg>';
  }
  function cdHtml(design, opt) {
    opt = opt || {};
    const tabs = cdTables(design, opt);
    return tabs.map(t => {
      const pics = opt.flatPictures && t.pats;
      return '<section class="cb-doc" data-doc="' + t.id + '"><h3>' + cdEsc(t.title) + '</h3><p class="cb-cap">' + cdEsc(t.note) + '</p><div class="cb-tw"><table><thead><tr>' + t.head.map(h => '<th>' + cdEsc(h) + '</th>').join('') + (pics ? '<th>Picture</th>' : '') + '</tr></thead><tbody>' +
        (t.rows.length ? t.rows.map((r, i) => '<tr>' + r.map(c => '<td>' + cdEsc(c) + '</td>').join('') + (pics ? '<td>' + cdPatSvg(t.pats[i], 90, 50) + '</td>' : '') + '</tr>').join('') : '<tr><td colspan="' + t.head.length + '">None in this design.</td></tr>') + '</tbody></table></div></section>';
    }).join('');
  }
  /* spreadsheet sheets: numbers in mm and in in separate columns so they can be calculated with */
  function cdSheets(design, opt) {
    opt = opt || {};
    const r3 = v => v == null ? '' : +(+v).toFixed(3), r4 = v => v == null ? '' : +(v / 25.4).toFixed(4);
    const cones = cdConeRows(design, opt), tubes = cdTubeRows(design, opt), bt = cdBendTable(design, opt);
    return [
      { name: 'Sheet metal cones', widths: [10, 12, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 12, 12, 12, 12, 10, 10],
        rows: [['Part', 'Group', 'D1 mm', 'D1 in', 'D2 mm', 'D2 in', 'Length mm', 'Length in', 'Angle 1 deg', 'Angle 2 deg', 'Rotation deg', 'Seam deg', 'Volume cm3', 'Sheet mm', 'Flat width mm', 'Flat width in', 'Flat height mm', 'Flat height in']]
          .concat(cones.map(r => [r.code, r.group, r3(r.d1), r4(r.d1), r3(r.d2), r4(r.d2), r3(r.len), r4(r.len), r3(r.a1), r3(r.a2), r3(r.rot), r3(r.seam), r3(r.volume / 1000), r3(r.t), r3(r.flatW), r4(r.flatW), r3(r.flatH), r4(r.flatH)])) },
      { name: 'Tubes pie cuts bends', widths: [10, 14, 10, 10, 10, 10, 10, 10, 10, 10, 12, 12, 12, 12, 14, 24],
        rows: [['Part', 'Type', 'OD mm', 'OD in', 'Wall mm', 'Wall in', 'CLR mm', 'CLR in', 'Angle deg', 'Long side mm', 'Long side in', 'Centreline mm', 'Centreline in', 'Short side mm', 'Short side from seam deg', 'Library part']]
          .concat(tubes.map(r => { const mid = r.type === 'Mandrel bend' ? r.cut : r.mid; return [r.code, r.type, r3(r.od), r4(r.od), r3(r.wall), r4(r.wall), r3(r.clr), r4(r.clr), r3(r.angle), r.type === 'Mandrel bend' ? '' : r3(r.cut), r.type === 'Mandrel bend' ? '' : r4(r.cut), r3(mid), r4(mid), r.type === 'Mandrel bend' ? '' : r3(r.short), r.type === 'Mandrel bend' ? '' : r3(r.shortDeg), r.lib + (r.modified ? ' (angle changed)' : '')]; })) },
      { name: 'Tube bending table', widths: [16, 10, 10, 10, 10, 10, 10, 10, 10, 10, 12, 12, 12],
        rows: [['Point', 'X mm', 'Y mm', 'Z mm', 'X in', 'Y in', 'Z in', 'CLR mm', 'CLR in', 'Angle deg', 'Straight before mm', 'Straight before in', 'Plane rotation deg']]
          .concat(bt.rows.map(r => [r.label, r3(r.p[0]), r3(r.p[1]), r3(r.p[2]), r4(r.p[0]), r4(r.p[1]), r4(r.p[2]), r3(r.clr), r4(r.clr), r3(r.angle), r3(r.L), r4(r.L), r3(r.R)]))
          .concat([['Developed centreline', r3(bt.developed), '', '', r4(bt.developed)]]) }];
  }
  function cdXlsx(design, opt) { return X.xlsx(cdSheets(design, opt)); }
  function cdCsv(design, opt) { return cdSheets(design, opt).map(s => '# ' + s.name + '\r\n' + X.csv(s.rows)).join('\r\n'); }

  /* ---------------- PDF ---------------- */
  /* opt: paper (A4, Letter, A3, Tabloid; landscape), units, flatPictures, images ([{jpeg: Uint8Array, w, h, caption}]),
     title. Helvetica 6.5 pt in the tables; a row is taller when it carries a flat-pattern picture. */
  function cdPdf(design, opt) {
    opt = opt || {};
    const doc = X.pdfDoc({ title: (design.name || 'Design') + ' production document' });
    const pp = X.PAPER[opt.paper || 'A4'] || X.PAPER.A4, Wpt = pp[1] * X.MM_PT, Hpt = pp[0] * X.MM_PT, m = 12 * X.MM_PT;
    const fs = 6.5, lh = 9.5, P = X.pt;
    const tabs = cdTables(design, opt);
    let s = '', y = Hpt - m, page = 0;
    const flush = () => { if (s) { s += X.pdfText(m, m / 2, 6, (design.name || 'Design') + ' - production document - page ' + (page + 1) + ' - lengths in ' + (opt.units === 'in' ? 'inches (mm)' : 'mm (inches)')); doc.addPage(Wpt, Hpt, s); page++; } s = ''; y = Hpt - m; };
    const need = h => { if (y - h < m + 6) flush(); };
    const textW = (str, size) => String(str).length * size * 0.56;
    s += X.pdfText(m, y - 12, 13, (design.name || 'Design') + ': production document', true); y -= 22;
    s += X.pdfText(m, y, 7, 'Project code ' + (design.code || '-') + (design.index ? ', index ' + design.index : '') + '. Sheet ' + cdBothLen(design.t, opt.units, 2) + '; sizes entered as ' + design.sizes + '.'); y -= 14;
    tabs.forEach(t => {
      const pics = opt.flatPictures && t.pats;
      const rowH = pics ? 46 : lh;
      const cols = t.head.length + (pics ? 1 : 0);
      const widths = t.head.map((h, ci) => Math.max(textW(h, fs), ...t.rows.map(r => textW(r[ci], fs))) + 6);
      if (pics) widths.push(80);
      const tot = widths.reduce((a, b) => a + b, 0), avail = Wpt - 2 * m, k = tot > avail ? avail / tot : 1, size = fs * Math.max(0.7, k);
      const W = widths.map(w => w * k);
      need(40 + rowH);
      s += X.pdfText(m, y - 10, 10, t.title, true); y -= 16;
      const words = t.note.split(' '); let ln = '';
      words.forEach(wd => { if (textW(ln + ' ' + wd, 6.5) > avail) { s += X.pdfText(m, y, 6.5, ln.trim()); y -= 8; ln = ''; } ln += ' ' + wd; });
      if (ln.trim()) { s += X.pdfText(m, y, 6.5, ln.trim()); y -= 10; }
      const header = () => { let x = m; t.head.concat(pics ? ['Picture'] : []).forEach((h, ci) => { s += X.pdfText(x + 2, y - 7, size, h, true); x += W[ci]; }); s += '0.5 G 0.4 w ' + P(m) + ' ' + P(y - 10) + ' m ' + P(m + W.reduce((a, b) => a + b, 0)) + ' ' + P(y - 10) + ' l S\n'; y -= lh + 2; };
      header();
      if (!t.rows.length) { s += X.pdfText(m + 2, y - 7, size, 'None in this design.'); y -= lh; }
      t.rows.forEach((r, ri) => {
        if (y - rowH < m + 6) { flush(); header(); }
        let x = m;
        r.forEach((c, ci) => { s += X.pdfText(x + 2, y - 7, size, c); x += W[ci]; });
        if (pics && t.pats[ri]) {
          const pat = t.pats[ri], bw = W[cols - 1] - 6, bh = rowH - 6, sc = Math.min(bw / pat.info.width, bh / pat.info.height);
          s += '0 G 0.4 w ' + pat.outline.filter((_, i) => i % 3 === 0).map((q, i) => P(x + 2 + q[0] * sc) + ' ' + P(y - rowH + 3 + q[1] * sc) + (i ? ' l' : ' m')).join(' ') + ' h S\n';
        }
        s += '0.85 G 0.3 w ' + P(m) + ' ' + P(y - rowH + 1) + ' m ' + P(m + W.reduce((a, b) => a + b, 0)) + ' ' + P(y - rowH + 1) + ' l S\n';
        y -= rowH;
      });
      y -= 12;
    });
    flush();
    (opt.images || []).forEach((im, i) => {
      const name = doc.addImage(im.jpeg, im.w, im.h);
      const aw = Wpt - 2 * m, ah = Hpt - 2 * m - 30, sc = Math.min(aw / im.w, ah / im.h), w = im.w * sc, h = im.h * sc;
      doc.addPage(Wpt, Hpt, X.pdfText(m, Hpt - m - 10, 10, 'Project picture ' + (i + 1) + (im.caption ? ': ' + im.caption : ''), true) + 'q ' + P(w) + ' 0 0 ' + P(h) + ' ' + P(m) + ' ' + P(Hpt - m - 24 - h) + ' cm /' + name + ' Do Q\n');
    });
    return { bytes: doc.build(), pages: doc.pageCount };
  }

  return { len: cdBothLen, vol: cdVol, deg: cdDeg, num: cdNum, cutLengths: cdCutLengths, coneRows: cdConeRows, tubeRows: cdTubeRows, orderList: cdOrderList,
    bendTable: cdBendTable, tables: cdTables, html: cdHtml, patSvg: cdPatSvg, sheets: cdSheets, xlsx: cdXlsx, csv: cdCsv, pdf: cdPdf };
}));
