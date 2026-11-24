# How uneven real cylinders are, and what it does to the orders (research, 2026-11-24)

Data: `validation/cylinder-variation/` (README there). Script: `validation/cylinder-variation/analysis/suborder_from_imbalance.py`
(about 1 s; output `analysis/out_table.txt` and `analysis/results/*.csv`). Documentation and data only: no change to
`web/index.html` or tests; no solver or sound runs.

## In plain language (one page)

**The question.** In recordings, a muscle V8's firing note stands only −3 to +3 dB above the loudest lower note, and a
paired "exotic" header 11–19 dB. The tool's symmetric model gives 45–80 dB. Does it lack cylinder-to-cylinder and
cycle-to-cycle unevenness, and how much would it take?

**The answer in four lines.**
1. **Healthy engines are fairly even.** Measured and patent numbers put a healthy engine's fixed cylinder-to-cylinder
   torque spread at about 1–5 % (s.d.). A carburetted V8 on a stock manifold is the worst case found: air per cylinder
   ±8 % motored and more than ±15 % fired (GM, 1973).
2. **Even a dead cylinder does not reach the "exotic" number.** With all pulses alike, one dead cylinder in a V8 puts
   every lower order 16.9 dB under the firing order. A healthy 2 % spread gives about −40 dB (the tool already plays
   2 %). So the recordings' 11–19 dB cannot come from cylinder imbalance alone. The pipes must tilt the spectrum toward
   the lower orders (6–12 dB of tilt brings the needed spread down to 6–15 %), and geometry (unequal paths, junctions)
   must carry the rest.
3. **The muscle V8 needs no imbalance at all.** One bank of a cross-plane V8 fires at 90/180/270/180°. Its own pipe
   carries orders 1.5 and 2.5 only 3.7 dB under order 4 with perfectly equal cylinders. The "muscle" −3 to +3 dB is that
   bank pattern reaching the ear unbalanced (true duals, H-pipe, an off-centre listener), not uneven combustion.
4. **Cycle-to-cycle scatter makes a floor, not lines.** Between two firing lines, its total power is σc² of the firing
   line (−30 dB at 3 %, −20 dB at 10 %). In a 1 Hz analysis bin the floor is σc²·(1 Hz)/f_fire, for example −49 dB for a
   V8 at 3,000 rpm with 5 %.

**Ranked changes to the tool**

