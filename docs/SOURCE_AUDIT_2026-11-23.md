# Source audit of the page's own cited claims, 2026-11-23

Scope: `web/index.html` on `windows-app` at de01768. I audited the "Method and sources" list (`#o-list`, the
notes behind every tab), the source captions that the tabs generate, and the code constants that carry a
source comment. Another agent is editing the page now, so each claim is identified by a short quoted phrase
and its section, not by line number. The full table is `validation/source-audit/claims.csv` (104 rows).

## Summary for the shop

**What was checked.** 104 claims. I opened 47 source pages: every Stainless Headers rule page, Jennings's
1964 Cycle World article, Garrett's Turbo Tech 103, the charge-air and system-optimisation pages, the E85
and VNT pages, ATP, GNTType/K&N, Holley, COBB, Motor1, Turbosmart, Racing Beat, the hanger study, the
flex-pipe paper, the Borla and Spintech patents, SAE 940614, Samuels (arXiv), Saadabadi, Simonetti, Pai,
the Honda R&D review, MotoIQ, EngineLabs (ProCharger), Hybrid Racing, the Cleveland-Cliffs 304 sheet, three
Wikipedia pages and CA Vehicle Code 27151. I also recomputed 17 worked numbers on the page and ran a script
over all 144 inch/mm and °C/°F pairs written into the static text.

**Result by class.**

