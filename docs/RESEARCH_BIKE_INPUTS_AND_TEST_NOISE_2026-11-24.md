# Bike inputs and the stationary test: intake length, cam timing, what the microphone hears, stock silencers, closed flaps (2026-11-24)

Branch `agent128/p49`. Research only: `web/index.html`, the tests and the presets were not edited, and nothing was run
but two small arithmetic scripts. Data: `validation/bike-inputs/` (README there). Tags: **verified** (read in a source I
opened), **maker's claim**, **derived** (arithmetic shown), **secondary** (forum, dealer, magazine quoting someone),
**unverified**. 39 web searches; about 60 pages and documents opened. Builds on, and does not repeat:
RESEARCH_MOTORCYCLE_EXHAUST (both passes), RESEARCH_ABSOLUTE_LEVELS, RESEARCH_CAM_LIBRARY, RESEARCH_PORT_FLOW,
RESEARCH_INTAKE, RESEARCH_INTAKE_SOUND and items 1–3 of SOUND_ROUND9 (branch agent126/snd9).

---

## One-page summary for the fabricator

**The three misses, in one line each.**
- **(a) The bike reads 9.9 dB under its plate.** The extra sound sources a tailpipe-only model leaves out can explain
  about **1 to 2 dB** of that on a middleweight twin, and at most about 5 to 7 dB on a small single. So most of the 10 dB
  gap is in the model's exhaust itself (derived, §3).
  - The strongest hint: the model's "Race" can reads 95.9 dB(A) on the type-approval test. A real near-open can on the
    same bike reads **115 dB(A)**, the maker's figure (§3.6). At that level engine noise cannot matter.
  - The test also counts the throttle snap-off, which the model leaves out.
- **(b) The 300 mm intake is a car number.** Published intake lengths for bikes are scarce. The tool's own tuning rule
  (Engelman) puts a 660 twin's intake peak at about **9,500 rpm with 300 mm** and about **13,400 rpm with 150 mm**
  (uncorrected). A peak near 90 % of the 10,500 rpm rated speed needs about **185–245 mm (7.3–9.7 in)** (derived, §1).
- **(c) Nobody publishes the leak of a closed exhaust flap.** Honda and Pierburg both say closed-flap leakage matters,
  and neither gives a number.
  - Sealed low-pressure EGR flaps are specified below **2 kg/h**, preferably below 1 kg/h.
  - A gap of *c* round a flap in a bore *D* leaves 4c/D of the area open: a 0.5 mm (0.020 in) gap in a 63.5 mm (2.5 in)
    bore leaves **3.1 %** (derived, §5).

**Ranked changes to the tool**

| # | Change | Type | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Stop treating the 9.9 dB bike gap as a missing engine noise.** The left-out sources add about 1–2 dB at the 0.5 m (20 in) microphone on a middleweight twin, up to ~5–7 dB on a small single. Check the exhaust source at no load and the can's loss: run the "Race" (2.3 L, 141 cu in) can at 5,250 rpm and compare with SC-Project's 115 dB(A) (no insert) and 101 / 105 dB(A) (with / without insert), all on the RS 660. | new check | Points the fix at the right part of the model | S |
| 2 | **Model or caption the snap-off.** UN R41 records the highest reading over at least 1 s of hold *and the whole deceleration* (Annex 3, 2.4.2.2). The model reads the hold only. | rule change (caption) / new feature | Matches what the meter records; it can only raise the reading | S caption / M model |
| 3 | **A bike intake-length default per class** in place of the car's 300 mm (11.8 in), labelled "estimated, not published". Middleweight twin 200 mm (7.9 in, range 150–300); 600–1000 four 150 mm (5.9 in, 120–230); big air-cooled V-twin 450 mm (17.7 in, 300–650); single 250 mm (9.8 in, 140–300). All are lengths from the valve seat to the bellmouth lip. | rule change | The 660 twin's top end moves toward the plate's power (+27 % at 150 mm in round nine) | S |
| 4 | **Stock bike cam defaults from maker manuals.** Middleweight twin: about 260–272° intake / 252–260° exhaust, overlap 51–61°, centres about 104 / 100°. 600 sport four: 320° / 272–276°, overlap 89–92°, centres about 102 / 104°. Naked 1000 four: 284° / 268°, overlap 69°. Single: 260–264° / 260°, overlap 44–46°. **Kawasaki prints no checking height**: label it "maker, height not stated". | new data | Replaces the 260° car fallback with a class figure; nothing moves for a mild twin, a sport four gets its real overlap | S |
| 5 | **Plate band per bike class beside the type-approval reading** (`plate_values.csv`, 19 models). Stock plates are 88–99 dB(A) except the Panigale V4 (104–107). Germany's road-safety institute found new bikes read 0 to 2 dB under their plate when retested, so a plate is a real reading. | new data | Keeps the absolute check honest | S |
| 6 | **Leak input stays an assumption**, but label it with a gap you can measure: leak area = 4 × gap ÷ bore. 0.25 mm (0.010 in) → 1.6 %; 0.5 mm → 3.1 %; 1 mm (0.040 in) → 6.3 % in a 63.5 mm (2.5 in) bore. The measured open-minus-closed swing (+6 dB(A) Arteon R; +6.1 / +8.3 model) does not rule out 10 %. | rule change (label) + needs an owner measurement | Turns a guessed percentage into one measured with a feeler gauge | S |
| 7 | **Owner measurements** (one bike each): intake length (valve seat → bellmouth lip) on the customer's 660 twin; degree the cams at 1 mm (0.040 in) and near zero lift; stationary reading with the exhaust run outside through a long hose and a remote silencer, which gives the non-tailpipe share directly. | needs an owner measurement | Replaces three of the estimates above | S–M |
| 8 | **Stock silencer model.** A more complete stock system (catalyst, pre-chamber, long can) would read *quieter*, not louder. It cannot close a gap where the model already reads low. Leave it until item 1 is done. | no change now | Avoids work that moves the number the wrong way | — |

