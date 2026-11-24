# Advice round, 2026-11-24 (branch agent117/adv1)

The latest research briefs turned into plain, sourced guidance on the calculator's design tabs. Every new card says
what to do first, then why, with its source and a confidence word (sourced, maker's claim or estimate). Legal content
is information, not legal advice. Nothing in this round advises removing or defeating emissions equipment.

The wave solver, everything it calls, the Sound tab and playback were not edited (another agent owns them). Items for
that agent are listed under "Handed to the sound agent".

New test: `web/tests/advice_ui.js` (no wave runs; about 40 s). It checks every item below.

## 1. Label fixes (docs/RESEARCH_GEOMETRY_TO_SOUND_2026-11-23.md)

- **Parts list.** Each entry can now carry a "Measured" line with its quality grade and the number of cases (a `meas`
  field on `OPTS`, drawn on each card). Entries with no measured case say "no measured case".
  - Straight-through packed muffler: the tone line "Loud, smooth, deep" is gone. It now says "Smooth, deep; not
    reliably loud". The loudness meter goes from 1 to 0 and the "louder" goal is removed. The measured line gives
    80–83 dB at idle and 90–94 at cruise on one V8 (B-).
  - Glasspack: "Loud; raspier..." becomes "Raspier as the packing wears; the level depends on the can more than the
    type". The meter goes from 1 to 0 (the one comparison is quality C).
  - Turndowns and side exits: "Louder beside the car" becomes "About 2–3 dB(A) quieter at a roadside meter in one test"
    (B). The drone remark is kept, labelled as a model claim.
  - Measured ranges added: resonator delete (+4 to +6 dB idle, +7 to +14 at ¾ revs, B), inline straight-through
    resonator (−10 to −12 dB(A), B-; the meter goes from 0 to −1), catalyst (3–10 dB of quieting standing still, B),
    no muffler (+4 to +11 idle, +5 to +13 cruise, B-; V-twin straight pipes +18 dB, B), can length (17 to 22 in, 432 to
    559 mm: −1.3 dB(A), B), H against Y on a V6 (A-), tailpipe length (A). X, H or no crossover on a V8, J-pipe,
    Helmholtz in a car cabin, pipe diameter, tips and a GPF on a car all say there is no measured case.
- **±4 dB on muffler-type guidance**: in the Parts list caption, the Mufflers tab's "Muffler types" guide (a new "How
  sure is the type?" line), the Quick tab's muffler line, the "estimated from type" tag on the shop parts and the
  method notes.

## 2. Emissions-legal card (docs/RESEARCH_EMISSIONS_LEGAL_BUILDS_2026-11-23.md, validation/emissions-legal/)

- Cats tab, new section "Legal check for this design". Pick where the change is: after the last converter, ahead of
  it, the converters themselves, or the engine computer. Then pick where the car is registered (California, another US
  state, EU or UK) and the model year. You get a one-line card with its source. Pre-1976 California cars get the
  Smog Check exemption with the tampering-law caveat.
- The California replacement-converter position check: the front face must be within 3 in (76 mm) of the factory one.
  When the converter moves back, the light-off delay is estimated at about 2 s per inch (0.09 s/mm), from one engine,
  labelled an estimate.
- The oxygen-sensor check. If the sensors stay at the factory position, it says that is what the EOs require. If you
  fit a new bung, the makers' thresholds apply: at least 10° above horizontal, 2 to 4 in (51 to 102 mm) after the
  collector, more than 18 in (457 mm) from the exit, not on the outside of a bend, and no slip joint ahead of it. The
  downstream sensor needs 15 in (381 mm) of leak-free pipe ahead of it. Sensor hex and element temperature limits are
  shown too.
- Readiness note, the AIR/EGR port note, and a "never" line (no straight pipe, no sensor spacers, no monitor-deleting
  tune).
- The Quick tab's traveller now ends with a printable "Emissions job sheet": this design's line, the 12-point checklist
  from the brief and the customer-sheet wording. It is in the copied text too.
- Code: `emisCard`, `emisHtml`, `EMIS_UI`, `EM_CHECKLIST`. The first draft was named `legalHtml` and silently replaced
  the Sound tab's street-test function of the same name. That was caught in testing and renamed.

## 3. Cams (docs/RESEARCH_CAM_LIBRARY_2026-11-24.md, validation/cam-library/)

- The single +27° seat estimate is now a table by cam type (`EVO_OFFS`): hydraulic roller 24 (0.006 in card) or 28
  (0.004 in / SAE card), hydraulic flat tappet 25 (Crane-style 28), solid flat 18, solid roller 17, overhead cam on
  1 mm cards 20, Honda K 26.5, and Harley 27 labelled "no seat data found". The text shows each type's range and how
  many cams it rests on. A new "Cam type" select sits on the 4-Stroke and Headers tabs. "Not sure" keeps +27 and says
  the range. A 1 mm card with no type given uses the overhead-cam row.
- The LS3 keeps GM's own seat figure (66° at 0.004 in), and its hint now names the 0.004 in (0.1016 mm) check lift.
  The library cams carry their type (`ctype`).
- 40 aftermarket cams with events on a stated basis, all quality A, from `cams.csv` (`CAM_LIB_AFTER`). They are listed
  in their own group of the pick-list, and picking one fills the cam only, not the engine. Card seat events are used
  where the card gives them (for example the COMP LSR 235: 82° seat at 0.006 in). Derived events are labelled.
- The 1 mm option now reads "1 mm valve lift (most OHC cards)". A 0.053 in option (Harley aftermarket cards) is on
  the Headers tab only. Its 4-Stroke counterpart needs a solver change, handed over below.
- Phaser engines are labelled "one phaser position, range not published".
- Regression: the LS3 at 4,600 rpm stays 42.5 in (1,078 mm). New tests cover a solid roller (77° seat from 60°, a
  primary 1.31 in (33 mm) shorter at 6,500 rpm than with +27) and an OHC card (48° at 1 mm gives 68°).

## 4. Drone (docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md, follow-up 2026-11-24 pass 2)

New Quick tab section "Cabin drone: gearing and body":
- Cruise rpm from the gearing: pick the transmission (top gears from `cruise_firing_frequency.csv`, or type one), then
  the axle ratio, the tyre diameter and the speed (mph or km/h). It shows a table at 55, 65, 70 and 80 mph (89, 105,
  113 and 129 km/h). Cylinder-deactivation modes are included (V8 on 4: RPM ÷ 30; V6 on 3: RPM ÷ 40), with the
  V4-mode truck warning. Once the gearing is set, it becomes the Quick drone check's cruise rpm, unless a cruise rpm
  is typed. With no gearing, the 2,200 rpm guess stays and is named as a guess.
- Cabin boom band from the body style plus the inside length: 0.90 · c ÷ 2L, ±15 %, over the body's length range
  until you measure it. Sedans get the trunk-coupled band, hatches, wagons and SUVs the 25–50 Hz pumping band, and
  every body the second mode. Rows with no measured cabin are labelled "Formula only". Tones that land in a band are
  marked.
- The J-pipe length at 20, 43 and 95 °C (68, 110, 203 °F), with "Cut long, trim back" and what each ½ in (13 mm)
  moves. The notch width (at least 10 dB) in Hz and rpm for a branch the size of the main pipe (the default), one
  size smaller, and half size. The note that a fixed branch can raise the level just outside its notch.
- It says plainly that the tool predicts where a car drones, not how loud it is inside.

## 5. Muffler families (docs/RESEARCH_MUFFLERS_2026-11-23.md, internals library)

New Mufflers tab section "Muffler family (fills this tab)":
- Seven families, not brands: straight-through packed, glasspack, multi-core, bullet resonator, motorcycle can,
  reverse-flow turbo, and chambered (partition array). Type the case's outside width, height and body length, then
  press Fill. It sets the shell (the equivalent round of the oval, minus a 1.2 mm wall, assumed), length, layout,
  packing density, core open area, hole and wall. Each number is badged measured, patent, maker or assumed. Families
  this tab cannot model fully say so.
- Packing choices with their temperature limits: E-glass mat 427 °C (800 °F), roving 740 °C (1,364 °F), basalt
  750 °C (1,382 °F), ceramic blanket 1,093–1,180 °C, and steel wool (no data). A warning appears when this tab's gas
  temperature is above the limit.
- Packing wear: New, Settled (a void under 10 %: at most 2 dB, A) and Emptied (about 9 dB(A) louder, C). Only these
  two sourced points are shown. Nothing in between is drawn.
- Real perforate patterns fill the core open area, hole and wall. The pitch rule is p = d √(0.9069 ÷ σ) for a
  staggered pattern (√(0.7854 ÷ σ) for a square one).

## 6. Presets

- 1979–80 CBX: torque 63 lb-ft at 8,000 becomes 53 lb-ft (71.8 N·m) at 6,500 (period spec), and the redline goes from
  none to 9,500. New 1981–82 CBX Pro-Link preset, which has the crossover behind the collectors.
- BMW K1600: the launch preset keeps its rating, with a note. A new "current maker rating" preset gives 160 hp at
  6,750 and 132.8 lb-ft at 5,250. The year of the change is not confirmed.
- New: Kawasaki KZ1300 (maker manual, idle 850), Honda CB750 Hornet (270° twin).
- New "Diesel trucks" group: 2019 Cummins 6.7 HO, 2024+ Duramax L5P (new firing-order key `dmax`,
  1-2-7-8-4-5-6-3), and Ford 6.7 Power Stroke. Each note says the after-treatment stays.
- New "Powersports, karts and small engines" group: Rotax 900 ACE, Rotax 1630 ACE, Honda GX200, Honda GX390, and the
  Briggs LO206 as a locked fixed-exhaust class. The locked class shows a "Locked class" note on the Quick tab: header
  17.50 in (444.5 mm) ±0.25 in, the listed silencer, 6,150 rpm. Its power is an estimate, labelled.
- The Mazda rotary port events from `rotary_port_timing.csv` (13B-REW, Renesis 6-port and 4-port) are added to the
  Headers tab's port-timing card.
- `validation/preset-data`: `build_presets.py` gains the KZ1300, CB750 Hornet, L5P and LO206 records, and the CBX
  firing order moves to "secondary (manual cited)". `check_presets.py` knows the two new groups' idle. The worklist
  was re-exported. `preset_check.csv` went from 413 rows and 21 flags to 419 rows and 22 flags. The new flag is the
  1981–82 CBX's class-default idle, the same flag the 1979–80 preset already had.

## 7. Durability and flow

- **Restraint check (D2, D22)**: heat cycles before a crack at a fully restrained tie, from the 304 fatigue fits at
  650 and 816 °C. It is labelled optimistic ("a cold start is one cycle") and names the ferritic pipe-test range
  (400 to 1,600 cycles at 20 to 30 % restraint).
- **D21**: the gas temperature 1 and 3 m (39 and 118 in) down the system at idle, cruise and full load. It uses
  T(x) = Ta + (T0 − Ta) e^(−x/L) with L 2.5 / 4 / 14.5 m, starting from the skin model's collector gas. The Quick
  tab's 343 °C (650 °F) is named as an assumption.
- **D23**: a head-flange thickness field. A butt joint more than 2× the tube wall is flagged (the 2× trigger is a
  proposal, said so).
- **D24**: Ford's 6 in (152 mm) wiring, 8 in (203 mm) undercoat and 4 in (102 mm) / 371 °C rules added to the
  clearance table ("rule only" where there is no temperature).
- **D25**: the ISO 19642-1 wire class needed at the outside surface.
- **D26**: 304 above about 800 °C.
- **D27**: weld filler above 510 °C.
- **Mild-steel limit**: 677 °C is Cleveland-Cliffs' rating for aluminized type 1 steel (sourced, already in
  `ALLOY_LIM`). The 500 °C the brief quoted was this page's earlier, unsourced figure. 677 is kept and labelled in the
  code, and a durability row says plain mild steel has no mill figure.
