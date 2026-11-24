// tl3w.js (sound round eight, item 6) - the transmission loss of the Sound tab's own turbo-style three-pass layout
// (web/index.html sndMuf3, read from the page) on tools/sound/snd6/tl.js's two-station test, for a case with C05's shell
// (165.1 mm round, 607 mm long: the layout's proportions are C05's) and its 48.9 mm tubes, against C05's transfer-matrix
// target (validation/muffler-cases/c05_tmm_target.csv) and tl3.js's hand-built C05 network.
//   node tools/sound/snd8/tl3w.js [--dx 0.005] [--D 0.1651 --L 0.607 --d 0.0489]
const L = require('../irregular/lib.js'), T = require('../snd6/tl.js'), fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? +argv[i + 1] : d; };
const src = L.grab('sndMuf3'), cdim = x => x.toFixed(0) + ' mm', clen = cdim, sndMuf3 = new Function('cdim', 'clen', 'return ' + src)(cdim, clen);
const D = opt('--D', 0.1651), Lc = opt('--L', 0.607), d = opt('--d', 0.0489), dx = opt('--dx', 0.005);
const lay = sndMuf3(D, Lc, d), M = { d, T0: 343.7 * 343.7 / (L.WS.GAM * L.WS.RG), segs: lay.segs, pieces: lay.stubs.map(q => ({ x: q.at, stub: q.stub })), perfs: lay.perfs };
const fsq = []; for (let f = +opt('--f0', 50); f <= +opt('--f1', 1000); f += +opt('--fs', 10)) fsq.push(f);
const t0 = Date.now(), r = T.tl(M, fsq, { dx, Lu: 40, Ld: 40 });
let tgt = null; try { const csv = fs.readFileSync(path.join(L.ROOT, 'validation', 'muffler-cases', 'c05_tmm_target.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(',').map(Number)); tgt = f => { let b = csv[0]; for (const q of csv) if (Math.abs(q[0] - f) < Math.abs(b[0] - f)) b = q; return b[1]; }; } catch (e) {}
const rows = fsq.map((f, i) => [f, r.tl[i], tgt ? tgt(f) : null]);
const pk = (a, b) => rows.filter(q => q[0] >= a && q[0] <= b).reduce((m, q) => q[1] > m[1] ? q : m, [0, -99]);
console.log(JSON.stringify({ what: lay.what, len: +lay.len.toFixed(3), dx, s: (Date.now() - t0) / 1000, peak200_300: pk(200, 300), dome: pk(350, 550), rows }));
