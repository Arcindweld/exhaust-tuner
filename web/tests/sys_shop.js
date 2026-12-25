// The Builder's shop paperwork against the add-in's own planner (Python), on random tubes: node web/tests/sys_shop.js
const C = require('../builder/sys_core.js'), S = require('../builder/sys_shop.js'), cp = require('child_process'), path = require('path'); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
let seed = 11; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, cases = [];
for (let n = 0; n < 160; n++) { const maker = ['JMD Tubes', 'Stainless Bros', 'Alucon', S.GENERIC, S.ORDER][n % 5], mat = maker === 'Alucon' ? 'aluminum' : '304 stainless', s = C.newSystem(); if (mat === 'aluminum') s.start.wall = 0.071 * 25.4; let at = { par: null, k: 0 }; const add = (t, o) => { const p = C.makePart(t, o, 76.2); C.attach(s, at, p); at = { par: p.id, k: 0 }; }; for (let i = 0, k = 1 + Math.floor(rnd() * 5); i < k; i++) { if (rnd() < 0.85) add('straight', { L: 8 + rnd() * 500 }); add('bend', { ang: rnd() < 0.5 ? [45, 90][Math.floor(rnd() * 2)] : 6 + rnd() * 160, clr: 114.3, roll: rnd() * 360 - 180 }); } if (rnd() < 0.7) add('straight', { L: 10 + rnd() * 400 }); cases.push({ s, maker, mat }); }
const mine = cases.map(c => { const L = C.layout(c.s), J = S.job(c.s, L, { maker: c.maker, material: c.mat }), t = J.tubes[0]; return { segs: t.segs.map(x => x.kind === 'line' ? ['L', x.length / 10] : ['B', x.sweep, x.radius / 10]), maker: c.maker, mat: c.mat, wall: c.s.start.wall / 10, turns: t.turns, pcs: t.pcs.map(q => [q.kind, q.len / 10, q.in === undefined ? 0 : q.in / 10, q.out === undefined ? 0 : q.out / 10]), got: J.list[0].got.map(g => [g.row ? g.row.pn + '/' + g.row.angle : '', g.parts.length, +g.short.toFixed(4)]) }; });
const py = `
import json,sys
sys.path.insert(0,sys.argv[1])
import mandreltube as M,bendstock as B
out=[]
for c in json.load(sys.stdin):
    segs=[dict(kind='line',length=s[1],t0=(1,0,0),t1=(1,0,0)) if s[0]=='L' else dict(kind='arc',length=s[2]*M.math.radians(s[1]),radius=s[2],sweep=s[1],t0=(1,0,0),t1=(1,0,0)) for s in c['segs']]
    use,legs,_=B.match(M.turns(segs),c['maker'],c['mat'],7.62,c['wall'],10.16)
    pl=M.choose(segs,7.62,max([v for v in legs if v>0] or [10.16]),2.54,legs,[u['cut'] for u in use])
    p=M.pieces(pl)
    got=B.buy([dict(name=str(q['no']),angle=q['angle'],clr=q['clr'],rows=use[q['ref']]['rows'],big=use[q['ref']].get('big') or [],**{'in':q['in'],'out':q['out']}) for q in p if q['kind']=='Bend'],10.16)
    out.append(dict(pcs=[[q['kind'],q['len'],q.get('in',0),q.get('out',0)] for q in p],got=[['%s/%g'%(g['row']['pn'],g['row']['angle']) if g['row'] else '',len(g['parts']),round(g['short'],4)] for g in got]))
json.dump(out,sys.stdout)`;
const r = cp.spawnSync('python3', ['-c', py, path.join(__dirname, '..', '..', 'fusion-addin')], { input: JSON.stringify(mine), encoding: 'utf8', maxBuffer: 1e8 }); if (r.status) { console.log(r.stderr); process.exit(1); } const his = JSON.parse(r.stdout);
let dp = 0, db = 0; mine.forEach((m, i) => { const h = his[i]; if (m.pcs.length !== h.pcs.length || m.pcs.some((q, k) => q[0] !== h.pcs[k][0] || [1, 2, 3].some(j => Math.abs(q[j] - h.pcs[k][j]) > 1e-4))) { if (!dp++) console.log(JSON.stringify(m), '\n', JSON.stringify(h)); } const A = JSON.stringify(m.got), B = JSON.stringify(h.got); if (A !== B) { if (!db++) console.log(A, '\n', B); } });
ok(!dp, mine.length + ' random tubes cut into the same pieces as the add-in' + (dp ? ', but ' + dp : '')); ok(!db, 'and the same bends bought' + (db ? ', but ' + db : ''));
{ const s = C.newSystem(); let at = { par: null, k: 0 }; const add = (t, o) => { const p = C.makePart(t, o, 76.2); C.attach(s, at, p); at = { par: p.id, k: 0 }; }; [['vband'], ['straight', { L: 300 }], ['bend', { ang: 37, clr: 114.3, roll: 0 }], ['straight', { L: 220 }], ['bend', { ang: 90, clr: 114.3, roll: 90 }], ['straight', { L: 600 }], ['muffler', { L: 400 }], ['straight', { L: 300 }], ['tip']].forEach(x => add(...x));
  const L = C.layout(s), J = S.job(s, L, { shrink: 1 }), t = J.tubes[0]; ok(J.tubes.length === 2 && J.tubes[1].pcs.length === 1, 'a muffler parts the tube in two, a tip runs on with its straight'); const W = t.pcs.reduce((a, q) => a + q.addIn + q.addOut, 0); ok(Math.abs(W - (t.pcs.length - 1) - 1) < 1e-9, 'one weld shrink for every weld, half at each end part: ' + W); ok(t.pcs.filter(q => q.kind === 'Bend').every(q => (q.in > 0 || !q.addIn) && (q.out > 0 || !q.addOut)), 'none added where there is no straight to add it to');
  const w = S.welds(t.pcs, 76.2).filter(x => x.turn !== null); ok(w.length === 1 && Math.abs(w[0].turn - 90) < 1e-6 && w[0].way === 'clockwise', 'the clocking'); const X = S.job(Object.assign(JSON.parse(JSON.stringify(s))), C.layout((s.root.kids[0].kids[0].clr = 100, s)), {}); ok(X.bad.length === 1 && X.bad[0].why === 'radius' && X.bad[0].radii.length > 3, 'a radius the maker does not sell is named, with the ones it does'); }
console.log(bad ? 'FAILED ' + bad : 'all passed'); process.exit(bad ? 1 : 0);
