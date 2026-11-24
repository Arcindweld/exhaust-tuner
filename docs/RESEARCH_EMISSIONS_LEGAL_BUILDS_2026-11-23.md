# Emissions-legal exhaust builds: rules, catalysts, oxygen sensors, engine computer (2026-11-23)

Information, not legal advice. The tool must never advise removing or defeating emissions equipment.
(Work in progress; summary written at the end.)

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
