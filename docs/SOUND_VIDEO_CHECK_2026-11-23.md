# The sound model against three V8 videos (2026-11-23)

## In plain language

**What was tested.** Three public clips: a C6 Corvette (LS3) that had two exhausts fitted back to back, an LS7 on
180-degree headers driving past, and a shop video on drone in a C5 Corvette (LS1). The LS3 clip is the useful one. It
has the same engine and crank twice, so only the header pairing and the merge change. The question was whether the
sound's wave model (the solver and playback that "Hear my exhaust" uses) gives the same contrast. A cross-bank 180°
header into one pipe should give the "exotic" sound, where the firing note leads everything else by 11-19 dB. Long tubes
with an X-pipe should give the "muscle" sound, where the lower notes are about as loud as the firing note. Then the
drone video's two tricks were run through the same model: a short 3 → 2.5 → 3 in step, and splitting the pipe into two
smaller ones.

**What matched.**
- The contrast is reproduced. The paired header's firing note leads by far more than the long tubes' does, at every
  speed tried. The long tubes and X land inside the measured range at 3,000 and 4,400 rpm and at its top at 5,600
  (−4 to +5 dB, measured −11 to +2).
- On the paired header, the measured clip's loudest lower note is order 2, the half-firing note. The model gives the same
  answer as soon as the two collectors' legs to the Y differ in length.
- On the LS7's 180° headers the model has no order 1 or 1.5 line, as in the clip.
- Drone: the model puts the C5's drone at order 2 near 2,800 rpm (94 Hz). That is close to the 2,300-2,700 rpm, 77-90 Hz
  band the video reports.

**What did not match, and why.**
- With equal legs into the Y, the model's paired header is far too clean: the lower notes are 45-80 dB under the
  firing note against 11-19 dB measured. A perfectly symmetric 180° header cancels them almost completely. The real
  car's lower notes come from things the model either did not have or cannot have. One is unequal legs from the two
  collectors to the Y, which is now an input. The others are the engine's own mechanical and intake noise, small
  differences between cylinders, and the phone's processing.
- The model cannot say how much longer one leg was on the clip's header: nobody published it. A 0.3 m difference gives
  20-25 dB at 4,400-5,600 rpm (near the measured 11-19), but only 0.5 dB at 3,000 rpm. The effect depends strongly on
  speed, because what reaches the tip is the phase of each collector's own order-2 pulse at the Y. That leg difference
  was not fitted to the clip, and it is not claimed as the clip's value.
- An X-pipe in the model removes every half order (1.5, 2.5 ...) at the tips completely. This is not a numerical fault.
  A compact junction where both banks meet gives both outlet pipes the same pressure, and so the same flow. It is also
  what the clip's idle shows: the long-tube car idles at about 960 rpm with whole orders only. The first reading of the
  clip's rev frames had orders 1 and 1.5 as loud as the firing note. With the idle as the anchor, the same lines read as
  orders 2, 3, 4, 5, 6 and 8, with no half orders. Either way the lower notes are as loud as the firing note, which is
  the checked signature. Which lower notes they are depends on the reading, and the model sides with the second.
- Drone tricks: the model says the short step does almost nothing. With 4 or 8 in at four places, the peak moved by
  at most 25 rpm and fell by at most 0.5 dB. That agrees with the simple estimate in the notes (0.01-0.03 dB of
  transmission loss): a short constriction is too short and too mild to move a 4 m pipe's resonance. The size of the
  change claimed in the video (2,000-2,500 rpm moving toward 2,000 rpm, 3-5 dB less) is not supported. Splitting 2.5 in
  into two 2.25 in from 0.3 m after the collector does move the drone: down from about 2,810 to about 2,420 rpm (−14 %),
  at about the same height (+1 dB), and 3.9 dB less at 2,800 rpm. That fits the E39 anecdote that it "moved the drone".
  It does not take the drone away; it moves it.

