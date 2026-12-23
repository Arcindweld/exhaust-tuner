// System Builder core (web/builder/sys_core.js) against references worked here, not read back from it. Runs in Node:
//   node tests/sys_core.js   (from web/)
//  1. straight pipe: the Fanno line's closed form between the two Mach numbers; a slow case against Darcy by hand;
//  2. the exit state and mass flow; choking is refused; 3. bends, cones, bricks, bench ratings, and the page's own bendK,
//  catDp and pie-cut sums; 4. a split: both sides need the same pressure, the flow adds up, a longer side gets less;
//  5. the books: parts' losses + speed change = the gauge; 6. geometry: a square of four bends closes, clocks, mirror,
//  pie cuts end where the smooth bend does; 7. edits; 8. order list; 9. STL and clearance to a known plane.
const fs = require('fs'), path = require('path'), C = require('../builder/sys_core.js'), V = C.V;
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; }, near = (a, w, t, m) => ok(Math.abs(a - w) <= t, m + ': ' + (+(+a).toPrecision(8)) + ', reference ' + (+(+w).toPrecision(8)));
const build = (parts, flow, start) => { const s = C.newSystem(); Object.assign(s.start, start || {}); Object.assign(s.flow, { by: 'flow', lbmin: 40, T: 800, cool: 0 }, flow || {}); let par = null, k = 0, od = s.start.od; const ids = []; parts.forEach(([t, o]) => { const p = C.makePart(t, o, od); C.attach(s, { par, k }, p); par = p.id; k = 0; if (p.type === 'reducer') od = p.od2; ids.push(p.id); }); return { s, ids }; };
const KG = 0.45359237 / 60, id = 0.0762 - 2 * 0.001651, A = Math.PI * id * id / 4, R = 8.314462618 / 0.02900773541068155;
{ // 1. Fanno, 4 m of 3 in tube: 4fL*/D(M1) - 4fL*/D(M2) = fL/D
  const { s, ids } = build([['straight', { L: 4000 }]]), r = C.solve(s), g = C.gammaOf(1073.15), md = 40 * KG;
  const fan = M => (1 - M * M) / (g * M * M) + (g + 1) / (2 * g) * Math.log((g + 1) * M * M / (2 + (g - 1) * M * M));
  const M2 = r.tips[0].M, Re = 4 * md / (Math.PI * id * 1.716e-5 * Math.pow(1073.15 / 273.15, 1.5) * 383.55 / (1073.15 + 110.4)), f = Math.pow(-1.8 * Math.log10(Math.pow(1.5e-6 / id / 3.7, 1.11) + 6.9 / Re), -2);
  let a = 0.01, b = M2; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (fan(m) - fan(M2) > f * 4 / id) a = m; else b = m; }
  near(r.start.M, a, 2e-6, 'Fanno line: the Mach number at the start of 4 m of 3 in pipe');
  near(r.start.p / 101325, M2 / a * Math.sqrt((1 + (g - 1) / 2 * M2 * M2) / (1 + (g - 1) / 2 * a * a)), 2e-5, 'and the static pressure there, over outside');
  const T2 = 1073.15 / (1 + (g - 1) / 2 * M2 * M2); near(101325 / (R * T2) * M2 * Math.sqrt(g * R * T2) * A, md, 1e-6, 'the exit state carries the mass flow typed');
  const slow = build([['straight', { L: 4000 }]], { lbmin: 4 }), q = C.solve(slow.s), m2 = 4 * KG, rho = 101325 / (R * 1073.15), v = m2 / rho / A, f2 = Math.pow(-1.8 * Math.log10(Math.pow(1.5e-6 / id / 3.7, 1.11) + 6.9 / (Re / 10)), -2);
  near(q.back, f2 * 4 / id * rho * v * v / 2, 0.01 * q.back, 'slow gas: Darcy by hand, Pa'); void ids;
}
ok(C.solve(build([['straight', { L: 1000 }]], { lbmin: 200 }).s).choked === true, 'five times the flow is refused as past the speed of sound');
near(C.massFlow({ by: 'hp', hp: 400, bsfc: 0.5, afr: 12.5 }) / KG, 400 * 0.5 * 13.5 / 60, 1e-9, '400 hp at 0.50 and 12.5 to 1 is 45 lb/min');
// 3.
near(C.ratedK(373, 20.4, 0.0602), 1.2, 0.06, 'a 2.5 in chambered muffler rated 373 cfm at 20.4 in of water: 2.2 on the bench less one head');
near(C.coneK(0.05, 0.05 * Math.SQRT2, 0), 0.30, 1e-6, 'sudden step to twice the area (ASHRAE table)'); near(C.coneK(0.05 * Math.SQRT2, 0.05, 0), 0.25, 1e-6, 'sudden step down from twice the area: 1.0 on the large head, 0.25 on the small');
ok(C.coneK(0.06, 0.07, 0.15) < C.coneK(0.06, 0.07, 0.02), 'a longer expander costs less than a short one');
{ // the page's own figures, taken from its source
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), grab = re => { const m = re.exec(h); if (!m) throw new Error('not found ' + re); return m[0]; };
  const page = new Function(grab(/const CRANE_BEND=.*\n/) + grab(/function bendK\(deg,rd,f\)\{[\s\S]*?\n\}/) + ';return bendK;')();
  let w = 0; for (const a of [15, 30, 45, 70, 80, 90, 95, 120, 180]) for (const rd of [0.8, 1, 1.5, 2.2, 3, 5]) w = Math.max(w, Math.abs(C.bendK(a, rd, 0.016) - page(a, rd, 0.016))); near(w, 0, 1e-12, 'bends agree with the page’s bendK, largest difference');
}
{ const g = { D: 0.1, L: 0.1, cpsi: 400, mil: 4 }, b = C.brickDp(0.2, 0.33, 4.2e-5, g), pitch = 0.00127, wd = pitch - 0.0001016, o = (wd / pitch) ** 2, v = 0.2 / (Math.PI * 0.0025 * o);
  ok(b.dp > 2 * 14.227 * 4.2e-5 * v * 0.1 / wd ** 2, 'a brick costs more than fully developed laminar flow in its cells'); ok(b.dp < 2.2 * 2 * 14.227 * 4.2e-5 * v * 0.1 / wd ** 2, 'and not more than about twice it'); }
