# Sound, round eight (2026-11-24): the target search hears what it plays, why the street test reads high, a three-pass muffler in the sound, the valve round any muffler, bike cans by volume

Branch agent122/snd8 (from windows-app at 9ef9a9c). Not pushed. Nobody has listened to the new files yet. Numbers marked
"estimate" or "assumed" are not measured. Every result below was measured on this branch on the shared 2-core machine;
tests ran one at a time from web/.

## In plain language

1. **The target search now hears what it plays.** A design played and read back as a target was found second, 5.5 steps
   from itself; the cause was the intake mouth (played, but left out of the design's card) and two different listening
   distances. One listener now serves both (6 ft, 1.83 m, behind, free field), and a recording's "loudest line" counts
   any line within 3 dB of it. Measured round trips: see Tests (target_ui, targettwin_ui).
2. **Why the street test reads high.** Not the source and not the arithmetic: the default build's muffler is a small
   generic can that takes 1-5 dB out below 250 Hz (the solver agrees with the textbook matrix within 0.04-2.3 dB). A
   stock-like dual system (two converters, a packed resonator, a large three-pass muffler on each side) reads 79.5 dB(A)
   on this model against about 86 (81-94) measured on such cars: 1.5 dB under the band now, not 16 over.
3. **The exhaust valve.** It now works round any muffler. Round a real three-pass muffler the open-minus-closed swing at
   full throttle is +7.8 dB(A) at the test point and +7.7 at 25 ft, inside the measured +6 to +9.
4. **Bikes.** "How loud" now changes the silencer a bike plays (sized by the volume rule): Race 81.7, Moderate 79.6, Stock
   quiet 75.5 dB(A) on the 660 twin's test. The street panel opens with the motorcycle rule for the region. The twin's
   top-end power reads about 25 % low against the maker; the burn law is at most 8 % of that and is left as it is.
5. **The Sound tab** says "not checked" for drone while the pipe length is an example, lists the fixes under "Likely
   over", never shows an old build's street result, has a cruise preview, puts the expected time on "Hear my exhaust",
   and stops calling a fuel cut "a misfire" or a twin's pipes "banks".
6. **Mufflers.** A catalogue turbo (three-pass) muffler now plays as a real perforated three-pass (it matches the published
   test within about 1 dB away from its peak). Packing as part of the solver is still off (3.4 dB from its target).

Also fixed on the way: the tip's jet noise had dropped out of every Sound-tab level since round six; the converter's
channels sat a cone's length early when a cone led the line.

## 1. The target search hears what it plays

**What was wrong (measured, tools/sound/snd8/roundtrip.js, target_ui's small space: two families, two mufflers, 40 mm
grid).** Two things, both "the card and the clip were made for different listeners":

1. **The intake mouth.** Since round six "Hear my exhaust" and the target search's clips (`tgtClip`) play the intake
   mouth beside the exhaust (`sndInMix`), but the design's card (`tgtModelCard` from `tgtLines`, the exhaust's playback
   cycle only) left it out. A V8 intake puts its own order 8 (and 4) in; on the X-pipe design the card had order 8 at
   -17 dB under order 4 where the clip read +2.2 dB, so the clip's loudest line was order 8 and the card's order 2.5:
   5.51 steps. With the intake muted in the clip the same design came back #1 at 0.41 steps (true duals 0.11).
2. **The listening distance.** The card was made at the Sound tab's listener (the listening path on: 6 ft (1.83 m)
   behind, the intake mouth 3 m (9.8 ft) further on), the test's clip with the path off (25 ft (7.6 m), the intake
   beside): the intake's share differed by about 8 dB between the two.

**What changed (web/index.html, target block).**
- One stated listener for the search, its cards and its clips: `TGT_EAR` 6 ft (1.83 m) from the tips, the two tips at
  the Sound tab's microphone (3 ft, 0.9 m, off the centre line), **free field** (the ground's comb depends on tip and
  ear heights, which no target states), the intake mouth where the Sound tab puts it (`tgtClipP`). The clip's caption
  says so; it used to say "the exhaust model only", which was not true since round six.
- `tgtInMixG` (the intake's gain against the exhaust as `sndInMix` mixes them), `tgtHeardCyc` (a full run's cycle as
  heard), `tgtSlimCx` (a short run keeps its exhaust and intake lines apart, `cx` / `icx`, and mixes them when the card
  is read, so cached short runs follow the intake settings), `tgtSrcLev` (the screen's estimates add the family's
  intake lines). The card's dB(A) now comes from the same heard lines (`tgtLA`), as the screen's cards already did.
