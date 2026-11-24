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
- ~~**SweepFeatureInput reference** (orientation, twist, guide rail options)~~ (closed in pass 3, §P3.6).
- **Earlier API "What's New" pages** (2024–mid 2026): still not retrieved; *pass 3 dated the relevant changes from member "Introduced/Retired in" notes and the release notes instead (api_changes.csv).*
- ~~**Whether transient-B-rep measuring shipped**~~ (pass 3: the current reference accepts only Plane and Point3D as
  temporary geometry, so no); a documented accuracy for `measureMinimumDistance`: still none.
- ~~**Viewport.saveAsImageFile** and visual-style control~~ (closed in pass 3, §P3.8; no flat-shaded style exists).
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

---

## Follow-up 2026-11-23 pass 3

Fusion add-in reliability and tube geometry, aimed at making the first live run of add-in 4.25.0 work. Read against
`fusion-addin/` as it stands (jobs.py, cadtools.py, persist.py, releasecheck.py, ExhaustTuner.py, the three new live
scripts) and Autodesk's API manual and reference as served by Autodesk's help search in November 2026. Report only: no
code, page or test was changed. Data: `validation/fusion-addin/api_changes.csv` (+ README). Tags as before
(**verified** = read in the source this pass; **derived** = reasoning shown; **unverified** = not confirmed).

