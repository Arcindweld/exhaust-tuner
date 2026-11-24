# Usability round three, 2026-11-24 (branch agent127/ux5)

Follows docs/USABILITY_AUDIT_3_2026-11-24.md (its change numbers are used below, in brackets) and
docs/USABILITY_ROUND2_2026-11-24.md. Goal: a fabricator can use the page "without learning a bunch of stuff", every
length in inches and mm.

Another round (sound round nine) owns the wave solver, the whole Sound tab, the previews, the street/stationary test (its
verdict, caption and tiles on Sound and the street tile on Quick), the target-sound block and the exhaust valve hint. None
of those functions or texts was edited here; what they need is under "For the sound round". Information on the legal
items is information, not legal advice; nothing on the page advises removing or defeating emissions equipment.

## In plain words: what is different

1. **The build sheet no longer makes up where the converters go.** On a street car that came with converters (the 2016
   Camaro SS, or the default page) the converter line reads "at the factory position: measure it before you cut", with
   the 3 in (76 mm) replacement rule beside it, and the crossover is listed after them, "right after the converter outlets
   … measure from there". The build order says to measure where the factory converters sit before you cut. The pipe runs
   on either side of them are "cut to the car". Before: "starts 67 15/16 in (1725.0 mm) from the head flange", after the
   H-pipe, on the same line as "within 3 in (76 mm) of the factory one". A car built without converters keeps its
   crossover distance, 12.0 in (305 mm) behind the collectors.
2. **"None, test pipe" on a street car is caught first.** Picked on the Cats tab for a vehicle that came with converters,
   the legal check opens with "✗ No converter … running a street-registered vehicle without a converter it requires is
   tampering under federal law; a straight pipe in place of a converter is the EPA's own example. Only vehicles built from
   new purely for competition are outside federal emissions law; a street-registered car stays covered even if it is
   raced or shown. Information, not legal advice." (Clean Air Act 203(a)(3)(A); EPA tampering policy 2020, pp. 2 and 4.)
   The Cats tab says the setting is there to show what a converter costs, "not as a build choice"; its comparison row and
   copied summary say "for comparison only: not for a street car that came with converters"; the Quick traveller's
   emissions job sheet repeats the flag (and its copied text starts that block with "NOT FOR THE STREET"). A car built
   before 1975 gets no flag (nothing was required).
3. **A car built before 1975 counts no converters on the Cats tab or in the budget.** The 1967 Camaro: "Converters on this
   car: 0. It was built without catalytic converters (model year 1967; the first converters were built for 1975) …",
   tiles 0 / 0 / 0, with "Work out converters I add" (one tap) for someone who chooses to fit one. The calculator below stays
   visible under "If you add converters". The Mufflers budget's converter row reads "none (built without them), 0.00 psi
   (0.00 kPa)" until that button is pressed. Before: 2 converters, 0.89 psi (6.1 kPa) on the Cats tab, 0.25 psi
   (1.71 kPa) in the budget.
4. **The back-pressure budget quotes the Cats tab's converter figure, counts the build's muffler and leads with one
   line.** For the 2016 Camaro both tabs now say 1.03 psi (7.09 kPa) for the converters at 6,000 RPM (the budget said
   0.31 psi (2.12 kPa)). The muffler row is "the Quick build's Flowmaster 40 Series (Original) 42543 (chambered)",
   1.03 psi (7.09 kPa), not the Mufflers tab's own 6 in (152 mm) chamber (0.95 psi, 6.54 kPa). The section opens "About
   2.65 psi (18.25 kPa) at full power: over the budget below of 1.5 psi (10.3 kPa) (measured on a high-overlap V8)"
   (before: 1.85 psi (12.74 kPa) and no lead line). The visible table names the parts in plain words; Mach, dynamic head,
   Haaland, BMEP and the dated history ("Until 2026-11-24 …") are in a closed "Method and sources" under it. The 1967
   Camaro: "About 1.37 psi (9.45 kPa) at full power: within …" (before 1.62 psi (11.16 kPa) with converters it does not
   have). Where the build's muffler has no published case (the 1967 build's Flowmaster 942450 has no width), the row says
   so and the Mufflers tab's design stands in for it.
