# Emissions-legal exhaust builds: rules, catalysts, oxygen sensors, engine computer (2026-11-23)


**Information, not legal advice.** The tool never advises removing or defeating emissions equipment; it tells the
user what a change does to legality and to the engine computer, and how to keep everything working.

## One-page summary for the fabricator (ranked)

| # | Change to the tool | Type | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Fix the Cats-tab sentence** "Off-road, race and show builds are outside these rules" (≈ line 21392). Only vehicles *originally built and used solely* for competition are outside the Clean Air Act; a converted street car is not exempted and "show" has no exemption (EPA 2020 policy p. 2). Suggested text: "Only vehicles built from new purely for competition are outside federal emissions law. A street-registered car stays covered even if raced or shown." | rule change (sourced) | Removes a wrong legal statement | S |
| 2 | **Legality card per design** using the "where is the change?" rule from the BAR Smog Check Manual (Apr 2025, App. C): after the last after-treatment part = not verified for emissions (noise law still applies); ahead of it (headers, down-pipes, mid-pipes holding cats) = needs a CARB EO for that vehicle; converter count/location change = only under EO; ECU tune = EO. Rows in `rules_table.csv`. | new feature (sourced) | Answers the commonest customer question in one line | M |
| 3 | **Converter-position check**: California replacement converters must have their front face within **3 in (76 mm)** of the OEM front face, one-for-one, with oxygen sensors in the same location and orientation (CARB procedures (h)). Show the design's offset and a pass/fail on California street jobs. | new check (sourced) | Catches the change that makes a legal cat illegal | S |
| 4 | **Light-off delay estimate**: ≈ 2 s per inch (0.09 s/mm) of extra distance from the manifold; 150 → 900 mm (5.9 → 35.4 in) moved CO light-off 44 → 109 s and cut bed temperature at 180 s from 516 to 328 °C (961 → 622 °F) on one engine (Mahadevan 2017). Light-off ~286–323 °C (547–613 °F). | new data (one engine; estimated slope) | Shows why moving a cat rearward hurts cold-start and readiness | S |
| 5 | **Oxygen-sensor placement check**: OEM position on street cars; otherwise after the full merge of a bank, ≥ 10° above horizontal (top half, 9–3 o'clock), not on the outside of a bend, ≥ 18 in (457 mm) ahead of the exit, no slip joint or leak ahead of it, hex below 570 °C (1,058 °F), element above 350 °C (662 °F). Downstream sensor: after the last brick, leak-free ≥ 15 in (381 mm). Rows in `sensor_placement.csv`. | new check (makers' claims + OEM rule) | Prevents fuel-trim and P0420 comebacks | M |
| 6 | **Readiness note on the job sheet**: California 2000+ gasoline cars may have only the evap monitor incomplete at Smog Check; 2010+ permanent codes fail until 15 warm-ups and 200 mi (322 km) (BAR). | new data | Customer doesn't fail smog the week after delivery | S |
| 7 | **Back-pressure target for street designs**: EU R59 caps a replacement silencing system at +25 % back pressure over original (6.3.3); shop limit ≤ 4 psi (27.6 kPa) ahead of the converter at WOT (MOTOR 1999). | new check | Gives the flow model a pass/fail line | S |
| 8 | **Header port-retention check**: if the OEM manifold had secondary-air (AIR) or EGR ports, the header must keep them — both are on the Smog Check visual list. | new check | Avoids a visual fail | S |
| 9 | **Converter overheat warning**: bed above ~1,000 °C (1,832 °F) from predicted EGT, or misfire/rich running → washcoat damage from ~760 °C (1,400 °F) shell-level; cordierite melts ~1,500 °C (2,732 °F). | new check (estimated thresholds) | Explains melted cats after rich tunes | S |
| 10 | **Speed-density retune flag**: headers change VE; speed-density ECUs need re-mapping, MAF cars usually trim — and in California the tune itself needs an EO. | new data (secondary) | Sets customer expectations | S |
| 11 | **Catalyst sizing hint**: monolith 0.5–1.0 × displacement (NPTEL); show the design's ratio. | new data | Rough sanity check | S |
| 12 | Owner measurement: idle and cruise fuel trims before/after a header job on a speed-density and a MAF car, plus O2 sensor warm-up time. | needs an owner measurement | Validates items 5 and 10 | M |

**Wording for the customer sheet (draft):** "This system keeps every emissions part in its factory place. Changes after
the last catalytic converter are not checked for emissions at a California Smog Check, but noise limits still apply.
Any change ahead of the converter, or to the converter, needs a CARB Executive Order number for this exact vehicle. We
do not remove or bypass emissions equipment."

## 1. The rules

### 1.1 US federal (verified)
- **Statute.** Clean Air Act §203(a)(3)(A), 42 U.S.C. 7522(a)(3)(A): no person may remove or render inoperative any
  emissions device or element of design on a motor vehicle. §203(a)(3)(B): no one may make, sell or install a part whose
  principal effect is to bypass, defeat or render inoperative such a device (aftermarket defeat device). Cited in EPA's
  Tampering Policy, 23 Nov 2020, p. 4–5 (verified).