### Summary (pass 3, ranked)

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **The Windows program installs an add-in that cannot load.** `rust/et_host/src/fusion_addin.rs` `FILES` lists 15 entries (13 .py files, the manifest and README); `cadtools.py` imports seven more without a guard (`chargeroute`, `mounts`, `turbomani`, `jobs`, `releasecheck`, `persist`, `bendfiles`). Install by hand (copy the whole folder) for the first live run; add the seven names to `FILES` before shipping. | reliability fix | First run starts at all | S |
| 2 | **Undo will be one step per API call for every job build.** Autodesk: only changes made inside a command's execute handler are one undo; outside a command "every API call that causes a change" is its own undo item. Job chunks run in a custom-event handler, outside any command, so one routed header leaves dozens to hundreds of undo items. Wrap each build chunk (one tube) in a hidden command whose execute handler does the work. | reliability fix | One Ctrl+Z per tube, not 200 | M |
| 3 | **Part and Assembly designs (January 2026).** In a Part design the add-in builds into the root, and `_drop_component` then does nothing, so Stop or a failure leaves bodies, sketches and features behind; in an Assembly design Autodesk says creating features fails. New documents follow the user's default design type, so the live scripts can also hit this (`fusion_live_persist.py` calls `addNewComponent`, which fails in a Part design; `fusion_live_jobs.py`'s Stop check counts occurrences, which is always 0 in a Part design, so it can pass falsely). Refuse Assembly designs with a plain message; in Part designs delete what the job made by timeline position; make the live scripts set `design.designIntent = HybridDesignIntentType` after `documents.add`. | reliability fix | Clean Stop and honest tests | S |
| 4 | **Nothing stops a job when the document closes or changes.** Fusion has `documentClosing`, `documentDeactivating` and `documentActivated` events; the add-in uses none. A job keeps references to the old design and its next chunk builds there or fails. Cancel running jobs on those events and check before every chunk that the job's design is still the active, valid one. | reliability fix | No tubes built into the wrong file | S |
| 5 | **Keep-outs read back from attributes may lose their place in the assembly** (**derived**, to check live). Selections give occurrence proxies; attributes live on the native body, and `findAttributes` hands back `attribute.parent`. For a scan inside a moved sub-component the restored body has no `assemblyContext`, so its mesh (and Fusion's measure) is in the component's own frame. Store the occurrence path or the proxy's entity token with the record and rebuild the proxy on restore. The live persist script puts every keep-out in the root, so it cannot show this. | reliability fix | Clearances in the right place after a restart | S–M |
| 6 | **Stop with a job running.** `cadtools.stop` sets the job's cancel flag and unregisters the custom event in the same breath, so the job's clean-up chunk can never run and its half-built component stays. Cancel, drain the queue in place (run the generators' clean-up directly), then unregister. Also guard against a second job starting while one runs (`_LAST_TUBES` and the selection are shared). | reliability fix | Clean add-in stop | S |
| 7 | **Live scripts need small fixes to be run by a non-programmer**: they hard-code the Windows AddIns path (`os.environ['APPDATA']`, a KeyError on a Mac and the wrong copy for a linked add-in); Fusion needs each script in a folder of the same name; and `fusion_live_jobs.py` ends with `adsk.terminate()`, after which a "second run" most likely starts a fresh test (**derived**): read `%TEMP%\et_live_jobs.txt` instead. | reliability fix | Tests that report the truth | S |
| 8 | **Round-to-oval lofts need a centreline and edge-based ends.** A two-section loft has no control of twist between a circle and an obround, and tangent or smooth end conditions only work when the section is a B-rep edge (a sketch profile gets Free or Direction). Add the merge axis as `centerLineOrRails.addCenterLine`, and use the neighbouring tube's end edge as the section with `setTangentEndCondition` where it must blend. | rule change | Smoother, predictable merge collectors and boom tubes | M |
| 9 | **Pipe features in sub-components**: `PipeFeatureInput.creationOccurrence` must be set when the path is in another component and the pipe is not in the root (reference). The add-in passes occurrence proxies as the path but never sets it. | reliability fix | Tubes land where the path is | S |
| 10 | **Python inside Fusion is 3.14 since January 2026**; .py add-ins are unaffected; a compiled numpy would have to be the cp314 wheel for each OS and re-bundled at every Fusion Python change (3.9→3.11 Sept 2023, →3.12 Sept 2024, →3.14 Jan 2026). Keep the pure-Python + ctypes core design. | rule change | No breakage on Fusion updates | — |
| 11 | Engine roll under torque at the flange: **still not found** (two more searches; papers on ResearchGate refused). Stays an owner measurement; the durability pass is on it. | needs owner measurement | — | — |

### P3.1 Threading and custom events (all **verified**, Autodesk API manual and reference)

- `Application.registerCustomEvent(eventId)` returns the event, or null "typically" because the id is not unique.
  The add-in unregisters first, then registers: right. Firing an event another add-in or a stale copy registered is
  possible by design (two add-ins may talk this way), so the id must stay unique (it is: `exhaustTunerHostEvent`).
- `Application.fireCustomEvent(eventId, additionalInfo='')`: meant to be called from a worker thread. It does not call
  the handler; it puts the event on the main thread's queue to run "when Fusion is idle"; the boolean result only says
  it was queued. `additionalInfo` is a string. No size limit and no coalescing rule are documented (**unverified**
  either way); the add-in passes '' and keeps its payloads in its own locked queue, and each handler call drains the
  whole message queue, so extra or merged events do no harm (**derived**, jobs.py and `host_event_notify`).
- A worker must make no Fusion API calls at all ("even calling the messageBox method can sometimes result in Fusion
  crashing"); before a handler changes the model, end the active command by executing `SelectCommand` (the add-in does
  this before every chunk, so any command the user starts between two tubes is ended; **derived** consequence).
- Autodesk's own add-in sample stops its worker and calls `customEvent.remove(handler)` then
  `unregisterCustomEvent` in `stop()`. The add-in unregisters but does not stop the job or remove the handler first
  (risk table).
- Forum, Autodesk staff (Kris Kaplan): a worker thread touching the UI crashed Fusion; the cure is a custom event.
  The same author traced an intermittent palette failure on Mac to the API's "last error" value not being per-thread,
  so a main-thread error could surface in a worker's API call; the only reliable avoidance was to never call the API
  from two threads at once. The add-in's workers call only `fireCustomEvent` (documented for workers); keep it so.
- No documented behaviour was found for a custom event that arrives after its document closed. Fusion's
  `documentClosing` ("at the VERY start of a document being closed"), `documentDeactivating` and `documentActivated`
  events exist for exactly this; `DocumentEventArgs.document` can be null around open/close.
- Startup: an Autodesk-forum expert (B. Ekins, Mentor) advises that `run()` should only add buttons and connect events,
  doing work later (e.g. after `startupCompleted`). The add-in's `run()` does only that (the native core and the Runner
  are made at import; they touch no Fusion objects). Good.

### P3.2 Palette messaging (**verified**, "Using Palettes and Browser Command Inputs"; `Palette.sendInfoToHTML`; `HTMLEventArgs`)

- `palettes.add(id, name, html, isVisible, showCloseButton, isResizable, width, height, useNewWebBrowser)`: the last
  argument selects the Qt browser; CEF support will be removed and then Qt is forced, so Autodesk "highly recommends"
  True. The add-in passes True.
- With Qt, `adsk.fusionSendData` returns a Promise, and `sendInfoToHTML` is asynchronous: it returns an empty string at
  once and the page's reply arrives later as an `incomingFromHTML` event whose action is `'response'`. The add-in
  ignores the return value and filters `'response'` events: right. An empty reply from the page is treated as a
  failure, so the page's handler must always return a non-empty string.
- `HTMLEventArgs.returnData` (string) carries the add-in's answer to a `fusionSendData` call. No message size limit is
  documented (still **unverified**). Results are returned as one JSON string; keep large geometry out of them.
- Palettes are deleted when the user switches workspace (`isValid` False afterwards; `workspacePreActivate` is the
  hook). The add-in checks `isValid` before sending and recreates the palette; it appends a new HTML handler to the
  handler list each time, which keeps old handlers alive (a small leak, **derived**).
- Nothing in the documentation says what happens to `sendInfoToHTML` sent before the page has loaded (**unverified**);
  the page should send a "ready" action first and the add-in hold progress messages until then.

### P3.3 Commands, transactions and undo (**verified**, "Fusion Commands" user manual)

- Everything done in a command's `execute` handler is one transaction and one undo, labelled with the command's name.
  Outside a command, every API call that changes Fusion is a separate undo entry (the manual's example: three sketch
  lines from a script are three undos).
- `executePreview`: Fusion aborts the previous preview transaction before the next preview and before `execute`;
  setting `CommandEventArgs.isValidResult = True` in the preview makes the preview the final result.
- `adsk.doEvents()` lets Fusion process its queue; the threading page says it is not appropriate in a long loop and
  will likely crash Fusion at some point. `adsk.autoTerminate(False)` keeps a Python script alive after `run()`;
  `adsk.terminate()` ends it (C++ page; same utilities in Python).
- Consequence for jobs (**derived**): chunks run from the custom-event handler are outside any command, so each sketch
  line, arc, pipe, parameter and attribute write is its own undo item. Pattern to fix it: one hidden button command
  definition; the chunk handler calls `cmdDef.execute()` and the command's `execute` handler builds one tube; that
  gives one named undo per tube. `execute()` starts the command later, not inline, so the runner must advance only when
  the command's `execute` (or `destroy`) handler has run. Not tested.
- A forum thread (no staff reply) reports fillet features breaking when `executePreview` was driven from a custom event;
  no reason to drive previews from events here.

### P3.4 Handler lifetime and stop() (**verified**)

- Python: keep a reference to every handler object for as long as it must fire (every event page's Python snippet
  keeps a global `handlers` list). The add-in does (`_handlers`, `handlers`).
- `stop()` must delete what `run()` made: command definitions, controls, palettes, custom events (the samples do this).
  The add-in deletes both command definitions and controls, the palette, and unregisters the event. Gaps in the risk
  table: running jobs are not drained, handlers are not removed before unregistering, worker threads are daemon threads
  that keep running inside Fusion's Python after stop (**derived**).

### P3.5 API changes in the last three years

All rows, with sources, are in `validation/fusion-addin/api_changes.csv`. Autodesk's per-release API What's New pages
before November 2026 are not indexed by the help search and were not retrieved, so dates come from each member's
"Introduced/Retired in version" note and the product release notes. The ones that matter:

| Release | Change | Affects us | Action |
|---|---|---|---|
| Sept 2023 | Python 3.9→3.11 (.pyc from 3.9 fail) | no (.py shipped) | none |
| Oct 2023 | `PipeFeatures` / `PipeFeatureInput` | yes | keep the size check; set `creationOccurrence` |
| Sept 2024 | Python 3.11→3.12 (`distutils` gone) | no (not imported) | none |
| Sept 2024 | `Application.applicationFolders` | yes | use it in live scripts instead of `APPDATA` |
| Jan 2025 | `createDXFSketchExportOptions` (preview) | maybe | flange DXF, experimental only |
| July 2025 | `Sketch.saveAsDXF` retired | no | do not use |
| Jan 2026 | Python 3.12→3.14 | no | re-test ctypes core and threads |
| Jan 2026 | Design intent (Part/Assembly/Hybrid) | **yes** | ranked item 3 |
| July 2026 | drawing templates, Mesh Compare, TypeScript beta | maybe | build sheets later |
| Sept 2026 | `ConstructionPlaneInput.setByPath`; `setByDistanceOnPath` retired | yes | already guarded |
| Nov 2026 | point `setByDistanceOnPath` retired; preview assembly constraints removed; drawing API mostly released; DWG flat pattern | no / maybe | none now |

### P3.6 Tube geometry done right

**SweepFeatureInput (verified, reference)**: `path`, `profile`, `guideRail` (Path; null for a single-path sweep),
`guideSurfaces`, `orientation` (`PerpendicularOrientationType` default, or `ParallelOrientationType`; ignored with a
guide rail or surface), `profileScaling` (only with a guide rail), `twistAngle` and `taperAngle` (ignored with a guide
rail or surface), `extent` (with a guide rail), `distanceOne/Two` (0–1 along the path), `isSolid`,
`creationOccurrence`, `targetBaseFeature` (set it AND call `startEdit`/`finishEdit`). For round tube the defaults are
right (a circle has no orientation, **derived**); flat-oval tube should be swept perpendicular with zero twist, or with
a guide rail at the oval's major axis if the path is 3-D (**derived**, untested).

**PipeFeatureInput (verified)**: `sectionSize` (its meaning, radius or diameter, is not stated; the add-in's live
check is justified), `sectionThickness` (sets `isHollow`; default wall 0.1 cm = 1 mm (0.039 in)), `sectionType`
circular/square/triangular, `distanceOne/Two`, `creationOccurrence`, `targetBaseFeature`. Introduced October 2023.

**LoftFeatureInput (verified)**: `loftSections.add(entity)` (profile, face, path, sketch or construction point),
`centerLineOrRails.addCenterLine(entity)` (one; sections held normal to it, "behavior like a sweep path", need not touch
the sections) or `addRail` (any number; must intersect every section and run to or past the end sections; must be
tangent continuous), `isClosed`, `isTangentEdgesMerged` (Jan 2022), `start/endLoftEdgeAlignment`. Section end
conditions: Free (default), Direction (sketch profiles), Tangent and Smooth (only when the section is a B-rep edge; G1
and G2 to the adjacent face), point Sharp / point Tangent (domes). The UI help adds: closed sections with matching
corners are mapped predictably; a circle against an obround has no corners to match, so twist is the loft's choice.
Failure messages and cures (Autodesk support articles, **verified**): "The rails do not intersect all profiles" (a
gap between rail and profile; use a centreline if one rail), "The loft could not be created. Try changing the inputs,
swapping profiles for rails or a centerline, or adjusting the continuity conditions" (thin or face-based sections:
loft sketch profiles instead).

