# Materials, heat and durability of built exhausts (research, 2026-11-23)

Goal: a design that sounds and flows right should also survive. This brief adds to, and does not repeat, the thermal
and material parts of `RESEARCH_EXHAUST_DESIGN_2026-11-23.md` (§6–7), the welding table in
`RESEARCH_FABRICATION_2026-11-23.md` (§4 and pass 2), `docs/research/header_skin_temperature.md`,
`docs/research/hangers_brackets.md` and `docs/research/hanger_isolation_lightening.md`. Numbers and citations are in
`validation/durability/` (README there). Tags: **verified** (read in the source), **maker's claim**, **derived**
(arithmetic shown), **unverified** (forum or trade talk, context only). No tool code was changed.

## One-page summary for the fabricator (ranked)

1. **Most cracks are made by restraint, not by heat** — *new check*, M. A hot tube that can grow freely carries no
   stress. Tie it to something at another temperature and it yields every heat cycle. Hot 321 yields when the
   difference across a rigid tie is only **45–60 °C (81–108 °F)**. For 441 the figure is about **95–124 °C
   (171–223 °F)**, and for aged 718 about **390 °C (702 °F)** (derived: yield ÷ (E × α), mill data). Two 800 mm
   (31.5 in) primaries that differ by 100 °C (180 °F) differ in length by 1.5 mm (0.06 in). Proposed check D2: flag
   any brace, one-piece flange or welded collector that ties runs whose predicted temperatures differ by more than
   this. Suggest a slip joint, a bend or a pivot instead.
2. **Long, bent legs absorb growth; short straight ones crack** — *new check*, S. A straight leg can take a sideways
   push of only δ = yield × L² ÷ (3 E r) before it yields. For a 1¾ in (44.5 mm) 321 leg at 649 °C (1200 °F) that is
   **1.2 mm (0.05 in) at 300 mm (11.8 in)** and **4.8 mm (0.19 in) at 600 mm (23.6 in)** (derived). This is the
   physics behind Burns' 15–25 in (381–635 mm) turbo runners and free-floating 180° bends (maker's claim). Check D3
   compares each run's growth with what its connecting legs can take.
3. **Fix the Inconel expansion figure** — *rule change*, S. The Fabrication tab's `ALPHA.in625` is 9.9 µm/m·°C. Special
   Metals gives **12.8–16.2 µm/m·°C** from 93 to 927 °C (200–1700 °F), so growth is shown 23–39 % low. The turbo
   manifold tab already uses the right table (`MFD_MAT['625']`); use it everywhere.
4. **Don't hang the turbo on the manifold above about 600 °C (1112 °F)** — *new check*, S. 321H creeps 1 % in 10,000 h at only
   **30 MPa (4.4 ksi) at 600 °C** and **10 MPa (1.45 ksi) at 700 °C (1292 °F)** (Euro Inox). One 1¾ in × 16 ga
   runner carrying an assumed 9 kg (20 lb) turbo at a 150 mm (5.9 in) lever is at 5.8 MPa static and 17 MPa at an
   assumed 3 g (derived). Proposed check D4: warn, and print Precision Turbo's and SINCO's support advice (already
   cited in the page).
5. **Material limits by alloy, from mill sheets** — *new data*, S. These add to the existing table. 439 runs to 870 °C
   continuous and 920 °C intermittent (1598/1688 °F). 441 holds 194 MPa (28 ksi) yield at 538 °C (1000 °F), has no
   sigma phase, and its oxidation limit is projected near 900–1010 °C (1650–1850 °F). Aluminized Type 1 is good to
   677 °C (1250 °F), but its rust protection fades above 427 °C (800 °F). Ti-6Al-4V keeps "reasonable properties" only
   to about 350 °C (660 °F). Hot titanium oxidises **10–100× faster** than 436 stainless at 600–800 °C (Nippon Steel
   2026). Proposed check D1 extends `TMAX` (today it covers only mild and 409).
6. **Embrittlement windows** — *new check*, S. Ferritics with 17 % Cr or more (430, 439, 441, 444) embrittle at
   400–500 °C (752–932 °F); 409 hardly does. 304, 321 and 347 form sigma phase at 593–816 °C (1100–1500 °F), and
   316 at 590–870 °C. 625 aged 2,000 h at 649–760 °C (1200–1400 °F) dropped from 54 % to 26–30 % elongation.
   Titanium grows a brittle alpha case above about 538 °C (1000 °F). Today only 304 sensitisation is noted.
7. **Fasteners, V-bands and flex joints have their own limits** — *new check*, S.
   * Carbon-steel class 8.8/10.9 bolts are tempered at 370–425 °C (700–800 °F) and soften above that. 431 is good
     to 540 °C, A-286 and 718 to 537–700 °C, and 80A to 760–820 °C (1400–1500 °F).
   * NORMA rates its standard profile V-clamps to **400 °C (752 °F)**.
   * A flex joint must be fitted dead straight, with no lateral, axial, torsional or squirm misalignment. Check it
     from two views 90° apart.
   * Two patents put flexible joints on, or on a line through, the engine's roll centre.
8. **Road salt and condensate eat the cold end and the bellows** — *build-sheet note*, S.
   * 304 and 316 can crack from chloride stress corrosion above about 60 °C (140 °F) in wet/dry conditions.
     Ferritics 439 and 444 do not crack in the same tests.
   * Special Metals traced failed decoupler bellows to road salt: SCC, pitting and hot-salt attack.
   * Muffler condensate (NH₄⁺, SO₄²⁻, Cl⁻, organic acids) pits low-Cr steel. OEM mufflers use 17Cr-1Mo (436L).
9. **Heat tint: clean it or accept a known level** — *build-sheet note*, S.
   * Up to colour number about 6 of 11, the chromium oxide layer survives; beyond that, a Cr-depleted layer forms
     (PFI ES-50).
   * Tint lowered 316's critical pitting temperature from 60 to 40 °C (TWI).
   * To restore it: grind with 360 grit or finer, then pickle in 10–15 % HNO₃ + 0.5–3 % HF (TWI). Atlas gives bath
     ranges per Cr level. Brushing and blasting do not remove the depleted layer.
10. **Wrap: what the warranties say** — *build-sheet note*, S. Kooks does not cover parts "wrapped". Hooker says wrap
    voids its warranty and claims wrap fatigues primaries. Owner reports are mixed, and no controlled test was found.
    The page should rerun check D1 with the steel temperature *under* the wrap, which the page's model puts about
    100 °C (180 °F) hotter.
