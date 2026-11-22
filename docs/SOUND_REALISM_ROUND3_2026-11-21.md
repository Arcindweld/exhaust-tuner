# Sound realism, round three (2026-11-21): the idle's time structure, the solver's new side volumes and Y-merge in the sound, a blip with a manifold and an inertia, the packed muffler at its own gas, the 375 Hz order, flow noise

Round two's files went to the owner; his note after listening: "perhaps the engine noises are missing the low end rumbles
especially the rs660". That is item 0 here. Nobody has listened to round three's files yet; the owner must. Every stage
is model output, cited physics or a measured / cited statistic, each new stage switches off, and with every round-three
stage off the page plays round two's sound sample for sample (checked against round two's own code, commit e265cfb, in
`wsndreal_ui.js`). Where a fix changes the simulated system (the side volumes' temperature, the Y-merge, the packing's
conditions) the tables move with it and the old -> new numbers are below.

Tools added or changed (recordings read in place, none copied): `tools/sound/analyze.py` (envelope modulation spectrum,
per-cycle and per-firing autocorrelation, skewness, weak cycles, fluctuation strength), `tools/sound/ilcheck.js` + `ilstat.py`
(more layouts, both gas choices for the side volumes), `tools/sound/deliver3.js`, `tools/sound/levels.py`,
`tools/sound/rs660_stock.js` (`--lead`, part throttle, the box's openings), and the round's probes in `tools/sound/round3/` (cycprobe, burnsens, exp4 for section 4, resc for 1c, perfprobe, flowprobe, mergeprobe, packtl).

## 0. "Missing the low end rumbles, especially the RS 660" (the owner, round two)

### 0.1 What was measured

The reviewer's measurement (octave bands from 10 Hz) showed the long-term spectrum below 315 Hz already matches or exceeds
the recording at the RS 660's idle, so the missing "rumble" is not a shortage of bass. `analyze.py` now measures the time
structure the same way on every file. Idle segments (the recordings read in place):

| idle | cycles | cycle RMS COV % | per-firing COV % | per-cycle energy autocorr. lag 1 / 2 / 3 / 4 | per-firing lag 1-4 | skew | weak cycles | envelope std/mean | envelope peak Hz | depth % at half cycle / cycle / firing rate | fluctuation strength (vacil, approx.) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| RS 660 recording, 0-8 s | 95 | 10.8 | 16.9 | -0.07 / +0.58 / -0.01 / +0.28 | -0.12 / -0.06 / +0.12 / +0.50 | -0.74 | 0.05 | 0.46 | 12.4 | 10.9 / 15.9 / 9.4 | 0.75 |
| RS 660 recording, 27.5-31 s | 40 | 19.2 | 25.5 | +0.03 / +0.56 / -0.02 / +0.14 | -0.02 / -0.02 / +0.29 / +0.50 | 0.43 | 0.10 | 0.48 | 6.3 | 11.8 / 8.1 / 3.7 | 0.85 |
| RS 660 round two (rs660_round2.wav 0-2 s) | 22 | 4.6 | 4.9 | +0.55 / +0.17 / -0.07 / -0.18 | +0.69 / +0.46 / +0.42 / +0.14 | -0.58 | 0.00 | 0.41 | 12.0 | 0.5 / 25.2 / 10.4 | 1.11 |
| RS 660 round three (rs660_round3.wav 0-4.9 s) | 57 | 4.9 | 6.1 | +0.57 / +0.42 / +0.28 / +0.20 | +0.55 / +0.12 / +0.30 / +0.44 | -0.04 | 0.00 | 0.41 | 12.0 | 3.6 / 27.3 / 10.5 | 1.15 |
| Outback recording, 14-26 s | 72 | 16.8 | 19.7 | +0.80 / +0.80 / +0.71 / +0.69 | +0.70 / +0.59 / +0.62 / +0.60 | 1.01 | 0.00 | 0.63 | 24.2 | 2.5 / 11.8 / 32.1 | 0.90 |
| Mustang V8 round two (mustang_gt_round2.wav 0-2 s) | 9 | 4.1 | 7.8 | -0.40 / +0.03 / +0.01 / -0.10 | +0.28 / +0.09 / +0.15 / +0.05 | -1.10 | 0.00 | 0.48 | 21.5 | 2.2 / 3.5 / 20.4 | 1.05 |
| Mustang V8 round three (v8_idle_r3.wav, 8 s) | 42 | 3.4 | 8.0 | -0.22 / +0.42 / -0.29 / +0.21 | +0.18 / -0.06 / -0.02 / +0.03 | 0.11 | 0.00 | 0.46 | 21.9 | 2.2 / 1.9 / 16.0 | 1.06 |

(Weak cycles: RMS under 0.75 x the median. Envelope: full-wave rectified, 4 ms moving average, as the reviewer measured;
fluctuation strength: Zwicker and Fastl, Psychoacoustics 2007, eq. 10.1, on 24 one-Bark bands with each band's 5-95 %
level range as its masking depth: an approximation for comparing files, not a calibrated vacil. The round-two files' idles
are 2 s long (9-22 cycles), so their autocorrelations are rough.)

What the recordings show: at the RS 660's idle the per-cycle energy correlates with the cycle before last (+0.49 to +0.59
in three separate idle stretches) and hardly with the cycle before (-0.26 to +0.03): alternate cycles are alike, the
envelope modulation the reviewer found at half the cycle rate. The Outback's idle is dominated by slow variation (all lags
+0.6 to +0.8: its speed hunting and level drift), so its cycle-scale structure cannot be separated. Round two had
independent draws (lag 2 about 0 by construction; the short files give noisy values).

### 0.2 Where the alternation comes from: what was checked

