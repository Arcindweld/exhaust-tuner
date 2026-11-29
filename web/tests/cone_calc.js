// Cone Builder calculation (web/cone/cone_calc.js): its two-stroke formulas agree with the page's own (calcTwo and
// calcTwoBlair loaded out of web/index.html in Node) on three cases each; the resonance rpm round-trips; the templates
// give valid designs; the measured-stations parser; the import hook says plainly what it needs.
//   node web/tests/cone_calc.js
const path = require('path');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const K = require(path.join(__dirname, '..', 'cone', 'cone_calc.js'));
const P = require(path.join(__dirname, '..', '..', 'tools', 'cone', 'page_fn.js')).load(['rad', 'sos', 'coneLen', 'fin', 'BLAIR_TYPES', 'BLAIR_LP', 'blairLt', 'calcTwo', 'calcTwoBlair']);
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const segsSame = (a, b) => a.length === b.length && a.every((s, i) => s.name === b[i].name && Math.abs(s.len - b[i].len) < 1e-9 && Math.abs(s.d0 - b[i].d0) < 1e-9 && Math.abs(s.d1 - b[i].d1) < 1e-9);
const jcases = [{ rpm: 8000, ed: 190, egt: 396.111, dh: 41.275, br: 2.6, da: 8, bl: 0.5, ba: 20, sr: 0.61, rp: 50, port: 0 },
  { rpm: 11500, ed: 196, egt: 550, dh: 34, br: 3.1, da: 9, bl: 0.8, ba: 22, sr: 0.6, rp: 66.7, port: 20 },
  { rpm: 6500, ed: 175, egt: 450, dh: 48, br: 2.4, da: 7, bl: 0.3, ba: 16, sr: 0.62, rp: 40, port: 30 }];
