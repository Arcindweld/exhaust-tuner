# Absolute loudness, legal noise tests, cabin drone and listening calibration — research brief, 2026-11-23

Reading and writing only: no solver, sound or test runs. Every claim is tied to a source that was opened (author,
title, year, URL) or is marked **derived** (arithmetic shown) or **unverified**. "What the tool does today" comes from
grepping `web/index.html` on branch windows-app (commit bba9330); where the code was not checked it says so. Data:
`validation/loudness/` (README there). Not legal advice: limits change, check the statute or the circuit's own page.
The web-search budget ran out part-way through § 5–6; items that needed a further search are listed at the end.

---

## Part 0. One-page summary for the fabricator

**What the tool gets wrong today about the street test, in plain terms.** It gives the 20 in (0.5 m) figure at *full
throttle at the top of the RPM range* and says the test is "idle to ¾ redline" under SAE J1169. The test the
standards describe is different: the car is **parked, in neutral, no load**, the engine is brought to **one target
speed** and held for a second, then the throttle is snapped shut. For most V8s that target is **3,750 RPM**, whatever the
redline (rule below). J1169 was cancelled in 2007; the current SAE method is J1492. A free-rev at 3,750 RPM with no load
is much quieter than full throttle at the top, so today's figure is a worst case, not "the test".

| # | Change | Why it matters | Tag | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **"Stationary test" mode**: run the engine model at no load at the target speed (75 % of rated speed S if S ≤ 5,000; 3,750 if 5,000 < S < 7,500; 50 % of S if S ≥ 7,500; motorcycles: 5,000 or 2,000 RPM by cylinder count), take the highest level including the snap-off, at 20 in (0.5 m), 45°, tip height. Compare with 95 dBA (California) and show the rule used. | The current number answers a different question. | rule change + new feature | H | M |
| 2 | **Replace the flat +6 dB ground term with the two-ray reflection for the real tip and microphone heights.** At 0.5 m with the tip 13.8 in (0.35 m) up the reflection adds at most +4.0 dB, and cancels near 476 Hz; at 25 ft it is +6 dB only below ~1 kHz and averages +3 dB above ~1.6 kHz (ISO 9613-2 hard ground). | Today's 0.5 m figure is about 2 dB high on the low orders, and the 25 ft figure up to 3 dB high in the upper band. | rule change | M | S |
| 3 | **Honest error bars.** Replace "±2 dB" with "about ±5 to 6 dB before calibration; ±2–3 dB for a change on the same car once one measured stationary reading sets the offset". Published close-proximity test errors alone add up to ±4 dB (RPM error ±3.5 dB, meter ±1.5, position ±1). | ±2 dB is not supported by any source found. | rule change | M | S |
| 4 | **Owner's 10-minute cabin transfer measurement** (speaker at the tip, same phone at the tip and at the head rest; maths in § 4.6). Until it exists, show cabin drone as a **risk flag** (a strong order or pipe resonance within ±15 % of a predicted cabin mode in the cruise band), **not** a dB number. | No generic tip-to-cabin transfer exists in the literature; a number would be invented. | new feature + needs an owner measurement | H | M |
| 5 | **Cabin mode estimate from three tape measurements** (length, width, height inside): f = (c/2)·√((l/L)² + (m/W)² + (n/H)²). On a measured small car (Rover Metro) the first mode was 72.6 Hz against 73.4 Hz from a finite-element model; its body also produced a 49 Hz peak well below that mode. The box formula's own error is an assumption (± 15 %). | Puts the drone screen at the right RPM for the owner's body style. | new data + new check | M | S |
| 6 | **Show boom in dB(C) or unweighted beside dB(A).** A-weighting takes 34.5 dB off at 40 Hz and 30.3 dB at 50 Hz (IEC 61672 formula, derived), so dB(A) hides drone; SCCA Solo switched to dB(C) for exactly this reason. | Drone looks harmless in dBA. | rule change | M | S |
| 7 | **Playback card**: state the position and real level of every clip; warn that phone and most laptop speakers play little below 100–300 Hz (laptops: roll-off from ~100 Hz on the best, ≥ 200 Hz on others; a stock tablet ~630 Hz); recommend headphones; offer a calibrated-level mode. | The burble and the drone are below what most built-in speakers reproduce. | new feature | M | S |
| 8 | **Loudness-matched A/B by ISO 532-1 loudness (sones)**, not RMS; show the dB(A) gap. | Louder wins blind tests; RMS overweights the inaudible bass. | rule change | M | S |
| 9 | **Owner's recording protocol** (§ 6): measurement mode on, calibrator or borrowed meter at start and end (> 0.5 dB drift = redo), chalk mark at 20 in / 45°, ambient ≥ 10 dB below, wind < 5 m/s (11 mph), OBD RPM log. | Makes the owner's references usable as absolute anchors. | needs an owner measurement | H | S |
| 10 | **Track-day presets**: UK static 0.5 m / 45° at ¾ max RPM, typically 105 dB(A) (98–101 at quieter venues); Thunderhill 103 dB; Laguna Seca events 90 or 92 dB (method not published on the pages read). | Common customer question. | new data | L | S |

---

## 1. Stationary and pass-by tests (official sources where they could be opened)

Full table: `validation/loudness/legal_tests.csv` (21 rows, each with URL and date read 2026-11-23).

### 1.1 California
- **Limit and who tests.** VC 27151: a non-motorcycle under 6,000 lb GVWR complies at **95 dBA or less** under "the most
  current SAE International standard" (statute wording read in the Assembly Transportation Committee analysis of SB 1079,
  hearing 20 Jun 2022, D. Sforza, and in a SEMA compilation; the legislature's own page was not on the fetch allowlist).
  The BAR's Referee contractor tests only vehicles cited under 27150/27151, only up to **5,999 lb GVWR**, **no
  motorcycles**, fee **$108**, and baffle inserts must be welded or riveted in before the appointment (Smog Check
  Referee, "Citations and Noise Violations", asktheref.org). None of these pages states the microphone geometry or RPM.
  *verified.*
- **Which SAE method.** Searches return J1169 with the title "Cancelled Jul 2007" (search-result title only; the SAE page
  rendered empty) and J1492 "engine speed sweep method" revisions 1992–2023. The statute names neither. *unverified
  which one the Referee uses.* (corrected 2026-11-23: BAR states referee exhaust-noise tests follow SAE J1492; see
  Follow-up pass 2, § F3.1.)
- **What the tool does today (checked).** Caption at line ≈ 15910: "95 dBA limit (California's stationary test, measured
  20 in (0.5 m) from the tip, SAE J1169)"; line ≈ 15933 reports the 0.5 m level at **full throttle on the top run** "by the
  same point-source reckoning (the 95 dBA test is at idle-to-¾-redline, so this is the top of the range)".

### 1.2 The stationary procedure in detail (J1492 as written into an official manual; UN R51.03 Annex 3)
The clearest free official text of an SAE-based procedure is Saskatchewan's (SGI, *Vehicle Noise Policy, Test Method and
Procedure Manual*, 2023), which cites SAE J1492 (Oct 2021) and J2825 (2020). UN R51.03 Annex 3 (MLIT copy) has the same
geometry and RPM rule. *verified in both.*

| Item | Light vehicle (SGI/J1492; UN R51.03) | Motorcycle (SGI/J2825; UN R41) |
|---|---|---|
| Distance | 0.5 m ± 0.01 m (20 in ± ½ in) from the outlet reference point | same |
| Angle | 45° ± 5° to the vertical plane through the flow axis | 45° ± 10° to the line of travel (SGI); 45° ± 5° (R41) |
| Height | outlet height, not under 0.2 m (8 in) | same |
| RPM | 75 % S if S ≤ 5,000; 3,750 if 5,000 < S < 7,500; 50 % S if S ≥ 7,500 (SGI ± 5 %, R51 ± 3 %); ramp 10–15 s, hold ≥ 1 s, snap shut | 3–4 cyl: 5,000 ± 200 or 75 % of max (lesser); < 3 or > 4 cyl: 2,000 ± 200 or 75 % (SGI). R41: 75 % S (S ≤ 5,000) else 50 % S |
| Reading | A-weighted, fast, max hold, including the deceleration (R51) | louder side |
| Repeats | until three within 2 dB; SGI reports the mean of the three highest, R51 the highest | one per side |
| Site | hard surface; nothing reflective within 3 m (118 in); ambient ≥ 10 dB below; wind < 5 m/s (11 mph); hood shut, neutral | same |
| Instruments | Class 1 meter; calibrator at start and end, drift > 0.5 dB invalidates (SGI) | same |
| Multiple outlets | > 0.3 m (11.8 in) apart: each, take the highest; < 0.3 m: the one nearest the vehicle edge (R51) | test both sides |
| Limits | SGI: ≤ 101.3 pass, 101.3–103.3 warning, > 103.3 fail. California 95 dBA. R51: no stationary limit (a reference value for in-use checks) | NH RSA 266:59-a (J2825): 92 dB idle; 96 dB (< 3 or > 4 cyl); 100 dB (3–4 cyl) |

Target speed examples (derived, `stationary_target_rpm.csv`): rated 5,900 RPM → 3,750; rated 5,000 → 3,750; rated
8,300 → 4,150. At 3,750 RPM a V8's firing order (4) is 250 Hz and order 2 is 125 Hz.

### 1.3 Other US jurisdictions and federal rule
- SEMA's compilation (filed as testimony to the Vermont Senate Transportation Committee, 2025; *secondary*): Maine and
  Montana 95 dB under J1169 (May 1998); Michigan 95 dB stationary run-up at 20 in for light vehicles, 76/82 dB at 50 ft
  driving; Washington 95 dB at 20 in for pre-1986 exhaust (WAC 173-62-030 Table II); New York 76/82 dB at 50 ft; Oregon
  91 dBA (1976+) stationary at 25 ft per DEQ (as listed); Connecticut and Pennsylvania soft/hard-site 50 ft values.
- **EPA 40 CFR 205.166** (Cornell LII): exhaust systems for street motorcycles must not exceed **80 dBA** (1986+; 83 for
  1983), off-road > 170 cc 82 (86); tested by Appendix I-1 (a 50 ft acceleration test; Appendix not opened). **205.169**:
  a permanent label "Motorcycle Exhaust System Noise Emission Control Information" stating the dBA standard, serial number
  and model codes; competition systems must say they are for closed-course use only. *verified.*

### 1.4 UNECE (EU/UK type approval)
- **R51.03 pass-by** (MLIT copy): microphones 7.5 m ± 0.05 m (24.6 ft) from the lane centre, 1.2 m (47 in) high; M1 limits
  phase 1/2/3: 72/70/68 (PMR < 120), 73/71/69 (120–160), 75/73/71 (> 160), 75/74/72 dB(A) (PMR > 200, < 4 seats, low
  R-point); phase 3 for new approvals from 1 Jul 2024. ASEP for M1/N1. *verified.*
- **R41** (motorcycles): Lurban 73/74/77 dB(A) by PMR ≤ 25 / ≤ 50 / > 50; ASEP limit Lwot + speed term + 3 dB. *verified.*
- **R59.03** (replacement silencers, cars; EU OJ 2025/844, Spanish text via BOE): pass-by at most **+1 dB(A)** and
  stationary at most **+2 dB(A)** over the reference (type-approval or original-system value); back pressure at most
  **+25 %** over the original; marked A/B/C for the R51 phase. *verified.*
- **R92.02** (L-category replacement silencers; BOE): pass-by ≤ limit + 1 dB(A); stationary ≤ plate value + 3 dB(A);
  maximum power and its speed within ± 5 % of the original. *verified.*
- ISO 5130 itself: not opened (paid); R51 Annex 3 carries the same procedure.

### 1.5 Circuits
| Venue/body | Static | Drive-by | Source (tag) |
|---|---|---|---|
| Silverstone National / GP | 105 / 108 dB at 0.5 m, 45°, ¾ max revs | 102 / 105 dB (3 dB below Blue Book) | Silverstone help centre (verified) |
| MotorSport Vision circuits | 105 daytime, 102 evenings, 98 some events; Brands GP and Bedford 101; twin pipes measured from the midpoint | — | trackdays.co.uk help (verified) |
| Motorsport UK general test | 0.5 m, 45°, 0.5–1.0 m high, ¾ max (Period A–D cars ⅔); 118 dB(A) for GB3/British GT/BTCC | — | NCR 2026 ed. 4 p.285 (verified) |
| UK circuits (magazine table) | e.g. Castle Combe 100 at 4,500 RPM; Thruxton 90; Bruntingthorpe 98 | 20 m: Bedford 87.5, Brands 92, Castle Combe 94 | evo, 10 May 2022 (secondary) |
| Donington Park | — | quiet days 98 dBA; race days 108 / 118 / unsilenced, 20 days each | residents' page (verified) |
| Thunderhill | 103 dB (method not stated) | | track page (verified) |
| Laguna Seca | event limits 90 or 92 dB (method not on the page) | | organiser's event pages (organiser's claim); track's own policy not retrieved |
| SCCA Solo | 108 dB(C) at 50 ft (15.2 m) | | SCCA, 4 May 2026 (verified) |

**Proposed change.** Replace the J1169 wording with "SAE J1492 (current California referee method not confirmed)" (corrected 2026-11-23: confirmed J1492 by BAR, § F3.1); add
the stationary mode of Part 0 #1; add track presets from the table, each labelled with its geometry and "check the
event". **Validate:** for a model engine with S = 5,900 the mode must run at 3,750 ± 3 %; the reported level is the
maximum over hold plus snap-off.

---

## 2. From a predicted tip source to the microphone

### 2.1 What the tool does (checked)
Line ≈ 2821 / 25086: each order of the outflow as a monopole, p = (1/4πr)·d(ṁ)/dt, taken to the distance with 1/r and
**+6 dB for a hard ground at every frequency**, A-weighted (IEC 61672) and summed over orders; line ≈ 15458 applies the
same to the 25 ft and 20 in figures. How two tips are summed: not checked.

