# Workshop round, 2026-11-24

Branch `agent95/shop1`. The page (web/index.html) now uses the 4.25.0 add-in's job path and release check. The round
also applies the preset research passes 3 and 4, adds durability checks, adds job outputs (a traveller, prices, an hours
estimate, consumables), closes the motorcycle gaps, and makes the source-audit fixes outside the Sound tab. Nothing was
run inside Fusion.

## In plain words: what you can do now

### Route in Fusion without it freezing

1. Open the Exhaust Tuner panel in Fusion. The add-in must be 4.25.0 or later.
2. Under the Fusion heading on a tab, a line now says what the design remembers:
   - the keep-outs read back after a restart, and which of them are marked hot;
   - whether the last route request is kept;
   - what is out of date, for example a tube changed after it was built, or a keep-out changed after a route or a
     clearance check.
   "Check again" asks once more.
3. Select the port markers and the collector marker, then press Auto-route (or Lay out 180-degree headers, the two-stage
   header, Build fabrication jig, Split for printing, Check clearance, or Recommend / Build charge pipes).
4. The progress bar under the status line shows the add-in's own steps, for example "Routing primary 1 of 4". Fusion
   stays usable: the add-in does the route search in the background and builds one tube per Fusion event.
5. Stop stops this run only. The add-in deletes what it had half built, and the page says so.
6. An older add-in (before 4.25) has no job list. The same buttons then make the old one-shot call, with no Stop button.

### Export print files with a release report

1. Click the finished tube's outside face. To name the seams to walk, Ctrl+click them.
2. Under Split for printing, choose STL, 3MF or both, then press **Export print files (release check)**.
3. The add-in writes the file only if every check passes. The report is a table with one row per check:
   - the question the check asks, in plain words;
   - passed, refused, or "look" (the seam pictures);
   - what the add-in found, in mm with inches.
4. On a refusal the page says no file was written, and that an older file of the same name was deleted so it cannot be
   printed by mistake. The failed rows are marked.
5. Split for printing shows the same report for every piece.

### Bend files

- Every routed tube's bend table starts with the add-in's own header: the rotation sign rule, and what L, R, A and CLR
  mean.
- Under **Bend files**, a save button for each file:
  - the LRA table;
  - the YBC file in mm and in inches;
  - the XYZ points in mm and in inches.
- The merge DXFs stay under Cut files.
- Run one part on scrap first.

### Print a traveller

The Quick tab's Build sheet is followed by **Traveller, order list and estimate**:
- **Joints.** Every joint is numbered (J1 to Jn). Each is marked **weld on the bench** (in the jig) or **fit on the car**
  (tack in place, take it off to weld).
- **Hold point.** Fit-up is checked before the final weld.
- **Leak test.** 2 psi (14 kPa) of shop air with soapy water, cold. This is this tool's suggestion, with its sources.
- **Torque table.** A blank for your V-band clamp maker's value. The sensor (NGK), header-bolt (Blueprint), band-clamp and
  muffler-bracket values are sourced.
- **Growth.** A heat-growth line for the whole system.
- **Sign-off.** A sign-off block.
- **Copy traveller** puts it on the clipboard as text.

### Get an estimate

1. In the order list, type what you pay for each line. The total adds the priced lines.
   - The parts data has list prices only for some throttle bodies, and none of them has a date read. The page says
     "date read not recorded".
2. Type your own times: design and scan, mock-up, each hanger, each flange, each bung, and install. Fit and weld comes
   from the joints:
   - π × OD ÷ 2 to 4 in/min;
   - ÷ TWI's 0.25 to 0.40 arc-on share;
   - × 2 for preparation.
3. Import your job log (the columns of validation/job-outputs/job_log_template.csv). The page then fits your multiplier
   (the median of actual ÷ estimate) and the spread. The estimate becomes a range: about two jobs in three should fall
   inside it.
4. Consumables:
   - argon in cu ft and L, and bottles, from your bottle size and flows;
   - filler rod in g and oz.
5. Prices, times and the log are kept only in the project, never in the page.

### Also new

- **Headers tab, Durability checks.** These use the skin model's steel temperatures:
  - restraint across a rigid tie;
  - leg flexibility;
  - growth mismatch between primaries;
  - turbo weight above about 600 °C;
  - port bolts by class;
  - the V-band clamp's 400 °C rating;
  - the steel temperature under wrap, with the warranties;
  - road-salt cracking on 300-series;
  - embrittlement windows.
  Each row shows its threshold, its source and how sure it is ("calculated from mill data").
