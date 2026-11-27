# seqan16.py (round sixteen, item 1-0, question 2): are the tip signal's harmonics the same from one cycle to the next?
# From seqdump16.js's JSON: (a) the cycle-by-cycle idle run's tip source (NF points a cycle, its cycles after the cross-fade's) and
# (b) the same settled idle run on with every cycle the same (no burn variation: 12 recorded cycles, the tip's mass flow resampled
# onto 2,048 points a cycle by crank angle). For each band of half orders (cycle harmonics k, order k / 2): the phase coherence
# across cycles |mean(H_k)| / mean(|H_k|) (1: every cycle the same; about 1 / sqrt(cycles) for random phases), the spread of the
# amplitude (sd / mean) and the band's energy against the whole. Prints a table and writes OUT.json (numbers only).
#   python3 tools/sound/r16/seqan16.py IN.json OUT.json
import sys, json, numpy as np
D = json.load(open(sys.argv[1])); NF = D['NF']; n = D['n']; xf = D['xf']
def coh(C):  # C: cycles x harmonics (complex)
    m = np.abs(C.mean(axis=0)); a = np.abs(C).mean(axis=0); s = np.abs(C).std(axis=0)
    return m / np.maximum(a, 1e-30), s / np.maximum(a, 1e-30), (np.abs(C) ** 2).mean(axis=0)
y = np.array(D['y']).reshape(n, NF)[: n - xf]   # the loop's last xf cycles are faded into its first: left out
Cs = np.fft.rfft(y - y.mean(axis=1, keepdims=True), axis=1)
P = D['plain']; ang = np.array(P['angle']); md = np.array(P['mdot']).sum(axis=0)
# the recorded angle runs in the firing frame; unwrap to a monotone angle and cut whole cycles of 720 degrees
a = np.unwrap(np.deg2rad(ang)) * 180 / np.pi if ang.max() <= 720 and np.any(np.diff(ang) < -300) else ang.copy()
a = a - a[0]; nc = int(a[-1] // 720); g = np.arange(nc * NF) * 720.0 / NF; mg = np.interp(g, a, md).reshape(nc, NF)
mg = mg[1:]  # the first recorded cycle left out
Cp = np.fft.rfft(mg - mg.mean(axis=1, keepdims=True), axis=1)
# the source the page plays is d(mdot)/dt: weight the harmonics by k for the energy shares
bands = [(1, 8), (8, 20), (20, 40), (40, 80), (80, 160), (160, 340)]
rpm = D['rpm']; out = {'rpm': rpm, 'NF': NF, 'cycles_seq': int(y.shape[0]), 'cycles_plain': int(mg.shape[0]), 'bands_half_orders': bands, 'seq': [], 'plain': []}
for lab, C in (('seq', Cs), ('plain', Cp)):
    c, s, e = coh(C); k = np.arange(C.shape[1]); ew = e * k ** 2; tot = ew[1:341].sum()
    for lo, hi in bands:
        sl = slice(lo, hi); out[lab].append({'half_orders': [lo, hi], 'Hz': [round(lo * rpm / 120), round(hi * rpm / 120)], 'phase_coherence': round(float(np.average(c[sl], weights=ew[sl])), 3), 'amp_spread': round(float(np.average(s[sl], weights=ew[sl])), 3), 'energy_share_dB': round(float(10 * np.log10(ew[sl].sum() / tot)), 2)})
for lab in ('seq', 'plain'):
    print(lab, '(%d cycles; random phases would give about %.2f)' % (out['cycles_' + lab], 1 / np.sqrt(out['cycles_' + lab])))
    for r in out[lab]: print('  half orders %3d-%3d (%4d-%4d Hz): coherence %.3f  amplitude spread %.3f  energy %6.1f dB' % (r['half_orders'][0], r['half_orders'][1], r['Hz'][0], r['Hz'][1], r['phase_coherence'], r['amp_spread'], r['energy_share_dB']))
json.dump(out, open(sys.argv[2], 'w'), indent=1)
