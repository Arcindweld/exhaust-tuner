#!/usr/bin/env python3
"""c19.py (round nineteen, item C): the decision table. Reads laws19.py's result files (results/laws19_sel_*.json) and prints, for
every candidate law, its level minus the measured floor (dB) in each band of each measured condition, the speed exponent of the
measured floor and of each law (dB per decade of the model's mean exit speed, over ten: the power of U), and which laws stay
within +/-5 dB at 0.5-2 kHz on every full-throttle case. Writes results/c19.json.
  python3 tools/sound/r19/c19.py
The 2-4 kHz band is shown but not used for the decision (the binaural head's ear gain is in the measurement there: see
measured_cases.json caveats); 4-8 kHz is shown but not used (above the muffler's first cross mode, about 2.2 kHz, the plane-wave
path is outside its validity)."""
import json, math, os
H = os.path.dirname(os.path.abspath(__file__))
R = {r: json.load(open(os.path.join(H, 'results', 'laws19_sel_%d.json' % r))) for r in (1500, 3000, 4500)}
laws = ['B1a', 'B1a_line_anechoic', 'B1a_line_rigid', 'B1b', 'B1b_Y_anechoic', 'B1b_Y_rigid', 'B1c', 'B2', 'B2+7', 'B4']
names = {'B1a': 'Nelson-Morfey, every area change, no path loss (upper bound)', 'B1a_line_anechoic': 'Nelson-Morfey, the tail line\'s area changes, plane-wave path, line upstream anechoic',
         'B1a_line_rigid': 'the same, line upstream rigid', 'B1b': 'merges as takeoffs (ASSUMED loss 1.0), no path loss', 'B1b_Y_anechoic': 'the Y only, path, anechoic', 'B1b_Y_rigid': 'the Y only, path, rigid',
         'B1c': 'straight pipes, overall law, all power in the band (upper bound)', 'B2': 'tailpipe jet (the page\'s law) on the instantaneous exit speed', 'B2+7': 'jet + 7 dB (published excitation bound)',
         'B4': 'tailpipe lip trailing-edge noise (BPM, Dh 1)'}
bands = ['0.5-1 kHz', '1-2 kHz', '2-4 kHz', '4-8 kHz']
out = {'table': {}, 'exponent': {}, 'within5_0p5_2k_all_WOT': {}}
U = {r: R[r]['tip']['U_mean'] for r in R}
lu = math.log10(U[4500] / U[1500])
def lvl(r, law, b): return R[r]['measured_floor'][b] + R[r]['law_minus_measured_dB'][law][b]
for law in laws:
    out['table'][law] = {r: R[r]['law_minus_measured_dB'][law] for r in R}
    out['exponent'][law] = {b: round((lvl(4500, law, b) - lvl(1500, law, b)) / (10 * lu), 2) for b in bands}
    vals = [R[r]['law_minus_measured_dB'][law][b] for r in R for b in bands[:2]]
    out['within5_0p5_2k_all_WOT'][law] = {'min': min(vals), 'max': max(vals), 'within': all(abs(v) <= 5 for v in vals)}
# the page's own law at the same openings (SRL damper fit, 'plane' hot-gas factor), before the page's share and radiation factors
out['B0_page_SRL_minus_measured'] = {r: {b: round(10 * math.log10(sum(10 ** (e['SRL_at_mic_no_path'][b] / 10) for e in R[r]['laws']['B0_page_laws_same_openings'])) - R[r]['measured_floor'][b], 1) for b in bands} for r in R}
out['B3_needed_Tprime_over_T_pct'] = {r: R[r]['laws']['B3_entropy_needed'] for r in R}
out['exponent']['measured'] = {b: round((R[4500]['measured_floor'][b] - R[1500]['measured_floor'][b]) / (10 * lu), 2) for b in bands}
out['tip_U_mean'] = U
pl = {p: json.load(open(os.path.join(H, 'results', 'laws19_sel_4500_p%d.json' % p))) for p in (45000, 70000)}
out['part_load_4500_sensitivity'] = {'%d kPa (ASSUMED manifold)' % (p // 1000): {'tip_U_mean': pl[p]['tip']['U_mean'], 'model_loudest_order_volume_dB': pl[p]['orders_volume']['loudest_dB'],
    'law_minus_measured': {k: pl[p]['law_minus_measured_dB'][k] for k in ('B1a_line_anechoic', 'B1a_line_rigid', 'B2')}} for p in pl}
out['orders'] = {r: {'model_loudest_volume': R[r]['orders_volume']['loudest_dB'], 'model_loudest_mass': R[r]['orders_mass']['loudest_dB'], 'measured_loudest': R[r]['condition']['orders_max_dB']} for r in R}
json.dump(out, open(os.path.join(H, 'results', 'c19.json'), 'w'), indent=1)
print('law minus measured floor, dB (WOT 1500 / 3000 / 4500 RPM), bands', ' | '.join(bands))
for law in laws:
    print('%-18s' % law, ' || '.join(' '.join('%+6.1f' % R[r]['law_minus_measured_dB'][law][b] for b in bands) for r in (1500, 3000, 4500)), ' within 5 dB at 0.5-2 kHz:', out['within5_0p5_2k_all_WOT'][law]['within'])
print('speed exponent (power of the mean exit speed), 0.5-1 / 1-2 kHz: measured', out['exponent']['measured']['0.5-1 kHz'], out['exponent']['measured']['1-2 kHz'])
for law in laws: print('   %-18s' % law, out['exponent'][law]['0.5-1 kHz'], out['exponent'][law]['1-2 kHz'])
print('B0 page SRL law (no path):', out['B0_page_SRL_minus_measured'])
print('B3 needed broadband T\'/T, %:', {r: {b: v['Tprime_over_T_rms_mass_source_pct'] for b, v in out['B3_needed_Tprime_over_T_pct'][r].items()} for r in R})
print('orders (model on the empty-can stand-in vs measured):', out['orders'])
print('part load:', json.dumps(out['part_load_4500_sensitivity']))
