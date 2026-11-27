'use strict';
/* tools/muffler/camaro.js (muffler round one, item 3): the Camaro preset's case, 6.00 in (152.4 mm) round x 14.0 in (356 mm)
   on its 2.12 in (53.85 mm) pipe: the empty box the page plays today against the representative stand-ins, as the muffler
   alone (TL; ring-down between anechoic pipes) and in the page's played system for one bank (ring-down from the valve).
   node tools/muffler/camaro.js SYSTEM.json OUTDIR      (SYSTEM.json from tools/muffler/dump_system.js; writes
   camaro_muf1.json and three SVG plots to OUTDIR; about a minute on one core) */
const fs = require('fs'), path = require('path'), X = require('./model.js'), S = require('./system.js'), Lay = require('./layouts.js');
const [sysPath, outDir] = process.argv.slice(2), sys = JSON.parse(fs.readFileSync(sysPath, 'utf8'));
const tC = +(sys.tab && sys.tab['m-tmain']) || 650, g = X.gasAt(tC, { exhaust: true }), d = sys.auto.W.d / 1000, IN = 0.0254;
const cs = { shape: 'round', W: 6 * IN, H: 6 * IN, L: 14 * IN, centred: true };
/* idle mean flow (derived, ASSUMED inputs): 5,735 cc at 800 RPM, volumetric efficiency 0.35 at idle (assumed), air 1.2 kg/m3,
   fuel 1/14.7 more, half to each bank, gas at tC: U = m / (rho_gas A_pipe) */
const mIdle = 5.735e-3 * 800 / 120 * 0.35 * 1.2 * (1 + 1 / 14.7) / 2, Uidle = mIdle / (g.rho * X.area(d)), Midle = Uidle / g.c;
const V = [
  ['empty', 'empty box (as played)', Lay.standIn('empty', cs, d, { g })],
  ['ch', 'chambered stand-in, small signal', Lay.standIn('chambered', cs, d, { g })],
  ['chIdle', 'chambered stand-in, idle flow + 150 dB', Lay.standIn('chambered', cs, d, { g, M: Midle, levelDb: 150 })],
  ['chNoT', 'chambered stand-in without the tuning chamber', Lay.standIn('chambered', cs, d, { g, helm: false })],
  ['turbo', 'turbo three-pass stand-in', Lay.standIn('turbo', cs, d, { g })],
  ['straight', 'straight-through packed stand-in', Lay.standIn('straight', cs, d, { g })]];
