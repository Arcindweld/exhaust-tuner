# From a design to a job: what the tool should produce (research, 2026-11-23)

Scope: what a one-person custom exhaust and fabrication shop needs the tool to put out, for the shop itself (an
estimate, a build sheet / traveller, a job record) and for the customer (a quote, an honest sound demo, warranty and
care notes). The tool is private, not for sale. No owner rate, name or location is written here: every money figure
in a proposed output is an **input** (shown as `[shop rate]`, `[markup]`, etc.).

Tags: **verified** = read on the page named; **maker's claim** = a maker's or shop's own statement; **derived** =
worked here from sourced inputs (arithmetic shown); **unverified** = forum colour or not found. Inches and mm (or
US and SI units) are given together; a bracketed figure is a conversion done here.
Data files: `validation/job-outputs/` (see its README). No tool code was changed.

---

## One-page summary for the fabricator

What the tool already outputs (grep of web/index.html and fusion-addin): the Quick tab's **build sheet** (parts in
flow order, sizes, where each goes, a build order of steps, notes, and a "Copy build sheet" text box; scopes "full",
"cat", "axle" from "What are you building?"); the **turbo build sheet** (one self-contained file to save and print);
the X-pipe build sheet; the **cut list** (`cutListHtml`: piece number, straight or bend, cut length, marks along the
outside/inside, clocking from the last bend, which stock bend it comes from, a warning when no stock bend exists) and
the **order list** (`cutBuyHtml`: quantity, part, supplier and part number, bend use, straight tube with kerf); the
**Projects** dialog (saves every input, parts list, OpenWAM results and dyno points; export/import .json; compare two
projects); print-ready STLs from the add-in (print split, roundness check, tack jigs). What it does **not** produce:
any hours or labour estimate, any price total (the order list shows no prices, though 111 entries in the page's parts data carry a
numeric `price`), a consumables line, joint (weld) numbers, an inspection/leak-test/torque block, a sign-off, a customer-facing
quote, warranty or care text, outside-service lead times, or a job archive beyond the project file.
(Grep: "labour/labor" 2 hits, neither an estimate; "parts total", "shop rate", "consumable", "warranty" in an
output: none.)

Ranked changes (benefit first; effort S/M/L):

