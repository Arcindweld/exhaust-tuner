# From design to a buildable, orderable, weldable system (research, 2026-11-23)

Scope: stock mandrel bends and other stock exhaust parts, cutting and fit-up geometry, welding facts for a build sheet,
3D-printed tack jigs near the arc, and drawing / cut-list conventions. Every number below comes from a page opened in
this session (named beside it) or from the tool's own Parts data, which itself cites makers' pages. "Worked here" marks
arithmetic done for this note. Inches and millimetres are both given; a bracketed figure is only a conversion.
Data files: `validation/parts-data/` (see its README). No tool code was changed.

Tags: **verified** = read on the page named; **maker's claim** = the maker's own statement, untested; **derived** =
worked here from sourced inputs (method shown); **unverified** = not found in a source opened.

---

## One-page summary for the fabricator

What the tool already does well: the Parts tab carries about 1,520 stock bends (JMD, Vibrant, Stainless Bros,
SPD, Ace, Stainless Headers / RaceMufflers, Ticon, Cone, HPS, Ultimate) with OD, wall, CLR, angle and legs; the cut
list (`cutList`, web/index.html ~17079) already matches each bend to a stock bend of the same OD (±0.011 in) and CLR
(±0.03 in or 1 %), bins several cut pieces into one stock bend with 1.6 mm (1/16 in) kerf, and warns when no stock
bend exists at that radius, naming the nearest stocked radii. The pie-cut calculator is complete (cut angle, piece
lengths inside/centre/outside, a wrap template, Hooper 2-K loss). The jig generator keeps cradles off weld joints
(page default 20 mm gap, so each block edge sits at least 10 mm, 0.39 in, from a joint) and has a maker-sheet HDT
table for 40+ filaments. What is missing is mostly the *why not*: material rules, heat rules and tolerances.

Ranked changes (benefit first; effort S/M/L):

1. **Weld heat keep-out for printed jigs: tack only, and keep plastic 15 mm (0.6 in) from any joint; never run the
   full weld in a printed jig** — *rule change + new check*, S. A thin-plate heat-flow estimate (derived, below) puts
   ASA's 100 °C HDT 11–16 mm (0.43–0.61 in) from a 5 mm tack on 16 ga 304, but 50–100 mm (2–4 in) from a full
   girth weld. That agrees with the one published practice found: tack in the fixture, keep contact points out of
   the heat-affected zone, finish off the fixture (The Fabricator / Markforged, 2018). The page's 10 mm per side is
   below the tack figure for ASA and PC at ordinary heat inputs. Raise the default to 30 mm total gap (15 mm per
   side) for ASA/PC, allow 20 mm for PAHT-CF/PPS-CF, print "tack only" on the jig sheet. Needs one owner check
   (temperature crayon or thermocouple at 10/15/25 mm from a tack).
2. **Material-aware stock matching** — *new check*, S. `matClass` (web/index.html ~17071) lumps 304, 321, 316 and
   409 together as "ss" and Inconel as "?" so a 409 build silently gets 304 bends marked as the same material, and a
   321 header can be filled with 304 bends without a flag. Split the classes (304/316, 321, 409/ferritic, Inconel,
   Ti, Al, mild/aluminized) and flag a mix with the filler it needs (304↔mild or 409: ER309L; 321: ER347). There
   are **no 409 bends in the tool's data at all** (derived from the data, below).
3. **"This combination is not a stock part" table** — *new data + new check*, S. From the regrouped data
   (`bend_availability_matrix.csv`): Inconel 625 bends exist only at 45° and 90° (1.5–4 in), no 180°; titanium
   180° bends only from 1.5 to 3.0 in OD; titanium and 321 top out at 5 in, 45°/90° only above 4 in; 6 in exists only
   in 304 at 45°/90°; 316 bends are only tight 90° elbows (CLR 1.0–2.0 in on 1.5–2.5 in OD). A 5 in 304 180° exists
   (Vibrant 2659, 14 ga, 7.5 in CLR) but is not in the tool yet. Show these limits before a route is drawn.
4. **Build-sheet welding block** — *new feature*, M. Print per joint: base pair → filler (table in §4), purge target
   (stainless ≤ 0.1 % O₂ = 1,000 ppm; titanium < 20 ppm, HFT), purge flow (about 10 L/min, 21 CFH, small volumes),
   torch gas and cup (stainless 12 L/min / #12; titanium 14 L/min / #18 plus trailing shield), fit-up (square ends,
   zero gap, high-low ≤ 15 % of wall, 0.010 in on 16 ga) and the titanium colour chart. All sourced below.
5. **Tolerance line on every cut list** — *new data*, S. Print the tube's own tolerance so the fabricator knows what
   "exact" means: ASTM A554 OD ±0.011 in (0.28 mm) for 1.5–2 in at 16 ga, ±0.014 in (0.36 mm) for 2.5–3.5 in,
   wall ±10 %, and thin-wall ovality allowed at twice the OD spread for walls ≤ 3 % of OD (16 ga at 2.17 in OD and
   up, worked here). One OEM exhaust-tube spec allows ±1/8 in (3.2 mm) linear, ±1/2° angle, ±1° rotation (Kalmar
   ESN-0043, 2004): a realistic target for a hand-built system.
6. **Weld-shrinkage allowance input on the cut list and pie cut** — *new feature + needs an owner measurement*, S.
   No published shrinkage figure for a square-butt TIG joint in thin-wall tube was found. TWI's general plate
   allowance (1.5–3 mm per 60° V butt) does not apply to zero-gap autogenous or light-filler joints. Add a "per joint"
   allowance field (default 0) and a 3-joint test-coupon procedure (§3) to fill it.
7. **Metric OD warning** — *new check*, S. The tool's matcher accepts ±0.011 in, so 38, 50.8, 54, 57, 60.3, 63.5, 70,
   76.1, 89 and 101.6 mm tubes find inch stock; 42.4, 45 and 48.3 mm tubes never will (1.669, 1.772, 1.902 in, worked
   here). Say so and point to a metric supplier. EU/UK stock seen: titanium 38–102 mm (15/30/45/90° only, turbozentrum),
   UK 1.5D 90° 1.5–3 in and 1D 3.5–4 in (Longlife, trade only), UK custom 304 bends sold by OD/SWG/CLR (Good
   Fabrications).
8. **Order list: U-J bends** — *new data*, S. Vibrant's U-J bends (a 180° then a 45° then a straight, legs A/B/C)
   in 304 and aluminized, 1.5–4 in, are a cheap source of two bends at one CLR; their legs and CLRs are in
   `bend_catalogue_additions.csv`.