- **The wave model's own cycles** (`tools/sound/round3/cycprobe.js`, RS 660 stock estimate, idle 1,442 RPM, 30 cycles straight after the
  no-load search): cycle RMS COV 0.8 %, IMEP lag-1 +0.06, lag-2 -0.05. The solver's gas dynamics do not alternate at this
  idle; its residual-gas fraction is high (0.34) but its combustion model has no dependence on it from cycle to cycle.
- **How the tip pulse follows the burn** (`tools/sound/round3/burnsens.js`, the same idle at the same manifold pressure): a 30 % longer burn
  takes IMEP down 23.5 % but raises the tip pulse's RMS 3.2 %; 10 crank degrees later spark +6.8 % IMEP, +10.5 % pulse; a
  20 % faster burn +9.1 %, +7.2 %. In the model the exhaust pulse varies much less than IMEP does; it cannot turn the
  cited 10 % COV of IMEP into the recordings' 11-25 %.
- **Prior-cycle coupling through the residual gas** (Daw, Finney, Green, Kennel, Thomas and Connolly, SAE 962086, 1996;
  Phys. Rev. E 57, 1998): its equations, as quoted in US patent 5,921,221 (Davis, Daw et al.), are m(i+1) = m(i)(1 - CE) F +
  (1 - F) MF + dMF(i), a(i+1) = a(i) - R CE m(i) F + (1 - F) AF, with CE the cycle's combustion efficiency as a function of
  the in-cylinder equivalence ratio. The constants of CE (its sigmoid's limits) are not in any source reached (the SAE
  paper and Phys. Rev. E are not readable here; the patent says CE's form "is not known a priori"; Litak et al. 2004,
  arXiv nlin/0405054, use their own step-like curve without numbers). The same patent reports, on a 4.6 L V8 at 400-700 RPM,
  a clear anti-correlation of consecutive firings of a cylinder when lean (lambda 1.3) and "a uniform and symmetric blob"
  at stoichiometry - which is how a stock engine idles. So the coupling cannot be built from cited constants, and its
  cited evidence says it should be weak at a stock stoichiometric idle.
- **The two cylinders' 270/450-degree spacing**: the model's RS 660 idle run (10 mm grid) has orders 0.5 / 1 / 1.5 at -19.3 / 0 / +8.4 dB re order 1; the recording (recording_orders.json, idle_start) -13.6 / 0 / +13.0. Those orders are 12-36 Hz, where the phone's microphone rolls off, so the recording's balance there is not a reliable reference; within that caveat the uneven spacing is in the model as it is in the recording (the 1.5 order above order 1). The slow hunting (1.36 % RMS, 1.7 s) is in both rounds; it gives the 0.3-2 Hz modulation, not the 6 Hz one.

### 0.3 What was changed

Stage "Idle cycle sequence" (`sndCycZ`, `SND_CYC`, on by default; off = round two): each cylinder's firing-to-firing
draw (the same size as before: the cited IMEP COV, 10 % at a closed-throttle idle, Han and Hwang 2013) is an AR(2)
sequence with the RS 660 recording's measured mean lag-1 and lag-2 correlations (-0.09, +0.544; Yule-Walker), blended in
with the idle weight as the idle stage is. This is a measured statistic of one engine (the one the owner named), not a fit
of the level and not a cited mechanism; the doc says so, the switch is there. Measured on the played default V8 idle (24
s, path off): per-cycle energy lag 1 / lag 2 = -0.23 / +0.58 with it, +0.18 / 0.00 without.

Not done, with the reason: a larger cycle-to-cycle spread (the recordings' 11-19 % per cycle, 17-25 % per firing against
the model's 3-5 % / 5-8 %): no cited figure says the exhaust pulse varies more than IMEP, and the wave model says it varies
less (above). Part of the recordings' spread is other sound in the frame (the RS 660's idle is 16 % tonal, TNR -7 dB).

### 0.4 The mid band and the engine's own noise

315 Hz-5 kHz is 14-18 dB under the recording at the RS 660's idle, and above 5 kHz the model has almost nothing. On a
motorcycle heard from 3 ft behind, much of that band is the engine itself (mechanical, combustion and intake noise),
which an exhaust model does not have. Now said in "Not in the sound": "the engine's own mechanical, combustion and intake
noise (only the exhaust is modelled: on a motorcycle heard from behind much of the 300 Hz-5 kHz sound is the engine
itself)".

Evaluated, not implemented: combustion noise radiated by the structure from the cylinder-pressure spectrum through a
structural attenuation curve (Austen and Priede 1958; the AVL combustion-noise meter). The solver can give its cylinder
trace (`wave_wasm` checks it), but the attenuation curve with numbers was not found for any spark-ignition engine: the AVL
"standard structure attenuation" is shown only as a plotted curve (e.g. OSTI 1123537, an HCCI diesel-derived engine,
roughly -170 to -80 dB over 0-10 kHz, values not readable); the one numerical fit found (Cao, MS thesis, Purdue 2015, a
296 cc single-cylinder diesel generator at 1.75 m: a second-order magnitude fit, gain 11.885, break 100 Hz, resonance 5
kHz, zeta 0.35) is for a small diesel block and its gain is relative. No cited level law for valve-train or piston-slap
noise was found either. What is missing to do it honestly: a measured structure attenuation (cylinder pressure level to
sound pressure level, by third octave) for a car V8 and a motorcycle twin, and the body's shielding for a front-engine
car heard from behind.

## 1. The solver's new abilities in what the owner hears

### 1a. Shell temperature `Tw` on the side volumes

