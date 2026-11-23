# Everything you hear that is not the tailpipe pulse: engine, intake, shell and asymmetry (research, 2026-11-23)

Research note for the Sound tab's engine layer (`engLayer`, `ENG_SETS`, `engFamily` in web/index.html; round four,
docs/SOUND_REALISM_ROUND4_2026-11-22.md). Reading and writing only: no solver, sound or test runs. Two small
pulse-train calculations (seconds each) were run for section 6; their formula is given. Data files:
`validation/engine-noise/` (README there). Evidence tags: **verified** (read in a source opened for this note),
**secondary** (read in an opened source that cites an older original I did not open), **derived** (arithmetic shown),
**owner** (this repo's own recordings and video checks), **unverified / assumption** (no source; said so where used).

The web-search budget for this session ran out partway through. Items I would have searched for next are listed in
section 10, not guessed.

---

## Summary for the fabricator (one page)

**Why a symmetric V8 comes out too clean.** Real recordings have something between the exhaust notes: the engine's
own clatter, combustion and valve noise, intake roar, and small differences from pipe to pipe. The tool learns that
"something" from the owner's recordings, but only for the twin and the flat-four. A V8 has no recording, so between
its notes there is silence, 30–80 dB down where a real car is 11–19 dB down.

**The finding that matters most.** I worked out how much "dirt" between the notes comes from cylinders that are a
little different from each other (a little more air, fuel or spark in one cylinder). The answer: **very little**. A
2–3 % fixed spread between cylinders gives lower notes only 36–43 dB under the firing note on a V8. To reach the real
11–19 dB, each cylinder would have to be about 30–80 % different, and production engines are not: published spreads are
0.1–1.7 % in charge and under 1 % in IMEP. **Pipe-length differences** are much stronger. An end-outlet log manifold,
where each port is one bore spacing further from the outlet, gives −31 dB at idle and up to −12 dB at 6,000 RPM.
That is the right size. So "production asymmetry" belongs in the pipe geometry, which the tool already accepts per
cylinder, and in the engine layer, not in a combustion fudge.

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Generic engine layer for engines with no recording**: build a set in the same format as a learned one (third-octave levels at a few speeds, an envelope against crank angle, cycle statistics) from the sourced laws in section 9. Label it "generic estimate". A learned set replaces it as soon as one exists. | new feature | V8 (and every other engine) stops sounding "too clean between the notes". This is the 30–80 dB gap. | M |
| 2 | **Use no-load slopes for stationary revs, not the published full-load laws.** The ISVR petrol law rises 15 dB per doubling of RPM, but that is a law for an engine under load. The owner's two recordings of free revs rise only 3.3–4.5 dB per doubling at 2–8 kHz. Revving a parked car is no load. | rule change (in item 1) | Stops the generic layer from swamping the exhaust at high RPM. | S |
| 3 | **Warn when the system is perfectly symmetric and no engine layer plays**: "between the notes is silence; a real car has engine and pipe differences here". | new check | Honest message instead of an unreal "exotic". | S |
| 4 | **Stock manifolds: offer the log-manifold path differences** (port n is n × bore spacing further from the outlet) through the per-cylinder primaries the solver already takes (`exhaust.per_cyl`). | new feature | The biggest sourced cause of production sub-orders, with no fudge. | S–M |
| 5 | **A small fixed per-cylinder spread** (default 2 % amplitude, range 1–5 %) for the half-order "throb" asked for in RESEARCH_SOUND_ACCURACY item 3, stating that it adds only −35 to −45 dB lines. | new data | A small slow throb at idle. It does not fix the "too clean" problem. | S |
| 6 | **Cycle-locked events in the generic layer**, each cylinder its own: valve seating at that cylinder's intake and exhaust closing; combustion noise from the solver's own cylinder pressure (300 Hz–2 kHz follows dp/dθ, above 2 kHz follows d²p/dθ²); direct-injection tick above 5 kHz on DI engines. Do not use steady hiss. | new feature | "Clatter" with the right rhythm. The sub-orders then come from the engine, as they do on a real car. | M–L |
| 7 | **Record the owner's next V8 for 2 minutes**: idle and three steady holds, phone 3 ft (0.9 m) behind, and once at 1 m beside the open hood. | needs an owner measurement | Replaces the generic V8 layer with a measured one. Nothing else comes close. | S (owner) |

What could not be sourced: a numerical structural-attenuation curve for any spark-ignition engine; any level law in RPM
for valve-train or piston-slap noise; piston-slap crank angles; intake orifice levels by airbox, open filter or ITB;
pass-by source rankings with numbers for cars; levels for catalytic-converter or turbo whine (section 10).

---

## 1. Combustion noise

**Findings.**
- **Speed and bore law (diesel context).** Radiated sound intensity I ∝ Nⁿ B⁵, with n from 2.5 to 4.5 depending on the
  combustion system (Priede, as given in BNL-67163, 1999). In dB that is 7.5–13.5 dB per doubling of speed and
  15 dB per doubling of bore (derived: 10 n log 2; 50 log 2). **secondary**.
- **Cylinder-pressure spectrum split.** Below about 300 Hz the spectrum follows peak pressure. From 300 Hz to 2 kHz it
  follows the first derivative of pressure, and above 2 kHz the second derivative. Combustion noise dominates the
  radiated spectrum at 800 Hz–4 kHz (Austen and Priede). Both from Narayan's PhD thesis (Roma Tre, 2016, §§ 4.5,
  4.11). **secondary**.
- **Anderton's structure.** The intensity is a radiation efficiency times the square of a block mobility times the
  piston force (πB²/4)·p. Over 0.8–3 kHz the pressure spectrum falls as a straight line whose slope is the "combustion
  noise index" (Narayan 2016, eqs. 1.1–1.9). **secondary**.