What the add-in does (**checked**): boom tubes and flat-oval transitions loft two sketch sections at a time with no
centreline, then join and shell; round-to-round pieces are revolved (the right call for true roundness, pass-1 rule).
Merge collectors are revolved cones (`_revolve_cone`). Proposed: centreline on every loft; where a loft meets a tube,
use the tube's end edge as the section and a Tangent end condition; check `isClosed` false and section count 2.

**Bend centre-lines (derived from documented API and geometry)**: a real bent tube is straights plus constant-radius
arcs tangent to them. The add-in computes each arc (centre, radius, angle) itself, draws it with
`sketchArcs.addByThreePoints` through start, mid and end, then checks the drawn radius and centre to 1e-3 cm
(0.01 mm, 0.0004 in) and the chain length; on failure it falls back to a wire body from `Arc3D`/`Line3D`
(`TemporaryBRepManager.createWireFromCurves`). That is the robust way. Fitted splines (`sketchFittedSplines`) give a
tube with no constant radius and no bend table; sketch fillets in a 3-D sketch were not verified. `Features.createPath`
needs connected, not tangent, curves (pass 1); the support article "The given path is not tangent continuous around
tight corners" shows that a sweep that self-intersects needs tangent arcs to its straights.

**Self-intersection limit (derived)**: the inside of a bend has radius CLR − OD/2; at CLR ≤ OD/2 the inner wall
folds and the sweep fails ("The end of the sweep could not be created", "The sweep could not create a valid body";
support articles: profile too big for the corner). Mandrel bends sold at 1×D CLR leave an inner radius of 0.5×OD:
for 2 in (50.8 mm) tube at 2 in CLR, 1 in (25.4 mm). Add a pre-check CLR > OD/2 + wall with a plain message.

