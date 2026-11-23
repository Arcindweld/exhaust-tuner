// the model's order balance at the tip (orders.js) against a recording's (validation/*/recording_orders.json): per
// order the model's dB re its strongest minus the recording's, over orders 0.5-12 where the recording is above -35 dB;
// reported: the mean offset taken out, the RMS of what is left (dB), and the per-order differences
//   node tools/sound/snd5/vsrec.js CACHE.json REC_ORDERS.json rpm:key [rpm:key ...]
const fs = require('fs'), { orders } = require('./orders.js');
const [cf, rf, ...pairs] = process.argv.slice(2), C = JSON.parse(fs.readFileSync(cf, 'utf8')), REC = JSON.parse(fs.readFileSync(rf, 'utf8'));
const runs = C.runs || [].concat(...C.sets.map(s => s.runs));
for (const pr of pairs) { const [rpm, key] = pr.split(':'), run = runs.find(r => r.rpm === +rpm && (r.mode || 'idle') === 'idle') || runs.find(r => r.rpm === +rpm), o = orders(run), rec = REC[key].orders_dB_rel;
  const mx = Math.max(...o.P), d = [];
  for (let k = 1; k <= 24; k++) { const r = rec[(k / 2).toFixed(1)]; if (r == null || r < -35) continue; d.push([k / 2, 10 * Math.log10(o.P[k] / mx) - r]); }
  const m = d.reduce((s, x) => s + x[1], 0) / d.length, rms = Math.sqrt(d.reduce((s, x) => s + (x[1] - m) ** 2, 0) / d.length);
  console.log(JSON.stringify({ cache: cf.split('/').pop(), rpm: +rpm, rec: key, n: d.length, offset: +m.toFixed(1), rmsDb: +rms.toFixed(1), perOrder: d.map(([k, v]) => [k, +(v - m).toFixed(1)]) })); }