- **Structure attenuation, the cylinder-pressure-to-sound filter.** No numbers were found for a spark-ignition engine.
  A review says the structure response falls by about 10 dB(A) over 500 Hz–5 kHz, and that of DI high-speed diesels
  by about 12 dB over the range to 5 kHz (Narayan and Singh, Hidraulica 3/2021). **secondary**. The AVL generic curve
  is used as a black box in the papers that were opened (Singh et al., Sandia, SAE 2024-01-2819), and its values are
  not printed there. The Chalmers MSc (Söderberg 2013) measures attenuation with loudspeakers on a diesel block but
  gives no reusable curve.
- **SI combustion-noise metric.** A single-cylinder DI spark-ignition engine (86 × 95.1 mm, 1,400 RPM, knock-limited
  load), with the A-weighted cylinder-pressure noise level through the AVL generic attenuation, gave 500-cycle means
  of 70.9–72.4 dB(A). Single cycles ranged from 64 to 84 dB(A), and the worst gasoline cycle was 82.3 (Singh et al.
  2024). **verified**. This is a metric, not a level at a stated distance.
- **Level effects (diesel).** Doubling the injection rate raises combustion noise by 6 dB; turbocharging lowers it by
  2–3 dB (Singh, Bharadwaj, Narayan, Tehnički glasnik 2016). **secondary**. The repo's target-sounds note already
  carries Honda's statement that a turbo mutes the combustion-noise range by about 15 dB(A).

**What the tool does today.** No combustion noise is in the exhaust model. It is in a learned layer's residual, mixed
with everything else (round four A.5). The solver can output a cylinder pressure trace (round three § 0.4: "wave_wasm
checks it"); I did not check whether the Sound path reads it.

**Proposed change.** Generic layer component C (section 9): the solver's per-cylinder pressure trace, high-passed. Its
dp/dθ part sets 300 Hz–2 kHz and its d²p/dθ² part sets the range above 2 kHz. Apply a structure filter of −10 dB(A)
falling from 500 Hz to 5 kHz (the review's figure; low confidence), then scale it to the anchor in section 9. Each
firing then carries its own combustion "crack", at its own crank angle, with its own cycle-to-cycle variation, since
the solver already draws combustion cycle by cycle (SND_SEQ).

**How to validate.** On the RS 660 and Outback sets, build a generic layer for the same engine and compare it with the
learned residual's third-octave levels by stretch (the existing compare.py measures). Pass if it is within the
learned set's own stretch-to-stretch spread at 0.5–8 kHz.

## 2. Mechanical noise

**Findings (frequency bands, secondary unless marked).** These are from one review's table (Singh et al. 2016,
Table 1): combustion 500–8,000 Hz; piston slap 2,300–8,000 Hz, set by skirt-to-liner clearance; valve train
500–2,000 Hz, set by acceleration and seat gap (lash); cooling fan 200–2,000 Hz; intake 50–5,000 Hz. The same review
gives a V6's radiated levels by surface (block 78, head 76, crankcase 79, intake manifold 78.9, cam cover 78.3, front
cover 78.0, exhaust manifold 74.5, oil pan 73.7 dB(A); conditions not given). The surfaces are within 5 dB of each
other, so no single surface dominates.

**Time structure (verified).**
- **Valve seating** is a discrete impact once per cycle per valve set. On a 1.8 L turbo GDI four with DOHC end-pivot
  rockers and dual VVT, cylinder 1's seating impact sat at 630° of a 720° cycle. A fault knock in the VVT phaser sat
  at 445°. Both appeared at ~1,000 and ~2,100 Hz, repeating at half order every 0.17 s (Xu Zheng et al. 2020). That
  is a 706 RPM hot idle (derived: 120 / 0.17).
- **Direct-injection fuel system at idle** (Watanabe et al., Hitachi, ISMA 2010). The rig was a V6 spun on one
  camshaft at 750 crank RPM, 5 MPa rail, 0.8 ms pulse width, 4 microphones at 1 m. Rail and pump impacts at 1–3 kHz
  last through each pump pressurisation stroke. Isolating the rail took 5 dB(A) off that band, and isolating the
  injector at 1.6 kHz took 5.5 dB(A) (rubber), 3 dB(A) (spring washer) or added 5 dB(A) (laminated steel). Injector
  tick sits above 5 kHz, and suspending the injector took up to 3 dB(A) off. At idle the fuel-system noise is more
  noticeable than the crank and cam noise or the combustion noise.
- **DI ticking is worst at low part load**: 25–50 N·m at 1,250–1,750 RPM on a series 4-cylinder DI gasoline engine.
  Injector and pump noise overlap at 4–12 kHz. Tripling the rail pressure roughly doubled the structure-borne
  amplitude (+6 dB, derived 20 log 2), and a fivefold increase roughly tripled it (Schneider, Luft, Rottengruber 2021,
  CC BY 4.0).
- **Piston slap**: the opened tribology paper (Korkos and Nikolakopoulos 2020) detects slap events with wavelets on a
  single-cylinder engine, but its text gives no crank angles I could use. The timing near firing TDC used below is an
  **assumption**.
- **Pushrod against OHC; timing drive; accessory drive; bearings and gears**: no numbers found (only qualitative lists).
  A main-bearing clearance cut of 0.013 / 0.024 mm lowered a 1.8 L 16-valve four by 0.8 / 1.2 dB(A) at 1 m (Deryabin
  2022, as cited in the HCMUTE review). **secondary**.

**Level laws for mechanical noise against RPM**: none found with numbers. The review says only that mechanical noise
rises with engine speed.