| # | Change | Kind | Expected benefit | Effort |
|---|---|---|---|---|
| 1 | **Real geometry before imbalance**: per-cylinder primary lengths as built (the solver already takes `exhaust.per_cyl`), a log-manifold helper, and a non-ideal X/Y junction (owner decision (a) in SOUND_VIDEO_CHECK). One cylinder's path 100 mm (3.9 in) longer gives a −32 dB line at 3,000 rpm and −26 dB at 6,000 on a V8; 300 mm (11.8 in) gives −22 / −16 dB. | rule change / new feature | the largest lever on the "exotic" gap; speed-dependent, as the video check found | M |
| 2 | **"Weak cylinder" control**: cylinder number and deficit 0–100 % (100 % = the existing `e.dead`). V8: 10 % → −38 dB, 30 % → −28, dead → −16.9 at every lower order. Four: 10 % → −31.8, dead → −9.5. | new feature | a diagnostic and "tired engine" sound; matches the misfire literature's half and first orders | S |
| 3 | **Per-engine defaults for the fixed spread** (now one value, `SND_SPREAD` 2 %): modern EFI 2 % (range 1–4); carburettor dual-plane 4 % (3–8); single-plane / big cam at idle 8 % (5–15, because at idle the tip pulse moves about twice as much as the trapped air in the tool's own solver). Label it. | new data | sub-orders −40 dB (EFI) to −30 dB (carb idle) instead of −43 dB everywhere | S |
| 4 | **Bank offset** (V engines, % amplitude between banks): gives only the half orders 0.5, 1.5, 2.5, 3.5 (10 % → −29.7 dB at 1.5 and 2.5, −37.4 at 0.5 and 3.5), never integer orders. | new feature | separates the bank (half-order) and follower (integer-order) signatures below | S |
| 5 | **Cross-plane "follower" penalty**: the two cylinders that fire 90° after a bank neighbour (small-block Chevy 7 and 4; LS 1 and 6; Ford 302 2 and 8; Ford 351/4.6 3 and 5; Coyote 1 and 6) lose some charge (outboard V8 patent; Ford/AVL 2011). Weak by 10 % → −31.8 dB at integer orders 1, 2 and 3 only. Default 0 until a measured size is found. | new feature (needs a number) | integer-order lope without half orders, the pattern the LS3 idle shows | S |
| 6 | **Per-cylinder timing offsets** (exhaust opening, spark): s.d. 0.5–2° crank. `engDtGen` already draws firing timing but is "not played". 1° on a V8 lifts the lines near the firing order more than the low ones (table in § 2.1). | new feature | brighter sub-orders near the firing order | S |
| 7 | **A dominance readout** on the sound panel: D = L(firing) − max L(lower orders), with the dead-cylinder ceiling (−16.9 dB on a V8) printed beside it, so nobody tunes imbalance to chase a geometry problem. | new check | stops wrong fixes | S |
| 8 | **Owner measurements**: compression or leak-down per cylinder, per-primary EGT (thermocouples at equal distance from the port), primary lengths as built. | needs an owner measurement | sets 2, 3, 5 for a real car | – |

**Honest size of the effect.** Imbalance can move the model's lower orders from −45…−80 dB to about −30…−45 dB for a
healthy engine, and to −17 dB (V8) for a dead cylinder, measured at the source with flat pipes. It explains a slow
throb and a less "perfect" texture. It does **not** explain the 11–19 dB exotic number or the −3…+3 dB muscle number;
those need the pipes' tilt, unequal paths and the junctions. For the V6 Y-pipe case, a 19 mm (0.75 in) residual leg
difference gives only about −38 dB at order 1.5 (derived). The model's half-order drops are 4–14 dB too large there.
That points to a real residual floor, most likely a few per cent of spread plus geometry, but the measured order-3 level
needed to close the case was not read (§ 2.4).

## 1. Cylinder-to-cylinder differences in steady running (Q1)

### 1.1 What the tool does today (checked in `web/index.html`)

- **Playback stage (`sndSynth`, `sndSynthMix`)**: each firing gets the gain g = 1 + s_e + cov·z(e, cycle). s_e is a
  **fixed per-cylinder offset**, Gaussian, `SND_SPREAD` = 0.02 RMS, drawn once per seeded run. cov comes from `sndCov`:
  `SND_COV` 1.5 / 3 / 8 % (full load / mid / light load at low rpm), with `SND_IDLE.cov` 10 % at a closed-throttle idle.
  z is independent per firing, or AR(2) at idle with `SND_CYC` r1 −0.09, r2 0.544 when `cyc3` is on. All of it applies
  only when "Engine: Varies as a running engine does" (`wsnd-vary`) is chosen. Only the amplitude varies; there is no
  timing offset, and `engDtGen` firing-timing draws exist but are "not played".
  *Correction 2026-11-24 to RESEARCH_ENGINE_NOISE § 6.3*: "grep found no fixed per-cylinder amplitude offset" was
  wrong. `SND_SPREAD` is exactly that, 2 % RMS.
- **Solver, idle sequence only (`e.cyc`, `e.cycM`, `cycDraw`, JavaScript only)**: per-cylinder per-cycle combustion
  draws, plus a **fixed per-cylinder fuel offset** with s.d. `Q.fuelSd` (2.5 %, SOUND_IRREGULARITY § 2, after Teodosio).
- **Misfire**: `e.dead` (cylinders that do not fire).
- **Geometry**: `exhaust.per_cyl` (one primary per cylinder, "v4 unequal length"); `x-ydl` (second Y leg longer).
- **Recorder A/B**: `rec-cov` (cycle-to-cycle %, 0–15).
- No bank offset, no weak-cylinder control, no per-cylinder air factor, no per-cylinder valve timing.

### 1.2 Measured spreads (data: `imep_spread.csv`, `afr_egt_by_cylinder.csv`)

| Engine / setup | Quantity | Value | Tag |
|---|---|---|---|
| GM 455 V8, stock carburettor manifold (Brandstetter and Carr, SAE 730494, 1973) | VE deviation from the mean, by cylinder | ±8 % typical (some ±12 %) motored; **> ±15 % fired**; cycle-to-cycle air of one cylinder ±8 %; no pattern held across speeds and loads | verified (abstract) |
| Ford PFI four, 1,500 rpm, 2.6 bar (38 psi) BMEP (Grizzle et al. 1991) | fuel trim to balance cylinders 1–4 | 7 / 0 / 3.5 / 9 % (s.d. 3.9 %, derived) | verified |
| Honda 2.2 L PFI four, part load (Kubota et al. 2009) | cycles below the all-cylinder mean pressure | 38 / **71** / 20 / 23; estimated loss 2.0 / **7.5** / 2.1 / 1.8 %: one weak cylinder | verified |
| ORNL four-cylinder research engine (repo) | IMEP spread | < 1 % | verified |
| Twin PFI turbo, prototype rail (Teodosio 2021, repo) | λ by cylinder | 1.03–1.08 vs 0.96–0.98 (±5 %) | verified |
| Race V-twin build (Stevens, Oxford Brookes 2020) | λ difference at idle; compression; spark | 2.3 %; 0.86 % (172.5 vs 175.5 psi, 11.89 vs 12.10 bar); one cylinder 2° late (found with a timing light) | verified |
| Aircraft flat engines (EI manual; AVweb) | EGT spread hottest–coolest | carburettor about 150 °F (83 °C), up to 200 °F (111 °C); injected 75–110 °F (42–61 °C) | verified (rules of thumb) |
| Aircraft flat-six (Savvy Aviation) | "GAMI spread" (fuel flow between first and last cylinder to peak) | tuned injectors 0.5 gal/h; stock injected 1.0–1.5; carburettor 2–3 → about 4 / 8–12 / 15–25 % fuel-air (derived, ASSUMED 12 gal/h at peak) | verified + derived |
| Lotus misfire patent US 7,292,933 | crank-speed half order, healthy vs one misfire | 1–5 rpm vs 10–40 × → equivalent random s.d. 1.3–5 % (four) or 0.9–3.5 % (V8), derived in the CSV | maker's claim + derived |
| Service manuals (GM 5.7 V8, Mazda 2.3, Viper V10, Jeep) | compression limit | lowest ≥ 70–75 % of the highest, or ≤ 25 % difference. **A wear limit, not production spread.** | verified |
| Tuner/forum reports | EGT by cylinder | Subaru boxer: 28 °C after λ trimmed to 1 %; BBC 615 plenum EFI, big overlap, 1,600 rpm idle: front 300–400 °C vs rear about 150 °C; cammed 318, single plane, idle: header tubes 180–280 °F (82–138 °C, IR on the surface) | forum report |

**Causes and their sizes (what was found):**
- **Air maldistribution**: the largest measured term (GM 455: > ±15 % fired). Wet-flow carburettor manifolds also carry
  fuel unevenly (aircraft carb fuel-air spread 15–25 %, derived). Port injection removes most fuel spread but not the
  air spread. No modern V8 manifold measurement was opened.
- **Fuel / injector**: PFI four 0–9 % trims; a tuner thread reports injectors matched within 2 %.
- **Residual / exhaust pairing (cross-plane V8)**: the cylinder that fires 90° after a bank neighbour has lower VE
  (outboard V8 patent US 10,024,218, 1-D at 6,000 rpm, no numbers); "vary dramatically between cylinders" on log
  manifolds with turbines (Agarwal et al. 2011, abstract, no numbers). **Size not found.**
- **Compression**: 0.86 % on a fresh race build; service limits of 25–30 % are fault thresholds.
- **Cam / spark timing**: a 2° spark error on one cylinder of a race build; a cam maker's degreeing check expects the
  four events to fall "within a 1 to 2-degree spread" (Erson via EngineLabs). A lobe-to-lobe phasing tolerance was
  **not found**.
- **DI vs PFI**: no measured comparison found.

### 1.3 Typical and worst-case per-cylinder IMEP spread (s.d., %)

**Derived estimate**, not a measured table. Air spread maps about 1:1 to IMEP. A lean fuel error maps about 0.8:1 and a
rich one about 0.4:1 (the tool's own solver at 3,000 rpm part load: fuel −10 % → IMEP −8.3 %, fuel +10 % → −3.6 %;
SOUND_IRREGULARITY § 1). A range written "±x %" is read as about ±2 s.d.

| Engine type | Idle | Cruise | Full load | Basis |
|---|---|---|---|---|
| Modern EFI (PFI or DI) four, six, V8, warm | 2–4 (worst 6) | 1–3 (worst 5) | 1–2 (worst 4) | ORNL < 1 %; Grizzle 3.9 % fuel s.d.; Lotus patent 0.9–5 %; Honda one weak cylinder |
| Carburettor V8, dual-plane | 5–10 (worst 15) | 4–8 | 3–6 (worst 8) | GM 455 VE ±8 / > ±15 %; aircraft carb spreads |
| Carburettor V8, single-plane, big cam | 8–15 (worst 20+) | 5–8 | 3–6 | forum EGT spreads at idle; high-overlap COV in repo (Brown) |
| Motorcycle, individual throttles (twin, four) | 2–5 (worst 10, out of sync) | 1–3 | 1–3 | Stevens λ 2.3 %, 2° spark; Teodosio ±5 % λ |
| Flat (boxer) EFI | as modern EFI, plus header asymmetry | | | Subaru tuner report (untrimmed λ "dramatic") |

**Into model inputs.** The tip pulse is not the IMEP. In the tool's own solver, the tip pulse moves −2.2 × the trapped
air at idle (air +10 % → pulse −21.5 %) and +0.55 × at part load (+5.3 / −6.5 %). So a pulse-amplitude spread for
`SND_SPREAD` is about 2 × the air spread at idle and 0.5 × at part load. That gives roughly 4–10 % at a carburettor
idle, 1–2 % for EFI at cruise, and 1.5–3 % at full load (the WOT gain was not computed: ASSUMED 0.5–1).

## 2. What it does to the pulses and the order spectrum (Q2)

### 2.1 The relations (derived; checked by the script)

N identical pulses per 720° cycle. Cylinder i has amplitude 1 + aᵢ and time offset tᵢ (crank degrees). Cycle order k
(= 2 × crank order) has X_k ∝ Σ (1 + aᵢ) e^(−j2πk(θᵢ + tᵢ)/720).

- **Random fixed spread** (s.d. σa, σt): E|X_k|² / |X_N|² = (σa² + (2πkσt/720)²) / N. For amplitude alone, the level is
  **20·log10(σa/√N)** (power mean). The **loudest** of the N − 1 lower orders, which is what "dominance" measures, is
  2.5–3 dB higher for N = 6–8 (median over 4,000 draws). V8 examples: σa 2 % → −43.0 dB mean, −40.3 dB loudest; 5 % →
  −35.1 / −32.3; 10 % → −29.0 / −26.4; 20 % → −22.9 / −20.3. Adding σt = 3° moves 2 % to −27.5 / −22.7 dB. Timing
  matters most near the firing order. Full grid: `analysis/results/random_spread.csv`. The Monte Carlo agrees with the
  closed form within 0.3 dB up to 20 %.
- **One weak cylinder** (deficit δ): every lower order at exactly **20·log10(δ / (N − δ))**. V8: 5 % → −44.0, 10 % →
  −38.0, 20 % → −31.8, dead → **−16.9 dB**. Four: dead → −9.5. Six: dead → −14.0.
- **Bank offset on a cross-plane V8** (bank A +b/2, bank B −b/2): along the firing order the bank sequence changes
  sign after four firings for all five orders in the tool (for example small-block ABBABAAB, LS ABABBABA). So **only the
  half orders 0.5, 1.5, 2.5 and 3.5 appear**: b = 10 % → −29.7 dB at 1.5 and 2.5, −37.4 at 0.5 and 3.5
  (`bank_offset_v8.csv`).
- **Follower penalty** (the two cylinders 90° after a bank neighbour weak by δ): they sit four firings apart, so
  **only integer orders 1, 2 and 3 appear**: δ 5 % → −38.0 dB, 10 % → −31.8 dB (`follower_penalty_v8.csv`).
- **One bank's own pipe** (equal pulses at 90/180/270/180°): orders 1.5 and 2.5 at **−3.7 dB**, 0.5 and 3.5 at −11.4 dB,
  integer orders 1–3 zero (`crossplane_bank_trains.csv`). That is the muscle number before any imbalance.
- **Path offset** (one pulse arrives ΔL/c later; c = 550 m/s ASSUMED): V8 at 800 / 3,000 / 6,000 rpm: 50 mm (2.0 in) →
  −49.5 / −38.1 / −32.0 dB; 100 mm (3.9 in) → −43.5 / −32.0 / −26.0; 300 mm (11.8 in) → −34.0 / −22.4 / −16.2
  (`path_offset.csv`). Speed dependence as in the video check.

### 2.2 Inverting: what σ explains the recordings? (`inversion.csv`)

Each recorded dominance D is read as the median loudest lower order. Then add the pipes' tilt dH (dB at the lower
order minus dB at the firing order; not known here, the wave solver supplies it).