---

## 1. Intake tract length on production bikes

### Findings

Published valve-to-bellmouth lengths for road bikes: **none found** in any maker document, service manual or paper
opened. Makers describe intake lengths in words, and the pieces that are published do not add up to a whole tract:

| Item | Value | Tag | Source |
|---|---|---|---|
| Honda CBR600F2 (599 cc four) intake port depth, measured | 105 mm (4.13 in) | verified (paper) | Bevan & Wheatley 2021, §2.2 |
| Same paper: FSAE design length, plenum to valve, for a 10,500 rpm torque peak with stock cams | 324 mm (12.8 in) (4th harmonic) | verified (design value, not stock) | same |
| Same paper: stock cam timing used | IVO 22° BTDC, IVC 43° ABDC (245°), height not stated | secondary (authors' assumption "as appears to be") | same |
| Honda NSF250R (Moto3 single) air funnel, overall length | 26 mm (1.02 in) | maker's claim | Honda R&D Tech. Rev. 24-2 |
| Same: airbox volume | 5 L (305 cu in) | maker's claim | same |
| Honda 125 cc scooter, CFD straight-pipe model, inlet pipe to port exit | 128 mm (5.04 in), Φ22 mm (0.87 in) throttle | verified (model geometry, not a production drawing) | Honda R&D Tech. Rev. 32-2 |
| Ducati Panigale V4 (2025 page): variable intake; long position +5 mm, short −10 mm versus before | lengths themselves not given | maker's claim | Ducati engine page |
| Suzuki SV650 (645 cc 90° V-twin): funnels of "staggered lengths" for mid-range | no numbers | maker's claim | Suzuki 2026 SV650 page |
| Aprilia RS 660: "fixed length intake trumpets"; lengths not published | — | maker's claim | repo `validation/rs660-2026/stock_exhaust_research.md` |
| Variable-length intake patent for a straddle-type vehicle (assignee not printed; JP 2006-255050): switch from long to short between about 9,500 and 12,000 rpm, earlier at more throttle | rpm only | verified | US 7,533,645 |
| Aftermarket 45° V-twin (Harley-type) injection manifold patent: runner 8–15 in (203–381 mm), about 9 in (229 mm) preferred, plus manifold body 3.5–5.5 in (89–140 mm), about 4.5 in (114 mm) | open end to head flange about 13.5 in (343 mm) preferred, port not included | verified (patent; not stock) | US 6,691,661 |
| GSX-R600 FSAE variable runner | 216–325 mm (8.5–12.8 in) range | verified (FSAE, not stock) | academia.edu "A High Performance Continuously Variable Engine" |
| Yamaha R1 2020 GYTR kit: kit and stock funnels are sold as parts; no lengths printed | — | verified (absence) | Yamaha 2020 R1 kit manual pp. 33–34 |

The repo already holds: Mariucci 2006, a single-cylinder 264.5 mm × 42.0 mm (10.4 × 1.65 in) runner that peaked at 3,750 rpm
measured, with Engelman (k = 2.1) predicting 15 % high; and Lešnik 2017, 60 against 240 mm (2.4 against 9.4 in)
trumpets on a four (RESEARCH_INTAKE, RESEARCH_INTAKE_SOUND).

**What the tool's own rule says (derived).** Engelman's Helmholtz form, the one the intake brief audits:
N = 60 c / (2π k) × √(A / (L V_eff)), with V_eff = (V_d / 2)(CR + 1)/(CR − 1), k = 2.1, c = 343 m/s, and A the
throttle-bore area (a stand-in for the mean runner area: an assumption). Results:

| Engine (inputs; tag) | Length for a peak at | L (Engelman as is) | L with Mariucci's +15 % correction |
|---|---|---|---|
| 660 270° twin: 329.5 cc per cylinder, CR 13.5, 52 mm throttle (2025+ RS 660; maker) | 300 mm → peak 9,493 rpm; 150 mm → 13,425 rpm | — | — |
| same | 9,500 rpm (0.9 S) | 300 mm (11.8 in) | 226 mm (8.9 in) |
| same | 10,500 rpm (S) | 245 mm (9.7 in) | 185 mm (7.3 in) |
| 650 twin, mild (Ninja 650R: 324.5 cc per cylinder, 38 mm throttle; CR 11.3 **assumed**) | 7,000 / 8,500 rpm | 291 / 197 mm (11.4 / 7.8 in) | 220 / 149 mm (8.7 / 5.9 in) |
| 600 four (159 cc per cylinder, 38 mm; CR 12.9 **assumed**) | 11,000 / 13,000 rpm | 246 / 176 mm | 186 / 133 mm (7.3 / 5.2 in) |
| 1000 four (250 cc per cylinder, 52 mm; CR 13.0 **assumed**) | 12,500 / 14,500 rpm | 227 / 168 mm | 171 / 127 mm (6.7 / 5.0 in) |
| big V-twin (934 cc per cylinder, M8 114; 55 mm throttle and CR 10.5 **assumed**) | 4,000 / 5,000 rpm | 639 / 409 mm (25.2 / 16.1 in) | 483 / 309 mm (19.0 / 12.2 in) |
| 690 single (50 mm throttle and CR 12.7 **assumed**) | 6,500 / 8,000 rpm | 280 / 185 mm | 212 / 140 mm (8.3 / 5.5 in) |

Worked line, 660 twin at 10,500 rpm: A = π/4 × 0.052² = 2.124e-3 m²; V_eff = 164.75 cc × 14.5 / 12.5 = 191.1 cc;
L = A / V_eff × (60 × 343 / (2π × 2.1 × 10,500))² = (2.124e-3 / 1.911e-4) × 0.1485² = 11.11 × 0.02205 = 0.245 m.

Cross-checks:
- With 300 mm the rule puts the 660 twin's intake peak at about 9,500 rpm uncorrected (8,250 corrected). Round nine's
  model run had VE peaking at 9,000 rpm (1.02) and falling to 0.85 by 10,400. The rule and the solver agree, and both say
  300 mm is tuned too low for this bike.
- The aftermarket V-twin patent's 343 mm (13.5 in) to the head flange, plus a port, sits inside the 309–483 mm band
  for a 4,000–5,000 rpm peak.

### What the tool does today
`f-intl` defaults to 300 mm (`data-base="300"`, web/index.html line 1018 on this branch), and no bike preset sets it
(round nine). Not checked: whether the Engelman rule is shown for bikes.

### Proposed change (rule change, S)
A per-class default, measured from the valve seat to the bellmouth lip, labelled "estimated from the tool's own tuning
rule; no production bike length is published". Each default sets the corrected Engelman peak near 0.85–0.95 × rated
speed for sport engines and near the torque peak for cruisers:

| Class | Default | Range |
|---|---|---|
| Middleweight twins, 650–900 cc | 200 mm (7.9 in) | 150–300 mm (5.9–11.8 in) |
| Sport fours, 600–1000 cc | 150 mm (5.9 in) | 120–230 mm (4.7–9.1 in) |
| Big air-cooled V-twins | 450 mm (17.7 in) | 300–650 mm (11.8–25.6 in) |
| Singles, 400–700 cc | 250 mm (9.8 in) | 140–300 mm (5.5–11.8 in) |

All four defaults are **derived** from the table above.

### How to validate
The owner measures the customer's bike: valve seat to lip, with the airbox lid off (the head-side part from the
service drawing or a rod through the port). Pass if it falls in the class range. A bellmouth's own length also sets the
end correction. Add 0.6 × radius at an open lip (Levine–Schwinger, in the intake-sound brief) when comparing.

