# Open validation cases for the wave solver (research, 2026-11-23)

Scope: published measured results (pressure traces, mass flow, power/IMEP/VE, tailpipe noise) that come with enough
geometry to run the tool's 1-D wave solver, and that can be read for free. Reading and writing only. Nothing was run.
Data files: `validation/open-cases/*.json` and their README. Earlier briefs (RESEARCH_EXHAUST_DESIGN s8,
RESEARCH_SOUND_ACCURACY s10, RESEARCH_INTAKE s10) listed trend-only cases. This note goes after cases complete enough
to check numbers, and it records what was found of the classic textbook validations.

Evidence tags: **verified** = read in a source opened this session. **OCR** = read from a scanned report's text layer,
so the digits need checking against the scan. **derived** = arithmetic shown here. **proposed** = this note's
suggestion, not sourced.

---

## Summary for the fabricator (one page)

**What we can prove the tool against, in order.** The honest answer: no open source was found that gives a fired,
multi-cylinder engine with a full header and muffler drawing *and* measured pressure traces or tailpipe sound. The
cases that do exist test the solver one part at a time. Proving those parts is still worth doing, because every
header, collector and muffler prediction is built from them.

1. **Valves, ports and plenums on a real head: TCC-III (University of Michigan).** A single cylinder on a motor (no
   combustion), with the CAD of the head, ports and plenums, the valve lift curves, and five pressure traces sampled
   every half degree: intake plenum, intake port, cylinder, exhaust port, exhaust plenum. This is the only case found
   with the full geometry and the measured traces as data files. *New data; effort M.*
2. **A real cylinder blowing down a plain straight pipe: Kim and Kong 2020.** A diesel cylinder on a motor with
   straight 40 mm (1.575 in) pipes, 0.5 m (19.7 in) intake and 1.0 m (39.4 in) exhaust, and a table of measured intake
   mass flow at five speeds. The authors' own 1-D code over-predicted the flow by 21-31 % until they fitted a valve
   discharge coefficient (derived from their table). Our tool should land in that band or better. *New data; S.*
3. **Pipe waves, a shock forming, and the noise at 5 m: Jones and Brown (NASA TM-84061).** A TS125 two-stroke on a
   0.4 m, a 1.3 m and a tuned-chamber exhaust, all 40 mm (1.575 in). Pressure was measured at 0.10, 0.84 and 1.12 m
   along the long pipe, and the peak sound pressure at 5 m (16.4 ft) is given in numbers: 12 Pa, 22 Pa, 6 Pa. Use it
   without the engine: put the measured trace at the first station into the pipe and check the downstream traces and
   the 5 m peak. This is the only open case found that checks the sound path in absolute pascals. *New check; M.*
4. **Steps, tapers and megaphones: the QUB single-pulse rig (Kirkpatrick, Blair).** A 912 cm³ (55.7 in³) reservoir
   dumped through a 25 mm (0.98 in) slide valve into straight pipes, sudden and tapered contractions and enlargements
   (53, 80.2 and 105.6 mm, or 2.09, 3.16 and 4.16 in), and a short and a long megaphone, at 0.5-5 bar. The open copy is
   a 2011 thesis that re-ran these cases, so the traces have to be read from its plots. It is the only open measured
   megaphone and taper case found. *New check; M.*
5. **Runner length on a dyno: NACA TN-935 (1944).** A 5 × 7 in (127 × 178 mm) single cylinder with inlet pipes from 44
   to 118 in (1.12-3.00 m), with IMEP tabulated against length at 1,220 and 1,600 rpm. It shows two ram peaks at
   1,220 rpm (78 and 103 in). A sharp test of whether the solver puts the runner harmonics in the right place. *New
   data; S.*
6. **A flat engine's muffler: NACA TN-1688 (1948).** An opposed six with a two-chamber resonator muffler. The muffler
   dimensions are given, with sound level at 50 ft and back pressure. The header is not dimensioned, so this checks
   only the muffler's insertion loss (about 15 dB at 1,650 rpm, 10 dB at 2,790 rpm). It is the only flat-engine case
   found. *New check; S.*

