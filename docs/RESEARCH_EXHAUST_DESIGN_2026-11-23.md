# Exhaust performance design: what the measured evidence supports (research, 2026-11-23)

Scope: the performance-design side of the exhaust (primaries, collectors, downstream sizing and losses, turbo
manifolds, motorcycle layouts, temperatures and materials, fabrication and durability rules, validation data, and the
legal basics). Sound accuracy is covered separately in docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md and is not repeated
here. Header skin temperature, wraps and coatings are already covered in docs/research/header_skin_temperature.md;
hangers and isolators in docs/research/hangers_brackets.md and hanger_isolation_lightening.md; published V8 header
comparisons in docs/research/v8_header_comparisons.md. This note adds to those and does not repeat them.

Rules for this note: every number is from a source that was opened in this session, with the source named beside it.
Inch and millimetre figures are both given; a figure in brackets is only a unit conversion. Arithmetic done here
(ratios, conversions) is marked "worked here". Where nothing was found, the note says so. Quotes are kept under 15
words. Nothing here is legal advice.

---

## Summary: what should change in the tool, ranked by benefit to a builder

1. **Show how little primary diameter matters next to length and collector, with the measured spread** — *rule change
   (how results are framed)*. Two like-for-like dyno sweeps of primary diameter on V8s found peak torque and power
   within 1–2 % across 1-5/8, 1-3/4 and 1-7/8 in (41.3, 44.5, 47.6 mm) primaries (Engine Masters 400 cu in, already in
   v8_header_comparisons.md; EngineLabs Coyote: 527.6/531.6/531.2 hp, 412.3/406.2/406.5 lb-ft). The Primary size
   result should carry a "±1 tube size moves peak output by about 1–2 % in published tests" line instead of reading as
   an exact optimum.
2. **Warn when the collector or collector extension is short** — *new check/warning*. On a 372 cu in small-block
   with 1-3/4 in (44.5 mm) headers, removing the 18 in (457 mm) × 3 in (76.2 mm) collector extensions left peak power
   and torque almost unchanged but lost nearly 30 hp and more than 50 lb-ft between 3,600 and 4,300 rpm; cutting them
   to 9 in (229 mm) also gave a serious dip from 3,100 to 4,500 rpm, while 16 in (406 mm) was within 1 hp and 1 lb-ft
   of 18 in at the peaks, with a slight dip below peak torque (BangShift, Westech dyno). This is the largest measured exhaust-geometry effect found in this session, and it is in
   the mid-range where street builds live. The tool already computes a collector straight length (0.5 × primary,
   Stainless Headers); it should warn when the fitted length is shorter than that, and say why.
3. **Material temperature limits from mill data sheets, with a check against the predicted wall temperature** —
   *new data + new check*. 304: 870 °C (1,600 °F) intermittent, 925 °C (1,700 °F) continuous (SSINA; Atlas). 321:
   900 °C intermittent, 925 °C continuous (Atlas). 409: 815 °C intermittent, 675 °C continuous (Atlas). CP titanium:
   below 650 °C as a guideline (Kobe Steel). Ferritic 400-series embrittle after long exposure at about 700–950 °F
   (371–510 °C) (SSINA). Burns says mild steel and 304 are limited above about 1,400 °F (760 °C) EGT on turbo
   headers. These should replace the nsxprime FAQ table the page cites now.
4. **Thermal growth and slip-joint check** — *new feature*. Mean expansion from mill data gives 1.72–1.84 mm per metre
   per 100 °C for 304, 1.66–1.86 for 321, 1.10–1.24 for 409, 1.51–1.66 for Inconel 625 (worked here from the
   coefficients below). A 1 m (39.4 in) 304 primary heated from 20 to 538 °C grows about 9.5 mm (0.37 in) (worked
   here). The tool should total the growth between fixed points (head flange, turbo, hangers that do not slide) and
   ask for a slip joint, a U-bend or a flex where a run is fixed at both ends (Burns: double-slip collectors, a
   floating 180° bend, the turbo on its own support, not hung on the manifold).
5. **Turbo back pressure: replace the "2 to 2.5 × boost" default with measured anchors and say gauge or absolute** —
   *rule change + new data*. A single-turbo 6.0 L LS at 847–920 hp measured 18.6–19.4 psi (128–134 kPa) gauge before
   the turbine at 11.7–12.9 psi (81–89 kPa) boost (Holdener, EngineLabs), about 1.5 × boost in gauge terms and about
   1.2 × in absolute terms (worked here, 14.7 psi ambient assumed). The page's Bell figure does not say which it is.
6. **A downstream-pipe validation case with measured back pressure** — *new data*. Same engine: 3.0, 3.5 and 4.0 in
   (76, 89, 102 mm) exhaust after the turbo gave 1.9, 0.9 and 0.7 psi (13.1, 6.2, 4.8 kPa) post-turbine back pressure
   and 847, 884 and 920 hp (Holdener). Boost rose too, so the power change is not back pressure alone. The tool's
   "Exhaust after the turbine" march can be checked against the three pressures directly.
7. **Bend losses: add the measured NBS data as a check on the Crane coefficients, and use the miter table for
   pie-cut bends** — *new data + new check*. Beij (NBS 1938) measured the extra loss of 90° bends in 4 in (102 mm)
   pipe: K = 0.36 at R/d 0.97, 0.21 at 1.47, 0.145 at 3.35, roughly independent of Reynolds number from about 2 × 10⁴
   to 4 × 10⁵. Crane TP-410 gives K = fT × 20, 14, 12, 12 at r/D 1, 1.5, 2, 3 and, for a single miter, fT × 15, 25,
   40, 60 at 45°, 60°, 75°, 90° (as encoded in the MIT-licensed `fluids` library). A tight CLR (about 1 D) costs
   about 1.7 × the loss of a 1.5 D bend (worked here from Beij). Warn when a 1 D bend sits where the gas is fastest.
8. **OEM clearance rules, source by source** — *new check*. GM's 2003 medium-duty upfitter guide: non-metallic fuel
   lines 12 in (305 mm) from the exhaust or a metal shield; 2.0 in (51 mm) from brake hoses at their closest travel;
   tailpipe exit not ahead of the rear wheels and 2.0–2.5 in (51–64 mm) outboard of the body side; exhaust can exceed
   1,600 °F (871 °C) in extreme use. The page's heat-limit table quotes 5 in (127 mm) for nylon fuel line from another
   GM guide; show both with their source, not one number.
9. **Twin-scroll and manifold volume as a design choice with measured size of effect** — *new feature/data*. Same
   turbo and A/R, twin-scroll vs single-scroll housing on a 2.4 L four: up to 21 % more torque at 4,500–5,000 rpm,
   equal by about 6,000 rpm (DSPORT). OEM 1.5 L engine: faster boost rise, 2.7 % lower WLTC fuel use (SAE
   2019-01-0327). For two-cylinder engines (the owner's twin), small exhaust volume hurts: about 0.8 bar worse
   pumping mean effective pressure with the smallest manifold against the largest (Kellermayr et al. 2019, CC BY).
10. **A public validation set table** — *new data*. Section 8 lists the like-for-like dyno tests found, with what of
    the geometry is known, so the wave solver can be checked on trends (collector extension, primary diameter, long
    vs shorty, 6-6 vs 6-2 on a CBX, turbo exhaust size). None has full geometry; the most complete open-licence one is
    the KTM 510 study (CC BY).

Also worth doing, smaller: external-wastegate sanity range from the maker (section 4); back-purge volume rule (7
volume changes to reach 0.25 % oxygen, section 7); the EU and US legal panel updates (section 9). Muffler cfm tables
circulating online have no traceable origin and should **not** be used (section 3).

---

## 1. Primary pipe length and diameter

### Established findings

* **Like-for-like primary-diameter sweeps move peak output by 1–2 %.**
  * Ford Coyote 5.0, Westech dyno, three long-tube headers: 1-5/8 in (41.3 mm) 527.6 hp at 7,600 rpm and 412.3 lb-ft at
    5,500; 1-3/4 in (44.5 mm) 531.6 hp at 7,700 and 406.2 lb-ft; 1-7/8 in (47.6 mm) 531.2 hp and 406.5 lb-ft. Peak
    power spread 0.8 %, peak torque 1.5 % (worked here). The smallest tube gave the most torque, the middle one the
    most power. Lengths and collector sizes were not given (Iger, EngineLabs 2016).
  * 400 cu in Chevrolet, Engine Masters: 1.3 % torque and 1.9 % power spread over the same three sizes (already in
    docs/research/v8_header_comparisons.md).
* **Long tubes against shorties are worth a few per cent, mostly low down.** Ford 351W, 1-5/8 in (41.3 mm) shorty against
  Hooker Super Comp 1-3/4 in (44.5 mm) long tubes with 3 in (76.2 mm) collectors: 404 hp / 413 lb-ft against 420 hp at
  6,100 rpm / 429 lb-ft at 4,300 rpm, more than 20 lb-ft gained below 4,000 rpm; the shorty was identical to the stock
  manifolds over the whole curve (Hot Rod, reposted). Geometry beyond the tube sizes is not given.
* **Primary diameter on a single (dyno-checked 1-D study).** KTM 510 cc single (95 × 72 mm, 11.9:1), stock exhaust
  46.04 mm (1.813 in) ID; a Ricardo WAVE model checked against a chassis dyno from 5,500 to 7,500 rpm agreed within
  about 5 %, the gap put down to drivetrain losses. In the model, switching between 36, 45 and 60 mm (1.42, 1.77,
  2.36 in) pipes with speed raised mean torque over 2,000–11,000 rpm by 3.8 % and a continuously variable diameter by
  4.2 % (Sawant, Warstler and Bari, *Energies* 11(6):1545, 2018, CC BY). This is the size of gain *optimal*
  diameter-per-speed would give; a fixed pipe gets less.
* **Measured four-stroke exhaust tuning on a single, with simulation.** Blair, Mackey, Ashe and Chatfield (SAE
  2001-01-1797) measured exhaust pressure, power and torque of a Yamaha YZ400 (about 34 kW, 46 hp) with the stock
  system, a straight pipe and a straight pipe with a diffuser, 5,000–11,000 rpm, and say their simulation reproduced
  the pressure diagrams and performance curves and gave "numerical conclusions on empirical design factors". Only the
  abstract was opened; the numbers were **not retrieved** (paywalled).
* **Formula SAE and restrictor engines.** SAE 2002-01-3316 (Lawrence Tech, CBR600 F4i, two adjustable equal-length
  headers on an engine dyno) and SAE 2003-01-1389 (5.7 L restrictor engine, header length tuned by response surfaces
  for two inlet pressures) both determined length experimentally. Abstracts only; no numbers retrieved.
* **Builders' own position.** Burns Stainless says sizing depends on rpm, cam, transmission and power adder, that
  oversize primaries waste energy in eddies and slow the gas, and points to its own program rather than a formula
  (Burns, "Sizing headers"). A REF Unlimited / Burns race header used three 7 in (178 mm) steps of 2.250, 2.375 and
  2.500 in (57.2, 60.3, 63.5 mm), 21 in (533 mm) per pipe, into a 4.250 in (108 mm) collector and a 5 in (127 mm)
  megaphone (EngineLabs, "Five tips"). Far shorter than a 6,000–8,000 rpm wave formula gives (worked here, not
  claimed by the source); the source does not say why.
* **Textbook sources not opened:** Blair, *Design and Simulation of Four-Stroke Engines* (SAE 1999); Winterbone and
  Pearson; Smith and Morrison; Heywood. None was available in an open copy. Their primary-length rules are
  **unverified** here.

### Error band of the empirical rules

No published test was found that puts the tool's length rule (L = 850 × (180 + EVO) ÷ RPM − 3 in) or the
diameter rule (area = RPM ÷ 88,200 × cu in per cylinder) against a measured optimum. What the tests do bound is the
*cost of being wrong*: one tube size either way moved peak output by 1–2 % (above); a long-tube against a short
non-tuned header 4 % at peak and more below peak torque (351W); a collector extension 9 in (229 mm) too short a
serious mid-range dip, and none at all a loss of about 30 hp at 3,600–4,300 rpm (section 2). In the KTM study a
perfectly matched diameter at every speed was worth about 4 % of mean torque.

### What the tool does today

Length: the Stainless Headers / GT40s 850 × (180 + EVO) form, flagged as empirical. Diameter: the 88,200 rule,
flagged as having no published derivation. The 1-D wave solver can rank designs and its notes say to compare, not
predict. Uncertainty on the empirical results: not shown as a band (not checked in every view).

### Proposed change

* Keep the 850 × (180 + EVO) rule as the default length (it is the one the builders' catalogue tools use, and the
  page already labels it) but show the wave solver's best length next to it when the solver has been run, and say
  which governs.
* Under the diameter result, show "nearest sizes ±1/8 in (3.2 mm) measured within about 1–2 % at peak (two V8
  tests)" with links, rather than a single "right" size.