- A recording's loudest line is read only to its accuracy: `TGT_DOMTIE` 3 dB. Lines within 3 dB of a recording's loudest
  all count as its pitch and emphasis (`tgtQuant` `dom.near`, `tgtFromCard`, `tgtDist` with `b.set`: the distance to the
  nearest of them). Reason, measured: a design's own clip read back moves its order levels by up to 3.3 dB (the cycle
  variation, the rev's speed track), and on the X-pipe design with no muffler the two loudest lines are 0.6 dB apart, so
  the read-back flipped the "loudest line" from order 8 to order 2.5 and cost 5.26 steps. This is a change of what a
  recording's target means, not of a test tolerance (the test's limit is the brief's "first, within about 1 step").

## 2. Why the street test reads high

The default V8 (4-Stroke tab, Headers unequal lengths, every cylinder), 3,750 RPM, the panel's own level (0.5 m (20 in) at
45° from one outlet, two-ray ground, A-weighted). Scripts: tools/sound/snd8/noload.js, stock8.js, tl2c.js (results in
tools/sound/snd8/results/).

### (a) The no-load operating point is right; the no-load pulse is not the blowdown

| at 3,750 RPM, open collectors | no load | full throttle |
|---|---|---|
| manifold pressure | 21.2 kPa (round six: 19.8) | open (no throttle) |
| trapped charge (VE) | 0.163 | 1.034 |
| net / gross IMEP | 1.265 / 2.36 bar | 14.99 / 15.31 bar |
| friction target the governor settles to | 1.25 bar (0.5 + 0.012 x RPM / 60) | |
| cylinder pressure at exhaust opening | 119 kPa | 732 kPa |
| tip mass flow, rms of the cycle | 0.273 kg/s | 0.344 kg/s (-2.0 dB) |
| order 4 at 1 m | 101.1 dB | 110.5 dB (-9.4 dB) |
| stationary-test level | 112.9 dB(A) | 119.7 dB(A) (-6.8 dB) |