The owner's own measured cases (validation/f100-302, outback-2004, rs660-2026) remain the only ones with a V8, a
flat-four and a 270° twin. No open source was found for any of those layouts with geometry and traces.

**Classics.** Blair's QUB pressure-trace validations survive in open form only as a re-run in a 2011 UTS thesis, with
geometry and plots but no tabulated numbers. The original SAE papers 941685, 950275, 950276 and 2001-01-1797 are
paywalled, and Kirkpatrick's 1994 QUB thesis was not found online. Winterbone and Pearson: a Lotus/Renault F1 draft
(Pearson et al. 2006) on CORE has measured shock-tube traces through a Y and a 5-into-1 junction, without rig
dimensions. Benson: Jones and Brown compared their method against Benson's on the same TS125 data; with 8 mesh points
Benson's method missed the trace. Smith and Morrison: nothing found. The search budget ran out before a dedicated
search (see the end of this note).

---

## 1. Ranked table

Score: 5 = every pipe, valve and cam event given; 4 = complete apart from what can be measured on supplied CAD/files;
3 = runnable with one or two stated assumptions; 2 = trend checks; 1 = qualitative.

| # | Case | Engine | Geometry score | Measured | How numbers were obtained | Licence |
|---|---|---|---|---|---|---|
| 1 | TCC-III motored (UMich Deep Blue) | 1-cyl SI, 92 × 86 mm (3.62 × 3.39 in), CR 10, motored 300-1,400 rpm | 4 | 5 pressure traces, 0.5° steps, hundreds of cycles; thermocouples | data files (README read; files not downloaded) | none named; GM acknowledgement requested |
| 2 | Kim and Kong 2020 | 3-cyl DI diesel, cyl 1, 100 × 110 mm (3.94 × 4.33 in), CR 17.6, motored 700-1,500 rpm | 3 | intake mass flow (table), pipe pressure at 0.15 m (5.9 in) (figures) | table + figures | CC BY 4.0 |
| 3 | Jones and Brown 1981 / Jones 1978 | TS125 2-stroke, 56 × 50 mm (2.20 × 1.97 in), CR 6.7 | 3 | pipe pressure at 0.10/0.84/1.12 m (long pipe), 0.10/0.34/0.87/1.17 m (chamber); radiated peak 12/22/6 Pa at 5 m | text + figures | NASA TM public; thesis author copyright |
| 4 | QUB single pulse (via Gibbes 2011) | rig, 912 cm³ reservoir, 25 mm valve | 3 | P1-P3 traces, 0.5-5 bar, 293/623 K, air/CO2 | figures; dimensions from figure labels | thesis copyright; SAE originals paywalled |
| 5 | NACA TN-935 | 1-cyl, 5 × 7 in (127 × 178 mm), CR 5, 1,000-1,600 rpm | 3 | IMEP vs inlet length and rpm (tables) | OCR tables | US government work |
| 6 | NACA TN-1688 | opposed 6, about 335 cu in, 185 hp at 2,550 rpm | 2 | overall SPL at 50 ft (15.2 m); back pressure; hp deltas | text, OCR table | US government work |
| 7 | NACA Report 765 | 1 cyl of a radial, CR 6.4 | 2 | VE/IMEP vs stack nozzle area for 25/44/108 in (635/1,118/2,743 mm) stacks | figures; text rules | US government work |
| 8 | Kumar 2018 (IISc) | 2-cyl NA diesel gensets, 100 × 120 and 105 × 120 mm, full valve data | 3 | unmuffled SPL (overall in legends), 1,500 rpm | appendix tables, legends | author copyright |
| 9 | van der Walt 2002 (ISVR) | Honda 1.5 L four, run-up 1,500-5,400 rpm | 2 | tail-pipe resonance rpm, gas temperatures, mass flow, in-pipe order levels | text | thesis |
| 10 | Harrison and Dunkley 2004 | F1-derived single, 7,000/13,000 rpm | 2 | intake pressure peaks and frequencies | text | accepted manuscript |
| 11 | Harrison, De Soto, Rubio 2004 | 1.0 L four, 1,200-3,200 rpm | 2 | runner pressure trends | text | accepted manuscript |
| 12 | Sawant et al. 2018 | KTM 510 single, 95 × 72 mm, full valve data, 46.04 mm (1.813 in) pipe | 2 | chassis dyno (figures), model within about 5 % | text | CC BY 4.0 |
| 13 | Iacovano et al. 2020 | Darmstadt optical single, 86 × 86 mm, motored 800 rpm | 2 | intake mass flow 11.36 kg/h; peak pressure 13.27 bar | text | CC BY 4.0 |
| 14 | Pearson et al. 2006 | shock-tube Y and 5-into-1 | 1 | traces (figures) | figure axes | ASME |
| 15 | Capetti 1927 (NACA TM-501) | Fiat four, 80 × 140 mm, CR 4.2 | 2 | VE gain vs intake pipe length | text | US government (translation) |
| 16 | Prakosa 2017 (UMS) | small single, stock vs racing exhaust | 2 | peak hp and lb-ft, 5,000 rpm points | text | not stated |
| 17 | Monash FSAE 2020 | KTM 690 single | 1 | dB(C) at 0.5 m/45°, back pressure, track power deltas | text | not stated |
| — | Earlier trend cases (BangShift SBC collector extension; Engine Masters and EngineLabs primary diameter; Holdener turbo downpipe; CBX 6-6 vs 6-2) | V8s, inline six | 1-2 | peak hp/lb-ft | see RESEARCH_EXHAUST_DESIGN s8 | articles |

