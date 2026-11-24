# Turbo-diesel pickups, powersports and small engines: what the tool must do differently (research, 2026-11-23)

Scope: the other engines a custom shop gets asked to build exhausts for: turbo-diesel pickups; side-by-sides, ATVs,
snowmobiles and watercraft; small singles and twins (karts, generators, lawn equipment). It adds to, and does not
repeat, RESEARCH_TURBO_ROTARY_TWOSTROKE (turbine as a muffler, two-stroke pipes, CIK and FIM limits),
RESEARCH_GASPATH_PARTS F2 (the one measured DPF transmission loss), RESEARCH_MOTORCYCLE_EXHAUST (J2825, the bike
silencer rule of about 10 × displacement), RESEARCH_LOUDNESS_AND_DRONE and RESEARCH_EMISSIONS_LEGAL_BUILDS.

**Emissions rule, carried through every section:** the tool never advises removing or defeating emissions equipment.
On a diesel the DOC, DPF, SCR, DEF dosing and EGR stay. Every diesel number below is for work **after** the last
aftertreatment part ("DPF-back" or "SCR-back") or for sizing a pipe that keeps the full train.

Tags: **verified** (read in a source opened in this pass), **maker's claim**, **derived** (arithmetic shown),
**secondary** (dealer, enthusiast site, track rules), **unverified**. Quotes are under 15 words. Data are in
`validation/other-engines/` (README there). About 50 web searches and 75 page fetches were used. About 60 pages
were read; 15 could not be fetched or held nothing useful.

---

## Summary for a fabricator: what to change in the tool, ranked

| # | Change | Kind | Benefit | Effort | Confidence |
|---|---|---|---|---|---|
| 1 | **Diesel mode: size pipes on mass flow and check them against the maker's back-pressure limit, with the aftertreatment kept.** Mass flow is about **0.13 lb/min per hp (0.0013 kg/s per kW)** (Cummins 6.7 genset: 1,439 cfm at 954 °F (512 °C) at 306 bhp gives 0.305 kg/s, 40.4 lb/min, A/F about 22.5). Limit card: Cummins B6.7 with its one-box DOC/DPF/SCR allows **29–35 kPa (8.5–10.3 inHg, 4.2–5.1 psi)** total by rating, with a 4 in (102 mm) pipe "normally acceptable". The tool sums aftertreatment (entered or default), pipe, bends and muffler, and shows the margin. | new feature | Correct diesel sizing; stops the gasoline rules (hp-based diameters) being used on a diesel | M | high on the limits and the anchor; medium on the per-hp figure for pickups at 2,800 rpm |
| 2 | **4 in vs 5 in (102 vs 127 mm) after the DPF: show the computed difference, it is small.** Derived for a 470–500 hp pickup: 4 in runs about Mach 0.24–0.27 and loses about 3–4 kPa (0.45–0.6 psi) over 4 m (13 ft) of straight pipe. 5 in runs Mach 0.15–0.17 and loses about 1 kPa (0.15 psi). The gap is 2–3 kPa against a 29–35 kPa budget. Banks: 1 psi less after the turbine gives about 3–4 psi less before it, and on 2024+ Duramax a drop of "a couple of psi" after the DPF can set a fault. So the tool should warn both ways: too much restriction, and too little on trucks that monitor it. | new check | Honest answer to the most common diesel question | S | derived (friction only); maker's claim on the leverage and the fault |
| 3 | **OHV sound card (J1287) with the test rpm worked out.** California CVC 38370: **96 dB(A)** at 20 in (0.5 m) for OHVs built 1986 or later (101 dB(A) earlier). For competition OHVs it is 96 from 1998 (101 earlier). Forest Service: 96 dB(A) where no state law applies. Test speed = **½ of maximum rated rpm** from the tables. If a model is not listed: ½ of redline and add a 3 dB tolerance, or the noise-label rpm ÷ 1.9 (0–175 cc), ÷ (2.18 − 0.0016 × cc) (176–675 cc), ÷ 1.1 (over 675 cc). Microphone 45° off the outlet axis, at outlet height. Snowmobiles (Wisconsin): **88 dB** stationary (J2567) and 78 dB(A) pass-by for machines from July 1975 on. Show the tool's predicted 0.5 m level with **±3 dB** (Wyle: J1287 against pass-by r = 0.82, typical error 2.3–2.9 dB; ±5 % rpm is about 1.5 dB). | new data + new feature | Answers "will it pass at the trailhead / in the park" | S | high |
| 4 | **Spark-arrester card and check.** Screen openings no larger than **0.023 in (0.58 mm)**, total open area **at least 200 %** of the smallest exhaust-port area, 100 h life. Trap and centrifugal types: at least 80 % cold-test efficiency (about 90 % hot). Older ratings give flow at 1 psi (6.9 kPa) of back pressure. Exempt: a turbo with all the flow through the turbine, an unmodified DPF, and a qualified catalyst. Straight-through glass-packs never qualify. The tool should size the screen from the port area and add its pressure drop. | new check | Legal on federal land in fire season, and a real restriction to model | S | high |
| 5 | **Small-engine silencer sizing by displacement and rpm.** Billey's rule (as quoted by Ahmedov et al. 2018): V_muffler = K · V_d / N, with K 5,000 (tractor), 10,000 (urban/rural vehicle), 35,000 (truck), 50,000 (car). At 3,600 rpm that is **1.4 ×, 2.8 ×, 9.7 ×, 13.9 ×** displacement. Their 435 cc single came out at 4.3–6.0 L (10–14 ×). Show it beside the bike rule (about 10 ×) and the Vizard 8 × termination box that the tool already prints. Back-pressure window: Honda GX630 **6.5–14.0 kPa (0.9–2.0 psi)** at 3,600 rpm, 30 mm (1.2 in) from the flange. | rule change + new data | First sourced number for kart, generator and mower cans | S | medium (old empirical rule, no measured IL with it) |
| 6 | **Singles and twins: say whether it is heard as rhythm or pitch, and show fluctuation strength and roughness.** Firing rate f = cylinders × rpm / 120. Below about **20 Hz** a firing rate is heard as beats (fluctuation strength, peak at 4 Hz). From 20 to about 300 Hz it is roughness, peaking at 70 Hz. Melodic pitch needs at least **about 30 Hz** (Pressnitzer, Patterson, Krumbholz 2001). A single at a 1,500 rpm idle fires at 12.5 Hz (a thump train). The same engine governed at 3,600 rpm fires at 30 Hz, the edge of pitch. A 360° twin at 1,200 rpm fires at 20 Hz. Add this line under the Sound tab result for 1–3 cylinders. | new feature | Explains why a single "thumps" and a V8 "hums", and gives a target metric | S | high on thresholds; low on any jury data for singles (none found) |
| 7 | **Diesel model inputs that differ from gasoline.** No throttle: the gas is lean (A/F about 20–25 at rated, derived above), so γ ≈ 1.36–1.38 at 400–600 K (127–327 °C) instead of a rich-gas 1.33. Unverified: standard air table. Post-turbine temperature at rated is about 485–512 °C (905–954 °F) (genset), with regen spikes to 620 °C (1,148 °F) at the outlet (Mack). Fixed-geometry rules (turbine as a 6 dB muffler, from the earlier brief) do not apply to a VGT: use the measured VGT trend (TL falls as the vanes open). Firing frequency at highway cruise: inline 6 at 1,600–1,800 rpm = **80–90 Hz**; V8 = **107–120 Hz**. | rule change | Right resonance frequencies and gas speed on diesels | S | medium |
| 8 | **DPF as the main silencer in diesel mode.** Use the existing measured DPF two-port (clean about 5–14 dB from 100 Hz to 1 kHz; loaded 15–35 dB). Clean DPF restriction is of the order of a muffler: less than 1 kPa more than the OEM muffler on a Cummins B3.9 nonroad engine (DieselNet). A DPF-back system mostly changes what happens after the strongest attenuator. Measured in-cab on a 4 in Duramax straight turbo-back: steady cruise within **±1.6 dB** of stock, full-throttle acceleration **+7.3 dB**. | rule change + new check | Sets the right expectation: DPF-back is a small sound change at cruise | S | medium (one magazine test; generation and emissions status not stated) |
| 9 | **Fixed-geometry kart classes as locked presets.** LO206: header RLV EXF5520 at 17.50 in (444.5 mm), or EXF5507/5511 at 18.75 in (476.3 mm) ±0.25 in. Silencer RLV B91XL (4104) with all four baffles. 6,150 rpm ignition limit. Clone (AKRA box stock, track copy): RLV BL-91/4104, wrap mandatory, cam 218.5°/221.5° at 0.050 in. The tool should show the tuned rpm of the fixed length and say the class does not allow changes. | new data | Kart customers get the legal answer first | S | high (rulebook) |
| 10 | **Powersports presets (10 engines) and diesel presets (7 engines)** from maker sheets: Cummins 6.7, Duramax L5P, Power Stroke 6.4/6.7, EcoDiesel 3.0, Talon 999 twin, Rotax 900 ACE, 1630 ACE, 850 E-TEC, Honda GX120–GX390, GXR120, GX130, LO206 (see `preset_candidates.csv`). | new data | Fewer typed inputs | S | maker data mostly; diesel firing orders and 6.0/6.4 rows secondary |
| 11 | **Owner measurements:** (a) on a customer DPF-back diesel job, back pressure before and after the new section at full load and at 60 mph (97 km/h) cruise, plus in-cab dB at cruise; (b) one J1287 reading with the shop meter on a UTV, stock and with the new can, at the table rpm; (c) a GX200/clone can: static back pressure at 3,600 rpm and dB(A) at 7 m (23 ft). | needs an owner measurement | Turns rows 2, 3 and 5 into validated cases | S each | — |