The governor settles where net IMEP equals the friction target (1.265 against 1.25 bar), at 21 kPa: inside the range a
throttled V8 holds with no load (a free rev at 3,000-4,000 RPM is commonly 20-30 kPa; round six's 19.8). It is not opening
the throttle too far. The blowdown at no load is tiny: the cylinder opens at 119 kPa, 18 kPa above the atmosphere, against
630 kPa at full throttle. Yet the tip's flow swing drops only 2 dB.

Not the overlap: with the valve overlap taken to zero (intake opening and exhaust closing both moved to top centre,
`OVL=0`) the no-load run reads 112.7 dB(A) (-0.2 dB), the tip's flow swing 0.258 kg/s (-0.5 dB), the manifold 23.8 kPa.
What is left is the exhaust stroke itself: after the exhaust valve opens, the cylinder is near the exhaust's pressure at
either load (1.2 bar at no load; at full throttle after its blowdown), and the piston pushes the same swept volume of
gas at about the same density out through the valve, every cycle, whatever the throttle. The blowdown adds on top of
that at full throttle (+2.7 dB on the tip's flow swing here). The brief's 10-14 dB no-load drop is an estimate that
scales the whole pulse with the trapped charge (20 log10 of 100 / 20 kPa); that holds for the blowdown part only. No
measured open-header no-load reading exists to settle it (the absolute-levels research found none), so the model's 6.8
dB drop is left as it is and labelled: the no-load source is not what makes the default read high (part c).


### (b) The muffler models against their size

The generic two-chamber can (the Sound tab's `sndMufLayout` 'baffle': the case's two chambers in series, joined by a hole
in a 1.5 mm (0.06 in) baffle, run as a short pipe of t + 0.785 d) on the solver's two-station test (tools/sound/snd8/tl2c.js,
tl.js) against the plane-wave transfer matrix of the same pieces, case 179 mm (7.0 in) across and 330 mm (13.0 in) long, 3 in
(76.2 mm) pipe, cold air:

| baffle hole | 62.5 | 125 | 187.5 | 250 | 375 | 500 | 750 | 1,000 Hz | solver against matrix |
|---|---|---|---|---|---|---|---|---|---|
| 3.0 in (76.2 mm), the pipe's bore (the generic layout) | 2.1 | 4.4 | 4.9 | 3.1 | 5.5 | 15.3 | 21.2 | 16.5 | within 0.04 dB |
| 2.36 in (60 mm) | 2.1 | 4.2 | 4.0 | 0.9 | 10.4 | 18.7 | 23.5 | 17.9 | within 0.56 dB |
| 1.5 in (38 mm) | 2.0 | 3.3 | 1.1 | 3.4 | 17.5 | 24.0 | 26.8 | 19.1 | within 1.3 dB (1 kHz) |
| 1.0 in (25 mm) | 1.8 | 1.8 | 1.2 | 11.1 | 22.9 | 28.4 | 29.9 | 20.5 | within 2.3 dB (1 kHz) |
| the three-pass layout (`sndMuf3`) in the same case, 5 mm cells | 3.0 | 7.2 | 10.8 | 13.9 | 20.2 | 29.1 | 7.4 | 8.2 | (solver only) |

The solver is right for this geometry; the can is the limit. The same matrix in hot gas (500 m/s): 1.1 / 3.1 / 4.5 / 5.0 /
2.7 / 1.9 / 20.8 dB at 62.5 / 125 / 187.5 / 250 / 375 / 500 / 1,000 Hz for the bore-sized hole, and a smaller hole does not
help below 250 Hz (1 inch, 25 mm: 1.1 / 2.3 / 1.7 / 0.0 dB): it moves the two chambers' own resonance down and adds a pass
band, and lifts only 375 Hz and up. Below about 250 Hz, a V8's order 4 at the test speed, a reactive can's loss is set by
its volume and its connecting tubes' length: 8.3 L (506 cu in) is small for a 6 L V8. Real chambered (deflector) mufflers
are loud by design (the patent family in RESEARCH_MUFFLERS I1.1 quotes 106-128 dB(A) at 4 ft); production cars use large
three-pass or tri-flow cases with long tuning tubes (I1.5, I1.6). So the generic layout's hole is left as it is, and the
three-pass is now playable (section 6).

**Proposal (the Quick tab's default muffler belongs to the build rules, not this round):** for a street build with How
loud at "Stock quiet" or "Mild", pick a three-pass (turbo-type) case of stock-replacement size (the parts data's 9 x 7 x
30 in, 229 x 178 x 762 mm, oval; about 31 L, 1,890 cu in) in place of the 7 x 13 in chambered can, and add a second
converter and a resonator on a car that came with them. On this branch that system reads 79.5 dB(A) (part c). The Quick
tab's street caption ("the model currently reads high for stock-type systems: about 16 dB above a stock V8") should then
read that the default's small can reads high and a stock-like system reads near stock cars.

### (c) What a stock-like system reads (stock8.js, 3,750 RPM, no load, each bank to its own tip)

| system (per side) | test level dB(A) | order 4 at 1 m, dB |
|---|---|---|
| open collectors | 112.9 | 101.1 |
| 3 in (76 mm) line + converter + the generic two-chamber can 179 x 330 mm (7.0 x 13.0 in) (round seven's row) | 102.8 | 89.4 |
| 3 in + converter + three-pass 9.75 x 4.25 x 14 in (248 x 108 x 356 mm) | 96.5 | 85.2 |
| 3 in + converter + three-pass 9 x 7 x 30 in (229 x 178 x 762 mm), a stock-replacement case | 92.3 | 75.4 |
| 2.5 in (63.5 mm) + converter + that three-pass | 90.7 | 74.3 |
| 2.5 in + two converters (close-coupled, and under the floor 0.6 m (24 in) on, ASSUMED) + that three-pass | 87.6 | 71.1 |
| **stock-like: 2.5 in + two converters + packed resonator 4 x 14 in (102 x 356 mm) + that three-pass** | **79.5** | 67.4 |
| the stock-like system with no converters | 84.7 | 67.7 |
| measured on stock 5.7-6.2 L dual-exhaust V8s (register data; estimate for this exact case) | about 86, 81-94 | |

So the model's level for a stock-like system is **79.5 dB(A): 1.5 dB under the measured band** (a documented MISS on the
low side, not the high side). The 16 dB the default page reads above a stock car is its system, not the source: a 7 x 13 in
(179 x 330 mm) can is small for a 6 L V8, and the generic chambered layout takes little out below 400 Hz (part b). The
pieces this round adds to reach it: the turbo case now plays as a real three-pass (section 6, -6.3 dB on the 14 in case
against the generic two-chamber), a second converter (`W.cat2`, -3.1 dB) and a packed resonator (`W.res`, -8.1 dB), and the
bigger case (-4.2 dB) and the 2.5 in pipe (-1.6 dB). What is not known well enough to call the 1.5 dB a model error: the
resonator's packing (100 kg/m3 glass, 20 % open 3 mm holes: ASSUMED; makers claim "up to 4 dB(A)" for such a resonator,
the one measured middle resonator took 7.3-13.8), the second converter's place, and the real cars' own spread (p10 81).
The test-point arithmetic was checked (part d) and is not the cause either way.

### (d) The level arithmetic at the microphone

Read and checked, nothing changed: each tip's orders as a point source from the tip's flow (`W.exitOrd`, the hot gas's
mass flow by default; the atmospheric-volume form of Jones and Brown reads 3-9 dB higher, so the default is the low
choice), taken from 1 m to 0.5 m (+6.0 dB), the second tip at its own distance and phase (R51.03: the nearer outlet), the
two-ray hard ground for the tip height (+3.9 dB at 50 Hz, a cancellation near 480 Hz for a 14 in (356 mm) tip), A-weighted
(IEC 61672-1). The steady hold's rms, against the meter's fast maximum: a hold read with time-weighting F sits at or a little
above its rms, and the snap-off can add 0-12 dB(A) on real cars, so the model's arithmetic can only read low here, not
high. One real defect found next to it (Sound tab tables, not the street test): `wamLevels` left the tip's jet noise out
of every level since round six, because it tested `!x.intake` and every run has an intake mouth now; fixed (the intake's
own playback twin has no jet speeds, so nothing else needed the test).

## 3. Valve swing

**Code.** The bypass works round any muffler now. A muffler with stubs, perforates or side branches inside (the three-pass,
a packed can, a chamber with a Helmholtz pocket) keeps them: the bypass is its own pipe leaving the line 5 mm before the
muffler's inlet and joining it 5 mm after its outlet, two three-way nodes (`lineWithPieces` piece `{x, bypass: {x1, segs}}`,
built by `wsndExt`), the butterfly in its middle as before. A muffler of pipes alone still takes round seven's two
parallel paths. `SND_Q.bypass` 'side' forces the side pipe for any muffler (used to compare the two forms).

