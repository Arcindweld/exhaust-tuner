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
  which one the Referee uses.*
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

**Proposed change.** Replace the J1169 wording with "SAE J1492 (current California referee method not confirmed)"; add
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

- Which SAE method the California Referee actually runs (J1492 assumed); the legislature's own text of VC 27150/27151.
- ISO 5130 (paid); EPA 40 CFR 205 Appendix I test details; Laguna Seca's own sound policy (distance, weighting).
- Any published dB error of 1-D tailpipe noise prediction against a microphone.
- A measured 45° against 90° directivity correction for a car tailpipe; hot-jet refraction effect at the 0.5 m point.
- Open stationary-test datasets by vehicle with geometry and RPM (the UNECE correlation study and an in-use survey failed to
  load); tailpipe SPL against RPM and load for named engines.
- Cabin first-mode frequencies measured by body style (only one small hatch, one EV SUV and one demo model); a generic
  body attenuation; which path (hanger or airborne) dominates in general; OEM numeric boom targets.
- ISO 226 contour values; BS.1770 weighting below 100 Hz; smartphone speaker cut-off frequencies; earbud, studio
  headphone and car-speaker low-frequency responses.
- Phone microphone overload SPL; Android unprocessed-audio documentation; Apple measurement-mode documentation.
- The search budget for this session ran out during §§ 5–6; a follow-up session could close the device-response and
  platform-documentation gaps.
