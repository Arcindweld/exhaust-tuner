# The Fusion add-in and the CAD / 3D-scan / 3D-print workflow: research, 2026-11-23

Scope: what Autodesk's own API documentation (current to the November 2026 API release) says the add-in can and
cannot do, why Fusion froze during scripted runs, tube-routing methods from the literature, scan practice, the
release checks a print file should pass, comparable tools, and a ranked list of changes. No code was changed. Sources
were opened in this session; each kept item is tagged **verified** (read in the source), **maker's claim**,
**derived** (arithmetic shown) or **unverified**. The web-search budget for the session ran out part way through
(see the last section), so parts 3 and 4 lean on Autodesk's own help pages and on derivations, and say so.

What the add-in is today (checked in `fusion-addin/`, add-in 4.24.1): `ExhaustTuner.py` + `cadtools.py` (palette,
dispatch, every Fusion action, about 190 functions), `router.py` (pure-Python scan router: hash-grid distance queries,
Theta* lattice search, Levenberg-Marquardt fit, LRA schedule), `native.py` (the same router in a Rust DLL),
`templates.py` (header layouts), `chargeroute.py`, `turbomani.py`, `merge.py`, `mounts.py`, `hangers.py`, `jig.py`
(tack jigs), `printsplit.py` (split long tubes with flush lap joints), `roundcheck.py` (slice an STL and measure
roundness), `tubecfd.py` / `foamrun.py` (intake CFD), `hostrun.py` (OpenWAM in background threads). Tests: 40 files
in `fusion-addin/tests/` (fake-API unit tests plus `fusion_live_*.py` scripts run inside Fusion).

---

## One-page summary for the fabricator (ranked)

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Stop Fusion freezing.** Every panel button runs its whole job inside the HTML event handler on Fusion's main thread (`_PaletteHTML.notify` → `dispatch`), and progress is shown by calling `adsk.doEvents()` in a loop (`_status`). Autodesk says doEvents in a long-running loop "will likely" crash Fusion at some point, and that long work belongs in a worker thread that reports back with a custom event. Run the pure-Python parts (router search and fit, print-split planning, roundness check) in a worker thread; do only the Fusion calls (sketches, pipes, combines, meshing) on the main thread when the worker's custom event arrives. | reliability fix | No more "Not responding"; a Stop button that works mid-route | M |
| 2 | **One release check before any print file is written**: one closed shell per piece (`BRepBody.shells`, `BRepShell.isClosed`, `lumps.count == 1`), a BRep-level slice walk across every fused joint in 0.1 mm (0.004 in) steps using `TemporaryBRepManager.planeIntersection` (exact, before meshing), sliver-face and short-edge search near joints, then the mesh walk and roundness check already in `roundcheck.py`, and a flat-shaded close-up picture of each seam. Refuse to write the file on any failure. | new check | Catches the seam step that cost a long print, before it reaches the slicer | M |
| 3 | **Remember keep-outs, hot bodies and route data in the design** with attributes (`entity.attributes.add(group, name, json)`, `design.findAttributes`). Today keep-outs live in a Python list (`_keepouts`) and are gone after a restart. Store `BRepBody.revisionId` with every measurement and warn when the body has changed since. | reliability fix | No silent re-use of stale keep-outs or numbers | S |
| 4 | **Dual-unit drawings from a template.** The drawing API is new (July–November 2026) and all preview: it can create a drawing from a template file (`DrawingManager.createDrawingInput`, `templateFile`), base and projected views, and linear, angular, diameter and radius dimensions, but it has no dual-unit setting; only the drawing's main unit (mm or in). Alternate units are a drawing setting in Fusion's UI. So: keep one template with alternate units switched on, have the add-in create build sheets from it, and keep the add-in's own text tables (bend schedule, cut list) in both units. Do not ship it to customers while it is preview. | new feature | Build sheets in inches and mm without hand work | M |
| 5 | **Seed every route from analytic arc-straight-arc (CSC) paths** between the two port directions at the stocked bend radius before the lattice search. The shortest path with a fixed turning radius is built from fixed-radius arcs and straights (Dubins), and an analytic 3-D CSC solution was published recently. | new feature | Faster, shorter first routes; fewer "no route" results in tight bays | M |
| 6 | **Engine-motion and heat envelope in the clearance check**: grow every hot tube by its thermal growth between fixed points (304 stainless about 1.7–1.8 mm per m per 100 °C, from the exhaust research) and sweep the engine-mounted keep-outs and tubes through a roll angle the user sets. No published engine-roll number was found; make it a "needs an owner measurement" input (measure with a dial indicator or a marker under a full-throttle brake-torque test). | new check + needs owner measurement | Clearances that hold when hot and under load | M |
| 7 | **State scan clearance uncertainty on every gap**: report "gap 12.0 mm ± u" where u adds the scanner's stated accuracy, the decimation tolerance used (Fusion's Reduce by Tolerance) and the scan's scale check. The router already subtracts a mesh tolerance; make that number visible and sourced. | rule change | The user knows what a "6 mm gap" really means | S |
| 8 | **Use Fusion's own mesh checks** on imported scans: `MeshBody.isClosed`, `isOriented` (API) before routing; hole regions are where clearances cannot be trusted. Flag routes that pass within the clearance of a region the scan filled or never saw. | new check | No route "clear" of a hole in the scan | S–M |
| 9 | **Bend-machine output**: `router.lra_schedule` already makes length-rotation-angle rows; add an XYZ intersection-point file and a YBC/LRA text file in the plain formats Autodesk's Inventor documents (each bend with its radius; header with total centreline length). | new feature | Hand a route to any CNC bender or bend shop | S |
| 10 | **Export pitfalls to guard**: Fusion's STL `maximumEdgeLength` was found by forum users to act as mm, not the documented cm (2022 report); the add-in meshes itself with `TriangleMeshCalculator`, which avoids this, so keep doing so. Prefer 3MF (units in the file, several bodies, metadata) for print files; STL has no units and one object per file. | rule change | No 10x-scaled or over-dense files | S |

Things the add-in already does right and should keep: its own meshing at 0.01 mm (0.0004 in) chord error with
`surfaceTolerance` and `maxNormalDeviation` set after `setQuality` (the API resets them); revolving tapers instead of
lofting; the Rust core with a Python fallback; folding sub-0.5 mm bends before sweeping; `new_component` asking
`designIntent` first; timeline groups for each job.

---

## 1. Fusion API capabilities that matter here

### 1.1 Threading, long work and why Fusion froze

Findings (all **verified**, Autodesk API User Manual "Working in a Separate Thread" and reference pages):
- Most of Fusion, its UI and every add-in share one main thread. While an add-in function runs, nothing else in
  Fusion runs.
- `adsk.doEvents()` hands control back briefly, but Autodesk says it is not appropriate in a long loop and is likely
  to crash Fusion at some point.
- The supported pattern: the add-in starts its own worker thread (the API has no thread functions; use Python's
  `threading`), registers a custom event (`Application.registerCustomEvent(id)`), and the worker calls
  `Application.fireCustomEvent(id, json)`. Firing only queues the event; the handler runs on the main thread when
  Fusion is idle.
- The worker must make no Fusion API calls at all; even `messageBox` from a worker can crash Fusion.
- Before the handler changes the model, end any running command (execute `SelectCommand` if
  `ui.activeCommand != 'SelectCommand'`).
- `ProgressDialog` (`ui.createProgressDialog()`): `show`, `progressValue`, `message` with %p/%v/%m, an optional
  Cancel button (`isCancelButtonShown`) and `wasCancelled`. The page does not say how it interacts with doEvents.
