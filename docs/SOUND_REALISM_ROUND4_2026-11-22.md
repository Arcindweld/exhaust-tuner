# Sound realism, round four (2026-11-22): an engine layer learned from a recording, and four smaller defects

Three rounds of literature-only physics ended where an exhaust wave model cannot go: the engine's own noise, the flow and
room noise behind a vehicle, and the size and serial structure of the cycle-to-cycle variation. No publication gives them
with numbers (rounds two and three, sections 0.4 and 5). This round MEASURES them on a real recording, keeps them apart
from the exhaust model, and labels them. Nobody has listened to the round-four files yet; the owner must.

Everything new switches off, and with it off the page plays round three's sound sample for sample (checked against round
three's own code, commit 601c0aa, in `wsndreal_ui.js`). The dB(A) tables are computed from the dry model as before; the
layer never enters them.

## A. "Engine and flow noise learned from a recording"

### A.1 What is measured (analysis, `engStretch` in the page; the bundled sets made with the same code by `tools/sound/round4/englearn.js`)

For each steady stretch of a recording at a tracked speed:

1. **Crank angle (computed order tracking)**: the comb tracker's speed (`recTrack`, the Compare section's own) gives a coarse
   phase; one engine order is demodulated along it (averaged to 1 kHz, a Hann window two cycles long, so it is zero at the
   next order) and its unwrapped phase over its order number is the crank angle. Of the four orders that stand out most
   in the stretch's spectrum (cycle orders 2-32, 40 Hz - 2 kHz), the one whose angle gives the strongest synchronous
   average is kept. The stretch is resampled to P points a 720-degree cycle (P above the recording's own rate, so no
   aliasing). Method: Fyfe and Munck, "Analysis of computed order tracking", Mech. Syst. Signal Process. 11 (1997).
2. **Order part and residual (cyclostationary split)**: the order part is the synchronous average times each cycle's own
   gain (its projection on the average); the residual is the rest (Antoni, "Cyclostationarity by examples", Mech. Syst.
   Signal Process. 23 (2009): the first-order cyclostationary part and what is left). Of the residual only the spectrum
   **between the orders** is kept, in blocks of up to 16 cycles with the bins next to every cycle order dropped (the
   harmonic-plus-residual model of Serra and Smith, "Spectral modeling synthesis", Computer Music J. 14(4), 1990).
3. **Kept from the residual**: (i) its third-octave levels, 25 Hz - 16 kHz, relative to the calibration stretch's order
   part, at each recorded speed; (ii) its envelope against crank angle, 24 bins of 30 degrees, in the seven octaves 125 Hz -
   8 kHz (the residual's second-order cyclostationarity: combustion and valve events make it pulse), placed against the
   order part's first-cylinder pulse; (iii) its level from firing to firing (spread and correlation over two cycles).
4. **Kept from the order part, statistics only**: each firing's amplitude (spread, skewness, weak firings, 13 quantiles,
   correlation over two cycles: lags 1-4 firings on a twin, 1-8 on a four), each firing's timing (spread in crank degrees,
   correlation), and the speed's hunting (size and time constant of the five-cycle mean speed). The residual's own noise is
   taken out of every statistic without a model of it: each quantity is worked out twice, on the odd and on the even cycle
   orders of the same cycle (two disjoint sets of frequencies, so their noise is independent), and their covariance is the
   quantity's own variance, their cross-correlation its own correlation. The amplitude comes from each firing's energy on
   the two halves, the residual's share taken out (var(g^2) = cov(e_odd, e_even) / (s_odd s_even)); the projection's gain
   alone also falls when a pulse moves or changes shape, which does not change its loudness (on the RS 660's idle: 48 %
   spread by projection, 25 % by energy).
5. **Nothing that could reproduce the recording**: no samples, no spectra finer than third octaves, no phase of any
   component. Every array in a set is at most 32 numbers long and a set at most 2,500 numbers (`engSetOk`; the RS 660's
   set is 4.2 kB, the Outback's 8.1 kB, against 1.66 and 3.38 million samples in the recordings). The order part, which
   carries the stock exhaust's own sound, is not kept, only its gain statistics and a 24-bin envelope used to place the
   residual's envelope against the model's firings.

### A.2 Level and distance

A phone recording has no known gain, so a set is calibrated once against the model: the model's tonal power (30 Hz - 3
kHz, source units) of the exhaust that was on the recorded engine at the recording's idle, over the recording's order-part
power there (`engCalSrc`). Every stretch's residual is then a power in the model's own units, fixed for every exhaust
design: the layer is identical across designs, so A/B of exhaust parts is unaffected, and a louder design makes the
engine relatively quieter, as it should. Bundled sets: the RS 660's against the model of its stock system
(`tools/sound/rs660_stock.js`, an estimate) at the 1,442 RPM no-load idle; the Outback's against its validation model
(validation/outback-2004: the cat as plain pipe, the Spintech case as a 7.2 L volume) at 735 RPM. An error in the model's
level for the recorded exhaust moves the layer by the same dB: stated in the caption. Distance: the layer is added to the
tip's source signal before the listening path (the same ground and air as the exhaust) and scaled by d (dr + D) / (dr (d +
D)) for the engine being D ahead of the tip (estimated: 0.8 m on the RS 660, 3.5 m on the Outback; 0.8 m for any
motorcycle and 3.0 m for any car learned by the owner), dr the recording's microphone distance.

### A.3 Synthesis (`engLayer`, `engFirGen`, `engDtGen`)

- Seeded noise in ten octave bands (31 Hz - 16 kHz, raised-cosine crossovers), each shaped inside by the third octaves at
  the play's middle speed, its level at the speed of the moment (interpolated in log speed between the recorded
  stretches; beyond them extrapolated with the slope of the two outermost for at most half an octave of speed, then held:
  the caption says so), pulsed with the measured envelope against crank angle at the model's own cylinder-1 pulse, and its
  level stepping from firing to firing with the residual's measured statistics.