---

## 1. Turbo-diesel pickups

### 1.1 Engine data for presets (`preset_candidates.csv`)

- **Cummins 6.7 inline 6** (verified, maker): bore 107 mm (4.21 in), stroke 124 mm (4.88 in), 6.69 L (408 cu in)
  (Cummins QSB7-G5 sheet; C200D6D sheet 106.9 × 123.9 mm). 2019 Ram HD (Stellantis release, January 2019): HO 400 hp
  (298 kW) at 2,800 and 1,000 lb-ft (1,356 N·m) at 1,800, **16.2:1**. SO 370 hp at 2,800 and 850 lb-ft at 1,700,
  **19.0:1**. VGT, boost up to 33 psi (228 kPa). DieselHub (secondary) gives 16.5:1 HO and 18.8:1 SO for 2019–24, so
  the sources conflict: use the maker. Also from DieselHub: firing order 1-5-3-6-2-4, about 3,200 rpm governed on
  pickups, 420 hp / 1,075 lb-ft (2021–24 HO), 430 hp (2025–26), HE351VE (2007–12), HE300VG (2013+). Medium-duty B6.7:
  2,600 rpm governed (Cummins bulletin).
- **Duramax L5P V8** (verified, GM Powered Solutions): 103 × 99 mm (4.06 × 3.90 in), 6,604 cc, **16.0:1**, firing
  order **1-2-7-8-4-5-6-3**, 470 hp (350 kW) at 2,800, 975 lb-ft (1,322 N·m) at 1,600. Maximum powered speed 3,450
  rpm, maximum braking speed 4,800 rpm. Cooled EGR, SCR and DPF. Earlier generations' ratings are secondary
  (DieselHub timeline: LB7 300 hp at 3,100 … LML 397 hp at 3,000).
- **Power Stroke 6.7 V8**: 3.90 × 4.25 in (99.1 × 108.0 mm), 16.2:1 (EngineLabs, secondary). Reverse-flow heads
  with the exhaust in the valley. Single-sequential dual-compressor VGT (GT32) up to 2014; GT37 from 2015 (88 mm
  compressor, 72.5 mm turbine, no wastegate). Ford.com (maker): 475 hp at 2,600 and 1,050 lb-ft at 1,600, with EGR,
  SCR and DPF. 2024 HO (dealer page quoting Ford): 500 hp at 2,600, 1,200 lb-ft at 1,600, 15.2:1. Firing order
  1-3-7-2-6-5-4-8, bank 1 = cylinders 1–4 on the passenger side (rerev, secondary). **Do not use a gasoline Ford V8
  bank split**: the turbo sits in the valley, so the "headers" are two short valley manifolds.
- **Power Stroke 6.4** (DieselHub, secondary): 98.2 × 105.0 mm, 17.5:1, 1-2-7-3-4-5-6-8, 350 hp at 3,000, governed
  at about 3,700 rpm, compound sequential turbos (HP VGT + LP fixed), DOC + DPF.
