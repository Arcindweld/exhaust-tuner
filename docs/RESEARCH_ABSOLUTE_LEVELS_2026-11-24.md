# Absolute exhaust levels on the stationary test: what real cars read (2026-11-24)

Data: `validation/absolute-levels/` (README there). Builds on docs/SOUND_ROUND6_2026-11-24.md §5,
docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md, RESEARCH_VALVED_EXHAUST, RESEARCH_GEOMETRY_TO_SOUND and
validation/loudness. It adds to them and does not repeat them.

## One-page summary for the fabricator

**The answer in one line.** Stock V8 production cars read about **88 dB(A)** on the 20 in (0.5 m) / 45° stationary test.
The middle 80 % of 197 V8 variants, covering 9,246 registrations, read 78–94 dB(A). The tool's default reads
**103.7 dB(A)**. That is **about 16 dB above a stock car**, and 10 dB above the loudest tenth of stock V8s. It is about
where a cat-back plus de-cat, or a factory exotic in its loudest mode, reads: Ferrari 458 at 107, AMG GT at 107,
Jaguar F-Type V8 S at 112.

**Where the numbers come from.** The Dutch vehicle register (RDW) publishes the stationary level and the test rpm for
every registered car as open data. That is the type-approval figure, or, for an individually approved import, the
figure recorded for that car. I pulled 422 variants across 92 model/engine queries: 197 V8 car variants, 59 sixes,
40 fours and 114 motorcycles, plus 323 classic US V8s first registered 1964–79. I then added 25 rows from other sources
(UBA, DfT, magazine and maker tests already in the repo).

**Your exact case: a naturally aspirated 5.7–6.2 L V8, dual 2.5 in (63.5 mm), two mufflers, catalysts, 3,750 rpm, no
load.**
- Expect **about 86 dB(A), range 81–94** (59 RDW variants of US 5.7–6.2 L V8s; median 88, p10–p90 78–94).
- Non-valved examples:

| Car | dB(A) |
|---|---|
| Camaro SS 2010–15 | 85 |
| Mustang GT 2015–17 | 85–87 |
| Challenger 5.7 | 86–89 |
| Charger 5.7 | 85 |
| RAM 1500 5.7 | 88 |
| Tahoe 5.3 | 88 |
| Silverado 6.2 | 78 |
| Grand Cherokee 5.7 | 81–83 |
| Chrysler 300C 5.7 | 84–86 |

- Later generations of the same cars, entered in their loudest mode, read 91–97: Mustang GT 2018+ 92–95,
  Camaro 2016+ 91–97, Corvette C7 92–95. That these generations carry active exhaust valves in EU trim is background
  knowledge, not verified here.

**Most likely reasons the tool reads high (ranked).**
1. The default build has **no catalysts and one small generic muffler**. Its muffler is two chambers of
   179 × 141 mm (7.0 × 5.6 in), about 3.5 L (214 in³) each if those numbers are diameter × length, and it takes only
   12.8 dB. A production system takes about **28 dB(A)**: open-pipe 116.5 against the stock 88.
   - Measured parts of that gap: a catalyst is worth 3.6–10.1 dB and a middle resonator 7.3–13.8 dB (Focus RS,
     stationary at ¾ revs).
   - A production motorcycle system is worth 18 dB against straight pipes (Road King).
   - Industrial silencers rated "residential/critical" give 20–35 dB(A).
2. **The source strength looks right.** The empirical formulas plus a no-load correction put an open pipe on a 300 kW
   engine at 0.5 m at **112–124 dB(A)**, and the tool's 116.5 falls inside that band. So the source is not the main
   error. It should still be checked against one measured open-header reading (none found).
3. **No-load modelling is already in place** (manifold 19.8 kPa). Measured gensets drop about 10 dB from full load to
   no load, and a throttled petrol engine should drop more (about 14 dB, derived). It is worth confirming that the
   model shows a drop of that size.
4. **Measurement rule.** The tests take the maximum over the hold and the throttle release. The release adds 0 to
   +12 dB(A) on ordinary cars, and +20 dB with an overrun ("pops") map. If the tool models only the steady hold, that
   makes it read **low**, not high, so it does not explain the gap. The test-rpm rule (3,750 against ¾ of max rpm) is
   worth about +1 dB on the median car.

