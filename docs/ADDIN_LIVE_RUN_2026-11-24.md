# Add-in first live run, 2026-11-24

Fusion 2706.1.17 (Python 3.14.7, Windows). Add-in 4.26.0 installed over 4.24.1 (backup kept in the add-in folder),
reloaded without restarting Fusion, then patched to 4.26.1 during the run. The three live check scripts were run from
Fusion's Scripts folder, each in a folder of its own name. Nothing of the owner's was open; every test design was a
new, unsaved document.

## What the live run proved

| Check | Result |
|---|---|
| Add-in 4.26.0 loads (all 19 modules, hidden build command created) | pass |
| A new design can be set to Hybrid | pass |
| Jobs: the job answers exactly what the one-shot route does | pass (after fix 1) |
| Jobs: progress lines in order; Fusion stays responsive (176 heartbeats, latest 0.24 s late, limit 2 s) | pass |
| Jobs: building steps inside the hidden command 12, outside 0 | pass |
| Jobs: Stop removes the half-built tube; counts back to before | pass |
| Jobs: opening another design ends the job ("ended_by document") | pass |
| Saved state: keep-outs with revision ids, hot mark, restore inside a moved sub-component, staleness notes | pass |
| Release check: good tube passes and is written as STL and 3MF with seam pictures | pass (after fix 2) |
| Release check: a 0.05 mm step is refused | pass |
| Print split: three pieces pass and are written | pass |

## Faults found and fixed in 4.26.1

1. **Every route failed: "Select two marker lines".** `_route_job` wrote the route inputs as an attribute before it
   read the selection. Measured live: an attribute write on the root component, an attribute write on a selected
   entity, and adding a body through a base feature each take the active selection from 2 to 0. The offline stand-in
   kept the selection. Fix: read the markers first.
2. **A good tube was refused: "the exact slices could not be made (InternalValidationError)".** Measured live on a
   100 mm tube: `TemporaryBRepManager.planeIntersection` returns a wire for planes at 0.0 to 100.0 mm and raises
   "2 : InternalValidationError : result" at −0.1 mm and +100.1 mm. The walk slices 3 mm either side of each circular
   edge, the tube's own ends included. Fix: that error is an empty section.
3. **The wall finder raised on a tube whose middle has no wall.** It now tries 50, 25, 75, 10 and 90 % along.

## Second session the same morning (Fusion restarted by the owner)

4. **A groove or step at the exact middle of a tube passed the release check and was written.** Measured live: a
   0.2 mm (0.008 in) wide, 1.5 mm (0.059 in) deep groove round the outside at 50 mm of a 100 mm tube: PASSED, STL
   written, "no fused joint or seam edge in this piece". Cause: the wall radii were measured only at the middle of
   the tube, so with the defect there the reference outside radius came out as the groove's (23.85 mm instead of
   25.4 mm) and the seam walk looked for edges at the wrong radius. The same groove at 30 mm was found. Fix
   (4.26.1): the radii are measured at five places along the tube and the middle value of each is used.
   Live after the fix, each as its own body, STL export through the add-in's own export action:

   | Piece | Result |
   |---|---|
   | groove outside at the middle, 0.2 mm wide, 1.5 mm deep | refused |
   | groove outside at 30 mm, 0.2 mm wide, 1.5 mm deep | refused |
   | groove outside at the middle, 0.2 mm wide, 0.05 mm deep | refused |
   | groove outside at 72 mm, 0.1 mm wide, 0.05 mm deep | refused |
   | groove in the bore at the middle, 0.2 mm wide, 1.0 mm deep | refused |
   | 0.05 mm step outside at the middle | refused |
   | sound tube | passed, file written |

   Still not caught, by design of the check: a second body on the same axis 0.2 mm from the piece's end (the piece
   exported is sound in itself). See "Still open".

## Still open

- **The 0.2 mm gap test does not test a gap in live Fusion.** Combining two bodies that do not touch leaves two
  bodies ("GAP" and "GAP (1)"), not one body with two lumps, so the exported piece is a sound short tube and passes.
  The test needs a real defect in one body (a groove part-way through the wall), and the release check should say
  when another body lies on the same axis within about 1 mm of the piece's end ("these look like two parts of one
  tube that were not joined").
- **"The tongue joins were walked (declared bore steps)"** fails while all three split pieces pass: check what the
  report says for a tongue joint against what the test looks for.
- **Saved state: "the sub-component keep-out keeps its occurrence path: None".** The restore works (the held box
  comes back in its occurrence), but the check reads the attribute from the native body, where it is not visible;
  `findAttributes` finds it. The check should read it the way the add-in does.
- **Fusion crashed after the jobs check had finished and written ALL PASS.** The log's crashing stack is the main
  thread: a custom event handler → a command definition's execute → New Document → activateDocument →
  Session::deactivate, five seconds after the script closed its test documents. The only code that opens a document
  from a custom event is the jobs check script itself (its "second design during a job" step). The script had also
  been started a second time after a first instance was stopped, so two sets of handlers may have been registered.
  The script must unregister its events and release its handlers before closing its documents, must not act on an
  event after its own clean-up, and must tolerate being stopped and started again. No add-in code opens documents.