**Temporary B-rep for fast checks (verified, TemporaryBRepManager reference)**: boxes, cylinders/cones, elliptical
cylinders, spheres, tori, wires from curves, ruled surfaces, planar faces from wires, `booleanOperation(target, tool,
type)` (target must be temporary and is modified), `planeIntersection`, `copy`, `transform`, `imprintOverlapBodies`,
`exportToFile`/`createFromFile`. There is **no sweep or pipe** in it, and `measureMinimumDistance` accepts only Plane and
Point3D as temporary geometry. A fast candidate-tube interference test could be built from cylinders (straights) and
tori trimmed by a boolean with a wedge (bends), intersected with a temporary copy of a B-rep keep-out (**derived**,
untested); for scans the router's own distance stays the right tool.

**Measure and interference (verified)**: `measureMinimumDistance(geometryOne, geometryTwo)` takes Occurrence, BRepBody,
BRepFace, BRepEdge, BRepVertex, construction geometry and sketch entities, and returns distance and the two points in
cm; no accuracy is stated; still no mesh bodies and no temporary bodies (so the 2021 "fix planned" did not show up in
the reference). `createInterferenceInput` takes B-rep bodies and occurrences (pass 1).

### P3.7 Python environment, installation, files

- Bundled Python: 3.11 from September 2023 (staff post), 3.12 from September 2024 (Ekins reply on `distutils`), 3.14
  from January 2026 (Autodesk developer blog, 2026-01-08: ".pyc" built for 3.12 fail on 3.14; .py source is
  recompiled). Earlier 3.7→3.9 broke store add-ins (pass 2). **Verified.**
- Extra packages: Autodesk recommends a local copy in the add-in folder imported relatively, not installing or editing
  `sys.path` (pass 2). numpy 2.5.5 (2026-11-15) ships cp314 wheels for win_amd64 (12.7 MB), win_arm64, macOS arm64 and
  x86_64, and needs Python ≥ 3.12 (PyPI, **verified**). Bundling it is possible but ties the add-in to one Python minor
  version per OS and must be redone at the next Fusion Python change (**derived**). The add-in's ctypes core is a plain
  C ABI library, not a CPython extension, so it is not tied to the Python version (**derived** from native.py).
  ExhaustTuner.py adds its own folder to `sys.path` only when the relative import fails; with generic module names
  (`router`, `jobs`, `templates`, `native`) that fallback could pick up another add-in's file (**derived**).
- Subprocess: `hostrun.py`/`foamrun.py` start external solvers with `subprocess.Popen` from worker threads and report
  through the custom event. No Autodesk page restricts subprocess use (none found).
- Where Fusion looks for add-ins (**verified**, "Creating a Script or Add-In"): `%APPDATA%\Autodesk\Autodesk Fusion
  360\API\AddIns` (Mac `~/Library/Application Support/Autodesk/Autodesk Fusion 360/API/AddIns`); App Store apps in
  `%APPDATA%\Autodesk\ApplicationPlugins` as `.bundle` folders with `PackageContents.xml`; installers not from the store
  use `%APPDATA%\Autodesk\FusionAddins` (Mac `~/Library/Application Support/Autodesk/FusionAddins`), plain folders; a
  user-set default folder; and "linked" add-ins anywhere. A support article spells the folder "Autodesk Fusion"
  (without 360); the API manual says "Autodesk Fusion 360" (**unverified** which is current on a fresh install; use
  `applicationFolders.userDataPath` to find it).
- Manifest (**verified**): `autodeskProduct` ("Fusion"; older samples "Fusion360"), `type` (addin/script), `id`
  (a GUID unique to the add-in; replace it when copying an add-in), `author`, `description` (by language code),
  `version` (any string), `runOnStartup`, `supportedOS` ("windows", "mac" or "windows|mac"), `editEnabled`,
  `iconFilename`. The add-in's manifest has all of these but `iconFilename`. The folder, .py and .manifest must share one
  name ("The script and manifest do not have the same name as the folder" otherwise). Updates: replace the files and
  restart Fusion (support article); the add-in's private-copy trick for the locked DLL handles that.
- Writing files: the add-in writes to `~/Documents/Exhaust Tuner/...` and its own folder (`native/` DLL copies). No
  Autodesk rule on write locations was found; an App Store `.bundle` location may not be writable by design
  (**unverified**). Keep writes in Documents or `tempfile`.

### P3.8 Export and file output, and what a release check can read back

- `ExportManager` (**verified**) has `createSTLExportOptions`, `createC3MFExportOptions`, `createSTEPExportOptions`,
  `createSTEPExportOptionsForFlatPattern`, `createDXFFlatPatternExportOptions` (Nov 2022), `createDWGFlatPatternExportOptions`
  (Nov 2026), `createDXFSketchExportOptions` (Jan 2025, preview; `units`, construction/points/projected switches),
  plus IGES, SAT, SMT, OBJ, USD and Fusion archive. `ExportOptions.geometry` may be an Occurrence or the root
  Component; only STL, OBJ and 3MF also take a single BRepBody; DXF takes a sketch or flat pattern. So a STEP of one
  tube needs that tube in its own component (or `TemporaryBRepManager.exportToFile`, whose formats are not listed).
  STL/3MF refinement options are in pass 1 §1.9. Licence note (support article): DXF through File > Export needs a
  commercial licence; sketch DXF works on all licences.