**Ranked changes to the tool**

| # | Change | Type | Benefit | Effort |
|---|---|---|---|---|
| 1 | Give the default (or a new "stock-like" preset) **two catalysts plus a resonator or second muffler**, sized like a production V8 system, and check that the panel lands in 81–94 dB(A). Keep "check the model" above 100 dB(A) only for builds without cats or mufflers. | rule change + new check | Removes most of the 16 dB gap and gives the panel a real anchor | M |
| 2 | **Validation targets from the register**: stock non-valved US V8 at 3,750 = 86 ± 4; valved loudest mode 91–97; stock fours 79 (67–90); sixes 87 (82–98); motorcycles 93 (90–99). Show the band on the panel next to the result. | new data | User sees where the build sits against real cars | S |
| 3 | **Modification deltas for the panel caption**: cat-back +8 dB (Focus ST, at 7.5 m); de-cat +4 to +10; resonator out +7 to +14; straight pipes +18 over stock (V-twin); overrun map +20 on release; EU replacement silencer at most +2 over the reference (R59). | new data | Customers ask exactly this | S |
| 4 | **Check the model**: open pipe at WOT against no load at 3,750 should differ by about 10–14 dB; muffler TL at order 4 (250 Hz) on the default can; half-order share (orders 1.5 and 6.5 above order 4 at the tip) with and without an H or X crossover. | new check | Locates the remaining error | S–M |
| 5 | **Release peak**: simulate the snap-off (a short burst of the overrun state after the hold) or say on the panel that the reading can be 0 to +12 dB above the hold level. | new feature / caption | Matches what the meter records | M |
| 6 | **Owner measurement**: one reading on a known car at 20 in, 45°, 3,750 rpm (procedure in RESEARCH_LOUDNESS § 6). Ideally a stock-exhaust V8 whose RDW value is known (e.g. a 2015–17 Mustang GT: 85–87), then the same car modified. | needs an owner measurement | Closes the absolute offset to ±2–3 dB | S |
| 7 | Correct the DfT rows in validation/loudness/measured_levels.csv: their "stationary" values are at **7.5 m (24.6 ft), 1.2 m (47 in) high, 80 % of red line for 5 s then release, LAFmax**, not at 0.5 m. | data fix | Prevents a wrong 0.5 m anchor (80 dB(A) would look like a quiet stock car) | S |

## 1. Stationary levels of real vehicles (Q1)

**Source and method (verified).**
- RDW open data has two datasets:
  - Gekentekende_voertuigen (m9d7-ebf2), for make, model, cc, cylinders and approval number.
  - Gekentekende_voertuigen_brandstof (8ys7-d773), for `geluidsniveau_stationair`, `toerental_geluidsniveau` and
    `geluidsniveau_rijdend`.
- The metadata describes the stationary field as the level of a stationary vehicle with the engine running, in dB(A),
  measured at the associated engine speed as the regulations prescribe. The rpm field is the engine speed of that
  measurement.
- The regulation behind it is UN R51 Annex 3 (or 70/157/EEC before it): 0.5 m, 45°, outlet height and at least
  0.2 m (7.9 in), no load, at least 1 s steady at the test speed, then release. The maximum includes the release
  (rules verified in validation/loudness/legal_tests.csv).
- A third party (Rog Motorsport, October 2026) independently pulled 69 sports cars from the same data. Its numbers
  agree with mine where they overlap: Ferrari 458 107/115, C63 W204 93–94, Mustang S550 93.

**Imports.**
- Cars without an EU approval number were individually approved, and their value was recorded on the car as
  presented.
- The RDW import page says that noise from a non-EU vehicle is a frequent reason for rejection, and it advises fitting
  the right exhausts and, for some cars, EU software. So these values are for cars that pass the Dutch pass-by limits:
  stock US-market or EU-adapted, not modified. Quality B.

**Class results.** Registration-weighted; variants with at least 3 registrations. Source:
`analysis/summary_output.txt`.