- **Pie-cut bend**: K = K_mandrel + c ÷ welds, c 0.25 to 0.52, on the Parts list's pie-cut calculator, for any angle.
  It is labelled duct data and an estimate. The note says two bends closer than about 8 diameters cost 1.4 to 1.7 ×
  one bend.
- **Back pressure to power**: on the Cats tab, a wide band k 1 to 6 (default 3) beside the existing one-engine dyno
  line.
- **Muffler flow-rating check**: on the Mufflers tab, the ceiling Q = A √(2Δp ÷ ρ) for the main pipe's bore and the
  bench K, with a warning when a rating is above the ceiling.
- **Baffle holes**: the thin-plate orifice formula is shown beside the existing contraction-plus-expansion sum, not in
  place of it. It is about twice that sum.
- **Tip exit (0.4 q)**: not changed. The code (`mufBackPressureH` 'tail', `exhMarch`) is outside the wave solver, but
  the brief itself says to re-read Munjal's table before changing it, and I could not. Left for the owner (below).

## 8. Other engines

- 2-Stroke tab, Timing: it now says which port event the tuned length times (the whole exhaust-open period). An
  optional transfer-duration field works out the other convention (exhaust opens to transfers close). The 1964 check
  case is shown: 35.75 in (908 mm) as printed against 41.8 in (1,063 mm) from the full 160°.