Counting honestly: 17 cases are recorded. Cases 1-5 are good enough for a quantitative pass/fail. Cases 6-9 check one
quantity each. The rest are trend or frequency checks.

---

## 2. What the tool has today (checked by grep, branch windows-app)

- The wave solver (`wsFactory`/`runSpeed` in web/index.html) is built around poppet valves: each cylinder feeds an
  intake runner and a primary through valve flow ends. The 4-Stroke tab takes bore, valve lifts, EVO (° BBDC), exhaust
  duration, exhaust port length (valve to flange), primary inside diameter, intake port length, intake runner length
  and diameter, and inlet tube length. All are entered in inches on that tab.
- Whether the solver can run a piston-ported two-stroke cylinder: **not checked**. The Two-Stroke tab sizes expansion
  chambers with formulas.
- Pipe-only harnesses exist: `tools/validation/wave/kat.js` launches Gaussian pulses into pipes and checks open-end
  reflection, and `engine.js` runs one engine with traces. Cases 3 and 4 below can be built on kat.js without an
  engine.
- OpenWAM (`ext/OpenWAM`, CMT-UPV GitHub clone, GPL-3) ships **no example or validation input files** (checked: the
  clone has only Source/, build files and the Doxyfile).

---

## 3. Top five: how to set each case up

### 3.1 TCC-III motored (rank 1)

What is published (verified, README of the "TCC-III Motored, Full View" data set): bore 92.0 mm (3.622 in), stroke
86.0 mm (3.386 in), rod 231 mm (9.09 in), 571.7 cc, CR 10.0 geometric (8.0 at IVC). Valve events in degrees after TDC
exhaust: EVC 12.8, IVC 240.8, EVO 484.8, IVO 712.8, with peak lifts at 114.8 (intake) and 606.8 (exhaust). Valve lift
curves and IGES/STL geometry are in the CFD input data set. Pipes listed in the README include a 5.1 cm (2.0 in) ID ×
170 cm (66.9 in) exhaust run and a 5.1 cm ID × 150 cm (59.1 in) intake bypass. The README's slide text came through
partly scrambled, so measure every pipe on the CAD.