* Show the expected size of the effect beside every header recommendation: shorty → long tube about 4 % at peak and
  more below peak torque (one 351W test).

### How to validate

Run the wave solver on the Coyote and 400 cu in sweeps with their published bore, stroke and cam where known, and check
that the *spread* between 1-5/8, 1-3/4 and 1-7/8 in is 1–2 % and that the smallest tube wins below peak torque.

### Sources

* B. Iger, "Determining How Header Design Affects The Output Of The Coyote 5.0", EngineLabs, 2016. https://www.enginelabs.com/?p=7302
* Hot Rod Network, "Ford 351W Dyno Test: Shorty Versus Long-Tube Headers" (repost). https://itsworn.tumblr.com/post/175534215296/ford-351w-dyno-test-shorty-versus-long-tube
* P. Sawant, M. Warstler, S. Bari, "Exhaust Tuning of an Internal Combustion Engine by the Combined Effects of Variable Exhaust Pipe Diameter and an Exhaust Valve Timing System", *Energies* 11(6):1545, 2018 (CC BY). https://mdpi.com/1996-1073/11/6/1545
* G. P. Blair et al., "Exhaust Tuning on a Four-Stroke Engine; Experimentation and Simulation", SAE 2001-01-1797 (abstract). https://saemobilus.sae.org/papers/exhaust-tuning-a-four-stroke-engine-experimentation-simulation-2001-01-1797
* D. O. Mackey et al., "Optimization of Exhaust-Pipe Tuning on a 4-Stroke Engine Using Simulation", SAE 2002-01-0002 (abstract). https://saemobilus.sae.org/content/2002-01-0002
* B. Jawad, C. Biggs, B. Klein, "Exhaust System Design for a Four Cylinder Engine", SAE 2002-01-3316 (abstract). https://saemobilus.sae.org/papers/exhaust-system-design-a-four-cylinder-engine-2002-01-3316
* T. Dvorak et al., "Improving Exhaust Header Performance with Multiple Response Surface Methods", SAE 2003-01-1389 (abstract). https://saemobilus.sae.org/content/2003-01-1389
* Burns Stainless, "Sizing headers: stop doing that, do this instead". https://burnsstainless.com/blogs/articles-1/sizing-headers-stop-doing-that-do-this-instead
* EngineLabs, "Tech: Five Tips On Building A Set Of Bad-Ass Race Headers". https://www.enginelabs.com/?p=7738
* Opened, no usable data: WPI MQP "Design and Optimization of a FSAE Vehicle" (2013; Bell's equations, no dyno) https://digital.wpi.edu/downloads/d504rm900 ; I. Ibrahim et al., *J. Applied Sciences* 11(10), 2011 (diesel tailpipe length/bends, 60 mm pipe, units missing) https://scialert.net/fulltext/?doi=jas.2011.1872.1876

---

## 2. Stepped primaries, Tri-Y vs 4-1, 180°, 8-into-1, collectors, megaphones, anti-reversion

### Established findings (measured)

* **Collector extension length (the clearest test found).** Dart SHP 372 cu in, Holley 650 cfm, Hooker Super Comp 1-3/4 in
  (44.5 mm) headers, Westech: with Hooker 18 in × 3 in (457 × 76.2 mm) extensions 520 hp / 473 lb-ft; cut to 16 in
  (406 mm) 521 / 474 with a slight dip below peak torque; cut to 9 in (229 mm) a serious dip from 3,100 to 4,500 rpm;
  no extensions: peaks almost unchanged, nearly 30 hp and more than 50 lb-ft lost from 3,600 to 4,300 rpm and about
  50 lb-ft gained at 3,000 rpm (BangShift, "Exhaust collector length testing part 1"). Peak numbers hide the effect.
* **Open headers against full systems.** 383 cu in LS, Hooker 1-7/8 in (47.6 mm) long tubes with 17 in × 3 in
  (432 × 76.2 mm) extensions: Hooker 2.5 in (63.5 mm) street system with X-pipe and mufflers 542 hp / 503 lb-ft; a 3 in
  (76.2 mm) 42 in (1,067 mm) dyno exhaust with straight-through mufflers 548 / 507; open extensions 551 / 510
  (Holdener, Street Muscle 2017). A good full system costs about 2 % at peak on this engine (worked here).
* **Tri-Y vs 4-1 (four-cylinder, qualitative).** Racing Beat (Miata): its first 4-1 prototype beat its Tri-Y at the top
  and lost in the mid-range; the final 4-1, with a different collector and ported flange, gained throughout. No
  numbers in the page text. Perrin (FR-S/BRZ): catless OEM 4-2-1 with 1.625/1.75 in (41.3/44.5 mm) tubes about 3 whp; a
  stepped 1.625→1.75 in equal-volume 4-1 into 2.5 in (63.5 mm) about 5–8 whp more from 5,000 to 7,000 rpm. Vendor
  tests.
* **Stepped primaries.** No measured stepped-against-straight dyno result was found in the pages opened (EngineLabs
  2024 stepped-header article: none; Burns PRI article: none). The repo's existing LSX Magazine comparison (stepped
  equal-length dyno header against Ultimate long tubes, 1.4 % torque, 0.5 % power) remains the only number, and it
  changes more than the step.
* **Anti-reversion.** A 1985 De La Salle University thesis tested an engine with anti-reversion headers; the document
  is not available online (**not retrieved**). No other measured result found. The claim that a step "prevents
  reversion" is a photo caption in EngineLabs, not a test.
* **180° and 8-into-1.** No new measured V8 test found beyond what docs/research/v8_header_comparisons.md lists.
* **Megaphones and reverse cones.** Burns says megaphones with reverse cones are "invariably the best option" for
  drag cars with no tailpipe (EngineLabs, "Five tips"). Cycle World 1979 ("Exhaust tuning", C. Christophe) describes
  each expanding step adding its own negative wave and broadening the band; it gives an example 27.5 in (699 mm)
  megaphone on a 25.2 in (640 mm) pipe but no measured power. No measured reverse-cone result found.

### Where builders agree or disagree

* Merge angle, collector growth and transition rules from Burns, SPD and Stainless Headers are already on the page and
  bracket its 15° default; no maker publishes test data behind them (no change found this session).
* Primary length: Stainless Headers publishes formulas; Burns says formulas mislead and sizes with its own program;
  a Burns-specified race header ran 21 in (533 mm) stepped primaries.
* Collector length: Stainless Headers gives 0.5 × primary length. The BangShift test (16–18 in good, 9 in poor, none
  much worse in the mid-range) is consistent with that order of length for a small-block, if the primaries were about
  30–36 in (762–914 mm) (not stated; worked here as an assumption, not a finding).

### What the tool does today

