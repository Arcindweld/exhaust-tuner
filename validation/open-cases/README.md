# Open validation cases (measured engine or rig results with published geometry)

Collected 2026-11-23 for the wave solver. Each `<slug>.json` holds only numbers and facts read in a source that was opened,
with the citation, URL and licence. No figures, tables or text were copied wholesale. Individual measured numbers are
quoted with their source. Ranking and set-up notes: `docs/RESEARCH_VALIDATION_CASES_2026-11-23.md`.

## Files, ranked

| Rank | File | What it is | Geometry score (0-5) | Measured |
|---|---|---|---|---|
| 1 | tcc3-motored-umich.json | TCC-III single cylinder, motored, Univ. of Michigan data set | 4 | 5 crank-resolved pressures (intake plenum, intake port, cylinder, exhaust port, exhaust plenum) as data files |
| 2 | jones-brown-ts125-2stroke.json | Suzuki TS125 two-stroke, 0.4 m and 1.3 m pipes and a tuned chamber | 3 | pipe pressure at 3-4 stations (figures), radiated peak Pa at 5 m (text) |
| 3 | kim-kong-2020-motored-diesel.json | motored diesel cylinder, straight 40 mm pipes | 3 | intake mass flow table; pressure 0.15 m from head (figures) |
| 4 | qub-single-pulse-rig-kirkpatrick.json | QUB single-shot rig: steps, tapers, megaphones | 3 | pressure at P1-P3 (figures) |
| 5 | naca-tn935-inlet-pipe-sweep.json | NACA single cylinder, inlet pipe 44-118 in | 3 | IMEP tables vs length and rpm |
| 6 | naca-tn1688-flat-six-muffler.json | opposed six, stacks vs muffler vs muffler + tail pipe | 2 | overall SPL at 50 ft, back pressure, power deltas |
| 7 | naca-r765-exhaust-stack-single.json | single cylinder, 25/44/108 in stacks | 2 | VE/IMEP vs nozzle area (figures), text rules |
| 8 | iisc-kumar-2cyl-dgset-unmuffled.json | two-cylinder diesel gensets, full valve data | 3 | unmuffled SPL (legend values), casing noise |
| 9 | vanderwalt-honda15-runup.json | Honda 1.5 L four, run-up, expansion chamber | 2 | tail-pipe resonance rpm, gas temperature, mass flow |
| 10 | harrison-dunkley-f1-single-intake.json | F1-derived single, intake | 2 | intake pressure peaks and frequencies |
| 11 | harrison-desoto-1l-four-intake.json | 1.0 L four, intake manifold | 2 | runner pressure trends |
| 12 | sawant-2018-ktm510.json | KTM 510 single | 2 | chassis dyno (figures only) |
| 13 | darmstadt-motored-iacovano2020.json | Darmstadt optical single, motored | 2 | intake mass flow, peak cylinder pressure |
| 14 | pearson-2006-junction-shocktube.json | Y and 5-1 junction shock tubes | 1 | traces (figures) |
| 15 | capetti-naca-tm501-fiat-intake.json | Fiat four, intake pipe length | 2 | VE gains (text) |
| 16 | ums-honda-tiger-racing-exhaust.json | small single, stock vs racing exhaust | 2 | peak hp / lb-ft |
| 17 | monash-fsae-ktm690-noise.json | KTM 690 single, muffler outlets | 1 | dB(C) at 0.5 m 45 deg, back pressure |

Trend-only V8, inline-six and turbo dyno comparisons (BangShift collector extensions, Engine Masters and EngineLabs
primary diameters, Holdener turbo downpipes, CBX 6-6 vs 6-2) are listed in `docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md`
section 8. They were not reopened here and are not duplicated as files.

## Fields

- `slug`, `rank`, `title`.
- `engine`: type, cylinders, `bore`/`stroke`/`conrod`/valve sizes as `{"mm": .., "in": ..}`. The inch value is a
  conversion (mm / 25.4) unless a `*_given` field shows the source's own inch figure. Also CR, valve timing as printed
  (the crank-angle convention is the source's own; check it before entering it), firing order where given.
- `intake`, `exhaust`: every dimension found, in the same `{"mm","in"}` form, plus free-text notes where the source
  only describes a part.
- `fuel`, `test_conditions`.
- `measured`: a list of `{quantity, locations, values, how}`. `how` says whether the numbers come from a table, the
  text, figure legends or OCR, or are only in figures ("figure reading needed", about +-5 % of the plotted range).
- `geometry.score`: 5 = every pipe, valve and cam event given; 4 = complete apart from items that can be measured on the
  supplied CAD or files; 3 = enough for a run with one or two stated assumptions; 2 = key lengths or engine data
  missing, trend checks only; 1 = qualitative. `geometry.missing` lists what is missing.
- `numbers_obtained`, `citation`, `url`, `licence`, `evidence` (verified = read in the opened source; OCR = read from
  a scanned report's text layer, so digits need checking against the scan), `owner_relevance`.

## Licences in brief

NACA/NASA reports: US government works. MDPI, E3S: CC BY 4.0. Theses and accepted manuscripts: author or publisher
copyright, so cite the numbers and do not copy figures. The TCC-III data set names no licence on the pages read and
asks for an acknowledgement of GM funding. Check the record before redistributing any of its files.

## Follow-up 2026-11-23 pass 2: added files

Ranks f1-f7 are this pass's own order (they are not merged into the ranks above). Same fields as above.

| Rank | File | What it is | Geometry score (0-5) | Measured |
|---|---|---|---|---|
| f1 | mariucci-2006-osu-single-intake.json | single cylinder, 18 intake runners (tapers, bellmouths, bends, S-bends) | 4 (intake) | VE at tuning peaks and VE change per shape, intake pressure deltas, brake power deltas |
| f2 | shami-2014-duke-cbr600f4i-intake.json | restricted CBR600 F4i, 2013 vs 2014 intake | 2 | uncorrected inertial-dyno peaks and averages |
| f3 | devalve-2016-triumph-t20-single.json | 200 cc Triumph single, 695 mm pipe | 3 | peak power, resonance rpm |
| f4 | vitto-2020-ucs-inline6-header.json | 4.1 L inline six, stock manifold vs 3-into-1 x2 header | 1 (PDF not read) | wheel power/torque peaks, back pressure |
| f5 | cavalcanti-2025-ufpe-duratec-intake.json | Ford Duratec 2.0, stock plenum vs ITB | 2 | chassis-dyno table (stock), peaks (ITB, confounded) |
| f6 | deshons-1993-renault-tailpipe-source.json | Renault four on a bench, six tail pipes 3-5.5 m | 2 | source impedance, radiated pressure (figures, OCR) |
| f7 | ramasamy-2024-modenas-115-header.json | 115 cc single | 2 | baseline brake power table |

`rank` is a string ("f1"...) in these files. Set-up notes for f1: docs/RESEARCH_VALIDATION_CASES_2026-11-23.md,
"Follow-up 2026-11-23 pass 2", P2.2.