- **Hangers tab, Load on this hanger.** Tube kg/m × the length the hanger holds, plus its share of the muffler, in N
  and lbf. One click puts it in the weight field.
- **Six cylinders.** The page shows each collector's pulse spacing from the firing order. It warns on 1-3-5 / 2-4-6 and
  advises 1-2-3 / 4-5-6.
- **Bikes (Headers tab and Quick):**
  - the SAE J2825 limit for this cylinder count, pointing to the Sound tab's panel for the full table;
  - the silencer volume rule of thumb (about 10 × displacement, at least 6 ×);
  - a lean-angle check. It has no default lean, because no sport-bike maker figure was found.
- **Presets.** Passes 3 and 4 add:
  - 12 redlines, 15 bore and stroke figures and 110 compression ratios;
  - 4 idles (the Milwaukee-Eight 107 idles at 850);
  - stock exhaust and intake text on 228 lines;
  - 6 new presets: Wrangler JL 3.6 / 2.0T / 392, GR Corolla, Africa Twin CRF1100L and RS 4 B7.
  The Ford 6.2 Boss is back on 1-3-7-2-6-5-4-8.
- **Header length and cam timing.**
  - The rule now reads the exhaust opening as seat-to-seat timing, and says so under the field.
  - A library cam at 0.050 in no longer gives primaries about 12 % short. For the LS3 at 4,600 rpm the primary is
    42.5 in (1,078 mm), not 37.3 in.

## Details

### 1. Add-in wiring

- `fxJob(action, data, at)`:
  - Uses `hostRun('fxjob', …)` when `inFusionHost()` and `HOST_INFO.jobs` lists the action.
  - Otherwise uses `fusionCall(action, data)`.
  - A stopped answer (`stopped: true`, or a rejected promise mentioning stop) ends the bar as "cancelled".
  - Call sites: the route (single, header, Tri-Y, 180°, parts), the turbo manifold route, the jig, the print split,
    clearance, the charge-pipe route and build, and exportPrint.
  - The Stop button (`data-fxstop`) is drawn only on the job path. It calls `hostStop('fxjob')`, which is hostCancel
    with the run's id.
- `exportPrint` sends `{format, name}`. `fxReleaseHtml` renders `release.report`: one row per line, a plain-words
  question per check, and the failed rows marked. A refusal also shows the report, since the answer has `ok:false`.
- `lra_header` lines are drawn above the LRA table. When there are none, the old caption stays.
- Bend files: `res.files` whose names are not `.dxf` get their own section and save as text/plain.
- `savedState` is asked once after hostInfo when the panel opens, and again from "Check again". It is shown in every
  Fusion block (`fxSavedHtml`). An older add-in's error answer shows nothing.
- `jig.material`:
  - The select now has ASA, PC, PAHT-CF, PA6-CF and PPS-CF. The old values `asa` and `cf` are kept, so saved projects
    and fabfix_ui still read.
  - The gap follows: 30 mm for ASA and PC, 24 mm for the CF nylons, unless the gap was typed.
  - The add-in widens a narrower gap itself.
- palette.html was regenerated:
  - `python3 web/make_palette.py web/index.html fusion-addin/palette.html`, 5,608,756 bytes.
  - It is not tracked in git (the program builds it on install), so it is not in the commit.
  - No add-in offline test loads it.
- Installer list:
  - `rust/et_host/src/fusion_addin.rs` `FILES` now lists every .py in fusion-addin/, plus the manifest and the README.
    That is 22 files; it adds chargeroute, mounts, turbomani, jobs, releasecheck, persist and bendfiles.
  - The Rust test `files_list_matches_the_addin_folder` fails when a .py is added to the folder and not to the list.
  - `fusion-addin/tests/test_install_list.py` checks the same without a Rust toolchain. It also checks that the CI
    staging copies every .py.
  - In `.github/workflows/windows.yml` the staging step now copies `fusion-addin/*.py` plus the manifest and the README
    by pattern. The old hard-coded list would have made `install()` refuse the bundle as incomplete.
  - The legacy C# `app/ExhaustTuner.Core/FusionAddIn.cs` still has a 7-file list. It was not changed; see Left.

### 2. Presets