| Class | Variants | Registrations | Median dB(A) | p10–p90 | Max |
|---|---|---|---|---|---|
| Car V8, all | 197 | 9,246 | 88 | 78–94 | 115 |
| Car V8, EU type approval | 69 | 5,501 | 89 | 80–96 | 113 |
| Car V8, import approval | 128 | 3,745 | 87 | 78–93 | 115 |
| US NA V8 4.6–6.4 L | 97 | 3,556 | 87 | 78–93 | 100 |
| US NA V8 5.7–6.2 L | 59 | 2,482 | 88 | 78–94 | 100 |
| Car V8 tested at 3,500–4,000 rpm | 124 | 5,384 | 88 | 78–94 | 112 |
| Car six | 59 | 3,842 | 87 | 82–98 | 99 |
| Car four (3–4 cyl, petrol) | 40 | 4,084 | 79 | 67–90 | 94 |
| Motorcycle | 114 | 6,651 | 93 | 90–99 | 107 |
| Classic US V8 1964–79 (individual readings) | 323 | 323 | 85 | 70–94 | — |

Counted one vote per variant instead of one per registration, the medians do not change: V8 89 (81–96), US NA V8 88
(81–94).

**V8 examples.** Modal value of the biggest variant; test rpm in brackets.

| Car | Value |
|---|---|
| Mustang GT 5.0 2015–17 | 87 (3,750) |
| Mustang GT 5.0 2018–24 | 93 (3,750, valved) |
| Mustang 4.6 2005–10 | 87 (4,500) |
| Classic Mustang 289/302 | 86–87 (3,000–3,150) |
| Camaro 6.2 2009–15 | 85 (3,750 / 4,425) |
| Camaro 6.2 2016+ | 91–97 |
| Corvette C5 5.7 | 94 (4,050) |
| Corvette C6 6.2 | 90 (4,425) |
| Corvette C7 | 92–95 (3,750) |
| Corvette C8 | 89 |
| Corvette C6 Z06 7.0 | 95 (4,725) |
| Challenger 5.7 | 89 (3,750–3,863) |
| Challenger 6.4 | 86 (2011–14) / 94 (2014–22) |
| Challenger Hellcat 6.2 SC | 84 |
| Charger 5.7 | 85 |
| RAM 1500 5.7 | 88 |
| F-150 5.0 | 81–82 |
| Silverado 5.3 | 84 |
| Silverado 6.2 | 78 |
| Tahoe 5.3 | 88 (3,900) |
| Escalade 6.2 | 79–93 |
| Chrysler 300C 5.7 | 84 |
| Grand Cherokee 5.7 | 81 |
| Grand Cherokee SRT 6.4 | 83 |
| Firebird 5.7 1993–97 | 94 |
| BMW M3 V8 | 92–94 |
| C63 6.2 M156 | 93–94 |
| C63 4.0 M177 | 90 |
| S 500 | 76 |
| Cayenne S | 85 |
| Lexus IS F | 84 (4,950) |
| Lexus LC 500 | 86 (3,000) |
| Aston Vantage V8 | 89–92 |
| Maserati GranTurismo | 90 / 113 (loud version) |
| F-Type V8 | 86–112 |
| Ferrari 458 | 107 / 115 (at 6,750) |

**Modified states (few with this method).**
- Focus RS Mk2 with a 3 in (76 mm) system at 5,250 rpm: 79.5 with resonator and sports cat; 93.3 without the
  resonator; 89.6 de-catted with resonator; 96.9 with neither.
- Road King: 98 stock, 116 with straight duals.
- Arteon R: 78 with flaps closed, 84 open.
- DfT Focus ST at **7.5 m**: 80.5 stock, 88.5 with a sports exhaust, 108.5 with a pops map.
- Motorcycle maker claims: 101–115.
- MSA race classes, static at 0.5 m (Watson 1995): Clio 87–95, Fiesta 92–109, FVA 99–109. The silenced Formula 3
  car read 110.0 dB(A) LAeq.

**Load.** Every row is at no load.

## 2. What a stock V8 reads, and what modifications add (Q2)

- **Stock, non-valved, production V8**: median 86–88 dB(A), with the middle 80 % at 78–94 on the R51/J1492-type test.
  - The quiet end is luxury and trucks: S 500 76, Silverado 6.2 78, F-150 81.
  - The loud end is sports cars: Corvette C5/C6/C7 90–95, Firebird 94.
