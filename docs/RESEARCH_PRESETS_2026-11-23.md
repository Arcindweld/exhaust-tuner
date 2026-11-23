# Stock-vehicle preset library: verification and new data (2026-11-23)

Data: `validation/preset-data/presets_verified.json`, with its README. The check against the page's presets is
`validation/preset-data/check_presets.py`, and its output is `preset_check.csv`. Nothing in `web/index.html` was edited.

## Summary for the fabricator (one page)

The preset library has a sourced bore and stroke for most engines (PRESET_DATA rounds one and two). What it lacks is
the data the sound and wave models use beyond that: idle speed per engine, cam timing, valve sizes, throttle and runner
sizes, and the stock exhaust layout. It also has a few wrong values. This round checked 123 preset lines against
30 engine records built from 54 sources opened today, and found 35 lines to change.

Ranked changes. Each is tagged by kind, with its benefit and effort (S/M/L):

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Firing order of the six 1985-95 5.0 HO roller-cam presets** (1985 GT, 1986 SEFI, 1993 Cobra, 1994-95 GT, 1994-95 Cobra, the "5.0 HO 302" engine preset). Today they use key `sbf` (1-5-4-2-6-3-7-8). The roller HO uses the 351W order 1-3-7-2-6-5-4-8, which is key `f351`. | new data (fix) | Which cylinders feed which collector, and so the pulse spacing in every header the Headers tab lays out for these cars. In the repo's own F-100 302 check, the stock order against the HO order moved the order-level error from 11.5-13.2 to 17.7-18.3 dB RMS. | S |
| 2 | **2018-20 Mustang GT**: change cc 4,951 to 5,038, add the 93.0 x 92.7 mm bore and stroke, and change the redline from 7,400 to 7,500. | new data (fix) | Displacement, piston speed and the rev range of a very common car. Settles open question (a). | S |
| 3 | **C8 Corvette LT2** (vehicle preset): change cc 6,144 to 6,162 and bore 103.3 to 103.25. Change the redline from 6,500 to 6,600 on both LT2 presets. | new data (fix) | Settles (b). | S |
| 4 | **991.2 Carrera, Carrera S and GTS**: apply 91.0 x 76.4 mm and a redline of 7,500. The US ratings are 370 hp (Carrera) and 420 hp (Carrera S), against the presets' 365 and 414, which are PS figures converted. | new data (fix) | Settles (c). All three presets are still on the estimated geometry today. | S |
| 5 | **Per-preset idle speed** (new field). Today idle comes from the class default (`VTYP`): every sport bike idles at 1,200. The RS 660's service data says 1,400 +/- 100. | new feature | The idle model is the most sensitive part of the sound model (RESEARCH_SOUND_ACCURACY item 2). Each preset gets its own idle where one is sourced. | S-M |
| 6 | **Link presets to the cam library**: the LS1, LS6, LS2, LS3, LS7 and LT4 cams by model year, and the Coyote and 5.0 HO cam data. In CAM_LIB, change LS7 from 210/230 at 120 LSA to 211/230 at 121 LSA. On LS1 and LS6, take off `assumed` for the durations; the straight-up install stays an assumption. | new data | Picking a preset loads its own cam, not the generic one. The V8 video check had to run the LS3 on the generic cam. | M |
| 7 | **Fill missing redlines**: 5.7 HEMI 5,800, 6.4 HEMI 6,400, 3.6 Pentastar 6,400, Coyote Gen 1 and Gen 2 7,000, LS2 6,600. These are 15 preset lines, listed in `preset_check.csv`. | new data | Rev range of the sweeps and the drone screen. | S |
| 8 | **Valve heads, rod and throttle into the `kd` block**: Coyote Gen 1-3 valves and the Gen 3 rod (150.7 mm); LS1/LS2/LS3/LS6/LS7, LT2, LT4 and 6.4 HEMI valves; throttle bores. | new data | The wave simulation stops scaling these from the bore. | S |
| 9 | **Stock exhaust and intake layout fields** (new): header type, catalyst count and size and position, main pipe diameter, valve or flap, runner length, plenum volume. For example, the LT2 has one close-coupled catalyst per bank, 132.1 mm dia x 140 mm (5.20 x 5.51 in), 1.9 L, 210 mm (8.27 in) runners and a 16.0 L plenum. | new feature | A "stock exhaust" starting point on the Sound tab, so a build can be compared with stock. | M |
| 10 | **Owner measurements still needed**: the 2004 Outback manifold (scan the stock front pipe), the RS 660 exhaust (measurement list in validation/rs660-2026), the CBX cam timing and stock head pipes (shop manual pages 6 and 85, and the bike), and whether a 1982-84 5.0 HO preset should use the HO order. | needs an owner measurement | Closes the gaps no published source covers. | S each |

Target not met: the brief asked for 40+ new verified presets. This round has **7 proposed new presets** (section 5) and
verified data for 30 engine records covering 123 existing preset lines. The shared web-search allowance (200 calls per
turn, shared by every agent) ran out early in this round. After that, only pages already found could be opened.
The BMW, Toyota, Nissan, Honda, Subaru-FA, Mazda, VW/Audi, Porsche air-cooled/M96/M97/9A1, Italian exotic and most
motorcycle families were therefore **not reached**. Section 9 lists them, with the source each one needs.

## 1. What the tool has today (checked)

- Presets are `VEH` and `MOTORS` lines in `web/index.html` (from line 21254). The fields used are `cc`, `bore`,
  `stroke`, `cr`, `valves`, `hp`/`hpRpm`, `tq`/`tqRpm`, `red`, `ind` and `eng`. `eng` is an ENGLIB key that carries
  the firing order, the gaps between firings and the bank split. There are also `fo` (a sound class), `src`/`bsSrc`
  and `note`. A few engine presets carry a `kd` block (`vIn`, `vEx`, `portIn`, `rod`, `vtcMax`, `vtecRpm`, `exSide`,
  `exMani`, `studs`). Only about 5 presets have `kd` filled in.
- `applyVehicle()` (around line 23159) sets the idle from `VTYP[v.g][0]`, a default per class: muscle 650, classic 800,
  sport bike 1,200, classic bike 1,000, daily 700. No preset has its own idle.
- The cam: `CAM_LIB` (around line 19470) holds six GM cams (LS3, LS9, LS7, LS6, LS1, LT1). A preset never selects
  one. The builder picks it by hand.
- There is no exhaust-layout or intake-layout field. Stock exhaust facts live only in free-text `note`s, for example
  the 2004 Outback.

## 2. The open questions

**(a) 2018-20 Mustang GT Coyote: 5,038 cc.** Ford of Europe's 2018 sheet: "5038 cc", "93.0 x 92.7 mm", 12.0:1, 450 PS
at 7,000 and 529 Nm at 4,600. WardsAuto: 93.0 x 92.7, 460 hp at 7,000, 420 lb-ft at 4,600, redline 7,500. Ford
Performance's Coyote Technical Reference agrees: Gen 1/2 92.2 x 92.7, Gen 3 93.0 x 92.7, rev limit 7,000 for Gen 1/2
and 7,500 for Gen 3. Check: pi/4 x 9.30^2 x 9.27 x 8 = 5,037.6 cc (307.4 cu in). The bore did grow from 92.2 to
93.0 mm in 2018. The preset's 4,951 is the Gen 1/2 figure. **Use 5,038 cc, 93.0 x 92.7 mm (3.661 x 3.650 in),
red 7,500.** Confidence high (maker data, three sources).

**(b) C8 LT2: 6,162 cc.** GM's 2020 preliminary specs: 4.06 x 3.62 in, 103.25 x 92 mm, 11.5:1, 59 cc chambers.
Check: pi/4 x 10.325^2 x 9.2 x 8 = 6,162.4 cc (376.1 cu in). The vehicle preset's 6,144 matches no source, and its
103.3 is WardsAuto's rounding. **Use 6,162 cc, 103.25 x 92.0 mm (4.065 x 3.622 in).** For the redline, SAE's
Automotive Engineering and EngineLabs give 6,600 and CorvSport gives 6,500. Use 6,600 (medium confidence).

**(c) 991.2 Carrera 3.0: 91.0 x 76.4 mm is right.** The PCNA 911 Carrera T sheet (991.2, same 9A2 engine as the
Carrera) states "2,981 cm3", "91.0 mm", "76.4 mm", 10.0:1, 370 hp at 6,500, 331 lb-ft from 1,700 to 5,000 and a
maximum engine speed of 7,500. Check: pi/4 x 9.10^2 x 7.64 x 6 = 2,981.4 cc. With 76.0 mm the result is 2,965.8,
which is not Porsche's stated displacement. So the 76.0 on three 2017-18 PCNA sheets (parked in round two) is a
misprint. The 2017 Carrera sheet adds boost (0.9 bar Carrera, 1.1 bar S), the exhaust (one main muffler with two
oval tips; the S has two flaps) and the Sport Exhaust flaps opening at about 3,300 rpm. Confidence high.

**(d) Aprilia RS 660.** This was already researched in `validation/rs660-2026/stock_exhaust_research.md` (2026-10-30).
Those sources were not re-opened in this round.
- Idle: 1,400 +/- 100 rpm, from the 2020-24 owner's and service manuals. No 2025 manual was found.
- Firing: 270 deg crankpin offset, so the intervals are 270 / 450 deg (derived). The ENGLIB key `p2_270` already has
  this.
- Stock exhaust: two stainless header pipes, one lambda probe each. They are stepped after the U-bend and merge in a
  short Y at the inlet of one underbelly box, which holds a single-bed three-way catalyst and the silencer. There is
  no exhaust valve. PAIR air injection is fitted, and 2025+ bikes add a post-catalyst probe. No pipe size or length
  is published.
- Throttle bodies: 52 mm on 2025+, 48 mm on 2020-24.

New finding: the page idles this bike at 1,200 (the class default), not 1,400.

**(e) 2004 Outback EJ251 unequal-length manifold: not published.** The manifold dimensions of the naturally
aspirated SOHC car were found in no maker, aftermarket or magazine page. The aftermarket UEL and EL headers found (Tomei,
GrimmSpeed) are for the turbo EJ and give no stock figures. The owner's car is stock up to the rear differential,
so a scan or tape measurement of its front pipe is the only route. List: primary ODs and centreline lengths for
cylinders 1-4, where pipes 1+3 and 2+4 merge, the Y length, the position and size of both catalysts, and the
mid-pipe OD.