- **EcoDiesel 3.0 Gen 3** (Stellantis, maker): 16.0:1, 260 hp at 3,600, 480 lb-ft at 1,600, water-cooled VGT. The
  dual-loop EGR takes its low-pressure loop **after the DPF**. A DPF-back pipe therefore sits next to an EGR pick-up:
  do not move or alter that tap.
- Valve timing: **not published** by any maker page opened (gap).

### 1.2 Mass flow and temperature (the sizing basis)

- *Anchor (verified, maker):* Cummins C200D6D genset, QSB7-G5 6.7 L at 1,800 rpm. Standby: 306.2 bhp, exhaust
  **1,439.3 cfm at 954.4 °F (512 °C)**, fuel 14.7 gal/h (55.6 L/h). Prime: 277.6 bhp, 1,335.8 cfm at 904.2 °F (485 °C).
- *Derived:* ρ = 101,325 / (287 × 785.6 K) = 0.450 kg/m³. 40.76 m³/min × 0.450 / 60 = **0.305 kg/s (40.4 lb/min)**,
  which is **0.132 lb/min per bhp**. Fuel is 0.0130 kg/s, so A/F ≈ 22.5. The assumption is that the cfm is stated at
  stack temperature and 1 atm; the sheet does not say.
- *Pickup estimate (derived):* at 0.132 lb/min per hp: L5P 470 hp → 0.47 kg/s (62 lb/min); Cummins 430 hp → 0.43
  kg/s (57 lb/min); 6.7 PS 500 hp → 0.50 kg/s (66 lb/min). A pickup at 2,800 rpm and higher specific output likely
  runs richer (lower A/F), which changes this by perhaps ±15 %. This is not verified (no pickup exhaust-flow figure
  found).
- *Gasoline comparison (derived):* about 0.11 lb/min per hp (BSFC 0.5 lb/hp·h, A/F 12.5). Per hp, a diesel moves
  about 20 % more mass but at a lower temperature. Size on mass flow and the temperature at the pipe, not on hp.
- *Temperatures after the aftertreatment (verified, Mack B6.7 body builder):* gas leaving the system up to 505 °C
  (930 °F), and 620 °C (1,148 °F) at the outlet during a normal regen. The one-box skin is about 300 °C (572 °F), and
  surface readings during active regen reach 517 °C (963 °F) at the outlet flange. **Do not remove the diffuser**: it
  lowers outlet gas by up to 250 °C, measured 152 mm (6 in) from the outlet. Keep 152 mm (6 in) from lines, harnesses
  and ECUs, or shield them.

**The tool today:** mass flow in lb/min and kg/s appears in the intake/turbo and wastegate code (≈ line 29658), not
in exhaust pipe sizing. No diesel engine preset (grep: Cummins/Duramax/Power Stroke appear only as MAF parts). No
diesel mode. **Proposed:** a diesel switch on the 4-Stroke tab. It takes mass flow from hp × 0.132 lb/min or from the
user, the gas temperature at each section from the rows above, and γ about 1.36. Pipe diameter is chosen for
Mach ≤ 0.3 after the turbine, plus the restriction check in 1.3. **Validate:** D1 in `cases.json` (0.305 kg/s at
512 °C).

### 1.3 Maker back-pressure limits (`backpressure_limits.csv`)

- **Cummins B6.7 (US2017) with its one-box DOC/DPF/mixer/SCR, Mack MD body builder (verified):** 220 hp 29 kPa
  (8.5 inHg); 240 hp 31 (9.1); 250 hp 32 (9.5); 260 hp 33 (9.7); 280 hp 32 (9.5); 300 hp 35 kPa (10.3 inHg). In psi
  that is 4.2–5.1 (derived). The text places the measurement in the exhaust piping in relation to the SCR (wording
  "after the SCR"). Measure after any modification downstream of the SCR. 4 in (102 mm) ID is normally acceptable.
- **Cummins ISB6.7 CM2350 training text (verified):** "Maximum Back Pressure measured at the turbocharger outlet" is
  **1.5 psi (10.3 kPa, 3.05 inHg)** at rated speed and load. This is far below the Mack totals, so it is probably a
  pre-aftertreatment or post-aftertreatment figure from another context. **Unresolved:** the tool should show both
  and say which point each applies to.
- **Generator-set engines** (Cat, Cummins, Deere, DDC/MTU; 15 to over 1,000 kW; no aftertreatment): **6.7–10.2 kPa
  (27–41 inH2O)** (DieselNet). A typical industrial muffler alone is about 6 kPa. VERT retrofit guidance with filter:
  40 kPa (<50 kW), 20 kPa (50–500 kW), 10 kPa (≥500 kW). Makers are "usually much more conservative" than VERT.
- **Pickups (Ram/GM/Ford upfitter guides):** **not found**. Searches found no light-duty pickup upfitter page with a
  number. Ford BBAS and GM Upfitter pages were not retrieved. Until found, use the Cummins B6.7 medium-duty totals as
  the nearest published maker figure, marked as such.

### 1.4 Aftertreatment acoustics and flow

- DPF TL (prior brief, verified): clean about 5 → 14 dB over 100 Hz–1 kHz; soot-loaded 15–35 dB. Hua, Herrin, Wu,
  Elnady (Applied Acoustics 74, 2013): plane-wave modelling of a DPF holds "regardless of the diameter" if cells are
  small (abstract, no dB). Lielens et al. (DAGA 2018): FE models fit a measured DPF TL with mean error 2.3–3.6 dB and
  RMS 3.9–5.4 dB; agreement is worse above 1.8 kHz (verified text; curve values only in a figure).
- Clean-DPF restriction: less than 1 kPa above the OEM muffler (Cummins B3.9-C nonroad, 6 L filter, DieselNet).
  Loaded-filter pressure drop in kPa against soot g/L: **not found** in an open source (a Chalmers 2024 thesis
  gives only normalised values).
- SCR catalyst and mixer TL: **not found**.
- **Proposed:** in diesel mode, put a DPF two-port (clean curve) and a lumped restriction (user value, default
  "clean filter ≈ muffler") ahead of the user's pipe. Label the loaded case as a range.

### 1.5 DPF-back systems: what changes