const df = 0.5, nf = 32768 / 2 + 1, out = { gas: { tC, c: g.c, rho: g.rho }, pipe_mm: d * 1000, case: { D_mm: 152.4, L_mm: 355.6 }, idle: { m_kg_s_bank: mIdle, U_m_s: Uidle, M: Midle }, variants: {} };
const tlF = []; for (let f = 20; f <= 3000; f += f < 200 ? 2 : f < 1000 ? 5 : 10) tlF.push(f);
for (const [key, name, st] of V) {
  const t0 = Date.now(), r = { name, parts: st.parts.map(p => Object.assign({}, p, { L_mm: +(p.L * 1000).toFixed(1), L_in: +(p.L / IN).toFixed(2) })), src: st.src, lim_Hz: Math.round(st.lim), packLim_Hz: st.packLim ? Math.round(st.packLim) : null, helm: st.helmTxt || null };
  r.tl = tlF.map(f => +X.TL(st.el(f, g), g, d).toFixed(2));
  // ring-down of the muffler alone (anechoic both sides), and of one bank of the played system from the valve
  const Ha = [X.ZERO], Hs = [X.ZERO], Hn = [X.ZERO], B = S.bankChain(sys, key === 'empty' ? null : st.el, { dPipe: d });
  for (let k = 1; k < nf; k++) { const f = k * df; Ha.push(S.mufAlone(st.el, g, d, f)); Hs.push(S.response(B, g, f)); Hn.push(S.response(B, g, f, { src: 'anechoic' })); }
  const sum = R => R.map(b => ({ fc: b.fc, t20_ms: +b.t20_ms.toFixed(1), nQ: b.Q.length, Qmed: b.Q.length ? +b.Q.map(q => q.Q).sort((a, c) => a - c)[Math.floor(b.Q.length / 2)].toFixed(0) : null, Qmin: b.Q.length ? +Math.min(...b.Q.map(q => q.Q)).toFixed(0) : null, Qmax: b.Q.length ? +Math.max(...b.Q.map(q => q.Q)).toFixed(0) : null }));
  r.alone = sum(S.ringdown(Ha, df)); r.system = sum(S.ringdown(Hs, df)); r.systemAnechoicSource = sum(S.ringdown(Hn, df)); r.secs = (Date.now() - t0) / 1000;
  out.variants[key] = r; console.log(key, r.secs.toFixed(1) + ' s', 'system t20 ' + r.system.map(b => b.fc + ':' + b.t20_ms).join(' '));
}
fs.writeFileSync(path.join(outDir, 'camaro_muf1.json'), JSON.stringify(out, null, 1));
// plots
const col = { empty: '#444', ch: '#c0392b', chIdle: '#e67e22', chNoT: '#8e44ad', turbo: '#2471a3', straight: '#1e8449' };
function svgLines(file, title, xs, series, o) { const W = 760, H = 420, L = 60, R = 190, T = 30, Bm = 50, lx = x => L + (Math.log10(x) - Math.log10(xs[0])) / (Math.log10(xs[xs.length - 1]) - Math.log10(xs[0])) * (W - L - R), ly = y => T + (1 - (y - o.y0) / (o.y1 - o.y0)) * (H - T - Bm);
  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" font-family="sans-serif" font-size="11"><rect width="100%" height="100%" fill="#fff"/><text x="' + L + '" y="18" font-size="13">' + title + '</text>';
  [20, 50, 100, 200, 500, 1000, 2000, 3000].filter(x => x >= xs[0] && x <= xs[xs.length - 1]).forEach(x => { s += '<line x1="' + lx(x) + '" x2="' + lx(x) + '" y1="' + T + '" y2="' + (H - Bm) + '" stroke="#ddd"/><text x="' + lx(x) + '" y="' + (H - Bm + 14) + '" text-anchor="middle">' + x + '</text>'; });
  for (let y = o.y0; y <= o.y1; y += o.dy) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + ly(y) + '" y2="' + ly(y) + '" stroke="#eee"/><text x="' + (L - 6) + '" y="' + (ly(y) + 4) + '" text-anchor="end">' + y + '</text>';
  s += '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + o.xl + '</text><text transform="translate(16,' + (H / 2) + ') rotate(-90)" text-anchor="middle">' + o.yl + '</text>';
  if (o.vline) o.vline.forEach(([x, lab]) => { s += '<line x1="' + lx(x) + '" x2="' + lx(x) + '" y1="' + T + '" y2="' + (H - Bm) + '" stroke="#999" stroke-dasharray="4 3"/><text x="' + (lx(x) + 3) + '" y="' + (T + 12) + '" fill="#666">' + lab + '</text>'; });
  series.forEach(([k, name, ys], i) => { s += '<polyline fill="none" stroke="' + col[k] + '" stroke-width="1.6" points="' + xs.map((x, j) => lx(x).toFixed(1) + ',' + ly(Math.max(o.y0, Math.min(o.y1, ys[j]))).toFixed(1)).join(' ') + '"/><rect x="' + (W - R + 10) + '" y="' + (T + 16 * i) + '" width="14" height="3" fill="' + col[k] + '"/><text x="' + (W - R + 28) + '" y="' + (T + 16 * i + 5) + '">' + name + '</text>'; });
  fs.writeFileSync(path.join(outDir, file), s + '</svg>'); }
const VV = Object.entries(out.variants);
svgLines('camaro_muf1_tl.svg', 'TL, 6.00 x 14.0 in (152.4 x 356 mm) case, 2.12 in (53.85 mm) pipe, ' + tC + ' C', tlF, VV.map(([k, r]) => [k, r.name, r.tl]), { y0: 0, y1: 60, dy: 10, xl: 'Hz', yl: 'TL, dB', vline: [[out.variants.empty.lim_Hz, 'empty box radial mode'], [out.variants.ch.lim_Hz, 'diametral mode']] });
const bands = S.BANDS;
svgLines('camaro_muf1_t20_system.svg', 'Time to fall 20 dB by octave, one bank of the played system (valve shut, rigid)', bands, VV.map(([k, r]) => [k, r.name, r.system.map(b => b.t20_ms)]), { y0: 0, y1: 320, dy: 40, xl: 'octave band centre, Hz', yl: 'ms' });
svgLines('camaro_muf1_t20_alone.svg', 'Time to fall 20 dB by octave, the muffler alone between anechoic pipes', bands, VV.map(([k, r]) => [k, r.name, r.alone.map(b => b.t20_ms)]), { y0: 0, y1: 60, dy: 10, xl: 'octave band centre, Hz', yl: 'ms' });
console.log('wrote', outDir);
