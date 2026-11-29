// Cone Builder production document (web/cone/cone_doc.js): the tube-bending table on a known three-bend tube against
// the hand calculation in docs/CONE_BUILDER_1_2026-11-29.md, the developed length by two routes, bends of 180 degrees
// and more split, kinks as CLR 0, pie-cut lengths against the closed form, the parts lists, HTML, PDF and spreadsheet.
//   node web/tests/cone_doc.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const X = require(path.join(__dirname, '..', 'cone', 'cone_export.js'));
const D = require(path.join(__dirname, '..', 'cone', 'cone_doc.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const V = C.vec, near = (a, b, t) => V.dist(a, b) < (t || 1e-3);

// the three-bend tube of the write-up: 200 straight, 90 deg on 100 CLR (rotation 0), 150 straight, 90 deg on 100 CLR
// (rotation 90), 100 straight, 45 deg on 150 CLR (rotation -90), 120 straight; 50.8 x 1.65 tube
function threeBend() {
  const d = C.newDesign({ name: 'Three-bend tube', sizes: 'outside', t: 1.65 });
  const tube = (id, len) => C.makePart({ id, d1: 50.8, d2: 50.8, len, tube: true, wall: 1.65 });
  d.parts = [tube(1, 200), C.makeBend({ id: 2, od: 50.8, wall: 1.65, angle: 90, clr: 100, rot: 0 }, d), tube(3, 150),
    C.makeBend({ id: 4, od: 50.8, wall: 1.65, angle: 90, clr: 100, rot: 90 }, d), tube(5, 100),
    C.makeBend({ id: 6, od: 50.8, wall: 1.65, angle: 45, clr: 150, rot: -90 }, d), tube(7, 120)];
  return d;
}
{
  const bt = D.bendTable(threeBend()), r = bt.rows;
  const t225 = 150 * Math.tan(22.5 * Math.PI / 180);
  const hand = [[0, 0, 0], [300, 0, 0], [300, 0, 350], [300, -200 - t225, 350], [300 - 150 * (1 - Math.SQRT1_2) - 120 * Math.SQRT1_2, -200 - 150 * Math.SQRT1_2 - 120 * Math.SQRT1_2, 350]];
  ok(r.length === 5 && r.map(x => x.label).join(',') === 'Start,Bend 1,Bend 2,Bend 3,End', 'bending table: start, three bends, end (' + r.map(x => x.label).join(', ') + ')');
  ok(r.every((x, i) => near(x.p, hand[i])), 'bending table: points as the hand calculation: (0,0,0), (300,0,0), (300,0,350), (300,-262.132,350), (171.213,-390.919,350) [' + r.map(x => x.p.map(v => v.toFixed(3)).join(',')).join(' | ') + ']');
  ok(r[1].clr === 100 && r[2].clr === 100 && r[3].clr === 150 && Math.abs(r[1].angle - 90) < 1e-9 && Math.abs(r[3].angle - 45) < 1e-9, 'bending table: radii 100, 100, 150 and angles 90, 90, 45');
  ok(Math.abs(r[1].L - 200) < 1e-9 && Math.abs(r[2].L - 150) < 1e-9 && Math.abs(r[3].L - 100) < 1e-9 && Math.abs(r[4].L - 120) < 1e-9, 'bending table: straights before each bend 200, 150, 100 and 120 to the end');
  ok(r[1].R === null && Math.abs(r[2].R - 90) < 1e-9 && Math.abs(r[3].R + 90) < 1e-9, 'bending table: plane rotations -, +90, -90 deg');
  const hand_dev = 200 + 150 + 100 + 120 + 100 * Math.PI / 2 * 2 + 150 * Math.PI / 4;
  ok(Math.abs(bt.developed - hand_dev) < 1e-9 && Math.abs(bt.developed - 1001.969) < 1e-3, 'bending table: developed centreline ' + bt.developed.toFixed(3) + ' mm = 570 straight + 431.969 arc');
  // a second route: from the points alone, sum of the legs less 2 R tan(A/2) at each bend plus the arcs
  let legs = 0; for (let i = 1; i < r.length; i++) legs += V.dist(r[i].p, r[i - 1].p);
  const viaPI = legs - [1, 2, 3].reduce((a, i) => a + 2 * r[i].clr * Math.tan(r[i].angle / 2 * Math.PI / 180), 0) + [1, 2, 3].reduce((a, i) => a + r[i].clr * r[i].angle * Math.PI / 180, 0);
  ok(Math.abs(viaPI - bt.developed) < 1e-9, 'bending table: the developed length again from the points (legs ' + legs.toFixed(3) + ' less the tangents plus the arcs)');
}
{
  // a U-bend: 180 deg on 60 CLR is split into two 90 deg partial bends whose points are finite
  const d = C.newDesign();
  d.parts = [C.makePart({ id: 1, d1: 40, d2: 40, len: 50, tube: true }), C.makeBend({ id: 2, od: 40, wall: 1.5, angle: 180, clr: 60 }, d), C.makePart({ id: 3, d1: 40, d2: 40, len: 50, tube: true })];
  const r = D.bendTable(d).rows;
  ok(r.length === 4 && r[1].label === 'Bend 1a' && r[2].label === 'Bend 1b' && Math.abs(r[1].angle - 90) < 1e-9 && r[1].clr === 60, 'bending table: a 180 deg bend is split into equal partial bends 1a and 1b of 90 deg');
  ok(near(r[1].p, [110, 0, 0]) && near(r[2].p, [110, 0, 120]) && near(r[3].p, [0, 0, 120]), 'bending table: the partial bends\' points (110,0,0) and (110,0,120), end (0,0,120)');
  const d3 = C.newDesign(); d3.parts = [C.makeBend({ id: 1, od: 40, wall: 1.5, angle: 270, clr: 60 }, d3)];
  ok(D.bendTable(d3).rows.length === 4 && Math.abs(D.bendTable(d3).rows[1].angle - 135) < 1e-9, 'bending table: 270 deg in two partial bends of 135 deg');
}
{
  // kinks: a chamber of cones with cut angles lists its joints as CLR 0
  const d = C.newDesign({ sizes: 'outside', t: 1.0 });
  d.parts = [C.makePart({ id: 1, d1: 40, d2: 60, len: 100, a2: 5 }), C.makePart({ id: 2, d1: 60, d2: 90, len: 150, a1: 5, a2: 5, seam: 0 }), C.makePart({ id: 3, d1: 90, d2: 90, len: 80, a1: 5 })];
  const bt = D.bendTable(d);
  ok(bt.kinks === 2 && bt.rows[1].clr === 0 && Math.abs(bt.rows[1].angle - 10) < 1e-9 && bt.rows[1].label === 'Kink (part 1 to 2)', 'bending table: two kinks of 10 deg, CLR 0, named by their parts');
  ok(near(bt.rows[1].p, [100, 0, 0], 1e-9), 'bending table: a kink\'s point is the joint centre');
}
{
  // pie cut: a cylinder cut at a1 and a2 has long and short sides L + r (tan a1 + tan a2) and L - r (...)
  const d = C.newDesign({ sizes: 'outside', t: 1.65 });
  const p = C.makePart({ d1: 50.8, d2: 50.8, len: 60, a1: 11.25, a2: 11.25, tube: true, wall: 1.65, seam: 90 });
  const cl = D.cutLengths(p, d), e = 25.4 * 2 * Math.tan(11.25 * Math.PI / 180);
  ok(Math.abs(cl.long - (60 + e)) < 1e-9 && Math.abs(cl.short - (60 - e)) < 1e-9 && cl.mid === 60, 'pie cut: long side ' + cl.long.toFixed(3) + ', short side ' + cl.short.toFixed(3) + ' mm, as L +- r (tan a1 + tan a2)');
  ok(Math.abs(cl.shortDeg + 90) < 1e-9 && Math.abs(cl.shortArc - 25.4 * 1.5 * Math.PI) < 1e-9, 'pie cut: the short side (the lean side) 270 deg round from a seam at 90 deg');
}
{
  // a design with all kinds: lists, order list, HTML, spreadsheet, PDF
  const d = threeBend();
  d.parts.splice(1, 0, C.makePart({ id: 10, d1: 50.8, d2: 76.2, len: 120, a2: 4 }), C.makePart({ id: 11, d1: 76.2, d2: 50.8, len: 120, a1: 4 }));
  d.parts[3].libId = 'test-1'; d.parts[3].libAngle = 90; d.parts[3].note = 'Maker A 90-200'; d.parts[3].angle = 85; C.bendSync(d.parts[3], d);
  const cones = D.coneRows(d), tubes = D.tubeRows(d), ord = D.orderList(d);
  ok(cones.length === 2 && cones.every(c => c.flatW > 0 && c.volume > 0), 'lists: two sheet-metal cones with flat sizes and volumes');
  ok(tubes.length === 7 && tubes.filter(t => t.type === 'Mandrel bend').length === 3 && tubes.filter(t => t.type === 'Straight tube').length === 4, 'lists: four straight tubes and three bends');
  ok(tubes.find(t => t.lib).modified && ord.length === 3 && ord.reduce((a, e) => a + e.qty, 0) === 3, 'lists: the library bend whose angle was changed is flagged; three bends to order');
  const html = D.html(d, { units: 'in', flatPictures: true });
  ok((html.match(/<table>/g) || []).length === 4 && /in \(\d+\.\d mm\)/.test(html) && /<svg/.test(html), 'HTML: four tables, inches first with mm beside, flat pictures');
  ok(/angle changed from 90\.0°/.test(html) && /0 \(kink\)/.test(html), 'HTML: the changed library angle and the kinks are shown');
  const sh = D.sheets(d);
  ok(sh.length === 3 && sh[2].rows[sh[2].rows.length - 1][0] === 'Developed centreline' && sh[0].rows[0].indexOf('D1 in') >= 0, 'spreadsheet: three sheets, both units in their own columns, developed length');
  const z = D.xlsx(d);
  ok(z[0] === 0x50 && z[1] === 0x4b && z.length > 2000, 'spreadsheet: an .xlsx zip of ' + z.length + ' bytes');
  ok(/^# Sheet metal cones\r\nPart,Group,D1 mm/.test(D.csv(d)), 'spreadsheet: the CSV has all three tables');
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAGAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCzRRRXwR9sf//Z', 'base64');
  const pdf = D.pdf(d, { flatPictures: true, images: [{ jpeg: new Uint8Array(jpeg), w: 8, h: 6, caption: 'test' }], paper: 'A4' });
  const s = Buffer.from(pdf.bytes).toString('latin1');
  const sx = s.lastIndexOf('startxref'), off = parseInt(s.slice(sx + 9).trim(), 10), lines = s.slice(off).split('\n'), n = +lines[1].split(' ')[1];
  let allOk = s.slice(off, off + 4) === 'xref';
  for (let i = 1; i < n; i++) { const o = parseInt(lines[2 + i].slice(0, 10), 10); allOk = allOk && new RegExp('^' + i + ' 0 obj').test(s.slice(o, o + 12)); }
  ok(allOk && pdf.pages >= 2, 'PDF: ' + pdf.pages + ' pages, every cross-reference entry points at its object');
  ok(/\/Filter \/DCTDecode/.test(s) && /\/Im1 Do/.test(s) && /Tube-bending table/.test(s) && /Parts list: sheet-metal cones/.test(s), 'PDF: the tables and the project picture (JPEG) are in it');
  ok(D.len(76.2, 'mm') === '76.2 mm (3.000 in)' && D.len(76.2, 'in') === '3.000 in (76.2 mm)' && D.vol(16387.064, 'in') === '1.00 in³ (16.4 cm³)', 'units: lengths and volumes in both units, the chosen one first');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