Steps:
1. Download the CFD input data set (handle 2027.42/108382) and one motored test (800 rpm/95 kPa). Record the files'
   licence terms first.
2. Map the inputs. Bore, stroke, CR and rod go in as published. Convert the valve events to the tab's convention (EVO
   484.8 ATDC-exhaust = 55.2° BBDC; IVC 240.8 = 60.8° ABDC; EVC 12.8° ATDC; IVO 7.2° BTDC; derived, with BDC at 180 and
   540 on that scale). Valve lift comes from the lift files. Valve diameter, port length and port diameter are measured
   on the STL. Plenum volumes are measured on the CAD and entered as the intake plenum. The exhaust plenum is entered as
   a chamber, then the 170 cm run to atmosphere.
3. Motored means no combustion. Hold the cylinder unfired (combustion off; whether the page has a switch for this is
   not checked, so the engine.js harness may be needed).
4. Least-bad assumptions: valve discharge coefficient from the tool's own law (no flow-bench CD is published); wall
   temperatures from the thermocouples.
5. Compare ensemble-averaged traces at the two port stations and two plenum stations: phase of each peak and trough,
   peak-to-peak amplitude, and the cylinder pressure at IVC (trapped mass).

Expected tolerance (proposed, from like cases): trapped mass within about 2 % (the Darmstadt motored case got intake
mass flow within 1.4 % in 1-D, 11.52 against 11.36 kg/h, Iacovano et al.); peak cylinder pressure is set mostly by CR
and wall heat (Darmstadt: 15 % high until the crevice volume was corrected, a 5 % CR change). Port pressure phase
within about 5° and peak-to-peak within about 20 % would be a pass (proposed).

What pass/fail tells us: a pass proves the valve-flow law, the port and plenum boundaries and the small-wave
acoustics on a real head. A phase fail points at port lengths or the speed of sound (temperature). An amplitude fail
points at the valve CD or wall friction. It says nothing about blowdown strength or exhaust heat.

### 3.2 Kim and Kong 2020, motored diesel cylinder (rank 2)

Published (verified): bore 100 mm (3.937 in), stroke 110 mm (4.331 in), CR 17.6, valve timing IVO 342, IVC 580, EVO
130, EVC 378 on the paper's crank scale. Intake 0.04 m (1.575 in) × 0.5 m (19.7 in) from a surge tank. Exhaust
0.04 m × 1.0 m (39.4 in) open to air. Port volumes 94.25 cm³ (intake) and 32.96 cm³ (exhaust). Measured intake mass
flow, g/s: 4.2684 / 5.5480 / 6.6140 / 7.6797 / 8.7451 at 700 / 900 / 1,100 / 1,300 / 1,500 rpm.

Steps: 1) one cylinder, unfired; 2) intake runner 0.5 m × 40 mm from a large plenum at atmosphere, primary 1.0 m ×
40 mm into atmosphere, no collector; 3) port lengths: the authors folded the ports into the pipes. Do the same, or set
the port lengths to give the published port volumes (32.96 cm³ in a 40 mm pipe is 26 mm (1.03 in) long; 94.25 cm³ is
75 mm (2.95 in); derived, V / (π/4 × 0.04²)); 4) valves: not published. Least-bad: size the diameter from the bore
(about 0.4-0.45 × bore intake for a 2-valve diesel; **unverified rule of thumb**), with lift about 0.25 × valve
diameter. State both and sweep ±10 %.

Tolerance: the authors' own 1-D model was 21 % (700 rpm) to 31 % (1,500 rpm) above the measured flow (derived:
5.1533/4.2684 = 1.207; 11.4471/8.7451 = 1.309). Their fitted discharge coefficients were 0.83 to 0.76. A tool within
±10 % of the measured flow at all five speeds, with the trend against rpm right, would be a pass (proposed). The
valve-size assumption limits what the absolute number can prove. The **slope** of flow against rpm (+105 % from 700
to 1,500 rpm measured, derived 8.7451/4.2684 = 2.049) is the robust check.