- **EPA Tampering Policy (Nov 23 2020, verified).** Hollow "straight" pipes replacing catalysts or filters are a named
  example (p. 4); modified exhaust pipes and "tunes" can be defeat devices (p. 5). A part is low-priority for enforcement
  if a documented "reasonable basis" exists *before* installation that it does not raise emissions (p. 6). The
  illustrative bases (pp. 7–9): A identical to the certified configuration; B tested replacement after-treatment for
  older vehicles; C new after-treatment that lowers emissions; D emissions testing; E EPA certification; F a CARB
  exemption (i.e. Executive Order). The policy does **not** cover conduct that affects the OBD system (p. 6). A
  reasonable basis is not an EPA approval (p. 10). Vehicles *originally built and used exclusively* for competition are
  not motor vehicles; converting an EPA-certified road vehicle into a competition vehicle is **not addressed** by the
  policy, i.e. not exempted (p. 2). Headers, manifolds and oxygen sensors are not mentioned by name.
- **Aftermarket converters:** 1986 policy, 51 Fed. Reg. 28,114 and 28,132 (5 Aug 1986), still referenced (pp. 2–3);
  penalties up to $4,819 per act (individuals) and $48,192 (dealers, shops) as given in the earlier gas-path brief.
- **2025–2026 enforcement posture (secondary, verified articles).** DOJ stopped bringing *criminal* CAA charges for OBD
  tampering and is dismissing pending ones, but says civil enforcement with EPA continues (National Law Review, Hunton
  Andrews Kurth, 19 Feb 2026). Aftermarket defeat devices were an EPA national enforcement initiative FY2020–2023 (189
  cases, over $61 million) and left the priority list in 2023; the statute is unchanged and the limitation period is
  five years (SEMA, 23 Sep 2025). **Tool reading:** a lighter federal posture does not change the law or California.
- **Tool today (grep, web/index.html ≈ line 21392):** the Cats tab says "Off-road, race and show builds are outside these
  rules." That is **wrong for "show"** and too broad for "race": only vehicles originally built and used solely for
  competition are outside the Act; a converted street car is not exempted (EPA p. 2). Rule change: replace the sentence.

### 1.2 California (verified unless tagged)
- **VC 27156 / CARB.** Changes that raise emissions are prohibited; parts shown by their maker and CARB not to raise
  them are allowed (CARB "About" page). The exemption is an **Executive Order (EO)** issued under **13 CCR 2222(e)**
  after a CARB engineering evaluation (2021 procedures, amended 2023, for applications from 1 Jan 2022). An add-on or
  modified part may not be sold or installed *as a replacement part* (2222(d)). Installers of non-exempt add-on or
  modified parts must keep sale and installation records for **4 years** (2222(f)). (Cornell LII copy of 13 CCR 2222.)
- **What the Smog Check treats as needing an EO** (BAR Smog Check Manual, Apr 2025, Appendix C, verified):
  modified and add-on parts generally need an EO; replacement and consolidated parts generally do not. **Exhaust changes
  ahead of the last after-treatment component (headers named) need an EO; exhaust changes after the last required
  component are not verified.** Engine tuning modules plugged into the ECU or wiring need an EO (read-only data loggers
  on the diagnostic connector do not). Unverified modifications are recorded as "Modified" and fail.
  - So the "catalyst-back = generally legal zone" is BAR's own inspection wording ("after the last required
    after-treatment component"), not a statute. Noise law (VC 27150/27151, 95 dB(A)) still applies there — covered in
    RESEARCH_VALVED_EXHAUST.
- **Catalysts at the Smog Check** (Manual App. C): all required converters present, in the original locations, not
  tampered; changing the number only under an EO. Since **1 Jan 2009** an aftermarket converter must carry an EO
  number; OBD II cars: EO and part number checked against CARB's database for that vehicle; pre-OBD II cars: converter
  category PC-1/PC-2/T-1/T-2 checked.
- **New aftermarket catalytic converters, 13 CCR 2222(h)** and the CARB evaluation procedures (2007 text, amended
  2017 with citation fixes only per the 2017 ISOR):
  - Covers passenger cars and light/medium-duty vehicles originally fitted with converters. Converters with new
    substrate in an old can count as "new aftermarket" (2222(h)(4)). **Used/recycled converters are banned** from
    1 July 2008 (2222(i)).
  - **Application-specific for OBD II vehicles**: EO lists make, model, year, engine family/test group; selecting by
    weight, engine size or shape is prohibited ((f)(4), (j)). Pre-OBD II: category approval (PC-1, T-1, PC-2, T-2).
  - Durability 5 years / 50,000 mi (80,500 km); warranty the same ((e)(3), (f)(2)).
  - Must not set false OBD faults nor hide real ones ((e)(5)).
  - Label: EO number, part number, month/year, flow arrow, characters at least **0.5 in (12.7 mm)** tall, readable at
    5 ft (1.5 m) ((f)(1)).
  - **Installation ((h)): vehicle on the EO list; over 7 years or 70,000 mi (112,700 km); out of OEM warranty;
    documented need; front face within 3 in (76 mm) upstream or downstream of the OEM converter's front face; oxygen
    sensor locations and orientations unchanged; one-for-one, no consolidating; signed warranty card; records kept
    4 years.** This is the single most useful geometric rule for the tool. (2007 text; 2017 ISOR proposed no change to
    (h) beyond a citation fix — **verify against the current consolidated procedure**.)
  - Lookup: CARB "Aftermarket Catalytic Converter Database" (search by vehicle or EO); pre-OBD II EO list separate;
    old-regulation EOs are void. Add-on/modified parts: CARB "Aftermarket parts database"
    (ww2.arb.ca.gov/applications/aftermarket-parts-database, link found, page not opened).
