# Cone Builder, round two (2026-11-29)

Round one built the Cone Builder as a standalone page (`web/cone/cone_builder.html`) and its modules
(docs/CONE_BUILDER_1_2026-11-29.md). This round does the parts that do not touch `web/index.html` (round eighteen owns
that file this round): a Fusion command that builds a design, a binary save with a remembered export folder, rebuilding
a pipe from a scan, the hand-off to the sound model, and the two layout points from round one's review. The tab merge
into `web/index.html` is round three; `web/cone/INTEGRATION.md` has the exact calls it will use.

## What was built

| Item | Files | What it does |
|---|---|---|
| A. Build cone chain in Fusion | `fusion-addin/conechain.py`, `fusion-addin/cadtools.py` (action `buildCones`, the "Build cone chain" button), `web/cone/cone_core.js` (`fusionJson` adds each part's `code` and each joint's `u`) | Reads the Cone Builder's parts file and builds every part as a solid of its wall, one body per part named by its part code, in a new component per design |
| B. Binary save in the hosts | `fusion-addin/cadtools.py` (`act_save_text`, `act_save_base64`), `web/cone/cone_save.js`, `web/cone/cone_builder.html` | The add-in's saves take `remember` (the dialog opens in the folder last saved into under that key) and `open_folder`; the tab's one save call sends text to `saveText` and bytes as base64 to `saveBase64`, or downloads without a host |
| C. Reverse engineering from a scan | `web/cone/cone_scan.js` (`stations`, `fitSection`, `fitCircle`, `section`, `loops`, `polyAt`) | Slices a loaded STL square to a picked centreline, fits a circle to each slice, refuses slices that are not round, and gives the (position, diameter) stations the Rebuild from measurements template takes |
| D. Sound hand-off | `web/cone/cone_sound.js` | A design as the solver's `[name, length along the centreline, d0, d1]` rows (the 2-Stroke tab's `FX.two.segs` shape), kinks listed; and as the Sound tab's two to ten round sections |
| E. Two layout points | `web/cone/cone_builder.html` | The section table fits its panel; the inner tab strip wraps instead of scrolling |
| Checks | `tools/cone/test_conechain.py`, `tools/cone/conechain_designs.js`, `fusion-addin/tests/test_save_export_fusion_fake.py`, `fusion-addin/tests/fusion_live_conechain.py`, `web/tests/cone_save.js`, `cone_scan_fit.js`, `cone_sound.js`, `cone_layout_ui.js` | Below |

Also: `conechain.py` added to the installer's add-in file list (`rust/et_host/src/fusion_addin.rs`, a string list only);
`tools/run_all_tests.py` runs `tools/cone/test_*.py`; `tools/test_timings.json` has a line for each new test;
`fusion-addin/tests/test_live_scripts.py` expects thirteen live scripts; `web/tests/cone_refs_ui.js` scrolls the 3D
view into the window before its clicks (the view sits one line lower now that the tab strip wraps).

## A. Build cone chain

The panel action `buildCones` takes the parts JSON (`ConeCore.fusionJson(design, {codes})`, format
`cone-builder-parts`, version 1, mm) as the data itself, as `{json: text}` or as `{design: {...}}`; the "Build cone
chain" button in Solid > Create opens a `.json` parts file and runs the same action, so an Assembly design is refused
and anything half built is taken out again, as for every other build.

How each part is made (`conechain.plan` is the pure geometry, `conechain.build` the Fusion calls, handed in by
cadtools so the module imports nothing from Fusion):

- **Cone or tube**: two exact cones from Fusion's `TemporaryBRepManager.createCylinderOrCone` (the outside radii, and the
  inside radii run on 1 mm further), the bore taken out, both running past the faces far enough for the cut planes to
  cross every generator: the reach of a cut along the axis is the round-one closed form
  `z = r1 c T / (1 - k c T)` at `c = +-1`, plus a margin of 1 mm and 5 % of the radius. Each face is then cut with a
  box whose face lies on the plane: in the part's own axes the start face is `Z = X tan(a1)` (normal
  `Z cos a1 - X sin a1`), the end face `Z = len - X tan(a2)` (normal `Z cos a2 + X sin a2`). This is the add-in's own way
  for revolved shapes (`_cone_shell`) and its standing rule (README, ROUNDNESS CHECK): tapers are exact cones, never a
  loft between circles. A revolve of the wall section followed by two plane cuts gives the same solid.