11. **Hanger loads, not static sag, need numbers** — *new data*, S. Tube weighs 2.57 kg/m (1.72 lb/ft) at 2½ in ×
    16 ga 304, 3.09 kg/m (2.08 lb/ft) at 3 in × 16 ga 304, and 1.06 kg/m (0.71 lb/ft) at 3 in × 1 mm Ti
    (`tube_weight_per_length_derived.csv`, 864 rows). A pipe-support span rule (2.5 mm sag, 15.9 MPa) allows about
    6 m (20 ft) for these tubes, so exhaust spans are set by the bending modes (already checked) and by point masses.
    Print the load at each hanger.
12. **Owner calibration kit** — *needs an owner measurement*, S. You need temperature-indicating sticks and a type K
    thermocouple with a hose-clamp shim, used at eight stated points (§9). Three runs (idle soak, steady cruise,
    straight after a pull) would calibrate the skin model, the wrap penalty and check D13.

---

## 1. Why headers and exhausts crack

### Findings
* **Mechanism.** Ugine & Alz (ArcelorMittal), SAE 2007-01-0564: stainless manifold cracks are generally out-of-phase
  thermo-mechanical fatigue. The part is compressed while hot because something stops it growing, then pulled
  while cold. Austenitic grades can fail in-phase in specific cases. Their life criterion uses viscoplastic strain
  amplitude, peak temperature and dwell (abstract only; verified). Nippon Steel (2003) tested at 100 % and 50 %
  constraint. Lower expansion (ferritic) helps thermal fatigue, and real parts are only partly constrained
  (verified).
* **Where cracks start.** Collector junction and geometric transitions (MDPI 2025 XFEM model of a 1 mm, 0.039 in, 321
  manifold at 600–800 °C, 1112–1472 °F; model only). Welds to brackets, bungs, flanges and collectors (Eng-Tips
  thread, opinion). Weld HAZ and weld-defect toes under vibration (321 superheater tubes, Elshawesh et al. 2008, J.
  Fail. Anal. Prev. 8:54; not an exhaust). A prototype flange-to-tube MIG weld failed after about 3,000 miles
  (4,800 km) of durability testing (TWI case study; cause text not retrieved).
* **Engine-order vibration.** Decoupler vertical stiffness governs hanger force. Vertical and lateral decoupler
  stiffness set the vertical and lateral bending frequencies (SAE 2003-01-1649, abstract). The page already runs the
  span, shell and panel mode check against engine orders.
* **Thick versus flexible.** Thermal growth imposes a displacement. A tube bent through a set displacement has a
  stress of 3 E r δ ÷ L², which does not depend on wall thickness. The force it puts into the flange or weld does
  grow with wall thickness (derived; elastic beam). So extra wall buys nothing against growth and loads the welds
  more. Against weight, bolt load and pressure, which are set loads, extra wall helps. The thread's engineers say
  the same in words: flexibility, not thickness, for thermal stress. Plymouth Tube says lighter walls mean less
  thermal-fatigue risk (opinion). An OEM manifold that cracked was fixed by a thicker wall plus port webbing
  (Maruti 2026, abstract). That suits a cast or pressed manifold whose crack is load- or vibration-driven.
