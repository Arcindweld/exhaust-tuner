# Design to a target sound (2026-11-22)

The owner: "i want this software to estimate sound so i can build exhausts to sound a certain way"; "the idea is to be
able to design or have you design an exhaust system and test what it will sound like before i build it"; targets from a
reference car or a description, "both"; "if i wanna turn say an LS motor to a f1 sounding high pitch". This note gives
what the new Sound-tab section does, the quantities and their definitions with sources, the mapping from words to numbers,
the search, the validation (run on this machine, numbers below), and what it cannot do. Nobody has listened to the files
yet; the owner must.

Code: `web/index.html`, the block "Design to a target sound" (functions `tgt*`, state `TGT`), its section on the Sound tab
after "Hear the model", the project key `tgt`, the progress keys `tgt` and `tgtrec`. Test: `web/tests/target_ui.js`.
Validation scripts: `tools/sound/target/lib.js`, `tools/sound/target/validate.js`. No existing calculation, default, input
id, project key, URL hash or host/bridge call changed; the solver is untouched (the search calls the Sound tab's own
worker, `wsndWorkerSrc`, and `wsndEntry`, as "Hear my exhaust" does).

## 1. The quantities (the "sound card")

Every quantity is computed the same way from a recording and from a model run, from the levels of the half orders (lines at
multiples of RPM / 120) at three speeds: idle, cruise and the top of the revs. The firing order is kf = cylinders / 2 (a
four-stroke fires each cylinder every second turn), so the firing tone is fF = cylinders x RPM / 120 Hz.