- `tools/validation/presets/make_p34.py` writes `p34_corrections.json`, a frozen list. It reads
  `presets_verified.json` (173 records) against `worklist_base.json`: the preset lines exported from windows-app at
  269cf13, before this round. Rerunning it gives the same list.
- Rule, the same as the corrections round: a value is filled only where the preset has none. High confidence applies.
  Medium confidence applies only with two or more sources, and is labelled "medium confidence". Low and unverified
  values do not apply. A value that differs is listed and not changed.
- `apply_corrections.js` reads the list. It writes the values, the fix note with each source's title, `fixSrc`, and
  `stockTxt` / `stockSrc`. It stays idempotent: `--check` reports 0 changes.
- The insertion anchor for `cr` now falls back to bore or cc.
- Ford 6.2 Boss, the engine and the 2010-14 Raptor:
  - The key is back to `f351` (1-3-7-2-6-5-4-8). Compression is 9.8:1.
  - The note reads: "three Ford F-150 owner's guides (2011 and two 2013 editions) give this order, one (the 2012 F-550
    guide) gives 1-5-4-8-6-3-7-2, as do two enthusiast sources; confirm on the engine's coil order before building",
    marked medium confidence.
  - presetfix_ui's expectation changed from `coy` to `f351` with 9.8.
- New presets, all figures from maker documents:
  - Wrangler JL 3.6 Pentastar: 6,600 rpm, on its own line; the Pentastar engine preset keeps the Challenger's 6,400.
  - Wrangler JL 2.0 turbo.
  - Wrangler Rubicon 392.
  - GR Corolla G16E-GTS: bore and stroke from Toyota GB, rating from Toyota USA.
  - Africa Twin CRF1100L.
  - RS 4 B7 4.2 FSI: firing order from Audi service training, on the Coyote-order key.
- Stock exhaust and intake: the preset format has no fields for these, so the verified record values go into the note as
  text. Fields the format lacks:
  - `exStock`: layout, pipe sizes, catalysts, valves, mufflers;
  - intake runner length and diameter;
  - throttle bore per preset;
  - valve-head sizes on vehicle lines.
- M2 Competition 7,600 was **not** applied: there is one source (BMW Canada), so the two-source rule is not met.

### 3. Durability

`durSection` runs after the skin model (`HEAT_LAST`).
- The mill table `DUR_MAT` comes from validation/durability/restraint_flex_derived.csv. Its check figures:

| Check | Figure |
|---|---|
| 321 at 649 °C, rigid tie | 46 °C |
| 321 leg, 1¾ in, 300 mm | 1.20 mm |
| 321 leg, 1¾ in, 600 mm | 4.81 mm |
| 321 leg, 600 mm, guided | 2.40 mm |
| 441 at 538 °C | 114 °C |
| 718 aged | 390 °C |

- 304 uses 321's figures. This is labelled, because 304's hot yield is not in the table.
- Mild steel shows "no hot yield figure".
- Thresholds and sources are as in proposed_checks.csv: D2, D3, D4, D5-D9, D10, D13, D14, D16, D18. The bolt limit is
  the low end of each maker range.
- Inputs are kept with the project (`dur`, `hgl`).

### 4. Job outputs

- `jobJoints` builds the joints from the Quick sheet's rows:
  - header: flange and collector joints per primary, the cone, and the V-band rings (bench);
  - the in-line run (car);
  - the tee for a side branch (car);
  - the sensor bungs (bench);
  - an input for joints from extra bend pieces.
- `jobEstimate` and `jobFit` follow RESEARCH_JOB_OUTPUTS §1.4-1.5:
  - per-joint minutes match the brief's table (2.5 in: 9.8 to 31 min);
  - 46 joints at 1-7/8 in give 5.6 to 18 h;
  - the brief's illustration log gives k = 1.25. The spread is 0.089: the brief's 0.091 rounds 11/8 to 1.38.
- Gas is torch flow × (arc + 0.5 min a weld, this tool's assumption), plus purge 1.3 min a weld (derived; the number of
  volume changes is unsourced). Bottle hours follow Stainless Headers' calculator.
- Filler is 4.9 g per 2.5 in joint, scaled by OD (the bead is assumed).
- The defaults have no price, rate or shop time. PROJ_UI gains `job`, `dur`, `hgl` and `moto`.

### 5. Motorcycles