- **Stock high-performance V8 with active valves, loudest mode**: 91–97 (Mustang 2018+, Camaro 2016+, C7; valve fitment is
  background knowledge, unverified). Exotics read 105–115.
  - Closed against open on the same car: +6 dB(A) (Arteon R). Within one model, the RDW values of the earlier and
    later generations differ by 6–10 dB (Mustang 87 → 93, Camaro 85 → 91–97, derived from the variant table).
- **Aftermarket cat-back / axle-back**: +8 dB on a Focus ST (stationary at 7.5 m). Taking the resonator out costs
  +7 to +14 dB at ¾ revs (Focus RS).
  - EU replacement silencers are capped at the reference +2 dB(A) (R59), so a legal EU cat-back on a stock-88 car
    reads at most about 90.
  - Not found: a single measured US V8 cat-back at 0.5 m with the method stated. Expected 90–100 (derived: 88 plus
    the +8 to +14 above).
- **Long tubes with catalysts**: about 0 dB at idle on a C5. No stationary 3,750-rpm number was found.
- **Without catalysts**: +3.6 to +10.1 dB (Focus RS, stationary).
- **Straight pipes / open headers**:
  - +18 dB over stock on a V-twin (116 dB(A)).
  - Silenced race classes read 99–110.
  - For a V8 open-header estimate, see § 3 (112–124 at no load).
  - Not found: a measured open-header V8 at 0.5 m.
- **Expected reading for the stated build** (NA 5.7–6.2 L V8, dual 2.5 in, two mufflers, catalysts, 3,750 rpm, no
  load): **86 dB(A), likely 81–94**; with factory valves open, 91–97. The tool's 103.7 is 16–18 dB above the expected
  value, and 10 dB above the top of the stock range.

## 3. From source to reading: the physics check (Q3)

All numbers are in `source_formulas.csv`.

- **Unmuffled sound power (verified formulas).**
  - Bies & Hansen (via Arup): Lw = 120 + 10 log10(kW) − K − l/2.
  - UFC 3-450-02: Lw = 119 + 10 log10(hp) − T − L/4.
  - K or T is 6 dB for a turbo. Both formulas are for rated load on industrial engines.
  - For 300 kW NA: **Lw ≈ 145 dB re 1 pW**, so Lp at 0.5 m over hard ground = 145 − 2.0 = 143 dB unweighted. With
    A(250 Hz) = −8.6 that is **about 134 dB(A) at full rated load** (derived).
- **Measured gensets (JGL).**
  - Unsilenced levels are 110–120 dB(A) at 1 m: 150 kW 114, 350 kW 110, 500 kW 113.
  - The formula gives about 118 dB(A) for 350 kW, so it runs about 8 dB high (derived).
  - JGL states that full load is typically about 10 dB above no load.
- **No load.** A throttled petrol engine at 20 kPa manifold pressure should be about 14 dB quieter than at
  wide-open throttle (blowdown pressure proportional to trapped charge, 20 log10(100/20); derived, not measured).
  - Open pipe at no load, 3,750 rpm, 0.5 m: **112–124 dB(A)**. The tool's 116.5 sits inside that band.
- **Insertion loss needed.** A whole production system takes 116.5 − 88 ≈ **28 dB(A)**. That is "critical" grade in
  industrial terms (EGSA / JGL: industrial 15–25, residential 20–30, critical 25–35, super-critical 35–45 dB(A)).
  - A single silencer gives 8–15 dB(A) at the "industrial/residential" grades of IAC's ES line. The tool's generic
    muffler at 12.8 dB is in that single-can class.
  - Measured parts of the gap: catalyst 3.6–10.1, resonator 7.3–13.8, production bike system 18.
- **Conclusion**: the missing 15 dB is almost all system insertion loss (cats, resonator, muffler volume), not the
  source.

## 4. Method details that move the number (Q4)

The full table is in `method_differences.csv`.
- **Reading = maximum, not steady.**
  - R51.03: the maximum over the at-least-1 s hold *and* the deceleration.
  - SGI (J1492): fast, max-hold.
  - NZ: hold at least 1 s, then release.
  - J1492 (2023) is a speed-**sweep** method, with ISO 5130:2019 provisions in its Appendix A. Its abstract says it
    does not check realistic loads.
  - J1169 was cancelled in July 2007.
  - Measured effect: the release maximum equals the steady level on some cars and sits **up to +12 dB(A)** above it on
    others, with the firing band up 18 dB (Augusztinovicz & Bunat 1980). An overrun map adds +20 dB (DfT).
