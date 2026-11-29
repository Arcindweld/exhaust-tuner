/* Cone Builder to the sound model: a design as the solver's segment list, the same [name, length along the centreline,
   d0, d1] rows (mm, inside diameters) the 2-Stroke tab hands on as FX.two.segs, and as rows for the Sound tab's
   "Sections that change size" (round, one size each, at most ten). Pure functions, no DOM. window.ConeSound in a page;
   require() in Node (needs cone_core.js beside it).
   - A cone or tube is its axial length between its face centres (its centreline), from its inside diameter at the
     start face to the one at the end face (the wall taken square to the surface, as the flat patterns do).
   - A mandrel bend is its centreline arc, clr x angle, at its inside diameter (OD less two walls).
   - A kink (two parts meeting at an angle: pie cuts, a bent chamber) is not a length: the one-dimensional model goes
     straight through it. Each one is listed (which joint, its angle, how far along) so the page can say so.
   - byGroup: parts made from one definition group (and not changed apart from it) are joined back into the group's
     one row, under its name: a design from the 2-Stroke tab gives back the 2-Stroke tab's own rows.
   For the Sound tab, whose sections are straight pipes of one size, a cone row becomes a pipe of the same length and
   the same volume (diameter sqrt((d0^2 + d0 d1 + d1^2) / 3)); over ten rows, the two neighbours closest in size are
   joined (length added, volume kept) until ten are left, and each join is noted. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'));
  else root.ConeSound = factory(root.ConeCore);
}(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const D2R = Math.PI / 180;
  function csndMmIn(mm) { return mm.toFixed(1) + ' mm (' + (mm / 25.4).toFixed(2) + ' in)'; }

  /* {title, segs: [[name, len, d0, d1]], kinks: [{joint, between, deg, at}], length, wall_mm, notes} */
  function csndSegments(design, opt) {
    opt = opt || {};
    const parts = design.parts || [];
    const rows = [];
    parts.forEach((p, i) => {
      const R = C.radii(p, design, 'inside');
      const bend = p.kind === 'bend';
      const len = bend ? p.clr * Math.abs(p.angle) * D2R : p.len;
      const g = p.group != null ? (design.groups || []).find(x => x.id === p.group) : null;
      const name = bend ? 'Bend ' + (i + 1) + ', ' + (+Math.abs(p.angle).toFixed(2)) + ' deg on ' + csndMmIn(p.clr) + ' CLR'
        : (g ? g.name : (p.tube ? 'Tube ' : 'Cone ') + (i + 1));
      rows.push({ i, name, len, d0: 2 * R.r1, d1: 2 * R.r2, group: g && p.linked !== false && !bend ? g.id : null, bend });
    });
    let out = rows;
    if (opt.byGroup) {
      out = [];
      rows.forEach(r => {
        const last = out[out.length - 1];
        if (last && r.group != null && last.group === r.group) { last.len += r.len; last.d1 = r.d1; last.n++; }
        else out.push(Object.assign({ n: 1 }, r));
      });
    }
    const segs = out.map(r => [r.name, r.len, r.d0, r.d1]);
    const ja = C.jointAngles(design), kinks = [];
    let at = 0;
    ja.forEach((deg, k) => {
      at += rows[k].len;
      if (deg > (opt.kinkDeg == null ? 0.01 : opt.kinkDeg)) kinks.push({ joint: k + 1, between: [k + 1, k + 2], deg, at });
    });
    const length = rows.reduce((a, r) => a + r.len, 0);
    const notes = kinks.map(q => 'A kink of ' + q.deg.toFixed(1) + ' deg between parts ' + q.between[0] + ' and ' + q.between[1] + ', ' + csndMmIn(q.at) +
      ' along: the sound model runs straight through it (its length is counted, its angle is not).');
    return { title: design.name || 'Cone Builder design', segs, kinks, length, wall_mm: design.t, notes };
  }
  /* the Sound tab's rows: [{L_mm, d_mm, from: [first, last] segment, note}] round pipes, each the length of its rows
     and the diameter that keeps their volume; opt.max (default 10) rows at most, opt.min (default 2) at least */
  function csndSoundRows(segs, opt) {
    opt = opt || {};
    const max = opt.max || 10, min = opt.min || 2;
    const vol = s => Math.PI / 12 * s[1] * (s[2] * s[2] + s[2] * s[3] + s[3] * s[3]);
    let rows = segs.filter(s => s[1] > 0).map((s, k) => ({ L: s[1], V: vol(s), from: [k + 1, k + 1], names: [s[0]] }));
    const dOf = r => Math.sqrt(4 * r.V / (Math.PI * r.L));
    const notes = [];
    while (rows.length > max) {
      let best = 0, bd = Infinity;
      for (let k = 0; k + 1 < rows.length; k++) { const dd = Math.abs(dOf(rows[k]) - dOf(rows[k + 1])); if (dd < bd) { bd = dd; best = k; } }
      const a = rows[best], b = rows[best + 1];
      notes.push('Rows ' + a.from[0] + (a.from[1] > a.from[0] ? '-' + a.from[1] : '') + ' and ' + b.from[0] + (b.from[1] > b.from[0] ? '-' + b.from[1] : '') +
        ' joined into one section (sizes ' + csndMmIn(dOf(a)) + ' and ' + csndMmIn(dOf(b)) + '; the tab takes ten).');
      rows.splice(best, 2, { L: a.L + b.L, V: a.V + b.V, from: [a.from[0], b.from[1]], names: a.names.concat(b.names) });
    }
    while (rows.length && rows.length < min) {
      const r = rows.pop();
      rows.push({ L: r.L / 2, V: r.V / 2, from: r.from, names: r.names }, { L: r.L / 2, V: r.V / 2, from: r.from, names: r.names });
    }
    return { rows: rows.map(r => ({ L_mm: r.L, d_mm: dOf(r), from: r.from, name: r.names.length === 1 ? r.names[0] : r.names[0] + ' to ' + r.names[r.names.length - 1] })), notes };
  }
  /* the 2-Stroke tab's FX.two shape, for the add-in's "build straight" and anything else that reads it */
  function csndFx(design, opt) {
    const h = csndSegments(design, Object.assign({ byGroup: true }, opt));
    return { title: h.title, segs: h.segs, wall_mm: h.wall_mm };
  }
  return { segments: csndSegments, soundRows: csndSoundRows, fx: csndFx };
}));