1. **Job estimate with calibration** — *new feature + needs owner data*, M. Count what the cut list already knows
   (joints, bend pieces, flanges/V-bands, bungs, hangers) and turn it into hours with a transparent formula (§1.4).
   The only well-sourced coefficients are the manual-TIG operating factor (arc-on 25–40 % of welding time, TWI) and
   arc time from weld length ÷ travel speed; everything else is an owner input, filled by a calibration from his own
   finished jobs (median of actual ÷ estimate, with the spread shown as the quote's range). Sanity check, derived:
   46 joints on 1-7/8 in (48 mm) V8 primaries give 5.6–18 h of fit-and-weld before mock-up; a shop-quoted V8
   header job ran ~10 h with a mock-up system and ~40 h by hand (Burns Stainless, maker's claim). So mock-up and
   routing time, not welding, is the big unknown, and it is what the scan-and-route side of the tool cuts.
2. **Build sheet becomes a traveller** — *new feature*, M. Number every joint on the cut list (J1, J2 … with a
   "shop" or "fit on car" class, the spool practice where fit-on-car welds are the tolerance budget), add a hold point
   "fit-up checked before final weld", a leak-test line (low pressure, soapy water; §2.3), a torque table filled from
   the clamp/sensor maker (§2.4), a hot/cold clearance and growth line (304 grows ~0.84 in / 21 mm over 118 in /
   3.0 m at +400 °C, derived), re-check intervals, and a sign-off block. The welding block (filler, purge, colour)
   is already specified in RESEARCH_FABRICATION §4; this adds the rest.
3. **Prices and lead times on the order list** — *new data*, S. `cutBuyHtml` prints no price although the Parts
   data has prices for many entries. Add price and its date read, a parts total, a consumables line (gas, filler,
   tungsten as owner inputs; per-joint gas and filler derived in §1.3), and outside services with typical lead
   times (ceramic coating 4–6 weeks at Jet-Hot in season; CNC bending from ~15 business days at Xometry; dyno
   booking ≥ 3 days at one shop).
4. **Customer quote page with options and an honest sound demo** — *new feature*, M. Three tiers (material, muffler
   choice, tip) built from saved projects; loudness-matched stock vs proposed clips with the dB(A) gap and the
   model's own error band; plain "what this includes / does not include" wording; legal-limit likelihood as a band,
   never a pass; warranty and care text as owner-edited templates (§3). Depends on 1 and 3.
5. **Job archive per vehicle** — *new feature*, S–M. The project file already holds the inputs; add a job manifest
   listing the scan, route, cut list, jig STLs, before/after recordings, dyno file, logged hours and as-built
   corrections, with a revision letter (initial "–", then A, B …, skipping I O Q S X Z per ASME Y14.35 as summarised
   by Gaston) so a repeat car starts from the last as-built set (§4).
6. **Print-time line for jig sets** — *new feature + owner measurement*, S. Show the jig set's plastic volume and an
   estimated print time from an owner-calibrated rate (actual ÷ slicer estimate on his printer); one forum owner's
   prints finished in 65–68 % of the slicer's estimate, so an uncalibrated figure can be a third off (§5).
7. **Fix nothing in code yet**: all of the above are proposals; no calculation changed here.

What could not be found: published labour-hour ranges by job type from any shop or trade page (cat-back, axle-back,
dual, turbo manifold, downpipe, bike system, repair). The figures that exist are a maker's customer anecdote, a
magazine's "about a week", and forum posts. That is why item 1 is a calibrated model and not a table of hours.

---

## 1. How custom exhaust and header work is estimated

### 1.1 Published hours and prices (data: `labour_hours_published.csv`)

| Job | Figure | Source | Tag |
|---|---|---|---|
| V8 long-tube headers by hand | ~40 h | Burns Stainless quoting a customer (PRI, Oct 2021) | maker's claim |
| Same, with a header mock-up system | ~10 h | same | maker's claim |
| V8 long tubes from scratch, 304, magazine build | "approximately one week" (elapsed) | All Chevy Performance, Sept 2024 | verified (not labour hours) |
| 4-cyl ram-horn manifold | 5 h (pre-made collectors) to 8–10 h (with jigs) to 16+ h (with back purge) | Honda-Tech forum | unverified |
| Mid-length headers, small V8 | 24+ h, not finished | GT40s forum | unverified |
| Cat-back, axle-back, true dual, turbo manifold, downpipe, bike full system, repair | **none found** | — | — |

Prices seen (for colour, not for the tool): a custom shop lists headers "$4,000+" and systems "$5,000+",
"based off time + material" (Scott's Hotrods page, read 2026-11-23); PRI 2021 says welding and fabrication shop rates
are "typically at least $75 per hour"; stainless costs $275–325 more than mild steel on one header kit (Stainless
Headers, 2021); coating $250–300 (2021). The forum's message on turbo/ram-horn manifolds is to charge the real hours.

### 1.2 How shops structure a quote (sources)

* **Build-up** (Clutter, The Fabricator 2023): a department hourly rate; **setup as its own line** (a standard
  time, divided by quantity); run time per operation from a formula (his laser example: inches of cut ÷ speed + pierces
  × pierce time); consumables (gas, wire/rod, safety gear) carried as **variable overhead in the rate**; materials and
  **outside processing** added to the sell price; operational overhead on top for a fully burdened price. No
  contingency line in his method.
* **Feedback** (Davis, The Fabricator 2013): compare the estimate against what the job actually took **step by
  step**, with setup and run logged separately; cost must come in under price; review good outcomes too.
* **Shop-supplies fee** (former dealership service manager, WardsAuto): 5–10 % of labour, capped around $20–30 per
  repair order; some shops drop the fee and raise the rate instead (single opinion piece; unverified as practice).
* **Custom header makers' intake**: Burns uses an engine/car/exhaust/racing spec form that generates a component list;
  Ultimate Headers asks for a 10-minute phone call and photos (PRI 2021). Suppliers advise a consultation covering
  budget, use, desired sound, drone and future plans (The Shop magazine, "Pipe Dreams").
* **Design/scan time, dyno, contingency**: no source gave these as standard quote lines. Dyno costs seen at one shop:
  $200 baseline (3 pulls with wideband), $150/h rental (Kinetik Motorsport page, read 2026-11-23).

Proposed quote lines for the tool (all values inputs): parts (from the order list, dated prices), outside services
(coating, bending, dyno), consumables (either a line from §1.3 or folded into the rate, owner's choice, as Clutter
does), labour by phase (design/scan, mock-up/tack, final weld, finish/install), and a range from the calibration
(§1.5) rather than an unexplained contingency percentage.

### 1.3 Consumables per joint (data: `consumables.csv`)

* **Argon cylinder time** (Stainless Headers calculator, maker's claim): 80 cu ft lasts 8.0 / 5.3 / 4.0 h at
  10 / 15 / 20 cfh [4.7 / 7.1 / 9.4 L/min]; torch and purge add (15 + 8 = 23 cfh [10.9 L/min] → ~3.5 h per 80 cu ft).
  TWI: a 10,000 L (200 bar) cylinder at 12–15 L/min gives 10–12 h of welding (its own arithmetic gives 11–14 h).
* **Filler**: buy 1.1 × the weld metal deposited for TIG (TWI). Weld metal for a light-filler square butt on
  2.5 in (63.5 mm) 16 ga: derived ~4.5 g, ~5 g of rod per joint (assumed reinforcement 2.8 mm² × 199.5 mm
  circumference × 8.0 g/cm³; the bead size is an assumption, not sourced). So 1 lb (454 g) of rod is roughly 90
  such joints (derived).
* **Purge per joint**: a 36 in (914 mm) section of 2.37 in (60 mm) ID holds 2.6 L [159 in³] (derived); at 10 L/min
  (HFT guide, see RESEARCH_FABRICATION §4) five volume changes take 1.3 min and ~13 L. The number of volume changes
  needed is **not sourced** — the real criterion is ≤ 0.1 % O₂ for stainless (HFT), so an oxygen meter or the
  owner's own timing should replace it.
* **Torch gas per joint** = flow × (arc time + pre/post-flow). At 12 L/min (25 cfh) and 4 min arc: ~48 L (derived).
* **Tungsten use per job**: not found.

### 1.4 Parametric hours model (data: `estimating_coefficients.csv`)

Plain words: hours come mostly from how many joints there are and how big they are, then from mock-up and routing,
then from the small jobs (hangers, bungs, flanges). Only the welding part has published coefficients; the rest the
shop fills from its own logged jobs.

```
hours = k × [ T_design + T_mockup
            + Σ_joints (t_weld(OD) + t_prep(OD)) × f_material × f_access
            + n_bendpieces × t_bendcut + n_hangers × t_hanger + n_flanges_vbands × t_flange + n_bungs × t_bung
            + T_install ]

t_weld(OD) = (π × OD ÷ travel speed) ÷ operating factor          (arc time ÷ arc-on share)
t_prep(OD) ≥ t_weld(OD)                                          (cut, face, clean, fit, tack)
```

| Coefficient | Value | Source | Confidence |
|---|---|---|---|
| operating factor, manual GTAW | 0.25–0.40 (excludes set-up and assembly) | TWI Job Knowledge 96 | verified |
| travel speed, thin-wall tube | ~2 in/min (51 mm/min) base; 4 in/min (102 mm/min) assumed fast case | 2 in tube: "a little over 3 minutes" arc per joint (Eng-Tips forum; automatic) → 6.28 in ÷ 3 min = 2.1 in/min, derived; Pollard 2.47 in/min on 6.35 mm plate; Webb et al. 18.9 in/min mechanised | unverified (forum anchor); 4 in/min is an assumption |
| t_prep vs t_weld | ≥ 1 × | Plymouth Tube reply: cutting, facing and cleaning can take more than the welding (Eng-Tips) | unverified |
| f_material (Ti vs 304; 321; mild) | owner input, start 1.0 | none found; Ace: Ti is TIG-only, strict shielding and cleanliness | not found |
| f_access (bench vs under car) | owner input, start 1.0 | none found | not found |
| T_design, T_mockup, t_bendcut, t_hanger, t_flange, t_bung, T_install | owner inputs, start blank | none found; mock-up dominates (Burns: 40 h → 10 h with a mock-up system) | not found |
| k (calibration multiplier) | 1.0 until fitted | §1.5 | owner data |

Derived per-joint fit-and-weld time (t_weld + t_prep with t_prep = t_weld), travel 2–4 in/min, operating factor
0.25–0.40:

| OD | Circumference | Arc time | t_weld | Joint total |
|---|---|---|---|---|
| 1.5 in (38.1 mm) | 4.71 in (120 mm) | 1.2–2.4 min | 2.9–9.4 min | 5.9–19 min |
| 1-7/8 in (47.6 mm) | 5.89 in (150 mm) | 1.5–2.9 min | 3.7–12 min | 7.4–24 min |
| 2.5 in (63.5 mm) | 7.85 in (199 mm) | 2.0–3.9 min | 4.9–16 min | 9.8–31 min |
| 3 in (76.2 mm) | 9.42 in (239 mm) | 2.4–4.7 min | 5.9–19 min | 12–38 min |

Consistency checks (derived, joint counts estimated here from a typical layout):

* V8 long tubes, 8 primaries × ~5 joints + ~6 collector/V-band joints = ~46 joints at 1-7/8 in → 5.6–18 h of
  fit-and-weld. Burns' "~10 h with a mock-up system" sits inside; "~40 h by hand" implies ~20–35 h of mock-up and
  rework. The model's welding terms are plausible; mock-up must be a separate, calibrated term.
* 4-cyl ram-horn, ~16 joints at 1.5 in → 1.6–5.0 h of fit-and-weld; forum totals 5–16 h. Again the remainder is
  mock-up, collector work and purging set-up.
* A dual 2.5 in system with ~20 joints → 3.3–10.5 h of fit-and-weld, before hangers, mock-up, removal and install.

How it scales: welding and prep time grow with **joint count × circumference**; a bend piece adds a cut and two
joints; titanium and on-car joints add unknown factors the shop must measure. The industrial piping "inch-dia"
method weights work by diameter the same way (a butt-weld 90° elbow counts 1.5 × NPS, a tee 3 ×; thick alloy
1.1–1.5 ×), which supports the per-diameter scaling, though its numbers are for heavy pipe, not exhaust tube.

Material waste: the tool already bins pieces into stock bends with 1/16 in (1.6 mm) kerf and tells the user to buy
the next stock length of straight; icengineworks' practice of one spare bend per CLR is in
RESEARCH_TOOLS_AND_USABILITY C1. No published percentage waste allowance for exhaust work was found; weld-wire loss of
10–15 % appears in a pipe-estimating forum reply (unverified).

### 1.5 Calibration from the owner's own jobs (template: `job_log_template.csv`)

1. For every finished job, log actual hours by phase (design/scan, mock-up/tack, final weld, finish/install) —
   Davis's "per step, setup separate" — and the model's estimate made before the job.
2. Ratio rᵢ = actualᵢ ÷ estimateᵢ. Calibration k = median of rᵢ (robust to one bad job); use the mean of ln rᵢ if
   all jobs are similar.
3. Spread s = standard deviation of ln rᵢ. Quote range = estimate × k × e^(±s) (about two jobs in three fall inside)
   — this replaces a guessed contingency.
4. From ~3 jobs: one k for everything, shown with its wide range. From ~3 of one job type: a k for that type. From
   ~10 jobs: fit the per-term coefficients (mock-up per joint, per hanger…) by non-negative least squares on the phase
   logs, then go back to a single k on top.
5. Re-fit after every job; show the date and N on the estimate.

Illustration only (made-up numbers, not data): estimates 12, 20, 8 h, actuals 15, 23, 11 h → r = 1.25, 1.15, 1.38;
k = 1.25; ln r = 0.223, 0.140, 0.322, s = 0.091; next job estimated 16 h → 20 h × e^(±0.091) = 18.3–21.9 h.

How to validate: after ten logged jobs, check that about two-thirds of actuals fell inside the quoted range; if far
fewer did, the range is too narrow (s under-estimated) or a term is missing.

---

## 2. Build sheet / traveller for tube work

### 2.1 What a traveller holds (sources)

Pipe-spool practice (NCCER boilermaker study guide summary): the drawing is split into spools; the spool sheet,
cut list and bill of material are made; the traveller lists each step in order — receive and check material, transfer
the material mark to offcuts before cutting, fit-up (check hi-lo and gap), weld (record welder and filler lot against
the **weld number**), visual inspection, tests, cleaning/coating, final dimensional check and release. Each weld has
a unique number and a class: shop weld, field weld, or **field-fit weld** — "the system's tolerance budget". Hold
points stop work until signed. A pipe-spool fabricator's software complements rather than replaces the paper
traveller (Heston, The Fabricator). The cut list in this tool already numbers pieces, gives cut length on the
centreline, marks along the outside and inside, and clocking from the last bend; RESEARCH_FABRICATION §6 adds an
"inside of bend" mark and machine-zero note for LRA tables.

### 2.2 Inspection and acceptance

* Fit-up: square ends, zero visible gap, hi-lo ≤ 15 % of wall (RESEARCH_FABRICATION §4, Henon & Tan).
* Visual acceptance for stainless tube: AWS D18.1 covers manual and orbital GTAW of stainless tube ≥ 1/4 in (6 mm)
  and has a figure of maximum allowable discontinuities and one of **weld discoloration levels on the inside** of
  austenitic tube, but only the preview (scope and contents) was opened — **numbers not retrieved**. Titanium colour
  acceptance (TWI) is in RESEARCH_FABRICATION §4.
* A production header maker checks flange and collector welds by shining a light through: a pinhole or gap shows
  light (Hedman, Hagerty article).

### 2.3 Leak testing

| Method | Pressure | Source | Tag |
|---|---|---|---|
| Diagnostic smoke machine, cone adaptor in the tailpipe | 0.5 psi = 13 in H₂O (3.4 kPa); test cold, engine off, heat can seal small leaks | Redline Smoke Pro manual | maker's claim |
| Plate on the head flange, plug or inner tube on the collector, shop air + soapy water | 2–20 psi (14–138 kPa); "even 2 psi" finds leaks; one poster says in use it rarely exceeds 3 psi (21 kPa) | lateral-g forum | unverified |
| Turbo hot side, plate on turbine flange | 1–10 psi (7–69 kPa); V-band joints the commonest leak | LS1Tech forum | unverified |

Proposed line (rule change, no code yet): "Leak test cold: smoke, or shop air through a regulator at 2–3 psi
(14–21 kPa) with soapy water on every joint; plugs pointed away; tick each joint number." The 2–3 psi is the low end
of the forum range, chosen because a thin plug or tape seal can blow off; it is a judgement, not a standard.

### 2.4 Torque (data: `torque_and_checks.csv`)

| Fastener | Value | Source |
|---|---|---|
| O₂ sensor M18 × 1.5 | 26–33 ft-lb (35–45 N·m), or finger tight + ½–¾ turn; supplied anti-seize; new gasket | NGK/NTK |
| O₂ sensor M12 | 13.2–17 ft-lb (18–23 N·m), or + ¾–1 turn | NGK/NTK |
| V-band clamp | **maker-specific**: Ace 10–14 ft-lb dry / 7.2–10 lubed (13.6–19 / 9.8–13.6 N·m); MagnaFlow downpipe 70 in-lb (7.9 N·m); one article's example 45 in-lb (5.1 N·m) in stages (70 %, tap, 100 %, repeat) | Ace; MagnaFlow; EngineLabs |
| Band clamp | 40–45 ft-lb (54–61 N·m) | MagnaFlow |
| Header bolts 3/8 in / 5/16 in | 25 ft-lb (34 N·m) / 18 ft-lb (24 N·m) with anti-seize; check at 50 and 500 mi (80 and 800 km) | Blueprint Engines |
| ARP studs/bolts | ARP's sheet, with ARP lube; stainless galls; never re-torque hot | ARP FAQ |

The V-band spread (5–19 N·m) is a factor of nearly four between makers: the build sheet should carry the value of the
clamp actually used (a field on the part) and leave it blank otherwise.

### 2.5 Final checks

* Thermal growth: 304 mean expansion 17.8 µm/m/°C (0–315 °C) and 18.4 (0–538 °C) (Atlas Steels). A 118 in (3.0 m)
  system at +400 °C (+720 °F) grows ~0.84 in (21 mm) (derived) — hangers must be rubber-isolated and let it move.
  Hanger preload practice: **not found**.
* Clearances: one maker's install practice is wires and hoses ≥ 6 in (152 mm) from exhaust heat, 8 in (203 mm)
  preferred (Banks). Fuel/brake-line clearance numbers: not found.
* Re-check fasteners after 25–50 mi (40–80 km) (MagnaFlow) and 50 / 500 mi (Blueprint).
* Coated parts: not during engine break-in; heat wrap voids coating warranties (Jet-Hot, Kooks).

### 2.6 Recommended template (plain language, dual units)

1. Header: job ID, vehicle, revision letter and date, material, OD × wall (in and mm).
2. Order list with dated prices, outside services and their lead times.
3. Cut list with joint numbers: J1 … Jn, each "shop" or "fit on car" (leave one fit-on-car joint per run as the
   tolerance budget).
4. Jig list: STL names, print time (§5), "tack only" and keep-out (RESEARCH_FABRICATION).
5. Welding block per joint: filler, purge target, torch gas, cup (RESEARCH_FABRICATION §4).
6. Tack order: mock-up with tacks only (already in the build order); balanced or skip sequence (Levi, in
   RESEARCH_FABRICATION; no numeric spacing found).
7. Hold point: fit-up checked (gap, hi-lo, clocking marks) — initials, before final weld.
8. Leak test line with each joint ticked; method and pressure.
9. Torque table from the parts used; re-check interval.
10. Final checks: hot/cold clearance, growth allowance at hangers, heat shields, tip position, sound check at cruise.
11. Sign-off: built by, date, hours logged by phase (feeds §1.5).

---

## 3. Customer-facing deliverables

### 3.1 Quote layout and options

Three tiers ("good, better, best") ordered by price, each building on the one below, with gradual steps and clear
added value; options can be listed in the quote for the customer to pick; price each item, then the package
(Jobber Academy). No close-rate statistic with a source was found. For exhaust work the natural tiers are material
(aluminized/mild → 304 → titanium), muffler choice (sound level), and tip/finish (coating). Makers label sound tiers by
words, not numbers: Borla's Touring (quietest, "only slightly louder than stock"), S-Type and ATAK pages give no dB
figures; one retailer rated systems 1–3 against stock at idle, acceleration and cruise from a staff panel with an
unpublished dB-meter baseline (Mid America Motorworks newsletter). Suppliers advise shops to share before-and-after
sound clips (The Shop magazine).

### 3.2 Honest predicted-sound A/B (builds on earlier briefs)

What to show and say (proposed wording rules):
* **Loudness-matched playback**: match clips by ISO 532-1 loudness and show the dB(A) and dB(C) gaps beside the play
  buttons (RESEARCH_LOUDNESS_AND_DRONE item 8; RESEARCH_TOOLS_AND_USABILITY C3). Then let the customer hear the
  level difference as a separate, labelled step.
* **What it is**: "a model's prediction for this design at the tailpipe, outside the car, from the engine's
  pulses and the pipes". **What it is not**: a recording, cabin sound, mechanical noise, or how a phone video of a
  real car sounds. (Which sources the page's synthesis includes was not traced here — confirm in code before the
  wording ships.)
* **Confidence**: quote the model's own stated error (the target-sound results caption gives ±2 dB on its loudness figure; about
  4 dB overall on its check case per RESEARCH_TOOLS_AND_USABILITY C4) and the earlier briefs' "how far to trust it" text; say "within about N dB",
  never "exactly".
* **Legal limit**: state a likelihood band against the limit the owner types (e.g. California's 95 dBA stationary
  test at 20 in / 0.5 m), from the model's level ± its error: "likely under", "close — measure it", "likely over".
  Never "passes". (RESEARCH_LOUDNESS_AND_DRONE has the test geometry.)
* **Real recordings first** where they exist: the owner's own calibrated before/after clips (RECORDING_PROTOCOL) are
  stronger evidence than any prediction.

### 3.3 Photos and records

The only sourced records practice found is traceability in spool work (material marks, welder and filler against the
weld number, test results; Heston; NCCER). Proposed: photos per phase stored with the job (mock-up, each fit-on-car
joint, finished welds, installed, clearances), named by joint number.

### 3.4 Warranty wording seen on public pages (data: `warranty_and_care.csv`; not legal advice)

Common pattern (paraphrased): a limited lifetime (or fixed-term) warranty against defects in materials and
workmanship for the original purchaser, repair or replace only. Repeated exclusions: heat discoloration (MBRP every
tier; Vance & Hines; Sanderson), coatings/polish/paint (Kooks; Stainless Works), racing (Stainless Works; Kooks),
improper installation, crash, modification or added wraps (Kooks; Vance & Hines), labour and shipping (Stainless
Works; Vance & Hines), and — relevant to custom work — products whose **design, material or hangers were specified by
someone other than the maker** (Stainless Works). Mufflers often carry a shorter term than the pipework (Kooks: 2
years). One custom shop offers lifetime-of-the-part workmanship, non-transferable, installed by a qualified
fabricator (Scott's Hotrods). The tool should hold the owner's own text as an editable template; it should not
generate warranty terms.

### 3.5 Care instructions (sources)

* Stainless discolours with heat — normal (Fortnine; Sanderson). Causes of strong colour: rich mixture, timing, high
  back pressure, oil burning (Sanderson). Clean with mild soap; wax slows bluing (Sanderson).
* Titanium and carbon: mild soap only (Fortnine).
* Ceramic coating: wipe with solvent before first start, no spray cleaners (Sanderson); never polish colour coats, no
  pressure washer, clean only when cool (Jet-Hot).
* Packed silencers: road repack every 11,000–16,000 km (≈ 6,800–9,900 mi); some off-road every 6–8 riding hours
  (Fortnine). Packing break-in guidance: not found.
* Re-check clamps and flange bolts after 25–50 mi (40–80 km) and again at ~500 mi (800 km).

---

## 4. Job data worth saving for repeat work

What to store per vehicle (proposed manifest; items in **bold** the tool already makes): scan (mesh + alignment
targets), **route and keep-outs**, **cut list and order list**, **jig STLs**, the project .json (**every input,
OpenWAM results, dyno points**), before/after recordings with the RECORDING_PROTOCOL metadata, dyno files, logged
hours by phase (§1.5), photos by joint number, as-built corrections (the measured length of each fit-on-car joint and
any re-clocked bend), parts actually used with prices and dates, and the customer's chosen tier.

Naming and versioning: `<year>-<make>-<model>-<engine>/<job id>/` with a revision letter per released build set.
ASME Y14.35 (as summarised by Gaston, NDIA 2008): first release shows "–"; changes take A, B, C …, skipping I, O, Q,
S, X, Z; record every change in a revision history block; a lost drawing re-drawn unchanged keeps its letter.

Reuse of fixtures: a production header maker keeps racks of heavy welding, assembly and cutting jigs per design and
starts each new design from a prototype that fits, scanned to a 3D file that drives the CNC bender (Hedman,
Hagerty). A small fixture builder designed a modular fixture holding more than one part (Vaughan, The Fabricator
2006). For this shop that maps to: keep the jig STL set and the as-built route under the vehicle folder, so a repeat
car reprints the same cradles and starts from the corrected lengths.

---

## 5. Scheduling and throughput facts (data: `lead_times_and_outside_services.csv`)

| Item | Lead time / rate | Source | Tag |
|---|---|---|---|
| Ceramic coating, Jet-Hot 1300 / 2000 | 4 / 6 weeks (busy season, "temporarily extended") | Jet-Hot FAQ | maker's claim |
| Ceramic coating, Swain Tech, one job | "a few weeks"; ~$450 per pair of V8 headers (2022) | Grassroots Motorsports | verified (one job) |
| CNC tube bending bureau | from ~15 business days after order | Xometry FAQ | maker's claim |
| Small bending service | case by case; ±1° per bend, ±2.5° rotation, placement 1/8 in (3.2 mm) | Rogue Fabrication | maker's claim |
| Dyno | book ≥ 3 days ahead at one shop | Kinetik Motorsport | maker's claim |
| Material (bends, Ti tube) | no lead-time statement found on the supplier pages opened | Ace (Ti bends post 2019) | not found |
| 3D-print time | slicer estimate is the practice; one owner's prints finished in 65–68 % of the estimate (4h15→2h53, 2h20→1h34, 7h59→5h13) | Prusa forum | unverified |

Print-time proposal: the add-in knows each jig block's volume. Show "plastic volume V cm³ (in³); estimated print
time = V ÷ [owner's measured cm³/h] × [owner's actual ÷ slicer ratio]". No published volume-to-time rate was opened
(a PMC paper on print-time prediction was blocked by a browser check), so both rates are owner measurements: slice
one jig set, print it, record both times.

---

## 6. Ranked recommendations for the tool

| # | Output | Inputs needed | Exists today | Effort | Risk |
|---|---|---|---|---|---|
| 1 | Job estimate + calibration (§1.4–1.5) | joint/bend/hanger/flange/bung counts (from cut list and build sheet), OD, material, access, `[shop rate]`, the job log | cut list counts pieces; build sheet counts hangers; nothing converts to hours | M | Read as a promise: always show range and N jobs behind k |
| 2 | Traveller build sheet (§2.6) | cut list, parts used (torque fields), material (welding block) | build sheet, build order, cut list, "tack only" jig text | M | Torque values differ by maker: blank unless the part carries one |
| 3 | Prices, total, consumables, outside services on the order list (§1.3, §5) | Parts prices with dates; owner gas/filler costs; lead-time table | order list without prices; 111 priced Parts entries | S | Stale prices: show date read |
| 4 | Customer quote + honest sound page (§3) | saved projects (tiers), loudness-matched clips, limit input, owner's warranty/care text | Projects, Sound tab playback, loudness estimate | M | Prediction taken as fact: fixed wording, error band, "likely" bands |
| 5 | Job archive manifest + revision letters (§4) | file paths/links, phase hours, as-built corrections | project export/import and compare | S–M | Large scans: store links, not copies |
| 6 | Jig print-time line (§5) | jig volume (add-in), owner's two rates | jig generator, STL export | S | Uncalibrated estimate up to a third off |

How to validate the set: run one real job through it — estimate, traveller, quote — log the actual hours and print
time, and check the order list total against the receipts.

---

## What could not be found or verified

* Published labour-hour ranges by job type from a shop or trade body (cat-back, axle-back, true dual, turbo
  manifold, downpipe, bike full system, repair section). Only anecdotes found.
* Labour multipliers for titanium vs stainless vs mild, and for on-car vs bench work.
* Manual TIG travel speed on 16 ga exhaust tube from a supplier calculator (only a forum figure for automatic
  2 in tube, thick-plate and mechanised data).
* Tungsten consumption per job; the number of purge volume changes to reach ≤ 0.1 % O₂.
* AWS D18.1 / D17.1 visual acceptance numbers and discoloration chart (preview only).
* A standard or maker figure for leak-test pressure on fabricated exhaust (only a smoke-machine spec and forum posts).
* Hanger preload practice; fuel and brake line clearance numbers.
* Packing break-in guidance; material (bend/tube) lead times; a published print-time-from-volume rate.
* Close-rate effect of tiered quotes (no sourced statistic).
* Not retrieved: PMC print-time paper (browser check); a dyno-rate page that redirected to an unrelated domain (not
  followed); JEGS hanger article (site error); NZTA inspection manual (bot check); full Ultimate Headers terms
  (page truncated); duPont Registry recording article (body missing).

---

## Sources opened (author, title, year, URL)

* Performance Racing Industry, "Turning Pipe Dreams Into Reality", 2021. https://www.performanceracing.com/magazine/featured/10-01-2021/turning-pipe-dreams-reality
* T. L. Byrd, "Built Not Bought: how to build custom headers from scratch", All Chevy Performance, 2024. https://digital.allchevyperformance.com/previewissue/september-2024/how-to-build-custom-headers-from-scratch/
* Honda-Tech forum, "Fabricators! How long for a tubular manifold?". https://honda-tech.com/forums/sitemap/t-2493711.html
* GT40s forum, header prices thread. https://www.gt40s.com/goto/post?id=364625
* Scott's Hotrods, custom exhaust headers and exhaust systems (read 2026). https://www.scottshotrods.com/custom-exhaust-headers-and-exhaust-systems/
* Motorcycle & Powersports News, "Exhaust system builds, materials and developments". https://www.motorcyclepowersportsnews.com/exhaust-system-builds-materials-developments/
* TWI, Job Knowledge 96 "Welding costs" and 97 "Welding costs continued". https://www.twi-global.com/technical-knowledge/job-knowledge/welding-costs-096 ; https://www.twi-global.com/technical-knowledge/job-knowledge/welding-costs-continued-097
* Stainless Headers, Argon bottle usage calculator. https://www.stainlessheaders.com/p-35896-argon-bottle-usage.html
* K. Webb, M. Kadlec, B. Hemmert, "Pulsed GTAW for stainless steel", Tube & Pipe Journal, 2010. https://www.thefabricator.com/article/arcwelding/pulsed-gtaw-for-stainless-steel
* Weldmonger, "Best TIG welding settings for stainless". https://www.weldingtipsandtricks.com/best-tig-welding-settings-for-stainless.html
* Eng-Tips, "Stainless pipe butt welding cost estimating". https://www.eng-tips.com/threads/stainless-pipe-butt-welding-cost-estimating.213819
* Industrial Monitor Direct, "Calculating piping inch-dia for fabrication works estimation". https://industrialmonitordirect.com/blogs/knowledgebase/calculating-piping-inch-dia-for-fabrication-works-estimation
* G. Davis, "Job shop estimating: control and feedback methods", The Fabricator, 2013. https://www.thefabricator.com/thefabricator/article/shopmanagement/job-shop-estimating-control-and-feedback-methods
* D. Clutter, "Estimating basics and quoting jobs in custom metal fabrication", The Fabricator, 2023. https://thefabricator.com/thefabricator/article/shopmanagement/estimating-basics-and-quoting-jobs-in-custom-metal-fabrication
* WardsAuto, "To fee or not to fee". https://www.wardsauto.com/news-analysis/question-fee-or-not-fee
* NGK/NTK, "Oxygen sensor installation". https://ngksparkplugs.com/?p=1485
* Ace Race Parts, "V-band clamp installation". https://support.aceraceparts.com/en-US/v-band-clamp-installation-42198
* MagnaFlow, System Performance Turbo Downpipe GM instructions (PDF). https://www.magnaflow.com/cdn/shop/files/f3f6ea7c82309a4daff609a13b25440c.pdf
* EngineLabs, V-band clamps article. https://www.enginelabs.com/?p=94030
* Blueprint Engines, "What do I torque my header bolts to?". https://knowledgebase.blueprintengines.com/knowledge/what-do-i-torque-my-header-bolts-to
* ARP, Fastener installation FAQ. https://arp-bolts.com/tech/fastener-installation-faq
* lateral-g forum, "Testing home built headers for leaks". https://www.lateral-g.net/forums/archive/index.php/t-49421.html
* LS1Tech forum, "Leak test hotside". https://ls1tech.com/forums/forced-induction/1824577-leak-test-hotside.html
* Redline Detection, Smoke Pro Total Tech operations manual. https://cdn.shopify.com/s/files/1/0149/0803/files/Smoke_Pro_Total_Tech_Operations_Manual.pdf
* AWS D18.1/D18.1M:2009 preview (ANSI webstore). https://webstore.ansi.org/preview-pages/AWS/preview_AWS+D18.1+D18.1M-2009.pdf
* T. Heston, "How a pipe spool fabricator digitized traceability for welders", The Fabricator. https://www.thefabricator.com/thefabricator/article/tubepipefabrication/how-a-pipe-spool-fabricator-digitized-traceability-for-welders
* Open Exam Prep, NCCER boilermaker "Spool fabrication workflow". https://open-exam-prep.com/study-guides/nccer-boilermaker/pipe-fabrication/spool-fabrication-workflow
* Gaston, "Engineering drawings Y14.35" (NDIA, 2008). https://ndia.dtic.mil/wp-content/uploads/2008/technical/GastonEngineeringDrawingsY14_35.pdf
* S. Vaughan, "Using job shop habits for a custom project", The Fabricator, 2006. https://www.thefabricator.com/thewelder/article/shopmanagement/using-job-shop-habits--for-a-custom-project
* Hagerty, "Here's how Hedman Hedders makes a high-performance exhaust". https://www.hagerty.com/media/?p=5493
* Borla, "The Borla sound". https://www.borla.com/products/the-borla-sound/
* Mid America Motorworks, exhaust newsletter (PDF). https://mamotorworks.com/production/website/corvette/newsletterarchive/exhaust.pdf
* Jobber Academy, "Good better best pricing examples". https://www.getjobber.com/academy/good-better-best-pricing-examples/
* The Shop magazine, "Pipe dreams: aftermarket exhausts". https://theshopmag.com/features/pipe-dreams-aftermarket-exhausts/
* Rennlist forum, "Does Kline exhaust really sound like this?". https://rennlist.com/forums/991-turbo/1122621-does-kline-exhaust-really-sound-like-this.html
* LMR, Ultimate Headers warranty. https://lmr.com/page/ultimate-headers-warranty
* Stainless Works, warranty and return policy (PDF). https://www.phastekperformance.com/content/warranty/Stainless_Works_Warranty_and_Return_Policy.pdf
* JEGS help centre, Kooks warranty. https://helpcenter.jegs.com/hc/en-us/articles/360057466034-KOOKS-Warranty
* Vance & Hines, warranty. https://www.vanceandhines.com/page/warranty
* MBRP, warranty. https://www.mbrp.com/us-en/warranty
* Sanderson Headers, "Finish & up-keep". https://sandersonheaders.freshdesk.com/support/solutions/articles/6000016768/thumbs_up
* Fortnine, "Motorcycle exhaust care: bluing, cleaning and repacking". https://fortnine.ca/en/motorcycle-exhaust-care-bluing-cleaning-and-repacking
* Jet-Hot, FAQ. https://jet-hot.com/faq
* T. Suddard, "Are all header coatings the same?", Grassroots Motorsports, 2022. https://grassrootsmotorsports.com/project-cars/1965-mustang-fastback/are-all-header-coatings-same-project-vintage-race
* Performance Racing Industry, "Through thick and thin", 2022. https://performanceracing.com/magazine/featured/06-01-2022/through-thick-and-thin
* Xometry, tube cutting and bending FAQ. https://community.xometry.com/kb/articles/731-tube-cutting-and-bending-frequently-asked-questions
* Rogue Fabrication, bending service. https://roguefab.com/?p=14966
* Kinetik Motorsport, dyno rental rates. https://kinetikmotorsport.com/pages/dyno-rental-rates
* Ace Race Parts, "Titanium mandrel bends available now", 2019. https://aceraceparts.com/blogs/news/titanium-mandrel-bends-available-now
* Ace Race Parts, "Comparing 304 stainless steel and CP1 titanium". https://www.aceraceparts.com/blogs/news/comparing-304-stainless-steel-and-cp1-titanium-in-high-performance-exhaust-systems
* Prusa forum, "Correcting time estimates". https://forum.prusa3d.com/forum/prusaslicer/correcting-time-estimates
* Atlas Steels, 304/304L/304H grade data sheet. https://atlassteels.com.au/stainless-steel-304-304l-304h-grade-data-sheet-23-04-21
* Banks, Monster exhaust manual p.2 (ManualsLib). https://www.manualslib.com/manual/1368784/Banks-Monster.html?page=2
* Borla, 60578 installation guide (PDF). https://images.carid.com/borla/items/pdf/60578-installation-guide.pdf