- The model's exhaust orders get their firing-to-firing amplitude from a Gaussian AR(p) on the measured correlation over
  two cycles (Levinson-Durbin), mapped through the measured quantiles (spread, skewness, weak firings; the map's loss of
  correlation corrected in two passes), one sequence in firing order shared by all cylinders (the recordings measure the
  whole engine's firings), replacing round three's per-cylinder draws; the firings' timing is measured and
  kept but not played (A.8). The speed hunts with the size and time constant of the set's stretch nearest the speed of the
  moment (in full: they were measured at no load). These apply to the no-load
  runs (the recorded stretches are all no-load); under load and on the fuel cut the cited figures of round three stay.

### A.4 How it is presented (Sound tab)

- A select "Engine and flow noise learned from a recording": Automatic (on for "Hear my exhaust", off for the A / B
  buttons), On for every play, Off. A "Recording set" select and "Firing-to-firing variation with it" (as measured / the
  cited figures). The caption says which recording it came from ("measured on a 2026 Aprilia RS 660, stock exhaust,
  microphone on the ground about 3 ft (0.9 m) behind and to the side of the outlets" / "from your recording loaded on the
  Sound tab (name), microphone x ft behind the tip, on its axis or off to the side"), the recorded speeds and the
  extrapolation rule, that it is the same for every exhaust design and how its level was fixed, that the part of it that
  is exhaust flow noise would change with the exhaust but is held fixed, that the recorded exhaust's own orders are not in
  it, the engine-ahead distance, and the layer's last played level against the orders. "Hear my exhaust" says above the
  runs that it will play it, and every play message says "with the engine and flow noise learned from ..." or "the
  exhaust model only". It is never applied silently.
- Offered only for its family: the RS 660 set for the parallel twins (270, 180 and 360 degree), the Outback set for the
  flat-four boxer. For every other engine (a V8 among them) the tab says "No engine recording for this type yet: load a
  recording of a similar engine to add its engine noise", with a button to the recording loader. The twin's set is never
  borrowed for a V8.
- "Learn from my recording" in "Compare with a recording of your car": with a WAV or the microphone loaded, the
  microphone's distance behind the tip and on or off the tip's axis asked, it analyses every steady hold, calibrates
  against the model's no-load idle of the design on the page (run "Hear my exhaust" first with the exhaust that was on the
  car; the page refuses otherwise and says why), and keeps the set with the project (new key `engSets`, a few kB; old
  projects load unchanged, with none). This is how a V8 set is made: any V8 recording the owner makes becomes the layer for
  V8 designs.

### A.5 Deconfounding, stated honestly

The recording's order part is the stock exhaust's sound; it is not kept (only its gain statistics). The residual holds the
engine's mechanical, combustion and intake noise, but also the stock exhaust's flow noise and the room (wind, reflections);
the caption says so. The engine-locked part above 3 kHz (valve train and other impacts that repeat every cycle sit in the
order part with the stock exhaust's high orders and cannot be told apart) is 13-19 dB under the residual there on both
recordings, so leaving it out costs little.

Is the residual at the tip-dominated frequencies exhaust flow noise? Its rise with speed between the lowest and highest
stretch, as an exponent of rpm on power: RS 660 (1,468 -> 5,363 RPM) -0.8 at 90-500 Hz, -0.1 at 0.5-2 kHz, 1.1 at 2-8 kHz,
1.1 above 8 kHz; Outback (737 -> 2,956 RPM) -0.3, 0.9, 1.5, 1.7. Jet noise goes as U^8 (U with the speed at no load), so
neither recording's residual is mostly the tip's flow: the exponents are those of mechanical and combustion noise, not of a
jet. Reported in the caption ("rises as rpm^1.1 at 2-8 kHz, not as jet noise's rpm^8").

### A.6 The bundled sets (statistics only; `tools/sound/round4/sets_stats.json` has them with the validation sets)

| set | stretches (s into the file, RPM) | residual / orders | firing amplitude spread | timing spread | firing correlation lag 1 / 2 / 3 / 4 | residual level spread | hunting (5-cycle) |
|---|---|---|---|---|---|---|---|
| RS 660, idle_to_5500.wav | 0.5-11.5 s, 1,468 | -0.6 dB | 24.9 % (projection 48.3 %), skew -1.16, weak 23 % | 5.9 deg | +0.17 / -0.37 / +0.21 / +0.57 | 22.4 % | 5.1 %, 0.45 s |
| | 24.2-26.4 s, 5,363 | -5.7 dB | 15.3 %, weak 5 % | 2.6 deg | +0.44 / +0.57 / +0.44 / +0.50 | 23.5 % | 2.7 %, 0.08 s |
| Outback, full_idle_revs.wav | 14.2-26.3 s, 737 | -12.3 dB | 21.0 %, skew +0.69, weak 6 % | 1.1 deg | +0.62 / +0.48 / +0.54 / +0.51 (to lag 8 +0.5) | 35.7 % | 1.3 %, 2.2 s |
| | 29.8-33.4 s, 1,982; 49.5-51.3 s, 2,570; 53.3-54.9 s, 2,956 | -24.7 / -25.5 / -24.9 dB | 1.9 / 2.8 / 2.6 % | 0.3 / 0.4 / 0.3 deg | | 25-31 % | 0.1-0.5 % |

The RS 660's idle timing correlates -0.49 one cycle on and +0.62 two cycles on: its firings alternate in timing from cycle to
cycle. The Outback's idle hunting (1.3 %, 2.2 s) is what round two measured with a different tracker (1.36 %, 1.7 s).
The RS 660 recording's idle after the rev (27.5-31 s) is 10 dB quieter than the idle before it at the same speed, and its
residual-to-order balance is 6 dB different; the cause is not known (the microphone may have moved), so it is not in the
bundled set; it is one of the validation's test stretches.

### A.7 Validation, leave one stretch out (tools/sound/round4/compare.py, every measure of analyze.py)

Learned without the test stretches (RS 660: from 0.5-6 s and the 5,460 hold; Outback: from 14.2-20 s and the three holds),
the model's idle played with that set, heard where the recording's microphone was (3 ft behind, on the ground), 8 s, 10 mm
grid, against the learned stretch and the left-out ones. "Round 4" is the layer with the set's statistics; the last RS 660
column has the layer with round three's statistics.

| measure | rec 0.5-6 (learn) | rec 6.5-11.5 (test A) | rec 27.5-31 (test B) | round 3 | round 4 | r4 layer, r3 statistics |
|---|---|---|---|---|---|---|
| octaves 16/31/62/125/250/500/1000/2000/4000/8000/16000 Hz | -76/-23/-8/-3/-9/-16/-11/-14/-18/-23/-36 | -77/-22/-8/-3/-10/-16/-11/-13/-18/-23/-35 | -77/-20/-7/-3/-9/-15/-11/-13/-17/-23/-37 | -55/-16/-6/-3/-6/-21/-30/-24/-35/-89/-92 | -56/-18/-9/-4/-7/-14/-10/-13/-17/-23/-43 | -56/-18/-9/-4/-7/-14/-10/-12/-17/-23/-42 |
| tonal-to-noise dB | -6.9 | -7.9 | -5.6 | 16.8 | -3.8 | -0.1 |
| gap between orders dB | 2.3 | 2.9 | 4.4 | 11.6 | 3.1 | 3.9 |
| cycle RMS COV % | 9.8 | 12.6 | 18.1 | 4.7 | 12.2 | 7.0 |
| per-firing COV % | 15.1 | 18.8 | 23.2 | 5.7 | 16.1 | 9.8 |
| cycle energy acf 1/2/3/4 | +0.22/+0.62/+0.17/+0.41 | -0.47/+0.53/-0.27/+0.15 | -0.00/+0.69/-0.11/+0.39 | +0.52/+0.38/+0.22/+0.20 | +0.25/+0.45/+0.15/+0.23 | +0.12/-0.03/+0.04/+0.10 |
| firing energy acf 1/2/3/4 | -0.27/+0.35/-0.22/+0.69 | -0.10/-0.47/+0.19/+0.53 | +0.04/+0.03/+0.16/+0.62 | +0.56/+0.12/+0.24/+0.37 | +0.18/+0.09/+0.10/+0.38 | +0.11/-0.01/+0.05/-0.10 |
| skew | -0.6 | -0.5 | 0.7 | 0.4 | 0.8 | 0.5 |
| weak cycles | 0.01 | 0.09 | 0.05 | 0.00 | 0.03 | 0.00 |
| envelope std/mean | 0.5 | 0.5 | 0.5 | 0.4 | 0.4 | 0.3 |
| envelope peak Hz | 12.5 | 12.4 | 6.3 | 12.1 | 12.1 | 12.1 |
| depth % half-cycle / cycle / firing | 10.9/16.1/8.9 | 9.4/15.8/9.5 | 13.6/11.8/5.2 | 3.6/25.8/9.6 | 6.2/14.5/7.8 | 3.5/14.4/6.9 |
| energy above 3 kHz dB | -16.9 | -16.9 | -16.3 | -36.3 | -16.2 | -16.2 |
| fluctuation strength (approx. vacil) | 0.7 | 0.8 | 0.8 | 1.3 | 0.7 | 0.7 |
| rpm jitter short / std % | 3.29/4.31 | 4.58/5.20 | 4.33/4.33 | 0.36/1.09 | 1.55/2.30 | 0.53/1.16 |

The RS 660's 5,460 RPM hold (it is in the learning set, so this is not a left-out test):

| measure | rec 5460 hold (in the learning set) | round 3 | round 4 |
|---|---|---|---|
| octaves 16/31/62/125/250/500/1000/2000/4000/8000/16000 Hz | -87/-25/-16/-3/-6/-15/-14/-12/-14/-18/-34 | -94/-33/-24/-8/-2/-7/-14/-14/-26/-70/-77 | -84/-32/-18/-8/-2/-7/-14/-13/-21/-28/-49 |
| tonal-to-noise dB | 5.1 | 11.0 | 3.2 |
| gap between orders dB | 17.7 | 31.6 | 7.2 |
| cycle RMS COV % | 9.2 | 2.0 | 11.7 |
| per-firing COV % | 11.5 | 2.6 | 14.5 |
| cycle energy acf 1/2/3/4 | +0.70/+0.54/+0.44/+0.44 | +0.18/+0.07/+0.07/-0.01 | +0.59/+0.50/+0.36/+0.32 |
| firing energy acf 1/2/3/4 | +0.30/+0.64/+0.14/+0.52 | +0.12/+0.13/+0.04/+0.04 | +0.40/+0.42/+0.32/+0.38 |
| skew | 0.6 | -0.0 | -0.0 |
| weak cycles | 0.00 | 0.00 | 0.02 |
| envelope std/mean | 0.2 | 0.3 | 0.4 |
| envelope peak Hz | 2.7 | 45.2 | 1.6 |
| depth % half-cycle / cycle / firing | 1.7/6.9/- | 0.7/9.7/- | 2.6/11.0/- |
| energy above 3 kHz dB | -12.6 | -26.9 | -21.0 |
| fluctuation strength (approx. vacil) | 0.7 | 1.0 | 0.7 |
| rpm jitter short / std % | 0.47/1.25 | 0.57/0.75 | 2.19/2.01 |

Outback, idle (left out: 20-26.3 s) and the 1,980 hold (in the learning set):

| measure | rec 14.2-20 (learn) | rec 20-26.3 (test) | round 3 | round 4 | rec 1980 hold (learn) | r3 1980 | r4 1980 |
|---|---|---|---|---|---|---|---|
| octaves 16/31/62/125/250/500/1000/2000/4000/8000/16000 Hz | -75/-31/-4/-2/-20/-25/-29/-34/-35/-39/-54 | -70/-30/-4/-2/-20/-25/-28/-32/-33/-37/-53 | -47/-21/-1/-10/-21/-15/-13/-22/-34/-87/-80 | -47/-21/-1/-9/-20/-15/-13/-22/-30/-37/-56 | -76/-28/-0/-10/-20/-29/-30/-32/-35/-36/-51 | -75/-34/-2/-10/-10/-9/-14/-18/-31/-86/-90 | -74/-34/-2/-10/-10/-9/-14/-17/-28/-34/-53 |
| tonal-to-noise dB | 11.5 | 11.9 | 12.2 | 7.7 | 24.4 | 12.6 | 19.3 |
| gap between orders dB | 5.5 | 5.4 | 5.6 | 3.4 | 25.1 | 21.2 | 24.2 |
| cycle RMS COV % | 15.2 | 7.9 | 5.0 | 11.7 | 0.9 | 2.9 | 1.5 |
| per-firing COV % | 17.9 | 13.2 | 7.9 | 16.7 | 1.8 | 4.3 | 2.8 |
| cycle energy acf 1/2/3/4 | +0.75/+0.71/+0.63/+0.56 | -0.12/+0.45/-0.10/+0.47 | -0.07/+0.45/+0.06/+0.03 | +0.71/+0.48/+0.37/+0.21 | +0.45/+0.39/+0.42/+0.43 | -0.01/+0.36/-0.11/+0.29 | +0.10/+0.19/+0.00/+0.08 |
| firing energy acf 1/2/3/4 | +0.65/+0.53/+0.55/+0.49 | +0.21/-0.03/-0.10/-0.18 | +0.16/+0.03/+0.06/-0.06 | +0.51/+0.24/+0.30/+0.23 | +0.08/+0.06/+0.11/+0.24 | +0.36/+0.07/-0.05/-0.08 | +0.14/+0.04/+0.09/+0.01 |
| skew | 0.2 | 0.7 | 0.2 | 0.3 | -0.1 | 0.3 | 0.0 |
| weak cycles | 0.12 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| envelope std/mean | 0.6 | 0.6 | 0.4 | 0.5 | 0.3 | 0.3 | 0.3 |
| envelope peak Hz | 25.0 | 24.3 | 24.8 | 24.6 | 33.1 | 16.5 | 16.5 |
| depth % half-cycle / cycle / firing | 1.9/9.6/37.7 | 4.0/14.4/36.0 | 2.3/12.3/21.8 | 7.0/10.9/20.4 | 0.2/5.5/- | 1.3/15.8/- | 0.7/15.6/- |
| energy above 3 kHz dB | -33.4 | -32.0 | -35.2 | -30.0 | -32.6 | -32.1 | -27.9 |
| fluctuation strength (approx. vacil) | 1.0 | 0.9 | 1.5 | 1.2 | 0.5 | 0.9 | 0.5 |
| rpm jitter short / std % | 0.23/1.07 | 0.24/1.18 | 0.26/1.07 | 0.26/0.76 | 0.05/0.53 | 0.43/1.19 | 0.08/0.14 |

### A.8 The half-cycle line, before and after

The reviewer's measure (full-wave rectified, 4 ms moving average, spectrum, depth within 8 % of half the cycle rate) on the
RS 660's idle: recording 10.9 % (0.5-6 s), 9.4 % (6.5-11.5 s, left out), 13.6 % (27.5-31 s, left out); in 4 s windows 7.8 /
8.8 / 11.9 %. Round three 3.6 %.

| played idle (8 s, heard where the recording's microphone was) | half-cycle depth % | against 9.4 % (the left-out stretch) |
|---|---|---|
| round three (seed 12345; 20 mm grid in the test, three seeds: 3.4 / 2.3 / 2.7) | 3.6 | -62 % |
| round four, 10 mm grid, seed 12345 / 111 / 222 / 333 / 444 | 6.2 / 4.8 / 7.3 / 4.9 / 6.1 (mean 5.9) | -37 % (mean) |
| round four, 20 mm grid (wsndreal_ui, seeds 111 / 222 / 333) | 6.6 / 8.5 / 9.1 (mean 8.1) | -14 % (mean) |

So the line is there, 1.6-3.7 times round three's; on the 20 mm grid its mean is within 30 % of the left-out stretch, on
the 10 mm grid it is 37 % short, and it is short of the learned stretch's 10.9 % on both. The seeds' spread (4.8-9.1 %) is
as large as the recording's own from stretch to stretch (7.8-13.6 %).

Why it is not closer, measured (`half.py` in the scratch folder: the envelope folded on the cycle count): most of the
recording's line is NOT locked to the engine's cycle. Its locked part (the envelope's component at exactly half the cycle
count, phase kept over the stretch) is 4.6 % (0.5-6 s), 2.5 % (6.5-11.5 s), 3.4 % (0.5-11.5 s), 9.9 % (27.5-31 s); round
four's synthesised idle 1.6-4.5 %, the same size. The rest of the recording's "half-cycle line" is a modulation 0.3-0.5 Hz
wide whose peak sits at 0.50-0.57 of the cycle rate (6.2-6.7 Hz) and drifts from stretch to stretch: something in the
recording pulses at about 6.5 Hz without being tied to the crank (a structural or mounting resonance, the stand, the
rider, the room; the recording cannot tell). What round three lacked was the cycle-locked part, which the measured firing
statistics now give: the RS 660's firings two cycles apart correlate +0.57 in amplitude and +0.62 in timing and one cycle
apart -0.49 in timing, shared by both cylinders, where round three drew each cylinder separately (which halves the
alternation in the sum) from a 10 % spread against the recording's 25 %. Not synthesised: the unlocked 6.5 Hz modulation,
because nothing measured says what it is or that it belongs to the engine.

Closed loop (the page's tracker and engStretch on the played idle, 10 mm grid, the set's hunting left out so the comb
tracker holds the speed): the firings' amplitude spread comes back as 23-32 % against the set's 18.8-24.9 %, but their
correlation two cycles apart comes back weaker (+0.23-0.28 against +0.65): what the synthesis puts in is partly lost in the
sum of overlapping firing windows and the layer, so the played idle carries less of the measured structure than the set
holds. On the 20 mm grid the loop fails (49-82 %): the model's orders stop near 3 kHz there, the order part is only 24-30 %
of the energy and the estimate's division by that share blows up.

The firings' timing is measured (5.9 degrees on the RS 660's idle, alternating: -0.49 one cycle on, +0.62 two on) and kept
in the set, but not played: the residual the layer plays already holds the energy that the recording's timing smears from
the high orders into the gaps between them, so moving the model's pulses as well counted it twice (the played idle's
tonal-to-noise ratio went from -3.8 to -7.6 dB), and it did not change the half-cycle line (5.8 % with and without).

### A.9 What still differs

- **RS 660 idle**: the line near half the cycle rate (above); the skewness of the per-cycle energy (+0.4 to +0.8 against
  -0.6 / -0.5: the recording's weak cycles are deeper, its strong ones not stronger); the speed's short-time jitter as
  analyze.py tracks it (2.0 % against 3.3-4.6 %: the set's hunting is the five-cycle mean speed, 5.1 %; the per-cycle part
  was counted as tracker noise and left out); the 16 kHz octave (-42 against -36 dB). Matched within the spread of the
  recording's own stretches: the octave bands from 31 Hz to 8 kHz (round three was 15-25 dB under from 500 Hz up), the
  gap between the orders (3.1 against 2.3 / 2.9 dB; round three 11.6), the cycle and firing spreads (12.2 / 16.1 % against
  9.8-12.6 / 15.1-18.8 %; round three 4.7 / 5.7), the energy above 3 kHz (-16.2 against -16.9 dB; round three -36.3), the
  fluctuation strength (0.7 against 0.7-0.8). The tonal-to-noise ratio is -3.8 against -6.9 / -7.9 dB (round three +16.8):
  the layer is about 3 dB weaker against the orders than in the recording, within what the calibration against an estimated
  stock system can hold.
- **Outback idle**: the exhaust model's own spectrum is brighter than the recording from 500 Hz to 2 kHz (-16 / -14 / -22
  against -25 / -29 / -34 dB: the Spintech modelled as a plain volume, known since round one), which the layer cannot
  correct; with the layer on top the tonal-to-noise ratio is 7.7 dB against 11.5-11.9 and the gap 3.4 against 5.4-5.5 dB.
  Cycle and firing spreads are within the recording's range (11.7 / 16.7 % against 7.9-15.2 / 13.2-17.9 %), the energy
  above 3 kHz -30.0 against -32.0 / -33.4 dB (round three -35.2).
- **Holds**: the 5,460 RPM hold's cycle spread 12 % against 9.2 %, its energy above 3 kHz -20.9 against -12.6 dB; the
  Outback's 1,980 hold is closer: the gap between the orders 24.2 against 25.1 dB (round three 21.2), the tonal-to-noise
  ratio 19.3 against 24.4 dB (round three 12.6).
- **Loads**: every recorded stretch is no-load; under load the layer is held at the no-load level of the same speed (said
  in the caption: likely too quiet; in rs660_r4_with_engine_layer.wav the layer is 10.6 dB under the exhaust's orders over
  the whole file, about 0 dB at the idle) and the firing statistics are round three's cited ones.
- **The V8**: no recording, so no layer and no measured statistics. Both recorded engines (a twin and a flat-four) show
  idle firing amplitude spreads of 21-25 % against round three's cited 10 % (played 4-8 %), but their correlation, timing
  and hunting differ, and two engines of other families are no basis for a third: nothing is borrowed for the V8.

## B. Smaller defects from round three

### B1. The three-pass's 21-23 dB miss at 320-640 Hz

Element by element the two models are the same chain: two closed stubs of the case's bore, each half the case long (h =
L / 2 = 178 mm for the 14 in case), joined by pass tubes of the pipe's own bore, no perforations in either (the generic
layout has none); the pieces are placed at the same points (`sndMufLayout`'s `stubs` and `tm`). So the cause is not the
layout's lengths or areas. A new probe (`tools/sound/round4/stubprobe.js`: one closed stub of the case's bore on the line,
nothing else, the same fixed-manifold engine as ilcheck.js) shows:

- The solver's stub does resonate: a 400 mm stub of 152 mm bore gives a 34.8 dB notch at 333 Hz at 2,500 RPM, the
  quarter-wave frequency of its gas (the matrix: 314 Hz at the 650 K wall, 365 Hz at the 880 K tip gas).
- Away from that frequency the solver's stub does almost nothing where plane-wave theory's shunt is strong: at 292 Hz
  (0.88 of the quarter-wave frequency) the wave model 0.6 dB, the matrix 28-36 dB; with a stub of the pipe's own bore the
  wave model's single orders scatter by +-20 dB about zero while the matrix gives 0-17 dB.

The three-pass's 320-640 Hz band lies on the skirt of its stubs' quarter-wave resonance (700-820 Hz for 178 mm at 650-880
K), exactly where the matrix's shunt is strong and the solver's is not. So the miss is the solver's side branch acting only
very near its resonance: somewhere in the solver's handling of a dead-end pipe at a junction with through-flow (the
constant-pressure junction with the main line's mean flow, or numerical damping in the stagnant stub). That is a solver
property; this round may not change the solver, so it is stated, not fixed. Part of the single-order scatter is also the
insertion loss's dependence on the source (Munjal 1987, 2.15-2.16: insertion loss depends on the source and load
impedances, transmission loss does not): the matrices take an ideal constant-velocity or anechoic source, the wave model
the engine itself through its primaries. Data: the scratch folder's val/stub1.json, stub2.json, il_pass3.json.

