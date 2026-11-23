# The RS 660 idle throb: what it is and what makes it (2026-11-23)

Targeted investigation of the slow "throb" in the owner's RS 660 idle recording (`validation/rs660-2026/recordings/
idle_to_5500.wav`), which five build rounds could not reproduce. Measurements: `validation/rs660-2026/analysis/`
(scripts a1-a8, outputs as CSV/JSON, README there). Literature: sources at the end, each opened.

## Summary for the shop (one page)

**What the recording shows, in plain words.** At idle the bike does not repeat the same engine cycle over and over. It
alternates: a loud, quick cycle, then a quieter, slower one, then loud and quick again. The crank itself speeds up and
slows down in step: alternate cycles last about 1 to 3 ms longer or shorter (cycles are about 80 ms). The pattern
holds for one to several seconds, then "slips" (two loud or two quiet cycles in a row) and carries on. That slipping
is what made earlier rounds think the throb drifted between 6.2 and 6.7 Hz and was not tied to the engine. It is tied
to the engine.

**Three corrections to earlier numbers.**
1. The idle is about **1,500-1,515 rpm** (1,535-1,545 rpm in the idle after the rev), not 1,425-1,468. Three
   independent checks agree (section 1). Half the cycle rate is therefore 6.3 Hz, right where the throb sits.
2. The loudest idle line is **order 5.5, not order 6**. With the speed 4-5 % too low, order 5.5 was labelled order 6.
   On the corrected speed, orders 2 and 6 are both weaker than their neighbours, as a 270-degree firing pattern
   predicts. There is no order-6 mystery.
3. The stretch labelled `idle_1170` (13-15 s) in `recording_orders.json` is a **2,290-2,320 rpm** hold (octave error).

**What causes it (ranked).**

| rank | explanation | verdict | what to do in the tool | tag | effort |
|---|---|---|---|---|---|
| 1 | The ECU's fast idle-speed correction (spark or torque, updated every cycle from the last cycle's speed) over-corrects, so each cycle undoes the last one. Present only when the bike idles under closed-loop control; absent off idle and right after a blip, as in the recording. | likely (leading) | Model a per-cylinder, one-cycle-delayed spark correction in the sequence mode (`e.cyc`), with its strength fitted to the recording's alternation (section 4). | new feature | M |
| 2 | Too much rotating inertia in the model. The model uses a car-derived 0.067 kg m2 for 660 cc; a sport bike in neutral is lighter (published only qualitatively). Less inertia makes any per-cycle torque difference swing the speed more and raises the loop gain of explanation 1. It also fits the model's too-small speed hunting (1.9-2.3 % against 3.3-4.5 %). | likely contributor | Bike presets: lower default inertia, tagged "estimate, unknown"; add an owner measurement (section 4). | rule change, needs an owner measurement | S |
| 3 | Combustion's own carry-over from cycle to cycle (residual gas). Published only for lean or very diluted running. | possible, secondary | No change until test 1 below says the spark is steady. | - | - |
| 4 | Fan, fuel pump, purge valve, room, phone processing | ruled out for the throb (they cannot make the crank alternate) | Stop chasing these for the throb. | rule change | - |
| 5 | Fixed cylinder-to-cylinder differences, unequal pipes, the collector, the airbox with 270/450 spacing, secondary-air (PAIR) pulses | ruled out (they repeat every cycle: period one) | Keep as they are; they do not make the throb. | - | - |

**Cheapest tests that would settle 1 against 3** (details in section 3): (a) log spark advance and rpm at idle with a
dealer or tuning tool; if the advance alternates cycle to cycle, explanation 1 is proved; (b) record 60 s of idle,
then 60 s holding the throttle by hand at the same rpm (closed-loop idle control normally stands down when the rider
opens the throttle); if the throb goes with the hand on the throttle, it is the control loop; (c) record a second
RS 660, preferably on a different ECU map version.

**Expected benefit.** The tool would stop treating the throb as an unexplained room effect, the twin's idle would get
its characteristic lope from a mechanism that also sets the speed hunting, and the validation would use the right
speed and order labels. Effort: S for the corrections, M for the controller in the sequence mode.

---

## 1. Measurements (recording 0.5-11.5 s and 28-31 s idle unless stated)

All numbers come from the scripts named; the recording cannot give spark advance, mixture, temperature or whether the
fan ran.

### 1.1 Idle speed (a1, a6)

| check | result |
|---|---|
| ratios of the three strongest idle lines (1 s windows, 11 windows) | 1.603 +- 0.039 and 2.193 +- 0.064; orders 2.5 : 4 : 5.5 give 1.6 and 2.2, orders 2.5 : 4 : 6 give 1.6 and 2.4 |
| speed from the phase of order 2.5 / 4 / 5.5 (0.3-12 s) | 1,509 / 1,513 / 1,517 rpm (sd 3.9 / 3.8 / 3.3 %); lines correlate 0.89 (2.5 vs 4) |
| cycle period from the envelope's autocorrelation (no order labels needed) | 80.2 ms at 2-6 s (1,496 rpm); 1,520 rpm over 0.5-11.5 s |
| idle after the rev (27.8-31.2 s) | 1,537-1,549 rpm (sd 4.0-4.5 %) |
| half the cycle rate | 6.30 Hz mean (5 / 95 % of the time: 5.94 / 6.69 Hz); 6.43 Hz after the rev |
| speed hunting | strongest line 0.16 Hz (first idle), 0.36 Hz (after the rev) |

### 1.2 Order levels at idle on the crank clock (a6, computed order tracking, dB relative to the loudest)

0.5: -45.3, 1: -30.2, 1.5: -16.8, **2: -18.0**, 2.5: -1.6, 3: -9.1, 3.5: -10.8, 4: -1.7, 4.5: -16.6, 5: -8.4,
**5.5: 0.0**, **6: -8.6**, 6.5: -9.2, 7: -10.9, 8: -9.3 (full list in `order_spectrum_idle.json`).

Arithmetic for a 270-degree twin (derived): two equal pulses per 720 degrees at 0 and 270 degrees; at crank order n the
second pulse lags by 2 pi n x 270/360; they cancel when 0.75 n = m + 1/2, i.e. orders 2, 6, 10, 14. Orders 2 and 6 are
both well below their neighbours (2 is 16 dB under 2.5; 6 is 9 dB under 5.5), as expected for unequal-but-similar
pulses. The earlier "order 6 loudest" (`recording_orders.json`, idle_start at 1,425 rpm) is order 5.5 read with a
speed 6 % low (5.5 x 1,514 = 6 x 1,388; at their 1,425 the 138.8 Hz line reads as order 5.84).

The quarter orders (the throb's sidebands) are strongest round order 5.5: 5.25 at -5.9 and 5.75 at -6.3 dB, against
-11 to -19 dB below their carriers round orders 2.5 and 4. Sidebands growing with order are the mark of a timing
(phase) alternation rather than a pure loudness alternation, which would give the same sideband ratio at every order.

### 1.3 Is the throb locked to the crank? (a2, a3)

| stretch | time-axis peak (Hz, depth) | half-cycle rate | crank-clock peak (order, depth) | depth at exactly order 0.25, phase held over the stretch | 1 s block depth at order 0.25 |
|---|---|---|---|---|---|
| 0.5-11.5 s | 6.70, 0.104 | 6.31 | 0.265, 0.093 | 0.016 | 0.143 |
| 0.5-6 s | 6.20, 0.129 | 6.29 | 0.249, 0.125 | 0.087 | 0.115 |
| 6-11.5 s | 6.69, 0.160 | 6.30 | 0.268, 0.134 | 0.063 | 0.188 |
| 28-31 s | 6.85, 0.171 | 6.42 | 0.263, 0.223 | 0.026 | 0.210 |

- The throb's depth (0.10-0.17 on the time axis) matches the task's 0.10-0.16.
- In 1 s blocks the component at exactly half the cycle rate is large (0.12-0.21), but its phase does not hold over a
  whole stretch: the difference phase (throb minus crank, `throb_phase_follow.json`) sits on plateaus for 1-2 s and
  then jumps by about half a throb period (0.4-0.85 of a cycle of the 6.3 Hz line). A half-period jump is a sign flip
  of a strong/weak alternation: which cycle is the strong one changes.
- A fixed-frequency clock at the stretch's time-axis peak holds phase better in 6-11.5 s (concentration 0.76 against
  0.18). On its own that would suggest an unlocked 6.7 Hz source. It does not survive the cycle-by-cycle test below:
  a source outside the engine cannot make the crank's cycle durations alternate in step with the loudness. Regular
  sign slips every 1-1.5 s mimic a fixed offset frequency; the recording is too short to tell the two apart by
  spectrum alone. The instantaneous-frequency regression (throb frequency on half-cycle rate) is inconclusive
  (slope 0.58, correlation 0.18) because the slips dominate the instantaneous frequency.

### 1.4 Cycle by cycle (a4: crank clock from order phase; a7, a8: waveform matching, no narrow-band clock)

| stretch | rpm | cycle-energy autocorrelation lag 1 / 2 | cycle-duration autocorrelation lag 1 / 2 | loud cycle vs its duration | signed alternation, energy vs duration |
|---|---|---|---|---|---|
| idle 0.5-11.5 s, crank clock (a4) | 1,515 | -0.78 / +0.69 (lags 3-4: -0.66 / +0.44) | -0.38 / +0.36 | r = -0.74 | - |
| idle 0.5-2.3 s (a8) | 1,564 | +0.48 / +0.24 | -0.07 / -0.06 | r = +0.18 | +0.11 |
| idle 2.3-11.5 s (a8) | 1,497 | -0.35 / +0.32 | -0.46 / +0.45 | r = -0.68 | **-0.84** |
| idle after the rev 28-31 s (a8) | 1,533 | -0.61 / +0.64 | -0.55 / +0.46 | r = -0.68 | **-0.84** |
| idle right after a blip 15.6-18.2 s (a8) | 1,464 | +0.01 / +0.10 | +0.34 / -0.13 | r = -0.24 | -0.17 |
| hold 12.6-14.0 s (a8) | 2,290 | +0.14 / -0.43 | +0.01 / -0.17 | r = +0.42 | -0.34 |
| hold 23.8-25.3 s (a8) | 5,396 | +0.39 / -0.23 | -0.30 / +0.17 | r = -0.12 | -0.05 |

Reading the table:
- Where the throb is present, whole cycles alternate: lag 1 negative, lag 2 positive (a perfect alternation is -1 /
  +1). The alternation is in the crank speed too, measured two independent ways (order-line phase, waveform matching),
  both blind to a pure change of loudness.
- The loud cycle is the short (fast) cycle, and the loudness alternation and the speed alternation flip sign together
  at every slip (signed correlation -0.84 in both alternating stretches). One engine cause drives both.
- Size: in 8-cycle blocks the duration alternates by 1.0-2.7 ms about an 80 ms cycle (`cycle_durations_direct.json`):
  +-1.3 to 3.4 %, i.e. the pulses wander about +-5 to 12 crank degrees from an even clock, the size the quarter-order
  sidebands imply (1.2). The cycle energy alternates by 5.8-9.1 % of its mean in the same blocks
  (`alternation_by_stretch.json`, block means below 1,500 / above 1,540 rpm); block energy and duration alternation
  correlate r = 0.77.
- Bands: present in every band; cycle-energy lag 1 is -0.79 in 30-200 Hz, -0.35 in 200-1,000 Hz, -0.36 in
  1-5 kHz, -0.56 in 5-15 kHz (a4, whole idle); deviations correlate 0.49-0.80 between bands. So it is mostly an
  alternation of the whole cycle, strongest in the low orders.
- Which firing: in all four idle stretches the firing that follows the **short** (270-degree) interval alternates
  strongly (lag 1 -0.64 to -0.82), the other one weakly (-0.02 to -0.43) (a4, lobes 246-262 degrees apart). The
  mapping of an acoustic lobe to a cylinder is not certain from one microphone.
- Where it is absent: the first 1.8 s of the file (1,564 rpm), the idle right after the 2,300 rpm blip (15.6-18.2 s,
  the engine recovering from 1,420 to 1,500 rpm), and both holds. It is not a plain function of speed: inside the
  first idle the alternation is larger in faster blocks (9.1 % above 1,540 rpm against 5.8 % below 1,500 rpm,
  r = +0.23) and grows with time (r = +0.39); warm-up cannot be separated from time here.
- The idle right after the blip also sounds different: integer orders lead (8, 6, 3, 5, 2 within 6 dB) where the
  first idle has 5.5, 2.5 and 4. The recording cannot say why (fan or charging load switching, a post-blip control
  mode, microphone moved); it is noted, not explained.

### 1.5 Fixed-frequency sources (a5)

After the engine stops (31.8-34.5 s) a tone at **65.0 Hz** with harmonics near 130 and 195 Hz stays, 31 dB over the
floor and about 14 dB under the idle's strongest lines (a fan, pump or other device; the recording cannot say which).
While the engine runs its prominence is not consistent (`fixed_tones.csv`). A 65 Hz tone beating with order 2.5
(about 63 Hz) would make a beat near 2 Hz that wanders with the speed, not a crank-locked 6.3 Hz alternation. It is
not the throb.

### 1.6 What the recording can and cannot tell

Can: the idle speed and order labels; that the throb is a crank-locked period-two alternation with slips; that crank
speed and loudness alternate together (loud = fast); where in the recording it is and is not; that the cycle
durations alternate by about 1-3 ms. Cannot: whether the spark, the fuel or the combustion itself alternates first;
the rotating inertia; engine temperature; whether the fan ran; which lobe is which cylinder for certain.

## 2. Mechanisms: signatures, likelihood, sources

Key fact for every row (derived): any fixed geometry or fixed per-cylinder difference repeats every 720 degrees, so it
makes lines at multiples of order 0.5 only. A line at order 0.25 needs something that differs between consecutive
cycles in a repeating way: a state carried from one cycle to the next with a gain below -1/2 or so (an over-correcting
feedback), or a source outside the engine.

| mechanism | expected signature | the recording | verdict |
|---|---|---|---|
| Fast idle-speed correction by spark/torque, updated each event or cycle from measured crank speed (per-cylinder versions exist: US 5,701,865 and US 6,024,070, Chrysler, per-cylinder crank acceleration -> per-cylinder spark correction each firing; US 4,572,127, Ford, spark advance changing with speed error). Over-correction (loop gain per cycle between 1 and 2) gives a period-two alternation; noise makes it slip. | crank-locked order-0.25 line in speed AND loudness, loud = fast, slips, only when the idle controller is in charge (not off idle, possibly not right after a blip) | all of these; lag-1 of energy -0.78 implies a per-cycle multiplier near -0.8 (an AR(1) process with coefficient a has lag 1 = a, lag 2 = a^2: -0.78 / +0.69 against -0.78 / +0.61) | **likely (leading)**. Not proved: the RS 660's ECU strategy (Marelli 11MP) is not published. The 2026-11-22 round already saw its own fast spark loop with a one-cycle delay "held in a limit cycle between its bounds" and moved to a two-cycle delay (SOUND_IDLE_PHYSICS section 6): the model shows the same class of behaviour when the delay is short. |
| Lower rotating inertia than modelled | any per-cycle torque difference moves the speed more; raises the gain of row 1 | speed alternates +-1.3-3.4 % per cycle; hunting sd 3.3-4.5 % against the model's 1.9-2.3 % | **likely contributor**. Model default 0.067 kg m2 is a car scaling (0.255 kg m2 per 2.5 L, Stotsky et al., as cited on the page). Sport-bike cranks are light (Anderson, Cycle World 2003, qualitative; Kimishima et al., SAE 971060, abstract: crank inertia "cannot be ignored" in bike dynamics; no numbers found). |
| Intrinsic speed-to-phasing feedback (a faster crank stretches a burn of fixed duration in ms over more degrees, later phasing, less work at retarded idle spark) | same as row 1 | same | **unlikely as the whole cause** (derived, order of magnitude): a 2 % speed rise stretches a 40-degree burn by 0.8 degree; at an assumed 2 %/degree work sensitivity that is 1.6 % of about 100 J = 1.6 J, which at an assumed I = 0.02-0.05 kg m2 (I w^2 = 500-1,250 J at 1,510 rpm) moves the speed only 0.13-0.33 %: gain 0.07-0.16, far below the 1.5+ needed. |
| Residual-gas carry-over (prior-cycle coupling; Daw and co-workers) | period-two or chaotic per-cylinder combustion, loudness first, speed following | cannot be told apart from row 1 by sound | **possible, secondary**. Published period-two/bifurcation behaviour needs lean mixtures or very high dilution: in a stoichiometric engine at 1,600 rpm, stable SI at 10-25 % EGR (IMEP COV 2-4 %), unstable mode-switching only at about 37-55 % (Havstad et al. 2010); Daw and Finney 2011 model the instability at high internal EGR. The model's own RS 660 idle has 27-33 % burned gas, below that range. Also, residual coupling acts per cylinder; the recording's strong speed alternation needs both cylinders or a big swing in one. |
| Closed-loop lambda (switching sensor) | a slow limit cycle; commanded modulation 0.25-1 Hz in a production-style controller (Maloney, MathWorks 2014) | 6.3 Hz period two: no; 0.16-0.36 Hz hunting: same range | **ruled out for the throb**; possible for the slow hunting |
| Idle air (throttle) control hunting | sub-hertz; the air path has about a revolution of delay plus manifold filling (Di Cairano et al. 2012: about 360 crank degrees intake-to-torque delay at 600 rpm, controller sampled every 30 ms) | the slow 0.16-0.36 Hz hunting; not the throb | **ruled out for the throb** |
| Fixed per-cylinder differences, unequal primaries, collector, catalyst, airbox with 270/450 spacing | repeat every cycle: half-order lines only (arithmetic above) | the throb is at order 0.25 | **ruled out** (the airbox coupling gives a stable strong/weak pair within each cycle, not an alternation of cycles, unless it feeds a cycle-to-cycle state: that is row 4) |
| Secondary air (PAIR) | the RS 660 has one (reed valve, solenoid, air from the airbox into the exhaust: Jetprime kit listing; how PAIR works: Honda GL1800 manual); air drawn once per exhaust event: period one | - | **ruled out** as a source; may shape the pulse sound |
| Evaporative purge valve | duty-cycled at a fixed 5-20 Hz with audible pulsing (US 6,739,573, Siemens) | not crank-locked; cannot alternate the crank | **ruled out** for the locked throb; cannot be excluded as a weak extra unlocked line |
| Cooling fan, fuel pump, 65 Hz device, room standing wave, phone processing (gain control, noise suppression) | fixed frequency or slow gain changes, not tied to the crank; cannot change cycle durations | the crank alternates in step with the loudness (signed r = -0.84) | **ruled out** for the throb |
| Cylinder skip-fire or cylinder-selective strategies at idle | near-misfires every other event (energy alternation of tens of %) | 6-9 % energy alternation, no misfire-like cycles | **unlikely**; no source for any RS 660 strategy |
| Neutral gear rattle with period doubling | impacts, mostly high band | cannot alternate crank speed by 2-3 %; the one paper opened (Krak and Singh 2017) reports no subharmonics | **unlikely** |
| Charging/alternator load steps | step changes, not alternation | - | **ruled out** for the throb; possibly the different sound of the post-blip idle (1.4) |

## 3. Decision table and cheapest settling tests

| question | test | cost | reading |
|---|---|---|---|
| ECU control loop (1) or combustion carry-over (3)? | Log spark advance and rpm at idle with a diagnostic/tuning tool, as fast as it logs | dealer visit or tool | Spark alternating cycle to cycle, in step with speed: row 1 proved. Spark steady while the speed alternates: rows 3/inertia. A log slower than about 25 samples/s cannot see a 6.3 Hz alternation (it aliases); then use the next test. |
| Same question, no tools | Record 60 s of warm idle, then 60 s with the throttle held by hand at the same rpm (about 1,500), same phone position | free | Throb gone with the hand on the throttle: control loop (idle control normally hands over when the rider opens the throttle; the RS 660's exact logic is not published, so a negative result is weaker). |
| Is it this bike or the model/strategy? | Record a second RS 660 at idle, same position; note its ECU map version (maps were updated by Aprilia in 2021, TSB MC-10190117) | free if a friend has one | Same throb: strategy/engine type. None: this bike (or its map). |
| Warm-up, fan, electrical load | Record from cold start to fan cut-in, 2-3 minutes continuous, saying "fan on" aloud when it starts; then 30 s with high beam on | free | Tells whether the alternation follows temperature or load, and whether the post-blip "different" idle is a load change |
| Room / microphone | Two phones at once: behind the tip and beside the engine | free | Not needed for the throb (already engine-locked), useful for the tool's other comparisons |
| PAIR | Do not disconnect or block the secondary-air system on a road bike to test this: it is an emissions-control device, disabling it is tampering, and it cannot make a period-two pattern anyway. | - | - |

## 4. Model changes (the 1-D model can represent the leading explanation)

**4.1 Per-cycle idle spark correction (new feature, sequence mode `e.cyc` only, JavaScript; no Rust change needed since
`e.cyc` is already JS-only).** For each cylinder i, after its expansion stroke in cycle k compute the mean crank
speed over that stroke, N_i(k). For its next firing set

  theta_i(k+1) = theta_base - K_theta x (N_i(k) - N_target), clipped to +-7 degrees (the round's existing fast-loop
  authority, ASSUMED 30 % of a 20-25 degree reserve).

One-cycle delay, proportional. Choose K_theta so the closed loop's per-cycle multiplier is about -0.6 to -0.85
(fitted, not sourced: the recording's lag-1 of cycle duration is -0.46 / -0.55, of cycle energy -0.35 to -0.78).
In engineering units (derived, all ASSUMED inputs): gain g = K_theta x (dW/dtheta) / (I x w x 2 pi / 60), with
dW/dtheta about 2-3 J per degree (2-3 % of about 100 J per cycle near a retarded idle spark), I = 0.02-0.05 kg m2,
w = 158 rad/s: I w 2 pi / 60 = 0.33-0.83 J per rpm, so g = 1.6-1.85 needs K_theta of about 0.2-0.3 degree per rpm at
0.02 kg m2 and 0.4-0.8 at 0.05 kg m2. With the recording's +-60 rpm hunting that would hit the +-7 degree authority,
so expect the loop to saturate part of the time (the 2026-11-22 round's one-cycle-delay run did exactly that). Keep the existing slow air loop (crossover 0.7 rad/s) and the
two-cycle-delay fast loop for the other engines; give the bike presets this per-cylinder variant. Expected effect:
crank-locked order-0.25 line with slips, loud = fast, speed hunting larger.

**4.2 Rotating inertia for bike presets (rule change, needs an owner measurement).** Replace the car scaling
(0.255 kg m2 per 2.5 L, 0.067 kg m2 at 660 cc) for motorcycle presets by an explicit "estimate, unknown" value and
ask for a measurement. A no-cost owner measurement: the coast-down after a blip (fuel cut) gives dN/dt = -T_loss / I;
with the loss torque at idle equal to the engine's idle torque (unknown, too), it gives only a ratio, so the honest
first step is to fit I together with K_theta to the recording's hunting (sd 3.3-4.5 %, 0.16-0.36 Hz) and alternation.

**4.3 Corrections to the validation data (new data).** RS 660 idle 1,500-1,515 rpm (first idle), 1,535-1,545 rpm
(after the rev); `idle_1170` is a 2,290-2,320 rpm hold; the loudest idle order is 5.5. The model run at 1,442 rpm
(`validation/rs660-2026/model/NOTES.md`) is 4-5 % slow, which moves every order by that much against the system's
resonances. (Data files not edited here; this brief records the corrections.)

**4.4 Validation metrics to add (new check).** On the played idle, heard at the recording's microphone position:
cycle-energy and cycle-duration autocorrelation at lags 1 and 2 (targets above), the signed alternation correlation
energy vs duration (target about -0.8), the number of sign slips per 100 cycles (recording, 5-cycle smoothed signed alternation:
9-15 sign changes in about 100 cycles, 2.3-11.5 s), and the 1 s block depth at order 0.25 (target 0.12-0.21). These replace the 6.2-6.7 Hz band measure,
which mixes the locked line with slips and speed swings.

## 5. What the tool does today (checked by grep / reading the repo docs)

- Fast spark loop: proportional, two-cycle delay, crossover at 50 degrees phase margin, +-7 degrees
  (SOUND_IDLE_PHYSICS_2026-11-22 section 6); a one-cycle delay was tried and limit-cycled. Not per cylinder.
- Inertia: page default from 0.255 kg m2 per 2.5 L (web/index.html, "Engine rotating inertia (advanced)").
- The 6.2-6.7 Hz modulation is treated as "unexplained, probably structural or in the room" (SOUND_IRREGULARITY
  section 5, SOUND_REALISM_ROUND4 A.8). This brief replaces that conclusion.

## Sources (opened)

1. J. M. May, J. Fiaschetti, G. E. Stauffer (Chrysler), "Individual cylinder idle spark control", US 6,024,070,
   filed 1998. https://patents.google.com/patent/US6024070 (per-cylinder crank acceleration -> spark correction each
   firing; proportional term added because integral-only control overshoots and rings).
2. C. P. Thomas et al. (Chrysler), "Method of adjusting idle spark for an individual cylinder...", US 5,701,865,
   filed 1996. https://patents.google.com/patent/US5701865
3. R. L. Morris (Ford), "Interactive spark and throttle idle speed control", US 4,572,127, filed 1985.
   https://patents.google.com/patent/US4572127 (spark advance changes with speed error).
4. S. Di Cairano, D. Yanakiev, A. Bemporad, I. V. Kolmanovsky, D. Hrovat, "Model Predictive Idle Speed Control:
   Design, Analysis, and Experimental Evaluation", IEEE TCST 20(1), 2012.
   http://cse.lab.imtlucca.it/~bemporad/publications/papers/ieeecst-idlespeed.pdf
5. M. A. Havstad et al. (LLNL/ORNL incl. C. S. Daw, C. E. A. Finney), "Detailed Chemical Kinetic Modeling of
   Iso-octane SI-HCCI Transition", SAE 2010 World Congress. https://www.osti.gov/servlets/purl/977228
6. C. S. Daw, C. E. Finney, "Dynamic instabilities in spark-ignited combustion engines with high exhaust gas
   recirculation", AIP Conf. Proc. 1339 (ICAND 2010), 2011 (abstract page).
   https://www.ornl.gov/publication/dynamic-instabilities-spark-ignited-combustion-engines-high-exhaust-gas-recirculation
7. M. Wendeker, J. Czarnigowski, G. Litak, K. Szabelski, "Chaotic Combustion in Spark Ignition Engines", about 2002
   (year not on the page). https://arxiv.org/pdf/nlin/0212050 (idle at 850 rpm; irregular dynamics vary with spark
   advance; no mixture stated).
8. P. Maloney, "Developing a Period-Based Air-Fuel Ratio Controller Using a Low-Cost Switching Sensor", MathWorks,
   2014. https://www.mathworks.com/company/technical-articles/developing-a-period-based-air-fuel-ratio-controller-using-a-low-cost-switching-sensor.html
9. D. Balsdon (Siemens Canada), "Canister purge valve noise attenuation", US 6,739,573, filed 2000.
   https://patents.google.com/patent/US6739573
10. Jetprime secondary air (PAIR) blanking kit for Aprilia RS 660, seller listing (maker's claim).
    https://www.motorcycleraceparts.co.uk/aprilia-rs660-jetprime-secondary-air-re-circulation-system-pair-blanking-plate-kit
11. Honda GL1800 service manual, PAIR description (manualslib page 73).
    https://www.manualslib.com/manual/1142922/Honda-Gl1800.html?page=73
12. "Half a superbike, twice the fun: your in-depth look at Aprilia's new 660 motor", MCN.
    https://motorcyclenews.com/news/new-tech/aprilia-660-engine (Marelli 11MP ECU, 48 mm (1.89 in) throttle bodies,
    catalyst and underslung silencer).
13. Aprilia RS 660 technical communication A_210321_TC_EN (ECU map update), NHTSA TSB MC-10190117, 2021.
    https://static.nhtsa.gov/odi/tsbs/2021/MC-10190117-0001.pdf
14. Aprilia India, RS 660 technical specifications (ride-by-wire). https://apriliaindia.com/images/rs-660/tech_specs.pdf
15. T. Kimishima, T. Nakamura, T. Suzuki, "The Effects on Motorcycle Behavior of the Moment of Inertia of the
    Crankshaft", SAE 971060, 1997 (abstract). https://papers.sae.org/publications/technical-papers/content/971060/
16. S. Anderson, "Engine braking", Cycle World, Aug 2003. https://issues.cycleworld.com/article/2003/8/1/engine-braking
17. M. D. Krak, R. Singh, "Development of a scientific torsional system experiment containing controlled single or
    dual-clearance non-linearities", MSSP 84, 2017. https://par.nsf.gov/servlets/purl/10060294

Cited from the repo, not re-opened here: US 7,418,943 (fast spark idle loop) and Stotsky et al. 2000 (inertia), as
used in SOUND_IDLE_PHYSICS_2026-11-22.

## Could not find or verify

- The RS 660's idle strategy (Marelli 11MP): whether it corrects spark per cylinder per cycle, its gains, delay,
  authority, and when it hands over to the rider. Not published; the decisive evidence would be a spark log.
- The RS 660's warm idle-speed specification (the searches found no manual page).
- Any measured crank-plus-clutch rotating inertia for a sport-bike twin (only qualitative statements found).
- Any published period-two idle alternation in a stoichiometric production engine caused by an idle controller: the
  mechanism is standard discrete-time control behaviour, but no paper or patent opened describes it on a real engine.
- What the 65 Hz tone after shutdown is, and why the idle right after the blip has integer orders leading.
- Whether the PAIR solenoid is open at idle on this bike (the GL1800 manual says only that the ECU switches it by
  conditions).
- Spark/coil layout for a home-made spark pickup (not checked, so no such test is proposed).

Searches used: 21. Sources opened: 17 (plus 3 that could not be retrieved or held nothing usable).