- **Smog Check functional tests** (Manual §1.4; OBD Test Reference rev. 2.22, 27 Jul 2020):
  - Gasoline 1976–1995: tailpipe (ASM/TSI) + visual + functional (timing ±3°, EGR, fuel cap, LPFET).
    1996–1999: tailpipe + visual. **2000+: OBD + MIL + visual, no tailpipe.**
  - Incomplete readiness monitors allowed: gasoline 1996–1999 any one; **gasoline 2000+ evaporative only**; diesel
    1998–2006 zero; diesel 2007+ any two. Misfire, fuel and comprehensive monitors are ignored for gasoline.
  - 2010+: a stored permanent DTC fails (ignored after 15 warm-up cycles and 200 mi / 322 km since clearing).
  - **Tool consequence:** after any exhaust work that disconnects a sensor or clears codes, a 2000+ car must complete
    every monitor except evap (catalyst and O2 sensor monitors included) before a Smog Check.
- **Exempt from Smog Check** (Reference Guide rev. 6.0, 21 Nov 2025, §1.1.5): gasoline **1975 and older**; gasoline up
  to 8 model years old (biennial); diesel 1997 and older; **motorcycles**; electric; two-stroke; two cylinders or fewer.
  Exempt from inspection is **not** exempt from VC 27156 tampering law (the Guide cites it for engine changes).
- **Engine changes** (Reference Guide App. D): engine same model year or newer than the vehicle; same class; same or
  stricter certification (California into federal yes, federal into California no); **all donor emission systems
  installed and working**; OBD II must support all donor functions; **after-treatment devices stay in their original
  positions, the muffler may move**; BAR Referee inspection and a Referee label in the engine bay.
- **Specially constructed (SPCNS)** (H&S 44017.4, public.law copy): up to **500 registrations per year**; owner
  chooses whether the emissions year follows the engine or the vehicle; the Referee assigns the closest-resembling year
  (default **1960**) and requires only the controls of that year that the vehicle can reasonably accommodate; a
  tamper-resistant label and certificate follow. (The brief asked for "SB100"; SB 100 of 2001 created this program — the
  bill page was found but not opened.)

### 1.3 Motorcycles
- **California:** 13 CCR 2222(j): aftermarket *critical emission control parts* on highway motorcycles need an EO under
  the 2009 procedures. Example EO K-002 (Jan 2010, verified): a complete aftermarket exhaust (dual headers + slip-ons,
  each with a three-way catalyst) for one 2009 engine family; part must be stamped; components may not be sold
  separately; listed applications only. CARB's motorcycle-parts page and the rulemaking page could not be fetched
  (site error) — the exact list of "critical" parts is **not verified**.
- VC 27202.1 EPA noise-label rule for 2013+ bikes and 40 CFR 205 — in RESEARCH_MOTORCYCLE_EXHAUST (not repeated).
- Motorcycles are Smog Check exempt in California (above), but 27156 and federal tampering law still apply.

### 1.4 Other US states (verified)
- **Texas (inspection state for emissions only):** from 1 Jan 2025 non-commercial vehicles need no safety inspection;
  annual emissions inspection remains in 17 counties (Houston, Dallas–Fort Worth, Austin areas, El Paso); Bexar added
  in 2026 (Texas DPS, 2025; criteria page dated 19 Mar 2026). What the Texas emissions test checks was **not opened**.
- **Florida (no inspection):** Fla. Stat. 316.2935 (2025) bans removing, disabling or dismantling factory air
  pollution control equipment **unless replaced with an equivalent part**, and driving a tampered vehicle; dealers must
  certify no tampering; visible smoke over 5 s banned. No periodic test, but federal law applies in every state.

### 1.5 EU / UK (verified)
- **UN R59 (03 series, in force 25 Sep 2020; OJ 2025/844):** replacement silencing systems for M1/N1. Drive-by noise no
  more than +1 dB(A) over the R51 type value or the original; stationary +2 dB(A); **back pressure no more than 25 %
  above the original system (6.3.3)**; vehicle performance comparable (6.3.1); marked E-mark + "59R". Gives the tool a
  numeric back-pressure check for any EU replacement design.
- **Replacement catalysts (EU Reg. 692/2008 Annex XIII, incorporating UN R103 §5):** type approval with emissions,
  durability (Annex VII deterioration factors) and OBD compatibility tests; position relative to the manifold must be
  documented; "e" mark visible when installed. Back-pressure and volume rules sit in R103 §5 (**not opened**).
- **UK:** replacement converters for cars first registered on/after **1 Mar 2001** must be type approved; before that
  date, "equivalent performance" (GOV.UK, 30 May 2023). Offence fine up to £5,000 (2009 Regulations).
  **MOT 8.2.1.1:** manufacturer-fitted emission equipment missing, obviously modified or defective = **major** defect
  (first use from 1 Sep 2002). MIL on or inoperative = major (petrol, first use from 1 Jul 2003). Default catalyst
  limits: fast idle 2,500–3,000 rpm CO ≤ 0.2 %, HC ≤ 200 ppm, **lambda 0.97–1.03**; idle CO ≤ 0.3 %.