- The stand-in used by the offline tests should behave like live Fusion in the three ways found here: a change to
  the design clears the selection; a plane that misses a body raises; combining bodies that do not touch leaves two
  bodies.
- Every action should be checked for the same order fault as the route (selection read after a write or after the
  hidden command starts).

## Round three (offline), add-in 4.27.0

Done on another computer against stand-ins for Fusion's API; nothing here has run in live Fusion yet. The stand-ins now
behave the way live Fusion was measured to behave (fusion-addin/tests/fusion_facts.py): any change to the design
clears the selection; planeIntersection raises when the plane misses the body (and cuts at an end face); a Join of
bodies that do not touch succeeds and leaves two bodies; an attribute written through an occurrence proxy is found by
findAttributes, not by the native body's itemByName. Every fusion-addin/tests/test_*.py passes, run one at a time
(test_native skipped: the Rust core was not built there).

What changed, against "Still open" above:

- **Selection order, every action.** The audit found the route's fault in every action but Set keep-outs: reading
  the keep-outs back at the start of an action rewrites their records when a keep-out changed since it was set, and
  that write clears the selection before the action reads it. The selection is now captured once in cadtools.dispatch
  and in the job starter, before anything else, and every action and job takes its copy as its first statement and
  hands it on. Two re-reads inside actions are gone: the J-pipe main-pipe face in the auto-route (read after the scan,
  a later chunk) and the main-pipe face for the second route of a multi-route Build (read after the first tube was
  built). Actions checked: measure, setKeepouts, setHotKeepouts, clearance, pipe, route (all modes), chargeRoute,
  chargeRouteBuild (reads no selection), jig, hang, hangPick, mountPlace, mountPick, mountBuild (uses the last
  mountPick), helmholtz, chamber, revchamber, exportCfdStl, printSplit, exportPrint, cfdTube. The print path's
  timeline roll still reads the live selection only to put it back for the owner afterwards.
- **Join that did not join.** Counted by the component's bodies after the Join: the boom tube refuses, a print
  split's tongue stops the split, a coped end says it is its own body.
- **The gap case.** fusion_live_release builds each defect as one body (TemporaryBRepManager booleans): the six cases
  proved live after the 4.26.1 fix plus the sound tube. The two-body case is now a release check of its own.
- **Unjoined neighbours (new check).** Another solid on the piece's axis (0.05 mm (0.002 in), 0.1 degree) with the
  same outside radius (0.05 mm) ending within 1.0 mm (0.04 in) of an end of the piece refuses it, naming that body and
  the gap; the export option "meant_to_end": true lets it pass with a note.
- **Sections along the tube (new check).** An exact section every 1 mm (0.04 in); each section's outside and bore
  radius within 0.02 mm (0.0008 in) of the median, faces that leave the wall by more than 0.3 mm (0.012 in) on purpose
  left out. Offline it refuses a 0.05 mm (0.002 in) deep blended dip with no circular edge, which passed before.
- **Tongue joins.** A passing report now names each joint it walked ("walked: the tongue join at cut 1 (exact B-rep
  and mesh; the bore steps ... as declared)"); before, it only counted the walks, so the live check could not pass
  however the walk went. Whether the declared step is walked in live Fusion is what the new line will show.
- **Sub-component keep-out check.** fusion_live_persist now reads the record with findAttributes. The add-in itself
  never reads a keep-out from a body's own attributes (get() is used only on the root component).