- Quick tab, for diesel presets: "Diesel: pipe size on mass flow". It uses about 0.0013 kg/s per kW (0.13 lb/min per
  hp) and about 500 °C after the turbine. It shows Mach and friction loss for 3.5, 4 and 5 in pipe over the length
  you give, against the maker's 29–35 kPa budget for the whole after-treatment train. It warns about too much
  restriction and about too little (the L5P post-filter fault, a maker's claim). After-treatment is always kept.
- Quick tab, for powersports and MX presets: "Off-road: sound limit and spark arrester". It covers the 96 dB(A) J1287
  limit at half the maximum rpm (worked out from the preset), the snowmobile limits, the 0.023 in (0.58 mm) screen,
  the 200 % open area from a port diameter, the exemptions, and "glass-packs never qualify".

## Tests

New: `web/tests/advice_ui.js`, all pass (items 1–8).

Standing tests, run one at a time from `web/` (`node tests/<name>.js index.html`):

All pass: consistency_ui (13 s), bothunits_ui (4 s), jobs_ui (26 s), hearstep_ui (27 s), presetfix_ui, presetfix2_ui,
sourcefix_ui (9 s), durability_ui (12 s), traveller_ui (7 s), motocheck (7 s), addinwire_ui (9 s), legalnoise_ui (50 s), and
ui_ui at the end. ui_ui first failed only on the words removed on purpose (items 1 and 3); these are now listed in its
ADV_GONE list with a comment, and it passes. Also run: presetdata_ui (passes after the new presets got encoded source
addresses and idle sources) and cam_ui. cam_ui fails at "LS3: GM events at 0.050 in", and it fails the same way on
windows-app without this branch (handover item 1 below).

## Changed expectations (before → after, source)

| Where | Before | After | Source |
|---|---|---|---|
| Parts: straight-through packed | tone "Loud, smooth, deep", loud 1, goal louder | "Smooth, deep; not reliably loud...", loud 0 | GEOMETRY_TO_SOUND § 2 (G04, B-) |
| Parts: glasspack | "Loud; raspier...", loud 1 | "Raspier as the packing wears...", loud 0 | same; Car Craft (C) |
| Parts: inline packed resonator | loud 0 | loud −1 | X02 (B-), G01 (B) |
| Parts: turndown | "Louder beside the car" | "About 2–3 dB(A) quieter at a roadside meter in one test" | G06 (B) |
| Seat EVO from a 1 mm card, type not given | +27° | +20° (OHC row) | seat_vs_050_offsets.csv (Kelford, 301 lobes) |
| Seat EVO, 0.050 in, "Not sure" | +27° | +27° (unchanged; range stated) | — |
| 1979–80 CBX | 63 lb-ft at 8,000; red none | 53 lb-ft at 6,500; red 9,500 | MOTORCYCLE pass 2 P2.6 |
| preset_check.csv | 413 rows, 21 flags | 419 rows, 22 flags | regenerated |
| Quick cruise rpm | 2,200 (car) | unchanged until the gearing is entered; then the computed rpm | LOUDNESS P4 |

No existing test expectation was edited. The `ui_ui` "gone on purpose" list (ADV_GONE) holds the words removed on
purpose, with a comment: options Louder, smooth, Loud, raspier, beside, Street; mufflers Packed, generally; four-stroke K.

## Handed to the sound agent (not edited here)

1. **Double conversion of a 0.050 in exhaust opening into the wave model** (it predates this round: `cam_ui` already
   fails on windows-app at "LS3: GM events at 0.050 in", where 66 is reaching the solver instead of 38).
   `simInputs` passes `p.evo` from `fourParams()`, which is the seat figure after `evoSeat`. `camAt` is still '050',
   so `simSpec` treats 66° as a 0.050 in event and moves it again. `fourParams()` now also returns `evoCard` (the
   figure as typed). Suggested fix: `evo: p.evoCard` in `simInputs` when `camAt` is not 'seat'.
2. `simSpec`: add `camAt === '053'` → `checkLift_mm = 1.3462` (Harley 0.053 in cards). After that the 4-Stroke
   "Cam events measured at" select can offer the 0.053 in option. It is on the Headers tab only for now.
3. A per-cam seat check lift: library cams carry `checkLift_in` (LS3 0.004 in). `esSpecFrom` (the Engine Simulator
   export) uses the fixed `CAM_CHECK_SEAT` 0.1524 mm.
4. Tip exit: the brief proposes total loss 1.0 q at the exit instead of a static 0.4 q (`mufBackPressureH` 'tail',
   `exhMarch`). Not changed here. Munjal's reference point needs checking first.
5. A design that keeps the catalyst must not sound like a test pipe (GEOMETRY_TO_SOUND rule 5: the catalyst is worth
   3–10 dB). Check that the converter element stays in the sound path with its measured size.
6. The Sound tab's own cruise rpm (`s-cruise`, 2,200) could take the Quick tab's gearing result (`drCruise()`), and the
   gas temperature at the can could feed the Mufflers tab's packing-limit check.

## Decisions for the owner

- Tip exit 0.4 q against 1.0 q total (item 4 above): change it once Munjal's table is checked?
- Baffle holes: replace the contraction-plus-expansion sum with the thin-plate orifice formula (about 2×, measured
  within −11 to +26 % on one engine), or keep both shown as now?
- The LO206 power figure is an estimate (about 9 hp). A dyno sheet would replace it.
- The K1600 rating change year: confirm it, then split the two presets by year.
- Should the "Powersports, karts and small engines" group sit under Motorcycles rather than Cars and trucks in the
  vehicle picker?
- Owner measurements that would replace estimates: degree one cam at 0.006 in and 0.050 in, measure the cabin length
  and run the speaker test, repack weights for a can, one J1287 reading on a UTV, and a DPF-back pressure reading.

Commit attribution note: the commits end with the session's attribution lines from the system reminder
(Co-Authored-By: Claude Opus 5.5). The task brief asked for a different model name in that line.