* **Design rules found.**
  * Don't weld collectors solidly to primaries; use double-slip collectors.
  * Bends relieve stress. Use 15–25 in (381–635 mm) turbo runners.
  * Carry the turbo on its own mount.
  * Fit the wastegate on a double-slip joint (Burns, maker's claim).
  * A stiff member among flexible ones takes most of the load. Gently curved tubes cooperate; straight ones fight
    (Eng-Tips, citing Irving; opinion).
  * Brace with a rod end that can pivot (SINCO; already in the page).
* **Restraint numbers (derived, `restraint_flex_derived.csv`).** These are the temperature differences across a
  rigid tie that yield the part.

  | Material | At | Difference to yield |
  |---|---|---|
  | 321 | 538–649 °C | 45–60 °C (81–108 °F) |
  | 347 | 649 °C | 59 °C |
  | 441 | 538–704 °C | 95–124 °C |
  | aged 718 | 649 °C | 390 °C |
  | Ti grade 2 | room temperature | about 300 °C |

  The titanium figure is only an upper bound, because its hot strength was not retrieved.

  Leg flexibility for a 1¾ in (44.5 mm) OD leg, as end deflection before first yield (cantilever 300 / 600 mm,
  guided 600 mm):

  | Material | 300 mm cantilever | 600 mm cantilever | 600 mm guided |
  |---|---|---|---|
  | 321 at 649 °C | 1.2 mm | 4.8 mm | 2.4 mm |
  | 441 at 649 °C | 2.0 mm | 8.1 mm | 4.1 mm |

### What the tool does today
* Growth per run from a valve or turbine to the tip (`heatGrowth`, `mfdStrain`).
* The turbo-manifold comment says stress "comes from what holds it" and that fatigue life is not calculable.
* No restraint or leg-flexibility check (grep "restrain", "slip": not checked in detail).

### Proposed change
* D2: a restraint check. For each tie the user marks (brace, shared flange, welded merge), take the predicted
  temperature difference between the tied members and compare it with yield ÷ (E·α) for the alloy at the hotter
  member's temperature.
* D3: a leg-flexibility check. Compare the growth to be absorbed with σy·L² ÷ (3 E r), and suggest a longer leg, a
  bend or a slip joint.
* Print "where not to weld a brace": never between a hot runner and a cold structure without a pivot; never across
  primaries of different lengths or temperatures.

### How to validate
Run the owner thermocouple runs (§9) on a header with a known failure history. Compare the predicted ΔT at the tie
with the crack location.

## 2. Material data for design

### Findings (selected; full table in `material_hot_properties.csv`, windows in `degradation_windows.csv`)

| Alloy | Hot yield | Creep / rupture | Limit in air | Expansion (µm/m·°C) | k (W/m·K) | Source |
|---|---|---|---|---|---|---|
| 304/304L | RT 215–310 MPa; hot values not retrieved | — | 925 °C cont / 870 int (Atlas); 899 / 816 (Cleveland-Cliffs) | 17.2 (0–100 °C) | 16.3 / 21.5 at 100 / 500 °C | Atlas handbook 2021 |
| 321 | 130 MPa (18.9 ksi) flat from 427 to 732 °C, 115 at 816 °C (Jacquet); 169 MPa at 649 °C (Rolled Alloys average) | 1 % in 10⁴ h: 85 / 30 / 10 MPa at 500 / 600 / 700 °C (321H) | 925 / 900 °C; 321H max application 850 °C | 16.6 (to 100) → 20.2 (to 816 °C) | 16.0 / 22.0 at 100 / 500 °C | Jacquet; Euro Inox 2012; Cleveland-Cliffs 2021 |
| 347 | 190 / 165 / 125 MPa at 538 / 649 / 816 °C | — | "useful to 1500 °F" (816 °C); 1,000 h gain 0.338 mg/cm² at 816 °C | — | — | Jacquet; Rolled Alloys (in page) |
| 409 | — | — | 675 cont / 815 int (Atlas, in page); projected 801–843 °C cyclic (ATI) | 11.0–12.4 | 25.8 / 27.5 | Atlas; ATI 441 sheet |
| 439 | RT 320 MPa | — | 870 cont / 920 int | 10.5 | 23 | Atlas 439 2021 |
| 441 | 194 / 171 / 131 / 83 MPa at 538 / 649 / 704 / 760 °C | — | ~950 °C (Aperam); projected 899–1010 °C (ATI) | 10.2 → 12.8 (to 900 °C) | — | ATI 2014; Aperam |
| 316 | as 304 | — | 925 / 870 °C | as 304 | 16.3 / 21.5 | Atlas |
| 625 | RT annealed 414–655 MPa; hot in figures | — | "oxidation resistant to 1800 °F" (982 °C) | 12.8 → 16.2 (to 927 °C) | 9.8 → 22.8 (21 → 871 °C) | Special Metals 2013 |
| 718 | 1000 MPa (145 ksi) at 649 °C, 917 at 704 °C | useful to 704 °C (1300 °F) | — | 15.1 (to 649 °C) | 11.1 at RT (77 Btu·in/ft²·h·°F) | Special Metals 2007 |
| Ti grade 2 | RT ≥ 215–275 MPa | — | 650 °C (Kobe, earlier brief); CP specific hot strength < 60 % of 436 | 8.6 (RT) | — | Nippon Steel 2026; CRS |
| Ti-6Al-4V | RT 828 MPa | — | properties "to about 350 °C" | 9.0 → 9.7 (to 649 °C) | 6.6 → 17.5 | TIMET 2000 |
| mild / aluminized | — | — | aluminized T1 677 °C; coating alloys above 427 °C | — | — | Cleveland-Cliffs 2025 |
| 6061-T6 | 100 % strength kept after 100 h at 150 °C (302 °F) | — | cold side only | — | — | MMPDS via LIGO |

* **Why 321/347 exist.** Ti or Nb ties up carbon so chromium carbides don't form at 427–816 °C (800–1500 °F). In ASTM
  A262-E after 48 h at 566 °C (1050 °F), 304 dissolved, 304L and 321 showed IGA, and 347 showed none (Jacquet). 321
  loses Ti across the arc, so weld it with ER347. Nb grades are more prone to hot cracking (Jacquet; Rolled Alloys;
  Cleveland-Cliffs).
* **Ferritic 475 °C embrittlement and sigma.** The window is 400–500 °C. Risk rises with Cr: 11 % least (409), 17 %
  limited, 25 % and duplex highly prone (Euro Inox). Nichol 1980 found little or no embrittlement in 11Cr, slow
  embrittlement in 18Cr, Laves phase at 593 °C in 18Cr and sigma in 29Cr. Sigma in austenitics forms at 593–816 °C
  for 304/321/347 and 590–870 °C for 316 (Jacquet; Atlas). 441 carries "no risk" of sigma (Aperam, maker's claim).
* **Titanium alpha case.** It forms when Ti is heated in air (CRS). Ti-6242 grew more than 10 µm after 100 h above
  538 °C (1000 °F), parabolic in time. Ten hours at 649 °C equals 500 h at 538 °C (AFRL 2011; a different alloy from
  the CP grades used in exhausts). Thermal oxidation cut Ti-6Al-4V's fatigue limit by 27 % (secondary citation in
  Yang 2017).
* **Galvanic pairs.** These need an electrolyte. A small anode next to a large cathode is the bad case. Rubber
  hanger parts already insulate exhausts (Euro Inox 2009). On aluminized parts, avoid dissimilar contacts and never
  use carbon-steel or low-Cr filler (Cleveland-Cliffs).

### What the tool does today
* `MATS` covers mild, 409, 304/321, Ti grade 2 and 625.
* `ALPHA` uses nsxprime figures; 625 is too low (summary item 3).
* `TMAX` covers only mild (500 °C) and 409 (700 °C).
* The sensitisation note uses nsxprime's 427–866 °C.
* `SKIN_MAT` k: 304 20, mild 45, Ti 12 W/m·K.
* The turbo tab's `MFD_MAT` holds mill data for 304, 321, 347 and 625.
* No 439, 441, 316 or Ti-6Al-4V entries; no embrittlement or alpha-case notes.

### Proposed change
* Add D1 limits for every alloy.
* Add 439, 441 and Ti-6Al-4V to the material choices, with the mill rows above.
* Move the sensitisation range to Atlas's 425–850 °C.
* Add notes D6–D9.
* Use `MFD_MAT`'s expansion tables in the Fabrication tab.

## 3. Wall thickness by position and use; temperatures along the system

* **Positions (Nippon Steel 2003, production cars).** Table layout garbled, so the assignments are approximate.

  | Position | Temperature | Materials used |
  |---|---|---|
  | Manifold | 750–950 °C (1382–1742 °F) | 409L, 430J1L, 444-type, 429, 304 |
  | Front pipe | 600–800 °C | 409L, 436L, 430J1L |
  | Centre pipe | 400–600 °C | 410, 409L, 430 |
  | Main muffler | gas ≤ 400 °C (752 °F); condensate on short runs | 436L / 436J1L |
  | Tail pipe | coolest | aluminized carbon steel, or 409/430/436/304 for looks |
  | Flex pipe | — | 304, with XM15J1 or 316L for salt |

  Motorcycle muffler gas rose from 500 to 900 °C (932 to 1652 °F) after the 1998 rules.
* **Turbo.** Critical cast-manifold locations run 750–850 °C, with thermal-shock peaks near 900 °C (Unimore 2023,
  already in the repo). The model 321 manifold assumed 800/700/600 °C from inlet to outlet (MDPI).
* **Glow.** Steel glows "just visible red" at about 525 °C (977 °F), the Draper point. Dull red is about 700 °C
  (1290 °F) and dull cherry about 800 °C (1470 °F) (Stirling 1905 table, via Wikipedia). A header glowing on the
  dyno is therefore above about 525–700 °C at the skin: past 409's continuous limit, and inside the 304/321 sigma
  and sensitisation windows.
* **Walls (makers).**
  * Burns: 16 ga 0.065 in (1.65 mm) 304 for street and endurance; 18–20 ga 0.049–0.035 in (1.24–0.89 mm) for drag,
    with 18 ga near the flange when using 20 ga, against vibration fatigue; 16 ga 321 for turbo; 321 for continuous
    high heat; 625 for extreme heat. Burns also says commercial-grade titanium headers "cracked repeatedly under
    heat cycling" (maker's claim).
  * Allard: 3.0 mm (0.118 in) minimum for a turbo log (already in the page).
  * Race motorcycles: Inconel at 0.7 then 0.5 mm (0.028/0.020 in) replaced titanium at about 1 mm (0.039 in) for
    durability (High Power Media 2010). The article's "12 % lighter" for 0.5 mm Inconel against 1 mm Ti does not
    match density alone, which gives about 6 % (derived).
* **Racing bodies.** No wall rule from NHRA, SCCA or FIA was found.

**Proposed change.**
* A wall hint by position and use, from Burns and Allard, tagged maker's claim.
* For glowing parts, tie the colour scale to D1 so a user can judge a dyno photo.

## 4. Turbo manifolds

* **Cast vs fabricated.** SG iron is satisfactory to about 850 °C (1562 °F) and Ni-resist to 1000 °C (1832 °F). Turbo
  petrol engines are moving to fabricated steel (just-auto 2000, trade article; unverified).
* **Alloy.** Burns: 304 suffers carbide precipitation and intergranular corrosion above about 1400 °F (760 °C); 321
  suits most turbo builds; Inconel for higher EGT. A diesel builder runs sch 10 304 (0.109 in, 2.77 mm) and 0.065 in
  321, both "holding up" (forum). A forum respondent says 321/347 give full benefit only after a 1650 °F (899 °C)
  4 h heat treatment. Rolled Alloys gives a 1550–1650 °F stabilising anneal for service to 1600 °F (871 °C).
* **Weight.** 321H creep strength falls to 10 MPa at 700 °C (above; D4). Support the turbo from the turbine inlet
  flange or the centre housing (Precision), or with a pivoting rod-end brace (SINCO). Both are already cited in the
  page.
* **Wastegate.** Use a double-slip joint and a supported gate (Burns). No cracking statistics were found.
* **Expansion joints and bellows.** Bellows fail by excess deflection, torsion, vibration fatigue, corrosion and
  being sprung to make up misalignment (US Bellows, maker). Exhaust decouplers failed from road salt (Special
  Metals 2004). A forum engineer puts bellows life in exhaust service at about a year (unverified).
* **Studs.** See the fastener rows (D13).
* **Gaskets.** Taylor HTR metal fibre is rated 1200 °F (649 °C) and its carbon-felt/steel-core type 2000 °F
  (1093 °C) (maker's claims). No independent MLS stainless or Inconel turbo-gasket rating was found.

## 5. Mounting

* **Tube weight** (derived, `tube_weight_per_length_derived.csv`): 9 materials × 12 OD × 9 walls. Example: a
  1.2 m (47 in) span of 3 in × 16 ga 304 weighs 36 N (8.2 lbf) before any muffler.
* **Static span** (derived). Steam-pipe support rules allow 2.5 mm (0.1 in) sag and 15.86 MPa (2,300 psi) bending
  (wermac, attributed to ASME B31.1 Table 121.5). On that basis a 2½–3 in 16 ga tube could span about 5.8–6.4 m
  (19–21 ft). Static sag never governs an exhaust; the modal check the page has does.
* **Isolators.** Data is already in the repo: silicone 200–260 °C, PU 80–93 °C, mesh to 300–600 °C, and Enidine's
  rule f_n = f_excitation ÷ 3. No OEM rubber hanger stiffness in N/mm was found. SAE 2012-01-0803 (cord-reinforced
  hangers) gives no numbers in its abstract.
* **Engine movement.** No dynamic roll figure (degrees or mm) was found; Eng-Tips gives only static installation
  angles of 3–5°.
* **Flex placement.**
  * Put the flexible joint axes on the line through the roll centre in side view (US 6378645).
  * Place a spring-loaded ball joint's pivot "on or very close to the roll centre" (US 5463194).
* **Joints.**
  * V-band torques: bands 6–18 N·m (53–159 in-lb) (NORMA, Oetiker); 10–14 ft-lb dry (Ace).
  * Standard profile clamps are rated to 400 °C (NORMA).
  * Donaldson's sliding-clamp joint leaks at most 0.5 L/min at 0.3 bar (4.4 psi). It needs at least 20 mm (0.79 in)
    insertion, typically 35 ± 15 mm, with female ID = male OD + 0.5 mm (0.020 in), and takes "a few degrees" of
    misalignment.
  * Flex connector: no pre-load of any kind (New Flyer).
  * No life data for slip or ball joints was found.

**Proposed change.**
* Print the load at each hanger (D18).
* Add the flex-placement note and the V-band rating to the build sheet (D14, D15).
* Add a field for engine movement, left to the owner (no source).

## 6. Heat management

* **Maker tests (Heatshield Products).**
  * On a 1996 Caprice, the pipe outer surface read 547 → 136 °F (286 → 58 °C) once wrapped and sleeved. That is the
    insulation's outer surface, not the steel. The floor reading was 90.3 → 82.9 °F with all products.
  * Torch bench, floor reading: bare 258 °F (126 °C); with a ¾ in (19 mm) air-gap shield 137 °F (58 °C); with an
    inner floor liner 126 °F; with both 96 °F (36 °C).
* **SAE 973123 trends.** Thicker and denser shields are better, with diminishing returns. Cold-face emissivity matters
  more than hot-face emissivity. A gap near the cold face is better, and airflow helps (abstract; no numbers).
* **Aluminized steel** reflects up to 80 % of radiant heat below 427 °C (800 °F) (maker).
* **Tube life under wrap.** No controlled data exists. The positions are:
  * Kooks: wrapped parts not covered; heat-caused fatigue excluded; ceramic coating allowed but not covered.
  * Hooker: wrap voids the warranty.
  * Stainless Works: racing and excessive heat excluded.
  * Owner reports: from one track day to more than 10 years without damage (GRM thread).
  * Century: a dealer's opinion, no test.
  * Physics already in the repo: steel under one wrap layer runs about 100 °C (180 °F) hotter, which pushes thin
    304 or 409 past D1 sooner.
* **Part limits and clearances.**
  * TPE CV boot −40 to 140 °C (−40 to 284 °F) (Trelleborg).
  * GM 2000 P-chassis: fuel lines 12 in (305 mm) or a metal shield; brake hoses 2.0 in (51 mm).
  * The earlier near-part table (wire, brake fluid, fuel tube, boot elastomers, plastics) stands.
* **Gaps.** No shield maker gave a standoff-versus-temperature table. No floor-pan paint or undercoat limit was found.

## 7. Corrosion

* **Condensate** (Nippon Steel 2003). Condensate collects in mufflers on short runs and concentrates over repeated
  start/stop. Measured samples: pH 8.1–8.4, with Cl⁻, SO₄²⁻, CO₃²⁻, NH₄⁺. Chromium and molybdenum suppress
  pitting. Ti-alloy pit depth was 29.5 µm against 26.4 µm for SUS436 in JASO M611 (Nippon Steel 2026).
* **Chloride SCC** (SSINA). Immersed 304 and 316 rarely crack below 60 °C (140 °F). Evaporation cracks them at lower
  temperatures, and 10 ppm Cl⁻ has been enough. 439 and 444 did not crack in boiling NaCl, LiCl or MgCl₂. Atlas
  says about 50 °C for hot water with trace chloride.
* **Heat tint** (summary item 9). AWS D18.2 colour #3 corresponds to about 50 ppm O₂. With chart colour on the
  bead, the HAZ pitted 10–50× more than the bead (ISPE 2024). Purge until the root is below about 250 °C (482 °F)
  (TWI).
* **Pickling and passivation.**
  * Atlas: ≥ 16 % Cr: 15–25 % HNO₃ + 1–8 % HF at 20–60 °C for 5–30 min. < 16 % Cr (409): 10–15 % HNO₃ + 0.5–1.5 % HF.
    Passivate in 20–50 % HNO₃ for 30–60 min.
  * Use pickling paste for weld tint.
  * The acids are highly toxic, HF especially.
* **Aluminized stainless (409/439).** Above 800 °F (427 °C), the diffused coating protects against hot wet salt.
  Pitting at least doubles after an 800 °F soak. One week of the maker's test is about one year in a severe salt
  climate (Cleveland-Cliffs).

## 8. Titanium and Inconel fabrication

* **Titanium** (TWI/TIG 1999 handbook; Fabricator 2008/2023).
  * Purge to less than 20 ppm O₂, or 10 volume changes.
  * Argon of at least 99.995 %.
  * Torch, trailing and backing flows by gauge: for example 0.060 in (1.5 mm) with filler is 15/40/5 cfh
    (7.1/18.9/2.4 L/min) at 120–130 A.
  * Post-flow until the weld is below 800 °F (427 °C); some codes say 500 °F (260 °C). The earlier brief has 520 °C.
  * Interpass up to 500 °C.
  * Matching filler (Gr 2 on Gr 2); Ti-6Al-4V ELI filler for 6-4. Filler is needed above 0.010 in (0.25 mm) wall.
  * Square butt to 1 mm (0.039 in).
  * Clean with acetone or IPA, never methanol.
  * Colour acceptance: silver to straw acceptable; dark blue doubtful; light blue, grey and white rejected.
  * Formability and thickness limits for bending Ti tube were not found.
* **Nickel alloys** (TWI JK108; Special Metals).
  * Interpass ≤ 250 °C (482 °F).
  * Heat input ≤ 2 kJ/mm (≤ 1 for 718).
  * No preheat.
  * Remove S, P, Pb, B and Bi sources (markers, oils, fuel gas). TWI says not to use thermal crayons for interpass
    on nickel alloys.
  * Filler: 625 on 625; 718 (ERNiFeCr-2) on 718.
  * 625 stress relief is about 790 °C (1454 °F) for 4 h.
  * 718 can be welded and then aged directly.

## 9. Checks and build-sheet notes, and cheap owner measurements

The checks D1–D20 are in `validation/durability/proposed_checks.csv`, each with trigger, threshold, source, tag and
confidence. The most valuable are D2/D3 (restraint and leg flexibility), D4 (creep under turbo weight), D1 (limits
for every alloy, using the steel temperature under any wrap), D19 (625 expansion) and D13–D15 (fasteners, V-bands,
flex fitting).

**Owner measurements** (calibrate the skin model, D1, D13 and the wrap penalty):
1. **Points.**
   * primary 50 mm (2 in) from the flange
   * primary just before the merge
   * collector
   * 300 mm (12 in) after the collector
   * muffler shell
   * tailpipe
   * the hanger tab next to the grommet
   * the nearest brake hose, CV boot or floor pan
2. **Tools.**
   * A type K thermocouple held by a stainless shim under a hose clamp, logged.
   * Temperature-indicating sticks as a cross-check, used as TWI describes: one-shot; mark several sticks; read
     melted versus unmelted.
   * IR guns read low-emissivity surfaces hundreds of degrees low (earlier note). Use one only on a dab of
     high-temperature black paint (ε about 0.93).
   * Don't put crayons on nickel alloys before welding.
3. **Runs.** A 15 min idle soak, 10 min steady cruise, and readings straight after a full pull. On a turbo car, also
   after the hardest run. Log rpm and MAP.
4. **Wrap.** If wrapped, read under the wrap at one point (thermocouple slipped under before wrapping) and on the
   outside.
5. **Cold and hot length** (optional). Scribe two punch marks 500 mm (19.7 in) apart on a straight run and measure hot
   and cold with a steel rule, to check `heatGrowth`.

---

## What could not be found or verified
* ~~304/304L hot yield~~ (closed in pass 2: Jacquet / Rolled Alloys tables). Fatigue versus temperature: ~~304~~
  (pass 2: Conway isothermal LCF at 650 and 816 °C, plus 316); 321 and 441 still open (pass 2 has ferritic pipe
  thermal-fatigue lives for 444/429 only).
* ~~625 hot strength and creep~~ (pass 2: Haynes sheet tables). ~~Ti grade 1/2 hot strength~~ (pass 2: Rolled Alloys
  grade 2 typical to 450 °C). 6061 at temperatures other than 150 °C: still open.
* Rolled Alloys' 321 creep table (the extraction looked column-shifted, so it was not used).
* The Aperam K41X PDF datasheet: its URL was not on the fetch allowlist, so not retrieved.
* Engine roll and movement amplitudes under torque: partly closed in pass 2 (Honda mount travel −8 to +6 mm in city
  driving, −18 mm peak; no roll angle). OEM rubber hanger stiffness in N/mm, and maximum hanger spacing used by makers:
  still open.
* Measured skin temperatures along a full system at load: the Pontiac G6 thesis (48 locations) and Linköping thesis
  show figures only. SAE 2009-01-0013 and 2018-01-1436 numbers (abstracts only).
* Thermocouple data comparing a naturally aspirated header with a turbo manifold on the same engine.
* Wrap-induced corrosion or cracking measured in a controlled test. Heat-shield standoff tables. ~~Floor-pan paint and
  undercoat limits~~ (pass 2: Ford BBLB 2025 keeps them 8 in / 203 mm away and requires 371 °C / 700 °F parts within
  4 in).
* Life and leak data for slip and ball joints. V-band misalignment tolerances in degrees. Independent turbo gasket
  ratings (MLS stainless or Inconel).
* Wall rules from racing bodies (NHRA, SCCA, FIA).
* The AWS D18.1/D17.1 colour charts themselves (paywalled). Time to 475 °C embrittlement for 439/441 at exhaust
  temperatures. Sigma formation times.
* The TWI case study's root cause (truncated). Full texts of SAE 2007-01-0564, 2016-01-0374, 2026-26-0488,
  2003-01-1649 and 2004-01-0858 (abstracts only).
* Left for the next pass: Outokumpu's high-temperature handbook (pass 2 read only Outokumpu's global-standards
  tables), Sandvik, an ASM handbook summary of exhaust failures, and University of Michigan and Tenneco papers on weld
  fatigue. See also "Could not find or verify (pass 2)" at the end.

## Sources opened
All in `validation/durability/sources.csv` (71 entries with URL and what was read), plus the repo notes listed at the
top.

---

## Follow-up 2026-11-23 pass 2 (temperatures, fatigue, hot strength, mounting, heat protection, finish)

New data in `validation/durability/`: `temperatures_by_station.csv`, `pass2_hot_strength.csv`, `pass2_tmf_fatigue.csv`,
`pass2_derived.csv`, `pass2_heat_protection.csv`, `pass2_corrosion_finish.csv` and `proposed_checks_pass2.csv`. The 40 new
sources are appended to `sources.csv`. Tags are as above. No tool code was changed.

### One-page summary for the fabricator (ranked)

1. **A tie that stops growth gives a header a life counted in cold starts** — *new check* (D2/D22), S. Mill fatigue
   data for 304 at 650 °C (1202 °F) and 816 °C (1500 °F) turn the restraint check into a number of heat cycles.
   * Suppose a collector or brace holds a runner fully while it heats 500 °C (900 °F) above the cold part. The strain is
     0.92 %, which gives about **1,800 cycles at 650 °C and about 640 at 816 °C** (derived from Conway's tables).
   * At half restraint the strain is 0.46 %, which gives roughly 9,000 and 2,400 cycles.
   * Every cold start, or every hard pull followed by a cool-down, is one cycle. Daily driving is about 365 cycles a
     year.
   * Ferritic exhaust pipe tests in OEM steel reports cracked in **400–1,600 cycles** with only 20–30 % restraint at
     880–950 °C (1616–1742 °F). Raising restraint from 20 % to 30 % cut life by about 2.4×.
   * So real hot-end life is shorter than the isothermal estimate. The page should print the estimate with that
     warning.
2. **Gas temperature falls along the pipe at a rate that depends on flow** — *new feature* (D21), M. The excess over
   ambient decays as exp(−x/L), where L = ṁ·c_p ÷ (U·π·D). Using the page's own heat-transfer chain (Dittus–Boelter ×
   CAF 2.5 inside, an assumed outside coefficient), L comes out at:
   * about **2.5 m (8 ft) at idle**;
   * about **4 m (13 ft) at a 20 g/s cruise**;
   * **12–17 m (38–57 ft) at full load** (derived).

   Worked example: a 600 °C (1112 °F) collector with 3 m (10 ft) of pipe to the muffler gives about 300 °C (570 °F)
   at the muffler inlet at cruise. That is near the Quick tab's assumed 650 °F (343 °C), which can now be labelled
   "derived, cruise" instead of "no source". Pass 1 of the source audit found no measured cruise main-pipe
   temperature, and this pass found none either with distances. The only open steady-cruise gas reading with a stated
   speed is **612 °C (1134 °F) in the manifold at 34 mph (55 km/h)** (NHTSA test via UW).
3. **OEM clearance numbers** — *new check* (D24), S. Ford's 2025 General Body Builder Layout Book gives four rules:
   * No undercoat or paint within **8 in (203 mm)** of any exhaust part.
   * Anything within **4 in (102 mm)** without Ford shields must withstand **371 °C (700 °F)**, or **482 °C (900 °F)**
     near the catalyst, in normal operation.
   * Added wiring at **6 in (152 mm)**, or shield it.
   * Extensions in the same diameter, gauge and material, with extra isolators and no rigid body ties.

   GM vans: fuel lines 12 in (305 mm) or a metal shield; brake hoses 2 in (51 mm). Radiant flux from a long pipe falls
   only as 1 ÷ distance. From a 2½ in pipe at 600 °C the flux is **6.2 kW/m² at 4 in** and 2.4 kW/m² at 12 in; full
   sun is about 1 kW/m² (derived).
4. **Hot yield for every common alloy, from tables** — *new data* (D1, D3), S. Typical 0.2 % yield:

   | Alloy | Yield at stated temperature |
   |---|---|
   | 304 | 105 MPa at 650 °C; 90 at 815 °C (15.5 / 13 ksi) |
   | 409 | 86 at 649 °C; 30 at 760 °C |
   | 439 | 83 at 650 °C; 32 at 761 °C |
   | 625 sheet | 380 at 649 °C; 371 at 760 °C; 204 at 871 °C |
   | Ti grade 2 | 90 at 400 °C (13 ksi), against 345 at room temperature |

   Above about 700 °C the ferritics have a third of 304's yield. 625 keeps about three quarters of its room-temperature
   yield to 760 °C.
5. **Crack starters are weld toes and thickness steps** — *new check* (D23), S.
   * Honda's motorcycle exhaust durability work found the weld bead toe most vulnerable, with high thermal stress at
     the pipe-to-manifold weld. The fatigue limit at temperature is about half the room-temperature value.
   * A 321 duct with a 4.2 mm flange butt-welded to a 1.4 mm tube failed in fatigue at that weld. The fix was to bevel
     the thick part.
   * Nippon Steel's strain maps put the compressive strain peak in the collecting chamber. On their bench the
     collector ran at about 750 °C while the head flange stayed at or below 400 °C.
   * Flag big wall steps. Keep bungs and braces off the collector and the first 100 mm (4 in) of a primary (the 100 mm
     is a proposal).
6. **304 sheds scale when cycled hot; ferritics don't** — *build-sheet note* (D26), S. After 564 cycles at 816 °C
   (1500 °F), 304 lost 21.8 mg/cm² (spalling) while 409 gained 1.5 and 439 gained 0.22. In a hot-salt test, 409 lost
   143 mg/cm² and 439 lost 54 (Cleveland-Cliffs). For glowing or turbo parts that cycle, suggest 321/347, 439/441 or
   625.
7. **Wire classes** — *new check* (D25), S. ISO 19642-1: A 85, B 100, C 125, D 150, E 175, F 200, G 225, H 250 °C. PVC
   is A–B, XLPE C–D, silicone or FEP 200 °C, PTFE 250 °C. FMVSS 106 tests hydraulic brake hose at 146 °C (295 °F); it
   is a test, not a service rating.
8. **Heat tint, what a small shop can do** — *build-sheet note*, S.
   * Blast with clean glass bead or alumina; never steel shot. Blasting needs minimal PPE and leaves no chemical
     waste, but it does not restore the chromium-depleted layer.
   * Pickling paste does: apply below 40 °C (104 °F), wash off within 15–30 min, then rinse. Neutralise the rinse
     water to about pH 9.5 and treat the sludge as hazardous waste.
   * Brushing does not guarantee removal of the depleted layer. Citric-based passivation is the least hazardous.
   * Send large parts to a tank pickler (Euro Inox).
9. **Creep and weld factor for hot sustained loads** — *note* (D4, D27), S. Outokumpu confirms the 321H creep figures,
   and 409 ruptures at only 22 MPa in 1,000 h at 704 °C. The B31.3 general weld strength reduction runs from 1.0 at
   510 °C (950 °F) to 0.5 at 815 °C (1500 °F), for sustained load only. Low-carbon filler on 304/316 is reported as a
   poor choice for creep service (secondary summary). This adds to D4 when a turbo hangs on the manifold.
10. **Mounting numbers are still thin** — *needs an owner measurement*. Honda measured engine-mount travel of **−8 to
    +6 mm** on a small car in city driving, and up to **−18 mm** (0.7 in) at the rear mount in a hill-start tyre skid.
    That is an order of magnitude for flex-joint travel at the flange. No exhaust hanger catalogue with N/mm, no
    hanger-spacing rule from muffler makers, and no flex-joint movement rating were found. The MEIC 2014 model's
    exhaust had 11 modes below 50 Hz (5.6–49 Hz), with idle excitation at 22–28 Hz.

### P2.1 Temperatures along real systems

**Findings.** `temperatures_by_station.csv` holds 23 rows.
* **Paywalled, not retrievable:** the Colwell–Biswas six-vehicle constant-speed study (SAE 2009-01-0013) and the
  Fournier MVFRI four-vehicle under-hood report (SAE 2007-01-1393). Both are the right data, but only their abstracts
  could be read.
* **Open sources with stations give distances or values, not both.**
  * Bannister and Taylor (Bath/Mahle 2014): stations at 0, 120, 490 and 790 mm from the head (0, 4.7, 19.3 and
    31.1 in) on a tubular manifold, with values in figures. Their model was within +1.7 / −0.8 / −0.6 % downstream.
  * Honda 2017: header stations at 200 / 300 / 400 mm on a 399 cc twin at 9,000 rpm WOT, with figures only.
    Surfaces near the engine or catalyst exceed 500 °C (932 °F).
  * Leeds 2005: catalyst inlet 300–500 °C on an urban cycle; downpipe metal settles at 100–120 °C.
  * Nippon Steel bench: collector about 750 °C, flange at or below 400 °C.
* **Correlation accuracy.**
  * Durat et al. (2013, idle, Re 9,400–12,000): Meisner–Sorenson was the best match, Shayler and Depcik–Assanis were
    close, and Gnielinski read low. No single correlation covered the whole warm-up.
  * Near the valve the measured heat transfer was 20–30× fully-developed pipe flow (Spyrounakos 2025, single-cylinder
    diesel). Downstream values are usually below 10.
  * The page's CAF menu (2.5 whole system, Wendland 2.3 / 3.0 / 1.6) matches this.
* **Turbo.** Only an envelope is available: about 1,050 °C before the catalyst and about 650 °C after it (BMW data as a
  TEG model input), and a 930 °C turbine-inlet limit (repo). No open turbine-in/turbine-out pair at a stated
  operating point was found.
* **Diesel rows are kept for scale only.** They run about 300 °C cooler than gasoline at the same place, and from no
  load to full load the inlet gas rose 178 → 579 °C (generator).

**Decay law (derived, `pass2_derived.csv`).** T(x) − T_a = (T₀ − T_a)·exp(−x/L), with L = ṁ c_p ÷ (U π D).

| Case | Flow | 1¾ in (44.5 mm) | 2½ in (63.5 mm) | 3 in (76.2 mm) | Excess left after 3 m (10 ft) |
|---|---|---|---|---|---|
| idle | 5 g/s | 2.8 m (9.3 ft) | 2.5 m | 2.5 m | 30–35 % |
| cruise | 20 g/s | 4.7 m (15.3 ft) | 4.0 m | 3.8 m | 45–52 % |
| full load | 120 g/s | 17.4 m (57 ft) | 13.2 m | 11.7 m | 77–84 % |

Assumptions: air properties at 600 K; outside coefficient 20 / 45 / 60 W/m²K for idle / cruise / full load; CAF 2.5. L
grows roughly as ṁ^0.2 when the inside film dominates and as ṁ when the outside does, so the outside value matters
most at full load. **Scatter cannot be stated:** no open dataset gave temperatures at known distances at steady state.

**What the tool does today.**
* `calcSkin` (web/index.html ~19609) already marches gas temperature along one tube with CAF and wrap.
* The sound model uses single gas temperatures (`f-egt`, `t-egt`, `s-egt`, `s-ttip`). The Quick drone uses 650 °F.
* Whether calcSkin's output feeds the sound speed per segment: not checked.

**Proposed change (D21).** Run calcSkin's march over the whole route at the user's flow (from rpm, displacement and an
idle / cruise / WOT load choice), and use the local temperature for each segment's sound speed. Accept measured
stations to override it. Label the 650 °F as "derived cruise estimate".

**Validate.** Use the owner thermocouple runs (§9) at the collector, 300 mm after it, and the muffler inlet at a
steady 2,000 rpm cruise. Fit L and compare it with the table above.

### P2.2 Support for the two calculated checks

* **Restraint (D2): supported in mechanism, now with a life number.**
  * Nippon Steel confirms that restraint ratio drives life. Their bench strain maps show compressive strain
    concentrating in the collector.
  * Nisshin: raising restraint from 20 % to 30 % at 200–900 °C cut life from about 940 to about 410 cycles.
  * Conway's isothermal strain-controlled data for 304/316 fit Δε% = 21.48 N^−0.421 at 650 °C and 26.80 N^−0.523 at
    816 °C (log-sd about 0.25; derived).
  * The thresholds themselves stay "calculated here". No published allowable strain per cycle for exhaust headers was
    found.
* **Leg flexibility (D3): still calculated.** The physics stands, and 304's yield is now sourced. No FE study of a
  tubular header with measured crack positions was found in open text. The MDPI 2025 and IIETA 2023 manifold models
  have no measured cracks, and the IIETA stresses (3,699 MPa) are not physical, so they are not used.
* **Failure cases.**
  * Weld toe: Honda motorcycle exhaust; naval 316L turbine exhaust; carbon-steel pipe flange.
  * Flange-to-tube thickness step: 321 bleed duct.
  * Collector: Nippon Steel.

### P2.3 Hot strength and fatigue tables

* **Closed from pass 1:**
  * 304/304L hot yield (Jacquet and Rolled Alloys, identical typical tables).
  * 625 hot strength and creep (Haynes sheet tables).
  * Ti grade 2 hot strength (Rolled Alloys typical table, to 450 °C).
  * 409 and 439 short-time hot yield and rupture (Cleveland-Cliffs).
* **EN minimum Rp0.2 at 100 / 200 / 400 °C** (Outokumpu): 1.4301 157 / 127 / 98 MPa; 1.4541 176 / 157 / 125; 1.4509
  230 / 210 (to 200 °C). Design minimums run about 60–75 % of typical values.
* **Fatigue versus temperature:** isothermal LCF only (Conway). Honda gives "about half of RT" for the
  high-temperature fatigue limit.
* **Weld factors:** B31.3 general W runs from 1.0 at 510 °C to 0.5 at 815 °C. It applies to sustained load on
  longitudinal welds, not to thermal (displacement) stress range. No thin TIG butt or fillet joint fatigue reduction
  factor for exhaust tube was found.

### P2.4 Mounting

* **Engine movement at the mounts** (Honda 2007): −8 to +6 mm in city driving on a small car; up to −18 mm (0.71 in) at
  the rear mount of a medium car in a hill-start skid. Sao Paulo roads gave about 10× the large-displacement events of
  Boston. The flange moves by a similar order, set by the geometry (not measured).
* **Mode list** (MEIC 2014, exhaust with powertrain): 11 modes from 5.64 to 49.25 Hz; 22 within 200 Hz. The design
  aim is clear of 22–28 Hz idle, with hanger force below 5 N. Hanger Z stiffness was studied from 30 to 300 N/mm. The
  ADDOFD method picks hanger nodes with the lowest average driving-point displacement over the modes below 200 Hz
  (MEIC; Fouzi, abstract).
* **Not found:** OEM rubber hanger N/mm catalogues; makers' hanger-spacing rules (Borla's guide says only "factory
  hangers, 12 ft·lb"); flex-joint movement and life ratings (Vibrant's sheet gives materials only).
  `HANGERS` stiffness stays class C (source audit P2.5).

### P2.5 Heat protection

See summary items 3 and 7 and `pass2_heat_protection.csv`.
* The Ram chassis-cab notes give no distances, only "never remove OEM heat shields".
* Isuzu's article points to its body-builder guide; not retrieved.
* Ford Transit 2022 manual: the URL was not on the fetch allowlist; not retrieved.
* The printed-plastics limits already sit in the source audit P2.8 (rows P01–P09) and are not repeated here.

### P2.6 Corrosion and finish

See summary items 6 and 8 and `pass2_corrosion_finish.csv`. Muffler-condensate pit depths by grade remain
figures-only (Cleveland-Cliffs 409 and 439 sheets).

### Sources opened this pass

40, listed in `validation/durability/sources.csv` from `S_UW_VEHFIRE` onward. Opened but not usable:
* Dybala (KONES 2012): already in the repo.
* Spyrounakos 2025: already cited.
* Unibo 2025 T4 model: no measured values.
* Polimi 2019: cold turbine rig.
* DOT 1978 Buick turbo report: the OCR is unreadable.
* MDPI Energies 2022 and 2018: no values in text.
* Rakosi 2015: diesel, figures only.
* Copernicus AMT 2021: no exhaust temperatures.
* American BOA (SlideShare): no ratings.
* Isuzu upfitter article: no numbers.
* Prysmian: used for materials only.

Not retrieved:
* SAE 2009-01-0013 and 2007-01-1393 (paywalled; abstract only).
* Chalmers thesis (site error).
* Ford Transit 2022 manual, the J-STAGE hanger paper and an IUST hanger PDF (allowlist or robots).
* The JEGS installation PDF (site error).
* PubMed motorcycle burn paper (captcha).

### Could not find or verify (pass 2)

* A steady-state gas temperature dataset with distances from the valve, for a gasoline car at a stated cruise speed
  and load. Colwell–Biswas and Fournier hold it, but both are paywalled. Turbine-inlet/outlet pairs at stated
  points.
* TMF (out-of-phase) life data for 304/321/441 tube, as distinct from isothermal LCF. A published allowable strain
  range per cycle for headers.
* Thin-wall TIG weld fatigue reduction factors.
* Hanger stiffness catalogues (N/mm) and hanger spacing rules. Flex-joint movement and life ratings. Typical first
  bending mode measured on a full car system.
* Heat-shield standoff-versus-temperature tables, and measured radiated heat against distance from a pipe (only
  derived here).
* Muffler condensate life by grade (figures only).

---
