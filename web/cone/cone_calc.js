/* Cone Builder calculation and templates. Pure functions, no DOM. window.ConeCalc in a page; require() in Node.
   The two-stroke formulas are the page's own (web/index.html: sos, coneLen, calcTwo for the single-stage chamber after
   Jennings, calcTwoBlair for Blair's two-stage diffuser chamber); they are written again here so the module stands
   alone, and web/tests/cone_calc.js checks that the two give the same numbers.
   Tuned length: the exhaust port's open period ed (crank degrees) at rpm takes ed / (6 rpm) seconds; the wave goes out
   and back in that time, so the distance to the reflection point is L = ed c / (12 rpm) x 1000 mm (c in m/s at the mean
   gas temperature). Blair writes the same with his rounded 83.3 for 1000/12 (to the start of the stinger). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cone_core.js'));
  else root.ConeCalc = factory(root.ConeCore);
}(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const D2R = Math.PI / 180;
  /* speed of sound in exhaust gas, m/s, at t degrees C (the page's sos) */
  function ccSos(tC) { return 20.05 * Math.sqrt(tC + 273.15); }
  /* the length of a cone between two diameters at an included angle (the page's coneLen) */
  function ccConeLen(d1, d2, incl) { return Math.abs(d2 - d1) / 2 / Math.tan(incl / 2 * D2R); }
  function ccFin() { for (let i = 0; i < arguments.length; i++) if (!Number.isFinite(arguments[i])) return false; return true; }
  /* tuned length (mm) and the rpm a length tunes. form 'jennings': 1000/12; 'blair': 83.3 */
  function ccTunedLen(ed, tC, rpm, form) { const c = ccSos(tC); return form === 'blair' ? 83.3 * c * ed / rpm : ed * c / (12 * rpm) * 1000; }
  function ccTunedRpm(ed, tC, L, form) { const c = ccSos(tC); return form === 'blair' ? 83.3 * c * ed / L : ed * c / (12 * L) * 1000; }

  /* single-stage chamber (the page's calcTwo): p = rpm, ed, egt (deg C), dh (header ID), br (belly / header), da
     (diffuser included angle), bl (belly length / belly ID), ba (baffle included angle), sr (stinger / header),
     rp (reflection point, % of the baffle), port (mm of port inside the cylinder) */
  function ccJennings(p) {
    if (!ccFin(p.rpm, p.ed, p.egt, p.dh, p.br, p.da, p.bl, p.ba, p.sr, p.rp) || p.rpm <= 0 || p.ed <= 0 || p.dh <= 0 || p.br <= 1 || p.da <= 0 || p.da >= 60 || p.ba <= 0 || p.ba >= 120 || p.bl < 0 || p.sr <= 0 || p.sr >= p.br || p.rp < 0 || p.rp > 100)
      return { err: 'Fill in every value: belly ratio above 1, stinger ratio below it, reflection point 0 to 100 %.' };
    const c = ccSos(p.egt), lt = p.ed * c / (12 * p.rpm) * 1000;
    const db = p.dh * p.br, ds = p.dh * p.sr;
    const ld = ccConeLen(p.dh, db, p.da), lbel = p.bl * db, lb = ccConeLen(db, ds, p.ba), lst = 12 * ds;
    const fixed = ld + lbel + p.rp / 100 * lb, lh = lt - fixed, hl = Math.max(lh, 0), port = p.port > 0 ? p.port : 0;
    const segs = [{ name: 'Header', len: hl, d0: p.dh, d1: p.dh }, { name: 'Diffuser', len: ld, d0: p.dh, d1: db }, { name: 'Belly', len: lbel, d0: db, d1: db },
      { name: 'Baffle cone', len: lb, d0: db, d1: ds }, { name: 'Stinger', len: lst, d0: ds, d1: ds }];
    return { c, lt, db, ds, ld, lbel, lb, lst, lh, hl, segs, port, build: Math.max(hl - port, 0), reflectX: hl + ld + lbel + p.rp / 100 * lb, err: lh <= 0 ? 'The cones and belly use the whole tuned length: no room for a header.' : null };
  }
  /* Blair's two-stage diffuser chamber (the page's calcTwoBlair): p = rpm, ed, exd (port equivalent diameter), type
     gp | mx | enduro, port. His constants by engine type, as the page has them. */
  const CC_BLAIR = { gp: { name: 'Grand Prix racer', T: 650, K0: 0.6, K1: 1.05, K2: 3.25 }, mx: { name: 'Motocross', T: 600, K0: 0.65, K1: 1.0875, K2: 2.75 },
    enduro: { name: 'Enduro', T: 500, K0: 0.7, K1: 1.125, K2: 2.25 } };
  const CC_BLAIR_LP = [0.10, 0.41, 0.14, 0.11, 0.24];
  function ccBlair(p) {
    const k = CC_BLAIR[p.type];
    if (!ccFin(p.rpm, p.ed, p.exd) || p.rpm <= 0 || p.ed <= 0 || p.exd <= 0) return { err: 'Fill in the rpm, the port duration and the port equivalent diameter.' };
    if (!k) return { err: 'Pick a Grand Prix, motocross or enduro engine.' };
    const lt = 83.3 * ccSos(k.T) * p.ed / p.rpm, L = CC_BLAIR_LP.map(f => f * lt);
    const D0 = p.exd, D1 = k.K1 * D0, D3 = k.K2 * D0, D2 = D3 * Math.pow(CC_BLAIR_LP[1] / (CC_BLAIR_LP[1] + CC_BLAIR_LP[2]), 1.33), D4 = k.K0 * D0;
    const port = p.port > 0 ? p.port : 0;
    if (port >= L[0]) return { err: 'The port inside the cylinder is as long as the whole header section.' };
    const segs = [{ name: 'Header', len: L[0], d0: D0, d1: D1 }, { name: 'First diffuser', len: L[1], d0: D1, d1: D2 }, { name: 'Second diffuser', len: L[2], d0: D2, d1: D3 },
      { name: 'Belly', len: L[3], d0: D3, d1: D3 }, { name: 'Baffle cone', len: L[4], d0: D3, d1: D4 }, { name: 'Stinger', len: L[4], d0: D4, d1: D4 }];
    return { k, T: k.T, c: ccSos(k.T), lt, L, D: [D0, D1, D2, D3, D4], segs, port, build: L[0] - port, dBuild: D0 + (D1 - D0) * port / L[0], toStinger: L.reduce((a, x) => a + x, 0) };
  }

  /* resonance of a design: the length from the port face to the reflection point (a share of the rear cone, the last
     group or part that closes down) plus the port inside the cylinder, the rpm it tunes, and the system's volume with
     and without the port. p: ed, tC, frac (default 2/3), rear (group index, or auto), form, port (mm), portD (mm) */
  function ccResonance(design, p) {
    p = p || {};
    const frac = p.frac != null ? p.frac : 2 / 3, port = p.port > 0 ? p.port : 0;
    let Lref = null, rearName = '';
    const gs = design.groups || [];
    if (gs.length) {
      let ri = p.rear != null && p.rear >= 0 ? p.rear : -1;
      if (ri < 0) ri = gs.findIndex(g => /baffle|rear/i.test(g.name));
      if (ri < 0) for (let i = gs.length - 1; i >= 0; i--) if (gs[i].d2 < gs[i].d1 - 1e-9) { ri = i; break; }
      if (ri >= 0) { Lref = gs.slice(0, ri).reduce((a, g) => a + g.len, 0) + frac * gs[ri].len; rearName = gs[ri].name; }
    } else if (design.parts.length) {
      let ri = -1;
      for (let i = design.parts.length - 1; i >= 0; i--) { const q = design.parts[i]; if (q.kind !== 'bend' && q.d2 < q.d1 - 1e-9) { ri = i; break; } }
      if (ri >= 0) {
        let j = ri; while (j > 0 && design.parts[j - 1].kind !== 'bend' && design.parts[j - 1].d2 < design.parts[j - 1].d1 - 1e-9) j--;
        const run = design.parts.slice(j, ri + 1).reduce((a, q) => a + q.len, 0);
        Lref = design.parts.slice(0, j).reduce((a, q) => a + C.centreLen(q), 0) + frac * run; rearName = 'parts ' + (j + 1) + ' to ' + (ri + 1);
      }
    }
    const vol = design.parts.reduce((a, q) => a + C.volume(q, design), 0);
    const portD = p.portD > 0 ? p.portD : (design.parts[0] ? design.parts[0].d1 : 0);
    const vPort = Math.PI / 4 * portD * portD * port;
    const out = { Lref, Ltuned: Lref != null ? Lref + port : null, rear: rearName, frac, volume: vol, volumeWithPort: vol + vPort, portVolume: vPort };
    if (out.Ltuned > 0 && p.ed > 0 && p.tC != null) out.rpm = ccTunedRpm(p.ed, p.tC, out.Ltuned, p.form);
    return out;
  }

  /* ---------------- templates: each gives a design with its definition groups (parts generated) ---------------- */
  function ccGroupsDesign(name, segs, o) {
    let d = C.newDesign(Object.assign({ name, sizes: 'inside', t: 1.0, minLen: 20 }, o || {}));
    d.groups = segs.filter(s => s.len > 1e-9).map((s, i) => C.makeGroup({ id: i + 1, name: s.name, d1: s.d0, d2: s.d1, len: s.len, shape: s.shape || 'straight',
      split: s.split || (Math.abs(s.d0 - s.d1) < 1e-9 ? 'number' : 'length'), n: s.n || 1, target: s.target || 60 }));
    d.nextId = 1;
    d = C.generate(d).design;
    return d;
  }
  const CC_TEMPLATES = [
    { id: 'single', name: 'Single-stage diffuser (two-stroke)', what: 'Header, one diffuser cone, belly, baffle cone and stinger, sized by the tuned-length rule.' },
    { id: 'two', name: 'Two-stage diffuser (two-stroke, Blair)', what: 'Blair\'s six sections from the rpm, port timing, port size and engine type.' },
    { id: 'four', name: 'Four-stroke header, collector and megaphone', what: 'A straight header, a collector and a megaphone cone at a chosen angle.' },
    { id: 'pie', name: 'Pie-cut bend', what: 'Equal pie-cut pieces of tube making a bend of a chosen angle and radius.' },
    { id: 'mandrel', name: 'Mandrel-bend chain', what: 'Straight tube and bought mandrel bends from a short list: 200; 90@100; 150; 90@100 r90; ...' },
    { id: 'free', name: 'Free modelling', what: 'One straight section split into a few parts, to shape by hand.' },
    { id: 'reverse', name: 'Rebuild from measurements', what: 'A pasted table of stations and diameters (distance from the start, diameter) from a pipe or a scan.' }];
  function ccTemplate(id, p) {
    p = p || {};
    if (id === 'single') {
      const q = Object.assign({ rpm: 8000, ed: 190, egt: 396.111, dh: 41.275, br: 2.6, da: 8, bl: 0.5, ba: 20, sr: 0.61, rp: 50, port: 0 }, p);
      const r = ccJennings(q); if (r.err && !r.segs) throw new Error(r.err);
      const segs = r.segs.map((s, i) => Object.assign({}, s, i === 0 ? { len: r.build, target: 60 } : {}, { n: s.name === 'Diffuser' ? 4 : s.name === 'Baffle cone' ? 3 : 1, split: 'number' }));
      return Object.assign(ccGroupsDesign('Single-stage chamber', segs), { calc: { ed: q.ed, tC: q.egt, frac: q.rp / 100, port: q.port, form: 'jennings' } });
    }
    if (id === 'two') {
      const q = Object.assign({ rpm: 8000, ed: 190, exd: 41.275, type: 'mx', port: 0 }, p);
      const r = ccBlair(q); if (r.err) throw new Error(r.err);
      const segs = r.segs.map((s, i) => Object.assign({}, s, i === 0 ? { len: r.build, d0: r.dBuild } : {}, { split: 'number', n: /diffuser/i.test(s.name) ? 3 : s.name === 'Baffle cone' ? 3 : 1 }));
      return Object.assign(ccGroupsDesign('Two-stage chamber (Blair)', segs), { calc: { ed: q.ed, tC: r.T, frac: 1, port: q.port, form: 'blair' } });
    }
    if (id === 'four') {
      const q = Object.assign({ dp: 44.45, lh: 800, dc: 79.5, lc: 150, ang: 8, er: 2 }, p);
      const dex = q.dc * Math.sqrt(q.er);
      return ccGroupsDesign('Four-stroke header and megaphone', [{ name: 'Header', len: q.lh, d0: q.dp, d1: q.dp, split: 'length', target: 200 },
        { name: 'Collector', len: Math.max(0, q.lc), d0: q.dc, d1: q.dc }, { name: 'Megaphone', len: ccConeLen(q.dc, dex, q.ang), d0: q.dc, d1: dex, split: 'number', n: 3 }], { sizes: 'inside', t: 1.2 });
    }
    if (id === 'pie') {
      const q = Object.assign({ od: 50.8, wall: 1.65, clr: 101.6, angle: 90, n: 6, lead: 100 }, p);
      const d = C.newDesign({ name: 'Pie-cut bend', sizes: 'outside', t: q.wall, minLen: 0, tubeEqual: true });
      const h = q.angle / (2 * q.n), chord = 2 * q.clr * Math.sin(h * D2R);
      const mk = o => C.makePart(Object.assign({ id: C.nextId(d), d1: q.od, d2: q.od, tube: true, wall: q.wall }, o));
      if (q.lead > 0) d.parts.push(mk({ len: q.lead, a2: 0 }));
      for (let i = 0; i < q.n; i++) d.parts.push(mk({ len: chord, a1: h, a2: h }));
      if (q.lead > 0) d.parts.push(mk({ len: q.lead }));
      d.parts.forEach(x => { x.orig = C.origOf(x); });
      return d;
    }
    if (id === 'mandrel') {
      const q = Object.assign({ od: 50.8, wall: 1.65, list: '200; 90@100; 150; 90@100 r90; 100; 45@150 r-90; 120' }, p);
      const d = C.newDesign({ name: 'Mandrel-bend chain', sizes: 'outside', t: q.wall, minLen: 0 });
      String(q.list).split(/[;\n]+/).map(s => s.trim()).filter(Boolean).forEach(tok => {
        const m = /^(-?[\d.]+)\s*@\s*([\d.]+)(?:\s*r\s*(-?[\d.]+))?$/i.exec(tok);
        if (m) d.parts.push(C.makeBend({ id: C.nextId(d), od: q.od, wall: q.wall, angle: +m[1], clr: +m[2], rot: m[3] ? +m[3] : 0 }, d));
        else if (/^[\d.]+$/.test(tok)) { const x = C.makePart({ id: C.nextId(d), d1: q.od, d2: q.od, len: +tok, tube: true, wall: q.wall }); d.parts.push(x); }
        else throw new Error('Not understood: "' + tok + '". Write a straight as its length (200) and a bend as angle@radius with an optional rotation (90@100 r90).');
      });
      return d;
    }
    if (id === 'free') return ccGroupsDesign('Free design', [{ name: 'Section', len: p.len || 300, d0: p.d || 50, d1: p.d || 50, split: 'number', n: p.n || 4 }]);
    if (id === 'reverse') {
      const rows = ccParseStations(p.text || '');
      if (rows.length < 2) throw new Error('Paste at least two rows: distance from the start and the diameter at it.');
      const segs = [];
      for (let i = 1; i < rows.length; i++) segs.push({ name: 'Station ' + i, len: rows[i][0] - rows[i - 1][0], d0: rows[i - 1][1], d1: rows[i][1], shape: p.spline ? 'spline' : 'straight', split: 'number', n: 1 });
      return ccGroupsDesign('Rebuilt from measurements', segs, { sizes: p.sizes || 'outside', minLen: 0 });
    }
    throw new Error('Unknown template ' + id + '.');
  }
  /* rows of "distance diameter" (spaces, tabs, commas or semicolons between; a comma decimal is taken when the
     separator is a semicolon or tab); sorted by distance, repeated distances dropped */
  function ccParseStations(text) {
    const rows = [];
    String(text).split(/\r?\n/).forEach(line => {
      const s = line.trim(); if (!s || /^[#a-z]/i.test(s)) return;
      const parts = (/[;\t]/.test(s) ? s.split(/[;\t]+/).map(x => x.replace(',', '.')) : s.split(/[\s,]+/)).map(x => parseFloat(x)).filter(x => Number.isFinite(x));
      if (parts.length >= 2) rows.push([parts[0], parts[1]]);
    });
    rows.sort((a, b) => a[0] - b[0]);
    return rows.filter((r, i) => i === 0 || r[0] > rows[i - 1][0] + 1e-9);
  }
  /* the other tuning program's export files: the format is not known to us yet. This hook is where a reader goes
     once the owner sends a sample file; until then it says so. */
  function ccImportForeign(text, name) {
    void text;
    throw new Error('The file ' + (name ? '"' + name + '" ' : '') + 'is in a format this module cannot read yet. Send a sample file so a reader can be written for it.');
  }

  /* (round three) a chamber as the 2-Stroke tab hands it on (its FX.two: {title, segs: [[name, length, d0, d1]] in mm,
     inside diameters, port face to stinger tip with the header from the flange; wall_mm}) as a design: one definition
     section per row in the same order, sizes inside, the sheet the wall; cones split into three parts, straight
     sections left whole. opt.calc: the Calculation tab's inputs (port timing, gas temperature, rule). ConeSound.fx of the
     result gives the same rows back (web/tests/cone_tab_ui.js checks it). */
  function ccFromSegs(fx, opt) {
    opt = opt || {};
    if (!fx || !Array.isArray(fx.segs) || !fx.segs.length) throw new Error('There is no chamber to open: fill in the 2-Stroke tab first.');
    const segs = fx.segs.map(s => ({ name: String(s[0]), len: +s[1], d0: +s[2], d1: +s[3] }));
    if (segs.some(s => !ccFin(s.len, s.d0, s.d1) || s.len < 0 || !(s.d0 > 0) || !(s.d1 > 0))) throw new Error('The chamber has a section without a length or a diameter.');
    const d = ccGroupsDesign(fx.title || 'Expansion chamber', segs.map(s => Object.assign(s, { split: 'number', n: Math.abs(s.d0 - s.d1) < 1e-9 ? 1 : 3 })),
      { sizes: 'inside', t: fx.wall_mm > 0 ? +fx.wall_mm : 1.0 });
    if (opt.calc) d.calc = Object.assign({}, opt.calc);
    return d;
  }

  return { sos: ccSos, coneLen: ccConeLen, tunedLen: ccTunedLen, tunedRpm: ccTunedRpm, jennings: ccJennings, blair: ccBlair, BLAIR: CC_BLAIR, BLAIR_LP: CC_BLAIR_LP,
    resonance: ccResonance, TEMPLATES: CC_TEMPLATES, template: ccTemplate, parseStations: ccParseStations, importForeign: ccImportForeign, fromSegs: ccFromSegs };
}));
