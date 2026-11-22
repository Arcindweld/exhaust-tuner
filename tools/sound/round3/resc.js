// item 1c: the resonator at 3 ft and 6 ft on the Mustang system (the Compare buttons' runs), the played difference by order
// against the transfer matrix's (Helmholtz shunt on the line, the generic muffler's chain, the tailpipe, open end)
const { chromium } = require('playwright'); const { mustang } = require('../ablate.js');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  const chg = async (id, v) => { await pg.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, String(v)]); await pg.waitForTimeout(250); };
  await pg.goto('file://' + require('path').resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#four-stroke'); await pg.waitForTimeout(900); await mustang(pg, chg);
  const tw = process.argv[2] !== 'r2';
  const r = await pg.evaluate(async (tw) => { const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), W = A.W, cp = o => Object.assign(JSON.parse(JSON.stringify(W)), o);
    const base = { fix: 'helm', hV: W.hV, hL: W.hL, hd: W.hd, tres: W.tres }, xs = [914, Math.min(1829, +W.L - 40)], rp = X.wsndListenRpms(q)[1];
    const vars = xs.map((x, i) => ({ key: 'r' + i, label: 'r' + i, parts: { sys: cp(Object.assign({}, base, { x })), whole: true, tw } }));
    const sets = await new Promise(r => X.wsndJob(vars, r, { rpms: [rp], load: 'none' })), R = sets.map(s => s.runs[0]);
    // played: the same render for both, 6 s hold, octave bands of the played signal
    const P = Object.assign({}, X.WSND.play, { rpm: rp, seconds: 6 }), pl = R.map(w => Array.from(X.wsndRender([w], 'hold', P).x));
    // transfer matrix: [pipe x][Helmholtz shunt][pipe L - x][muffler chain][tail] into the open end, constant-velocity source
    const Tg = R[0].jet.T.reduce((a, b) => a + b, 0) / R[0].jet.T.length, c = Math.sqrt(1.35 * 287 * Tg), rho = 101325 / (287 * Tg), d = +W.d / 1000, S = Math.PI * d * d / 4;
    const Tc = (base.tres || 43.333) + 273.15, cc = Math.sqrt(1.35 * 287 * Tc), rc = 101325 / (287 * Tc), lay = X.sndMufLayout(W, W.mufDims, +W.d);
    const C = (re, im) => ({ re, im: im || 0 }), mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re), mm = (P, Q) => [0, 1, 2, 3].map(i => { const r = i >> 1, k = i & 1, u = mul(P[2 * r], Q[k]), v = mul(P[2 * r + 1], Q[2 + k]); return C(u.re + v.re, u.im + v.im); });
    const seg = (k, Z, L) => [C(Math.cos(k * L)), C(0, Z * Math.sin(k * L)), C(0, Math.sin(k * L) / Z), C(Math.cos(k * L))];
    const hd = base.hd / 1000, An = Math.PI * hd * hd / 4, Le = base.hL / 1000 + 0.6133 * hd, Vc = base.hV / 1000, L = +W.L / 1000;
    const chain = (f, x) => { const k = 2 * Math.PI * f / c, w = 2 * Math.PI * f, Zh = C(0, w * rc * Le / An - rc * cc * cc / (w * Vc)), m2 = Zh.re * Zh.re + Zh.im * Zh.im;
      let T = mm(seg(k, rho * c / S, x), [C(1), C(0), C(Zh.re / m2, -Zh.im / m2), C(1)]); T = mm(T, seg(k, rho * c / S, L - x));
      if (lay) lay.tm.forEach(e => { const Se = Math.PI / 4 * e.d * e.d; T = mm(T, e.stub ? [C(1), C(0), C(0, Math.tan(k * e.stub) * Se / (rho * c)), C(1)] : seg(k, rho * c / Se, e.L)); }); return T; };
    const rows = []; for (let k = 1; k <= 24; k++) { const f = k / 2 * rp / 60; if (f > 0.8 * X.sndLimit(R[0], X.WSND.dx).f) break;
      const tm = X.insertionLoss(ff => chain(ff, xs[1] / 1000), f, +W.tail / 1000, 0.7, d / 2, c, rho, S, Infinity) - X.insertionLoss(ff => chain(ff, xs[0] / 1000), f, +W.tail / 1000, 0.7, d / 2, c, rho, S, Infinity);
      rows.push({ order: k / 2, f: +f.toFixed(1), l3: +R[0].spl24[k - 1].toFixed(1), l6: +R[1].spl24[k - 1].toFixed(1), wave: +(R[1].spl24[k - 1] - R[0].spl24[k - 1]).toFixed(1), tm: +tm.toFixed(1) }); }
    const fh = cc / (2 * Math.PI) * Math.sqrt(An / (Vc * Le));
    return { rp, xs, fHelm: +fh.toFixed(1), Tg: Math.round(Tg), what: sets.map(s => s.what), rows, pl }; }, tw);
  const { octs } = require('../ablate.js'); const o = r.pl.map(x => octs(Float32Array.from(x), 48000)), E = x => 10 * Math.log10(x.reduce((a, v) => a + v * v, 0) / x.length);
  const dE = E(r.pl[1]) - E(r.pl[0]); delete r.pl; r.octs = o; r.dOverall = +dE.toFixed(2); console.log(JSON.stringify(r)); await b.close(); })();
