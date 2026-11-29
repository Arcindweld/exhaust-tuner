// Cone Builder to the sound model (web/cone/cone_sound.js): a design as [name, length along the centreline, d0, d1]
// rows (mm, inside), against a hand case; a Blair chamber from the 2-Stroke tab's own formula comes back as the
// 2-Stroke tab's rows; kinks listed; the Sound tab's rows (volume kept, at most ten).
//   node web/tests/cone_sound.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const K = require(path.join(__dirname, '..', 'cone', 'cone_calc.js'));
const SN = require(path.join(__dirname, '..', 'cone', 'cone_sound.js'));
const P = require(path.join(__dirname, '..', '..', 'tools', 'cone', 'page_fn.js')).load(['rad', 'sos', 'coneLen', 'fin', 'BLAIR_TYPES', 'BLAIR_LP', 'blairLt', 'calcTwo', 'calcTwoBlair']);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const near = (a, b, t) => Math.abs(a - b) <= (t == null ? 1e-9 : t);

/* The hand case. Inside sizes, 1.0 mm sheet. In flow order:
   1. cone 40 to 60 mm inside over 100 mm, square ends            -> [Cone 1, 100, 40, 60]
   2. a 90 deg mandrel bend, 63.5 OD x 1.5 wall on 100 CLR         -> inside 63.5 - 3 = 60.5; length 100 x pi / 2 = 157.0796
   3. tube 60 mm inside, 150 long, its end cut at 5 deg            -> [Tube 3, 150, 60, 60]
   4. tube 60 mm inside, 120 long, its start cut at 5 deg          -> a kink of 5 + 5 = 10 deg at joint 3, 100 + 157.0796
                                                                      + 150 = 407.0796 mm along
   5. cone 60 to 30 mm inside over 80 mm (rotation 180)            -> [Cone 5, 80, 60, 30]
   Total 100 + 157.0796 + 150 + 120 + 80 = 607.0796 mm. The bend sits between a cone and a tube, both square: no kink
   there (a bend's ends are square to its arc). */
{
  const d = C.newDesign({ name: 'Hand case', sizes: 'inside', t: 1.0, minLen: 0 });
  d.parts.push(C.makePart({ id: 1, d1: 40, d2: 60, len: 100 }));
  d.parts.push(C.makeBend({ id: 2, od: 63.5, wall: 1.5, angle: 90, clr: 100 }, d));
  d.parts.push(C.makePart({ id: 3, d1: 60, d2: 60, len: 150, a2: 5, tube: true }));
  d.parts.push(C.makePart({ id: 4, d1: 60, d2: 60, len: 120, a1: 5, tube: true }));
  d.parts.push(C.makePart({ id: 5, d1: 60, d2: 30, len: 80, rot: 180 }));
  const h = SN.segments(d);
  const want = [['Cone 1', 100, 40, 60], ['Bend 2, 90 deg on 100.0 mm (3.94 in) CLR', 50 * Math.PI, 60.5, 60.5], ['Tube 3', 150, 60, 60], ['Tube 4', 120, 60, 60], ['Cone 5', 80, 60, 30]];
  ok(h.segs.length === 5 && h.segs.every((s, i) => s[0] === want[i][0] && near(s[1], want[i][1], 1e-9) && near(s[2], want[i][2], 1e-9) && near(s[3], want[i][3], 1e-9)),
    'hand case: five rows [name, length, d0, d1] as worked by hand: ' + h.segs.map(s => s[0] + ' ' + s[1].toFixed(4) + ' mm ' + s[2] + '-' + s[3]).join('; '));
  ok(near(h.length, 607.0796326794897, 1e-9), 'hand case: centreline length 607.0796 mm (23.9008 in): 570 of straights and cones plus 157.0796 of bend');
  ok(h.kinks.length === 1 && h.kinks[0].joint === 3 && near(h.kinks[0].deg, 10, 1e-9) && near(h.kinks[0].at, 407.0796326794897, 1e-9) && /kink of 10.0 deg between parts 3 and 4/.test(h.notes[0]),
    'hand case: one kink, 10 deg at joint 3, 407.08 mm (16.03 in) along, said in a note: ' + h.notes[0]);
  // outside sizes: the inside is the entered size less the wall square to the surface
  const o = C.newDesign({ sizes: 'outside', t: 2, minLen: 0, parts: [C.makePart({ id: 1, d1: 50, d2: 80, len: 150 })] });
  const ho = SN.segments(o), b = Math.atan(15 / 150);
  ok(near(ho.segs[0][2], 50 - 4 / Math.cos(b), 1e-9) && near(ho.segs[0][3], 80 - 4 / Math.cos(b), 1e-9),
    'sizes entered outside: the rows hold the inside, the 2 mm wall taken square to the cone (' + ho.segs[0][2].toFixed(4) + ' and ' + ho.segs[0][3].toFixed(4) + ' mm)');
  const r = SN.soundRows(h.segs);
  const V = s => Math.PI / 12 * s[1] * (s[2] * s[2] + s[2] * s[3] + s[3] * s[3]);
  ok(r.rows.length === 5 && r.rows.every((q, i) => near(q.L_mm, h.segs[i][1]) && near(Math.PI / 4 * q.d_mm * q.d_mm * q.L_mm, V(h.segs[i]), 1e-6)) && near(r.rows[0].d_mm, Math.sqrt((1600 + 2400 + 3600) / 3), 1e-9),
    'Sound tab rows: one pipe per row, each of the same length and volume (the first cone as ' + r.rows[0].d_mm.toFixed(3) + ' mm, sqrt((40^2 + 40 x 60 + 60^2) / 3))');
}