// 4, 5.
{ const { s, ids } = build([['bend', { ang: 60 }], ['split']], { cool: 30 }), sp = ids[1]; const add = (par, k, t, o) => { const p = C.makePart(t, o, 63.5); C.attach(s, { par, k }, p); return p.id; };
  const a = add(sp, 0, 'straight', { L: 500 }), at = add(a, 0, 'tip'), b1 = add(sp, 1, 'straight', { L: 3000 }), b2 = add(b1, 0, 'bend', { ang: 90, clr: 80 }), r = C.solve(s);
  ok(!r.err && r.tips.length === 2, 'two tips'); near(r.tips[0].md + r.tips[1].md, r.md, 1e-9, 'the two sides carry all of it'); ok(r.rows[sp].share > 0.52, 'the short side takes more: ' + (100 * r.rows[sp].share).toFixed(1) + '%');
  near(r.paths[0].lost + r.paths[0].exitHead, r.paths[1].lost + r.paths[1].exitHead, 0.2, 'both paths need the same pressure, Pa'); r.paths.forEach((p, i) => near(p.lost + p.exitHead - r.startHead, r.back, 0.2, 'path ' + (i + 1) + ': losses and speed change make the gauge reading, Pa')); void at; void b2; }
{ const one = C.solve(build([['bend', { ang: 45 }]]).s).rows, two = build([['bend', { ang: 45 }], ['bend', { ang: 45 }]]), r = C.solve(two.s).rows, far = build([['bend', { ang: 45 }], ['straight', { L: 900 }], ['bend', { ang: 45 }]]), k = Object.values(one)[0].dp0; near((r[two.ids[0]].dp0 + r[two.ids[1]].dp0) / k, 1.70, 0.03, 'two bends end to end cost 1.70 of one'); near(C.solve(far.s).rows[far.ids[2]].dp0 / k, 1, 0.01, 'far apart each counts in full'); }
// 6.
{ const q = []; for (let i = 0; i < 4; i++) q.push(['straight', { L: 300 }], ['bend', { ang: 90, clr: 100, roll: 90 }]); const { s } = build(q, null, { x: 10, y: 20, z: 500 }), o = C.layout(s).open[0].F; near(V.len(V.sub(o.o, [10, 20, 500])), 0, 1e-9, 'four 90s clocked alike close a square, mm'); }
{ const { s } = build([['bend', { ang: 90, clr: 100, roll: 180 }]], null, { x: 0, y: 0, z: 500 }), o = C.layout(s).open[0].F; near(V.len(V.sub(o.o, [100, 0, 400])), 0, 1e-9, 'clock 180 off a level pipe turns down');
  for (const d of [[1, 0, 0], [0, 1, 0], [0, -1, 0]]) { const F = C.layout(s).open[0].F, r = C.clockToward(F, d); near(V.len(V.sub(C.clockDir(F, r), d)), 0, 1e-9, 'clock toward ' + d); } ok(C.clockToward(o, [0, 0, -1]) === null, 'no clock turns a pipe the way it already points'); }
{ const a = C.layout(build([['bend', { ang: 70, clr: 120, roll: 33 }]]).s).open[0].F, b = C.layout(build([['pie', { ang: 70, clr: 120, roll: 33, per90: 5 }]]).s), L = b.parts[0].tubes[0]; near(V.len(V.sub(a.o, b.open[0].F.o)), 0, 1e-9, 'a pie cut ends where the smooth bend does, mm');
  let len = 0; for (let i = 1; i < L.length; i++) len += V.len(V.sub(L[i].o, L[i - 1].o)); near(len, C.pieStock(b.parts[0].p, 76.2, 0).stock, 1e-9, 'its drawn centerline is the stock length'); }
{ const p = C.pieStock({ ang: 90, clr: 114.3, per90: 5 }, 76.2, 1.5875); near(p.stock, 188.359873, 1e-5, 'pie-cut stick, as piecut_ui.js works by hand'); near(p.inside, 30.314245, 1e-5, 'full piece inside'); near(p.outside, 60.62849, 1e-5, 'full piece outside'); }
{ const { s, ids } = build([['bend', { ang: 37, clr: 110, roll: 0 }], ['bend', { ang: 37, clr: 110, roll: 180 }], ['split', { roll: 90 }]], null, { x: 0, y: 0, z: 500 }); let par = ids[2], k = 0; [['bend', { ang: 40, clr: 90, roll: 25 }], ['straight', { L: 200 }], ['split', { roll: -70 }]].forEach(([t, o]) => { const p = C.makePart(t, o, 63.5); C.attach(s, { par, k }, p); par = p.id; k = 0; }); const last = par; C.attach(s, { par: last, k: 0 }, C.makePart('pie', { ang: 60, clr: 80, roll: 110 }, 50.8));
  ok(C.mirrorSide(s, ids[2]), 'mirrored'); const o = C.layout(s).open; ok(o.length === 4, 'four ends'); near(Math.max(...[0, 1].map(i => V.len(V.sub(V.mul(o[i].F.o, 1), [o[i + 2].F.o[0], -o[i + 2].F.o[1], o[i + 2].F.o[2]])))), 0, 1e-6, 'side B is side A across the car’s center, splits and bends included, mm'); }
