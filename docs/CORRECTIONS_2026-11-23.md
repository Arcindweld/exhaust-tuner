# Corrections round, 2026-11-23

The corrections the 2026-11-23 research briefs found, applied to the web calculator (web/index.html), the preset tools and
the Fusion add-in's jig defaults. Items 1 to 7 follow the order of the request; items 3b and the item 4 and 5 additions came
from the coordinator during the round (the follow-up sections of docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md and
docs/RESEARCH_INTAKE_2026-11-23.md, and docs/RESEARCH_DURABILITY_2026-11-23.md, all on windows-app).

## In plain words

1. **Presets.**
   - Wrong before: the 1985-95 5.0 HO Mustangs fired in the standard 302 order. The Lexus UZ V8s used the later UR order.
     The 6.2 Boss used the 351W order, and the Pan America twin fired at 300/420° instead of 270/450°.
   - Also wrong: the 2018-20 Mustang GT had the old 4,951 cc, the C8 had 6,144 cc, the 991.2 Carreras had no bore and
     stroke, and 15 redlines were missing.
   - Every bike idled at 1,200 RPM and every car at its class default.
   - Now: those are corrected from the briefs' sources. 40 preset lines carry their own sourced warm idle (the RS 660 idles
     at 1,400). Nine new presets are in. The LS7 library cam is 211/230 at 121° LSA. Each corrected preset's note says what
     changed and links its sources.