- A long API session slows and grows memory (forum test 2019: 10,000 create/delete cycles fell from about 80 to 2
  per second and memory grew from about 1.46 to 2.7 GB; only a restart recovered it). Autodesk staff in that thread
  advised `TemporaryBRepManager` for bodies and `Sketch.isComputeDeferred = True` while adding sketch geometry.
  Autodesk support (2026 article) says long chains of recomputes and exports depend on a short, error-free timeline.
- Older staff tips (forum, Alumni-tagged): turning off design history or building inside a Base Feature speeds
  creation greatly; switching `designType` to direct removes history and cannot restore it.

What the add-in does (**checked**): `_PaletteHTML.notify` sets `returnData = dispatch(action, data)`, so a route,
jig, print split or CFD read runs to the end inside the event. `_status()` sends text to the panel and calls
`adsk.doEvents()`; it is called 15 times in `cadtools.py`, many inside loops over tubes. The Python router's budget
is 40 s per tube (`time_budget`), so a four-primary header without the Rust core can hold the main thread for minutes
(STATUS: 137 s before the core). `hostrun.py` and `foamrun.py` already use the correct pattern (worker threads plus
`exhaustTunerHostEvent`).

Why the UI froze (**derived** from the above): any job that runs for more than a few seconds inside the HTML event
handler blocks Fusion; the doEvents calls let the window repaint but are exactly what Autodesk warns about.

Proposed change:
1. Split each long action into plan (pure Python, no `adsk` calls: `router.route`, `templates`, `printsplit.plan`,
   `roundcheck.check` on arrays already copied out of Fusion) and build (Fusion calls). The HTML handler copies the
   inputs out of Fusion (mesh arrays, marker points), starts the plan in a worker and returns `{'ok': True,
   'job': id}` at once. The worker posts progress and the finished plan through the existing `_host_post` queue and
   custom event. The build step runs in the custom-event handler on the main thread, in chunks (one tube per event,
   then fire the event again) so the UI breathes between tubes without doEvents.
2. Python's global interpreter lock means a pure-Python worker still competes with Python on the main thread, but
   Fusion's own UI is not Python, so it stays responsive (**derived**; not measured). With the Rust core the worker
   spends most of its time in native code.
3. Wrap each build in a `ProgressDialog` with Cancel, or keep the panel's own Stop and check a flag between tubes.
4. Remove `adsk.doEvents()` from `_status` once the work is chunked.

How to validate: a live script that starts the four-primary header in Python-only mode (DLL hidden) and, while it
runs, orbits the view and opens a menu with UI automation; pass if Fusion never shows "Not responding" and the route
equals the synchronous one to the last digit.

### 1.2 Palette messaging

**Verified** (Palettes user manual): the page calls `adsk.fusionSendData(action, data)`; with the newer Qt browser
(last argument of `palettes.add` = True, which Autodesk recommends because CEF support will be removed) the call
returns a Promise. The add-in sends with `palette.sendInfoToHTML(action, data)`; the page's
`window.fusionJavaScriptHandler.handle` must return a non-empty string (empty counts as an error). Fusion deletes all
palettes when the user switches workspaces, so check `isValid` and recreate. No size limit for messages is documented.

What the add-in does (**checked**): `palettes.add(..., True)` (Qt), the page wraps the reply in `Promise.resolve`,
and a comment notes some Fusion versions drop the return value. Good. Proposed: send large results (route geometry,
roundness reports) as a file path or in pieces rather than one huge JSON string; this is a precaution, since no limit
is documented (**unverified** that one exists).

### 1.3 Sweeps and pipes for tube routing

**Verified**:
- `Features.createPath(curves, isChain)`: the curves must all connect into a single path; they do not have to be
  tangent. With an ObjectCollection, `isChain` is ignored, so every curve must be listed.
- `PipeFeatureInput`: `sectionSize`, `sectionThickness` (setting it sets `isHollow`; default wall 0.1 cm),
  `sectionType` circular / square / triangular, `distanceOne` / `distanceTwo` as fractions 0–1 of the path.
- A forum fix (2023): reading a sweep profile before the path lines are drawn made the API sweep fail; get the
  profile after the path exists.

Robustness rules (**derived**, geometry): a tube swept round an arc self-intersects when the centreline radius is
less than half the OD (the inner wall folds); bends must be tangent to their straights or the sweep has kinks (the
add-in builds lines + tangent arcs, which satisfies this); very short arcs or straights between bends give the
sweep nothing to work with (the add-in already folds bends under 0.5 mm / 0.5° into the straight after a live
failure). No guide rail or twist control is needed for round tube (a circle has no orientation); it matters only for
flat-oval or square sections, where `SweepFeatureInput` orientation options apply (the reference page was not
retrievable; see last section).

### 1.4 Mesh bodies from scans

**Verified** (MeshBody reference): `displayMesh` (always triangles), `mesh` (original data, may include quads and
polygons), `isClosed` (no edge belongs to only one triangle), `isOriented` (each edge has at most two triangles,
consistently oriented), `volume` (0 if not closed), `boundingBox`, `orientedMinimumBoundingBox`,
`calculateCollisionsWithRay`, `faceGroups`, `attributes`.
- Mesh features in the API, all **preview**: `MeshReduceFeatures`, `MeshRepairFeatures` (March 2024),
  `MeshConvertFeature` (July 2025; organic method with resolution by accuracy or face count, `isPreprocessHoles`).
- UI tools documented in Fusion help: Repair (Close Holes, Stitch and Remove, One Touch Fix, Wrap, Rebuild; reports
  "closed", "oriented", "positive volume"), Reduce (by tolerance in design units, by proportion, by face count;
  adaptive or uniform), Create Mesh Section Sketch and Fit Curves To Mesh Section (line, arc, spline, circle, ellipse
  with a max curve deviation).
- `MeasureManager.measureMinimumDistance` accepts B-rep bodies, faces, edges, vertices, occurrences, construction
  geometry and sketch entities; **mesh bodies are not in the accepted list**. Transient (temporary) B-rep bodies were
  not accepted either in 2021 (an Autodesk employee said a fix was planned; not confirmed shipped).
- `Design.createInterferenceInput` takes B-rep bodies and occurrences only.

So for a scan the add-in must compute clearance itself, which it does (`router.Scene`: triangle hash grid, exact
point-triangle distance; Rust core for speed). That is the right design. Performance by triangle count: the router's
README records a real engine-bay scan of about 300,000 triangles; the Rust core routed a four-primary header in 1.0 s
and the scan fit in 0.02 s (STATUS 2026-11-02, **verified in repo**). No Autodesk-published limit by triangle count
was found.

Proposed: before routing, read `isClosed` / `isOriented` on each keep-out mesh and say so; an open scan is normal
(underbody scans are surfaces), but the panel should state that a route side facing an unscanned hole is not checked.

### 1.5 Measure, interference, tolerance

`measureMinimumDistance` returns a result with the distance; its documented accuracy is not stated (**verified**:
not stated). The add-in uses it for tube-to-keep-out checks on B-rep bodies (`cadtools.py` line 687) and its own
distance code for meshes. Keep it so; report distances to 0.1 mm (0.004 in), not more, for B-rep and to the scan's
uncertainty for meshes (part 3).

### 1.6 Custom features and the timeline

**Verified** (Custom Features user manual, still preview): a custom feature groups base features, sketches and
combine features into one timeline node with its own parameters (`addCustomParameter`) and dependencies
(`addDependency`); a compute event re-runs your code when those change, and the compute may only update base-feature
bodies, sketches and its own parameters. Without the add-in loaded, a custom-compute feature recomputes without error
but its geometry no longer follows new parameter values.