Collector straight length 0.5 × primary; "Fit to your space" shortens the straight first, then steepens the merge.
Stepped sections 1/8 in (3.2 mm) per step, 50/50 or 50/25/25. Megaphone warning above 14° (the page's own threshold).
Tri-Y secondary checked against a 4A-GE shop test. Whether a short collector triggers a warning: not checked.

### Proposed change

* New warning when the collector straight (or collector + extension before any step up, muffler or merge) is shorter
  than the rule length, citing the BangShift result and saying the loss shows up below peak torque, not at the peak.
* Keep stepped primaries, 8-into-1 and 180° options as sound/packaging choices and say no controlled power test was
  found for them.

### How to validate

Model the Dart 372 with 1-3/4 in primaries and 3 in collectors at 0, 9, 16 and 18 in extensions; the solver should show
the mid-range hole at 3,100–4,500 rpm with short or no extensions and little change at the peaks.

### Sources

* BangShift, "Size Matters… Exhaust Collector Length Testing Part 1". https://bangshift.com/?p=4935
* R. Holdener (words), "Project LS Ex: 383 Exhaust Test", Street Muscle, 2017. https://www.streetmusclemag.com/?p=6157
* Racing Beat, "4:1 Header development". https://www.racingbeat.com/mazda/performance/headers/4-1-header-development.html
* Perrin, "BRZ/FR-S: proving all bolt-ons, part 2: header tests". https://perrin.com/blog/post/brz-fr-s-part-proving-all-bolt-ons-part-2-header-tests
* J. Salvatera, "Stepped Headers: A Sound Solution To Making Big Power", EngineLabs, 2024. https://www.enginelabs.com/?p=5792
* Burns Stainless, "PRI Tech: Stepped vs Straight Pipe Design". https://burnsstainless.com/blogs/articles-1/pri-tech-stepped-vs-straight-pipe-design
* C. Christophe, "Exhaust tuning", Cycle World, October 1979. https://issues.cycleworld.com/article/1979/10/1/exhaust-tuning
* Not retrieved: Cacho et al., "Performance test of an automobile engine with anti-reversion headers", DLSU 1985 (not online). https://animorepository.dlsu.edu.ph/etd_bachelors/6025

---

## 3. Downstream sizing: velocity, back pressure, bends, mufflers, cats, X/H, tailpipe

### Established findings

* **Bend losses, measured.** Nine 90° bends in 4 in (102 mm; 10.23 cm ID) steel pipe, NBS: extra loss coefficient
  0.360 at R/d 0.97, 0.214 at 1.47, 0.145 at 3.35, 0.178 at 4.04, 0.174 at 4.97, 0.270 at 7.97, 0.347 at 11.93, 0.411
  at 19.96 (one bend at 9.93 gave 0.165 and was treated as an outlier); the smooth curve has its minimum near R/d ≈ 5;
  coefficients were about independent of Reynolds number from about 2 × 10⁴ to 4 × 10⁵ (Beij 1938, NBS RP1110).
* **Bend losses, handbook.** Crane TP-410 (2009) rounded 90° bend K = fT × multiplier: r/D 1: 20, 1.5: 14, 2: 12,
  3: 12, 4: 14, 6: 17, 8: 24, 10: 30. Single miter (pie-cut joint) K = fT × 2, 4, 8, 15, 25, 40, 60 at 0, 15, 30, 45,
  60, 75, 90°. Rennels and Hudson (2012) give a closed form in friction factor, angle and r/d. All as encoded in the
  MIT-licensed `fluids` library by C. Bell, whose source was opened. A pie-cut 90° made of six 15° cuts therefore
  carries six times the 15° miter loss in this handbook form (worked here; the handbook's segmented-miter treatment
  was not opened, so treat this as an upper estimate).
* **Turbo exhaust size against back pressure and power.** 6.0 L LS, BorgWarner S480, same day: 3.0 in (76 mm) street
  system with 90° bends and a MagnaFlow muffler 847 hp, 1.9 psi (13.1 kPa) after the turbo; 3.5 in (89 mm) with 45°
  bends 884 hp, 0.9 psi (6.2 kPa); 4.0 in (102 mm) open 920 hp, 0.7 psi (4.8 kPa). Boost rose from 11.7 to 12.7 psi
  (81 to 88 kPa) with the bigger pipes (Holdener, EngineLabs, "Baby Got Back").
* **Back pressure against power (naturally aspirated).** The page already uses the Kevin Davis 351 Cleveland test
  (1.5 psi, 10.3 kPa: −4 % torque, −5 % power; 2.5 psi, 17.2 kPa: −7 %). Nothing newer with controlled back pressure
  was found.
* **X vs H.** Mishimoto's S550 Mustang GT test: no power difference between its H-pipe, three X-pipe designs and the
  stock resonator (dyno chart, no numbers in text).
* **Mufflers by cfm.** A widely copied table of muffler cfm at 15 in water (e.g. 2.5 in straight pipe 521 cfm,
  two-chamber Flowmaster 249, Borla Turbo 373) has **no traceable origin**: one copy says "unknown source", another
  says it was "supposedly" Martel Brothers (turboford.org thread). Not usable.
* **Gas velocity / Mach limits downstream.** No peer-reviewed or OEM design limit for mean gas velocity or Mach number
  in tailpipes was found in an opened source. Burns quotes exhaust flow "over 350 ft/s" (107 m/s) at the port
  (EngineLabs, "Five tips"), a description, not a limit. **Unverified**: any m/s rule.

### A usable pressure-drop method (what to use, with coefficients)

Total-pressure loss along the system = Σ (friction f L/D + K) × ½ ρ V² at each element's local density and velocity,
with: straight tube by Darcy friction (Haaland, already used); 90° mandrel bends K from Crane (above) checked against
Beij's measured values (they agree in ranking: lowest loss near r/D 3–5, about 1.7 × more at 1 D than 1.5 D); pie-cut
joints from the Crane miter row; expansions by Borda–Carnot and contractions by Rennels (already used); mufflers,
cats and resonators from the Mufflers and Cats tabs' own models; the exit as a free jet (already used). The tool's
"Exhaust after the turbine" march already does this compressibly. What is missing is a measured check, which the
Holdener three-pipe test gives (pressure *after* the turbo, with power).

### What the tool does today

Compressible march from the tip with friction, heat loss, bends, mufflers, cats, cones, Borda–Carnot and Rennels;
chokes are reported; downpipe size from COBB's hp bands. Which bend coefficients the exhaust march uses (Crane or
another): not checked. The intake side uses Crane TP-410.

### Proposed change

* Use the Crane miter row for pie-cut bends (the Parts tab lists pie cuts) and the rounded row for mandrel bends.
* Show Beij's Reynolds-number range and warn when a run's Reynolds number falls outside it (the coefficients are
  measured only there).
* Do not import any muffler cfm table without a named lab and test pressure.
* Add the Holdener three-pipe test as a validation row (section 8).

### How to validate

Rebuild the three post-turbo systems (3.0 in with 90° bends and a MagnaFlow; 3.5 in with 45° bends; 4.0 in open) at the
measured airflow implied by 847–920 hp and compare predicted static pressure after the turbine with 1.9 / 0.9 / 0.7
psi. Bend count and lengths are not published; record that as the main uncertainty.

### Sources

* K. H. Beij, "Pressure Losses for Fluid Flow in 90° Pipe Bends", J. Res. NBS 21, RP1110, 1938. https://nvlpubs.nist.gov/nistpubs/jres/21/jresv21n1p1_A1b.pdf
* C. Bell, `fluids.fittings` source (Crane TP-410 2009 and Rennels & Hudson 2012 tables; MIT licence). https://fluids.readthedocs.io/_modules/fluids/fittings.html
* R. Holdener, "Baby Got Back: Turbo Exhaust Size Comparison Test", EngineLabs. https://www.enginelabs.com/?p=252762
* Mishimoto, "Mustang GT exhaust component R&D, part 4: test results", 2016. https://www.mishimoto.com/engineering/2016/05/mishimotos-mustang-gt-exhaust-component-rd-part-4-test-results
* turboford.org, "Muffler flow bench data" (unsourced; listed so it is not reused). https://turboford.org/thread-muffler-flow-bench-data

---

## 4. Turbocharged and supercharged exhausts

### Established findings

* **Pressure before the turbine.** Holdener's LS test (section 3): 6.8–6.9 psi (47 kPa) gauge in the Y-pipe early in the
  pull, rising to 18.6–19.4 psi (128–134 kPa) at peak, at 11.7–12.9 psi (81–89 kPa) boost. Ratio about 1.5 gauge,
  1.2 absolute (worked here, 14.7 psi ambient assumed).
* **Target ratio.** Banks says a well-matched turbo aims as close to 1:1 as possible, with no test behind it. Garrett's
  checklist says to measure at the turbine housing inlet and that back pressure lowers volumetric efficiency, with no
  number.
* **Twin-scroll vs single-scroll, measured.** DSPORT, KA24DET on E85, same Garrett turbo and A/R, only the turbine
  housing changed, twin-scroll manifold: twin-scroll +4.8 % torque at 3,000 rpm, +16.3 % at 4,000, +21.1 % at 4,500
  (+50.7 lb-ft), +20.7 % at 5,000, +4.1 % at 6,000, +0.2 % at 7,000; 45–80 mph 2.93 s against 3.42 s. SAE 2019-01-0327
  (UTM, Imperial, MHI; 1.5 L gasoline, near-identical hardware): higher pulse amplitude in the twin-scroll volute,
  faster boost rise, 2.7 % lower WLTC fuel use.
* **Exhaust volume for few cylinders.** Kellermayr, Schutting and Mitterecker (*Automotive and Engine Technology* 4,
  2019, CC BY): with two cylinders on a turbine, PMEP falls as exhaust volume grows, unlike four; at 0.6 L the
  two-cylinder case is about 0.6 bar worse; measured, the smallest two-cylinder manifold was about 0.8 bar worse than
  the largest volume and cost about 2 points of turbocharger efficiency.
* **Turbo header construction (Burns).** Runners 15–25 in (381–635 mm), longer spools better and cracks less; 16 ga
  (about 0.065 in, 1.65 mm) tube in most cases; 3/8–1/2 in (9.5–12.7 mm) 304 head flanges; 321 for most turbo use,
  Inconel for higher EGT; double-slip collectors and a double-slip joint to the wastegate; the turbo on its own
  support; TIG with back-purge or flux.
* **Wastegate size (maker rule of thumb).** Turbosmart USA (via EngineLabs): external gates from about 400 hp; a 40 mm
  gate is typically enough on street cars to about 1,000 hp; a low minimum boost needs a bigger gate; examples: one
  50 mm on an LS single turbo up to 88 mm, two 40 mm on a twin-turbo Coyote with turbos up to 67 mm. No test data.
* **Downpipe sizing with measured backing:** none found beyond the post-turbo test above.

### What the tool does today

Turbine inlet pressure as a multiple of boost from Bell (2 to 2.5); post-turbine back pressure from the march;
downpipe from COBB; wastegate sized over a range of turbine inlet pressures; twin-scroll is a housing choice in the
turbo library. Whether manifold volume or log vs tubular is modelled: not checked (docs/BOOST_AUDIT_2026-11-12.md is
the place to look).

### Proposed change

* Label the Bell ratio as gauge or absolute (whichever Bell meant; not verified here) and show Holdener's measured
  ratio beside it as one engine's data point.
* Add a twin-scroll note with the DSPORT and SAE magnitudes, and for one- and two-cylinder turbo engines a note that a
  small manifold volume is worse (Kellermayr).
* Show Turbosmart's sizes as a sanity range when the computed gate is outside it.

### How to validate

Model the LS single-turbo case and compare pre-turbine pressure at peak (18.6–19.4 psi) for the three exhaust sizes.

### Sources

* R. Holdener, EngineLabs (as in section 3). https://www.enginelabs.com/?p=252762
* Banks Power, "Boost-to-Backpressure". https://official.bankspower.com/?p=41610
* Garrett Motion, "11-point turbo system checklist". https://www.garrettmotion.com/knowledge-center-category/racing-and-performance/11-point-turbo-system-checklist
* DSPORT, "Twin Scroll vs. Single Scroll Turbo Test | The Great Divide". https://dsportmag.com/the-tech/twin-scroll-vs-single-scroll-turbo-test-the-great-divide/
* M. S. Chiong et al., "Steady-State, Transient and WLTC Drive Cycle Experimental Performance Comparison between Single-Scroll and Twin-Scroll Turbocharger Turbine", SAE 2019-01-0327 (abstract). https://saemobilus.sae.org/papers/steady-state-transient-wltc-drive-cycle-experimental-performance-comparison-single-scroll-twin-scroll-turbocharger-turbine-2019-01-0327
* G. Kellermayr, E. Schutting, H. Mitterecker, "Turbocharging of engines with low cylinder numbers: a thermodynamic consideration", *Automotive and Engine Technology* 4:153–167, 2019 (CC BY 4.0). https://link.springer.com/article/10.1007/s41104-019-00048-8
* Burns Stainless, "Everything You Need to Know About Turbo Headers". https://burnsstainless.com/blogs/articles-1/everything-you-need-to-know-about-turbo-headers
* EngineLabs, "Power Adder Tech: Properly Sizing Blowoff Valves And Wastegates". https://www.enginelabs.com/?p=32786
* Opened, no data: Turbosmart, "3 common misconceptions about external wastegates". https://www.turbosmart.com/?p=6338 ; Banks Power, "How Backpressure Steals Horsepower" (51.3 psi, 354 kPa, at a stock L5P manifold outlet, no method or loss figure). https://official.bankspower.com/?p=41860

