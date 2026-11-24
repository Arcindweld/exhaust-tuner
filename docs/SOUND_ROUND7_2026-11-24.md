# Sound, round seven (2026-11-24): crossovers that let the banks through, perforates as real annulus pipes, the head's exhaust flow, the listener a step aside, the converter in the sound, driving rules, a valve bypass

Branch agent116/snd7 (from windows-app at 9c1132c). Not pushed. Nobody has listened to the new files yet. Numbers marked
"estimate" or "assumed" are not measured. Every result below was measured on this branch on the shared 2-core machine;
tests ran one at a time from web/.

## In plain language

1. **X and H pipes.** The X used to feed both tailpipes from one point at one pressure, so the two tips always carried
   the same sound and a cross-plane V8's in-between ("half") notes cancelled completely at every throttle. Now each bank's
   pipe runs straight through the crossing and the two are coupled. By default the coupling carries the gas's momentum:
   at idle the X still sounds like one point (half notes about 50 dB down, as the owner's idle clip shows), at full
   throttle each tip keeps some of its own bank's half notes, about 24 dB under one bank (the brief's estimate was 24 to
   27 dB: an estimate, no two-tip measurement of an X exists). The H tube got its end corrections. You can type each
   cylinder's primary length as built (unequal lengths put the in-between notes back).
2. **Perforated cores** (glasspacks, packed cans, resonators). The space round the core is now its own pipe joined to
   the core hole by hole. The published concentric resonator test (C04) now follows its target curve within 1 dB below
   1.4 kHz and 1.4 dB to 2.7 kHz (it was 31 dB wrong at 690 Hz). The published three-pass mufflers (C05, C06) and a
   two-pass now run and put their peaks and dips at the right frequencies; their tallest peaks come out 5-9 dB short.
3. **The head's exhaust flow.** Two-valve heads with no flow-bench table now breathe out up to 0.77 of the valve seat
   area (was 0.595), fitted to 42 bench curves; the burn takes longer at high speed (about RPM^0.2). On the default V8
   power moved by under 1 %, on the RS 660 estimate (only the burn law moves it, it is a four-valve) -4 % at 7,000 and
   -8 % at 10,000 RPM.
4. **Where you listen.** Behind twin tips the default listener now stands 3 ft (0.9 m) to one side of the middle, 6 ft
   behind (dead centre is still a choice). The Cats tab's converter is now in the sound, one in each line: it takes 2-5
   dB(A) off the default V8 (measured cars: 3-10 dB). The default V8's stationary-test level is now 101.0 dB(A) (round
   six: 103.7).
5. **Driving it.** After a lift-off the fuel now stays on 0.2 to 3 s before it is cut (a rule, longer at high speed), so
   the engine burbles weakly first. A new play mode pulls through five gears with shift gaps (rule-based rates from one
   example car). The idle's simulated cycles are played in random stretches so they no longer loop every 3 s. The page
   says that tunes keeping fuel on during overrun damage catalytic converters; the tool adds no pops.
6. **Exhaust valve.** A bypass round the muffler with a butterfly (open, part open, closed with a 10 % leak). Its
   open-against-closed swing on the default V8 with the generic two-chamber muffler is only +0.7 to +2.2 dB(A), under
   the +6 to +9 dB(A) measured on two factory cars: a documented MISS (below).