**What the tool does today.** None of it is modelled. The learned layer keeps only the residual between orders. Any
engine-locked mechanical sound above 3 kHz sits in the "order part" with the stock exhaust's high orders and is
dropped (round four A.5, measured 13–19 dB under the residual).

**Proposed change.** Generic layer component M: short decaying bursts at fixed crank angles per cylinder. The bursts
are valve seating at that cylinder's intake-closing and exhaust-closing angles from the cam inputs, band 0.5–2 kHz,
and piston slap at firing TDC + 0–20° (assumption), band 2.3–8 kHz. Each cylinder gets a fixed amplitude (section 6)
and a per-cycle draw. On DI engines (an input), add a tick above 5 kHz at each injection (angle an assumption) and a
1–3 kHz burst per pump stroke (lobe count an assumption, default 3). Levels come only from the anchor (section 9),
split across the bands by the anchor's measured third-octave shape.

## 3. Intake orifice noise

**Findings.** Intake noise rises 10–15 dB from idle to full load (Smith 2002 as cited in the HCMUTE review;
**secondary**). On a typical muffled heavy truck at 50 ft (15 m) the intake was 75 dB(A), against exhaust 85 and engine
78 (Close and Wesler, TRB SR 152; **verified**, trucks only). Baldan et al. (2015) model intake as low-passed noise
gated by the intake-valve function into a waveguide with −0.5 end feedback. That is their tuning, not measured
physics. A laboratory orifice replica radiated 8–15 dB(A) more to the front than to the rear, and about 8 dB(A) less to
the sides (Braun, Walsh, Horner, Proc. IOA; **verified**, a rig, not a car).

**Not found**: intake orifice spectra in dB for an airbox against an open filter against ITBs, order content against
throttle, or intake against exhaust for a car at a rear listening position. The two theses that would have them were
not retrieved: Knutsson (KTH 2009), because the connection failed twice, and van der Walt (ISVR 2002), refused (403).
The Selamet V6 resonator data in the intake note are figures only.

**What the tool does today.** The whole-engine runs treat the intake mouth as a fixed-pressure boundary (round two
(iv)), so no intake sound is played. The intake tab has its own Helmholtz insertion-loss tools (not checked here).

**Proposed change.** Generic layer component I, only when the listener is ahead of the rear axle or beside the car:
the intake runner's own mouth pressure from the solver, if the runner is resolved; otherwise none. Behind a
front-engined car the body shields it (the amount is unsourced), so the default for "behind" is off, with a caption.
Do not invent a level.

## 4. Total engine-radiated noise laws

**Findings.** The ISVR laws below are quoted by Narayan (2016, eqs. 1.10–1.13), citing Grover and Lalor (J. Sound Vib.
28(3), 1973, not opened). N is RPM and B is bore in mm. **secondary**. Distance, load and averaging are not stated in
the opened source.

| Engine | Law (dB) | dB per doubling of speed |
|---|---|---|
| Petrol (SI) | 50 log N + 60 log B − 203 | 15.1 |
| DI naturally aspirated diesel | 30 log N + 50 log B − 106 (printed "+106"; the sign must be minus: with +106 it gives 305 dB at 2,000 RPM and 100 mm) | 9.0 |
| Turbo diesel | 40 log N + 50 log B − 135 | 12.0 |
| IDI diesel | 43 log N + 60 log B − 176 | 12.9 |

Worked values of the petrol law (derived). For a 103.25 mm (4.065 in) bore: 61.6 / 76.6 / 91.7 / 106.7 dB at 750 /
1,500 / 3,000 / 6,000 RPM. For an 86 mm (3.386 in) bore: 56.8 / 71.9 / 86.9 / 102.0 dB. A review gives 80–110 dB(A) at
1 m from the surface as the overall range (Giakoumis et al. 2011, cited in the HCMUTE review; **secondary**).

**The owner's no-load slopes** (round four A.5; **owner**). The between-order residual of the two learned recordings is
free revs with the car stationary, microphone about 3 ft (0.9 m) behind. Its power rises as rpm^1.1 (RS 660) and
rpm^1.5 (Outback) at 2–8 kHz, which is 3.3 and 4.5 dB per doubling (derived 10·x·log 2). It is about flat at 0.5–2 kHz
(−0.1, +0.9). That is a third of the full-load law's 15 dB per doubling. Stationary revving is a light-load case. The
full-load laws apply to drive-by and pass-by, not to the phone behind a parked car.

**Proposed change.** In the generic layer, use the petrol law only for the bore scaling, 60 log(B / B_ref) (that is
+1.0 dB for 103.25 against 99.5 mm, derived). Use the owner's no-load exponents for the speed scaling of a stationary
engine, and the full-load slope only under load (the throttle-held "rise" case already exists in the layer code, where
the learned layer is held at its no-load level). The law has no cylinder-count term. Adding 10 log(n_cyl / n_ref) (+3 dB
for 8 against 4) treats cylinders as incoherent sources: an **assumption**, flagged in the caption.

## 5. Shell radiation, catalytic converter, turbo, tyre and wind

- **Shell against outlet** (Close and Wesler, **verified**). A Detroit 8V71 V8 diesel at full load and 2,100 RPM, 50 ft:
  muffler shell 72 dB(A), discharge 80.4, pipe radiation and leaks 78.6, overall 83.0. So the shell was 8.4 dB below
  the outlet, but pipe and leak radiation only 1.8 dB below (derived). That is one truck with a long pipe run. The tool
  already has a shell model (`SND_SHELL`, `sndShellGain`; parameters not re-checked here).
- **Catalytic converter and turbo**: no levels found in an opened source. The accuracy note's cat and turbo entries
  (abstracts only) stand.