### B2. The straight-through (glasspack) muffler

- **Flow resistivity, checked**: the page's fibre fit (1.316 rho^1.782) gives 4,867 Pa s/m^2 at 100 kg/m^3 and 16,740 at
  200 kg/m^3; Owens Corning's measured values for texturized fibreglass are 4,896 and 17,378 (I.-J. Lee, PhD thesis, The
  Ohio State University, Table 5.1, mae.osu.edu/media/document/2021-11-24/i_lee_thesis.pdf): within 1-4 %. The brief's
  5,000-30,000 range is the 100-200 kg/m^3 range. Measured insertion loss of a packed straight-through with numbers was
  still not found (Lee's thesis and Selamet et al. give it in figures; the thesis says the 1-D model departs from measurement
  above about 700 Hz for its 16.4 cm shell).
- **The cause of the darkness**: round three modelled the straight-through as the Mustang's chambered case (a 179 mm shell
  over a 60 mm core, 330 mm long). Real glasspacks are long and thin: the Thrush (Dynomax) 24214 is a 4 in (101.6 mm) round
  body 23 in (584 mm) long on 2.5 in pipe (JEGS listing, jegs.com, Dynomax 289-24214); MagnaFlow's 18129 a 4 in body 18 in
  long on 3 in pipe (MagnaFlow product page, already in the catalogue). The page's coupled-duct model (`calcAbsorb`, 550 C,
  core Mach 0.15, hot resistivity) for each, transmission loss in dB at 250 / 500 / 1k / 2k / 4k Hz (`tools/sound/round4/glasspack.js`):

  | case | packing | resistivity at 550 C | packed less bare | packed | bare can |
  |---|---|---|---|---|---|
  | round three: the Mustang case as a packed can | 100 kg/m3, new | 8301 Pa s/m^2 | -3.8 / 0.6 / 16.1 / 30.5 / 24.5 | 9.0 / 16.0 / 27.5 / 48.4 / 47.1 | 12.8 / 15.4 / 11.4 / 17.8 / 22.6 |
  | round three: the Mustang case as a packed can | 200 kg/m3, tightly packed | 28551 Pa s/m^2 | -4.9 / 0.4 / 17.3 / 22.6 / 9.3 | 7.9 / 15.8 / 28.6 / 40.4 / 31.9 | 12.8 / 15.4 / 11.4 / 17.8 / 22.6 |
  | round three: the Mustang case as a packed can | 50 kg/m3, burned out | 2414 Pa s/m^2 | -1.8 / -0.8 / 10.3 / 13.1 / 24.2 | 11.0 / 14.7 / 21.6 / 30.9 / 46.8 | 12.8 / 15.4 / 11.4 / 17.8 / 22.6 |
  | Thrush 24214 glasspack (4 in case, 23 in body, 2.5 in core) | 100 kg/m3, new | 8301 Pa s/m^2 | -1.5 / 6.7 / 15.9 / 33.0 / 68.4 | 2.9 / 7.5 / 17.1 / 35.8 / 77.3 | 4.3 / 0.8 / 1.3 / 2.9 / 8.9 |
  | Thrush 24214 glasspack (4 in case, 23 in body, 2.5 in core) | 200 kg/m3, tightly packed | 28551 Pa s/m^2 | -1.9 / 6.0 / 17.4 / 42.9 / 54.5 | 2.4 / 6.8 / 18.7 / 45.8 / 63.4 | 4.3 / 0.8 / 1.3 / 2.9 / 8.9 |
  | Thrush 24214 glasspack (4 in case, 23 in body, 2.5 in core) | 50 kg/m3, burned out | 2414 Pa s/m^2 | -0.3 / 7.3 / 12.7 / 20.2 / 31.5 | 4.1 / 8.1 / 14.0 / 23.0 / 40.4 | 4.3 / 0.8 / 1.3 / 2.9 / 8.9 |
  | MagnaFlow 18129 round glasspack (4 in case, 18 in body, 3 in core) | 100 kg/m3, new | 8301 Pa s/m^2 | -0.5 / 1.6 / 4.9 / 14.9 / 32.4 | 1.3 / 2.8 / 7.2 / 16.7 / 37.3 | 1.8 / 1.2 / 2.3 / 1.9 / 4.9 |
  | MagnaFlow 18129 round glasspack (4 in case, 18 in body, 3 in core) | 200 kg/m3, tightly packed | 28551 Pa s/m^2 | -0.7 / 1.3 / 4.9 / 18.7 / 35.3 | 1.1 / 2.4 / 7.2 / 20.6 / 40.2 | 1.8 / 1.2 / 2.3 / 1.9 / 4.9 |
  | MagnaFlow 18129 round glasspack (4 in case, 18 in body, 3 in core) | 50 kg/m3, burned out | 2414 Pa s/m^2 | 0.0 / 2.1 / 4.2 / 9.7 / 16.6 | 1.8 / 3.3 / 6.5 / 11.6 / 21.4 | 1.8 / 1.2 / 2.3 / 1.9 / 4.9 |

  A real glasspack's bare can is almost a straight pipe (1-4 dB below 2 kHz against 11-18 dB for the 7 in case), and its
  packed loss is 3-17 dB below 1 kHz (Thrush) or 1-7 dB (MagnaFlow): loud where the engine's energy is, which is the common
  experience. Its packing still takes 15-35 dB off at 2 kHz in the 1-D model (24-33 dB above the bare can for the Thrush):
  above about 3 kHz (the 4 in case's first cross mode in hot gas) the plane-wave model no longer holds. Burned-out packing
  (50 kg/m^3) halves the 2 kHz loss (20 against 33 dB for the Thrush); tightly packed (200 kg/m^3) raises it at 2 kHz and
  lowers it at 4 kHz. Settled packing (an empty strip along the top) is not modelled.
- **Changed**: the catalogue's Thrush 24214 now has its body size (4 x 23 in, source JEGS), so Quick plays it with its own
  case instead of refusing it for want of a size; a round case's bore is now its width (round three took every case as a
  w x h rectangle, 27 % too much area for a round one: round mufflers bought from the catalogue, the glasspacks and round
  turbo cans, are now their real size; oval and rectangular cases are unchanged). The listening pair uses the Thrush's size.

  Played (levels.txt, the H-pipe Mustang system, no-load slow rev 650 -> 4,000, octave bands re each file's total, 125-250
  / 250-500 / 500-1k / 1-2k / 2-4k Hz): the glasspack of the Thrush's size -2.6 / -4.8 / -13.9 / -36.7 / -63.5 dB, the
  chambered muffler -7.9 / -9.2 / -5.3 / -14.9 / -18.9; round three's straight-through (the 7 in case) had -52.0 dB at 1-2
  kHz. So the realistic size makes it louder and fuller below 500 Hz, as a glasspack is, but the 1-D packing model still
  makes it far darker above 1 kHz than a chambered muffler. A glasspack's rasp is most likely flow noise of the perforate
  and the core (grazing flow over the holes), which has no cited law with constants (round three, 5.1): not in the
  sound. Also changed: the packing's extra loss is held at its value at the shell's first cross mode above it (the
  plane-wave model's limit; it gave 60-70 dB at 4 kHz for the 4 in case); it changes nothing below that frequency.

### B3. The blip (0.29-0.34 s against 0.4-0.8 s)

Searched again for measured free-rev rates of stock engines and for the loads at a blip (published engine-and-converter
inertias, ECU throttle-rate limits in neutral, accessory drag, the clutch disc and input shaft spun in neutral): forum
threads and simulator manuals only, no numbers with a source (HP Academy, Corvette Forum and ls1tech threads; MathWorks'
and Altair's torque-converter blocks give the symbols, not values; the EU's VECTO tool's generic inertias could not be read).
No change: the brief asks for sources and none was found beyond round three's. What would lengthen the rise, unquantified:
an automatic's torque converter (impeller and its oil spin with the engine in Park or Neutral), the electronic throttle's
torque limiting in neutral, accessory drag (alternator, pumps) and a driver who does not floor the pedal. The advanced
inertia field stays; with the default 0.505 kg m^2 the Mustang rises in 0.34 s; the field takes the owner's figure.

### B4. A strongest order on a primary resonance: now a finding on the page

`wsndPrimRes`: where a run's strongest order lies within 8 % of n c / (2 L) (n = 1-3, L the 4-Stroke tab's primary length,
c the run's mean tip gas as an estimate of the primaries' gas), the Sound tab's table says so under "Loudest order"
("order 9, 375 Hz: the primaries' own resonance, 32.2 in (817 mm) long (half a wavelength at 587 C gas, 353 Hz)"), and "B against A" adds
"Finding: the strongest order of A is ...". The test of round three's Mustang case, on the cached 10 mm runs of round three's Mustang (Quick 180 in, H-pipe), the full-throttle run at 2,500 RPM's strongest of
its 24 half orders is order 9 and the page now says "order 9, 375 Hz: the primaries' own resonance, 32.2 in (817 mm) long
(half a wavelength at 587 C gas, 353 Hz)" (6 % off: the tip gas is a little cooler than the primaries'); no other run of that
set triggers it. (The table's "Loudest order" column looks at orders up to 6 only, as before; the finding looks at all 24.)

## C. The listening files

In `/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/sound_ab4/` (not in the repository), made by
`tools/sound/round4/render4.js` from the runs kept by `runcache.js` (10 mm grid). `levels.txt` there:

```
Octave bands, dB re the total above 20 Hz (Welch, 32768-point Hann); energy above 3 kHz dB re the same total.
file                               dur s     20-60    60-125   125-250   250-500  500-1000 1000-2000 2000-4000 4000-8000     8000-  >3 kHz
rs660_r4_exhaust_only.wav           11.5     -15.3      -5.6      -2.7     -15.6     -10.8     -14.4     -17.3     -32.0     -47.4   -26.5
rs660_r4_with_engine_layer.wav      11.5     -15.3      -5.9      -2.9     -15.9     -10.3     -13.2     -15.2     -21.8     -31.7   -18.9
outback_r4_exhaust_only.wav          8.8      -7.3      -1.9      -9.2     -22.8     -15.2     -19.4     -26.7     -46.6     -73.1   -35.0
outback_r4_with_engine_layer.wav     8.8      -8.3      -1.8      -8.8     -22.8     -14.9     -19.0     -24.8     -28.7     -35.6   -26.1
v8_idle_r4.wav                       8.0      -4.1      -3.1     -11.4     -20.9     -21.2     -15.3     -32.1     -38.6     -66.8   -34.5
mustang_gt_r4.wav                    5.8     -15.0      -4.6      -4.7      -9.6      -9.3     -13.5     -22.6     -35.2     -51.7   -29.6
v8_chambered_r4.wav                  9.0     -11.0      -5.3      -7.9      -9.2      -5.3     -14.9     -18.9     -28.7     -60.6   -24.2
v8_glasspack_r4.wav                  9.0     -16.3     -12.5      -2.6      -4.8     -13.9     -36.7     -63.5     -66.0     -67.7   -62.5
idle_to_5500.wav                    34.6     -15.4      -6.6      -2.7     -15.8     -14.5     -10.9     -12.9     -17.6     -25.7   -14.6
full_idle_revs.wav                  70.5     -14.6      -0.6     -10.3     -22.1     -26.9     -29.1     -32.2     -33.6     -40.4   -31.2
```

The files (48 kHz 16-bit mono, peak-normalised to 0.9, reverb off, standing 6 ft behind the tips on asphalt, 10 mm grid):

rs660_r4_exhaust_only.wav       - RS 660 stock estimate, exhaust model only: 5 s idle (1,442 RPM), full throttle to 5,460 (0.47 s), held 2 s, fuel cut, idle; round three's statistics (no set applied).

rs660_r4_with_engine_layer.wav  - the same runs and seed with the RS 660 set (measured on the owner's 2026 RS 660, stock exhaust, mic 3 ft behind): engine and flow noise between the orders, the firings' measured spread / correlation / timing, the measured idle hunting; the layer is held at its no-load level during the full-throttle rise.

outback_r4_exhaust_only.wav     - Outback (validation model: cat as plain pipe, Spintech as a 7.2 L volume): idle 735 RPM, up to a 1,980 hold, back to idle; exhaust model only.

outback_r4_with_engine_layer.wav- the same with the Outback set (the owner's 2004 Outback, mic 3 ft behind): engine noise, measured firing statistics and hunting.

v8_idle_r4.wav                  - Mustang GT (Quick 180 in, H-pipe dual) idle, 8 s, exhaust only. No V8 recording exists, so no layer; the measured statistics are NOT applied either (two engines of other families are no basis for a V8): round three's cited statistics.

mustang_gt_r4.wav               - the same car: idle 650, blip to 3,300 (95 % in 0.32 s, peak 0.34 s, J 0.505 kg m^2), fuel cut, idle; exhaust only (unchanged physics since round three: no sourced blip change found).

v8_chambered_r4.wav             - the H-pipe system with its chambered muffler (the generic two-chamber inside of its 9.75 x 4 x 13 in case); no-load slow rev 650 -> 4,000.

v8_glasspack_r4.wav             - the same system with a glasspack of a real one's size: Thrush (Dynomax) 24214, 4 in round body 23 in long (JEGS listing), packing 100 kg/m^3 at the run's gas; its loss held above the 4 in case's first cross mode. Louder and fuller below 500 Hz (125-500 Hz bands -2.6 / -4.8 dB against -7.9 / -9.2 re each file's total) and much darker above 1 kHz in this 1-D model (1-2 kHz -36.7 against -14.9 dB).

idle_to_5500.wav, full_idle_revs.wav - the owner's recordings, whole files, for reference (read in place, not copied).

## D. Tests

One at a time, from web/ (logs in the scratch folder, t_*.log):

- `wsndreal_ui.js` (extended: section 4), on the final code: 51 checks, all pass. Round four's: every round-four stage
  off = round three's idle hold and blip sample for sample (round three's code, commit 601c0aa; largest differences 0 and
  0); the bundled sets hold statistics only (4,165 and 8,078 bytes, 612 and 1,258 numbers, no array over 29 against the
  limit of 32, no key named as audio or a phase, against 1.66 and 3.38 million samples in the recordings); the layer is
  offered for its family only (the V8 shows "No engine recording for this type yet", a parallel twin gets the RS 660's
  set; the A / B buttons play without it, Hear my exhaust with it); the half-cycle line on the RS 660 stock estimate's
  idle with its set 6.6 / 8.5 / 9.1 % (three seeds, 20 mm grid) against round three's 3.4 / 2.3 / 2.7 % and the
  recording's 9.4-10.9 %; the closed loop (the page's tracker and analysis on the played idle, 10 mm grid) gives a valid
  set with the firings varying 32.0 % against the set's 24.9 %; a learned set is saved with the project (engSets) and
  loads back, and a project from before round four loads with none. Round three's checks all still pass (the
  insertion-loss pins unchanged).