9. **Slip-joint and flex rules** — *new check*, S. Stainless Headers slip joints engage 2 in (51 mm) (4 + 4 − 6 in,
   derived); Ace interlock flex: 800 °C (1,472 °F) max, 3° bend at 4 in long, 9° at 10 in (maker's claim). Vibrant says
   its braid-lined flex is not for forced induction (maker's claim). Warn on a turbo build using braid-lined flex, or a
   flex asked to take more angle than its rating.
10. **Fix a duplicate element id** — *bug found while checking*, S. `id="pc-out"` is used twice: the pie-cut output
    div (web/index.html line 2068) and the custom part's "Outlet inside diameter" input (line 2712). The custom-part
    handler reads `val('pc-out')` (~16496), which finds the div first, so a custom part's outlet diameter is
    probably saved as NaN. Rename the input (for example `pcu-out`). Not run here (no browser runs allowed on this
    machine), so this is read from the code only.

---

## 1. Off-the-shelf mandrel bends

### 1.1 What exists (from the tool's data, regrouped)

`validation/parts-data/bend_availability_matrix.csv` (342 rows) regroups the 1,523 bends the page carries (packed
catalogue, inline JMD/Vibrant/HPS/Ticon/Stainless Bros entries and `PARTS_BENDS2`) by material and OD: every CLR
listed for that OD, CLR/D, the angles and brands. It is **derived** from the tool's data, which cites the makers'
pages. Main limits found (OD in inches, mm in brackets):

| Material | ODs with any stock bend | 180° available at | Notes |
|---|---|---|---|
| 304 | 1.0–6.0 (25.4–152.4) | 1.0–4.5 (25.4–114.3) | 6 in: 45/90 only (CLR 6, 9). 5 in 180° exists at Vibrant (not in tool) |
| 321 | 1.25–5.0 (31.8–127.0) | 1.25–4.0 (31.8–101.6) | 4.5 and 5 in: 45/90 only |
| 316 | 1.5–2.5 (38.1–63.5) | none | only 90° elbows at CLR 1.0–2.0 in (tight) |
| 409 | none | none | no 409 bend in the data; 409 bend listings appeared in search titles (MagnaFlow, LCE) but were not opened |
| Mild / aluminized | 1.25–4.5 (31.8–114.3) | 1.25–4.5 | mostly one CLR per OD (2.5–3 in CLR below 2.5 in OD) |
| Aluminium (6061/6063) | 1.25–5.0 (31.8–127.0) | 1.25–4.0 | two CLRs per OD (about 0.75 D and 1.5 D) |
| Titanium CP | 1.0–5.0 (25.4–127.0) | 1.5, 1.75, 2.0, 2.375, 2.5, 3.0 | 3.5 in and up: 45/90 only |
| Inconel 625 | 1.5–4.0 (38.1–101.6) | none | 45/90 only, 1 D and 1.5 D |

### 1.2 New catalogue rows found this session

All in `bend_catalogue_additions.csv` with URL and date read; prices only where the page showed one.

* **Vibrant** (product sheet, verified): 5 in (127 mm) 14 ga 304 bends at 7.5 in (190.5 mm) CLR, 180° (2659,
  5 × 5 in legs) and 45° (13045, 6 × 6 in legs). U-J bends 304, 1.5–4 in, CLR 2.25–6 in; aluminized, 1.5–4 in,
  CLR 3–6 in, with legs A/B/C. Straight tube length ±2 in (±51 mm). The extracted section headings put some angles in
  doubt (13062/13092 series): confirm on the catalogue page before ordering.
* **Titanium**: Stainless Headers CP2, all 0.050 in (1.27 mm) wall: 1.5 in at 2.25 in CLR and 1.75 in at 3.0 in CLR
  in 45°, 90°, U and J; 2.0 in at 3.0 CLR (shown "Not Available" on the day); 2.5 in at 4.0 CLR in 45° and 90° only.
  Ace Race Parts (2019 post, MSRP then): CP1 tight-radius 2.5 × 0.039 in on 3.0 CLR, 3.0 × 0.047 on 3.15, 3.5 × 0.047
  on 3.85, 4.0 × 0.059 on 5.0, 45/90 only; CP2 1.5 D 2.5 and 3.0 in with 6 in legs including 180°. Ace's own page
  calls the line CP1 while the 1.5 D SKUs say CP2: grade is uncertain (verified as printed). turbozentrum.de: Grade 3,
  63.5 × 1.22 mm on 102 mm CLR, €128.69 incl. VAT; titanium bends 38–102 mm in 15/30/45/90°, no 180° stated.
* **Inconel 625**: Stainless Bros 4 in 1 D 90°, 0.047 in wall, no leg, USD 324.99 at a reseller (verified).
* **UK**: Longlife dealer shop lists 90° "dairy" bends at 1.5 D for 1.5–3 in and 1 D for 3.5–4 in, 45° at 1.5 D and
  2 D for 1.5 and 1.75 in (trade only; material and wall not shown). Good Fabrications sells 304 bends by
  OD × SWG × CLR × angle (for example 44.5 mm, 18 swg, 1 D, 65°, £13.75) and says most are made to order.
* **Pipe-size (NPS) bends** (an unnamed catalogue, pp. 28–31): CLR 12–48 in for NPS 2–6, short radius 1.5 × NPS,
  standard 2.5 × NPS, tangent 2 × NPS with a 6 in minimum. Pipe bends are sized by NPS, not OD (Ace CLR blog, Xometry).

### 1.3 Tolerances

* **Tube** (ASTM A554-16, welded stainless mechanical tube, preview copy; verified): OD ±0.008 in (0.20 mm) over 1 to
  1.5 in at ≤ 0.065 wall; ±0.010–0.012 (0.25–0.30) over 1.5 to 2 in; ±0.012–0.014 (0.30–0.36) over 2 to 2.5; ±0.014
  (0.36) over 2.5 to 3.5; ±0.020 (0.51) over 3.5 to 5. Wall ±10 %. Thin wall (≤ 3 % of OD) may be oval by twice the OD
  spread, half plus, half minus, as long as the mean of max and min OD is in tolerance; over 5 in, ovality ≤ 1.5 % of
  OD. 16 ga is ≤ 3 % from 2.17 in (55 mm) OD up (worked here: 0.065/0.03).
* **Bends**: no bend maker opened publishes an ovality, wall-thinning or CLR tolerance. RogueFab (a bender maker)
  states ≤ 3 % flattening for mandrel bends: 2.5 % on 1.625 × 0.083 and 1.75 × 0.095 in at 4.5/6 in CLR, 1.0 % on
  2 × 0.120, against 5–10.5 % without a mandrel, carbon steel (maker's claim). Ace measures CLR with the bend on a wall:
  wall to far outside edge, minus half the OD, minus the leg (verified method). Ace states legs are equal straight
  tangents at both ends (verified). Stainless Headers' cut-length calculator uses L = CLR × angle × 0.01745 and
  says it ignores springback, tangent loss and flattening (verified). Ovality = max OD − min OD on the bend
  (Trick-Tools glossary, verified).
* **Finished parts (one OEM)**: Kalmar ESN-0043 (2004): linear ±1/8 in (3.2 mm), angle ±1/2°, rotation ±1°, overall
  length ±3/16 in (4.8 mm), end diameter ±1/32 in (0.8 mm), CLR ±25 %, "distortion in bent area" ±5 % (verified).
* **TPA standards** (Tube & Pipe Association cold-bending acceptance criteria): referenced by The Fabricator (Lundin
  2004) but their numbers were not available.

### 1.4 What the tool does today and proposed changes

Today: `bendStock()` and `cutList()` (web/index.html ~17072–17120) as in the summary; materials grouped by
`matClass`. Proposed: (a) split `matClass` (summary item 2); (b) add the availability table and a pre-route check
"no stock 180° in titanium above 3 in; nearest: two 90°s at 4.5 in CLR"; (c) add the Vibrant 5 in rows and U-J rows;
(d) carry `od_mm` and flag 42.4/45/48.3 mm as "no inch stock". Validate by routing a 3.5 in titanium U and a 409 system
and checking the messages.

---

## 2. Other stock components

Already in the tool: Stainless Headers, Ace, SPD, RaceMufflers, Burns, Stainless Bros, Ticon and Cone collectors,
reducers, cones, V-band tables (Vibrant and Ace PDFs, see docs/research/flange_dimensions.md), flanges, O2 bungs and
pie-cut kits with angle per piece. Its notes already say slip-joint lengths and slip-on collector lengths are not
published. New this session (`components_stock.csv`):

* **Slip joints**: Stainless Headers 3 in double slip: assembled 6 in, male 4 in, female 4 in, sleeve 2.5 in, 16 ga 304,
  "swaged for a precise clearance" with no number, USD 59.95; 4 in single slip: assembled 6 in, male and female 4 in,
  USD 52.95 (verified). Overlap 2 in (51 mm) (derived: 4 + 4 − 6). Vibrant double slips 1.5–3 in: no lengths; "slip fit
  tolerances will tighten after heat cycle and welding" (maker's claim). No radial clearance figure was found.
* **Flex**: Ace interlock-lined flex: 304 braid, 2-ply bellows and interlock liner, 800 °C (1,472 °F), angular
  deflection 3° at 4 in (102 mm) long to 9° at 10 in (254 mm) (maker's claim, 2021). Vibrant: interlock ("Turbo
  Flex") recommended for forced induction; inner-braid liner for naturally aspirated only; no numeric temperature or
  movement rating (verified). No axial or lateral movement rating was found from any exhaust-flex maker.
* **Collectors**: Vibrant 4-1: slip-over inlet ID 1.75–2.25 in, inlet tubing 7–7.75 in, cone 3.75–4 in long; 2-1:
  1.5–3 in inlets, two unlabelled lengths (verified). No merge angle published.
* **Reducers**: Vibrant short concentric reducers 1.5 × 2, 2 × 2.5, 2.5 × 3 (2 in long) and 3 × 4 in (4 in long).
* **O2 bungs, hangers, megaphones, header flange port shapes**: not re-researched (in the tool already; header flange
  port dimensions remain "not published" for most makers, as the tool says).

---

## 3. Cutting and fit-up geometry

* **Where a stock bend can be cut**: anywhere along the arc; each piece is cut square to the tube and clocked. The
  tool's cut list already does this with kerf; nothing found contradicts it. The legs (tangents) are straight tube
  and can be used as straights (Ace, verified).
* **Minimum straight between bends**: when *bending* from straight tube the bender's clamp sets it: 3 × OD for
  D-of-bend > 2, 4 × OD for ≤ 2 (Canfield, The Fabricator 2016); at least 2 × OD (Xometry 2022); one OEM die table:
  3.5 in (89 mm) on 1 in OD, 6 in (152 mm) on 4 in (Kalmar). When *cutting and welding stock bends* there is no clamp,
  so bends may butt end to end (the router's `min_straight` = 0 is right for that). A straight is still needed where
  a clamp, slip joint or V-band goes: slip joint overlap 2 in (51 mm) (above); V-band ferrule lengths are in the
  tool's V-band tables.
* **Bend design rules from straight tube** (for when the owner has a bender): elongation needed = (OD/2)/CLR × 100 %
  (2 in on 4 in CLR = 25 %); 3 D or more is easiest, 1 D extreme (Canfield 2016; Xometry). Stainless needs about
  50 % more bending force than carbon steel; springback typically 2–10° (Euro Inox 2012). ListerTube (UK): standard
  draw radius 2 × OD, down to 0.5 × OD with special tooling; roll bending 7 × OD or more.
* **Pie cuts**: the tool's calculator is complete and sourced (Hooper 2-K for loss). The only addition is a per-joint
  shrinkage allowance (below).
* **Weld shrinkage**: TWI (Howse 2015; Lucas 2017): transverse shrinkage 1.5–3 mm (0.06–0.12 in) per 60° V butt weld in
  steel plate, 0.8 mm per fillet; longitudinal 3 mm per 3 m; "almost impossible to predict accurately"; stainless
  distorts more than carbon steel (higher expansion). **No figure for zero-gap or light-filler TIG butt joints in
  0.035–0.065 in tube was found.** Owner test proposed: cut three 4 in (102 mm) 16 ga 304 pieces, tack and weld them
  into one stick with the shop's normal heat, measure overall length before and after to 0.1 mm, and divide by the
  two joints; repeat for a 45° pie-cut pair to get angle change per joint. Enter both in the tool.
* **Tolerance stack-up**: no fabrication-specific source opened. With the Kalmar figures, n joints each off by up to
  ±1/2° stack to ±n/2° worst case, or ±(√n)/2° statistically (derived, standard root-sum-square), so a 6-joint run
  is ±3° worst case, ±1.2° likely; the tool could print this beside each tube.

---

## 4. Welding facts for a build sheet

Table with sources: `welding_buildsheet.csv`. Summary:

| Base metal pair | Filler | Source |
|---|---|---|
| 304 / 304L | ER308L | Fabricator 2014; Wisconsin DFD 2014 |
| 316 / 316L | ER316L | Hobart; HP Academy |
| 321 | ER347 (321 filler does not carry Ti across the arc) | Atlas 321 sheet 2021 |
| stainless to mild steel | ER309L / 309LSi | ESAB; Fabricator 2014; Wisconsin DFD |
| 409 (ferritic) | stabilised matching 409 (Ti or Nb) | Hobart; Lincoln exhaust brochure 2015 |
| 409 to 304 | not found (309L is common practice; unverified) | — |
| mild to mild (TIG) | ER70S-2 / -6 not verified this session | — |
| CP titanium Gr 2 | ERTi-2 (= Gr 2 composition) | Inweld sheet; HP Academy |
| 6061 aluminium | 4043/4943 (less cracking; use above 150 °F / 66 °C long-term); 5356 (stronger, anodise match; not above 150 °F) | Hobart |

Purge: austenitic stainless ≤ 0.1 % O₂ (1,000 ppm), titanium < 20 ppm; about 10 L/min (21 CFH) for small volumes, up
to 40 L/min to speed large ones; dam about 10 in (254 mm) from the weld (Huntingdon Fusion Techniques guide, c. 2003).
Shop training guide: purge 12 L/min (25 CFH) to fill, 8 L/min (17 CFH) to hold; torch 12 L/min, #12 cup for stainless;
14 L/min, #18 cup for titanium; 35 A per mm of thickness for stainless, 40 for mild and aluminium (HP Academy).
Titanium: shield until below 520 °C; silver good, light/dark straw normally acceptable, dark blue maybe, light blue,
grey, white reject (TWI Job Knowledge 109). Stainless heat tint: AWS D18.1 not opened; a 2011 study found colour #3
(≈ 50 ppm O₂) did not reduce corrosion resistance of electropolished 316L (ISPE 2024). Fit-up: square ends, zero
visible gap, high-low ≤ 15 % of wall below 4 in OD (Henon & Tan 2010 for ASME BPE). Tacks: austenitic stainless needs
closer tacks than mild steel, balanced or skip sequence; no numeric spacing found (Levi 2006).

The tool today: only the mounts tab has a filler choice (4043/5356 for aluminium, 308L assumed for 304); no build sheet
carries filler, purge, colour or fit-up rules (grep of "filler", "purge", "308L").

---

## 5. Printed tack jigs near the arc

**Published practice** (verified): fibreglass-composite printed fixtures, HDT about 150 °C, are fine for tacking if
contact points stay outside the HAZ; finish welds off the fixture; put stainless contact pads where heat would reach
(The Fabricator, Roberts 2018, with Markforged). Formlabs: Rigid 10K resin HDT 218 °C at 0.45 MPa recommended for weld
fixtures; 2–3 mm walls; 1–2 mm fillets; check dimensions with calipers; integrate locators and clamps. Stratasys: TIG
fixtures need access and clearance (no numbers).

**No measured temperature-versus-distance data for TIG on thin stainless tube was found** (one thick 20 mm bar study:
430/381/294 °C at 8/10/12 mm; one 1.2 mm 304 plate study gave cooling rates only). So a **derived** estimate:

* Full girth weld, far from the pool: thin-plate peak temperature rise ΔT = H / (√(2πe) · ρc · t · y), where H is net
  heat input per length (J/mm), t wall, y distance; √(2πe) = 4.13 (the AWS Welding Handbook form, as quoted on the
  materials-welding list, 2011). The same expression falls out of an instantaneous plane source in the tube wall
  (worked here), so it also holds round a tube. ρ = 7,900 kg/m³, c = 500 J/kg·K (Atlas 321 sheet).
* Tack: instantaneous point source in a plate, ΔT = Q / (π e ρc t r²), Q = H × 5 mm tack (worked here).
* H = arc efficiency × V × I / travel speed; GTAW DCEN efficiency 0.77 ± 0.07 (review), 0.67 ± 0.05 (DuPont & Marder)
  (Stenbacka 2013). Volts and travel speed were not sourced, so H is shown at 100, 150, 200 J/mm: **owner to measure**.
* No surface losses and one weld only: high for a single weld, low when welds follow each other.

Results for 16 ga (1.65 mm) 304 (from `jig_heat_distance_derived.csv`, limit = HDT at 0.45 MPa from the page's
filament table, 25 °C start):

| Plastic (HDT 0.45 MPa) | 5 mm tack, H 100–200 J/mm | Full girth weld, H 100–200 J/mm |
|---|---|---|
| ASA 100 °C | 11–16 mm (0.43–0.61 in) | 50–99 mm (1.95–3.90 in) |
| PC 115 °C | 10–14 mm (0.39–0.56 in) | 41–83 mm (1.62–3.25 in) |
| PAHT-CF 194 °C | 7–10 mm (0.29–0.41 in) | 22–44 mm (0.86–1.73 in) |

On 18 ga (1.24 mm) the distances grow about 15 % for tacks and 33 % for full welds (thinner wall, same heat).

**Proposed jig rules** (rule change): (1) printed jigs are for tacking only; the sheet says so. (2) Plastic at least
15 mm (0.6 in) from any joint for ASA/PC, 10 mm (0.4 in) for PAHT-CF/PPS-CF, at H up to 150 J/mm; the page's
default `gap` becomes 30 mm (20 mm for the high-temperature filaments). (3) Where a locator must be closer (a flange
seat, a merge), use a stainless or aluminium pad or pin pressed into the print, as the Markforged advice says. (4)
Access window at each joint at least the torch cup diameter all round (a #12 cup is 3/4 in, 19 mm: cup sizes are
sixteenths of an inch; the cup-size rule itself was not opened, so *unverified*). Validation: temperature crayons or a
thermocouple at 10, 15 and 25 mm from a tack and from a full weld on scrap 16 ga 304; compare with the table.

Not found (search budget ran out before these were reached): fixture-design literature on 3-2-1 locating and datum
choice, and measured FDM hole/arc accuracy for tube cradles. The tool's own 0.25 mm per-side clearance stands
untested here.

---

## 6. Drawings and cut lists

Found: The Fabricator (Robinson 2023) defines bender X, Y and Z axes and sign conventions (Y along the tube from the
tangent line; X from the bend centre; Z centreline height; zero at the bend post, but some makers measure from the
far side, so check the machine). Xometry and Ace: CLR is to the tube centreline; tube is specified by OD, pipe by NPS
and schedule. The tool already prints LRA tables (rotation to 0.1°, right-hand rule about the feed direction), marks
along the outside and inside of each bend piece, and rounds inches to the user's 1/16, 1/32 or 1/64 with mm to 0.5
or 0.1 (`inMm`, ~17121). **Not retrieved**: ASME Y14.5 dual-dimensioning text, NIST SP 811 / IEEE-ASTM SI 10
rounding rules, and the TPA bend-data conventions; nothing here supports or changes the tool's rounding. One
suggestion from the sources that were read: print an "inside of bend" clocking mark on each cut piece (Ace's CLR
measuring method uses the inside/outside faces) and print the machine-zero note if an LRA table goes to a bender.

---

## 7. Ranked recommendations (what to build)

1. Jig heat keep-out and "tack only" (§5). Rule change, S. Stops melted cradles; the derived numbers say the page's
   10 mm per side is tight for ASA/PC. Owner check with crayons.
2. Split `matClass`; filler printed per joint; flag 409 with 304 bends (§1.4, §4). New check, S.
3. Stock-availability check before routing, with the Vibrant 5 in and U-J rows added (§1.1–1.2). New data + check, S.
4. Build-sheet welding block (§4). New feature, M.
5. Tolerance line and stack-up per tube (§1.3, §3). New data, S.
6. Shrinkage allowance per joint plus the coupon test (§3). Needs an owner measurement, S.
7. Metric OD check (§1.4). New check, S.
8. Flex and slip-joint checks (§2). New check, S.
9. Duplicate `pc-out` id fix (summary item 10). Bug, S.
10. Order list sorted by supplier with dated prices where the source showed one (prices in the CSV are as shown on
    the date read). New feature, M (already proposed in RESEARCH_TOOLS_AND_USABILITY item 7; this adds the data).

---

## What could not be found or verified

* Any measured temperature at a distance from a manual TIG weld on thin stainless or titanium tube (the jig figures
  are a derived model). *Pass 2: still open for thin sheet/tube; thick-plate (6.35 mm) thermocouple data found and the
  model checked against it (conservative at 12.7 mm); see Follow-up pass 2, P2.1.*
* A numeric weld-shrinkage or angular-change figure for thin-wall TIG butt joints in tube. *Pass 2: angular change
  closed for one case (0.02–0.26° on 0.9 mm tube, Mróz 2023); shrinkage still open.*
* Bend ovality, wall-thinning or CLR tolerances from any exhaust bend maker; TPA cold-bending standard numbers.
* ~~409 stainless bend catalogues~~ (pass 2: two 409 bends read; full MagnaFlow range still not opened); any Inconel
  180° bend (still not found).
* Mild-steel TIG filler (ER70S-2/-6) and 409-to-304 filler from a source opened; AWS D18.1/D18.2 and D17.1 colour
  charts (not opened); AWS A5.16 itself.
* Exhaust flex axial/lateral movement ratings; slip-joint radial clearance.
* ~~3-2-1 locating / datum guidance~~, ~~FDM hole accuracy data~~ (vertical holes only; arc/horizontal still open),
  ~~high-temperature filament Tg/HDT~~, ~~ASME Y14.5 dual dimensioning~~ (closed in pass 2: Y14.5 has no dual rules;
  ISO 370 conversion method found), NIST SP 811 / SI 10 rounding (still open).
* Not retrieved (site refused or not on the allowlist): JMD Tubes product page; PMC Inconel 718 tube-welding paper;
  OSTI pipe-shrinkage abstract and OSTI GTAW strain report (robots); Taylor & Francis railcar TIG heat paper;
  NIST SP 811 page; a SlideShare welding-lecture deck (redirect not followed).

## Sources opened (author, title, year, URL)

1. Kalmar, ESN-0043 Tolerances for tubing (exhaust & air intake), 2004. https://www.kalmarglobal.com/4904ed/globalassets/media/306468/306468_ESN0043---Engineering-Specification-Tolerances-For-Tubing-Exhaust--amp-Air-Intake.pdf.pdf
2. E. Lundin, Is your bend good enough?, The Fabricator, 2004. https://www.thefabricator.com/tubepipejournal/article/tubepipefabrication/is-your-bend-good-enoughr
3. Vibrant Performance, Stainless mandrel bends, oval and straight tubing, reducers (product sheet). https://images.carid.com/vibrant-performance/products/pdf/stainless-steel-mandrel-bends-round-and-oval-straight-tubing-reducers-product-information.pdf
4. RogueFab, Bend quality. https://www.roguefab.com/bendquality
5. ASTM A554-16, Welded stainless steel mechanical tubing (preview). https://cdn.standards.iteh.ai/samples/93688/c3d950921d874343b4ad5db77869473e/ASTM-A554-16.pdf
6. Stainless Bros 4 in Inconel 625 90° 1D (reseller). https://fiperformance.com/products/stainless-bros-4in-inconel-625-90-deg-mandrel-bend-elbow-1d-047in-wall-no-leg
7. Longlife, dealer webshop mandrel bends p.2. https://longlife.co.uk/dealer-webshop/mandrel-bends?page=2
8. Pages 28–31 Pipe Bends (publisher not named). https://cdn.shopify.com/s/files/1/0433/4999/9766/files/Pages_28-31_Pipe_Bends.pdf
9. Good Fabrications, 44.5 mm 18 swg 1D 65° bend. https://www.goodfabs.com/product-page/44-5mm-od-x-18swg-x-1d-clr-x-65-stainless-steel-bend
10. A. Kosmač, Bending stainless steel tube, Euro Inox, 2012. https://www.cedinox.es/export/sites/cedinox/.galleries/publicaciones-tecnicas/BendingStStTube_EN.pdf
11. Stainless Headers Mfg, CP2 titanium mandrel bends. https://www.stainlessheaders.com/c-1390605-cp2-titanium-mandrel-bends.html
12. turbozentrum.de, 90° titanium mandrel bend 63.5 mm. https://www.turbozentrum.de/90-Titanium-Mandrel-Bend-635-mm-25
13. Ace Race Parts, Titanium mandrel bends available now, 2019. https://aceraceparts.com/blogs/news/titanium-mandrel-bends-available-now
14. R. Whitlinger, What is the centerline radius (CLR) of a bend?, Ace Race Parts, 2022. https://www.aceraceparts.com/blogs/news/what-is-the-centerline-radius-clr-of-a-bend
15. Stainless Headers Mfg, Tube cut length / bend allowance calculator. https://www.stainlessheaders.com/p-35900-tube-cut-length.html
16. Trick-Tools, Tube bending glossary. https://www.trick-tools.com/tube-bending-glossary-of-terms
17. D. Howse, How much shall I allow for weld shrinkage?, TWI, 2015. https://www.twi-global.com/technical-knowledge/faqs/faq-how-much-shall-i-allow-for-weld-shrinkage
18. E. Criste, Blodgett's treasures, Modern Steel Construction, 2013 (no formula given). https://www.aisc.org/globalassets/modern-steel/steelwise/steelwise-february-2013.pdf
19. James Lister & Sons, ListerTube tube bending design guide. https://www.listertube.com/wp-content/uploads/2021/07/ListerTube_Tube-Bending-Design-Guide-1.pdf
20. B. Lucas et al., Distortion – types and causes, TWI Job Knowledge 033, 2017. https://www.twi-global.com/technical-knowledge/job-knowledge/distortion-types-and-causes-033
21. R. A. Adewuyi, J. O. Aweda, Modeling and simulation of welding temperature fields, EJMSE 6(1), 2021. https://ejmse.ro/articles/06_01_01_EJMSE-20-114.pdf
22. H. Jiang et al., High-speed tandem pulsed GTAW of thin stainless steel plate, Welding Journal 98, 2019. https://s3.amazonaws.com/WJ-www.aws.org/supplement/2019.98.019.pdf
23. Formlabs, Jigs and fixtures for welding and machining. https://formlabs.com/global/support/Jigs-and-fixtures-for-welding-and-machining/
24. S. Roberts, Print that welding fixture, The Fabricator, 2018. https://www.thefabricator.com/additivereport/article/additive/print-that-welding-fixture
25. Stratasys, The 4 best welding fixture applications for 3D printing. https://www.stratasys.com/en/resources/blog/the-4-best-welding-fixture-applications-for-3d-printing/
26. Wikipedia, Moving heat source model for thin plates (no equations retrievable). https://en.wikipedia.org/wiki/Moving_heat_source_model_for_thin_plates
27. R. Arulmani, Heat affected zone calculation (materials-welding group), 2011. https://groups.google.com/g/materials-welding/c/6UzonJAAQIg
28. N. Stenbacka, On arc efficiency in gas tungsten arc welding, Soldagem & Inspeção, 2013. https://www.scielo.br/j/si/a/BjwXLcYKpMsVCy83bG9ssRH/?lang=en
29. HP Academy, TIG course material: specific welder settings. https://www.hpacademy.com/assets/Course-Content/Motorsport-TIG-Welding-Fundamentals/1ab66f67b9/TIG-Course-Material-Specific-Welder-Settings.pdf
30. Wisconsin DFD, Weld filler metal selection guideline, 2014. https://doa.wi.gov/DFDM_Documents/MasterSpecs/Utilities/WeldFillerMetalSelection.pdf
31. N. Mascalco, R. Koltz, S. Sigler, Selecting filler metals for stainless steel welding, The Fabricator, 2014. https://www.thefabricator.com/thewelder/article/consumables/selecting-filler-metals-for-stainless-steel-welding
32. ESAB, Welding dissimilar metals using 309 stainless steel. https://esab.com/eur_es/esab-university/blogs/welding-dissimilar-metals-using-309-stainless-steel/
33. Hobart Brothers, Welding stainless steel: understanding the alloys and choosing filler metal, 2018 (upd. 2026). https://www.hobartbrothers.com/resources/technical-articles/welding-stainless-steel-understanding-the-alloys-and-choosing-filler-metal/
34. Lincoln Electric, MC15-76 exhaust system manufacturing brochure, 2015. https://origin-www.lincolnelectric.com/assets/US/EN/literature/mc1576.pdf
35. K. Kimbrel, B. Krantz, D. Roll, Acceptable discoloration levels in pharmaceutical welds, ISPE, 2024. https://ispe.org/pharmaceutical-engineering/july-august-2024/acceptable-discoloration-levels-pharmaceutical-weld
36. G. Mathers, Welding of titanium and its alloys part 1, TWI Job Knowledge 109, 2015. https://twi-global.com/technical-knowledge/job-knowledge/welding-of-titanium-and-its-alloys-part-1-109
37. Atlas Steels, Grade 321/321H data sheet, 2021. https://atlassteels.com.au/stainless-steel-321-321h-grade-data-sheet-27-04-21
38. Inweld, Ti 2 (ERTi-2) data sheet. https://www.inweldcorporation.com/downloads/TI%202%20Data%20Sheet.pdf
39. Hobart Brothers, Filler metal guidelines: 4043, 4943 or 5356. https://www.hobartbrothers.com/resources/technical-guides/aluminum-welding-guide/filler-metal-guidelines-for-selecting-the-most-appropriate-filler-metal-4043-4943-or-5356/
40. Huntingdon Fusion Techniques, A guide to weld purging, c. 2003. https://www.slideshare.net/slideshow/a-guide-to-weld-purging/48472584
41. T. Gittens, V. J. Jusionis, Making joint design and equipment choices for successful orbital GTAW, The Fabricator. https://www.thefabricator.com/tubepipejournal/article/tubepipefabrication/making-joint-design-equipment-choices-for-successful-orbital-gtaw
42. E. Levi, How to perform tack welding successfully, The Fabricator, 2006. https://www.thefabricator.com/article/cuttingweldprep/how-to-perform-tack-welding-successfully
43. B. Henon, T. Tan, Autogenous orbital GTAW of large high-purity tubes, The Fabricator, 2010. https://www.thefabricator.com/thefabricator/article/arcwelding/autogenous-orbital-gtaw-of-large-high-purity-tubes
44. Ace Race Parts, Interlock liner flex coupling: max temperature, max angle, 2021. https://aceraceparts.com/blogs/news/interlock-liner-flex-coupling-date-max-temperature-max-angle
45. Vibrant Performance, Stainless steel flex couplings (product sheet). https://images.carid.com/vibrant-performance/products/pdf/stainless-steel-flex-couplings-product-information.pdf
46. Vibrant Performance, Merge collectors and double slip joints (product sheet). https://images.carid.com/vibrant-performance/products/pdf/stainless-steel-merge-collectors-stainless-steel-double-slip-joints-product-information.pdf
47. Stainless Headers Mfg, 3 in stainless double slip joint. https://stainlessheaders.com/3-Stainless-Double-Slip-Joint
48. Stainless Headers Mfg, 4 in stainless single slip joints. https://stainlessheaders.com/4-Stainless-Single-Slip-Joints
49. J. Canfield, Tips on designing tubular parts for bending, The Fabricator, 2016. https://www.thefabricator.com/tubepipejournal/article/tubepipefabrication/tips-on-designing-tubular-parts-for-bending
50. J. Robinson, Understanding tube bender axis positions can help solve problems, The Fabricator, 2023. https://thefabricator.com/tubepipejournal/article/tubepipefabrication/understanding-tube-bender-axis-positions-can-help-solve-problems
51. Xometry, Top tube bending design tips, 2022 (upd. 2026). https://www.xometry.com/resources/tube/tube-bending-design-tips/

Sources opened with content read: 51. Not retrieved: 7 (listed above).

---

## Follow-up 2026-11-23 pass 2

Gaps from the list above, worked in priority order. Same tags. New and extended data files are listed in
`validation/parts-data/README.md` ("Added in follow-up pass 2"). No tool code was changed.

### Summary for the fabricator (pass 2, ranked)

1. **Judge printed jigs by the loaded softening point, not HDT at 0.45 MPa** — *rule change*, S. Makers' data sheets
   show the nylons and PPS that look "200 °C class" at 0.45 MPa have a glass transition of only 70–98 °C and an
   HDT at 1.8 MPa of 133–173 °C (PA6-CF Tg 74, HDT 215/173; PAHT-CF Tg 70, 194/170; PPS-CF Tg 98, 252/133). ASA
   and PC are flat (ASA Tg 98, 103/100; PC Tg 113, 111/107). A cradle under clamp load should use HDT at 1.8 MPa
   (and Tg as the worst case for the nylons). With that limit the derived tack keep-out on 16 ga 304 becomes
   10–16 mm (0.41–0.62 in) for ASA/PC, 8–13 mm (0.31–0.51 in) for PAHT-CF/PPS-CF, and up to 20 mm (0.77 in) for a
   nylon judged at Tg (`jig_heat_distance_pass2_derived.csv`). The pass-1 rule (15 mm per side for ASA/PC) holds;
   the 10 mm allowance for the carbon-fibre nylons should become **12 mm (0.5 in)**. The page's intake code already
   derates by Tg − 20 °C and HDT₁.₈ (web/index.html help text ~2794); the jig generator should read the same column.
2. **Manual heat input on thin tube is at the top of the assumed range** — *new data*, S. A measured manual TIG girth
   weld on 0.9 mm (0.035 in) stainless tube ran 37 A, 8.1 V, 65 mm/min (2.6 in/min): 277 J/mm gross, 185–213 J/mm
   net (derived with arc efficiency 0.67–0.77). Default the jig sheet's H to 200 J/mm, not 150, unless the owner
   measures his own.
3. **Tack in the jig, finish off it, and keep the plastic 2 in (51 mm) away for full welds** — *rule confirmed*, S.
   The Fabricator (Matusky 2024) recommends tacking in the fixture, removing the part and finishing ("geo-set and
   re-weld"), and notes this protects printed fixture parts. NASA's aerospace welding spec keeps anything that could
   contaminate the weld out of a 2 in (51 mm) zone round the joint (MSFC-SPEC-3679 §5.2). The derived full-weld
   distance for ASA/PC at 200 J/mm (91–102 mm, 3.6–4.0 in) says the same thing more strongly.
4. **Print a tack plan per joint** — *new feature*, S. Four fusion tacks at 90° on primaries, the first two opposite
   each other, then re-check (Burns Stainless, maker's practice); stainless tacks at about half the carbon-steel
   spacing, as short as 3 mm (0.12 in) (Nickel Development Institute); tacks must be consumed by the final weld
   (NASA; orbital handbook: tack smaller than the final bead). Tack layout alone changed angular distortion about 4×
   (5.4° vs 1.4°) on 2.5 mm ferritic stainless fillet joints (Tomków 2020).
5. **Shrinkage and angular change: still no thin-tube butt figure; measured angle on one thin tube is tiny** —
   *needs an owner measurement*, S. One girth weld on 0.9 mm 17-4 PH tube, 150 mm (5.9 in) diameter, gave angular
   strain 0.02–0.26° (Mróz 2023); its shrinkage values were not in the readable text. Keep the per-joint allowance
   field and the coupon test from §3; a default of 0 mm and 0.25° per joint is defensible from this one source.
6. **Cut-list rounding against a tolerance** — *rule change*, S. ISO 370 (withdrawn 2000, the only free statement
   of the method) converts each limit exactly and rounds by the size of the tolerance: a ±1/8 in (±3.2 mm) length
   (0.25 in tolerance) rounds to 0.1 mm; converted limits should not overshoot by more than about 2 % of the
   tolerance. The page rounds mm to 0.5 mm when inches are in sixteenths (`inMm`, web/index.html ~17120): up to
   0.25 mm, 4 % of that tolerance (derived). Fine for reference lengths; where a tolerance is printed, round mm to
   0.1 and use Method B (round both limits inward) when parts are checked against inch limits.
7. **Printed fit defaults with sources** — *new data*, S. Sliding 0.3–0.5 mm, snug 0.1–0.2 mm, press 0 to −0.05 mm
   (printer maker); FDM assemblies about 0.5 mm (Formlabs); measured: an uncalibrated vertical Ø45 mm hole printed
   0.20 mm (0.008 in) small, after slicer hole compensation of 0.13 mm the hole was within 0.005 mm with roundness
   0.04–0.09 mm (Grgić 2023). The add-in's 0.25 mm radial cradle clearance (0.5 mm on diameter) sits at the loose end
   of "snug" to "sliding": keep it, labelled as a shop choice inside the published range.
8. **409 and UK stock bends exist** — *new data*, S. Two 409 bends (3 in 16 ga 90° at 5 in CLR; 2.5 in 18 ga 90° at
   2.5 in radius), an aluminized 3 in J-bend (4 in CLR, 6 and 15 in legs), a mild 1-5/8 in U-bend (3 in CLR, 6 in
   legs) and ten UK 1.5D/2D bends 1.5–5 in were added to `bend_catalogue_additions.csv`. No Inconel 180° bend was
   found from any supplier.
9. **Rotation sign in bend data** — *new check*, S. CNC benders do not share a positive rotation direction:
   right-hand rule (counter-clockwise positive, seen from the front of the machine) is the American norm, many
   European and Asian machines are left-hand; mixing them mirrors the part (Cone, Advanced Tubular, 2026). The tool
   already states right-hand about the feed; print "+R = counter-clockwise viewed from the bender front (right-hand
   rule)" in every LRA/YBC header.

### P2.1 Temperature versus distance (gap 1)

* **Measured** (verified, Pollard 2009, MS thesis): 304 plate 6.35 mm (1/4 in), TIG bead at 100 and 130 A, 62.7
  mm/min (2.47 in/min), thermocouples at 2.54, 5.08 and 12.7 mm (0.1, 0.2, 0.5 in) from the weld line: peaks
  731–951 °C, 687–858 °C and 415–592 °C (12 readings each, `measured_temperature_vs_distance.csv`). Voltage not given.
* **Model check** (derived): the pass-1 far-field thin-plate formula with an assumed 10–12 V and efficiency 0.67–0.77
  gives 512–898 °C at 12.7 mm: 8–90 % above the measured mean of about 473 °C, so conservative at that distance; at
  2.5–5 mm it predicts above melting, i.e. it is not valid close in (expected for a far-field form). No thin-sheet
  (≤ 2 mm) thermocouple numbers were found in a readable source: a 1.5 mm 304 GTA paper (Welding Journal 74(11),
  OSTI 131640) reports only "excellent agreement" in its abstract; three MDPI papers opened had thermocouples only in
  figures or were 4–10 mm plate (Machado 2025, 9.5 mm GMAW, peaks within 1–4.4 % of model at 4/8/12 mm, values not in
  text; Jeng 2020, 10 mm; Karganroudi 2021, 4 mm, no thermocouples).
* **Heat input on thin tube** (verified + derived): Mróz et al. 2023, 0.9 mm 17-4 PH tube, Ø150 mm: manual 37 A,
  8.1 V, 65 mm/min = 2.8 kJ/cm gross (277 J/mm; 185–213 J/mm net); automated 34 A, 8.3 V, 170 mm/min = 1.0 kJ/cm.
  Tomków 2020 used 0.20–0.26 kJ/mm on 2.5 mm sheet.
* **Material limit** (maker's claim, `printed_material_heat.csv`): see summary item 1. One maker's PPS-CF claims
  235 °C at 1.8 MPa where another's is 133 (already noted in the page's intake help); use the lower. Formlabs' blog
  gives its glass-filled resin 238 °C at 0.45 MPa where its support page (pass 1) said 218: use 218.
* **Fixture makers on plastic near welds** (verified): Formlabs case study (2024): jigs "not in direct contact" with
  the weld, mostly MIG on steel, 2–3 mm walls, no distance given; Markforged: printed parts can carry metal hardware as
  a heat buffer, no numbers; 3D Systems (glass-filled nylon 12 SLS for TIG fixtures): no numbers; Raise3D guide:
  gated, not read. AMD Machines (robotic cells, 2025): a 200 A MIG weld can take a thin panel above 300 °C, copper or
  ceramic-coated surfaces near the weld, clamps "minimum force needed". NASA MSFC-SPEC-3679: 2 in (51 mm) clean zone,
  no aluminium chill bars on non-aluminium joints.
* **Proposed rule (final)**: tack only in printed jigs; plastic face ≥ 15 mm (0.6 in) from a joint for ASA/PC and
  ≥ 12 mm (0.5 in) for PAHT-CF/PPS-CF at H ≤ 200 J/mm; metal pads where a locator must be closer; full welds off the
  jig. Owner check (unchanged): temperature crayons at 10/15/25 mm from a tack on 16 ga scrap.

### P2.2 Shrinkage, distortion and tacks (gap 2)

* Thin-tube girth weld angular strain 0.02–0.26° (Mróz 2023; manual vs automated similar; manual joints "more
  corrugated"). Transverse shrinkage was measured on three lines but the values were not in the readable text.
* Tack layout effect (Tomków, Sobota, Krajewski 2020; 100 × 50 × 2.5 mm AISI 441, TIG fillet, 80–160 A, CMM
  measured): mean angular distortion 5.39° (5 tacks, progressive), 5.23°, 3.99° (5, step), 1.86° (4, step-back),
  2.52° (4, progressive), 1.38° (2, progressive), 1.78° (4 outside the groove). Fillet joints on sheet, not tube.
* Tacks (verified): Nickel Development Institute 11 007 — half the carbon-steel spacing, tacks from 3 mm, ends then
  middle on sheet; stainless expands about 50 % more than carbon steel (9.8 vs 6.5 × 10⁻⁶ /°F) and conducts heat at
  about 28 % of carbon steel's rate at 212 °F (100 °C). Burns Stainless — 2 opposing tacks, then 4 at 90°, fusion
  only, witness lines; equal-length primaries to ±1/4 in (6.4 mm). Miller/Covell 2025 — sheet tacks ≤ 1 in (25 mm)
  apart, 1 in segments. TWI FAQ (2015) and Job Knowledge 036 (Lucas 2015) — sequence options (tack through, tack one
  end and back-step, tack centre and back-step), no numbers.
* Shrinkage per joint: one forum practitioner quotes about 1 mm per hoop weld on vessels (unverified); the US Navy
  weld-shrinkage study (DTIC ADA457049) refused the fetch. **Still no thin-wall tube butt-joint shrinkage figure.**
* Compensation in practice (verified, qualitative): rigid flange plate, sub-assemblies welded first, draft jigs
  expected to need adjustment (HP Academy forum, non-expert); sliding locators for thermal growth, alternate sides,
  copper chill bars (AMD Machines).

### P2.3 Printed-part accuracy and fit (gap 3)

Covered in summary item 7 and `tolerances.csv`. Also: Protolabs/Hubs — vertical holes print undersize (drill if
critical), horizontal bridges under 5 mm (0.2 in) generally do not sag, pins under 5 mm may fail; a university FDM
handout (desktop printer, PLA, 0.4 mm nozzle, citing Hubs) gives size-dependent accuracy ±0.10 mm at ≤ 20 mm,
±0.20 mm at about 100 mm, ±0.32 mm at about 200 mm (rules of thumb, no test method). Formlabs gives a 0.2 mm
dovetail gap for SLS. **Not found**: dovetail or pin dimensions specifically for FDM from a maker, measured
horizontal-versus-vertical cylinder roundness (Grgić 2023 tested vertical only), dimensional change on annealing
other than the PPS-CF sheet's 40 mm coupon (≤ 0.1 mm).

### P2.4 Fixture design basics (gap 4)

* 3-2-1 (verified, NIMS study guide): three non-collinear base pads spread wide, two on a side face, one end stop;
  clamps push the part into its locators and must not set a different position; a fourth rigid support on an uneven
  face competes with the three; locate by one round pin and one diamond pin, not two round pins.
* Datums (verified, Matusky 2024): pick datum features that show how the part is held and assembled, tolerance any
  feature used for location, document pin/clamp/pad positions and weld sequence; tack-and-remove protects printed
  parts.
* For a tube assembly (derived from the above): the flange face is the primary datum (3 points: the flange plate),
  the two flange bolt holes are round-pin and diamond-pin, and the tube cradles are supports, not locators (they
  should not over-constrain the tube). The collector or outlet flange is the end stop.
* Torch access: no published number. AMD Machines: check the whole torch body, not the tip; slim clamps or clamps
  farther from the joint. The pass-1 suggestion (window ≥ cup diameter all round) stays unverified.

### P2.5 Drawing conventions (gap 5)

* Dual dimensioning (verified): ASME Y14.5 has had no dual-dimension rules since the 1982 edition (Lorono 2012,
  SolidWorks blog); SAE J390 (1999) is the dual-dimensioning practice (scope read, rules not); forum practice is
  primary value then secondary in brackets, e.g. `.250 [6.35]`, with a note naming primary and secondary units, and
  the secondary tolerance range inside the primary's (eng-tips, unverified practice). Recommendation: keep mm primary
  in the add-in and inches in brackets, add a note "[ ] = inch, reference", which is what the page's `inMm` text
  already does in the other order.
* Conversion of toleranced values: ISO 370 Methods A and B, rounding tables in `tolerances.csv`.
* Bend data: LRA/YBC sign conventions (summary item 9). Springback and elongation: no new numbers (Euro Inox 2–10°
  stands).
* Not found: fractional-inch versus decimal practice in fabrication from a standard; ASME Y14.5 §1.5 text (preview
  refused); NIST SP 811 rounding.

### P2.6 Stock bends (gap 6)

Rows added to `bend_catalogue_additions.csv` (summary item 8). Not found: any Inconel 180°; MagnaFlow's 409 range
(Summit and JEGS product pages refused; one MagnaFlow part read via a reseller); EU suppliers other than eBay listings
(not used: not maker or supplier pages).

### Sources opened in pass 2

1. W. N. Pollard, Non-contact temperature measurement of stainless steel in a TIG welding process, MS thesis, Virginia Tech, 2009. https://vtechworks.lib.vt.edu/server/api/core/bitstreams/f4d1c2d9-113a-4db6-8b3a-d2b6fc7d2add/content
2. T. da S. Machado et al., Computational modeling of the temperature distribution in a butt weld of AISI 304L, Metals 15(12) 1371, 2025. https://www.mdpi.com/2075-4701/15/12/1371
3. S.-L. Jeng et al., The impact of EMS on GTA stainless welds, Metals 10(1) 118, 2020. https://www.mdpi.com/2075-4701/10/1/118
4. S. Sattarpanah Karganroudi et al., Experimental and numerical analysis on TIG arc welding of stainless steel using RSM, Metals 11 1659, 2021. https://www.mdpi.com/2075-4701/11/10/1659
5. M. Mróz, B. Kucel, P. Rąb, S. Olszewska, TIG welding of thin-walled components of 17-4 PH steel and weld distortion, Materials 16 4854, 2023. https://www.mdpi.com/1996-1944/16/13/4854
6. Surface temperature distribution of GTA weld pools on thin-plate 304 (abstract), Welding Journal 74(11). https://www.osti.gov/biblio/131640
7. E. D. S. Magalhães et al., A GTA welding cooling rate analysis using inverse problems, Applied Sciences 7 122, 2017. https://mdpi.com/2076-3417/7/2/122/htm
8. Formlabs, Metal fabrication company 3D prints welding jigs with Rigid 10K resin, 2024. https://formlabs.com/global/blog/sla-welding-jigs/
9. Markforged, Welding fixtures. https://markforged.com/applications/welding-fixtures/
10. 3D Systems, TIG welding fixtures with SLS (customer story). https://3dsystems.com/customer-stories/production-time-cost-tig-welding-fixtures-reduced-sls-3d-printing
11. Raise3D, Application guide: welding jigs and fixtures (landing page only). https://www.raise3d.com/?p=47184
12. TWI, FAQ: How can tack welding be used to minimise distortion?, 2015. https://www.twi-global.com/technical-knowledge/faqs/faq-how-can-tack-welding-be-used-to-minimise-distortion
13. B. Lucas et al., Distortion – prevention by fabrication techniques, TWI Job Knowledge 036, 2015. https://www.twi-global.com/technical-knowledge/job-knowledge/distortion-control-prevention-by-fabrication-techniques-036
14. J. Tomków, K. Sobota, S. Krajewski, Influence of tack welds distribution and welding sequence on angular distortion of TIG welded joint, Facta Universitatis ME 18(4), 2020. https://core.ac.uk/download/351948315.pdf
15. Polysoude, The art of welding: orbital welding handbook. https://www.polysoude.com/wp-content/uploads/2017/01/DOC_Orbital-welding-Handbook_EN.pdf
16. NASA MSFC, MSFC-SPEC-3679 Rev A, Process specification – welding aerospace hardware, 2018. https://standards.nasa.gov/sites/default/files/standards/MSFC/A/0/msfc-spec-3679.pdf
17. AWS forum thread on hoop weld shrinkage. https://app.aws.org/forum/topic_show.pl?pid=19930
18. Nickel Development Institute, Guidelines for the welded fabrication of nickel-containing stainless steels, Ref. Book 11 007. https://www-eng.lbl.gov/~shuman/NEXT/MATERIALS&COMPONENTS/Pressure_vessels/welding_ss__guide.pdf
19. R. Covell, How to MIG and TIG weld auto body sheet metal, Miller, 2025. https://www.millerwelds.com/en-US/resources/knowledge-hub/automotive-welding/how-to-mig-and-tig-weld-auto-body-sheet-metal-with-ron-covell
20. Miller, Aerospace manufacturer reduces weld distortion with Dynasty TIG welders. https://www.millerwelds.com/resources/article-library/aerospace-manufacturer-reduces-weld-distortion-with-dynasty-tig-welders
21. Formlabs, How to 3D print interlocking joints. https://formlabs.com/blog/how-to-3d-print-interlocking-joints/
22. Snapmaker, 3D printing tolerances explained, 2026. https://www.snapmaker.com/blog/3d-printing-tolerances
23. University of Michigan Deep Blue, ME250 FDM design guidelines handout. https://deepblue.lib.umich.edu/data/downloads/8s45qb25h?locale=fr
24. Protolabs Network (Hubs), How to design parts for FDM 3D printing. https://www.hubs.com/knowledge-base/how-design-parts-fdm-3d-printing/?action/
25. I. Grgić et al., Accuracy of FDM PLA polymer 3D printing based on tolerance fields, Processes 11 2810, 2023. https://mdpi-res.com/d_attachment/processes/processes-11-02810/article_deploy/processes-11-02810.pdf
26. Polymaker, PolyMide PA6-CF TDS V5.4. https://polymaker.com/wp-content/uploads/lana-downloads/PolyMide_PA6_CF_TDS_V5.4.pdf
27. Polymaker, Fiberon PPS-CF10 TDS V1.1. https://fiberon.polymaker.com/wp-content/uploads/TDS_FIBERON-PPS-CF10_V1.1_EN-1.pdf
28. PAHT-CF technical data sheet V3.0 (filament maker; hosted by U. Waterloo). https://uwaterloo.ca/rapid-prototyping-centre/sites/default/files/uploads/documents/bambu_paht-cf_technical_data_sheet_v2.pdf
29. Polymaker, PolyLite ASA TDS V5.4. https://polymaker.com/wp-content/uploads/lana-downloads/PolyLite_ASA_TDS_EN_V5.4.pdf
30. Polymaker, PolyLite PC TDS V5.4. https://polymaker.com/wp-content/uploads/lana-downloads/PolyLite-PC_TDS_EN_V5.4.pdf
31. NIMS CNC study guide, Workpiece location and clamping. https://open-exam-prep.com/study-guides/nims-cnc/workholding-systems-fixture-design/workpiece-location-clamping
32. M. Matusky, Is GD&T included in the designs of component parts?, The Fabricator, 2024. https://thefabricator.com/thewelder/article/arcwelding/is-gdt-included-in-the-designs-of-component-parts
33. AMD Machines, Welding fixture design for robotic cells, 2025. https://amd-site.pages.dev/blog/welding-fixture-design-for-robotic-cells
34. Burns Stainless, Detailed header construction insights and tips. https://burnsstainless.com/blogs/articles-1/detailed-header-construction-insights-and-tips
35. HP Academy forum, Turbo manifold jigs/fixtures and warping. https://www.hpacademy.com/forum/general-engine-building-discussion/show/turbo-manifold-jigsfixtures-and-warping-how-to-manage-and-prevent-questions/
36. M. Lorono, Discussion about dual dimensions, SolidWorks blog, 2012. https://blogs.solidworks.com/products/solidworks/discussion-about-dual-dimensions/
37. Eng-Tips, Dual unit dimensioning thread. https://www.eng-tips.com/threads/dual-unit-dimensioning.354286
38. Genium Drafting Manual K6, Dimensioning and tolerancing, 1997. https://www.staff.city.ac.uk/~ra600/Drafting/Drawing%20manual.pdf
39. ASME Y14.5-2009 table of contents. https://asme.org/getmedia/da2ff89e-067b-4160-8e2e-53e6c7da1d3b/17707.pdf
40. iTeh, ISO 370:1975 catalogue page. https://standards.iteh.ai/catalog/standards/iso/daeaf63b-d4fb-4bee-ade4-2fc45fe54630/iso-370-1975
41. SIST ISO 370:1999 preview. https://cdn.standards.iteh.ai/samples/4346/c81b57bc27b348f1aea3957c5f8c838b/SIST-ISO-370-1999.pdf
42. ISO, ISO 370:1975 status page. https://committee.iso.org/standard/4346.html?browse=ics
43. SAE J390 Dual dimensioning engineering drawings, 1999 (abstract). https://saemobilus.sae.org/content/J390_199905
44. M. Cone, The importance of understanding CNC bender rotation directions, Advanced Tubular, 2026. https://advancedtubular.helpjuice.com/bending-terminology/the-importance-of-understanding-cnc-bender-rotation-directions
45. G. Winton, From the CAD station to the production floor, The Fabricator, 2008. https://www.thefabricator.com/thefabricator/article/tubepipefabrication/from-the-cad-station-to-the-production-floor
46. Summit Racing, 409 mandrel bend 2.5 in SUM-622154-409. https://www.summitracing.com/parts/sum-622154-409
47. MagnaFlow 10709 (reseller). https://www.automotivefittings.co.nz/en-au/products/magnaflow-smooth-transition-mandrel-bends-10709
48. JEGS, 555-319050 aluminized J-bend. https://www.jegs.com/i/JEGS/555/319050/10002/-1
49. Speedway Motors, mild steel U-bend 1-5/8 in. https://www.speedwaymotors.com/Mild-Steel-Exhaust-Pipe-Mandrel-U-Bend-1-5-8-,28638.html
50. Longlife, dealer webshop mandrel bends page 5. https://longlife.co.uk/dealer-webshop/mandrel-bends?page=5

Not retrieved in pass 2 (refused, redirect off the allowlist, captcha or gated): PMC thin-plate TIG distortion
(PMC6337268, captcha), PMC11084677, DTIC ADA457049 (Navy weld shrinkage study), ResearchGate (two), academia.edu,
science.gov, Summit MPE-10739 and product-line page, JEGS MagnaFlow and 319145 pages, MISUMI locating blog (redirect),
ASME Y14.5-2018 preview, ISO 370:1975 English sample (allowlist), mail-archive SI conversion doc (binary).