| V8 dominance D | flat pipes: random σa / one weak cylinder | tilt +6 dB | tilt +12 dB |
|---|---|---|---|
| −3 dB (muscle) | 292 % / impossible | 146 % / impossible | 73 % / impossible |
| +3 dB | 146 % / impossible | 73 % / impossible | 37 % / impossible |
| +11 dB (exotic, low end) | 58 % / impossible | 29 % / 99 % | 15 % / 53 % |
| +19 dB (exotic, high end) | 23 % / 81 % | 12 % / 43 % | 5.8 % / 22 % |
| +30 dB | 6.5 % / 25 % | 3.3 % / 12 % | 1.6 % / 6.3 % |

"Impossible" means it would take more than a dead cylinder. **Physically plausible σa is 1–8 %** (§ 1.3, converted to
pulses). So:
- The muscle figure is out of reach of imbalance. Geometry carries it: the bank pattern at −3.7 dB.
- The exotic 11–19 dB is reachable only at its high end, and only with a +6 to +12 dB tilt toward order 2 and a spread of
  6–12 %. Otherwise unequal paths or junction behaviour must carry it. The video check's 0.3 m (11.8 in) Y-leg run
  (20–25 dB at 4,400–5,600 rpm) shows how strong geometry is: the same 300 mm path at 6,000 rpm is −16 dB in § 2.1.
