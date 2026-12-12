// Listen (sound/pulse_sound.js) on the owner's 2004 Outback 2.5i at the recorded no-load speeds. Writes one WAV per case into
// validation/listen/out/; compare_outback.sh then runs sound/order_compare.py on each against the fixed-gain recording.
// Geometry: validation/outback-2004/model/outback04.py (the OpenWAM model), every stock length there a placeholder [est] until measured.
// Manifold pressure: that model's calibrated no-load p_map (zero brake torque), runs_summary.json. Gas temperatures: estimates below.
const PS = require('../../sound/pulse_sound.js')(), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const sos = t => 20.05 * Math.sqrt(t + 273.15), A = dmm => Math.PI / 4 * (dmm / 1000) ** 2;
const sec = (Lmm, dmm, tC, kind, Aover) => ({ L: Lmm / 1000, A: Aover || A(dmm), c: sos(tC), kind: kind || 'pipe' });
// gas temperatures at no load, °C [est]: hotter than the OpenWAM wall temperatures, cooling along the run
const prim = [430, 600, 430, 600].map(L => sec(L, 38, 500));
const header = { prim, stages: [{ groups: [[0, 2], [1, 3]], secs: [[sec(60, 49.4, 470), sec(290, 45, 460)], [sec(60, 49.4, 470), sec(590, 45, 450)]] }] };
const variant = process.argv[2] || 'base';
const trunk = [sec(60, 57.2, 440), sec(500, 50.8, 420),
  variant === 'pipecat' ? sec(100, 50.8, 400) : sec(100, 0, 400, 'cat', 2.4 * A(50.8)),   // the converter: OpenWAM modelled it as plain pipe
  sec(300, 50.8, 380), sec(2400, 48.3, 300), sec(600, 60.3, 230),
  sec(330, 0, 210, variant === 'chamber' ? 'box' : 'pack', 4 * 8.5 * 0.0254 ** 2),      // Spintech 3331: 4 x 8.5 in case, 13 in long (7.24 L)
  sec(500, 60.3, 190)];
const sys = { trunk, split: null, turbo: false, header: variant === 'nohdr' ? null : header };
const map = { idle_735: 20.97, hold_1980: 23.53, hold_2585: 24.5, hold_2955: 25.1, hold_3550: 26.0 };   // kPa, runs_summary p_map (2585+ interpolated) [check]
try { JSON.parse(fs.readFileSync(path.join(__dirname, '../outback-2004/model/runs_summary.json'))).forEach(r => { if (r.p_map_bar && map[r.name] != null) map[r.name] = r.p_map_bar * 100; }); } catch (e) {}
const cases = [['idle_735', 735], ['hold_1980', 1980], ['hold_2585', 2585], ['hold_2955', 2955], ['hold_3550', 3550]];
const out = {};
for (const [name, rpm] of cases) {
  const q = { sr: 44100, seconds: 8, cycle: 720, angles: [0, 360, 180, 540], cylTotal: 4, ccTotal: 2457, bore: 99.5, cr: 10.0, evo: 48, evc: 12, overlap: 0,
    plan: { mode: 'hold', rpm }, load: 'idle', mapKpa: map[name], sys, micM: 1.0, space: 'off', seed: 3 };
  const t = Date.now(), r = PS.render(q), w = PS.wav(r, r.peak / 0.89);
  fs.writeFileSync(path.join(OUT, variant + '_' + name + '.wav'), Buffer.from(w.buf));
  out[name] = { rpm, mapKpa: map[name], leq: r.leq, ms: Date.now() - t };
  console.log(variant, name, rpm, 'rpm, MAP', map[name].toFixed(1), 'kPa, model', r.leq.toFixed(1), 'dB,', Date.now() - t, 'ms');
}
fs.writeFileSync(path.join(OUT, variant + '_levels.json'), JSON.stringify(out, null, 1));