- `wsnd_ui` 26 pass, `wsndwav_ui` 7, `wsndpar_ui` 8, `wsndxo_ui` 7, `wsndmis_ui` 18, `wsndload_ui` 11, `rec_ui` 17,
  `recmis_ui` 5, `icrec_ui` 71, `sound_ui` runs clean (exit 0), `restemp_ui` 12, `progress_ui` 34, `jobs_ui` 60,
  `incremental_ui` passes (exit 0), `staleness_ui` 12: all pass. `ui_ui` 312 pass after the Thrush 24214's note kept its
  old words (its "every word of the page before" check found "case size not published on the source page" and the
  PartSource name gone when the note was first rewritten; the first source stays, the size's source is in the note).
  These ran before the last changes (the firings' timing not played by default, the generator's cache check, the Thrush
  note, "Not in the sound" naming the layer when it plays), each of which touches only a play with a set or the one
  catalogue note; wsndreal_ui and ui_ui were run again after them, and the full suite below ran on the final code.

The full suite once, on the final code: `python3 tools/run_all_tests.py --suite web,parity --no-build -j 2 --skip-slow`:
151 tests, 144 passed, 0 failed, 0 flaky, 7 skipped (the host program, OpenWAM and the F-100 runs are not here: as rounds two
and three), 2,756 s.

Pins changed: none of round three's. New pins: section 4 of wsndreal_ui. The dB(A) tables are unchanged except where the
simulated system changed: a round catalogue case's bore (its width, not the w x h rectangle's equivalent) and the packed
can's extra loss held above the shell's first cross mode (no change below it).

## E. Files

- web/index.html: the engine layer (engStretch, engStats, engCross, engBuildSet, engSetOk, engCalSrc, engAt, engLevels,
  engLayer, engFirPrep, engFirGen, engDtGen, engRank, cubSh, engFamily, engChoices, engCurrent, engActive, engInfo,
  engCaption, engLearnHtml, engLearnFromRec, engClean; ENG, ENG_SETS, ENG_LIM, ENG_GEO), its hooks in sndSynth,
  sndSynthMix, sndTrack, wsndRender, sndBlip3, wsndPlay, wsndListen, the Sound tab's controls, the recording section,
  projSnapshot / projApply (engSets); wsndPrimRes; the Thrush 24214's size; the round case's bore.
- web/tests/wsndreal_ui.js: section 4 (round four).
- tools/sound/analyze.py: octaves from 16 Hz, the energy above 3 kHz.
- tools/sound/round4/: runcache.js (the solver's runs kept once), render4.js (plays them), englearn.js (the bundled sets,
  the page's own analysis), putsets.py (writes them into the page), pagecases.js, compare.py (tables), stubprobe.js (B1),
  glasspack.js (B2), sets_stats.json (the sets with their validation copies: statistics only).