- A healthy engine at flat tilt sits at −30 to −45 dB of dominance. That is the right target for "small imbalance".

### 2.3 Measured sub-order levels (data: `suborder_levels.csv`)

- Owner LS3 clip (repo): muscle −3…+3 dB; paired header 11–19 dB, loudest lower order 2. Model with equal Y legs:
  45–80 dB.
- GM 4.3 V6 (Selamet et al. 2004, repo): equalizing the Y cut the tailpipe half orders by 5–15 dB. With legs equal
  within 19 mm (0.75 in), the in-duct half orders still sit near 140 dB (129–150 dB by order and speed, figure readings).
- Dodge Viper V10 (Tenneco/Ricardo, SAE 1999-01-1652): the dominant tailpipe order is **2.5, half the firing order
  5**. The odd-fire banks put the bank order on top, the V10 analogue of the −3.7 dB V8 bank pattern. The 1-D (WAVE)
  prediction "lacks a realistic sound quality" when played back directly, and had to be mixed with background noise.
- Compact four (Dupré et al. 2023): half orders H0.5–H1.5 set at −15 dB re H2 for synthesis. That is a design value
  based on lower-noise measurements; road noise masked them in the paper's own recording.
- Crank speed (Lotus patent): healthy half order 1–5 rpm at idle; one misfire 10–40 × that (+20 to +32 dB).
- 400 cc single scooter (Lu and Jen 2014): order 0.5 dominant (trivially, one cylinder); target +6–10 dB at orders 1
  and 2 for a "sporty" sound.