Use for this add-in (**derived**): a "routed tube" custom feature (markers as dependencies, OD/wall/CLR as
parameters) would let a route re-solve when a marker moves. But the router can take seconds to minutes, and a compute
event runs on the main thread, so this would bring the freeze back inside every recompute. Not recommended until
item 1.1 is done and the Rust core is always present. The add-in's present way (sketch + Pipe feature driven by user
parameters, grouped in the timeline) is the safer choice.

### 1.7 Attributes for design data

**Verified** (Attributes user manual): named string values on the Design and on B-rep entities (and on mesh bodies,
per the MeshBody page); values are strings (store JSON); `design.findAttributes(group, name)` searches the whole
design, with an `re:` prefix for regular expressions; an attribute can outlive its entity (`parent` returns None),
so always check. No size limit is documented. Behaviour on split or combine is not documented.

`BRepBody.revisionId` changes whenever the body is modified (**verified**, BRepBody reference).

What the add-in does (**checked**): no attributes are used; keep-outs are a module-level list of (token, name, body).

Proposed: on Set keep-outs / Set hot, write `ExhaustTuner/keepout = {"hot": true, "clear_mm": 25.4}` on each body;
on every built tube write `ExhaustTuner/route = {OD, wall, CLR, LRA rows, target length, revisionId at build}`. Read
them back on startup and on Measure; warn "changed since it was built" when `revisionId` differs.

### 1.8 Drawing automation and dual dimensions

**Verified**:
- `DrawingManager.createDrawingInput` / `createDrawing` (July 2026, preview): from scratch or from a template file,
  ISO or ASME, units mm or inches, sheet size, automatic content, automation preferences. Drawing creation is
  synchronous.
- `Views.createBaseViewInput` (October 2026, preview): uses the drawing's active model reference only; choosing a
  reference "will be supported in a future release".
- `DrawingDimensions` (preview): `addLinearDimension`, `addAngularDimension`, `addDiameterDimension`,
  `addRadialDimension`, `addJoggedRadiusDimension`, `addArcLengthDimension`; `Sheet.autoDimension` (September 2026,
  preview). No property for dual or alternate units is listed; `DocumentSettings.units` sets mm or inches.
- In the Fusion Drawing UI, the Dimension dialog has an Alternate Units section (unit, format, precision, zeros) that
  overrides document settings; an Autodesk staff member said dual units were added in September 2021 under document
  settings. A user reported it did not apply to hole and tap callouts.

Proposed: one shop drawing template with alternate units on; the add-in fills the template through
`templateFile`, places a base view and dimensions, and adds the bend schedule and cut list as its own dual-unit text.
Everything above is preview, so keep it behind an "experimental" switch and re-test on each Fusion update.

### 1.9 Export options and round parts

**Verified**:
- `TriangleMeshCalculator.setQuality` sets the surface tolerance from the bounding-box diameter: tolerance =
  diameter / 2^LOD with LOD 8 / 11 / 13 / 15 for low / normal / high / very high. `surfaceTolerance` (cm),
  `maxNormalDeviation` (radians between adjacent vertex normals), `maxSideLength` (cm), `maxAspectRatio`.
- `STLExportOptions` and `C3MFExportOptions`: `meshRefinement` (setting it resets the others), `surfaceDeviation`
  (cm), `normalDeviation` (radians), `maximumEdgeLength` (cm), `aspectRatio`, `isOneFilePerBody`; STL also
  `isBinaryFormat` and `unitType`.
- Forum (2022, Mentor-level users): `maximumEdgeLength` set in cm gave a far denser STL than the UI; entering the mm
  value matched. Treat the documented unit as suspect and check triangle counts.
- 3MF Core Specification 1.4.0 (2025): `unit` on the model (micron, millimeter, centimeter, inch, foot, meter;
  default millimeter); every triangle edge shared with exactly one other triangle, consistent orientation, normals
  outward, at least 4 triangles; several objects as build items; named metadata (Title, Designer, CreationDate...).
- STL records no units or colour (fileformat.com, secondary); the Library of Congress format page says an STL file
  defines only a single object.

Derived (from the formula above): Fusion's 'high' preset on a 100 mm (3.94 in) tube 300 mm (11.8 in) long:
diagonal = √(100² + 100² + 300²) = 331.7 mm, tolerance = 331.7 / 8192 = 0.040 mm, facets = π / acos(1 − 0.040/50)
≈ 78. This matches the add-in's own note ("about 80 facets").

Facets needed, n ≥ π / acos(1 − s / r) (**derived**):

| OD | chord error 0.01 mm (0.0004 in) | 0.02 mm (0.0008 in) | 0.05 mm (0.002 in) |
|---|---|---|---|
| 1 in (25.4 mm) | 80 facets (4.5° each) | 56 | 36 |
| 2 in (50.8 mm) | 112 (3.2°) | 80 | 51 |
| 3 in (76.2 mm) | 138 (2.6°) | 97 | 62 |
| 4 in (101.6 mm) | 159 (2.3°) | 112 | 71 |
| 6 in (152.4 mm) | 194 (1.9°) | 138 | 87 |

The angle per facet is also the `maxNormalDeviation` to set, 2π/n (the add-in does this). DXF export of a sketch or
flat pattern goes through the same export manager (`geometry` may be a sketch or flat pattern for DXF; **verified**
in the 3MF page's `geometry` description), and November 2026 added DWG flat-pattern export.

### 1.10 Sheet metal and flat patterns for brackets

**Verified**: `BRepBody.convertToSheetMetal`, `isSheetMetal`, `getBendFaces`; `FlatPattern` (folded body, flat body,
bend lines, extent lines); November 2026 added `ExportManager.createDWGFlatPatternExportOptions` and fixes for
sheet-metal instability (JoinByBend edges, three-bend corners). The add-in's brackets (`mounts.py`) and hangers are
built as plates and extrudes. Proposed: for a bent bracket, build it as sheet metal so the flat pattern and its DXF
(for the laser or plasma table) come from Fusion with the right bend allowance. Effort M; risk: sheet-metal API fixes
are recent, so test on the current build.

### 1.11 Newer capabilities (last two years) worth knowing

From the November 2026 "What's New" page and the reference pages above (**verified**): the drawing API (views,
typed dimensions, centre marks and lines, weld symbols, surface texture symbols, tables); assembly constraint sets
(replacing the old preview assembly constraints); browser body / sketch / construction groups; T-spline editing
(`TSplineManager`); `GeneralPreferences.defaultDesignType` (Part vs Assembly designs) and
`automaticRecoveryBackupInterval` (5–120 min); mesh reduce / repair (2024) and mesh convert (2025) features;
`Occurrence.findBRepUsingRay` fixes; retirement of `ConstructionPointInput.setByDistanceOnPath` (use `setByPath`).
Only the November 2026 page could be read; earlier "What's New" pages were not retrieved, so this list is not
complete for 2025.

### 1.12 API pitfalls that explain crashes and hangs

| Pitfall | Source | Add-in today |
|---|---|---|
| Long work inside an event handler blocks Fusion | Autodesk "Working in a Separate Thread" | yes, every action (fix 1.1) |
| doEvents in a long loop likely crashes Fusion | same | `_status` calls it |
| Any Fusion API call from a worker thread (even messageBox) can crash | same | hostrun threads post through a queue; keep it so |
| A failed `addNewComponent` leaves an error that the next `TemporaryBRepManager.get()` re-raises | repo STATUS (live, Part Design) | handled |
| Each API property read returns a new wrapper, so `a is b` is always False | repo STATUS (live run 2026-11-16) | fixed in the live script; grep for ` is ` on API objects elsewhere |
| Measuring a transient B-rep fails | forum 2021, Autodesk employee | add the body first or measure in Python |
| STL `maximumEdgeLength` unit acts as mm | forum 2022 | not used (own mesher) |
| Slow-down and memory growth in long sessions | forum 2019, Autodesk support 2026 | keep timelines short; use TemporaryBRepManager; suggest a restart after big batch jobs |
| Fusion deletes palettes on workspace switch | Palettes manual | check `isValid` before `sendInfoToHTML` (done in `_HostEvent`) |
| Scripts run through an external connector must define `run(context)` or their changes roll back | repo STATUS | noted |

---

## 2. Tube-specific CAD methods

### 2.1 Bends as arcs with tangent straights; LRA and XYZ

**Verified** definitions: LRA = L the distance between bends, R the plane rotation between bends, A the bend angle
(Winton, The Fabricator, 2008); YBC is the same with Y, B, C labels; Autodesk's Inventor glossary defines XYZ files
as bend points (intersection points) with X, Y, Z and a bend radius each, and YBC/LRA as straight length, rotation
and bend angle with a radius, both with an optional header giving total centreline length. A commercial Fusion add-in
(Tube Bending Data Exchanger, USD 9.99) exports and imports XYZ and LRA/YBC and warns that its LRA may differ from a
given machine's because of trigonometric conventions (maker's claim).