| Class | Meaning | Count |
|---|---|---|
| A, new | wrong, or contradicted by its own source, and changes a number you see | **0 new** (the 10 A/B items today's briefs already found are listed once below) |
| B | right number, but a missing condition or confidence label, or a dead/misattributed link with a live replacement | **12** |
| C | the page's own rule or default with no source; needs a source or a clear "this page's assumption" label | **20** (17 unsourced, 3 cited but not retrievable) |
| D | fine | **55**: 34 checked against the source, 17 checked by arithmetic, 4 book or standard values |
| not checked | link not retrievable or no open copy, nothing found against it | **7** |
| already found | found by today's other briefs, pointer only | **10** |

**The plain-language verdict.** The rules the page leans on hardest hold up against their sources. These
are the header length, size, collector, Tri-Y and step rules, Garrett's turbo arithmetic, the K&N filter
rules, Holley's crossover rules, the patents' numbers, and the drivetrain, wastegate and charge-pipe
figures. All 144 unit conversions in the text are right. What needs work is how sure the page sounds. Some
claims say "tested" or "measured" when the source is a simulation. Some angles are called "included" when
the source does not say. A few defaults that set every torque or length figure have no source and no label.

**Top 15 fixes, ranked by effect on results** (before → after, source):

| # | Where | Before | After | Source / why | Class |
|---|---|---|---|---|---|
| 1 | Headers notes: Megaphone; video notes; Boom tubes flare | "Gordon Jennings found an 8° divergence most efficient" … "Jennings’s 8° included angle used here" | "Jennings (1964) gives 8° of divergence without saying whether that is included or half angle; this page reads it as included." Flag that the 14° warning and the boom-tube 8°→30° recovery blend rest on that reading. | Cycle World, Nov 1964: "an 8-degree angle of divergence is most efficient". If 8° is a half angle, the right cone is twice as steep and the megaphone half as long. | B |
| 2 | Hangers tab text and notes | "An isolator study tested 30 to 300 N/mm per hanger … the typical values here sit in that range" | "A finite-element study varied isolator stiffness over 30, 50, 100, 150, 200 and 300 N/mm (no physical test). The soft, firm and poly values and every damping ratio are this page's assumptions." | Atlantis Press 15264: FE model only, no numeric damping, no vehicle named. | B |
| 3 | Quick notes: "Car primaries are capped at 42 in" (code `LMAX=42*MM`) | cap credited to EngineLabs ?p=201029 | Re-find the article or cite another measured length test; until then say "42 in is this page's cap". | The EngineLabs page could not be retrieved (two searches did not surface it). | C |
| 4 | 4-Stroke notes, Wave simulation | "a Wiebe burn (18° before top center, 55° long, air-fuel 12.8)" | Label all three as assumptions on the result card, and add a source for typical full-throttle burn angles. | No source. These set every simulated torque figure. | C |
| 5 | 4-Stroke notes, Wave simulation | "0.7 times the smaller of the curtain … and 0.85 of the seat area" | Label it "this page's valve-flow law" and point to the LS3 check (exhaust flows up to 30% more than the law). | No source. It is used for every head without a flow curve. | C |
| 6 | Quick (code `tuneRpm`, `QUICK_EVO=60`) | "without a torque figure it uses 70% of peak power RPM"; EVO 60° "a typical street cam" | Show both on the Quick result as assumptions. Use the cam library's EVO when the preset has a cam. | No source for either. They set the Quick primary length and size. | C |
| 7 | 4-Stroke notes, K-series cam phasing | "the K24A2’s phaser moves 25° and the K20A2’s and K20Z3’s 50°" | Add whether these are crank or cam degrees, with the source. The tool applies them as crank degrees. | Honda R&D Tech. Review 20-1: "The VTC was widened from the previous 25° to 50°", unit not stated. | B |
| 8 | Fabrication code `ALPHA.ss304` comment | "Hotter walls grow a few percent more than these room-range values" | "17.8 µm/m·°C is the 0–315 °C mean (9.9 µin/in·°F); 0–538 °C is 18.4 and 0–649 °C is 18.7." Use the value that matches the wall temperature: about 3–5% more growth on a hot header. | Cleveland-Cliffs 304/304L data sheet (its SI column misprints 17.3 for 9.9 × 1.8 = 17.8). | B |
| 9 | Mufflers notes, Resonators | "Stainless Headers measured a branch at about 90 to 110 °F at cruise, so side branches are tuned at the resonator temperature" | Say the reading comes with no RPM, car or ambient. Show it beside the page's own J-pipe check (branch near 150 °C at 2,000 RPM) and give both start lengths. | SH p-35891: "around 90 to 110°F during cruise", no conditions. | B |
| 10 | Quick notes, drone lengths | "drone lengths are the quarter-wave lengths of the drone check with 650 °F gas" | Label it as an assumption and let the user enter a measured temperature. | No source. The page's own branch evidence runs from 90 °F to about 300 °F. | C |
| 11 | Sound notes, Sporty exhaust sound | "The study used 52 jurors on 30 economy cars at full throttle with orders raised by 8 dB" | Check this against the full text. Until then write "one economy car's exhaust with its orders varied" and mark the weights unverified. | DOAJ abstract of Yang et al. 2024 describes **one** economical 4-cylinder vehicle and gives no juror count, no 8 dB and no coefficients. The DOI full text was not retrievable here. | B |
| 12 | Headers notes, Collector | "Burns Stainless typically uses a 15° merge and gives about 7° to 17 or 18° as the useful range" (link …/blogs/articles-1/vince-in-shorts-collectors-part-one) | Cite Burns "Collectors: an introduction (Vince in Shorts 4)" for 15°. Mark "7° to 17–18°" as "from Burns's video, not in its text", or drop it. | The cited URL could not be retrieved; its /blogs/videos/ twin has no numbers; the intro article says "standardized on a 15 degree merge angle". | B |
| 13 | 4-Stroke caption and notes, throttle body | "a stock GM 87 mm throttle body flowed 916 cfm at 20 in of water … 0.83" | Name the source of 916 cfm. | The arithmetic holds (ideal 87 mm at 20 inH₂O ≈ 1,139 cfm incompressible, about 1,110 compressible, so 0.80–0.83). The measured figure has no source, and it sets the default plenum loss. | B |
| 14 | Intake notes, Exhaust after the turbine | "COBB Tuning’s 2.5 in for 300 to 350 hp and 3 in for 500 to 600 hp … taken as tube OD" | "COBB does not say OD or ID; taken here as OD (the smaller bore)." | COBB page: sizes only, OD/ID not stated, and it assumes "the rest of the exhaust is well designed". | B |
| 15 | Mufflers notes, Resonators | "from Southampton, APAC 2018 (after Möser and Selamet)" | "Langfeldt, Hoppen and Gleine, Applied Acoustics 145 (2019) 314–319 (accepted manuscript on Southampton ePrints)". Confirm the 0.6133 end correction from the PDF, or cite Levine and Schwinger directly. | The ePrints record names those authors and journal. The PDF itself could not be retrieved. | B |

Smaller B fixes are in the table: H02 (the primary-size note says Stainless Headers does not state ID or
OD, but it now does, and the code already follows it), S03 (MotoIQ speeds belong to the GTX3071R and the
large GTX4294R, so "mid-size" is wrong) and M03 (add Kostun and Lin, 1994). I16 is an unsourced
"475 whp at 18 psi" anecdote used as evidence in the knock note.

**Already found today, not re-reported** (rows marked "already found" in the CSV):

* Bellmouth discharge coefficients "from memory" (0.78/0.90/0.96 → 0.567/0.719/0.743): docs/RESEARCH_INTAKE_2026-11-23.md #1. Note that the o-list sentence "the discharge coefficients offered beside them are from memory of the paper and marked to verify" in *Making the intake by 3D printing* also has to go. The o-list *Intake* note already uses the right values, so the page contradicts itself until both go.
* Inconel 625 expansion 9.9 µm/m·°C: docs/RESEARCH_DURABILITY_2026-11-23.md #3.
* Firing orders (5.0 HO roller presets; the CBX inline-six grouping): docs/RESEARCH_PRESETS_2026-11-23.md #1, docs/RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md #2. Wikipedia's *Firing order* page, one of the page's cited sources, gives no GM or Ford V8 orders at all.
* Fuel-line clearance 5 in against GM's 12 in: docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md #8.
* Material temperature limits (`TMAX`, Potente): docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md #3, DURABILITY #5.
* Stationary noise test (J1169 → J1492; full throttle against idle to ¾ redline) and "±2 dB": docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md #1, #3, F3.1. CA VC 27151 itself names only "the most current SAE International standard".
* Turbo back pressure "2 to 2.5 × boost": docs/RESEARCH_GASPATH_PARTS_2026-11-23.md #1, EXHAUST_DESIGN #5.
* "A turbo mutes about 15 dB(A)" (the figure is intake noise): GASPATH #2.
* Cat open-area formula reads 2–3% high: GASPATH #4.
* Kirby perforate hole size: docs/RESEARCH_MUFFLERS_2026-11-23.md correction.
* Also in INTAKE (not rows here): Engelman ±10% → ±15%, Garrett's 130 ft/min is a media-area rule, and the 7°-per-side cone rule only holds for contractions.

## How the audit was done

1. I extracted the o-list notes and every `target="_blank"` link (242 link instances, 99 in static HTML)
   with the nearest heading or id. The page holds about 1,880 distinct URLs. Most are preset and catalogue
   sources: 348 Wikipedia (mostly engine pages), 197 motorcycle.com, 154 JMD Tubes, 41 YouTube and many
   vendor pages. Those were **not** audited here; preset data has its own brief.
2. I grepped the code for "from memory", "to be verified", "placeholder", "TODO", "unsourced",
   "rule of thumb", "assumed", "typical", "calculator’s assumption/default/threshold" and "stand-in".
   Labelled assumptions were kept as C, with a note when the label is already adequate. Unlabelled ones
   that drive results lead the C list.
3. For every source opened I checked four things: (a) whether it loads, (b) whether it says the same
   number, units and direction, (c) the conditions it attaches, and (d) the confidence it supports. Then I
   recomputed (e) the conversions. Sites outside the session's allowlist were reached through a search hit
   of the same document from the same publisher. Where no search surfaced the page, it is recorded as "not
   retrieved". No mirrors were used.

## Findings by tab

### Sound
* **S01 Yang et al. 2024 (B).** See fix 11. The page turns the paper's weights into the "sporty lean". The
  abstract supports the direction: less order 2, more orders 4 and 6. It does not support the sample
  description, and the coefficients could not be checked.
* **S02 Pai et al. ICSV22 (D).** The turbo noise bands match the paper.
* **S03 MotoIQ (B).** The 150,000 rpm figure is for the GTX3071R; the 118,000 rpm line is for the GTX4294R.
* **S04, S05.** Already found.
* **Not audited here:** the Sound tab's idle and engine-noise internals, which are labelled ASSUMED in the
  code (residual 0.08, misfire share 0.10, 2.5% rail ripple, V_m = 1.45 × displacement, 0.95 atm at the
  top, 1.5 mm shell wall with loss factor 0.03). They are labelled; sources belong to the engine-noise brief.

### Headers and 4-Stroke
* **H01 primary length (D).** Stainless Headers prints both 850·(360−EVO)/RPM − 3 and 850·(180+EVO)/RPM − 3
  and says they "describe the same idea". That is true only at EVO = 90°. Its two worked examples use
  360−EVO: 53.26 in at EVO 82°/4,200 RPM, and 38.08 in at EVO 70°/6,000 RPM. The page's 180+EVO form gives
  50.0 in and 34.4 in for the same cases (derived): 6–11% shorter. The page already says it uses the
  180+EVO form. Showing SH's number beside it would make the spread visible.
* **H02 primary size (B, text only).** SH now says outright that its formula gives the inside diameter and
  that the outside diameter is ID + 2 × wall. `calcPrimarySize` already does exactly that. Only the note's
  sentence "The page lists tube sizes without saying ID or OD … treated as outside diameters" is stale.
* **H03–H06 (D).** Collector 1.75–2.00 × primary (shortcut 1.90) and 0.5 × length. Tri-Y 13–16 in (14.5
  starter), second merge at about half the tuned length, measured from the exhaust valve. Steps of 1/8 in at
  50/50 or 50/25/25. PRI: smooth transitions only for walls of 0.035 in or less.
* **H07 Burns (B)** and **H08 Jennings (B):** fixes 12 and 1.
* **H11, H12 (D).** Wikipedia's Tri-Y pairings and Motorstate's 180° pulse match.
* **H14–H19 (C).** The Quick defaults: the 42 in cap, 0.7 × RPM, EVO 60°, the MEP for estimated power, the
  0.8 area ratio and the 14° threshold. The last three are already labelled.
* **H20–H29 (D).** Worked numbers recomputed, all right. The flanged hole correction is 0.85 d; LFA orders
  give 500 Hz and 228 Hz; the J-pipe branch is near 147 °C; the megaphone included angle is 6.13°; the
  critical pressure ratio at γ = 1.35 is 1.863; sound speed at 850 °C is 655 m/s; Cone growth is +206% and
  +220%; the K20 primary area is 2.075 in², giving 1.625 in ID.
* **F01, F02, F04, F05 (C).** The valve law, the Wiebe defaults and rod = 1.7 × stroke have no source. The
  validation placeholders are already labelled. **F03** Heywood's friction correlation and **I03** J1349
  are book or standard values, not checkable here.
* **I17 VTC (B)** and **I18 K24 rod (D, 152.019 mm "stock K24 length")**.

### Crossover
* **X01 Holley (D).** It gives a 2.0 in crossover on 2.25–2.50 in pipes and 2.25 in on 3.0 in, so the page's
  0.8 sits inside 0.75–0.89. It places the crossover within 8–18 in of the collector ends. H is deeper, X
  higher.
* **X02 (C, unverified forum)** and **X03 (C, labelled defaults).**

### Mufflers
* **M01 Spintech patent (D).** 13–20 / 2–7 / 8–15 dBA at 70–100 / ~200 / ~175 CFM, 2.5 in, 5 inH₂O. The
  Butler filing date is 13 May 1997.
* **M02 Borla patent (D).** 3–5 non-perforated tubes, 1–1.5 in diameter, about 1–8 in long, no formula.
* **M03 SAE 940614 (D).** "Maximum attenuation … at or near the anti-nodal points".
* **M04 (B), M05 (B):** fixes 15 and 9.
* **M06 Saadabadi (D).** 0.1627 kg/s at 9,000 rpm is in the paper. The page's "about five times" is right by
  arithmetic: 373.2 cc × 9,000/120 × 1.2 kg/m³ = 0.034 kg/s of air, 0.036 with fuel, so 4.5×. The paper's
  rule is "12 and 25 times the engine cylinder volume".
* **M07 Yasuda, M08 Antebas.** Paywalled, not opened. The Antebas fit gives 4,823 Pa·s/m² at 100 kg/m³,
  which agrees with the Mufflers brief's measured 4,896 for texturized roving.
* **M09, M11 (D).** **M12 (C)** muffler loudness order from retail blogs.

### Cats
* **C01 Samuels et al. (D).** "The developing flow correlation by Shah & London agrees well with the
  simulation results" (axial entry, no error figure).
* **C02.** The Davis back-pressure test has no URL. Add the article's bibliographic data.
* **C04, C05.** Not retrieved.

### Intake, turbo and supercharger
* **D across the board:** **I01** K&N (20,839; 3,456; × 6 × π), **I02** Racing Beat ("almost one
  percent" per 10°, °F implied), **I08** Garrett 200–300 ft/s, **I09** Garrett 45° and "up to 50%",
  **I10** Turbosmart 100 mm, **I11** Garrett TT103 (639.6, BSFC 0.50–0.60, VE 95–99 / 88–95%, 44 lb/min,
  41.1 and 21.6 psia; the examples assume 2 psi plumbing and 1 psi inlet loss), **I12** ATP 545 °R /
  13.95 psia, **I13** Garrett VNT 950 °C, **I14** Motor1 10–15 / 15–20 / 20–25%, **I15** Garrett Miata
  16 psi on 93 against 30 psi on E85 and "105 octane", **I19** ProCharger F-4X 72,000 rpm with a 4.77
  step-up.
* **I04.** Already found. **I05** Crane TP-410 is a book value, confirmed as the table python-fluids
  interpolates. **I06 (B)** fix 13. **I07 (C)** the HP Academy ITB rule has no link. **I16 (C)** the K24
  anecdote.

### Turbo manifold and exhaust after the turbine
* **T01.** Already found. **T02 (B)** fix 14.

### Fabrication, hangers, flex pipes, boom tubes
* **G01 (B)** fix 2. The conversion is right: 30 N/mm = 171 lb/in, 300 N/mm = 1,713 lb/in.
* **G02 flex Strouhal (D).** 0.25–0.38 on **cavity width** W (2.3 mm in the test), locking onto pipe modes.
  The page says "groove width"; adding "the cavity between ridges" would make it match exactly.
* **G03 (D)** 304 E = 193 GPa, ρ = 8,030 kg/m³. **G04 (B)** fix 8. **G05–G07** already found.
* **G08 Liu et al.** Not retrieved; its K→°C conversions are right. **G09 Simonetti (D):** pulsating flow
  always beats steady, peaking at the acoustic resonances. The cited HTML URL was not tested; the PDF is at
  jffhmt.avestia.com/2018/PDF/004.pdf.
* **B01 (D, derived).** Lighthill at fixed volume flow scales as U⁷, which gives 70 log, as the page says.
  **B02 (C)** depends on fix 1. **B03 (D, book)** 0.045 mm roughness.

### Two-Stroke
* **H09 (D).** Jennings used 1,700 ft/s in the cones, about 3,500 ft/s for the first foot out of the port,
  and tuned halfway down the convergent cone. His divergent cone ends at 6 × inlet area.
* **H10 (D, encyclopedia confidence).** Wikipedia's stinger and cone figures match the page.
* **F07 (C, labelled).** The OpenWAM two-stroke defaults.
* **Not audited:** Blair's constants (book), the 2 Stroke Wizard comparisons (software runs, not sources)
  and the Ismail et al. paper.

### Options, street use, whole page
* **U01 (D)** VC 27151 text. **U03 (D)** all 144 static unit pairs. **U04–U06 (D)** fuel and Bell
  arithmetic. The only miss is E85 at 12,580 BTU/lb: 29.3 MJ/kg converts to 12,597 BTU/lb, 0.1% off.

## What could not be checked, and what was not audited

**Cited but not retrieved this pass** (not on the session allowlist and no search surfaced the same
document): ~~EngineLabs ?p=201029 (the 42 in cap)~~ (closed pass 2); the Burns article URL as cited; Parker (Imperial)
wave-intensity notes; ~~Hondata VTC help~~ (closed pass 2); Lighthill and Darcy-formula Wikipedia pages; HP Academy
high-flow cats; Stinson 1991; the Yang 2024 full text; the Southampton PDF; Liu, Hao and Liu 2012; Yasuda
2013; Antebas 2013; Elsayed 2017; Xie 2015; Bönnen 2016 (Springer); SAE 2003-01-2277, 2007-01-2205 and
2011-24-0219; the LS1Tech X-pipe thread; CJ Pony; The Drive; Pypes; Vargas; Firgelli; Autoblog (Eaton);
Turbomachinery Magazine; Harvey Mudd beam notes; Eng-Tips ring modes; NASA SP-288; SOFiSTiK; Elgin 1010;
Combined Metals 409; Aerospace Metals Ti-2; Swartz Garage; Toyota Times; Spintech's case chart;
nsxprime FAQ and bellmouth thread; Kirkpatrick (Colorado State); Notre Dame notes; the MS33660, SAE
J1231, Samco, GFB, Haltech, HPS, FrozenBoost and CompressorTech² coupler and fitting sources.

**Books and standards (not checkable here):** Heywood, Blair (two- and four-stroke), Munjal, Davies, Rienstra
and Hirschberg, Morse and Ingard, Bell, MacInnes, Smith and Wenner, Vizard, Norbye, Morris, Engelman (ASME
73-WA/DGP-2), Crane TP-410, Idelchik, SAE J1349, ISO 5167-4.

**Not audited at all, for the next pass:**
1. The ~1,800 preset and catalogue URLs (engine and vehicle specs, JMD, Stainless Bros, Ticon, Cone, SPD,
   RaceMufflers, Ultimate Headers, throttle bodies, MAF sensors and bungs, intercoolers). Preset data is
   covered in part by docs/RESEARCH_PRESETS_2026-11-23.md.
2. The 41 YouTube shop videos (the rules forbid fetching video). Only the arithmetic the page draws from
   them was checked.
3. (partly closed pass 2: P01–P09) The 3D-printing material rows (Bambu, Polymaker, HP, EOS, CRP datasheets; Sculpteo pull-out; JLC3DP
   and 3D People prices).
4. (partly closed pass 2: Q01–Q04) The MAF placement rules (GM crate-engine sheets, Ford control packs, AEM, Spectre, Flowmaster) and the
   boost coupler pressure ratings.
5. (partly closed pass 2: K01–K04) `CAM_SRC`, `K_MANI_SRC` and `MT_SRC` (mount, bolt and vibration-profile sources) in the code.
6. (idle internals partly closed pass 2: N01–N03) The Sound tab's engine-noise and idle internals, and the knock-model octane figures (Sunoco E85-R,
   ORNL, NREL). Douaud–Eyzat's constants match the published correlation as commonly restated, but that
   was not opened.

## Sources opened (47)

Stainless Headers p-35885, 35887, 35888, 35889, 35890, 35891, 35903, 35904 (stainlessheaders.com). Jennings,
"Tuned exhaust for the two-stroke", Cycle World, Nov 1964 (issues.cycleworld.com). Wikipedia: Expansion
chamber, Tuned exhaust, Transmission loss (duct acoustics), Firing order. Burns Stainless, "Vince in shorts
collectors part one" (blogs/videos) and "Collectors: an introduction (Vince in Shorts 4)". Holley, "X-pipe
vs H-pipe". Garrett: Turbo Tech 103 PDF; How to size charge air tubing; Turbo system optimization; VNT
turbocharger for gasoline Miller engines; Pump gas vs E85 (Sammit Miata). COBB, "Different types of
downpipes explained". Motor1, "What is drivetrain loss". ATP Turbo, general definitions. GNTType, "Air
filter flow calculations". Turbosmart GenV wastegate instructions. Racing Beat / SCC, "Great Miata intake
shootout". Atlantis Press article 15264 (exhaust hanger FE study). Energies 2018 11 1954 (corrugated pipe
whistling). Langfeldt, Hoppen, Gleine, ePrints Soton 455667 (record). Saadabadi et al., Metrology 2023
3(3) 15. US 5,824,972 (Butler) and US 10,808,584 B2 (Borla), Google Patents. Samuels et al., arXiv
2502.07678v1. Cleveland-Cliffs 304/304L product data. python-fluids fittings docs. Kostun and Lin, SAE
940614 (abstract). PRI Tech, "Stepped pipes vs straight pipes" (2023). MotoIQ, Garrett GTX p.3. Pai et al.,
ICSV22 (core.ac.uk 288375143). California Vehicle Code 27151 (Justia). Motorstate, exhaust headers.
EngineLabs ?p=267310 (ProCharger F-4X). Simonetti et al., JFFHMT 2018 (PDF). Honda R&D Technical Review
20-1 (2008 K24A). Hybrid Racing, SpeedFactory K24 rods. DOAJ record for Yang et al. 2024.