- Per-cylinder exhaust **port pressure traces** with a measured amplitude spread: **not found**.

### 2.4 The V6 Y-pipe case (why the model's half-order drops are 4–14 dB too large)

Equalized, the legs differ by 19 mm (0.75 in) → 0.035 ms → 0.93 crank degrees at 4,500 rpm. The bank timing pattern
gives |X_1.5| / |X_3| ≈ kΔφ/2 = 3 × (2π × 0.93/720)/2 = 0.012 → about −38 dB re order 3 at equal pulse spectrum
(derived). Measured, the equalized half orders stay near 140 dB. If order 3 at the connector is 155–165 dB (not read;
figure values only), the real residual is −15 to −25 dB. A 2–5 % random spread gives −42 to −32 dB (N = 6: power mean to loudest line). So the
residual floor most likely needs spread plus the pulse-shape differences that bank-to-bank pipe and catalyst
differences make. **Validation step:** read the order-3 curve of Selamet Fig. 14, then run the tool's V6 case with
`SND_SPREAD` 2 % and with a bank offset of 5–10 %, and report the half-order drop against the measured 5–15 dB.

## 3. Cycle-to-cycle variation as it affects orders (Q3)

- **Formula (derived; script § 4 agrees within 0.2 dB):** independent per-firing amplitude scatter σc puts a continuous
  floor under the lines. Floor power in bandwidth B / firing-line power = **σc²·B / f_fire**. Integrated over a band one
  firing frequency wide it is σc²: −34 / −26 / −20 dB for 2 / 5 / 10 %. In a 1 Hz bin for a V8 at 3,000 rpm
  (f_fire 200 Hz) at 5 % it is −49 dB. Use the **pulse** scatter σc = G × COV(IMEP), with G about 0.5 at part load and
  about 1–2 at idle (tool solver, § 1.3). So a 10 % idle COV is a 10–20 % pulse scatter, a floor of −20 to −14 dB per
  firing band.
- **Fixed versus random:** a fixed spread σ puts discrete lines whose total power is σ²(N − 1)/N of the firing line.
  Random scatter of the same σ puts the same power into a floor. Only the fixed part makes the half-order lines the
  recordings show; the random part makes texture.
- **COV data:** already in the repo (RESEARCH_TRANSIENT_SOUNDS § 6.1: stable 2–4 %; low-load PFI 8.7 %; big overlap
  about 15 %; cold catalyst heating < 20 %). Nothing new was found for big-cam idle, lean cruise, high EGR or cold start
  beyond those rows.
- **Correlation:** a stoichiometric idle is uncorrelated (repo, Havstad; Ford/ORNL patent). Period-two alternation
  appears only lean or at high dilution. The lag-1 values in the ORNL nonlinear-map papers were **not readable** (OSTI
  abstracts only). The tool's `SND_CYC` uses the owner's RS 660 measurement (lag 1 −0.09, lag 2 +0.54); keep it as a
  measured, engine-specific statistic.