- **Rpm rule.**
  - R51/J1492: 75 % of the rated-power speed S, capped at 3,750 between 5,000 and 7,500.
  - 13 CCR 1036: ¾ of **maximum** rpm.
  - NZ: 75 % of the max-power speed, with a V8 default of 3,000.
  - On RDW cars approved at two speeds (30 pairs), the median change is +13 dB per decade of rpm, about +1 dB for
    +20 % rpm, but the scatter runs −9 to +13 dB (`analysis/rpm_pairs_output.txt`; the pairs mix approval versions).
- **Twin outlets.**
  - R51 and NZ: measured separately if more than 0.3 m (11.8 in) apart, and the louder counts.
  - NZ: together if closer.
  - MSV track days: from the median point.
- **Background.** At least 10 dB below the reading, nothing reflecting within 3 m (10 ft), microphone at outlet height
  and not below 0.2 m (7.9 in).
- **What the tool should simulate to match**: no load at the target speed, the near tip at 0.5 m with the far tip at
  its own distance (done in round 6), and the **maximum over hold plus release**. A model of the hold alone reads 0 to
  12 dB low.

## 5. Pass-by (Q5)

- RDW pass-by values (approval figure; R51.02 full-throttle or R51.03 urban by date, not split):
  - V8 cars: median 74 dB(A) (70–76).
  - Fours: 68 (65–71).
  - Motorcycles: 75 (73–77).
  - Current R51.03 M1 limits: 68–72 dB(A) by class and phase (legal_tests.csv).
- **Stationary minus pass-by**, same variant (296 car variants): median **14 dB** (p10–p90 5–22). Motorcycles: 18 dB
  (14–23).
- Regressions:
  - Cars: stationary = 16.2 + 0.97 × pass-by, r² = 0.10.
  - Motorcycles: stationary = 24.8 + 0.92 × pass-by, r² = 0.17.
