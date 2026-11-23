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
  - The 2.3 EcoBoost firing order (assumed 1-3-4-2).
  - The 6.2 Boss order (the preset uses `f351`; no source opened).
  - The bank angle of the Windsor and LS (90 deg, not restated in an opened source).
- **Rated power:** the LS3's 430 hp at 5,900 / 424 lb-ft at 4,600 was not re-checked against a GM sheet (Holley says
  436 / 428).