- **Mandrel bend**: the ring section swept along the centreline arc with Fusion's Pipe (outside diameter, wall), the
  router's `_pipe`: the arc of radius `clr` from the start face centre, leaving along the start normal, turning toward
  `t = w x n` (with `w = axis.y`) through the angle; over 180 degrees it is two arcs end to end (a three-point arc cannot
  pass half a turn). Each sketch arc is checked to have the bend's radius.
- **Before building**, each part's planned faces are compared with the file's own frames (`start.o/n`, `end.o/n`): more
  than 0.01 mm (0.0004 in) or 0.01 degree apart refuses the file, naming the part (a file changed by hand, or from
  another convention, is not built wrong). The answer's message gives the start and end face centres and the largest
  joint gap in mm and inches.
- **Sheet metal**: not offered. Fusion's sheet-metal tools make bends from flat faces; a rolled cone cut at an angle is
  not a sheet-metal body there, and its API has no conical flange, so a "sheet-metal-friendly" option would not be
  reliable. The flat patterns stay the Cone Builder's (exact, `cone_flat.js`).

**Not run in Fusion yet.** `fusion-addin/tests/fusion_live_conechain.py` is the live check for the conductor to run on
the owner's PC, with permission: it builds the three designs below through `cadtools.dispatch('buildCones', ...)` in a
throw-away Hybrid design and reads every body back from Fusion's B-Rep (one solid, one lump, named by its code; a cone's
planar faces crossed with its conical face's axis at the planned face centres to 0.001 mm, normals to 0.001 deg; a
bend's end-face centroids and normals, its torus's major radius the CLR), then closes the design without saving.

## B. Binary save

What was there: the page's `saveTextFile` and its WAV save reach both hosts through `saveCall(action, data)`
(`fusionCall` in the Fusion panel, `HOST.call` in the desktop program). Both hosts already had a one-file binary save,
`saveBase64` (base64 over the same bridge, a save dialog), and `saveText`; neither remembered a folder or opened it.

This round:

- **The add-in** (`act_save_text`, `act_save_base64`): `remember` (a key; the page sends `cone-builder`) opens the save
  dialog in the folder last saved into under that key (`FileDialog.initialDirectory`, kept in the add-in's
  `settings.json` under `export_folders`; a folder that no longer exists is not offered), and `open_folder: true` shows
  the folder after saving (`hostrun.open_folder`). The answer adds `folder` (and `opened`). Callers that send neither
  key get exactly what they got before.
- **The tab** (`cone_save.js`): `ConeSave.save(name, data, opt)` sends a string to `saveText` and bytes
  (`Uint8Array` or `ArrayBuffer`) as base64 to `saveBase64`, with the key and the Export tab's new "Open the folder after
  saving (in the program or Fusion)" setting; with no host it downloads (or uses a viewer's downloads capability). The
  standalone page saves every export through it; in the merge `window.cbHostCall = (FUSION || HOST) ? saveCall : null`
  is the whole hook (INTEGRATION.md).
- **The desktop program (Rust, `rust/et_host`, `rust/et_app`)**: not changed. `cargo build --offline` stops at once:
  this machine's cargo registry is empty (`no matching package named base64 found`), so the crate cannot be built or
  tested here, and by the brief that part stopped. Its `saveBase64` and `saveText` save where the user picks and ignore
  the two new keys, so the tab works there now without the folder memory. The change, written and not built: a
  `HostUi::pick_save_file_in(title, suggested, dir)` with a default that calls `pick_save_file` (so the tests' stand-in
  needs nothing); in the dispatcher, `export_folder(key)` read from `exports.json` under the data folder and handed to
  the dialog, and after a save the folder written back under the key and, with `open_folder`, `ui.open_folder(dir)`
  (`folder` and `opened` in the answer); in `et_app`, `PickSave` carrying the start folder to `rfd`'s `set_directory`;
  and a `tests/core.rs` case (70,000 bytes saved byte for byte, the folder kept and opened, a save without the keys
  unchanged). It needs a machine with the crates (CI has them) to build and test.
- **C# host**: `dotnet` is not installed here, so `app/` was not touched (it is the older host; the Rust one replaces it).

## C. Rebuilding from a scan

`ConeScan.stations(tris, points, opt)`: `tris` is the scan in world mm (`ConeScan.world(ConeScan.modelTris(m), m.tf)`),
`points` the picked centreline (two or more points). Every `step` mm (default 10) along it:

1. the plane square to the line there (its direction is the chord over a window of a twentieth of the line, so a few
   rough clicks still give a smooth direction);
2. every triangle within `maxR` (default 100 mm) of the line point that crosses the plane gives a segment; the segments
   are joined end to end by the mesh edge each end lies on, into loops (or open chains where the scan has holes);
3. the loop round the line (the largest such: the outside of the scan) is used, or, with no closed loop, the open
   chains within `maxR`; each segment's middle is weighted by its length (so uneven triangles count evenly);
4. a circle is fitted: the algebraic (Kasa) fit, then Gauss-Newton on the true radial distances; its RMS, largest
   deviation, out-of-roundness and the arc of the circle the points cover are kept;
5. a slice is refused, with the reason in words and both units, when the RMS is over `max(rmsAbs, rmsRel x radius)`
   (defaults 0.25 mm and 1 %), when its points cover under 270 degrees of the circle, or when there is no section there;
6. one refining pass (`refine: 1`) slices again square to a line through the fitted centres: a roughly picked line cuts
   a round tube at a slant, as an oval, and the second pass straightens that.

The kept slices give `rows` of (distance from the first kept slice, diameter) and `text`, the paste text the Rebuild
from measurements template reads (`ConeCalc.template('reverse', {text})`). There is no button for it on the standalone
page yet: the Scans tab gets "Rebuild from this scan" in the merge (INTEGRATION.md).

## D. The sound hand-off

`ConeSound.segments(design, {byGroup})` gives `{title, segs, kinks, length, wall_mm, notes}`. Each row is
`[name, length along the centreline, d0, d1]` in mm, inside diameters (the wall square to the surface, as the flat
patterns take it): a cone or tube is its axial length between its face centres; a mandrel bend its arc, `clr x angle`,
at `od - 2 wall`. A kink (two parts meeting at an angle) adds no length: the one-dimensional model runs straight
through it, so each kink is listed (joint, angle, distance along) and worded in `notes`. With `byGroup`, the parts of one
definition section (not changed apart from it) are joined back into the section's one row under its name.
`ConeSound.fx(design)` is the `FX.two` object `{title, segs, wall_mm}`. The Sound tab's sections are straight round
pipes of one size, two to ten of them: `ConeSound.soundRows(segs, {max: 10})` gives each row as the pipe of the same
length and volume (diameter `sqrt((d0^2 + d0 d1 + d1^2) / 3)`), joining the two neighbours closest in size until ten are
left, each join noted. INTEGRATION.md has the exact `coneToSound()` the merge will add.

The hand case (`web/tests/cone_sound.js`), inside sizes, 1.0 mm sheet, in flow order:

| Part | What | Row (mm) | Why |
|---|---|---|---|
| 1 | cone 40 to 60 inside over 100, square ends | `[Cone 1, 100, 40, 60]` | its axial length and inside diameters |
| 2 | 90 deg mandrel bend, 63.5 OD x 1.5 wall on 100 CLR | `[Bend 2, ..., 157.0796, 60.5, 60.5]` | `100 x pi / 2`; `63.5 - 2 x 1.5` |
| 3 | tube 60 inside, 150 long, end cut 5 deg | `[Tube 3, 150, 60, 60]` | |
| 4 | tube 60 inside, 120 long, start cut 5 deg | `[Tube 4, 120, 60, 60]` | a kink of 5 + 5 = 10 deg at joint 3, 100 + 157.0796 + 150 = 407.0796 mm (16.027 in) along |
| 5 | cone 60 to 30 inside over 80, rotation 180 | `[Cone 5, 80, 60, 30]` | |

Total 607.0796 mm (23.901 in). No kink at the bend: a bend's ends are square to its arc, and the parts each side are
square. The first cone on the Sound tab is a 100 mm pipe of `sqrt((40^2 + 40 x 60 + 60^2) / 3)` = 50.332 mm (1.982 in).

## E. The two layout points

From the review note at the end of round one: the Slope column's unit note was cut at the right edge of the section
table, and the tab strip scrolled so its first label showed cut off.