- Read-back for a closed solid (verified pass 1, unchanged): `BRepBody.isSolid`, `lumps.count`, `shells` with
  `isClosed`/`isVoid`; `MeshBody.isClosed`/`isOriented` for mesh bodies; a `TriangleMesh` from the calculator has no
  closed flag, so the add-in's own edge check (releasecheck.py) is the only manifold test before writing. `BRepBody`
  volume and physical properties were not re-read this pass.
- Seam pictures (**verified**): `Viewport.saveAsImageFile` re-renders at the requested size;
  `saveAsImageFileWithOptions` exists; `camera` returns a copy that must be assigned back (the add-in does, with
  `isSmoothTransition = False`); `VisualStyles` has no flat-shaded style (Shaded, ShadedWithHiddenEdges,
  ShadedWithVisibleEdgesOnly, three wireframes), so the add-in's choice is the nearest. Other bodies (the scan) can sit
  between camera and seam; hide everything but the piece while taking the pictures (**derived**).
- Drawing automation: see pass 1 §1.8; November 2026 moved much of the drawing API out of preview (CSV).

### P3.9 Engine movement at the flange

No numeric roll angle or flange displacement was found in two more searches (SAE abstracts and patents give geometry
only; ResearchGate papers refused). Pass-1 proposal stands: a user input "roll at full torque, degrees" about the
crank axis, or a measured flange displacement, applied to engine-mounted keep-outs and tube ends.

### (a) First-live-run checklist (in order)

Do these on Windows, in a throw-away design, with nothing else unsaved. Each step says what a pass looks like, the most
likely failure, and the cure. "Text Commands" is Fusion's log window (File > View > Show Text Commands).

1. **Install by hand, not with the program.** Copy every file of `fusion-addin/` (all 20 .py files, the manifest,
   README, `palette.html` made by `python3 web/make_palette.py`, and `et_core.dll`) into
   `%APPDATA%\Autodesk\Autodesk Fusion 360\API\AddIns\ExhaustTuner`. Pass: the folder holds `jobs.py`,
   `releasecheck.py`, `persist.py`, `bendfiles.py`, `chargeroute.py`, `mounts.py`, `turbomani.py`. Likely failure:
   a missing module ("Exhaust Tuner failed to start ... No module named ..."). Cure: copy that file; do not use the
   program's installer until its file list is fixed.
2. **Set new designs to Hybrid.** Preferences > General > Default design type = Hybrid (and check the active design's
   Document Settings shows Hybrid). Pass: Create Component is available in the Solid tab. Failure if skipped: the
   persist test fails on "addNewComponent"; the jobs test's Stop check passes without proving anything.
3. **Start the add-in.** Utilities > Add-Ins, select Exhaust Tuner, Run. Pass: Solid > Create shows "Exhaust Tuner"
   and "Exhaust Tuner Panel", no message box. Failure: an error box with a traceback. Cure: read the last line; a
   missing file goes back to step 1; anything else, copy the box text into a note.
4. **Open the panel.** Pass: the calculator shows and its tabs work. Failure: a blank panel
   (palette.html missing or stale). Cure: regenerate and copy `palette.html`.
5. **Make the three test scripts runnable.** Scripts and Add-Ins > Create > Python script named
   `fusion_live_release`; replace the text of the created .py with the file from `fusion-addin/tests/`; repeat for
   `fusion_live_persist` and `fusion_live_jobs`. Pass: all three appear under Scripts. Failure: "script and manifest do
   not have the same name as the folder". Cure: keep Fusion's created folder name.
6. **Run `fusion_live_release`.** It builds test tubes, writes files to a temporary folder and closes its design.
   Pass: the printed list ends "ALL PASS" (also in `%TEMP%\et_live_release.txt`), including "planeIntersection across
   the tube: a wire body with 2 edges" (or more) and "seam pictures saved". Likely failures: (a) planeIntersection gives
   no edges: the slicing glue needs a fix before any print export is trusted; (b) the good tube is refused: copy the
   report lines (they name the threshold); (c) no pictures: the viewport is busy; run again with the design visible.
   What it proves: Fusion's exact slicing works, the gate refuses a 0.2 mm (0.008 in) gap and a 0.05 mm (0.002 in)
   step, the print split's pieces pass and are written. What it does not prove: that real parts print well, that the
   thresholds are right for the owner's printer, that 3MF opens in the slicer (open one by hand), Mac.
7. **Run `fusion_live_persist` (phase 1).** Pass: "ALL PASS" with "findAttributes finds both keep-outs, Turbo hot",
   "a fresh copy reads them back", "moving Turbo changed its revisionId", "after cutting the tube ... has changed".
   Likely failure: an error on `addNewComponent` (step 2 not done). Phase 2 (real restart) needs `ET_KEEP_DOC=1` for
   phase 1 and `ET_LIVE_PHASE=2` for phase 2, set as Windows user environment variables before starting Fusion; easier:
   edit the script's two `os.environ.get(...)` tests to constants. What it proves: attributes are written, found, read
   back, and revisionId tracks edits. What it does not prove: keep-outs inside moved sub-components (all test bodies
   are in the root: ranked item 5), mesh-body keep-outs (scans), a cloud save and reopen unless phase 2 is done, or
   whether a rename alone changes revisionId.