7. **A fix the advice round found** (coordinator's message): a cam card typed at 0.050 in reached the wave model
   converted to seat twice (the LS3 library cam's 38 deg exhaust opening arrived as 66 deg). Fixed in `simInputs`
   (`simEvo`): the solver now gets the figure as typed with its own check lift. On the 4-Stroke tab's LS3 library cam
   (default engine, full throttle): power +2.8 % at 3,000, +0.3 % at 4,500, -1.6 % at 6,000 RPM; order 8 +2 to +6 dB. The
   Quick-tab LS3 vehicle (seat basis) is unchanged.
8. **Absolute level** (the coordinator's benchmark: stock V8s median 88 dB(A), a stock-like 5.7-6.2 L dual system about
   86, 81-94): even with a converter and a muffler on each side the model reads 102.8 dB(A), and adding a 2 L Helmholtz
   resonator 103.3. No stock-like system on this branch lands in the range, so no change to Quick's default is proposed
   beyond its label (section 4).

**Decisions for the owner.** (a) The momentum X is the default (the brief's first choice; the only one that gives the
throttle dependence); the window coupling and the old point are on the Sound tab. (b) The converter is in the sound by
default whenever the Cats tab has one (its default is a 200 cpsi high-flow); "leave it out" is one click. (c) The
plane-wave flow-noise factor is the default (reason in item 4). (d) The listener 3 ft off centre changes every two-tip
level the target search reads (target_ui numbers below). (e) Per-preset flow tables (LS1, L92/LS3, LS7, 5.7 Hemi, 427,
5.0 HO) need attaching to the cam library, which is the other agent's area; until then the 5.0 HO's early iron head
reads high (its port stops at 0.46-0.51 of the seat, the new law allows 0.77).

---

## 1. Crossovers

**Code** (web/index.html, in wsFactory). `jEnd`, `jAt`, `jH0` (an end's state on its incoming invariant, as junctionN);
`junctionM`: the momentum-carrying N-way node of the brief's section 6.2 (Winterbone, Bassett and Pearson's law with the
inflows weighted by mass, no datum switching; per-end pressures; with no flow every p_j = p0, exactly junctionN; an end at
its sound speed or a fall of the entropy flux takes the loss terms back, halved then off, counted in `J.st`; a failed solve
falls back to junctionN, counted); `jCosT` (the cos 3/4 (pi - theta) table from the ends' directions); `junctionW`: two
through joints coupled by a window (area A_w, mass length l_w, 2 x 2 Newton with the window flow implicit, mass and energy
upwinded); `jnode` dispatches by `J.kind` (the collector nets call it). `collectorNets`: an X is now either one four-way
momentum node (each bank straight on into its own line's tail, the far outlet a turn of twice the crossing angle) or the
window pair (A_w = pi/4 D (D / sin a + L_merge), l_w = 0.4 D: ASSUMED, the brief's 3.4 b) or the old point; round six's
"node, pipe, node" crossing is gone (it could never make the tips differ). The H's tube is lengthened by 0.3 d at each
end (`xo.ec`, ASSUMED) and with the momentum model its T's are momentum nodes (straight 180 deg, tube 90 deg).
`SND_Q.xmodel` ('mom' default / 'win' / 'point'), `SND_Q.xang` (20 deg per pipe, ASSUMED), `SND_Q.xlen` (now the merged
length of the window). Primary lengths as built: `SND_Q.primDL` (Sound tab, inches per cylinder in cylinder order, added to
each cylinder's primary in `exhaust.per_cyl`; needs the Headers tab's unequal-length run).

**Verification cases** (tests/junction7_ui.js, validation/junctions/verification_cases.json), all on the page's solver:

| case | result | expected |
|---|---|---|
| CP-T, CP-X, CP-41 (both laws, no flow) | 0.6666 / -0.3333; 0.5000 / -0.4999; 0.2809 / -0.7188 | 0.667 / -0.333; 0.5 / -0.5; 0.281 / -0.719 (1 %) |
| RECIP areas 1 / 1.5 / 2.2 | ratios 1.0000 / 0.9999 / 1.0000, energy 0.9998-1.0001 | 1 +- 0.5 % |
| T-PULSE (90 deg T) | 0.667 / 0.667 | 0.65 +- 0.065 / 0.64 +- 0.05 (measured) |
| WBP-STEADY, six rows | the law's K within 1 % (e.g. 30 deg equal: 1.077 / 0.270) | law values |
| ... against Idelchik | 5 of 6 within a factor 2; **15 deg equal flows 0.256 against 0.1 (2.56): documented MISS** | factor 2 (the brief: the law is flatter with angle) |
| X-MOM, M 0.2, turn 40 deg | -27.2 / -27.2 / -27.3 dB at 200 / 500 / 1,000 Hz, no fallback, 0 entropy-fall steps | -27.1 +- 2 |
| X-WIN | -48.2 / -42.2 / -36.2 / -30.2 / -24.2 / -18.3 dB at 50-1,600 Hz; common mode 0.00 dB; l_w -> 0 = the point | -48.3 ... -18.2 +- 1 |
| H-12 (12 in tube + 0.3 d each end) | T_d -13.5 / -8.0 / -3.4 / -0.7 / -0.0; T_c -1.3 / -11.1; full pass 732 Hz | +- 1 dB; 733 Hz +- 3 % |
| LEG-X, 102 mm leg difference | -30.6 / -26.1 / -22.6 / -15.3 dB | -30.7 / -26.3 / -22.8 / -15.5 +- 1 |
| CONS, 300 random states | mass and energy 7e-14 relative; 0 entropy-fall calls | 1e-9 |
| Y-SELAMET | not re-run: the Y-merge's law is unchanged. Round six's 2,000 RPM order-1.5 drop 22.6 dB is under the case's ">= 25 dB with no cylinder variation" (a MISS carried from round six) | |

**Levels at each tip** (tools/sound/snd7/xmodes.js; default V8 from the 4-Stroke tab, Headers unequal lengths, the
4-Stroke tab's 3 in line on each bank to its own tip; loudest half order 0.5-3.5 at each tip, dB re the same tip with no
crossover = "one bank"; tools/sound/snd7/results/xm1.json):

| | idle 800 RPM, 30 kPa | cruise 2,000 RPM, 50.7 kPa | full throttle 4,000 RPM |
|---|---|---|---|
| no crossover: half order re order 4 | +8.3 | +1.4 | +6.6 |
| X as one point (before) | -45.8 / -45.7 | -45.3 | -65.9 |
| X, momentum (default) | -51.4 / -48.5 | -36.9 / -35.6 | **-24.2 / -24.2** |
| brief's expectation | about the point (-50) | | 24-27 dB under (estimate) |

The H and the window X were not run through this table in the time (the window was checked by X-WIN: it stays near the
point at every throttle). Note: with the momentum X the two tips' order 4 differ by 1.6 dB at idle and 5.5 dB at cruise
(94.2 / 88.7 dB); at full throttle they agree. Not investigated: a mean-flow asymmetry the node's inflow classification
can lock into at part load is the likely cause.

## 2. Perforated elements

**Code.** `perfOf` / `perfStep` (wsFactory): the annulus as a pipe of the annulus's area between two walls (or a cavity
line shared by several cores: `c.Pa`, three-pass), every annulus cell paired with each core cell it overlaps, the holes in
proportion to the perforated overlap (`plain0`/`plain1` unperforated ends); one hole velocity per pair with
rho l_eq dU/dt = dp - rho (0.006 c + 0.53 |u_core|) U - rho U|U| / (2 Cd^2), l_eq = t + 0.75 d_h, Cd 0.61; mass, energy
and fresh share upwinded, the donor losing its axial momentum. The cells' own pressure response is taken implicitly only
when omega_h dt > 0.5 (measured: the implicit form put 1-3 dB on C04 at 10 mm; explicit is the more accurate where it is
stable). `freshState` builds them from `collector(s).perfs` / `merge.perfs`; `wsndExt` 'packed' now writes one perforate
record (`SND_Q.perf` 'line'; 'slices' keeps round six's lumped slices). Packing stays the after-the-run filter (packed TL
minus bare TL): the Darcy sink is written (`Rf` in perfOf, implicit momentum decay in the annulus) but **not switched on**
and not checked against C07 (time); the target search reads `ext.pack`, so switching would need it removed there too.
Three-pass network: tools/sound/snd7/tl3.js (three tubes, shared cavity, end chambers as stubs at junctionN nodes, mouths
lengthened by the baffle and 0.425 d (1 - 1.25 d / D_eff)); not yet wired into the Sound tab's turbo-style muffler.

**Results** (web/tests/mufval_ui.js, 5 mm cells, against validation/muffler-cases/c0[456]_tmm_target.csv):

| case | model | target (transfer matrix) | verdict |
|---|---|---|---|
| C04 long, below 1.4 kHz | worst 0.60 dB off | within 1 dB | PASS |
| C04 long, 1.4-2.7 kHz | worst -1.41 dB (2,250 Hz) | within 2 dB | PASS |
| C04 long, first trough | 0.58 dB at 700 Hz (round six 31.7 at 690) | 690 +- 20 Hz, <= 2 dB | PASS |
| C04 long peaks | 17.4 @ 1,470; 27.1 @ 1,990; 25.5 @ 2,720 | 17.6 @ 1,470; 20.4 @ 1,990; 29.0 @ 2,720 | 1 and 3 PASS; **2: 6.7 dB over, MISS** (the measured value there is 25 dB) |
| C04 short | 12.8 dB at 1.8 kHz, peaks 2,060 and 2,840 Hz | 13.0; 2,060 and 2,840 | PASS (heights 18.0 / 17.6 against 21.0 / 33.8, not asserted) |
| C06 two-pass | 16.2 dB at 330 Hz, trough 0.6 dB at 685 Hz | 15.6 +- 1.5; 685 +- 20, <= 2 | PASS |
| C06 three-pass | peak 450 Hz, troughs 370 / 835 Hz | 450-458; 380 +- 15; 835 +- 20 | PASS |
| C06 three-pass peak | **36.6 dB** | >= 40 (45.5) | **MISS** |
| C06 curve to 900 Hz | worst 5.5 dB at 380 Hz (the trough beside the peak) | (my own 3 dB check) | **MISS** |
| C05 three-pass | peak 240 Hz, troughs 310 / 610 Hz, dome 15.6 dB | 245 +- 10; 305 +- 10; 610 +- 15; 15 +- 2 | PASS |
| C05 peak | **29.6 dB** | 31-35 (34.5) | **MISS** |
| C05 curve | worst 4.0 dB at 305 Hz | (3 dB) | **MISS** |

Why the three-pass peaks are low: with the hole resistance set to 0 the C06 peak is 46.5 dB, so the network has its own
damping of about the hole resistance's size; round six's C03 stub peak was 3 dB low the same way. At 10 mm the three-pass
curves ripple (2-3 cells in the mouths and chambers): use 5 mm there. At 10 mm C04 is good to 2.3 kHz, not above.

**Glasspack before/after** (render7, 4 x 23 in can, round holes 10 %, default V8 at full throttle): 106.6 dB both,
RMS -11.7 / -11.6 dBFS: the perforate model does not change this can's overall level. The first "before" WAV was
overwritten by a mistake of mine (a band-level script took it as its output file); the pair was re-rendered with the
converter in (section 9: 104.4 dB both).

## 3. Engine breathing

**Code.** Solver (JavaScript and Rust): `e.capIn` / `e.capEx`, the valve law's seat caps (default 0.85: a spec without them
runs exactly as before) and `e.burnN` / `e.burnRef` (the burn's duration x (rpm / 4,000)^0.2; absent: fixed). The
WebAssembly was rebuilt with tools/build_wave_wasm.sh after rebuilding the base source and checking it reproduced the
embedded module byte for byte. `HEAD_LAW` (by simSpec): two-valve exhaust cap 1.10 (labelled "fitted to bench data,
n = 42 two-valve heads (A/B), median seat coefficient 0.80"), four-valve 0.85 kept, burn exponent 0.2. A Sound tab note
labels the valve law an estimate and gives the sensitivity.

**Before / after** (tools/sound/snd7/breath.js; full throttle, the sound path; results/breath.json):

| engine | RPM | power kW before / after | VE | order 4 dB | dominance D (order 4 - loudest lower) |
|---|---|---|---|---|---|
| default V8 (2-valve, no table) | 2,500 / 4,000 / 5,500 | 159.0 / 295.0 / 388.5 -> 160.6 / 295.2 / 388.1 | 0.926 -> 0.927 ... | 115.3 / 122.4 / 119.5 -> 114.9 / 122.2 / 118.4 | 5.2 / 5.1 / 5.8 -> 4.6 / 4.9 / 4.8 |
| LS3 (flow table hr11: only the burn law) | 3,000 / 4,500 / 6,000 | 209.4 / 354.0 / 383.0 -> 210.1 / 354.9 / 389.0 | | 119.6 / 126.3 / 119.7 -> 120.2 / 124.2 / 117.9 | 4.0 / -1.2 / -3.8 -> 4.5 / -3.2 / -4.4 |
| RS 660 estimate (4-valve: burn law only) | 4,000 / 7,000 / 10,000 | 28.9 / 55.1 / 79.8 -> 28.9 / 52.7 / 73.7 | | order 1: unchanged | order 3: 107.4 / 102.1 / 101.7 -> 107.4 / 102.4 / 103.4 |

Sensitivity: 10 % less exhaust area at full lift (cap 0.99) moved the default V8's power under 0.3 % and its firing order
under 0.6 dB; 10 % more is not reachable by the cap on this cam (lift 0.28 d: the curtain limits first).

The recordings: rec_ui reads recordings only (17 PASS, unchanged). The model-against-clip check is ls3sig_ui (section 8).
Not done (other agents' areas): the per-preset flow tables (cam library entries) and relabelling `CF_LD` as idealised
textbook values (the Head and valve rules card, a calculator). Data for both: validation/port-flow/heads.json and the
brief's section 5.

## 4. Listener and levels

- **Listener.** `WAM_MIC` = centre layout, 0.9 m (3 ft) off centre, 1.83 m (6 ft) behind, tips 1.2 m (47 in) apart;
  `wamMicR` now gives the far tip's gain from the true geometry and `wamMicDelay` the true path difference (0.512 m; the
  brief's table 0.52 m), used by wsndEntry, the idle sequence's join and the OpenWAM read. Sound tab: "Where you stand
  behind twin tips" (3 ft / 1.5 ft / dead centre).
- **Flow noise.** `SND_L.flowLaw` 'plane' (default): the SRL fit with the plane-wave hot-gas factor (rho/rho0)(c0/c) below
  each chamber's first cross mode 1.84 c / (pi D), (c0/c)^3 above it. Chosen because round six's Gordon comparison put the
  pressure-drop law 2-5 dB above the old fit, and the plane-wave factor alone accounts for about +4 dB at 1.6 times the cold
  sound speed, which is the brief's stated cause; the fit's U^5 law is kept (the plane-wave U^4 law needs a drag and a
  spectrum constant that were not found).
- **Converter.** `wsndCatOf` reads the Cats tab (type, cells, wall, substrate section, length, cones; none = left out);
  `wsndExt` puts it at the start of each line (inlet cone, the channels as a pipe of their open area, outlet cone; the line
  that much shorter); the channels' laminar loss is a momentum sink in the solver (`sinkOf`, `sinkStep`: dp/dx =
  28.454 mu u / w^2, the Cats tab's square-channel rule, Sutherland's viscosity). `SND_Q.cat` auto / off.
  Measured (toggle.js, default V8, the Cats tab default 200 cpsi high-flow): no load 3,750: -3.2 dB / -2.3 dB(A); 4,500:
  -0.8 / -1.0; full throttle 3,750: -4.1 / -4.6; 4,500: -2.4 / -3.4. **Partly in the measured 3-10 dB** (those cars had
  factory converters, against a de-cat pipe); at the higher no-load speed it falls short.
- **Stationary test, default V8**: **101.0 dB(A)** (legalnoise_ui; round six 103.7). Still above the published 80-95.
- **The ladder** (tools/sound/snd7/stock.js; 4-Stroke default V8, all cylinders, each bank to its own tip; 3,750 RPM no load
  unless said; the panel's own 0.5 m / 45 deg level; results/stock.json):

  | system | dB(A) at the test point | order 4 at 1 m |
  |---|---|---|
  | open collectors, no load | 112.9 | 101.1 |
  | open collectors, full throttle | 119.7 | 110.5 |
  | 3 in line, no converter | 116.7 | 107.4 |
  | 3 in line + converter | 114.0 | 99.2 |
  | + generic two-chamber muffler (179 x 330 mm), no converter | 104.4 | 90.6 |
  | + converter + that muffler | 102.8 | 89.4 |
  | + converter + muffler + a 2 L Helmholtz resonator | 103.3 | 87.3 |
  | stock-like target (validation/absolute-levels, estimate) | 81-94, about 86 | |

  So the model's no-load open pipe is 6.8 dB under its full-throttle level (the brief estimates 10-14 dB): the source at no
  load is relatively strong. The generic two-chamber muffler takes 12.3 dB(A) and the converter 1.6-2.7 dB(A); a
  production system removes about 28. The Quick build's muffler (two chambers 179 x 141 mm, 60 mm hole) has a 1-D TL of
  only 9.1 dB at 250 Hz (order 4 at 3,750 RPM; tl.js: 2.5 / 5.8 / 7.9 / 9.1 / 8.5 / 2.7 / 21.3 dB at 62.5 / 125 / 187.5 /
  250 / 375 / 500 / 1,000 Hz): a 7 in x 11 in can is small for a 6 L V8. **Proposal (Quick is the other agent's area):**
  label the Quick default "a small generic muffler: louder than a stock system", and offer a stock-like preset with two
  real mufflers per side once the model has one that lands in range; the 16 dB gap is mostly the source at no load and
  the small muffler, not the converter.
- **Panel caption** (`legal-release`): the figure is the steady hold; the test's reading is the maximum over the hold and
  the throttle snapping shut (0 to +12 dB(A) on ordinary cars), not modelled; stock V8s median 88 dB(A).

## 5. Driving it

- Fuel-cut delay (`sndDfcoDelay`, RULE-BASED): 0.2 s at 1,500 RPM and under, linear to 3 s at 6,500 and over (Haltech
  200-500 ms low / 2,500-3,000 ms high; HP Academy 1 s); in sndBlip3 the engine keeps firing at the closed throttle's
  manifold pressure until it ends (the fired runs at that pressure are blended, as the blip already does); SND_B.dfco 0
  turns it off.
- Idle: `sndSeqSynth` plays the simulated cycles in stretches of 4 to n/2 cycles from random starts, each joined over a
  quarter cycle (SND_SEQ.shuffle false: the old loop). Not measured against a listener; no simulation added.
- Gear pull: play mode "Pulling through the gears" (`sndGearsPlan`, `SND_GEARS`): 2,800 / 1,350 / 760 / 470 / 230 RPM/s
  for gears 1-5, ratios 3.636 / 2.375 / 1.761 / 1.346 / 0.971, 0.30 s shift gaps at -12 dB (RULE-BASED, the brief's example
  car); full-throttle runs. 2,000-6,000 RPM takes 16.8 s.
- Caption on the How select: the delay is a rule; overrun-fuel tunes damage converters; no pops are added.
- **Not done:** warm-up pitch drift.

## 6. Valve / bypass

`valveOf`, `junctionV` (wsFactory): a butterfly at a pipe joint, one mass flow and a total-pressure loss K 1/2 rho u|u|;
K = 0.19 (1 - sin theta)^-3.02 to 50 deg (held beyond), closed (1 / (0.65 x 0.10) - 1)^2 = 207 (10 % leak). `buildLine`
splits a line at a valve segment. `wsndExt`: with `SND_Q.valve` set, a muffler built of pipes alone becomes one of two
parallel paths; the other is a straight pipe (the muffler's length + 0.3 m, ASSUMED) with the valve in its middle. Sound
tab select with the measured swings, the whistle near c / (2D) as a caption, and the California note.
Checks (tests/drive7_ui.js): K/K0 1 / 1.78 / 3.54 / 8.11 / 22.4 / 80.4; steady loss through the joint 0.188 / 0.669 /
4.255 against K 0.190 / 0.673 / 4.255; a pulse at no flow passes as through a plain joint (0.9998).
**Swing, default V8 with the generic two-chamber muffler (179 x 330 mm, 3 in baffle holes), full throttle: open - closed
+0.7 dB(A) at 2,500 and +2.2 dB(A) at 4,500 RPM: MISS against +6 to +9 dB(A).** This generic muffler takes little out
at low frequency (its baffle holes are the full pipe bore), so bypassing it gains little; the measured cars' closed paths
were real mufflers. A muffler with a perforate or side branches cannot take the bypass yet (a note says so).

## 6b. The coordinator's other notes

- 0.053 in check lift for Harley cards: `CAM_CHECK_053` 1.3462 mm and `camAt '053'` in simSpec (and simCheck); the
  4-Stroke tab's basis select needs the option (the advice round's area).
- The engine-simulator export uses `CAM_CHECK_SEAT` 0.1524 mm (0.006 in) on the seat basis where library cams carry
  their own seat check lift (LS3 0.004 in): not changed (export code), reported.
- targetpolicy_ui is on windows-app only (a8cb511); not on this branch: run it after the merge.

## 7. Not done (item 7 and the rest)

The tip exit term and baffle-hole loss, weak-cylinder control, the firing-order dominance readout, the turbine error band,
the bike wind floor and small-speaker preview; warm-up drift; packing as the solver's sink by default; the three-pass network
in the Sound tab; the H and window rows of the crossover table; base-against-branch numbers for target_ui (section 8).

## 8. Tests

One at a time from web/ (some alongside my own measurement runs on the 2-core machine, so times are high).

| test | result | time |
|---|---|---|
| junction7_ui (new) | 35 PASS, 1 documented MISS (WBP 15 deg against Idelchik) | 29 s |
| drive7_ui (new) | 12 PASS | 4 s |
| camevo7_ui (new) | 4 PASS | 2 s |
| cam_ui | 29 PASS (its "LS3: GM events at 0.050 in" FAILED before the EVO fix) | 8 s |
| mufval_ui | 18 PASS, 7 documented MISS (C02 600 Hz as before; C04 peak 2; C05 and C06 peak heights and the troughs beside them) | 604 s |
| intakesnd_ui | 22 PASS | 21 s |
| idle6_ui | 3 PASS, 1 documented MISS (round six's alternation) | 178 s |
| legalnoise_ui | 20 PASS (default build 101.0 dB(A), was 103.7) | 40 s |
| endrad_ui | 45 PASS | 15 s |
| wavegas_ui | 136 PASS | 40 s |
| specparity_ui | 44 PASS (first run 1 FAIL: the new JavaScript-only paths were not on the allow-list; added, jsOnly refuses valves) | 291 s |
| wave_wasm | 50 PASS (the rebuilt WebAssembly) | 445 s |
| wsnd_ui | 26 PASS | 216 s |
| wsndxo_ui | 7 PASS | 211 s |
| ls3sig_ui | 16 PASS (first run 2 FAIL: the X half-order expectation, changed, below) | 203 s |
| rec_ui | 17 PASS | 21 s |
| hearstep_ui | 8 PASS | 25 s |
| consistency_ui | 70 PASS | 8 s |
| jobs_ui | 59 PASS | 20 s |
| irregular_ui | 24 PASS | 794 s |
| target_ui | 53 PASS, 1 FAIL ("while it runs, the best so far is shown": the same FAIL on the base commit 9c1132c, 339 s: the "nx is not defined" defect fixed on windows-app in a8cb511) | 531 s |
| sqm_unit | 39 of 40, R3 the known failure (the same on the base) | 10 s |
| ui_ui | 312 PASS, all passed | 623 s |

**Changed expectations.**
- ls3sig_ui, "long tubes + X: no half orders behind the X": before `half < -40` dB (re the loudest order); after
  `-40 < half < -15`. Source: docs/RESEARCH_JUNCTION_MODELS_2026-11-24.md section 3.2 (momentum: 24-27 dB under one bank at
  full throttle, an estimate) and the coordinator's item 1. Measured now -28 dB (3,000) and -22 dB (5,600).
- mufval_ui gained sections 5 and 6 (new expectations from the perforate brief's section 5.5); no old one changed.
- legalnoise_ui: only its INFO text (the converter is now in the sound). No tolerance was loosened.

**target_ui against the base commit** (the target search reads the two-tip levels, so its numbers move; the target
block was not edited): small-space scores cur/none 2.71, cur/x 2.91, cur/none 4.36 -> cur/x 2.69, cur/none 4.40, cur/x
5.91; re-rank 1.93 / 2.29 / 4.43 -> 2.59 / 3.44 / 5.81; the design now 4.29 -> 5.94 steps; the default design's idle
loudness 84.5 -> 89.0 phon, cruise 92.9 -> 91.8, dominance +9.0 over order 3 -> +4.2 over order 3.5. **The round trip
(a design played and read back as the target) now finds it #2 at 5.51 steps instead of #1 at 0.32**: still a PASS by the
test, but plainly worse; the played sound (listener 3 ft aside, the plane-wave flow noise, the converter) and what the
search scores no longer match as closely. The target block's owner should look (its scoring may need the same listener).

## 9. Listening files

/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/snd7_ab/ (tools/sound/snd7/render7.js; each
pair shares one gain, levels.txt written from the samples written).

| pair (5 s full-throttle pulls, 6 ft behind) | model level at the listener | RMS dBFS (shared gain) |
|---|---|---|
| v8_glasspack_perf_slices / _perf_line (4 x 23 in can, converter in) | 104.4 / 104.4 dB | -14.0 / -14.1 |
| v8_valve_bypass_valve_closed / _open | 110.0 / 110.4 dB | -13.0 / -12.6 |
| v8_converter_cat_off / _cat_auto | 111.9 / 110.9 dB | -12.0 / -13.0 |
| ls3_xpipe7_point / _mom (heard 3 ft off centre) | 98.1 / 96.3 dB | -10.6 / -12.4 |

## 10. Files

web/index.html (solver: jEnd, jAt, jH0, junctionM, jCosT, junctionW, jnode, perfOf, perfStep, sinkOf, sinkStep, valveOf,
junctionV, buildLine's valve split, capIn/capEx, burnN; collectorNets' X and H; sound: SND_Q xmodel/xang/primDL/perf/cat/
valve/vth, HEAD_LAW, wsndExt perfs/sinks/bypass, wsndCatOf, WAM_MIC and wamMicR/wamMicDelay, the plane flow law,
sndDfcoDelay, SND_GEARS/sndGearsPlan, the gears play mode, sndSeqSynth's stretches, Sound tab controls, window.__snd7),
rust/et_wave/src/lib.rs and the embedded WebAssembly; web/tests/junction7_ui.js, drive7_ui.js (new); mufval_ui.js (C04-C06),
ls3sig_ui.js (one expectation), legalnoise_ui.js (a note's text); tools/sound/snd6/tl.js (perfs, o.dx);
tools/sound/snd7/ (xmodes, perf_cases, tl3, breath, toggle, cat, render7, results/).
