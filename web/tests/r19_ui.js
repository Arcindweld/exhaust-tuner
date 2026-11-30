// Round nineteen (docs/ROUND19_*.md): one check group per change.
//   law     the in-pipe flow noise is the default (SND_L.flowLaw 'nm'), with the published curve 20 lg K(St) + 120 (AIVC CR02 Fig. 12 as
//           read) and the Sound tab's selector offering it first
//   src     the full-band path's internal source: a unit pressure jump inside a pipe, closed at the port and radiating at the tail,
//           against the plane-wave answer worked by hand here (lossless, no flow) to 1e-9
//   site    the solver records every sudden change of bore (rec.nm) on the measured V6 (tools/sound/r19/selamet_v6_spec.json): the
//           muffler's inlet and outlet are among them, and the record is read only (the run's history the same to the last bit
//           with it off)
//   floor   the measured V6 through the page's own functions (tools/sound/r19/e19.js) at 1,500 RPM full throttle: the floor between the
//           orders at 0.5-1 and 1-2 kHz within the recorded figures +/-1 dB of the measurement (Selamet et al. 2004, Fig. 20a); the
//           round before was 23-26 dB under
//   orders  a known, stated disagreement: the V6's orders at 0.5-1 kHz at 4,500 RPM full throttle stand above the measured lines (the
//           muffler an empty can: its inside is not published); the check fails if the excess grows by more than 1 dB
//   hear    "Hear my exhaust" on the 2021-24 RS 660, 20 mm: the flow noise played is the in-pipe law's, carried by the network
//   node tests/r19_ui.js index.html [part ...]   (from web/)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const { settle } = require('./settle');
const PAGE = path.resolve(process.argv[2] || 'index.html');
const ONLY = process.argv.slice(3);
const want = k => !ONLY.length || ONLY.includes(k);
const ROOT = path.resolve(__dirname, '..', '..'), R19 = path.join(ROOT, 'tools', 'sound', 'r19');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const fails = []; let pass = 0;
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) pass++; else fails.push(m); };
  const fresh = async hash => { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(() => { window.__bufs = []; const S = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function () { try { const B = this.buffer; if (B && B.duration > 1) window.__bufs.push({ sr: B.sampleRate, n: B.length }); } catch (e) { } return S.apply(this, arguments); }; });
    const pg = await ctx.newPage(); pg.on('pageerror', e => ok(false, 'page error: ' + e.message));
    await pg.goto('file://' + PAGE + '#' + (hash || 'quick')); await settle(pg); return { ctx, pg }; };

  if (want('law') || want('src') || want('site')) {
    const { ctx, pg } = await fresh('sound');
    if (want('law')) {
      const L = await pg.evaluate(() => { const X = window.__wsnd; const sel = document.getElementById('wsnd-flowlaw');
        return { law: X.SND_L.flowLaw, nm: !!X.SND_NM, k3: X.sndNMK2 ? X.sndNMK2(3) : null, k10: X.sndNMK2 ? X.sndNMK2(10) : null, k01: X.sndNMK2 ? X.sndNMK2(0.05) : null, first: sel ? sel.options[0].value : null, txt: sel ? sel.options[0].textContent : '' }; });
      ok(L.law === 'nm', 'law: the default flow-noise law is the in-pipe one at every change of bore (SND_L.flowLaw ' + L.law + ')');
      ok(L.k3 !== null && Math.abs(10 * Math.log10(L.k3) + 120 - 58) < 1e-9 && Math.abs(10 * Math.log10(L.k10) + 120 - 44) < 1e-9 && Math.abs(10 * Math.log10(L.k01) + 120 - 62) < 1e-9,
        'law: 20 lg K(St) + 120 is the published curve as read: 58 at St 3, 44 at St 10, 62 below St 0.1 (' + (L.k3 ? [L.k3, L.k10, L.k01].map(v => (10 * Math.log10(v) + 120).toFixed(2)).join(', ') : 'no sndNMK2') + ')');
      ok(L.first === 'nm' && /every sudden change of pipe size/.test(L.txt), 'law: the Sound tab\'s selector offers it first: "' + L.txt + '"');
    }
    if (want('src')) {
      // one pipe of two lossless, flowless segments (0.7 m and 0.9 m, 60 mm, 600 K gas), closed at the port (portY 0: a shut valve),
      // the tail radiating with sndEndR; a unit pressure jump between them. By hand: the closed part p = 2P cos kx, m' = -2iyP sin kx;
      // after the jump a + b = p1 + 1, y (a - b) = m1, b e^{ikL2} = R a e^{-ikL2}; the tail's m' = y (a e^{-ikL2} - b e^{ikL2})
      const R = await pg.evaluate(() => { const X = window.__wsnd; if (!X.sndNetSolve || !X.sndEndR) return null;
        const T = 600, c = Math.sqrt(1.35 * 287 * T), rho = 101325 / (287 * T), D = 0.06, A = Math.PI / 4 * D * D;
        const sg = L => ({ L, A, a: D / 2, rho, c, T, M: 0, nu: 1e-30, uf: 0 });
        const NP = { net: { chain: [], nodes: [], tails: [0], ports: [0] }, pipes: [[sg(0.7), sg(0.9)]], role: new Map([[0, { k: 'port', c: 0 }], [1, { k: 'tail', t: 0 }]]), key: (p, s) => p * 2 + (s > 0 ? 1 : 0), vj: new Map(), nPorts: 1, nTails: 1, portY: [0] };
        const C = (r, i) => ({ r, i }), mul = (x, y) => C(x.r * y.r - x.i * y.i, x.r * y.i + x.i * y.r), add = (x, y) => C(x.r + y.r, x.i + y.i), sub = (x, y) => C(x.r - y.r, x.i - y.i), div = (x, y) => { const q = y.r * y.r + y.i * y.i; return C((x.r * y.r + x.i * y.i) / q, (x.i * y.r - x.r * y.i) / q); }, ex = t => C(Math.cos(t), Math.sin(t));
        let worst = 0; const rows = [];
        for (const f of [97, 410, 1230, 2870, 5100]) { const w = 2 * Math.PI * f, k = w / c, y = A / c, L1 = 0.7, L2 = 0.9;
          const S = X.sndNetSolve(NP, w, [{ p: 0, j: 0 }])[0][0], got = C(S[0], S[1]);
          const [Rr, Ri] = X.sndEndR(w * (D / 2) / c), Rc = C(Rr, Ri);
          // p1 = 2P cos kL1, m1 = -2 i y P sin kL1; a = (p1 + 1 + m1 / y) / 2, b = (p1 + 1 - m1 / y) / 2; b - R a e^{-2ikL2} = 0 -> linear in P
          const p1P = C(2 * Math.cos(k * L1), 0), m1P = C(0, -2 * y * Math.sin(k * L1)), aP = mul(C(0.5, 0), add(p1P, div(m1P, C(y, 0)))), bP = mul(C(0.5, 0), sub(p1P, div(m1P, C(y, 0))));
          const g = mul(Rc, ex(-2 * k * L2)), coefP = sub(bP, mul(g, aP)), cst = sub(C(0.5, 0), mul(g, C(0.5, 0))), P = div(C(-cst.r, -cst.i), coefP);
          const a = add(mul(aP, P), C(0.5, 0)), bb = add(mul(bP, P), C(0.5, 0)), want = mul(C(y, 0), sub(mul(a, ex(-k * L2)), mul(bb, ex(k * L2))));
          const e = Math.hypot(got.r - want.r, got.i - want.i) / Math.hypot(want.r, want.i); worst = Math.max(worst, e); rows.push(f + ' Hz ' + e.toExponential(1)); }
        return { worst, rows }; });
      ok(R && R.worst < 1e-9, 'src: a unit pressure jump inside a pipe reaches the tail as the plane-wave answer worked by hand (closed at the port, radiating at the tail), largest relative difference ' + (R ? R.worst.toExponential(1) + ' (' + R.rows.join(', ') + ')' : 'no sndNetSolve'));
    }
    if (want('site')) {
      // the page's own kernel in Node (as tools/sound/r17/k17.js loads it), the page file read only
      const spec = JSON.parse(fs.readFileSync(path.join(R19, 'selamet_v6_spec.json'), 'utf8')).spec;
      let S;
      try { const K = require(path.join(ROOT, 'tools', 'sound', 'r17', 'k17.js')).kernel(PAGE);
        const run = nm => { const e = K.makeEngine(JSON.parse(JSON.stringify(spec.e)), spec.intake, spec.exhaust, spec.opt); let r = K.runSpeed(e, { rpm: 1500, cycles: 2, dx: 0.03 }); return K.runSpeed(e, { rpm: 1500, cycles: 1, dx: 0.03, state: r.state, record: true, nm }); };
        const a = run(undefined), bb = run(false), nm = a.rec.nm;
        S = { n: nm ? nm.sites.length : 0, sites: nm ? nm.sites.map(q => [Math.round(1000 * q.Da), Math.round(1000 * q.Db), q.ua.length]) : [], steps: a.rec.time.length, same: JSON.stringify(a.history) === JSON.stringify(bb.history), off: !bb.rec.nm };
      } catch (e) { S = { err: e.message }; }
      const has = (x, y) => S.sites && S.sites.some(q => q[0] === x && q[1] === y);
      ok(!S.err && S.n > 0 && has(61, 166) && has(166, 66) && S.sites.every(q => q[2] === S.steps), 'site: the solver records every sudden change of bore on the measured V6, the muffler\'s inlet (61 to 166 mm) and outlet (166 to 66 mm) among them, every recorded step (' + (S.err || S.n + ' sites: ' + S.sites.map(q => q[0] + '->' + q[1]).join(', ')) + ')');
      ok(!S.err && S.same && S.off, 'site: the record is read only: the run\'s history is the same to the last bit with it off (opts.nm false)');
    }
    await ctx.close();
  }

  if (want('floor') || want('orders')) {
    const one = rpm => { const out = path.join(require('os').tmpdir(), 'r19_e19_' + process.pid + '_' + rpm + '.json');
      try { cp.execFileSync('node', [path.join(R19, 'e19.js')], { env: Object.assign({}, process.env, { PAGE, RPM: String(rpm), OUT: out }), cwd: ROOT, stdio: 'pipe', timeout: 900000 }); const r = JSON.parse(fs.readFileSync(out, 'utf8')); fs.unlinkSync(out); return r; }
      catch (e) { return { err: String(e.stderr || e.message).split('\n').filter(Boolean).slice(-2).join(' ') }; } };
    if (want('floor')) {
      const R = one(1500), f = R.floor || {}, a = f['0.5-1 kHz'], c = f['1-2 kHz'];
      // recorded (results/e19_1500.json): after -9.6 and -5.3 dB, before (the openings' law) -23.5 and -26.3
      ok(!R.err && a && c && a.after_minus_measured >= -10.6 && a.after_minus_measured <= 1 && c.after_minus_measured >= -6.3 && c.after_minus_measured <= 1,
        'floor: the measured V6 at 1,500 RPM full throttle, the floor between the orders at 0.5-1 / 1-2 kHz ' + (a ? a.after_nm_plus_jet + ' / ' + c.after_nm_plus_jet + ' dB against the measured ' + a.measured + ' / ' + c.measured + ' (Selamet et al. 2004, Fig. 20a, 0.5 m, a 2.93 Hz bin); the openings\' law of before ' + a.before_plane_plus_jet + ' / ' + c.before_plane_plus_jet : R.err));
    }
    if (want('orders')) {
      const R = one(4500), o = R.orders && R.orders['0.5-1 kHz'];
      ok(!R.err && o && o.model_minus_measured !== undefined && o.model_minus_measured <= 11.5, 'orders: a known disagreement, stated: the measured V6\'s orders at 0.5-1 kHz at 4,500 RPM full throttle stand ' + (o ? o.model_minus_measured : '?') + ' dB above the measured lines (recorded +10.5; the muffler played as an empty can, its inside not published); fails if it grows by more than 1 dB' + (R.err ? ': ' + R.err : ''));
    }
  }

  if (want('hear')) {
    const { ctx, pg } = await fresh('quick');
    const chg = async (id, v) => pg.evaluate(async ([id, v]) => { const e = document.getElementById(id); if (e.tagName === 'SELECT') { const o = [...e.options].find(o => o.value === v || new RegExp(v).test(o.textContent)); e.value = o.value; } else e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); }, [id, v]);
    await chg('v-mode', 'veh'); await chg('v-class', 'bike'); await chg('v-make', 'Aprilia'); await chg('v-pick', 'RS 660'); await pg.waitForTimeout(1500);
    await pg.evaluate(() => { location.hash = 'sound'; }); await pg.waitForTimeout(1500);
    const H = await pg.evaluate(() => new Promise(res => { const X = window.__wsnd; X.WSND.hearDx = 0.02; X.simInpRefresh(); X.wsndListen();
      const k = setInterval(() => { if (!X.WSND.busy) { clearInterval(k); setTimeout(() => { const runs = [].concat(...X.WSND.sets.map(z => z.runs));
        res({ flow: (X.WSND.lastInfo || {}).flow || null, nmf: runs.map(r => r.nmf ? (r.nmf.err ? 'err ' + r.nmf.err : r.nmf.path + ' ' + r.nmf.sites.length) : 'none') }); }, 4000); } }, 1000); }));
    ok(H.flow && H.flow.law === 'nm' && H.flow.path === 'network' && H.flow.sites > 0 && H.flow.W > 0, '"Hear my exhaust" on the RS 660 plays the in-pipe flow noise carried by the network (' + JSON.stringify(H.flow) + '; runs: ' + H.nmf.join(', ') + ')');
    await ctx.close();
  }
  await b.close();
  console.log(pass + ' PASS, ' + fails.length + ' FAIL'); process.exit(fails.length ? 1 : 0);
})();