---

## 5. Motorcycles and small engines

### Established findings

* **Honda CBX six, 6-into-6 vs 6-into-2.** Dynojet, one operator: stock 1982 engine with 6:6 headers (1-1/4 in, 31.75 mm)
  90.1 hp at 9,500 rpm; with 1979 cams, big bore and port clean-up 104.3 hp at 8,700; same engine with a Kerker 6:2
  (1-3/8 in, 35 mm) 110.5 hp, +6 % (worked here). Torque not reported; a 6:1 was planned but not tested (T. Ware,
  "The Dyno Doesn't Lie, Part II", CBX club magazine, Summer 2000).
* **V-twin 2-1 vs 2-2:** no dyno numbers found in the pages opened (RevZilla/JP Cycles shootout was look-and-listen).
* **Single-cylinder diameter:** KTM 510 study (section 1).
* **Twin with a turbo:** Kellermayr 2019 (section 4).
* **Megaphones:** Jennings' 8° (already on the page); Cycle World 1979 (section 2); no new measured data.
* **Link pipes / balance tubes:** nothing measured found. **Unverified.**

### What the tool does today

Headers tab handles any cylinder count with collector groups; two-stroke chambers on their own tab; motorcycle presets.
6-2 and 6-1 grouping: supported through collector groups (not checked for the CBX firing order specifically).

### Proposed change

Add the CBX 6:6 → 6:2 result as a validation trend (section 8). Say plainly that no measured 2-1 vs 2-2 or link-pipe
result was found.

### Sources

* T. Ware, "The Dyno Doesn't Lie, Part II", CBX club magazine, Summer 2000, p. 15. https://cbxpress.com/protect/xcerpts/dynolie.pdf
* JP Cycles Team, "Milwaukee-Eight Softail 2-into-1 exhaust shootout", RevZilla Common Tread, 2020 (no dyno data). https://www.revzilla.com/common-tread/milwaukee-8-softail-2-into-1-exhaust-shootout

---

## 6. Thermal: temperatures, material limits, expansion, wall, wrap

### Established findings

**Gas temperature.** GM: exhaust temperatures can exceed 1,600 °F (871 °C) in extreme operation (GM 2003 MD upfitter
guide). Two SAE studies measured exhaust surface temperatures on track (SAE 2009-01-0013, six vehicles, 0–70 mph;
SAE 2018-01-1436, rear- and mid-engine sports cars to 125 mph, higher engine speed at constant road speed raises every
location); only abstracts opened, **numbers not retrieved**. Skin and gas data already gathered are in
docs/research/header_skin_temperature.md.

**Material limits in air (mill and association data):**

| Material | Intermittent | Continuous | Note | Source |
|---|---|---|---|---|
| 304 | 870 °C (1,600 °F) | 925 °C (1,700 °F) | sensitises 425–860 °C | SSINA; Atlas 304 |
| 321 | 900 °C (1,652 °F) | 925 °C (1,697 °F) | Ti-stabilised against 425–850 °C carbide precipitation | Atlas 321 |
| 409 | 815 °C (1,499 °F) | 675 °C (1,247 °F) | exhaust is its "almost exclusive" use; preheat 150–260 °C for welding | Atlas 409 |
| 430 | 870 °C (1,600 °F) | 815 °C (1,500 °F) | 400-series embrittle after long exposure at about 700–950 °F (371–510 °C) | SSINA |
| CP titanium (JIS class 2) | — | below 650 °C (1,202 °F) guideline | Kobe's Ti-1.5Al below 700 °C, its ASNEX 700–800 °C | Kobe Steel |
| Inconel 625 | — | not stated; "cryogenic to 2000 °F" strength | 1,000 h rupture 414 MPa at 649 °C, 138 MPa at 760 °C, 26 MPa at 871 °C (last two extrapolated) | High Temp Metals |
| Mild steel / 304 on turbo headers | — | limited above about 1,400 °F (760 °C) EGT | Burns' statement | Burns |

Note: Fahrenheit for 321 and 409 converted here. The intermittent rating is lower than the continuous one for 300-series
because cycling cracks the scale (SSINA). 400-series is the other way round in SSINA's table.

**Thermal expansion (mean, from 0 or 20 °C):**

| Material | µm/m·°C (range) | mm per m per 100 °C (worked here) | Source |
|---|---|---|---|
| 304 | 17.2 (0–100), 17.8 (0–315), 18.4 (0–538) | 1.72–1.84 | Atlas 304 |
| 321 | 16.6 (0–100), 17.2 (0–315), 18.6 (0–538) | 1.66–1.86 | Atlas 321 |
| 409 | 11.0 (0–100), 11.7 (0–315), 12.4 (0–538) | 1.10–1.24 | Atlas 409 |
| Inconel 625 | 15.1 (20–649), 15.7 (20–760), 16.6 (20–871) | 1.51–1.66 | High Temp Metals |
| CP Ti grade 2 | 4.8 µin/in·°F (68–212 °F) = 8.6 µm/m·°C | 0.86 (room-temperature range only) | Rolled Alloys |
| Mild steel | not found in an opened mill source | — | **unverified** |

In inches: 1.84 mm per m per 100 °C is 0.022 in per foot per 100 °C, or 0.012 in per foot per 100 °F (worked here).

**Wall thickness.** Burns: 16 ga (about 0.065 in, 1.65 mm) works in most turbo headers; 3/8–1/2 in (9.5–12.7 mm) 304
flanges. No measured fatigue-life-against-wall study was opened.

**Wrap and ceramic coating.** Covered in header_skin_temperature.md: no usable paired measurements; low-emissivity
coatings cut radiation to neighbours, wrap makes the steel underneath hotter. Nothing new found.

### What the tool does today

A pipe material table for expansion from the nsxprime FAQ; a header skin model with Wendland's pulsing factors; a
heat-limit table for nearby parts. Material temperature limits per alloy with a check: not checked.

### Proposed change

* Replace the FAQ's expansion and limit figures with the mill rows above (keep the source per row).
* Add a check: predicted wall temperature above the alloy's continuous limit → warning; 409/430 held long at
  371–510 °C → note on embrittlement; CP titanium above 650 °C → warning.
* Add a growth figure for every run between fixed points (section 7).

### Sources

* SSINA, "Composition/Properties" (Table 2, service temperatures). https://www.ssina.com/?p=1291
* Atlas Steels, grade data sheets 304/304L/304H (2021), 321/321H (2021), 409 (2021). https://atlassteels.com.au/stainless-steel-304-304l-304h-grade-data-sheet-23-04-21 ; https://atlassteels.com.au/stainless-steel-321-321h-grade-data-sheet-27-04-21 ; https://atlassteels.com.au/wp-content/uploads/2021/08/Stainless-Steel-409-Grade-Data-Sheet-11-08-21.pdf
* Kobe Steel, "Titanium alloys for two-wheel and four-wheel vehicle mufflers". https://www.kobelco.co.jp/english/products/advanced-materials/titan/muffler.html
* TIMET, "TIMETAL Exhaust XT" data sheet (oxidation chart only, no numbers in text). https://www.timet.com/documents/datasheets/cp-grades/timetal-xt.pdf
* High Temp Metals, Inconel 625 technical data. https://hightempmetals.com/techdata/hitempInconel625data.php
* Rolled Alloys, Titanium grade 2 data sheet. https://rolledalloys.com/wp-content/uploads/TiGrade2_DS_USA-1.pdf
* GM, 2003 MD C-Series general upfitter instructions. https://www.gmupfitter.com/wp-content/uploads/2021/05/2003_MD_GeneralInstruction.pdf
* J. D. Colwell, K. Biswas, SAE 2009-01-0013 (abstract); M. Papageorge, J. Colwell, SAE 2018-01-1436 (abstract). https://saemobilus.sae.org/content/2009-01-0013 ; https://saemobilus.sae.org/content/2018-01-1436
* T. Munemura et al., "Development of Titanium Exhaust Pipe", Honda R&D Technical Review, F1 special, 2009 (abstract only). https://global.honda/en/technical-review/papers/10003680/

---

## 7. Durability and fabrication rules a design tool should enforce

### Established findings

* **Minimum bend radius.** ListerTube: standard draw-bend CLR 2 × OD; down to 0.5 × OD possible, below 2 × D usually
  needs costly tooling and probably a mandrel; roll bending 7 × OD minimum. Exhaust mandrel bends are sold at 1 × OD:
  JMD lists 3 in (76.2 mm) OD 16 ga 304 on a 3 in CLR (Parts tab). A wall-factor (OD ÷ wall) chart against CLR ÷ OD
  was **not found** in an opened source.
* **Straight between bends and at tube ends:** **not found** in an opened source (ListerTube says nothing numeric).
* **Thermal movement.** Burns: double-slip collectors, a free-floating 180° bend, bends in long runners, the turbo on its
  own support, the wastegate on a double-slip joint (section 4).
* **Flex joints.** A coach maker's procedure: the connector is "extremely sensitive to installation"; no lateral,
  squirm, torsional or axial misalignment; fit straight with bellows evenly spaced; arrow with the flow; never reuse a
  deformed connector or clamp; its V-band torques 75–100 in-lb (8.5–11.3 N·m) are for its own parts.
* **Hanger placement.** SAE 2014-01-1708 places hangers by the average driving-DOF displacement from a free modal
  analysis, then checks hanger force with unit excitation at the powertrain mass centre (abstract only; no numbers).
  The repo's hanger research already covers stiffness and spacing data.
* **Clearances (OEM).** GM 2003 MD: non-metallic fuel lines 12 in (305 mm) or a metal shield, and kept below 194 °F
  (90 °C) continuous / 239 °F (115 °C) instantaneous; brake hoses 2.0 in (51 mm) at closest travel; air brake lines near
  the exhaust shielded; hydraulic lines routed away; never remove factory heat shields; tailpipe 2.0–2.5 in (51–64 mm)
  outboard of the body side, not ahead of the rear wheels; check that gas does not enter windows or seams. Ram
  body-builder guide: no numeric clearances; never remove OE heat shields; never add parts that raise back pressure.
* **Purging.** AWS Inspection Trends: each full volume change roughly halves oxygen, so about 7 volume changes take
  20 % to 0.25 %; example 6 in (152 mm) × 10 ft (3.05 m) spool, about 2 ft³ (57 L), 14 ft³ (396 L) of argon, about
  42 min at 20 ft³/h (9.4 L/min); then about 5 ft³/h (2.4 L/min) to hold for pipe up to 4–5 in; tape joints; use an
  oxygen meter on high-purity work. REF Unlimited: argon "10–15 inches" of pressure to purge; filler 308 on 304 (EngineLabs).
  Titanium colour acceptance (AWS D17.1) and stainless discolouration levels (AWS D18.1/D18.2): **not retrieved**
  (standards are paywalled; the AWS article did not include them).