What it tells us: whether the valve-flow law falls off with speed the way a real cylinder does. A flow that is right
at 700 rpm and 30 % high at 1,500 rpm means the CD needs a speed or pressure-ratio dependence (the intake brief found
CD varies about 20 % with pressure ratio).

### 3.3 Jones and Brown TS125, driven pipe (rank 3)

Published (verified): 40 mm (1.575 in) pipes, 0.4 m (15.7 in) and 1.3 m (51.2 in) long, open ends. Transducers at
0.10, 0.84 and 1.12 m (3.9, 33.1, 44.1 in) from the port on the long pipe. Microphone at 5 m (16.4 ft), outlet and
mic 1 m (3.3 ft) above ground, outdoors. Peak radiated pressure: 12 Pa (short pipe, 4,000 rpm, high load), 22 Pa
(long pipe, 6,000 rpm, low load), 6 Pa (tuned chamber, 4,000 rpm, high load). A weak shock formed about 1.12 m along
the long pipe. Speed of sound at EPO, best fit, 630 m/s (2,067 ft/s). The radiated sound power at 4,000 rpm was about
123 dB re 1 pW (thesis).

Steps (no engine, so the two-stroke question does not arise): 1) build a 40 mm pipe in the kat.js harness; 2) drive the
port end with the measured 0.10 m trace, digitised from the NASA TM figure (the only form published), as a pressure
boundary, with gas at the 630 m/s fit (about 1,000 K for γ 1.35, R 287; derived, T = c²/(γR)); 3) predict the 0.84 m
and 1.12 m traces and the open-end flow; 4) put the tool's monopole radiation through the 5 m path, with a ground
image at 1 m height to match the outdoor set-up.

Tolerance: the authors' characteristics method matched timing "very well" at all stations and magnitude at the first
two. It was poorer near the open end, which they blamed on wall heat loss. Pass (proposed): arrival time within 2 % of
the pipe transit, peak at 0.84 m within 10 %, radiated peak within ±3 dB of 22 Pa (that is, 15.6-31 Pa).

What it tells us: whether the scheme keeps a steepening front (minmod limiter question raised in
RESEARCH_SOUND_ACCURACY s11) and whether the radiation law gives the right absolute level. It is the only open check of
the "how loud" number in pascals. If the 1.12 m peak is right but the 5 m level is far off, the fault is in the
radiation, not the pipe.

### 3.4 QUB single-pulse rig: steps, tapers, megaphones (rank 4)

Published in open form (verified, Gibbes 2011, ch. 7; dimension-to-station mapping not stated in its text):
reservoir 912 cm³ (printed "cm2"), slide valve with a 25 mm (0.98 in) hole, 25 mm aluminium pipe. Large sides of 53,
80.2 and 105.6 mm (2.09, 3.16, 4.16 in). Figure dimensions for the straight case 317, 3,691, 5,901 mm (12.5, 145.3,
232.3 in). Short megaphone outlet about 84.8 mm, angle printed "280" (probably 28° included). Long megaphone outlet
about 109 mm, printed "80" (probably 8°). Reservoir 0.5-5 bar relative, 293 K or 623 K, air or CO2.

Steps: 1) reservoir as a closed volume at the stated pressure, valve area ramp as the opening law; 2) the pipe chain
per figure; 3) compare the P1-P3 traces.

Least-bad assumption: the valve's opening trajectory. It was measured but mostly unpublished, so Gibbes guessed and
tuned it per case. Fit it once on the straight-pipe case and keep it fixed for the steps and megaphones. That way the
step and megaphone results test the junction laws, not the fit.

