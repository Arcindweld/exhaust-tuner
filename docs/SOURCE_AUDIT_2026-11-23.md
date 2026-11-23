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
document): EngineLabs ?p=201029 (the 42 in cap); the Burns article URL as cited; Parker (Imperial)
wave-intensity notes; Hondata VTC help; Lighthill and Darcy-formula Wikipedia pages; HP Academy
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
3. The 3D-printing material rows (Bambu, Polymaker, HP, EOS, CRP datasheets; Sculpteo pull-out; JLC3DP
   and 3D People prices).
4. The MAF placement rules (GM crate-engine sheets, Ford control packs, AEM, Spectre, Flowmaster) and the
   boost coupler pressure ratings.
5. `CAM_SRC`, `K_MANI_SRC` and `MT_SRC` (mount, bolt and vibration-profile sources) in the code.
6. The Sound tab's engine-noise and idle internals, and the knock-model octane figures (Sunoco E85-R,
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