**What changed in the code** (`web/index.html`; JavaScript sound path; the solver and the Rust model are unchanged):
1. **The Crossover tab's Y-pipe now reaches the sound.** The Y-pipe has no position field, so its result had no
   position, and the sound's system (`wsndAutoSys`) asked for a position over 0 before it would merge. So a Y chosen on
   the Crossover tab was never played; Quick's X or H was played instead. Now a Y on the Crossover tab merges both
   collectors, at the assumed 12 in (305 mm) when it has no position, which was already the stated default. If Quick's
   build had a crossover, a "Not in the sound" line says the Y replaces it.
2. **New input "Second pipe to the Y longer by"** (`x-ydl`, Crossover tab, Y-pipe, 0 by default). It is carried as
   `W.merge.dL` (mm) into `wsndSpec`, which makes the second collector's leg to the Y that much longer, so the solver's
   `opt.merge.pos` differs per leg. The solver and the Rust model already took a position per leg. With 0 (the default)
   the spec is byte for byte what it was. "Playing" names the longer leg.
3. No fudge factor anywhere, and nothing tuned to the clips.

**What needs the owner's decision.** (a) Whether the X-pipe should stay a lossless point junction, which is right for
linear acoustics and agrees with the idle. The alternative is a directional, pressure-loss junction, which would let
some of each bank's half orders reach its own tip at full throttle; that would be a solver change, with Rust parity.
(b) Whether "Hear my exhaust" should add the engine's own noise between the orders, so that a 180° header is not
50+ dB clean. (c) Whether a dual system's listening position should be off-centre by default. With a centred listener,
the half orders of a true dual cancel exactly in the model, because both tips are summed at equal distance; the
existing microphone choice on the 4-Stroke tab ("side") already changes this.

## Task A: the LS3 contrast

### Set-up (all through `wsndJob`, the "Hear my exhaust" job path, at full throttle)

- Engine: Quick's 2008-13 Corvette C6 (LS3) preset and "Fill in every tab": bore 103.25 × stroke 92 mm, firing order
  1-8-7-2-6-5-4-3, the page's generic cam (the LS3's own cam card is not in the preset). Primaries: Quick's 1-7/8 in
  tube, 44.3 mm inside, 911 mm. Collector: 4-Stroke tab collector ratio 0.68, which is 3 in (72.9 mm) for four
  1-7/8 in primaries, and no megaphone (exit ratio 1).
- Exhaust 1, long tubes + X: per-bank 4-into-1 (Headers tab "Per bank"); a 3 in line 2.6 m; an X-pipe 0.7 m after the
  collectors (the solver's four-way junction); a muffler case 9.75 × 4 × 13 in (179 mm equivalent bore, 330 mm) as two
  generic chambers. The clip's presenter names a straight-through performance cat-back, so the same system was also run
  with a packed straight-through 5 × 14 in can. Tail 300 mm.
- Exhaust 2, paired: Headers tab "180° · alternate cylinders in firing order" (collectors 1-7-6-4 and 8-2-5-3). A Y
  150 mm after the collectors into one 4 in pipe (98.3 mm inside), 3.3 m to the tip, open. The car's split into two 3 in
  pipes over the axle is played as one pipe of their total area (103 mm), which is exact for plane waves in a symmetric
  split. The legs to the Y are equal, or the second one 0.3 m longer.
- Listening: the run's tip flows summed at the microphone (`wamInsOrders`, 1 m, both tips at equal distance unless
  "beside" is stated). Then the same runs played as a steady hold through the playback (`wsndRender`: 6 ft behind the tips
  on asphalt, ears 5.25 ft), with the orders read off the played sound.
- D, firing-order dominance: the level of order 4 minus the loudest of orders 0.5 to 3.5, in dB.

### Model against measured: order levels, dB re the strongest (microphone, 1 m)

