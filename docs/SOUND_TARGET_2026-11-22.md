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
- resonator: none, a Helmholtz can (`calcHelm`, neck the pipe's bore up to 2 in, 80 mm long) or a J-pipe, tuned to the firing
  tone at the cruise speed, at a third or two thirds of the pipe (after the Y on a single exit);
- tailpipe: as now or 12 in longer;
- the head-to-tip length is kept (a longer muffler shortens the pipe); designs that leave under 150 mm of pipe are dropped.
  "What may change" follows the Quick tab's "What are you building" (full / cat-back: no header changes / axle-back: muffler,
  resonator and tailpipe only).

Not searched because they are not in the played sound: catalytic converters, tip shapes, reverse cones, shell noise.
Unequal primary lengths are not searched (the Headers tab has them; the search keeps equal lengths).

Stages (deterministic: a fixed enumeration order, ties broken by it; cancellable; one progress bar with steps and time left):

1. The design now at idle (no load: its manifold pressure, found as "Hear my exhaust" finds it, is used for every design's
   idle), cruise and the top on the Sound tab's grid; one design of each family (header layout x crossover) at cruise and
   the top on a 40 mm grid; every design is then estimated from its family's run by moving each line by the ratio of the two
   lines' transfer matrices (`tgtTm`: the wave model's own elements from `wsndExt`, plane waves in [p; volume velocity],
   a constant-velocity source, Levine and Schwinger's open end, a little loss on side branches) and the packing's extra loss
   (`calcAbsorb`, as the wave runs do).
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

RESULTS_PLACEHOLDER