// 7.
{ const { s, ids } = build([['straight'], ['bend'], ['straight']]); ok(C.remove(s, ids[1]) && s.root.kids[0].id === ids[2], 'taking a part out closes the gap'); const p = C.makePart('vband', null, 76.2); ok(C.insertBefore(s, ids[0], p) && s.root.id === p.id && p.kids[0].id === ids[0], 'a part goes in front'); ok(C.attach(s, { par: ids[0], k: 0 }, C.makePart('tip', null, 76.2)) === false, 'nothing snaps on an end already taken'); }
{ const { s } = build([['straight']]); s.root.id = 'p900'; C.layout(s); ok(C.makePart('bend').id === 'p901', 'new parts never reuse a loaded part’s id'); }
{ const { s } = build([['straight', { L: 1000 }], ['bend'], ['bend'], ['straight', { L: 500 }]]), o = C.order(s, null, 2); near(o.tube[0].mm, 1504, 1e-9, 'tube to buy: two lengths and two cuts'); ok(o.buy.length === 1 && o.buy[0].n === 2, 'the same bend twice is one line'); ok(C.order(build([['bend', { clr: 30 }]]).s).warn.length === 1, 'a bend tighter than its tube is flagged'); }
// two into one, and runs of tube that find their own way
{ const F = { o: [0, 0, 500], t: [1, 0, 0], u: [0, 0, 1] }; let worst = 0, n = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, c = rnd() * 1.2, t = [Math.cos(c), Math.sin(c) * Math.cos(a), Math.sin(c) * Math.sin(a)], G = { o: [900 + 900 * rnd(), 700 * rnd() - 350, 500 + 500 * rnd() - 250], t }, R = C.routeTo(F, G, 76.2); if (!R) continue; n++;
    const s = C.newSystem(); s.start.z = 500; let at = { par: null, k: 0 }; R.parts.forEach(p => { C.attach(s, at, p); at = { par: p.id, k: 0 }; }); const e = C.layout(s).open[0].F; worst = Math.max(worst, V.len(V.sub(e.o, G.o)), 1000 * V.len(V.sub(e.t, G.t))); ok(R.parts.length <= 5, 'route ' + i); }
  ok(n >= 55, 'routes found: ' + n + ' of 60'); ok(worst < 1, 'every route ends on its mark and direction, worst ' + worst.toFixed(3) + ' mm'); const st = C.routeTo(F, { o: [700, 0, 500], t: [1, 0, 0] }, 76.2); ok(st.parts.length === 1 && Math.abs(st.parts[0].L - 700) < 1e-6, 'dead ahead is one straight'); ok(C.routeTo(F, { o: [60, 0, 540], t: [1, 0, 0] }, 76.2) === null || C.routeTo(F, { o: [60, 0, 540], t: [1, 0, 0] }, 76.2).parts.every(p => !(p.L < 0)), 'no negative lengths when there is no room'); }
{ const { s, ids } = build([['bend', { ang: 90, roll: 180 }], ['bend', { ang: 90, roll: 0 }], ['straight', { L: 900 }]], { cool: 20 }, { x: 0, y: 250, z: 650 }), m = C.addMerge(s, { par: ids[2], k: 0 }); C.attach(s, { par: m.id, k: 0 }, C.makePart('straight', { L: 600 }, m.od2)); C.fit(s); const L = C.layout(s), r = C.solve(s, L);
  ok(L.joined && !r.err, 'the second pipe reaches the merge'); near(s.two.y, -250, 1e-9, 'it starts opposite the first'); near(V.dot(L.open[0].F.t, [1, 0, 0]), 1, 1e-9, 'the outlet runs the way the pipe did');
  const q = L.parts.find(x => x.p.id === m.id); near(r.rows[q.p.id].md, r.md, 1e-12, 'the merge passes all the gas'); near(r.rows[ids[0]].md, r.md / 2, 1e-12, 'each side half'); r.paths.forEach(p => near(p.lost + p.exitHead - p.startHead, p.back, 0.2, 'start ' + (p.bank + 1) + ': the books, Pa'));
  // K 0.10 at 15 degrees on the joined flow's head
  const st = C.stateP0(r.md, (m.od2 - 2 * s.start.wall) / 1000, Math.max(320, 800 + 273.15 - 20 * q.dist / 1000), r.p0 - r.paths[0].ids.slice(0, r.paths[0].ids.indexOf(m.id)).reduce((a, i) => a + r.rows[i].dp0, 0)); near(r.rows[m.id].dp0 / st.H, 0.10, 1e-4, 'the merge costs 0.10 of the joined flow’s velocity head');
  s.start.y = 330; const f = C.fit(s); ok(f.ok && C.layout(s).joined, 'side B is fitted again after the first pipe moves'); const u = C.makePart('flex', null, 76.2); ok(C.insertAfterB(s, null, u) && C.fit(s).ok && C.layout(s).joined, 'a part added to side B, fitted again'); let last = s.root2, seen = false, order = true; for (; last; last = last.kids[0]) { if (last.auto) seen = true; else if (seen) order = false; } ok(order, 'the fitted parts stay last');
  C.remove(s, m.id); ok(!s.two.on && !s.root2, 'taking the merge out takes side B with it'); }