* **V-band, slip and flange selection:** no published selection rule was found beyond flange data already in
  docs/research/flange_dimensions.md and Burns' flange thickness above. **Unverified.**

### What the tool does today

The Fusion router keeps the bend radius, straight lengths at ends and between bends, gap to the scan and target length;
the Parts tab lists mandrel bends with CLR; the heat-limit table carries GM's 5 in (127 mm) fuel-line and 2 in (51 mm)
brake-hose rules; hangers modelled as a single bounce mode. A CLR ÷ OD check against the bend source, a thermal-growth
check and a purge calculator: not checked / not present.

### Proposed change

* Show both GM fuel-line figures with their documents (5 in from the page's existing GM source, 12 in from the 2003
  medium-duty guide) rather than one.
* Warn below 1 × OD CLR (outside what exhaust mandrel bends are sold at) and note that below 2 × OD is mandrel work.
* Thermal growth per run (section 6) with a slip/flex prompt where a run is fixed at both ends.
* A purge helper: tube volume from the route, × 7 for 0.25 % oxygen, time at the entered flow.

### Sources

* ListerTube, "Tube Bending Design Guide". https://www.listertube.com/wp-content/uploads/2021/07/ListerTube_Tube-Bending-Design-Guide-1.pdf
* Longwood (coach) "2.2 Exhaust flex connector alignment procedure". https://www.longwoodcollective.org/sites/default/files/downloads/2.2_exhaust_flex_connector_alignment_procedure.pdf
* X. Chen et al., "Hanger Location Design and Vibration Isolation of an Exhaust System", SAE 2014-01-1708 (abstract). https://saemobilus.sae.org/papers/hanger-location-design-vibration-isolation-exhaust-system-2014-01-1708
* GM 2003 MD upfitter guide (section 6). Ram, 2016 body builder guide, "dddpdrec". https://www.ramtrucks.com/assets/bbg/pdf/2016/docs/cc/dddpdrec.pdf
* AWS, "The Answer Is" (purging), Inspection Trends. https://www.aws.org/magazines-and-media/inspection-trends/it-may-25-the-answer-is/
* Linde, "Weld purging" (gases, no numbers). https://www.linde-gas.com/processes/welding/weld-purging
* EngineLabs, "Five tips" (section 1).

---

## 8. Validation datasets (public, measured)

None of these gives full geometry (lengths of every pipe, port, cam card, head flow). They are trend checks.

| Engine | Geometry given | Data | Source | Licence |
|---|---|---|---|---|
| Dart SHP 372 cu in, Holley 650 | Hooker Super Comp 1-3/4 in (44.5 mm), 3 in × 18/16/9/0 in (76.2 × 457/406/229/0 mm) extensions | peak hp/lb-ft and rpm bands of loss | BangShift | article (cite, do not copy chart) |
| 383 LS, TFS 225 heads | 1-7/8 in (47.6 mm) Hooker, 17 × 3 in extensions; 2.5 in system with X; 3 in 42 in system; open | peak hp/lb-ft | Street Muscle 2017 | article |
| Ford 351W crate | stock / 1-5/8 shorty / 1-3/4 long tube, 3 in collectors, 2.5 in extensions | peak, low-rpm gain | Hot Rod (repost) | article |
| Coyote 5.0 | 1-5/8, 1-3/4, 1-7/8 in long tubes | peak hp/lb-ft with rpm | EngineLabs 2016 | article |
| 400 cu in Chevrolet | Hooker 1-5/8, 1-3/4, 1-7/8 in | peak, rpm of crossover | Engine Masters via GM Authority (already in repo) | article |
| 6.0 L LS single turbo S480 | 3.0/3.5/4.0 in post-turbo; bend type; pressure before and after turbine | hp, lb-ft, boost, pre/post back pressure | EngineLabs (Holdener) | article |
| KA24DET | same turbo, single vs twin-scroll housing | % torque by rpm, acceleration times | DSPORT | article |
| Honda CBX | 6:6 1-1/4 in (31.75 mm) vs Kerker 6:2 1-3/8 in (35 mm) | peak hp | CBX club magazine 2000 | club magazine |
| KTM 510 single | pipe ID 46.04 mm, bore/stroke/CR, valve data (length not given) | chassis dyno 5,500–7,500 rpm vs 1-D model (±5 %) | Sawant et al. 2018 | CC BY |
| KTM 500 EXC (510.4 cc) | valve 33 mm, runner 46 mm × 520 mm baseline | chassis dyno vs 1-D (trend only) | Gajula, UNC Charlotte MS thesis 2017 | all rights reserved |
| Yamaha YZ400 | stock, straight pipe, pipe + diffuser | measured pressure, power, torque | SAE 2001-01-1797 | paywalled, not retrieved |

The repo's own validation folders (validation/f100-302, outback-2004, rs660-2026) remain the only sets with the owner's
measured geometry.

Sources: as listed in sections 1–5; Gajula thesis https://ninercommons.charlotte.edu/record/3333/files/Gajula_uncc_0694N_11581.pdf ;
Lontos and Gregoriou, *Eng. Proc.* 119:48, 2026 (CC BY; simulated back pressure only, no measured torque) https://www.mdpi.com/2673-4591/119/1/48

---

## 9. Emissions and noise law basics (not legal advice)

### United States (federal)

* Clean Air Act section 203(a)(3) (42 U.S.C. 7522(a)(3)) prohibits removing or rendering inoperative emission controls
  (tampering, 203(a)(3)(A)) and making, selling or installing defeat devices (203(a)(3)(B)); the prohibitions apply to
  certified vehicles and engines for their whole life. EPA's enforcement policy (23 November 2020) does not cover
  vehicles built exclusively for competition, and does not cover certified vehicles converted solely for competition or
  parts sold for that purpose; its focus is sellers of defeat devices, fleet tamperers and shops that routinely remove
  equipment (EPA tampering policy).

### California

* CARB: a racing vehicle (built or converted for competition) is exempt from emission controls under H&SC 39048 and
  43001, but cannot be registered or driven on any highway, which includes streets, dirt roads and off-road parks;
  selling or fitting a racing part on a certified vehicle is illegal unless the vehicle is only raced and never driven
  on a public road (CARB "California racing vehicles"). Vehicle Code 27156 and the Clean Air Act prohibit
  emission-increasing changes (CARB aftermarket parts page).
* Smog Check (BAR reference guide): "tampered" means an emission control part missing, modified or disconnected; for
  engine changes the certified after-treatment must be present in the donor's position (6 in / 152 mm for close-coupled,
  12 in / 305 mm for others), O2 sensors within 1 in (25 mm), and no other exhaust changes upstream of the last emission
  device; referee stations clear excessive-exhaust-noise citations under VC 27150.2.
* VC 27151: no exhaust change that amplifies noise beyond VC 27150 or the Article 2.5 limits; for vehicles other than
  motorcycles under 6,000 lb GVWR, 95 dBA or less under the most current SAE standard complies (read on Justia, a
  mirror; the official leginfo page was not retrieved). That the SAE standard is J1169 or J1492: **not verified** in an
  official source this session.

### European Union

* Regulation (EU) No 540/2014, Annex III (read on legislation.gov.uk, UK-amended text): M1 limits by power-to-mass
  ratio, Phase 1 / 2 / 3: ≤ 120 kW/t 72 / 70 / 68 dB(A); 120–160 kW/t 73 / 71 / 69; above 160 kW/t 75 / 73 / 71; above
  200 kW/t with ≤ 4 seats 75 / 74 / 72. Phase 2 for new types from 1 July 2020, first registration from 1 July 2022;
  Phase 3 new types from 1 July 2024, first registration from 1 July 2026; +1 dB off-road, +2 dB wheelchair-accessible
  and armoured.
* Regulation (EU) No 168/2013, Annex VI Part D (Euro 4 column): L3e motorcycles ≤ 80 cm³ 75 dB(A), 80–175 cm³ 77,
  above 175 cm³ 80, by UNECE R41; the Euro 5 column is blank in the text read. Part A, Euro 5 petrol L-category:
  CO 1,000, THC 100, NOx 60, PM 4.5 mg/km.
* Replacement silencer approval (UNECE R59 / R92) and the EUR-Lex official text: **not retrieved** (the eur-lex page was
  found but the legislation.gov.uk copy was read).

### What the tool does today

A street-use note on VC 27151 and CARB's parts programme, saying off-road, race and show builds are outside those
rules.

### Proposed change

Add the EPA policy's competition wording beside the California racing-vehicle wording, since they differ: California
bars a racing vehicle from every public road, including dirt roads and off-road parks. Add the EU M1 phase table and
the L3e figures as reference only, with "not legal advice".

### Sources

* US EPA, "Tampering Policy: The EPA Enforcement Policy on Vehicle and Engine Tampering and Aftermarket Defeat Devices", 2020. https://www.epa.gov/sites/production/files/2020-12/documents/epatamperingpolicy-enforcementpolicyonvehicleandenginetampering.pdf
* US EPA, fact sheet page (summary only). https://www.epa.gov/enforcement/epa-fact-sheet-re-aftermarket-defeat-devices-and-tampering
* CARB, "About California Racing Vehicles". https://ww2.arb.ca.gov/our-work/programs/california-racing-vehicles
* CARB, "Aftermarket, Performance, and Add-on Parts: about". https://ww2.arb.ca.gov/our-work/programs/aftermarket-performance-and-add-parts/about
* California BAR, Smog Check Reference Guide. https://www.bar.ca.gov/pdf/smog-check-reference-guide.pdf
* California Vehicle Code 27151 (Justia mirror, 2024). https://law.justia.com/codes/california/code-veh/division-12/chapter-5/article-2/section-27151
* Regulation (EU) No 540/2014, Annex III (legislation.gov.uk). https://legislation.gov.uk/eur/2014/540/annex/III/data.pdf
* Regulation (EU) No 168/2013, Annex VI (legislation.gov.uk). https://legislation.gov.uk/eur/2013/168/annex/VI/2019-02-20 ; https://legislation.gov.uk/eur/2013/168/annex/VI/division/A

---

## What could not be found or verified

* Any published test of the tool's primary-length or 88,200 diameter formula against a measured optimum; Blair,
  Winterbone & Pearson, Smith & Morrison and Heywood were not available to open.
* Numbers inside SAE 2001-01-1797, 2002-01-0002, 2002-01-3316, 2003-01-1389, 2009-01-0013, 2018-01-1436,
  2014-01-1708, 2019-01-0327 (abstracts only).
