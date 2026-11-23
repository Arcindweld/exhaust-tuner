# Jones and Brown 1981: a small two-stroke's exhaust noise by the method of characteristics (numbers only)

A. D. Jones and G. L. Brown, "Determination of Two-Stroke Engine Exhaust Noise by the Method of Characteristics",
NASA Technical Memorandum NASA-TM-84061, June 1981 (University of Adelaide; presented at the 1981 Acoustical Paper
Program, Nelson Industries). Public: https://ntrs.nasa.gov/api/citations/19820005954/downloads/19820005954.pdf
(read 2026-11-23). The longer source is A. D. Jones, PhD thesis, University of Adelaide 1978,
http://hdl.handle.net/2440/20904 (see docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md section 3). No figure, scan or audio is
copied here; the numbers below were read from the TM's text (and, where marked, the thesis via the research brief).

## Radiation formula (TM eq. 26)

p(r, t) = rho A (du/dt) / (2 pi r) at the retarded time, u the outlet velocity, A the outlet area, rho and c
**atmospheric** ("p, c = atmospheric conditions"), hemispherical radiation (a monopole over a reflecting plane). This
is the formula Exhaust Tuner's sound now uses by default (rho0 times the outlet volume flow; before 2026-11-23 the hot
gas's mass flow): docs/SOUND_ROUND5_2026-11-23.md.

## Engine (TM appendix 1)

Suzuki TS 125: single cylinder, air cooled, crankcase scavenged, piston ported. Bore 56 mm x stroke 50 mm, 123 cc;
compression ratio 6.7 (crankcase 1.3). Ports: inlet 70 deg BTDC to 70 deg ATDC; exhaust opens 98 deg ATDC, closes
98 deg BTDC; transfer 116 deg ATDC to 116 deg BTDC. Fully open areas: exhaust 4.032e-4 m2, transfer 6.16e-4 m2.
9.7 kW at 7,000 RPM; 13.3 N m at 6,500 RPM.

## Exhaust systems and tests

| system | dimensions | test | measured peak radiated pressure at 5 m |
|---|---|---|---|
| short straight pipe | 0.4 m x 0.04 m bore | 4,000 RPM, high load | 12 Pa |
| long straight pipe | 1.3 m x 0.04 m bore | radiated: 6,000 RPM, low load; in-pipe: 4,000 RPM, high load | 22 Pa |
| tuned expansion chamber | about 1.38 m, first section 0.04 m (the rest not legible in the TM) | 4,000 RPM, high load | 6 Pa |

Microphone 5 m from the outlet, near the ground (ground reflection outside the analysis). In-pipe pressures at 0.10 m
(short pipe), 0.10 / 0.84 / 1.12 m (long pipe), 0.10 / 0.34 / 0.87 / 1.17 m (chamber) from the port (thesis ch. 3). A
low-strength shock forms about 1.12 m from the port in the long pipe (TM fig. 10; thesis fig. 14): the case for the
Sound tab's rasp indicator (it must flag the 1.3 m pipe and not the 0.4 m one). Initial cylinder pressure at exhaust
opening: measured 630 / 615 kPa, computed 290 / 350 kPa (figure labels, partly legible). Overall sound power about
123 dB re 1 pW at 4,000 RPM high load, flow noise minor (thesis 1.1, via the brief). Third-octave spectra are in the
TM's figures 8 and 14 (not legible in the text extraction; not copied).

## Status

Not run in Exhaust Tuner: its solver is four-stroke (no crankcase or ports). Kept as the radiation formula's source and
as the reference numbers for a two-stroke path or a forced-pulse test of the rasp indicator. `case.json` holds the same
numbers for scripts.