| System | rpm | 0.5 | 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 6 | 8 | D |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| LT + X, chambered | 3000 | -111 | -24 | -110 | -12 | -105 | 0 | -101 | -4 | -7 | -6 | -3.7 |
| LT + X, chambered | 4400 | -99 | -14 | -85 | -3 | -80 | -1 | -87 | 0 | -14 | -8 | 1.1 |
| LT + X, chambered | 5600 | -93 | -10 | -86 | -5 | -74 | -8 | -91 | 0 | -10 | -24 | 4.9 |
| LT + X, packed | 3000 | -90 | -27 | -87 | -15 | -87 | 0 | -85 | -6 | -1 | -0 | -5.8 |
| LT + X, packed | 4400 | -102 | -22 | -93 | -9 | -88 | -5 | -82 | 0 | -15 | -11 | 4.9 |
| LT + X, packed | 5600 | -81 | -14 | -76 | -7 | -80 | -13 | -77 | 0 | -10 | -30 | 6.9 |
| true duals (no X), beside | 3000 | -17 | -12 | -1 | -22 | 0 | -23 | -9 | -11 | -14 | -18 | -11.3 |
| true duals (no X), beside | 4400 | -13 | -10 | 0 | -10 | -15 | -11 | -15 | -13 | -10 | -20 | -13.3 |
| true duals (no X), beside | 5600 | -13 | -12 | 0 | -5 | -15 | -9 | -14 | -13 | -11 | -18 | -12.6 |
| paired 180°, Y, equal legs | 3000 | -67 | -81 | -83 | -90 | -94 | -73 | -48 | -1 | -75 | 0 | 47.5 |
| paired 180°, Y, equal legs | 4400 | -93 | -100 | -104 | -93 | -92 | -81 | -84 | 0 | -81 | -2 | 81.1 |
| paired 180°, Y, equal legs | 5600 | -87 | -89 | -97 | -91 | -77 | -82 | -75 | 0 | -84 | -7 | 74.6 |
| paired 180°, Y, second leg +0.3 m | 3000 | -83 | -96 | -92 | -0 | -78 | -103 | -75 | 0 | -9 | -1 | 0.5 |
| paired 180°, Y, second leg +0.3 m | 4400 | -92 | -88 | -80 | -21 | -75 | -72 | -69 | 0 | -9 | -7 | 20.7 |
| paired 180°, Y, second leg +0.3 m | 5600 | -85 | -86 | -83 | -25 | -75 | -93 | -72 | 0 | -8 | -9 | 24.6 |
| **measured, paired** (B, 668-719 s) | ~3000, ~4400 | | -17 or lower | -17 or lower | -11 to -19 | | -17 or lower | -23 | 0 | -13 | -14 | **11 to 19** |
| **measured, LT + X, reading A** (top = order 4) | ~5500 | | 0 to -2 | 0 to -6 | -4 to -11 | -10 to -13 | -16 | | 0 to -1 | | | **-1 to +2** |
| **measured, LT + X, reading B** (spacing = order 1) | ~2,700-2,900 | | | | 0 to -3 | | 0 to -6 | | -4 to -11 | -7 to -16 | 0 to -1 | **-11 to -4** |

The same runs as heard by the playback's listener (6 ft behind the tips on asphalt): D is −4.8, −2.1 and −6.3 dB on the
long tubes + X; 44.4, 35.5 and 25.9 on the paired header with equal legs; −1.5, 15.7 and 13.6 with the 0.3 m leg (3,000,
4,400 and 5,600 rpm). Floor and ground reflection fill in the lowest values (about −40 to −55 dB); the contrast is kept.

### Why the X takes out the half orders, and why that was kept

With a compact four-way junction, both banks' lines and both outlet lines meet at one pressure (`junctionN`). Downstream
of it, the two identical outlet lines see the same driving pressure, so their flows are the same. A cross-plane V8's
half orders reverse sign from one bank to the other: the two banks are the same pattern 360° apart. So they cancel at the
junction, and neither tip carries them. Asymmetry downstream does not change this. Only nonlinear effects, the pulses'
momentum crossing the X, would let some through. Three things were tried:
- the X as two three-way nodes joined by a short window tube (30 mm long, the bore of the pipe, or 100 mm): half orders
  at −20 to −35 dB;