* A controlled stepped-vs-straight, anti-reversion, 180° vs 4-1, 8-into-1 or reverse-cone dyno result with numbers.
* Any traceable muffler or resonator flow-bench (cfm or pressure-drop) data by type and size; X vs H with numbers.
* A downstream gas-velocity or Mach design limit from an OEM or peer-reviewed source.
* Downpipe sizing with measured backing; whether Bell's 2–2.5 turbine-inlet ratio is gauge or absolute.
* V-twin 2-1 vs 2-2 (pass 3: a 45° V-twin and a 360° twin found, both confounded by silencer changes), link pipe / balance tube (second-hand only), and CBX 6-1 measured results (still open).
* ~~Mild steel expansion and temperature limits from a mill source~~ (closed in pass 3 for low-carbon aluminized steel: 12.4 µm/m·°C, 677 °C); a wall-thickness fatigue study (still open).
* Wall-factor bend charts (pass 3: definitions, thinning formula checked against a LANL table and a measured Honda bend; chart values still open), minimum straight between bends, hanger spacing rules with numbers.
* (Pass 3) Turbo runner sizing: closed as far as sourced practice goes (port match, four book sources via AutoSpeed, one simulated sweep); a measured turbo runner diameter sweep is still open.
* AWS D17.1 titanium and D18.1/18.2 stainless discolouration criteria (paywalled).
* SAE J1169 / J1492 named in an official California source; UNECE R59/R92; EUR-Lex text (UK copy read instead).
* Not retrieved (site refused or blocked): IOP J. Phys. Conf. Ser. 2129 012077; fsae.com archive; ResearchGate FSAE
  exhaust paper; MDPI JMSE 8(12):1036 (not on the fetch allowlist); MSU thesis (access limited); DiVA Hahlin 2013
  single-cylinder exhaust thesis (robots file unreadable); Debian `fluids` source copy (JavaScript wall; the readthedocs
  copy was read instead); CARB main aftermarket page (allowlist; the "about" page was read).

Sources opened this session with content read: 63 (plus 8 not retrieved, listed above).

---

## Follow-up 2026-11-23 pass 3

Gaps closed or narrowed in this pass: turbo manifold runner sizing (the Quick build's 22 mm, 0.87 in, primary on a
2.5 L turbo five), measured effects of manifold type and pre-turbine length, bends against back pressure, motorcycle
twins (2-1 against 2-2, baffles, balance pipes), aluminized steel limits, bend wall thinning, thermal fatigue.
Rules as before: numbers only from sources opened in this pass; tags **verified** (read in the source), **maker's
claim**, **derived** (arithmetic shown), **unverified**. Data: `validation/exhaust-design/exhaust_design_followup_p3.json`.

### Summary for the fabricator (pass 3), ranked

1. **Size boosted-engine runners from the exhaust port, not from the torque peak** — *rule change; benefit high;
   effort S*. Every manifold reference found says the same thing in different words: runner bore about equal to the
   port where it leaves the head (MacInnes 1978, Allard 1982, as quoted by AutoSpeed; Hotside), or not much bigger
   than the valve's full-lift geometric area (Humphries 1992, as quoted by AutoSpeed). None of them sizes runners from
   torque-peak rpm. When the port size is not entered, use the naturally aspirated 88,200 rule at the **rated-power**
   rpm (derived fallback): on a 2.5 L five at 6,500 rpm that gives 43.0 mm (1.69 in) ID instead of 22.0 mm (0.87 in)
   at 1,700 rpm. Error band: no measured optimum exists in an open source; see P3.1.
2. **Add a flow-period gas-speed check on turbo runners using the airflow the tool already computes** — *new check;
   benefit high; effort S*. With Garrett's airflow rule (already in the page) the 22 mm runner on 400 hp averages
   about 190 m/s (625 ft/s) over the whole cycle, and roughly 3 × that while the valve is open, near sonic; 36 mm
   (1.43 in) averages 70 m/s (230 ft/s) (derived, P3.1). Flag a runner whose flow-period Mach number approaches 1 as a
   restriction, and say the number is an estimate.
3. **Show measured sizes of effect for turbo manifold choices** — *new data; effort S*. Cast log-type against a
   tubular manifold on a 5.3 L single turbo: +47 hp (+6.5 %) at matched boost, back pressure 20.3 → 14.2 psi (140 →
   98 kPa) at 6,100 rpm (Holdener 2019). Adding 12 ft (3.66 m) of pipe before the turbos: full boost about 500 rpm
   later, peaks within 1 % (Holdener, remote-mount test). Twin-scroll (already in the brief): +21 % mid-range torque.
4. **Bends and back pressure: one measured car with seven bend styles** — *new data/validation row; effort S*.
   Mandrel bends 1.42 psi (9.8 kPa) and 144.8 hp; an all-bend "noodle" pipe 2.83 psi (19.5 kPa), twice the back
   pressure, and only 0.4 hp (0.3 %) less; straight pipe after the cat 149 hp (The Drive / The Fabrication Series).
   The tool should not present back pressure alone as power.
5. **Motorcycle twins: baffles and 2-1 systems, measured** — *new data; effort S*. A 270° Yamaha twin (XSR700):
   removing the slip-on's baffle +3.0 bhp (+4.3 %), the cat +0.9 bhp more; peak torque within 2 % (MSL, rolling
   road). A 360° Triumph twin: a full 2-1 made 8.9 % more peak power than the 2-2 silencer option on the same intake
   stage (Triumph Twin Power). No controlled link-pipe test was found; only second-hand Norton recollections (P3.4).
6. **Bend wall thinning: use t × R ÷ (R + D/2) as a floor, and warn on 1 D bends of thin tube** — *new check;
   effort S*. The formula gives 33 % thinning at R = 1 D, 25 % at 1.5 D, 17 % at 2.5 D, and it reproduces a LANL
   tube-bend table exactly (14–18 % at 2.25–3 D). A measured Honda hot-bent primary (34 mm OD, 2.3 mm wall, 60 mm
   radius) thinned 31.3 % by hand and 46.6 % by machine against 22 % from the formula, so real bends can be worse.
7. **Aluminized steel limits from the mill** — *new data; effort S*. Aluminized type 1 (carbon steel) is rated to
   1,250 °F (677 °C), reflects heat well only below 800 °F (427 °C); expansion 12.4 µm/m·°C (20–100 °C). Aluminized
   409 resists oxidation to 1,550 °F (843 °C), aluminized 439 to 1,700 °F (927 °C) (Cleveland-Cliffs data sheets).
   This closes the "mild steel expansion" gap for low-carbon steel.
8. **Thermal-fatigue design: let thin parts slide** — *rule note; effort S*. Honda's thin (0.4 mm) inner manifold
   tube was welded at the head flange and free to slide at the far end; a restrained 0.6 mm ferritic tube buckled
   in 40 thermal cycles, the austenitic one did not (Honda R&D 2002). ArcelorMittal's V-specimen work found most
   manifold cracks are out-of-phase thermo-mechanical fatigue (SAE 2007-01-0564, abstract). This backs the slip-joint
   prompt already proposed in section 7; no wall-thickness-against-life numbers were found.

Still open after this pass: a measured turbo runner diameter sweep; stepped, anti-reversion, reverse-cone, 180°,
8-into-1 and tri-Y tests with numbers; a downstream velocity limit from an OEM; hanger spacing numbers; CBX 6-1.

### P3.1 Turbo manifold runners: what sourced practice says, and a rule the tool can apply

**What the references say (all qualitative or rule-of-thumb; no measured sweep behind any of them).**

| Rule | Who | How read | Tag |
|---|---|---|---|
| Runners about the same internal area as the ports | MacInnes, *Turbochargers* (1978) | as quoted by AutoSpeed | verified (quotation), primary not opened |
| Stubs match port ID, as short as possible and equal length; log collector 2 to 2.5 × one port's area; 3.0 mm (0.118 in) minimum wall | Allard, *Turbocharging and Supercharging* (1982) | AutoSpeed | as above |
| Pulse runner area "not significantly greater" than the valve's geometric area at full lift; constant-pressure manifold volume 1.4–6 × swept volume; groups of three cylinders at 240° | Humphries, *Automotive Supercharging and Turbocharging Systems* (1992) | AutoSpeed | as above |
| Small-bore, thick-wall runners; separate runners | Bell, *Maximum Boost* (1997) | AutoSpeed | as above (no figure given) |
| Runner ID = port ID at the head face; merge 12–15°, 20–25° where tight | Hotside (Australian manifold maker) | opened | maker's claim |
| Equal-length primaries to balance reversion; large bend radii; no sudden area changes; least volume to the turbine; pair 1-4 and 2-3 on a 1-3-4-2 four | Garrett, *Turbo Tech 102* | opened | maker's guidance, no numbers |
| Runners 15–25 in (381–635 mm) spool better and crack less; 16 ga (0.065 in, 1.65 mm) wall | Burns Stainless | opened (section 4) | maker's claim |
| Turbo systems generally want shorter tubes; steps slow the gas and add lag | S. Zimmerman, Stainless Headers (NHRA 2020) | opened | maker's opinion |
| Exhaust manifold bore at least the cylinder bore (stationary engine) | Kesgin 2005, *Energy Conv. Mgmt* 46 | as cited by Kim et al. 2023 (paper not retrieved) | unverified |

**The only quantitative study found (simulated).** Kim, Chiong and Rajoo (*Int. J. Automotive Technology* 24, 2023;
open copy on Osuva), AVL-BOOST model of a 989 cc three-cylinder, bore 72 × stroke 81 mm, small Garrett turbo,
model within 3 % of measured intake/exhaust pressure and temperature and 3–10 % on air and fuel flow. At 1,500 rpm
part load, baseline runner 31 mm (1.22 in) × 76 mm (3.0 in):
* runner diameter 1.67 → 0.74 × baseline (51.8 → 22.9 mm, 2.04 → 0.90 in): about 1.3 × higher pressure pulses and
  1.9 × more turbine power, higher boost and BMEP; at 0.48 × (14.9 mm, 0.59 in) everything fell (friction). The
  authors put the minimum between 0.48 and 0.74 × at that point. **verified (simulated)**
* runner length 0.33 × against 2.7 × baseline: about 1.7 × the peak turbine-inlet pressure and 3.6 × the peak turbine
  power with the short runner. **verified (simulated)**
* manifold volume zero against 1 L at 1,000 rpm full load: +10 N·m (+15 %) brake torque; zero against 3 L: 1.6 × the
  pressure peak and 4 × the turbine power peak; turbine efficiency fell up to 6 % with small volume.
  **verified (simulated)**
* Note: these are low-speed, part-load points on a tiny engine. They say a smaller, shorter runner helps *spool*;
  they do not say what it costs at rated power, which is where a 22 mm runner on a 2.5 L five fails.

**Measured effects of manifold layout (no diameter sweep).**
* Cast log-style against a tubular manifold, 5.3 L LM7, single Precision 7675, Westech (Holdener, EngineLabs 2019):
  729.8 hp / 649.3 lb-ft against 768.1 hp / 739.4 lb-ft; at matched 11 psi (76 kPa) boost at 6,100 rpm the tubular
  made 47 hp more, with back pressure 14.2 against about 20.3 psi (98 against 140 kPa). The two used different
  wastegates, so most of the torque gap is boost curve, as the author says. **verified**
