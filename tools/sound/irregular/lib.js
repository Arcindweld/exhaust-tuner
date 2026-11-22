// shared helpers for the irregularity work: the page's solver and wsndSpeedRun loaded in Node, per-firing tip pulses
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const WS = new Function(html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();')) + '\nreturn wsFactory();')();
const grab = name => { const a = html.indexOf('function ' + name + '('); let d = 0, i = html.indexOf('{', a); for (; i < html.length; i++) { if (html[i] === '{') d++; else if (html[i] === '}') { d--; if (!d) break; } } return html.slice(a, i + 1); };
const wsndSpeedRun = new Function('return ' + grab('wsndSpeedRun'))();
// the tip's d(mdot)/dt summed over the exits, per sample, with the angle and time
function tipDeriv(rec) { const md = rec.outs.map(q => q.mdot), t = rec.time, a = rec.angle, d = new Float64Array(t.length);
  for (let i = 1; i < t.length; i++) { let s = 0; md.forEach(m => { s += (m[i] - m[i - 1]) / (t[i] - t[i - 1]); }); d[i] = s; } return { d, t, a }; }
// cumulative crank angle of the recording (unwrapped)
function unwrap(a) { const u = new Float64Array(a.length); let off = 0; for (let i = 0; i < a.length; i++) { if (i && a[i] < a[i - 1] - 180) off += 720; u[i] = a[i] + off; } return u; }
// per-firing pulse energy: windows centred on each firing's pulse peak (found on a reference average) +- half the gaps
function firingEnergy(rec, centres) { const { d, t } = tipDeriv(rec), u = unwrap(rec.angle), nC = Math.floor(u[u.length - 1] / 720) + 1, out = [];
  const cs = centres.slice().sort((x, y) => x - y), n = cs.length, lo = [], hi = [];
  for (let j = 0; j < n; j++) { const gp = ((cs[j] - cs[(j - 1 + n) % n]) % 720 + 720) % 720 || 720, gn = ((cs[(j + 1) % n] - cs[j]) % 720 + 720) % 720 || 720; lo.push(cs[j] - gp / 2); hi.push(cs[j] + gn / 2); }
  for (let c = -1; c <= nC; c++) for (let j = 0; j < n; j++) { const A = c * 720 + lo[j], B = c * 720 + hi[j]; if (A < u[0] || B > u[u.length - 1]) continue; let e = 0;
    for (let i = 1; i < u.length; i++) if (u[i] >= A && u[i] < B) e += d[i] * d[i] * (t[i] - t[i - 1]); out.push({ c, j, at: c * 720 + cs[j], e }); }
  return out.sort((x, y) => x.at - y.at); }
// the average envelope's peaks: one per firing, searched from each cylinder's exhaust opening (global angle) over 400 degrees
function pulseCentres(rec, eng) { const { d } = tipDeriv(rec), a = rec.angle, N = 720, env = new Float64Array(N), cnt = new Float64Array(N);
  for (let i = 1; i < a.length; i++) { const b = Math.floor(a[i]) % N; env[b] += d[i] * d[i]; cnt[b]++; }
  for (let b = 0; b < N; b++) env[b] = cnt[b] ? env[b] / cnt[b] : 0;
  const sm = Float64Array.from(env, (_, b) => { let s = 0; for (let k = -10; k <= 10; k++) s += env[(b + k + N) % N]; return s; });
  return eng.phases.map(ph => { const ev = ph + eng.evo; let best = ev, bv = -1; for (let q = 0; q < 400; q++) { const b = Math.round(ev + q) % N; if (sm[b] > bv) { bv = sm[b]; best = ev + q; } } return best % 720; }); }
module.exports = { ROOT, WS, wsndSpeedRun, tipDeriv, unwrap, firingEnergy, pulseCentres, grab, html };
// a deep copy of a solver state: typed arrays copied, functions (the boundaries, reset by runSpeed) shared, shared
// references kept shared (the junctions hold the same pipe objects as the lines)
function cloneState(x, seen = new Map()) { if (x === null || typeof x !== 'object') return x; if (seen.has(x)) return seen.get(x);
  if (ArrayBuffer.isView(x)) { const y = x.slice(); seen.set(x, y); return y; }
  if (x instanceof Map) { const y = new Map(); seen.set(x, y); x.forEach((v, k) => y.set(k, cloneState(v, seen))); return y; }
  if (x instanceof Set) { const y = new Set(); seen.set(x, y); x.forEach(v => y.add(cloneState(v, seen))); return y; }
  const y = Array.isArray(x) ? [] : Object.create(Object.getPrototypeOf(x)); seen.set(x, y);
  for (const k of Object.keys(x)) y[k] = typeof x[k] === 'function' ? x[k] : cloneState(x[k], seen); return y; }
module.exports.cloneState = cloneState;
const wsndSeqRun = new Function('return ' + grab('wsndSeqRun'))();
const SND_SEQ = new Function(html.slice(html.indexOf('const SND_SEQ='), html.indexOf('\n', html.indexOf('const SND_SEQ='))) + '\nreturn SND_SEQ;')();
module.exports.wsndSeqRun = wsndSeqRun; module.exports.SND_SEQ = SND_SEQ;