jcases.forEach((q, i) => {
  const a = K.jennings(q), b = P.calcTwo(q);
  ok(Math.abs(a.lt - b.lt) < 1e-9 && segsSame(a.segs, b.segs) && Math.abs(a.reflectX - b.reflectX) < 1e-9 && Math.abs(a.build - b.build) < 1e-9,
    'single-stage case ' + (i + 1) + ' (' + q.rpm + ' rpm, ' + q.ed + ' deg): tuned length ' + a.lt.toFixed(3) + ' mm and every section the same as the page\'s calcTwo');
});
const bcases = [{ rpm: 8000, ed: 190, exd: 41.275, type: 'mx', port: 0 }, { rpm: 12000, ed: 198, exd: 38, type: 'gp', port: 25 }, { rpm: 7000, ed: 180, exd: 44, type: 'enduro', port: 15 }];
bcases.forEach((q, i) => {
  const a = K.blair(q), b = P.calcTwoBlair(q);
  ok(Math.abs(a.lt - b.lt) < 1e-9 && segsSame(a.segs, b.segs) && Math.abs(a.build - b.build) < 1e-9 && Math.abs(a.dBuild - b.dBuild) < 1e-9 && a.D.every((x, k) => Math.abs(x - b.D[k]) < 1e-9),
    'Blair case ' + (i + 1) + ' (' + q.type + ', ' + q.rpm + ' rpm): tuned length ' + a.lt.toFixed(3) + ' mm, diameters and sections the same as the page\'s calcTwoBlair');
});
ok(Math.abs(K.sos(500) - P.sos(500)) < 1e-12 && Math.abs(K.coneLen(40, 100, 8) - P.coneLen(40, 100, 8)) < 1e-12, 'speed of sound and cone length the same as the page\'s');
// resonance: the Blair template measured to the start of the stinger tunes back to its rpm
{
  const d = K.template('two', { rpm: 9500, ed: 192, exd: 40, type: 'gp', port: 20 });
  const r = K.resonance(d, Object.assign({}, d.calc, { frac: 1 }));
  ok(Math.abs(r.rpm - 9500) < 1e-6 && r.rear === 'Baffle cone', 'resonance: the Blair template to the end of its baffle (port added back) tunes ' + r.rpm.toFixed(2) + ' rpm, as asked');
  const s = K.template('single', {});
  const rs = K.resonance(s, s.calc), j = K.jennings({ rpm: 8000, ed: 190, egt: 396.111, dh: 41.275, br: 2.6, da: 8, bl: 0.5, ba: 20, sr: 0.61, rp: 50, port: 0 });
  ok(Math.abs(rs.Ltuned - j.lt) < 1e-6 && Math.abs(rs.rpm - 8000) < 1e-6, 'resonance: the single-stage template at half its baffle is the tuned length ' + rs.Ltuned.toFixed(2) + ' mm, 8000 rpm');
  const v = s.parts.reduce((a, p) => a + C.volume(p, s), 0);
  const rp = K.resonance(s, Object.assign({}, s.calc, { port: 30, portD: 40 }));
  ok(Math.abs(rp.volume - v) < 1e-6 && Math.abs(rp.volumeWithPort - v - Math.PI * 400 * 30) < 1e-6, 'resonance: volume ' + (v / 1000).toFixed(1) + ' cm3 without the port, plus the port\'s pi/4 d^2 L with it');
  const two = K.tunedLen(190, 500, 9000, 'jennings'), bl = K.tunedLen(190, 500, 9000, 'blair');
  ok(Math.abs(K.tunedRpm(190, 500, two, 'jennings') - 9000) < 1e-9 && Math.abs(bl / two - 83.3 / (1000 / 12)) < 1e-12, 'tuned length and rpm are inverses; Blair\'s 83.3 is 1000/12 rounded');
}
// templates
for (const t of K.TEMPLATES) {
  const p = t.id === 'reverse' ? { text: '0 40\n100 42\n350 110\n470 110\n700 25\n900 25' } : {};
  const d = K.template(t.id, p);
  const bad = d.parts.map(x => C.checkPart(x, d)).filter(e => e.length);
  ok(d.parts.length > 0 && bad.length === 0, 'template ' + t.id + ': ' + d.parts.length + ' valid parts' + (d.groups.length ? ' from ' + d.groups.length + ' groups' : ''));
}
{
  const pie = K.template('pie', { od: 50.8, clr: 120, angle: 90, n: 5, lead: 0 }), pl = C.place(pie);
  ok(C.vec.dist(pl[pl.length - 1].e, [120, 0, 120]) < 1e-9, 'template pie: 5 pieces on 120 CLR turn 90 deg to (120, 0, 120)');
  const m = K.template('mandrel', {}), pm = C.place(m);
  ok(m.parts.length === 7 && C.vec.dist(pm[6].e, [171.21320343559643, -390.9188309203678, 350]) < 1e-6, 'template mandrel: the default list is the three-bend tube of the write-up');
  let threw = ''; try { K.template('mandrel', { list: '200; ninety' }); } catch (e) { threw = e.message; }
  ok(/Not understood/.test(threw), 'template mandrel: a word it cannot read gets a plain message');
  const st = K.parseStations('x d\n0;40,5\n100\t42\n50, 41\n100 99');
  ok(st.length === 3 && st[0][1] === 40.5 && st[1][0] === 50 && st[2][1] === 42, 'stations: header line skipped, ; and tab with comma decimals, sorted, repeats dropped');
  const rv = K.template('reverse', { text: '0 40\n200 80\n400 80' });
  ok(rv.groups.length === 2 && Math.abs(rv.parts.reduce((a, x) => a + x.len, 0) - 400) < 1e-9, 'template reverse: one group per pair of stations, the length kept');
  threw = ''; try { K.importForeign('x', 'pipe.abc'); } catch (e) { threw = e.message; }
  ok(/Send a sample file/.test(threw), 'import hook: the unknown format asks for a sample file');
}
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