* 4.8 L LS, twin GT35 61 mm, 12 ft (3.66 m) more pipe before the turbos: 609.1 hp / 565 lb-ft against 613 / 560.4 at
  7 psi (48 kPa); full boost about 500 rpm later; worse at 13 psi; 8 ft (2.44 m) more intake tract changed almost
  nothing (Holdener, EngineLabs). **verified**
* SR20, OEM cast against an equal-length tubular, Turbonetics T28: about +20 hp and +15 lb-ft, better low and mid
  response (DSPORT 2015, no curves in text). **verified, peak only**

**Proposed rule for boosted engines (Quick build and Headers tab).**
1. Runner ID = the exhaust port exit ID if the builder enters it (MacInnes / Allard / Hotside). Show "port-match
   rule, four published sources, no measured sweep".
2. If the port is not known: the existing 88,200 rule evaluated at the **rated-power rpm** (not the torque peak),
   labelled "fallback, derived". Worked: 2.5 L five, 30.5 cu in (500 cc) per cylinder, 6,500 rpm → 2.25 in²
   (1,451 mm²) → 1.69 in (43.0 mm) ID; at 1,700 rpm the same rule gives 0.87 in (22.0 mm), the reported fault.
   Why this is defensible: the 88,200 constant fixes a cycle-mean speed of 88,200 ÷ 2 in/min = 61 ft/s (18.7 m/s) at
   intake density for each cylinder (derived), so it is a gas-speed rule; evaluating it at the torque peak of a
   turbo engine sizes for a flow the engine only reaches at low rpm.