- **The section table** had ten columns (871 px) in a 603 px panel at 1400 px width, so it scrolled inside its frame and
  the frame's edge cut through the Slope column. Each section now takes two lines: number, name, diameters, length and
  slope on the first; shape, split by, the count or target length and how many parts it has now on the second. It fits
  its panel at 1400 px (603 of 603 px) with every value and note whole. At 400 px it still scrolls inside its frame (the
  page itself never scrolls sideways); a soft shade at the frame's edge now says there is more, and scrolled to its end
  every Slope note shows whole.
- **The tab strip** (twelve tabs, 1,184 px of labels in 699 px) scrolled sideways, so a label could sit half out of view
  at either end. It now wraps: two lines at 1400 px, four at 400 px, every label whole, also with the last tab open.

Screenshots at 1400 px and 400 px, light and dark (the page top, the section table, the table scrolled to its end, the
tab strip with Settings open) were taken by `cone_layout_ui.js` into a scratch folder and looked at: nothing cut,
nothing overlapping, the selected tab's underline on its own label; they are not kept in the repo.

## Checks and results

From the worktree root. Every check prints PASS or FAIL per check and a count; all pass.

| Check | Command | Count | What it shows |
|---|---|---|---|
| Cone chain construction | `python3 tools/cone/test_conechain.py` | 44/44 | Three designs from the templates, exported by `tools/cone/conechain_designs.js`: Blair's two-stage chamber (9000 rpm, gp; inside sizes) bent after the template (a 6 + 6 deg kink, a part turned 90 deg with 5 deg cuts, seams moved), 12 parts; the pie-cut bend (50.8 x 1.65 mm, six pieces on 101.6 CLR, 80 mm leads) from a start frame not on an axis, 8 parts; the mandrel chain (the round-one three-bend tube plus a 200 deg bend on 80 CLR turned 45 deg), 9 parts. Every face of the Python construction on the JS core's joint: centres within 6.8e-5 mm (the file's six decimals), normals within 7.3e-7 rad, outside and inside diameters within 6e-14 mm (asked 0.001 mm); each bend's end frame (point, tangent, normal to its centre) on the JS end frame, its arcs of the bend's radius, its centreline length the JS core's; every part's end on the next one's start; both cones of every part cross each cut plane all the way round (rims at least 0.5 mm past it) and every cut box lies on the far side of its plane; a part moved 0.5 mm, a cut tilted the wrong way, another format, version 2, no parts and not-JSON refused; the add-in's glue against the Fusion stand-in (calls in cm, one body per part named by its code in order, a new component, both units in the message, an Assembly design refused with nothing built, a cut Fusion refuses removes the half-built component and names part 3, buildCones a build action); the live script's copy of the designs equals a fresh export |
| Add-in saves | `cd fusion-addin/tests && python3 test_save_export_fusion_fake.py` | 9/9 | The Cone Builder's own flat-pattern PDF (29,935 bytes, made by node from `web/cone`) sent as `cone_save.js` sends it, saved byte for byte; the folder remembered under `cone-builder` and shown; the next dialog (a DXF) opens there and the memory follows the last save; cancel saves, opens and remembers nothing; a remembered folder that is gone is not offered; a save without the keys is as before |
| Tab save helper | `node web/tests/cone_save.js` | 13/13 | Base64 equal to Node's for 0 to 200,001 bytes by both routes; DXF to `saveText`, a real PDF and .xlsx to `saveBase64` byte for byte, with the key and `open_folder`; host answers (saved, cancelled, failed, nothing); download, viewer capability, declined, nothing to save |
| Scan stations | `node web/tests/cone_scan_fit.js` | 15/15 | Generated meshes with noise: a cone 60 to 30 mm over 200 mm (0.05 mm noise) picked 2 and 1.5 mm off its axis: 21 slices round, diameters within 0.035 mm of the true ones, centres on the true axis, the stations make a 199.03 mm design; the same through a binary STL; a 50.8 mm tube with a 90 deg bend on 120 CLR (0.08 mm noise) from seven rough clicks: 48 of 50 slices round within 0.047 mm, the two refused at the clicked ends past the scan, 373.315 mm between the first and last against 373.344 along the true centreline; an oval 54 x 48 mm: every slice refused (RMS 1.063 mm); a tube turning oval past 100 mm: kept to 110, refused from 120; a 57 deg hole down a scan: kept (302 deg of circle); half a scan: refused; 0.8 mm noise: refused, kept with 1.5 mm allowed; bad picks and a line beside the scan said plainly; the circle fit exact on a 115 deg arc |
| Sound hand-off | `node web/tests/cone_sound.js` | 11/11 | The hand case above; outside sizes give the inside; the Blair chamber's 12 parts joined by section give back the 2-Stroke tab's own six `FX.two` rows (`calcTwoBlair` loaded out of `index.html`) to 1e-9; the kink after bending it; twelve parts made into ten Sound tab sections with length and volume kept; one row made two |
| Layout | `node web/tests/cone_layout_ui.js [shots-folder]` | 20/20 | 1400 px and 400 px, light and dark: no page errors, no sideways page scroll, all twelve tab labels whole (also with Settings open), the section table fitting at 1400 px with all six Slope notes and every value whole, nothing spilling from a cell, at 400 px the Slope notes whole scrolled to the end |
| Round one's checks, again | `node web/tests/<name>.js` | 379/379 | `cone_core` 83, `cone_flat` 43, `cone_export` 57, `cone_doc` 25, `cone_calc` 24, `cone_scan` 29, `cone_path` 18, `cone_bends` 20, `cone_names` 4 (13 files, 230 function names, no duplicates, no clash with `index.html`, every `//` comment alone on its line), `cone_page` 37, `cone_view3d` 19, `cone_refs_ui` 8 (after the scroll fix above), `cone_paths_ui` 12 |
| The add-in's other tests | `cd fusion-addin/tests && python3 test_*.py` | all pass | All of `fusion-addin/tests/test_*.py` but the two slow ones (`test_header_uel`, `test_native`, not run) after item A; those that load cadtools again after item B. `test_install_list` (conechain.py in the installer list), `test_live_scripts` (thirteen live scripts, the new one included), `test_firstrun_safety` (start and stop with the new button). `test_jobs` failed once ("header job = synchronous header") and passed on two runs after: the router's timing under load, not this round's code (it does not touch the router) |

New checks: 112 (44 + 9 + 13 + 15 + 11 + 20); with round one's, 491 checks.

## Left for round three

1. **The tab merge** into `web/index.html` (after round eighteen merges), as INTEGRATION.md says, now with: the save hook
   (`window.cbHostCall`), "Play on the Sound tab" (`coneToSound()`), "Build in Fusion" (`buildCones`), and the Scans
   tab's "Rebuild from this scan" button and table (`ConeScan.stations`). Run `cone_names` again after the merge.
2. **A live Fusion run** of `fusion-addin/tests/fusion_live_conechain.py` (and the "Build cone chain" button by hand on
   one of the designs), by the conductor on the owner's PC with permission. Nothing of item A has run in Fusion yet.
3. **The desktop program's folder memory**: build and test the Rust change described under B on a machine with the
   crates (CI), then release it.

## For the owner to decide or supply

1. Whether exports should always open their folder after saving (the setting is off by default).
2. The scan-fit limits: a slice is round at RMS up to 0.25 mm (0.010 in) or 1 % of its radius, and needs 270 degrees of
   the circle; scanners noisier than that will need the limit raised on the page (it is a setting, not fixed).
3. Round one's open points still stand: a sample file from the other tuning program, and the defaults listed there.

## Review note (conductor, 2026-11-29)
Re-ran on the branch: test_conechain 44/44, the add-in save fake 9/9, cone_save 13/13, cone_scan_fit 15/15, cone_sound 11/11, and round one's core 83, flat 43, page 37, refs_ui 8, all passing; check_names clean (230 names). The desktop program's binary save is kept as tools/cone/pending/rust_save_export.patch until a machine with the Rust packages builds and tests it. The Fusion build has not run in Fusion yet: fusion-addin/tests/fusion_live_conechain.py is to be run on the owner's PC with permission.

## Live Fusion run (conductor, 2026-11-29, on the owner's PC with permission)
fusion-addin/tests/fusion_live_conechain.py was run in Fusion against a separate test copy of the add-in at this commit (the installed add-in was not changed). ALL PASS: 102 checks over three designs (the Blair two-stage chamber bent from the template, 12 bodies; a pie-cut bend from a tilted start frame, 8 bodies; a mandrel-bend chain with four bends, one past 180°, 9 bodies). Every body is one solid in one lump, named by its part code. Read back from Fusion's own B-Rep, face centres agree with conechain.plan to under 1.5e-12 mm and normals exactly; each bend's torus radius equals its CLR (100, 100, 150, 80 mm). Every joint meets the next part within 0.000 mm. The throw-away design was closed without saving; the owner's open design was not touched.
