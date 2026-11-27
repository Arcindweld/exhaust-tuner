// evo17.js (round seventeen): the exhaust valve's opening on one settled cycle of a record (cd17.js's CACHE file: the run's own
// valves): for each cylinder at the valve's first open step and 1, 5, 10 degrees after it, the cylinder's p and T, the port's first
// cell p, the valve's effective area, and the mass through the valve in its first 20 degrees; numbers only.
//   node tools/sound/r17/evo17.js CACHE.json [OUT.json]
const fs = require('fs'); const y = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), R = y.rec, a = R.angle, n = a.length, out = [];
// the crank angle unwrapped over the record
const u = new Float64Array(n); let off = 0; for (let i = 0; i < n; i++) { if (i && a[i] < a[i - 1] - 300) off += 720; u[i] = a[i] + off; }
R.valves.forEach((V, k) => { for (let i = 1; i < n; i++) if (V.A[i] > 0 && !(V.A[i - 1] > 0)) {
  const at = d => { let j = i; while (j < n - 1 && u[j] - u[i] < d) j++; return { deg: d, p_kPa: +(V.p[j] / 1000).toFixed(1), T_K: Math.round(V.T[j]), port_kPa: +(V.pp[j] / 1000).toFixed(1), ratio: +(V.p[j] / V.pp[j]).toFixed(3), area_mm2: +(V.A[j] * 1e6).toFixed(2), mdot_gs: +(V.m[j] * 1000).toFixed(2) }; };
  let m = 0, j = i; while (j < n - 1 && u[j] - u[i] < 20) { m += V.m[j] * (R.time[j + 1] - R.time[j]); j++; }
  out.push({ cyl: k, at_deg: +u[i].toFixed(1), points: [0, 1, 5, 10].map(at), mass_first20deg_mg: +(m * 1e6).toFixed(2) }); break; } });
console.log(JSON.stringify(out.slice(0, 2), null, 0)); if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify({ cylinders: out }, null, 1));