for (const t of ['split', 'merge']) { const { s } = build([[t]]), p = s.root; ok(!C.order(s).warn.length, 'a new ' + t + '’s legs clear each other'); p.ang = 6; ok(C.order(s).warn.length === 1, 'and a narrow one is flagged'); }
{ const T = (...a) => C.bendStock(a.map(ang => ({ od: 76.2, clr: 114.3, ang })), 1.5875).map(x => x.n + 'x' + x.stock + ':' + x.cut).join(' | ');   // a 1/16 in cut is 0.80 deg at 4.5 in
  ok(T(45, 45) === '2x45:45', 'two 45s are two 45s: no saw cut fits inside a 90'); ok(T(24.1, 9.1) === '1x45:24.1, 9.1', 'two small pieces from one 45'); ok(T(45, 30, 24.1) === '1x90:45, 30 | 1x45:24.1', 'packed biggest first'); ok(T(100, 60) === '1x180:100, 60', 'over 90 comes from a 180'); ok(T(44.5, 44.5) === '1x90:44.5, 44.5' || T(44.5, 44.5) === '2x45:44.5', 'near halves'); ok(T(44.9, 44.9) === '2x45:44.9', 'two 44.9s and their cuts do not fit a 90');
  const m = C.bendStock([{ od: 76.2, clr: 114.3, ang: 20 }, { od: 63.5, clr: 95.25, ang: 20 }], 1.5875); ok(m.length === 2, 'different tubes are never cut from one bend'); }