- **Between cylinders:** GM 1973 found ±8 % cycle-to-cycle air in one cylinder, but no fixed pattern across speeds and
  loads. No cylinder-to-cylinder correlation coefficient was found.
- **Measured micro-modulation of a real car's partials** (Dupré et al. 2023): amplitude s.d. 40 % per 20 ms frame
  (about ±3 dB), low-pass about 10 Hz, correlation between partials 0.1; frequency s.d. 1.5–6 %. This includes road
  noise and beating, so it is an upper bound on what combustion scatter does. **In their listening test, adding these
  modulations made the combustion-engine sounds less realistic.** Scatter is not automatically "more real".

## 4. The cross-plane V8 specifically (Q4)

| Firing order (tool preset) | Bank A sequence, gaps | Bank B sequence, gaps | Followers (90° after a bank neighbour) |
|---|---|---|---|
| GM small-block / Chrysler 1-8-4-3-6-5-7-2 (banks 1-3-5-7 / 2-4-6-8) | 1-3-5-7: 270/180/90/180 | 8-4-6-2: 90/180/270/180 | **7** (after 5), **4** (after 8) |
| GM LS/LT 1-8-7-2-6-5-4-3 | 1-7-5-3: 180/270/180/90 | 8-2-6-4: 180/90/180/270 | **1** (after 3), **6** (after 2) |
| Ford 289/302 1-5-4-2-6-3-7-8 (banks 1-4 / 5-8) | 1-4-2-3: 180/90/180/270 | 5-6-7-8: 270/180/90/180 | **2** (after 4), **8** (after 7) |
| Ford 351, 5.0 EFI, 4.6 1-3-7-2-6-5-4-8 | 1-3-2-4: 90/180/270/180 | 7-6-5-8: 180/90/180/270 | **3** (after 1), **5** (after 6) |
| Ford Coyote 1-5-4-8-6-3-7-2 | 1-4-3-2: 180/270/180/90 | 5-8-6-7: 180/90/180/270 | **1** (after 2), **6** (after 8) |

(Derived from the firing orders and banks in the tool's presets.) The outboard V8 patent names C5 → C7 and C8 → C4 as
the 90° pairs and says the later cylinder's volumetric efficiency suffers. That is the small-block pattern above,
confirmed. The often-told "LS cylinder 7 runs lean" is **not** a 90° follower on the LS order (the followers are 1 and
6). So if it is real, it is an intake or fuel effect (forum lore; injectors matched within 2 % in one report; no
measured data).

Order signature: a follower penalty adds integer orders 1, 2 and 3. A bank offset adds half orders. A single bank's own
pipe has the half orders 1.5 and 2.5 at −3.7 dB by construction. **Measured** per-cylinder EGT or AFR for log
manifolds, 4-1 headers, Tri-Y and 180° headers: **not found** (only tuner anecdotes, in the CSV as forum reports).
Measured half-order content of each bank's own pipe: not found beyond Selamet's V6 and the Viper statement.

## 5. How simulation and synthesis people handle it (Q5)

- **OEM 1-D sound**: the Viper V10 study (Tenneco/Ricardo 1999) calibrated WAVE on dyno, cylinder pressure and tailpipe
  noise. It did **not** model cylinder variation. Its played prediction lacked realism and was mixed with synthesized or
  measured background. A 2026 marine 1-D exhaust-noise study (Hashempour et al., Wärtsilä 4L20) drove combustion from
  three-pressure analysis of measured cylinder pressure. It did not sweep cylinder variation, and its narrowband RMSE
  was 7.6–11.4 dB. Agarwal et al. 2011 (Ford/AVL) used measured port and cylinder pressures (AVL GCA) for per-cylinder
  residuals.
- **Synthesis**: Baldan et al. 2015 use a "cycle asymmetry" 0–1 with no values (repo). Doerfler and Wyse 2026 (neural
  pulse train, V8 order 1-5-4-8-6-3-7-2) learn per-cylinder gains and timing within ±40° crank, with no ablation and no
  listening test. Dupré et al. 2023 measured micro-modulations (§ 3) and found that they lowered realism in a listening
  test. Orange and Boussard (2012) say amplifying the half orders between 3.5 and 5 adds roughness and "sporty"
  character.
- **How much is needed before it stops sounding "too perfect"**: no listening test that varies the depth of
  per-cylinder or per-cycle variation was found. That gap stays open.

## 6. Proposed changes in detail, and how to validate

1. Geometry first: fill `per_cyl` from measured primaries; a log-manifold helper (bore spacing × port position, from
   RESEARCH_ENGINE_NOISE § 6.3); the junction decision. Validate on the LS3 clip (11–19 dB at 4,400–5,600 rpm) and on
   Selamet's V6 (5–15 dB half-order drop), without fitting.
2. Weak cylinder: in the synth, s_e = −δ for the chosen cylinder. In the solver, trapped air or fuel × (1 − δ). Check
   against the exact 20·log10(δ/(N − δ)) at equal pulses, then hear the pipes' tilt.
3. Spread defaults by engine type (§ 1.3, converted with G). Keep the seed, label the value. Validate: the solver's
   half orders at idle on the owner's recordings (RESEARCH_SOUND_ACCURACY item 3 method: the cycle-locked part of the
   half-cycle line).