8. **Run `fusion_live_jobs` once, then wait about a minute.** Open `%TEMP%\et_live_jobs.txt` rather than running it a
   second time (after it finishes it calls `adsk.terminate()`, so a second run most likely starts the test again).
   Pass: "ALL PASS", with heartbeats no later than 2 s while the Python router searched, and "Stop: Stopped.".
   Likely failures: (a) late heartbeats: Python's lock or a main-thread chunk is too long; note the worst figure;
   (b) the job answer differs from the synchronous one: copy both messages; (c) "chunk ran off the main thread": stop,
   that is a real bug. What it proves: the worker/custom-event split runs in real Fusion and Stop cleans up (in a
   Hybrid design). What it does not prove: the panel path (it calls the Runner directly; the page still uses the old
   synchronous calls until the merge note is done), the Rust core (it forces pure Python), undo grouping, document
   switching, or Mac.
9. **Count the undo steps** (by hand). In a Hybrid design run Auto-route on two marker lines from the panel, then press
   Ctrl+Z until the tube is gone and count. Expected today: many steps (ranked item 2). This records the baseline.
10. **Switch documents during a job** (by hand, after the page uses hostCall): start a header route, switch to another
    open design tab before it finishes. Expected today: the job keeps going against the old design or fails; note
    which (ranked item 4).
11. **Stop and restart the add-in.** Utilities > Add-Ins > Stop, then Run. Pass: one copy of each button, the panel
    opens, no error. Failure: duplicate buttons or "failed to stop": copy the text.

### (b) Code risks found by reading the add-in against the documentation (report only)

| File / function | Risk | Documented source | Suggested fix |
|---|---|---|---|
| `rust/et_host/src/fusion_addin.rs` `FILES` | installer omits `chargeroute.py`, `mounts.py`, `turbomani.py`, `jobs.py`, `releasecheck.py`, `persist.py`, `bendfiles.py`; `cadtools.py` imports them unguarded, so the installed add-in fails to load (read from code) | Creating a Script or Add-In (add-in folder must be self-contained) | add the seven names (or install every `*.py`) and a test that the list equals the folder |
| `cadtools.host_event_notify` / jobs `Runner._advance` | builds run in a custom-event handler outside any command: one undo per API call | Fusion Commands (Transactions) | run each build chunk through a hidden command's `execute` |
| `cadtools.new_component`, `_drop_component` | Part design: everything in root, clean-up does nothing; Assembly design: features fail | Programming for Design Intent; DesignIntentTypes | refuse Assembly; in Part, remember the timeline index at job start and delete back to it on Stop/error |
| `cadtools.start` (no document events); `_route_job` and other jobs | no cancel on `documentClosing`/`documentDeactivating`; chunks keep using the job's old `comp`/design | Application events (documentClosing, documentActivated) | connect those events; cancel jobs whose document is leaving; check `design.isValid` and `app.activeDocument` before each chunk |
| `cadtools.stop` | sets cancel and unregisters the event at once, so no clean-up chunk can run; handler not removed first; `RUNNER` jobs not drained | Custom Event Sample (`remove`, stop flag, `unregisterCustomEvent` in stop) | cancel, then run each live generator's clean-up inline (`gen.throw(Cancelled)`), remove the handler, then unregister |
| `jobs.Runner.start` | a second job may start while one runs; jobs share `_LAST_TUBES`, the selection and `_keepouts` | (derived) | refuse a new build job while one is running, with a message |
| `cadtools._AttrStore.find` / `_ensure_keepouts` | restored keep-outs are `attribute.parent` (native body): assembly context lost for bodies in moved sub-components (derived; to check live) | Attribute (parent, otherParents) | store the occurrence path / proxy token in the record; rebuild with `createForAssemblyContext` |
| `cadtools._pipe`, `_pipe_param`, `_sweep_fallback` | proxy paths from `_ctx` with the feature in a sub-component but no `creationOccurrence` | PipeFeatureInput / SweepFeatureInput `creationOccurrence` | set `inp.creationOccurrence` to the component's occurrence when comp is not the root |
| boom-tube loft (`lofts.createInput`, ~line 1128) | two sketch sections, no centreline: twist between circle and obround uncontrolled; tangent ends impossible from sketch profiles | LoftCenterLineOrRails; LoftSection end conditions; Loft reference | add the axis as a centreline; use B-rep end edges where a tangent blend is wanted |
| `cadtools.show_palette` | a new HTML handler appended on every recreate (old ones kept alive) | Palettes manual (palettes deleted on workspace switch) | keep one handler per palette; drop the old one when `isValid` is False |
| `cadtools._PaletteHTML.notify` (`returnData`) | large results in one JSON string; no documented limit | HTMLEventArgs.returnData (none stated) | send big geometry as files or in pieces (pass 1) |
| `cadtools._seam_pictures` | the scan or other bodies may hide the seam | Viewport, VisualStyles | isolate the piece (hide other bodies) while saving, restore after |
| `ExhaustTuner.py` import fallback | adds its folder to `sys.path`; generic module names can clash with other add-ins | Python Specific Issues (local copy, relative import, not `sys.path`) | drop the fallback, or rename modules with an `et_` prefix |
| `tests/fusion_live_*.py` (all) | hard-coded `os.environ['APPDATA']` AddIns path: KeyError on Mac, wrong copy when linked | Creating a Script or Add-In (locations, linking); ApplicationFolders | take the folder from an environment variable or `applicationFolders.userDataPath`, and print which folder was loaded |
| `tests/fusion_live_jobs.py`, `fusion_live_persist.py` | new documents follow the default design type; persist fails in Part; jobs' Stop check is vacuous in Part | Design.designIntent (Part→Hybrid supported) | set `des.designIntent = adsk.fusion.DesignIntentTypes.HybridDesignIntentType` right after `documents.add`; count bodies and timeline items as well as occurrences |
| `tests/fusion_live_jobs.py` | "run twice" relies on the module staying loaded, but `_finish` calls `adsk.terminate()` | C++/Python utilities (autoTerminate, terminate) | report from the file only, or keep the module alive (no terminate) until it has printed |
| route build (`_build_route`) | no pre-check that CLR exceeds OD/2 + wall; Fusion's sweep error is cryptic | support articles on sweep errors | check before sketching and say "bend radius too tight for this tube" in mm and in |