- The stationary level barely predicts the pass-by level. This agrees with Augusztinovicz & Bunat ("no close
  connections" across vehicle types) and with Watson 1995 (no relation for individual race cars).
- Implication for the tool: do not derive pass-by from stationary. Use the offset only as a sanity band (pass-by
  ≈ stationary − 14 ± 9 dB).

## Sources (all opened)

1. RDW Open Data, Gekentekende_voertuigen and Gekentekende_voertuigen_brandstof (API and metadata), read 2026-11-24. https://opendata.rdw.nl/resource/8ys7-d773.json, https://opendata.rdw.nl/api/views/8ys7-d773
2. RDW, Auto, motor of brommer van buiten de EU laten goedkeuren. https://www.rdw.nl/zakelijke-partners/fabrikant/keuren-bij-invoer-van-buiten-europa/auto-motor-of-brommer-van-buiten-de-eu-laten-goedkeuren
3. Rog Motorsport, U.1 stationary noise level: 69 sports cars compared (2026). https://rogmotorsport.com/en/blogs/rog/registration-certificate-noise-level-u1
4. AJJV for DfT, Roadside Vehicle Noise Measurement Phase 3 Part B (2023). https://assets.publishing.service.gov.uk/media/656f5fd09462260721c5696e/work-order-T0218-roadside-vehicle-noise-measurements-phase-3-part-b.pdf
5. LVVTA, NZ Car Construction Manual ch. 11 part 1 (Noise), and LVVTA Standard Exhaust Noise Emissions. https://lvvta.org.nz/documents/nz-car-construction-manual/NZ-Car-Construction-Manual-CH11-Emission-Systems-Part-1-Noise.pdf, https://www.lvvta.org.nz/documents/standards/LVVTA_STD_Exhaust_Noise_Emissions.pdf
6. F. Augusztinovicz, B. Bunat, close-proximity method, Noise Control Eng. 14(2), 1980. https://last.hit.bme.hu/download/fulop/Publikaciok/NCEJ_CloseProx.pdf
7. A. E. Watson, Research into the control of motor sport noise, Proc. IOA (1995). https://www.ioa.org.uk/system/files/proceedings/ae_watson_research_into_the_control_of_motor_sport_noise_0.pdf
8. Arjunan & Baroutaji, Sound pressure level of a Formula 3 car and detachable muffler tip (Aston/Wolverhampton). https://research.aston.ac.uk/files/127843814/Arjunan_and_Baroutaji_Sound_pressure_level_Formula_3_car_and_detachable_muffler_tip.pdf
9. Arup/Strutt, Empirical engine noise (Bies & Hansen formulas). https://strutt.arup.com/help/Empirical/LMEngine.htm
10. UFC 3-450-02 engine exhaust (tpub mirror). https://buildingcriteria2.tpub.com/ufc_3_450_02/ufc_3_450_020017.htm
11. J. G. Lilly, Engine Exhaust Noise Control (JGL Acoustics). https://www.enoisecontrol.com/wp-content/uploads/2014/12/engine_exhaust_sound_control_barrier_wall.pdf
12. Generator Source, Generator silencers (EGSA grades). https://www.generatorsource.com/Generator-Silencers.aspx
13. IAC Acoustics, Engine exhaust silencers catalogue. https://www.byggematerialer.dk/exhaust-lyddaempere-1162218/fil-files/IAC%20Engine%20Exhaust%20Silencers.pdf
14. SAE J1492_202311 abstract (SAE Mobilus). https://saemobilus.sae.org/standards/j1492_202311-measurement-light-vehicle-stationary-exhaust-system-sound-level-engine-speed-sweep-method
15. ISO 5130:2019 preview (ANSI webstore). https://webstore.ansi.org/preview-pages/ISO/preview_ISO+5130-2019.pdf
16. Commonwealth of Australia, Vehicle noise (ADR 83/00 signature data). https://www.infrastructure.gov.au/infrastructure-transport-vehicles/vehicles/vehicle-safety-environment/vehicle-noise
17. NSW EPA, Managing motor vehicle noise. https://epa.nsw.gov.au/sites/default/files/21p3040-managing-motor-vehicle-noise.pdf
18. EPA Victoria, Bendigo vehicle noise testing (media release). https://epa.vic.gov.au/about-epa/news-media-and-updates/media-releases-and-news/fines-likely-following-bendigo-vehicle-noise-testing
19. Okayama Univ. Mem. Sch. Eng. 9(2), exhaust pulsation paper (qualitative BMEP/blowdown statement). https://ousar.lib.okayama-u.ac.jp/files/public/1/15665/20160527210250753005/Mem_Sch_Eng_OU_9_2_35.pdf
20. Repo cases reused: validation/geometry-to-sound/cases.json (Focus RS, Road King, C5), validation/valved-exhaust (Arteon R), validation/motorcycle/maker_static_noise_claims.csv.

Opened without usable data: SEMA eNews 2019 (no referee statistics), Perrin dB blog (no numbers), BAFU/TCS 2019
motorcycle study (pass-by only), UBA TEXTE 161/2020 (pass-by in the part read), DfT Phase 2 (no stationary results in
the part read), Corvette Forum threads (no method), The Autopian (pass-by gearing only). Not retrieved: audizine
thread (site error).

## Could not find or verify

- A measured **US V8 cat-back, header or open-header** stationary reading at 0.5 m with the method stated. None was
  found; the deltas used come from a turbo five-cylinder and a V-twin.
- California **BAR Referee** or **CHP** statistics (pass rates, level distributions) and **SEMA/CARB** test-programme
  data. None were published on the pages opened.
- **Swiss/Austrian roadside stationary studies** with measured-minus-homologated statistics. The two studies opened
  were pass-by only.
- **UK track static results by car**: only limits, plus class ranges from Watson 1995.
- **ISO 5130:2019 body text**: hold time, reading rule and fast/slow are not in the preview. **J1169** text: cancelled
  2007, not read.
- **Bies & Hansen octave corrections** (Table 11.19) and the pipe-length unit in the Arup formula.
- **Measured load dependence for a throttled petrol engine** (dB per bar BMEP). The 14 dB figure is derived; the 10 dB
  figure is for diesel gensets.
- **Australian ADR 83/00 signature spreadsheet**: located but not downloaded (RDW already covered the vehicle classes).
- **Fast vs slow meter response** and **reflecting-wall** effects: not quantified in any source opened.
- Whether the tool's default has an H or X crossover and how its no-load WOT difference behaves: not checked (no runs
  allowed on this machine).