## Follow-up 2026-11-23 pass 2

Branch `agent90/p19`. Scope: the class-C defaults that drive results, and the sections pass 1 did not audit (3D-printing
materials, MAF placement and couplers, `CAM_SRC` / `K_MANI_SRC` / `MT_SRC`, the Sound tab's idle internals, the links pass 1
could not fetch). The page was not edited. New rows are in `validation/source-audit/claims.csv` with ids ending `.p2` (old
row id kept in front) or new prefixes `P` (printing), `Q` (MAF and couplers), `K` (source tables), `N` (Sound internals).
New data files: `pass2_torque_ratio.csv`, `pass2_bmep.csv` (both written by `pass2_stats.py` from the verified presets) and
`pass2_evo_by_class.csv` (cam cards, typed with their sources). 31 web searches, 58 pages opened.

### Summary for the shop (pass 2)

**What changed in the picture.** Most of the unsourced numbers that set torque and length now have a published range, and
the page's values sit inside it. Three things are worth fixing because they move a number you see:

1. **The header-length rule is fed two kinds of cam timing.** The rule (850 × (180 + EVO) ÷ RPM − 3) says only "from the
   cam card". The 4-Stroke cam library fills EVO at 0.050 in lift (LS3: 38°), but a cam's seat-to-seat opening is about
   25–28° earlier (LS3: 66° at 0.004 in, GM's own figures). Stainless Headers' worked examples use 70° and 82°, which no
   stock or street cam opened here reaches at 0.050 in. So a library cam gives primaries about 12% shorter than a
   seat-timing reading of the same cam. Pick one basis, label it, and convert.
2. **"60° BBDC, a typical street cam" matches no class.** Published cams at 0.050 in: stock 38–57°, street 52–53°, drag
   race 58–62°. Seat to seat: stock 54–66°, street and race both 76–80°. 60° is a race cam at 0.050 in, or between stock
   and street on seat timing. On seat timing, 66° (the LS3's GM figure) is a sourced "stock" default.
3. **The estimated-power and torque-peak defaults read low against the repo's own 133 verified engines.** Torque peak ÷
   power peak RPM for naturally aspirated cars: median 0.77 (n = 34, middle 80% 0.61–0.87), bikes 0.81 (n = 11). The
   page's 0.70 makes "low-end" primaries about 9% longer than the typical engine needs. Mean effective pressure at peak
   power: NA cars median 11.6 bar (n = 26, 10.2–12.8) against the page's 10.5; boosted cars 18.6 bar (n = 15,
   15.9–22.6) against 10.5 × 1.6 = 16.8. Bikes 12.5 bar against 13 is fine. Quick under-estimates NA power about 10%.

Also settled: **Jennings's 8° is the included angle.** His own 1964 example (1.75 in to 14.4 in² over 18 in) works out to
4.0° per side. The 14° warning and the boom-tube blend stand as written. **The 42 in cap has its source back.** The
EngineLabs page loads. It is a Vizard book excerpt and says lengths "between 24 and 42 inches have only a minor effect",
with no numbers. **The K-series VTC degrees are crank degrees.** Hondata's help says so, which is how the page applies them.

**Ranked changes (pass 2).** Tags: rule change / new check / new data / label / needs an owner measurement.
Effort: S = small, M = medium, L = large.

| # | Change | Tag | Benefit | Effort |
|---|---|---|---|---|
| 1 | Header length: say which EVO basis the rule takes (proposed: seat to seat). Convert a 0.050 in card by the cam's own seat−0.050 difference when both are given, else +27° (labelled). Show both lengths. | rule change | primaries from library cams no longer about 12% short | M |
| 2 | Cam pick-list from `pass2_evo_by_class.csv`. Seat to seat: stock 66°, street 78°, race 78°. At 0.050 in: stock 40°, street 52°, race 60°. Quick default: 66° seat, labelled "GM LS3 stock cam". | new data | unblocks the usability round's pick-list | S |
| 3 | `tuneRpm` without a torque figure: 0.77 × power RPM for NA cars, 0.81 for bikes, 0.73 for rotaries (n = 3). For boosted, use the plateau's start if known, else say "no default". Label with n and range. | new data | low-end tuning RPM about 10% closer to real engines | S |
| 4 | `BMEP_EST`: car 11.6 bar, boosted car 18.6 bar (not × 1.6), bike 12.5. Label "median of 26 / 15 / 11 verified engines", with the range. | new data | estimated power within about ±10% for half the engines | S |
| 5 | Valve-flow law: keep intake (0.7 × curtain, max 0.595 of seat matches the LS3 and LT1 benches at 0.57–0.59). Raise the exhaust cap to about 0.77 of seat (both heads' benches give 0.74–0.79 at full lift). | rule change | exhaust flow no longer 25–30% low on heads without a bench curve | S |
| 6 | Wiebe defaults: label "a = 5, m = 2 (textbook); start 18° BTDC, 55°: CA50 at 10° ATDC (MBT 7–10° ATDC); 10–90% burn 27° (typical 20–40°); AFR 12.8 (λ 0.88; best torque λ 0.86–0.95)". Optionally scale duration as RPM^0.2. | label | the result card says what sets torque | S |
| 7 | Hanger table: rubber damping 0.07 is inside the 5.8–9.5% measured on elastomer isolators. Polyurethane 0.10 is above the 7.1–8.0% measured on two PU isolators; use 0.075. Stiffness values stay "this page's assumption". | label + data | honest label | S |
| 8 | Print materials: replace assumed densities with the sheets' own (PAHT-CF 1.06, PA6-GF 1.14, PET-CF 1.29, PPA-CF 1.25 g/cm³). | new data | part weights right; PET-CF was 15% light | S |
| 9 | Couplers: say Vibrant's 50 / 35 / 25 psi are working ratings. Show the maker's burst figures beside them (80 / 60 / 40 psi at 2.5 / 3 / 3.5 in ID). | label | no confusion with the burst sheet | S |
| 10 | MS33660D: add "cancelled 26 Apr 2000; use SAE AS5131". | label | standard named correctly | S |
| 11 | 650 °F Quick drone gas: still no measured cruise temperature found. Label "assumption" and let the user enter one. | label / owner measurement | — | S |

### P2.1 Combustion defaults (rows F02.p2)

**What the page uses** (`burn_start_btdc: 18.0, burn_dur_deg: 55.0, wiebe_a: 5.0, wiebe_m: 2.0, afr: 12.8`; o-list
"Wave simulation"). Derived from a = 5, m + 1 = 3:

* 0–10% burn = 0.276 × 55 = 15.2°.
* 50% burned at 18° BTDC + 0.517 × 55 = 10.4° ATDC.
* 0–90% = 0.773 × 55 = 42.5°.
* 10–90% = 27.3°.

**What the sources say.**
* Wiebe shape. a ≈ 5 and n = 3 are "usual" (Kirkpatrick, Colorado State, *Simple finite heat release model*). A
  Rose-Hulman ME410 classroom model uses a = 5, n = 3, start −20° and duration 80°, and says the constants "agree well
  with experiments". Measured fits at 900 rpm and light load (Yeliana et al., J. KONES 2008) give m = 2.43–2.59 on a 0–90%
  basis, close to the page's 2. **D-book.**
* Burn angles. MIT 2.61 lecture 9 (2017), for modern fast-burn engines at medium speed and part load: 0–10% ≈ 15°, 0–50%
  ≈ 25°, 0–90% ≈ 35°. Burn duration in crank degrees grows about as RPM^0.2. Dahl (Chalmers PhD, 2012): CA10–90 is
  typically 20–40°, and the best CA50 is about 5–10° ATDC. The page's 15.2 / 28.4 / 42.5° runs a little slower than
  MIT's part-load figures, inside Dahl's band.
* MBT phasing. SAE 852090 puts the optimum CA50 at "7 to 8 deg" ATDC. SAE 2012-36-0498 says the empirical rule is 8–10°
  ATDC. The page's 10.4° is at the late edge. A 20° BTDC start would give 8.4°.
* Best-power mixture. HP Academy's 350Z test peaked at λ 0.92, with torque flat within about 0.5% from λ 0.86–0.87 to
  about 1.0 (one engine). NACA Report 277 (1927) gives older figures for best power: AFR 12.2–13.3. The page's 12.8 is
  λ 0.877 on 14.6. That sits at the rich end of HPA's flat band.

**Verdict:** C → **D-bounded**. All five values sit inside published ranges. The constant 55° at every RPM is the model's
simplification: by RPM^0.2, 55° at 4,000 rpm would be about 48° at 2,000 and 60° at 6,000 (derived).
**Fix:** the label in row 6 of the table above. Optionally make the duration scale with (RPM ÷ 4,000)^0.2. That is a model
change, so it needs a validation run against the LS3/LS7/LT1 cases.

### P2.2 Valve-flow law (F01.p2)

**What the page uses:** effective area = 0.7 × min(π d L, 0.85 × π d²/4). The most it can give is 0.595 of the seat area.

**Sources.**
* Kirkpatrick (Colorado State, *Intake flow*): "A representative value of the discharge coefficient is Cd = 0.6" on the
  curtain, falling slightly with lift.
* The page's own caption already cites Annand and Roe: 0.55–0.65 on the curtain. It also cites Heywood's Fig. 5.6 via a
  lecture deck: the highest seat-area flow coefficient is about 0.6.
* The FSU propulsion notes: Cd depends on Reynolds number at low lift, with a "significant drop" from separation at high
  lift.
* NACA Report 24 (1919): coefficients on the curtain are nearly the same for different valve sizes at equal l/d.
* Blair et al. (SAE 962527) report that the "ideal" Cd is "greatly in error in certain circumstances" (abstract only).

**The page's own bench data, recomputed** (CAM_LIB `flow`, 28 inH₂O, air at 60 °F, incompressible; derived):

| Head | Cd on curtain, low lift → full | Seat coefficient at full lift |
|---|---|---|
| LS3 intake | 0.68–0.74 to l/d 0.14, then 0.45 at 0.32 | 0.58 |
| LT1 intake | 0.66–0.71, then 0.43 at 0.33 | 0.57–0.59 |
| LS3 exhaust | 0.66–0.81, then 0.44 at 0.44 | 0.74–0.77 |
| LT1 exhaust | 0.62–0.82, then 0.45 at 0.44 | 0.74–0.79 |

**Verdict:** **D-derived for intake.** Both heads plateau at the law's 0.595. **B for exhaust:** the law is 20–25% under
both heads at full lift. **Fix:** cap the exhaust at 0.7 × min(curtain, 1.1 × seat), about 0.77 of seat. Label it
"fitted to the LS3 and LT1 benches (two heads)".

### P2.3 Quick defaults (H14.p2, H15.p2, H16.p2, H16b.p2, H17.p2)

* **H14, the 42 in cap: C → D (magazine/book).** EngineLabs ?p=201029 now loads. It is "Designing an exhaust that pumps up
  the power" (Randy Bolig), excerpted from Vizard's *How to Build Max-Performance Chevy Small-Blocks on a Budget*.
  Headers were adjustable in 3 in steps over about 24–42 in, and "lengths between 24 and 42 inches have only a minor
  effect on the power curve". About 18 in did worse. No numbers are given. **Fix:** credit Vizard via EngineLabs. Say 42 in
  is the top of the range tested, not a measured optimum.
* **H15, 0.7 × power RPM: C → new data.** See `pass2_torque_ratio.csv`. NA cars: median 0.771 (n = 34, p10–p90
  0.61–0.87). Bikes: 0.808 (n = 11, 0.71–0.88). Rotaries: 0.733 (n = 3). Boosted cars: the torque peak is a plateau in
  17 of 25 records. Its start is at a median 0.37 of power RPM and its middle at 0.55, so a single ratio means little
  there. The page's "all-round" 0.85 compares with (0.77 + 1) ÷ 2 = 0.89 for NA cars.
* **H16, EVO 60° "typical street cam": C → new data** (`pass2_evo_by_class.csv`, 14 cams).

  | Class | EVO at 0.050 in, ° BBDC | EVO seat to seat, ° BBDC |
  |---|---|---|
  | Stock (GM LS1/LS2/LS3/LS6/LS7/LT1/LT4/LS9) | 38–57.5 (LS3 38, GM published) | LS3 66 (GM, 0.004 in) |
  | Stock (4G63 Evo VIII, Datsun L24), lift point not stated | — | 57, 54 |
  | Mild street / street (Comp Nitrous HP, XE274H, XR282HR) | 52–53 | 77–78 |
  | Drag race (Comp 288BR-6) | 58–62 | 76–80 |

  Primary length at 6,000 rpm by the rule: EVO 40° gives 28.2 in (716 mm), 60° gives 31.0 in (787 mm), 66° gives 31.9 in
  (809 mm), 78° gives 33.6 in (852 mm) (derived).
* **H16b, EVO basis (new, B, internal inconsistency).**
  * Stainless Headers p-35888 says only "from the cam card". So do Wallace Racing (which credits Bell and Smith),
    Strikeengine and the forum threads. None of them says seat or 0.050 in.
  * SH's worked examples use 82° and 70°. Those are seat-timing values for street cams.
  * The page's `f-camat` already records the basis, but `calcFour` uses the number as typed, and `camLibFill` fills
    0.050 in events.
  * LS3 at 4,600 rpm: 37.3 in (947 mm) from the 0.050 in EVO, against 42.5 in (1,078 mm) from GM's seat EVO (derived).
  * **Fix:** item 1 of the ranked table above.
* **H17, mean effective pressure for estimated power: C → new data.** See `pass2_bmep.csv`: P × 2 × 60 ÷ (V_d × RPM) at
  the first rating of each record. NA cars: 11.6 bar (n = 26, 9.6–14.1). Boosted cars: 18.6 (n = 15, 14.8–23.5). Bikes:
  12.5 (n = 11, 8.9–13.7). Rotaries are left out, since their displacement convention needs care. Two-strokes: no data
  in the presets.

### P2.4 Gas temperature for Quick drone lengths (F08.p2)

No measured main-pipe gas temperature at steady cruise was found in an openly readable source. Four searches: SAE
2005-01-3896 (Li et al., Leeds) has urban-cycle data only, with catalyst-inlet gas at 300–500 °C. A thermoelectric study
used a 196 cc generator engine at full load (300 °C). ResearchGate, ScienceDirect topic pages and SAGE refused the fetch.
What the repo already holds: 507 °C just after a catalyst on a running engine, with a dead-leg tube near 30 °C at its
closed end (Howard and Craig 2011, in docs/WAVE_VALIDATION_2026-11-21_resonator_temperature.md), and Liu et al. 2012
(not retrieved), 507 °C into a muffler and 247 °C out. 650 °F = 343 °C is inside that span. **Verdict:** C stays.
**Fix:** label it, and let the user enter a temperature. **Needs an owner measurement:** a thermocouple at the muffler inlet
at a steady 2,000 rpm cruise.

### P2.5 Hanger isolators (G01.p2)

The page uses `HANGERS` soft 30 N/mm (171 lb/in) with z 0.07, firm 100 (571 lb/in) with 0.07, polyurethane 300 (1,713
lb/in) with 0.10, and solid with 0.02.
* Ramesh, Fredette and Singh (MSSP 118, 2019; OSU): elastomeric isolators had a global loss factor of 11–19% (mean
  12.5%), so a damping ratio of about η ÷ 2 = 5.5–9.5% (derived). Modal damping was 5.8–8.0% for two polyurethanes and a
  silicone. Lab isolators' vertical stiffness was 115 N/mm (PU 40A), 224 (PU 60A), 267 (silicone 60A) and 1,453 (EPDM
  60A). These are not exhaust hangers.
* Nyein et al. (core.ac.uk 83533003): a free-free exhaust system's structural damping was 0.98–4.76% over five modes.
  That supports about 0.02 for a welded, solid mount.
* Bötke and Yazgaç (ICSV23, 2016): flex-pipe 13.4 N/mm axial and 5.5 N/mm radial. They separate the first mode from idle
  firing by at least 10%. Hanger values are in figures only, and wire-mesh stiffness changes 50% over 0.4 mm.
* Rao et al. (SAE 2001-01-1446; IMechE D 218, 2004): stiffness and loss factor depend heavily on preload and input level.
  Abstracts only, no numbers.

**Verdict:** damping is D-bounded for rubber and solid, B for polyurethane (0.10 is above 0.071–0.080). Stiffness stays C.

### P2.6 Megaphone angle (H08.p2, B02.p2, H19.p2)

Cycle World, Nov 1964 (re-read). The divergent cone runs from 1.75 in (44.5 mm) to 14.4 in² (92.9 cm², ⌀ 4.28 in,
108.8 mm) over "very close to 18" in (457 mm). atan(1.266 ÷ 18) = 4.02° per side, so **8.0° included** (derived). The baffle
cone, 15° by his text, from 4.28 in to 1.25 in over 11.5 in: 7.5° per side, so 15° included. That assumes the large end
equals the diffuser's outlet. **Verdict:** B → **D-derived**. The page's reading as an included angle is right. Fix 1 of
pass 1 becomes "add: from his own example's dimensions". B02 and H19 need no change. Blair's diffuser angles: book, not
opened (one search, no open restatement).

### P2.7 Other class-C rows

* **I17.p2 VTC: B → D.** Hondata FlashPro help: "The cam angle is the intake cam advance measured in crank degrees", with
  a range of 0–45 or 0–50 by calibration. An HP Academy forum test agrees (forum).
* **F04 rod = 1.7 × stroke:** only one record has a rod length (Coyote Gen 3: 150.7 ÷ 92.7 = 1.63). With the K24's
  152.019 ÷ 99 = 1.54 (I18), the 1.7 is high for both. C stays. Needs more preset rods.
* **H18, X03, F05, F06, F07, F09, I07, I16:** not changed this pass.

### P2.8 3D-printing materials (rows P01–P09)

Opened: Bambu PAHT-CF, PET-CF, PA6-GF and PPA-CF data sheets, Polymaker PA6-CF20, CRP Windform XT 2.0 and Prusament PETG.
Every HDT, tensile strength and Young's modulus in `PRINT_MATS` for those rows matches its sheet. That includes PPA-CF's
"not annealed" note and PA6-GF's annealed specimens. **D.**
* **B, densities:** the page marks densities as assumed, but the sheets give them. PAHT-CF 1.06 (page 1.1), PA6-GF 1.14
  (1.1), PET-CF 1.29 (1.1, 15% light), PPA-CF 1.25 (1.2).
* **B, PETG:** `sxy` 50.8 MPa is PolyLite's figure. Prusament's XY yield is 39 MPa. The row mixes two makers. Name both in
  the note or use one maker.
* **B, Windform:** the sheet gives no 0.45 MPa HDT (the page has null, right). The diesel-manifold test is not on the
  material page. Cite the CRP case study's own URL.
* Not retrieved (allowlist): Bambu PC and ASA, PPS-CF, Weerg PA12, EOS PA 3200 GF / PA 1101 / AlSi10Mg, Stratasys,
  Victrex.

### P2.9 MAF placement and couplers (rows Q01–Q05)

* **Q01 GM rule: D.** Chevrolet Performance's LSA E-Rod control-system sheet (19299067, via JEGS) says it word for word:
  4 in tube, minimum 6 in straight, sensor in the middle, boss at least 10 in from the throttle body, connector horizontal
  to upright, PCV fresh air between the MAF and the throttle. **B:** the caption credits Classic Performance's summary.
  Cite GM's sheet.
* **Q02 "5 and 2 diameters": C-unverified.** It is an LS1Tech forum post. Keep it labelled as a tuner's rule.
* **Q03 MS33660D: B.** EverySpec: cancelled by Notice 1 of 26 Apr 2000, "Future design … AS5131". The bead table was not
  legible in the copy found.
* **Q04 Vibrant ratings: B.** Vibrant's product information sheet (on CarID) gives **burst** strength for 4-ply straight
  connectors: 80 psi at 2.5 in, 60 at 3.0, 40 at 3.25–5.0 in. Aramid connectors are the same, or 100 psi in 6 in
  lengths. The temperature limit is 350 °F (4-ply) or 500 °F (aramid), with no derating table. The page's 50 / 35 / 25 psi
  and "falling about 20% per 100 °C" come from the 2024 catalogue, which was not re-opened. They are about 0.6 × burst, so
  presumably working ratings. Say "working", show burst, and keep the lower figure.
* Not retrieved: Samco, AEM, Flowmaster, Spectre, GFB, Haltech, FrozenBoost.

### P2.10 Source tables in the code (rows K01–K04)

* **K01 `CAM_SRC.cac` LS3: D.** The Corvette Action Center page (Halverson) gives events at 0.050 in of 19° ATDC, 43° ABDC,
  38° BBDC and 7° BTDC. CAM_LIB has `{ivo:-19, ivc:43, evo:38, evc:-7}`. It also gives 0.004 in events of 7° BTDC, 80°
  ABDC, 66° BBDC and 29° ATDC, centrelines 120° ATDC and 115° BTDC, and lifts of 0.551 / 0.525 in. The page does not use
  the seat events. They feed item 1.
* **K02 `K_MANI_SRC.sk2us`: D.** Evasive: "Tapered 6.85" Long", "1.8L Plenum Volume", "71mm Throttle Body Opening".
* **K03 `MT_SRC` arithmetic: D-derived.**
  * Stress areas: M6 20.1, M8 36.6, M10 58.0 mm²; 1/4-20 0.0318, 5/16-18 0.0524, 3/8-16 0.0775 in².
  * Grades: 8.8 at 580 / 800 MPa, 10.9 at 830 / 1,040, Grade 5 at 85 / 120 ksi, Grade 8 at 120 / 150.
  * Welds: 0.30 × 482.6 MPa = 145 MPa for E70, and the 0.707 throat.
* **K04 `MT_SRC` weak links: B.** `aws` points to an exam study guide (open-exam-prep), and `alcotec` to a forum attachment
  on homemadetools.net. Cite AWS D1.1 by clause and table, and AlcoTec's own brochure URL.
* Not opened: Lingenfelter LS9 card and OnAllCylinders (allowlist), Bosch vibration profile, FIA 253.

### P2.11 Sound tab idle internals (rows N01–N03)

* **N01 Brown 2009 (Nottingham PhD).**
  * D: the stability limit is COV of IMEP above 10%, at a gas-to-fuel ratio under 24 and a burned-gas fraction under 0.27
    at MBT, or under 0.20 at 20° retard.
  * D: the 0–10% burn COV is "approximately 7%" at every GFR, and the 10–90% COV is "nearly trebling".
  * D: partial burn is under 70% and misfire under 5% of mean IMEP.
  * B: the same limit held at 1,000, 1,500 and 2,000 rpm (5.3), but "every load" is not stated.
  * B: the burn angles are given two ways, 22 → 45° and ~20 → 40°.
  * B: the cap source "15 to over 25%" (7.4) comes from an NEDC *simulation* during transients and large overlap, not
    past the stability limit. The code comment should say so.
* **N02 Teodosio et al. 2021 (Appl. Sci. 11, 6035): D.** λ 1.03–1.08 against 0.96–0.98 between the two cylinders on a test
  rail. Cylinder 2's value was inferred, not measured. The commercial rail showed no difference in injector delivery
  (fuel flow, not λ).
* **N03** The residual 0.08, misfire share 0.10, the shapes and the 50° phase margin stay as labelled assumptions. Wang,
  Stefanopoulou and Smith 2001 and Scarcelli 2016 were not opened.

### P2.12 Link retries

| Link | Result |
|---|---|
| EngineLabs ?p=201029 | loads; see H14 |
| Burns "vince-in-shorts-collectors-part-one" (articles) | URL live: listed on Burns's own /tagged/collectors page; its text was not retrieved. BangShift's Burns 2-into-1 piece mentions "15° bends" only. H07 stands. |
| Southampton ePrints 455667 | record loads (Langfeldt, Hoppen, Gleine, Appl. Acoust. 145, 2019, accepted manuscript "APAC_2018_615"); its abstract has no end correction; PDF not retrieved |
| Hondata VTC help | loads (hondata.mobi/help/flashpro/tuning_for_vtc.htm); see I17 |
| Yang et al. 2024 full text | SAGE not retrievable; S01 stands |
| Parker wave intensity, HP Academy cats, Stinson 1991, Liu 2012, Yasuda 2013, Antebas 2013, Elsayed, Xie, Bönnen, the three SAE papers, LS1Tech X-pipe, CJ Pony, The Drive, Pypes, Vargas, Firgelli, Autoblog, Turbomachinery Magazine, Harvey Mudd, Eng-Tips, NASA SP-288, SOFiSTiK, Elgin, Combined Metals, Aerospace Metals, Swartz Garage, Toyota Times, Spintech chart, nsxprime, Notre Dame | not retried (search budget spent on the result-driving defaults) |

### Apply next (build round, ranked, max 25)

| # | What | Where (phrase / id) | Source row |
|---|---|---|---|
| 1 | Seat-vs-0.050 basis for the length rule: label, convert, show both | `calcFour` "const ED=180+p.evo"; `f-camat`; o-list "Primary length" | H16b.p2 |
| 2 | Cam pick-list classes and Quick default 66° seat (labelled) | `QUICK_EVO=60 // ° BBDC, a typical street cam`; `h-evocls`, `f-evocls` | H16.p2 |
| 3 | `tuneRpm` default ratios by class (0.77 / 0.81 / 0.73; boosted: none) with n and range | `tuneRpm` "0.7*rpm" | H15.p2 |
| 4 | `BMEP_EST` 11.6 / 18.6 / 12.5 bar, labelled | `BMEP_EST={car:10.5,moto:13,…}`; o-list "assumed mean effective pressure" | H17.p2 |
| 5 | Exhaust valve cap about 0.77 of seat, labelled as fitted to two heads | `valve_cd: 0.7, curtain_cap: 0.85`; o-list "0.85 of the seat area" | F01.p2 |
| 6 | Wiebe / AFR label with published ranges on the result card | o-list "a Wiebe burn (18° before top center, 55° long, air-fuel 12.8)" | F02.p2 |
| 7 | Credit the 42 in cap to Vizard via EngineLabs, "top of the tested range" | o-list "Car primaries are capped at 42 in" | H14.p2 |
| 8 | Jennings: "8° included, from his own example's dimensions" | o-list "Megaphone"; `calcFour` 14° note | H08.p2 |
| 9 | VTC: "crank degrees (Hondata)" | 4-Stroke notes "K-series cam phasing" | I17.p2 |
| 10 | Polyurethane hanger damping 0.10 → 0.075; label rubber 0.07 with the measured 5.8–9.5% | `HANGERS` | G01.p2 |
| 11 | 650 °F drone gas: label plus a user field | o-list "drone lengths … with 650 °F gas"; `QUICK_TPIPE` | F08.p2 |
| 12 | Print-material densities from the sheets | `PRINT_MATS` paht / pa6gf / petcf / ppacf `densAss:1` | P05 |
| 13 | PETG row: one maker's figures or both named | `PRINT_MATS` petg "sxy:50.8" | P08 |
| 14 | Vibrant coupler ratings: "working", show burst 80 / 60 / 40 psi | "Vibrant’s 4-ply couplers are rated 50 psi" | Q04 |
| 15 | MS33660D cancelled → SAE AS5131 | "The military tube-end standard MS33660" | Q03 |
| 16 | MAF caption: cite GM's own control-system sheet | "GM’s numbers are from its LS crate engine control guide as summarized by" | Q01 |
| 17 | `MT_SRC.aws` and `.alcotec`: primary citations | `MT_SRC` | K04 |
| 18 | Brown 7.4 cap comment: simulation, transients | `SND_SEQ` comment "capped at cmax 0.30 (Brown 7.4" | N01 |
| 19 | Windform: cite the CRP case for the diesel manifold | `PRINT_MATS` windform note | P07 |
| 20 | Optional model change: Wiebe duration ∝ RPM^0.2 (validate on LS3/LS7/LT1) | `wsFactory` burn | F02.p2 |
| 21 | Optional: use the CAM_LIB seat events (LS3 0.004 in) when the length rule wants seat timing | `CAM_LIB` ls3 | K01 |

### Could not find or verify (pass 2)

* A measured main-pipe gas temperature at steady cruise (F08). Exhaust-hanger stiffness values (only lab isolators and a
  flex-pipe were found). Blair's diffuser angles and discharge coefficients (books, SAE papers behind paywalls).
* The Yang 2024 full text, the Southampton PDF, and the Vibrant 2024 catalogue's working ratings and temperature
  derating.
* The Bambu PC and ASA, Weerg, EOS, Stratasys and Victrex sheets, and the Samco, AEM, Flowmaster and Spectre MAF and
  coupler pages (not on the allowlist and not surfaced by a search).
* Which EVO basis the 850 rule's originators (Bell; Smith and Morrison) intended. Their books were not opened.
* Rod-to-stroke data (only two engines).

Sources opened in pass 2 (58): Stainless Headers p-35888; Wallace Racing header length; Century Performance; CorvetteForum
EVO thread; Strike Engine (Turbo & High Tech Performance); Mancini Racing XE274H; Comp Cams XR282HR and Nitrous HP 218/230;
Summit 12-920-9; Kirkpatrick, CSU, *Simple finite heat release model* and *Intake flow*; Rose-Hulman ME410 Day 27; MIT
2.61 lectures 4 and 9 (2017); SAE 852090 and 2012-36-0498 (abstracts); Yeliana et al. 2008 (J. KONES); Dahl 2012
(Chalmers); NACA Reports 24 and 277; Ford Performance Engine Performance Tech Tips; HP Academy *Effect of AFR on power*;
FSU *Valve flows*; Zahidi et al. 2017 (IOP); SAE 962527 (abstract); Li et al. SAE 2005-01-3896; Ramesh, Fredette and
Singh 2019 (OSU); Bötke and Yazgaç ICSV23; Rao et al. 2001 and 2004 (MTU records); Nyein et al. (core.ac.uk); Cycle World
Nov 1964; EngineLabs ?p=179708 and ?p=201029; RacingJunk (Hooker); Bambu PAHT-CF, PET-CF, PA6-GF and PPA-CF data sheets;
Polymaker PA6-CF20; Windform XT 2.0; Prusament PETG; Chevrolet Performance LSA E-Rod control-system sheet (JEGS); emilspec
MS33660; EverySpec MS33660D and Notice 1; Vibrant silicone product information (CarID); JEGS Vibrant aramid page; Corvette
Action Center LS3 page 6; Southampton ePrints 455667; BangShift (Burns 2-into-1); Burns /tagged/collectors; Hondata VTC
help; HP Academy VTC forum thread; Evasive Skunk2 Ultra Street; Brown 2009 (Nottingham); Teodosio et al. 2021 (MDPI);
Asaduzzaman et al. 2023 (ECM:X).