- Germany: KBA/TÜV practice — see RESEARCH_VALVED_EXHAUST (UBA 2022). §19 StVZO / ABE rules **not opened** this pass.

### 1.6 Decision table (information, not legal advice) — full rows in validation/emissions-legal/rules_table.csv
| Change | CA street car (1976+) | CA pre-1976 | Other US state | EU/UK |
|---|---|---|---|---|
| Catalyst-back (after last after-treatment) | Not verified at Smog Check; noise law applies | same | federal: OK if no emission part touched | R59 approval for replacement silencer (noise, +25 % back pressure) |
| Headers / manifold / down-pipe ahead of cat | Needs CARB EO for that vehicle | No Smog Check; 27156 still applies | federal "reasonable basis" | type approval / individual approval |
| Replacement converter | CARB EO for that vehicle, within 3 in (76 mm), sensors unchanged | n/a if no cat fitted originally | EPA 1986 policy, labelled | e-marked type-approved (UK 2001+) |
| Moving/consolidating/removing converter | Only under EO; removal = tampering | — | federal tampering | MOT major defect |
| Engine swap | Referee, donor emission systems, after-treatment in place | Referee if SPCNS | federal tampering policy | national approval |
| ECU tune | Needs EO | — | federal defeat-device risk | type approval |

## 2. Catalyst placement and sizing

### 2.1 Light-off and distance (verified unless tagged)
- **Light-off temperature:** about 300 °C (572 °F) (NPTEL IIT course "Engine emissions", Module 5 lecture 25, textbook
  level). Measured on a multi-cylinder SI engine: CO **286 °C (547 °F)**, HC **323 °C (613 °F)** (Mahadevan and
  Sendilvelan, Int. J. Heat & Technology 35(1), 2017).
- **Time to light-off vs distance from the manifold** (same paper, same engine, converter moved in 150 mm steps):

  | Distance mm (in) | CO light-off s | HC light-off s | Bed temp at 180 s °C (°F) |
  |---|---|---|---|
  | 150 (5.9) | 44 | 52 | 516 (961) |
  | 300 (11.8) | 54 | 59 | 474 (885) |
  | 450 (17.7) | 68 | 72 | 427 (801) |
  | 600 (23.6) | 79 | 86 | 384 (723) |
  | 750 (29.5) | 97 | 101 | 346 (655) |
  | 900 (35.4) | 109 | 117 | 328 (622) |

  **Derived:** about +11 to +13 s per 150 mm, i.e. roughly **2 s per inch (0.09 s/mm)** later light-off, and the
  converter at 900 mm runs ~190 °C (340 °F) cooler at 180 s than at 150 mm. The source cites 60–80 % of engine-out
  emissions in the first 300 s of a cold start. Engine size and pipe insulation were not stated; treat the slope as
  one engine's data (medium confidence for other engines).