4. Bank offset and 5. follower penalty: separate inputs, each with its order signature printed.
6. Timing offsets: play `engDtGen` with σ 0.5–2°.
7. Dominance readout with the ceiling.

## 7. Could not find or verify

- Measured per-cylinder IMEP for a production cross-plane V8 (any manifold); DI versus PFI at a matched point.
- Air or VE spread for named modern manifolds (LS, Coyote, Hemi), and single-plane versus dual-plane carburettor
  manifolds with numbers (Brandstetter and Carr gives only the abstract figures).
- The size of the cross-plane follower penalty (residual or IMEP) for log manifolds, 4-1, Tri-Y or 180° headers; the
  per-cylinder EGT spreads from a dyno programme (only forum anecdotes).
- A cam lobe-to-lobe phasing tolerance; production header primary-length tolerances; injector flow tolerance from a
  maker.
- Measured exhaust port pressure traces by cylinder with an amplitude spread.
- Lag-1 autocorrelation values at lean or high-residual points (ORNL/Daw papers: abstracts only); cylinder-to-cylinder
  correlation of cycle scatter.
- A listening test that varies the depth of irregularity.
- The order-3 level in Selamet Fig. 14 (needed to close § 2.4).
- Not retrieved (site refused or no text): DTIC ADA128658 (volatility and air-fuel distribution); Shin et al. 2022 full
  text (PMC captcha; the repo already holds its CFD numbers); ResearchGate pages (radial engine cylinder variation,
  Aston Martin V8 exhaust sound, diesel irregularity metric, Daw et al.); ScienceDirect abstracts (radial engine
  non-uniformity; transient gas-exchange non-uniformity); several USPTO PDFs with no text layer (US 7,530,261;
  8,091,410; 8,468,987; 3,972,324; 10,208,686); the Tandfonline carburettor-vs-PFI emissions paper; the
  KTH medium-speed source-data thesis; an arXiv sound-design paper (rate limited).

## Sources (opened)