Tolerance (from Gibbes's own findings): his straight pipe had attenuation and positive-wave phasing "fairly well"
right, suction-wave phase off. For enlargements, the equal-pressure model fitted sudden steps, the isentropic model
fitted gradual tapers, and a pressure-recovery model was best overall. Pass (proposed): reflected-wave amplitude
within 15 % and phase within 0.5 ms at P2/P3.

What it tells us: a direct check of the tool's two-pipe junction (D2 in WAVE_VALIDATION: isentropic contraction,
Borda-Carnot expansion) and of megaphone handling, the parts a collector or reverse cone design depends on. If sudden
steps pass and tapers fail, the tool needs a taper-specific recovery, as Gibbes found.

### 3.5 NACA TN-935 inlet length sweep (rank 5)

Published (OCR; check the digits against the scan): bore 5 in (127 mm), stroke 7 in (178 mm), CR 5.0, inlet lift
0.312 in (7.92 mm), exhaust lift 0.275 in (6.99 mm), inlet opens 25° BTC, closes 25° ABC, exhaust closes 25° ATC.
Inlet pipe 2.56 in (65.0 mm) or 1.88 in (47.8 mm) ID. IMEP at 1,600 rpm (psi) against length 44-86 in: 147.5, 155,
152, 160.5, 153, 154.5, 155, 149, 141 (best at 59 in, 1.50 m). At 1,220 rpm, 58-118 in: peaks at 78 in (170 psi) and
103 in (169 psi), dips at 73 in (151.5) and 118 in (152.5).

Steps: 1) single cylinder, port fuel equivalent (the original used direct injection, so the charge is air only in the
pipe: model it with the fuel added in the cylinder if the page allows; not checked); 2) intake runner = the
tabulated length, 2.56 in; 3) valve diameters are not published. Least-bad: 2.2 in (56 mm) intake and 2.0 in (51 mm)
exhaust for a 5 in bore 2-valve (**assumption**, about 0.44 and 0.40 × bore), lift as published; 4) EVO and IVO not
fully published, so take a symmetric 25° overlap; 5) run 1,220 and 1,600 rpm across the lengths; compare *relative*
IMEP (or VE) against length.

Tolerance (proposed): the length of best IMEP within ±5 in (127 mm) at 1,600 rpm, and both 1,220 rpm peaks (78 and
103 in) reproduced within ±5 in. Absolute IMEP is not expected to match, because valve size and friction are assumed.

What it tells us: whether the solver's intake ram harmonics sit at the right runner lengths for a real valve event.
The tool's Intake tab length rule and the wave solver can be checked against the same table.

---

## 4. Expected tolerances, summary

| Quantity | Sourced reference | Proposed pass band for this tool |
|---|---|---|
| Motored trapped mass / intake flow | 1-D within 1.4 % (Darmstadt); 21-31 % high before CD fitting (Kim and Kong) | ±10 % with stated CD |
| Peak cylinder pressure, motored | 1-D 15 % high from geometry uncertainty (Darmstadt) | not a solver test; fix CR first |
| Pipe pressure timing | "very well" (Jones and Brown) | ±2 % of transit time |
| Pipe pressure magnitude | good at first two stations, poorer near open end (Jones and Brown) | ±10 % mid-pipe, ±20 % near the end |
| Radiated peak at distance | 20 Pa calc vs 22 Pa measured (Jones and Brown, different load) | ±3 dB |
| Intake closed-valve resonance | 565 vs 600 Hz (Harrison and Dunkley) | ±6 % in frequency |
| Harmonic levels, intake | within 5 dB for most of first ten (Harrison and Dunkley) | ±5 dB |
| Unmuffled exhaust SPL | 5-10 dB discrepancy accepted (Kumar 2018) | ±5 dB overall |
| Dyno torque | about 5 % (Sawant et al., chassis dyno) | ±5 % shape, absolute after drivetrain loss |

---

## 5. The classics: what was found and where

