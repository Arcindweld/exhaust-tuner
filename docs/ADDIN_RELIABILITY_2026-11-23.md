# Fusion add-in reliability round, 2026-11-23 (add-in 4.25.0)

Branch `agent86/addin1`. Scope: `fusion-addin/` only. `web/index.html` was not touched and `palette.html` was not
regenerated; the page changes this round needs are listed at the end for the merge. Everything below was checked
against stand-ins for Fusion's API (offline tests). Nothing was run inside Fusion: three new live scripts are written
for that.

## In plain words

### What could freeze Fusion, and why it should not now

Fusion runs its own screen and every add-in on one thread. Until now, pressing Auto-route (or Recommend charge piping,
Check clearance, the tack jig, the print split) ran the whole job inside the panel's click handler: the route search,
which can take minutes without the Rust core, and then the building of every tube, all while Fusion waited. To keep the
panel's status line moving, the add-in called `adsk.doEvents()` over and over in those loops. Autodesk's own
documentation says long work does not belong in an event handler and that calling doEvents in a long loop is likely to
crash Fusion at some point. That matches what was seen: Fusion stopped responding during scripted runs.

Now each of those jobs is split in two, explicitly:

- **the thinking** (route search, fitting, charge-pipe ranking, jig planning, print-split planning, the mesh distance
  for clearance, the roundness and mesh checks of a print file) runs in a background thread that never calls Fusion;
- **the building** (sketches, pipes, combines, meshing, slicing the solid) runs on Fusion's thread in small pieces:
  one tube, one jig part, one cut or one batch of slices at a time. Between pieces the add-in hands Fusion its thread
  back and asks to be called again through a custom event, the mechanism Autodesk documents for this and the one the
  add-in already used for OpenWAM runs.