**(f) Ford 302: the firing order follows the cam.**
- Standard 289/302 (1968-81 cars, the F-100's 302): 1-5-4-2-6-3-7-8 (Elgin, Speedway, AA1Car, ReRev).
- 5.0 HO with the hydraulic roller cam (1985-95 Mustang): 1-3-7-2-6-5-4-8. Ford Racing's M-6007-F50 and M-6007-B50
  sheets state it for 5.0 H.O. long blocks. MSD's 5.0 distributor instructions say the order "only applies to high
  output 5.0L engines with a hydraulic roller camshaft". Elgin says the roller cams for 1985-89 HO use the 351W order,
  and that swapping cams between HO and standard engines means rewiring the distributor. Ford Racing: the 1985 5.0 HO
  was Ford's first hydraulic roller cam.
- 1982-84 HO (flat tappet): ReRev says the HO order starts in 1982, but the same page contradicts itself. Not settled.
- Stock 1995 Mustang roller cam (F50 sheet): 0.444 in lift, advertised 276 / 266 deg as written, centrelines
  116 / 115 deg, so an LSA of 115.5 (derived). Ford Racing's cam table lists the "5.0L HO" cam as 266 / 266
  advertised. 64 cc chambers, 9.0:1 nominal, valves 1.74 / 1.45 in "production sizes".
- Stock exhaust: AmericanMuscle (a vendor) gives 2.25 in pipe on 1979-2004 Mustangs and a catted H-pipe with mufflers
  ahead of the axle on the 1987-93 GT. No Ford figure was found, and no stock F-100 302 manifold data at all.
- **Correction 1** follows from this. The F-100 validation already uses the HO order, because the owner's engine has
  an HO cam.

**(g) Honda CBX 1000.**
- Engine (Cycle World 1978): 64.5 x 53.4 mm, 1,047 cc (check: 1,046.9), 9.3:1. Four valves per cylinder, 25 mm
  intake and 22 mm exhaust heads. Crank throws in three pairs 120 deg apart, seven mains.
- Carbs: six 28 mm Keihin CVs. Intake tracts are of unequal length, with tube extensions in the airbox to equalise
  them.
- Exhaust: six head pipes into two 3-into-1 collectors, one per side, with mufflers angled up and in.
- Redline: 9,500 (Cycle World 1979).
- Coils: pairs 1-6, 3-4 and 2-5 fire together. Number 1 is on the left as seated. Idle ignition 10 deg BTDC,
  advancing to 42 deg.
- Firing order: the coil pairs fix which cylinders are 360 deg apart, but they fit both 1-5-3-6-2-4 (the tool's `m6`)
  and 1-4-2-6-3-5. The shop manual's page was not readable, so the firing order stays **unverified**.
- Cam timing, lift and head-pipe sizes: **not found**.
- Warm idle: 700 rpm, from a reprinted period test (low confidence). The page uses the class default of 1,000.

**(h) GM LS1 / LS3 / LS7.**

| | LS1 | LS3 | LS7 |
|---|---|---|---|
| Bore x stroke | 3.898 x 3.622 in (99.01 x 92.00 mm) | 4.065 x 3.622 in (103.25 x 92.0 mm) | 104.8 x 101.6 mm (4.125 x 4.000 in) |
| Compression | 10.2:1 | 10.7:1 | 11.0:1 |
| Valves, intake / exhaust | 2.000 / 1.550 in | 2.165 / 1.590 in | 56 / 41 mm (2.20 / 1.61 in), titanium / sodium |
| Cam | by year, in PSI's table (see below) | GM: 204 / 211 at 0.050, 267 / 275 at 0.004, 0.551 / 0.525 in, events at 0.050 IVO 19 ATDC, IVC 43 ABDC, EVO 38 BBDC, EVC 7 BTDC, 1.7 rockers; LSA 117 (PSI, EngineLabs) | GM service cam 12638426: 211 / 230, 0.593 / 0.588 in with 1.8 rockers, LSA 121 (two GM-parts dealers); PSI gives 210 / 230, 0.593 / 0.589, 120.5 |
| Throttle | 78 mm | 90 mm | 90 mm |
| Rev limit | not found | 6,600 (GM) | 7,000 (GM); AutoSpeed says up to 7,100 |
| Stock exhaust | not found | cast iron manifolds, wall about 25 % thinner than the LS2's (GM) | hydroformed 4-into-1 headers with "quad flow" collector flanges, close-coupled catalysts at the header outlets, bi-modal mufflers with vacuum outlet valves (GM, AutoSpeed) |

LS1 cams by year (PSI): 1997-99 Corvette 199 / 207, 0.472 / 0.479, LSA 117; 2000 Corvette 198 / 209,
0.500 / 0.500, 115.5; 2001-04 Corvette and 2001-02 F-body 196 / 208, 0.467 / 0.479, 116; 1998-2000 F-body 198 / 209,
0.498 / 0.497, 119.5.

The tool's CAM_LIB ls3 events equal GM's numbers. Its ls1 and ls6 entries match PSI's 1997-99 and 2002-04 cams.
Its ls7 is one degree short in intake duration and LSA. Stock pipe diameters for the C5 and C6 were **not found**.
Holley's LS table was used only where nothing better was found (LS9), because it has obvious typos (an LS7 intake lift
of 0.359, an LS6 exhaust valve of 2.55).

## 3. Corrections to existing presets

From `preset_check.csv`. Each line names the source. Apply them with a script in the style of `apply.js`; do not edit
by hand.

| Preset(s) | Field | Today | Correct | Source | Conf |
|---|---|---|---|---|---|
| 1985 GT 5.0 HO, 1986 GT SEFI, 1993 Cobra, 1994-95 GT, 1994-95 Cobra, "5.0 HO 302" engine | `eng` | `sbf` | `f351` | fordF50, fordB50, msd8455, elgin302, speedwayfo | high |
| 2018-20 Mustang GT | `cc`, `bore`, `stroke`, `red` | 4951, -, -, 7400 | 5038, 93.0, 92.7, 7500 | ford18eu, fordcoyref, wards18 | high |
| 2021 Mustang Mach 1 | `bore`, `stroke` | - | 93.0, 92.7 | same | high |
| 2011-14 and 2013-14 Mustang GT | `bore`, `stroke` | - | 92.2, 92.7 | fordcoyref, fordA50NA | high |
| 2011-14 F-150, Gen 2 engine, 2015-17 GT | `red` | null | 7000 | fordcoyref | medium |
| 2020+ C8 Stingray (LT2) | `cc`, `bore` | 6144, 103.3 | 6162, 103.25 | gm_c8pre, sae_lt2 | high |
| both LT2 presets | `red` | 6500 | 6600 | sae_lt2, el_lt2 (CorvSport 6500) | medium |
| 991.2 Carrera, Carrera S, GTS | `bore`, `stroke`, `red` | -, -, null | 91.0, 76.4, 7500 | por_carT, por_17car | high (GTS rev limit derived) |
| 991.2 Carrera / Carrera S | `hp`, `tq` | 365 / 332, 414 / 369 | 370 / 331, 420 / 368 (US) | por_carT, por_17car | high |
| 2010-15 Camaro SS manual (LS3) | `bore` | 103 | 103.25 | psi_ls3, gm_c8pre family | high |
| LS2 engine, 2005-07 C6, 2005-06 GTO | `red` | null | 6600 | gm_ls3tech ("same as the LS2") | medium |
| 5.7 HEMI engine, 2011-23 Charger R/T | `red` | null | 5800 | stla20 | high |
| 6.4 HEMI engine, Durango SRT 392, Grand Cherokee SRT, 2023 300C | `red` | null | 6400 | stla20, stla13 | high |
| Grand Cherokee SRT 6.4, Trackhawk 6.2 | `bore`, `stroke` | - | 103.9 x 94.6 / 103.9 x 90.9 | stla13 / stla20 | high |
| 3.6 Pentastar engine, Charger/Challenger SXT | `red` | null | 6400 | stla20 | high |
| RS 660 (both) | idle (new field) | 1200 (class) | 1400 | repo_rs660 | high |
| CBX | idle (new field) | 1000 (class) | 700 | mcs_cbx | low |
| CAM_LIB ls7 | dur, LSA | 210 / 230, 120 | 211 / 230, 121 | gmpm_ls7c, hawks_ls7c | medium |

Checked and right as they are:
- Coyote order 1-5-4-8-6-3-7-2.
- FE 428 and Boss 429 on `sbf`: FE and 385-series both use 1-5-4-2-6-3-7-8.
- Modular 4.6/5.4/5.8 on `f351`.
- Voodoo 1-5-4-8-3-7-2-6.
- All Gen III HEMI presets on `sbc`: 1-8-4-3-6-5-7-2 is the Gen III order.
- The LS and LT order 1-8-7-2-6-5-4-3.

Minor, not worth a change: the 392's stroke is 94.6 on the 2013 sheet and the Holley crate page, and 94.5 on the 2020
sheet. 94.6 gives 6,416.6 cc against the stated 6,417, and 94.5 gives 6,409.8. The 2012-14 SRT8 and 2023 300C presets
carry 6,424 cc, which no opened source gives.

## 4. New engine data (all in the JSON)

- **Coyote Gen 1-4.**
  - Valve heads: 37.0 / 31.0 mm (Gen 1), 37.3 / 31.8 (Gen 2), 37.7 / 32.0 (Gen 3).
  - Valve lift: 12 / 12 mm (Gen 1), 13 / 13 (Gen 2), 14 / 14 (Gen 3). The Gen 1 crate sheet says 12 / 11.
  - Total cam duration: 260 / 263 deg (crate sheets; lift point not stated).
  - Gen 3 rod: 150.7 mm (5.933 in).
  - Throttle: single 80 mm (Gen 1-3), twin 80 mm (Gen 4).
  - Exhaust: stainless tubular headers (Gen 2-4).
- **3.7 Cyclone and 2.3 EcoBoost.** The 3.7 has cast iron manifolds. The 2.3 has a 3-port manifold cast into the head.
  Ratings are on the 2016 and 2026 sheets.
- **LS family.** LS2 and LS6 cams by year, with valve sizes and throttles. LT4: 189 / 223 at 0.050, 0.492 / 0.551 in,
  LSA 120, valves 2.126 / 1.590, 87 mm throttle (PSI).
- **LT2.**
  - Valves 54.0 / 40.4 mm.
  - Exhaust lift 14.0 mm, up from 13.5 on the LT1.
  - Runners 210 mm (8.27 in), equal length. Plenum 16.0 L. Throttle 87 mm.
  - Catalysts: one per bank, 132.1 x 140.0 mm, 1.9 L.
  - Headers: stainless 4-into-1 tubular per SAE and Hagerty. EngineLabs says iron 4-2-1 on the base car, so the two
    sides disagree; use tubular.
- **Gen III HEMI.**
  - Rev limits: 5,800 (5.7), 6,400 (6.4), 6,200 (Hellcat), 6,500 (Redeye).
  - Exhaust: dual close-coupled catalysts and a dual 2.75 in exhaust. The Hellcat's is straight-through with
    electronic valves.
  - 392 valves: 54.3 / 42.0 mm.
  - Induction airflow: 1,048 cfm (Hellcat), 1,130 cfm (Redeye).
  - 392 active runners: long below 4,800 rpm (enthusiast source, low confidence).
- **Pentastar 3.6.** 96.0 x 83.0 mm, 10.2:1, 303 hp at 6,350, 268 lb-ft at 4,800, 6,400 limit.
- **Crate.** LSX376-B15 and LSX454: full cam, valve and rpm sheets (Chevrolet Performance).

## 5. Proposed new presets (all fields sourced)

1. 2018-19 Porsche 911 Carrera T (991.2): 2,981 cc, 91.0 x 76.4, 10.0:1, 370 hp at 6,500, 331 lb-ft at
   1,700-5,000, red 7,500, twin turbo at 0.9 bar (por_carT).
2. 2015-17 Ford Mustang V6 (3.7): 3,727 cc, 95.5 x 86.7, 10.5:1, 300 hp at 6,500, 280 lb-ft at 4,000, cast iron
   manifolds (ford16us).
3. 2020 Dodge Challenger R/T 5.7 manual: 375 hp at 5,150, 410 lb-ft at 4,300, red 5,800 (stla20).
4. 2020 Dodge Challenger R/T 5.7 automatic: 372 hp at 5,200, 400 lb-ft at 4,400 (stla20).
5. 2020+ Corvette C8 Stingray, standard exhaust (LT2): 490 hp at 6,450, 465 lb-ft at 5,150 (el_lt2, sae_lt2).
6. LSX376-B15 crate (engine-only list) (chev_lsx).
7. LSX454 crate (engine-only list) (chev_lsx).

## 6. Fields the tool lacks that the models need, and an import plan

The previous docs say the models need these fields:
- the idle model needs the warm idle speed (RESEARCH_SOUND_ACCURACY, item 2 and part 3);
- the valve-timing lookup needs cam events, so builders don't have to type EVO (RESEARCH_TOOLS_AND_USABILITY B5);
- the wave simulation needs valve heads, lift and rod length (PRESET_DATA section 1);
- the drone, catalyst and muffler models need the stock exhaust geometry and catalyst volumes (RESEARCH_EXHAUST_DESIGN,
  SOUND_VIDEO_CHECK);
- the induction model needs throttle size, runner length and plenum volume (RESEARCH_INTAKE).

Proposed keys. Extend `kd` so `applyVehicle()` reads them the way it already reads `vIn` and `rod`:

| Key | Unit | Fills | Records with data now |
|---|---|---|---|
| `idle` | rpm | `s-idle`, `i-idle`, the idle model (fallback: class default) | RS 660, CBX (low) |
| `camLib` or `cam:{at:'050'\|'004'\|'total', dur:[i,e], lift:[i,e], lsa, ivo, ivc, evo, evc}` | deg, in | 4-Stroke cam fields, Headers `h-evo` | LS1/LS2/LS3/LS6/LS7/LT4 by year, Coyote (total duration), 5.0 HO |
| `vIn`, `vEx` (exists) | mm | `f-vdi`, `f-vde` | Coyote Gen 1-3, LS family, LT2, 392, CBX |
| `rod` (exists) | mm | `f-rod` | Coyote Gen 3 |
| `tb:{n, d}` | mm | Intake tab throttle | Coyote, LS, LT2, LT4 |
| `runner`, `plenum` | mm, L | Intake tab | LT2 |
| `exStock:{mani, primD, primL, cats:[{d,L,V,pos}], pipe, xover, muffler, valve}` | mm / in / L | Sound tab "stock exhaust" starting point | LT2 (cats), LS7, LS3, Coyote, HEMI (pipe and cats), 991.2, RS 660, CBX (layout only) |
| `gaps` | deg | ENGLIB already supports it; only needed for odd-fire engines | none new |

Import plan, in priority order:
1. The firing-order fix and the three displacement and geometry fixes (section 3, the first eight rows). Write them
   as `research.json` entries through `rs.js add`, so `apply.js` and `presetdata_ui.js` carry them. The `eng` change
   needs a one-line extension to apply.js, because today it writes only bore, stroke, cr, valves and red.
2. The missing redlines (section 3), with `apply.js` (it already writes `red` where it is null). Overwriting the two
   wrong redlines (7,400 and 6,500) needs an explicit override flag.
3. The `idle` key, with its fallback to VTYP, and the RS 660 value. Add a test that the RS 660 preset sets
   `s-idle` = 1,400.
4. Valves, rod and throttle into `kd` for the LS, Coyote, LT2 and HEMI presets.
5. A per-preset cam link (`camLib`) for the GM presets. Add an LS2 and an LT4 entry to CAM_LIB, and the LS7 fix.
6. The `exStock` fields and the Sound tab's "start from stock" button. This is the largest piece. Begin with the LT2
   and the RS 660, where the layout is known best.
7. The new presets (section 5).

Each step should keep `presetdata_ui.js` passing and add a pin for the changed values.

## 7. How to validate

- Run `python3 -I validation/preset-data/check_presets.py` after applying. The flags for applied rows should
  disappear, and none should be added.
- Run `node tools/validation/presets/apply.js --check` and `(cd web && node tests/presetdata_ui.js)`. These were not
  run in this round, because the machine was reserved for build agents.
- Firing-order fix: rerun the F-100 302 case. Its HO-order rows should be unchanged, because it already uses the HO
  order. Also check that the 1986 GT preset's Headers tab collector groups change to the 1-3-7-2-6-5-4-8 pairing.
- Owner measurements: the Outback front pipe and the RS 660 exhaust (measurement lists in sections 2e and d). The
  CBX's cam card is in the shop manual.

## 8. Sources (all opened 2026-11-23; quality in brackets)

Each line gives the id used in the JSON, the author, the title, the year, the quality and the URL.

- `ford18eu` Ford of Europe, "2018 Ford Mustang technical specifications (EU)", 2018 (maker data). https://media.ford.com/content/dam/fordmedia/Europe/documents/productReleases/Mustang/2018Ford_Mustang_Tech_Spec_EU.pdf
- `wards18` WardsAuto, "'18 Ford Mustang (test drive, spec box)", 2018 (magazine). https://wardsauto.com/test-drives-new-vehicles/-18-ford-mustang
- `fordcoyref` Ford Performance, "Coyote Technical Reference (Gen 1 / Gen 2 / Gen 3 comparison)", n.d. (maker data). https://www.performanceparts.ford.com/download/PDFS/Coyote Technical Reference2.pdf
- `ford16us` Ford Motor Co., "2016 Ford Mustang tech specs", 2015 (maker data). https://media.ford.com/content/dam/lincolnmedia/lna/us/product/2016/2016-Ford-Mustang-Tech-Specs.pdf
- `ford26us` Ford Motor Co., "2026 Mustang technical specs", 2025 (maker data). https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Mustang_Technical_Specs.pdf
- `fordA50NA` Ford Racing, "Instruction sheet M-6007-A50NA 5.0L 4V TiVCT crate (2011 Mustang based)", n.d. (maker data). https://www.performanceparts.ford.com/download/instructionsheets/FordInstShtM-6007-A50NA.pdf
- `fordA50NAB` Ford Performance, "Instruction sheet M-6007-A50NAB 5.0L Gen 3 Aluminator NA (2018-22)", 2021 (maker data). https://performanceparts.ford.com/download/instructionsheets/IS_M-6007-A50NAB_100121.PDF
- `fordM50C` Ford Performance, "M-6006-M50C 2018-21 Mustang 5.0 Coyote 460 hp long block", n.d. (maker data). https://performanceparts.ford.com/part/M-6006-M50C
- `jegsM50C` JEGS, "Ford Performance M-6007-M50C Coyote 5.0L Gen III crate engine", n.d. (reputable vendor). https://www.jegs.com/i/Ford+Performance/397/M-6007-M50C/10002/-1
- `fordF50` Ford Racing, "M-6007-F50 5.0L H.O. engine instructions, page 2 (manual site copy)", n.d. (maker manual (hosted by manual site)). https://www.manualsdir.com/manuals/103250/ford-m-6007-f50.html?page=2
- `fordB50` Ford Racing, "Instruction sheet M-6007-B50/B51/XE3/XB3 5.0L H.O. long block", n.d. (maker data). https://performanceparts.ford.com/download/instructionsheets/FordInstShtM-6007-B50.pdf
- `fordcams` Ford Racing, "Ford Racing camshaft specifications (catalogue table)", n.d. (maker data). https://www-performanceparts.app.ford.com/download/pdfs/FordRacingCamshaftSpecs.pdf
- `fordtips` Ford Racing, "Engine building tips and specs", n.d. (maker data). https://PerformanceParts.Ford.com/download/pdfs/EngineBuildingTipsSpecs.pdf
- `elgin302` Elgin Industries, "Engine details: Ford 302 CID (5.0L) gas 1968-01, camshaft high performance", n.d. (reputable vendor (cam maker catalogue)). https://catalog.elginind.com/engine/ford/camshaft-high-performance/d4527cfd-fc44-4fbc-9d6d-30e55468595d
- `msd8455` MSD Ignition, "Installation instructions 8455 (Ford 5.0 distributor)", n.d. (reputable vendor). https://images.carid.com/msd/items/pdf/8455-frm28626-installation-instructions.pdf
- `msd99` MSD Ignition (via CJ Pony Parts), "Distributor installation instructions", n.d. (reputable vendor). https://www.cjponyparts.com/media/images/install-pdf/install_dist99.pdf
- `speedwayfo` Speedway Motors, "Engine firing order 1-8-4-3-6-5-7-2: GM, Ford, Mopar and more", n.d. (reputable vendor). https://www.speedwaymotors.com/the-toolbox/engine-firing-order-1-8-4-3-6-5-7-2-gm-ford-mopar-and-more/145781
- `aa1car` AA1Car, "Ford firing orders", n.d. (secondary). https://aa1car.com/library/ford_firing_orders.htm
- `rerev49` ReRev, "Ford 4.9L firing order", n.d. (secondary (internally inconsistent)). https://rerev.com/firing-orders/ford/4-9l/
- `am_exh` AmericanMuscle, "Understanding Mustang exhaust systems", n.d. (reputable vendor). https://www.americanmuscle.com/Customer-Service-Pages/understanding-mustang-exhaust-systems.html
- `gm_c8pre` GM (press release reproduced by Corvette Action Center), "2020 Corvette preliminary specifications", 2019 (maker data (reproduced)). https://corvetteactioncenter.com/specs/c8-corvette/2020-corvette/press-release-2020-corvette-preliminary-specifications.html
- `el_lt2` EngineLabs, "The new 2020 Corvette LT2 engine", 2019 (magazine). https://www.enginelabs.com/?p=250281
- `sae_lt2` SAE Mobility Engineering (Automotive Engineering), "More sting for the Stingray", 2019 (engineering magazine). https://www.mobilityengineeringtech.com/component/content/article/49025-more-sting-for-the-stingray
- `hag_lt2` Hagerty, "How the mid-engine Corvette's LT2 V-8 improves on the LT1", 2019 (magazine). https://www.hagerty.com/media/?p=6332
- `corvsport` CorvSport, "2020 Corvette specifications", n.d. (secondary (enthusiast site)). https://www.corvsport.com/2020-corvette-specifications/
- `psi_ls1` PSI Conversion, "LS guide: LS1", n.d. (reputable vendor). https://psiconversion.com/tech/ls_guide/ls1
- `psi_ls6` PSI Conversion, "LS guide: LS6", n.d. (reputable vendor). https://psiconversion.com/tech/ls_guide/ls6.html
- `psi_ls2` PSI Conversion, "LS guide: LS2", n.d. (reputable vendor). https://psiconversion.com/tech/ls_guide/ls2.html
- `psi_ls3` PSI Conversion, "LS guide: LS3", n.d. (reputable vendor). https://psiconversion.com/tech/ls_guide/ls3.html
- `psi_ls7` PSI Conversion, "LS guide: LS7", n.d. (reputable vendor). https://psiconversion.com/tech/ls_guide/ls7.html
- `psi_lt4` PSI Conversion, "LT guide: LT4", n.d. (reputable vendor). https://www.psiconversion.com/tech/lt_guide/lt4.html
- `holley_ls` Holley, "Gen III / Gen IV LS engine specs, dimensions and engine history", n.d. (reputable vendor (table has typos)). https://www.holley.com/blog/post/gen_iii_gen_iv_ls_engine_specs_dimensions_and_engine_history/
- `gm_ls3tech` GM (technical feature reproduced by Corvette Action Center), "Ruthless pursuit of power: in-depth look at the 2008 Corvette LS3, page 6", 2007 (maker data (reproduced)). https://corvetteactioncenter.com/specs/c6/2008/ls3_page6.html
- `el_ls3x3` EngineLabs, "LS3 x 3: comparing three performance cams on the engine dyno", n.d. (magazine). https://www.enginelabs.com/?p=59556
- `gm_ls7` GM (Corvette Action Center reproduction), "2006 Corvette Z06 LS7 engine", 2005 (maker data (reproduced, preliminary ratings)). https://corvetteactioncenter.com/specs/c6/2006/z06/ls7.html
- `autospeed7` AutoSpeed, "GM's LS7 7-litre V8", 2005 (magazine). https://autospeed.com.au/cms/A_111318/printArticle.html
- `gmpm_ls7c` GM Performance Motor, "Chevrolet LS7 camshaft 12638426", n.d. (reputable vendor (GM parts dealer)). https://gmperformancemotor.com/parts/12638426.html
- `hawks_ls7c` Hawks Motorsports, "GM Performance 7.0L factory LS7 camshaft 211/230 .593/.588 121 LSA", n.d. (reputable vendor). https://www.hawksmotorsports.com/gm-performance-7-0l-factory-ls7-camshaft-211-230-593-588-121-lsa/
- `chev_lsx` Chevrolet Performance, "Compare LSX engines", n.d. (maker data). https://www.chevrolet.com/performance/crate-engines/compare-lsx-engines
- `stla20` FCA US (Stellantis), "2020 Dodge Challenger and Challenger SRT specifications", 2020 (maker data (hosted copy)). https://a3.myautoworld.com/wp-content/uploads/2020/08/2020_DG_Challenger_ChallengerSRT_Specs.pdf
- `stla13` Chrysler Group, "2013 SRT Challenger specifications", 2012 (maker data). https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/specs/2013_SRT_DodgeChallenger_SP.pdf
- `mct392` MuscleCarsAndTrucks, "Apache HEMI 392 6.4 L V8 information", n.d. (magazine (enthusiast)). https://www.musclecarsandtrucks.com/engines/apache-hemi-392-6-4-liter-v8-information-specs-details-applications-facts/
- `holley392` Holley, "Mopar Performance 392 / 6.4L 485 HP HEMI crate engine 68303090AA", n.d. (reputable vendor). https://www.holley.com/products/discontinued_product/parts/68303090AA
- `por_carT` Porsche Cars North America, "911 Carrera T technical specifications (PCNA18_0997)", 2018 (maker data). https://newsroom.porsche.com:443/dam/jcr:5f199493-a856-4873-86c9-25fe706fdc6d/PCNA18_0997_us.pdf.PDF
- `por_17car` Porsche Cars North America, "2017 911 Carrera and Carrera S (PCNA18_0115)", 2016 (maker data). https://download.newsroom.porsche.com/dam/jcr:29e27626-6871-4885-93cc-cb48d10b76b9/PCNA18_0115_us.pdf
- `por_c4` Porsche AG newsroom, "New all-wheel-drive sports cars (991.2 Carrera 4 / Targa 4)", 2016 (maker data). https://newsroom.porsche.com/en/products/porsche-new-all-wheel-sports-cars-11469.html
- `por_992cab` Porsche AG newsroom, "911 Carrera Cabriolet data sheet (992)", n.d. (maker data (labels misaligned in the PDF text)). https://newsroom.porsche.com/dam/jcr:412f84c4-3a17-4aba-8758-987d495f473f/911%20Carrera%20_Carrera%20Cabv2.pdf
- `cw78cbx` Cycle World, "Honda CBX (April 1978)", 1978 (magazine). https://magazine.cycleworld.com/article/1978/4/1/honda-cbx
- `cw79cbx` Cycle World, "Cycle World Test: Honda CBX (January 1979)", 1979 (magazine). https://magazine.cycleworld.com/article/1979/1/1/honda-cbx
- `mcs_cbx` MotorcycleSpecs (reprinting a period magazine test), "Honda CBX 1000 1978", n.d. (secondary). https://www.motorcyclespecs.co.za/model/Honda/honda_cbx1000-78.htm
- `cbxclub7` CBX Club (excerpt of a period technical article), "Dave's page: CBX part 7", n.d. (secondary (club)). https://www.cbxclub.com/davespage/cbx-7.html
- `cbxvalve` CBX Club, "Valve adjustment notes (valve.pdf)", n.d. (secondary (club)). https://www.cbxclub.com/protect/valve.pdf
- `repo_rs660` this repository, "validation/rs660-2026/stock_exhaust_research.md (2026-10-30; cites Aprilia owner's manual, 2021 service manual excerpt, EPA certification data)", 2026 (prior repo research, sources not re-opened this round). validation/rs660-2026/stock_exhaust_research.md
- `repo_outback` this repository, "web/index.html preset note for the 2004 Outback 2.5i (Edmunds 2004 spec sheet; 2005 Outback owner's manual specifications page)", 2026 (prior repo research, sources not re-opened this round). web/index.html

## 9. Not found, not verified, or not reached

- **The search allowance ran out mid-round** (the 200-call cap shared by all agents in the turn). These families
  could not be researched: BMW S54/S65/S58/N54/B58; Toyota 2JZ/1JZ/3S/2GR/1UZ; Nissan RB/VQ/VR/SR; Honda B/K/F/J;
  Subaru EJ257/FA; Mitsubishi 4G63/4B11; Mazda 13B/BP/Skyactiv; VW/Audi EA888/VR6/2.5 TFSI; Porsche 3.2/3.6
  air-cooled, M96/M97, 9A1; Ferrari, Lamborghini and McLaren; Ducati, Harley, Triumph, Yamaha (crossplane R1),
  Kawasaki, Suzuki; air-cooled VW; Datsun L-series. Most of them have a maker sheet already listed in
  `tools/validation/presets/research.json` (BMW press attachments, Subaru media PDFs, Honda news, Nissan news, Audi
  media, the Toyota UK Supra sheet). Re-opening those for valves, rev limit, exhaust and intake is the fastest next
  step.
  *Pass 2 (2026-11-23): reached BMW, Toyota/Lexus, Nissan, Honda/Acura, Subaru, Mitsubishi, Mazda, Porsche 9A1/M96/M64,
  Audi 5.2 V10, Ducati, Harley Revolution Max, Triumph, Yamaha, Kawasaki and Datsun L24; still not reached are listed
  in the follow-up section at the end.*
- **Not retrieved:**
  - Ford's 2021 Mustang tech specs (robots.txt unreadable).
  - Summit Racing (bot wall).
  - JEGS spec PDF (client error).
  - Chevrolet's LS3 engine page (client error); `chevrolet.com/performance/crate-engines/ls3` was not on the
    allowlist, nor were the BMW press attachments.
  - The Honda CBX shop manual on ManualsLib (the specification pages did not render).
  - The Dodge Garage HEMI quick-reference guides (redirect to a news index).
- **Not published anywhere found:**
  - Stock primary lengths and diameters for any car here (Coyote, LS, LT2, HEMI, 302, EJ251).
  - RS 660 pipe and catalyst sizes.
  - CBX head-pipe sizes and cam timing.
  - LT2 cam durations ("we don't have specific cam timing figures").
  - Coyote cam durations at a stated lift, and VCT ranges in degrees.
  - Idle speeds for every car engine here (the service manuals were not reached).
- **Unverified and left so:**
  - The CBX firing order (two orders fit the coil pairs).
  - The 1982-84 5.0 HO firing order.
  - The Gen 4 Coyote firing order (Ford's reference stops at Gen 3).
  - ~~The 2.3 EcoBoost firing order (assumed 1-3-4-2).~~ Closed in pass 2 at medium confidence: 1-3-4-2.
  - ~~The 6.2 Boss order (the preset uses `f351`; no source opened).~~ Closed in pass 2 at medium confidence:
    1-5-4-8-6-3-7-2 (key `coy`), two secondary sources.
  - The bank angle of the Windsor and LS (90 deg, not restated in an opened source).
- **Rated power:** the LS3's 430 hp at 5,900 / 424 lb-ft at 4,600 was not re-checked against a GM sheet (Holley says
  436 / 428).

---

## Follow-up 2026-11-23 pass 2

Data: the same files. `build_presets.py` has a new block, "Follow-up pass 2", with 53 records. 48 of them are new
engine records. The other 5 end in `-p2` and add only new fields to an engine that pass 1 already covered (2.3
EcoBoost, Gen 4 Coyote, CBX, UR V8, EJ257). The JSON now holds 83 records and 121 sources. `check_presets.py` was
rerun, unchanged: 235 preset lines are matched, 89 of them with a flag. Pass 1 matched 123 lines and flagged 35.
Nothing in `web/index.html` was edited.

### Summary for the fabricator (pass 2)

**Counts.** 48 new verified engine records. 45 of them cover presets the page already has. 3 are data for proposed
new presets (Datsun 240Z L24, Porsche 911 Carrera 3.2, third-generation KTM 1290 Super Duke R).
- **Proposed corrections to existing presets: 51 preset lines.** That is 10 key changes (9 firing order, 1 firing
  interval), 10 redlines, 7 missing bore/stroke and 33 per-preset idle speeds. Some lines carry more than one.
- **New presets proposed: 2 complete** (Datsun 240Z, Carrera 3.2) **and 2 partial** (Street Triple S 660, KTM 1290
  Super Duke R 2020+).

The pass 1 counts (35 lines, 7 new presets) are separate and unchanged.

Ranked changes:

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Toyota UZ V8 firing order.** The four 1UZ/3UZ presets (1UZ-FE and 3UZ-FE engines, GS 400, GS 430) use key `toyv8`, which is the UR order 1-8-7-3-6-5-4-2. The UZ order is **1-8-4-3-6-5-7-2** (Toyota's 2UZ-FE New Car Features page and Haltech's 1UZ page). Add a key `toyuz` with that order and the same banks [[1,3,5,7],[2,4,6,8]]. The 2UR presets are right as they are (Toyota 1UR-FE document, medium for the 2UR). | new data (fix) | Pulse order into each 4-into-1 collector of a popular swap engine. | S |
| 2 | **Ford 6.2 Boss firing order.** Two presets (the 6.2 Boss engine and the 2010-14 SVT Raptor) use `f351` (1-3-7-2-6-5-4-8). F150 Hub and ReRev both give **1-5-4-8-6-3-7-2**: key `coy`. Medium confidence, because no Ford document was found. | new data (fix) | Same as #1, for the Raptor and Super Duty. | S |
| 3 | **Revolution Max 1250 (Pan America) firing interval.** The preset uses `mv60` (300-420 deg). The engine has 30 deg offset crankpins in a 60 deg V. Motorcycle.com calls the result a "90-degree firing order". Derived: 360 - (60 + 30) = 270 and 360 + 90 = 450, so the gaps are **270-450**, the `mv90` rhythm. Add a key `mv60o30` with `gaps:[270,450]`, or point the preset at `mv90`. | new data (fix) | The twin's beat, which carries most of its sound. | S |
| 4 | **Per-preset idle, 33 lines with a source.** Examples: B58 660; 2JZ-GE 700 and 2JZ-GTE 650; K20A2/A3 700; FA20 650 (MT); EJ257 700; 4G63 850; 4B11 700; NA Miata 1.8 850 (MT); 997.2 680; 996.2 700; 964 880; ZX-10R 2011-15 1,100; R1 2015+ 1,300. The page uses one class default (JDM/Euro 800, bikes 1,200). The full list is in `preset_check.csv`. | new feature (the `idle` key from pass 1 item 5) | Idle sound and the idle-firing frequency. For example, a 964 at 880 against the default 800 is a 10 % error in the idle firing tone. | S |
| 5 | **Redlines.** Fill: Z3 M Euro (S54) 8,000; 997.2 Carrera and S 7,500; 1199 Panigale 12,000; 350Z Rev-up 7,000; 350Z HR 7,500; Pan America 9,500 (medium). Check: the VQ35DE presets carry 6,600, but Haltech gives a 6,500 limit (medium; corrected 2026-11-23 pass 3: Nissan's 2006 press kit gives 6,600 for the non-Rev-up DE, so keep 6,600). The M2 Competition (S55) carries 7,000, but BMW's S55 manual says the engine runs to 7,600 (medium; corrected 2026-11-23 pass 3: BMW's M2 Competition release gives a 7,600 redline, so change the preset to 7,600). | new data | Sweep range and the drone screen. | S |
| 6 | **Bore and stroke for the 7 presets missing them**: 2JZ-GE (86 x 86 mm, 3.386 x 3.386 in), 4B11 (86 x 86), NA Miata 1.8 (83.0 x 85.0 mm, 3.268 x 3.346 in). | new data | Piston speed and the wave model. | S |
| 7 | **Valve, VANOS, catalyst and exhaust data for the BMW M and turbo sixes** (S54, S65, S85, N54, N55, S55, S58), from BMW's own technical-training manuals. Examples: S54 valves 35 / 30.5 mm with 12 mm lift and stainless manifolds with an integral catalyst on each bank; S65 4-into-1 per bank with a metal catalyst about 20 cm (7.9 in) downstream and a 35 L final muffler; N55 catalyst 2.7 L in two 125 mm (4.92 in) bricks. | new data (`kd`, `exStock`) | Wave-model inputs and the stock-exhaust starting point for the most common Euro presets. | S-M |
| 8 | **Cam events and port timing** where the maker publishes them: 4G63 (Evo VIII) 17/59/57/15; 4B11 MIVEC ranges; 9A1 3.6 19 ATDC / 62 / 40 / 3 BTDC; L24 16/52/54/14; RENESIS port timing for both the 6-port and 4-port engines. | new data (`cam` key) | Valve-timing lookup without typing EVO (RESEARCH_TOOLS B5). | S |
| 9 | **NSX C30A/C32B firing order label.** Service data gives 1-4-2-5-3-6. The presets use `v6b` (Buick numbering, 1-6-5-4-3-2). Both fire alternate banks every 120 deg, so the collector timing per bank is the same. Only the cylinder labels in the Headers tab change. | new data (label fix) | Correct cylinder numbers on Honda builds. | S |
| 10 | **New presets.** Datsun 240Z L24 (FIA homologation form: 83 x 73.7 mm, 9.0:1, valves 42 / 33 mm, lift 10.5 mm, twin side-draught carburettors, cast-iron manifold, 150 PS JIS at 6,500). Porsche 911 Carrera 3.2 (enthusiast source only, medium). | new data | Two classic platforms the shop is likely to see. | S |

Checked and right as they are:
- S65 1-5-4-8-7-2-6-3 (`bmw8`).
- S85 and first-generation R8 5.2 V10 at 90/54. BMW states 72 deg common pins; Audi states a common-pin crank with
  ignition at alternating 54 and 90 deg.
- RB26 1-5-3-6-2-4.
- VQ35 1-2-3-4-5-6 at 60 deg.
- FA20 1-3-2-4.
- 4G63 and 4B11 1-3-4-2.
- 9A1 1-6-2-4-3-5.
- Desmosedici Stradale Twin Pulse 90-200-90-340. This is derived from the 70 deg pin offset, the 90 deg V and the
  second pin firing 290 deg after the first.
- Street Triple 765 1-2-3.

On the Kawasaki ZX-10R, Kawasaki's 1-2-4-3 is the tool's 1-3-4-2 run backwards: the same pairs (1&4, 2&3) and the
same 180 deg spacing. It is not a change.

### Findings by family (numbers, both units where they are dimensions)

**Ford (open questions from pass 1)**
- **6.2 Boss.**
  - Firing order 1-5-4-8-6-3-7-2 (f150hub62, rerev62; medium).
  - 4.015 x 3.74 in (102 x 95 mm), 9.8:1.
  - SOHC, 2 valves per cylinder, two plugs per cylinder.
  - 411 hp at 5,500 and 434 lb-ft at 4,500 (Raptor).
  - ReRev's text on cylinder numbering reads like GM boilerplate. ReRev's Mustang page also gives the Coyote as
    1-3-7-2-6-5-4-8, which Ford's reference contradicts. ReRev is therefore treated as low quality on its own.
- **2.3 EcoBoost.** 1-3-4-2 (ReRev Mustang page; the 2008 Fusion 2.3 Duratec service data). Medium. No change needed.
- **Gen 4 Coyote.**
  - Firing order: still no source. aa1car's Coyote line covers 2011-2022, Haltech covers Gen 1, and Ford's Gen 4
    media page and SAE's 2023 article do not state it.
  - New: the Gen 4X crate has a single 80 mm (3.15 in) throttle and 460 hp at 7,000 rpm. The Gen 4 has twin 80 mm
    throttles.
  - The left-hand exhaust flange now has the 5.2 pattern; the right-hand one is as Gen 3.
  - The Dark Horse uses GT500 forged rods.
- **1982-84 5.0 HO.** Not found. aa1car, ReRev and Haltech do not cover it, and the forum pages failed to load. It
  remains an owner question: a flat-tappet HO keeps the 1-5-4-2-6-3-7-8 order unless it was converted.

**Honda CBX.**
- Pazon's ignition sheet confirms three pickups and three coils, for cylinders 1&6, 2&5 and 3&4. It gives 10 deg BTDC
  at idle and 41 deg full advance at 8,000 rpm.
- No source opened states the order. A CBXpress forum member gives 1-5-3-6-2-4 but says he "can't confirm"
  how it was derived. Two owners say it is not in the service manual. ManualsLib's shop manual shows only its table of
  contents.
- Derived: with the stock six-into-two exhaust (1-2-3 left, 4-5-6 right), both candidate orders (1-5-3-6-2-4 and
  1-4-2-6-3-5) put a pulse into each collector every 240 deg. So the open question does not change the stock-exhaust
  sound prediction. It matters only for a 6-into-1 layout.

**BMW** (training manuals, maker manual quality)
- **S54** (3,246 cc, 87 x 91 mm / 3.425 x 3.583 in, 11.5:1).
  - Valves 35 / 30.5 mm (1.378 / 1.201 in), lift 12 mm (0.472 in).
  - VANOS spread: intake 70-130 deg, exhaust 83-128 deg.
  - 8,000 rpm. Six individual throttles.
  - Two stainless manifolds with integral catalysts (US). Dual channel to a 40 L muffler with 4 outlets.
  - 333 bhp at 7,900, 355 Nm at 4,900.
- **S65.**
  - Firing order 1-5-4-8-7-2-6-3, cross-plane crank, bore spacing 98 mm (3.86 in).
  - 8,400 rpm (7,000 at a standstill).
  - VANOS: intake 72-130, exhaust 81-129. Eight individual throttles.
  - 4-into-1 per bank. A close-coupled metal catalyst about 20 cm (7.9 in) behind each manifold, then a main catalyst.
  - Shared front silencer, 35 L final muffler.
- **S85.**
  - 90 deg V, five pins at 72 deg.
  - 92 x 75.2 mm (3.622 x 2.961 in), 8,250 rpm, ten throttles.
  - Stainless hydroformed equal-length 5-into-1 manifolds, 0.8 mm (0.031 in) wall, one near-engine catalyst per bank.
  - 500 bhp at 7,750, 520 Nm at 6,100.
- **N54 and N55** (both 84 x 89.6 mm / 3.307 x 3.528 in, 10.2:1).

  | | Valves (in / ex) | Lift (in / ex) | VANOS range (in / ex) | Turbo |
  |---|---|---|---|---|
  | N54 | 31.4 / 28 mm | 9.7 / 9.7 mm | 55 / 45 deg | two parallel turbos (cylinders 1-3 and 4-6), 0.8 bar |
  | N55 | 32 / 28 mm | 9.9 / 9.7 mm | 70 / 55 deg | one twin-scroll turbo, cylinders 1-3 and 4-6 to separate scrolls |

  The N55 has a single near-engine catalyst of 2.7 L (1.2 + 1.5 L bricks, 125 mm / 4.92 in diameter) and no underbody
  catalyst.
- **S55.**
  - Valves 32 / 28 mm, lift 9.9 / 9.7 mm, opening period 255 / 261 deg.
  - Two mono-scroll turbos, one per three cylinders. Close-coupled and underbody catalysts on each bank.
  - PWM flaps, centre and rear silencers.
  - 425 hp at 5,500-7,300, 406 lb-ft at 1,850-5,500.
- **S58** (84 x 90 mm / 3.307 x 3.543 in, 9.3:1).
  - Valves 30.1 / 28.5 mm, lift 9.9 / 9.7 mm, opening period 273.5 / 262.3 deg.
  - Two mono-scroll turbos, one close-coupled catalyst per bank, flaps in the outer tailpipes.
  - "Rated engine speed 7,500" appears once, but the presets carry 7,200. Not resolved, so not used. (corrected 2026-11-23 pass 3: BMW's M3/M4 release and the G80/G82 training manual both give 7,200 as the maximum engine speed; the presets are right.)
- **B58 (B58B30M1, TU).** Idle 660 rpm. Maximum 6,500 rpm, 7,000 for 15 s on overboost. Exhaust manifold integrated in
  the head. 335 hp. The idle is applied to all B58 presets at medium confidence.

**Toyota / Lexus**
- **2JZ-GE.**
  - 86 x 86 mm (3.386 x 3.386 in), 10.0:1, 220 hp at 5,800, 210 lb-ft at 4,800.
  - Idle 700 +/- 50, 10 deg BTDC.
  - Cam lobe height: intake 44.57-44.67 mm, exhaust 44.77-44.87 mm.
- **2JZ-GTE.** 8.5:1, 320 hp at 5,600, 315 lb-ft at 4,000, idle 650 +/- 50, two-way twin turbo.
- **UZ.** 1-8-4-3-6-5-7-2, 90 deg V, bank offset 21 mm, bore pitch 105.5 mm. Compression ratio by 1UZ generation:
  10.0 / 10.4 / 10.5:1.
- **UR (1UR-FE document).** 1-8-7-3-6-5-4-2. Its valve-timing ranges belong to the 4.6 truck engine and are not
  applied to the 2UR.

**Nissan**
- **VQ35DE / HR.**
  - 60 deg V, 1-2-3-4-5-6, 95.5 x 81.4 mm (3.760 x 3.205 in).
  - Haltech limits: 6,500 (DE), 7,000 (Rev-up), 7,500 (HR). The HR has twin throttles.
  - The owner's manuals refer the idle to the hood label, so no idle number.
- **RB26DETT.** 1-5-3-6-2-4, six individual throttles, 8.5:1 (R34).

**Honda / Acura**
- **F20C.**
  - 87 x 84 mm (3.425 x 3.307 in), 11.0:1, 9,000 limit.
  - VTEC at about 6,000 rpm (the release also says 5,850).
  - 5.5 L intake chamber. 4-2-1 stainless header, one metal catalyst, pre-chamber and two silencers.
  - 240 hp at 8,300, 153 lb-ft at 7,500.
- **F22C1.** 87 x 90.7 mm (3.425 x 3.571 in), redline 8,000, limit 8,200, 237 hp at 7,800, 162 lb-ft at 6,800.
- **K20Z1.** VTEC at 5,800, intake cam phasing range 50 deg, 70 mm (2.76 in) tailpipe, 201 hp at 7,800.
- **K20A2/K20A3.**
  - Idle 700 +/- 50 with no electrical load. With load: 780 (K20A2) and 720 (K20A3).
  - The K20A paper gives valves of 35 / 30 mm (1.378 / 1.181 in).
- **B18C1 (1998).** VTEC at 4,400, dual-stage intake opening above 5,800, 170 hp at 7,600.
- **NSX.** 1-4-2-5-3-6.
- **CBR1000RR 2006-07.** Idle 1,200 +/- 100.

**Subaru**
- **FA24F (2022 WRX).** 94 x 86 mm (3.701 x 3.386 in), 10.6:1, twin-scroll turbo at 12.0 psi, 271 hp at 5,600,
  258 lb-ft at 2,000-5,200.
- **FA20DIT.** 15.9 psi, 268 hp at 5,600.
- **EJ257 (2020 STI).** 16.2 psi, 310 hp at 6,000, 290 lb-ft at 4,000-5,200, quad outlets. Idle 700 +/- 100
  (2007 STI service data).
- **FA20 (2012 BRZ service manual).** 1-3-2-4, 12.5:1, idle 650 (MT) / 700 (AT), 200 hp at 7,000.
- **FA24D.** 12.5:1, 228 hp at 7,000, direct and port injection.
- Subaru's spec sheets give no redlines.

**Mitsubishi**
- **4G63 (Evo VIII workshop manual).**
  - 1-3-4-2, idle 850 +/- 100, 5 deg BTDC.
  - Valve timing 17 BTDC / 59 ABDC / 57 BBDC / 15 ATDC.
  - Applied to the IV-IX presets at medium confidence; the IX has MIVEC.
- **4B11 (Evo X workshop manual).**
  - 86 x 86 mm, 9.0:1, 1-3-4-2, idle 700 +/- 100.
  - MIVEC ranges: IVO 10-35 BTDC, IVC 62-37 ABDC, EVO 44-9 BBDC, EVC 0-35 ATDC.

**Mazda**
- **RENESIS (Mazda Technical Review 2003).** 654 cc x 2, 10.0:1, side exhaust ports, dual-wall exhaust manifold.

  | Version | Primary intake | Secondary intake | Auxiliary intake | Exhaust |
  |---|---|---|---|---|
  | 6-port | 3 ATDC / 65 ABDC | 45 ATDC / 36 ABDC | 38 ATDC / 50 ABDC | 50 BBDC / 3 ATDC |
  | 4-port | 3 ATDC / 60 ABDC | 12 ATDC / 45 ABDC | none | 40 BBDC / 3 ATDC |

  - The text extraction of the table was garbled, so the columns were matched by pattern (medium).
  - The 6-port primary port area is 10.11 cm2 (1.567 sq in).
  - The 2011 US sheet gives 9,000 (manual, 232 hp at 8,500) and 7,500 (automatic, 212 hp at 7,500).
- **NA Miata 1.8 (BP).**
  - 83.0 x 85.0 mm (3.268 x 3.346 in), 9.0:1.
  - Idle 850 +/- 50 (MT) and 800 +/- 50 (AT), 10 deg BTDC.
  - Cam lobe height: intake 44.094 mm, exhaust 44.600 mm.

**Porsche**
- **9A1 (997.2 Carrera / S data sheet).**
  - Firing order 1-6-2-4-3-5. Fuel cut-off at 7,500.
  - Idle 680 +/- 80 (3.6) and 680 +/- 40 (3.8).
  - Valves 39.5 / 34.2 mm (3.6) and 41.8 / 36.1 mm (3.8).
  - Intake lift 10.5 / 3.6 mm (two-stage), exhaust lift 10.35 mm. VarioCam Plus, 40 deg.
  - 3.6 timing 19 ATDC / 62 ABDC / 40 BBDC / 3 BTDC.
- **996.2 3.6.** Idle 700 +/- 40.
- **964 3.6.** Idle 880 +/- 40 (warm).
- **Carrera 3.2.** 95 x 74.4 mm (3.740 x 2.929 in), 9.5:1, US 207/217 bhp at 5,900. Enthusiast site only.

**Audi 5.2 FSI (2009 R8).**
- Common-pin crank firing at 54/90, banks offset 18.5 mm.
- 12.5:1, 8,700 rpm (26.9 m/s piston speed).
- Cam phasing 42 deg on each of the four cams. Tumble flaps, two vacuum-operated exhaust sound flaps, dry sump.
- 525 PS at 8,000, 530 Nm at 6,500.

**Motorcycles**
- **Desmosedici Stradale 1103.**
  - 70 deg pin offset, engine rotated back 42 deg, 81 x 53.5 mm, 14.0:1.
  - Elliptical throttles, two injectors per cylinder, variable-length intake.
  - 4-2-1-2 exhaust with two catalysts.
- **1199 Panigale.** 112 x 60.8 mm, 12.5:1, 195 hp at 10,750, maximum 12,000 rpm.
- **Revolution Max 1250.** 105 mm (4.13 in) bore, 13:1, VVT on both cams with a 40 deg range, "peak RPM" 9,500,
  150 hp.
- **ZX-10R 2011-15.** 76 x 55 mm, 13.0:1, idle 1,050-1,150.
- **YZF-R1 2015+.** Idle 1,200-1,400.
- **YZF-R6 2017.** 13.1:1 (EU).
- **Street Triple 765.** 77.99 x 53.38 mm, 12.54:1, 1-2-3 with cylinder 1 on the left. The 660 is 76 x 48.48 mm.
- **KTM 1290 Super Duke R 2022.** Two catalysts, stainless primary and secondary silencers, 140 Nm.

**Classics**
- **Datsun L24 (FIA form 3023).** See ranked item 10. The idle of 750-800 rpm is a forum figure (low confidence).
- **Air-cooled VW (Type 2 1200/1600 shop manual).**
  - The OCR is too garbled to use for the 1600.
  - The 1500 (51 bhp) valve timing reads 7.5 BTDC / 37 ABDC / 44.5 BBDC / 4 ATDC.
  - Kept out of the JSON as unreliable.

### What the tool does today (checked)

- ENGLIB keys read at web/index.html lines 8708-8758 and 21560-22327.
- `toyv8` is the UR order and is used by the UZ presets.
- `v6b` is the Buick 90 deg order and is used by the NSX.
- `mv60` is 300/420 and is used by the Pan America.
- `f351` is used by the 6.2 Boss.
- `v10b` is 90/54, used by the S85 and the R8 V10. Correct for the BMW and the first R8. The later Huracan/R8 even-fire
  question was not checked.

### How to validate

- Apply through `research.json` and `apply.js`, as in pass 1 section 6. Rerun `check_presets.py`: the
  firing-order, redline and bore flags of applied lines should clear.
- After adding `toyuz`, `hnsx` and the Revolution Max gaps, check the Headers tab collector groups on the GS 400 and
  NSX presets.
- Idle: once the `idle` key exists, pin B58 = 660, 964 = 880 and ZX-10R = 1,100 in `presetdata_ui.js`.

### Sources opened in pass 2

All were opened on 2026-11-23; quality is in brackets. Pages opened that gave nothing usable are listed under "could
not verify" below.

- `pazon_cbx` Pazon Ignition, "Honda CBX electronic ignition fitting instructions (HONDACBX.pdf)", n.d. (reputable vendor (ignition maker)). https://pazon.com/media/com_eshop/attachments/HONDACBX.pdf
- `cbxpress` CBXpress forum, "Firing order thread (viewtopic p=10775)", n.d. (secondary (forum; no source given)). https://cbxpress.com/forum/viewtopic.php?p=10775
- `ml_cbx79` ManualsLib, "Honda 1979 CBX shop manual (table of contents only rendered)", n.d. (maker manual (pages not readable)). https://www.manualslib.com/manual/1052059/Honda.html
- `rerev62` ReRev, "Ford 6.2L firing order", n.d. (secondary (same site gives a wrong Coyote order on its Mustang page)). https://rerev.com/firing-orders/ford/6-2l/
- `rerevmust` ReRev, "Ford Mustang firing orders", n.d. (secondary (lists the Coyote as 1-3-7-2-6-5-4-8, which Ford's reference contradicts)). https://www.rerev.com/firing-orders/ford/mustang/
- `f150hub62` F150 Hub, "Ford 6.2L V-8 specs and information", n.d. (secondary (enthusiast site)). https://www.f150hub.com/specs/ford-6.2.html
- `haltech_coy` Haltech, "Coyote V8 5.0L engine (knowledge base)", n.d. (reputable vendor (ECU maker)). https://support.haltech.com/portal/en/kb/articles/coyote-engine
- `wm_fusion23` workshop-manuals.com (ALLDATA-type data), "2008 Ford Fusion AWD L4-2.3L firing order specification", n.d. (secondary (service-data copy; 2.3 Duratec, not EcoBoost)). https://workshop-manuals.com/ford/fusion_awd/l4-2.3l/maintenance/tune-up_and_engine_performance_checks/firing_order/component_information/specifications/
- `fp_gen4` Ford Performance, "Ford Performance Parts Gen 4 Coyote engines (media room, April 2024)", 2024 (maker data). https://www.fordracing.com/articles/enthusiasts/media-room/2024/4/ford-performance-parts-gen-4-coyote-engines
- `sae_s650` SAE Automotive Engineering, "Automotive Engineering, September 2023, p. 20 (2024 Mustang)", 2023 (engineering magazine). https://nxtbook.com/smg/sae/23AE09/index.php?startid=20
- `audi_r8_09` Audi AG (media center), "The Audi R8 5.2 FSI quattro: engine", 2009 (maker data). https://www.audi-mediacenter.com/en/the-audi-r8-5-dot-2-fsi-quattro-2559/engine-2602
- `bmw_st709` BMW of North America, "ST709 4th Generation M3 Complete Vehicle (technical training)", 2007 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST709%204th%20Generation%20M3%20Complete%20Vehicle.pdf
- `bmw_m3press` BMW Group PressClub, "The new V8 power unit for the BMW M3", 2007 (maker data (EU figures)). https://www.press.bmwgroup.com/usa/article/detail/T0017778EN_US/the-new-v8-power-unit-for-the-bmw-m3
- `bmw_st1926` BMW of North America, "ST1926 S58 Engine (reference manual)", 2019 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1926%20S58%20Engine.pdf
- `bmw_st1404` BMW of North America, "ST1404 S55 Engine", 2014 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1404%20S55%20Engine.pdf
- `bmw_st1853` BMW of North America, "ST1853 B58TU Engine", 2018 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1853%20B58TU%20Engine.pdf
- `bmw_st916` BMW of North America, "ST916 N55 Engine (with N54 comparison tables)", 2009 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST916%20N55%20Engine.pdf
- `bmw_st613` BMW of North America, "ST613 2007 NG6 Engines (N54)", 2006 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST613%202007%20NG6%20Engines.pdf
- `bmw_st041` BMW of North America, "ST041 E46 M Complete Vehicle (S54)", 2000 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST041%20E46%20M%20Complete%20Vehicle.pdf
- `bmw_st505` BMW of North America, "ST505 E60 M5 Complete Vehicle (S85)", 2005 (maker manual). https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST505%20E60%20M5%20Complete%20Vehicle.pdf
- `toy_ncf97` Toyota Motor Corp. (hosted copy), "1997 Supra New Car Features, appendix specification tables", 1996 (maker manual (hosted copy)). https://personal.tcu.edu/blucas/carstuff/supra/misc/Supra1997Manual/1997%20New%20Car%20Features.pdf
- `toy_rm97` Toyota Motor Corp. (hosted copy), "1997 Supra repair manual: torque and service specifications", 1996 (maker manual (hosted copy)). https://personal.tcu.edu/blucas/carstuff/supra/misc/Supra1997Manual/Torque%20&%20Service%20Specifications.pdf
- `toy_ml_gte` Toyota NCF page on ManualsLib, "Supra: Engine - 2JZ-GTE engine (page 78)", n.d. (maker manual (hosted copy)). https://www.manualslib.com/manual/788055/Toyota-Supra.html?page=78
- `haltech_1uz` Haltech, "1UZ-FE engine (knowledge base; 1UZ/2UZ/3UZ)", n.d. (reputable vendor (ECU maker)). https://support.haltech.com/portal/en/kb/articles/1uz-fe-engine
- `toy_ncf2uz` Toyota Motor Corp. (hosted copy), "Land Cruiser 100 New Car Features: 2UZ-FE engine proper, p. 66", n.d. (maker manual (hosted copy)). https://lc100e.github.io/pdf/ncf/ncf147e/m_eg_0066.pdf
- `toy_1ur` Toyota Motor Corp. (training material, forum attachment), "1UR-FE technical info: engine general", n.d. (maker manual (hosted on a forum)). https://clublexus.com/forums/attachments/gx-2nd-gen-2010-2023/478116d1558982761-1ur-fe-technical-info-1ur-fe-engine-general.pdf
- `nis_om03` Nissan (via ManualOwl), "2003 Nissan 350Z owner's manual, p. 203 (specifications)", 2002 (maker manual). https://www.manualowl.com/am/Nissan/2003-350Z/Manual/861?page=203
- `nis_om08` Nissan (via ManualOwl), "2008 Nissan 350Z owner's manual, p. 282 (specifications)", 2007 (maker manual). https://www.manualowl.com/am/Nissan/2008-350Z/Manual/912?page=282
- `haltech_vq` Haltech, "VQ35DE engine (knowledge base)", n.d. (reputable vendor (ECU maker)). https://support.haltech.com/portal/en/kb/articles/vq35de-engine
- `haltech_rb` Haltech, "RB20/25/26 engine (knowledge base)", n.d. (reputable vendor (ECU maker)). https://support.haltech.com/portal/en/kb/articles/rb-engine
- `hon_tr12` Honda R&D, "Honda R&D Technical Review vol. 12 no. 2: K20A i-VTEC engine", 2000 (maker data (engineering paper)). https://global.honda/en/technical-review/PDF/012-2/012-2_45e.pdf
- `hon_s2k00` American Honda, "Honda S2000 powertrain (press release)", 1999 (maker data). https://hondanews.com/en-US/releases/release-5cf69ff7f30a01d81cc648004c34c870-honda-s2000-powertrain
- `hon_s2k08` American Honda, "2008 Honda S2000 powertrain (press release)", 2007 (maker data). https://hondanews.com/en-US/releases/release-07a7799dcde4e371e483d2004c34be71-2008-honda-s2000-powertrain
- `acu_int98` American Honda, "1998 Acura Integra powertrain (press release)", 1997 (maker data). https://hondanews.com/en-US/releases/release-438ef13b4299374e27316c004c34c98a-1998-acura-integra-powertrain
- `acu_rsx06` American Honda, "2006 Acura RSX powertrain (press release)", 2005 (maker data). https://hondanews.com/en-US/releases/release-156d5d1a7637acd0dcfdc2004c34c192-2006-acura-rsx-powertrain
- `arhq_rsx04` autorepairshq (service-data copy), "2004 Acura RSX L4-2.0L idle speed testing and inspection", n.d. (secondary (service-data copy)). https://manuals.autorepairshq.com/Acura/2004/RSX%20L4-2.0L/Repair%20and%20Diagnosis/Maintenance/Tune-up%20and%20Engine%20Performance%20Checks/Idle%20Speed/Testing%20and%20Inspection
- `wm_nsx91` workshop-manuals.com (service-data copy), "1991 Acura NSX V6-3.0L DOHC firing order", n.d. (secondary (service-data copy)). https://workshop-manuals.com/acura/nsx/v6-3.0l_dohc/powertrain_management/ignition_system/firing_order/component_information/specifications/
- `hon_om06cbr` American Honda, "2006 CBR1000RR owner's manual", 2005 (maker manual). https://owners.honda.com/assets/OWNERLINK/model/own_man/powersports/2006/2006_CBR1000RR.pdf
- `sub_wrx22` Subaru of America, "2022 WRX specifications", 2021 (maker data). https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/attachments/2022_WRX_Specs-FINAL.pdf
- `sub_brz25` Subaru of America, "2025 BRZ specifications", 2024 (maker data). https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/specs/2025_BRZ_Specs_-_FINAL.pdf
- `sub_wrx20tc` Subaru of America, "2020 WRX trim comparison (subaru.com)", 2019 (maker data). https://www.subaru.com/services/vehicles/pdf/trimComparison/2020/WRX
- `sub_wrx18` Subaru of America, "2018 WRX specifications", 2017 (maker data). https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/specs/2018_WRX_specs-FINAL15112017.pdf
- `wm_sti07` workshop-manuals.com (service-data copy), "2007 Impreza WRX STI F4-2.5L DOHC turbo idle speed", n.d. (secondary (service-data copy)). https://workshop-manuals.com/subaru/impreza_wrx_sti/f4-2.5l_dohc_turbo/maintenance/tune-up_and_engine_performance_checks/idle_speed/system_information/specifications/
- `sub_brz12sm` Subaru (service manual overview, FT86CLUB copy), "2012 BRZ service manual overview", 2012 (maker manual (hosted copy)). https://www.slideshare.net/slideshow/2012-brz-service-manual-overview/16751192
- `mit_wsm_e8` Mitsubishi Motors (hosted by EvoScan), "Workshop manual group 11A engine mechanical, 4G63 (Evolution VIII)", n.d. (maker manual (hosted copy)). https://evoscan.com/wp-content/uploads/simple-file-list/Manuals/Evo8/GR00003800-11A.pdf
- `mit_wsm_ex` Mitsubishi Motors (hosted by EvoScan), "Workshop manual group 11A engine mechanical, 4B11 (Evolution X)", n.d. (maker manual (hosted copy)). https://evoscan.com/manuals/EvoX/10_GS41EVO_MMNA_SM/GR00003000-11A.pdf
- `maz_tr03` Mazda Motor Corp., "Mazda Technical Review 2003 no. 2: RENESIS", 2003 (maker data (engineering paper)). https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2003/files/2003_no002.pdf
- `maz_rx811` Mazda North American Operations, "2011 RX-8 specifications", 2010 (maker data). https://insidemazda.mazdausa.com/wp-content/uploads/2017/02/2011-RX-8-Specifications.pdf
- `bofi_mx596` Mazda (hosted by BOFI Racing), "1996 MX-5 Miata engine workshop manual with tolerances, 1.8", 1995 (maker manual (hosted copy)). https://media.bofiracing.com/uploads/2020/04/MX5-Miata1996_engine_workshop-manual-including-tolerances-1.8.pdf
- `wm_mx596` workshop-manuals.com (service-data copy), "1996 MX-5 Miata L4-1.8L DOHC idle speed", n.d. (secondary (service-data copy)). https://workshop-manuals.com/mazda/mx-5_miata/l4-1.8l_dohc/powertrain_management/fuel_delivery_and_air_induction/idle_speed/system_information/specifications/
- `chrisar_mx594` chrisar.neocities.org (service-data copy), "1994 MX-5 Miata service adjustment specifications", n.d. (secondary (service-data copy)). https://chrisar.neocities.org/Manuals/specs.pdf
- `wm_996_02` workshop-manuals.com (service-data copy), "2002 911 Carrera (996) F6-3.6L idle speed", n.d. (secondary (service-data copy)). https://workshop-manuals.com/porsche/911_carrera_coupe_(996)/f6-3.6l/maintenance/tune-up_and_engine_performance_checks/idle_speed/system_information/specifications/
- `wm_964_90` workshop-manuals.com (service-data copy), "1990 911 Carrera 2 F6-3600cc idle speed", n.d. (secondary (service-data copy)). https://workshop-manuals.com/porsche/911_carrera_2_coupe/f6-3600cc_3.6l_sohc/powertrain_management/tune-up_and_engine_performance_checks/idle_speed/system_information/specifications/
- `por_9a1sheet` Porsche AG (technical data sheet, forum attachment), "997 (MA1.02) and 997 S (MA1.01) engine technical data", n.d. (maker data (hosted on a forum)). https://rennlist.com/forums/attachments/997-turbo-forum/542670d1307479630-i-give-up-need-an-expert-9a1-vs-9a1-turbo-997carrera-specs.pdf
- `stutt_32` Stuttcars (N. Dellis), "Porsche 911 Carrera 3.2 (1984-1989) specifications", 2021 (secondary (enthusiast site)). https://stuttcars.com/?p=447181
- `duc_ds` Ducati Motor Holding, "Desmosedici Stradale (engine page)", n.d. (maker data). https://www.ducati.com/us/en/company/product-innovation/engines/desmosedici-stradale
- `duc_om1199r` Ducati (via ManualOwl), "2014 Superbike 1199 Panigale R owner's manual, technical data p. 283", 2013 (maker manual). https://manualowl.com/am/Ducati/2014-Superbike%201199%20Panigale%20R/Manual/10293?page=283
- `mc_revmax` Motorcycle.com, "More than you probably wanted to know about the Harley-Davidson 1250 Revolution Max engine", 2020 (magazine). https://www.motorcycle.com/features/more-than-you-probably-wanted-to-know-about-the-harley-davidson-1250-revolution-max-engine.html
- `kaw_om13` Kawasaki (hosted by CycleChaos), "2013 Ninja ZX-10R ABS owner's manual", 2012 (maker manual (hosted copy)). https://www.cyclechaos.com/images/3/3d/2013_Kawasaki_Ninja_ZX-10R_ABS_owners_manual.pdf
- `kaw_om15` Kawasaki (via ManualOwl), "2015 Ninja ZX-10R owner's manual, p. 11", 2014 (maker manual). https://www.manualowl.com/am/Kawasaki/2015-NINJA%20ZX-10R/Manual/10142?page=11
- `yam_om15r1m` Yamaha (via ManualMachine), "2015 YZF-R1M owner's manual", 2014 (maker manual (hosted copy)). https://manualmachine.com/yamaha/yzfr1m2015/15771486-user-manual
- `yam_r6eu17` Yamaha Motor Europe (hosted by ZA Bikers), "2017 YZF-R6 technical specifications (EU)", 2017 (maker data (hosted copy)). https://www.zabikers.co.za/wp-content/uploads/2017/07/2017_YAM_YZF600R6_EU_TECHNSPECS_final.pdf
- `tri_oh_st` Triumph Motorcycles, "Street Triple owner's handbook 3855672-EN (12.2019)", 2019 (maker manual). https://cdn.shopify.com/s/files/1/0345/2492/1988/files/Street_Triple_Owners_Handbook_3855672EN.pdf
- `ktm_1290_22` KTM, "1290 Super Duke R 2022 technical specifications", 2022 (maker data). https://www.ktm.com/en-nz/models/naked-bike/ktm-1290-super-duker2022/technical-specifications.html
- `fia_3023` FIA (Nissan homologation), "Recognition form no. 3023, group 3: Datsun Sports 240Z (L24)", 1970 (maker data (homologation form, OCR)). https://historicdb.fia.com/sites/default/files/car_attachment/1601076601/homologation_form_number_3023_group_3.pdf
- `czc_l24` Classic Z Car Club forum, "Need 240 (L24) tune up specs", n.d. (secondary (forum, unattributed)). https://www.classiczcars.com/forums/topic/19613-need-240-l24-tune-up-specs-please
- `samba_t2` Volkswagen (hosted by TheSamba), "Type 2 1200/1600 shop manual (OCR)", n.d. (maker manual (OCR garbled)). https://www.thesamba.com/vw/archives/manuals/type2_1200_1600_shop_manual/type2_1200_1600_shop_manual.pdf

### Could not verify (after pass 2)

Closed in pass 2:
- ~~6.2 Boss firing order~~ (medium).
- ~~2.3 EcoBoost firing order~~ (medium).
- ~~families not reached: BMW, Toyota, Nissan, Honda, Subaru, Mitsubishi, Mazda, Porsche 9A1/M96/M64, Audi V10, Ducati,
  Harley Revolution Max, Triumph triples, Yamaha R1/R6, Kawasaki ZX-10R, Datsun L~~ (partly; see below).

Still open:
- **Firing orders:**
  - Honda CBX: two candidates, and the collector timing is the same for both.
  - 1982-84 5.0 HO.
  - ~~Gen 4 Coyote~~ (closed in pass 3: 1-5-4-8-6-3-7-2, Ford Performance Dark Horse R manual).
  - Harley V-Rod Revolution 1130 crank offset.
  - Later Audi/Lamborghini 5.2 even-fire.
- **Idle speeds still not found:**
  - All Nissan engines (the owner's manuals refer to the hood label).
  - RB26.
  - S54/S65/S85/N5x/S5x (the BMW manuals refer to TIS).
  - Ducati, Harley Milwaukee-Eight (the H-D service site denied access), Triumph, KTM, BMW S1000RR.
  - 2JZ engine presets in the swap class already use 700. The Supra vehicle presets do not.
  - Ford, GM and Mopar engines (as in pass 1).
- **Not reached:**
  - Toyota ~~3S-GE/GTE~~ (partly), 2GR (only Lotus ratings), ~~1JZ~~ (partly), ~~G16E~~. See pass 3.
  - Nissan VR38 idle (still open), ~~SR20, KA24~~ (firing order, KA24E idle; bore/stroke still open).
  - ~~Honda J-series and L15 turbo~~ (J32/J35 from Acura sheets; L15B7).
  - Subaru EJ205/207 (still open), ~~EJ255~~ (ratings only).
  - ~~Mazda 13B-REW, Skyactiv 2.0~~; Skyactiv 2.5 and MZR still open.
  - ~~VW/Audi EA888 generations, VR6 FSI, 2.5 TFSI, 4.2 V8 FSI~~; the 15 deg R32 VR6 (BFH/BUB) and the 4.2 BBK still open.
  - ~~Porsche M97 and the GT3 4.0~~ (997.1 Carrera S from a magazine; 997.2 GT3, 991.2 GT3 RS, 992 GT3 from Porsche).
  - Air-cooled VW: bore and displacement only (magazine); compression, timing and idle still open.
  - ~~Harley Milwaukee-Eight~~ (idle, throttle, geometry), Sportster 1200 Evo (geometry, carb); Evolution 1340 still open.
  - ~~Yamaha MT-07/MT-09~~ (890 only; 847 still open).
  - ~~Suzuki GSX-R600/750/1000R and SV650~~ (spec pages; idle still open).
  - ~~Honda Africa Twin~~ (CRF1100L).
  - ~~KTM 690~~ (2016 690 Duke, medium).
  - ~~BMW boxers and S1000RR~~ (R 1250, S 1000 RR current model).
- **Not retrieved or empty:**
  - Audi media pages for the R8 and TT RS before a search surfaced them.
  - archive.org BMW mirrors (redirect not allowed).
  - Ford F-150 firing-order pages on ricksfreeautorepairadvice (client error).
  - JEGS spec PDF (client error).
  - Stangnet threads (client error).
  - The H-D service information site (access denied).
  - The Ducati Polska PDF (no text layer).
  - The CBX shop manual (ManualsLib page 33 shows only the table of contents).
  - 2017 CBR1000RR owner's manual (numbers dropped by a font encoding).
  - Street Triple handbook idle (not in the handbook).
- **Conflicts left open:**
  - ~~S58: "rated engine speed 7,500" against the presets' 7,200~~ (closed in pass 3: 7,200).
  - B58 variants other than the M1.
  - ~~S55 in the M2 Competition~~ (closed in pass 3: 7,600 redline).
  - ~~VQ35DE: 6,600 in the preset, 6,500 from Haltech~~ (closed in pass 3: 6,600, Nissan).
  - S85 compression ratio: 12:1 in the statistics table; the garbled M5 table may read 11:1.

Search use in pass 2: 48 web searches, about 80 pages opened, 67 sources cited.

## Follow-up 2026-11-23 pass 3

Data: the same files. `build_presets.py` has a new block, "Follow-up pass 3", with 50 records: 46 new engine records
and 4 records ending in `-p3` that settle open conflicts. The JSON now holds 133 records and 182 sources.
`check_presets.py` was rerun, unchanged: 298 preset lines are matched (235 before), 97 with a flag (89 before).
Nothing in `web/index.html` was edited.

### Summary for the fabricator (pass 3)

**Counts.** 46 new verified engine records. 35 cover presets the page already has (63 preset lines); 11 are data for
proposed new presets (Acura TL J32/J35 in two years, 1JZ-GTE, G16E-GTS, EJ255, VW VR6 FSI 3.2/3.6, Audi 4.2 FSI,
VW 1600, 997.1 Carrera S, Sportster 1200 Evolution, Africa Twin CRF1100L). Of the 46, 10 rest only on a magazine,
enthusiast or vendor source (13B-REW, SR20DET, SR20DE and KA24DE firing order, KA24E idle, 997.1 Carrera S, 690 Duke,
790 Duke, Sportster, VW 1600); most of their values carry medium confidence.
- **Proposed corrections to existing presets: 28 preset lines.** 1 redline change, 2 missing redlines, 2 missing
  bore/stroke, 3 idle speeds, and compression ratios on 25 lines where the preset has none (some lines carry more
  than one). Plus 1 line to check (2023+ S 1000 RR compression).
- **Conflicts settled: 4** (S58, M2 Competition, VQ35DE, Gen 4 Coyote firing order). Still open: S85 compression,
  Ford 6.2 firing order from a Ford document.

The pass 1 and pass 2 counts are separate and unchanged.

Ranked changes:

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **2019-21 M2 Competition (S55): redline 7,000 to 7,600.** BMW's own release says "a redline of 7,600 rpm". The S55 engine preset already has 7,600. | new data (fix) | Sweep range and drone screen on a common Euro car. | S |
| 2 | **Conflicts settled, no change needed:** S58 7,200 is right (BMW M3/M4 release and the G80/G82 training manual both say 7,200; the 7,500 in ST1926 is not the limit). VQ35DE 6,600 is right (Nissan 2006 kit: 6,600 for the non-Rev-up DE, 7,000 Rev-up manual). Gen 4 Coyote 1-5-4-8-6-3-7-2 (key `coy`) is right (Ford Performance Dark Horse R manual). | new data | Removes three "medium" flags from the brief. | S |
| 3 | **Per-preset idle**: Milwaukee-Eight 107 **850 rpm** (H-D tech brief; the page uses the bike default 1,200, a 41 % error in the idle firing tone); KA24E 750 +/- 50 (medium); Royal Enfield 650 1,200 +/- 100 (same as the default, now sourced). | new feature (the `idle` key) | Idle sound of the most common big-twin preset. | S |
| 4 | **Compression ratios on 25 lines that have none**: VR38DETT 9.0 (3 lines); 13B-REW 9.0 (medium); ND2 2.0 13.0; 2.5 TFSI 10.0 (3 lines); EA888 Gen 1-2 9.6 (Mk6 GTI US); EA888 Gen 3 9.6 (Mk7 GTI, medium) and 9.3 (Golf R, S3 8V, Gen 3 engine preset, medium); 991.2 GT3 / Speedster / 4.0 engine 13.3; GSX-R750 K8 12.5; GSX-R1000R 13.2; 790 Duke 12.7; S 1000 RR 2019+ 13.3 (medium); RE 650 9.5. Check: the 2023+ S 1000 RR preset has 13.5, BMW's current page gives 13.3. | new data | Compression sets the cylinder pressure at exhaust opening, so the blowdown pulse strength. | S |
| 5 | **Bore and stroke** for the 2009-14 TT RS 8J (82.5 x 92.8 mm, 3.248 x 3.654 in) and the 2010-14 Mk6 GTI US (82.5 x 92.8 mm). **Redlines** where none: GSX-R1000R 14,500 (medium, Suzuki page wording), 790 Duke 9,500 (medium, magazine). | new data | Piston speed and sweep range. | S |
| 6 | **Throttle bores into `kd`**: M8 107 55 mm (2.17 in); Ninja 650 2 x 36 mm (1.42 in); Ninja 400 2 x 32 mm (1.26 in); SV650 39 mm (1.54 in); CBR600RR 40 mm (1.57 in); CBR1000RR 2008-11 46 mm (1.81 in); 790 Duke 42 mm (1.65 in); RS 4 B7 90 mm (3.54 in). **Valve heads**: CBR1000RR 30.5 / 24 mm (1.201 / 0.945 in); GSX-R1000R 31.5 / 24 mm (1.240 / 0.945 in). | new data (`kd`) | The wave model stops scaling these from the bore. | S |
| 7 | **Stock exhaust layout fields** for the bikes: GSX-R600 and 750 4-into-1 stainless, titanium muffler, SET valve; GSX-R1000R SET plus SET-A butterflies in the balance tubes; SV650 2-into-1 with catalyser; CBR1000RR low-mount with catalyst and valve; T120 and Bobber 2-into-2; 790 Duke stainless primary and secondary silencers. Cars: S58 near-engine plus underbody catalyst per bank, centre and rear silencer, flaps in the outer tailpipes; GT-R titanium dual, four outlets; TT RS flap in the left tailpipe; 991.2 GT3 RS two catalysts, two front mufflers, titanium rear silencer; RS 4 B7 4-2-1 fan manifolds, metal catalysts, flaps after the rear silencers. | new feature (`exStock`) | A "stock exhaust" starting point for each preset. | M |
| 8 | **Cam and port data**: 2.5 TFSI EVO cam phasing 50 / 42 deg crank (in / ex) and exhaust valvelift 200 / 270 deg; first 2.5 TFSI 42 deg; VR6 FSI 52 / 42 deg; 4.2 FSI 42 deg with RS 4 durations 230 / 220 deg; 13B-REW port timing (primary 45 ATDC / 50 ABDC, secondary 32 ATDC / 50 ABDC, exhaust 75 BBDC / 48 ATDC, medium). | new data (`cam`) | Valve-timing lookup without typing events. | S |
| 9 | **VR6 exhaust grouping, check before changing.** VW's FSI SSP calls bank 1 cylinders 1, 3, 5 and bank 2 cylinders 2, 4, 6. The tool's `vr6` key groups the manifolds 1-3 and 4-6 (from gasket listings). The SSP wording may be the lambda-bank naming only. | needs an owner measurement (look at a VR6 manifold) | Which cylinders share a collector on a VR6 header build. | S |
| 10 | **New presets** with full sourced geometry: Africa Twin CRF1100L (92.0 x 81.5 mm, 270 deg, 75 kW at 7,500); Acura TL Type-S J35 (89 x 93 mm, 11.0:1, 6,800); GR Corolla / GR Yaris G16E-GTS (87.5 x 89.7 mm, 10.5:1); RS 4 B7 4.2 FSI (84.5 x 92.8 mm, 12.5:1, 1-5-4-8-6-3-7-2). Partial: Sportster 1200 Evo, 997.1 Carrera S, VW 1600, VR6 FSI 3.6, 1JZ-GTE, EJ255. | new data | Platforms a fab shop sees. | S each |

Checked and right as they are (firing rhythm keys): Milwaukee-Eight and Sportster 45 deg (derived 315 / 405, key
`mv45`); SV650 90 deg (derived 270 / 450, key `mv90`); 790 Duke 435 deg (Cycle News; same rhythm as `p2_435`
[285, 435]); T120, Bobber, Africa Twin 270 deg crank (maker; key `p2_270`); 2.5 TFSI 1-2-4-5-3 at 144 deg (Audi; key
`i5`); EA888 1-3-4-2 (VW/Audi; key `i4`); KA24 and SR20 1-3-4-2 (Haltech).

### Findings by family

**Settled conflicts**
- **S58.** BMW of North America: "rev to a redline of 7,200 rpm" (core and Competition). ST2108 table: maximum engine
  speed 7,200; launch control runs to the 7,200 limiter. 473 hp at 6,250 / 406 lb-ft at 2,650-6,130 (S58B30O0); 503 hp
  at 6,250 / 479 lb-ft at 2,750-5,500 (S58B30T0). Exhaust per bank: near-engine catalyst (two ceramic monoliths) and
  underbody catalyst (metal monolith); no GPF on US cars; centre silencer; rear silencer with bypass and absorption
  section; flaps in the outer tailpipes (PWM 10 % open, 90 % closed); 100 mm (3.94 in) tailpipe trims.
- **S55, M2 Competition.** BMW Canada release: 405 hp at 5,230-7,000, 406 lb-ft at 2,350-5,230, "a redline of
  7,600 rpm", two electric flaps. (The Drive reports BMW's later 410 hp US figure.)
- **VQ35DE.** Nissan 2006 350Z kit: "The redline is 7,000 rpm for manual transmission models" (Rev-up), 6,600 for the
  automatic (plain DE, 287 hp / 274 lb-ft). The 2003 kit gives no redline. Medium for the 2003 manual car.
- **Gen 4 Coyote.** Ford Performance Dark Horse R manual: firing order "1-5-4-8-6-3-7-2", 93.0 x 92.7 mm
  (3.661 x 3.650 in), 12:1. Ford's Gen 4 power module: 480 hp at 7,150, 415 lb-ft at 4,900.

**Nissan**
- **VR38DETT** (2023 press kit): 95.5 x 88.4 mm (3.760 x 3.480 in), 9.0:1, max engine speed 7,100; CVTCS; 565 hp at
  6,800 and 467 lb-ft at 3,300-5,800 (Premium); 600 hp / 481 lb-ft (NISMO); titanium dual exhaust, four outlets.
  The 2007-11 presets' 7,000 was not checked against a period sheet.
- **KA24E** (NICOclub capacities page, factory-style, not attributed): 1-3-4-2, idle 750 +/- 50, 15 +/- 2 deg BTDC.
- **KA24DE, SR20DE/DET** (Haltech): 1-3-4-2, cylinder 1 at the front. **SR20DET** (AutoSpeed): S13 8.5:1, T25G,
  150 kW at 6,000, 275 Nm at 4,000; S14 162 kW, intake cam phasing; S15 Spec-R 184 kW at 6,000. Bore and stroke were
  not in any opened source, so the KA24 and SR20DE presets still lack them.

**Honda / Acura**
- **L15B7** (2017 Civic Si): 73.0 x 89.5 mm (2.874 x 3.524 in), 10.3:1, redline 6,500 (preset right), MHI TD03
  single-scroll, 20.3 psi, dual VTC, exhaust ports cast into the head (no separate manifold), 205 hp at 5,700,
  192 lb-ft at 2,100-5,000.
- **J32 / J35** (2007 Acura TL sheet): 89 x 86 mm (3.504 x 3.386 in, 3,210 cc) and 89 x 93 mm (3.504 x 3.661 in,
  3,471 cc), both 11.0:1, redline 6,800; 258 hp and 286 hp at 6,200. 2003 TL: 9.8:1, 6,300; Type-S 10.5:1, 6,900.

**Toyota / Lotus**
- **3S-GTE / 3S-GE in the 1989 MR2** (Toyota release): 3S-GTE 225 PS net, twin-entry ceramic turbo, air-cooled
  intercooler, two separate exhaust routes to the turbine, metal manifold-type catalyst. 3S-GE 165 PS net, 10:1,
  variable intake, stainless tube manifold. No bore/stroke.
- **G16E-GTS** (Toyota GB sheet; Toyota USA release): 87.5 x 89.7 mm (3.445 x 3.531 in), 1,618 cc, 10.5:1, Dual VVT-i,
  turbo integrated into the manifold; GR Yaris 280 PS at 6,500, 390 Nm at 3,250-4,600; GR Corolla 300 hp at 6,500,
  273 lb-ft at 3,000-5,500, triple outlet with a valve.
- **1JZ-GTE** (Toyota 1990 release): twin ceramic turbos, 45 deg valve angle, twin ports; the numbers are in an image.
- **Lotus Evora 400** (Lotus sheet): 400 hp at 7,000, 410 Nm (302 lb-ft) at 3,500, Edelbrock supercharger, active
  exhaust valve. No Toyota or Lotus document with 2GR bore/stroke was found.

**Mazda / Subaru**
- **13B-REW** (JDM 1992 data on an enthusiast site, medium): 654 cc x 2, 9.0:1, 255 bhp at 6,500, 217 lb-ft at 5,000,
  sequential Hitachi HT12 turbos (turbine 51 mm / 2.0 in, compressor 57 mm / 2.2 in), port timing as in ranked item 8.
- **SKYACTIV-G 2.0, ND2** (Mazda USA sheet): 83.5 x 91.2 mm (3.287 x 3.591 in), 13:1, 181 hp at 7,000, 151 lb-ft at
  4,000, redline 7,500 (preset right).
- **EJ255** (2008 Subaru Canada brochure): 224 hp at 5,200, 226 lb-ft at 2,800, DOHC with AVCS. No bore/stroke.

**VW / Audi**
- **2.5 TFSI, first version** (Audi media, TT RS): 82.5 x 92.8 mm, bore spacing 88 mm (3.46 in), 10.0:1, 1-2-4-5-3 at
  144 deg, 250 kW at 5,400-6,500, 450 Nm at 1,600-5,300, 1.2 bar, compressor outlet 64 mm (2.52 in), cam phasing 42 deg,
  sodium exhaust valves, sound flap in the left tailpipe.
- **2.5 TFSI EVO, DAZA** (Audi SSP 920273): same geometry, 10.0:1, 400 hp at 5,850-7,000, 480 Nm at 1,700-5,850,
  1.35 bar, close-coupled pre-catalyst, cam adjustment 50 / 42 deg, exhaust valvelift 200 / 270 deg. The 7,200 rpm in
  the SSP is the oil pump limit, so the presets' 7,100 is not confirmed. RS 3 8Y (2021): 500 Nm, 1.5 bar, two GPFs.
- **EA888 gen 1-2** (VW SSP 436): 2.0 82.5 x 92.8 mm, 1.8 82.5 x 84.1 mm, 9.6:1, 1-3-4-2; 147 kW version (Mk6 GTI US)
  280 Nm at 1,700-5,000. Exhaust valvelift on the Audi 155 kW engine: 6.35 mm (0.250 in) / 180 deg and 10 mm
  (0.394 in) / 215 deg.
- **EA888 gen 3** (Audi SSP 920243): 1,983 cc, 9.6:1 (CNTA) and 9.3:1 (CYFB), exhaust manifold integrated in the
  head, mono-scroll turbo with a twin-scroll inlet, exhaust valvelift 10 mm, drumble flaps.
- **VR6 FSI** (VW SSP 823603): 10.6 deg V, cylinder offset 22 mm (0.87 in); 3.6 89 x 96.4 mm (3.504 x 3.795 in),
  12:1, 280 hp at 6,200; 3.2 FSI 86 x 90.9 mm (3.386 x 3.579 in), 250 hp at 6,250 (not the 15 deg R32 engine);
  intake 52 deg and exhaust 42 deg cam adjustment; two-length intake. See ranked item 9 for the bank naming.
- **4.2 V8 FSI** (Audi service training): 84.5 x 92.8 mm (3.327 x 3.654 in), 12.5:1, 90 deg, 1-5-4-8-6-3-7-2, bore
  spacing 90 mm (3.54 in), bank offset 18.5 mm (0.73 in), lift 11 mm (0.433 in), RS 4 420 bhp at 7,800, 90 mm throttle,
  4-2-1 fan manifolds, metal catalysts, flaps after the rear silencers.
- **VW 1600** (Automotive Tech Info magazine): 85.5 mm bore, 69 mm stroke carried over (3.366 x 2.717 in), 1,584 cc,
  Solex 34 PICT-3 on a dual-port manifold (1971-74).

**Porsche**
- **997.2 GT3 3.8** (PCNA sheet, scrambled text): 3,797 cc, 4.04 x 3.01 in, 12.0:1 (GT3) and 12.2:1 (RS), 435 hp at
  7,600 and 317 lb-ft at 6,250; the table reads 8,400 rpm maximum against the presets' 8,500 (low, not used).
- **991.2 GT3 RS 4.0** (PCNA 2019 sheet): 102.0 x 81.5 mm (4.016 x 3.209 in), 13.3:1, 9,000 rpm, 520 hp at 8,250,
  plastic resonance intake with two flaps, two catalysts, two front mufflers, titanium rear silencer.
- **992.1 GT3** (Porsche press kit): 510 PS at 8,400, 470 Nm, 9,000 electronic limit, individual throttle per
  cylinder (central throttle kept as a backup), two GPFs, flaps.
- **997.1 Carrera S** (Excellence magazine): 99 x 82.8 mm (3.898 x 3.260 in), 11.8:1, 355 hp at 6,600, 7,300 rpm.

**Motorcycles**
- **Milwaukee-Eight** (H-D brief on Motorcycle.com): 107 is 3.937 x 4.375 in (100.0 x 111.125 mm); 114 is 4.0 x 4.5 in
  (101.6 x 114.3 mm); 45 deg; four valves; single cam; 55 mm throttle; idle 850 (Twin Cam 1,050).
- **Sportster 1200 Evo** (Cycle World 1987): 3.5 x 3.812 in (88.9 x 96.8 mm), four cams, 40 mm Keihin CV.
- **Kawasaki:** Ninja 650 / Z650 83.0 x 60.0 mm, 10.8:1, 2 x 36 mm, 67.0 hp at 8,000 (ISO); Ninja 400 70.0 x 51.8 mm,
  11.5:1, 2 x 32 mm.
- **Yamaha:** CP3 890 78.0 x 62.1 mm, 11.5:1; CP2 80.0 x 68.6 mm, 11.5:1, 54.0 kW at 8,750, 67 Nm at 6,500.
- **Suzuki:** GSX-R600 67.0 x 42.5 mm, 12.9:1; GSX-R750 70.0 x 48.7 mm, 12.5:1; GSX-R1000R 76.0 x 55.1 mm, 13.2:1,
  SR-VVT; SV650 81.0 x 62.6 mm, 11.2:1.
- **Honda:** CBR600RR 67 x 42.5 mm, 12.2:1; CBR1000RR 2008-11 76 x 55.1 mm, 12.3:1, 9.7 L ram-air airbox; Africa
  Twin 1100 (Honda R&D Technical Review) 92.0 x 81.5 mm (3.622 x 3.209 in), 270 deg, two plugs per cylinder, catalyst
  next to the port, muffler 85 mm (3.35 in) further forward.
- **KTM:** 790 Duke 88 x 65.7 mm, 12.7:1, 105 hp at 9,000, 87 Nm at 8,000; 690 Duke 2016 105 x 80 mm, 12.6:1
  (spec database), intake cam doubles as a balancer.
- **BMW:** R 1250 102.5 x 76 mm (4.035 x 2.992 in), 12.5:1, 136 hp at 7,750; S 1000 RR 80 x 49.7 mm, 13.3:1,
  210 hp at 13,750.
- **Triumph 1200 HT:** 97.6 x 80 mm, 10.0:1, 270 deg; T120 79 hp at 6,550, Bobber 76.9 hp at 6,100.
- **Royal Enfield 650:** 78 x 67.8 mm, 9.5:1, 34.9 kW at 7,250, 52.3 Nm at 5,150, idle 1,200 +/- 100. The 270 deg
  crank is not in the maker's sheet.

### What the tool does today (checked)

- ENGLIB keys read at web/index.html lines 8725-8773 and 21594-22361: `mv45` [315, 405], `mv90` [270, 450],
  `p2_270` [270, 450], `p2_435` [285, 435], `i5` 1-2-4-5-3, `coy` 1-5-4-8-6-3-7-2, and the `vr6` comment that the
  two manifolds serve cylinders 1-3 and 4-6.
- Presets with no `cr`, `bore` or `red` were read from `tools/validation/presets/worklist.json` (not from the page).

### How to validate

- Rerun `build_presets.py` and `check_presets.py` (both run in about a second); the pass-3 rows are the records listed
  in the README's pass-3 section.
- After applying item 1, the M2 Competition row loses its flag. After applying the idle key, the M8 107 sweep should
  start its idle firing tone at 850 / 60 x 2 / 2 = 14.2 Hz for the 2nd order (one firing per cylinder per two revs,
  two cylinders), against 20.0 Hz today.
- Item 9 (VR6 manifold grouping) needs a look at a VR6 exhaust manifold or an ETKA picture.

### Sources opened in pass 3

All opened 2026-11-23. Quality in brackets.

- Nissan North America, 2023 GT-R press kit, https://usa.nissannews.com/releases/2023-nissan-gt-r-press-kit (maker)
- Nissan North America, 2006 350Z press kit, https://usa.nissannews.com/en-US/releases/2006-nissan-350z-coupe-and-roadster-press-kit (maker)
- American Honda, 2017 Civic Si specifications, https://hondanews.com/releases/2017-civic-si-specifications-features (maker)
- American Honda, Civic Si powertrain, https://hondanews.com/releases/honda-civic-si-powertrain (maker)
- American Honda, 2007 Acura TL specifications; 2003 Acura 3.2 TL and Type-S specifications (hondanews.com, URLs in the JSON) (maker)
- Toyota Motor Corporation, MR2 release 17 Oct 1989, https://global.toyota/en/detail/7838423 (maker)
- Toyota Motor Corporation, Supra release 9 Aug 1990, https://global.toyota/en/detail/7875528 (maker)
- Toyota (GB), GR Yaris technical specifications 2024, https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/240704-GR-Yaris-Tech-Specs.pdf (maker)
- Toyota Motor North America, GR Corolla debut, https://pressroom.toyota.com/heat-for-the-streets-toyota-debuts-first-ever-gr-corolla/ (maker)
- NICOclub, 1990 240SX capacities and specifications (secondary); Haltech, KA24DE and SR20 pages (vendor); AutoSpeed, SR20DET guide (magazine)
- rx7.net.nz, 1992 RX-7 JDM specifications, https://www.rx7.net.nz/jpnspc.htm (secondary)
- Mazda NA, 2019 MX-5 features and specifications PDF (maker)
- Subaru Canada, 2008 Impreza brochure (maker)
- AUDI AG, TT RS engine media page; RS 3 2021 engine page (maker)
- Audi of America, SSP 920273 (2.5 TFSI EVO) and SSP 920243 (EA888 gen 3), hosted by NHTSA (maker manual)
- Volkswagen of America, SSP 436 (EA888) and SSP 823603 (VR6 FSI), hosted by vaglinks (maker manual, hosted)
- Audi of America, 4.2 V8 FSI service training, hosted by ManualMachine (maker manual, hosted)
- PCNA, 2010-11 911 GT3 / GT3 RS specifications; 2019 911 GT3 RS technical specifications (maker)
- Porsche AG, 992 GT3 press kit (German) (maker)
- Excellence magazine, 2005 911 Carrera S specs (magazine)
- BMW of North America, 2021 M3/M4 release; BMW Group, ST2108 G80/G82 training manual; BMW Group Canada, M2 Competition release (maker)
- The Drive, M2 Competition 410 hp (magazine; used only to note the later US figure)
- Ford Performance, 2024 Dark Horse R manual; Ford, Gen 4 Coyote power module page; Ford Performance chain-drive kit sheet M-6004-A50D (no engine data) (maker)
- Lotus, Evora 400 technical specification (dealer-hosted) (maker)
- Motorcycle.com, Milwaukee-Eight tech brief (magazine reprinting the maker); Cycle World, 1988 Sportster 1200 (magazine)
- Kawasaki USA, Ninja 650 (2021, 2025) and Ninja 400 (2022) spec sheets (maker)
- Yamaha USA, 2024 MT-09 and 2025 YZF-R7 specs; Yamaha Europe, 2022 MT-07 factsheet (maker)
- Cycle News, 2019 KTM 790 Duke full test (magazine); KTM press, 790 Adventure technical data (maker)
- Motorcycle.com spec database, 2016 KTM 690 Duke (secondary); Visordown, 690 Duke announcement (magazine)
- BMW Motorrad USA, R 1250 R technical data; BMW Motorrad UK, S 1000 RR technical data (maker)
- Triumph, Bonneville T120 and Bobber specification pages (maker)
- Royal Enfield, Interceptor 650 technical specifications PDF (maker)
- American Honda, 2008 and 2024 CBR600RR specifications; 2009 CBR1000RR specifications; 2008 CBR1000RR features (maker)
- Honda R&D Technical Review 32-2, CRF1100L engine (maker, engineering paper)
- Suzuki USA, 2023 GSX-R600 and 2024 SV650 ABS; Suzuki global, 2024 GSX-R750 and 2022 GSX-R1000R (maker)
- Ralph Birnbaum, "The little engine that could", Automotive Tech Info (magazine)

Opened but empty, refused or not usable: Harley-Davidson service information pages (access denied, twice); BMW press
pages for the S85 and R 1250 GS (redirected to a host not allowed); Toyota 75-year engine table (navigation only);
Toyota global engine index (not allowed); Ross-Tech EA888 page (stub); TheSamba VW bulletin index (images only);
JEGS Gen 4 crate page (client error); kfz-tech R32 page (redirect not followed); SELOC 2GR page (cites Wikipedia,
not used); SAE Evora page (empty).

### Could not verify (after pass 3)

Closed in pass 3: ~~S58 rated speed~~, ~~M2 Competition redline~~, ~~VQ35DE redline~~, ~~Gen 4 Coyote firing
order~~, and the families struck through in the pass-2 list above.

Still open:
- **Firing orders:** Ford 6.2 Boss from a Ford document; 1982-84 5.0 HO; CBX; V-Rod crank offset; later Audi 5.2.
- **S85 compression** (12:1 against a possible 11:1): BMW press pages redirect to a host this session may not open.
- **Bore/stroke still missing** on presets: KA24DE/KA24E, SR20DE, 3S-GTE SW20, the seven Lotus 2GR presets (no
  Toyota or Lotus source with numbers was found), 2GR-FE engine preset compression.
- **Idle speeds:** VR38, SR20, 13B-REW, all Japanese and European sport bikes in this pass, EA888, 2.5 TFSI,
  Porsche GT3s, Milwaukee-Eight 114/117 (H-D site denied).
- **Not reached:** Skyactiv-G 2.5, MZR, EJ205/EJ207, 15 deg VR6 2.8/3.2 (R32 BFH/BUB), Audi 4.2 BBK (B6 S4), Harley
  Evolution 1340 and Sportster cam/compression, CP3 847 (2014-20 MT-09), KTM 890 twins, Ninja 650R 2006-16 (older
  engine), cam timing for every bike in this pass.
- **Low-confidence values to recheck:** 997.2 GT3 8,400 against 8,500 (scrambled PCNA table); 13B-REW exhaust close
  "48 STDC" read as ATDC; EA888 CYFB power line (206 kW stated beside 285 hp); GSX-R1000R 14,500 redline wording;
  2023+ S 1000 RR compression (13.5 in the preset, 13.3 on BMW's current page); VR6 bank naming (ranked item 9).

Search use in pass 3: 60 web searches (the full allowance), about 95 pages opened, 61 new sources cited.

## Follow-up 2026-11-23 pass 4

Data: the same files. `build_presets.py` has a new block, "Follow-up pass 4", with 40 records: 30 new engine records
and 10 records ending in `-p4` that add to an engine that already has a record. The JSON now holds 173 records and 228
sources. `check_presets.py` was rerun unchanged against the current worklist (which already carries the corrections of
docs/CORRECTIONS_2026-11-23.md): 364 preset lines are matched, 48 with a flag. 22 of those flags are left over from
passes 1-3 (the deliberate ones the corrections note lists); 26 are new from this pass. Nothing in `web/index.html` was
edited.

### Summary for the fabricator (pass 4)

**Counts, kept separate:**
- **New records: 30** (24 for widely modified vehicles that had no record, 6 for pass-3 gaps), plus **10 `-p4` add-on
  records**. 33 of the 40 match presets on the page (77 preset lines); 7 are data for proposed new presets (VR6 2.8
  12v, EJ207, EJ205 WRX, Skyactiv-G 2.5, ND 1.5, Wrangler JL, Twin Cam 88).
- **Proposed corrections: 26 flagged preset lines** (27 flags: 12 missing redlines, 13 missing bore/stroke, 2 idle) plus
  **compression ratios on 38 lines** where the preset has none or differs (the checker does not compare `cr`, listed
  below). Of the 26 flagged lines, 9 rest on medium-confidence (secondary) sources: the seven Lotus 2GR lines, the
  MR2 Turbo, and the FK2 Type R (same engine family, not its own sheet).
- **Stock exhaust geometry:** records with any stock exhaust field went from 65 to 87 (preset lines covered: 149 to
  187). Records with a **numeric** stock exhaust dimension (pipe diameter, runner length, catalyst size, muffler
  volume) went from 13 to 20 (preset lines: 49 to 57). Records with numeric intake geometry (runner, throttle, plenum)
  went from 23 to 30 (lines 59 to 69). Numeric stock exhaust geometry is still rare: makers publish it for a few cars
  (Mazda, Honda, BMW training manuals); the rest comes from one vendor's teardowns (Mishimoto), tagged as maker's claim.

Ranked changes:

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Ford 6.2 Boss firing order is in doubt.** Three Ford F-150 owner's guides (2011, and two 2013 editions) give the 6.2 as **1-3-7-2-6-5-4-8** while giving the 5.0 as 1-5-4-8-6-3-7-2 on the same page; the 2012 F-550 guide gives the 6.2 as 1-5-4-8-6-3-7-2. The page uses 1-5-4-8-6-3-7-2 (key `coy`). Do not change until a workshop manual or the coil order on an engine settles it. Compression 9.8:1 in all four guides (preset has none). | needs an owner measurement | Bank-to-bank rhythm of every Raptor / Super Duty 6.2 build. | S |
| 2 | **Stock exhaust starting points with numbers** (new `exStock` data): 2016+ Camaro SS two 2.75 in (69.9 mm) pipes, four catalysts, one X-pipe, muffler valve; 2015-17 Mustang GT 2.25 in (57.2 mm) through the resonator then 2.5 in (63.5 mm), no X or H pipe; Mustang EcoBoost downpipe 2.75 / 2.5 / 2.25 in (69.9 / 63.5 / 57.2 mm ID) and 2.25 in cat-back; 2015 WRX 2 3/8 in (60.3 mm) into two 1 7/8 in (47.6 mm), 2015 STI 2.5 in (63.5 mm) into two 2 in (50.8 mm); 2006-11 Civic Si 60.5 mm (2.38 in) tailpipe, 105 L/s rated flow. | new data (`exStock`) | A measured "stock" baseline to compare a customer build against. | M |
| 3 | **ND MX-5 1.5 runner lengths from Mazda's own technical document**: intake runner 365 mm (14.4 in), 4-2-1 exhaust runner to the collector 450 mm (17.7 in), throttle 55 mm (2.17 in), tuned for 4,500 and 6,000 rpm; main silencer carries a 100 Hz Helmholtz resonator. The Axela 1.5 figures (395 / 600 / 50 mm) sit beside them. | new data (validation case) | A maker-published case to test the tool's runner-length and collector tuning rules against. | S |
| 4 | **Redlines where the preset has none**: LT1 6.2 6,600 (C7, 2016+ Camaro SS); LSA 6,200 (ZL1; CTS-V medium); L8T 5,600; L83 5,800; L86 6,000; FK8 Civic Type R 7,000. | new data (fix) | Sweep range on the most common V8 trucks and cars. | S |
| 5 | **Bore and stroke where the preset has none**: 2011-16 F-150 3.5 EcoBoost 92.46 x 86.61 mm (3.64 x 3.41 in, Ford); Focus RS 87.6 x 94.0 mm (3.449 x 3.701 in); Fiesta ST 79.0 x 81.4 mm (3.110 x 3.205 in); 2014-19 Silverado 5.3 L83 96.0 x 92.0 mm (3.78 x 3.62 in); MR2 Turbo SW20 86.0 x 86.0 mm (medium); seven Lotus 2GR-FE lines 94.0 x 83.0 mm (3.701 x 3.268 in, medium); FK2 Type R 86.0 x 85.9 (medium). | new data (fix) | Piston speed and port sizing. | S |
| 6 | **Compression ratios** (list below), e.g. L83 11.0, LSA 9.1, 2.7 EcoBoost 10.0, Focus RS 9.4, Fiesta ST 10.1, K20C1 9.8, B18C5 10.6, EA113 10.3, Stinger 3.3T and 2.0T 10.0, VR6 3.2 11.3 (medium), 2021+ F-150 Coyote 12.0, 6.2 Boss 9.8. Check: 2017-20 Raptor 3.5 HO preset 10 vs Ford's 10.5 for the 2021 Raptor; 997.2 GT3 RS preset 12.2 vs 12.0 (medium source). | new data | Blowdown pulse strength. | S |
| 7 | **Settled from pass 3**: S85 compression is **12.0:1** (BMW ST505 training manual; the presets are right). VR38DETT firing order 1-2-3-4-5-6 from Nissan's owner's manual (matches key `v6a`). 997.2 GT3 8,500 rpm now has a second (secondary) source with Porsche press wording. | new data | Removes open flags. | S |
| 8 | **Intake geometry from makers**: Integra Type R runner diameter 42 mm (1.65 in), throttle 62 mm (2.44 in), VTEC at 5,700; Civic Si K20Z3 70 mm (2.76 in) intake duct, VTEC above 5,800, VTC 50 deg; VR6 2.8 12v runners 420 mm (16.5 in), all equal; C7 LT1 87 mm (3.43 in) throttle, valves 2.13 / 1.59 in (54 / 40.4 mm), cam 200 / 207 deg at 0.050 in, 116.5 deg LSA. | new data (`kd`) | Intake wave model stops guessing on these. | S |
| 9 | **Idle**: 2014-20 MT-09 and Tracer 900 1,100-1,300 rpm (Yamaha owner's manual; equals the bike default 1,200, now sourced); 2011-15 ZX-10R 1,050-1,150 (Kawasaki owner's manual; preset 1,100 is right). Wrangler JL Pentastar max engine speed 6,600 (the Pentastar engine preset's 6,400 is the Challenger calibration). | new data | Idle tone. | S |
| 10 | **New presets with sourced geometry**: Wrangler JL 3.6 / 2.0T / 6.4 (Stellantis sheet); Twin Cam 88 (3.75 x 4.00 in, 95.25 x 101.6 mm, 9.0:1, redline 5,500; magazine); VR6 2.8 12v (81.0 x 90.0 mm, 10:1, 1-5-3-6-2-4); 2002-03 WRX EJ205 (92.0 x 75.0 mm, 8.0:1, 7,000, medium); 2016+ Tacoma 2GR-FKS (278 hp at 6,000, 265 lb-ft at 4,600; bore/stroke medium). | new data | Popular platforms for exhaust work. | S each |

The VR6 manifold grouping question (which cylinders share each manifold) is **still open**: VW SSP 402 as reproduced
says only "two 3-branch cast-iron manifolds" into a Y-pipe and one catalyst; no source opened names the cylinders.
Arithmetic for the owner: with firing order 1-5-3-6-2-4 at 120 deg, a 1-2-3 / 4-5-6 split gives each manifold an even
240 deg pulse train (1, 3, 2 at 0, 240, 480 deg), while a 1-3-5 / 2-4-6 split gives 1, 5, 3 at 0, 120, 240 then 480 deg
of silence (derived). Looking at which ports the front manifold bolts to settles it.

### Findings by family (numbers in inch and mm where they are dimensions)

**GM Gen V (GM sheets unless noted)**
- LT1 6.2 (2014 Corvette preliminary): 4.06 x 3.62 in (103.25 x 92 mm), 11.5:1, 6,600 rpm fuel cut-off; valves 2.13 /
  1.59 in (54 / 40.4 mm), exhaust sodium-filled; 59.02 cc chambers; rods 6.125 in (155.6 mm); cam 200 / 207 deg at
  0.050 in, 0.551 / 0.524 in lift, 116.5 deg LSA; 87 mm (3.43 in) throttle; composite "runners in a box" manifold; DI.
  Stock 2016 Camaro SS exhaust (Mishimoto teardown, maker's claim): two parallel 2.75 in (69.9 mm) runs, two catalysts
  per side (first between two O2 sensors, second unmonitored), one X-pipe, NPP muffler valve driven by a stepper motor
  (closed at low rpm), two extra valves on automatics for Active Fuel Management.
- L83 5.3 (2014 Silverado sheet): 3.78 x 3.62 in (96 x 92 mm), 11.0:1, 355 hp at 5,600, 383 lb-ft at 4,100, max
  5,800. L86 6.2: 103.25 x 92 mm, 11.5:1, max 6,000. Close-coupled catalyst. LV3 4.3: 99.6 x 92 mm, 11.0:1, 5,800.
- LSA (2012 ZL1 preliminary): 103.25 x 92 mm, 9.1:1, 1.9 L sixth-generation Eaton four-lobe, intercooled, 550 hp at
  6,100 and 550 lb-ft at 3,800 (estimates), max 6,200; dual-mode exhaust.
- L8T 6.6 (GM Powered Solutions): 103.25 x 98.0 mm (4.065 x 3.858 in), 10.8:1, 401 hp at 5,200, 464 lb-ft at 4,000,
  max 5,600, firing order 1-8-7-2-6-5-4-3, stainless manifolds.

**Ford**
- 2024 F-150 sheet: 2.7 EcoBoost 3.267 x 3.267 in (82.98 mm square), 10:1, 325 hp at 5,000, 400 lb-ft at 3,000;
  3.5 EcoBoost 3.64 x 3.41 in (92.46 x 86.61 mm), 10.5:1, 400 hp at 6,000, 500 lb-ft at 3,100 (PowerBoost 430 / 570);
  5.0 3.66 x 3.65 in, 12:1, 400 hp at 6,000, 410 lb-ft at 4,250. 2021 Raptor 3.5 HO 10.5:1 (ratings TBD on the sheet).
  2011-13 F-150 owner's guides: 3.5 EcoBoost 10.0:1, firing order 1-4-2-5-3-6; 5.0 1-5-4-8-6-3-7-2.
- Focus RS (Ford of Europe): 87.6 x 94.0 mm, 9.4:1, 350 PS at 6,000, 440 Nm (470 overboost) at 2,000-4,500, Honeywell
  twin-scroll. Fiesta ST (Ford Australia): 79.0 x 81.4 mm, 10.1:1, 134 kW (147 overboost) at 5,700, 240 / 290 Nm.
- Mishimoto stock teardowns (maker's claim): 2015-17 Mustang GT 2.25 in to and through the centre resonator, 2.5 in
  after, two mufflers, one tip each, two catalysts (one integrated in the manifold); 2015+ Mustang EcoBoost downpipe ID
  2.75 in at the turbo to the catalyst, 2.5 in to the flex joint, 2.25 in at the slip joint; cat-back 2.25 in with a
  single-in dual-out centre resonator and two rear mufflers.

**Honda / Acura (American Honda press)**
- 2006 Civic Si: 86 x 86 mm, 11.0:1, 197 hp at 7,800, 139 lb-ft at 6,200, redline 8,000; stainless manifold on the
  back of the engine; 70 mm (2.76 in) intake duct; single-stage manifold with a resonance chamber; high-density
  catalyst; 60.5 mm (2.38 in) tailpipe, "e-shaped" dual-path pipe, 105 L/s rated flow; VTEC above 5,800, VTC 50 deg.
- Civic Type R: 86 x 85.9 mm, 9.8:1, redline 7,000; FK8 306 hp at 6,500, 295 lb-ft at 2,500-4,500, mono-scroll turbo,
  22.8 psi (23.2 elsewhere on the page); FL5 315 hp at 6,500, 310 lb-ft at 2,600-4,000, 25.2 psi, straight-through
  exhaust with an active valve, +13 % exhaust flow; manifold cast in the liquid-cooled head; triple centre outlet.
- 2001 Integra Type R: 10.6:1, 195 hp at 8,000, 130 lb-ft at 7,300, VTEC 5,700 (GS-R 4,400); runners 42 mm (GS-R
  35 mm); throttle 62 mm (GS-R 60); "Tri-Y" header; larger pipes (no figures); NSX-style tip.

**Nissan.** 2009 370Z: 332 hp at 7,000, 270 lb-ft at 5,200, redline 7,500; NISMO 350 hp at 7,400, H-pipe and larger
tubes. GT-R owner's manual: VR38 95.5 x 88.4 mm (3.760 x 3.480 in), firing order 1-2-3-4-5-6, idle "no adjustment".

**VW / BMW / Porsche.** VR6 2.8 AAA (SSP 402 as reproduced): 81.0 x 90.0 mm, 10:1, 15 deg, 1-5-3-6-2-4, valves 39.0 /
34.3 mm, intake runners 420 mm all equal, two 3-branch cast manifolds, Y-pipe, one catalyst. R32 Mk4 (BML, secondary):
84.0 x 95.9 mm, 11.3:1, 177 kW at 6,250, 320 Nm at 2,800-3,200, cam adjustment 52 / 22 deg. Mk5 GTI (Wards): 82.5 x
92.8 mm, 10.3:1, 200 hp at 5,100-6,000. S85 (ST505): 12:1, 8,250 governed, ten throttles, one plenum per bank.
997.2 GT3 (secondary): 8,500 rpm, 320 kW at 7,600, 430 Nm at 6,250, 12.0:1; fan-type manifolds, two catalysts, two
flapped pre-silencers, main silencer; two resonance flaps.

**Subaru / Mazda / Toyota.** JDM 2007 STI EJ207 (FHI): 92.0 x 75.0 mm, 227 kW at 6,400, 422 Nm at 4,400, Dual AVCS,
TGV, horizontal muffler; manifold type not stated. 2002-03 US WRX EJ205 (vendor): 92.0 x 75.0, 8.0:1, 227 hp at
6,000, 217 lb-ft at 4,000, redline 7,000. Skyactiv-G 2.5 (Mazda owner's manuals): 89.0 x 100.0 mm (3.50 x 3.94 in),
2,488.5 cc; 2.5T 10.5:1. ND 1.5 (Mazda technical document): see ranked item 3; 74.5 x 85.8 mm, 13.0:1, 96 kW at
7,000, 7,500 max, valve events 254 / 249 deg. ND2 2.0 (Mazda USA): redline 6,800 to 7,500, 181 hp at 7,000, larger
manifold inner diameter (value not given). 2GR (enthusiast reproduction of Toyota data): 94.0 x 83.0 mm, FE 10.8,
FKS/FSE 11.8, FKS manifolds integrated in the heads. 3S-GTE MR2 GT (Japanese catalogue): 86.0 x 86.0, 8.8:1.

**Kia / Hyundai / Jeep.** 2020 Stinger: 3.3T 92.0 x 83.8 mm, 10.0:1, 365 hp at 6,000, 376 lb-ft at 1,300-4,500; 2.0T
86 x 86 mm, 10.0:1, twin-scroll. Veloster N (Wards): turbo integrated with the manifold, active exhaust valve, cowl
sound generator. 2026 Wrangler: 3.6 96 x 83 mm, 11.3:1, 285 hp at 6,400, max 6,600; 2.0T 84 x 90 mm, 10.0:1, max
5,800, close-coupled catalyst; 6.4 103.9 x 94.6 mm, 10.9:1, 470 / 470, max 6,400.

**Motorcycles.** Z900 73.4 x 56.0 mm, 11.8:1, 4 x 36 mm throttles; Hayabusa 2021+ 81.0 x 65.0 mm, 12.5:1, 4 x 43 mm;
MT-09 847 78.0 x 59.1 mm, 11.5:1, 84.6 kW at 10,000, idle 1,100-1,300; ZX-10R 2011-15 idle 1,050-1,150; Twin Cam 88
(Cycle World 1998): 3.75 x 4.00 in, 9.0:1, 85 cc chamber, redline 5,500, Keihin CV on Dynas.

**Compression ratios to add or check (38 lines; the checker does not compare `cr`):** 6.2 Boss motor and Raptor
9.8; VR6 3.2 motor and Mk4 R32 11.3 (medium); 2GR-FE motor and seven Lotus lines 10.8 (medium; supercharged Lotus
builds may differ, not checked); MR2 Turbo 8.8 (medium); L83 motor and truck 11.0; ZL1 and CTS-V LSA 9.1; 2011-16 and
2021+ F-150 3.5 EcoBoost 10.0 / 10.5 by year; 2021+ Raptor 10.5 and check 2017-20 Raptor and the HO motor line (10 on
the page vs 10.5 for 2021); 2.7 EcoBoost motor, F-150 and Edge ST 10.0; 2021+ F-150 Coyote 12.0; Focus RS 9.4;
Fiesta ST 10.1; FK8 and FK2 Type R 9.8; B18C5 motor and Integra Type R 10.6; EA113 motor (GTI figure; the Golf R and S3
on the same line differ, not checked), Mk5 GTI and Edition 30 10.3; Lambda II 3.3 motor 10.0; Theta II motor 10.0
(Stinger figure). M97.76 motor 12.0 and check the 997.2 GT3 RS line (12.2 on the page, 12.0 from a medium source).

### What the tool does today (checked)
- The 26 flags above come from `check_presets.py` against the current worklist. Firing order keys: LT1/L8T/L83/L86 use
  `ls` 1-8-7-2-6-5-4-3 (L8T now maker-confirmed); F-150 3.5/2.7 EcoBoost use `fv6` 1-4-2-5-3-6 (Ford-confirmed for
  the 3.5); VR38 uses 1-2-3-4-5-6 (Nissan-confirmed); 6.2 Boss uses `coy` (in doubt, ranked item 1).
- The page has no stock-exhaust field per preset (not changed since pass 3; "not checked" whether the build round
  added one).

### How to validate
- Rerun `check_presets.py` after an import: the 26 new flags should clear, the 22 earlier ones stay as the corrections
  note lists.
- For ranked item 3, set up an ND 1.5 with the Mazda runner lengths and check the tool's predicted intake and exhaust
  tuning peaks against Mazda's stated 4,500 and 6,000 rpm.
- For ranked item 1 and the VR6 grouping, a look at a real engine settles both in minutes.

### Sources opened in pass 4
All read 2026-11-23; quality in brackets; full entries in `presets_verified.json` under the ids shown.
- Fuji Heavy Industries, WRX STI release, 2007, https://www.subaru.co.jp/en/news/archives/press/2007/07_10_24e.html (sub_sti07jp) [maker data]
- OAKOS Automotive, 2002-2003 WRX specifications, https://www.oakos.com/wrx/specs.htm (oakos_wrx02) [vendor]
- GM / Corvette Action Center, 2014 Corvette powertrain preliminary specifications, 2013, https://www.corvetteactioncenter.com/specs/c7-corvette/2014-c7-corvette/2014-c7-corvette-powertrain.html (gm_lt1_14) [maker data, reproduced]
- Chevrolet, 2014 Silverado 1500 specifications, 2013, https://img.forconstructionpros.com/files/base/acbm/fcp/document/2013/05/2014-chevrolet-silverado-1500-_10941862.pdf (gm_silv14) [maker data, hosted]
- Chevrolet, ZL1 release, 2011, https://prnewswire.com/news-releases/zl1-chevrolet-camaro-enters-the-realm-of-advanced-performance-technology-115638209.html (gm_zl1_pr) [maker data]
- GM Powered Solutions, L8T, https://poweredsolutions.gm.com/products/l8t-engine/ (gm_l8t) [maker data]
- Chevrolet Performance, Gen 6 Camaro exhaust kits, https://chevrolet.com/performance/gen6camaro/exhaust (opened; only aftermarket-kit sizes, not used)
- Mishimoto engineering blog: Camaro SS stock review 2016; Mustang GT stock evaluation 2016; EcoBoost Mustang cat-back 2015 and downpipe 2015; 2015 WRX cat-back 2014; Fiesta ST sound testing 2015 (no stock numbers, not used); exhaust tag page (index) — URLs in the JSON (mishi_*) [vendor teardown]
- Ford: 2024 F-150 tech specs; 2021 Raptor tech specs; 2016 Focus tech specs (no ST/RS data, not used); Focus RS EU technical specifications; Fiesta ST Australian technical specifications — URLs in the JSON [maker data]
- Ford owner's guides (ManualsDir): 2011 F-150 p. 419; 2013 F-150 v1 p. 384; 2013 F-150 v3 p. 398; 2012 F-550 p. 414; ManualsLib 2012 F-250 pp. 372 and 415 (under-hood diagram only, not used) [maker manual, hosted]
- American Honda: 2006 Civic Si specifications and powertrains; 2017 Civic Type R powertrain; 2023 Civic Type R press kit; 2001 Integra Type R powertrain [maker data]; Honda factbook 2017 Type R pp. 08-09 (honda.co.jp, no geometry, not used)
- Nissan: 2009 370Z press kit [maker data]; 2009 GT-R owner's manual p. 289 (ManualsDir) [maker manual]
- THE Corrado Forum, VR6 technical info from VW SSP 402 [maker manual, reproduced]; australiancar.reviews Mk4 R32 [secondary]; WardsAuto 2006 GTI [magazine]
- BMW, ST505 E60 M5 complete vehicle (two parts read) [maker manual]
- Stuttcars, 997.2 GT3 [secondary]; Porsche classic 997 GT3 page (no redline, not used)
- Toyota: 2016 Tacoma tech specs (TFLtruck) [maker data, hosted]; pressroom 2016 Tacoma PDF (no geometry); Toyota-Club GR FAQ [secondary]; Goo-net MR2 GT [secondary]
- Stellantis, 2026 Wrangler specifications [maker data]
- Mazda: ND technical document 2015_no021 [maker engineering document]; 2019 MX-5 release; 2024 CX-30 and 2019 CX-5 owner's manual spec pages; 2024 Mazda3 and CX-30 manual pages (capacities/lubricants only, not used)
- Kawasaki 2021 Z900 spec sheet; 2015 ZX-10R owner's manual p. 154; Suzuki 2025 Hayabusa; Yamaha 2020 MT-09 factsheet and 2015 Tracer owner's manual [maker]
- Kia 2020 Stinger specifications [maker data]; WardsAuto 2019 Veloster N [magazine]
- Cycle World, Twin Cam 88, August 1998 [magazine]
- Pazon, Honda CBX ignition instructions (re-opened; same content as pass 2)
- Borla Silverado buying guide; Summit Racing Borla 350Z listing (aftermarket sizes only, not used); MAHLE S52 piston sheet (oversize piston, not stock, not used)
- Not retrieved: COBB exhaust designs wiki (empty), VWVortex VR6 FAQ (site error), audiworld A4 2.0T tech PDF (site error), Honda FK2 factbook (site error), Hyundai Canada Veloster N release (site error); refused by the allowlist and not worked around: guessed Kawasaki/Suzuki/Yamaha spec URLs, Mazda manual pages, Corvette Action Center LS3 page 7, Mishimoto Camaro 2.0T posts, honda.co.jp full factbook.

### Could not verify (after pass 4)

Closed in pass 4: ~~S85 compression~~ (12.0, BMW ST505); ~~VR38 firing order from a Nissan document~~; ~~Skyactiv-G 2.5
bore/stroke~~; ~~bore/stroke for the Lotus 2GR presets~~ (medium only); ~~3S-GTE SW20 bore/stroke~~ (medium only);
~~idle for the 847 MT-09 / Tracer and the 2011-15 ZX-10R~~; ~~EJ205 basic data~~ (medium); 997.2 GT3 8,500 now has a
second source (still medium).

Still open:
- **Ford 6.2 Boss firing order**: now an open conflict between Ford's own owner's guides (ranked item 1).
- **VR6 manifold grouping** (12v and 24v): not stated in any source opened.
- **Subaru equal vs unequal-length manifolds by market and year**: FHI's 2007 STI release does not say; aftermarket
  listings sell both types for every year, which says nothing about the stock part. EJ255 (2008-14 WRX) not reached.
- **CBX firing order**: still the two candidates of pass 2; the cam-lobe phasing in the factory manual was not found.
- **Harley Evolution 1340 and Sportster idle**: only forum threads found (not used). Firing intervals stay derived.
- **KA24DE / KA24E / SR20DE bore and stroke**: only spec databases found (not used).
- **Idle speeds still missing**: VR38 (Nissan says "no adjustment", no rpm), SR20, 13B-REW, EA888, 2.5 TFSI, GT3s,
  most sport bikes, Milwaukee-Eight 114/117.
- **Stock exhaust geometry for**: small-block Chevy and Ford generations, LS trucks (only "close-coupled catalyst"),
  Hemi Challenger/Charger (pipe size only, from pass 1), 350Z/370Z (only "dual"/"H-pipe"), E46/E9x beyond the
  BMW training manuals, GTI, Wrangler/Tacoma/F-150 (no pipe sizes published), all sport bikes (no header
  diameters). SAE development papers were not reachable beyond abstracts and none was opened. Aftermarket "stock vs
  ours" pages mostly give only their own sizes (Borla, Chevrolet Performance).
- **Not reached**: E36 M3 S52 bore/stroke from BMW (BMW Classic page gives 3,152 cc and 243 hp at 6,000 only), CTS-V
  LSA own sheet, L87, FK2 own sheet, Veloster N bore/stroke and compression, 2017-20 Raptor own sheet, MZR, CP3 890 idle.

Search use in pass 4: about 53 web searches (cap 60), about 85 pages opened, 46 new sources cited.