| Classic | Open form found | Where | Status |
|---|---|---|---|
| Blair/Kirkpatrick QUB single-pulse validations (SAE 941685, 950275, 950276) | re-run with geometry and plots in Gibbes, UTS PhD 2011 | opus.lib.uts.edu.au | geometry partly, traces as plots; originals paywalled |
| Kirkpatrick PhD (QUB 1994) | not found online | — | not retrieved |
| Blair et al. YZ400 four-stroke exhaust tuning (SAE 2001-01-1797) | abstract only | SAE | paywalled |
| QUB unsteady pipe flow, PIV (Thornhill et al., Exp. Fluids 2006) | abstract only on QUB Pure, no file | pure.qub.ac.uk | not retrieved |
| Winterbone and Pearson | Pearson et al. ICES2006 draft on CORE: shock-tube Y and 5-1 junction traces | core.ac.uk | no rig dimensions |
| Benson | Jones and Brown compare against Benson's mesh method on the TS125 data | NTRS | comparison only |
| Smith and Morrison | nothing found | — | search budget exhausted before a targeted search |
| OpenWAM example cases | none in the GitHub clone; UPV RiuNet author copies are now behind a bot check (one RiuNet OpenWAM thesis read earlier had no measured data) | ext/OpenWAM; riunet.upv.es | not retrieved |

Nothing behind a paywall or a bot check was worked around.

---

## 6. What could not be found or verified

- A fired multi-cylinder engine (twin, flat-four, V8, inline six) with full header/collector/muffler dimensions and
  measured exhaust pressure or tailpipe sound in open form. None found. The owner's own cases remain the only ones.
- A primary length or diameter sweep, 4-1 vs 4-2-1, or reverse-cone test on a dyno with full engine data: none found
  in open form (Formula Student theses opened had either no dyno data or no geometry: Monash 2020, CVUT 2017 record
  only, IST 2009, Polimi theses reserved or simulation-only).
- TCC-III data file contents and licence terms (README read, files not downloaded); TU Darmstadt engine geometry
  data set (not opened).
- Not retrieved: Hahlin 2013 single-cylinder exhaust thesis (DiVA, robots unreachable, second attempt); IAS Sādhanā
  1993 exhaust paper (site error); Shami restrictor-engine thesis on CORE (error); two Deep Blue data-set pages
  (error); RiuNet author copy (bot check); CVUT thesis PDF (server error); MSU thesis (access limited).
- Searches not made because the shared web-search limit was reached partway through: Smith and Morrison, engine-sim
  community data, Lotus/Ricardo/GT tutorial cases, V8 tri-Y vs 4-1 and 180° header dyno articles, Subaru equal vs
  unequal header dyno numbers, HAL (French) and Polish/Czech open journals. A follow-up session can take these.

## Sources (opened this session)