| Quantity | Definition | Unit, one "step" in the score |
|---|---|---|
| Dominant pitch | frequency of the strongest line (orders 0.5 up, to 2.5 kHz) at cruise and at the top | Hz; distance in semitones, step 2 |
| Which multiple leads | that line's order over the firing order (1 = the firing tone, 2 = its octave...) | ratio; semitones, step 2 |
| Harmonic balance | the levels at 0.5, 1, 1.5, 2, 3, 4 x firing re the strongest of them | dB (shown, not scored) |
| Burble | 10 log10 (sum of the powers of all orders below the firing order / the firing order's) at idle and cruise | dB, step 3 |
| Brightness: slope | least-squares slope of the third-octave levels of the lines from fF to 2.5 kHz against log2 f | dB per octave, step 2 |
| Brightness: top end | the lines above 1 kHz re all lines to 2.5 kHz | dB, step 3 |
| Centroid | power-weighted mean frequency of the lines from fF to 2.5 kHz | Hz (shown) |
| Loudness | dB(A) at the Sound tab's 25 ft (7.6 m), its own reckoning (`wsndLA`: hard ground, +6 dB, the jet floor) | dB, step 3 |
| Rise with RPM | (L_top - L_idle) / log2 (RPM_top / RPM_idle) | dB per doubling, step 3 |
| Drone | the strongest line under 200 Hz at the cruise speed, 25 ft, unweighted | dB, one-sided: over the limit, step 3 |
| Tonal to noise | power within +-0.15 order of the half orders against the gaps halfway between, scaled to the same width | dB (recordings only, shown) |
| Fluctuation, roughness | Zwicker and Fastl (Psychoacoustics, 2007, eq. 10.1 and 11.1) as `tools/sound/analyze.py` approximates them: 24 one-Bark bands, envelope depth and its strongest line (0.5-20 Hz; 15-300 Hz) | vacil, asper (recordings only, comparative, shown) |

2.5 kHz is the upper edge because the page's 1-D wave model predicts nothing above about 2.3-3 kHz on its 20 mm grid
(`sndLimit`: the tip pipe's first cross mode, 8 cells a wavelength; docs/SOUND_REALISM_2026-11-21.md, section 3.1).
The model's lines are taken straight from each run's 4,096-point playback cycle (the tip as a monopole: p = rpm m |Y| /
(120 N) Pa at 1 m, as `wamInsOrders` does; checked against the run's own 24 half orders: within 0.7 dB, mostly 0.01-0.3).

Tonal-to-noise, fluctuation and roughness are measured on recordings and shown, but not scored: in the model they come
mostly from the playback's variation statistics (the same for every design), not from the exhaust.

### Reading a recording (`tgtReadAudio`)

0.5 s Hann frames every 0.1 s to 5 kHz (the reader's `recFrames` method, a wider band). The speed: the page's tracker
`recTrack` (harmonic comb of half orders, firing orders counted twice, Viterbi over time, its octave check) with the
reference's cylinder count, over a range set by a coarse comb track (`tgtCoarse`) wide enough for either reading of the
strongest comb, then a second pass with the slowest speed at 0.7 x the first pass's lower quartile; where the octave check
halved a frame whose quarter half-order spacing is under two bins (below about 1,400 RPM on a V8 with 0.5 s frames, where the
window's own skirt reads as a line between the orders) the halving is undone. The cylinder count: as set, else worked out
from the finest line spacing (`tgtSieve`: lines at j fF / m standing 6 dB clear in at least half the places), else the
page's engine, said on the card ("assumed"). Anchors: idle the longest steady hold in the slower half (1.5 s within 4 %),
else the slowest tenth; the top the fastest 3 %; cruise their geometric mean (in a driveway rev: the middle, not a road
cruise). Order levels frame by frame at each frame's own speed (+-0.15 order, as `recOrderLevels`). The recording's
loudness is not used (its microphone is not calibrated); levels can be typed into the target.

## 2. Words to numbers

Each slider position is a band; the table is on the page and the bands can be edited.

| Slider | -2 | -1 | 0 | +1 | +2 |
|---|---|---|---|---|---|
| Deeper / higher: loudest line at the top (Hz) | 90-180 | 180-320 | 320-560 | 560-1000 | 1000-1800 |
| ... as a multiple of the firing tone | 0.5-1 | 1 | 1-2 | 2-3 | 2-4 |
| Smooth / burble: burble (dB) | -90 to -30 | -30 to -15 | -15 to -5 | -5 to 5 | 5 to 30 |
| Mellow / raspy: slope (dB per octave) | -30 to -10 | -10 to -4 | -4 to 0 | 0 to 5 | 5 to 25 |
| ... share above 1 kHz (dB) | -80 to -30 | -30 to -18 | -18 to -9 | -9 to -4 | -4 to 0 |

The burble and brightness bands were set against the spread of the model's own figures over the 4,512 screened designs of the
LS3 Camaro (Quick, 180 in head to tip): burble at cruise 5th/25th/50th/75th/95th percentiles -62 / -45 / -9 / +2 / +16 dB,
at the top -90 / -56 / -7 / +6 / +26; slope at cruise -25 / -4 / -1.4 / +1.2 / +5.6 dB per octave, at the top -32 / -5 /
+2.4 / +12.5 / +23; share above 1 kHz at the top -58 / -20 / -5 / -1 / 0 dB. "0" covers about the middle of what designs
give. The pitch bands are absolute, so "very high" means the same for any engine (an F1 V10's firing tone at 18,000 RPM is
1,500 Hz). Loudness: dB(A) at 25 ft, +-2 dB, blank = not a target. The 95 dBA street limit (the page's note) is measured
20 in (0.5 m) from the tip (SAE J1169); each result gives the model's level there at full throttle by the same point-source
reckoning (the top of the test's range, and the extrapolation to 0.5 m is rough).

Presets (words only, no brand's sound claimed; each is slider positions and levels the owner can change): classic muscle
burble (-1, +2, 0; 65 / 82 / 100 dB(A)), smooth exotic V8 (+1, -2, +1; 60 / 78 / 102), high-pitched race (+2, -1, +2; top
105), deep and quiet (-2, -1, -2; 52 / 72 / 90, no drone at 2,000 RPM), raspy import (+1, -1, +2; 60 / 80 / 102). The
levels are set against the model's spread over the same screen (cruise 71 / 94.5 / 112 dB(A) at the 5th / 50th / 95th
percentiles, the top 89 / 104 / 115): the model is loud, see the accuracy below.

## 3. What the engine fixes (the panel)

Before any search the panel shows the firing tone at idle, cruise and redline, the target's pitch against it, and which of
three cases it is: the firing tone already reaches the band; it does not, but its 2nd or 3rd multiple can (an exhaust can
move the emphasis); or even the 3rd multiple stays below, with the gap in octaves and semitones and the RPM or cylinder
count that would put the firing tone there ("only the engine changes the firing tone"); and a fourth, the target below the
firing tone (a twin's 136 Hz on a V8). The crank and header: each collector's pulse gaps from the Headers tab, even or
uneven, what a 180-degree header and a crossover do to them, with the page's own sources (the Headers tab's "A 180° layout
... evens them out", the Crossover tab's Holley note, round one's measured 9-10 dB off the uneven orders), and that a
flat-plane crank is an engine change.

## 4. The search

Designs are built only from parts the played sound carries (docs/SOUND_REALISM_2026-11-21.md, section 5, and rounds 2-4):

- header layout: the page's own, and the other layouts the Headers tab draws for this engine (per bank 4-1, 180-degree
  across the banks, Tri-Y on each collector; on an inline engine 4-1 and 4-2-1), each run with the Headers tab's grouping for
  that build only (nothing written back); Tri-Y runs the Headers tab's equal-length design lengths;
- crossover (two collectors only): none, H, X (sized as the Crossover tab sizes it, at its place or 12 in), or a Y into one
  pipe 12 in after the collectors;
- pipe: the stock tube sizes the page lists (`PIPE_OD_IN`, 0.065 in wall) from 0.75 to 1.4 x the current bore, three at most;
- a megaphone / reducer cone (Jennings' 8 degrees) from the collector into the pipe, or a plain step;
- muffler: the one fitted now; none; generic two- and three-chamber (9.75 x 4 x 14 / 18 in case), three-pass (19 in),
  straight-through packed (4 or 5 in round x 23 in, the round-four glasspack size); a 4 x 14 in round case on a motorcycle;
  and up to three catalogue parts with a published case for this pipe size (`findParts`, car or motorcycle parts only);
- the primaries 12 % longer and 12 % shorter on the page's own layout (the 4-Stroke tab's sizing at another tuning RPM),
  each its own family (it changes the pulses the line is fed with); the stage-3 refinement tries them again around the best;
- resonator: none, a Helmholtz can (`calcHelm`, neck the pipe's bore up to 2 in, 80 mm long; at most 15 L, 3 L on a bike) or
  a J-pipe (at most 4 ft, 2 ft on a bike), tuned to the firing tone at the cruise speed, at a third or two thirds of the pipe
  (after the Y on a single exit);
- tailpipe: as now or 12 in longer;
- the head-to-tip length is kept (a longer muffler shortens the pipe); designs that leave under 150 mm of pipe are dropped.
  "What may change" follows the Quick tab's "What are you building" (full / cat-back: no header changes / axle-back: muffler,
  resonator and tailpipe only).

Not searched because they are not in the played sound: catalytic converters, tip shapes, reverse cones, shell noise.
Unequal primary lengths are not searched (the Headers tab has them; the search keeps equal lengths).

Stages (deterministic: a fixed enumeration order, ties broken by it; cancellable; one progress bar with steps and time left):

1. The design now at idle (no load: its manifold pressure, found as "Hear my exhaust" finds it, is used for every design's
   idle), cruise and the top; one design of each family (header layout x primary length x crossover) at cruise and the top,
   all on the Sound tab's grid; every design is then estimated from its family's run by moving each line by the ratio of the
   two lines' transfer matrices (`tgtTm`: the wave model's own elements from `wsndExt`, plane waves in [p; volume velocity],
   a constant-velocity source, Levine and Schwinger's open end, a little loss on side branches) and the packing's extra loss
   (`calcAbsorb`, as the wave runs do). (Tried and dropped: the family runs on a 40 mm grid, three times quicker, but it read
   the high lines differently from the 20 mm runs they were compared with and a round trip's own design fell to rank 1,168
   of 4,512; a third-octave smoothing of the transfer-matrix ratio, see 5.5.)
2. The best N (6, 12 or 24; at most half from one family) at idle (fixed manifold pressure), a steady cruise (half an
   atmosphere in the manifold, assumed road load) and full throttle at 0.9 x redline, on the Sound tab's grid, two runs at a
   time on background workers.
3. Refinement (optional): the best design's primaries 12 % longer and shorter (the 4-Stroke tab's own sizing at another
   tuning RPM), and for the best two a position (the resonator 25 % forward or back, else the tailpipe 6 in shorter or
   longer) on the side the transfer matrix calls better; a refinement is kept only if it scores better than its parent.

Every run is cached by its spec, speed, load and grid: a changed target or priority re-ranks at once, and a second search
reuses every run it can. Scoring: per quantity the distance to the target's band in its own unit over one step, averaged
over the speeds, then weighted by the priorities ("pitch matters most", "smoothness", "loudness", "no drone", or the owner's
own weights). The parts are always shown with the total; there is no "match %".

### How far each column can be trusted (shown beside it on the page)

- Pitch: the firing tone is exact; which multiple is loudest rests on the order balance, 7-14 dB RMS against the owner's
  recordings (round one), 4-10 dB on the strong orders of the F-100 302 (validation/f100-302).
- Burble: the direction of crossovers and 180-degree headers is the sources'; the size is within the order-balance error.
- Brightness: lines to 2.5 kHz only; rasp above about 3-4 kHz is not predicted; the model's slope ran steeper than the
  recordings (-6.6 against -3.4 to -5.1 dB per octave).
- Loudness: within 4-10 dB of OpenWAM on the default V8; never checked against a calibrated microphone.
- Drone: the frequency is the firing order (exact) against the pipe's resonances (wave model, a few per cent with the gas
  temperature); the level within the order-balance error.

## 5. Validation (run on this machine: two cores, the page in headless Chromium, two wave runs at a time)

Scripts: `tools/sound/target/validate.js CASE OUTDIR` (from `web/`), results as JSON and the listening files in the scratch
folder `target_ab/` (not in the repository). Every case below ran on the final code unless said; the RS 660 recording was read in place, never copied.

### 5.1 Round trips: a design synthesised, read back as the target, searched for

Design A is one of the search's own candidates; its three runs (the same speeds and loads as the search) were played as
"idle, a slow rev to the top" with no listening path (as a microphone on the ground: no ground comb), read back with the
cylinder count and the idle and top RPM given, and the search run from the design on the page (a different system).

| | V8 (LS3 Camaro, cross-plane, H-pipe, two-chamber) | four (Civic Si K20Z3, Tri-Y, glasspack) | RS 660 twin (270°, two-chamber) |
|---|---|---|---|
| speed read at idle / top (model) | 646 / 5,875 (650 / 5,900) | 797 / 7,184 (800 / 7,200) | 1,196 / 9,737 (1,200 / 9,800) |
| loudest order at idle / top, read (model) | 34 / 4 (34 / 4) | 2 / 2 (2 / 2) | 2.5 / 1 (2.5 / 1) |
| burble idle, dB, read (model) | -17.9 (-19.0) | -30 (-30, the floor) | -15.3 (-15.4) |
| slope top, dB/oct, read (model) | -3.9 (-3.3) | -7.4 (-6.8) | -1.8 (-1.7) |
| share above 1 kHz top, dB, read (model) | -12.0 (-12.0) | -26.3 (-40.8) | -6.5 (-6.4) |
| A against its own read-back target | 0.14 steps | 0.64 steps (the top end: noise above 1 kHz in a very dark design) | 0.04 steps |
| A's place in the screen | 121 of 7,712 | 14 of 1,600 | 105 of 111 |
| A run on the wave model (top 6) | no | no | no |
| best designs found, steps | 0.43, 0.58, 0.74 | 0.41, 0.43, 0.48 | 3.16, 3.22, 4.94 |
| the closest design | Y into one pipe, 2.87 in pipe, the Flowmaster case, 40 in primaries | Tri-Y, glasspack (5 in), 2.87 in pipe, 29.6 in primaries | 14.3 in primaries, 2.37 in pipe, a Cone Engineering 4.25 x 18 in slip-on |
| search time | 1,725 s | 269 s | 56 s |

What it shows. The reading is good where the sound is steady: on all three engines the idle and top speeds within 1 %, the
loudest order exact, the burble within 1.1 dB, the slope within 0.6 dB/oct and the share above 1 kHz within 1.7 dB, except
the four's very dark glasspack (-41 dB above 1 kHz in the model; the played sound's noise floor reads -26). Its cruise
anchor is not: in a driveway rev the middle speed is passed in under a second, between the cruise and top runs, so a
recording's "cruise" is shown but not scored (read back it gave 6 steps at that anchor). The search did NOT recover design
A in any of the three: the screen put it at 121 of 7,712, 14 of 1,600 and 388 of 444, outside the 6 designs run on the wave
model. On the four it found designs closer to A's card than A scores against its own read-back (0.41 against A's 0.64:
Tri-Y and a glasspack like A, other pipe and primaries), so an acoustically equivalent design came first there. On the V8 the
best was 0.43 steps, three times A's own 0.14, with a different crossover (a Y in place of the H): that round trip fails. On
the twin it fails badly: the best found is 3.2 steps against A's 0.04. (An earlier run of the twin, before the resonators were
held to buildable sizes, had a 52 L Helmholtz can in its candidates and found A with a larger pipe at 0.13-0.15 steps; with
the can limited to 3 L on a bike the screen placed A 105th of 111.) The cause is the screen (5.5): it ranks the designs of a family from one
wave run and a plane-wave transfer matrix, and that is not accurate enough to put a given design in the top 6 of thousands;
with 12 or 24 designs run it is more likely to.

### 5.2 Cross-engine: the RS 660 recording as the target on the LS3

(Run on the code before the last two changes, the primary-length families and the resonator size limit: 12 families, 4,512
designs. Every other case ran on the final code.)

Read with 2 cylinders given (the sieve could not infer them: the twin's in-between lines do not stand clear): 969 to 5,509
RPM, idle hold 1,170 RPM (the notes give 1,442 at 27.5-31 s; the recording's idle hunts, 5 % in round one, and its
tonal-to-noise ratio is low), top 5,426 RPM, loudest line 136 Hz (order 1.5, 1.5 x the 90 Hz firing tone), burble -10.2 dB
at idle, slope -2.1 dB/oct and -10.8 dB above 1 kHz at the top, drone candidates at 97 Hz (1,169 RPM) and 91 Hz
(5,469 RPM). The panel: "The target's pitch is below this engine's firing tone at the top: an exhaust can bring up the
orders below the firing order ... but the firing tone itself stays", and the missing note: "the best design's loudest line
at 5,900 RPM is 393 Hz, 1.5 octaves above the target's 136 Hz ... only fewer cylinders or lower RPM put the whole sound
that low". Ranking (wave model, 6 designs, 1,640 s): every design keeps the V8's firing tone on top (393 Hz) so pitch is
9.2 steps for all; the ranking is decided by the burble and brightness: #1 Tri-Y + Y into one 2.87 in pipe + two-chamber
(burble 0.0 steps, brightness 0.6), #2-3 true duals 1.87 in pipe + reducer cone + resonator (0.2-0.5, 0.7-1.3), then Y
designs that are too smooth (burble 6-7 steps). Sensible: the closest a V8 gets to a twin's character is to keep the uneven
orders and a mid brightness; it cannot get the pitch.

### 5.3 The owner's example: LS3 toward "high-pitched race"

2010-15 Camaro SS manual (LS3), Quick tab, 180 in head to tip, "Fill in every tab"; the design now is Quick's: per-bank
4-1 headers (35.8 in primaries), H-pipe 12 in after the collectors, 2.37 in pipe, the build sheet's 12.1 L resonator, a
Flowmaster 40 case (generic two-chamber inside), 26.4 in tailpipe. Target: the "high-pitched race" preset (loudest line
1,000-1,800 Hz at the top, 2-4 x the firing tone, burble -24 to -15 dB, slope +5 to +25 dB/oct, -4 to 0 dB above 1 kHz,
103-107 dB(A) at the top). 7,712 designs in 20 families; 43 screen runs, 18 + 6 wave runs; 1,095 s.

The panel: firing tone 43 / 133 / 440 Hz at 650 / 2,000 / 6,600 RPM; "An exhaust cannot change that, but it can move the
emphasis to a higher multiple: the 2nd at 880 Hz and the 3rd at 1,320 Hz at redline ... Only the engine changes the firing
tone: 15,000 RPM on these 8 cylinders, or 19 cylinders at 6,600 RPM, would put it at 1,000 Hz."

| # | design | total | pitch | multiple | burble | brightness | loudness | loudest line at 5,900 RPM |
|---|---|---|---|---|---|---|---|---|
| now | Quick's system (above) | 4.76 | 8.1 | 3.0 | 2.4 | 5.8 | 4.5 | order 4, 393 Hz |
| 1 | 4-1 per bank, primaries 12 % shorter (31.4 in, 797 mm); Y into one 2.37 in (60.2 mm) pipe 12 in (305 mm) after the collectors; 3.2 L Helmholtz at 34 in (865 mm); Spintech Pro Street (6 x 4 x 12 in); 26.4 in tail | 0.81 | 1.1 | 0.0 | 1.1 | 1.9 | 0.0 | order 9, 885 Hz (2.25 x firing) |
| 2 | 4-1, Y into one 2.87 in (72.9 mm) pipe; 3.2 L Helmholtz; Spintech 9000 Super Pro Street | 3.34 | 8.1 | 6.0 | 0.0 | 1.9 | 0.7 | order 4, 393 Hz |
| 3 | the same with a J-pipe in place of the can | 3.48 | 8.1 | 6.0 | 0.7 | 1.9 | 0.7 | order 4, 393 Hz |
| 4 | Tri-Y on each bank; H-pipe; reducer cone to a 1.87 in (47.5 mm) pipe; 2.9 L Helmholtz; no muffler | 3.49 | 8.1 | 3.6 | 1.6 | 2.8 | 1.4 | order 4, 393 Hz |
| 5 | the same with an X-pipe | 3.59 | 8.1 | 3.6 | 2.7 | 2.5 | 1.1 | order 4, 393 Hz |

Distance per quantity is in steps (2 semitones, 3 dB, 2 dB/oct); the page shows each row's target / design / difference.
Only #1 moves the emphasis: the model's loudest line at the top becomes order 9 (885 Hz) with the primaries 12 % shorter,
the primaries' own half-wave resonance (round four, B4: the same order 9 on the Mustang's primaries); the others keep the
firing tone on top. That is a prediction of the wave model's order balance (7-14 dB RMS against recordings), not checked
on a car. Level at the top: 104 dB(A) at 25 ft for #1, 89 for the design now (it has the most muffler). An earlier run of
the same case (before the primary-length families, with a smoothed screen) found a 4-1 + X-pipe + reducer cone + no
muffler + 40 in primaries design with order 12 (1,180 Hz, 3 x firing) on top at 0.69 steps: both the longer and the
shorter primaries can put a primary resonance on a high order; which one the screen finds depends on its estimates.

Against the literature the page cites (the Crossover and Headers tabs): in the final wave-run six, joining the banks (a Y,
an H or an X) and Tri-Y headers did smooth the burble, as cited, and the X was smoother than the H at idle (-24.7 against
-17.9 dB on the Tri-Y pair) but not higher in pitch: none of the crossovers alone moved the loudest line off the firing
order; only the primaries did. The 180-degree headers made each collector even (burble at cruise -63 dB in the first run,
the cited direction) but were not in the final six for this target. Megaphones / reducer cones appear in half the top
designs of the screen at every slider position (5.4): no clear effect on pitch in this model.

Listening files (scratch folder `target_ab/`, 48 kHz 16-bit mono, peak-normalised to 0.9, 9 s each: idle 2.5 s, a slow rev
to 5,900 RPM over 5 s, held 1.5 s; standing 6 ft behind the tips on asphalt, reverb and the engine layer off):
`ls_current.wav` (the design now), `ls_best_1.wav`, `ls_best_2.wav`, `ls_best_3.wav` (#1-#3 above), and
`ls_target_report.txt` (the target numbers, each design's parts and per-quantity distance, what the exhaust cannot
change).

### 5.4 Monotonic checks (the screen of the LS3 case, every design estimated, re-ranked at each slider position)

The LS3 case's screen (7,712 designs estimated, `validate.js mono`), re-ranked at each slider position; the top 20 described.

Deeper / higher, with only the pitch quantities weighted (pitch and which multiple leads):

| slider | -2 | -1 | 0 | +1 | +2 |
|---|---|---|---|---|---|
| mean loudest line at the top, top 20 (Hz) | 197 | 295 | 393 | 983 | 1,298 |
| ... as a multiple of the firing tone | 0.5 | 0.8 | 1.0 | 2.5 | 3.3 |
| smallest pipe (of 20) | 17 | 15 | 14 | 3 | 1 |
| megaphone / reducer cone | 13 | 13 | 12 | 5 | 7 |
| 180-degree headers | 0 | 0 | 0 | 0 | 0 |
| a crossover or Y (X / H / Y) | 0 / 6 / 4 | 1 / 5 / 2 | 0 / 4 / 0 | 8 / 6 / 0 | 6 / 7 / 7 |
| a straight-through or no muffler | 18 | 20 | 8 | 11 | 6 |

The pitch the ranking asks for moves monotonically with the slider (197 to 1,298 Hz, never back), which is what the slider
sets. The parts that get it there do NOT follow the literature the brief names: in this model smaller pipes, megaphones and
straight-through mufflers go with the DEEPER positions, 180-degree headers never enter the top 20, and the higher positions
are reached with crossovers and the primaries' length (the families with the primaries 12 % longer or shorter put a
primary resonance on order 8-12). With every quantity weighted (the race preset's other words held), the mean loudest line
still rises monotonically (270 / 388 / 413 / 924 / 1,323 Hz) and the features move about as above. So the ranking moves
in the direction the words ask, never randomly; which parts the model credits for it is the model's order balance (its
weakest figure), and the screen's per-design estimates behind it are coarse (5.5).

"No drone at 2,000 RPM" (the strongest line under 200 Hz at 2,000 RPM, 25 ft, at most 70 / 75 / 80 dB; only the drone
weighted): a resonator tuned near the firing tone at that speed (133 Hz) is in 20 / 17 / 18 of the top 20 (80 % of all the
designs carry one), and the mean drone line of the top 20 is 67.4 / 71.9 / 76.3 dB against 96.7 dB for the top 20 of the
same target without the drone limit. Averaged over all designs, each resonator choice against none (93.8 dB): Helmholtz at
two thirds of the pipe 85.2 dB, at a third 89.8, the J-pipe at a third 90.0. The limit also pulls in the smallest pipe and
the Y into one pipe (20 of 20 at 70 dB): one smaller pipe radiates less at 133 Hz in this model.

### 5.5 The screen against the wave model

Eight designs of different families and mufflers (fixed choice; one of them its family's own run) were run on the wave model
at cruise and the top and compared with their screen estimates. Rank correlation (Spearman) of the seven totals against
the wave model's: 0.93 with the plain transfer-matrix ratio, 0.43 with the third-octave smoothing (mean absolute difference
1.5 and 1.6 steps); the plain ratio is the default. But quantity by quantity the screen is coarse: the loudest order agreed
in 2 of 14 (design, speed) pairs, the burble within a median 7.7 dB, the slope 3.1 dB per octave, the level 11.2 dB(A).
The screen is good enough to order families and broad choices, not to estimate one design's sound: that is why the best N
are run on the wave model before anything is shown as a design's sound, and why the round trips (5.1) did not always reach
their own design with N = 6.

### 5.6 Run times on this machine

One wave run (one speed, one design, 20 mm grid) took 8 s (default V8, open system, 3,000 RPM, full throttle) to about 40 s
(an idle with no load, which searches for the manifold pressure) on the default V8, and 20-60 s on the LS3 Camaro's
180 in system, two at a time. A search with 6 designs: 132 s (RS 660, 3 families), 269 s (Civic, 4 families), 1,640-1,725 s
(LS3, 12-20 families, 26-42 screen runs, 18 wave runs, up to 9 refinement runs). The screen of 4,512-7,712 designs by the
transfer matrix takes about 30 s on top of its runs. Runs are cached: a changed target or priority re-ranks at once.

## 6. What it cannot do

- **The firing tone.** An exhaust cannot change it; the panel says so in numbers, with the RPM or cylinders that would.
- **Rasp above about 2.5-3 kHz** is not predicted (the 1-D model's limit), so "raspy" can only be judged on the lines below it.
- **The screen is coarse** (5.1, 5.5): with 6 designs run of thousands, a given design is often not reached; 12 or 24 cost
  two and four times as long. The round trips did not recover their design A.
- **The order balance** (which multiple is loudest) is the model's weakest figure: 7-14 dB RMS against the recordings. A
  ranking that turns on one order being 3 dB above another is not to be trusted; a ranking that turns on pitch (the firing
  tone) or on a crossover's 10 dB off the burble is.
- **Reading a recording** follows the page's tracker; an engine whose in-between orders are weak (a V8 heard between both
  tips) reads at twice or half its speed unless its idle and top RPM are given. A recording's loudness is not used.
  Tonal-to-noise, fluctuation and roughness are shown, not scored.
- **Not searched:** catalytic converters, tip shapes, unequal primaries, the 4-Stroke tab's primary chambers, intake, engine
  noise; muffler insides are the page's generic layouts (catalogue parts' insides are not published).
- **Loads.** Idle at the design now's no-load manifold pressure, cruise at half an atmosphere (assumed road load), the top at
  full throttle; a recording is usually a no-load rev, so its level rise is not scored.
- Nobody has listened to the files.

## 7. Tests

New: `web/tests/target_ui.js`, 31 checks, 66-87 s (a tiny candidate set: two families, two mufflers, the 40 mm grid for
speed, the runs cached between stages): the preset's numbers and words, the mapping shown, a target number edited; the
engine panel's arithmetic (8 x 750 / 120 = 50 Hz, 133 Hz, 433 Hz; 16,500 RPM or 21 cylinders for 1,100 Hz; the 3rd multiple
1,300 Hz) and its crank text; a synthetic V8 recording read (idle 800 and top 4,000 RPM within 30 / 80, the loudest order 8 at
2 x firing, the burble put in recovered within 1.5 dB); the progress bar's name and steps, Cancel (stops, says so, keeps the
runs), a second run reusing the cache; the screen and the wave stage on 4 designs, ranked closest first; a new priority
re-ranking with no new runs; a constructed scoring case (0 on target, 2 steps for 4 semitones, 2 for 6 dB); the score's
parts and the per-quantity table shown, no "match %", the accuracy notes beside them; Why (part by part); Play (one 9 s clip)
and A against B level-matched (RMS ratio 1.000); Use this design (the line, the Crossover tab's X, the Mufflers tab filled, the
Sound tab then playing exactly the design's spec) and Undo (the line, the Crossover and Mufflers tabs back as they were);
the target kept under the new project key `tgt` (never the recording or the runs) and loaded back, an older project loading
unchanged; 400 px with no sideways scroll; every control in the tab order, the sliders labelled and spoken in words, Tab and
the arrow keys.

Then, one at a time on the final code (logs in the scratch folder): `wsndreal_ui` 51 pass (503 s), `wsnd_ui` 26 (89 s),
`rec_ui` 17 (22 s), `progress_ui` 34 (77 s), `jobs_ui` all pass (20 s), `jobfix_ui` 76 (14 s), `ui_ui` 312 (562 s),
`incremental_ui` all passed (184 s: no difference between the in-place and the full writes), `staleness_ui` 12 (80 s: every
input saved or listed).

The full suite once: `python3 tools/run_all_tests.py --suite web,parity --no-build -j 2 --skip-slow`: 152 tests, 145 passed,
0 failed, 0 flaky, 7 skipped (the host program, OpenWAM and the F-100 runs are not here, as in round four), 2,823 s.

## 8. Files

- `web/index.html`: the block "Design to a target sound" (TGT, TGT_MAP, TGT_PRESETS, TGT_ACC, tgtFrames, tgtCoarse,
  tgtSieve, tgtOrdFrames, tgtQuant, tgtFluctRough, tgtFixTrack, tgtReadAudio, tgtLines, tgtLA, tgtDrone, tgtModelCard,
  tgtFromCard, tgtCardSlim, tgtFromDesc, tgtDist, tgtScore, tgtCtx, tgtLayouts, tgtQ, tgtSpec, tgtTm, tgtShift, tgtXo,
  tgtMufCases, tgtCandidates, tgtWords, tgtRep, tgtCardShift, tgtJobsFor, tgtRun, tgtSearch, tgtScreenTarget, tgtCard,
  tgtRank, tgtWhy, tgtEngine, the section's HTML and handlers, tgtPlay, tgtUse, tgtUndo, tgtLoad, the microphone); hooks:
  `html+=tgtSection(sp)` in the Sound tab after "Hear the model", `PROJ_UI.tgt`, `PROG_DEF.tgt` / `tgtrec`.
- `web/tests/target_ui.js`.
- `tools/sound/target/lib.js`, `validate.js`, `report.py`.
- `docs/SOUND_TARGET_2026-11-22.md` (this note), `PROGRESS.md`.

## Round two (2026-11-23): making the search find the right design

Round one's validation failed where it matters: in round trips (a design A synthesised, its sound read back as the target,
the search run from another design) A was not recovered on the V8 (A 121st of 7,712 in the screen) or the RS 660 (105th of
111), and the cause measured was the screen (one coarse wave run a family plus the line's transfer matrix). This round
measured the screen against the wave model on a benchmark, tried the options the brief lists, and replaced the screen with
the wave model itself: full runs at the top and cruise (their cycles are short), a short run at idle, chosen by a local search
with a lower bound so that the expensive idle is run only where it can matter. Code: the `tgt*` block (new: `tgtRunG`,
`tgtShortRun`, `tgtWorkerSrc`, `tgtSlim`, `tgtCx`, `tgtCachePut`, `tgtSrcFit`, `tgtSrcLev`, `tgtSrcCard`, `tgtPackFn`,
`tgtDims`, `tgtAnchFor`, `tgtSpace`, `tgtPolicy`, `tgtPolicyNext`, `tgtLB`, `tgtGuide`, `tgtLiveHtml`, the new `tgtSearch`
in place of round one's), tools `tools/sound/target/bench.js`, `analyze.js`, `simsearch.js`,
`roundtrip.js`, `physics.js`. Every number below was run on this machine (two cores, shared through this round with another
job that kept both cores busy: times are as measured, not best case). No calculation, default, input id, project key, URL hash
or host call of the rest of the page changed; the solver is untouched (the search asks it for fewer cycles at idle).

### R2.1 The benchmark (`bench.js`, cached on disk, keyed by design)

For each engine the designs of the search's own candidate set (`tgtCandidates`, unchanged): each family's representative
(the one round one's screen ran), three base designs and each of them changed one dimension at a time through every value
the search has (header layout and primary length, crossover, pipe, cone, muffler, resonator and its place, tailpipe; two
bases on the V8, to save time), and a few at random; on the RS 660 (111 candidates) every design. Each is run on the wave
model at the search's idle (the design now's no-load manifold pressure), a steady cruise (2,000 RPM, half an atmosphere) and
full throttle at 0.9 x redline, on the Sound tab's 20 mm grid ("full runs": the ground truth), and as short runs in several
recipes. One line per run in `bench_ENGINE.ndjson` in the scratch folder: the run's lines (levels and complex amplitudes),
levels, gas temperature, solver cycles and time. Engines: the LS3 Camaro (cross-plane V8, Quick tab, 180 in head to tip; 7,712
candidates in 20 families), the Civic Si K20Z3 (inline four, 150 in; 1,200 in 4 families), the RS 660 (270-degree twin, 80 in;
111 in 3 families).

| | RS 660 | four | V8 |
|---|---|---|---|
| designs with full runs | 111 (all) | 65 | 32 (one base: its 22 one-at-a-time designs, families' own, two cone pairs) |
| full run: idle / cruise / top, s (solver cycles) | 6.1 / 2.9 / 1.4 | 39.7 / 17.9 / 6.7 (15 / 13 / 11) | 205 / 92 / 32 (15 / 14 / 11) |
| short idle run (5 cycles cold, up to 4 more, 2 recorded), s (cycles) | 5.0 | 16.0 (6, warm from cruise) | 105 (8) |

### R2.2 What the round-one screen gets wrong, and why

Each surrogate's card against the design's own full runs, on the designs it did not run itself (medians of the absolute
error; "loudest order right": the same strongest half order as the full runs):

| engine, surrogate | loudest order right idle / cruise / top | burble error idle / cruise, dB | slope error cruise / top, dB/oct | share above 1 kHz error, dB | level error idle / cruise / top, dB | round trip on the benchmark: each design as the target, its place (median, 90th percentile), in the top 3, rank correlation |
|---|---|---|---|---|---|---|
| RS 660, round one's screen | - / 5 of 108 / 15 of 108 | - / 6.0 | 1.1 / 2.6 | 4.0 | - / 11.7 / 7.8 | 45 %, 83 %, 10 of 111, 0.17 |
| RS 660, two-load source (z2) | 38 / 19 / 14 of 108 | 1.3 / 4.2 | 1.9 / 2.2 | 3.3 | 6.2 / 4.3 / 3.6 | 40 %, 84 %, 16 of 111, 0.24 |
| RS 660, three-load least squares (z3) | 28 / 24 / 11 of 108 | 2.3 / 2.2 | 1.4 / 2.1 | 3.4 | 7.0 / 4.6 / 4.1 | 35 %, 83 %, 6 of 111, 0.20 |
| RS 660, the new screen | 101 / 111 / 111 of 111 | 0.1 / 0.0 | 0.0 / 0.0 | 0.0 | 0.2 / 0.0 / 0.0 | 0 %, 0 %, 111 of 111, 1.00 |
| four, round one's screen | - / 5 of 61 / 35 of 61 | - / 0.0 | 4.6 / 2.8 | 6.5 | - / 17.2 / 10.6 | 16 %, 69 %, 16 of 65, 0.62 |
| four, two-load source (z2) | 26 / 10 / 40 of 61 | 0.0 / 0.0 | 2.1 / 3.0 | 5.7 | 15.9 / 7.1 / 3.2 | 19 %, 67 %, 13 of 65, 0.62 |
| four, the new screen | 56 / 65 / 65 of 65 | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 | 2.0 / 0.0 / 0.0 | 0 %, 0 %, 65 of 65, 1.00 |
| V8, round one's screen | - / 3 of 21 / 13 of 21 | - / 12.6 | 1.8 / 1.3 | 2.8 | - / 11.3 / 6.4 | 10 %, 84 %, 16 of 32, 0.56 |
| V8, two-load source (z2) | 2 / 10 / 11 of 17 | 7.6 / 7.4 | 1.9 / 2.2 | 4.1 | 24.2 / 6.3 / 4.6 | 3 %, 87 %, 20 of 32, 0.65 |
| V8, three-load least squares (z3) | 3 / 11 / 14 of 17 | 7.1 / 5.4 | 1.8 / 2.8 | 4.1 | 27.5 / 5.3 / 2.6 | 0 %, 48 %, 21 of 32, 0.73 |
| V8, the new screen | 15 / 22 / 22 of 22 | 1.5 / 0.0 | 0.0 / 0.0 | 0.0 | 0.9 / 0.0 / 0.0 | 0 %, 0 %, 21 of 22, 0.97 |
| V8, the new screen with 4 idle cycles recorded (tried) | 15 / 24 / 24 of 24 | 1.1 / 0.0 | 0.0 / 0.0 | 0.0 | 0.7 / 0.0 / 0.0 | 0 %, 4 %, 24 of 24, 0.98 |

(The four fires evenly: its burble sits at the -30 dB floor in every design, so its burble errors are 0 by construction. The
new screen's cruise and top are the full runs themselves, so their errors are 0 by construction; what it adds is the idle's
short run, and what it costs is in R2.4.)

Per search dimension, from the one-at-a-time pairs (the change the wave model gives against the change the surrogate
estimates; the four, round one's screen): the muffler is the worst (22 pairs: the loudest order right after the change in
11 of 44 (pair, speed), the share above 1 kHz off by a median 9.7 dB, the level by 9.2 dB; the new screen: 61 of 66, 1.7 dB,
0.8 dB), then the header layout and primaries (9 of 18; 26 of 27), the pipe size (3 of 12; 15 of 18), the resonator (4 of 12;
18 of 18), the cone (1 of 4; 6 of 6). On the V8 (one base, round one's screen): the muffler again worst (the loudest order
right in 2 of 16, the level off by 14.9 dB), then the resonator (3 of 6; the burble off by 14.2 dB, the share above 1 kHz by
11.8), the pipe (2 of 4; the burble off by 18.8 dB), the crossover (3 of 6; the burble change's sign right in 1 of 3) and the
tailpipe (0 of 2); the header layout and primaries came out best (8 of 8): each is a family of its own, run on the wave model.

Why the round-one screen fails, from these numbers:

1. **The loudest order is a step quantity.** It is the strongest of lines that are often within a few dB of each other; the
   screen's line levels are off by 4 to 17 dB (median, per design), so the winner flips. Every quantity the targets score
   most (the pitch and which multiple leads) rests on it.
2. **The source is not a constant velocity.** The screen moves each line by the ratio of the two lines' transfer matrices with
   the source held fixed; the level errors (8 to 17 dB) fall to 3 to 7 dB when a source impedance is fitted from two or three
   runs of the family (the two-load method, R2.3 a), so much of the level error is the load's effect on the source. But the
   loudest order hardly improves: what is left is the line's own response.
3. **The line's response in the wave model is not the plane-wave transfer matrix.** The worst parts are the mufflers (the
   wave model's chambers, baffle holes and perforated slices with the flow through them, and the packing's loss at the
   run's own gas and flow) and the primaries and header layout (they change the source itself: a separate family, but each
   family has one run): the transfer matrix has no mean flow, no losses at the area changes, one gas temperature for the
   whole line, and lumped side branches.
4. **No idle run.** The screen ran cruise and the top only and scored the idle's burble with the cruise's; a recording's target
   scores the idle only.
5. **The six designs run on the wave model were chosen by those estimates**, so a design the screen ranks 100th never got a
   wave run (round one's round trips).

The crossover's half-order content (both banks' phases) is in the V8's per-dimension line above; in the new screen both banks
are in the wave run by construction.

### R2.3 The options tried, their accuracy and cost

- **(a) A source with an impedance from two or more runs of a family** (`tgtSrcFit`: at each half order u = Ps / (Zs D + B),
  Ps and Zs complex, fitted by least squares to the runs' complex tip lines; the multi-load method for an acoustic one-port:
  H. Bodén, "On multi-load methods for determination of the source data of acoustic one-port sources", J. Sound Vib., 1995;
  L. Desmons, J. Hardy, Y. Aurégan, "Determination of source impedance of internal combustion engines", Institute of
  Acoustics proceedings; the engine-exhaust source as Munjal's Acoustics of Ducts and Mufflers treats it. The two papers'
  titles were looked up for this note, not read in full; the fit here is the textbook linear one-port). Two runs a family (z2) or three (z3): the level
  error falls from 8-17 dB to 3-7 dB, the loudest order improves a little (RS 660 top 15 to 14 of 108; the four top 35 to 40 of
  61), the round trip's rank correlation stays 0.2-0.6. Cost: one or two more runs a family and speed. Not enough; kept only
  to order a design's neighbours in the local search (it costs nothing there: the runs are the search's own).
- **(b) Per-bank sources with phase.** Not built: the model's tip line already sums both banks, the failures above are as bad
  on the single-collector twin and four as on the V8, and the new screen runs both banks in the wave model itself.
- **(c) Coarse-grid wave runs as the screen.** 30 mm, short: on the RS 660 6 of the first 20 designs' runs broke (the state
  went non-finite; one never returned, which is why the runs now have a watchdog, `TGT_WD`, and a broken state is not carried
  on); on the 14 that ran the loudest order agreed in 14 / 13 / 12 of 14, the slope at the top within 1.5 dB per octave and the
  share above 1 kHz within 1.6 dB, at about a third of the time. Not adopted (round one's 40 mm screen had put its own design
  1,168th). The search's runs are on the Sound tab's grid.
- **(d) Successive halving.** Adopted, as two stages per design: the top (and cruise) on full runs first; a lower bound of the
  score from them (`tgtLB`: what is known, the rest counted as on target); the idle (the costly run: an idle cycle of the V8 is
  about 9 times a top cycle) only if the bound can still put the design among the best K (the final N plus 2, at least 5).
  Then the best on full runs at every speed. How many designs it stopped early is in each round trip below.
- **(e) A local surrogate over continuous lengths.** The search has no continuous dimension (the resonator at a third or two
  thirds, the tailpipe as is or 12 in longer, the primaries 12 % either way). Tried instead: an empirical main-effects model
  (each line part's change measured once against its family's own run, in dB per half order, added up for the others): on
  the RS 660's 18 designs it could predict, the loudest order right in 3 / 6 / 2 of 18. Not adopted.
- **(f) Warm starts.** A neighbouring design's converged state belongs to its own pipes (another pipe, muffler or cone is
  another mesh), so it cannot start another design without a solver change. Within a design the speeds are chained (the top,
  then cruise, from its state, on one worker). Tried for the idle from cruise's state (r20): 3.5 s against 5.0 s cold on the
  RS 660, but the idle's loudest order agreed with the full run in 80 of 111 against 101 of 111 cold, so the idle starts cold.
- **(g) Two workers and a cache.** Two runs at a time (the machine's two cores); every run kept for the session in `TGT.cache`
  (at most `TGT_CACHE_MAX` = 600 runs, about 0.1 MB for a full run with its playback cycle and 10 kB for a short one; past
  it the oldest full runs go first). A changed target or priority re-ranks both the short and the full runs at once.

The short-run recipes measured against the full runs (RS 660, all 111 designs; the loudest order right at idle / cruise /
top, burble at idle, level at idle; time of the idle run):

| recipe | loudest order | burble, dB | level, dB | idle run, s |
|---|---|---|---|---|
| s20: 5 cycles cold, up to 2 x 2 more, 2 recorded | 101 / 101 / 106 | 0.1 | 0.2 | 5.0 |
| q20: 4 cold, up to 2 more, 1 recorded | 96 / 91 / 99 (of 108) | 0.1 | 0.3 | 5.0 |
| r20: s20 run top first, the idle last from cruise's state | 80 / 99 / 110 | 0.4 | 0.5 | 3.5 |
| full run | (the truth) | | | 6.1 |

On the four, r20's top read the slope 2.8 dB per octave off the full run (two recorded cycles do not average out the open
end's cycle-to-cycle variation in the high lines) at no saving (7.5 s against 6.7 s for the full run), so the screen runs the
top and cruise as full runs (then cached for the last stage) and only the idle short (s20, cold): "the new screen" above.

### R2.4 The new search (`tgtSearch`, `tgtPolicy`, `tgtPolicyNext`, `tgtLB`)

1. The design now on full runs: its no-load idle (as "Hear my exhaust" finds it; its manifold pressure is every design's
   idle), then cruise and the top.
2. The screen of a design is the wave model: the speeds the target scores (`tgtAnchFor`: a recording's target scores the idle
   and the top; a description's all three), the top and cruise as full runs, chained on one worker; then, if the lower bound
   from them can still put the design among the best K (the final N plus 2, at least 5), the idle as a short run (5 cycles
   from cold, up to 4 more until the volumetric efficiency settles within 1 %, 2 cycles recorded: `tgtShortRun`). A design
   stopped there keeps its bound and is not searched around.
3. Which designs: a space of at most 150 designs (or 1.3 x the budget) is run whole (the RS 660: 111 designs). A larger one by a local search
   (`tgtPolicyNext`, pure, so that `simsearch.js` plays it on the benchmark's cached runs): one design of each family; the
   transfer-matrix estimate's best three from different families (spaces of up to 2,000 designs: past that the estimate of
   every design would hold the page up); then in turn (i) the best design not yet searched around has each of its parts
   changed one at a time through every value the search has (`tgtSpace`: where the exact change does not exist, e.g. a cone the
   new pipe does not need, the design with the new value and the fewest other parts different, at most two), the most
   promising first by the family's fitted source (R2.3 a), and (ii) the best four recombined (the header and crossover of one
   with the line of another: source and filter). It stops when the best 5 have all been searched around (settled) or the
   budget is spent. The budget counts runs by their nominal cost (a cycle's length: idle RPM over the run's RPM), in designs'
   worth of all the speeds the target scores: Quick 20, Normal 40, Thorough 120 (`TGT_DEPTH`, the new select "How hard to
   search"; the four's first three round trips below ran with an earlier Normal of 90).
4. The best on full runs at every speed (for the ranking and for Play): at least 3, then up to N (6, 12 or 24, as before) plus
   2 with "Two more on full runs" (the old "Refine" select, kept with its project key), but only those within 0.5 steps of the
   best on the screen (`TGT_GAP`), which agrees with the full runs to a tenth of a step on the benchmark. They are ranked by the
   full runs.

The local search on the benchmark (`simsearch.js`, RS 660, every one of its 111 designs as A, A's full-run card as the target,
success A or a design within 0.1 steps of it in the top 3 of the final 8): one-part changes alone found it in 68 of 111 with a
budget of 25 designs, 80 with 40, 88 with 60; adding the recombination step changed nothing on this space (three families,
so little to recombine), and searching around the best 8 in place of 5 brought 88 to 100 of 111 at 60 (the search keeps 5:
each more costs a neighbourhood, 15 to 22 designs). A "guide" that makes the pitch parts continuous (`tgtGuide`: how far the wanted order is under the loudest, in
3 dB steps) helped at 40 (89 against 80) and hurt at 25 (62 against 68): not used. The loudest order is a step quantity, and
one-part changes can be trapped; that is why small spaces are run whole.

### R2.5 Reading a recording: two fixes found by the round trips

Two of the four's round trips read back a target with no top of the revs: quiet designs (a Helmholtz can and a chambered
case) whose 1.5 s hold at 7,200 RPM the tracker followed as 2,400 RPM (a third: every line of the true speed under the comb's
top order is also a line of a third of it), which the octave check then put at 600 RPM. With the idle and top given, the
reader now puts each hold on the nearest of the given speeds by an octave (as before) or an octave of three times or a third
of the speed read (`tgtFixTrack`; a hold that fits both, as 2,400 does for 800 and 7,200, goes with the speed read in the
second before it); before the first hold and after the last, where the speed expected is the given one, a frame is put the
same way (a third design held its 7,200 RPM top for 1.2 s, too short to count as a hold, and was read at two thirds of it);
on the rise between them only octaves, as before. (Tried and dropped: a list of fixed ratios from 1/4 to 4, which read the 180-degree V8's idle, tracked at 8
times its speed, as its top; and raising the tracker's range to the given top, which let that idle lock at 8 times.) A recording whose top is still not followed says so ("the top of the revs is left out of the
target: only the idle is scored"), where it used to score the idle alone without a word.

### R2.8 Speed and feel

- **Progress and time left.** One bar ("Sound target search"), in per cent: the work done is the time of the runs finished;
  the work left is the screen's budget still unspent at the rate it has been spent so far (designs stopped early cost less)
  plus the final full runs at each kind of run's mean time on this machine so far. Because the local search may settle before
  its budget, the time left is an upper bound and can drop.
- **Best so far.** While it runs, "Best so far on the short runs" lists the five closest designs found, re-ranked as each run
  finishes (redrawn at most twice a second), with how many designs were tried, run at every speed, stopped early, and how much
  of the budget is spent; the full-run results appear below it one by one in the final stage.
- **Cancel** stops the workers at once and keeps everything found: the list, the full-run results and every run in the cache;
  running it again repeats nothing already run.
- **A changed target or weights** re-ranks the short-run list and the full-run results from the cache (2 ms in the test); a
  new search with the new target reuses every cached run (a changed target can steer the local search to designs not yet
  run, which then cost their runs).
- **The cache** holds at most 600 runs a session (`TGT_CACHE_MAX`; about 0.1 MB a full run with its playback cycle, 10 kB a
  short one): past it the oldest full runs are dropped first, then the oldest short ones.
- **Robustness.** A run whose state goes non-finite returns at once as failed (on a 30 mm grid one used to hang); a run that
  sends nothing for 7 minutes (`TGT_WD`) is given up, its worker replaced, and the search goes on.

### R2.9 What is still unreliable

- **The wave model's order balance** is unchanged and is still the figure everything rests on (7 to 14 dB RMS against the
  owner's recordings, round one): the search now finds what the model says is closest, reliably; whether a real car sounds
  that way is as uncertain as before. Nobody has listened to the files.
- **Reading a recording back** limits the round trips more than the search does: A's own distance to its read-back target
  was 0.0 to 1.2 steps (a very dark design's top end reads at the played sound's noise floor; a 180-degree V8's idle has
  almost no half orders to track), and an "equivalent" design within that distance is counted a success. The tracker can
  still lock onto a sub-multiple of the speed where the idle and top are not given.
- **Local search on a large space** can be trapped: the loudest order is a step quantity, and the round trips' A itself was
  found less often than an equivalent design (table above). Thorough (120) searches around more designs; the small spaces
  (up to 150 designs) are run whole.
- **Time.** On this machine, shared with another job through the round, a V8 search took far longer than 10 minutes (table
  above): the V8's 180 in system at 650 RPM is the slowest run the page makes (an idle cycle about nine top cycles). Quick
  (20) is for a first look; its accuracy was not measured separately on the V8.
- **The screen's estimate** (the transfer matrix with a fitted source) only orders a design's neighbours; it is not shown as
  any design's sound. Why now shows the wave runs of the in-between designs the search ran, and says where one was not run.

### R2.7 The physics-direction checks: the wave model, part by part, against the literature the page cites

Round one found that in its screen smaller pipes and megaphones went with the deeper settings and 180-degree headers never
reached the top 20 for "higher". The screen was too coarse to say (R2.2), so here is the wave model itself, one part changed
at a time from one V8 base design (the LS3 Camaro: per-bank 4-1 headers, H-pipe 12 in after the collectors, 2.37 in pipe,
the muffler now, no resonator), full runs at idle 650, cruise 2,000 and the top 5,900 RPM (`physics.js`; the loudest line at
the top is the firing tone, order 4, 393 Hz, in the base):

| part changed | loudest line at the top | burble idle / cruise, dB | slope at the top, dB/oct | share above 1 kHz, dB | level top / cruise, dB(A) |
|---|---|---|---|---|---|
| 180-degree headers | unchanged (393 Hz) | -9.0 / -18.5 | +14.9 | -2.9 | +3.6 / +5.6 |
| Tri-Y on each bank | unchanged | -2.3 / +13.5 | -2.8 | -3.7 | -0.5 / +1.8 |
| primaries 12 % shorter | unchanged | +1.5 / -1.0 | -0.9 | -1.9 | +1.2 / +6.5 |
| primaries 12 % longer | unchanged | +2.3 / -4.4 | -1.1 | -5.1 | +1.7 / -2.2 |
| smaller pipe, 1.87 in (47.5 mm) | unchanged | -3.9 / -15.5 | -0.3 | -4.1 | +6.6 / -14.5 |
| bigger pipe, 2.87 in (72.9 mm) | unchanged | -1.9 / -5.5 | -3.1 | -1.0 | +7.6 / +3.5 |
| a cone into the pipe (seven pairs on the benchmark) | unchanged in all | -7.1 to +3.9 / -0.9 to +13.3 | -0.9 to +1.5 | -0.1 to +7.5 | -2.7 to +0.6 / -6.7 to -0.8 |
| no muffler | down an octave (197 Hz) | +12.3 / +2.8 | +3.2 | +7.9 | +12.7 / +0.1 |
| straight-through packed (glasspack) | down an octave | +8.3 / -2.9 | -19.3 | -20.0 | +5.3 / -0.8 |
| three-pass | down an octave | -9.0 / -13.3 | +8.4 | +11.0 | +1.6 / -1.1 |
| three-chamber | unchanged | +6.8 / +0.9 | -8.8 | -16.1 | -1.7 / -10.1 |
| H-pipe to X-pipe | unchanged | +9.6 / +1.6 | +0.1 | -0.5 | +0.6 / -2.0 |
| H-pipe to none | unchanged | +12.2 / +0.9 | -2.0 | -2.3 | +3.0 / +0.6 |
| H-pipe to a Y into one pipe | unchanged | -9.0 / +4.5 | +4.5 | +4.8 | +14.0 / -12.2 |
| Helmholtz can / J-pipe | unchanged | -5.8 to +2.6 / +13.0 to +23.6 | -1.7 to +0.5 | -2.5 to -1.5 | about 0 / -10.3 to -8.2 |
| tailpipe 12 in longer | down to order 3 (295 Hz) | +7.1 / +10.4 | -0.8 | -2.3 | -0.8 / -10.7 |

Against the sources the page cites (the Headers and Crossover tabs: a 180-degree header evens each collector's pulses;
an X joins the banks more than an H; smaller pipes, megaphones and straight-through mufflers are the brighter, raspier,
"higher" choices in the common telling):

- **Agrees:** 180-degree headers smooth the burble (-9 dB at idle, -18.5 dB at cruise) and brighten the top hard (+14.9 dB per
  octave); joining the banks (H to none adds 12 dB of burble at idle); no muffler and a cone brighten the top; the Y into one
  pipe smooths the idle.
- **Disagrees:** **no single part moves the loudest line at the top above the firing tone**: the "higher pitch" that the
  literature credits to 180-degree headers and small pipes is, in this model, brightness (the slope and the share above
  1 kHz), not a new loudest line; a smaller pipe makes the top *darker* (-4.1 dB above 1 kHz); a straight-through packed
  muffler is the *darkest* change of all (-19.3 dB per octave, -20 dB above 1 kHz: the packing's loss, applied to the run at
  its gas and flow, takes the high lines down; the rasp people hear from straight-throughs is largely flow noise above the
  model's 2.5 kHz, which it does not predict); on this base the X-pipe has more burble at idle than the H (+9.6 dB), where
  round one's Tri-Y pair had it smoother (-24.7 against -17.9 dB): the X's effect depends on the base in this model.
- These are findings for the sound model, not for the ranking: the search ranks by the model, and its rankings follow the
  model's answers. Not checked against recordings of the same parts; the order balance under them is the model's weakest
  figure.

The slider, on the benchmark's 32 V8 designs ranked by their full runs with only the pitch weighted: the mean loudest line at
the top of the closest ten is 285 / 393 / 393 / 393 / 393 Hz at -2 to +2. No benchmark design puts the loudest line above the
firing tone at 5,900 RPM, so "high" and "very high" cannot separate them on pitch; at -2 the closest ten include the designs
whose muffler drops it an octave. (The LS3 race search below searched far more designs.)

### R2.10 The owner's example again: LS3 toward "high-pitched race", with the new search

The same case as 5.3 (2010-15 Camaro SS manual, Quick tab, 180 in head to tip, the "high-pitched race" preset), the default
search (Normal, 40): 70 designs tried on the screen (27 run at every speed, 43 stopped at the faster speeds), the best 8 on full
runs, 5,945 s on this machine (with two other jobs of this round and another agent's on the two cores).

| # | design | total | pitch | multiple | burble | brightness | loudness | loudest line at 5,900 RPM |
|---|---|---|---|---|---|---|---|---|
| now | Quick's system (5.3) | 4.75 | 8.1 | 3.0 | 2.4 | 5.8 | 4.5 | order 4, 393 Hz |
| 1 | **180-degree headers**; Y into one 2.37 in (60.2 mm) pipe 12 in (305 mm) after the collectors; reducer cone 4.41 to 2.37 in (112 to 60 mm) x 14.6 in (371 mm); three-pass case 9.75 x 4 x 19 in; 26.4 in tail | 1.41 | 0.0 | 3.0 | 2.0 | 0.8 | 1.2 | order 12, 1,180 Hz (3 x firing) |
| 2 | per-bank 4-1; Y; reducer cone to 2.87 in (72.9 mm); three-pass | 1.44 | 0.0 | 3.0 | 1.5 | 2.6 | 0.1 | order 12, 1,180 Hz |
| 3 | per-bank 4-1; Y; reducer cone to 2.37 in; three-pass | 1.50 | 0.1 | 3.0 | 0.6 | 1.8 | 1.9 | order 10, 983 Hz |
| 4 | per-bank 4-1; X-pipe; reducer cone to 2.37 in; three-pass | 1.50 | 0.1 | 2.0 | 1.0 | 1.7 | 2.7 | order 10, 983 Hz |
| 5 | per-bank 4-1; H-pipe; reducer cone to 2.37 in; three-pass | 1.51 | 0.0 | 2.0 | 1.0 | 1.8 | 2.7 | order 12, 1,180 Hz |

All five put the loudest line at the top inside the target's 1,000-1,800 Hz band or just under it (983 Hz), at 2.5 to 3 x the
firing tone; what keeps them from 0 is the multiple at cruise (the target asks for 2-4 x there too; every design keeps the
firing tone on top at 2,000 RPM) and the burble. **180-degree headers come first.** The three-pass case and the reducer cone
are in all five, with the banks joined (a Y, X or H): in this model it is that combination that lifts the emphasis (one part
at a time, none did: R2.7).

Listening files (scratch folder `target2_ab/`, as 5.3: idle, a slow rev to 5,900 RPM; 48 kHz, peak-normalised):
`ls2_current.wav`, `ls2_best_1.wav`, `ls2_best_2.wav`, `ls2_best_3.wav` (#1-#3 above), and `ls2_report.txt`.

**Not the best design in the space.** Round one's #1 for this case (4-1 per bank, primaries 12 % shorter, Y into one 2.37 in
pipe, a 3.2 L Helmholtz can at a third, the Spintech Pro Street case), re-run now on the full runs, scores **0.55** (loudest
line order 11, 1,082 Hz at the top; the multiple on target at cruise): better than the Normal search's 1.41. The local search did
not reach it: its loudest-order effect is a resonance of that primary length with that muffler, found by neither one part at a
time from the families' first designs nor by recombining the best.

The same case with Thorough (120) was **not completed**: stopped after 13,373 s (3.7 hours on the shared machine) with 233
designs tried and 107 of its 120 designs' worth of screen runs spent, before its final full runs, so it has no result to
report (the run saves its list only at the end). Whether Thorough reaches the 0.55 design is open.

### R2.6 Round trips: 15 cases (`roundtrip.js`)

Design A, one of the search's own candidates, run on the full wave model; its sound played as idle and a slow rev to the top
with no listening path, read back as the target with its cylinders, idle and top RPM given (a recording's target: the
loudest line and its multiple at the top, the slope and the share above 1 kHz at the top, the burble at idle); the search run
from the design now, nothing cached (A's own runs dropped), the default budget (Normal, 40). **A's own distance** is A's
full-run card scored against its read-back target: how far the reading moves it. **Success (the brief's test):** A, or a
design whose full-run card is within A's own distance (+0.05 steps) of the target ("acoustically equivalent" to A *as read
back*), in the top 3 of the full-run results. **Stricter, free of the reading:** the full-run results re-ranked against A's
exact card (what a perfect reading would give): one of that top 3 is A or within 0.15 steps of A's card. Times are the
search's own, on this machine shared through the round with other jobs (the load average was 3 to 8 on two cores).

| engine, case | design A | A's own distance | A in the full runs / the screen | first equivalent | success | stricter (A's exact card) | designs tried (all speeds / stopped early) | best found, steps | search time |
|---|---|---|---|---|---|---|---|---|---|
| V8 1 | 180-degree headers, true duals, two-chamber | 1.06 | not run / not tried | #1 | yes | n/a (run before this check) | 92 (37 / 55) | 0.09 | 5157 s (86 min) |
| V8 2 | X-pipe, megaphone into a smaller pipe, glasspack | 2.94 | not run / not tried | #1 | yes | n/a (run before this check) | 115 (33 / 82) | 1.07 | 3099 s (52 min) |
| V8 3 | H-pipe, Helmholtz resonator, the muffler now | 0.23 | not run / not tried | #1 | yes | no (0.16 / 0.26 / 0.26) | 97 (36 / 61) | 0.15 | 5911 s (99 min) |
| V8 4 | single exit (Y into one pipe), three-chamber, longer tail | 1.36 | not run / not tried | #1 | yes | no (1.05 / 1.08 / 1.23) | 94 (38 / 56) | 0.19 | 5873 s (98 min) |
| V8 5 | shorter primaries, true duals, no muffler, J-pipe | 0.10 | not run / not tried | #- | NO | yes (0.11 / 0.15 / 0.16) | 91 (37 / 54) | 0.15 | 4573 s (76 min) |
| four 1 | the header now, glasspack (round one A) | 0.91 | not run / not tried | #1 | yes | no (0.63 / 0.73 / 0.79) | 100 (27 / 73) | 0.36 | 1976 s (33 min) |
| four 2 | 4-into-1, two-chamber, Helmholtz resonator | 0.51 | #2 / #2 | #1 | yes | yes (0.07 / 0.07 / 0.13) | 114 (28 / 86) | 0.31 | 1681 s (28 min) |
| four 3 | cone into a smaller pipe, no muffler | 0.58 | not run / not tried | #1 | yes | no (0.47 / 0.51 / 0.53) | 116 (27 / 89) | 0.11 | 2110 s (35 min) |
| four 4 | three-pass, J-pipe, bigger pipe, longer tail | 0.10 | not run / not tried | #1 | yes | yes (0.09 / 0.14 / 0.18) | 92 (30 / 62) | 0.12 | 1359 s (23 min) |
| four 5 | 4-into-1, three-chamber, resonator, cone | 0.76 | not run / not tried | #1 | yes | no (0.19 / 0.23 / 0.23) | 90 (25 / 65) | 0.36 | 1539 s (26 min) |
| RS 660 1 | the header now, two-chamber (round one A) | 0.04 | #1 / #1 | #1 | yes | yes (0.00 / 0.04 / 0.06) | 111 (11 / 100) | 0.04 | 526 s (9 min) |
| RS 660 2 | shorter primaries, straight-through | 0.33 | #2 / #2 | #1 | yes | yes (0.01 / 0.23 / 1.62) | 111 (11 / 100) | 0.24 | 379 s (6 min) |
| RS 660 3 | longer primaries, no muffler, resonator | 0.03 | #2 / #2 | #1 | yes | yes (0.00 / 0.00 / 0.09) | 111 (11 / 100) | 0.03 | 422 s (7 min) |
| RS 660 4 | cone into a smaller pipe, two-chamber | 0.04 | #1 / #1 | #1 | yes | yes (0.00 / 0.24 / 0.25) | 111 (11 / 100) | 0.04 | 361 s (6 min) |
| RS 660 5 | bigger pipe, straight-through, J-pipe | 0.09 | #3 / #4 | #1 | yes | yes (0.00 / 0.00 / 0.01) | 111 (11 / 100) | 0.09 | 289 s (5 min) |

Summary. **By the brief's test: the V8 4 of 5, the four 5 of 5, the RS 660 5 of 5** (round one: none of three). The V8's
fifth (shorter primaries, true duals, no muffler, a J-pipe) fails by a hair: the best found is 0.15 steps from the read-back
target against A's own 0.10 + 0.05; against A's exact card that same list passes (0.11). **By the stricter test, free of the
reading: the RS 660 5 of 5 (A itself in the top 3 every time), the four 2 of 5, the V8 1 of 3 measured** (its first two cases
ran before the check was added). What the two tests together show:

- On the RS 660 (111 designs, run whole) the search finds A itself, first to third, in 5 to 9 minutes.
- On the four (1,200) and the V8 (7,712) the local search finds designs at least as close to the **read-back** target as A
  is, but A itself was found once (four 2, at #2) and never tried in most cases. Where A's own distance is large (0.5 to 2.9
  steps: dark designs whose top end reads at the played sound's noise floor, the 180-degree V8, the single exit), the
  "equivalent" it finds can be far from A's real card (four 1: 0.63 steps from A's exact card; V8 4: 1.05). So the reading,
  not the search, limits those round trips; and when the reading is near exact (V8 3, 0.23; four 4, 0.10) the search lands
  within 0.1 to 0.16 steps of A's own card without finding A.
- Time: the RS 660 5 to 9 minutes; the four 23 to 35; the V8 52 to 99 minutes, with the machine shared (load average 3 to 8 on
  two cores; the V8's full idle run took 205 s on average here, against 20 to 60 s a run for this car in round one, 5.6). A
  default V8 search does not fit in 10 minutes on this machine. The cost is the V8's idle (each idle cycle about nine top
  cycles) and its 20 families; Quick (20) spends half the screen's budget, but neither its time nor its accuracy was measured
  on the V8 here, so no claim is made for it. Thorough (120) on the LS3 race case: R2.10.

### R2.11 Tests

`web/tests/target_ui.js` (39 checks, 135 s alone, 213 s in the suite): the preset's numbers and words; the engine panel; a
synthetic V8 recording read; the search on a tiny space (two families, two mufflers, 40 mm grid): the bar's name and per cent,
the best so far shown and re-ranked while it runs, Cancel keeps what was found (list and cache), a second run repeats no
cached run, the small space run whole then its best on full runs, ranked; a new priority and an edited target re-rank the
short and full runs from the cache (2 ms, no new runs); **a round trip on the small space** (a design played, read back,
searched for, found first, from the cache); **the local search on a constructed case** (288 designs, a step in the score:
the best found in 55 tries, none twice, settled); **the lower bound** on a constructed case (never above the full score);
**the screen against the full runs** on the benchmark fixture `web/tests/fixtures/target_bench.json` (numbers only, 166 kB:
every benchmark design's full-run and screen card, RS 660 111, four 65, V8 22) with floors: the idle's loudest order in 60 %,
its burble within 2 dB, its level within 2.5 dB, each design as the target in the screen's top 3 in 85 % (measured: 91 / 86 /
68 %, 0.1 / 0.0 / 1.5 dB, 0.2 / 2.0 / 0.9 dB, 100 / 100 / 95 %); the score's parts, trust notes, Why (now from the wave runs),
Play, A/B, Use this design and Undo, the project key, 400 px, the keyboard, as before.

Then one at a time on this code (logs in the scratch folder `target2_ab/tests/`, the machine shared): `rec_ui` 0 failures
(48 s), `jobs_ui` all pass (35 s), `progress_ui` 34 (136 s), `wsnd_ui` 26 (135 s), `staleness_ui` 12 (148 s),
`incremental_ui` all passed, no difference between the in-place and full writes (337 s), `wsndreal_ui` 51 (1,092 s),
`ui_ui` 312 (669 s; a first run had its page closed under load in the field-edit timing part). The full suite was started once
and stopped at the coordinator's request after 136 of 153 tests: 124 passed, the rest skipped as in round one, one failed:
`wave_wasm` timed out at 900 s (the solver's WebAssembly check, untouched by this round, with three other jobs on the cores).

### R2.12 Files (round two)

- `web/index.html`, the `tgt*` block only (listed at the top of this section), plus the reader's `tgtFixTrack` and two notes;
  the engine panel's and the missing notes' advice now say what the wave model found part by part.
- `web/tests/target_ui.js`, `web/tests/fixtures/target_bench.json`.
- `tools/sound/target/bench.js`, `analyze.js`, `simsearch.js`, `roundtrip.js`, `physics.js` (new); `lib.js`, `validate.js`
  (`ls2`, `ls2t`), `report.py` (a prefix) changed.
- Scratch, not in the repository: the benchmark (`bench/`), round trips (`rt/`), `ls2_*.wav`, `ls2_report.txt`.

## Round three (2026-11-23): standard hearing measures, named targets, honest limits, loudness-matched listening

**In plain words.** The target score now uses the measures listening studies use, not the page's own figures: loudness in
phon (ISO 532-1, the standard loudness method), sharpness in acum (DIN 45692) for brightness, fluctuation strength in vacil for
the idle lope, and "firing-order dominance" (how many dB the firing tone stands over the loudest lower order) for muscle ↔
exotic. A step in the score is a difference a listener hears: 4 dB of loudness or dominance (one point of perceived force in
a listening test), 2 semitones of pitch, 20 % of lope, 0.2 acum of sharpness, 5 dB on a drone line under 200 Hz. Roughness is
shown but never ranks designs. There are now 26 named targets (the measured muscle and exotic LS3 sounds, the twin and boxer
from the owner's recordings, published cases, characters worked out from the firing pattern, the F1 references, and "sporty"
and "refined" as two separate targets), each saying what its numbers rest on. Before a search the page says what the exhaust
cannot do (the firing frequency at redline against the target's, in Hz and semitones: "cleaner and brighter, not higher"),
and after it says plainly how many steps the best design is still away. A/B and Play are matched by loudness, with the real
dB(A) difference beside them, and the page warns that phone and laptop speakers cannot play the drone and that quiet
playback makes bass seem weaker. Nothing was checked against a calibrated microphone or by a listener this round.

Code: `web/index.html`, the new self-contained block "SQM: standard sound-quality metrics" (before the `tgt*` block; window
`__sqm`), the named targets copied in from `validation/target-sounds/targets_draft.json` (`tools/sound/target/named_embed.js`),
and the `tgt*` block. Tests: `web/tests/sqm_unit.js` (new, node only), `web/tests/target_ui.js` (extended). Tools:
`tools/sound/target/metrics_bench.js`, `rank_compare.js` (no wave runs: they read round two's cached benchmark runs).
Fixture: `web/tests/fixtures/target_bench_m.json` (the benchmark's cards with the new measures, 311 kB). Report:
`validation/target-sounds/rank_compare_round3.json`. No solver, muffler model or sound-render code changed.

### R3.1 The metrics block, against the reference values (`node tests/sqm_unit.js [MOSQITO_DIR]`, 12-19 s)

Everything in pascals and dB re 20 µPa; the model's lines are moved to the listener (1/r, +6 dB hard ground) as before.

| Test (validation/sound-metrics/test_signals.json) | Result | Reference |
|---|---|---|
| L1-L3 tones (1 kHz 60 dB, 250 Hz 80 dB, 4 kHz 40 dB), from the signal and from the line | 4.100 / 14.723 / 1.585 sone (+2.0 / +0.5 / +2.3 %) | 4.019 / 14.655 / 1.549, ±5 % |
| L4 annex B.2 spectrum (needs MoSQITo's copy; run with it here) | 83.296 sone (0.0 %) | 83.296 |
| L5 pink-noise WAV (MoSQITo copy) | 10.559 sone | 10.498 |
| L6 lines vs signal path | 0.05 % apart | 5 % |
| L7 +10 dB | ×2.010 | ×2 |
| S: the 41 DIN 45692 noises generated as exact spectra at 4 sone | 41 of 41; worst 10.5 kHz narrow band 8.16 vs 8.55 acum (4.5 %) | ±5 % or 0.05 |
| S1-S5 seeded noise; S6 the 40 WAVs (MoSQITo copies) | all pass; WAVs 40 of 40, worst 4.9 % | |
| R1, R2 roughness 1 kHz | 1.000; 30-160 Hz worst 0.009 asper | ZF fig. 11.2, ±0.1 |
| **R3 roughness, carriers 125 / 250 / 500 / 8000 Hz** | **0.103 / 0.309 / 0.558 / 0.397: FAIL** (worst 0.231 at 125 Hz) | 0.334 / 0.471 / 0.672 / 0.436 |
| R4 unmodulated | 0.000 | < 0.1 |
| F1, F2 fluctuation strength | 1.000; 1-32 Hz at 70 dB 0.40 / 0.87 / 1.30 / 1.35 / 0.37 / 0.06, 6 of 6 within 10 % | Osses 2016 |
| T1-T5 tone-to-noise / prominence ratio (ECMA-418-1) | all within 0.5 dB (worst TNR 150 Hz +0.41 dB) | derived cases |
| K1-K7 K-weighting, LUFS, loudness range | all pass (coefficients to 5e-15) | BS.1770, EBU 3341/3342 |
| E1, E2 ISO 226:2023 | 64.24 / 98.35 / 99.74 dB; the 63 Hz playback case 48.28 phon | 64.2 / 98.3 / 99.7; 48.3 |
| B1-B3 boom, audible orders, lope window | pass | |
| not run | LT1-LT3 (time-varying loudness: the notes' recipe lacks the filter bank coefficients and decay details, so loudness of a changing sound is stationary loudness on 0.17 s frames), SII1 (no cabin estimate) | |

Totals: 39 of 40 run pass (7 skipped without the MoSQITo folder: L4, L5, S6, LT1-3, SII1; with it, L4, L5 and S6 pass too); R3
is a known failure (roughness only shows). Two choices to know about:
- **The bands of the third-octave bank** are a six-pole Butterworth response between the base-10 edges, not brick walls: the
  standard's own values include its filters' skirts (a 1 kHz tone at 60 dB puts 41.6 dB into the 800 Hz band). Brick walls read
  the tones 10-13 % low; with the skirts they are within 2.3 %.
- **The fluctuation and roughness rate weightings are fitted**, not published: the notes do not hold the models' filters, so
  each is a curve fitted through this model to the published 1 kHz reference points (as those models' filters were designed).
  F2 and R2 therefore check the implementation; what the model predicts by itself is the level dependence (fluctuation +30 %
  for +10 dB, the reference +25 %: passes) and the carrier dependence (roughness: fails, R3).

### R3.2 The score (`tgtScore`; round two's kept as `tgtScoreOld`)

| Part | What is scored now | One step | Round two |
|---|---|---|---|
| Pitch, multiple | as before | 2 semitones | same |
| Burble and lope | firing-order dominance D at cruise and the top; fluctuation strength at idle; a recording's burble at idle (no standard measure maps it) | 4 dB; 20 % (log ratio); 3 dB | burble 3 dB |
| Sharpness | DIN 45692 at cruise and the top | 0.2 acum | slope 2 dB/oct, share above 1 kHz 3 dB |
| Loudness | ISO 532-1 loudness level at 25 ft, ±2 phon dead band | 4 phon | dB(A), 3 dB |
| Drone | strongest line under 200 Hz at cruise, dB(C) | 5 dB over the cap | unweighted, 3 dB |
| Street test (new) | the street-legal panel's stationary test, one no-load run a final design | 4 dB(A) over 95 | — |
| Character (new, named targets) | order levels re the firing order; "perceived force" (+4 dB, +1 audible order, 50 Hz lower = 1 point); order changes against the design now | 4 dB; 1 point | — |

A dominance band that starts at 11 dB or more is open above: the model's 180° headers and X-pipes read 40 to 90 dB, cleaner
than any measured car (11-19 dB), so "cleaner still" is not counted as a miss. The description sliders map to the new
measures (the table is on the page): smooth/burble to D (the two LS3 measurements at -3..3 and 11..19 dB, steps of the same
size beyond) and the lope; bright to sharpness, its bands set from the model's own spread over the 208 benchmark designs (as
round one set its bands). Loudness is typed in phon; the presets got their old dB(A) + 12 (the median gap between phon and
dB(A) of the model's lines on the benchmark V8). The old dB(A) fields stay in the target for the comparison score only.

**Ranking changes on the cached benchmark** (`rank_compare.js`; every design's full runs, balanced weights; Spearman rank
correlation between the old and the new score, how many of the old top 3 stay in the new top 3, whether #1 is the same):

| Preset | RS 660 (111) | four (65) | V8 (32) |
|---|---|---|---|
| muscle | 0.99, 3, yes | 0.90, 1, yes | 0.89, 3, no |
| exotic | 0.92, 1, no | 0.95, 2, no | 0.71, 2, yes |
| race | 0.99, 1, no | 0.96, 2, no | **0.52**, 1, no |
| quiet | 0.99, 3, yes | 0.98, 2, no | 0.91, 1, yes |
| raspy | 0.91, 2, no | 0.94, 1, no | 0.74, 2, yes |

The rankings move most on the V8 and on the brightness-led presets (race, raspy, exotic): sharpness ranks differently from the
old slope and share above 1 kHz, and loudness in phon weights the bass differently from dB(A). On the V8 the race preset's
new #1 is an H-pipe with a 2.87 in pipe (D 11 dB, 0.97 acum, 108 phon at the top), the old #1 a Y into one 2.37 in pipe.
Named targets on the V8 (new score only): the muscle ↔ exotic slider's five closest designs have a mean dominance of -0.1 dB at
the muscle end and 26.6 dB at the exotic end (its #1 the 180° headers); "muscle_crossplane" picks long primaries with a Y (D -0.4
dB, but its order balance 2.9 steps off), "exotic_crossplane_paired" an H-pipe with a 2.87 in pipe (D 11 dB, 0.16 steps).

### R3.3 Named targets

All 26 of `targets_draft.json` (the 24 of the research passes plus "sporty" and "refined", added to the file this round with
their jury sources), copied into the page verbatim (the test checks the copy equals the file), in groups: measured on the
owner's recordings; measured elsewhere; worked out from the firing pattern; listening-study preference; limits and checks;
unsupported. Each shows its description, what each number rests on in words (from the `number_basis` tags), its confidence,
its sources, and a warning when it was made for another cylinder count. The turbo attenuation target is not searchable
(unsupported, as the file flags); "flat six given a pulse" is shown but not searchable (its lever is not a search part); the
street cap, the drone cap and the lope window are constraints and checks added to any target (the street test scored with
the Sound tab's street-legal panel's own `legalCtx`, `legalLevel`, `legalVerdict`: a likelihood, ±5.6 dB). The F1 references
keep their pitch in the score, so the distance says how far, and aim at D ≥ 12 dB. "Sporty" and "refined" are relative to the
design now (run first in every search).

### R3.4 Limits, listening, search

- The limits card before a search: e.g. the default V8 against the F1 2.4 L V8: "fires at 433 Hz ... 1,200 Hz, 17.6 semitones
  (1.47 octaves) higher. The exhaust can make it cleaner and brighter, not higher ... Nearest reachable character: the firing
  order leading every lower order by 12 dB or more ...", plus the lope window and why roughness does not rank.
- After a search, "Close / Near, not on it / Still far: the closest design is N steps from the target", with the parts still a
  step or more off.
- A/B and Play match each clip's N5 (loudness exceeded 5 % of the time, stationary loudness on 0.17 s frames) to the first's and
  say the real dB(A) difference (test: N5 equal to 0.1 %, "design #1 played 12.4 dB quieter than it is; as built it is 15.2
  dB(A) louder"). A device choice gives the sourced warnings; the ISO 226 note gives the phon lost at the design's drone
  frequency when played 10 or 20 dB quieter.
- Search: a time limit (10-90 minutes: the short runs stop with a quarter left for the final full runs, which are not cut);
  the best designs of a search are kept with the project (with the engine and speeds they belong to) and tried first next
  time ("Also try the designs saved from the last search"; only on spaces searched locally, a small space is run whole
  anyway); the reader says when a top speed is unsure (its strongest lines under 6 dB over the gaps between the orders).
  The Sound tab's "kept" designs are not seeded: they are systems, not candidates of the search, and are not saved.

### R3.5 Tests (one at a time on the two-core machine shared with two other agents)

`sqm_unit` 39 of 40 (R3 known), 12-19 s; `target_ui` 54 pass, 511 s; `rec_ui` 17 (24 s); `wsnd_ui` 26 (138 s); `legalnoise_ui`
18 (59 s); `consistency_ui` 70 (11 s); `hearstep_ui` 8 (36 s); `jobs_ui` 59 (31 s); `progress_ui` 34 (113 s); `staleness_ui` 12
(122 s); `ui_ui` 312 (749 s). All pass. No new wave-run campaign was made; every benchmark number comes from round two's cached runs.

### R3.6 What is still unreliable

- **Everything still rests on the wave model's order balance** (7-14 dB RMS against recordings). Dominance, sharpness and
  loudness are now standard computations of the model's lines; they are as right as the lines.
- **The model's lines stop at 2.5 kHz and carry no jet noise in these measures**, so loudness reads low at full throttle and
  sharpness spans only about 0.5-1.3 acum; rasp above 3 kHz is not in it.
- **Time-varying loudness is not implemented** (stationary on short frames): a blip or a fast rev reads without temporal
  integration.
- **Fluctuation and roughness rate weightings are fitted**; roughness's carrier dependence fails its reference; fluctuation
  has not been checked on an engine recording, and a recording's lope is not scored (its cycle-to-cycle variation is not in the
  model's averaged cycle).
- **Recording targets** get dominance and sharpness from the recording's lines (sharpness at an assumed level); loudness is
  still not taken from an uncalibrated recording.
- **The jury numbers are few**: one study's force trade (10 listeners, synthetic sounds), the sporty/refined split by market,
  no published sharpness JND (0.2 acum is twice a suggestion). Sporty, refined and the direction-only targets are relative to
  the design now, not absolute.
- **The slider bands for lope and sharpness** are the model's own spread, not measurements.
- Nobody has listened to any of it.
