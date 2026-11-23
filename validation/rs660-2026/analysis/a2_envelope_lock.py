"""Step 2: is the ~6.3 Hz throb locked to the crank (exactly half the cycle rate, order 0.25)?

Crank angle from the phase of orders 2.5 and 4 (a1). The envelope (full-wave rectified, 4 ms moving average, as in
round four A.8) is analysed (a) against time (Hz) and (b) resampled to crank angle (orders). A crank-locked line is
sharp at order 0.25 in (b) and smeared in (a) by the speed swings; a fixed-frequency source is the reverse.
Outputs: envelope_spectrum_idle.csv, envelope_lock.json.
"""
import json, os
import numpy as np
from scipy import signal
from throb_common import load, refine_track, envelope, crank_clock, HERE

sr, x = load()
DEC = 40  # envelope at 1.2 kHz
res = {}
spec_rows = None


def depth_at(e, ph_cycles, freq_in_units):
    """Amplitude of the component exp(i 2pi f u) relative to the mean: 2|mean(e e^{-i..})|/mean(e)."""
    z = np.mean(e * np.exp(-2j * np.pi * freq_in_units * ph_cycles))
    return 2 * np.abs(z) / np.mean(e), np.angle(z)


for name, (a, b) in {'idle_A_0p5_11p5': (0.5, 11.5), 'idle_A_0p5_6': (0.5, 6.0), 'idle_A_6p0_11p5': (6.0, 11.5),
                     'idle_after_28_31': (28.0, 31.0)}.items():
    seg = x[int(a * sr):int(b * sr)]
    crank, rpm = crank_clock(seg, sr)
    e = envelope(seg, sr)[::DEC]
    crank_d = crank[::DEC]
    fs = sr / DEC
    t = np.arange(len(e)) / fs
    d = {'mean_rpm': float(rpm.mean()), 'half_cycle_hz': float(rpm.mean() / 240)}
    # (a) time-domain spectrum of the envelope, depth units (2|X|/N/mean)
    N = len(e); w = np.hanning(N); nf = 1 << 18
    X = np.fft.rfft((e - e.mean()) * w, nf); fH = np.fft.rfftfreq(nf, 1 / fs)
    depH = 2 * np.abs(X) / w.sum() / e.mean()
    m = (fH > 4) & (fH < 9)
    d['time_domain_peak_hz_4to9'] = float(fH[m][np.argmax(depH[m])])
    d['time_domain_peak_depth_4to9'] = float(depH[m].max())
    # band 6.2-6.7 Hz rms-equivalent as earlier rounds (max in band)
    mb = (fH >= 6.2) & (fH <= 6.7); d['time_domain_max_depth_6p2_6p7'] = float(depH[mb].max())
    # (b) crank-angle domain: resample envelope to uniform crank revs
    K = 64  # samples per rev
    u = np.arange(crank_d[0], crank_d[-1], 1.0 / K)
    eu = np.interp(u, crank_d, e)
    Nu = len(eu); wu = np.hanning(Nu)
    Xu = np.fft.rfft((eu - eu.mean()) * wu, nf); fO = np.fft.rfftfreq(nf, 1.0 / K)  # orders (per rev)
    depO = 2 * np.abs(Xu) / wu.sum() / eu.mean()
    mo = (fO > 0.15) & (fO < 0.4)
    d['order_domain_peak_order_0p15to0p4'] = float(fO[mo][np.argmax(depO[mo])])
    d['order_domain_peak_depth'] = float(depO[mo].max())
    d['order_domain_depth_at_0p25'] = float(np.interp(0.25, fO, depO))
    # -3 dB width of both peaks (in their own units, and the order one expressed in Hz)
    def width(f, dep, lo, hi):
        mm = (f > lo) & (f < hi); ff = f[mm]; dd = dep[mm]; i = np.argmax(dd)
        thr = dd[i] / np.sqrt(2); l = i; r = i
        while l > 0 and dd[l] > thr: l -= 1
        while r < len(dd) - 1 and dd[r] > thr: r += 1
        return float(ff[r] - ff[l])
    d['time_domain_peak_width_hz'] = width(fH, depH, 4, 9)
    d['order_domain_peak_width_orders'] = width(fO, depO, 0.15, 0.4)
    d['order_domain_peak_width_as_hz'] = d['order_domain_peak_width_orders'] * rpm.mean() / 60
    d['resolution_hz_hann'] = float(2 * fs / N)
    # exact locked depth at order 0.25 over the whole stretch (phase held): the round-four 'locked part'
    dl, phl = depth_at(eu, u, 0.25); d['locked_depth_order_0p25_whole'] = float(dl)
    d['locked_depth_order_0p5_whole'] = float(depth_at(eu, u, 0.5)[0])
    # stability of the locked phase in 1 s blocks (crank-locked -> phase constant)
    ph = []; dp = []
    revs_per_block = int(rpm.mean() / 60)
    for k0 in np.arange(u[0], u[-1] - revs_per_block, revs_per_block / 2):
        mk = (u >= k0) & (u < k0 + revs_per_block)
        dd, pp = depth_at(eu[mk], u[mk], 0.25); ph.append(pp); dp.append(dd)
    ph = np.array(ph)
    d['blocks_1s_depth_0p25_mean'] = float(np.mean(dp))
    d['blocks_1s_phase_deg'] = [round(float(np.degrees(p)), 0) for p in ph]
    d['blocks_1s_phase_concentration'] = float(np.abs(np.mean(np.exp(1j * ph))))  # 1 = constant phase
    # same with a FIXED-frequency clock at the stretch's own time-domain peak (the alternative hypothesis)
    dpf = []; phf = []
    fpk = d['time_domain_peak_hz_4to9']
    for t0 in np.arange(0, t[-1] - 1, 0.5):
        mk = (t >= t0) & (t < t0 + 1)
        dd, pp = depth_at(e[mk], t[mk], fpk); phf.append(pp); dpf.append(dd)
    d['blocks_1s_phase_concentration_fixed_freq_clock'] = float(np.abs(np.mean(np.exp(1j * np.array(phf)))))
    d['locked_depth_fixed_freq_whole'] = float(depth_at(e, t, fpk)[0])
    res[name] = d
    if name == 'idle_A_0p5_11p5':
        fo_grid = np.arange(0.05, 1.5, 0.005)
        hz_grid = fo_grid * rpm.mean() / 60
        spec_rows = np.column_stack([fo_grid, np.interp(fo_grid, fO, depO), hz_grid, np.interp(hz_grid, fH, depH)])

np.savetxt(os.path.join(HERE, 'envelope_spectrum_idle.csv'), spec_rows, delimiter=',', fmt='%.5f',
           header='order,depth_in_crank_angle_domain,hz_at_mean_rpm,depth_in_time_domain', comments='')
json.dump(res, open(os.path.join(HERE, 'envelope_lock.json'), 'w'), indent=1)
for k, v in res.items():
    print(k, {kk: (round(vv, 4) if isinstance(vv, float) else vv) for kk, vv in v.items()})
