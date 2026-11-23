"""The owner's listening report for the LS case (docs/SOUND_TARGET_2026-11-22.md): reads OUTDIR/ls.json written by
validate.js and writes OUTDIR/ls_target_report.txt; with PREFIX ls2 (round two) OUTDIR/ls2.json to OUTDIR/ls2_report.txt.
Not a test.   python3 report.py OUTDIR [PREFIX]"""
import json, sys, os, textwrap

out = sys.argv[1]
P = sys.argv[2] if len(sys.argv) > 2 else 'ls'
d = json.load(open(os.path.join(out, P + '.json')))
s = d['search']
W = lambda t: textwrap.fill(t, 110, subsequent_indent='    ')
L = []
L.append('LS3 (2010-15 Camaro SS manual, Quick tab, 180 in head to tip) toward "high-pitched race"')
L.append('=' * 100)
L.append('Files (48 kHz, 16-bit mono, peak-normalised to 0.9, standing 6 ft (1.8 m) behind the tips on asphalt, ears 5.25 ft (1.6 m) up, reverb off,')
L.append('the engine layer off): idle %d RPM, then a slow rev to %d RPM over 5 s, held 1.5 s (9 s each).' % (s['X']['idle'], s['X']['top']))
L.append('  ' + P + '_current.wav  your design now (the Quick build: H-pipe, Flowmaster 40 case, the build sheet\'s resonator)')
L.append('  ' + P + '_best_1/2/3.wav  the three closest designs below')
L.append('')
L.append('THE TARGET (the "high-pitched race" description, its numbers)')
q = s['target']['q']
def band(b, u):
    return '%g to %g %s' % (round(b['lo'], 2), round(b['hi'], 2), u) if b['lo'] != b['hi'] else '%g %s' % (round(b['lo'], 2), u)
for k, lab, u in [('pitch', 'loudest line', 'Hz'), ('emph', 'loudest line / firing tone', 'x'), ('burble', 'burble (orders below firing re firing)', 'dB'),
                  ('slope', 'slope of the lines above firing to 2.5 kHz', 'dB/oct'), ('hf', 'share of the lines above 1 kHz', 'dB'), ('la', 'level at 25 ft', 'dB(A)')]:
    for a, b in (q.get(k) or {}).items():
        L.append('  %-46s %-7s %s' % (lab, a, band(b, u)))
L.append('')
L.append('WHAT THE EXHAUST CANNOT CHANGE')
for p in d['engine'].split('\n'):
    if p.strip():
        L.append(W('  ' + p.strip()))
L.append('')
L.append('THE DESIGNS (distance in steps: 2 semitones, 3 dB or 2 dB/oct each; 0 = on the target)')
rows = [('your design now', s['cur'])] + [('#%d' % (i + 1), c) for i, c in enumerate(s['list'][:5])]
for name, c in rows:
    L.append('')
    L.append('%s  total %.2f   %s' % (name, c['total'], '  '.join('%s %.1f' % (k, v) for k, v in c['parts'].items())) + ('   (refined: %s)' % c['refine'] if c.get('refine') else ''))
    for w in c['words']:
        L.append(W('    - ' + w))
    for r in c['rows']:
        v = r['v']
        fv = ('%.0f Hz' % v if r['k'] == 'pitch' else '%.2f x' % v) if r['unit'] == 'semi' else '%.1f %s' % (v, r['unit'])
        dd = 'on target' if r['d'] == 0 else ('%.1f semitones off' % r['d'] if r['unit'] == 'semi' else '%.1f %s off' % (r['d'], r['unit']))
        L.append('      %-44s %-6s this design %-12s %s' % (r['label'], r['a'], fv, dd))
    la = c['card']['la']
    L.append('      levels at 25 ft: ' + ', '.join('%s %.1f dB(A)' % (a, v) for a, v in la.items() if v is not None))
L.append('')
if d.get('missing'):
    L.append('WHAT IS STILL MISSING')
    for p in d['missing'].split('\n')[1:]:
        if p.strip():
            L.append(W('  ' + p.strip()))
L.append('')
L.append('How far to trust it: the firing tone is exact; which multiple is loudest rests on the order balance, which the wave')
L.append('model gets within 7-14 dB RMS against recordings; lines above about 2.5 kHz (the rasp) are not predicted; the level')
L.append('is within 4-10 dB of OpenWAM and unchecked against a calibrated microphone. Nobody has listened to these files yet.')
if s.get('nTried') is not None:
    L.append('Search (round two): %d designs in %d families; %d tried on short wave runs (%d at every speed the target scores), the best %d on full runs; %.0f s on this two-core machine (shared with another job).' % (s['nCand'], s['nFam'], s['nTried'], s['nShortDone'], len(s['list']), s['ms'] / 1000))
else:
    L.append('Search: %d designs screened in %d families, %d run on the wave model, %.0f s on this two-core machine.' % (s['nCand'], s['nFam'], len(s['list']), s['ms'] / 1000))
open(os.path.join(out, 'ls_target_report.txt' if P == 'ls' else P + '_report.txt'), 'w').write('\n'.join(L) + '\n')
print('\n'.join(L))