// the 2-Stroke tab's Blair chamber, made into a Cone Builder design by the template, comes back as the 2-Stroke tab's rows
{
  const q = { rpm: 9000, ed: 192, exd: 40, type: 'gp', port: 20 };
  const page = P.calcTwoBlair(q), fx = page.segs.map((s, i) => i === 0 ? [s.name, page.build, page.dBuild, s.d1] : [s.name, s.len, s.d0, s.d1]);
  const d = K.template('two', q);
  const h = SN.segments(d, { byGroup: true });
  ok(d.parts.length > fx.length && h.segs.length === fx.length && h.segs.every((s, i) => s[0] === fx[i][0] && near(s[1], fx[i][1], 1e-9) && near(s[2], fx[i][2], 1e-9) && near(s[3], fx[i][3], 1e-9)),
    'Blair chamber (9000 rpm, gp): the ' + d.parts.length + ' parts joined by group give back the 2-Stroke tab\'s own ' + fx.length + ' FX.two rows to 1e-9 (' + fx.map(s => s[0]).join(', ') + ')');
  const f = SN.fx(d);
  ok(f.segs.length === fx.length && f.wall_mm === d.t && f.title === d.name, 'fx(): the FX.two shape {title, segs, wall_mm}');
  ok(h.kinks.length === 0, 'the straight chamber has no kinks');
  // bent after the template: the parts changed apart from their group keep their own rows, and the kink is listed
  const b = C.ops.set(C.ops.set(d, [2], 'a2', 6), [3], 'a1', 6);
  const hb = SN.segments(b, { byGroup: true });
  ok(hb.kinks.length === 1 && near(hb.kinks[0].deg, 12, 1e-9) && near(hb.segs.reduce((a, s) => a + s[1], 0), h.length, 1e-9),
    'bent after the template (6 + 6 deg at joint 3): one kink of 12 deg listed, the same length along the centreline (' + hb.length.toFixed(3) + ' mm)');
  const many = SN.segments(d);
  const r = SN.soundRows(many.segs, { max: 10 });
  const Vt = many.segs.reduce((a, s) => a + Math.PI / 12 * s[1] * (s[2] * s[2] + s[2] * s[3] + s[3] * s[3]), 0);
  const Vr = r.rows.reduce((a, q) => a + Math.PI / 4 * q.d_mm * q.d_mm * q.L_mm, 0);
  ok(many.segs.length > 10 && r.rows.length === 10 && near(Vr, Vt, 1e-6 * Vt) && near(r.rows.reduce((a, q) => a + q.L_mm, 0), many.length, 1e-9) && r.notes.length === many.segs.length - 10,
    'the ' + many.segs.length + ' parts made into the Sound tab\'s ten sections: length and volume kept, each join noted (' + r.notes[0] + ')');
}
// a single row becomes two (the tab takes two to ten)
{
  const r = SN.soundRows([['Tube 1', 300, 50, 50]]);
  ok(r.rows.length === 2 && near(r.rows[0].L_mm, 150) && near(r.rows[1].d_mm, 50), 'one row: two halves of 150 mm (the Sound tab\'s least)');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