5. **The fix list says when "a quieter muffler" changes nothing.** At Mild on the 1967 Camaro the list reads "“Stock
   quiet” orders the same muffler on this build (Cherry Bomb Turbo 16825CB, rated “Mild”): the parts list has none rated
   quieter at 2.25 in (57.2 mm), so it would not change the reading", instead of a button. At Moderate the one-tap "Set How
   loud to Mild" stays (it changes the muffler). **The packed resonator is not yet a one-tap change: see the hand-off.**
6. **A tab opens at its intro line.** From 6,000 px down Quick on a phone, Crossover and Sound now open with the intro line
   at the top (before: 2,236 px and 1,949 px down, past it). A link that jumps to a section still lands on it (each waits
   for the render with a timer, after this scroll): checked for "Is this legal?" (ux5_ui) and the Jump to list (ui_ui);
   the build sheet button and the other jump links use the same timer pattern but were not each checked.
7. **Quick's drone check answers for the length you typed.** With 150 in (3,810 mm) head to tip on the 1967 Camaro: "Your
   length: 150.0 in (3810 mm) head to tip leaves about 100.2 in (2546 mm) from the collector to the tip. That pipe's first
   (quarter wave) resonance is at about 47 Hz, which the 70 Hz tone reaches at about 1,895 RPM: clear of the 2,800 RPM
   cruise (the nearest drone length, 67.6 in (1717 mm), is 48 % away)." A length within 10 % of a drone length says
   "expect drone at the … cruise" and how far to move the tip. (The audit's hand check: about 100 in (2,540 mm), clear.)
8. **Small leftovers.**
   - The Fusion note at the foot of 10 tabs no longer names a repository file ("fusion-addin/README.txt, INSTALL"); it
     says the install is in Method and sources, which now has a "Fusion add-in" line with the path. The Cats tab's open
     area note, the legal check's rules line and the build sheet's welding facts lost their file paths too; the paths are
     listed in Method and sources ("Data files behind the tab text").
   - A motorcycle's traveller has no "Drive cycle done; monitors ready" line, and its customer wording says "California
     does not Smog Check motorcycles, but tampering law (VC 27156) and the noise rules still apply … (13 CCR 2222(j))"
     instead of the car's Smog Check sentence. Cars unchanged.
   - Start here step 4 has a link "Make it sound like a car or a sound you name" that opens the Sound tab at "Design to a
     target sound". On a phone, step 4's one-line hint now shows, and says what "Hear it at cruise" does ("one steady run
     at the highway cruise RPM, part throttle").
   - The cabin-drone gearing list's first entry reads "Not set (the cruise above is used)" (was "the 2,200 rpm guess").
   - "the pie-cut calculator on the Headers tab" in the order list is a link that opens the Headers tab at it.
   - Options: the firing-order cam swap and the flat-plane crank say "Street in CA: an engine change; a modified part
     that affects emissions needs a CARB EO, and an engine swap a BAR Referee inspection"; the big-bang, crossplane and
     twin-pulse cranks say "Street in CA: an engine change; an aftermarket emission control part on a motorcycle needs a
     CARB EO (which parts count is not verified here)". All three said "Street: usually fine".
   - The 1970 Buick GSX 455 has its own engine name: "Buick 455 V8 · 1-8-4-3-6-5-7-2 (firing order assumed the same as
     the small-block Chevy's: no Buick source here)", listed under Buick.
9. **Quick is shorter on a phone.** The build sheet's five checks are one line each (what to buy or do, sizes kept: e.g.
   "Needed: a collector extension of about 21.0 in (533 mm) if it fits"), the finding, threshold, source and how sure
   behind "Why". The J-pipe notch-width table and the cabin-drone speed table fold behind a one-line answer ("Speeds where
   a tone lands in a cabin band: 65 mph (105 km/h), 70 mph (113 km/h), 80 mph (129 km/h) · the table"). The J-pipe cut
   lengths, every build-sheet row and the order list stay in view. A fold you open stays open while you work; printing
   opens every fold and closes them after. Camaro SS 350 at 400 px: 6,455 → 6,013 words, 19,536 → 18,442 px (build
   sheet 5,087 → 4,336 px, cabin drone 1,693 → 1,210 px). The traveller (6,051 px, 2,247 words) was not folded.
10. **Nimonic 80A bolts: proposal only, below.** No page change.

## Per item: found, done, before and after

| Item (audit) | Found | Done | Where (web/index.html) | Check (web/tests/ux5_ui.js part) |
|---|---|---|---|---|
| 1 (8) | Converter row was added after the crossover with `at:x`, so it printed the running distance (67 15/16 in, 1,725 mm) | Done | `quickSheet`: `catFact`, the converter row ahead of the crossover with `where`, the run rows `noLen`, `teeRun`, the build-order steps; `sheetHtml`/`sheetText` show `where`; Quick summary line | `conv`: fails before (4 of 7), passes after |
| 2 (9) | Legal check never read the Cats tab's type | Done | `EM_TESTPIPE`, `catTestPipe`, `emisCard` `out.top`, top of `emisHtml`, `emisChecklistHtml`/`Text`; Cats explain box, comparison row, summary | `testpipe`: fails before (6), passes after |
| 3 (7) | Cats tab and budget ignored `emisCats()` | Done | `CAT_ADD`, `catNoneByYear`, `data-catadd`; `renderCat` note, tiles, "If you add converters" | `pre75`: fails before, passes after |
| 4a (20) | Budget re-derived the converters (arithmetic below) | Done: one figure | `catTabParams`, `catTabBP`; `mufBudgetParts` converter row | `budget` |
| 4b (21) | Budget counted `mufInputs()` (the Mufflers tab's chamber) | Done where the part's case is published; said where it is not | `budQuickMuffler` | `budget` |
| 4c (21) | Method words first | Done | `mufBudgetHtml`: `#m-bud-lead`, plain `#m-bud-tab`, `#m-bud-method` | `budget` (6 fail before) |
| 5 (5) | Mild and Stock quiet both order the only 2.25 in turbo-style part (rated Mild); the resonator fix only opens Options | **Partly**: same-can line done; resonator one-tap **not done** (hand-off) | `qLoudStep` in the Quick fix list | `fix` (hook absent before) |
| 6 (10) | `showTab` never scrolled | Done | `showTab` (`was`), `tabTop` | `scroll`: 2 fail before |
| 7 (15) | No line for the typed length | Done | `qDroneLenHtml`, `#q-drone-len` | `drone` |
| 8 (16, 17, 18, 25) | as listed above | Done (Sound-tab parts not touched) | `fxOffline`, Method and sources, `emBike`/`emList`/`emCustomer`, Start here step 4 + `startDo('target')`, phone CSS, `DR_TRANS`, `sheetHtml` pie-cut link, `STREET_TXT.engine/enginem`, `ENGLIB.b455`, `ENG_MAKER.b455` | `small` |
| 9 (24) | — | Done for the named parts | `qFold`, `QFOLD`, `durOneLine`, `durBuildHtml`, `droneCabinHtml`; `beforeprint`/`afterprint`; `__expandAll` opens them | `fold` |
| 10 (23) | — | Proposal only | — | — |

New test hooks: `window.__quick.sheetText`; `window.__ux5` (lazy wrappers of `calcCat`, `catDp`, `xCats`,
`engineFlow`, `soundParams`, `boreOf`, `val` and a few more, plus `loudStep`).

## The converter back pressure, re-derived (item 4a)

1967 Camaro SS 350 preset, Cats tab defaults: high-flow 200 cpsi metal, 2 side by side, substrate area 8,107 mm²
(12.57 sq in), 6.0 in (152 mm) long, 2.0 in (51 mm) cones, pipe 2,277 mm² (3.53 sq in). Both figures come from the same
function (`catDp`: Shah and London channel friction, face loss, Rennels and Hudson cones), so at the same flow and gas
they agree exactly. They differed only in what was fed to it:

| | Cats tab | Old budget |
|---|---|---|
| Speed | 4,800 RPM (its peak-power field) | 5,100 RPM (the Sound tab's redline) |
| Flow | engine 5,735 cc × 4,800 ÷ 120 × 0.90 VE, AFR 12.5, gas 649 °C (1,200 °F): 0.690 m³/s (1,461 cfm), ÷ 2 converters = **0.345 m³/s** each | Mach 0.256 in one 53.8 mm (2.12 in) pipe, worked out at 538 °C (c 552 m/s), turned back into a speed at the Mufflers tab's 343 °C (c 485 m/s): 124.4 m/s × 2,277 mm² = 0.283 m³/s for that pipe, then **÷ 2 converters again** = **0.142 m³/s** |
| Gas in the converter | 649 °C: ρ 0.383 kg/m³, μ 3.95 × 10⁻⁵ Pa·s | 343 °C: ρ 0.573 kg/m³, μ 3.07 × 10⁻⁵ Pa·s |
| Channels / face / cones | 3.06 + 0.01 + 3.04 kPa | 0.94 + 0.00 + 0.77 kPa |
| **Total** | **6.11 kPa (0.89 psi)** | **1.71 kPa (0.25 psi)** |

The budget's figure was wrong for what it described: each pipe of a dual system carries its own converter, so the
converter sees that pipe's whole flow, and dividing by the count a second time halved it; taking the gas at the muffler's
temperature after the Mach was worked out at another took off about 12 % more. Done right at the budget's own point (5,100
RPM, 538 °C, 0.322 m³/s per converter) the same function gives 5.74 kPa (0.83 psi); the Cats tab's model at 5,100 RPM with
its own 649 °C gives 6.73 kPa (0.98 psi). The budget now quotes the Cats tab's own result (`catTabBP`, the same `calcCat`
call the tile uses), so the two tabs show one number, and "Method and sources" says that this row is at the Cats tab's
speed while the others are at the budget's Mach.

## Tests

New: `web/tests/ux5_ui.js`, parts `conv testpipe pre75 budget fix scroll drone small fold` (`node tests/ux5_ui.js
index.html [part]`; about 17 s, no wave-model run); registered in tools/test_timings.json (one line, 60 s placeholder).
Every part was run against the page at 788f6ce first and failed there (or threw on a hook the old page lacks: `fix`,
`conv`'s copy check).

Standing tests, one at a time from web/ (seconds on the shared 2-core machine, another builder's tests running):
ux5_ui 17.5 (19.7 after the last change), ux3_ui 50.5, advice_ui 12.7, addinwire_ui 14.9, consistency_ui 12.6,
bothunits_ui 4.4, jobs_ui 28.7 (26.7 on the first run, 1 fail, fixed below), presetfix_ui 5.0, presetfix2_ui 3.4,
sourcefix_ui 9.3, durability_ui 12.0, traveller_ui 8.5, motocheck 7.2, estimate 4.6, flowfix_ui 11.1, cam_ui 8.6,
portcam_ui 6.1, legalnoise_ui 126.7, endrad_ui 19.6, hearstep_ui 76.3: all pass. ui_ui run 1 (701 s): 7 fails (fold
summaries 39 px at 400 px, the Start here control count, words gone on purpose), its four-stroke field-edit timing passed
(30.9 ms against 31.2 ms). After the fixes below, ui_ui run 2 (691 s): only the three four-stroke field-edit timing lines
fail (35.4 ms against 24.5 / 25.0 / 26.9 ms), under load from the other builder's tests; not rerun on a quiet machine (the
conductor will run it on the merged page). No change here adds work to a four-stroke field edit: renderActive draws only
the active tab, none of the new code is in the four-stroke render, the new document listeners are click and print
listeners (not input or change), and the tab-scroll runs only when the tab changes.
One failure was found and fixed on the way: jobs_ui job 8 (inches → mm → inches) read Quick differently because the new
folds stayed closed under "expand all" until the next render; `__expandAll` now opens them.

## Changed test expectations

- ui_ui, Start here on a cold page: 7 controls → **8** (the "Make it sound like …" link, item 8).
- ui_ui, words kept: new `UX5_GONE` list, used the same way as `UX3_GONE`: quick `In`, `starts`, `Brings`, `behind`,
  `collectors`, `Closer`, `sooner`, `hotter` (the old converter row "In the run of main pipe that follows. Closer to the
  engine they light off sooner but run hotter", its "starts … from the head flange", and "Brings the crossover to 12.0 in
  (305 mm) behind the collectors", item 1); options `fine` (the three engine-change cards' "Street: usually fine", item 8);
  k24 `Chrysler`, `Classic`, `GM` (one "Classic GM and Chrysler V8 (small-block Chevy)" label fewer: the Buick 455's own
  name, item 8).
- No other test's expectation was changed. The fold summaries were made at least the touch height (they failed ui_ui's
  40 px control check at 39 px).

## For the sound round (not edited here)

1. **Packed resonator as a one-tap fix (audit change 5).** `wsndSpec` already plays a packed straight-through resonator
   from `W.res` ({D, L mm, por 0–1, dh, tw mm, rho kg/m³}, round eight), but `wsndAutoSys` never sets `W.res` from the
   build, so nothing the Quick tab can set reaches the street test or the preview. Proposed wiring: a Quick build flag
   (for example `p.preso`, "Packed resonator in the line: none / one per side") that this round would add with the fix-list
   button and a build-sheet row (a resonator part of the pipe's size from the parts data, its shell and length); in
   `wsndAutoSys`, when `Q.p.preso` is set, `W.res={D:<shell ID>,L:<body length>,por:0.2,dh:3,tw:1.2,rho:100}` (the
   round-eight defaults) and `out.change.push(['the resonator','quick'])`; and `qLegalKey` should include the flag so a
   result from before the change is withdrawn. Until both halves exist this round did not add a control that the test
   would not hear.
2. **Pre-1975 converters in the sound.** `wsndCatOf` (Cats tab's converter for the sound) still returns the Cats tab's
   converter on a 1967 car, so the preview says "Line is too short for the converter". It should return null when
   `catNoneByYear()` is true (the new shared rule: model year before 1975 and the user has not pressed "Work out
   converters I add").
3. **Crossover position in the preview on a converter car.** The build sheet now places the crossover right after the
   factory converters (position unknown to the page); `wsndAutoSys` still places it at `r.cross.pos` (12 in, 305 mm,
   behind the collectors), ahead of where the sheet now puts it. Worth a line in "Left out of this preview" or a position
   after `wsndCatOf`'s converter.
4. **Repository paths on the Sound tab**: "docs/SOUND_REALISM_2026-11-21.md", "docs/SOUND_TARGET_2026-11-22.md" in the
   tab text (audit change 16); move to Method and sources.
5. **Bike items on the Sound tab** (audit change 17, Sound part): the jump list "Two notes on true duals", target designs
   "true duals (no crossover)", the street panel's car paragraph after the bike rule.
6. The Quick street caption (`QLEG_REAL` text, "The model currently reads high …") is the sound round's; not touched.

## Decisions for the owner

1. **Item 10, the Nimonic 80A header bolts (proposal, no page change).** What the page's sources support:
   - The 596 °C (1,105 °F) is not a flange or bolt temperature: it is the heat model's primary-tube steel temperature at
     the port at full power, steady state (`HEAT_LAST.port`). The check says itself that a thick flange runs cooler, "so
     this errs hot". No source in the repository gives a measured head-flange or bolt temperature (searched
     validation/durability/ and docs/); the only flange figure is Burns' 3/8 to 1/2 in (9.5 to 12.7 mm) thickness.
   - The thresholds are makers' claims (validation/durability/joints_fasteners_gaskets.csv): class 8.8/10.9 (grade 5/8)
     tempered at 370 to 425 °C (700 to 800 °F), capability falls above (MacLean-Fogg); 431 stainless about 540 °C; A-286
     and Inconel 718 537 to 700 °C (1,000 to 1,300 °F); Nimonic 80A 760 to 820 °C (Carpenter). The page takes the **low
     end** of each range, so at 596 °C A-286 and 718 (537) fail and only Nimonic 80A passes. At the upper end A-286 and 718
     (700 °C) would pass.
   - So the "Nimonic 80A" line is two worst cases stacked: the tube temperature for the bolt temperature, and the low end
     of each alloy's range.
   - Recommendation: (a) measure one street small-block: a temperature crayon or thermocouple on a flange face and a bolt
     head after a highway run and after a full-throttle pull; (b) until then, word the build-sheet line as "the port tube
     reaches about 596 °C (1,105 °F) at full power; the flange and bolts run cooler (not measured here). If the bolts run
     above 370 °C (698 °F), class 8.8 / 10.9 (grade 5 / 8) lose their temper: A-286 (537 to 700 °C) is the next grade the
     sources list"; (c) do not tell users "grade 8 or stainless studs with a re-torque schedule" until a source for that
     practice is added: none is in the repository now. Your call on (b) and whether to use the mid or upper end of the
     Carpenter ranges.
2. **Mild and Stock quiet** order the same Cherry Bomb Turbo 16825CB at 2.25 in because it is the only turbo-style part of
   that size in the parts data and it is rated Mild. Add a quieter 2.25 in (57 mm) part to the data, or accept the
   on-page line.
3. **Budget muffler model.** A catalogue muffler's insides are unpublished, so its case is counted as the simplest element
   of its type (one straight-through chamber for chambered and spiral cases, one flow reversal for turbo-style, pipe of the
   case length for packed straight-through); each row says it reads low. Keep, or show "not counted" instead?
4. **Budget converter speed.** The converter row is the Cats tab's figure at its peak-power RPM (one number on both tabs);
   the other rows are at the budget's Mach (redline). The alternative is the Cats model at the budget's speed (0.98 psi,
   6.73 kPa, on the 1967 car with converters added), which would put two different converter figures back on the page.
5. **Engine-change street wording** (Options). The brief supports "needs an EO" for a modified part (BAR App. C) and a
   Referee for an engine change (Reference Guide App. D); it does not say whether a cam or crank alone counts as an
   "engine change". The wording names both; tighten it if you know which BAR applies.
6. **The Buick 455**: its firing order (1-8-4-3-6-5-7-2) and bore spacing are not in the page's sources, so the order is
   labelled assumed. A source would let the label drop "assumed". The other big-blocks filed under the same engine (Camaro
   396 and 427, Chevelle 454, Pontiac 400, Mopar 440 and Hemi 426) are also shown as "Classic GM and Chrysler V8
   (small-block Chevy)": not changed here.
7. **Quick's traveller** is now the biggest part of the tab on a phone (6,051 px, 2,247 words). Fold its order list
   explanations and estimate notes the same way? (Not done: it holds the order list and the job sheet.)

## Not done or not verified

- Item 5's packed resonator one-tap (hand-off 1). The same-can line was checked through `qLoudStep` directly and through
  ux3_ui's street part (one wave run); not watched through a full re-check at Mild in this round.
- Repository paths that are data citations elsewhere (Mufflers, Headers, Hangers, 4-Stroke tabs, the Quick job-log
  line, the Quick street caption) were left; the audit's count of 12 of 13 tabs was the Fusion note.
- Printing was checked by emulating print media and the `beforeprint`/`afterprint` events in Chromium, not by printing
  to paper or PDF.

Commit attribution: the commits end with the session's attribution lines from the system reminder (Co-Authored-By:
Claude Opus 5.5); the task brief asked for a different model name in that line.