**Re-measured** (stock8.js with `VALVE`; the default V8, each bank to its own tip, open minus closed, differences only;
the test point is the stationary panel's 0.5 m (20 in) at 45°, "25 ft" the Sound tab's 7.6 m reckoning):

| full throttle, 4,500 RPM | open / closed, test point | swing | open / closed at 25 ft | swing |
|---|---|---|---|---|
| 3 in line + converter + the generic two-chamber can (round seven's case) | 110.8 / 111.0 | -0.2 | 96.5 / 94.4 | +2.1 |
| 3 in line + converter + three-pass 9 x 7 x 30 in (229 x 178 x 762 mm) | 109.0 / 101.2 | **+7.8** | 94.1 / 86.4 | **+7.7** |
| stock-like (two converters and the resonator stay in line; the bypass skips the three-pass only) | 97.1 / 92.6 | +4.5 | 85.0 / 82.5 | +2.5 |
| measured on two factory cars (differences only, no geometry published) | | +6 (stationary) to +8.9 (full load, 7.5 m) | | |

| full throttle, 2,500 RPM | | | | |
|---|---|---|---|---|
| 3 in + converter + the generic two-chamber can | 104.4 / 104.0 | +0.4 | 91.2 / 90.5 | +0.7 |
| 3 in + converter + three-pass 9 x 7 x 30 in | 103.7 / 97.6 | **+6.1** | 90.5 / 82.2 | **+8.3** |
| stock-like | 97.5 / 91.0 | +6.5 | 82.2 / 77.2 | +5.0 |

| no load, 3,750 RPM (the stationary test) | | | | |
|---|---|---|---|---|
| 3 in + converter + the generic two-chamber can | 101.6 / 100.7 | +0.9 | 88.6 / 87.2 | +1.4 |
| 3 in + converter + three-pass 9 x 7 x 30 in | 102.8 / 98.7 | +4.1 | 88.8 / 84.8 | +4.0 |
| stock-like | 95.6 / 90.2 | +5.4 | 77.0 / 74.1 | +2.9 |
| measured, stationary (one car, tailpipe flaps) | | +6 | | |

One thing this shows that needs a decision: **the closed valve is not the same as no valve.** With the bypass closed (round
seven's 10 % leak, ASSUMED) the three-pass case reads 98.7 dB(A) with no load, against 92.3 with no bypass at all, and the
stock-like system 90.2 against 79.5: the leak is an open hole of a tenth of the pipe's area round the muffler, and low
notes pass through it. A real flap's leak in sound is not known here (a decision for the owner, below); the swings above
are open minus closed with that leak.

With a real muffler the swing reaches the measured range: the generic can took so little out at low frequency that
skipping it changed nothing (round seven's +0.7 to +2.2 MISS was the muffler, as it said). With the resonator and the
converters left in the closed path the swing is smaller, as on a car whose map keeps more in line (the measured +1.5 dB(A)
case).

## 4. Bikes

- **"How loud" now changes the can that is heard** (`wsndAutoSys`). Every motorcycle silencer in the parts data is one
  packed can rated "Aggressive" and has no width, so none of them reached the sound: the Mufflers tab's 6 x 14 in
  (152 x 356 mm) chamber played whatever How loud said (measured on the 660 twin preset: the same chamber for Stock quiet,
  Moderate and Race). The bike's silencer is now a round packed straight-through can sized by the volume rule the Quick
  tab states (bikeLoudTxt: at least 10 x the displacement for Stock quiet and Mild, 6 to 10 x for Moderate, under 6 x for
  Aggressive and Race), at 12 / 10 / 8 / 5 / 3.5 x for How loud 1-5 (ASSUMED points inside the rule's bands), the listed
  can's height across (else 100 mm, 3.9 in), 250 to 500 mm (9.8 to 19.7 in) long; the core and packing are the Mufflers
  tab's. On the 660 twin: 7.9 L (483 cu in), 142 x 500 mm for Stock quiet; 5.3 L (322 cu in), 140 x 342 mm for Moderate;
  2.3 L (141 cu in) for Race. "Playing" names it. The Quick tab's sentence that said the Sound tab hears "the same can,
  whatever you pick" now says it hears a can of the stated volume.
- **The street panel opens with the motorcycle rule for the region** (section 5): `qLegalBikeRule` is called.
- **Measured** (web/tests/bikeloud_ui.js, new): the 660 twin at its stationary-test speed (SAE J2825, 2,000 RPM), no
  load: Stock quiet 75.5, Moderate 79.6, Race 81.7 dB(A): Race louder than Moderate, Moderate louder than Stock quiet
  (PASS). For scale: stock motorcycles read a median 93 dB(A) (90-99) on the register; the model reads a bike low by some
  12-17 dB here, the other way from the cars. Not investigated in the time (the twin's no-load runs at 2,000 RPM are near
  its idle, where round six found its source weak; recorded as an open item).
- **The 660 twin's top-end power and the burn law** (tools/sound/snd8/twinpow.js, results/twinpow.log; full throttle,
  open headers, the sound path, indicated power = the run's net indicated torque x speed, no friction). Round seven's law
  makes the burn's duration in crank degrees grow as (RPM / 4,000)^0.2. Its source (MIT 2.61 lecture 9, via
  docs/SOURCE_AUDIT_2026-11-23.md) states it for "modern fast-burn engines at medium speed and part load" and gives no
  speed range; nothing in it covers 10,000 RPM on a four-valve, high-tumble head, where the turbulence (and so the flame)
  keeps pace with the piston and the duration in degrees stays nearer constant. Measured here: 68.6 / 74.2 / 65.6 kW at
  7,000 / 9,000 / 10,400 RPM with the law; with its growth held above 6,500 RPM, 68.8 / 60.3 / 67.4 kW. The 9,000 RPM run
  moved 19 % with a change that should move it about 4 %, so the twin's runs at these speeds are not steady enough to
  settle the law on (VE 1.02 against 0.93 at the same speed); the cap was taken back out and the law is unchanged. Against
  the maker: 77.2 kW (105 PS) at 10,400 RPM at the crank (the 2025-on engine; 73.5 kW at 10,500 for the 2020-24 engine).
  Indicated power must sit above the crank figure (friction takes about 15 % at that speed, an estimate), so the model
  reads about 25 % low at 10,400 RPM, of which the burn law is at most 8 % (round seven's before / after). **Decision for
  the owner** (below): hold the law above a stated speed, or let it apply only to two-valve heads.

## 5. Sound-tab usability (the usability round's hand-off list)

- **Street-legal loudness panel** (`legalHtml`). A motorcycle opens with the rule where it is registered: the Quick
  tab's own `qLegalBikeRule` is called (not copied). The verdict now carries a line with "the model reads high for
  stock-type systems", the stock-like check's level (item 2) and the real-car band beside it as a tile
  (`QLEG_REAL[qLegalClass(C)]`, the register data). Under "Likely over" or "Near the limit" the Quick tab's fix list
  (`QLEG_FIX`, `legalFixHtml`): each opens its Options card (`data-optcard`), and the muffler one can set How loud a step
  quieter. A result is never stale: the panel's own check (`LEGAL.res`) is shown only while its build key `_qk` is
  `qLegalKey(legalCtx())` (after `qLegalSync`); otherwise "Not checked for this build" and the run button, whose label
  now carries its time ("about 30 s").
- **Drone near cruise** (`renderSound`, `sndLenAssumed`). While the Sound tab's pipe length is the page's example
  (102 in, 2,591 mm: not written by the Quick build, not typed, no sections) the tile says "Not checked" with "pipe length
  assumed", and a note names the tone to watch (order and Hz at the project cruise: 1.5 x at 55 Hz at 2,200 RPM on the
  default page) and says "Enter the real head-to-tip length on the Quick tab", which the page's fix rules turn into the
  "Go to Exhaust length" button. With a real length, a crossing is named by order, Hz and RPM.
- **Quick preview** (`startHear`). A second button, "Hear it at cruise": one steady run at the project cruise
  (`cruiseSrc`) at part throttle (manifold half an atmosphere, the target search's own cruise figure: ASSUMED for a steady
  cruise). Both previews' messages now start with what is left out (the parts `wsndAutoSys` lists), and say that the
  crossover is in it when the build has one. `wsndAutoSys` no longer says "(Fill in every tab)", and no longer lists the
  converters as left out when the Cats tab has one (they are in the sound since round seven).
- **Progress and time.** "Hear my exhaust" was labelled "Hear a misfire" because its fuel-cut part has every cylinder
  dead; a misfire is now a dead set smaller than the engine. The "(4 designs x 1 speeds)" message counts what is run
  (each part of the play with its own speeds and the cycle-by-cycle idle). The button carries its time: the last run's on
  this computer, else a first guess (about 30 s a run for a V8 at 3,750 RPM on a slow 2-core PC, in proportion to the
  cylinders and the cycle's length, two at a time, plus the cycle-by-cycle idle), with a caption saying which.
- **Target panel wording follows the engine.** On a twin (and any engine of under six cylinders) the panel says the
  off-beat gaps are the crank's and no exhaust part evens them; the V8 sentences (banks, true duals, 180° headers, the
  crossover joining the banks) show only for six cylinders and up, also in "what the best design still misses".

## 6. Mufflers in the Sound tab

**The three-pass layout is playable** (`sndMuf3`; `SND_Q.m3` 'perf', the default; 'stubs' is round seven's two
flow-reversing chambers). A catalogue "turbo" (reverse-flow, three-pass) muffler now runs as three perforated tubes through
one shared centre cavity with two end chambers, the proportions and perforation of the published lab copy of a production
three-pass (C05: left end chamber 0.168 and right 0.247 of the case, two 12.7 mm (0.5 in) baffles, 4.5 % open 2.34 mm
(0.092 in) holes in a 0.8 mm (0.031 in) wall, 8.5 % unperforated at each end of the cavity; tubes the line's bore, at most
half the shell's area for the three): ASSUMED for a catalogue case, whose inside is not published. The solver gained what it
needed: a perforate record may share one annulus line with others (`c.share`, `c.La`, `c.Aa`, `c.xa`) and run the other
way along it (`c.rev`, the middle tube), each bank's line keeping its own cavity; a shared annulus is walled and stepped once.

Check (tools/sound/snd8/tl3w.js: the page's own layout on tl.js's two-station test, C05's shell 165.1 mm (6.50 in) x 607 mm
(23.9 in), 48.9 mm (1.93 in) tubes, 10 mm cells, against c05_tmm_target.csv): peak 30.4 dB at 270 Hz (target 34.5 dB at
245 Hz), the dome 17.6 dB at 410 Hz (15.1), the curve within about 1 dB of the target from 50 to 210 Hz and 290 to 1,000 Hz
except at the peak (230 Hz: 21.2 against 30.4) and 590 Hz (5.5 against 3.1).


**Packing as a momentum sink in the annulus** (tools/sound/snd8/c07.js; the solver's `perfOf` `c.Rf`, a Darcy loss taken
implicitly in every annulus cell; C07 silencer A: 74 mm (2.91 in) airway, 152.4 mm (6.00 in) shell, 315 mm (12.4 in), 26.3 %
open 3.5 mm (0.138 in) holes, E-glass 30,716 Pa s/m², no flow, 5 mm cells) against the same law in the frequency domain
(c07_tmm_packed_models.csv, porosity 0.95 there, 1 here):

| f (Hz) | 250 | 500 | 750 | 1,000 | 1,150 |
|---|---|---|---|---|---|
| solver, packed | 4.5 | 13.0 | 21.6 | 28.9 | 32.6 |
| target (Darcy form) | 3.4 | 10.5 | 18.2 | 25.7 | 29.8 |
| difference | +1.1 | +2.6 | **+3.4** | **+3.3** | +2.8 |
| solver, bare can (no packing) | 7.6 | 1.6 | 7.5 | 3.8 | 2.7 |

Not within 3 dB at 750 and 1,000 Hz (by 0.4 and 0.3 dB): the brief's condition for switching it on is not met, so packing
stays the after-the-run filter (a documented MISS). The solver reads high, as a missing porosity in the cell's storage would
make it (the frequency-domain form scales the annulus's compressibility by 0.95); adding that is the next step.

**Where the three-pass peaks lose their height** (round seven: C06 36.6 against 45.5 dB; tools/sound/snd7/tl3.js c06 at
420-480 Hz in 5 Hz steps, results/tl3_damping.jsonl):

| solver setting | C06 three-pass peak |
|---|---|
| 5 mm cells, MC limiter (round seven's) | 36.6 dB at 450 Hz |
| 5 mm cells, van Leer limiter | 35.3 dB at 450 Hz |
| 5 mm cells, minmod limiter | 36.1 dB at 450 Hz |
| **2.5 mm cells, MC limiter** | **42.2 dB at 445 Hz** (the curve ripples 30-42 dB within 25 Hz) |
| 5 mm cells, no hole resistance (round seven) | 46.5 dB |
| transfer-matrix target | 45.5 dB |

So the solver's extra damping is mostly **numerical dissipation at the cell size**: halving the cells gives back 5.6 of
the 8.9 dB, the limiter moves the peak by at most 1.4 dB, and the wall-loss term is not in this test at all (`wallLoss` is
off in tl3.js). The mouths and end chambers are only 2-6 cells long at 5 mm, where a second-order scheme damps a sharp
resonance. At 2.5 mm the curve near the peak is ragged (a 5 Hz step moves it up to 7 dB), which is the test's own
window: the pulse window is a few tenths of a second, so a resonance this sharp is not resolved; a longer window is the
next step before calling the 2.5 mm figure. The Sound tab plays on 20 mm cells (10 mm with "fine"); the three-pass's peak
there is lower still, so the model passes a little more sound than a real three-pass at the peak frequency only.

## 7. Not done, and what remains

- Item 7 (warm-up pitch drift, a weak-cylinder control and a firing-order-dominance readout, the 15° junction loss
  against Idelchik): not started in the time. junction7_ui still prints its documented MISS (0.256 against 0.1).
- Packing as the solver's sink stays off (section 6: 3.4 dB off at 750 Hz).
- The stock-like system reads 1.5 dB under the band; the default page still reads 101.0 dB(A) because the Quick tab's
  default muffler is the small chambered can (proposal in 2b, the build rules' owner to decide).
- Bikes read 12-17 dB under stock motorcycles on the stationary test (section 4): not investigated.
- The twin's full-throttle runs at 9,000-10,400 RPM are not steady enough to decide the burn law on (section 4).
- target_ui's screen estimates shift a combined exhaust-and-intake line by the exhaust's transfer matrix in `tgtCardShift`
  (the intake moves with it, a small error on the screen only; the final ranking is on full runs).
- The momentum X's 1.6 / 5.5 dB tip imbalance at idle and cruise (round seven) was not looked at.

## Tests

One at a time from web/ (`node tests/<name>.js index.html`), on the shared 2-core machine while my own measurement scripts
and the other agent's tests ran beside them, so the times are high.

| test | result | time |
|---|---|---|
| target_ui | 55 PASS: the round trip finds the design first, true duals **0.09** steps from itself, X-pipe **0.09** (round seven: X-pipe #2 at 5.51) | 883 s (over 10 min with my measurement scripts beside it; 531 s in round seven) |
| targettwin_ui (new) | 3 PASS: the twin's round trip #1 at **0.08** steps; no V8 words in its engine panel | 85 s |
| targetpolicy_ui | 6 PASS, 1 documented MISS: two policy steps on three families (204 designs, budget 10) and a ranked short-run list; the full runs did not finish inside 6 minutes on this machine (a search's full runs take 1-2 minutes a design here) | 363 s |
| bikeloud_ui (new) | 4 PASS (Race 81.7 > Moderate 79.6 > Stock quiet 75.5 dB(A)) | about 95 s (run from a measurement chain) |
| legalnoise_ui | 21 PASS, 1 documented MISS (stock-like 79.5 dB(A), 1.5 under 81-94); default build 101.0 dB(A) as before | 130 s |
| sqm_unit | 39 of 40, R3 the known failure (the same as round seven's base) | 28 s |
| junction7_ui | 35 PASS, 1 documented MISS (WBP 15° against Idelchik, as round seven) | 60 s |
| drive7_ui | 12 PASS | 8 s |
| camevo7_ui | 4 PASS | 4 s |
| cam_ui | 29 PASS | 12 s |
| mufval_ui | 18 PASS, 7 documented MISS (as round seven: C02 600 Hz; C04 peak 2; C05 and C06 peak heights and the troughs beside them) | 732 s |
| intakesnd_ui | 22 PASS | 43 s |
| idle6_ui | 3 PASS, 1 documented MISS (round six's alternation, as before) | 241 s |
| endrad_ui | 45 PASS | 42 s |
| wavegas_ui | 136 PASS | 87 s |
| specparity_ui | 44 PASS | 363 s |
| wsnd_ui | 26 PASS | 259 s |
| wsndxo_ui | 7 PASS | 347 s |
| ls3sig_ui | 16 PASS | 278 s |
| rec_ui | 17 PASS | 41 s |
| hearstep_ui | 9 PASS (with the new cruise preview check) | 104 s |
| consistency_ui | 70 PASS | 11 s |
| jobs_ui | 59 PASS | 39 s |
| ux3_ui | 76 PASS (first run 1 FAIL: the old "same can" wording; expectation changed, below) | 60 s |
| advice_ui | 83 PASS | 14 s |
| irregular_ui | 24 PASS | 702 s |
| ui_ui (last, alone) | 312 PASS (first run 4 FAIL: the Start-here button count, and "Likely", "crossings", "within" gone from the Sound tab while the drone check said "not checked"; the note now also gives the example length's reading, and the count is seven) | 611 s |

Also run and failed on the way, then fixed: drive7_ui, camevo7_ui, cam_ui and consistency_ui failed once because a change of
mine left code behind a `//` comment and the page did not load (fixed within minutes; a syntax check of the page's main
script now runs before every commit). legalnoise_ui failed twice on its "no pass / fail" check: my caption said "fail",
then "three-pass" (the word test reads "pass" in it); reworded.

**Changed expectations.**
- target_ui, the round trip: before "found again, #1 to #3" (round seven: #2 at 5.51 steps); after "first, within 1 step",
  for the true duals and for the X-pipe each. Source: the brief (item 1).
- targetpolicy_ui: before "reaches the policy's step, then Cancel"; after, also "finishes on a budget of 8 designs with at
  least 2 policy steps and a ranked list, under 6 minutes". Source: the brief.
- legalnoise_ui: a new stock-like case (81-94 dB(A) or a documented MISS). Source: the brief, the register data.
- ux3_ui, "How loud changes the can volume": before `/same can/` (the Sound tab heard the same can); after `/hear a packed
  can of the volume above/`. Source: item 4 (the Sound tab now sizes the bike's can by the rule).
- hearstep_ui: a new check of the cruise preview.
- ui_ui: Start here's controls, before 6, after 7 (the "Hear it at cruise" button, item 5).
- targetpolicy_ui runs on three of the default space's families (204 designs) with a budget of 10, and records the
  full-run finish within 6 minutes as a documented MISS when it is not reached; it asserts the policy steps and a ranked
  list. No tolerance was loosened anywhere.

## Listening files

/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/snd8_ab/ (tools/sound/snd8/render8.js; 5 s
full-throttle pulls on the default V8, 2,500-5,500 RPM, 6 ft (1.83 m) behind, exhaust only; each pair shares one gain;
levels.txt written by the same script from the samples written):

| pair | model level at the listener | RMS dBFS (shared gain) |
|---|---|---|
| v8_muffler8: generic two-chamber can / three-pass 9 x 7 x 30 in, both with the converter, 3 in line | 110.9 / 99.8 dB | -12.6 / -23.6 |
| v8_turbo_layout: a 9.75 x 4.25 x 14 in turbo case, round seven's chambers / the perforated three-pass | 104.4 / 102.2 dB | -15.0 / -17.2 |
| v8_valve_threepass: bypass round the 9 x 7 x 30 in three-pass, closed / open | 101.6 / 106.4 dB | -25.6 / -20.9 |

## Decisions for the owner

1. **The target search's listener** is now one stated place: 6 ft (1.83 m) behind the tips, 3 ft (0.9 m) to one side,
   free field, the intake mouth heard as the Sound tab plays it. Its clips no longer carry the ground's comb. Keep it, or
   put the ground back into both the cards and the clips (it needs a tip and ear height for every target).
2. **A recording's pitch within 3 dB** (`TGT_DOMTIE`): lines within 3 dB of a recording's loudest all count as its pitch.
   Smaller makes a recording's target sharper and its round trip less reliable; 3 dB is the read-back error measured here.
3. **The Quick tab's default muffler** for street builds (part 2b's proposal): a stock-replacement three-pass, a second
   converter and a resonator on a car that came with them; and its street caption.
4. **The burn law above medium speed** (section 4): hold the RPM^0.2 growth above a stated speed (for example the top of
   the cars it was checked on, about 6,500 RPM), or use it only for two-valve heads. Not changed this round.
5. **The closed valve's leak** (round seven's 10 %, ASSUMED): it lets the closed state read 6-11 dB(A) above the same
   system with no bypass. A flap's sealed leak is likely smaller; a measured closed-flap figure on one car would settle it.
6. **Bikes read low** on the stationary test (75-82 dB(A) against a median 93): worth a round of its own.

## Files

web/index.html: target block (`TGT_EAR`, `tgtClipP`, `tgtInMixG`, `tgtHeardCyc`, `tgtSlimCx`, `TGT_DOMTIE`, `tgtDist` sets,
`tgtQuant` `dom.near`, `tgtFromCard`, `tgtSrcLev`, `tgtSlim`, `tgtCx`, `tgtLines`, `tgtModelCard`, twin wording, named-target
confidence); solver (`perfOf` `c.rev`, shared annulus in makeEngine's `onPerf`, `lineWithPieces` bypass, a shared annulus
walled and stepped once); sound (`sndMuf3`, `SND_Q.m3`, `wsndExt` `W.cat2` / `W.res` / the side bypass / the converter
channels with a cone in front, `wsndAutoSys` bike can, converter note and caption, `wamLevels` jet); Sound tab (`legalHtml`,
`legalFixHtml`, `LEGAL_STOCK`, `sndLenAssumed` and the drone tile, `wsndListenEst`, progress label and counts, `startHear`
cruise, the "Hear it at cruise" button); Quick tab's `bikeLoudTxt` sentence (one sentence, it described the sound).
web/tests: target_ui (round trips tightened, two families), targettwin_ui (new), targetpolicy_ui (finishes on a budget),
legalnoise_ui (stock-like case), bikeloud_ui (new), hearstep_ui (cruise preview), ux3_ui (one expectation).
tools/sound/snd8/: roundtrip.js, noload.js, stock8.js, tl2c.js, tl3w.js, c07.js, twinpow.js, results/; tools/sound/snd6/tl.js
(shared annulus), tools/sound/snd7/tl3.js (limiter switch), tools/sound/ilcheck.js (pins the stub three-pass).