### 2.2 Findings
- **Monopole and 1/r at 0.5 m.** For a point monopole the pressure falls exactly as 1/r at any distance (the near field
  is in the particle velocity), so 0.5 m is not "too close" for the monopole term itself (derived, textbook). Close
  proximity results do follow about 6 dB per doubling of distance, except 300–1,000 Hz where wheel shielding takes ~2
  dB(A) near the vehicle (Augusztinovicz and Bunat, "An investigation of the close proximity vehicle noise survey
  method", Noise Control Eng. 14(2), 1980). *verified.*
- **Directivity.** At low Helmholtz number an open hot pipe radiates as a monopole plus a dipole from vortex shedding at
  the lip, plus refraction in the jet's shear layer; refraction matters only near the axis and above ka ≈ 0.2. For a
  2 cm (0.79 in) radius tip on a four-cylinder, order 2, 1,500–5,500 RPM, ka stayed below 0.1 and the downstream
  against upstream level difference grew with RPM to about **7 dB** (Masovic, Nijman, Rejlek, Höldrich, "A simple model
  of the far-field directivity of an open circular pipe with a hot flow", DAGA 2017). The 45° test position sits
  between the axis and the side. *verified.* No measured 45° against 90° correction for a car was found.
- **Ground.** ISO 9613-2 (as summarised by Arup): hard ground G = 0; source and receiver regions each −1.5 dB in the
  2–8 kHz bands (i.e. +3 dB in total, energy addition); the −3q middle-region term applies at 63 Hz at long range only.
  *verified (summary, not the standard).* Two-ray model, derived (`ground_tworay.csv`):

| Position | Path difference | First cancellation | Gain at 50 Hz | Max gain |
|---|---|---|---|---|
| 0.5 m, 45°, tip and mic 0.35 m (13.8 in) | 0.36 m (14.2 in) | 476 Hz | +3.9 dB | +4.0 dB |
| 0.5 m, tip and mic 0.20 m (7.9 in) | 0.14 m | 1,222 Hz | +5.0 dB | +5.0 dB |
| 7.6 m (25 ft), tip 0.35 m, mic 1.2 m (47 in) | 0.11 m | 1,572 Hz | +5.95 dB | +6.0 dB |

  So the tool's +6 dB is right at 25 ft for the low orders, about 3 dB high in the upper band (energy average over the
  comb), and about 2 dB high at the 0.5 m test point at every frequency, with a deep dip near 480 Hz there that a
  pure-tone order can fall into.
- **Two tips.** Orders from one engine are coherent. Two equal in-phase tips at equal distance add +6 dB; random-phase
  broadband adds +3 dB. With a path difference Δ between tips and microphone the first cancellation is at c/(2Δ):
  Δ = 0.3 m (11.8 in) → 572 Hz; Δ = 1.2 m (47 in, tips on opposite corners seen from one side) → 143 Hz (derived).
  The test itself measures each outlet more than 0.3 m apart separately and keeps the highest (R51), so for the
  stationary figure use the nearer tip plus the other at its own distance and phase, not +3 dB.
- **A-weighting on orders.** Per IEC 61672 formula (derived): −34.5 dB at 40 Hz, −30.3 at 50, −26.2 at 63, −19.1 at 100,
  −16.2 at 125, −10.8 at 200 Hz. The tool already weights each order at its own frequency (checked, line ≈ 9503).
- **Predicted against measured tailpipe noise in 1-D simulation papers.** Abstracts opened (Onorati, SAE 951755, 1995;
  Chikurde et al., SAE 2013-26-0101) say only "satisfactory" or "good agreement" with no dB figure. A 3-D study
  (Hillenbrand, FAU University Press 2022, CC BY) found standard DES over-predicting low and mid-frequency levels by up
  to 12 dB/Hz and a wall-modelled LES matching overall levels "very good or even exact" on pulsating flow, again without
  a number in the abstract. **No published dB error for 1-D tailpipe prediction against a microphone was found.** The
  repo's own check (F-100 run, 0.4 dB between the page and wam_sound.py) is code-to-code, not code-to-microphone.
- **Uncertainty of the test itself** (Augusztinovicz and Bunat 1980): engine speed ±3.5 dB(A) expected (1.4 % RPM
  accuracy needed per 1 dB; a lagging tachometer read 2,800 against a true 3,650 RPM, ≈ 2 dB); meter ±1.5; temperature up
  to 1.5; position 10 cm (3.9 in) → ≈ 1 dB(A); background ±0.5; untrained operators ≈ 3 dB(A). The snap-off can add up
  to 12 dB(A) at the start of the deceleration, which is why R51 includes it. *verified.* Different roadside systems on
  the same car agreed within 3 dB LAFmax (AJJV for UK DfT, 2023). *verified.*
- **Combined (derived, `uncertainty_budget.csv`):** measurement alone √(1² + 3.5² + 1.5² + 1.5² + 0.5²) = 4.2 dB;
  prediction before any calibration √(4.2² + 3² directivity + 2² ground) = 5.6 dB, **plus** the unknown model source error.

**Proposed change.** (a) Ground: two-ray with the tip height from the build and the standard microphone height, R = 1
on asphalt; (b) dual tips: coherent sum with real path lengths; (c) caption: "±5 to 6 dB uncalibrated"; (d) once the
owner logs one stationary reading on the car (§ 6), store the offset and show "calibrated on this car: ±2–3 dB for
changes". **Validate:** a 0.35 m tip at 0.5 m must show +4.0 dB below 200 Hz and a null near 480 Hz; a 1.2 m-apart dual
must show its cancellation at 143 Hz at a side microphone.

---

## 3. Measured levels for sanity checks

Table: `validation/loudness/measured_levels.csv`.
- **Same car, three states** (2006 Focus ST, AJJV for UK DfT, *Roadside Vehicle Noise Measurement Phase 3 Part B*,
  29 Nov 2023, LAFmax, mean of 5; stationary microphone geometry not stated in the part read): stock 80–81 dB; cat-back
  sports exhaust 88–89 dB (+8); sports exhaust with a pops-and-bangs map 108–109 dB (+20 more, on the overrun). A 1,200 cc
  motorcycle with a slip-on: 94 dB stationary; hard acceleration 90 stock against 95 aftermarket at 7.5 m.
  Lesson for the tool: the overrun map, not the pipes, made the largest jump; a stationary test that includes the
  snap-off catches it.
- **Pass-by** at 7.5 m (same report): Focus with stock exhaust 60 dB at 20 mph, 69 at 40 mph; motorcycle 80/80/84 at
  20/40/60 mph. R51 phase 3 M1 limits 68–72 dB(A) give the scale of a new car under full acceleration at 50 km/h.
- **Interior** (driver's ear): 70 mph cruise 64 dBA (Genesis Electrified GV70), 68 (CR-V hybrid), 79 (911 GT3 Touring)
  (Car and Driver, Jan/Feb 2026, B&K 2250-L, 15 s averages, both directions); ICE cars at 100 km/h about 65–72 dB(A) (NVH
  thematic review, World Electr. Veh. J. 2025, MDPI 2624-8921/8/6/140, citing its refs, *secondary*); a diesel compact
  63.7 dB(A) at 100 km/h with order 2 near 140 Hz, tone-to-noise about 6 dB (Li, Parizet, Colangeli, arXiv 2607.19023,
  2026). *verified.*
- **Trackside**: 10 m from a UK circuit, maximum 99.8 dB(A) (Watson, Proc. IOA 19(8), 1997).
- **Tailpipe SPL against RPM and load for named engines with geometry**: not found in open sources (also not found by
  the earlier briefs). The owner's own calibrated stationary readings are the best route (§ 6).

**Proposed check.** After the stationary mode exists: a stock-like design should land near 80–90 dB at 0.5 m, a loud
cat-back near 90–95; anything over 100 dB at 0.5 m at no load should prompt "check the model" (from the rows above; a
range, not a rule).

---

## 4. Cabin drone

### 4.1 Cavity modes
- Rigid box: f(l,m,n) = (c/2)·√((l/L)² + (m/W)² + (n/H)²), c = 343 m/s at 20 °C (c ≈ 331.3 + 0.606·T °C).
- **Measured car** (Whear, PhD, Oxford Brookes with Rover, 1994; Metro R6 bare body): 72.6 Hz (1,0,0), 136.4 (0,1,0),
  141.8 (2,0,0), 159.5 (1,1,0), 176.9 (0,0,1), 188.7, 196.1 Hz; FE within 0.3–3.7 %; modal damping 1.4–4.4 %. Effective
  dimensions (derived): L = 344/(2·72.6) = 2.37 m (93 in), W = 1.26 m (50 in), H = 0.97 m (38 in). Seats suppressed noise
  below 200 Hz, most from 40 to 100 Hz. A **49 Hz** peak below the first mode came from the body's first bending mode
  acting as a pressure-release wall ("a pipe with one open end"). *verified.*
- Typical saloon boom 80–160 Hz from the first three modes (Jha 1976, cited by Whear; *secondary*); 10–15 modes between
  about 50 and 200 Hz in a sedan, lower in vans and trucks (Cerrato 2009, earlier brief); booming range 20–300 Hz (Gupta
  et al., Maruti Suzuki, SAE 2014-01-1974, abstract); body-in-white boom 30–80 Hz (NVH review, *secondary*); an EV SUV's
  tailgate pumped the cabin at 25/28/37 Hz (Kim et al., Appl. Sci. 13(24) 13134, 2023). A COMSOL demo cabin of 3.35 m³
  gave 111 and 130 Hz first modes (COMSOL Application Library, Car Cabin Acoustics). *verified.*
- **Default by body style** (derived, `cabin_mode_default.csv`; lengths are assumptions until the owner measures):

| Body (interior length assumed) | f1 = c/2L | V8 order 4 hits f1 at | I6 order 3 | I4 order 2 |
|---|---|---|---|---|
| coupe (1.9–2.3 m / 75–91 in) | 75–90 Hz | 1,120–1,350 RPM | 1,490–1,810 | 2,240–2,710 |
| sedan cabin (2.2–2.6 m / 87–102 in) | 66–78 Hz | 990–1,170 | 1,320–1,560 | 1,980–2,340 |
| hatch/wagon (2.4–3.0 m / 94–118 in) | 57–71 Hz | 860–1,070 | 1,140–1,430 | 1,720–2,140 |
| 2-row SUV (2.6–3.2 m) | 54–66 Hz | 800–990 | 1,070–1,320 | 1,610–1,980 |
| 3-row SUV / minivan (3.2–3.9 m) | 44–54 Hz | 660–800 | 880–1,070 | 1,320–1,610 |
| regular-cab pickup (1.2–1.5 m) | 114–143 Hz | 1,720–2,140 | 2,290–2,860 | 3,430–4,290 |
| crew-cab pickup (2.0–2.4 m) | 71–86 Hz | 1,070–1,290 | 1,430–1,720 | 2,140–2,570 |

  Order 2 of a V8 (often loud with an X-pipe) hits the same modes at twice these RPMs, i.e. in the 1,600–2,700 RPM cruise
  band for most bodies; the second longitudinal and lateral modes (≈ 110–160 Hz) are hit by a V8's firing order at
  1,650–2,400 RPM. Error: ± 15 % on frequency is an **assumption** (box against real shape, seats, open trunk
  pass-through), and boom can sit well below f1 (Metro 49 Hz; EV tailgate 28 Hz).

### 4.2 Paths
- Firing-order excitation reaches the cabin from engine and exhaust through body panels (Cerrato 2009, earlier brief).
  At the Metro's 73.5 Hz mode the roof, rear glass, back panel and tyre well contributed most and no single panel gave
  more than half the level; low-frequency interior noise was driven by structural ring modes, so a global vibration fix
  was needed, local panel damping only above them (Whear 1994). *verified.*
- Audi, 4.0 TFSI cylinder-on-demand (technology portal, status 2011): in V4 mode (1-4-6-7) torsional vibration rises,
  the large exhaust "drums" and flaps alone could not fully suppress it; Audi added active engine mounts (counter-
  vibration from crank-sensor phase) and four-microphone active noise control. *verified.* An analogue for a V8 owner:
  halving the firing frequency puts order 2 into the boom band.
- Tailpipe-to-cabin transfer is measured per car with an artificial source (Ju and Yoo, Tenneco, SAE 2009-01-2044,
  abstract) or an exhaust simulator with near-field or volume-acceleration source strength (Van der Linden, Daenen,
  Komada, SAE 2018-01-1541, abstract); neither abstract gives numbers. *verified.* Which path dominates (hangers or
  the tip's airborne sound) in general: **not found.** A paper giving hanger shares (Xiong, SN Appl. Sci. 2023) is
  marked RETRACTED on every page and is not used.
- **Active systems**: road-noise ANC typically 3–6 dB at 100–500 Hz; active mounts 10–15 dB better than passive at
  50–250 Hz (NVH review, *secondary*).

### 4.3 Hangers (structure-borne path)
Isolation needs the hanger mode well below the excitation: transmissibility of an undamped mount is 1/|1 − r²| with
r = f_exc/f_n, below 1 only for r > √2 (derived); the repo's Enidine rule is 80 % isolation at r = 3 (docs/research/
hanger_isolation_lightening.md). Idle excitation 22–28 Hz (MEIC-14, same file) → for 80 % at idle f_n ≤ 7–9 Hz (derived).
Place hangers near nodes of the system's bending modes in the excitation band (SAE 2014-01-1708 abstract: by the average
driving-DOF displacement). No published isolator stiffness tied to cabin dB was found.

### 4.4 Thresholds
- Smallest audible octave-band change in a car interior: about 5–7 dB at 63 and 125 Hz, 2–3 dB at 2–4 kHz (Bavonese and
  Gibian, SAE 850980, earlier brief). Honda counts as audible the orders within 7 dB(A) of the overall cabin level
  (earlier brief). Boom is a level that leaves its RPM trend by more than about 6–7 dB (Cerrato 2009, earlier brief).
- A loudness ratio within ± 10 % was treated as not detectable in a 2026 headphone study (Li et al.). *verified.*
- An OEM numeric boom target (dB(Lin) or dB(A) at the head rest): **not found** in any open source.

### 4.5 Proposed default cabin model (until the owner measures)
1. Ask three inside dimensions (or a body style → the table above). Compute modes to 200 Hz.
2. For each cruise RPM (default 1,500–2,800 in top gear) flag any order within 10 dB of the loudest order at 0.5 m, or any
   pipe resonance, whose frequency lies within ± 15 % of a mode. Rank designs by the flagged level in **dB(C)**.
3. Show **no cabin dB number** and say why: "no generic body transfer exists; measure yours (10 minutes)".

### 4.6 The 10-minute owner measurement (replaces the default)
Equipment: one phone with the same recording app and settings throughout (measurement mode, AGC off), a speaker that
plays 30–200 Hz (a car-audio sub or PA speaker; a small Bluetooth speaker will not), a tape measure, chalk.
1. Car parked on asphalt, engine off, doors and windows shut, HVAC off. Speaker on the ground at the tip, driver facing
   rearward, centre at tip height.
2. **Reference**: phone at 20 in (0.5 m), 45°, tip height (the test position). Play pink noise 30 s. Then 30 s with the
   speaker off (background).
3. **Cabin**: same phone on the driver's head rest, mic up, at ear height; same speaker level; 30 s pink noise, 30 s off.
4. Repeat 2–3 three times. Note air temperature.
5. Maths, per 1/12-octave band b from 25 to 400 Hz: L_sig = 10·log10(10^(L_on/10) − 10^(L_off/10)) when L_on − L_off
   is 6–10 dB; ≥ 10 dB use L_on (the R51 margin); < 6 dB discard the band. Transfer **T(b) = L_cab,sig(b) − L_ref,sig(b)**,
   averaged over the three runs; if the three spread more than 2 dB in a band, redo that band (the R51 rule). The phone's
   own sensitivity and low-frequency roll-off cancel because the same phone measures both ends (derived).
6. In the tool: L_cabin,k(RPM) = L_0.5m,k(RPM) + T(f_k), A- and C-weighted, summed. This is the **airborne** path at no
   flow and room temperature; label "structure-borne (hangers, mounts) not included".
7. Optional engine-on version (all paths at no load): two phones, one at the 0.5 m point and one on the head rest, a slow
   free-rev from idle to the stationary target over 20 s, three times; T_k(RPM) = L_head,k − L_tip,k per order. Calibrate
   the two phones against each other first by recording the same pink noise side by side.

**Validate**: the measured T(b) should show peaks within ± 15 % of the box-model modes; if the default flagged an RPM
that the owner reports as droning, log it.

---

## 5. Playback calibration

- **File level → SPL.** Every clip should carry "position, distance, real level at the loudest point", e.g. "20 in
  (0.5 m), 45°, 94 dB(A) peak". To play at real level a listener needs one calibration (below); otherwise label playback as
  "level-matched, not real level".
- **Devices.**
  - Laptops: roll-off begins near 100 Hz on the two best laptops measured, at 200 Hz or more on others; a MacBook Pro's
    output rises about 15 dB from 20 to 200 Hz; typical laptop speakers reach about 85 dB SPL (Vican et al., EasyEyes,
    arXiv 2510.25048, citing Salman 2022). A sponsored Notebookcheck piece (2019) analyses laptop bass only from 100 Hz.
    *verified.*
  - Tablet/phone micro-speakers: stock limit near 630 Hz on one tablet (Chang and Wang 2019, earlier brief). A
    smartphone speaker cut-off in Hz from a measurement site: **not found**.
  - Headphones: flat low-frequency pressure response, which is why equal-loudness contours below ~500 Hz were derived
    with them (Wikipedia, Equal-loudness contour; *secondary*). Earbud seal effects, studio-headphone and car-speaker
    measured responses: **not found** in this round.
- **Equal loudness.** ISO 226:2023 differs from 2003 by at most 0.6 dB (threshold at 20 Hz lowered 0.4 dB) (Suzuki,
  Takeshima, Kurakata, Acoust. Sci. Tech. 45(1), 2024). Below about 100 Hz the contours rise steeply, up to about 24 dB
  per octave (Wikipedia, *secondary*). The contour values themselves were not retrievable (standard paid; previews omit
  the table). Consequence (established psychoacoustics, numbers not verified here): the contours bunch together at low
  frequency, so turning playback down by 20 dB costs the bass more perceived loudness than the mids — a drone heard
  quietly sounds weaker than it will in the car. Remedy: play at the stated real level, or warn "played quieter than
  real: bass and drone will seem weaker".
- **Calibration without equipment.** EasyEyes calibrates a computer speaker using a phone whose model has a stored
  microphone profile: speaker flatness corrected to SD < 3 dB over 100 Hz–10 kHz; total chain SD about 2.6 dB; the
  reference microphones read a 94 dB tone within ± 0.5 dB (Vican et al.). For the tool: if the owner's phone has been
  calibrated (§ 6), let it measure the playback speaker's 1 kHz level at the listening position and set the gain; for
  headphones there is no equipment-free method with a published accuracy (not found).
- **Loudness-matched A/B.** BS.1116/1534 align items by loudness at fixed playback (earlier brief). ISO 532-1 (Zwicker)
  loudness is standardised and has an open implementation (MoSQITo, earlier brief). ITU-R BS.1770 (LUFS) was not opened
  in this round, so its weighting below 100 Hz is **unverified** here. Recommendation: match by ISO 532-1 loudness for
  engine sounds; show the dB(A) and dB(C) gaps.

## 6. Recording calibration and protocol

- **Phone processing.** iOS 6 added a measurement mode that bypasses extra processing and turns off automatic gain
  control; before it, a high-pass made inputs of limited value below about 200 Hz; the OS may still add speech
  processing that some apps cannot bypass (Acoustics Today, Summer 2017, p. 14; author makes SignalScope). The iPhone
  3GS internal mic was filtered below 200 Hz; overall readings within 5 dB of a B&K 2250; caution below 40 dB(A), above
  80 dB(A) and with much content under 200 Hz; the dock input bypassed the voice filter (Brown and Evans, AECOM,
  Acoustics 2011 paper 106). Repeat calibration of a modern phone mic: SD 1.4 dB at 1 kHz, larger spread at 20–100 Hz
  (Vican et al.). *verified.* Android's UNPROCESSED / VOICE_RECOGNITION sources and Apple's measurement-mode page:
  **not retrieved** (developer sites not on the fetch allowlist). Phone microphone overload point (often quoted 120–130
  dB SPL): **unverified** — no source opened.
- **Clipping check (derived).** Record the same steady free-rev at 20 in (0.5 m) and at 40 in (1.0 m): a clean recording
  drops about 6 dB (± 2 dB for ground); if it drops much less, the near recording is limiting.
- **Calibrator against pink noise.** A 94 or 114 dB, 1 kHz calibrator on an external measurement mic is best; SGI checks
  at start and end and rejects drift above 0.5 dB. Without one: a borrowed Class 1/2 meter beside the phone, pink noise
  from a speaker, 30 s A-weighted Leq on both; offset = meter − phone; repeat 10 dB quieter to check linearity; if the
  meter has 1/3 octaves, record the 31.5–200 Hz offsets for a low-frequency correction (derived method).

**One-page protocol (owner):**
1. Phone: measurement mode / unprocessed input, AGC off, no wind filter, 48 kHz WAV; external mic if available.
2. Calibrate (calibrator, or meter + pink noise) at the start; note the offset; repeat at the end (> 0.5 dB change → redo).
3. Site: hard flat surface; nothing reflective within 3 m (10 ft) of the mic or car; wind < 5 m/s (11 mph); ambient at
   least 10 dB below the car (record 30 s of ambient).
4. Position: chalk mark at 20 in (0.5 m), 45° to the pipe axis, at tip height (not under 8 in / 0.2 m), on the side
   away from the car's centre; a second mark at 40 in (1.0 m) for the clipping check. Note tip height and ground type.
5. Engine warm, neutral, hood shut, fans normal. RPM from OBD at ≥ 10 Hz (a lagging tachometer read 2,800 for a true 3,650 RPM in the 1980 study, ≈ 2 dB error).
6. Runs: idle 20 s; slow sweep idle → target speed (rule § 1.2) over 10–15 s, hold 2 s, snap shut; three times; then the
   same at the stationary target only. Keep runs within 2 dB of each other.
7. Write down: car, exhaust state, tip height, temperature, offset, app and settings. Send the WAV and the log.

---

## 7. Ranked recommendations for the tool

| # | Recommendation | Source | Tag | Effort |
|---|---|---|---|---|
| 1 | Stationary-test mode at the R51/J1492 target speed, no load, max incl. snap-off, 0.5 m/45°/tip height; motorcycle J2825 speeds; drop "J1169" and "idle-to-¾-redline" | SGI 2023; UN R51.03 Annex 3; UN R41; NH RSA 266:59-a | rule change + new feature | M |
| 2 | Two-ray ground for real heights at 0.5 m and 25 ft; coherent dual-tip sum with real paths | ISO 9613-2 via Arup; derived | rule change | S |
| 3 | Error bars ±5–6 dB uncalibrated; ±2–3 dB after one owner stationary reading | Augusztinovicz & Bunat 1980; AJJV 2023; derived | rule change | S |
| 4 | Owner recording protocol + stored calibration offset | SGI; R51; Acoustics Today 2017; Brown & Evans 2011 | needs an owner measurement | S |
| 5 | Cabin: box modes from three dimensions, drone shown as a risk flag in dB(C), no cabin dB until measured | Whear 1994; Kim 2023; derived | new check | S |
| 6 | Owner cabin transfer T(b) (speaker method, optional engine method) applied to orders | Ju & Yoo 2009; Van der Linden 2018 (method); derived maths | new feature + owner measurement | M |
| 7 | dB(C)/unweighted beside dB(A) for anything under 200 Hz | IEC 61672 (derived); SCCA 2026 | rule change | S |
| 8 | Playback card: position and real level on every clip; device bass warning; "played quieter than real" warning | Vican et al.; Chang & Wang (earlier brief); Suzuki 2024 | new feature | S |
| 9 | ISO 532-1 loudness matching for A/B | earlier brief (BS.1116/1534, MoSQITo) | rule change | S |
| 10 | Legal and track presets with geometry, date read, "check the event" | `legal_tests.csv` | new data | S |
| 11 | Replacement-silencer note (EU/UK): stationary ≤ original + 2 dB(A), back pressure ≤ +25 % (cars); + 3 dB(A), power ± 5 % (motorcycles) | UN R59.03; R92.02 | new data | S |
| 12 | Sanity flag: no-load stationary > 100 dB at 0.5 m → "check the model" | AJJV 2023 rows | new check | S |

---

## Sources (opened)

1. Smog Check Referee (BAR contractor), Citations and Noise Violations. https://asktheref.org/quicklinks/citations/
2. Assembly Transportation Committee (D. Sforza), SB 1079 analysis, 2022. https://atrn.assembly.ca.gov/sites/atrn.assembly.ca.gov/files/hearings/SB%201079%20%28Portantino%29.pdf
3. K. Akins (SEMA content), Exhaust Noise Laws by State, Vermont Senate Transportation, 2025. https://legislature.vermont.gov/Documents/2026/Workgroups/Senate%20Transportation/Bills/S.66/Witness%20Documents/S.66~Karen%20Akins~Exhause%20Noise%20Laws%20by%20State~2-27-2025.pdf
4. SGI, Vehicle Noise Policy, Test Method and Procedure Manual, 2023. https://sgi.sk.ca/documents/37148/1964023/Vehicle+Noise+Policy+Manual+SECURED.pdf/a370dbdb-fa96-0995-4cd5-a2664aaed2a8
5. UN Regulation No. 51, 03 series (MLIT copy). https://www.mlit.go.jp/jidosha/un/UN_R051.pdf
6. UN Regulation No. 41 (MLIT copy). https://www.mlit.go.jp/jidosha/un/UN_R041.pdf
7. UN Regulation No. 59, 03 series, OJ EU 2025/844 (BOE). https://www.boe.es/doue/2025/844/L00001-00022.pdf
8. UN Regulation No. 92, 02 series, OJ EU 2023/221 (BOE). https://www.boe.es/doue/2023/221/L00055-00072.pdf
9. New Hampshire RSA 266:59-a. https://gencourt.state.nh.us/rsa/html/XXI/266/266-59-a.htm
10. 40 CFR 205.166 and 205.169 (Cornell LII). https://www.law.cornell.edu/cfr/text/40/205.166 ; https://www.law.cornell.edu/cfr/text/40/205.169
11. 40 CFR 205.152 (2011 CFR, GovInfo). https://www.govinfo.gov/content/pkg/CFR-2011-title40-vol25/pdf/CFR-2011-title40-vol25-sec205-152.pdf
12. Silverstone help centre, noise restrictions. https://help.silverstone.co.uk/hc/en-gb/articles/10632321085853-What-are-the-noise-restrictions
13. trackdays.co.uk help, static noise testing. https://help.trackdays.co.uk/hc/en-gb/articles/360023632251-How-does-static-noise-testing-for-cars-work
14. Motorsport UK, National Competition Rules 2026 ed. 4, p. 285. https://ebooks.motorsportuk.org/motorsport-uk-ncr-2026-edition-4/0952123001742394230/p285
15. evo, Track day tips: noise limits explained, 2022. https://www.evo.co.uk/advice/19807/track-day-tips-noise-limits-explained
16. Donington Park residents, noise. https://residents.donington-park.co.uk/noise
17. Thunderhill Raceway, facility. https://thunderhill.com/track-info/facility ; SCCA Time Trials Thunderhill info https://timetrials.scca.com/pages/thunderhill-track-info
18. Hooked On Driving, Laguna Seca 90 dB event. https://hookedondriving.motorsportreg.com/events/laguna-seca-90db-weathertech-raceway-hooked-on-driving-northern-california-292908
19. SCCA, How does this sound: Solo dB(C), 2026. https://www.scca.com/articles/2020473-how-does-this-sound-what-solos-db-c-sound-measurement-means
20. D. Masovic, E. Nijman, J. Rejlek, R. Höldrich, far-field directivity of an open pipe with hot flow, DAGA 2017. https://pub.dega-akustik.de/DAGA_2017/data/articles/000142.pdf
21. J. Hillenbrand, Mündungsgeräusch virtual methods, FAU University Press 2022. https://www.university-press.fau.de/en/product/978-3-96147-587-2/
22. A. Onorati, SAE 951755 (abstract). https://saemobilus.sae.org/papers/numerical-simulation-exhaust-flows-tailpipe-noise-a-small-single-cylinder-diesel-engine-951755
23. R. Chikurde et al., SAE 2013-26-0101 (abstract). https://saemobilus.sae.org/papers/optimization-validation-exhaust-tailpipe-noise-passenger-car-2013-26-0101
24. G. Montenegro et al., quasi-3D mufflers, Adv. Acoust. Vib. 2013 (no radiated-noise comparison). https://core.ac.uk/download/357380169.pdf
25. F. Augusztinovicz, B. Bunat, close proximity method, Noise Control Eng. 14(2), 1980. https://last.hit.bme.hu/download/fulop/Publikaciok/NCEJ_CloseProx.pdf
26. Arup, ISO 9613-2 ground attenuation help page. https://strutt.arup.com/help/Environmental_Noise/EnviroGroundAtten.htm
27. AJJV for UK DfT, Roadside Vehicle Noise Measurement Phase 3 Part B, 2023. https://assets.publishing.service.gov.uk/media/656f5fd09462260721c5696e/work-order-T0218-roadside-vehicle-noise-measurements-phase-3-part-b.pdf
28. Car and Driver, Fortunate Sones (interior noise method), Jan/Feb 2026. https://www.aol.com/articles/fortunate-sones-were-changing-way-140000619.html
29. COMSOL, Car Cabin Acoustics model doc 6.3. https://doc.comsol.com/6.3/doc/com.comsol.help.models.aco.car_cabin_acoustics/models.aco.car_cabin_acoustics.pdf
30. F. R. Whear, structurally induced acoustic field in a car passenger compartment, PhD, Oxford Brookes 1994. https://radar.brookes.ac.uk/radar/file/128fcc46-56e5-4728-b73b-6bb3c3bd15f3/1/whear1994investigationRADAR.pdf
31. G. Gupta et al., SAE 2014-01-1974 (abstract). https://saemobilus.sae.org/papers/study-coupling-behavior-acoustic-cavity-modes-improve-booming-noise-passenger-vehicles-2014-01-1974
32. Ju and Yoo, SAE 2009-01-2044 (abstract). https://saemobilus.sae.org/papers/investigation-validation-tailpipe-noise-contribution-vehicle-cabin-via-transfer-path-analysis-concept-2009-01-2044
33. Van der Linden, Daenen, Komada, SAE 2018-01-1541 (abstract). https://saemobilus.sae.org/papers/comparing-airborne-interior-noise-contribution-analysis-using-exhaust-near-sound-pressure-volume-acceleration-source-strength-description-2018-01-1541
34. D. Kim et al., EV SUV tailgate booming, Appl. Sci. 13(24) 13134, 2023. https://www.mdpi.com/2076-3417/13/24/13134/html
35. J. Xiong, SN Appl. Sci. 5:57, 2023 — RETRACTED, not used. https://link.springer.com/content/pdf/10.1007/s42452-023-05279-x.pdf
36. Audi technology portal, 4.0 TFSI cylinder on demand. https://www.audi-technology-portal.de/en/download?file=663
37. SAE 2014-01-1675 dynamic skip fire NVH (abstract, no numbers). https://dx.doi.org/10.4271/2014-01-1675
38. Automotive NVH thematic literature review, MDPI 2624-8921/8/6/140. https://www.mdpi.com/2624-8921/8/6/140
39. Z. Li, E. Parizet, C. Colangeli, interior noise and speed JND, arXiv 2607.19023, 2026. https://arxiv.org/pdf/2607.19023
40. Y. Suzuki, H. Takeshima, K. Kurakata, ISO 226 revision 2003→2023, Acoust. Sci. Tech. 45(1), 2024. https://www.jstage.jst.go.jp/article/ast/45/1/45_e23.66/_article/-char/en
41. R. Sottek et al., modelling ISO 226:2023 contours, Forum Acusticum 2023 (no tabulated values). https://dael.euracoustics.org/confs/fa2023/data/articles/000585.pdf
42. ISO 226:2023 preview (ANSI webstore; table not included). https://webstore.ansi.org/preview-pages/ISO/preview_ISO+226-2023.pdf
43. Wikipedia, Equal-loudness contour. https://en.wikipedia.org/wiki/Equal-loudness_contour
44. I. Vican et al., EasyEyes: speakers calibrated by phones, arXiv 2510.25048. https://arxiv.org/pdf/2510.25048
45. V. Subramaniam, Notebookcheck, laptop audio subsystem (sponsored), 2019. https://www.notebookcheck.net/Laptops-101-Designing-a-capable-laptop-audio-subsystem.430253.0.html
46. R. Brown, L. Evans, Acoustics and the smartphone, Acoustics 2011 paper 106. https://acoustics.asn.au/conference_proceedings/AAS2011/papers/p106.pdf
47. Acoustics Today, Summer 2017 p. 14, smartphone measurement. https://acousticstoday.org/issues/2017AT/2017Summer/files/basic-html/page14.html
48. A. E. Watson, Codes, standards and criteria for motor sport noise, Proc. IOA 19(8), 1997. https://www.ioa.org.uk/system/files/proceedings/ae_watson_codes_standards_and_criteria_for_motor_sport_noise.pdf
49. E. Hills, N. Ferguson, B. Mace, NCEJ 59(2) 2011 — table of contents only, no data. https://puc.sd.gov/commission/dockets/electric/2019/EL19-003/prefiledexhibits/crownedridge/a41-4.pdf

Opened but empty or refused (no claims taken): SAE J1492 and J1169 standard pages (rendered empty); leginfo VC 27151
(not on allowlist); OSTI WAVE tail-pipe paper (robots); ResearchGate ×3; ScienceDirect (1-D/3-D silencers); MVM 2012
in-use stationary noise (redirect loop); UNECE GRB-41 stationary/pass-by correlation study (client error); SSRN L-category
screening; Wiley minivan booming; NZTA inspection manual (bot wall); Rtings speaker/TV method pages (no body text); Android
and Apple developer pages; MLIT R59/R92 copies (allowlist); MDPI booming CNN paper (allowlist).

## Could not find or verify

(Updated in follow-up pass 2, 2026-11-23: closed items struck through, with where they were closed.)

- ~~Which SAE method the California Referee actually runs (J1492 assumed)~~ — closed: J1492 per BAR (§ F3.1); ~~the
  legislature's own text of VC 27150/27151~~ — partly closed: 27151 read on Justia; leginfo itself still not reachable.
- ISO 5130 (paid); ~~EPA 40 CFR 205 Appendix I test details~~ (closed, § F3.2); Laguna Seca's own sound policy (distance,
  weighting) — still open: only day-type limits and the monitor location found (§ F3.3).