- **Tyre and wind**: a parked car revving has neither. A phone behind a stationary car hears the outlets (direct and
  ground-reflected), the shell and pipe walls, the engine through and under the body, intake if the listener is near
  the front, the room or street, and the phone's processing. Under the new ECE R51.03 procedure tyre noise rose in
  importance, and fewer than 8 % of current cars meet 68 dB(A) (Janssens et al., ISMA 2014; **verified**, no per-source
  numbers in the text).

## 6. Cylinder-to-cylinder and bank-to-bank differences

### 6.1 Published spreads (data file `source_levels_and_asymmetry.csv`)

| Engine | Spread | Kind |
|---|---|---|
| Two-cylinder GDI, curved / straight intake manifold (Shin et al., Sci. Rep. 2022) | VE 0.7–1.7 % / 0.1–0.6 % | CFD, verified |
| Four-cylinder test engine (Yoo et al., ORNL) | cylinder-to-cylinder IMEP < 1 % | measured, verified |
| Twin PFI turbo SI, prototype fuel rail (Teodosio et al., Appl. Sci. 2021) | λ 1.03–1.08 against 0.96–0.98 (≈ ±5 %); the commercial rail is said not to show it | measured, verified |
| 12.4 L heavy-duty dual-fuel with late IVC (OSTI 1502851) | IMEP up to 13 % (38 % at the latest IVC) | measured, verified; not a car |
| Four-cylinder SI (Zhou et al., as cited by Teodosio) | individual-cylinder IMEP deviations > 30 % | secondary; extreme case |
| AFR-imbalance diagnostic patent (US20140123943A1) | normal sensor bias about 1 %, fault about 3 % | verified; an example, not a population |

No source gave a measured exhaust-runner inequality for a production V8 or four.

### 6.2 What a fixed spread does to the sound (derived)

Take n identical pulses per cycle, cylinder i with amplitude 1 + δaᵢ and time offset δφᵢ (cycle radians). The line at
cycle order k (not a multiple of n) has expected power, relative to the firing harmonic,

  P_k / P_fire ≈ (σ_a² + (k σ_φ)²) / n,

for small random fixed spreads σ_a and σ_φ. A Monte Carlo run over 4,000 draws confirms this
(`derived_suborders_from_cylinder_spread.csv`: n = 8, σ_a = 3 %, no timing spread → −39.5 dB, the same as the formula).
V8 results, as the mean over cycle orders 1–7:

| amplitude spread (s.d.) | 0° timing | 1° timing | 2° timing |
|---|---|---|---|
| 1 % | −49.1 dB | −38.7 | −33.3 |
| 2 % | −43.0 | −37.2 | −32.6 |
| 3 % | −39.5 | −35.7 | −31.9 |
| 5 % | −35.0 | −33.1 | −30.4 |
| 10 % | −29.1 | −28.4 | −27.1 |

To reach the measured −11 to −19 dB from combustion spread alone needs σ_a ≈ 0.32–0.80 (derived: √8 × 10^(−19/20)
to √8 × 10^(−11/20)), that is 32–80 % per cylinder. No production engine in section 6.1 is anywhere near that.
**Combustion and charge asymmetry cannot explain the real car's sub-orders.** Pipe geometry can.

### 6.3 Path differences (derived illustration, `derived_suborders_log_manifold_v8.csv`)

Take a V8 (firing order 1-8-7-2-6-5-4-3) in which each port sits 0–3 bore spacings (111.8 mm, 4.40 in) further from
an end outlet, with banks joined by equal legs and a sound speed of 550 m/s (assumed). The strongest sub-order is
−30.9 dB at 800 RPM, −25.4 at 1,500, −19.2 at 3,000, −15.3 at 4,500 and −12.3 at 6,000. It grows with RPM because a
fixed time difference is a larger phase at a higher firing frequency. That is the same speed dependence the video
check found for unequal Y legs (0.5 dB at 3,000 RPM against 20–25 dB at 4,400–5,600 RPM, SOUND_VIDEO_CHECK).

**What the tool does today.** Cycle-to-cycle combustion draws per cylinder (SND_SEQ, `cycDraw`). Per-cylinder primary
lengths in the solver (`exhaust.per_cyl`, "v4 unequal-length headers"). An unequal second leg to the Y (`x-ydl`).
`grep` found no fixed per-cylinder amplitude or timing offset.

**Proposed change.** (a) A default fixed spread of 2 % amplitude (range 1–5 %, set by 6.1) and 0.5° timing (an
**assumption**: no timing spread was found), seeded per project and labelled. Its stated effect is −35 to −45 dB lines
and a slow throb, not a cure for "too clean". (b) A "stock log manifold" helper that fills `per_cyl` extra lengths from
bore spacing and outlet end (inputs the owner enters). (c) No hidden symmetry-breaking factor tuned to the clips.

**How to validate.** On the LS3 video case, run the paired header with (a) only, and then with (a) plus the generic
layer. Report the sub-order levels against the measured 11–19 dB. Expect (a) alone to stay below −35 dB.

## 7. What is audible where

Little with numbers was found. The rig study shows that a rear-facing listener hears an outlet that points rearwards
8–15 dB louder than a front one, and about 8 dB down to the side (Braun et al.). The heavy-truck sideline at 50 ft
ranked exhaust 85, fan 82, engine 78, intake 75 dB(A) (Close and Wesler). The Siemens pass-by case shows qualitatively
that the exhaust grows toward the rear microphone, the engine toward the front and the near tyre at the side
(Janssens et al.). The owner's own phone position, 3 ft (0.9 m) behind with stock exhausts, gives the only car numbers
in hand: between-order residual against orders of −0.6 dB at idle and −5.7 dB at 5,363 RPM on the twin; −12.3 dB at idle
and −25 dB at 2,000–3,000 RPM on the flat-four (**owner**). The ISO 362 source-contribution review (Braun, Walsh,
Horner, Applied Acoustics 74, 2013) was not retrieved: the repository answered with a browser check.