1. W. R. Brandstetter, M. J. Carr, Measurement of air distribution in a multicylinder engine by means of a mass flow probe, SAE 730494, 1973. https://saemobilus.sae.org/content/730494
2. J. W. Grizzle, K. L. Dobbins, J. A. Cook, Individual cylinder air-fuel ratio control with a single EGO sensor, IEEE Trans. Veh. Technol. 40(1), 1991. https://web.eecs.umich.edu/~grizzle/papers/GrizzleDobbinsCook_ICAFC.pdf
3. S. Kubota et al., Measurement of local air/fuel ratio … micro-Cassegrain sensor, Honda R&D Technical Review 21(1), 2009. https://global.honda/en/technical-review/PDF/021-1/21-1_194e.pdf
4. A. C. Stevens, Development, testing and calibration of Oxford Brookes V-twin engine, MSc by Research, 2020. https://radar.brookes.ac.uk/radar/file/1a3e7ddb-32c2-4c9f-b7ca-db4368a3edd5/1/Stevens2020V-TwinEngine.pdf
5. J. R. Christensen (Lotus), Engine misfire detection, US 7,292,933 B2, 2007. https://patents.google.com/patent/US7292933B2/en
6. Cylinder-to-cylinder variations in power production in a dual fuel engine leveraging late IVC, 2016 (OSTI 1502851). https://www.osti.gov/servlets/purl/1502851
7. Simulation study of cylinder-to-cylinder variation … six-cylinder natural gas engine, Energies 18(15) 4078, 2025. https://www.mdpi.com/1996-1073/18/15/4078
8. EPI Inc., Combustion analysis technology. https://www.epi-eng.com/piston_engine_technology/combustion_analysis_technology.htm
9. Electronics International, Pilot's manual: leaning and diagnosing engine problems. https://iflyei.com/wp-content/uploads/EI_Pilots_Manual.pdf
10. AVweb, EGT and CHT interpretation. https://avweb.com/ownership/egt-and-cht-interpretation/
11. Savvy Aviation, Flight test profiles. https://www.savvyaviation.com/flight-test-profiles/
12. Workshop manual pages, compression specifications: Chevrolet Camaro 5.7 V8 https://workshop-manuals.com/chevrolet/camaro/v8-5.7l_vin_g/engine_cooling_and_exhaust/engine/compression_check/system_information/specifications/ ; Mazda B2300 https://workshop-manuals.com/mazda/b2300/l4-2.3l/engine_cooling_and_exhaust/engine/compression_check/system_information/specifications/ ; Viper V10 https://manuals.autorepairshq.com/Dodge/2000/Viper%20GTS%20V10-8.0L%20VIN%20E/Repair%20and%20Diagnosis/Engine%2C%20Cooling%20and%20Exhaust/Engine/Compression%20Check/Specifications/ ; Jeep https://s3.amazonaws.com/jeepwranglerjk2010/7c0334a1.html
13. A. Agarwal et al. (Ford, AVL), Blowdown interference on a V8 twin-turbocharged engine, SAE 2011-01-0337 (abstract). https://saemobilus.sae.org/articles/blowdown-interference-a-v8-twin-turbocharged-engine-2011-01-0337
14. V8 engine and outboard motor, US 10,024,218. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10024218
15. A. Selamet, V. Kothamasu, Y. Jones, T. C. Lim, Effect of unequal Y-pipes on sound propagation in the exhaust system of V-engines, J. Sound Vib. 275, 2004. https://mae.osu.edu/sites/default/files/2021-12/J60.pdf
16. Exhaust pipe structure having variable confluence portion, US 10,161,287. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10161287
17. P. Hetherington et al., Simulating odd fire V-10 exhaust noise for sound quality, SAE 1999-01-1652. https://www.bksv.com/media/doc/bn1828.pdf
18. T. Dupré, S. Denjean, M. Aramaki, R. Kronland-Martinet, Analysis by synthesis of engine sounds …, Acta Acustica 7, 36, 2023. https://acta-acustica.edpsciences.org/articles/aacus/full_html/2023/01/aacus220112/aacus220112.html
19. M.-H. Lu, M. U. Jen, Target setting and source contribution for sound quality of a motorcycle, Inter-noise 2014. https://www.acoustics.asn.au/conference_proceedings/INTERNOISE2014/papers/p70.pdf
20. F. Orange, P. Boussard, Vehicle engine sound design, KSNVE 2012 spring conference. https://www.koreascience.or.kr/article/CFKO201230533382282.pdf
21. R. Doerfler, L. Wyse, Physics-informed neural engine sound modeling with differentiable pulse-train synthesis, arXiv 2603.09391, 2026. https://arxiv.org/html/2603.09391v1
22. S. Baldan et al., Physically informed car engine sound synthesis for virtual and augmented environments, 2015. https://air.iuav.it/retrieve/de164c2a-5461-60ee-e053-3a05fe0a7787/SIVE15_submission_4.pdf
23. Hashempour et al., Sensitivity-guided modeling of exhaust noise in large-bore marine engines using 1D acoustic simulation, Applied Acoustics 257, 2026. https://www.sciencedirect.com/science/article/pii/S0003682X2600349X
24. EngineLabs, Back to basics: understanding a cam card with Erson Cams. https://www.enginelabs.com/?p=6309 ; Engine building part 3 (no tolerances). https://www.enginelabs.com/?p=264 ; Understanding the 4/7 swap (no distribution data). https://www.enginelabs.com/?p=5763
25. ChevyDIY, Induction systems secrets for Chevy small-block engines (no per-cylinder data). https://www.chevydiy.com/induction-systems-secrets-for-chevy-small-block-engines/
26. Forum reports (anecdote): HP Academy, individual cylinder lambda vs EGT https://www.hpacademy.com/forum/general-tuning-discussion/show/individual-cylinder-lambda-vs-egt-interesting-results?start=0 ; HP Academy, EGT variance at idle https://hpacademy.com/forum/general-tuning-discussion/show/exhaust-gas-temperature-variance-at-idle ; FABO, header tube temperature https://www.forabodiesonly.com/mopar/threads/individual-header-tube-temp-egt-varies.436822/ ; LS1Tech, why is 7 always the problem https://ls1tech.com/forums/generation-iii-internal-engine/1855946-why-7-always-problem.html
27. Method and system for determining air-fuel imbalance, US 10,330,035 (threshold 0.2 λ in an example). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10330035
28. Repo, not re-opened on the web: SOUND_VIDEO_CHECK, SOUND_IRREGULARITY, RESEARCH_SOUND_ACCURACY, RESEARCH_TRANSIENT_SOUNDS, RESEARCH_ENGINE_NOISE, RESEARCH_TARGET_SOUNDS, validation/gaspath/junction_y_pipe_equalizer_selamet2004.json.