`adsk.doEvents()` is gone from the add-in. Stop works per run: it stops the search at its next progress line, or the
build between two tubes, and removes the half-built component (the print split puts what it made in a "Print split
(stopped)" timeline group, as it already did on errors).

One condition: the panel has to call these actions the new way (through `hostCall`, the same route OpenWAM runs take)
to get this. The old direct call still works and gives exactly the same answer, but it still runs everything in one go
(now without doEvents, so its status line only updates at the end). Switching the page over is a small change, listed
in "Notes for the merge".

### What the print-file check looks at, and what makes it refuse

Before the add-in writes any print file (the print split's STLs, and the new Export for printing, STL and/or 3MF), the
piece goes through the release check, the owner's standing rule in order:

1. **One closed shell.** The solid is one piece (one lump), one shell, closed, with no hidden void inside.
2. **Seams.** At every joint where bodies were fused (the print split's tongue joins), and at every circular edge round
   the outside or the bore (where two parts or two faces meet), the solid is cut by 60 exact sections, 0.1 mm
   (0.004 in) apart, 3 mm (0.12 in) each side of the joint, and the same 60 sections are cut through the mesh about to
   be written. Refused if: the number of loops in a section changes (a gap: the 0.2 mm (0.008 in) axial gaps the
   original parts leave show up as sections with nothing in them), a loop's radius steps more than 0.02 mm
   (0.0008 in) or its area more than 0.5 % (a groove or step), the two sides do not meet flush, or there is a face
   under 1 mm2 or an edge under 0.1 mm within 5 mm of a joint (slivers). A step the joint is meant to have (a lap
   tongue's bore) is declared and allowed by its exact size.
3. **Joint fit and keying.** The lap tongues are thick enough to print as solid walls, and no piece overlaps another.
4. **Mesh.** Every triangle edge shared by exactly two triangles, winding the opposite way (watertight and
   consistently oriented), no zero-area triangle, normals outward, one shell.
5. **Round.** Enough facets round the outside for a 0.02 mm chord error (80 round a 2 in tube, 112 round a 4 in; the
   mesher is set for 0.01 mm, which gives 112 and 159), and the existing roundness check passes.
6. **Pictures.** A close-up of every seam is saved beside the file. A picture cannot pass or fail a file: look at them.

If anything in 1 to 5 fails, or could not be checked, **no file is written**, an older file of the same name is
deleted so it cannot be printed by mistake, and the answer carries a plain report: which check, which joint, where, in
mm and inches. When it passes, the same report says what was verified.

### The other three items

- **Keep-outs survive a restart.** Set keep-outs and Mark hot now write a small record on each body inside the design.
  After Fusion restarts, the next action reads them back and says so. Each built tube records its size, bend table and
  Fusion's revision number for the body; the last route request and the last clearance check are kept too. A
  "saved state" call lists them and says what is out of date: a tube changed since it was built, or a keep-out changed
  since a tube was routed past it or since a clearance check. A keep-out that changed is always read again as it is now
  (before, a changed scan could be used from a stale copy until keep-outs were set again).
- **Bend tables say their sign.** Every LRA table and bend file starts with: +R is counter-clockwise viewed from the
  bender front, looking back along the tube as it feeds toward you (right-hand rule); for a left-hand machine change
  every R's sign; and what L, R, A and CLR each mean. Each routed tube now comes with an LRA table (mm with inches),
  YBC files in mm and in inches, and XYZ intersection-point files in mm and in inches.
- **Tack jig gaps by plastic.** The plastic stays 15 mm (0.59 in) from each joint for ASA and PC, 12 mm (0.47 in) for
  PA6-CF, PAHT-CF and PPS-CF, labelled "calculated, confirm with temperature crayons". The page sends a 20 mm gap
  (10 mm each side) by default and no plastic yet, so today the add-in widens it to 30 mm for ASA and says so.

## Design notes

### Jobs (jobs.py, cadtools)

- A job is a generator `job(data, ctx)`. `yield Compute(fn, *args)` runs `fn` in a worker thread and gives back its
  result (or raises its exception where the job yielded). `yield Step(text, k, n)` ends a main-thread chunk with a
  progress line. `return {...}` is the page's answer. The functions handed to `Compute` come only from modules that
  import nothing from Fusion (router, templates, chargeroute, turbomani, jig, printsplit, roundcheck, releasecheck,
  and cadtools' own pure helpers `scene_build`, `scenes_split_build`, `mesh_gap_calc`, `ps_roundness`,
  `mesh_release`); the test checks those modules for `adsk` imports.
- `run_sync(gen)` drives the same generator inline: the old actions are now `act_x(data) = run_sync(_x_job(data))`, so
  both paths give the same answer by construction (and the tests compare them).
- `Runner` (one per add-in, made at import on the main thread) drives jobs from the custom event. `post_main` queues a
  callable and fires `exhaustTunerHostEvent`; `host_event_notify` sends queued panel messages and runs **one** waiting
  chunk per event, firing again if more wait. Before a chunk it ends any running command (`SelectCommand`), as
  Autodesk advises for handlers that change the model. Every chunk is checked to run on the main thread.
- Stop: `hostCancel {id}` sets the job's event. `ctx.log` (the routers' progress callback) raises `Cancelled` in the
  worker; `Cancelled` derives from `BaseException`, so the pure modules' `except Exception` blocks cannot swallow it.
  Between Steps the runner throws `Cancelled` into the generator, whose clean-up deletes the component it made.
- Page protocol: `hostCall {id, action, data}` for an action in `cadtools.JOB_ACTIONS` (route, chargeRoute,
  chargeRouteBuild, clearance, jig, printSplit, exportPrint) starts the job and answers `{started: id}`; progress
  arrives as `hostEvent` (`{event:'step', step}` or `{event:'done', count, of, model}`, which the page's progress bar
  already understands), the end as one `hostDone` (always ok=true; the answer itself has the usual `ok`/`msg`), the
  answer by `hostChunk`. `hostInfo` lists the job actions under `jobs`.
- The first chunk (reading the selection and copying the scan's triangles out of Fusion) runs inside the HTML event,
  so the selection is read the moment the button is pressed. For a 300,000-triangle scan that copy is the one part
  still done in a block; indexing the scan moved to the worker.
- Python's global interpreter lock: a pure-Python search in the worker still competes with any Python on the main
  thread, but Fusion's own UI is not Python, so it should stay responsive. Not measured: the live script measures it
  with a heartbeat event.

### Release check (releasecheck.py, cadtools `_release_job`, `exportPrint`)

- B-rep facts: `BRepBody.isSolid`, `lumps.count`, `shells` (each `isClosed`, `isVoid`).
- Exact slices: `TemporaryBRepManager.planeIntersection(body, plane)`, its wire edges stroked with
  `evaluator.getStrokes(t0, t1, 0.002 mm)`, chained into loops in plain Python. Slice stations are at
  ±(0.05 + 0.1 k) mm, never on the joint plane itself (a plane through a seam face is degenerate).
- Judging a walk: each side's loops are fitted by a quadratic over the stations more than 0.5 mm from the joint, so a
  bend's slowly drifting oblique section and a cone leaving the joint (0.027 mm of radius per 0.1 mm at 15°) are not
  steps; every station must sit on its side's fit, and the two fits must meet at the joint unless a change is declared.
  A joint with nothing at all on one side is a piece's end, not a seam, and is skipped.
- Joints: the print split declares its tongue joins (bore steps from the tube's bore to the outer tongue's) and keeps
  the receiver's machined recess shoulder out of the automatic seam search (it is meant to step). Export for printing
  walks the circular edges the user picked, else every circular edge at the outside or bore radius.
- The mesh walk runs the same judge on the triangles to be written (roundcheck's slicer). Facet counts on each side of
  a seam are reported; a difference is noted ("the new wall is not tessellated like its neighbour"), not refused.
- Mesh check: vertices welded at 0.0001 mm, then edge use counts, directed-edge pairing, zero-area triangles, signed
  volume, connected shells by union-find. Pure Python, in the worker; its time on a 3 million triangle piece was not
  measured.
- 3MF: a minimal writer (zip with `[Content_Types].xml`, `_rels/.rels`, `3D/3dmodel.model`, unit millimetre, Title,
  Application and Description metadata). STL stays binary, millimetres.
- Pictures: `activeViewport.saveAsImageFile(path, 1200, 900)` after pointing the camera at each joint from the side,
  in `ShadedWithVisibleEdgesOnlyVisualStyle` so the seam edges show; camera and style are restored. The API has no
  "flat shaded" visual style that I know of, so this is the nearest; it was not checked in Fusion.

### Persistence (persist.py, cadtools)

- Group `ExhaustTuner`; names `keepout` (on each keep-out body: name, hot, revisionId, when), `route` (on each built
  tube: OD, wall, length, LRA rows, revisionId, the keep-outs' revisionIds at build time), and on the root component
  `routeInputs` (the last route request) and `clearance` (rows and every involved body's revisionId).
- Restore runs before every action (`_ensure_keepouts`) when memory is empty, and whenever the active document changes
  (the other document's keep-outs are forgotten). Attributes whose body is gone (`parent` None) are deleted.
- The mesh cache is keyed by (entity token, revisionId, tolerance), so a modified keep-out is meshed again.
- New action `savedState`: keep-outs with hot marks, the last route request, and the stale list.

### Bend files (bendfiles.py)

- `xyz_points(elems)`: the intersection points of the routed lines and arcs; `lra_from_xyz` the brief's conversion
  back to rows; the test checks the round trip equals `router.lra_schedule` (lengths, angles, radii, and the rotations
  with their sign) on a four-bend 3-D tube, and the brief's worked examples at R = 3 in in both units.
- R is the plane rotation measured on the part (the brief's definition). A machine that counts its own tube rotation
  may need the opposite sign: the header says to run one part on scrap first.
- YBC writes B = 0 on the first bend (a bender needs a number; the header says so).

### Jig (jig.py)

- `jig_gap(material, weld_gap)` and `JIG_MATERIALS` (generic names with aliases). `plan_fab` uses the material's gap
  when none is given; the add-in's own path (`_jig_opts`) also sets `enforce_gap`, so a narrower gap from the page is
  widened. `weld_gap` stays the whole width (half each side), as before. Plastics not covered (PLA, PETG, ...) get
  the ASA/PC figure with a note saying so.

## Verified offline, and what needs a live run

| Item | Offline (tests) | Needs Fusion (live script) |
|---|---|---|
| 1 Jobs | `test_jobs.py`: runner with a fake event queue (order of progress, worker thread, one chunk per Step, error answers, Stop during the search within 0.03 s and between builds with clean-up); cadtools' route (single, header), jig and clearance through `hostCall` equal the synchronous answers; every stand-in API call on the main thread except `fireCustomEvent` (made for workers); Stop by id removes the component; pure modules import no `adsk`; no `doEvents` | `fusion_live_jobs.py` (run twice): job answer equals the synchronous one in real Fusion, heartbeat latency under 2 s while the Python router searches, Stop leaves no component |
| 2 Release check | `test_releasecheck.py`: every failure class built on purpose and refused (0.2 mm gap, 0.1 mm groove, 0.05 mm step, hole, flipped triangle, degenerate, inside out, fin, coarse facets, undeclared bore step, sliver, short edge, void shell, open shell, two lumps, missing check, overlapping pieces); a declared lap step, a 15° cone and a tube end pass; the facet table equals the brief's; cadtools' slicing glue, seam search, pictures (camera restored) and Export for printing (writes STL and 3MF only on a pass, removes an old file on a refusal) against a stand-in | `fusion_live_release.py`: `planeIntersection` returns usable wire edges; a Pipe tube passes and is written; a 0.2 mm gap and a 0.05 mm step joined with Combine are refused; every print-split piece passes; `saveAsImageFile` makes the pictures |
| 3 Persistence | `test_persist.py` with a fake attribute store: write, restore after a "restart", hot marks, changed and deleted bodies, document switch, mesh cache by revision, route record, stale tube, stale clearances, `savedState` | `fusion_live_persist.py`: `findAttributes` finds the records, a fresh module reads them back, a Move changes `revisionId` and is reported, a Combine cut makes the tube's record stale; phase 2 by hand across a real restart |
| 4 Bend files | `test_bendfiles.py` (worked examples mm and in, round trip, sign, headers, unit conversion, files on a route answer) | none needed beyond the route itself |
| 5 Jig gap | `test_jig_gap.py`; existing `test_fabjig.py`, `test_jig.py`, `test_drone_fusion_mock.py` pass | first live jig print with crayons (the owner's check) |

Not covered offline: the print split's own STL loop with the gate (its Fusion feature calls cannot run on the
stand-ins; the helpers are covered, and `fusion_live_release.py` runs the whole split); `MeshBody.revisionId` (not in
the API pages read; a scan without one is never reported stale); whether `revisionId` changes when a body is only
renamed (the live script would show it as a false "changed").

## Notes for the merge (not done here)

1. **Page: call the job actions through hostCall.** In `web/index.html`, where the page calls
   `fusionCall('route', pay)` (around lines 17528, 17574, 30000), `fusionCall(act, pay)` for jig, print split and
   clearance (around 17584), and the charge-pipe calls, use the job path when the add-in offers it:
   ```js
   const fxJob=(a,d,onEv)=>inFusionHost()&&(HOST_INFO.jobs||[]).includes(a)?HOST.call(a,d,onEv):fusionCall(a,d);
   ```
   The promise resolves with the same `{ok, msg, ...}` answer; Stop is `p.cancel()` (or `hostStop(kind)` through
   `hostRun`). With `hostRun(kind, ...)` the existing progress bar shows the lines.
2. **Page: new things to show.** A button for `exportPrint` ({format: 'stl' | '3mf' | 'both'}) beside the print split;
   the `release.report` text (one line per check) under the print split and export results; `lra_header` lines above
   every LRA table; the bend `files` (LRA, YBC, XYZ in mm and in) for routes and charge builds, the same way merge cut
   files are offered; `savedState` when the panel opens (keep-outs read back, stale list); a plastic select in the jig
   options sent as `jig.material` (ASA, PC, PA6-CF, PAHT-CF, PPS-CF), and the page's default gap 20 mm raised to 30.
3. **palette.html** was not regenerated (`python3 web/make_palette.py` after the page changes).
4. **Installer file list (rust/et_host/src/fusion_addin.rs `FILES`)**: it lists the add-in's files one by one and the
   program installs only those. It is missing `chargeroute.py`, `mounts.py` and `turbomani.py` already (cadtools
   imports all three unguarded, so an add-in installed by the program should fail to load since 4.22 unless those
   were copied by hand; read from the code, not seen live), and now also needs `jobs.py`, `releasecheck.py`, `persist.py` and `bendfiles.py`. Outside this round's
   scope; not changed.

## Left, and decisions needed

- **Default plastic for jigs** when the page names none: ASA (15 mm a side, so the page's 20 mm gap becomes 30 mm).
  Choose another default, or have the page send the plastic.
- **Widening the page's gap** silently-with-a-note versus refusing: chosen widening. A locator that must sit closer
  needs a metal pad (the research's rule); the add-in has no option for that yet.
- **Rotation sign meaning**: R is the bend-plane rotation on the part. Confirm against the bend shop or bender in use
  (one scrap part) before relying on the YBC files.
- **Release-check thresholds** (0.02 mm radius, 0.5 % area, 1 mm2 faces, 0.1 mm edges, 5 mm reach, 3 mm walk) are the
  research's proposals, not measured on the owner's printer; they may refuse a file that would print fine. They are
  constants at the top of releasecheck.py.
- **Generic export seams**: without picked seam edges, every circular edge at the outside or bore radius is walked; a
  part with a deliberate step at such an edge (a bead, a flange shoulder) will be refused. Pick the seam edges for
  such parts.
- Not converted to jobs (still one block on the main thread): Helmholtz can, chambers, mounts, the CFD tube read,
  the CFD STL export. The CFD STL is not gated (it is not a print file and its regions are open patches by design);
  its message still says how round it would print.
- The synchronous path's status line no longer updates during the job (no doEvents): until the page uses hostCall,
  progress shows only at the end.
- Test run time: the Python-router tests are slow on this machine (route jobs about 90 s, the turbo manifold test
  about 6 minutes).