- aFe 4 in DPF-back on a 6.7 Cummins (CARB EO D-550-4, DPF kept): "very slight" note change; a package claim of +5
  hp, +12 lb-ft with the intake (maker's claim, intake gain not separated).
- Corsa 4 in turbo-back on a Duramax (generation and emissions status not stated), in-cab sound meter, three runs:
  against stock, idle −0.3 dB, 35 mph +0.3, 60 mph +1.6 (stock quieter), 0–60 acceleration **+7.3 dB**. Against a
  generic aftermarket system: 35 mph −5.7 dB. RPM was not given. This is used only as a size-of-effect case (D3).
- Diesel World: 4 in is enough for about 90 % of trucks, including 800 hp builds; 5 in gives "a much deeper" note and
  more in-cab drone. No numbers (magazine opinion).
- Banks, 2024–26 Duramax: a drop of "a couple of PSI" after the DPF can set a fault. 1 psi after the turbine ≈ 3–4
  psi before it (maker's claim). Banks also measured 51.3 psi (354 kPa) at the manifold outlet on a modified L5P
  making 850 hp (not stock rated power; maker's article).
- **Derived pipe comparison (row 2):** ID 3.87 in (98.3 mm) for 4 in × 0.065 in tube, ID 4.87 in (123.7 mm) for 5 in.
  Gas 450–550 °C (842–1,022 °F), friction factor 0.02, 4 m (13 ft) straight. At 0.47 kg/s: 4 in 127–144 m/s,
  Mach 0.24–0.26, dynamic pressure 3.9–4.5 kPa, friction 3.2–3.6 kPa. 5 in 80–91 m/s, Mach 0.15–0.16, 1.6–1.8 kPa,
  friction 1.0–1.2 kPa. Bends and tip add to both.

### 1.6 Drone, stacks and noise shares

- Firing frequencies (derived): inline 6 at 1,600 / 1,800 rpm = 80 / 90 Hz; V8 = 107 / 120 Hz. A forum case on a
  7.3 L V8 truck put the drone at 1,550–1,750 rpm with phone-app peaks at 99 and 125 Hz (secondary, no after
  data). That agrees with 4 × rpm/60 = 103–117 Hz. The existing drone screen (cab modes, RESEARCH_LOUDNESS_AND_DRONE)
  applies unchanged with these frequencies.
- Stacks against under-bed exits: no measured comparison found. Mack: aim the stack outlet so rain cannot enter.
  Freightliner M2 (2007): outlet parallel to the ground within 5°, pointing down. Keep 300 mm (11.8 in) from tyres,
  hoses and frame rails, and not below the bottom of the aftertreatment.
- Diesel combustion noise against exhaust noise: the earlier engine-noise data (Close and Wesler, TRB SR 152) remain
  the only source. No pickup split found.

### 1.7 What a diesel changes in the 1-D model

- **No throttle; lean gas.** A/F about 22.5 at rated (derived) and higher at part load. Model the exhaust as near-air:
  γ ≈ 1.395 at 400 K, 1.376 at 600 K, 1.364 at 700 K (derived from standard air c_p values not re-opened this pass,
  so **unverified**). R = 287 J/kg·K.
- **Lower exhaust temperature at part load:** the tool's single gasoline EGT default would set every pipe resonance
  too high. Use rated 485–512 °C after the turbine (anchor), and ask for a cruise value.
- **High boost and turbine expansion:** use the earlier brief's T4 formula, and for VGTs the "TL falls as vanes open"
  trend.
- **Pilot injection** softens combustion noise; it does not change the exhaust source in the 1-D sense. No
  measurement linking pilot injection to tailpipe noise was found.

---

## 2. Side-by-sides, ATVs, snowmobiles, watercraft

### 2.1 Engines (`preset_candidates.csv`)

Talon 1000: 999 cc parallel twin, 92.0 × 75.15 mm, 10.0:1, 46 mm throttle bodies (Honda). The crank phasing was
**not on the page**. Rotax 900 ACE: 899 cc triple, 74 × 69.7 mm, 11.0:1, 60 hp / 7,000 rpm or 90 hp / 8,000 rpm
(NA). The Turbo RR in a 2021 Maverick X3 makes 195 hp with an intercooler (Can-Am). Polaris ProStar 1000: 999 cc
DOHC twin, 114 hp; bore and stroke were not on the page. Rotax 1630 ACE (Sea-Doo): 100 × 69.2 mm, 130–300 hp,
supercharged 8.3–8.4:1, 8,000 rpm. Rotax 850 E-TEC (Ski-Doo): 849 cc two-stroke twin, 82 × 80.4 mm, electronic RAVE,
7,900 rpm.

Watercraft exhausts are water-cooled. The Rotax sheet does not describe water injection, so the wet-exhaust acoustics
are a gap. The tool should refuse to model a watercraft exhaust as a dry pipe.

### 2.2 Spark arresters (`spark_arrester_rules.csv`)

- Forest Service FAQ and Spark Arrester Guides (2012 OHV vol. 3; 2021 guide dated March 2023), verified:
  - Screen opening ≤ 0.023 in (0.58 mm), checked with 0.024 in gauze.
  - Screen open area ≥ 200 % of the smallest exhaust-port cross-section; 100 h life.
  - General-purpose (trap) types: ≥ 80 % on the cold test at all flow rates (≈ 90 % on a hot engine), to FS 5100-1c
    or the latest SAE J350.
  - Trap types are mounted within 45° of the qualified position (5100-1d: 60°, including 15° for grade). Screens can
    sit in any orientation.
  - Older ratings give the flow in cfm at 1 psi (6.9 kPa) of back pressure. The calculated flow requirement for
    screen types was dropped.
  - Exempt: a turbo with 100 % of the flow through the turbine (no wastegate), an unmodified DPF, and FS-qualified
    catalysts. Not acceptable: straight-through glass-packs, and a clean-out welded shut. Any change from the
    qualified drawing voids it.
- Listed UTV/ATV flows: Hisun 30–108 cfm; Polaris AEC 1262813 218 cfm; M4 off-road 424 cfm. Screen types listed:
  Flowmaster 7202/7203 (Maverick) and 7704 (YXZ1000).
- What the 5100-1 test does in detail (particle sizes, rig) was **not retrieved**: the GSA-hosted 5100-1c copy was
  rate-limited.
- **Proposed check:** for a screen arrester, the screen open area must be ≥ 2 × the port area. Report the screen
  diameter × length that gives it at the chosen wire mesh, and add the screen loss to the restriction sum.

### 2.3 Sound limits and the J1287 test (`ohv_sound_limits.csv`)

- California CVC 38370 (statute text, verified):
  - Operation: 96 dB(A) at 20 in by J1287 for OHVs built 1986 or later, 101 earlier. Competition OHVs: 96 from 1998,
    101 earlier. The Wyle report says 1988 in one place; the statute says 1998.
  - New-vehicle pass-by at 50 ft (15.2 m): 82 dB(A) from 1986.
- Test set-up (Forest Service OHV guide, verified):
  - Speed: ½ of maximum rated rpm from the tables (alternatives in summary row 3).
  - Microphone 20 in (0.5 m) behind the outlet, 45° to its axis, at outlet height. Slow, A-weighted.
  - Ambient at least 10 dB below the machine; wind under 20 mph (9 m/s); no reflectors within 16 ft (5 m).
- California test-rpm table examples (verified): TRX450R 3,750; TRX680FA 3,000; Rhino 660 3,000; Rhino 700 2,625;
  RZR 800 3,050; RZR XP 875 4,125; CRF450R 4,500.
- Snowmobiles (Wisconsin 350.095, verified): 78 dB(A) total for new machines built from July 1975, and **88 dB**
  stationary exhaust-and-engine by J2567 (January 2004 edition) from July 1975 on (90 dB for 1972–75). Federal parks:
  78 dB(A) at 50 ft. The J2567 microphone distance and rpm are **not in the free sources opened**. An older Wisconsin
  proposal used 4 m (13.1 ft), 1.22 m (4 ft) high, 4,000 rpm, with −2/−4 dB surface corrections.
- **The tool today:** has California VC 27151 and J2825 stationary bike limits (≈ lines 24420–24493). It has no J1287,
  OHV or snowmobile entry (grep). **Proposed:** add J1287 (96/101 by year) and J2567 (88) to the same limit card,
  with the test rpm computed from the preset's rated rpm.

### 2.4 Measured effects of aftermarket systems

- Wyle (2005) Table 4-1, J1287 dB(A), verified:
  - CRF-450R: stock 99, FMF "Q" 93.
  - XR-400R: stock 89; modified tip 95; FMF Q 91; Pro Circuit T4 98.
  - CRF-250X: stock 88–90; FMF Q 91; Yoshimura Quiet 93; PC496 95.
  - Foreman ATV: stock 89, FMF Powerline 91. YFZ450 and TRX450R stock 84.
  - A quiet can can take a big single **6 dB down**. A "performance" can adds **2–9 dB**.
- UTVs (maker's claims, via UTV Action): HMF Twin Loop on a RZR XP 1000 is 8–10 dB quieter than stock with no power
  loss. HMF Titan slip-on: +8–10 hp, +5–6 lb-ft at the wheels. Quiet Cores take 2–4 dB off. YXZ1000R claims: 5–20 hp
  by brand (UTV Driver, no measurements). No independent UTV dyno or dB test was found.
- **Single-cylinder thump:** the large single pulse at a low firing rate is covered by the volume rule (5.2) and the
  perception section (4). No source gives silencer volume per displacement specifically for OHV singles. The bike
  rule (about 10 ×, earlier brief) and Billey's K-rule are the best available.

---

## 3. Small engines and karts (four-stroke)

### 3.1 Engines

- Honda GX (2021 brochure, verified). All ratings at 3,600 rpm, torque at 2,500 rpm:
  - GX120: 60 × 43 mm, 8.5:1, 3.5 hp.
  - GX160: 68 × 45 mm, 9.0:1, 4.8 hp.
  - GX200: 68 × 54 mm, 8.5:1, 5.5 hp.
  - GX270: 77 × 58 mm, 8.5:1, 8.5 hp (block mapping by layout).
  - GX390: 88 × 64 mm, 8.2:1, 11.7 hp.
  - The governor setting is not stated (power is rated at 3,600).
- Inverter generators (Honda R&D Technical Review 34-1, 2022, verified). GXR120: 60 × 43 mm, 8.5:1, carburetted.
  GX130: 56 × 53 mm, 10.0:1, fuel injected, stoichiometric up to its rated 4,800 rpm.
- LO206 (B&S sheet and 2025 rules, verified): bore 2.6875–2.6885 in (68.3 mm), max 2.693 in; stroke 2.2 in (55.9 mm),
  max 2.204 in; 205 cc; 8.5:1; 29° BTDC.
  - Ignition limits 6,100 / 6,150 rpm (green) and 4,100 / 4,150 (Kid Kart).
  - Valve lift ≤ 0.255 in (6.48 mm).
- Clone 196 cc (track rules based on AKRA box stock, secondary): bore ≤ 2.691 in, stroke 2.123 in; cam 218.5° /
  221.5° at 0.050 in, 85.5° / 96.5° at 0.200 in; lift at the valve 0.238 / 0.242 in.
- Predator 212 maker data: **not retrieved** (no Harbor Freight sheet opened).
- **Valve timing in crank degrees with opening and closing points:** none found for any industrial single. The clone
  rule's durations at 0.050 in are the closest.

### 3.2 Kart exhaust rules

- LO206 header: EXF5520 at 17.50 in (444.5 mm), or EXF5507/EXF5511 at 18.75 in (476.3 mm), ±0.25 in, measured on the
  short side with a 0.25 in tape.
- The support brace is mandatory. Wrap 360° from about 3 in (76 mm) from the flange. Exhaust may leave only through
  the baffles.
- Silencer RLV B91XL (4104), all four baffles, holes checked with a 0.1285 in (3.26 mm) no-go pin.
- Clone (track rules): "weenie" or big pipe to AKRA size, with no loops or custom pipes. RLV BL-91 or 4104, wrap
  mandatory. The AKRA dimensions themselves were **not retrieved**.
- Dyno evidence for kart header length: **none found**. The one result for "header length dyno" was a 350 Chevy
  article.
- A 0.930 in (23.6 mm) ID GX160/GX200/clone racing header (maker listing, no dyno).

### 3.3 Back pressure, generator cans, noise sources

- Honda GX630 technical manual (verified, garbled table): allowed back pressure **6.5–14.0 kPa (663–1,428 mmH2O;
  0.94–2.03 psi) at 3,600 rpm** and 5.0–12.0 kPa at 3,000 rpm. Measured 30 mm from the flange on the higher of the
  two cylinders. The pipe ID must equal the port diameter, and a non-Honda muffler must keep back pressure inside
  these values. Briggs gives no number publicly; it refers OEMs to its application centre.
- EU2200i (Honda news): **53 dB at ¼ load and 62 dB at rated load**. The distance is not on the page; Honda markets
  these at 7 m (23 ft), which is unverified here. EU3200i: 91 dB(A) at rated output (most likely sound power, LWA;
  the paper does not say). Sound-absorbing material gave −1 dB(A) of mechanical noise; the muffler cools through
  louvres. No volume or IL figures given.
- Mowers (Blomberg and Sawchuck, Noise-Con 2017, 496 machines). At 25 ft (7.6 m): gas walk-behind 72.5–73.7 dB(A)
  mean, ride-on 80.2–80.6. At the ear: 86.9–87.2 and 93.1–93.3. Sources are not separated.
- **Exhaust / intake / fan / mechanical split for a small engine: not found** (a 1998 Applied Acoustics generator
  paper would have it but did not load).
- Single-cylinder diesel muffler, PLOS ONE 2025 (Fu et al.): 140 × 80 mm (5.5 × 3.1 in) two-cavity can (about 0.7 L,
  derived) with a 30 mm inlet. Measured IL is converted to TL. Airflow at 10–60 m/s raised TL by about 30 dB below 1
  kHz. The paper is internally inconsistent, so it is low confidence and was not added as a case.

### 3.4 Silencer sizing guidance

- Billey (quoted in Ahmedov et al. 2018): V_m = K · V_d / N (× √(1/n) for n cylinders as printed). K = 5,000
  tractor, 10,000 urban/rural vehicle, 35,000 truck, 50,000 car. Thomas: V_m = Q · V_d · N / (1000 √(T n)), Q 5–6.
  For the 435 cc single at 3,600 rpm the paper gives 4.31–6.04 L, which is 10–14 × displacement (derived).
- Other rules from the same paper: critical-grade chamber L = 8–10 × inlet d, D = 3 × inlet d. Total baffle-pipe area
  ≥ inlet area. Required IL = unsilenced − target + 5 dB. ASHRAE grades IL: industrial 15–25, residential 20–30,
  critical 25–35, super-critical 35–45 dB.
- **Proposed:** a "small-engine can" helper that prints the K-rule volume for the chosen grade at governed rpm, the
  chamber proportions, and the Honda back-pressure window as the pass band. The tool already prints Vizard's 8 ×
  termination box (≈ line 21116); show both, with the source of each.

---

## 4. Singles and twins: rhythm or pitch

- Lower limit of melodic pitch: **about 30 Hz** for harmonic tones with energy below 800 Hz and for broadband click
  trains (Pressnitzer, Patterson, Krumbholz, JASA 109, 2001). It rises to about 100 Hz if only components above
  1.6 kHz are present, and above 250 Hz with a 3.2 kHz cut-off (Pressnitzer, auditory.org 2000). Krumbholz et al.
  (JASA 108, 2000) found the rate-discrimination transition at about the same rate.
  - **Consequence:** a single's exhaust heard through a muffler that removes the low harmonics would be heard as
    pulses even at higher firing rates. The perceived "pitch" of a single depends on what the can lets through below
    800 Hz.
- Fluctuation strength covers modulation below about 20 Hz and peaks at 4 Hz (1 vacil = 60 dB, 1 kHz tone, 100 % AM at
  4 Hz). Roughness covers about 20–300 Hz and peaks at 70 Hz (1 asper at 70 Hz). The boundary is gradual (Siemens
  knowledge base; Sottek, Forum Acusticum 2025, who gives roughness up to about 500 Hz).
- Firing rates (derived, f = n·rpm/120):

  | Engine | rpm | Firing rate | Heard as |
  |---|---|---|---|
  | Single | 1,500 (idle) | 12.5 Hz | fluctuation (beats) |
  | Single | 3,600 (governed) | 30 Hz | at the edge of pitch |
  | LO206 | 6,150 | 51 Hz | roughness |
  | 360° twin | 1,200 | 20 Hz | the boundary |
  | Twin | 3,600 | 60 Hz | roughness |
  | Twin | 8,000 | 133 Hz | roughness |
  | Triple | 8,000 | 200 Hz | upper roughness / pitch |

- Jury work: a Korean V6 study (Jung et al., KSNVE 2015, 30 listeners) excluded fluctuation strength as applying only
  below 20 Hz. Its order ratio correlated best with "sporty", and the preferred sounds had a stronger 1.5 order. An
  Indian motorcycle index (Anas et al., Mater. Today Proc. 2023) used jury ratings of beat feeling and sportiness;
  its metrics were not in the abstract. **No jury study on single-cylinder exhaust quality with metric weights was
  found.** Impulsiveness and kurtosis metrics for singles: not found.
- **Proposed:** for 1–3 cylinders, print the firing rate, which band it falls in, and the predicted fluctuation
  strength (below 20 Hz) or roughness (20–300 Hz) from the synthesized tailpipe signal. Do not claim a jury
  preference.

---

## 5. Check cases (`cases.json`)

- Diesel: D1 (genset mass flow and temperature), D2 (B6.7 limits with a 4 in pipe), D3 (Corsa in-cab dB), D4 (DPF TL,
  prior), D5 (clean DPF ≈ muffler).
- Powersports: P1–P3 (Wyle J1287 stock against aftermarket on three singles), P4 (HMF RZR claims), P5 (fleet
  compliance and error band).
- Small engines: S1 (LO206 fixed geometry, no measured result), S2 (EU2200i load dB), S3 (GX630 back-pressure
  window), S4 (K-rule volume), S5 (mower levels).
- Two families have measured results with geometry. The small-engine family has rules and maker figures but no case
  with both geometry and a measured sound or power change. That gap is the reason for owner measurement 11(c).

---

## Sources (opened this pass)

1. Cummins Power Generation, C200D6D spec sheet (QSB7-G5). https://www.powerequipmentdirect.com/manuals/cummins-power-generation-a84e152b2c2ad493da124dc6deedd4f0.pdf
2. Cummins, QSB7-G5 data sheet. https://www.cummins.com/sites/default/files/2019-06/QSB7G5.pdf
3. Cummins, B6.7 2021 / 2017 bulletins. https://mart.cummins.com/imagelibrary/data/assetfiles/0032192.pdf ; https://specs.lectura.de/datasheet-downloads/b6.7-truck-en(9f2).pdf
4. Cummins, QSB6.7 Tier 3 sheet. https://mart.cummins.com/imagelibrary/data/assetfiles/0070408.pdf
5. Mack Trucks, Body Builder Instructions MD, section 2 (Cummins B6.7). https://www.macktrucks.com/media/files/parts-and-service/support/body-builders/manuals/medium-duty-manuals/mmd-bbi-section-02-final-version.pdf
6. Cummins, Air Intake and Exhaust System ISB6.7 CM2350 (training PDF). https://scannerdanner.com/media/kunena/attachments/13193/5-AirIntakeandExhaust-ISB6.7.pdf
7. H. Jääskeläinen, DieselNet, Engine Exhaust Back Pressure, rev. 2007.03a (copy). https://fms-filtration.com/wp-content/uploads/2023/09/Engine_Exhaust_Back_Pressure.pdf
8. GM Powered Solutions, 6.6L L5P. https://poweredsolutions.gm.com/products/engines/l5p-diesel-engine
9. Stellantis, 2019 Ram HD release (id 20519). https://www.media.stellantisnorthamerica.com/text.do?id=20519
10. Stellantis, 2020 Ram 1500 EcoDiesel release (id 20851). https://media.stellantisnorthamerica.com/text.do?id=20851
11. DieselHub, Cummins 6.7 specs. https://www.dieselhub.com/news/2015-ram.html ; 6.4 Power Stroke https://www.dieselhub.com/powerstroke/6.4-power-stroke.html ; Duramax timeline https://www.dieselhub.com/duramax/6.6-duramax-diesel-timeline.html
12. EngineLabs, 6.7 Power Stroke in-depth. https://www.enginelabs.com/?p=131842
13. Ford, Power Stroke diesel. https://www.ford.com/power-stroke-diesel/ ; Dorian Ford, 6.7 HO overview. https://www.dorianford.com/6.7l-ho-power-stroke-v8-turbo-diesel-engine-overview.html
14. rerev, 6.7 Power Stroke firing order. https://rerev.com/firing-orders/ford/6-7l-power-stroke/
15. Banks Power, Why a real 5-inch exhaust trips 2024–2026 Duramax; How backpressure steals horsepower. https://official.bankspower.com/?p=41495 ; https://official.bankspower.com/?p=41860
16. Diesel World, Exhaust: which one and why. https://www.dieselworldmag.com/?p=19275
17. CCJ, Corsa turbo-back exhaust upgrade; aFe DPF-back exhaust. https://www.ccjdigital.com/perspectives/article/15044680/corsa-turbo-back-exhaust-upgrade ; https://www.ccjdigital.com/perspectives/article/15044912/dpf-back-exhaust
18. Roush, 2017–24 Super Duty DPF-back instructions. https://roushperformance.com/cdn/shop/files/422126_1818-5G267-BB_2018_F250_DPF_Back_Exhaust_052424.pdf
19. Trailer/Body Builders, Freightliner exhaust guidelines (2007). https://www.trailer-bodybuilders.com/archive/freightliner-exhaust-guidelines
20. X. Hua, D. W. Herrin, T. W. Wu, T. Elnady, Simulation of DPFs in large exhaust systems, Applied Acoustics 74, 2013 (abstract). https://scholars.uky.edu/en/publications/simulation-of-diesel-particulate-filters-in-large-exhaust-systems-2/
21. G. Lielens, M. Brandstetter, A. Talbot, Acoustic modeling of a DPF…, DAGA 2018. https://pub.dega-akustik.de/DAGA_2018/data/articles/000331.pdf
22. S. A. Munthahar, DPF load estimation, Chalmers MSc 2024. https://odr.chalmers.se/bitstreams/1df37f95-0cae-41db-9b16-b8a901e44830/download
23. ford-trucks.com forum, Drone fix Helmholtz resonator. https://www.ford-trucks.com/forums/1625014-drone-fix-helmholtz-resonator.html
24. USDA Forest Service, Spark Arrester Guide FAQ. https://www.fs.usda.gov/t-d/programs/fire/spark/faq.html
25. USDA Forest Service, Spark Arrester Guide 2021 (March 2023). https://www.fs.usda.gov/t-d/pubs/pdfpubs/pdf21511814P/2151_1814P_SparkArresterGuide.pdf
26. USDA Forest Service, Spark Arrester Guide vol. 3 OHV, April 2012 (Idaho Dept of Lands copy). https://www.idl.idaho.gov/wp-content/uploads/sites/2/2024/06/Off-Highway-Vehicles-OHV-Spark-Arrester-Guide-Volume-3.pdf
27. California Vehicle Code 38370 (Justia 2023). https://law.justia.com/codes/california/code-veh/division-16-5/chapter-6/article-4/section-38370/
28. Wyle Laboratories (Martin, Leung, Pallini), California OHV Noise Study WR 04-31, 2005. https://demo2.parks.ca.gov/pages/1140/files/ca%20ohv%20noise%20report%20wr%2004-31-06.pdf
29. California State Parks OHMVR, Test RPM Supplement 2006-12. https://demo2.parks.ca.gov/pages/1234/files/2006-12_TestRPMSupplement.pdf
30. Idaho Parks and Recreation, Form 50-11 SAE J1287 OHV Sound, 2023. https://parksandrecreation.idaho.gov/wp-content/uploads/IDPR_FORM_50_11_SAE_J1287_OHV_Sound_2023.pdf
31. Wisconsin Statutes 350.095 (2018). https://law.justia.com/codes/wisconsin/2018/chapter-350/section-350.095/
32. SAE J2567_202105 abstract. https://saemobilus.sae.org/content/J2567_202105
33. Honda news, 2021 Talon specifications. https://hondanews.com/en-US/powersports/releases/release-57dbcc6204aafb8b5e2cc9a3bb01ffbe-2021-honda-talon-specifications
34. Rotax, 900 ACE and 1630 ACE specification sheets. https://www.rotax.com/files/userdata/content/powertrains/powertrains/Specifications%20Sheet%20Rotax%20900%20ACE.pdf ; https://www.rotax.com/files/userdata/content/powertrains/powertrains/Specifications%20Sheet%20Rotax%201630%20ACE.pdf
35. Can-Am, MY21 Maverick X3 X rc Turbo RR spec. https://can-am.brp.com/content/dam/apac/en/can-am-off-road/MY21/Spec-sheets/maverick-x3/MY21-SPEC-Maverick-X3-X-rc-Turbo-RR.pdf
36. Polaris, RZR XP 1000 specs. https://military.polaris.com/en-us/rzr-xp/rzr-xp-1000-sport-sand-dune-specs/
37. Ski-Doo, 2017 Summit SP 850 E-TEC spec. https://ski-doo.brp.com/content/dam/ski-doo/United-States/MY2017/Documents/Spec-sheets/2017_Summit_SP_850_ETEC.pdf
38. UTV Action, HMF Twin Loop exhaust. https://utvactionmag.com/product-hmf-twin-loop-exhaust/ ; UTV Driver, sound-off shootout https://utvdriver.com/utv-sound-off-exhaust-shootout ; GGB, exhaust and SxS power https://ggbexhaust.com/blogs/tech/how-exhaust-systems-affect-sxs-power-output-what-is-real-and-what-is-marketing
39. Briggs 206 US rule set 2025 (v2026.1.1). https://roadamerica.com/sites/main/files/file-attachments/briggs_206_us_rule_set_2025.pdf
40. Briggs & Stratton LO206 info and parts. https://cdn.shopify.com/s/files/1/0051/3282/files/BS_LO206_Info_and_Parts.pdf
41. Cornwall Speedway, 2024 clone rules. https://cornwallspeedway.com/wp-content/uploads/2024/04/2024-Clone-Rules-CDRP.pdf
42. ARC Racing, DJ-1133 GX200 0.930 header. https://arcracing.com/dj-1133-honda-gx200-930-header
43. Honda, GX Series brochure 2021. https://cdn.powerequipment.honda.com/engines/pdf/Brochures/GX-Series-Brochure-2021.pdf
44. Honda, GX630/660/690 technical manual p.11 (manualslib). https://www.manualslib.com/manual/805776/Honda-Gx630.html?page=11
45. Briggs & Stratton, emission-related installation instructions. https://www.briggsandstratton.com/en-us/support/faqs/emission-related-installation-instructions
46. Honda news, EU2200i technical specifications. https://hondanews.com/en-US/power-equipment/releases/release-60f8b86b82a14607a3e13e208c572efc-honda-eu2200i-super-quiet-series-generator-technical-specifications
47. M. Takeishi et al., Development of EU3200i, Honda R&D Technical Review 34-1, 2022. https://global.honda/en/technical-review/PDF/034-1/34-1_28e.pdf
48. L. D. Blomberg, P. Sawchuck, Lawn mower noise, Noise-Con 2017. https://static1.squarespace.com/static/6409eeb077fb7962345ddc03/t/67fc0c2966c94d72bf6264ce/1744571433456/Blomberg+and+Sawchuck_Lawn+Mower+Noise+Paper_Noise-Con+2017.pdf
49. A. Ahmedov, N. J. Beavis et al., Design development and performance evaluation of ICE exhaust silencer, Loughborough 2018. https://core.ac.uk/download/327067382.pdf
50. J. Fu et al., Airflow and acoustic performance of a single-cylinder diesel muffler, PLOS ONE 2025. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12200716/
51. Cambridge PDN, The lower limit of melodic pitch (Pressnitzer, Patterson, Krumbholz, JASA 109, 2001). https://www.pdn.cam.ac.uk/node/469 ; D. Pressnitzer, auditory.org 2000 https://auditory.org/postings/2000/107.html
52. Siemens, Sound modulation metrics: fluctuation strength and roughness. https://community.sw.siemens.com/articles/en_US/Knowledge/sound-modulation-metrics-fluctuation-strength-and-roughness
53. R. Sottek, Modeling fluctuation strength based on the Sottek hearing model, Forum Acusticum 2025. https://dael.euracoustics.org/confs/fa2025/data/articles/000575.pdf
54. I. S. Jung et al., Sound quality of exhaust tail-pipe noise, Trans. KSNVE 25(2), 2015. https://koreascience.or.kr/article/JAKO201507158233997.pdf
55. D. Anas et al., Psychoacoustics index for motorcycle exhaust noise, Mater. Today Proc. 72, 2023 (abstract). https://idr.nitk.ac.in/items/9d26218f-2330-47ea-89fc-920de1707fa5/full
56. Exhaust tone-quality patent (formant method), USPTO 7505858. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7505858

Not retrieved: the GSA-hosted FS 5100-1c standard (rate-limited); the Colorado sound-test supplements (site error); the
DiVA snowmobile thesis (robots); the Applied Acoustics 1998 generator noise-control paper (site error); USPTO
3968854 (no text layer); Wikipedia pages (not on the allowlist).

---

## Could not find or verify (left for the next pass)

- Light-duty **pickup** upfitter back-pressure limits (Ram, GM, Ford BBAS) in kPa/inHg. Only the medium-duty Cummins
  B6.7 numbers were found, and the ISB6.7 1.5 psi "at turbo outlet" figure conflicts with them.
- Exhaust mass flow and temperature measured on a **pickup** at rated power (the anchor is a genset at 1,800 rpm).
- DPF loaded pressure drop in kPa against soot g/L; SCR and mixer TL and pressure drop; whole-train insertion loss on a
  truck.
- Measured DPF-back sound (dB with method) and back pressure on a current emissions-intact pickup; 4 in against 5 in
  measured (all sources are opinion or derived).
- Diesel valve timing (no maker publishes); 6.0 Power Stroke data (no page opened); global light-duty diesels
  (Toyota GD, Ford 2.0/3.0, Nissan) not covered.
- Diesel pickup drone: no measured case with a cure.
- Crank phasing of the Talon, ProStar and Rotax twins. Polaris ProStar bore and stroke.
- J1287 and J2567 full texts (SAE, paywalled); the 5100-1 test rig details; the J350/J335 content.
- Measured UTV aftermarket dB and power from an independent test.
- Wet (water-injected) watercraft exhaust acoustics.
- Predator 212 maker data; AKRA clone header dimensions; any dyno of kart header length.
- Measured exhaust / intake / fan / mechanical noise split for a small engine; a generator can's measured IL with its
  volume; the EU2200i measurement distance in a Honda document.
- A jury study on single-cylinder exhaust quality with metric weights; impulsiveness or kurtosis metrics for singles.
- γ of lean diesel exhaust from a source opened in this pass (the values given come from standard air tables).