---

## 2. Cam timing, stock bikes

### Findings

All maker figures below are from Kawasaki general-specification tables (verified in the service manuals as hosted).
**None states the lift at which the events are taken.** Durations, centres and overlap are derived:
duration = open + 180 + close; intake centre = close + 180 − duration/2 (ATDC); exhaust centre = open + 180 −
duration/2 (BTDC); overlap = IVO + EVC.

| Engine | IVO / IVC | Intake duration | EVO / EVC | Exhaust duration | Overlap | Centres in / ex | Rated | Source |
|---|---|---|---|---|---|---|---|---|
| Kawasaki Ninja 650R / ER-6f 2006, 649 cc parallel twin | 31° BTDC / 61° ABDC | 272° | 50° BBDC / 30° ATDC | 260° | 61° | 105 / 100 | 53 kW (72 PS) @ 8,500 | manual, 1st ed. 2005 |
| Kawasaki Versys 650 (KLE650E/F, manual 2014), 649 cc twin | 26 / 54 | 260° | 47 / 25 | 252° (derived; not printed) | 51° | 104 / 101 | 51 kW (69 PS) @ 8,500 (EUR) | manual |
| Kawasaki ZX-6R 636 (ZX636-B1, 2003), 636 cc four | 58 / 82 | 320° | 62 / 34 | 276° | 92° | 102 / 104 | 87.0 kW (118 PS) @ 13,000 | manual 99924-1311-01 |
| Kawasaki ZX-6RR (ZX600-K1, 2003), 599 cc four | 55 / 85 | 320° | 62 / 34 | 276° | 89° | 105 / 104 | 83.1 kW (113 PS) @ 13,200 | same |
| Kawasaki ZX-6R 636 (ZX636-C1, 2005), 636 cc four | 59 / 81 | 320° | 61 / 31 | 272° | 90° | 101 / 105 | not on page read | manual 2004 |
| Kawasaki Z1000 (ZR1000-A1, 2003), 953 cc four | 38 / 66 | 284° | 57 / 31 | 268° | 69° | 104 / 103 | 93.4 kW (127 PS) @ 10,000 | manual 3rd ed. 2003 |
| Kawasaki KLX650-A1 (1993), 651 cc single | 19 / 65 | 264° | 53 / 27 | 260° | 46° | 113 / 103 | not listed | manual 1993 |
| Kawasaki KLX650-C1 (1993) | 17 / 63 | 260° | 53 / 27 | 260° | 44° | 113 / 103 | 33 kW (45 PS) @ 6,500 | same |
| Kawasaki KZ1300 six (repo) | 20 / 70 | 270° | 70 / 30 | 280° | 50° | 115 / 110 | 120 HP @ 8,000 | repo `inline_six_data.json` |
| Yamaha YZF-R1 2020, STD cams: "event angle" | — | — | — | — | — | **108 / 110** (the manual's figure; read as lobe centres, derived reading) | — | Yamaha 2020 R1 GYTR kit manual p. 1 |
| Honda CBR600F2 | 22 / 43 | 245° | — | — | — | 100.5 / — | — | FSAE paper (secondary) |

Notes:
- The ZX-6RR racing-kit page on manualmachine prints the same 320° / 272° durations with centres 105 / 105. I could
  not tell whether those are stock or kit cams, so they are not used.
- Kit-manual valve clearances for the R1 2020: intake 0.09–0.17 mm, exhaust 0.18–0.23 mm (verified, same page).

**The checking height.** Kawasaki does not print it. Reasoning (derived, unverified):
- The cam-library brief measured OHC seat-to-1 mm offsets of about +20° per event (Kelford, 301 lobes). That is
  about 40° of duration.
- If the Ninja 650R's 272° were a 1 mm figure, its seat duration would be about 312°, more than the 600 race replica's.
  That is not plausible for a 72 PS twin.
- So the Kawasaki figures are most likely near-zero-lift ("advertised") events. On that reading the ZX-6R is about
  280° intake at 1 mm (0.040 in) and the Ninja 650R about 232°.
- Tag every Kawasaki row "maker, height not stated".

**Harley Milwaukee-Eight.** Stock cam figures exist only as images (Fuel Moto, Feuling); none could be read as text.
- The nearest text figure is Feuling's 405, which the maker calls a cam for stock or near-stock 107/114 engines:
  - 200° / 205° at 0.050 in;
  - centres 103 / 108;
  - overlap 7° at 0.050 in;
  - lift 0.395 / 0.405 in (10.0 / 10.3 mm).
  This is aftermarket, not stock (maker's claim).
- Seat figures: none (the cam-library brief keeps +27° per event for Harley, labelled).

**Ducati.** The 999RS (at 5 mm) and the DVT overlap (at 1 mm, −37 to +53°) are already in the repo. Nothing new.

**Middleweight 270° twins (RS 660, MT-07, Hornet, GSX-8S, Africa Twin).** No cam timing published; still not found.

### What the tool does today
Round nine: bikes fall back to 260° at the seat (20 / 60 / 60 / 20; overlap 40°, centres 110 / 110). A 300° cam
(40 / 70 / 70 / 40) raised the twin from 65.6 to 74.7 kW at 10,400 rpm (assumed cam).

### Proposed change (new data, S)
Class defaults, "maker (Kawasaki), height not stated", each with its range:

| Class | IVO / IVC | EVO / EVC | Durations | Overlap | Range |
|---|---|---|---|---|---|
| Middleweight twins | 28 / 58 | 48 / 28 | 266° / 256° | 56° | intake 260–272°, exhaust 252–260°, overlap 51–61° |
| 600 sport fours | 57 / 83 | 62 / 33 | 320° / 275° | 90° | 89–92° overlap |
| Naked and sport-touring 1000 fours | 38 / 66 | 57 / 31 | 284° / 268° | 69° | one engine only |
| Singles | 18 / 64 | 53 / 27 | 262° / 260° | 45° | — |
| Big V-twins | — | — | — | — | keep a 0.050 in card (e.g. Feuling 405) and the +27° seat estimate, labelled |
| High-output middleweight twins (RS 660 class, about 150 hp/L at 10,500 rpm) | — | — | — | — | nothing published. Between the mild twin and the Z1000 is the honest band: intake 270–290°, overlap 60–75° (derived interpolation, **unverified**). Keep it an owner input. |

### How to validate
The owner degrees one cam of the customer's engine at 1 mm (0.040 in) and as near zero as the dial allows (cam-library
brief item 8), then compares the result with the class row.

---

## 3. What the stationary-test microphone hears

### 3.1 The procedure (UN R41, MLIT copy; verified, Annex 3 §2)
- **Speed:** 0.75 S for S ≤ 5,000 rpm, 0.5 S above. Hold within ±5 % for at least 1 s, **then release the throttle
  quickly**. The measurement runs over the hold **and the whole deceleration**, and the highest reading counts (2.4.2.2).
- **Repeats:** repeat until three readings agree within 2 dB(A); average and round (2.5.2–2.5.3).
- **Microphone:** 0.5 ± 0.01 m (19.7 in) from the outlet's reference point, at 45 ± 5°, at outlet height but at
  least 0.2 m (7.9 in) above the ground.
- **Surface:** hard, non-porous (concrete or dense asphalt), with no large reflectors within 3 m (9.8 ft).
- **Two outlets:** outlets more than 0.3 m (11.8 in) apart are each measured and the higher is reported.
- **Valved systems:** every mode is tested, and the loudest counts.

### 3.2 How the plate compares with a real reading
Pullwitt and Redmann, BASt report F 48, 2004 (verified):
- New or nearly new bikes retested read **−2 to 0 dB(A)** against their registered value. One outlier (+4) was
  traced to loose parts.
- Spread of one bike between runs: 1–3 dB(A). The ±5 % rpm window alone moved readings by up to 2.3 dB(A). The
  combined error was estimated at 3 dB(A).
- Clutch rattle or gear noise made a test void until repaired. One bike with an unexplained engine or gearbox rattle
  read 98 against its 93 plate.

So a plate is a real, repeatable reading, and mechanical rattle can add about 5 dB when it is present.

### 3.3 Source shares (pass-by; no stationary breakdown was found)
IAI and Acustica, review of the 2017 CBA on Euro 5 sound limits, for ACEM, 2021 (verified, Table 22 and Annex 2):
- **800 cc bike, 2017 CBA, wot left:** exhaust 72.5 dB (49.7 %), driveline 70 (28.0 %), engine 69 (22.2 %),
  intake 45 (0.1 %).
- **800 cc bike, wot right:** exhaust 83.2 %, engine 16.6 %.
- **800 cc bike, constant speed:** the engine and driveline lead.
- **TU Graz, KTM 390 Duke, at wot:** exhaust 4.5 %, engine 19.6 %, intake 8.2 %, rest 67.6 %.
- **TU Graz, BMW R 1250 GS, at wot:** exhaust 61.1 %, engine 17.0 %, intake 5.3 %, rest 16.6 %.
- **Group summary:** on big bikes the exhaust gives 50–67 % at wot and the engine 10–20 %. On small and mid bikes the
  driveline and other sources give 58–79 % and the engine 13–38 %.
- **ACEM 900 cc four:** cutting the intake and exhaust sources by 6 dB (−75 %) lowered Lurban by only 2.0 dB
  (74.4 → 72.4).

Astrup (repo): 125 cc MX sound power, silencer 123 dB, cylinder 115, intake 111, residual 110, shell 106. Sum of the
non-silencer sources = 10 log(10^11.5 + 10^11.1 + 10^11.0 + 10^10.6) = 117.6 dB, so 5.4 dB under the silencer (derived).

Steven, UBA 2010 (verified, slides): stationary levels are measured without load, and full-load levels are about
5–10 dB above them. One Kess-Tech flap silencer matched stock when closed and was 8–12 dB louder open at full load.

**Masked or ducted-exhaust stationary test on a bike: none found.** BASt F 48, the ICA 2010 Victorian trail-bike study,
the SAAQ procedure, the DUH enduro annex and Lu & Jen 2014 all measure the total only.

### 3.4 Can the left-out sources make up 10 dB? (derived)
At 7.5 m the exhaust and the engine are about equally far from the microphone. At the stationary microphone the
outlet is 0.5 m away and the engine block about 0.6–1.0 m. Shifting each pass-by share by
20 log(0.5 / d_engine):

| Bike (shares at 7.5 m, wot) | Engine 0.6 m (24 in) away | 0.8 m (31 in) | 1.0 m (39 in) |
|---|---|---|---|
| 800 cc (exhaust 40 %, engine 30 %) | total +1.8 dB over exhaust alone | +1.1 | +0.7 |
| R 1250 GS (61 %, 17 %) | +0.8 | +0.4 | +0.3 |
| KTM 390 Duke (5.5 %, 28.6 %, Lurban shares) | +6.6 | +4.8 | +3.6 |

Example, 800 cc at 0.8 m: engine relative to exhaust = 10 log(30/40) + 20 log(0.5/0.8) = −1.25 − 4.08 = −5.3 dB, and
10 log(1 + 10^−0.53) = 1.1 dB.

- Driveline and tyre noise is mostly absent in neutral at no load, so the "rest" share does not carry over.
- The shares were measured under load. The stationary test is at no load, where exhaust pulses are weaker, so the
  engine share could be larger. No source gives a number for that.
- An underbelly can (RS 660) puts the microphone nearer the crankcase than a high can does, so use the 0.6 m column.

**Verdict:** a tailpipe-only model should sit roughly 1–2 dB under a stock twin's plate, perhaps 5–7 dB on a small,
quiet-exhaust single. It should not sit 10 dB under. Most of the 9.9 dB gap is in the modelled exhaust or the missing
release peak.

### 3.5 Ground and body reflection at 0.5 m and 45°
Rigid ground, source and microphone both at height h, direct path 0.5 m. Reflected path = √(0.5² + (2h)²), and
amplitude ratio q = 0.5 / reflected path (derived):

| h | Reflected path | q | Incoherent gain 10 log(1 + q²) | Coherent peak 20 log(1 + q) | First null |
|---|---|---|---|---|---|
| 0.2 m (7.9 in) | 0.640 m | 0.78 | +2.1 dB | +5.0 dB | 1,222 Hz |
| 0.3 m (11.8 in) | 0.781 m | 0.64 | +1.5 | +4.3 | 610 Hz |
| 0.5 m (19.7 in) | 1.118 m | 0.45 | +0.8 | +3.2 | 277 Hz |
| 0.8 m (31.5 in) | 1.676 m | 0.30 | +0.4 | +2.3 | 146 Hz |

Measured (BASt F 48, citing Betzl): a reflecting wall at 0.9 m added 1 dB(A), and 1.0–4.0 m made no clear difference.
A wet surface added 0.5 dB(A) and grass took 1.4 dB(A) off. Moving the angle ±10° changed the reading by 0.5 dB(A) or
less, and moving the distance ±5 cm (2 in) by ±0.5 dB(A).

Reflection from the bike body (wheel, swingarm, rider's boot): no source. Round nine's test point already uses
two-ray ground, so the ground cannot be the missing 10 dB.

### 3.6 The model's exhaust against measured exhausts on the same bike and test (derived comparison)

| RS 660 at 5,250 rpm, R41 stationary | Measured or plate | Model (round nine) |
|---|---|---|
| Stock system | plate 96 (register; 98 for the 2025+ variant); 99 in a third party's table | "Stock quiet" 7.9 L (483 cu in) can: 86.1 |
| SC-Project stainless 2-1 + SC1-R can, with / without dB killer | 101 / 105 (maker's claim) | "Moderate" 5.3 L (322 cu in): 89.3 |
| SC-Project titanium 2-1 + CR-T can, no killer | **115** (maker's claim) | "Race" 2.3 L (141 cu in): **95.9** |

The cans are not the same, so this is a direction, not a calibration. But at 105–115 dB(A) engine noise is
irrelevant, and the model still reads 10–19 dB low. **Either the model's exhaust source at no load is too weak or
its can takes out too much.** That is the part to check.

### 3.7 Stock plate values (`validation/bike-inputs/plate_values.csv`, 19 models; the most-registered variant each)
Register values (verified, RDW via the repo file); S worked back from the test rpm with the R41 rule (derived):

| Bike | Test rpm | Plate dB(A) | S derived, rpm |
|---|---|---|---|
| Aprilia RS 660 (73 kW) | 5,250 | 96 | 10,500 |
| Yamaha MT-07 (55 kW) | 4,500 | 90 | 9,000 |
| Kawasaki Ninja 650 / Z650 (50 kW) | 4,000 | 90 | 8,000 |
| Honda CB500 (35 kW) | 4,300 | 90 | 8,600 |
| Ducati Monster 821–937 (81 kW) | 4,000 | 93 | 8,000 |
| Triumph Street Triple 765 (95 kW) | 5,415 | 95 | 10,830 |
| Yamaha MT-09 (84 kW) | 5,000 | 93 | 10,000 |
| Kawasaki Z900 (91 kW) | 4,750 | 92 | 9,500 |
| BMW S 1000 RR (125 kW) | 5,500 | 93 | 11,000 |
| Honda CBR1000RR (141 kW) | 6,500 | 99 | 13,000 |
| Yamaha YZF-R1 (147 kW) | 6,750 | 99 | 13,500 |
| Ducati Panigale V4 (157 kW) | 6,500 | 107 | 13,000 (Ducati catalogue: 214 HP @ 13,000, matches) |
| Harley-Davidson Milwaukee-Eight 114/117 (69 kW) | 2,510 | 94 | 5,020 |
| Harley-Davidson Sportster (49 kW) | 3,000 | 98 | 6,000 |
| BMW R 1250 GS (100 kW) | 3,875 | 90 | 7,750 |
| BMW K 1600 (118 kW) | 3,375 | 88 | 6,750 (BMW: 6,750, matches) |
| KTM 690 Duke / SMC (55 kW) | 4,000 | 90 | 8,000 |

Middleweight twins read 90–96 dB(A); sport fours 93–99; big twins 94–98.

---

## 4. Stock bike silencers

### Findings (new this pass)
- **2020 Fireblade** (Honda press release, maker's claim):
  - Titanium end can with **38 % less internal volume** than the outgoing can (no absolute volume).
  - The catalyst is 10 mm (0.39 in) larger in diameter.
  - 4-2-1 downpipes with oval sections.
  - An exhaust valve whose "valve stopper" is claimed to prevent gas leaks when closed.
- **2021 Panigale V4 catalogue** (maker's claim): 4-2-1-2, two catalysts, four lambda probes; rear-bank pipes 100 mm
  (3.9 in) shorter and 42 → 38 mm (1.65 → 1.50 in); catalysts inside the silencer, 10 mm longer than before.
- **2025 Panigale V4 page** (maker's claim): two catalysts, four lambda probes, 4-2-1-2.
- **NSF250R** (maker's claim): midship can under the engine with a diffuser-shaped pipe; volume "large" (no number).
- **Honda 2001 CAE paper** (a car, Civic): catalyst → pre-muffler → main muffler, and a 24 % smaller muffler at equal
  attenuation. Predicted against measured attenuation within ±2 dB over 0–500 Hz. Relative figures only.
- **Kawasaki SAE 1999-01-3256** (abstract, verified): on the engine, the TL of a one-chamber bike can differed from
  the speaker test. Including shell vibration brought the prediction back. No numbers.
- **Mahindra** single-cylinder can redesign (COMSOL slides): +5 dB(A) at the tailpipe on purpose; no TL numbers.

Already in the repo:
- Euro 5 Akrapovič cans at 6–11 × displacement.
- Honda small bikes, 3-pass cans of 20–31 ×.
- Gold Wing resonance chamber 2.57 L.
- RS 660 underbelly box of 8–12 L estimated, holding a single-bed catalyst.
- KZ1300 "power chamber".
- Suzuki 776 catalyst inside the collector.

**Published transmission or insertion loss of a stock bike system: none found.** The nearest is the Road King's 18 dB
(stock against straight pipes) in the absolute-levels brief.

### What it means for the model (derived reasoning)
- The page's "stock quiet" can is 12 × displacement (7.9 L for 659 cc, `vol12` in web/index.html line 9650). That is
  inside the measured range for stock and Euro-5 systems.
- Adding a catalyst, a pre-chamber or extra passes would raise the loss and lower the reading. The model already reads
  10 dB low, so a more detailed stock system would widen the gap.
- Item 8 of the summary: leave it until the exhaust source check (item 1) is done.

---

## 5. Closed bypass flap leakage

### Findings
- **No closed-leakage figure for an acoustic exhaust flap** in any maker page, patent or report opened.
  - Pierburg (Rheinmetall), car exhaust flaps (verified): 55, 65 and 75 mm (2.17, 2.56, 2.95 in) weld-in sheet-metal
    valves. The page says that for acoustic flaps on petrol engines it pays close attention to internal leakage, and
    gives no value.
  - Honda 2020 Fireblade: valve stopper "prevents gas leaks when closed" (maker's claim, no figure).
  - UBA Texte 116/2022 (verified): describes flap types and actuators, not leakage. On the bikes it describes, the flap
    sits before the silencer and runs at variable angles.
- **Nearest numbers, from a cold, elastomer-sealed low-pressure EGR flap** (verified; assignee not printed;
  DE 10 2014 112 398 and DE 10 2015 104 287 priority):
  - Leakage "below two kilograms per hour", preferably below 1 kg/h.
  - FKM seal good to 200 °C (392 °F); gas at 160–180 °C (320–356 °F).
  - Closure body 0.03–0.4 mm (0.001–0.016 in) smaller than its recess, about 0.05 mm (0.002 in) typical.
  
  These are not hot tailpipe flaps. As a scale: 2 kg/h against a 5.7 L V8 at 2,500 rpm wide open (about 300 kg/h,
  assumed) is about 0.7 %.
- **Tenneco flutter-dampened passive valve patent** (US 10,598,059, verified): a "relatively small" flow passes a gap
  when shut. Shaft 6 mm, travel 40°, no gap size.
- **Measured open against closed, production cars:**
  - VW Arteon R, stationary at 3,750 rpm: 78 → 84 dB(A) (+6), with the flaps closed in Komfort and Sport (UBA 2022,
    verified; already used in round eight).
  - 2018 Mustang GT, informal reading 8–10 ft (2.4–3 m) behind the car on a rev-and-drive-off: Quiet 100.7, Normal
    111.9, Sport 113.4, Track 114.3 dB (secondary; Quiet mode also changes more than the valve).
  - Kess-Tech Fat Boy: closed equals stock; open +8–12 dB at full load (Steven 2010).

**Leak area from a radial gap (derived).** A flap of diameter D sitting in a bore with radial clearance c leaves an
annulus of π D c against π D²/4, so the open fraction is 4c/D (shaft bushings not counted):

| Gap c | 50.8 mm (2.0 in) bore | 63.5 mm (2.5 in) | 76.2 mm (3.0 in) |
|---|---|---|---|
| 0.1 mm (0.004 in) | 0.8 % | 0.6 % | 0.5 % |
| 0.25 mm (0.010 in) | 2.0 % | 1.6 % | 1.3 % |
| 0.5 mm (0.020 in) | 3.9 % | 3.1 % | 2.6 % |
| 1.0 mm (0.040 in) | 7.9 % | 6.3 % | 5.2 % |

Industrial seat classes (0.5 / 0.1 / 0.01 %) and the patents' 3–20 % (round nine) stand. Nothing better exists in what
could be opened.

### Proposed change (label, S; owner measurement, S)
- Keep 10 % as an assumption.
- Show the gap it implies: 1.6 mm (0.063 in) round a 63.5 mm flap, from 10 % × 63.5 / 4.
- Let the owner type a feeler-gauge gap in its place.
- Note that the measured +6 dB (Arteon) and the model's +6.1 / +8.3 dB do not decide between 3 % and 10 %. In round
  nine, closed at 3 % read 2.9–4.7 dB below closed at 10 % at the test point.

---

## Sources (opened this pass)

1. UN Regulation No. 41 (MLIT copy), Annex 3 stationary test. https://www.mlit.go.jp/jidosha/un/UN_R041.pdf — procedure, release counted, surface, outlets.
2. E. Pullwitt, S. Redmann, BASt F 48, *Standgeräuschmessung an Motorrädern …*, 2004. https://opus4.hbz-nrw.de/opus45-bast/files/89/F48.pdf — plate vs retest, repeatability, reflection and surface effects.
3. IAI & Acustica for ACEM, *CBA study on Euro 5 sound limits for L-category vehicles*, 2021. https://acem.eu/wp-content/uploads/2021/12/IAI_and_Acustica_-_CBA_study_on_Euro_5_sound_limits_for_L-category_vehicles.pdf — source shares.
4. ACEM, comments on the EC sound-level study (Euro 5), 2018. https://circabc.europa.eu/sd/a/53ceb694-c86a-4217-a045-f90ea7c6147c/Sound%20Level%20Euro%205_ACEM_14Mar2018.pdf — 900 cc −6 dB at source → −2 dB Lurban.
5. H. Steven, *Technische Aspekte* (UBA forum slides), 2010. https://www.umweltbundesamt.de/sites/default/files/medien/377/dokumente/steven.pdf — stationary vs full load, flap silencer.
6. UBA Texte 116/2022, *Analyse der Auswirkungen von Klappenauspuffanlagen*. https://www.umweltbundesamt.de/sites/default/files/medien/479/publikationen/texte_116-2022_analyse_der_auswirkungen_von_klappenauspuffanlagen.pdf — Arteon R values, flap types.
7. SAAQ, *Measurement of exhaust pipe sound pressure levels of stationary motorcycles*. https://saaq.gouv.qc.ca/blob/saaq/documents/publications/motorcycle-exhaust-pipe-sound-measurement.pdf — procedure only (no data).
8. D. Thompson, ICA 2010 p437, trail-bike noise. https://www.acoustics.asn.au/conference_proceedings/ICA2010/cdrom-ICA2010/papers/p437.pdf — no source separation.
9. DUH annex, KTM EXC 300 unrestricted measurements. https://www.duh.de/fileadmin/user_upload/download/Projektinformation/Verkehr/Motorr%C3%A4der/Annex_2_Measurement_of_exhaust_and_noise_emissions_of_an_unrestricted_enduro_motorcycle.pdf — stationary 94.5 / 111.6 dB(A) vs CoC 85 (context only).
10. M.-H. Lu, M. U. Jen, Inter-noise 2014 p70 (re-opened). https://www.acoustics.asn.au/conference_proceedings/INTERNOISE2014/papers/p70.pdf — no numeric shares.
11. Kawasaki Ninja 650R / ER-6f service manual (2005). https://manualmachine.com/kawasaki/er6f2005/2686894-user-manual — valve timing.
12. Kawasaki Versys 650 service manual (2014). https://manualmachine.com/kawasaki/versys650/24297611-service-manual — valve timing.
13. Kawasaki ZX636-B1 / ZX600-K1 service manual 99924-1311-01. https://www.moto4.ru/downloads/Kawasaki ZX636B Service Manual 2003-2004 99924-1311-01.pdf — valve timing.
14. Kawasaki ZX636-C1 service manual (2004). https://manualmachine.com/kawasaki/zx6rninja/209046-service-manual — valve timing.
15. Kawasaki Z1000 ZR1000-A1 service manual (2003). https://manualmachine.com/kawasaki/z1000/209068-service-manual — valve timing.
16. Kawasaki KLX650 service manual (1993). https://manualmachine.com/kawasaki/klr600/17576830-service-manual/ — valve timing.
17. Kawasaki ZX-6RR racing kit manual (manualmachine). https://manualmachine.com/kawasaki/zx6rrracingkit/209074-service-manual — durations (not used).
18. Yamaha, 2020 YZF-R1 GYTR kit manual. https://cdn.yamaha-motor.eu/local_assets/eu/binary/hq/racing/gytr/2020_YZF_R1_Kit%20manual_EN.pdf — event angles, clearances.
19. A. Bevan, G. Wheatley, FSAE intake on a CBR600F2, 2021. https://researchonline.jcu.edu.au/67049/7/67049_Bevan_and_Wheatley_2021.pdf — port depth, cam assumption.
20. *A High Performance Continuously Variable Engine* (GSX-R600 FSAE). https://www.academia.edu/16926835/A_High_Performance_Continuously_Variable_Engine — runner range.
21. Honda R&D Tech. Rev. 24-2 (NSF250R). https://global.honda/en/technical-review/PDF/024-2/024-2_32e.pdf — funnel 26 mm, 5 L airbox.
22. Honda R&D Tech. Rev. 32-2 (125 cc scooter). https://global.honda/en/technical-review/PDF/032-2/32-2_56e.pdf — CFD tract.
23. Honda R&D Tech. Rev. 34-1 (H'ness CB350). https://global.honda/en/technical-review/PDF/034-1/34-1_10e.pdf — no data.
24. Honda R&D Tech. Rev. 13-1 (Watanabe et al., 2001). https://global.honda/en/technical-review/PDF/013-1/013-1_59e.pdf — CAE muffler, relative volume.
25. Honda R&D Tech. Rev. 17-1 (Legend muffler valve, 2005). https://global.honda/en/technical-review/PDF/017-1/017-1_31e.pdf — valve volume only.
26. Honda, 2020 CBR1000RR-R Fireblade press release. https://hondanews.eu/be/fr/motorcycles/media/pressreleases/198208/2020-honda-cbr1000rr-r-fireblade — can −38 %, valve stopper.
27. Ducati, Panigale V4 engine page. https://www.ducati.com/au/en/bikes/panigale/panigale-v4/engine — intake length change, valves.
28. Ducati, 2021 Panigale V4 catalogue. https://ducatipolska.pl/plik/72e9328d8394ab6cecd1f5e0a6c3fb30.pdf — exhaust layout, 214 HP @ 13,000.
29. Ducati, *New Ducati Panigale V4: wonder engineered*. https://www.ducati.com/gb/en/news/new-ducati-panigale-v4-wonder-engineered — power only.
30. Suzuki, 2026 SV650 page. https://www.globalsuzuki.com/motorcycle/smgs/products/2026sv650/ — staggered funnels, 39 mm throttles.
31. US 7,533,645 (variable intake, straddle vehicle). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7533645 — switch rpm.
32. US 6,691,661 (tuned V-twin induction). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6691661 — runner lengths.
33. LP-EGR valve patents US 9,752,687 and US 9,739,241. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9752687 ; https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9739241 — leakage < 2 kg/h, clearances.
34. US 10,598,059 (slotted snap-action valve). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10598059 — qualitative leak.
35. US 7,628,250 B2 (passive valve). https://patents.google.com/patent/US7628250B2/en — no numbers.
36. US 5,676,110 (exhaust brake, offset butterfly). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5676110 — no clearance figure.
37. Exhaust-flap controller application (trea.com). https://trea.com/information/exhaust-flap-for-an-exhaust-system-of-a-motor-vehicle-controller-for-such-an-exh/patentapplication/f9440199-0af1-4d53-ac2a-ffef8f4f9d42 — flaps shut to 4,000 rpm example; no dB.
38. Rheinmetall (Pierburg), car exhaust flaps. https://www.rheinmetall.com/de/produkte/luft-management/exhaust/pkw-abgasklappen — sizes, leakage emphasis.
39. The Mustang Source, 2018 Mustang GT exhaust modes. https://themustangsource.com/?p=23828 — informal mode readings.
40. Feuling, cam specs. https://feulingparts.com/tech/camspecs — 405 cam. Fuel Moto M8 cam specs (images only). https://university.fuelmotousa.com/?p=1186
41. Kawasaki Technical Review 186 (ZX-4R; Ninja 500) and 180 (H2). https://global.kawasaki.com/en/corp/rd/magazine/186/pdf/n186en11.pdf ; https://global.kawasaki.com/en/corp/rd/magazine/186/pdf/n186en12.pdf ; https://global.kawasaki.com/en/corp/rd/magazine/180/pdf/n180en03.pdf — no intake or noise data.
42. Yamaha YZF-R7 technical page. https://global.yamaha-motor.com/jp/design_technology/technical/product/pdf/browse/56ss06.pdf — no engine data.
43. Wikipedia, Yamaha YZF-R6 (rated speeds only). https://en.wikipedia.org/wiki/Yamaha_YZF-R6
44. COMSOL, Bhatia/Mohite motorcycle muffler slides. https://www.comsol.com/paper/download/296821/bhatia_presentation.pdf ; Kawasaki SAE 1999-01-3256 abstract https://papers.sae.org/publications/technical-papers/content/1999-01-3256/ ; van Harselaar 2019 thesis https://researchcommons.waikato.ac.nz/server/api/core/bitstreams/ecc4bdaa-b8dd-4032-a639-a09dc34daa7c/content — no stock volume or TL numbers.
45. Japanese MOE documents on proximity exhaust noise. https://www.env.go.jp/council/content/i_06/05_jisousen17-2-4.pdf ; https://www.env.go.jp/council/former2013/08noise/y081-07/mat04.pdf — no source separation.
46. Repo files reused: validation/absolute-levels/stationary_levels.csv (RDW), validation/motorcycle/maker_static_noise_claims.csv, noise_source_ranking_astrup.csv, inline_six_data.json, validation/rs660-2026/stock_exhaust_research.md, validation/cam-library/*.

Not retrieved (site refused or blocked; not worked around): Cycle World magazine pages (robots), advrider, britbike,
gixxer.com, r1-forum, 600rr.net, kawiforums, 650f.bike, Wikipedia R1, the Honda CBR1000RR 2004 manual on moto4,
Bafu motorcycle measurement PDF, ScienceDirect (1974 high-performance motorcycle silencing paper).

## Could not verify

- Any production motorcycle intake length from valve seat to bellmouth lip, in any class. That includes the R1 YCC-I
  long and short funnel lengths and any velocity-stack length from a maker.
- The checking height behind Kawasaki's valve-timing tables, and any stock cam timing for current 270° twins (RS 660,
  MT-07, Hornet, GSX-8S, Africa Twin), Honda/Yamaha/Suzuki fours (Honda and Suzuki manuals opened print lobe heights
  or scrambled tables), Harley Milwaukee-Eight (images only) and KTM singles. Also cam lifts for the Kawasaki rows.
- A stationary R41 / ISO 5130 reading on a motorcycle with the exhaust or intake masked or ducted away. Also any
  source breakdown at the stationary condition, and how large the snap-off peak is on bikes.
- Reflection from the bike body at the microphone.
- Stock motorcycle silencer or collector-box volumes from a maker, and any measured TL or insertion loss of a stock
  bike system.
- A closed-leakage figure, or a drawn flap-to-bore clearance, for any acoustic exhaust flap (car or bike).
- The compression ratios and throttle sizes marked "assumed" in the §1 table; the M8 rated speed (derived 5,020 rpm
  only).

Left for the next pass: a Japanese-language search of Yamaha and Honda technical reviews for intake funnel lengths
(YCC-I); Kawasaki kit manuals for the timing basis; type-approval information documents (Annex: "description of
the silencer"), which sometimes list volumes; the BASt F 48 annex pages beyond what was read.