- Any published dB error of 1-D tailpipe noise prediction against a microphone.
- A measured 45° against 90° directivity correction for a car tailpipe; hot-jet refraction effect at the 0.5 m point.
- Open stationary-test datasets by vehicle with geometry and RPM (the UNECE correlation study and an in-use survey failed to
  load; Australia's NTC procedure also failed); tailpipe SPL against RPM and load for named engines.
- Cabin first-mode frequencies measured by body style — partly closed: a measured minivan with and without seats and a
  simulated hatchback added (§ F4); sedans, coupes and pickups still unmeasured. A generic body attenuation; which path
  (hanger or airborne) dominates in general — partly: one car, airborne dominant at ~80 Hz (§ F4); OEM numeric boom
  targets — still open.
  - Follow-up 2026-11-24 pass 2: ~~sedan-type cabin~~ partly closed (a trimmed car with trunk measured at 51 Hz with
    6–15 % damping, a sedan+trunk model at 40 Hz; SUVs ~45–57 Hz; wagons/minivans 40–50 Hz; § P1); coupes, classic
    coupes, pickup cabs and convertibles still unmeasured. Airborne dominance: a second case (skip-fire V8 SUV, § P3);
    still no percentage split. Generic body attenuation by body style or outlet position: still not found (§ P2).
    OEM boom targets: still open. New open items are listed in § P7.
- ISO 226 contour values; ~~BS.1770 weighting below 100 Hz~~ (closed, derived from coefficients, § F2); smartphone speaker
  cut-off frequencies — partly: one micro-speaker resonance near 1 kHz, no per-phone table; ~~earbud~~ (one leak figure,
  § F2), studio headphone — still open; ~~car-speaker low-frequency responses~~ (one five-car study, § F2).
- Phone microphone overload SPL — bracketed, not per model (110–133 dB maker range; one phone + external mic 120–123 dB;
  Android unprocessed digital clip 127 dB derived, § F1); ~~Android unprocessed-audio documentation~~ (closed, § F1);
  Apple measurement-mode documentation — still only secondary (Acoustics Today) plus Apple's general guide.
- New in pass 2: whether a phone browser's request to turn off processing reaches the OS path on iOS/Android; ELM327
  / OBD app poll rates; per-model phone mic low-frequency curves beyond the four phones in § F1; a measured exhaust
  crest factor (the 10 dB peak margin in the protocol is an assumption).

---

## Follow-up 2026-11-23 pass 2

Closing the gaps of the first pass. Same rules: reading and writing only; every item tagged **verified** (read in an
opened source), **maker's claim**, **secondary**, **derived** (arithmetic shown) or **unverified**. New data files:
`validation/loudness/recording_chain.csv`, `recording_distance.csv`, `playback_weighting.csv`, `playback_devices.csv`;
rows appended to `legal_tests.csv` and `measured_levels.csv`. The owner's protocol is now its own page:
`docs/RECORDING_PROTOCOL_2026-11-23.md` (it replaces the § 6 list for use; § 6 stays as the first-pass record).

### F0. Summary for the fabricator (what changed, ranked)

| # | Change | Tag | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Phone choice matters more than any setting.** An iPhone with a measurement-mode app read within about 1 dB to 100 dBA and was flat to 63 Hz; two 2023–24 Android flagships read 15–17 dB low at 100 dBA and 4–45 dB low at 63 Hz. Android's own "unprocessed" rule only holds the drone band (5–100 Hz) to ±20 dB. In the tool's recording card: ask which phone; for Android, show "levels and anything under 100 Hz unreliable without a meter check". | rule change + new check | H | S |
| 2 | **Distance rule for loud cars** (table in the protocol): keep the meter level at the mic under 100 dB (iPhone), 85 dB (Android) or 110 dB (external mic); move back 6 dB per doubling; prove it with a second take at twice the distance. | new feature (protocol) | H | S |
| 3 | **California: the referee runs SAE J1492** (BAR, 2019). The older state procedure, 13 CCR 1036, is the same 20 in / 45° geometry but at a steady ¾ of maximum RPM, and 3,000 RPM at muffler stations for pre-1972 cars without maximum-RPM data. Offer both in the stationary mode: "J1492 (referee)" and "13 CCR 1036 (¾ max RPM)". | rule change | M | S |
| 4 | **Cabin modes are lower with seats in.** A measured minivan: 42.9 Hz first mode empty, 38.6 Hz with seats (−10 %), and seats spoil the box fit. Shift the default cabin flag band down by 10 % for a furnished car. | rule change | M | S |
| 5 | **At about 80 Hz the tailpipe's airborne path dominated cabin boom** in the one published path analysis found (structure-borne paths much smaller). Keeps the tool's "tip-to-cabin speaker test" (§ 4.6) as the right owner measurement. | new data | M | — |
| 6 | **Playback warning by device**: phone micro-speakers resonate near 1 kHz, so almost nothing of a 40–120 Hz drone comes out; a leaky earbud fit loses ~15 dB at 50 Hz; good car systems hold ±6 dB from 40 Hz up. Show "your device cannot play the drone" for phone/laptop; "check earbud seal" for earbuds. | new feature | M | S |
| 7 | **Loudness matching: use ISO 532-1, not LUFS.** BS.1770's weighting is only 6 dB down at 40 Hz (A-weighting 34.5 dB), so it does count bass, but ITU says it is not meant for tonal sounds, and engine orders are tonal. | rule change (confirms first pass) | L | S |
| 8 | **RPM from the sound itself** is good to about 2 % on steady holds (published tracker), weaker on fast revs; OBD at 10 Hz is the reference; a dash tach can be 5 % off. Cars without OBD can rely on the audio and a filmed tach. | new feature | M | M |

### F1. Recording: what phones really do

**Findings.**
- **Android "unprocessed" capture** (Android Compatibility Definition, § 5.11; all MUST for devices that report
  `PROPERTY_SUPPORT_AUDIO_SOURCE_UNPROCESSED`): flat within ±10 dB at 100 Hz–7 kHz; 5–100 Hz within ±20 dB of that; 7–22
  kHz within ±30 dB; a 94 dB SPL, 1 kHz tone gives −36 dBFS (RMS 520 in 16-bit); SNR ≥ 60 dB; THD < 1 % at 90 dB SPL; no
  AGC, high-pass or echo cancelling beyond a level multiplier. Devices without it must return null for the property, and
  the source then "behaves like DEFAULT" (developer reference; added API 24). *verified.*
  - Derived: a sine clips the 16-bit path at 94 + 20·log10(23,170 / 520) = **127 dB SPL RMS**; a sound with crest factor
    CF dB clips at about 130 − CF dB SPL. Nothing in the rule covers levels above 90 dB.
- **iOS measurement mode**: added in iOS 6; turns off AGC and the extra input processing (Faber, *Acoustics Today* 2017,
  an app developer; *secondary*). Apple's own reference page for the mode was not retrievable (allowlist); Apple's guide
  says only that "a mode specifies the digital signal processing (DSP) used for input" and how sample-rate preferences
  work (Apple, *Audio Session Programming Guide*, "Configuring Device Hardware"; *verified*). A developer-forum thread
  confirms other modes add processing the poster wanted to avoid (*forum, not Apple documentation*).
- **What the tool does today (checked).** The in-browser recorder caption (line ≈ 13076) says the browser's echo
  cancelling, noise suppression and gain control are turned off, and that laptop mics roll off the low end; `recGuide()`
  (≈ 13163) asks for locked gain, 3 ft behind / 1.5 ft to the side on the ground, 5 s holds, WAV 48 kHz 24-bit. Whether a
  phone browser's "processing off" request also bypasses the OS processing on iOS or Android: **unverified**.
- **Measured phones** (*verified*):
  - Wu and Chen (Acoustics 2024, Class 1 reference): iPhone 13 Pro (Decibel X) −0.9 dB uncalibrated, +0.1 calibrated at
    100 dBA; NIOSH app at 63 Hz +0.5/+0.7 dB (80/100 dB). Samsung S23 Ultra −17.2 dB and OnePlus 12 −15.3 dB at 100 dBA;
    at 63 Hz the Samsung read −24.8 / −29.6 / −44.5 dB at 60 / 80 / 100 dB. None met Class 2.
  - Celestina, Hrovat, Kardous (Appl. Acoust. 2018), iPhone 6 + MicW i436 external mic + NoiSee: linear within 0.1 dB from
    94 to 117 dB; overload indicated at 120.0 dB (continuous) and 123.1 dB (half-sine); **below 63 Hz out of Class 2
    tolerance even with the external mic** (the phone's input path); "performs well, given an external measurement
    microphone is used".
  - Kardous and Shaw (JASA 2016): with a calibrator, external mics (Dayton iMM-6, 127 dB max; MicW i436, 128 dB max, Class 2
    claimed) read −0.02 ± 0.53 dB from a Type 1 reference at 65–95 dB; built-in mics 1.6 ± 3.8 dB (range −14 to +11). They
    prefer a calibrator over app sensitivity profiles.
  - Roberts, Kardous, Neitzel (JOEH 2016): one app on a built-in mic could not read above 90 dBA.
  - Fosalau et al. (IMEKO 2022): a Galaxy A52's built-in mic limited engine recordings to above about 30 Hz.
- **MEMS microphones (maker's claims).** AOP is the level at 10 % THD; typical 120 dB, up to 133 dB on the maker's range;
  low-frequency roll-off is first order, 6 dB/octave, below its −3 dB point (InvenSense AN-1112). Consumer-device mics were
  110–120 dB AOP until recently; ~130 dB is now advised (Arrow Electronics). The general range 30–130 dB (Faber 2017).
  The **phone-microphone overload point** is therefore bracketed, not known per model.
- **External options by class** (maker's claims): headset-jack electret (iMM-6) 127 dB; Class-2-claimed headset mic (i436)
  128 dB; USB measurement mic (miniDSP UMIK-1) 133 dB at 1 % THD, 20 Hz–20 kHz ±1 dB with its calibration file, 24-bit
  48 kHz; a Class 1 meter with a ½-inch mic is the reference used in every study above (its own max SPL not checked).
  NIOSH's app meets Type 2 only with a calibrated external mic, iOS only (CDC page; *verified*).
- **Calibrators.** 94 dB = 1 Pa, 114 dB = 10 Pa (derived, 20·log10(p / 20 µPa)). Example Class 2 calibrator: 94/114 dB at
  1 kHz ±0.5 dB, fits 1 in and ½ in (Testo; *maker's claim*). Built-in phone mics do not fit a coupler, so the comparison
  method (borrowed meter + pink noise, first pass § 6) is the route for them.
- **Wind.** Commercial foam windscreens cut wind-induced noise by 15–25 dB, with 0.1–0.6 dB insertion loss; at 14 m/s (31
  mph) the wind noise peaks in the 16 Hz band — right in the drone range (Hosier and Donavan, NBS 1979; *verified*). A 60 mm
  foam loses under 2.5 dB at 20 kHz (DPA; *maker's claim*). Keep the < 5 m/s (11 mph) rule.
- **Reflections.** 13 CCR 1036: no reflecting surface within 10 ft (3 m) of any part of the vehicle; R51: 3 m (first pass).
- **RPM.** OBD-II at 10 samples/s was the reference in an audio-RPM study, with the authors putting OBD under 2 % and a
  dash tachometer about 5 % (Fosalau et al.). An audio order tracker on 4/6/8-cylinder engines (dyno, engine-bay,
  exhaust and cabin mics, 48 kHz) reached 2.4 % mean error and 93–97 % of frames within 2 %, falling to 0.67 within 5 % on
  revs faster than 1,500 RPM/s and weaker below 1,250 RPM (Doerfler and Rossmy, SonoDyno, arXiv 2611.06262). Derived: the
  R51 ramp (idle to 3,750 in 10–15 s) is 200–300 RPM/s, well inside the good range. ELM327 poll rates: not found.
- **Distance worked example** (derived, `recording_distance.csv`): r = 0.5 m · 10^((L₀.₅ − T)/20). For 125 dB at 0.5 m
  and a 110 dB ceiling (external mic with ~10 dB peak margin, an assumption): 2.8 m (9 ft); for a built-in iPhone (100 dB
  ceiling, the highest verified level): 8.9 m (29 ft). A compact source's pressure falls as 1/r at any distance, so the
  rule holds close in; ground reflection (up to +6 dB) and the car body make it approximate.

**Proposed change.** In the Sound tab's recording card: (1) a phone question (iPhone / Android / external mic) that sets
the level ceiling and the low-frequency trust flag; (2) a two-distance clipping check that reads both WAVs and reports
the drop; (3) a calibration-offset field; (4) an RPM source choice (OBD log, filmed tach, from the audio) with the audio
tracker used to check the log; (5) link the one-page protocol. **Validate:** a known-clean recording at 2× distance drops
6 ± 2 dB; an Android take of a pink-noise speaker against a meter shows its 63 Hz offset.

### F2. Playback

- **Phone and tablet speakers.** One reference micro-speaker module has its fundamental resonance near 1 kHz (Jiang et
  al., Appl. Sci. 2023; *verified*); below resonance a closed micro-speaker falls at about 12 dB/octave (textbook, *not
  verified here*), so a 60 Hz drone would be roughly 50 dB down from a 1 kHz tone (derived, 4 octaves × 12 dB; rough).
  A published per-phone cut-off table: **not found** (GSMArena's test publishes curves without a cut-off figure).
- **Laptops**: first pass (best two roll off from ~100 Hz).
- **Earbuds.** A leak about 0.5 mm across and 2.5 mm long cuts 50 Hz by about 15 dB; a sealed insert reaches 20 Hz and
  below (AES e-library 18445 abstract; *verified*, title and authors not shown on the page read).
- **Car systems.** At the driver's position the better of five measured cars held about ±6 dB from 40 Hz to 16 kHz; one
  car's loudness control added up to 8 dB at low frequency (Cross, Proc. IOA 1997; *verified*). A closed cabin adds gain
  "in the first three octaves" (Rieder, SAE 950181 abstract; no figure).
- **Studio headphones / measurement databases** (e.g. published headphone curves): not opened this pass (Rtings pages
  return no body text to the fetcher).
- **BS.1770 against ISO 532-1.** Computed from BS.1770-5's 48 kHz coefficients (derived, `playback_weighting.csv`):
  K-weighting is −14.0 dB at 20 Hz, −6.3 at 40, −3.4 at 63, −1.8 at 100, +3.3 dB above 4 kHz, against A-weighting's −50.4 /
  −34.5 / −26.2 / −19.1 dB. So LUFS does count bass, unlike dBA. But ITU validated it on 336 broadcast items (r = 0.977)
  and states it is not generally suitable for pure tones (*verified*); engine orders are tonal and sit where loudness
  depends on level (equal-loudness contours), which a fixed filter cannot follow. Keep ISO 532-1 for A/B; show LUFS only
  as a broadcast-style figure.
- **What the tool does today (checked by grep).** No headphone or speaker warning text found ("headphone": 0 matches);
  one "LUFS" mention.
- **Proposed change.** A device picker on the playback card (phone speaker / laptop / earbuds / headphones / car / studio
  monitors) with fixed warnings: phone and laptop "cannot play below ~100–300 Hz: the drone and burble are missing";
  earbuds "push them in for a seal: a small leak loses ~15 dB at 50 Hz"; car "the car's own cabin adds bass; turn off
  loudness/bass boost". **Validate:** a user test with the 40–120 Hz band muted should be judged "same" on phone speakers
  and "different" on sealed headphones.

### F3. Stationary and track tests

#### F3.1 California
- **Referee method: SAE J1492** — BAR's own update (B. Clark, H. O'Connor, 17 Jan 2019): exhaust noise testing at referee
  centres is done in compliance with SAE J1492; AB 1824 allows fines for 27150(a)/27151(a) violations; BAR does not enforce
  AB 1824 (*verified*). SEMA's 2019 news item agrees (J1492, "formerly J1169"), adds the $108 fee and that BAR does not
  test motorcycles (*secondary*).
- **Statute**: VC 27151(b) — 95 dbA or less "when tested in accordance with the most current SAE International standard",
  vehicles under 6,000 lb GVWR other than motorcycles, non-original exhaust included (Justia copy of the 2024 code, amended
  Stats. 2022 ch. 295; *verified*; leginfo itself still not on the allowlist).
- **13 CCR 1036** (the state's own stationary procedure, read on Cornell LII; *verified*): 20 ± 1 in (508 ± 24 mm) from
  the nearest edge of the outlet; 45 ± 10° from the outlet axis, outboard for outlets within 45° of the car's axis, else on
  the rear side; outlet-centre height, not below 8 in (0.2 m); neutral, normal temperature, steady ¾ of maximum RPM
  (exhaust-system maker certification) or **3,000 RPM at licensed muffler stations for pre-1972 cars with no maximum-RPM
  data**; outlets under 12 in (0.3 m) apart: measure the one nearest the side or rear; no reflector within 10 ft (3 m);
  95 dB(A); cars built after 1967 may exceed it if no louder than original equipment and the car meets VC 27205.
- **CHP driving tests** (13 CCR 1041/1046, effective 1 Jan 2023): light vehicles by SAE J1470 (Aug 2018) or J2805 (May
  2020); motorcycles by 40 CFR 205 or SAE J331a; these are moving tests for the VC 27200+ limits, not the 95 dBA test
  (CHP adopted text; *verified*).
- **Tool today (checked):** caption at line 15910 still says "SAE J1169". **Change:** "SAE J1492 (BAR referee)"; add the
  13 CCR 1036 option at ¾ maximum RPM and the 3,000 RPM pre-1972 case.

#### F3.2 Federal motorcycle test (40 CFR 205 App. I-1; GPO 2012 CFR; *verified*)
Microphone 15 m (49.2 ft) from the target point, 1.2 m (3.9 ft) high; approach in 2nd gear at 50 % of maximum rated RPM
(or closing RPM − 10 %), full throttle from the acceleration point to closing RPM at the end point 7.5 m (24.6 ft) past
the microphone; closing RPM 95 % of maximum (≤ 175 cc), 109 − 0.08 × cc percent (176–675 cc), 55 % (≥ 676 cc); A-weighted,
fast; at least four readings on a side within 2 dB, mean of the four, louder side reported; ambient ≥ 10 dB below; wind
< 20 km/h (12.4 mph); no reflectors within 30 m (98 ft). App. I-2 (mopeds) allows 7.5 m with −6 dB. No stationary
procedure in Appendix I.

#### F3.3 US tracks
- Laguna Seca: 36 "unlimited" days a year; other days limited to 105, 103, 92 or 90 dB; monitored from a hut after Turn 5;
  not measured on unlimited days for at least 25 years (Road & Track, 2024; *secondary, press*). Distance and weighting:
  **not found** on any page read. An enthusiast article places the monitor between Turns 5 and 6 (*no source given*).
- Sonoma and Laguna open-track events: 103 dB on SpeedSF pages (*organiser's claim*, method not stated).
- **Change:** list these as "event limit, method not published; ask the organiser"; do not convert them to a 0.5 m figure.

#### F3.4 ISO 5130 and directivity
- ISO 5130 itself: still paid; R51 Annex 3 (first pass) remains the free carrier of the geometry. Australia's NTC national
  stationary procedure was found but not retrieved (robots error).
- **Measured 45° vs 90° tailpipe directivity: not found.** The only related numbers: a lab orifice rig radiated 8–15 dB(A)
  more to the front than the rear (first pass); for tyres, 45°–90° differ by only 2 dB (Sandberg and Ejsmont as cited by
  Braun et al.; *secondary*).

### F4. Cabin

- **Measured minivan** (Sanderson and Onsay, SAE 2007-01-2167; *verified*): seats out 42.9 Hz (first longitudinal),
  85.8, 101.4 (vertical), 103.0, 126.9, 138.5, 144.3, 159.5 Hz; a rectangular box was within 1.5–6.4 % (42.9 vs 44.2 Hz).
  Seats in: 38.6, 40.7, 49.4, 74.9, 94.2 Hz …, damping 4–8 % (mainly seats), and "rather poor" agreement with the box.
  Derived: seats lowered f1 by 10 % (38.6 / 42.9).
- **Hatchback** (Liao et al., Materials 2022; *verified*): simulated first modes 50.0 Hz (longitudinal) and 94.6 Hz
  (lateral); measured road boom at 35 Hz from the tailgate panel, 50.4 dB(A) at the driver's ear at 30 km/h — about
  88 dB unweighted (derived: A-weighting at 35 Hz is −37.3 dB). Another case of boom below the first cavity mode.
- **Paths**: Genuit and Bray (SAE 2001-01-1474; *verified*): for an annoying ~80 Hz component "the airborne noise
  transfer paths are much more significant" than structure-borne; the exhaust beat the engine; the left tailpipe was the
  main source; −10 dB on that path would probably remove it. One car, no percentages. Hanger-path shares: still **not
  found** (a TPA thesis and an SAE exhaust-target paper could not be opened).
- **OEM boom targets**: still **not found**. An NVH blog gives 56 dB(A) at 150 Hz / 2,200 RPM before a bracket fix
  (−3 dB after) but cites nothing; not used.
- **Proposed change.** Default cabin band: box f1 × 0.90 for a furnished cabin (one minivan; ±10 % assumed around it), in
  addition to the ±15 % box error; keep the "boom can sit below f1" note (Metro 49 Hz, EV SUV 28 Hz, hatch 35 Hz).
  Update `cabin_mode_default.csv` only after a second measured furnished cabin agrees (not changed now).

### F5. Sources opened in pass 2
1. Android CDD 5.11 Capture for Unprocessed (android-9.0.0_r9). https://android.googlesource.com/platform/compatibility/cdd/+/refs/tags/android-9.0.0_r9/5_multimedia/5_11_unprocessed-audio.md
2. Android developer reference, MediaRecorder.AudioSource. https://developer.android.com/reference/android/media/MediaRecorder.AudioSource
3. Apple, Audio Session Programming Guide: Categories and Modes; Configuring Device Hardware. https://developer.apple.com/library/ios/documentation/Audio/Conceptual/AudioSessionProgrammingGuide/AudioSessionCategoriesandModes/AudioSessionCategoriesandModes.html ; https://developer.apple.com/library/content/documentation/Audio/Conceptual/AudioSessionProgrammingGuide/OptimizingForDeviceHardware/OptimizingForDeviceHardware.html
4. Apple Developer Forums thread 695892 (measurement mode). https://developer.apple.com/forums/thread/695892
5. B. M. Faber, Acoustical measurements with smartphones: possibilities and limitations, Acoustics Today 13(2), 2017. https://acousticstoday.org/wp-content/uploads/2017/06/2-faber.pdf
6. C. A. Kardous, P. B. Shaw, smartphone apps with external microphones, a follow-up study, JASA 2016 (NIOSH copies). https://stacks.cdc.gov/view/cdc/203482/cdc_203482_DS1.pdf ; https://stacks.cdc.gov/view/cdc/43156/cdc_43156_DS1.pdf
7. B. Roberts, C. Kardous, R. Neitzel, Improving the accuracy of smart devices to measure noise exposure, JOEH 13(11), 2016. https://pmc.ncbi.nlm.nih.gov/articles/PMC5017896
8. M. Celestina, J. Hrovat, C. A. Kardous, compliance with SLM standards, Appl. Acoust. 139, 2018. https://stacks.cdc.gov/view/cdc/211440/cdc_211440_DS1.pdf
9. M. Celestina, C. A. Kardous, A. Trost, directional response, Appl. Acoust. 171, 2021. https://stacks.cdc.gov/view/cdc/224802/cdc_224802_DS1.pdf
10. C. Wu, K. Chen, Investigation of the viability of mobile smartphones as sound level meters, Acoustics 2024 p56. https://www.acoustics.asn.au/conference_proceedings/AAS2024/papers/p56.pdf
11. InvenSense AN-1112, Microphone specifications explained. https://www.mouser.lt/pdfDocs/AN-1112-v11-3.pdf
12. Arrow Electronics, Why you need high performance, ultra-high SNR MEMS microphones. https://www.arrow.com/en/research-and-events/articles/why-you-need-high-performance-ultra-high-snr-mems-microphones
13. JUCE forum, SPL range for mobile phone microphones (no sourced figure; not used). https://forum.juce.com/t/recording-spl-operating-range-for-mobile-phone-microphones/28283
14. miniDSP UMIK-1 datasheet. https://cdn.shopify.com/s/files/1/0809/2387/files/miniDSP-Umik-1-datasheet.pdf
15. CDC NIOSH, Sound Level Meter app. https://www.cdc.gov/niosh/noise/about/app.html
16. Testo 0554 0452 sound calibrator. https://www.testo.com/en-NZ/p/0554-0452
17. R. N. Hosier, P. R. Donavan, Microphone windscreen performance, NBSIR 79-1599, 1979. https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nbsir79-1599.pdf
18. DPA Mic University, wind, rain and virus protection. https://www.dpamicrophones.com/mic-university/the-audio-consequences-of-using-wind-rain-and-virus-protection-on-microphones
19. C. Fosalau, G. Maties, C. Zet, engine speed from audio, IMEKO TC4 2022 paper 16. https://www.imeko.org/publications/tc4-2022/IMEKO-TC4-2022-16.pdf
20. R. Doerfler, B. Rossmy, SonoDyno, arXiv 2611.06262. https://arxiv.org/pdf/2611.06262
21. ELM327 quick summary (Elm Electronics) — no timing figures. https://cdn.sparkfun.com/assets/learn_tutorials/8/3/datasheet.pdf ; Wikipedia, ELM327 https://en.wikipedia.org/wiki/ELM327 ; python-OBD command tables https://python-obd.readthedocs.io/en/latest/Command%20Tables/
22. Z.-X. Jiang et al., microspeaker mid-high peak, Appl. Sci. 13(2) 1018, 2023. https://www.mdpi.com/2076-3417/13/2/1018/htm
23. AES E-Library elib 18445 (insert-earphone leakage). https://www.aes.org/e-lib/browse.cfm?elib=18445
24. GSMArena lab tests (loudspeaker method). https://m.gsmarena.com/gsmarena_lab_tests-review-751p7.php
25. R. C. Cross, driver-position response of car audio, Proc. IOA 19(6), 1997. https://www.ioa.org.uk/system/files/proceedings/rc_cross_driver_position_and_frequency_response_information_for_a_range_of_car_and_audio_equipment_combin.pdf
26. R. W. Rieder, SAE 950181 (abstract). https://saemobilus.sae.org/papers/low-frequency-design-considerations-automotive-audio-systems-950181
27. ITU-R BS.1770-5 (11/2023). https://www.itu.int/dms_pubrec/itu-r/rec/bs/R-REC-BS.1770-5-202311-I!!PDF-E.pdf
28. Justia, California Vehicle Code 27151 (2024). https://law.justia.com/codes/california/code-veh/division-12/chapter-5/article-2/section-27151
29. Cornell LII, 13 CCR 1036. https://law.cornell.edu/regulations/california/13-CCR-1036
30. CHP, adopted text 13 CCR 1041/1046. https://www.chp.ca.gov/AdministrativeServicesDivisionSite/Documents/CHP-R-2019-06211%20Adopted%20Text.pdf
31. BAR, Legislation/Regulations Update, 17 Jan 2019. https://bar.ca.gov/pdf/legislation-and-regulations-update-1.17.19.pdf
32. SEMA News, California's new exhaust noise law, May 2019. https://www.sema.org/news-media/enews/2019/05/new-information-truth-regarding-californias-new-exhaust-noise-law
33. 40 CFR 205 App. I (GPO, 2012). https://www.gpo.gov/fdsys/pkg/CFR-2012-title40-vol26/pdf/CFR-2012-title40-vol26-sec205-174-appI.pdf
34. L. Ulrich, Road & Track via Yahoo Autos, Laguna Seca noise feud, 2024. https://autos.yahoo.com/inside-legal-feud-over-noise-180600948.html
35. Rennlist, "Laguna pipe" article (no sources given). https://rennlist.com/articles/laguna-pipe-lives-on-as-premier-workaround-to-laguna-secas-db-restrictions
36. SpeedSF event pages (Laguna 103 dB; Sonoma 103 dB). https://speedsf.motorsportreg.com/index.cfm/event/event.requirements/uidEvent/E77A3D36-C7E8-630A-17C888A748FC7D32 ; https://speedsf.motorsportreg.com/events/11-19-sonoma-raceway-speedsf-com-832223
37. M. A. Sanderson, T. Onsay, SAE 2007-01-2167. https://cdn.mediavalet.com/usva/roush/--HHbNQdD0uJED_AFqazIA/-ZCJLpegHEuv-aov-CXbbw/Original/CAEInteriorCavityModelVal.pdf
38. Y. Liao et al., Materials 15(9) 3261, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC9099554/
39. K. Genuit, W. R. Bray, Prediction of sound and vibration in a virtual automobile, Sound and Vibration, July 2002. http://www.sandv.com/downloads/0207genu.pdf
40. aiecoev blog, HEV booming (uncited; not used). https://aiecoev.com/2025/11/18/diagnosis-and-optimization-of-acceleration-booming-noise-in-hybrid-electric-vehicles/

Opened but empty or refused in pass 2: Apple measurement-mode reference page (allowlist); Celestina 2018 Semantic Scholar
page; UNCO impact-noise capstone; NTC Australia stationary procedure (robots); Wiley EV road-noise paper; ScienceDirect
booming paper (download error); MDPI booming CNN paper (allowlist); SAE 2016-01-1826 page (empty); TUM OTPA thesis (bot
wall); KTH/DiVA TPA thesis (robots); Rtings speaker test page (no body text).

---

## Follow-up 2026-11-24 pass 2 — cabin drone prediction

Goal: say where and how badly an exhaust will drone in a given car, and which cure works, from a tape measure and a
phone. Same rules: reading and writing only; tags **verified** (read in an opened source), **maker's claim**,
**secondary**, **derived** (arithmetic shown), **unverified**; forum posts are kept only as field checks and marked so.
New data (README in `validation/loudness/`): `cabin_modes.csv`, `cabin_boom_band.csv`, `cruise_firing_frequency.csv`,
`drone_cures_measured.csv`, `panel_transmission.csv`. Tool state checked on branch windows-app (commit 253c951).

### P0. Summary for the fabricator — what to build, ranked

What the tool does today (checked): the drone check compares the firing-order tones with the **pipe's own
resonances** within ±10 % of one cruise RPM (Sound tab default 2,200; Quick tab 2,200 for cars, `quickCruise`); it
does **not** model the cabin (its own caption: "The cabin is not modelled"). Side branches and Helmholtz cans are tuned
with the gas in the branch at **43.3 °C (110 °F)** (`QUICK_TBRANCH`, Mufflers tab `m-tres`), the main pipe at
343 °C (650 °F). The recording analysis already finds "drone candidates" (a narrow line under 200 Hz standing 15 dB
over the median within 20 Hz, at each steady hold).

| # | Change | Tag | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Gearing → cruise RPM.** Ask top-gear ratio, axle ratio and tyre diameter (or "RPM at 70 mph"); compute RPM at 55–80 mph (locked converter: RPM = mph × axle × gear × 336.13 / tyre in) and the firing tones there; for AFM/DOD/MDS/VCM engines also the deactivated tone (V8 in V4 mode = RPM/30, i.e. half). Replace the fixed 2,200 RPM. | new feature | H: the drone RPM is exact arithmetic; today it is a guess | S |
| 2 | **Cabin boom band from body style + one tape measurement** (dash to rear seat back / tailgate / back wall): f1 = c/(2L) × 0.90 for a furnished cabin, band ±15 %; plus a low "pumping" band 25–50 Hz for hatch, wagon, SUV, minivan and V4-mode trucks; plus a trunk-coupled mode down to about 0.6 × f1 for sedans. Flag any strong order or pipe resonance inside a band at a cruise RPM. Lookup in `cabin_boom_band.csv`. | new check + new data | H: puts the drone screen on the car, not just on the pipe | S |
| 3 | **Side-branch length at three temperatures and "cut long, trim back".** Measured branch gas runs from ~30 °C at a narrow dead end to ~95 °C effective (on a 507 °C line), 60–121 °C in a car's tuned can, and 160–450 °C in a full-size branch on a heavy diesel under load. Show the J-pipe length at 20, 43 and 95 °C (68, 110, 203 °F): for a 120 Hz drone, 28.2 / 29.3 / 31.6 in (715 / 743 / 801 mm) before end correction; tell the builder to cut at the longest and trim in ½ in (13 mm) steps, re-measuring. | rule change | H: a branch tuned 8 % off can miss its notch | S |
| 4 | **Show the notch width in Hz and RPM**, and warn that a single fixed branch raises the level just outside it. Ideal branch, TL ≥ 10 dB: ±10.5 % for a branch the size of the pipe, ±6 % for 2¼ in on 3 in, ±2.7 % for 1½ in on 3 in. Default the J-pipe to the main pipe's size. | new check | M–H | S |
| 5 | **Phone drone test** (protocol § P6): steady holds in top gear every 100–150 RPM across cruise, phone at the head rest; the tool reads the drone line's Hz and RPM, checks the order (60·f/RPM), reports dB(C) − dB(A) per hold and the hold where dB(C) jumps ≥ 6 dB over its neighbours, and fills the Mufflers tab target. | new feature + needs an owner measurement | H: sizes the cure on the real drone | M |
| 6 | **Path note.** The two open path studies found the tailpipe's airborne sound dominant at drone frequencies (one car at ~80 Hz; a V8 SUV in skip-fire); hangers/mounts mattered for idle shake and on trucks (soft muffler isolators: −3.0 to −4.7 dB(A) in a cab). Keep the existing hanger transmissibility check; say "airborne usually dominates at cruise drone: fix the sound in the pipe first". | new data | M | S |
| 7 | **Cylinder-deactivation flag.** A V8 in V4 mode at 1,100–1,400 RPM fires at 37–47 Hz (derived) — GM's own bulletin for 2014–17 trucks and SUVs lists drone and "body pressure booming" there and moved the exhaust valve ahead of the muffler. Flag "V4 mode lands in the truck/SUV cabin band" for those engines. | new check | M | S |
| 8 | **No cabin dB number** still: no generic tailpipe-to-ear transfer by body style or outlet position exists in open sources (third search pass). Keep the owner's 10-minute speaker test (§ 4.6). Mass law gives steel and glass only 0–20 dB below 250 Hz, and a 1 % opening caps any wall at 20 dB: low drone gets in. | rule (confirms) | — | — |

### P1. Cabin acoustic modes by body style (`cabin_modes.csv`, `cabin_boom_band.csv`)

**Measured and computed first modes** (*verified* in each source):

| Vehicle (body) | Condition | First longitudinal | Other modes / notes | Source |
|---|---|---|---|---|
| Rover Metro (small hatch) | bare body | 72.6 Hz (L_eff 2.37 m / 93 in) | 136.4 lateral, 141.8, 176.9 vertical; damping 1.4–4.4 %; body bending boom at 49 Hz | Whear 1994 (first pass) |
| Minivan | seats out / in | 42.9 / 38.6 Hz | box 44.2 Hz (3 %); seats −10 %, damping 4–8 % | Sanderson & Onsay 2007 (pass 2 F4) |
| Fully trimmed car with trunk | trimmed | **51.06 Hz, ζ 13.8 %** | 81.4 (long. + trunk), 97.2 lateral, 137.8, 148.7 vertical, 195.1 Hz; ζ 6–15 % | Accardo et al., ISMA 2016 |
| Simplified sedan + trunk via seat aperture | rigid model | 40.4–40.9 Hz | 89–92, 122.5, 132, 162 Hz; a 2.2 m cabin alone would be 78 Hz (derived), so the coupled trunk about halves f1 (geometry labels unclear: *interpretation uncertain*) | Oktav 2017 |
| Range Rover (2000) | FE, seats excluded | 57.3 Hz | 103.1 Hz; 13 coupled resonances 50–60 Hz | WCE 2007 |
| Mid-size SUV | measured | ~45 Hz | box 3.8 × 1.5 × 1.2 m gives 45.13 Hz; roof ~40, tailgate ~30 Hz | US 7305094 |
| Honda wagons / minivans | measured | 43 Hz (class range 40–50) | I4 order 2 at 1,300 RPM boomed at 43 Hz | Kondo et al., Honda R&D TR 2007 |
| Hatchback | FE + road | 50.0 Hz (lateral 94.6) | road boom 35 Hz from the tailgate | Liao et al. 2022 (pass 2) |
| Unnamed car on a dyno | measured | ~36 Hz global "pumping" | opening all windows dropped it: cabin air stiffness forms the mode | KFB, Forum Acusticum 2023 |
| Compact tractor cab (small-cab analogue) | FE | 107.8 Hz | 120.8, 170.7 Hz; its boom was structural at 41 Hz | Cao & Dai 2005 |
| City bus, 11.8 m (465 in) | FE / box / FRF | 14.47 / 14.41 / 14.7 Hz | c/2L within 2 % for a long box | Chalmers thesis |

**What the numbers say.**
- c/(2L) is right to a few per cent for an empty box-like interior (bus 2 %, minivan 3 %, Metro 1 %). Seats pull f1 down
  about 10 % (one minivan) and add damping; a trimmed car's modes have ζ ≈ 6–15 % (Accardo), i.e. Q = 1/(2ζ) ≈ 3.5–8 and
  a half-power width of about ±ζ·f, **±6 to ±14 %** (derived). The ±15 % band of the first pass is therefore supported
  by measured damping, not just assumed.
- Three mechanisms put boom **below** f1: (a) a coupled trunk (Oktav; Accardo's 81 Hz long.+trunk mode); (b) a soft
  tailgate or roof acting as a pressure-release wall or a "pumping" panel with the cabin air as the spring — 25–50 Hz in
  every hatch/wagon/SUV/minivan source found (Kim 25–37, Liao 35, US 7305094 30 and 45, Honda 40–50, KFB 36, Metro 49);
  (c) the body's own bending. The tool cannot predict (b) or (c); it can flag the band.
- No measured **coupe, classic muscle-era coupe, pickup cab (any) or convertible** cabin mode was found. Small cabs go
  above 100 Hz (tractor cab 108 Hz); the box formula is the only estimate for pickups. Top down there is no closed
  cavity (handled as free field, RESEARCH_TAILPIPE_TO_EAR § 4).

**Lookup for the tool** (derived, `cabin_boom_band.csv`; lengths are assumptions until measured; c = 343 m/s):

| Body (assumed L) | Box f1 | Furnished f1 (× 0.9) | Boom band (±15 %) | 2nd long. | V8 order 4 hits band at | V8 V4-mode / I4 order 2 |
|---|---|---|---|---|---|---|
| coupe 1.9–2.3 m (75–91 in) | 75–90 Hz | 67–81 | 57–93 | 134–163 | 860–1,400 RPM | 1,710–2,800 |
| classic coupe 2.0–2.4 m (79–94 in) | 72–86 | 64–77 | 55–89 | 129–154 | 820–1,330 | 1,640–2,660 |
| sedan 2.2–2.6 m (87–102 in) + trunk mode ≈ 0.6 f1 | 66–78 | 59–70 | 51–81 (and ≈ 35–47) | 119–140 | 760–1,210 | 1,510–2,420 |
| hatch/wagon 2.4–3.0 m (94–118 in) + 25–50 Hz pumping | 57–72 | 51–64 | 44–74 | 103–129 | 660–1,110 | 1,310–2,220 |
| 2-row SUV 2.6–3.2 m (102–126 in) + pumping | 54–66 | 48–59 | 41–68 | 97–119 | 620–1,020 | 1,230–2,050 |
| 3-row SUV/minivan 3.2–3.9 m (126–154 in) + pumping | 44–54 | 40–48 | 34–56 | 79–97 | 500–830 | 1,010–1,660 |
| regular cab 1.2–1.5 m (47–59 in) | 114–143 | 103–129 | 88–148 | 206–257 | 1,310–2,220 | 2,620–4,440 |
| extended cab 1.6–1.9 m (63–75 in) | 90–107 | 81–97 | 69–111 | 163–193 | 1,040–1,660 | 2,070–3,330 |
| crew cab 2.0–2.4 m (79–94 in) | 72–86 | 64–77 | 55–89 | 129–154 | 820–1,330 | 1,640–2,660 |

Check against the measured rows: minivan seated 38.6 Hz, mid SUV 45 Hz, Honda wagons 43 Hz and the trimmed car's 51 Hz
all fall inside their bands (derived). **Validate:** with a measured interior length, the owner's speaker test (§ 4.6)
should show its first peak inside the furnished band; log the misses.

### P2. The airborne path from tailpipe to ear (`panel_transmission.csv`)

- **No measured tailpipe-to-ear transfer by body style or outlet position** (rear centre, corner, side exit, under the
  bed, turned down) was found in open sources, again. OEMs measure it per car with tailpipe simulators (pass 1) — data
  stay in-house. Windows down: one measured car's 36–40 Hz pumping mode collapsed with all windows open (KFB 2023), so
  an open window changes the cabin's response, not just its leakage; a dB figure for windows up against down: **not found**.
- **Why low frequencies get in** (derived from the mass law, field incidence, 1/3-octave: TL = 20 log10(m f) − 47.5; UKY
  enclosure webinar): 0.8 mm (0.031 in) steel, 6.3 kg/m² (1.29 lb/ft²): −1.6 dB at 31.5 Hz (formula invalid: no
  isolation), 4.4 dB at 63 Hz, 10.4 dB at 125 Hz, 16.4 dB at 250 Hz. 4 mm (0.16 in) glass: 2.5 / 8.5 / 14.4 / 20.5 dB;
  5 mm laminated screen: 4.4 / 10.4 / 16.4 / 22.4 dB. Real panels are worse at their resonances, which sit right in the
  drone band: windscreens 33–55 Hz, roofs 40–81 Hz, tailgates 30–37 Hz, side glass 132–186 Hz (Honda 2007; US 7305094;
  KFB 2023; all *verified*). SAE 2007-01-2201 (abstract) notes the mass law is weakest at low frequency.
- **Leaks**: an opening that is 1 % of the enclosing surface caps any wall at 20 dB, 0.1 % at 30 dB (UKY; *verified*
  for 1–10 %, rest derived). A front window down 4 in (100 mm) in an assumed 12 m² (129 ft²) cabin caps it near 22 dB;
  one window fully down near 15 dB (derived, surface area assumed).
- **Openings next to the tips**: body pressure-relief valves and air extractors sit behind the rear fascia (Kia and GM
  bulletins). GM fixed a "flutter or boom from the rear" above 40 km/h (25 mph) on 2018–19 Equinox/Terrain by putting an
  acoustic insulator in the PRV chamber and new valves (*verified*). Their share of exhaust drone: **not measured** in any
  source found.
- **What the tool should do:** keep "no cabin dB without the owner's transfer test"; add one line to the drone card: "body
  panels block little below 250 Hz (0–20 dB); drone is decided by the tone's level at the tip and the cabin's modes".
  Outlet position: say "no measured data; a tip near the PRV vents or under a hatch is the worst case on paper"
  (*unverified*, physics only).

### P3. Structure-borne path (enough to warn)

- Shares: Genuit & Bray (pass 2): airborne "much more significant" at ~80 Hz, left tip dominant. Tula DSF on a V8 Yukon
  (SAE 2014-01-1675; *verified*): interior noise dominated by exhaust orifice noise rather than structure-borne
  (subjective rating); the exhaust valve cut low-frequency content; unequal Y-pipe legs (~1 m / 39 in difference) made
  side bands. No percentage split was found in any open source; one diesel-car abstract (SAE 2019-26-0171) blames an
  exhaust hanger and one engine mount for cabin booming, no dB in the abstract.
- Isolation: soft muffler-to-cab bushings (~800 lb/in, ≈ 140 N/mm derived) on class-8 trucks, putting muffler modes at
  15–25 Hz under a 30–105 Hz firing band, cut cab noise **3.0–4.7 dB(A)** (US 5570861; *verified*, patent). An exhaust
  hanger study (Atlantis Press) used 30–300 N/mm hanger rates, 22 modes below 200 Hz, idle 22–28 Hz; no cabin dB.
- Polyurethane or solid hangers: **no measured interior change found**. Physics (pass 1 § 4.3): transmissibility
  1/|1 − r²|; a stiff poly hanger raises f_n, so at idle (22–28 Hz) r may fall below √2 and the hanger amplifies. Keep
  the tool's existing rule ("soft hangers keep shake out of the cabin") and add: "stiff poly/solid hangers: check the
  hanger mode is below 1/3 of the idle firing frequency".
- **What the tool should do:** treat cruise drone as airborne first; show the hanger check for idle and for
  pipe bending modes near the cruise firing frequency (the pipe-vibration lines it already draws).

### P4. Firing frequency at cruise (`cruise_firing_frequency.csv`)

Formula (derived): RPM = mph × axle × top gear × 336.13 / tyre diameter (in) (= km/h × axle × gear × 5305 / tyre mm),
converter locked; f_fire = RPM × N_cyl / 120 for a four-stroke; V8 in V4 mode RPM/30; V6 in three-cylinder mode RPM/40
(Honda: VCM "shifts the fundamental from order 3 to order 1.5", Ishiguro et al., Honda R&D TR 2010; *verified*).
Unlocked converters add slip (not modelled; ask "RPM at 70 mph" instead when known).
Top gears (*verified* in the sources named): TH350/TH400 1.00; 200-4R 0.67; 700R4/4L60E 0.70; 4L80E 0.75; 6L80/6L90
0.67; 8L80/8L90 0.65; 10L80 0.64 (Holley; 8L90 also Chevrolet Performance); T5 0.63; TKX 0.68/0.72/0.81; T56 Magnum
0.63 or 0.50 (Malwood); TR6060 0.50 (2016+ Camaro SS, Challenger, 2008–13 Corvette), 0.57 (2010–15 Camaro SS), 0.63
(ZL1, CTS-V, Hellcat) (HandWiki). Muncie M20/21/22 direct 1.00 top: *unverified* (assumed). Axle sets 3.08–4.10
(GearVendors lists by transmission).

Worked examples (derived):
- 700R4/4L60E, 3.42, 28 in (711 mm) tyre, 70 mph (113 km/h): 2,010 RPM → V8 order 4 = 134 Hz (on a coupe's second
  longitudinal mode, 134–163 Hz), order 2 = 67 Hz (inside a coupe's first-mode band, 57–93 Hz).
- 6L80, 3.42, 31 in (787 mm), 65 mph: 1,615 RPM → V8 108 Hz; in V4 mode 54 Hz — the lower edge of a crew cab's band
  and inside an SUV's.
- T56 0.50, 3.42, 26 in (660 mm), 70 mph: 1,550 RPM → 103 Hz, between a coupe's first and second modes.
- GM PIT5404D (2017; *verified*): drone and "body pressure booming" in V4 mode at 1,100–1,400 RPM on 2014–17 4.3/5.3/6.2
  trucks and SUVs → 37–47 Hz (derived); fix: an exhaust with the passive valve moved ahead of the muffler; check ANC.
  Audi 4.0 TFSI (pass 1) needed active mounts and ANC in V4 mode. Tula's skip-fire Yukon: a fire-skip-skip pattern at
  1,500 RPM puts the fundamental at 33.3 Hz; a 46 Hz boom was removed by avoiding that pattern.
- **What the tool should do:** item 1 of P0; flag "order k at RPM x = f Hz inside the [body] band" and, for deactivation
  engines, the half-order in the 1,000–1,800 RPM band.

### P5. Cures with measured results (`drone_cures_measured.csv`)

**Side branches and cans — the numbers that exist.**
- **In-car, with temperatures** (US 9587535, *verified* patent text): a switchable Helmholtz can 12 in × 6 in dia (305 ×
  152 mm, ≈ 5.6 L derived) on a V8 with a 100 Hz drone at ~1,500 RPM; at the **driver's head rest** the 100 Hz line fell
  from 106.6 to 95.2 dB at 55 mph, 115 to 105.4 at 60, 109.2 to 102.5 at 65, 109 to 106 at 50 mph (the text also states
  ~6 / 18 / 10 dB; the two sets disagree). Thermocouples: **~250 °F (121 °C) at the port, ~140 °F (60 °C) in the can**.
  Bench tuning moved from ~65 Hz cold to ~80 Hz at 400 °F (204 °C): the √T scaling (×1.28, derived).
- **Engine exhaust, in the duct** (Howard & Craig 2011, *verified*): 3.5 L V6, 75 Hz at 1,500 RPM, tube **1.29 m (50.8
  in)**; main pipe 507 °C (945 °F) after the cat; tube closed end ~30 °C (86 °F); effective mean ~95 °C (203 °F) →
  c = 4 × 75 × 1.29 = 387 m/s (derived); ~15 dB at the tuned frequency (fixed), 25–30 dB adaptive.
- **Full-size branch on a heavy diesel** (Acoustics 2012 paper 79, *verified*): OM502LA V8, 4.5 in (114.3 mm) main and
  branch (area ratio 1); branch gas 163–183 °C (325–361 °F) at no load, **447–452 °C (837–846 °F) under load**; notch
  26–29 dB at no load, **8–10 dB under load** — flow past the mouth adds resistance and heat.
- **Field lengths (forums; low quality, *verified as posted*)**: G8 GT, ~125 Hz at ~1,900 RPM, tubes "25" on a chart with
  a 113° column, ~10 dB less on the 125 Hz hump by phone app; Raptor, J-pipe ~27 in (686 mm) "for 1,800 RPM", helps but not
  across 1,800–2,200 RPM. Both lengths imply c ≈ 323–329 m/s before end correction (derived; V8 order 4 assumed), i.e. a
  **cool** branch — consistent with the tool's 43 °C, not with 95 °C.
- **Conclusion on temperature**: the branch temperature is not one number. Dead-end gas at the closed end stays near
  ambient; the mouth is hot; a long, narrow, cool branch on a car tunes near c ≈ 330–390 m/s (20–100 °C); a can fed by a
  short port ran 60–121 °C; a pipe-sized branch on a high-flow engine under load can reach 450 °C. The tool's 43 °C sits
  inside the car-scale range. Sensitivity (derived): a branch tuned at 43 °C but running at 95 °C notches 7.9 % higher;
  at 121 °C, 11.6 % higher. Hence P0 item 3 (three lengths; cut long, trim back; ½ in on a 29 in branch moves the notch
  ~1.7 %).
- **Bandwidth** (derived from the tool's own lossless formula TL = 10 log10(1 + (r tan kL)²), r = branch/pipe area ÷ 2):

| Branch on main | Area ratio | TL ≥ 3 dB | ≥ 6 dB | ≥ 10 dB | ≥ 15 dB |
|---|---|---|---|---|---|
| same size | 1.00 | ±29.6 % | ±17.9 % | ±10.5 % | ±5.7 % |
| 2½ on 3 in (64 on 76 mm) | 0.69 | ±21.3 % | ±12.6 % | ±7.3 % | ±4.0 % |
| 2¼ on 3 in (57 on 76 mm) | 0.56 | ±17.5 % | ±10.3 % | ±6.0 % | ±3.2 % |
| 1½ on 3 in (38 on 76 mm) | 0.25 | ±7.9 % | ±4.6 % | ±2.7 % | ±1.4 % |

  In RPM it is the same percentage: a same-size branch for 120 Hz at 1,800 RPM gives ≥ 10 dB from about 1,610 to
  1,990 RPM (derived, ideal). Measured peaks were 15–30 dB (Howard, AAS 2012), and a fixed tube **raised** the levels just
  outside its notch (no resonator 91 dB peak; fixed 72 Hz tube 93; fixed 120 Hz tube 92 — US 9394864, *verified*). Two
  branches for two frequencies: the same patent switches one tube to 72/84/96/120 Hz; a quarter-wave tube also notches 3×
  and 5× its frequency (Howard; tool formula).
- **Placement**: the tool already cites SAE 940614 (pressure antinodes); unchanged.
- **OEM approaches**: switchable cans/valves (US 9587535; GM PEV relocation, PIT5404D); body-panel phase tuning (Honda: −10
  dB at 43 Hz; −6 dB at 40 Hz); ANC (Honda wagon road drumming −10 dB front at 40 Hz, narrow band, rear held, howling risk
  with a door open; Ford Explorer research system up to −30 dB at 150 Hz, −7 dB average 40–500 Hz, quiet zone only 30 ×
  30 × 26 in / 750 × 750 × 650 mm and louder elsewhere; pass-1 review 3–6 dB). ANC needs the car's mics and speakers:
  not a fabricator's cure, but it explains why a stock car's drone gets worse after the OEM system's tuning no longer
  matches the new exhaust (*unverified* inference; the GM bulletin only says to check ANC faults).
- **What does not work (evidence)**: more packing — a 1⅛ in (29 mm) fibreglass panel absorbs 0.21 at 125 Hz against 0.98
  at 500 Hz (ASTM C423 test report; *verified*), and a quarter wavelength in hot gas at 60–200 Hz is 0.6–2 m (24–79 in)
  (derived); no published muffler-packing-vs-drone test exists. Bigger tips: **no measurement found** (GEOMETRY brief §
  tips). Maker claims without numbers (Corsa RSC "no drone", Fabspeed anti-resonators) are not used.

### P6. Measuring the drone with a phone

What a phone can and cannot tell (pass 2 § F1 and RESEARCH_TAILPIPE_TO_EAR): an iPhone in measurement mode was flat to
63 Hz and within ~1 dB to 100 dBA; two Android flagships read 4–45 dB low at 63 Hz; Android's unprocessed path is held
only to ±20 dB at 5–100 Hz; even an external mic on an iPhone 6 left Class 2 below 63 Hz. **Frequency and RPM are
trustworthy on any phone; the level of a 30–60 Hz drone is not.** Comparing the same line across RPM is fairly safe: a
first-order roll-off moves a line going from 50 to 60 Hz by only 20·log10(60/50) = 1.6 dB (derived).

Protocol (owner; 15 minutes):
1. Phone in measurement mode (iOS) or an app using the unprocessed source (Android); WAV 48 kHz; on the driver's head
   rest, mic up, at ear height; windows shut, HVAC and audio off. External mic if available.
2. Top gear, flat road, converter locked (light steady throttle). Hold steady speeds so RPM steps by 100–150 across the
   cruise band (e.g. 1,400–2,600), 10 s each, both directions. Log RPM (OBD at 10 Hz best; dash tach ~5 %).
3. One slow sweep: light throttle, about 1 mph per second, through the band.
4. Tool reads: the strongest narrow line under 200 Hz per hold (its existing "drone candidate" rule), its frequency F,
   the order k = 60·F/RPM (should be a whole or half number: 4 for a V8, 2 in V4 mode), dB(C) and dB(A) per hold.
5. **Boom indicator**: the hold where dB(C) rises ≥ 6 dB above its neighbours while dB(A) moves little (5–7 dB is the
   smallest noticed change at 63–125 Hz, Bavonese & Gibian, pass 1). The absolute C − A screen used for rooms — ≥ 20 dB
   (German DIN 45680 method, via the Danish EPA report; DeGagne & Remmer 2001), 15 dB "many researchers", 10 dB Lambert &
   Vallet (via DeGagne) — is *not validated for car cabins*, where one low tone alone can give ~37 dB (Liao hatch: 50.4
   dB(A) at 35 Hz ≈ 88 dB unweighted, derived); use the change across RPM, not the absolute.
6. Sizing: target f = F at the drone RPM; Mufflers tab gives the J-pipe at 20/43/95 °C and the notch width (P5 table);
   if the drone spans more RPM than the notch, say so and offer a can, two branches, or a valve.
7. After the fix: repeat 2–4 and report the change on the drone line and in dB(C) at that hold.

### P7. Could not find or verify (this pass)

- Any measured tailpipe-to-ear transfer or noise reduction by body style, outlet position or windows up/down (third pass).
- Measured cabin modes of a coupe, classic muscle-era coupe, any pickup cab, convertible top up; a sedan with a stated
  length (the trimmed car with trunk had no dimensions).
- A percentage split of airborne vs structure-borne exhaust boom; any measured interior change from poly or solid
  hangers.
- A measured cabin (head-rest) result for a fixed J-pipe or Helmholtz on a car with dimensions other than the patent
  can (US 9587535); the BTB, Atlantis and ClubLexus leads remain unretrieved.
- Muncie top-gear ratio (assumed 1.00); converter slip at cruise; GM AFM/Chrysler MDS measured cabin dB in deactivation.
- An OEM boom target; a validated dB(C) − dB(A) threshold for car interiors; measured effect of bigger tips or extra
  packing on drone.

### P8. Sources opened in this pass
1. G. Accardo et al., Experimental acoustic modal analysis of an automotive cabin, ISMA 2016. https://re.public.polimi.it/retrieve/e0c31c10-d365-4599-e053-1705fe0aef77/Accardo_ISMA_2016.pdf
2. A. Oktav, Effects of trunk cavity and air-gaps, Arch. Acoust. 42(3), 2017. https://www.czasopisma.pan.pl//Content/102557/PDF/aoa-2017-0045.pdf
3. Oktav, Yilmaz, Anlas, SAE 2017-01-1842 (abstract). https://saemobilus.sae.org/papers/helmholtz-resonator-effect-trunk-cavity-acoustic-response-a-sedan-2017-01-1842
4. Pietrzyk, Bengtsson, SAE 2007-01-2356 (abstract). https://saemobilus.sae.org/papers/investigation-coupling-passenger-compartment-trunk-a-sedan-2007-01-2356
5. Acoustic-structural coupling of the automobile passenger compartment (Range Rover), WCE 2007. https://www.iaeng.org/publication/WCE2007/WCE2007_pp1236-1241.pdf
6. US 7305094, actively damping boom noise in a vibro-acoustic enclosure. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7305094
7. Kondo, Suto, Yasuda, low-frequency noise by panel vibration phase, Honda R&D TR 19(1), 2007. https://global.honda/en/technical-review/PDF/019-1/19-1_122e.pdf
8. KFB Acoustics, Forum Acusticum 2023 paper 992. https://dael.euracoustics.org/confs/fa2023/data/articles/000992.pdf
9. J. Cao, L. Dai, tractor cabin booming, ASME DETC2005-84151. https://core.ac.uk/download/357600262.pdf
10. Chalmers thesis, Volvo 7900 bus interior noise. https://odr.chalmers.se/bitstreams/675a84df-2e7c-4070-82e0-fe694e6bc0fd/download
11. Abaqus example, pickup truck coupled analysis (cabin-air eigenmode 35.1 Hz only; not used). https://ceae-server.colorado.edu/v2016/books/exa/ch09s01aex136.html
12. SAE 880911, acoustic analysis of a light truck cab (abstract, no numbers). https://saemobilus.sae.org/papers/acoustic-analysis-a-light-truck-cab-880911
13. SAE 952246 and SAE 2012-01-1187 (abstracts, no numbers). https://saemobilus.sae.org/papers/acoustic-modal-analysis-vehicle-cabin-952246 ; https://saemobilus.sae.org/papers/a-study-experimental-acoustic-modal-analysis-automotive-interior-acoustic-field-coupled-body-structure-2012-01-1187
14. US 9587535, Drone elimination muffler. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9587535
15. C. Q. Howard, R. A. Craig, adaptive-passive quarter-wave tube, Acoustics 2011 p64. https://www.acoustics.asn.au/conference_proceedings/AAS2011/papers/p64.pdf ; Adelaide record https://eres.library.adelaide.edu.au/dspace/handle/2440/71861?mode=full
16. Adaptive quarter-wave tube on a large diesel engine, Acoustics 2012 p79. https://acoustics.asn.au/conference_proceedings/AAS2012/papers/p79.pdf
17. US 9394864, multi-frequency quarter-wave resonator. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9394864
18. US 5570861, muffler-to-cab isolation mounting. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5570861
19. Stangnet, killing drone with 1/4 wave tubes (forum). https://stangnet.com/mustang-forums/threads/killing-drone-with-1-4-wave-tubes.861893/?amp=1
20. Ford Raptor Forum, Drone Killer (forum). https://fordraptorforum.com/threads/drone-killer.76302/post-1842752
21. M. Woodcock project page, automotive exhaust analysis (no numbers). https://sites.google.com/georgiasouthern.edu/michael-woodcock/projects/automotive-exhaust-analysis
22. SAE 2014-01-1675 (Tula), dynamic skip fire NVH. https://www.tulatech.com/wp-content/uploads/2018/02/2014-01-1675_methods_of_evaluating_and_mitigating_nvh_when_operating_an_engine.pdf
23. GM PIT5404D (2017). https://static.nhtsa.gov/odi/tsbs/2017/MC-10118269-9999.pdf
24. GM bulletins, Equinox/Terrain rear PRV boom. https://static.nhtsa.gov/odi/tsbs/2017/MC-10140391-9999.pdf ; https://static.nhtsa.gov/odi/tsbs/2019/MC-10163885-9999.pdf
25. Kia TSB, rear air extractors. https://static.nhtsa.gov/odi/tsbs/2018/MC-10133175-9999.pdf
26. Univ. of Kentucky VAC webinar 28, Design of enclosures. https://vac.engr.uky.edu/sites/vac/files/Webinars/28_VAC_Web_Meeting_Design_of_Enclosures.pdf
27. MIT 4.401 lecture 16 (mass law). https://mitocw.ups.edu.ec/courses/architecture/4-401-introduction-to-building-technology-spring-2006/lecture-notes/lec16.pdf
28. Ebbitt, Hansen, SAE 2007-01-2201 (abstract). https://saemobilus.sae.org/papers/mass-law-calculations-measurements-2007-01-2201
29. K. Genuit, W. R. Bray, Sound and Vibration, July 2002 (re-read). http://www.sandv.com/downloads/0207genu.pdf
30. Exhaust hanger location analysis, Atlantis Press. https://www.atlantis-press.com/article/15264.pdf
31. Jawale et al., SAE 2019-26-0171 (abstract). https://saemobilus-test.cld.sae.org/papers/low-frequency-cab-booming-noise-reduction-passenger-car-2019-26-0171
32. Xiao, Cheng 2023 (TRID abstract). https://trid.trb.org/View/2107997
33. Holley, Everything you need to know about GM automatic transmissions. https://www.holley.com/blog/post/everything_you_need_to_know_about_gm_automatic_transmissions/
34. Malwood Auto, Tremec gear ratios. https://malwoodauto.com.au/blogs/news/tremec-aftermarket-manual-transmission-gear-ratios
35. HandWiki, Tremec TR-6060. https://handwiki.org/wiki/Engineering:Tremec_TR-6060_transmission
36. Chevrolet Performance, 8L90-E. https://www.chevrolet.com/performance-parts/transmissions/8l90-e-lt5
37. Gear Vendors, GM final drive ratios. https://www.gearvendors.com/?p=503
38. Ishiguro, Yone, Nemoto, active control engine mount, Honda R&D TR 2010. https://global.honda/en/technical-review/PDF/022-1/22-1_172e.pdf
39. SAE Automotive Engineering, Bringing down the noise, 2004. https://saemobilus.sae.org/articles/bringing-noise-autosep04_05
40. Honda R&D TR 12(2), 2000, ANC for drumming. https://global.honda/en/technical-review/PDF/012-2/012-2_71e.pdf
41. ASA 136th meeting lay paper, active control in a Ford Explorer. https://acoustics.org/pressroom/httpdocs/136th/couche2.htm
42. Danish EPA, Laboratory evaluation of annoyance of low frequency noise, ch. 4. https://www2.mst.dk/udgiv/publications/2002/87-7944-955-7/html/kap04_eng.htm
43. D. C. DeGagne, W. Remmer, Canadian Acoustics 29(3), 2001. https://jcaa.caa-aca.ca/index.php/jcaa/article/download/1390/1133/1523
44. N. Broner, criteria for low frequency noise (IOA; no C−A value). https://www.ioa.org.uk/system/files/publications/N%20BRONER%20CRITERIA%20FOR%20THE%20ASSESSMENT%20OF%20LOW%20FREQUENCY%20NOISE.pdf
45. G. Leventhall, criteria and quality for low frequency noise (IOA; no C−A value). https://www.ioa.org.uk/system/files/proceedings/g_leventhall_criteria_and_quality_for_low_frequency_noise.pdf
46. Acoustical Surfaces test report 1-18 IH (ASTM C423). https://acousticalsurfaces.com/fabric_panel/pdf/Acoust_Test/1-18_IH.PDF
47. Johns Manville, Basics of sound control (NRC only). https://www.jm.com/content/dam/jm/global/en/oem/JM_The-Basics-of-Sound-Control_WEB-3.pdf
48. Street Muscle, Corsa RSC (maker's claims, no numbers). https://www.streetmusclemag.com/?p=862690
49. Fabspeed blog, Drone on Mr Helmholtz (no numbers). https://www.fabspeed.com/blog/drone-on-mr-helmholtz-fabspeed-motorsport/
50. Koai, Yang, Chen, Helmholtz attachments, Purdue ICEC 1996 (no engine data). https://docs.lib.purdue.edu/cgi/viewcontent.cgi?article=2200&context=icec
51. CAR magazine (SA), cabin noise test (dBA graphs only). https://www.carmag.co.za/technical/technical/how-quiet-is-your-cars-cabin-three-vehicles-tested/
52. Sound and Vibration April 2009 (Cerrato; no boom numbers in text). https://www.scribd.com/doc/312571779/0904cerr-pdf

Opened but empty, refused or no text: ISMA 2012 cabin paper (robots); Abaqus MIT mirror (client error); US 8068617,
US 7090048, US 6427112, US 11255238 (no text layer); ISVR exterior-to-interior paper (VPN); NCEJ 59(2) Hills et al.
(contents page only); IJAE hanger paper (robots); SAGE Xiao & Cheng (client error); LS1Tech J-pipe chart thread (client
error); Wikipedia transmission pages and Google Patents (not on the fetch allowlist).
