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
  are a derived model).
* A numeric weld-shrinkage or angular-change figure for thin-wall TIG butt joints in tube.
* Bend ovality, wall-thinning or CLR tolerances from any exhaust bend maker; TPA cold-bending standard numbers.
* 409 stainless bend catalogues (titles seen in search, pages not opened); any Inconel 180° bend.
* Mild-steel TIG filler (ER70S-2/-6) and 409-to-304 filler from a source opened; AWS D18.1/D18.2 and D17.1 colour
  charts (not opened); AWS A5.16 itself.
* Exhaust flex axial/lateral movement ratings; slip-joint radial clearance.
* 3-2-1 locating / datum guidance, FDM hole and arc accuracy data, high-temperature filament data beyond what the
  page already holds, ASME Y14.5 dual dimensioning, NIST SP 811 / SI 10 rounding: the session's web-search budget ran
  out before these, and their pages could not be fetched without a search result.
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