// 9. a floor plate as STL 100 mm under a straight pipe of radius 38.1
{ const t = [[-500, -500, 400, 1500, -500, 400, 1500, 500, 400], [-500, -500, 400, 1500, 500, 400, -500, 500, 400]], b = new ArrayBuffer(84 + 50 * 2), dv = new DataView(b); dv.setUint32(80, 2, true); t.forEach((T, i) => T.forEach((v, k) => dv.setFloat32(84 + 50 * i + 12 + 4 * k, v, true))); const m = C.readStl(b); ok(m.length === 18, 'binary STL read');
  const asc = 'solid x\n' + t.map(T => 'facet normal 0 0 1\nouter loop\n' + [0, 3, 6].map(i => 'vertex ' + T.slice(i, i + 3).join(' ')).join('\n') + '\nendloop\nendfacet').join('\n') + '\nendsolid', m2 = C.readStl(new TextEncoder().encode(asc).buffer); ok(m2.length === 18 && m2.every((v, i) => v === m[i]), 'text STL reads the same');
  const { s, ids } = build([['straight', { L: 800 }]], null, { x: 0, y: 0, z: 500 }), c = C.clearance(C.layout(s), C.scanGrid(m, 40), 80, 12, 40); near(c[ids[0]], 61.9, 1e-3, 'clearance to the plate, mm'); ok(C.clearance(C.layout(s), C.scanGrid(m, 40), 50, 12, 40)[ids[0]] === Infinity, 'farther than asked reads as clear'); }
console.log(bad ? 'FAILED: ' + bad : 'all passed'); process.exit(bad ? 1 : 0);