Cause (code): the Sound tab's builder `wsndExt` built muffler pockets (extended inlet and outlet tubes), packed-annulus
slices and the line's Helmholtz can / J-pipe as branches without `Tw`, so every one of them took the solver's default
316.48 K (`BRANCH_TW`).

Fix: pockets and perforated slices inside a muffler shell are marked `lineTw` and `wsndSpec` gives them the collector's
own wall temperature (`Tw` 650 K in `simSpec`, the same wall the line's pipes have; the solver uses one wall temperature
for the whole line at every load). The Helmholtz can and the J-pipe take the Mufflers tab's design temperature `m-tres`
(+273.15; the Quick build's can its `QUICK_TBRANCH`, written to `W.tres`). Baffle chambers and the three-pass's flow-
reversing chambers are not side volumes: they are the line's own pipes (segments, closed stubs) and already had the
line's wall temperature, so nothing changed for them. `parts.tw: false` builds round two's set-up. Only the JS solver
reads line branches (`jsOnly` refuses them for Rust), so no solver, Rust or WebAssembly change was needed.

Note what that means at light load: at 35 kPa and 800-1,500 RPM the run's mean tip gas is 390-530 K, so pockets at the
line's 650 K wall are hotter than the gas that reaches them. That is the solver's own wall assumption, not a measurement.

Insertion loss against the page's transfer matrices (`ilcheck.js`, the default 4-Stroke engine on one collector, fixed
35 kPa manifold, 7 speeds 800-2,500 RPM, octave-band medians of the orders within 20 dB of each run's strongest; "off" is
the distance to the nearer source model; the matrices with the side volume's gas at its shell temperature):

| layout | band (Hz) | wave model, round two set-up | wave model, round three | transfer matrix (velocity / anechoic) | off, before -> after |
|---|---|---|---|---|---|
| two baffled chambers | 40-80 / 80-160 / 160-320 / 320-640 | 6.0 / -1.1 / 4.7 / 1.1 | the same (no side volumes) | 3.6/-4.9, 1.1/7.8, 11.7/10.1, 0.1/0.4 | 2.4, 2.2, 5.4, 0.7 (unchanged) |
| generic three-pass | same | 7.1 / -2.0 / 3.9 / -2.7 | the same (stubs are pipes) | 10.2/-2.4, 2.9/8.6, 7.2/5.3, 20.4/22.4 | 3.2, 4.8, 1.4, 23.1 (unchanged; the tip-gas matrix gave 20.8) |
| chamber with extended tubes (7 in and 3.5 in) | same | 4.3 / -1.4 / 4.6 / 4.8 | 4.3 / -1.4 / 5.2 / 3.8 | 2.3/-5.2, 1.7/8.2, 16.5/14.3, 6.9/8.3 | 1.9 -> 2.0, 3.1 -> 3.2, 9.7 -> 9.1, 3.5 -> 3.1 |
| bare perforated straight-through (no packing) | same | 5.9 / -1.8 / 2.7 / 3.2 | 6.2 / -2.0 / 1.6 / 2.8 | 6.6/-5.1, 2.5/9.0, 16.4/13.9, 0.9/6.1 | 0.7 -> 0.4, 4.2 -> 4.5, 11.2 -> 12.3, 1.8 -> 1.9 |
| 45 Hz Helmholtz can (29.3 L, 2 x 3 in neck) | same | 4.7 / 4.3 / 6.1 / 3.4 | the same (m-tres = 316.48 K = the old default) | 27.7/20.4, 4.9/9.6, 9.6/3.3, -0.1/-0.1 | 15.7, 0.6, 2.8, 3.5 (unchanged) |

So the fix moves the pockets' and slices' bands by at most 1.1 dB; it is right, but it is not what separated the wave
model from the matrices. The three-pass's 21-23 dB miss at 320-640 Hz is NOT the stub's gas temperature (round two's
attribution was wrong): its chambers are closed pipe stubs at the line's wall, and putting the matrix's stub gas at 650 K
changes the matrix by at most 2.5 dB in any order. The band has only five orders here (1,800-2,500 RPM), at the order
that carries it (order 12 at 2,500 RPM, 500 Hz) the matrix gives 40 dB and the wave model -3 dB. What makes the solver's
stubs less effective than plane-wave theory was not found in this round (candidates: the junction with a stub six times
the pipe's area, the stub's own losses, the solver's limiter at the stub mouth); it stays a stated gap. The pinned
tolerance in `wsndreal_ui` (40-320 Hz within 6 dB for the two chambers and the three-pass) still holds; the extended-tube
chamber (9 dB), the perforated can (12 dB) at 160-320 Hz and the Helmholtz can at 40-80 Hz (16 dB) are outside it and are
reported, not pinned.

### 1b. The Y-merge

`wsndAutoSys` sets `W.merge` when the system has one exit: Quick's single layout on a V engine (Quick "Pipes: One", or a
vehicle whose stock system is single), the Crossover tab's Y-pipe (`CROSS_LAST.type 'y'`, at its own position), and
`wsndSpec` does the same for the OpenWAM line when its Crossover choice is a Y. `wsndSpec` then builds the solver's
`opt.merge`: each bank's leg runs from its collector at the collector's outlet bore to the Y, both legs and the one pipe
meet at one node, and the line after the Y (pipe, muffler, resonator, tailpipe) is the one pipe with one tip. Where Quick
does not place the Y it is put 12 in (305 mm) after the collectors (assumed; said in "Change: the Y-merge"). Not merged,
with a note: a three-pass muffler (its closed stubs cannot sit on the merged pipe in the solver) and an auger / tube
bundle. "Y-merge" is gone from "Not in the sound"; "Playing" begins "two banks merged into one 3.37 in (85.6 mm) pipe
12.0 in (305 mm) from the collectors (a Y); then ...". Checked on the Mustang with Quick "Pipes: One" at 2,500 RPM: one
exit, the half orders together 32.5 dB under the whole orders (they cancel at the Y, as restemp_ui found for the
solver; `wsndreal_ui`), the whole orders on top.

### 1c. The resonator at 3 ft and 6 ft, rerun

The Compare runs (Mustang system, its Helmholtz can from Quick's build sheet: 4.13 L, 44.7 Hz at the can's 316 K, no load,
1,500 RPM, 20 mm grid) with round three's builder: the can's design temperature equals the old default, so the runs are
bit-identical to the round-two set-up (checked: same orders to 0.1 dB). Played difference, 6 ft against 3 ft: +3.7 dB
overall; octave bands 20-60 / 60-125 / 125-250 / 250-500 / 500-1k / 1-2k / 2-4k: -1.0 / +3.8 / -2.1 / -3.0 / -2.9 /
-6.3 / -6.0 dB (re each file's own total). Per order (6 ft minus 3 ft) the wave model against a transfer-matrix chain of
one bank (line, can as a shunt at its place, the generic two-chamber muffler, tailpipe, open end, constant-velocity
source): order 1 (25 Hz) +7.8 against -11.3, 1.5 (37.5 Hz, nearest the can) +1.7 against -7.4, 2 -9.5 against -11.6, 4
+7.2 against -2.4, 5 +15.0 against -5.3, 6 -7.5 against +21.9. Correlation over 24 orders -0.18; same sign in 9 of 24;
median difference 11.4 dB. So the played difference does not follow that matrix. The matrix is one bank with no H-pipe and
no second bank; the wave model has both banks joined by the H 12 in behind the collectors, a non-linear source and the
can's hot neck mouth. What the owner hears moving the can is the wave model's prediction, and it disagrees with simple
plane-wave theory for this system by about 10 dB per order. Not resolved this round.

## 2. The blip

Cause: round two went from idle to the full-throttle runs' torque in one step and used 0.28 kg m^2 for 5.0 L (an Engine
Simulator script's flywheel). Now (stage "Blip", `sndBlipTrack3` / `sndBlip3`, default on):

- **Throttle travel**: the effective area goes from the idle's to full throttle's over 0.10 s, and back the same way (an
  electronic throttle's design settling time of at most 100 ms: Loh, Thanom, Pyko and Lee, "Electronic Throttle Control
  System: Modeling, Identification and Model-Based Control Designs", Engineering 5 (2013) 587-600).
- **Manifold filling and emptying** (mean-value model: Hendricks and Sorenson, SAE 900616, 1990; Heywood 1988, 7.2 and
  App. C): dp/dt = R T_m / V_m (mdot_th - mdot_cyl), the throttle a compressible restriction (choked below 0.528),
  mdot_cyl = eta_v p V_d N / (120 R T0) with eta_v from the runs (their VE re the mouth's density, turned into the
  manifold's). The closed throttle's area passes the idle run's own air at its own manifold pressure; the open throttle's
  holds 0.95 atm at the top speed (assumed). V_m = 1.45 V_d, the mean of two cited engines: 5 L on a 2.5 L five-cylinder
  (Stotsky, Egardt and Eriksson, "Variable structure control of engine idle speed with estimation of unmeasurable
  disturbances", J. Dyn. Sys. Meas. Control 122 (2000) 599-603) and 3.4 L on a 3.8 L V6 (McMahon and Hedrick,
  "Longitudinal model development for automated roadway vehicles", UC Berkeley PATH UCB-ITS-PRR-89-5, 1989).
- **Torque at the manifold pressure of the moment**: three part-throttle runs (fixed 0.55 atm, at the full-throttle
  speeds) are now part of "Hear my exhaust"; net IMEP is linear in manifold pressure at each speed through them and the
  full-throttle runs, with an offset fading out from the idle run so the idle stays in balance. With the fuel cut, the
  motored runs' IMEP plus the pressure difference to their own manifold pressure (ideal pumping loop). Friction: the
  solver's own FMEP, 0.5 + 0.012 rpm / 60 bar.
- **Rotating inertia**: J = 0.255 kg m^2 per 2.5 L of displacement (Stotsky et al. 2000, "the inertia moment of the
  engine"); McMahon and Hedrick give 0.145 kg m^2 for a 3.8 L V6 with its converter pump, so the cited spread is 0.04-0.10
  kg m^2 per litre and the default is its top. Neither source says how much flywheel and clutch is in its figure. The field
  "Engine rotating inertia (advanced)" on the Sound tab shows the default for the engine (blank = default).
- **The lift**: the driver lets go at the speed (found by bisection) from which the engine coasts up to the planned top
  while the throttle closes and the manifold empties; the fuel is cut once the throttle is shut and comes back 400 RPM over
  idle; the manifold is not taken under 15 kPa with the throttle shut (round two's motored runs' floor).
- **The sound of the moment** blends the runs at that speed and that manifold pressure (closed-throttle idle, part
  throttle, full throttle; the motored runs while the fuel is cut) in the harmonics' magnitudes (geometric) and phases
  (about the heaviest run's) (`sndSynthMix`, `sndBlipMix`), not by cross-fading separate signals.

Rev-up times (the model's own track):

| engine | J kg m^2 | idle -> peak RPM | round two | round three | of which: manifold full (95 %) | lift at |
|---|---|---|---|---|---|---|
| default page V8 (5.7 L) | 0.585 (round two 0.322) | 750 -> 2,900 | 0.13 s | 0.29 s | about 0.08 s | 2,090 RPM |
| 2018-20 Mustang GT, 10 mm grid | 0.505 (round two 0.28) | 650 -> 3,300 | 0.17 s | 0.34 s (95 % in 0.32 s) | about 0.08 s | 2,489 RPM |
| RS 660 stock estimate (0.66 L), 10 mm grid | 0.067 (round two 0.037) | 1,442 -> 5,460 (held 2 s) | not reported | 0.47 s (95 % in 0.45 s) | - | (no lift: held at the top) |

Against free-rev data: no measured free-rev time for a stock passenger-car V8 was found (searched: emissions free-
acceleration tests, data-logger forums, powertrain-model papers). The published figures found are manufacturers' claims for
light-flywheel engines: Koenigsegg Jesko, idle to 7,800 RPM in 0.213 s (Koenigsegg, via CarScoops 2021); Gordon Murray
T.50, to 12,100 RPM in 0.3 s (The Drive). The brief's 0.4-0.8 s for 650 -> 3,300 RPM on an unloaded V8 is not reached:
0.34 s with the top of the cited inertia range. To reach 0.4 s the inertia would have to be about 0.65 kg m^2 (0.13 per
litre) or the torque lower than the full-throttle runs give. Possible real causes not modelled: an engine controller that
limits the throttle rate or torque in neutral (common on drive-by-wire cars; no cited figure), a driver who does not
floor the pedal, and the converter of an automatic. The inertia field lets the owner set his car's value.

## 3. The straight-through (packed) muffler

What is applied (checked in the code): the solver's slices carry the bare perforated can (the core, its holes, the
annulus's open volume; no packing resistance is passed to them), and the packing's own loss is applied afterwards as the
packed can's transmission loss less the bare can's, both from `calcAbsorb` (Sullivan and Crocker's coupled ducts with
Antebas et al.'s fibre and perforate fits), to every harmonic of the outflow at f = k rpm / 120. So it is not applied twice,
and it is applied to the right harmonic numbers.

What was wrong: it was worked out at the Mufflers tab's design gas temperature (m-tmain, 343 C by default), with no mean
flow and with the fibre's room-temperature flow resistivity, whatever the run. Now (`sndPackAt`, switch `parts.pack3`):

- the gas is the run's mean tip gas (its sound speed places the loss in frequency);
- the core's mean-flow Mach number is the run's mean outflow over the core, rho A c: the perforate's resistance rises with
  it (Rao and Munjal's grazing-flow term, Munjal, Acoustics of Ducts and Mufflers 1987, eq. 3.155, already in `perfZ`);
- the fibre's flow resistivity is scaled by the gas viscosity, mu(T) / mu(293 K) by Sutherland's law (Darcy: the
  resistivity is the viscosity over the bed's permeability, and the permeability belongs to the bed; `calcAbsorb`'s new
  optional `Rk`, 1 for the Mufflers tab's own use, so its tables do not move).

What the model predicts, packed less bare, the Mustang's case (60.2 mm core, 179 mm shell, 330 mm, 100 kg/m3, 10 % open,
3 mm holes):

| conditions | 250 Hz | 500 Hz | 1 kHz | 2 kHz | 4 kHz |
|---|---|---|---|---|---|
| round two: 400 C, no flow, resistivity at 20 C | -1.0 | +4.6 | +14.3 | +25.0 | +13.6 |
| 550 C, M 0.15, resistivity x 1.72 | -3.8 | +0.5 | +15.9 | +29.7 | +27.9 |
| 350 C, M 0.10, resistivity x 1.45 | -3.1 | +3.7 | +13.6 | +30.2 | +17.8 |

So flow lowers the extra loss by 3-4 dB at 1-2 kHz, and the hotter, more resistive fibre raises it by about the same: the
corrected physics does not make the can brighter. The packed can's whole transmission loss (plane waves, 550 C, M 0.15, resistivity x 1.72): 9.0 dB at 250 Hz, 27.4 at
1 kHz, 47.6 at 2 kHz; the bare perforated can's 12.8 / 11.4 / 17.8. Where the darkness comes from, measured on the played
sound (default page's engine, the same 179 x 330 mm case, 2,500 / 4,500 RPM no load, 1-2 kHz octave re the total): no
muffler -6.1 / -6.4 dB, the generic two-chamber muffler -30.4 / -27.1, one empty case -15.2 / -9.3, the bare perforated can
as the solver's slices -25.3 / -32.9, the packed can -49.0 / -57.3. So the solver's bare can is no darker than the
chambered layout; the 24 dB is the packing's own loss from the coupled-duct model. In the round-three files (rev to 4,000
RPM, 10 mm grid) the 1-2 kHz octave is -52.0 dB (straight-through) against -14.9 dB (chambered), round two -46.9 / -13.5
(round two's file names v8_straight_through / v8_flowmaster_style).

Against published data: the measured packed straight-through silencers found (I.-J. Lee, PhD thesis, The Ohio State University, mae.osu.edu (year not checked): a 164 mm
shell, 49 mm core, 257 mm long, 100 and 200 kg/m3; Selamet et al. JASA 2004, 2005) are given as figures only in the sources
reached; their text says packing turns the multi-dome curve into one broad peak, that the one-dimensional model departs
from measurement above about 700 Hz for that size, and that mean flow (M 0.1) changes the loss substantially at high
frequency for the less open perforate. No numbers could be read, so the prediction is not checked against measurement
here. What this round can say: the 1-D coupled-duct model is plane-wave, and above the shell's first cross mode (1.7-2 kHz
for 179 mm in hot gas) it no longer holds for either muffler; the chambered layout's plane-wave loss is equally
unchecked there.

A glasspack's "rasp" as flow noise from the perforate: the perforate's grazing-flow noise has no cited law with constants
(the flow-noise sources of section 5 do not include it), so it is not in the sound; the straight-through can has no
opening into a larger area, so section 5 gives it no flow noise either.

## 4. Order 9 (375 Hz) on top at 2,500 RPM full throttle

Numerical experiments (`tools/sound/round3/exp4.js`; the Mustang system after Quick's "Fill in every tab", 2,500 RPM full
throttle, 20 mm grid; whole orders 1-12 in dB re each run's strongest of the 24 half orders, at the tips summed):

| variant | strongest | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| as played (H 12 in, can, two-chamber muffler) | 9 | -13.6 | -9.9 | -9.8 | -6.9 | -17.2 | -23.1 | -15.2 | -8.4 | 0 | -10.0 | -9.2 | -10.8 |
| primaries +15 % (818 -> 940 mm) | 8 | -11.9 | -10.8 | -8.7 | -10.5 | -13.7 | -17.5 | -1.2 | 0 | -4.0 | -1.2 | -3.4 | -7.1 |
| primaries -15 % (818 -> 695 mm) | 10 | -15.6 | -11.3 | -12.6 | -3.1 | -8.1 | -22.2 | -18.2 | -7.6 | -1.5 | 0 | -22.4 | -7.7 |
| no crossover (true duals) | 4 | -9.0 | -3.7 | -12.0 | 0 | -11.3 | -14.7 | -12.1 | -12.0 | -4.7 | -11.3 | -10.9 | -14.5 |
| H at 24 in instead of 12 | 4 | -27.2 | -13.5 | -4.3 | 0 | -16.9 | -19.2 | -12.8 | -16.1 | -10.9 | -2.7 | -14.4 | -19.7 |
| H at 6 in | 9 | -17.1 | -14.4 | -15.3 | -12.3 | -8.4 | -26.0 | -22.8 | -6.8 | 0 | -9.3 | -6.8 | -16.4 |
| no Helmholtz can | 9 | -9.3 | -7.5 | -0.4 | -9.0 | -13.5 | -15.2 | -17.2 | -8.5 | 0 | -4.6 | -6.6 | -11.5 |
| no muffler | 12 | -18.6 | -16.3 | -3.0 | -5.3 | -16.3 | -7.7 | -8.5 | -0.2 | -1.7 | -9.2 | -15.3 | 0 |
| tailpipe doubled | 9 | -9.5 | -15.5 | -9.1 | -3.2 | -0.7 | -13.6 | -11.6 | -8.6 | 0 | -7.8 | -7.9 | -11.5 |
| open headers | 5 | -19.3 | -10.8 | -5.7 | -13.4 | 0 | -4.1 | -12.7 | -3.6 | -4.6 | -10.5 | -9.7 | -2.5 |
| as played, 10 mm grid | 9 | -13.9 | -10.4 | -10.0 | -7.8 | -17.0 | -23.3 | -15.3 | -8.4 | 0 | -9.4 | -10.4 | -8.8 |
| true duals, 10 mm grid | 4 | -8.6 | -3.8 | -12.8 | 0 | -8.4 | -16.3 | -9.5 | -8.5 | -2.9 | -7.2 | -10.5 | -9.7 |

Findings:

- **The peak moves with the primary length, inversely**: f L = 306, 313 and 290 Hz m for the three lengths, about
  c / 2 at the primaries' gas (c 560-600 m/s at 840-880 K): the primaries' half-wave resonance. It is not the tailpipe
  (doubling it leaves order 9 on top), not the muffler (with no muffler orders 8, 9 and 12 are within 2 dB) and not the
  Helmholtz can.
- **The H-pipe near the collectors lets it through**: with the H at 6 or 12 in it is on top; with the H at 24 in or no
  crossover the firing order 4 is on top and order 9 is 5-11 dB down. A plausible reading, not proven: joined close to the
  collectors, each bank's primaries see the other bank as an opening where a lone bank's collector reflects.
- **Not the grid**: on the 10 mm grid the whole orders are within 2 dB of the 20 mm ones, order 9 still on top.
- **The summation at the listener is right**: each tip alone is exactly 6.0 dB under the two summed at every whole order
  (the H-pipe system is symmetric, the banks' flows identical in level) and the half orders cancel at the centre listener (each tip's half orders 0.5-3 at 50-83 dB re the
  model's unit, the sum's at -7 to +23 dB: 57-67 dB down) (bank B's pulse train is bank A's 360 degrees later on a 1-8-4-3-6-5-7-2 cross-plane: harmonic k of the 720-degree cycle
  is multiplied by e^(i pi k), so the half orders cancel and the whole orders add); with "Standing behind the car" both
  tips are at the same distance (`WAM_MIC` 'centre'), so nothing in the set-up or the summation makes order 9.

So the 375 Hz peak is the wave model's honest prediction for this geometry: the 818 mm primaries' half-wave resonance at
full-throttle gas temperatures, passed by an H-pipe 12 in behind the collectors. Whether a real Mustang shows it depends on
its real primaries (the Quick build's are a design, not the car's stock manifolds) and on the gas temperature profile along
them, which the model takes from its own heat-transfer law. The F-100's order balance (orders 2 and 6 too strong, 8 too
weak, round two 1.4) was not rerun this round: compute went to the deliverables. No change was made.

## 5. Above 4-5 kHz: flow noise

### 5.1 What was searched and what has numbers

- Tao, PhD thesis, Southampton 2016 (eprints.soton.ac.uk/398630), its whole text read in three passes: Nelson and Morfey's K(St) and Kårekull's
  K_K(St) appear only as plotted curves; the thesis's own restrictor model, W(f) = K_m(f) (rho / 4 c0^3) Cd^2 pi^2 a^2 /
  ((1 - beta)^2 beta^4) U^6 with K_m = f_tau df / f^2, f_tau = 0.245 Hz (eqs. 4.22, 4.41), is fitted on orifices of beta
  0.5-0.8 in a 100 mm duct at 7-25 m/s, cold, in the plane-wave range below 2 kHz; it collapses on absolute frequency, not
  Strouhal number, so it cannot be carried to a 150-180 mm hot chamber at 4-16 kHz.
- Mak, Wu, Ye and Yang, JASA 125 (2009) (core.ac.uk 61028512): spoilers; the normalised spectrum is a plot, no fit numbers.
- Kårekull, Efraimsson and Åbom (2014/2015): the papers themselves not reachable; Tao quotes their form (eqs. 4.14-4.17)
  without the K_K values.
- ASHRAE Handbook, Noise and Vibration Control chapter (2023): the regenerated-noise spectra are figures (Ingard et al.
  RP-37, Ver RP-265), no formula.
- **With numbers**: Sound Research Laboratories, Noise Control in Building Services (1988), pp. 244-250 and 231-240, as
  given in Arup's Strutt manual pages "Damper regenerated noise", "Duct bend regenerated noise" and "Bend and junction
  regenerated noise" (strutt.arup.com/help/Mechanical_Services/...): the damper (constriction) formula and its
  characteristic spectrum K_D(St) with constants; the turning-vane bend's K_T; the radiused bend's and the junctions' K_J
  only by reference to SRL's Fig. 8.12 (no numbers). VDI 2081 Part 1 was not reachable.

### 5.2 What is in the sound now (stage "Flow noise", on by default; off = round two)

The SRL constriction formula at every opening of a muffler where the flow leaves a small area into a larger one (the
inlet pipe into a chamber or an empty can, each baffle hole, the RS 660 box's catalyst inlet and its hole), Uc the run's
own tip velocity through the cycle times the tip's area over the opening's, S and D the chamber's; scaled to the
exhaust's gas by (rho / rho0)(c0 / c)^3 (the dipole's high-frequency form, Nelson and Morfey 1981); carried to the tip
through each later contraction in the ratio of the areas (a diffuse field over the chamber's end, stated) and radiated
with 1 - |R|^2 of the open end; its level following Uc^5 through the cycle, its spectrum the cycle's mean. Left out, with
the reason: bends and the H or X junction (no K_J numbers), the perforate of a straight-through can (no cited grazing-flow
noise law), the tip's jet (already the Lighthill stage). Stated uncertainty: the SRL law was fitted at ventilation speeds;
at 50-250 m/s through a baffle hole it is a U^5 extrapolation, easily 10 dB off either way.

What it does: at no load it is negligible (the flow through the muffler is small: 4.5e-9 W at the tips on the rev
files; on the default page at 2,500 RPM no load it moves the 4-8 kHz octave from -88.7 to -87.7 dB re the total); at full throttle, the Mustang at 4,000 RPM (10 mm grid,
inlet into the first chamber and the baffle hole as sources, the tip gas 899 K): 5.2e-5 W at the tips, and the played
octave bands move by 0.1 dB at 4-8 kHz and 1.6 dB above 8 kHz. The RS 660's box (catalyst inlet and hole) gives 6.5e-4 W
at its full-throttle runs. So with the one cited law the hiss of the muffler's jets is real but far too weak to fill the
25-45 dB gap above 4-5 kHz; the stage is honest and audible only at full throttle, and the gap stays.

## 6. Idle roughness

See section 0 for the measurements and the mechanisms checked. Summary against the brief: the largest cited contributor
that could be modelled explicitly was looked for in the solver itself (residual-gas coupling, burn variation): the solver's
cycles do not alternate and its pulse is insensitive to the burn, and the Daw coupling's constants are not available (and
its cited data put it at lean mixtures, not a stoichiometric idle). What changed is the cycle sequence's serial correlation
(measured); the spread stays at the cited IMEP figure. Distribution shape: skewness of the per-cycle energy -0.74 / +0.43
(RS 660 recording), +1.01 (Outback), -0.04 (RS 660 round three), +0.11 (V8 round three); weak cycles 5-10 % in the RS 660
recording, 0 in every model file: the model has no partial burns, and none could be added from cited numbers (Han and
Hwang's lowest accepted normalised IMEP, 0.7, is what a normal spread of 10 % already reaches).

## 7. Item 0 delivered files: the idle

`rs660_round3.wav` has 5 s of idle before the blip; `v8_idle_r3.wav` is 8 s of the Mustang's idle (H-pipe system).

## 8. The listening files (sound_ab3, 48 kHz 16-bit mono, peak-normalised to 0.9, reverb off, 6 ft behind the tips on asphalt, 10 mm grid)

All in `/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/sound_ab3/` (not in the repository);
`levels.txt` there has each file's octave bands and energy above 3 kHz, beside round two's files and the recordings.
Every round-three stage at its default (blip, idle cycle sequence, flow noise, Tw, Y-merge where single, packing at the
run's gas).

| file | what is in the signal | changed since round two |
|---|---|---|
| mustang_gt_round3_hpipe.wav | 2018-20 Mustang GT (Quick, 180 in, dual with H 12 in): idle 650, blip to 3,300, fuel cut, idle; 5.8 s | blip with manifold, 0.1 s throttle and 0.505 kg m^2 (rise 0.34 s, was 0.17 s); part-throttle runs; idle cycle sequence; flow noise from the muffler's openings |
| mustang_gt_round3_single.wav | the same car with Quick "Pipes: One": both banks into one 3.37 in pipe at a Y 12 in behind the collectors, Quick's single muffler (a packed can, 4.51 x 2.0 in), one tip; blip as above; 5.7 s | new: the Y-merge (round two could not merge) |
| v8_idle_r3.wav | the Mustang's idle, 8 s, H-pipe system | idle cycle sequence |
| v8_true_duals_r3.wav, v8_h_pipe_r3.wav, v8_x_pipe_r3.wav | no crossover / H / X 12 in behind the collectors; no-load runs 650-4,000, idle 2.5 s, slow rev, held | idle cycle sequence; flow noise (negligible at no load) |
| v8_chambered_r3.wav | the H-pipe system with its chambered muffler as the generic two-chamber inside (the same runs as v8_h_pipe_r3) | as above |
| v8_straight_through_r3.wav | the H-pipe system with a packed straight-through of the same case | the packing's loss at each run's gas, core flow and hot resistivity |
| v8_resonator_3ft.wav, v8_resonator_6ft.wav | the H-pipe system with its 4.13 L Helmholtz can at 3 ft and 6 ft from the collectors (can gas at m-tres, 316 K), the rev | new files; the can's temperature is what round two's default already was (section 1c) |
| rs660_round3.wav | RS 660 stock estimate: idle 1,442 for 5 s, full throttle to 5,460 (0.47 s), held 2 s, fuel cut, idle; 11.9 s | 5 s idle; blip with manifold and 0.067 kg m^2; idle cycle sequence; flow noise from the box's openings |

Energy above 3 kHz (levels.txt): the Mustang -29.6 (H) / -27.0 (single), round two -28.8; the rev files -24.2 to -28.4,
the straight-through -45.6 (round two -46.3), the resonator files -21.7 / -15.9, the RS 660 -26.6 (round two -26.9); the
recordings, whole clips: RS 660 -14.6, Outback -31.2.

## 9. What still differs from the recordings

- **Above 4-5 kHz**: still 15-25 dB under the RS 660 recording's octaves (4-8 kHz: -32.1 against -17.6; above 8 kHz -48.6
  against -25.7). The cited flow-noise law adds little; the engine's own noise is not in the sound (section 0.4).
- **Idle spread**: 3-6 % per cycle against 11-19 %; the alternation is in the sequence now, but at that size its half-cycle
  modulation is 3.6 % against 11-12 % in the recording.
- **The blip** rises in 0.34 s (Mustang), under the brief's 0.4-0.8 s, with the top of the cited inertia range.
- **Order balance** at full throttle: order 9 from the primaries' half-wave resonance (section 4) - a prediction for the
  Quick build's primaries, not checked against a Mustang recording (none here).
- **The three-pass's stub resonance** (320-640 Hz) is still 21-23 dB short of the transfer matrix, cause not found.
- **The resonator's position** changes the played orders by about 10 dB differently from a one-bank transfer matrix.
- **Catalytic converters**, **intake noise**, **engine mechanical / combustion noise**, **overrun crackle**: not in the
  sound.

## 10. Tests (run one at a time, final code unless said)

- `wsndreal_ui.js` (extended, 45 checks, all pass, about 30 minutes): every round-three stage off = round two's idle hold and
  blip sample for sample against round two's own code (e265cfb; largest differences 0 and 0); round one's check against
  3026098 still 0; the blip 750 -> 2,897 RPM in 0.288 s (round two 0.13 s); idle cycle sequence lag 1 / 2 -0.225 / +0.577
  with the stage, +0.176 / 0.002 without; Tw passed (pockets 650 K, Helmholtz can 316.48 K; round two's set-up none);
  packing at the run's gas (250.7 C against the 343 C design, core Mach 0.0088, resistivity x 1.52; 1-2 kHz straight-
  through -70.7 against chambered -39.4 dB at 2,500 RPM no load); flow noise from the chambered muffler's two openings
  (4-8 kHz -88.7 -> -87.7 dB); the Y-merge on the single-exit Mustang (one exit, half orders 32.5 dB under, Playing says it);
  the insertion-loss pins (two chambers off by 2.4 / 2.2 / 5.4 dB, three-pass 3.2 / 4.9 / 1.3) unchanged.
- One at a time: `restemp_ui` all pass; `wave_wasm` all passed (JS 223 s, WASM 149 s); `wsnd_ui` all pass after the pin
  below; `wsndwav_ui`, `wsndpar_ui`, `wsndxo_ui`, `wsndmis_ui`, `wsndload_ui` all pass; `sound_ui` runs clean (exit 0);
  `progress_ui` all pass; `jobs_ui` 59 pass; `jobfix_ui` 76 pass; `ui_ui` 312 pass; `incremental_ui` and `staleness_ui` all
  passed. (These ran while the listening files were being made; a few edits after them were the inertia default's
  displacement source, test tolerances and comments.)
- The full suite once, on the final code: `python3 tools/run_all_tests.py --suite web,parity --no-build -j 2 --skip-slow`:
  151 tests, 144 passed, 0 failed, 7 skipped (host program, OpenWAM and the F-100 runs not here: as round two).

Pins changed, each following a change of the simulated system: `wsnd_ui` "packing takes ... off 300-1000 Hz" from more
than 5 dB to more than 2 dB (10.1 -> 3.7 dB: the loss is now worked out at the run's own 590 C gas instead of the Mufflers
tab's 343 C design, which moves it up in frequency). `wsndreal_ui`: round one's "every new stage off" set now also turns off
round three's stages; new checks (off = round two against e265cfb, the blip's rise, the idle cycle sequence, Tw passed, the
packing at the run's gas, flow noise, the Y-merge). The dB(A) tables: unchanged where the system is unchanged; they move
where the packing's conditions, the side volumes' temperature or a merge change the simulated system (as the pins above).
No solver, Rust or WebAssembly change.