### Sources opened in pass 3

Autodesk Fusion API manual and reference (help.autodesk.com/view/NINVFUS/ENU, read through Autodesk's help search):
1. Working in a Separate Thread. ?guid=GUID-F9FD4A6D-C59F-4176-9003-CE04F7558CCC
2. Application.fireCustomEvent; Application.registerCustomEvent; CustomEventArgs.additionalInfo; Custom Event Sample; Custom Event for Command Dialog. ?guid=GUID-5B407DBD-53E2-4ED7-BD7C-7DC95F2F2DFE , GUID-29BB6E92-6553-4AF8-B00E-63B8956B44B3 , GUID-9CC6E37A-11F2-4B31-984F-E438C7AA308C , GUID-85edd118-c2a4-11e6-b401-3417ebc87622 , GUID-B38361DE-1B38-432D-BAE6-ABC3B0E7AB35
3. Using Palettes and Browser Command Inputs; Palette.sendInfoToHTML; HTMLEventArgs; HTMLEventArgs.returnData; Palette Sample. ?guid=GUID-6C0C8148-98D0-4DBC-A4EC-D8E03A8A3B5B , GUID-9658ABCF-EE6E-4BA7-86CF-CF79B2E35527 , GUID-FC382614-5BE1-4588-9A52-D561B9037A44 , GUID-DC2A4AB7-6A24-4A28-87A0-9952A0ABDF74 , GUID-F0068478-49F0-4E5E-9BAD-3116D8FCBCAF
4. Fusion Commands (user manual). ?guid=GUID-3922697A-7BF1-4799-9A5B-C8539DF57051
5. Python Specific Issues; C++ Specific Issues (doEvents, autoTerminate, terminate). ?guid=GUID-743C88FB-CA3F-44B0-B0B9-FCC378D0D782 , GUID-ECC0A398-4D89-4776-A054-F7B432F7FCF6
6. Application object; Application Event API Sample; Application.documentClosing; DocumentEventArgs. ?guid=GUID-7209c4c7-bc58-4388-9e20-036410459094 , GUID-a445a970-997b-11e5-b40a-3417ebd3d5be , GUID-4AE1C84D-1001-4D41-8FDF-CD477A23CAF7 , GUID-89e7da8c-835f-4aa4-9877-3b4b11368040
7. SweepFeatureInput; SweepFeatureInput.orientation; SweepOrientationTypes; SweepFeatureInput.guideRail. ?guid=GUID-c0916661-670d-4438-880e-283282d95992 , GUID-204bc6b2-95a7-49ba-9c41-e78a4b6e02cf , GUID-f938ad80-efca-42c4-ac21-4338f90dfa19 , GUID-6778D9DD-EEAB-4BDB-8A47-E8FD82E3B44B
8. PipeFeatureInput (and sectionThickness, sectionType, isHollow). ?guid=GUID-0FEEA49A-8692-4FCB-BC63-1ACA3906C09B
9. LoftFeatureInput; LoftCenterLineOrRails (addRail, addCenterLine); LoftSection; Loft reference (UI help). ?guid=GUID-116CA8F5-082A-4B57-8BFD-A8C8B795203E , GUID-121B8BF9-DA10-48A3-BC90-416DC0746DCE , GUID-B08B08BE-391A-4F12-AE1A-B8C556CD6FD6 , GUID-EC6CECCD-55C1-4B08-95E4-5B1EEDE78D07
10. MeasureManager; measureMinimumDistance. ?guid=GUID-DF2F5C84-57C7-4F61-BA05-D2978FFF2724 , GUID-DDA91B87-6A18-40A1-A9D3-8094E34807C7
11. Attribute; Attributes.add. ?guid=GUID-D18DD4CD-91BA-4432-81ED-E444C8CC426B , GUID-1147D89D-CF16-4888-8B5B-139C77A66C8C
12. TemporaryBRepManager; booleanOperation; planeIntersection; TemporaryBRepManager API Sample. ?guid=GUID-2CA08FA9-8C23-4449-87C4-1CCBA87941C1 , GUID-F845AD0E-D25F-4FDD-B31B-3E6DFC5A8A9B , GUID-AD8585D6-47CD-48B3-95F1-42C146AE1686 , GUID-0f6e9ca0-dc67-49c3-b902-baf881063e24
13. ExportManager; createDXFFlatPatternExportOptions; createDXFSketchExportOptions; DXFSketchExportOptions; Sketch.saveAsDXF (retired). ?guid=GUID-bb9ca64f-0fc0-43a8-a381-076bded65744 , GUID-3F3156FF-3125-4118-A8A1-BA5C78621855 , GUID-0551C757-9019-4ECD-9E3B-5D15FEF7F077 , GUID-1BE374C0-1D70-4944-9C1A-BA0EB22DA776 , GUID-a627026a-27c7-4430-b38a-e51564a4a640
14. ConstructionPlaneInput; setByPath; setByDistanceOnPath (retired). ?guid=GUID-54946b6f-5ef6-4e0b-8467-51f5f055b53b , GUID-7307ECA5-CD31-48B4-A54B-F51E27D35AD3 , GUID-46dd5f0a-e384-4707-b431-37c0e596f328
15. Programming for Design Intent; DesignIntentTypes; Design.designIntent. ?guid=GUID-4CEC1E1A-B986-4F9B-A8C1-7F6ECDFE49C3 , GUID-CC34FC50-7C23-49FC-ACE5-D8334179617F , GUID-CBEDB8BA-6AD2-403F-8DE3-6FF45DCA0B58
16. Creating a Script or Add-In (locations, manifest). ?guid=GUID-9701BBA7-EC0E-4016-A9C8-964AA4838954
17. ApplicationFolders. ?guid=GUID-E5A64222-2F77-4F20-8805-D85A26BC6B5D
18. Viewport; Viewport.visualStyle; VisualStyles. ?guid=GUID-717295a3-3d16-4c03-80ba-1df008c867e0 , GUID-a8e7c7d5-30d8-443f-af55-fbe23f4f21f8 , GUID-b821dca0-874b-49ca-8c37-59f7b22bfc6f
19. What's New in the Fusion API (November 2026), whole page. https://help.autodesk.com/cloudhelp/ENU/Fusion-360-API/files/WhatsNew.htm
20. Supported file formats (product help). ?guid=TPD-SUPPORTED-FILE-FORMATS

Autodesk release notes and support articles:
21. Fusion 2026 Release Notes. ?guid=FIC-REL-NOTES-INC ; 2025 and 2024 Release Notes. https://help.autodesk.com/cloudhelp/ENU/Fusion-ReleaseNotes/files/FIC-REL-NOTES-2025.htm , FIC-REL-NOTES-2024.htm
22. Autodesk Fusion Release Schedule (2026). https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/Autodesk-Fusion-Release-Schedule.html
23. Understanding Hybrid, Part, and Assembly designs with Design Intent. https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/Autodesk-Fusion-Understanding-Hybrid-Part-and-Assembly-designs-with-Design-Intent.html
24. How to install an add-in or script; "script and manifest do not have the same name as the folder". https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/How-to-install-an-ADD-IN-and-Script-in-Fusion-360.html , https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/Failed-to-add-script-The-script-and-manifest-do-not-have-the-same-name-as-the-folder-error-in-Fusion.html
25. Sweep and loft error articles: "The given path is not tangent continuous"; "The end of the sweep could not be created"; "The sweep could not create a valid body"; "The rails do not intersect all profiles"; "The loft could not be created". https://www.autodesk.com/support/technical/article/caas/sfdcarticles/sfdcarticles/The-given-path-is-not-tangent-continuous-error-when-creating-a-solid-sweep-in-Fusion.html , …/Sweep-command-error-The-end-of-the-sweep-could-not-be-created-Try-changing-the-profile-or-taper-angle-in-Fusion-360.html , …/The-sweep-could-not-create-a-valid-body-at-Fusion-360.html , …/Rail-misses-the-profile-when-creating-a-loft-in-Fusion-360.html , …/Loft-fails-between-two-thin-profiles-in-Fusion-360.html

Autodesk forums and blog:
26. "Fusion September release will include Python version update" (Developer Advocate, 2023). https://forums.autodesk.com/t5/fusion-api-and-scripts/fusion-september-release-will-include-python-version-update-to-3/td-p/12125609
27. "Scripts not working after update" (B. Ekins: distutils removed in 3.12). https://forums.autodesk.com/t5/fusion-api-and-scripts/scripts-not-working-after-update/td-p/13168595
28. A. Nagy, Fusion Python Upgrade and more, Autodesk developer blog, 2026-01-08. https://blog.autodesk.io/fusion-python-upgrade-and-more/
29. "Fusion crashes when using threading" (K. Kaplan, Autodesk). https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/fusion-crashes-when-using-threading/m-p/10376565
30. "Intermittent failure add-in communicating with palette" (K. Kaplan, Autodesk). https://forums.autodesk.com/t5/fusion-360-api-and-scripts/intermittent-failure-add-in-communicating-with-palette/m-p/7559032
31. "[BUG] Custom Events have some weird behaviour" (no staff reply). https://forums.autodesk.com/t5/fusion-api-and-scripts-forum/bug-custom-events-have-some-weird-behaviour/m-p/10887204
32. "Run on startup - AddIn problem" (B. Ekins, Mentor). https://forums.autodesk.com/t5/fusion-api-and-scripts/run-on-startup-addin-problem/td-p/11836068

Other:
33. PyPI, numpy (2.5.5, 2026-11-15). https://pypi.org/project/NumPy/

Not retrieved: the forum thread "Important Python Version Change Information" (fetch failed); the older per-release
API What's New pages; ResearchGate powertrain-mount papers (not attempted again after pass 2's refusals).

### Left for the next pass (pass 3)

- A live run of the checklist above (no runs allowed here): every item in the risk table marked "derived" needs it.
- Custom-event payload size limit, coalescing, and behaviour after document close: not documented.
- Palette message size limit and messages sent before the page loads: not documented.
- Whether attribute writes are undo entries and mark the document modified: not documented.
- Which add-in folder name ("Autodesk Fusion 360" or "Autodesk Fusion") a fresh 2026 install uses.
- Whether `sketchArcs.addFillet` works between non-coplanar 3-D sketch lines.
- Engine roll / flange displacement under torque (with the durability pass).