Conversion maths (**derived**, standard geometry). For intersection points P0 … Pn and radius R at each inner point:
- unit directions d_i = (P_{i+1} − P_i) / |P_{i+1} − P_i|;
- bend angle A_i = acos(d_{i−1} · d_i);
- tangent length T_i = R · tan(A_i / 2); arc length = R · A_i (radians);
- straight before bend i: L_i = |P_i − P_{i−1}| − T_{i−1} − T_i (must be ≥ the bender's clamp or grip length);
- bend-plane normal n_i = d_{i−1} × d_i / |…|; rotation R_i = signed angle from n_{i−1} to n_i about d_{i−1};
- developed (cut) length = Σ L_i + Σ R · A_i, before springback and elongation allowances.
Example: R = 3 in (76.2 mm): a 90° bend uses T = 3.00 in (76.2 mm) of each leg and 4.71 in (119.7 mm) of arc; a 45°
bend uses 1.24 in (31.6 mm) and 2.36 in (59.8 mm).
The add-in's `router.lra_schedule` already produces straight / rotation / angle / CLR rows. Proposed: add XYZ and
YBC text export in the plain format above, with the sign convention for rotation stated in the file header, and the
total centreline length.

### 2.2 Routing through a scan with stocked bend radii only

**Verified** literature:
- Survey of automatic pipe routing (Blokland, van der Mei, Pruyn, Berkhout; survey PDF): graph methods (grids,
  visibility graphs, escape graphs, Dijkstra, A*), metaheuristics (GA, PSO, ant colony, simulated annealing) and
  exact methods; bend count is often a cost term; many methods restrict bends to 90° or a discrete catalogue; the
  problem is NP-hard; the authors' main recommendation is more user interaction and tighter CAD integration. Bend
  radius as a constraint is not discussed in the parts read.
- Theta* (Daniel, Nash, Koenig, Felner, JAIR 39, 2010): an A* variant that lets paths leave the grid edges ("any
  angle"); shorter than A* with post-smoothing, similar run time, not guaranteed shortest. The add-in's router uses
  Theta* and then fits fixed-radius arcs (`router.theta_star`, `chain_geometry`, `levenberg_marquardt`).
- Dubins-type paths: with a fixed turning radius the shortest paths are made of minimum-radius arcs and straights;
  Baez, Navkar and Becker give an analytic method for all 3-D arc-straight-arc (CSC) candidates (up to seven for one
  start/end pair); the CCC and helical cases are open (arXiv 2405.08710).
- Neumaier et al. (J. Comput. Des. Eng. 11(5), 2024): grid shortest path, then "trace reduction" removing points
  until the wanted bend count, then simulated annealing; bend angles 5–160° allowed, 20–120° preferred; clearance by
  offset surfaces and a cuboid grid with exact mesh-mesh checks only at the end; best results saved up to 10.4 % of
  length and 16.9 % of bends against the manual design, at about 8 h a design.
- Free-form NURBS routing with reinforcement learning (Wang et al., aero-engines, arXiv 2504.03669) gave paths 9–19 %
  shorter than constant-curvature routing, but does not handle manufacturability; not applicable to stock bends.

Proposed (new feature): before Theta*, try the CSC candidates between the start marker (point + direction) and end
marker at each stocked CLR, plus CSCSC with one intermediate waypoint from the Theta* path; keep any that clear the
scan; hand the best to the existing fit as a seed. This is cheap (closed form) and gives the fewest-bend answer when
the bay is open. The add-in's whole-route shape fallback (bow, bump, S) from 4.24.0 is the same idea for length
targets.

### 2.3 Clearance with thermal growth and engine motion

- Thermal growth (**verified** in docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md, from mill data): about 1.72–1.84 mm per
  metre per 100 °C for 304, 1.10–1.24 for 409; a 1 m (39.4 in) 304 primary from 20 to 538 °C grows about 9.5 mm
  (0.37 in).
- Engine roll and rock under torque: **not found with numbers**. Two powertrain-mount sources opened (Alkhatib,
  UW-Milwaukee dissertation 2013; Lv, Xu, Zhang, SAE 2016-01-0439) describe displacement limits and snubber gaps
  only symbolically in the parts that could be read.
Proposed: (a) per tube, sum growth between fixed points and move each sample point along the tube by that much
before the clearance check (a conservative envelope); (b) a user input "engine roll at full torque, degrees" about
the crankshaft axis (or a measured displacement at the header flange), applied to engine-mounted keep-outs and the
engine end of every tube; (c) report clearance cold, hot and hot-plus-roll. The value has to come from the owner:
measure the movement at the header flange with a dial indicator or a zip-tie slider during a brake-torque test.

### 2.4 Hanger placement

The tool already has a Hangers tab and `hangers.py`; docs/research/hangers_brackets.md and the exhaust-design note
found no published hanger spacing rule with numbers. Proposed algorithm (**derived**): place hangers so the
unsupported span keeps static sag below a limit (beam deflection of the tube under its own weight plus muffler
weights), put one within a short distance of each heavy part, and none on a run that must slide for thermal growth
except a sliding or rubber isolator; check each candidate point for a chassis attachment within reach in the scan.
Needs an owner rule (span limit) before it becomes a check.

### 2.5 Collision-check speed

The router already uses a hash grid of triangles with exact point-triangle distances and a precomputed clearance
field (`router.Field`), and the Rust core gives 50–140x speed-ups on the test scenes (repo). numpy inside Fusion's
Python could not be confirmed from an Autodesk source (forum pages refused; see last section); the repo's choice of
pure Python plus a native DLL avoids the question. Further speed-ups (**derived**): a coarse signed distance field
(voxels of a few mm) for the search, exact triangle checks only on the final route (the same split Neumaier et al.
use), and a bounding-volume hierarchy over the scan's triangles in the Rust core if scans grow past about a million
triangles.

---

## 3. 3D-scan practice for underbody and engine-bay work

Sources here are thin: the search budget ran out before scanner-accuracy standards (VDI/VDE 2634-3) or makers'
accuracy pages could be found; direct fetches of those were refused. What was verified:
- Autodesk ReCap's registration report (**verified**): "overlap" (share of common features), "balance" (common
  features in every direction; above 20 % means scans cannot slide along a flat area; scans should share corners,
  three planes meeting), and "points within 6 mm (1/4 in)" that should exceed 90 % (a building-scale figure). The
  same idea applies to joining several hand-held scans of an underbody: include geometry in all three directions in
  each overlap, or the join can slide along a flat floor pan.
- Fusion's Reduce by Tolerance takes a maximum deviation from the original in design units (**verified**).
- Fusion's Repair reports closed / oriented / positive volume and can close holes, wrap or rebuild; Wrap and Rebuild
  destroy inner structure (**verified**).

Proposed practice and tool rules (**derived**, each needs an owner measurement before it is a hard rule):
1. Scale check: scan a known artefact in the same session (a gauge block, a 1-2-3 block or a length of bar with
   measured length); compare its length in the mesh to the caliper value; store the ratio and its error on the scan
   (attribute) and refuse to route on a scan without one.
2. Decimation: reduce by tolerance, never by proportion, and keep the tolerance at or under a quarter of the smallest
   clearance the job needs (for a 1/4 in, 6.35 mm, gap, 1.5 mm or less). The router subtracts the tolerance from
   every gap (`router.Scene.add_mesh(..., tol)`); show it.
3. Holes and filled regions: never trust a clearance measured to a filled hole or to Wrap/Rebuild output; mark those
   triangles (compare to the raw scan) and flag any route closer than the clearance to them.
4. Units: STL carries no units; when a scan arrives as STL, check the bounding box against a tape measurement of
   one known dimension before use (a mm file read as inches is 25.4x too big). Prefer formats with units (3MF, or
   OBJ with a stated unit in the job notes).
5. Clearance statement: u = √(scanner accuracy² + scale error² + decimation tolerance²) for a single scan, plus the
   registration residual where scans were joined; report "gap g ± u (95 % if each term is a 2-sigma figure)" in mm
   and inches. The numbers for the owner's own scanner class have to come from the maker's sheet and the owner's
   artefact test.

---

## 4. Print-preparation rules to enforce before exporting

### 4.1 What the add-in checks today (**checked**)
- `roundcheck.py`: slices at 25 stations (or square to a bent tube's centreline), best-fit circle per loop,
  deviation ≤ 0.05 mm (0.002 in), chord error ≤ 0.02 mm (0.0008 in), exit code 2 on an open mesh.
- Meshing at 0.01 mm chord error, with a triangle cap fallback to 0.02 mm.
- `printsplit.py`: joints only in straights, clear of bends and raised/recessed features, wall tongues ≥ 0.8 mm
  (0.031 in) (warn under 1.2 mm), 20 mm lap, 0.15 mm (0.006 in) epoxy gap per side, 45° chamfer so no supports.
- Tack jigs: 0.25 mm (0.010 in) radial clearance on cradles (`jig.DEFAULTS['clearance'] = 0.025` cm).
- No closed-shell or one-shell check before writing the STL, no fine slice walk across fused joints, no seam render.

### 4.2 Release check (new check, ranked item 2)
Using API objects verified above:
1. Solid and single: `body.isSolid`, `body.lumps.count == 1`, `body.shells.count == 1`, every
   `shell.isClosed and not shell.isVoid` (a void shell means a hidden pocket).
2. Exact joint walk before meshing: for each fused joint (print-split laps, merged tube ends, jig blocks), cut the
   body with planes every 0.1 mm (0.004 in) for ±3 mm (±0.12 in) of the joint with
   `TemporaryBRepManager.planeIntersection(body, plane)` and compare each section's loops: count, area and the
   best-fit circle; fail on a loop count change, an area step over 0.5 %, or a radius step over 0.02 mm. (The
   original Fusion parts leave about 0.2 mm axial gaps at joints, which this would see as missing sections.)
3. Slivers: any face of area under 1 mm² or edge shorter than 0.1 mm within 5 mm of a joint is listed with its
   position (`BRepFace.area`, `BRepEdge.length`).
4. Mesh: after meshing, every edge in exactly two triangles with opposite direction (the 3MF rule), then the
   existing roundness check, with stations every 0.1 mm across each joint.
5. Picture: a flat-shaded close-up of each joint (`app.activeViewport.saveAsImageFile` after setting the camera and a
   flat visual style), saved beside the STL and linked in the result. (`saveAsImageFile` is a long-standing API
   method; its page was not re-opened in this session.)
6. Refuse to write the file if 1–4 fail; say which joint, where, in mm and inches.

Offline Python mesh libraries (trimesh, manifold3d and similar) were not verified this session (pages not
reachable), and the add-in runs in Fusion's Python without numpy, so do the edge-manifold check in the add-in's own
code (a dictionary of edges; a few lines) and in the Rust core for big meshes.

### 4.3 Orientation and finish by part type (from the earlier intake research and derived)
- Round tubes and split tube pieces: axis vertical (smallest diameter error; roundness error is largest at the seam,
  Knoop and Schoeppner 2017 via docs/RESEARCH_INTAKE_2026-11-23.md); seam aligned on one line along a non-sealing
  side. The print split already stands every piece on an end.
- Bellmouths: axis vertical, mouth up, so the lip is built from layers that follow the curve; the steep part of the
  flare overhangs least that way (**derived**).
- Tube cradles (tack jigs): print with the cradle opening up so the cradle surface is built from walls, not bridged
  (**derived**); the cradle sees clamp load across layers, so the across-layer strength (31–84 % of in-layer,
  makers' sheets in the intake research) sets the wall.
- Fusion's own automatic orientation (Manufacture, additive) ranks orientations by support volume and area, bounding
  box, height and centre-of-gravity height (**verified**); it does not consider seam placement or roundness.

### 4.4 Fit tolerances, keys and dovetails
Makers' design guides with slip-fit and dovetail numbers could not be opened this session. The add-in's 0.15 mm
per side epoxy gap and 0.25 mm cradle clearance are shop choices. Proposed: a "fit coupon" generator (a ring and plug
at −0.1 to +0.4 mm in 0.05 mm steps, and a key and slot set) printed once per material and printer setting, with the
owner's chosen fit stored as a setting; until then label these values "shop setting, not a published figure".

### 4.5 3MF versus STL
Use 3MF for print files: units in the file, several bodies as separate objects in one file, metadata (job, material,
roundness verdict). Keep STL for the slicers and services that need it (**verified** facts in 1.9).

---

## 5. Comparable tools (public pages)

- **Inventor Tube and Pipe** (Autodesk help, **verified**): routes are centrelines whose style fixes the standard,
  diameter, minimum and maximum segment lengths and minimum bend radius; an edit is accepted only if the route still
  meets the style; auto-route regions re-solve when the geometry they reference moves, sketched segments do not;
  bending-machine output in XYZ and YBC/LRA files that are not associative (must be regenerated after edits). Worth
  copying: one "style" object per tube (OD, wall, CLR list, minimum straight) that every check reads, and a clear
  "stale" mark on exported bend data.
- **Tube Bending Data Exchanger** (Fusion add-in, maker's listing): XYZ and LRA/YBC export and XYZ import, unit
  conversion, several text formats and xlsx; requires straight-bend-straight alternation, constant diameter, no 180°
  bends. Worth copying: import of an XYZ table to rebuild a tube someone else bent.
- SOLIDWORKS Routing and other tools: covered (and partly not retrievable) in
  docs/RESEARCH_TOOLS_AND_USABILITY_2026-11-23.md; not repeated.

---

## 6. Ranked recommendations with API objects, risk and effort

| Rank | Recommendation | API objects / methods | Risk | Effort |
|---|---|---|---|---|
| 1 | Worker-thread planning + chunked main-thread building; drop doEvents from `_status` | `threading`, `Application.registerCustomEvent` / `fireCustomEvent`, `CustomEventHandler`, `ui.activeCommand`, `ProgressDialog` | Medium: every action's glue changes; fake-API tests must model the event queue | M |
| 2 | Print release check (shells, exact joint walk, slivers, mesh manifold, seam pictures) | `BRepBody.lumps/shells`, `BRepShell.isClosed/isVoid`, `TemporaryBRepManager.planeIntersection`, `BRepFace.area`, `BRepEdge.length`, `TriangleMeshCalculator`, `Viewport.saveAsImageFile` | Low: read-only checks; may refuse files that print fine, so log thresholds | M |
| 3 | Persist keep-outs and route data; stale-measurement warning | `Attributes.add`, `Design.findAttributes`, `BRepBody.revisionId`, `MeshBody.attributes` | Low | S |
| 4 | Scan pre-checks and uncertainty on every gap | `MeshBody.isClosed/isOriented`, attributes for scale ratio | Low | S |
| 5 | CSC seeds at stocked CLRs before Theta* | none (router code) | Low: seeds only; fit and clearance unchanged | M |
| 6 | Hot and engine-roll clearance envelope | none (router code) + user input | Medium: needs the owner's measured roll | M |
| 7 | XYZ / YBC bend files | none (text from `lra_schedule`) | Low; state sign conventions | S |
| 8 | 3MF print files with units and metadata | own writer (zip + XML) or `C3MFExportOptions` | Low | S |
| 9 | Dual-unit build-sheet drawings from a template | `DrawingManager.createDrawingInput(templateFile)`, `Views.createBaseViewInput`, `DrawingDimensions.add*` (all preview) | High: preview API may change; keep experimental | M |
| 10 | Sheet-metal brackets with flat-pattern DXF/DWG | `convertToSheetMetal`, `FlatPattern`, `createDWGFlatPatternExportOptions` | Medium: recent fixes | M |
| 11 | Fit-coupon generator and stored fit settings | existing jig/print code | Low | S |
| 12 | Routed-tube custom feature | `CustomFeatureDefinition`, `customFeatureCompute` (preview) | High: freezes on recompute; only after 1 and with the core always present | L |

How to validate the top three: (1) the live freeze test in 1.1; (2) feed the release check a fused tube with a
deliberate 0.2 mm axial gap and a 0.05 mm step and require both to fail, and the current print-split pieces to pass;
(3) set keep-outs, restart Fusion, and require Check clearance to work without setting them again, and a moved body to
be reported as changed.

---

## Sources (opened in this session)

Autodesk Fusion API documentation and help (help.autodesk.com):
1. Working in a Separate Thread (API user manual). https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-F9FD4A6D-C59F-4176-9003-CE04F7558CCC
2. Application.fireCustomEvent; Application.registerCustomEvent; Custom Event Sample; Custom Event for Command Dialog. https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-5B407DBD-53E2-4ED7-BD7C-7DC95F2F2DFE , ?guid=GUID-29BB6E92-6553-4AF8-B00E-63B8956B44B3 , ?guid=GUID-85edd118-c2a4-11e6-b401-3417ebc87622 , ?guid=GUID-B38361DE-1B38-432D-BAE6-ABC3B0E7AB35
3. TriangleMeshCalculator; setQuality; surfaceTolerance; maxNormalDeviation. https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-ea9d98b8-329a-4b14-8fe3-e6d98458e72c (and linked members)
4. What's New in the Fusion API (November 2026). https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/WhatsNew.htm
5. DrawingDimensions; BaseViewInput; Sheet.autoDimension; CreateDrawingInput; DrawingManager (preview, 2026). https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/drawing_DrawingDimensions.htm , drawing_BaseViewInput.htm , drawing_Sheet_autoDimension.htm , drawing_CreateDrawingInput.htm , drawing_DrawingManager.htm
6. Dimension reference (Drawing workspace). https://help.autodesk.com/cloudhelp/ENU/Fusion-Drawing/files/DWG-REF-DIMENSION-DLG.htm
7. MeshBody; MeshConvertFeature; MeshReduceFeatures; MeshRepairFeatures. https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/fusion_MeshBody.htm , fusion_MeshConvertFeature.htm ; https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-B73E3056-A9C2-4AA1-A881-FA9A702C2AA3 , ?guid=GUID-7AF86CCE-1A10-4F1D-BD17-C1D2E51F350B
8. MeasureManager.measureMinimumDistance; Design.createInterferenceInput. https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/MeasureManager_measureMinimumDistance.htm , Design_createInterferenceInput.htm
9. Palette Introduction (user manual). https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/Palettes_UM.htm
10. ProgressDialog. https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/core_ProgressDialog.htm
11. PipeFeatureInput; Features.createPath. https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/fusion_PipeFeatureInput.htm , fusion_Features_createPath.htm
12. Custom Features (user manual). https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/CustomFeatures_UM.htm
13. Fusion Attributes (user manual). https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/Attributes_UM.htm
14. STLExportOptions; C3MFExportOptions. https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/fusion_STLExportOptions.htm , fusion_C3MFExportOptions.htm
15. BRepShell; BRepBody (revisionId, lumps, shells, convertToSheetMetal). https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-73520d81-55f1-4bb1-b0b2-babd0154376b , ?guid=GUID-9910880d-2299-4947-917a-39b5f030eef4
16. Repair a mesh body; Mesh overview; Mesh preparation; Reduce faces on a mesh body; Create a mesh section sketch; Fit Curves To Mesh Section. https://help.autodesk.com/view/NINVFUS/ENU/?guid=MESH-REPAIR , MESH-OVERVIEW , MESH-PREPARE-TOOLS , MESH-REDUCE , MESH-CREATE-MESH-SECTION-SKETCH , SKT-FIT-CURVE-TO-MESH-SECTION
17. Automatic orientation for additive manufacturing; Create an Automatic Orientation study; Additive FFF API sample. https://help.autodesk.com/view/NINVFUS/ENU/?guid=MFG-AM-AUTOMATIC-ORIENTATION , MFG-AM-HOW-TO-AUTO-ORIENT
18. Using the MFGDM API with the Fusion desktop API. https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-772C682D-475C-41D5-AEE2-6BC25F1333ED
19. Autodesk support: stability and slow-downs in long API sessions (2026). https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/What-stability-issues-gradual-slowdowns-or-memory-consumption-might-be-encountered-during-long-API-sessions-involving-numerous-successive-recalculations-and-exports-from-Autodesk-Fusion.html
20. Inventor 2026: About Tube Bending Output; Tube and Pipe Glossary; About Tube and Pipe Routes. https://help.autodesk.com/cloudhelp/2026/ENU/Inventor-Help/files/GUID-9845B870-C66D-4566-B56D-E045C355BEFF.htm , https://help.autodesk.com/view/INVNTOR/2027/ENU/?guid=GUID-BF5A33C3-D5AF-4AFA-A19B-25F1644DBCBA , ?guid=GUID-EA263280-30B9-484D-9723-FE625B596226
21. ReCap: Manual Registration; Registration Quality Report; Product Tiers. https://help.autodesk.com/view/RECAP/ENU/?guid=scan_register_manual , scan_register_quality , recap_product_tiers

Autodesk forums (staff or senior community answers):
22. "In drawings, how to display different dimensions in either SAE or metric" (Autodesk staff reply on dual units). https://forums.autodesk.com/t5/fusion-360-design-validate/in-drawings-how-to-display-different-dimensions-in-either-sae-or/td-p/12018883
23. "Can't use MeasureManager.getMinimumDistance on temporary brep objects?" (2021, Autodesk employee). https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/can-t-use-measuremanager-getminimumdistance-on-temporary-brep/td-p/10337335
24. "Improving C++ add in performance". https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/improving-c-add-in-performance-creation-of-bodies-sketches-etc/m-p/6290059
25. "Script performance degradation / Release Memory" (2019). https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/script-performance-degradation-release-memory/m-p/8946073
26. "Creating A Sweep Feature without a Guide Line" (2023). https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/creating-a-sweep-feature-without-a-guide-line-f360-api-error/m-p/12200366
27. "Exporting to STL Discrepancy" (2022). https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/exporting-to-stl-discrepancy-different-stl-file-size-when/m-p/10919291

Formats and standards:
28. 3MF Consortium, 3MF Core Specification v1.4.0, 2025. https://raw.githubusercontent.com/3MFConsortium/spec_core/refs/heads/master/3MF%20Core%20Specification.md
29. Library of Congress, 3D Manufacturing Format (3MF) and STL format descriptions. https://loc.gov/preservation/digital/formats/fdd/fdd000557.shtml , https://loc.gov/preservation/digital/formats/fdd/fdd000504.shtml
30. fileformat.com, STL (secondary). https://docs.fileformat.com/3d/stl/

Routing and bending:
31. M. Blokland, R. D. van der Mei, J. F. J. Pruyn, J. Berkhout, Literature Survey on Automatic Pipe Routing. https://www.math.vu.nl/~mei/articles/2023/survey.pdf
32. K. Daniel, A. Nash, S. Koenig, A. Felner, Theta*: Any-Angle Path Planning on Grids, JAIR 39, 2010. https://www.jair.org/index.php/jair/article/view/10676
33. V. M. Baez, N. Navkar, A. T. Becker, An Analytic Solution to the 3D CSC Dubins Path Problem. https://arxiv.org/html/2405.08710v1
34. M. Neumaier, S. Kranemann, B. Kazmeier, S. Rudolph, Automated pipe design in 3D using a multi-objective toolchain, J. Comput. Des. Eng. 11(5), 2024. https://academic.oup.com/jcde/article/11/5/77/7723712
35. Wang C. et al., A self-learning framework for adaptive free-form pipe routing in aeroengines. https://arxiv.org/pdf/2504.03669
36. G. Winton, From the CAD station to the production floor, The Fabricator, 2008. https://www.thefabricator.com/thefabricator/article/tubepipefabrication/from-the-cad-station-to-the-production-floor
37. Advanced Tubular Technologies, Bender to XYZ (product page). https://advancedtubular.helpjuice.com/en_US/bender-to-xyz
38. Autodesk App Store, Tube Bending Data Exchanger (listing). https://marketplace.autodesk.com/apps/687bbeaf-63aa-4444-ad29-d3da94b04784

Powertrain motion (no numbers found):
39. F. Alkhatib, Techniques for Engine Mount Modeling and Optimization, UW-Milwaukee dissertation, 2013. https://core.ac.uk/download/217183856.pdf
40. T. Lv, P. Xu, Y. Zhang, Powertrain Motion Control Analysis under Quasi-Static Extreme Loads, SAE 2016-01-0439 (abstract). https://saemobilus-test.cld.sae.org/papers/powertrain-motion-control-analysis-quasi-static-extreme-loads-2016-01-0439

In this repository: fusion-addin/README.txt, cadtools.py, router.py, roundcheck.py, printsplit.py, jig.py,
docs/STATUS.md (live-run notes 2026-11-02 to 2026-11-16), docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md (thermal
growth), docs/RESEARCH_INTAKE_2026-11-23.md (printed-tube roundness, materials).

---

## What could not be found or verified

- **Search budget**: the session's web-search limit was reached during part 2; later items rely on Autodesk's help
  search and pages already found. A follow-up session could close the gaps below.
- **Engine roll / rock numbers** under torque (degrees or mm at the flange): not found; two sources opened gave no
  figures in the readable parts. *Pass 2: still not found (two mount patents opened, no displacement).*
- ~~**Handheld structured-light scanner accuracy by class** and the VDI/VDE 2634-3 test definitions~~ (closed in pass
  2 for objects ≤ 0.4 m; a measured test over 1–2 m is still missing).
- ~~**Makers' FDM fit tolerances**~~ (pass 2: slip/snug/press ranges found; FDM dovetail and pin dimensions still
  open).
- ~~**Offline Python mesh-validation libraries and licences**~~ (closed in pass 2; PyMeshLab/Open3D check lists not
  read).
- ~~**numpy in Fusion's Python**~~ (pass 2: Autodesk's help says only standard modules ship and others must be
  vendored; whether a compiled numpy loads in the current Fusion build is still untested — no runs allowed).
- **SweepFeatureInput reference** (orientation, twist, guide rail options): not on the fetch allowlist.
- **Earlier API "What's New" pages** (2024–mid 2026): only the November 2026 page was read.
- **Whether transient-B-rep measuring shipped** (planned in 2021) and whether `measureMinimumDistance` returns a
  documented accuracy: not confirmed.
- **Viewport.saveAsImageFile** and visual-style control for the seam pictures: not re-opened this session.
- No measurement was made of the GIL effect on Fusion's UI with a pure-Python worker (machine rules: no runs).

---

## Follow-up 2026-11-23 pass 2

Closes part of §3, §4.2, §4.4 and §2.3 gaps. Tags as above. Data: `validation/parts-data/scanner_accuracy.csv`,
`mesh_libraries.csv`, `tolerances.csv` (FDM fits), `printed_material_heat.csv`. No code changed.

### Summary (pass 2, ranked)

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Scan uncertainty by scanner class, from published tests.** Default u per class: high-end handheld structured light with targets 0.05 + 0.15 to 0.1 + 0.3 mm per metre (maker's claims that held in an independent test), so 0.35–0.70 mm (0.014–0.028 in) over a 2 m (79 in) underbody (derived); low-cost handheld: flat-plate deviations SD 0.3–1.0 mm, maxima 1.4–3.9 mm, and a systematic undersize the testers read as scale error. Use u ≥ 2 mm (0.08 in) for a low-cost unit until the owner's artefact test gives a smaller figure. | rule change | Clearances that mean what they say | S |
| 2 | **Make the scale check compulsory and length-based.** VDI/VDE 2634-3's sphere-spacing error is exactly the "known length in the scan minus calibrated length" test proposed in §3; the low-cost result shows scale error is the dominant term. Use a bar or two-sphere artefact at least half the scan's length if possible, store measured/true ratio on the scan. | new check | Catches the error that dominates long scans | S |
| 3 | **Do the release check in the add-in's own code; keep third-party mesh libraries for an offline checker.** Autodesk: Fusion's Python has only the standard library; extra modules must be copied into the add-in folder and imported relatively. trimesh is pure Python but needs numpy (compiled); manifold3d, PyMeshLab and Open3D are compiled wheels tied to one Python version; Fusion has changed its Python version before and broken add-ins. PyMeshLab is GPL-3. | rule change | No add-in that breaks on a Fusion update | S |
| 4 | **Clearance after decimation = measured gap − decimation tolerance − u.** Fusion's Reduce by Tolerance bounds the deviation, so a reduced mesh can be closer than the true surface by up to that tolerance (derived). Show the three terms. | new check | Honest gap figure | S |
| 5 | **Engine motion stays an owner input.** No numeric engine roll or flange displacement under torque was found from mount makers, patents or open papers in this pass either. | needs owner measurement | — | — |

### P2.1 Scanner accuracy by class (VDI/VDE 2634-3, verified)

* Definitions (Kalinowski, Hindmarch, Luhmann 2022): probing error form PF = range of radial deviations from a fitted
  sphere (noise); probing error size PS = fitted minus calibrated sphere diameter; sphere-spacing error SD = measured
  minus calibrated centre distance (scale/length). Volumetric accuracy is quoted as a base plus a per-metre term.
* Three high-end handheld structured-light units (named in the paper): stated 0.05 + 0.15 mm/m, 0.1 + 0.3 mm/m,
  0.05 + 0.3 mm/m. On a 124 mm dumbbell, SD mean 0.02–0.03 mm for two units (within spec), 0.30 mm for the third
  (outside its 0.087 mm spec). PF 0.2–0.36 mm for the best unit, 0.4–0.95 mm for others, worst on metal.
* Low-cost versus high-end (Kersten, Marsmann, Przybilla 2026): on a 300 × 300 mm granite plate, deviation SD 0.29–0.96
  mm and maxima 1.4–3.9 mm for three low-cost handheld units against 0.08 mm SD (0.25 mm max) for a high-end unit
  and 0.03 mm for an arm; on a 100 mm stepped cube averages −0.41 to +0.09 mm, with consistent negative values the
  authors attribute to scale error. Objects ≤ 0.4 m: **no published test over 1–2 m was found**, so the 2 m figures
  are derived from the per-metre specification only.
* What this means for the tool (derived): for a scan of a whole underbody the per-metre term dominates; targets
  (markers) are what the high-end specifications assume. Proposed u per gap: √(u_class² + u_scale² + d²) with
  u_scale from the owner's artefact and d the decimation tolerance; print "gap g ± u (inch and mm)".

### P2.2 Alignment and scale verification (practice)

No scanner maker's page with numbers was readable (one maker's page had no figures). The pass-1 ReCap overlap and
balance rules stand. The VDI SD test is the published basis for the scale check (item 2).

### P2.3 Mesh-validation libraries and Fusion's Python (verified)

| Library | Licence | Wheel | numpy | Stated checks |
|---|---|---|---|---|
| trimesh 5.2.2 (2026-11-22) | MIT | py3-none-any | required | watertight, convex, winding/normal/hole repair, ray queries, cross sections and slicing, nearest point, signed distance; booleans through manifold3d or Blender |
| manifold3d 3.5.5 (2026-11-13) | Apache-2.0 | compiled, CPython 3.9–3.15, Windows/macOS/Linux | not stated | guaranteed manifold output; error status on non-manifold input; `Merge` repairs slightly non-manifold meshes |
| PyMeshLab 2025.7.post1 | GPL-3.0 | compiled, CPython 3.10–3.14 | not stated | filter list in separate docs (not read) |
| Open3D 0.20.0 (2026-09-16) | MIT | compiled, CPython 3.10–3.14, Windows wheel 77.5 MB | yes | not on the PyPI page (docs not read) |

Autodesk's "Python Specific Issues" page: Fusion's Python includes only the core modules; put a local copy of any
other module in the add-in's folder or a subfolder and import it relatively, rather than installing it or editing
`sys.path`. An Autodesk support article records an earlier Fusion Python upgrade (to 3.7.3) that stopped App Store
add-ins until they were rebuilt. The same page restates that Python runs on Fusion's main thread (pass-1 §1.1).
Conclusion (derived): a compiled wheel shipped inside the add-in would need rebuilding on each Fusion Python change;
the repo's pure-Python plus native-DLL approach avoids that. Use trimesh or manifold3d in a separate offline check
script on exported files (outside Fusion), not inside the add-in.

### P2.4 Decimation and clearance (derived)

Reduce by Tolerance (pass 1, verified) caps the deviation from the original at d. A reduced surface can therefore
sit up to d closer to the route than the real one, so the safe statement is gap_true ≥ gap_measured − d − u. With
d = 0.5 mm (0.02 in) on a high-end scan (u ≈ 0.7 mm over 2 m), a measured 6.35 mm (1/4 in) gap is at least about
5.0 mm (0.20 in) (worked here: 6.35 − 0.5 − √(0.7² + 0.2²) ≈ 5.1). With a low-cost class at u = 2 mm it is about
3.8 mm (0.15 in).

### P2.5 Engine movement under torque

Searched mount makers, SAE/academic powertrain-mount work and two Ford/OEM mount patents (US6588534, US7575088): the
patents give geometry (isolator angles 20–27°, spacing 220–240 mm, compression-to-shear ratio > 4:1) but no
displacement; the academic sources are on ResearchGate (refused). **Still not found.** Keep the owner measurement.

### P2.6 Print fits (cross-reference)

Fit numbers with sources are in docs/RESEARCH_FABRICATION_2026-11-23.md "Follow-up pass 2" item 7 and
`tolerances.csv`: sliding 0.3–0.5 mm, snug 0.1–0.2 mm, press 0 to −0.05 mm (printer maker), FDM about 0.5 mm
(Formlabs), measured vertical-hole error 0.20 mm before compensation. The add-in's 0.15 mm per side epoxy gap
(0.3 mm on diameter) and 0.25 mm cradle clearance fall inside those ranges; label them "shop setting within the
published 0.1–0.5 mm range". The fit-coupon proposal (§4.4) stands.

### Sources opened in pass 2

1. P. Kalinowski, J. Hindmarch, T. Luhmann, Accuracy investigations of hand-held scanning systems using different dumbbell artefacts, ISPRS Archives XLIII-B2-2022. https://isprs-archives.copernicus.org/articles/XLIII-B2-2022/401/2022/isprs-archives-XLIII-B2-2022-401-2022.pdf
2. T. P. Kersten, M. Marsmann, H.-J. Przybilla, Geometrical accuracy investigations of handheld 3D scanners: low-cost vs high-end, ISPRS Archives XLIX-B1-2026. https://isprs-archives.copernicus.org/articles/XLIX-B1-2026/263/2026/isprs-archives-XLIX-B1-2026-263-2026.pdf
3. A scanner maker's page on scanning large objects (no figures). https://www.shining3d.com/?p=2567
4. PyPI: trimesh. https://pypi.org/project/trimesh/ ; trimesh README. https://raw.githubusercontent.com/mikedh/trimesh/6c158cce226500fc64b12acd265af0cf01d1c212/README.md
5. PyPI: manifold3d. https://pypi.org/project/manifold3d/
6. PyPI: pymeshlab. https://pypi.org/project/pymeshlab/
7. PyPI: open3d. https://pypi.org/project/open3d/
8. Autodesk, Fusion API User Manual: Python Specific Issues. https://help.autodesk.com/view/NINVFUS/ENU/?guid=GUID-743C88FB-CA3F-44B0-B0B9-FCC378D0D782
9. Autodesk support, Scripts and Add-Ins do not run after the September update of Fusion. https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/Scripts-and-Add-Ins-do-not-run-after-the-September-update-of-Fusion-360.html
10. Ford, Transverse engine mounting arrangement, US6588534B1. https://patents.google.com/patent/US6588534B1/en
11. Powertrain mounting system, US7575088. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7575088
(Fit sources: see the fabrication brief's pass-2 list, items 21–25.)

Not retrieved: Autodesk forum threads on installing numpy (two more refused), VDI 2634 contents PDF (redirect),
ResearchGate powertrain-mount papers.