- an H-pipe (100 mm × 2 in): −4 to −21 dB;
- no crossover (true duals) with the microphone beside the car: half orders lead (order 1.5 at 0 dB).

The clip's idle (2.5 s at about 956 rpm) has whole orders 4-8 at −5 to −11 dB and nothing at the half orders above its
floor. That agrees with the compact X. It also re-anchors the rev frames as reading B, with the same idle speed as the
paired header's 1,034 rpm idle. So the point junction stays. A pressure-loss junction is listed for the owner.

### The paired header's lower notes: a parameter, now exposed

Each 180° collector fires every 180°, so its own strongest note is order 2. At the Y the two collectors' order-2 waves
arrive half a cycle apart and cancel, and their order-4 waves add. When one leg is longer by ΔL, the cancellation is
incomplete. The model's order 2 against the second leg's extra length:

| ΔL | 3000 rpm | 4400 rpm | 5600 rpm |
|---|---|---|---|
| 0 | -90 | -93 | -91 |
| 0.1 m (Quick's collector with a megaphone, earlier run) | -33 | -31 | -25 |
| 0.3 m | -0.5 | -21 | -25 |
| 0.3 m (Quick's collector with a megaphone, earlier run) | -19 | -19 | -20 |
| 0.6 m (Quick's collector with a megaphone, earlier run) | -8 (order 6 leads) | -7 | -15 |

How the collectors meet the Y matters as much as ΔL, so its effect cannot be predicted without the header's real
geometry. It is exposed as "Second pipe to the Y longer by" and not fitted.

### The LS7 on 180-degree headers (clip C)

The C6 Z06 (LS7) preset: 104.8 × 101.6 mm, Headers tab 180°, each collector to its own 3 in pipe, 1.5 m with a packed
can. The clip's system after the headers is not shown, so this layout is an assumption. Centred listener: orders 0.5-3.5
at −69 to −104 dB (D 69-75). Beside the car: order 2 rises to 0 to −3 dB, because each pipe's own firing note is order 2
and the centred cancellation no longer holds, while orders 0.5, 1 and 1.5 stay at −73 to −104 dB. The clip's only
asserted signature (no order 1 or 1.5 line) holds either way. Whether the clip's lowest strong line is order 4 or
order 2 cannot be settled from the clip. The model beside the car has both, and its order 6 (1.5 × order 4) is at −1 to
−8 dB, where the clip has a line at 1.5 × the lowest one at −7 to −13.

## Task B: the two drone tricks (C5 LS1)

### Set-up

Quick's 2001-04 Corvette C5 (LS1) preset (99.06 × 91.95 mm), its primaries 0.96 m; collector ratio 0.6, no megaphone;
true duals with each bank's system built in the solver. The layout after the collector:
- 2.5 in for 0.85 m, a megaphone to 2.75 in over 0.15 m, 2.75 in for 0.25 m, a cone to 3 in;
- 3 in for 0.30 m, two packed straight-through cans in series (3 in perforated core, 5 in shell, 14 in each, 150 mm apart:
  typical sizes, not given in the video), 3 in for 0.15 m;
- the Y to two 2.5 in tips for 0.6 m, played as one pipe of their area.

Collector to tip is 3.39 m (the video says about 11 ft, 3.35 m). The cans are the page's perforated slices plus the
packing filter (`wsndExt`'s packed can; the packing loss is applied for one 28 in can, which equals the two in series).
Light load: the manifold held at 50 kPa (`load: 'fixed'`, as the sound's part-throttle runs do), 215-260 N·m. That is
more than a steady highway cruise needs; it was chosen as a stand-in for steady light throttle. Levels are at the
microphone, both tips centred. Order 2 is each bank's average firing rate (rpm/30), so both banks add.

### (i) Baseline

| rpm | 1500 | 1600 | 1700 | 1800 | 1900 | 2000 | 2100 | 2200 | 2300 | 2400 | 2500 | 2600 | 2700 | 2800 | 2900 | 3000 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| order 2, dB | 79.7 | 90.8 | 94.9 | 95.4 | 94.2 | 94.0 | 90.1 | 97.7 | 98.2 | 97.1 | 97.9 | 97.1 | 99.9 | 103.3 | 99.8 | 96.2 |
| order 4, dB | 98.5 | 99.4 | 101.3 | 101.4 | 102.4 | 103.0 | 100.1 | 102.7 | 115.6 | 114.8 | 110.4 | 109.2 | 109.0 | 105.8 | 109.0 | 113.6 |

(These are the first geometry's numbers, with the 2.75 in run 0.45 m and the 3 in run before the can 0.10 m; it
differed from the final geometry by under 0.3 dB at 2,650-2,950 rpm.)

The drone peak is order 2 at **2,812 rpm, 93.7 Hz, 103.4 dB**, a sharp peak with an antiresonance at 3,050 rpm (83 dB).
A smaller order-2 hump sits at 1,700-1,900 rpm (about 60 Hz), and order 4 peaks at 2,300-2,400 rpm (153-160 Hz). The
page's drone screen for this car (Sound tab, closed at the valves and open at the tip, 485 m/s) lists resonances at 28,
83 and 139 Hz. The 93.7 Hz peak is its second mode: three-quarters of a wavelength from valve to tip. The video's
reading, a half wavelength open at both ends over collector to tip, gives 77 Hz at 1,700 ft/s.

### (ii) The 3 → 2.5 → 3 in step (area ratio 1.44, sharp edges), and (iii) the split

Peak of order 2 by a parabola through the three highest points, on a 50 rpm grid at 2,650-2,950 rpm (the split also at
2,100-3,300 rpm):

| Change | Where (m after the collector) | Peak rpm | Hz | dB | Shift |
|---|---|---|---|---|---|
| none | | 2812 | 93.7 | 103.4 | |
| 4 in step, just before the first can | 1.49-1.60 | 2811 | 93.7 | 103.1 | 0 rpm, -0.3 dB |
| 8 in step, just before the first can | 1.39-1.60 | 2806 | 93.5 | 102.9 | -5 rpm, -0.5 dB |
| 4 in step, near a pressure node (2.5 → 2.08 → 2.5 in) | 0.47-0.57 | 2811 | 93.7 | 103.4 | 0 rpm, 0.0 dB |
| 8 in step, same place | 0.42-0.62 | 2806 | 93.5 | 103.3 | -6 rpm, -0.1 dB |
| 4 in step, near the pressure antinode (between the cans) | 1.98-2.08 | 2818 | 93.9 | 103.2 | +7 rpm, -0.3 dB |
| 8 in step, near the tip (the Y's pipe, the same area ratio) | 2.80-3.00 | 2787 | 92.9 | 103.5 | -25 rpm, +0.1 dB |
| 2.5 in split into two 2.25 in from 0.3 m to the cans | 0.30-1.30 | **2420** | **80.7** | **104.5** | **-390 rpm, +1.0 dB**; at 2,800 rpm -3.9 dB |

The node and antinode places are a 1-D estimate (93.7 Hz in gas at about 500 m/s, so λ ≈ 5.4 m, with a pressure node at
the open tip and λ/4 and λ/2 upstream). The solver's own mode shape was not plotted.

**Transmission-loss check.** A short constriction of length l and area ratio m has
TL = 10 log10(1 + ¼ (m − 1/m)² sin²(kl)). At 94 Hz and 500 m/s that is 0.009 dB for 4 in and 0.034 dB for 8 in. The
notes' estimate (~0.01 dB) agrees, and the wave model's −0.3 to −0.5 dB is the same verdict: the step is far too small
to matter. Its acoustic mass moves the mode by 1-2 % at most; the model shows 0.2-0.9 %. **The model says the step does
almost nothing.** The video's 3-5 dB and its shift toward 2,000 rpm were cabin recordings at different speeds and with
automatic gain, and cannot be confirmed from them.

**Which to trust, the screen or the solver?** The screen is 11 % low in frequency (83 against 93.7 Hz), so it puts the
order-2 drone at about 2,490 rpm, where the solver has it at 2,810. Trust the solver for the place. It has the real
areas, the collector junction (not a closed end), the cans' side volumes and the gas temperature of the run. The
screen's uniform pipe at the EGT field's sound speed cannot have these. The screen is still a fair first look: within
about 10 %, and it finds the right mode. Neither has been checked against a measured cabin drone, and the cabin's own
response is in neither.

Listening files (not in the repository): the session scratchpad folder `ls3_ab/` has `drone_c5_base2.wav`,
`drone_c5_step_8_1_49.wav` and `drone_c5_split_0_3.wav`, holds at 2,500/2,650/2,800/2,950 rpm, plus the three LS3 files.
`levels.txt` there gives their levels.

## Proposal (not implemented): a named target "firing-order dominance", muscle ↔ exotic

For the "Design to a target sound" feature (the `tgt*` block; another agent owns it, so nothing there was touched):

- **Quantity.** D = L(kF) − max over k = 0.5, 1, …, kF − 0.5 of L(k), in dB. kF = cylinders / 2 is the firing order;
  the levels come from the same sound-card lines the block already reads (±0.15 order, at its cruise and top anchors).
  Unlike "Burble" (the summed power under the firing order, at idle and cruise), D uses the loudest single sub-order. One
  strong sub-order is enough to spoil the exotic sound: on the paired header in this check, it was order 2 alone.
- **Where.** At the cruise and top anchors (full throttle), not at idle. Idle is dominated by the cycle-to-cycle
  statistics and by the engine noise.
- **Words.** "muscle", "burble", "lope" → D ≤ 0 (range −12 to 0); "exotic", "flat-plane", "8 into 1", "F1",
  "high-pitched" → D ≥ 12 (range 12 to 25: the clips measured 11-19; the model's 40-80 dB is cleaner than any car can be).
  One step in the score is 3 dB, one-sided at each end.
- **What the search can move.** The Headers tab grouping (bank → 180° → all into one), the crossover (none → H → X →
  Y-merge), the Y's leg difference, and the collector merge. On a cross-plane V8 the pipe sizes after the crossover
  barely move D.
- **Caveats to show on the card.** The listener's position (a centred listener hides a true dual's half orders). The
  missing engine noise: for a target over about 25 dB, say the model is cleaner than a car. Two readings of an
  untached recording can change which sub-order leads, but not D's sign.
- **Recording side.** On a reference recording the reader's speed track (`recTrack`) already counts the firing order
  twice. D must be read at the same anchors, and the card should flag a recording whose idle and revs disagree on the
  order numbers, as in reading A against reading B here.

## Tests and files

- Test results on this branch (one at a time, on a 2-core machine shared with another heavy job): ls3sig_ui 16 PASS
  (116-160 s), specparity_ui 44 PASS, wsndreal_ui 51 PASS, irregular_ui 24 PASS, jobs_ui 59 PASS; no FAIL.
- `web/tests/ls3sig_ui.js` (about 2 minutes here; registered in `tools/test_timings.json`). It checks: the Crossover-tab
  Y with the longer leg reaches the spec; the 180° collectors on the LS order; at 3,000 and 5,600 rpm D on the long
  tubes + X in [−12, 8]; the paired header with equal legs at D ≥ 25 and at least 10 dB over the long tubes; with the
  0.3 m leg, order 2 the loudest sub-order and D at least 8 dB lower; no half order above −40 dB behind the X; the LS7 on
  180° beside the car with orders 0.5, 1 and 1.5 under −25 dB.
- `validation/v8-video-2026/`: the measured lines, both readings, the idle re-reads and the caveats (numbers only).
- Limits: the cam is the page's generic one; the X-pipe is a point junction; the clip's legs, mufflers' insides and mic
  positions are not known; nothing here is calibrated in absolute level. When the line from Quick's build is short, the
  assumed Y position (305 mm) can fall inside the muffler.
