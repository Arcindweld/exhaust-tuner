/* Cone Builder bend library: the bought mandrel bends of web/cone/bends.json (from the Parts data of web/index.html)
   and the owner's own bends kept with the project, filtered by diameter (within 10 % of the part's by default), angle,
   material and words. Pure functions, no DOM. window.ConeBends in a page; require() in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConeBends = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MATS = ['stainless', 'titanium', 'aluminium', 'mild steel', 'nickel alloy', 'other'];
  /* opt: od (mm, the part's outside diameter), near (fraction, default 0.10; 0 = any size), angle (degrees or null),
     mat (a class from MATS or ''), text (words that must all appear), own (the project's own bends, listed first) */
  function cbnFilter(list, opt) {
    opt = opt || {};
    const near = opt.near != null ? opt.near : 0.10, words = String(opt.text || '').toLowerCase().split(/\s+/).filter(Boolean);
    const all = (opt.own || []).map(b => Object.assign({ own: true }, b)).concat(list || []);
    return all.filter(b => {
      if (opt.od > 0 && near > 0 && Math.abs(b.od_mm - opt.od) > near * opt.od + 1e-9) return false;
      if (opt.angle != null && opt.angle !== '' && Math.abs(b.angle - +opt.angle) > 1e-6) return false;
      if (opt.mat && b.matClass !== opt.mat) return false;
      if (words.length) { const hay = [b.brand, b.pn, b.material, b.matClass, b.od_in, b.clr_in, b.angle].join(' ').toLowerCase(); if (!words.every(w => hay.indexOf(w) >= 0)) return false; }
      return true;
    }).sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || (opt.od > 0 ? Math.abs(a.od_mm - opt.od) - Math.abs(b.od_mm - opt.od) : 0) || a.od_mm - b.od_mm || a.clr_mm - b.clr_mm || a.angle - b.angle);
  }
  /* an own bend from sizes in mm */
  function cbnOwn(o, n) {
    if (!(o.od_mm > 0) || !(o.clr_mm > 0) || !(o.angle > 0 && o.angle <= 360)) throw new Error('An own bend needs an outside diameter, a centreline radius and an angle of 1 to 360 degrees.');
    if (o.wall_mm != null && !(o.wall_mm > 0 && o.wall_mm < o.od_mm / 2)) throw new Error('The wall must be above 0 and under half the diameter.');
    return { id: 'own' + (n || 1), brand: 'Own', pn: o.name || 'Own bend', od_mm: +o.od_mm, wall_mm: o.wall_mm != null ? +o.wall_mm : null, clr_mm: +o.clr_mm, angle: +o.angle,
      od_in: +(o.od_mm / 25.4).toFixed(4), clr_in: +(o.clr_mm / 25.4).toFixed(4), wall_in: o.wall_mm != null ? +(o.wall_mm / 25.4).toFixed(4) : null, material: o.material || '', matClass: o.matClass || 'other', own: true };
  }
  /* the library entry as the core's useBend wants it */
  function cbnLib(b) { return { id: b.id, od_mm: b.od_mm, wall_mm: b.wall_mm, clr_mm: b.clr_mm, angle: b.angle, brand: b.brand, pn: b.pn }; }
  function cbnAngles(list) { return [...new Set((list || []).map(b => b.angle))].sort((a, b) => a - b); }
  return { MATS, filter: cbnFilter, own: cbnOwn, lib: cbnLib, angles: cbnAngles };
}));