## 8. Synthesis practice

| Work | What it models | Validation | Open? |
|---|---|---|---|
| Jagla, Maillard, Martin, JASA 132(5) 2012 (HAL) | Cycle-synchronous sample concatenation (PSOLA extension) from a run-up recording | Spectral similarity criterion C (A-weighted, 1/f-weighted error), 3 fours and 1 six; listening tests deferred | Paper open; no code |
| Baldan, Lachambre, Delle Monache, Boussard, IEEE SIVE 2015 | Per-cylinder waveguides driven by valve, piston and ignition functions; intake (end feedback −0.5) and exhaust (0.1) waveguides; muffler of four partly reflecting waveguides; backfire as a Poisson process; slightly asymmetric cylinder phase for "growl" | Spectrogram against one idle recording: "very similar", but less mid-high energy and no block vibration | Post-print CC; Max/MSP external "planned", no code found |
| Analog Devices / Staccato, US 6,959,094 (2005) | Spark-triggered resonant pulses, pulsed turbulence noise, exhaust explosion spreading and muffler filter, RPM-mapped whines, road, wind and tyre by vehicle speed | none stated | Patent |
| Doerfler and Wyse, arXiv 2603.07584 (2026) | Harmonic-plus-noise synthesis driven by analysed recordings; 19 h, 5,935 files with RPM and torque labels | "preserves characteristic harmonic structures"; no metric on the abstract page | Dataset linked; licence not shown on the abstract page |
| engine-sim (A. Yaghi) | Combustion engine simulator that produces audio | — | MIT (per ecosyste.ms; GitHub page not on this session's allowlist) |
| enginesound (DasEtwas) | Intake, exhaust and "engine vibration" mixed; pseudo-physical pipe and chamber resonances after Baldan | — | MIT (GitHub page) |

**Lessons that apply here.** (1) Any cycle-locked part must be built per 720° cycle, starting at the same cylinder,
or the half orders vanish (Jagla). This holds for the generic layer's envelope. The learned layer already keeps a
720° envelope in 24 bins. (2) None of these validates against a listening test with numbers. The tool's
leave-one-out comparison with recordings is already stricter than any of them. (3) Do not run third-party code. The
licences are recorded only for reference.

## 9. Proposal: a parameterised generic engine layer

Build a set object in the existing `ENG_SETS` format, so `engLayer` plays it unchanged, with `family` from `engFamily`,
`generic: true`, and the caption "Engine and flow noise: generic estimate (no recording of this engine type)". A learned
set of the same family always wins in `engChoices`.

| Constant | Value | Source | Confidence |
|---|---|---|---|
| Third-octave shape, 0.5–8 kHz | mean of the two learned sets' residual shapes at the matching stretch | owner sets (tools/sound/round4/sets_stats.json) | medium for cars and motorcycles; unknown for a V8 |
| Level against the exhaust at idle, car, stock muffler, 0.9 m behind | −12 dB (the Outback's) | owner | medium (one car) |
| Bore scaling | 60 log(B / B_set) | ISVR petrol law, secondary | low–medium |
| Cylinder count | 10 log(n / n_set) | assumption (incoherent) | low |
| Speed scaling, stationary (no load) | power ∝ rpm^x, x = 1.1–1.5 at 2–8 kHz, about 0 at 0.5–2 kHz | owner | medium |
| Speed scaling under load | 50 log N (15 dB per doubling) | ISVR petrol, secondary | low–medium |
| Load step, idle to full load | intake +10 to +15 dB, exhaust up to +15 dB | Smith 2002, secondary | low |
| Combustion component shape | dp/dθ (0.3–2 kHz), d²p/dθ² (> 2 kHz) of the solver's cylinder trace; −10 dB(A) structure fall over 0.5–5 kHz | Narayan 2016; Narayan and Singh 2021, secondary | low |
| Valve seating | one burst per valve set at IVC and EVC, 0.5–2 kHz | Xu Zheng 2020 (timing class), Singh 2016 (band) | medium (timing), low (level) |
| Piston slap | firing TDC + 0–20°, 2.3–8 kHz | band secondary; timing assumption | low |
| DI tick and pump | > 5 kHz per injection; 1–3 kHz per pump stroke; worst at 25–50 N·m and 1,250–1,750 RPM | Watanabe 2010, Schneider 2021, verified | medium (bands), low (timing) |
| Per-cylinder fixed spread | 2 % amplitude (1–5 %), 0.5° timing | 6.1 (amplitude), assumption (timing) | medium / low |
| Engine distance ahead of the tip | 3.0 m car, 0.8 m motorcycle (existing `ENG_GEO` defaults) | existing estimate | low |

The level anchor is the weakest link. Where no recording exists, one cheap owner measurement fixes it for every design
(table row 7): a phone held 1 m beside the open hood at idle and at 3,000 RPM no-load, with the same phone and gain as
a tip recording at 3 ft.

## 10. What I could not find or verify

(Updated in follow-up pass 2, 2026-11-23: closed items struck through; see "Follow-up 2026-11-23 pass 2".)

- A numerical structural-attenuation curve (pressure level to sound level by third octave) for any SI engine.
  Austen and Priede (1958/1965), Russell and Haworth (SAE 850973) and Anderton (SAE 790270) were not opened; SAE is
  paywalled. Still open after pass 2 (the AVL generic curve is only plotted, P1).
- The ISVR petrol law's distance, load and averaging — partly closed: the period's measurement convention (1 m, four
  positions, full-load comparisons) verified for diesel test cells, so "1 m, loaded" is the likely reading (P2). The DI
  diesel constant's sign was taken from arithmetic, not from the original (Grover and Lalor 1973 not opened).
- Mechanical-noise level laws against RPM; pushrod against OHC; timing-drive, accessory and gear levels. Still open (one
  two-point slap level pair only, P3).
- ~~Piston-slap crank angles~~ — partly closed: a measured window around firing TDC and a measured SI band (P4); exact
  onset angle still not printed. DI injection angle — open; ~~pump lobe count~~ — not stated in the patent found, but the
  event structure (separate pump-valve and injector peaks, most audible below ~1,000 RPM) is now sourced (P5).
- Intake orifice spectra (airbox, open filter, ITB) and intake against exhaust at a rear position. Still open; two minor
  sources give the band of concern (< 500 Hz) and the orders analysed (P6).
- Car pass-by source rankings with numbers — partly closed: a sourced qualitative ranking and one Volvo sensitivity figure
  (P7); no per-source dB split.
- Catalytic-converter and turbo whine levels. Not searched in pass 2.
- Production V8 and four exhaust-manifold runner-length inequalities; a measured fixed timing spread between cylinders.
  Not searched in pass 2.
- First-pass retrieval failures (core.ac.uk 403, PMC captcha, SkAT-VG, Springer EURASIP) not retried.

## Sources opened

1. BNL-67163, Survey of noise suppression systems for engine generator sets, 1999, https://www.osti.gov/servlets/purl/752962
2. S. Narayan, PhD thesis, University of Roma Tre, 2016, https://arcadia.sba.uniroma3.it/bitstream/2307/5932/1/Tesi.pdf
3. E. Singh et al. (Sandia), SAE 2024-01-2819, https://www.osti.gov/servlets/purl/2517930
4. A. Söderberg, MSc thesis, Chalmers, 2013, https://publications.lib.chalmers.se/records/fulltext/187067/187067.pdf
5. S. Narayan, R. Singh, A review of structural attenuation in combustion engines, Hidraulica 3/2021, https://hidraulica.fluidas.ro/2021/nr3/94-99.pdf
6. W. H. Close, J. E. Wesler, Vehicle noise sources and noise-suppression potential, TRB SR 152, https://onlinepubs.trb.org/Onlinepubs/sr/sr152/sr152-003.pdf
7. M. E. Braun, S. J. Walsh, J. L. Horner, Sound source contributions for the prediction of vehicle pass-by noise, Proc. IOA, https://www.ioa.org.uk/system/files/proceedings/me_braun_sj_walsh_jl_horner_sound_source_contributions_for_the_prediction_of_vehicle_pass-by_noise.pdf
8. K. Janssens et al., Pass-by noise engineering: a review of different TPA techniques, ISMA 2014, https://past.isma-isaac.be/downloads/isma2014/papers/isma2014_0482.pdf
9. J. Yoo et al. (ORNL), Fast spatially-resolved EGR distribution measurements, https://www.osti.gov/pages/servlets/purl/1326467
10. Cylinder-to-cylinder variations in power production in a dual fuel engine leveraging LIVC, https://www.osti.gov/servlets/purl/1502851
11. L. Teodosio et al., Appl. Sci. 11(13) 6035, 2021, https://www.mdpi.com/2076-3417/11/13/6035
12. J. Shin et al., Sci. Rep. 2022, https://www.nature.com/articles/s41598-022-24079-8
13. US20140123943A1, https://patents.google.com/patent/US20140123943A1/en
14. J. Jagla, J. Maillard, N. Martin, JASA 132(5) 2012, https://hal.archives-ouvertes.fr/hal-00730614/file/JAGLA_MS12-11754_Final.pdf
15. S. Baldan et al., IEEE SIVE 2015, https://air.iuav.it/bitstream/11578/264484/1/SIVE15_submission_4.pdf (and the record page https://air.iuav.it/handle/11578/264484)
16. A. Watanabe et al., ISMA 2010, https://past.isma-isaac.be/downloads/isma2010/papers/isma2010_0514.pdf
17. A. Singh, S. Bharadwaj, S. Narayan, Tehnički glasnik 10(1–2) 2016, https://hrcak.srce.hr/file/238919
18. Xu Zheng et al., J. Low Freq. Noise Vib. Active Control 2020, https://journals.sagepub.com/doi/full/10.1177/1461348419857546
19. P. Korkos, P. G. Nikolakopoulos, Tribology in Industry 42(1) 2020, https://www.tribology.rs/journals/2020/2020-1/2.pdf
20. S. Schneider, T. Luft, H. Rottengruber, Automotive and Engine Technology 6 (2021), https://link.springer.com/article/10.1007/s41104-021-00091-4
21. Analyzing the sources of noise in internal combustion engines, J. Technical Education Science (HCMUTE), https://jte.edu.vn/index.php/jte/article/download/1608/1362/11226
22. US 6,959,094, https://patents.google.com/patent/US6959094
23. R. Doerfler, L. Wyse, arXiv 2603.07584, https://arxiv.org/abs/2603.07584v1
24. engine-sim listing, https://awesome.ecosyste.ms/projects/github.com%2Fange-yaghi%2Fengine-sim
25. enginesound, https://github.com/DasEtwas/enginesound/

---

## Follow-up 2026-11-23 pass 2

Closing gaps from section 10. Reading and writing only. Tags as above. Data added to `validation/engine-noise/`
(`events_and_bands.json`: three measured events and one band; `source_levels_and_asymmetry.csv`: the 1 m measurement
convention and two pass-by ranking rows). Recording guidance for the owner's V8 (summary item 7) is now the one-page
`docs/RECORDING_PROTOCOL_2026-11-23.md`, which includes the engine-bay (1 m beside the open hood) and intake positions.

### P0. Summary for the fabricator (what changed)

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Piston slap band for gasoline engines: 0.5–3.5 kHz, most energy 0.5–1.5 kHz**, not the review's 2.3–8 kHz. Measured on a single-cylinder SI engine under load. Timing: a measured window from about 10° before to 50° after firing TDC (Honda), so the layer's "TDC + 0–20°" placeholder sits inside measured data. | rule change (generic layer component M) | Slap "knock" in the right band instead of hiss-like ticking. | S |
| 2 | **GDI pump and injector ticks are separate events per cycle** and are most audible below about 1,000 RPM (Hitachi patent), and at low part load around 1,250–1,750 RPM (first pass). Keep them separate in the layer; no lobe count or angle was found, so keep "3 lobes" as a labelled assumption. | new data | Correct idle rhythm for DI engines. | S |
| 3 | **Engine level laws are 1 m, mean-of-four-microphone, usually full-load figures** (the convention of the ISVR-era engine test cells: front, top, two sides at 1 m; sound power ≈ mean SPL + 12 dB). Use them only as "1 m, loaded" values; the first pass's no-load slopes remain the stationary-rev rule. | rule change (labelling) | Stops a 1 m loaded figure being read as a phone 3 ft behind a parked car. | S |
| 4 | **Pass-by ranking** for the drive-by view: engine first, tyre/road second, exhaust third under ISO 362 acceleration; the exhaust orifice dominates once the car has passed the microphone; at higher gears and steady speed rear tyres beat the powertrain. No per-source dB split for cars was found. | new data | Honest caption on the drive-by: "after the car passes, you mostly hear the tips". | S |

Still not found (section 10 updated): a numerical SI structure-attenuation curve, mechanical-noise level laws, intake orifice
spectra by airbox type, numeric pass-by source splits for cars.

### P1. Structure attenuation (gap 1)
- The AVL "generic" attenuation curve is used in Sandia's HCCI work and plotted only (axis about −170 to −80 dB), with
  combustion noise level computed per cycle: FFT of the pressure, attenuation filter, A-weighting, integration, then
  ensemble average; gasoline HCCI levels 84–97 dB on that metric (Dernotte, Dec, Ji, SAE 2014-01-1272; *verified*). The
  curve's values are not printed in any source opened. **Not closed.** The first pass's "−10 dB(A) falling from 500 Hz to
  5 kHz" stays as the low-confidence placeholder.

### P2. Conditions of the classic level laws (gap 2)
- Grover and Lalor (1973) not opened. What could be verified is the measurement convention of British engine-noise work
  of the period: microphones 1 m from the engine surface at four positions (front, top, two sides), 16 averaged spectra
  per microphone, crankshaft 1 m above the floor, in a 200 m³ semi-anechoic cell that matched free field within 0.25 dBA;
  repeatability SD 0.2 dBA; production spread SD 0.59 dBA (±1.2 dBA covers 95 % of nominally identical engines); sound
  power ≈ mean 1 m SPL + 12.1 dB (81 engines, SE 0.6); the SAE J1074 method read about 2 dBA lower on one engine; the
  procedure comparisons ran at full load, 2,000 RPM (Aspinall and Pettitt, MIRA / Perkins, Proc. IOA, about 1980;
  *verified*, diesel engines). **Derived consequence:** reading the petrol law as "1 m, four-position mean, full load" is the
  most likely interpretation, not a verified one; label it so.

### P3. Mechanical noise against RPM (gap 3)
- No level law found. One study measured piston-slap noise of 106.0 dB at 3,500 RPM / 40 N·m and 109.5 dB at 4,250 RPM /
  42 N·m on a 450 cc single (+3.4 dB for +21 % speed, derived ≈ 12 dB per doubling if extrapolated; two points only, load
  also changed) (Dolatabadi et al., J. Sound Vib. 352, 2015; *verified*). **Not closed.**

### P4. Piston-slap timing and band (gap 4)
- Honda R&D (Kamiya et al., Technical Review April 2007; *verified*): 2.0 L four (86 × 86 mm), no-load firing, 0 °C coolant,
  2,000 and 3,500 RPM; slap analysed in a 170–230° window with compression TDC at 180°; at 3,500 RPM skirt oil-film
  pressure and liner acceleration in phase (R² = 0.98), side force about −700 N at onset; a larger pin offset (1.3 against
  0.8 mm) pushed the piston to the anti-thrust side and raised liner acceleration. Exact onset angle: not printed.
- Dolatabadi et al. 2015 (*verified*): Honda CRF 450 single on a dynamometer; six lateral-force reversals (possible slaps)
  per cycle at 3,500 RPM; the most severe thrust-side impacts during combustion; highest-energy slap content 500–1,500 Hz
  within a 450–3,500 Hz analysis band; valve contributions near 1 kHz at 4,250 RPM. Event times were given in seconds,
  not crank angles.
- **Proposed change.** Component M: main slap burst at firing TDC + 0–20° (unchanged, now inside the measured −10…+50°
  window), band 0.5–3.5 kHz with the peak at 0.5–1.5 kHz; optional weaker secondary slaps (anti-thrust side) at other
  reversals, each 10 dB down (assumption). Keep "2.3–8 kHz" only as the review's band for diesels.

### P5. DI injector and pump timing (gap 4 continued)
- Hitachi, US 9,309,849 (Tanabe and McCune; *verified as a patent's description*): total DI noise has separate peaks for
  injector opening, pump outlet-valve opening and pump inlet-valve opening; shifting cam phase so a pump valve event
  coincides with an injector opening merges peaks (a six-cylinder example removes three peaks per revolution); applied
  below a threshold of about 1,000 RPM, where the noise is "particularly noticeable"; the pump runs from a multi-lobe cam
  (count not stated). Derived: a V6 fires three times per crank revolution, matching "three peaks per revolution".
- Injection angle: **not found.** Keep the assumption (end of injection in the intake stroke for homogeneous GDI) labelled.

### P6. Intake orifice (gap 5)
- Kwon and Song (Kia, Internoise 96; *verified*): intake noise of concern lies "mostly below 500 Hz"; the air-cleaner
  element mainly matters above 500 Hz (checked experimentally); a smaller air-cleaner duct cross-section gives more
  reduction. No levels in the text.
- Dahlan et al. (IJAME 16(1), 2019; *verified*): 1-D intake model with the SPL taken 10 cm (4 in) in front of the snorkel;
  orders analysed: total, 2nd, 4th and 4.5th (a four-cylinder); quarter-wave resonators tuned near 300–500 Hz; no dB
  values in the text.
- Airbox against open filter against ITB spectra: **still not found.** Knutsson (KTH) and van der Walt (ISVR) not
  retried (both failed in the first pass; the DiVA host failed again in pass 2 for another thesis).

### P7. Pass-by source ranking (gap 6)
- Braun, Walsh, Horner (Proc. IOA, *Prediction of vehicle pass-by noise*; *verified*, citing older work as *secondary*):
  ranking engine > tyre/road > exhaust (Biermann 2004); exhaust orifice can dominate and does once the car has passed
  the microphone (Taylor 2007); shell noise hardly contributes; ISO 362 second gear runs at about 3,000–4,500 RPM and third
  at 2,000–3,000 RPM on a regular car (Phillips and Orchard 2001); engine orders below 500 Hz, tyre/road 500 Hz–2 kHz, flow
  noise about 1–3 kHz broadband (Alt 2006; Wang 2010); radiated level rises up to 5 dB(A) within 3 m on acceleration in 2nd
  gear; average ISO 362 (1998) result 72 dB(A) in 2008–10 tests (De Roo 2011). The same authors' 2013 review (Appl. Acoust.
  74) lists four major sources (engine, intake, exhaust, tyre/road) but its numbers are behind a paywall.
- Volvo pilot (trade article, *verified as reported*): cutting all six powertrain sources by 6 dB(A) between 300 and
  3,000 Hz cut pass-by by only about 1.25 dB(A); the tailpipe stayed below the powertrain in all tests; at constant speed
  in higher gears the rear tyres mattered more than the powertrain.
- **Proposed change.** On the drive-by playback, caption the time course: "approach: engine and tyres; just after the car
  passes: mostly the tips". No dB split is invented.

### P8. Sources opened in pass 2
1. J. Dernotte, J. E. Dec, C. Ji, Sources of combustion noise in HCCI engines, SAE 2014-01-1272 (OSTI). https://www.osti.gov/servlets/purl/1123537
2. D. T. Aspinall, R. Pettitt (MIRA / Perkins), Appraisal of test procedures applicable to the measurement of diesel engine noise, Proc. IOA. https://www.ioa.org.uk/system/files/publications/DT%20ASPINALL%20R%20PETTITT%20APPRAISAL%20OF%20TEST%20PROCEDURES%20APPLICABLE%20TO%20THE%20MEASUREMENT%20OF%20DIESEL%20ENGINE%20NOISE.pdf
3. DTIC ADA071439 (aero-engine jet noise; nothing usable). https://apps.dtic.mil/sti/pdfs/ADA071439.pdf
4. N. Dolatabadi et al., A transient tribodynamic approach for piston slap noise, J. Sound Vib. 352 (2015). https://knowledge.lancashire.ac.uk/id/eprint/32183/1/32183%201-s2.0-S0022460X15003466-main.pdf
5. M. Kamiya et al., Piston skirt oil-film pressure when piston slap noise occurs, Honda R&D Technical Review, April 2007. https://global.honda/en/technical-review/PDF/019-1/19-1_149e.pdf
6. Y. Tanabe, D. J. McCune (Hitachi), US 9,309,849. https://patents.google.com/patent/US9309849
7. O. Kwon, J. Song (Kia), intake noise of a passenger car, Internoise 96 (IOA). https://www.ioa.org.uk/system/files/proceedings/o_kwon_j_song_a_theoretical_and_experimental_study_of_the_intake_noise_of_a_passenger_car.pdf
8. A. A. Dahlan et al., Acoustic study of an air intake system of an SI engine using a 1-D approach, IJAME 16(1), 2019. https://journal.ump.edu.my/ijame/article/download/257/298
9. M. E. Braun, S. J. Walsh, J. L. Horner, Prediction of vehicle pass-by noise, Proc. IOA. https://www.ioa.org.uk/system/files/proceedings/me_braun_sj_walsh_jl_horner_prediction_of_vehicle_pass-by_noise.pdf
10. M. E. Braun et al., Noise source characteristics in the ISO 362 pass-by test: literature review, Appl. Acoust. 74(11), 2013 (abstract). https://www.sciencedirect.com/science/article/abs/pii/S0003682X13000790
11. Automotive Testing Technology International, Keep it on the hush. https://www.automotivetestingtechnologyinternational.com/features/keep-it-on-the-hush.html
12. W. H. Close, J. E. Wesler, TRB SR 152 (re-read for car data: none). https://onlinepubs.trb.org/Onlinepubs/sr/sr152/sr152-003.pdf

Not retrieved in pass 2: ISMA 2012 pass-by TPA paper (robots); ScienceDirect engine-noise paper S2352146522000898 (client
error).