3. Gas-speed check from mass flow (uses the page's Garrett relation, 9.5–10.5 hp per lb/min of air). Worked for 400
   hp, AFR 12, five runners: 40 lb/min air (0.302 kg/s) + fuel = 0.328 kg/s, 0.0655 kg/s per runner. Turbine-inlet
   gas at 20 psi boost × 1.5 (Holdener's gauge ratio) = 44.7 psia (3.08 bar), 900 °C, R = 291 J/kg·K (Kane) → 0.90
   kg/m³ → 0.0726 m³/s per runner. Cycle-mean speed: 22 mm 191 m/s (Mach 0.28); 31.2 mm 95 m/s; 36.3 mm 70 m/s; 43
   mm 50 m/s (Mach 0.07) (derived). The valve is open for roughly a third of the cycle, so speed during the exhaust
   event is about 3 × these: about Mach 0.8–0.85 for 22 mm (derived, approximate). Stainless Headers quotes 70–95 m/s
   (230–312 ft/s) as a target (from an unnamed calculator; maker's claim); it does not say cycle-mean or
   flow-period. Proposed: warn when the flow-period Mach estimate passes 0.6 (proposed threshold, **unsourced** —
   to be set by the wave solver, not by literature), and never go below 0.6 × the port-match bore (derived from Kim
   2023's 0.48–0.74 bracket; one simulated engine).
4. Length: no number from any engineering source. Show Burns' 15–25 in (381–635 mm) as a maker's range and the
   measured remote-turbo result (more pre-turbine length = later boost, same peaks). Equal length: Garrett's
   reason (balanced reversion) with "no measured size of effect found".
5. Volume: show pre-turbine volume ÷ engine displacement. Humphries' 1.4–6 × is for constant-pressure systems; a
   pulse system wants the least volume (Garrett; Kim 2023). For one- and two-cylinder engines the section 4
   Kellermayr note applies.

**Error band to show.** None measured for turbo runner diameter. Display: "port match ±1 tube size; on naturally
aspirated V8s ±1 size moved peak output 1–2 %; no turbo test of diameter found; manifold type and volume matter more
(6.5 % at matched boost; 500 rpm of spool for 12 ft of pipe; up to 21 % mid-range for twin-scroll)".

**How to validate.** Run the wave solver on the reported 2.5 L five at 400 hp with 22, 31, 36 and 43 mm runners and
check where turbine-inlet pressure and pumping loss turn up; repeat the Kim et al. diameter sweep on a 1.0 L triple at
1,500 rpm and check the 0.74 × optimum and the collapse at 0.48 ×.

**What the tool does today.** Quick leaves a boosted build's primary bore as the tab had it and says so in its notes
(web/index.html near line 23697); the Headers tab still applies the torque-peak rule if run directly (not checked
in every path).

### P3.2 Primary-length formulas, stepped primaries, anti-reversion, megaphones (gap 2)

* **Formula against measured optimum:** still none found. SAE 983046 (Blair 1998, "Empiricism and simulation in the
  design of the high performance four-stroke engine") checks empirical valve and duct criteria against simulation
  of a four-cylinder; abstract only, rules not stated there. **not retrieved**
* **Stepped against straight:** none with numbers. Burns' Roman (EngineLabs): common practice is a first section
  near the exhaust valve diameter for at least one foot (305 mm), then steps; merge 7–15° all perform "about the same"
  in Burns' testing (no data shown). Zimmerman (NHRA 2020): on a 20 in (508 mm) tube a three-step split leaves steps
  under 7 in (178 mm). **maker's claims**
* **Anti-reversion:** only the seller's own figures: 50–60 lb-ft on "open engines", about 100 lb-ft on one chassis
  dyno, 15–25 lb-ft at 2,500–4,500 rpm on GM 604 crate engines, up to 7 hp / 9 lb-ft on 2.3 L fours, no baselines
  (Hendren, Crate Insider). **maker's claim, not usable as data**
* **Reverse cone / megaphone / tunable venturi:** Burns B-TEC: "as much as 150 horsepower" for Pro Stock teams as
  conditions change, no baseline or method (Dragzine 2017). **maker's claim**. Balance against megaphone on a Norton
  twin: a 1971 publication quoted on a forum says the balanced system made nearly 6 hp more at 5,500 rpm and the
  megaphone 2–3 hp more at 7,000 rpm (Access Norton, second-hand; **unverified**).
* **180°, 8-into-1, tri-Y:** nothing new beyond docs/research/v8_header_comparisons.md.

### P3.3 Downstream sizing (gap 3)

* **Bends against back pressure and power (measured, one car).** Mitsubishi Lancer Ralliart, seven post-cat systems
  on one dyno, three pulls each: mandrel 144.8 hp, 1.42 psi (9.8 kPa), 101.4 dB; crinkle bends about equal power,
  1.71 psi; crush bends about +1 hp; miter/pie cuts 146.3 hp (back pressure higher than most bends); all-bend pipe
  2.83 psi (19.5 kPa), −0.4 hp; straight pipe after the cat 149 hp, 110.77 dB (The Drive, reporting The Fabrication
  Series). Doubling back pressure here cost 0.3 % (derived). No rpm or pipe diameter given. **verified (article)**
* **Downpipe sizing:** no new measured test beyond Holdener's three post-turbo sizes (section 3).
* **Tailpipe / post-turbine length:** Holdener's remote-turbo test (P3.1): length before the turbine costs response,
  not peak power. No naturally aspirated tailpipe-length test with numbers was found.
* **Gas-speed limits:** Stainless Headers 70–95 m/s (230–312 ft/s), unnamed source, no turbo or tailpipe figure;
  Kane (Race Engine Technology, via Engine Pro) gives sound speed about 661 m/s (2,168 ft/s) at 815 °C, γ ≈ 1.35, R ≈
  291 J/kg·K, and collector area about 3–4 × primary area. **maker's claim / verified (article)**. No OEM or
  peer-reviewed downstream velocity limit found.
* **Turbo outlet silencer ring (diesel truck):** drilling out the ring +7 to +8 rwhp on a 420–428 rwhp baseline
  (EngineLabs). **verified, peak only**

### P3.4 Motorcycles (gap 4)

* **270° parallel twin, slip-on baffle and cat (Yamaha XSR700, rolling road):** stock 70.3 bhp at 8,750 rpm, 49.6
  lb-ft at 6,500; Akrapovič with baffle and cat 69.4 / 48.9; baffle out 72.4 / 49.7; baffle and cat out 73.3 / 50.8;
  baffle in, cat out 71.5 / 49.9 (MSL magazine). The baffle is worth about 4 % at peak and almost nothing in torque
  (derived). No dB figures. **verified**
* **360° parallel twin, 2-1 against 2-2 silencers (2010 Bonneville, Triumph Twin Power dyno):** OEM 60.64 bhp /
  46.84 lb-ft. Same intake stage 1.5: 2-1 69.02 / 54.38 against TORS 2-2 silencers 63.40 / 51.91 (+8.9 % power, +4.8
  % torque, derived) and long free-flow silencers 65.36 / 53.48. Different silencers as well as layout, so this is
  a layout-plus-muffler result. **verified**
* **45° V-twin, 2-1 against duals (Road King, Quaid H-D dyno):** 68 → 75 hp, torque 83 lb-ft both (Hot Bike;
  modified engine, rpm only for the duals). **verified, weak**
* **Link / balance pipes:** no controlled modern test. Norton: second-hand reports of 4–6 hp mid-range for the
  balanced system (above). **unverified**
* **Six-cylinder 6-1:** none found (CBX club forum has opinions only).
* **In-line chambers on a single (Waikato ME thesis 2019, 223 cc Yamaha):** area ratios 8.2 and 11.8, up to about 16
  dB attenuation near 750 Hz; a steep entry cone with a shallower exit attenuated more; dyno power showed no
  meaningful difference between chambers (back pressure not measured). **verified**
* **Blair megaphone/V-twin silencer work:** SAE 942514 (Blair, Cahoon, Yohpe 1994, 1340 cc 45° V-twin): the QUB
  system with silencers gave more power and less noise than open straight pipes; numbers paywalled. **not retrieved**
* **Sound-test reference (off-road):** SAE J1287 20 in (0.5 m) static levels 86–96 dBA on 11 stock dirt bikes
  (Dirt Rider, BlueRibbon Coalition / USFS meters). **verified**

### P3.5 Durability (gap 5)

* **Aluminized steel (Cleveland-Cliffs data sheets):** type 1: effective to 1,250 °F (677 °C), reflects up to 80 %
  of radiant heat below 800 °F (427 °C), coating alloying a concern above 800 °F (DQHT grade to 1,000 °F, 538 °C);
  expansion 12.4 µm/m·°C low-carbon / HSLAS and 12.9 IF steel (20–100 °C); flat bends without cracking on CS Type B.
  Aluminized 409: oxidation to 1,550 °F (843 °C); aluminized 439: 1,700 °F (927 °C); red-rust protection to 800 °F;
  do not weld with carbon-steel or low-chromium filler. **verified (mill)**. Derived: a 1 m (39.4 in) low-carbon run
  heated 500 °C grows about 6.2 mm (0.24 in) at the 20–100 °C coefficient (an underestimate; the coefficient rises
  with temperature).
* **Bend wall thinning:** formula t_out ≈ t × CLR ÷ (CLR + OD/2), t_in ≈ t × CLR ÷ (CLR − OD/2), stretch ≈ OD ÷
  (2 CLR) (Tube Form Solutions). Thinning 33 % at 1 D, 25 % at 1.5 D, 20 % at 2 D, 17 % at 2.5 D, 14 % at 3 D
  (derived); the LANL tube-bend table lists 17 % at 2.5 D, 18 % at 2.25 D, 14 % at 3 D, identical to the formula.
  Measured: Honda RA272 replica primary, 34 mm OD × 2.3 mm STKM, 60 mm radius (1.76 D), hot-bent at about 820 °C:
  31.3 % thinning by hand, 46.6 % by machine (formula 22 %) (Honda R&D 2007). 16 ga (0.065 in, 1.65 mm) on a 1 D
  bend by the formula leaves 0.043 in (1.10 mm) on the outside (derived). **verified / derived**
* **Wall factor charts:** Tingley (Tube & Pipe Journal 2010) defines wall factor = OD ÷ wall and D of bend = CLR ÷
  OD and the four-zone mandrel/wiper chart; stainless and titanium shift one column left (harder). The chart values
  are in a figure not reproduced. Worked: 3 in × 0.065 in tube has wall factor 46; 2 in × 0.065 in, 31. **verified /
  derived**
* **Thermal fatigue:** Honda R&D 2002 (low heat-capacity manifold): 0.4 mm austenitic inner tube, welded at the head
  flange, sliding at the outlet; restrained 0.6 mm ferritic tube buckled after 40 cycles at 1,020 °C gas, austenitic
  did not; thin walls shift damage toward high-temperature high-cycle fatigue. SAE 2007-01-0564: manifold cracks
  usually out-of-phase TMF; austenitic manifolds may fail in-phase (abstract). Ouyoussef et al. 2025 (*Applied
  Sciences*, CC BY): FE of a 1 mm manifold puts peak stress at the collector-branch junction (simulation). No
  wall-thickness-against-life test. **verified (qualitative)**
* **Hanger spacing:** still no number from an opened source (JEGS and NY State spec pages not retrieved). The repo's
  docs/research/hangers_brackets.md remains the reference.

### P3.6 What could not be found or verified (pass 3)

* A measured turbo runner diameter or length sweep (open source); Kesgin 2005 (ScienceDirect refused); the books
  MacInnes, Allard, Humphries, Bell (read only as quoted by AutoSpeed); Watson & Janota (not open).
* Stepped vs straight, anti-reversion, reverse-cone, 180°, 8-into-1, tri-Y tests with numbers (only makers' claims).
* An OEM or peer-reviewed downstream gas-speed limit; a naturally aspirated tailpipe-length test.
* A controlled 2-1 vs 2-2 on a 270° twin with identical silencers; link-pipe test; CBX or other six 6-1 result;
  Honda racing megaphone data; SAE 942514 and 983046 numbers.
* Hanger spacing numbers; a wall-thickness fatigue-life study; the Tingley chart values.
* Not retrieved: dsmtuners runner-size test, speed-talk and miataturbo threads, JEGS hanger article (site errors);
  NY State exhaust piping spec (binary); Garrett turbo-systems optimisation page had no numbers.

### P3 sources opened

* AutoSpeed, "Turbo Manifold Design" (quotes MacInnes 1978, Allard 1982, Humphries 1992, Bell 1997). https://autospeed.com.au/cms/a_113033/article
* Garrett Motion, *Turbo Tech 102 Advanced*; *Turbo Tech 103*; "Turbo system optimization". https://www.garrettmotion.com/wp-content/uploads/2019/10/GAM_Turbo-Systems-102_Advanced.pdf ; https://www.garrettmotion.com/wp-content/uploads/2018/06/Turbo-Tech-103.pdf ; https://www.garrettmotion.com/racing-and-performance/choosing-a-turbocharger/turbo-system-optimization/
* H. Kim, M. S. Chiong, S. Rajoo, "Effect of turbine upstream geometry on pulsating flow and turbocharged SI-engine performance", *Int. J. Automotive Technology* 24, 2023 (self-archived). https://osuva.uwasa.fi/server/api/core/bitstreams/f4ee1e3e-eb01-489c-ae58-22660917f6ee/content ; abstract https://link.springer.com/article/10.1007/s12239-023-0044-3
* F. Liu et al., "Performance analysis and optimization design of exhaust system for turbocharging diesel engines", IJAT 22, 2021 (abstract). https://link.springer.com/article/10.1007/s12239-021-0067-6
* R. Pearson et al., ICES2006-1444 (no turbo content). https://core.ac.uk/download/357383576.pdf
* R. Holdener, "Turbo Manifold Dyno Test — Cast Manifolds Vs. Tubular Race Headers", EngineLabs 2019. https://www.enginelabs.com/engine-tech/turbo-manifold-dyno-test-cast-manifolds-vs-tubular-race-headers/
* R. Holdener, remote-mounted turbo test, EngineLabs. https://www.enginelabs.com/news/video-remote-mounted-turbos-tested-what-are-you-really-giving-up/ ; https://www.enginelabs.com/?p=266135
* M. Ferrara, "Exhaust 101: Moving up by moving out", DSPORT 105, 2015. https://dsportmag.com/?p=7507
* Burns Stainless, turbo headers (section 4 source re-read). https://burnsstainless.com/blogs/articles-1/everything-you-need-to-know-about-turbo-headers
* Hotside, "The turbo exhaust manifold". https://hotside.com.au/the-turbo-exhaust-manifold/
* HP Academy forum thread (no rule). https://www.hpacademy.com/forum/efi-tuning/show/calculating-turbo-header-manifold-dimensions-for-best-performance/
* BorgWarner MatchBot page (no manifold data). https://www.borgwarner.com/go/0O6AWJ
* Stainless Headers, "Exhaust gas velocity". https://www.stainlessheaders.com/p-35897-exhaust-gas-velocity.html
* J. Kane, "The Sound and the Fury", Race Engine Technology 036 (Engine Pro copy). https://www.idc-online.com/technical_references/pdfs/mechanical_engineering/Exhaust%20System%20Technology.pdf
* G. P. Blair, SAE 983046 (abstract). https://saemobilus.sae.org/content/983046 ; Blair, Cahoon, Yohpe, SAE 942514 (abstract). https://saemobilus.sae.org/content/942514
* EngineLabs, "Performance exhaust system design and theory". https://www.enginelabs.com/?p=172189 ; Coyote header article https://www.enginelabs.com/?p=179708
* NHRA, "Piping power: how to choose the best headers", 2020. https://www.nhra.com/news/2020/piping-power-how-choose-best-headers-your-combination
* S. Hendren, "Using antireversion to create free power", Crate Insider. https://crateinsider.com/blog/using-antireversion-to-create-free-power/
* S. Edelstein, "Exhaust shape matters…", The Drive. https://www.thedrive.com/news/exhaust-shape-matters-and-this-dyno-test-shows-why-with-visual-proof.md
* A. Wolf, "PRI 2017: Burns Stainless tunable collector systems", Dragzine. https://www.dragzine.com/features/pri-2017-burns-stainless-tunable-collector-systems/ ; EngineLabs B-TEC https://www.enginelabs.com/?p=206619
* Hot Bike, "Rinehart's 2-into-1 exhaust". https://hotbike.com/?p=953 ; Jalopnik 2026 (no data) https://jalopnik.com/2093150/swapping-haley-davidson-exhaust-2-into-1-performance/
* Access Norton, "Balance pipe and Dyno Hill". https://www.accessnorton.com/NortonCommando/balance-pipe-and-dyno-hill.29823/page-2
* Triumph Twin Power, Bonneville airbox and exhaust tuning. https://www.triumphtwinpower.com/triumph-bonneville-thruxton-airbox-exhaust-tuning.php
* Motorcycle.com, "Does a dented exhaust pipe restrict power?" (Tuono V4: 151.6 / 151.5 hp). https://www.motorcycle.com/features/does-a-dented-exhaust-pipe-restrict-power.html
* MSL magazine, Yamaha XSR700 test fleet part 4. https://www.mslmagazine.co.uk/?p=1529
* Dirt Rider, off-road exhaust noise test. https://dirtrider.com/features/141_0305_exhaust_noise_test
* EngineLabs, turbo silencer removal test. https://www.enginelabs.com/?p=297374
* CBX club forum (opinions only). https://www.cbxclub.com/forum/viewtopic.php?p=16797
* J. van Harselaar, exhaust chamber resonance for FSAE singles, Waikato ME thesis 2019. https://researchcommons.waikato.ac.nz/server/api/core/bitstreams/ecc4bdaa-b8dd-4032-a639-a09dc34daa7c/content
* Cleveland-Cliffs, Aluminized Type 1 product data (2025); Aluminized 409/439 product data (2021). https://www.clevelandcliffs.com/_assets/_eb15314af477616a40b17eafbaeabe27/clevelandcliffs/db/1190/10427/file/CLF_ProductData_AluminizedType1_032025.pdf ; https://d1io3yog0oux5.cloudfront.net/_464c1f648dd1e0c96c45d68cdce1cf31/clevelandcliffs/db/1190/10526/file/CLF_ProductData_Aluminized409439_052021.pdf
* Tube Form Solutions, "Tube bending formulas". https://www.tubeformsolutions.com/blog/tube-form-solutions-10/tube-bending-formulas-guide-and-the-section-modulus-calculator-together-at-last-392
* W. Q. Tingley III, "Selecting the right mandrel and wiper", Tube & Pipe Journal 2010. https://www.thefabricator.com/tubepipejournal/article/tubepipefabrication/selecting-the-right-mandrel-and-wiper
* LANL, VAR-10667 (tube-bend wall-thinning table). https://engstandards.lanl.gov/esm/mechanical/VAR-10667.pdf
* K. Ueda, R. Takahashi, O. Konno, "Creation of RA272 exhaust pipe", Honda R&D Technical Review 19(2), 2007. https://global.honda/en/technical-review/PDF/019-2/19-2_12e.pdf ; abstract https://global.honda/en/technical-review/papers/10002717/
* K. Ishii, T. Munemura, N. Yoshida, "Development of a low heat-capacity exhaust manifold for SULEV", Honda R&D Technical Review 14(2), 2002. https://global.honda/en/technical-review/PDF/014-2/014-2_69e.pdf
* K. Nishimori et al., Honda F1 induction and exhaust, 2009 (abstract, no numbers). https://global.honda/en/technical-review/papers/10003651/
* G. Chinouilh, P. O. Santacreu, J. M. Herbelin, SAE 2007-01-0564 (abstract). https://saemobilus.sae.org/papers/thermal-fatigue-design-stainless-steel-exhaust-manifolds-2007-01-0564
* N. Ouyoussef et al., *Applied Sciences* 15(19):10410, 2025 (CC BY). https://mdpi.com/2076-3417/15/19/10410
* D. Jamshidi et al., preprint 2025 (CFD only, no usable data). https://www.preprints.org/frontend/manuscript/bfa2e7fe3dcc28d17639f8f9213bfe6d/download_pub
* Not retrieved: Kesgin 2005 (ScienceDirect error), dsmtuners, speed-talk, miataturbo, JEGS hanger article, NY State spec (binary).

Sources opened in pass 3 with content read: 46 (exhaust) plus 13 for the intake follow-up; 7 not retrieved.