- Kim K.-H., Kong K.-J., J. Mar. Sci. Eng. 8(12):1036, 2020. https://www.mdpi.com/2077-1312/8/12/1036/htm ; https://pdfs.semanticscholar.org/889c/b8668cece9152d6e4f140f8347628ae32805.pdf
- Jones A.D., Brown G.L., NASA TM-84061, 1981. https://ntrs.nasa.gov/api/citations/19820005954/downloads/19820005954.pdf
- Jones A.D., PhD thesis, Univ. of Adelaide, 1978. https://thesis.library.adelaide.edu.au/dspace/bitstream/2440/20904/2/02whole.pdf
- Schiffmann P., TCC-III Motored Full View README, Deep Blue Data, 2016. https://deepblue.lib.umich.edu/data/downloads/hm50ts048
- Sick V., Reuss D., Yang X., Kuo T.-W., TCC-III CFD Input Dataset, 2014. https://deepblue.lib.umich.edu/handle/2027.42/108382
- Schiffmann P. et al., TCC-III engine benchmark (slides). https://pdfs.semanticscholar.org/630c/8c77ebd3248b42baae9f7d07d63a1fb1faca.pdf
- Iacovano C. et al., E3S Web Conf. 197, 06006, 2020. https://www.e3s-conferences.org/articles/e3sconf/pdf/2020/57/e3sconf_ati2020_06006.pdf
- Gibbes G.P., PhD thesis, UTS, 2011. https://opus.lib.uts.edu.au/bitstream/10453/33277/8/02Whole.pdf
- Boden R.H., Schecter H., NACA TN-935, 1944. https://ntrs.nasa.gov/api/citations/19930084998/downloads/19930084998.pdf
- Czarnecki K.R., Davis D.D., NACA TN-1688, 1948. https://ntrs.nasa.gov/api/citations/19930082326/downloads/19930082326.pdf
- Pinkel B. et al., NACA Report 765, 1943. https://ntrs.nasa.gov/api/citations/19930091844/downloads/19930091844.pdf
- Capetti A., NACA TM-501. https://ntrs.nasa.gov/api/citations/19930090861/downloads/19930090861.pdf?attachment=true
- Krishna Mohan Kumar, PhD thesis, IISc, 2018. https://mecheng.iisc.ac.in/cnuiisc/StudentsTheses/PhD/MLM/2018_KrishnaMohanKumar_PhD.pdf
- Munjal M.L., Acoustic characterization of an engine exhaust source, a review (AAS 2004). https://acoustics.asn.au/conference_proceedings/AAS2004/ACOUSTIC/PDF/AUTHOR/AC040006.PDF
- van der Walt D.C., PhD thesis, ISVR, 2002. https://eprints.soton.ac.uk/465030/1/905545.pdf
- Harrison M.F., Dunkley A., J. Sound Vib. 271, 2004 (manuscript). https://core.ac.uk/download/137278.pdf
- Harrison M.F., De Soto I., Rubio Unzueta P.L., J. Sound Vib. 278, 2004 (manuscript). https://core.ac.uk/download/137264.pdf
- Harrison M.F., Stanev P.T., J. Sound Vib. 269, 2004 (record only). https://dspace.lib.cranfield.ac.uk/items/f3f9ae8d-2d43-4329-9d6a-118e43bee4fb
- Pearson R. et al., ASME ICES2006-1444 (draft). https://core.ac.uk/download/357383576.pdf
- Sawant P., Warstler M., Bari S., Energies 11(6):1545, 2018. https://mdpi.com/1996-1073/11/6/1545/htm
- Thornhill D. et al., Exp. Fluids 40, 2006 (record). https://pure.qub.ac.uk/en/publications/particle-image-velocimetry-investigation-of-a-finite-amplitude-pr/
- Gordon C.G., A study of exhaust noise as it relates to flow (NASA, c. 1969). https://ntrs.nasa.gov/api/citations/19690002231/downloads/19690002231.pdf
- Prakosa B.S., UMS, 2017. https://eprints.ums.ac.id/56267/16/PUBLICATION.pdf
- Monash Motorsport FYP, 2020. https://static1.squarespace.com/static/5e2a78aea2dc434ac475b5a4/t/60094a30b1398f3041cf5d37/1611221613487/MMS+Final+Year+Thesis+Collection+-+Development+and+Design+of+a+Formula+SAE+Exhaust+System+%28Reece+Day+-+2020%29.pdf
- Opened, nothing usable for this topic: Elnemr (KTH lic. 2011); Kabral et al. 2012 (arXiv 1901.07206, cruiser
  silencer TL, partial dimensions); Schurl et al. SAE 2025-32-0016 (CC BY, exhaust flow meter, no geometry); Teodosio
  et al. Appl. Sci. 11:6035; Rosli et al. MATEC 255:04004; Knutsson PhD KTH 2009 (six-cylinder intake noise, no
  dimensions); Politecnico theses (Barbaglia record reserved, Pantano no numbers, Murugavel simulation only); Milan
  (Padova) simulation only; Guerra (IST); CVUT record; UPV OpenWAM tutorial thesis; NACA TN-1617; NASA CR-165185;
  JPL TM 33-760.

Sources opened with content read: 40. Not retrieved: 8 (listed in section 6).