2. **Street-legal loudness.**
   - Wrong before: the 95 dBA comparison used full throttle at the top of the rev range. It cited the cancelled SAE J1169
     and added a flat +6 dB for the ground.
   - Now: the Sound tab has a "Street-legal loudness (stationary test)" panel.
     - It works out the test speed by the SAE J1492 rule the California referee uses: 75 % of rated speed up to 5,000,
       3,750 RPM between 5,000 and 7,500, 50 % above. It also has the pre-1972 3,000 RPM rule and the motorcycle J2825
       rule with its limits table.
     - It runs the wave model with no load at that speed (the Sound tab's free-rev path).
     - The ground reflection is the two-ray result for the real tip height.
     - The result is a range of ± 5.6 dB with a likelihood: well under, near, or likely over. It never says pass or fail.
     - dB(C) is shown beside dB(A), and drone at cruise is rated in dB(C), with the reason.
     - The old full-throttle figure is still shown, labelled "Not the test".
   - Not changed: the old J1169 caption inside the target-sound block. That block belongs to another agent; see "Left".
3. **Turbo.**
   - The pressure before the turbine now defaults to 1.5 × boost, both gauge (it was 2). The label says "gauge" and shows
     the measured 1.3 to 1.8.
   - Ceramic converters use Corning's published open area, or the square-cell formula × 0.975 where no maker row matches.
     Metal ones keep the formula, labelled as an approximation.
   - A regression test checks the converter pressure drop against Quadri's 25 measured points.
   - 3b: a boosted build's primaries (turbo runners) were sized from the torque peak, 22 mm on a 400 hp 2.5 L five. They
     are now sized to the exhaust port, or to the exhaust valves' full-lift opening when the preset has valve sizes, or
     else by the bore rule at the rated-power RPM. On the RS 3 that is 40.6 mm.
   - They are shown as "port match ± one tube size". A gas-speed warning above Mach 0.6 carries the label "this tool's own
     threshold". The bore is copied to the Headers and 4-Stroke tabs again, and the wave run returns a result on the RS 3.
4. **Intake.**
   - The bellmouth discharge coefficients are Blair and Cahoon's 0.567 / 0.719 / 0.743. The old "from memory" 0.78 / 0.90 /
     0.96 are gone.
   - The cone rule depends on direction. A cone that narrows shows its small Crane loss (K = 0.097 (1 − β²) at 7° per
     side), with no fail. A cone that widens is good at 3.5° per side or less, warns above 5° and is too steep above 7°.
     The pressure-recovery figures are shown, and the CFD case generator now widens at 3.5°.
   - Printed tubes ahead of the throttle get a vacuum-collapse check: 2E/(1 − ν²)·(t/D)³ with a safety factor of 3. Six
     materials have a modulus from their maker's sheet.
   - Other changes:
     - The Engelman peak band is ±15 %.
     - Garrett's filter rule is labelled as pleated media area.
     - K&N's rating is 1.5 in H₂O (374 Pa).
     - Printed sealing faces must be faced or coated.
     - There are four new material rows: PETG, nylon 12 + CF, PEI 9085 and PEEK.
     - The hose bead is 1.5 to 2.0 mm.
     - CFD results carry "differences under about 3 % are not proven".
5. **Exhaust design.**
   - A collector straight shorter than 0.5 × the primary gets a warning with BangShift's measured mid-range loss.
   - The primary size reads as ± one tube size, with the 1-2 % dyno evidence.
   - Alloy limits and expansion come from mill data. The Potente and forum figures are gone. Inconel 625 was 9.9, now
     12.8-16.2 µm/m·°C, matching the turbo manifold tab. Aluminized 409/439, 439, 441 and Ti-6Al-4V limits are added.
   - Heat growth per run is shown in mm and in. A run fixed at both ends with no flex gets a slip-joint prompt.
   - The fuel-line clearance shows the stricter 12 in (305 mm), with both GM sources named.
   - Bend losses carry the NBS 1938 cross-check.
6. **Fabrication.**
   - The cut list keeps 304, 316, 321 and 409 apart. It used to read aluminized as aluminium.
   - It has 409 bends now. When no bend of the material exists, it warns, names the nearest stock part of that material
     and gives the filler for the mix.
   - A tolerance line is printed, with mm to 0.1 beside it, and the column header gives the rotation sign.
   - The duplicate `id="pc-out"` is fixed: the custom part's outlet diameter now saves and reloads.
   - The build sheet has a welding-facts step: filler, purge, torch gas, fit-up and V-band clamps.
   - The printed tack-jig gap is 30 mm in all (15 mm a side) for ASA/PC and 24 mm for CF nylons. It is labelled
     "calculated, confirm with temperature crayons" and "tack only", on the page and in the add-in's default.
7. **Mufflers** (labels and inputs only).
   - The core's pattern can be set: round holes or louvred. Louvred sets 3 % open, a 2.97 mm louvre and a 1.0 mm wall.
   - A flag shows when the perforate model is used outside 3-10 % open area, 1.75-7 mm holes or 1-3 mm walls.
   - A packing-fibre choice scales the can's flow resistivity by the measured ratio: E-glass × 4.6, A-glass × 0.89,
     building wool × 13.5, unknown fibre with a band.

## Changes and sources

| Item | Change (where) | Source |
|---|---|---|
| 1 | 5.0 HO roller presets `sbf` → `f351` (6 lines) | Ford Racing M-6007-F50 / B50, MSD 8455, Elgin (RESEARCH_PRESETS 2f) |
| 1 | UZ presets → new key `toyuz` 1-8-4-3-6-5-7-2 (4 lines) | Haltech 1UZ, Toyota 2UZ-FE NCF (pass 2 #1) |
| 1 | 6.2 Boss → `coy` 1-5-4-8-6-3-7-2, noted medium confidence (2 lines) | F150 Hub, ReRev (two agreeing secondary sources) |
| 1 | Pan America → new key `mv60o30` 270-450° | Motorcycle.com (derived from the 30° pin offset) |
| 1 | 2018-20 Mustang GT 5,038 cc, 93.0 × 92.7, red 7,500; Mach 1 and 2011-14 bore/stroke | Ford of Europe 2018, Ford Performance Coyote reference, WardsAuto |
| 1 | C8 vehicle 6,162 cc, 103.25 bore; both LT2 red 6,600 (medium: SAE + EngineLabs agree, CorvSport 6,500) | GM 2020 preliminary specs; SAE; EngineLabs |
| 1 | 991.2 Carrera / S / GTS 91.0 × 76.4, red 7,500; Carrera 370 hp / 331 lb-ft, S 420 / 368 | PCNA Carrera T and 2017 Carrera sheets |
| 1 | Redlines: Gen 2 Coyote 7,000; LS2 6,600; 5.7 HEMI 5,800; 6.4 HEMI 6,400; Pentastar 6,400; S54 8,000; 997.2 7,500 | as in preset_check.csv |
| 1 | Missing bore/stroke: Grand Cherokee SRT, Trackhawk, Outback EJ251, 2JZ-GE, 4B11, NA Miata 1.8; Camaro LS3 bore 103.25 | as in preset_check.csv |
| 1 | `idle` field (with `idleSrc`, `idleQ`, `idleTxt`) on 40 lines; `vehIdle()` falls back to the class default | presets_verified.json idle rows (pass 1 and pass 2) |
| 1 | CAM_LIB ls7 211/230 at 121 LSA (medium) | GM Performance Motor 12638426, Hawks Motorsports |
| 1 | New presets: Carrera T, 2015-17 Mustang V6, 2020 Challenger R/T manual and automatic, C8 standard exhaust, LSX376-B15, LSX454, 240Z, Carrera 3.2 (medium, enthusiast source) | RESEARCH_PRESETS section 5 and pass 2 #10 |
| 1 | tools/validation/presets/apply_corrections.js (idempotent), export.js exports `idle`, check_presets.py reads it; research.json gm-lt2 now GM's 103.25 | — |
| 2 | Stationary-test panel `legalHtml` on the Sound tab; `s-tiph` and `s-pre72` inputs | BAR 2019 (J1492), VC 27151, SGI 2023, UN R51.03 Annex 3, 13 CCR 1036, NH RSA 266:59-a |
| 2 | Two-ray ground at 0.5 m (`legalTwoRay`) | validation/loudness/ground_tworay.csv (reproduced to 0.005 dB) |
| 2 | ±5.6 dB uncalibrated, ±2-3 after one reading; snap-off not simulated (up to +12 dB(A)) | uncertainty_budget.csv; Augusztinovicz and Bunat 1980 |
| 2 | dB(C) beside dB(A); drone rated in dB(C); "check the model" above 100 dB(A) at no load | IEC 61672; SCCA 2026; measured_levels.csv (AJJV 2023) |
| 3 | `i-tipk` default 1.5 × boost (gauge), 1.3-1.8 shown | turbine_inlet_pressure.csv (AMS WRX shootout; Holdener) |
| 3 | `catGeom` maker OFA (Corning) / × 0.975 ceramic / square-cell metal | substrate_geometry.csv |
| 3b | `boostPrimary`: port → valves → bore rule at rated-power RPM; Mach 0.6 warning (unsourced, labelled) | RESEARCH_EXHAUST_DESIGN follow-up P3.1 (MacInnes, Allard, Humphries via AutoSpeed; Hotside; Holdener; Kim 2023) |
| 4 | Bellmouth Cd caption | Blair and Cahoon 2006 (RESEARCH_INTAKE item 1) |
| 4 | `coneJudge` / `coneRows`; CFD case widens at 3.5° | NASA CR-2299; Ishikawa and Nakamura 1989; Crane TP-410 via `fluids` (follow-up P3.1) |
| 4 | Vacuum collapse `printVac`, `Ez` moduli (PAHT-CF 2,180, PA6-GF 1,950, PET-CF 2,160, PPA-CF 4,300, ASA 2,120, PA6-CF20 1,056 wet MPa) | Kirkland and Bett PVP2022-78354; Parma (CERN); the makers' TDS (Bambu, Polymaker) |
| 4 | Engelman ±15 % / ±5 % | Mariucci 2006 |
| 4 | Garrett media-area label, K&N 1.5 in H₂O | Garrett; K&N test method |
| 4 | Seal-face check; new rows PETG, nylon 12 CF, PEI 9085, PEEK (TPU and SAF chemical data as notes) | Marco Rubber; Djurović 2025; UMD 2019; Prusament, Stratasys, Victrex, Bambu sheets |
| 4 | Hose bead 1.5-2.0 mm; CFD error line | MS33660 / AS5131 via Kitplanes; Mishimoto; Soriano 2012; Gotfredsen 2020 via Bilde 2023 |
| 5 | Collector warning (`collShortNote`) on 4-Stroke and Headers | BangShift (Westech dyno) |
| 5 | Primary-size band row | Engine Masters; EngineLabs Coyote |
| 5 | `ALPHA_T`/`alphaAt`, `ALLOY_LIM`, `TMAX` (677 / 675 / 925 / 650) | Atlas Steels, SSINA, Cleveland-Cliffs, Kobe Steel, Rolled Alloys, Special Metals 2013, TIMET 2000, Aperam |
| 5 | Growth in mm and in, slip-joint prompt | Burns; Honda R&D 2002 |
| 5 | Fuel line 12 in (305 mm), both GM guides named; NBS bend cross-check | GM 2003 MD upfitter guide; Beij NBS 1938 |
| 6 | `matClass` split, `fillerFor`, `BEND_STOCK_DATA` (two 409 bends, Vibrant 2659), `BEND_AVAIL`, `nearestStock` | RESEARCH_FABRICATION items 2 and 3; bend_catalogue_additions.csv; bend_availability_matrix.csv; welding_buildsheet.csv |
| 6 | `tubeTolTxt`, `inMm(mm, fine)` | tolerances.csv (ASTM A554; Kalmar ESN-0043) |
| 6 | `pc-out` input renamed `pcu-out` | RESEARCH_FABRICATION item 10 |
| 6 | `weldFacts()` on the build sheet (plus the V-band 400 °C note) | welding_buildsheet.csv; NORMA via RESEARCH_DURABILITY |
| 6 | Jig gap 30 / 24 mm (`JIG_UI.jmat`), add-in `FAB_DEFAULTS['weld_gap']` 3.0 cm | jig_heat_distance_pass2_derived.csv; The Fabricator / Markforged 2018 |
| 7 | `m-core`, `m-fibre`, `perfRangeNote`, `PACK_FIBRE` (Rk on the Mufflers tab's packed can) | Dickey, Selamet and Ciray 2001; Rao-Munjal range (follow-up M2); absorbent_materials.csv (Selamet 2003, Kirby 2001, Komatsu 2008) |

## Changed test expectations

| Test | Before | After | Why |
|---|---|---|---|
| web/tests/fabjig_ui.js | `weld_gap_mm === 20` | `=== 30` | jig gap default 15 mm a side for ASA/PC (jig_heat_distance_pass2_derived.csv) |
| web/tests/staleness_lib.js | field `pc-out` | `pcu-out` | the duplicate id fix (the input was renamed) |
| web/tests/jobs_ui.js F8 | "page takes 2 × boost", p3 = 2 × boost | "1.5 × boost", p3 = 1.5 × boost | turbine-inlet default (turbine_inlet_pressure.csv) |
| boostaudit_ui, turbomani_ui, turbosize_ui, turboar_ui | ran on the default 2 × boost; reset by clearing `i-tipk` | type `i-tipk` = 2 after load (their pins were worked by hand at 2 ×); turbosize checks the default is now 1.5 | same |
| cam_ui | LS7 210° / 230°, LSA 120.0° | 211° / 230°, 121.0° | GM 12638426 (GM Performance Motor, Hawks) |
| books_ui | 1,100 °F mild wall warns (limit 500 °C, Potente) | 1,300 °F warns (limit 677 °C, Cleveland-Cliffs aluminized type 1) | mill data |
| heat_ui | "GM: 5 in" | "12 in (305 mm)" and "5 in (127 mm)" | GM 2003 MD upfitter guide (stricter) and the other GM guide |
| print_ui | "to be verified against Blair 2006" | "0.567 plain cut" | Blair and Cahoon 2006 |
| ui_ui | the text comparisons with older pages | words and figures that left on purpose are listed (`FIX_GONE`, `FIX_NUM_TABS`): option texts run together in textContent ('BMW', '25', '46', '64', '74'), the old cone caption and Bell wording, and figures on the Intake (vacuum walls), Cats (Corning OFA) and K24 turbo (1.5 × boost) views | the corrections above |

## Test runs (one at a time, from web/, on the shared 2-core machine)

- New tests, all passing, with pass counts:
  - presetfix_ui 56 (5 s)
  - legalnoise_ui 18 (29 s, one wave run)
  - turbofix_ui 17 (8 s, one wave run)
  - intakefix_ui 22 (4 s)
  - designfix_ui 19 (9 s, later 22 checks with the Inconel and limits additions)
  - fabfix_ui 14 (7 s)
  - mufflerfix_ui 11 (7 s)
  - Registered in tools/test_timings.json.
- Requested set:
  - consistency_ui 70, bothunits_ui 20, hearstep_ui 8, jobfix_ui 76, multi_ui 18 (170 s), printmats_ui 9, class_ui 20,
    es_ui 67, ls3sig_ui 16 (124 s): pass.
  - jobs_ui: 2 fails on F8, the expectation was updated, then pass.
  - ui_ui: see the end.
- Touched areas:
  - Pass: presetdata_ui 21 (220 s), fabjig_ui 29, piecut_ui 69, staleness_ui 12 (137 s), cut_ui 13, physaudit_ui 81,
    intake_ui 46, b4_ui 56, boostaudit2_ui 46, dyno_ui 6, fabaudit_ui 36, mdesign_ui 9, mounts_ui 45, opt_ui 7,
    project_ui 19, v32_ui 8, wamline_ui 19, k24_ui 54, kseries_ui 33, turboguide_ui 69, cfd_ui 59, wsnd_ui 26 (93 s).
  - chamber_ui and sim_ui print figures only.
  - First run failed, expectations updated as in the table above, then pass: books_ui 46, boostaudit_ui 23, cam_ui 29,
    heat_ui 14, print_ui 44, turbomani_ui 56, turbosize_ui 112, turboar_ui 31.
- Fusion add-in: tests/test_jig.py and tests/test_fabjig.py (plain Python) pass.

## Left, and why

- **Preset flags still open in check_presets.py (14, all deliberate):**
  - 2011-14 F-150 red 7,000: medium confidence, one source.
  - CBX idle 700: low confidence.
  - M2 Competition 7,000 against 7,600: one source, and the M2 tune was not checked.
  - VQ35DE ×2 at 6,500, Rev-up 7,000, HR 7,500: medium confidence, Haltech only.
  - NSX ×3 order label 1-4-2-5-3-6: medium confidence, one service-data copy. Only the cylinder labels would change.
  - 1199 Panigale 12,000 and Pan America 9,500: medium confidence, one source.
  - 240Z idle: forum source, low confidence.
  - Carrera 3.2 redline 6,560: enthusiast source, low confidence.
- **F-100 302 validation:** the model in validation/f100-302/model/f100.py already ran the HO order. The page's `f351`
  order is now the same as that model's (presetfix_ui checks it). Its README scores stand: 11.5-13.2 dB RMS with the HO
  order against 17.7-18.3 with the standard order. It was not re-run, because its input did not change.
- **Target-sound block** (another agent's area): the caption "SAE J1169" and the full-throttle "95 dBA test is at
  idle-to-¾-redline" line in `tgtCardHtml` were not changed. At merge, replace them with "SAE J1492 (the California
  referee's method), a stationary test: see Street-legal loudness on the Sound tab".
- **Ground at 25 ft** (`tgtLA`, `wamLevels`, in the target and wave areas): it still uses +6 dB. The brief puts it about
  3 dB high above about 1.6 kHz.
- **The Sound tab's own packed-can path** (`wsnd` code) does not apply the fibre factor; it keeps the roving fit. The other
  agent's area.
- **Vacuum check:** materials whose sheet was not opened (PC, PPS-CF, the powder-bed nylons, the added filament makers)
  have no modulus, and the page says the check cannot run for them. The modulus is knocked down with temperature by the
  strength's factor; that is an assumption.
- **Stationary test:** the snap-off and an overrun map are not simulated, and both tips are summed as the Sound tab's
  microphone sees them. A per-car calibration offset field is not added yet (the caption explains the ±2-3 dB after one
  reading).
- **Not done:**
  - Preset cam links per model year (only the LS7 library fix).
  - The `exStock` stock-exhaust fields.
  - Material choices for 439, 441 and Ti-6Al-4V on the pipe-material selects (their limits are in the text and the
    table).
  - The cut list's metric-OD warning, the U-J bends, and slip-joint/flex ratings.
  - Muffler presets beyond the louvred core.
- **Saved custom parts** from before the fix: the input's id changed, so a draft field saved under `pc-out` is not read
  back. Parts already on the build list are unaffected.

## Decisions for the owner

- The 33+ idle values: the medium-confidence ones (B58, K20A2/A3, EJ257, 4G63, 996.2, 964) were applied and labelled
  "medium confidence" in the note. The request asked for them, but each has a single source.
- Boosted runners: the Mach 0.6 warning threshold is the tool's own. Set it from a wave-solver diameter sweep (the brief's
  validation step), or keep it.
- Collector warning: the default collector straight (1.5 × collector diameter) is shorter than 0.5 × the primary on most
  builds, so the warning shows by default. Decide whether the default straight should change.
- Jig gap: confirm 15 / 12 mm a side with temperature crayons at 10, 15 and 25 mm from a tack.

ui_ui:
- First run: 6 failures. They were words and figures missing against older pages, all from this round's changes:
  - Option texts run together in textContent once the new pick-list entries went in.
  - The old cone caption and the Bell wording.
  - The corrected figures on the Intake, Cats and K24 turbo views.
- They were listed in the test (`FIX_GONE`, `FIX_NUM_TABS`), and the second run had 2 left (numbers on those three views).
- Third run: 312 pass, 0 fail (617 s).