- `grpIntervals`: per-collector pulse spacing.
- `leanClear`: the bike turns about the tyre crown's centre (crown radius = half the tyre width). This is this tool's
  geometry: a flat road, no suspension travel, no tyre squash.
- The J2825 table is not duplicated: the Headers tab gives the one limit that applies and points to the Sound tab's panel.

### 6. Source-audit fixes

- **EVO basis.**
  - `evoSeat(evo, at, libk)` feeds the length rule on the 4-Stroke tab (`fourParams`, `renderFour`) and the Headers tab.
  - The Headers tab has a new `h-evoat` select, default seat. Quick sets it to seat.
  - The LS3 library entry has GM's 0.004 in seat events. Otherwise the offset is +27°, labelled.
- **Cam classes** (pass2_evo_by_class.csv): stock 66 / street 78 / race 78 seat to seat, and 40 / 52 / 60 at 0.050 in.
  "Not sure" stays 60°, now labelled "this tool's default, between stock and street: not a measured cam". See Decisions.
- **Quick defaults.**
  - The torque ratio is 0.77 for NA cars, 0.81 for bikes and 0.73 for rotaries; two-strokes stay at 0.70.
  - Boosted engines use the NA figure, with a note that one ratio means little for them.
  - The all-round figure is (ratio + 1) ÷ 2.
  - BMEP_EST is 11.6 for cars and 12.5 for bikes; boosted cars use 18.6, not × 1.6.
- **Labels:**
  - the 42 in cap (Vizard via EngineLabs, top of the tested range);
  - Jennings's 8° included, from his example;
  - Burns's 15° from the intro article, with the range marked as from the video;
  - MotoIQ's speeds by turbo;
  - the "from memory" bellmouth sentence removed;
  - hanger stiffness as this page's assumption, and damping against the measured isolators (the polyurethane value was
    not changed, see Left);
  - coupler working against burst ratings;
  - MS33660 cancelled, replaced by SAE AS5131;
  - the MAF caption cites GM's sheet;
  - 650 °F drone gas as an assumption;
  - print densities from the sheets.
- The 304 expansion at header temperature was already done in the corrections round (`alphaAt` interpolates).

## Tests

New, all passing:

| Test | Passes | Time |
|---|---|---|
| addinwire_ui | 25 | 9 s |
| presetfix2_ui | 25 | 2 s |
| durability_ui | 24 | 11 s |
| traveller_ui | 29 | 7 s |
| estimate | 14 | 4 s |
| motocheck | 16 | 7 s |
| sourcefix_ui | 26 | 8 s |
| fusion-addin/tests/test_install_list.py | 5 | under 1 s |
| cargo test et_host fusion_addin | 2 | 38 s build |

Requested set, one at a time, on the shared machine:

| Test | Passes | Fails | Time |
|---|---|---|---|
| consistency_ui | 70 | 0 | 7 s |
| bothunits_ui | 20 | 0 | 3 s |
| hearstep_ui | 8 | 0 | 20 s |
| jobs_ui | 59 | 0 | 17 s |
| jobfix_ui | 76 | 0 | 14 s |
| fabfix_ui | 14 | 0 | 5 s |
| designfix_ui | 19 | 0 | 8 s |
| intakefix_ui | 22 | 0 | 4 s |
| presetfix_ui | 56 | 0 | 4 s |
| es_ui | 67 | 0 | 13 s |
| staleness_ui | 12 | 0 | 81 s |
| multi_ui | 18 | 0 | 85 s |
| ui_ui | 311 | 1 | 747 s |

- consistency_ui passed after its pin was updated (see the table below).
- ui_ui was run three times:
  1. 302 pass, 10 fail: real failures plus four field-edit timing checks. The load average was about 6 during that run,
     and the timing checks passed on the next two runs.
  2. 310 pass, 2 fail.
  3. 311 pass, 1 fail. The one failure was the job-log file field at 21 px tall. It was then fixed in CSS and checked with
     a targeted script, and ui_ui was not run again.

Changed test expectations:

| Test | Before | After | Why (source) |
|---|---|---|---|
| presetfix_ui | 6.2 Boss key `coy`, medium | `f351` (1-3-7-2-6-5-4-8), 9.8:1, the owner's-guide conflict in the note | three Ford F-150 owner's guides against one F-550 guide (RESEARCH_PRESETS pass 4, item 1) |
| consistency_ui | default page 39.9 in (1012 mm) | 38.2 in (969 mm) at 4,956 rpm | all-round tuning without a torque figure (0.77 + 1) ÷ 2 = 0.885 × power RPM (pass2_torque_ratio.csv) |
| ui_ui | the words of older pages | `SHOP_GONE` lists what left on purpose | see the comments in the test: Quick's old lengths, 377 hp and 4,760 rpm; the cam hint; the hanger, MAF and coupler captions; the vehicle pick-list's tokens after six new presets |

## Needs a live Fusion run

- The job path end to end: hostCall → events → hostDone → hostChunk in real Fusion, with the page's bar moving, Stop
  removing the half-built component, and Fusion responsive. The add-in's tests/fusion_live_jobs.py covers the add-in
  side; the page side was tested only against a fake bridge (addinwire_ui).
- Export print files: a real pass and a real refusal, showing the report table and the files written.
- savedState after a Fusion restart: keep-outs listed, and a changed tube shown as out of date.
- The jig built with `material: PA6-CF` (24 mm gap) and with the default ASA.

## Left, and decisions needed

- **Quick's "Not sure" cam default stays 60°.** The audit proposes 66° seat (GM LS3 stock). Quick writes the figure into
  the 4-Stroke tab's exhaust opening, which the wave solver also reads, so changing it moves the solver's valve timing
  for every Quick-filled build. That belongs with the wave-solver round. Decision for the owner and coordinator: one
  constant (`QUICK_EVO`).
- **Solver inputs, reported, not changed:**
  - The 4-Stroke tab's primary length (from the length rule) now uses seat timing. So a library cam (LS3 and others at
    0.050 in) feeds the wave model a longer primary than before (the 12 % fix). The valve events the solver gets are
    unchanged, and still go with `camAt`.
  - When Quick fills the 4-Stroke tab after a library cam set `f-camat` to 0.050 in, Quick's 60° is then read at
    0.050 in by the solver. This was already so before this round.
- **Hanger damping, polyurethane 0.10 → 0.075** (audit G01): labelled, not changed. The value feeds the Sound tab's
  mounting check.
- **For the sound agent** (not done here):
  - the exhaust valve flow cap of about 0.77 of seat (F01);
  - burn duration ∝ rpm^0.2 (F02);
  - the Wiebe and AFR labels on the result card;
  - the Brown 7.4 cap comment (simulation and transients, N01);
  - the J1169 caption and the "95 dBA test is at idle-to-¾-redline" line inside `tgtCardHtml` (still there; to become
    "SAE J1492 … see Street-legal loudness on the Sound tab").
- **Legacy C# app** `app/ExhaustTuner.Core/FusionAddIn.cs`: its file list has 7 files. Remove it, or align it if it is
  still built.
- **Preset flags left** (check_presets.py: 369 lines, 21 with a flag):
  - 2011-14 F-150 Coyote: no redline (one source, medium);
  - Wrangler JL 3.6: 6,600 against the Pentastar record's 6,400 (deliberate);
  - CBX idle 700 (low);
  - 6.2 Boss, two lines: f351 against the pass-2 record's `coy` (the deliberate revert; the JSON record still says
    `coy`);
  - M2 Competition 7,000 against 7,600, two rows (one source);
  - VQ35DE 6,600 against 6,500, two lines (pass 3 says 6,600 is right);
  - 350Z Rev-up and VQ35HR: no redline (one source each);
  - NSX, three lines: the order label;
  - 1199 Panigale and Pan America: no redline;
  - 240Z idle;
  - Carrera 3.2 redline;
  - KA24E idle (medium, one source);
  - GSX-R1000R 14,500 and 790 Duke 9,500 (medium, one source).
- **Differing values listed, not changed** (p34_corrections.json `differ`):
  - compression: 2011-14 F-150 Coyote 10.5 against 11.0 (the record is the Mustang engine), Raptor HO 10 against 10.5
    (that is the 2021 sheet), the Daytona and Street Triple 765, the S 1000 RR 13.5 against 13.3, and the 997.2 GT3 RS
    12.2 against 12.0;
  - redline: M2 Competition and VQ35DE (above).
- **Not added as presets:** Acura TL Type-S (no firing order in the source), VR6 2.8 12v (no rating in the record),
  Twin Cam 88, EJ205 and the Tacoma (magazine, vendor or medium sources only).