- G-Sport (maker's claim): 8–24 in (203–610 mm) from the turbo outlet or collector; as close to the OEM location as
  possible. California's replacement rule (§1.2) is tighter: within **3 in (76 mm)** of the OEM front face.
- **Tool check (new):** distance from the exhaust port to the converter front face vs the stock distance. Above +3 in
  (76 mm) on a California car = "not an approved location"; show the estimated light-off delay (≈ 2 s/in, estimated).

### 2.2 Temperature limits (verified, textbook level)
- Normal operation 400–700 °C (752–1,292 °F) in 1980s designs; maximum raised to ~1,000 °C (1,832 °F) in the 1990s;
  ceramic monolith limit ~900 °C → ~1,050 °C (1,652 → 1,922 °F) with better washcoats and metal monoliths. Pt sinters
  ~700 °C, alumina from ~900 °C, cordierite → mullite ~1,400 °C (2,552 °F), standard cordierite melts ~1,500 °C
  (2,732 °F) (NPTEL lecture 25, figure read; ±50 °C).
- G-Sport coating limit 925 °C (1,697 °F) (maker's claim).
- Shop-level: washcoat damage from ~1,400 °F (760 °C); in a single-cylinder-misfire test the shell reached 800 °F
  (427 °C) at cruise, implying ~1,200 °F (649 °C) inside, and HC into the converter was 2,236–2,977 ppm (MOTOR
  magazine, Warren, May 1999). EPA 1983 (TCEQ copy): outer shell 800–1,000 °F (427–538 °C) at extreme load,
  1,200–1,400 °F (649–760 °C) with misfire.
- **Tool check:** a misfire or "open-header" rich tune note: any design that runs the brick above ~1,000 °C (1,832 °F)
  (estimated from the predicted EGT) shows "converter overheat risk".

### 2.3 Sizing and back pressure
- Monolith volume typically **0.5–1.0 × engine swept volume**; space velocity up to 50 s⁻¹ (≈180,000 h⁻¹, derived)
  (NPTEL lecture 21). The motorcycle brief's Akrapovič Euro 5 brick at 0.96 × displacement sits inside this.
- G-Sport rates by diameter only: 4 in (102 mm) to 500 hp, 4.5 in (114 mm) to 850 hp, 5 in (127 mm) to 1,000 hp, 6 in
  (152 mm) to 1,200 hp; 300 cpsi (GEN1) and 400 cpsi (GEN2); "not CARB certified" (maker's claim, no flow numbers).
- Flow bench (forum, one measurer, 28 inH2O = 6.97 kPa): a 100-cell metal cat in a 2.5 in (63.5 mm) system 512 cfm
  vs a 2.5 in straight pipe 514 cfm; OEM Corvette Z06 cat 482 cfm (3 in / 76 mm ends); reversed flow 410 cfm. 512 cfm
  ≈ 0.242 m³/s ≈ **0.29 kg/s (38 lb/min)** at bench air density 1.2 kg/m³ (derived). So a 100-cell cat is roughly
  "pipe-equivalent"; flow direction matters by ~20 %.
- Bare 400 cpsi brick pressure drop model check: see RESEARCH_GASPATH_PARTS §1 (Quadri). UN R59: EU replacement
  silencers may not raise back pressure more than **25 %** over the original — a usable target for any street design.
- Shop diagnostic: ≤ 4 psi (27.6 kPa) back pressure at full acceleration acceptable, > 10 psi (69 kPa) a concern
  (MOTOR 1999) — upstream of the converter, measured at the O2 port.
- Cell density vs light-off: no opened source gives measured light-off vs cpsi; Corning heat capacity per litre (earlier
  brief) is the proxy.

## 3. Oxygen sensor placement

### 3.1 Makers' installation data
- **Bosch LSM 11 (heated narrowband, motorsport data sheet, Oct 2007, verified):** M18 × 1.5; 50–60 N·m (37–44 lbf·ft);
  tip gas 250–850 °C (482–1,562 °F); **hex below 570 °C (1,058 °F)**; cable below 250 °C (482 °F), connector below
  130 °C (266 °F); heater 18 W; mount as vertical as possible, connector up; protect from condensate; ventilate the body.
- **Bosch LSU 4.9 (wideband)** — limits already in RESEARCH_MOTORCYCLE_EXHAUST §3 (gas < 930 °C, hex < 600 °C).
- **Bosch aftermarket lambda brochure (Oct 2018, verified):** element needs > 350 °C (662 °F); heater 10.5–13.5 V, cold
  resistance < 30 Ω at 20 °C; narrowband 0.1–0.9 V switching at 0.3–3 Hz, lean < 0.4 V, rich > 0.5 V, reference
  450 mV; **leaks into intake or exhaust cause incorrect signals**; avoid hot resting points; downstream sensor far from
  the engine gets heater activation only after some driving (dew-point protection).
- **NGK/NTK (verified):** operational at about 350 °C (650 °F); zirconia rich 800–1,000 mV, lean 100–200 mV; only
  sensor-safe anti-seize; M18 torque finger-tight + ½–¾ turn = **26–33 lbf·ft (35–45 N·m)**; keep sensor and lead off hot
  parts; silicone, lead, oil and soot contamination modes.
- **Placement rules from wideband/aftermarket makers (maker's claim):**
  - 14point7: ≥ 10° above horizontal (condensate), ≥ 15° off vertical in tight spaces (overheating), ~1 m (40 in)
    from the nearest exhaust valve if possible; perpendicular to flow; over-cooling test: > 40 s to heat = too cold.
  - MSD 2931 bung: **2–4 in (51–102 mm) after the collector**; **> 18 in (457 mm) ahead of the tailpipe exit**; on
    short/open headers, in the rear cylinder's primary ≥ 8 in (203 mm) from the port; ≥ 10° above horizontal; not on
    the outside of a bend; upstream of any converter; 7/8 in (22.2 mm) hole; fully welded and leak-tested bung.
  - Innovate: ≥ 24 in (610 mm) from the ports and ≥ 24 in after a turbo; before the H/X pipe on V engines; bung between
    9 and 3 o'clock, 12 o'clock ideal; open cut-outs let air in and read false-lean at idle/part throttle.
- **These are tuning-sensor rules.** For an OEM closed-loop sensor on a street car the governing rule is the OEM
  location: CARB converter EOs and installation rules require oxygen sensors in **the same location, position and
  orientation** as the OEM (EO D-193-155, 2023; evaluation procedures (h)); header EOs specify the sensor stays at the
  collector / stock location with the stock connecting pipe (D-167-34 Hedman 2016; D-200-20 Doug Thorley 1999).

### 3.2 Seeing all cylinders, response, leaks
- The upstream sensor must be downstream of the point where all of a bank's primaries merge (Innovate; MSD
  collector rule). On a 4-2-1 that is after the final merge; on a 4-1 just after the collector.
- **Long tubes move the merge rearward** — transport delay, derived: per bank at idle (≈11 g/s exhaust, 600 °C) the gas
  moves ~4.3 m/s in a 2.5 in (63.5 mm) collector, so 24 in (610 mm) more pipe adds ≈ **0.14 s** at idle and ≈ 0.05 s at
  cruise (30 g/s) — about one to two narrowband switching periods (0.3–3 Hz). Tuners report raising the ECU's transport
  delay 15–25 % for long tubes (HP Tuners forum, unverified). Sensor also runs cooler: check it stays above 350 °C
  (662 °F) at idle (derived from the tool's own EGT along the pipe).
- **Leaks ahead of any sensor**: air drawn in between pulses → sensor reads lean → ECU richens (Bosch: incorrect
  signals; Innovate: false-lean with open outlets). Leaks within about **15 in (381 mm) of the downstream sensor** are a
  named cause of catalyst-efficiency faults (Vehicle Service Pros, Aug 2025). Slip joints ahead of a sensor must be
  sealed; band clamps or welded joints only.

### 3.3 The downstream (catalyst-monitor) sensor
- How the monitor works (Vehicle Service Pros 2025; MOTOR Feb 2009, secondary but consistent): ECM compares upstream
  and downstream sensors — switch ratio, and/or forced rich–lean steps timing the downstream delay (oxygen storage).
  Roughly a 50 % loss of conversion vs new sets P0420/P0430; thresholds are maker-specific; the converter works in
  λ 0.995–1.005. MOTOR 2009: "lit" at ~350–500 °F (177–260 °C) shell-level, full range 1,000–1,500 °F (538–816 °C);
  undersized or non-OBD II converters named as a cause.
- **Why high-flow / low-loading converters trip codes:** less oxygen storage → downstream sensor follows the upstream →
  efficiency fault. CARB requires an OBD-compatible replacement for each listed vehicle and forbids marketing terms
  "high flow"/"easy flow" in its converter EOs (D-193-155). G-Sport (maker) says no aftermarket converter can guarantee
  no fault light.
- **The tool must not suggest sensor spacers, "anti-foulers", simulators or tune-outs for the downstream sensor** — they
  hide a catalyst fault and are defeat devices under CAA 203(a)(3)(B) and fail the BAR visual (modified). Correct fix:
  an EO'd (or e-marked) converter matched to the vehicle, in the stock place, sensors in stock positions.
- **Tool check (new):** downstream sensor must be downstream of the last brick and upstream of any joint/leak by at
  least 15 in (381 mm) where possible (estimated from the leak finding), at the OEM position on a street car.

## 4. Engine computer side-effects

- **Speed-density vs MAF (secondary, Mishimoto May 2021):** speed-density fuelling is a VE table — any change that
  alters VE needs re-mapping; MAF measures the air and only trims fine-correct. Headers change VE via scavenging, so
  **a speed-density car generally needs a retune after headers**; a MAF car is usually within trim. In California any
  retune is itself a part needing an EO (BAR App. C) and header EOs are void if the instructions call for non-stock
  tuning (D-200-20, D-167-34).
- **Readiness after the job (BAR, verified):** clearing codes or unplugging sensors resets monitors; a 2000+ gasoline
  car may have only evap incomplete at Smog Check; 2010+ permanent DTCs block a pass until 15 warm-ups and 200 mi
  (322 km). Job-sheet line: "drive cycle completed, monitors ready" before release.
- **Secondary air and EGR (BAR §1.3.1, verified):** both are on the Smog Check visual list; engine swaps must keep all
  donor systems (App. D). So a header replacing a manifold with an AIR (secondary-air) or EGR port must provide the same
  ports, or the car fails visual. No opened source gives port sizes — measure the OEM part.
- **Not affected:** evaporative and crankcase monitors (no exhaust connection) — derived from the system descriptions;
  not stated in a source.
- **Motorcycles (EU, verified: Reg. (EU) 2019/129 amending 168/2013 Art. 21, Annex IV 1.8):** OBD stage I (circuit
  and electronics faults, plus reporting of torque-reducing modes) and stage II (emission-control degradation) apply to
  L3e motorcycles; stage II **without catalyst monitoring** under B1 thresholds (new types 2020, all 2021), **with catalyst
  monitoring** under B2 thresholds (new types 1 Jan 2024, all 1 Jan 2025 — "Euro 5+"). Enduro and trial bikes exempt.
  So on a 2025+ EU bike a replacement exhaust with a different or relocated catalyst can set a catalyst fault just as on
  a car. Euro 5+ uses upstream and downstream lambda sensors (motorcycle brief, press). Exhaust-valve servo fault codes:
  **not found** in an opened maker document. US: highway bikes are Smog Check exempt in California, but 2222(j) EOs
  cover aftermarket catalyst exhausts.

## 5. Practical design rules for a compliant custom system

1. **Keep every converter and sensor where the factory put it.** On a California car, a replacement converter only
   moves 3 in (76 mm) at most and sensors not at all (CARB (h)); engine swaps keep after-treatment in place (BAR App. D).
2. **Design freedom lives after the last converter** — BAR does not verify it for emissions (App. C). Noise law,
   VC 27150/27151 at 95 dB(A), still applies (RESEARCH_VALVED_EXHAUST).
3. **Ahead of the converter, use EO-numbered parts for that vehicle** (headers: e.g. D-167-34 requires the sensor at the
   stock collector location and the stock connecting pipe). A custom header or mid-pipe without an EO is "Modified" at
   Smog Check. An EO part used inside a custom system is only covered as listed — do not alter it or combine it outside
   its conditions (EOs are void for changes that affect emissions; components may not be sold separately — K-002).
4. **Federal states:** keep a documented "reasonable basis" (identical to certified, tested, or CARB EO) *before*
   install (EPA 2020 p. 6). Florida: equivalent-part replacement only (316.2935).
5. **Never** straight-pipe a catalyst, add downstream-sensor spacers/simulators, or delete monitors in a tune.
6. **Sensors:** OEM position; weld bungs fully; no slip joints ahead of sensors; route leads off hot parts.
7. **After the job:** clear nothing you don't need to; complete a drive cycle; confirm monitors ready and no pending or
   permanent codes before release.

### Job-sheet checklist (printable)
- [ ] Vehicle: year, make, model, engine family / test group (emission label photo), state of registration, OBD I/II.
- [ ] Photos of the original system: manifolds/headers, each converter (with part and EO marks), each O2 sensor
      position (clock angle and distance from a fixed point), AIR/EGR ports, hangers.
- [ ] Zone of the change: after last after-treatment / ahead of it / converter itself / ECU.
- [ ] Parts ahead of the converter: EO number(s) and listed application checked in CARB's database (print).
- [ ] Replacement converter: EO number, part number, date, flow arrow, front face within 3 in (76 mm) of OEM,
      one-for-one, warranty card signed, vehicle > 7 yr or > 70,000 mi (112,700 km) and out of OEM warranty.
- [ ] O2 sensors: same location, position, orientation as OEM; threads M18 × 1.5 torqued 35–45 N·m (26–33 lbf·ft).
- [ ] No leaks ahead of any sensor (smoke or pressure test); downstream sensor leak-free ≥ 15 in (381 mm).
- [ ] AIR/EGR ports and pipes refitted.
- [ ] Noise check at 20 in (508 mm) / 45° / ¾ max rpm, loudest mode (see valved-exhaust brief).
- [ ] Drive cycle done; monitors ready (2000+ CA: all but evap); no pending/permanent DTCs; fuel trims recorded.
- [ ] Records kept 4 years (13 CCR 2222(f), (h)).
- [ ] Customer signed the "information, not legal advice" sheet.

## How to validate
- Compare the light-off slope with the owner's own measurement: thermocouple at the converter inlet, cold start, time to
  300 °C (572 °F), stock vs moved position (MEASUREMENT_PROTOCOL thermocouple rules).
- Log fuel trims and O2 sensor switching (OBD PIDs) before and after a header job.
- Spot-check five rows of `rules_table.csv` against the live CARB EO database each year.

## Sources (opened)
1. US EPA, Tampering Policy: The EPA Enforcement Policy on Vehicle and Engine Tampering and Aftermarket Defeat Devices, 23 Nov 2020. https://www.epa.gov/sites/production/files/2020-12/documents/epatamperingpolicy-enforcementpolicyonvehicleandenginetampering.pdf
2. J. R. Bobka, T. S. Mikolop, "DOJ Curbs Criminal Prosecutions for Motor Vehicle Tampering…", National Law Review, 19 Feb 2026. https://natlawreview.com/article/doj-curbs-criminal-prosecutions-motor-vehicle-tampering-noncompliance-remains
3. SEMA, "Keeping Up With the Trump EPA: September 2025 Update", 23 Sep 2025. https://www.sema.org/news-media/enews/2025/39/keeping-trump-epa-september-2025-update
4. 13 CCR 2222 (Cornell LII). https://law.cornell.edu/regulations/california/13-CCR-2222
5. CARB, California Evaluation Procedures for New Aftermarket Catalytic Converters (2007 text). https://ww2.arb.ca.gov/sites/default/files/barcu/regact/2007/amcat07/evalpro.pdf
6. CARB, ISOR for 2017 amendments (8 Aug 2017). https://ww2.arb.ca.gov/sites/default/files/barcu/regact/2017/amcat2017/amcat17isor.pdf
7. CARB, Aftermarket, Performance and Add-on Parts (program and About pages). https://ww2.arb.ca.gov/our-work/programs/aftermarket-performance-and-add-parts
8. CARB, Aftermarket Catalytic Converter Database page. https://ww2.arb.ca.gov/aftermarket-catalytic-converter-database
9. BAR, Smog Check Manual, Apr 2025. https://www.bar.ca.gov/pdf/smog-check-manual.pdf
10. BAR, On-Board Diagnostic Test Reference rev. 2.22, 27 Jul 2020. https://www.bar.ca.gov/pdf/on-board-diagnostic-test-reference.pdf
11. BAR, Smog Check Reference Guide rev. 6.0, 21 Nov 2025. https://www.bar.ca.gov/pdf/smog-check-reference-guide.pdf
12. BAR, Smog Check inspections page. https://www.bar.ca.gov/smog
13. California H&S Code 44017.4 (public.law). https://california.public.law/codes/health_and_safety_code_section_44017.4
14. CARB EO K-002 (BUB Enterprises), Jan 2010. https://ww2.arb.ca.gov/sites/default/files/aftermarket/devices/eo/kseries/k-002.pdf
15. CARB EO D-193-155 (Magnaflow converters), Sep 2023. https://ww2.arb.ca.gov/sites/default/files/aftermarket/devices/eo/d-193-155.pdf
16. CARB EO D-200-20 (Doug Thorley headers), Jul 1999. https://ww2.arb.ca.gov/sites/default/files/aftermarket/devices/eo/d-200-20.pdf
17. CARB EO D-167-34 (Hedman headers), 24 May 2016. https://ww2.arb.ca.gov/sites/default/files/aftermarket/devices/eo/d-167-34.pdf
18. Texas DPS, "Vehicle Safety Inspection Program Changes Now in Effect", 2025; inspection criteria page (19 Mar 2026). https://www.dps.texas.gov/news/vehicle-safety-inspection-program-changes-now-effect
19. Florida Statutes 316.2935 (2025). https://flsenate.gov/Laws/Statutes/2025/0316.2935
20. UN Regulation No 59, 03 series, OJ L 2025/844. https://eur-lex.europa.eu/eli/reg/2025/844/oj
21. Commission Regulation (EC) 692/2008 Annex XIII (legislation.gov.uk). https://legislation.gov.uk/eur/2008/692/annex/XIII?view=plain
22. GOV.UK, Catalytic converters and diesel particulate filters, 30 May 2023. https://www.gov.uk/government/publications/catalytic-convertors/catalytic-converters-and-diesel-particulate-filters
23. DVSA, MOT inspection manual section 8 (nuisance). https://www.gov.uk/guidance/mot-inspection-manual-for-private-passenger-and-light-commercial-vehicles/8-nuisance
24. Regulation (EU) 2019/129 (legislation.gov.uk). https://legislation.gov.uk/eur/2019/129/data.pdf
25. G. Mahadevan, S. Sendilvelan, "Temperature analysis of dynamic catalytic convertor system with pre-catalyst…", Int. J. Heat & Technology 35(1), 2017. https://www.iieta.org/download/file/fid/13866
26. NPTEL (IIT), Engine emissions course, Module 5 lectures 21 and 25. https://archive.nptel.ac.in/content/storage2/courses/112104033/lecture25/25_3.htm ; https://archive.nptel.ac.in/content/storage2/courses/112104033/lecture21/21_9.htm
27. US EPA, Review of Catalyst Overheating Issue (1983), TCEQ copy. https://www.tceq.texas.gov/airquality/mobilesource/vetech/catfire.html
28. M. Warren, "Cat Smarts", MOTOR Magazine, May 1999. https://www.motor.com/magazine/pdfs/051999_10.pdf
29. K. Seyfert, "Slow Death", MOTOR, Feb 2009. https://www.motor.com/magazine/pdfs/022009_02.pdf
30. E. Screeden, "Cracking the code on catalyst efficiency", Vehicle Service Pros, 12 Aug 2025. https://www.vehicleservicepros.com/service-repair/article/55301756/cracking-the-code-on-catalyst-efficiency
31. G-Sport, Catalytic Converter Technology FAQ. https://www.gsportbygesi.com/g-sport-catalytic-converter-technology-faq
32. Rennlist forum, "Flow bench tested the Kline 100cell cat vs bypass pipe". https://rennlist.com/forums/991-turbo/1123739-flow-bench-tested-the-kline-100cell-cat-vs-bypass-pipe-printthread.html
33. Bosch Motorsport, Lambda Sensor LSM 11 data sheet, Oct 2007. https://www.bosch-motorsport.com/media/downloads/lambda_sensor_lsm_11.pdf
34. Bosch, Lambda sensors (aftermarket brochure), Oct 2018. https://www.boschaftermarket.com/xrm/media/images/country_specific/sg/services_and_support_6/downloads_18/lambda_sensors.pdf
35. NGK/NTK, Oxygen Sensors. https://ngksparkplugs.com/wp-content/uploads/2019/04/Oxygen-Sensors.pdf
36. NTK, Universal oxygen sensor installation instructions. https://images.carid.com/ntk/emission-control/pdf/universal-oxygen-sensor-installation-instructions.pdf
37. 14point7, Oxygen sensor installation issues. https://www.wbo2.com/lsu/position.htm
38. MSD, O2 Sensor Bung and Plug 2931 instructions. https://images.oreillyauto.com/parts/img/documents/msd/2931.pdf
39. Innovate Motorsports, O2 sensor placement. https://www.innovatemotorsports.com/?p=223
40. HP Tuners forum, Transport Delay / Transport Time Constant. https://forum.hptuners.com/showthread.php?63189-Transport-Delay-Transport-Time-Constant=&p=488613#post488613
41. Mishimoto, "Air Metering 101: MAF vs. Speed Density", 2021. https://www.mishimoto.com/engineering/2021/05/maf-vs-speed-density
Opened with no usable data: MDPI Catalysts 13(12) 1458 (2023, propane TWC, T50 only in figures).

## Could not verify / left for the next pass
- 42 U.S.C. 7522 statute text itself (Cornell page refused); quoted via EPA's policy.
- Current consolidated CARB converter procedure (2017 amendment adopted text) — the 3 in rule is from the 2007 text;
  the 2017 ISOR proposed no change to it.
- CARB motorcycle aftermarket parts page and 2008 rulemaking page (site errors): exact list of "critical emission
  control parts" for motorcycles.
- CARB aftermarket-parts database page; 13 CCR 1968.2 OBD II text (catalyst 1.75× threshold, O2 sensor monitor,
  catalyst-damaging misfire) — arb.ca.gov pages failed.
- BAR software (CVN / calibration ID) tampering check at Smog Check — not in the OBD reference opened.
- SB 100 (2001) bill page found, not opened.
- Texas emissions-inspection item list; New York inspection rules; German §19 StVZO / ABE; UN R92 and R103 §5 back
  pressure / volume rules for replacement catalysts.
- Inlet cone angle and flow-uniformity-index effect on conversion and durability; mat type, orientation and distance
  from flex joints; measured pressure drop vs mass flow for high-flow metallic and ceramic substrates from makers
  (only one forum flow-bench set found); makers' flow ratings with stated test conditions.
- Light-off vs cell density; Euro 5 motorcycle catalyst placement numbers; open measured data on long-tube headers vs
  fuel trim and sensor response; secondary-air port sizes; motorcycle exhaust-valve servo fault codes.
- Denso O2 sensor installation bulletin (not reached).