- **The crash after the jobs check.** fusion_live_jobs: per-run event ids; a finished flag first in every handler;
  the end of the test (reached inside its own custom event, probably inside the hidden command's execute) only sets
  the flag, stops the heartbeat and the jobs, stops the add-in copy using the hidden command, writes the result and
  says to stop the script; nothing registered is removed and no design touched from inside an event. Stop (main path)
  removes the handlers, unregisters the events, deletes the hidden command, closes the test design and appends an
  "AFTER STOP" line. The "second design during a job" step opens and closes that design from the script's own Run,
  before the event-driven part. No other live script registers events or handlers, so none needed this change.
- **The other nine live scripts** find the add-in by its id, set their design to Hybrid, write a PASS/FAIL result
  file to the temp folder, define stop(), and no longer run themselves on import.

### Live scripts for the coordinator to run, in this order

Lay them out first (fusion-addin/tests/layout_live_scripts.py), reload the add-in with Stop then Run in the Scripts
and Add-Ins dialog (version 4.27.0), and have nothing of the owner's open. Every result file is in the temp folder.

1. **fusion_live_release** (`et_live_release.txt`, a minute or two, closes its own design, no Stop needed). Should
   print ALL PASS with: planeIntersection a wire with 2 or more edges; the good tube PASSED, STL and 3MF written, its
   "2 Sections along the tube" line; seam pictures saved; GROOVE MID, GROOVE 30, SHALLOW MID, NARROW 72, BORE GROOVE,
   STEP MID each "REFUSED, no file"; two bodies 0.2 mm apart REFUSED naming GAP B; two bodies 5 mm apart PASSED; the
   print split's pieces passed and written; each cut's tongue join walked with its declared bore step. Watch: a FAIL
   on the good tube's sections line, or on the 5 mm pair, means a new check is too strict live; send its report.
2. **fusion_live_persist** (`et_live_persist.txt`, seconds, closes its design). ALL PASS, including "the
   sub-component keep-out keeps its occurrence path: ['Scan holder:1']" and, under it, what the native body's own
   attribute list gives (for the record).
3. **fusion_live_jobs** (`et_live_jobs.txt`, a minute or two; Run returns after a few seconds; a second design
   opens and closes during Run; do not click in Fusion until the file says FINISHED). ALL PASS, then the last line
   "NOW STOP THIS SCRIPT". Then press Stop: the test design closes and the file gains "AFTER STOP: PASS 2 of 2 events
   unregistered ...". Then wait half a minute and check Fusion is still running.
4. The other nine, each closes its own design and needs no Stop, any order: fusion_live_printsplit,
   fusion_live_cfd_stl, fusion_live_chambers, fusion_live_drone_parts, fusion_live_merge, fusion_live_mounts,
   fusion_live_chargeroute, fusion_live_turbomani (the last two route through a scan with the Python router: a minute
   or more each), fusion_live_intakecfd. Each writes `et_live_<name>.txt` with a PASS/FAIL line per "ok_" value it
   recorded and the full record below; these were written before round three and have not been run since their own
   rounds, so a FAIL there may be old.

## Third session: add-in 4.27.0 live (2026-11-24, about 05:45 to 06:05 Pacific)

Fusion 2706.1.17 was open with one empty, unmodified untitled design and nothing of the owner's. The add-in folder was
backed up beside itself (`_backup_4.26.1_20261124`), the changed files of 4.27.0 were copied over it, and the add-in
was stopped and run again from the script tool (no restart of Fusion). The running modules were then checked: the
loaded cadtools has the unjoined-neighbour check and the loaded releasecheck has the section check. Fusion's own list
still shows the add-in as 4.26.1: it reads the manifest's version when it starts, so the number follows at the next
start of Fusion. The twelve live scripts were laid out under `API\Scripts\<name>\` and run one at a time; each result
file was read before the next was started.

| script | result | notes |
|---|---|---|
| fusion_live_release | ALL PASS (second run) | Good tube passed and written; 100 exact sections every 1 mm (0.039 in), outside radius 25.400 mm (1.00000 in), bore 23.400 mm (0.92126 in), each within 0.02 mm (0.0008 in). All six one-body defects refused with no file (the 0.05 mm (0.002 in) step also by the new sections line). Two bodies 0.2 mm (0.008 in) apart refused, naming the neighbour; 5 mm (0.20 in) apart passed. Print split: 3 pieces passed and written, both tongue joins walked on the exact B-rep and the mesh with the declared bore step 46.300 to 48.625 mm (1.82283 to 1.91437 in). About 85 s. |
| fusion_live_persist | ALL PASS | Occurrence path kept, three keep-outs found with findAttributes, revision ids change when a keep-out moves, stale notes after a move and a cut. |
| fusion_live_jobs | ALL PASS, then AFTER STOP: PASS | Second design opened from Run: the job ended "by Fusion's document events while the second design opened", 0 pieces built. Job answer equal to the one-shot route. 222 heartbeats, the latest 0.28 s late. 9 building steps inside the hidden command, 0 outside. Stop removed the first tube (bodies 3 -> 4 -> 3, timeline 8 -> 8). After Script.stop(): 2 of 2 events unregistered with their handlers, hidden command deleted, 0 document hooks left, test design closed. Fusion still answered 35 s later and through the nine scripts that followed. |
| fusion_live_cfd_stl | ALL PASS | |
| fusion_live_merge | ALL PASS | |
| fusion_live_chambers | ALL PASS | 31 checks |
| fusion_live_mounts | ALL PASS | about 30 s |
| fusion_live_printsplit | ALL PASS | 17 checks, about 35 s |
| fusion_live_drone_parts | ALL PASS | 26 checks, about 40 s |
| fusion_live_intakecfd | ALL PASS | 26 checks |
| fusion_live_chargeroute | ALL PASS | about 90 s |
| fusion_live_turbomani | ALL PASS (second run) | about 15 s |

Two faults showed, both in the test scripts and not in the add-in; both were fixed and the script run again live:

1. **fusion_live_release, the tongue-join line.** Its pattern stopped at the first closing bracket, and the passing
   report now gives every length in both units ("46.300 mm (1.82283 in)"), so the line failed although the report named
   both joins. The pattern now reads to "as declared".
2. **The nine converted scripts counted kept records as checks.** fusion_live_turbomani keeps the four runners of its
   "too short" case for the reader; they are meant to be refused, and the check that they are (`ok_short_explained`)
   passed, but each runner's own "ok: false" was printed as a FAIL line. Records now live under keys that start with
   `info_`, and the line writer skips those keys (the same change in all nine, so they stay alike).

Still to do by hand, because no script can: count Ctrl+Z after a build from the panel (one undo per tube is the
claim), a route from the docked panel itself, and the Mac. After Fusion is next restarted, check the add-in list says
4.27.0.
