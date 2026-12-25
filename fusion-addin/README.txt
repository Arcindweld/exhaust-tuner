EXHAUST TUNER (Fusion add-in), version 4.27.0

How to install it and a first-run checklist come first; the change log, newest first, is at the end.

INSTALL
The Windows program installs and updates the add-in for you (Add-in menu). By hand:
1. Unzip so you have a folder named ExhaustTuner holding ExhaustTuner.py, cadtools.py,
   router.py, templates.py, native.py, palette.html and ExhaustTuner.manifest, and et_core.dll
   (the router's Rust core; without it the router runs in Python, slower), with every other .py
   file of the add-in (from 4.25.0 that includes jobs.py, releasecheck.py, persist.py and
   bendfiles.py). Keep the files together.
2. In Fusion: Utilities > Add-Ins (or Shift+S), Add-Ins tab, green plus next to "My Add-Ins",
   then pick the ExhaustTuner folder.
3. Select Exhaust Tuner and click Run (it is set to run on startup from then on).
Updating from an older version: stop the add-in, replace the whole folder (the "native" folder
inside it can go too), then restart Fusion so the new Rust core loads.

TWO COMMANDS, both in the Solid tab > Create panel

1. Exhaust Tuner Panel
   Opens the full calculator docked on the right. It is the same page as the web version,
   with the same tabs (Quick, 4-Stroke, 2-Stroke, Sound, Headers, Crossover, Mufflers,
   Cats, Boom tubes, Options) and the Simple / Expert switch.
   - Quick: pick a preset or describe the engine, say how loud, what tone, where you want
     the power and where it's used, and it lays out the whole system (primaries,
     collectors, pipe size, crossover, muffler type and parts, drone lengths and a
     resonator). "Fill in every tab with this build" copies it to the detailed tabs.
   - Start from a stock vehicle, or from an engine on its own: the vehicle presets (classic and
     modern muscle, JDM, Euro, sport bikes, motocross, a 2-stroke triple, the Honda CBX) fill in the
     engine, firing order and RPMs on every tab, and the engine-only mode lists every one of those
     engines by maker for swaps and crate motors. Each preset links its source.
   - Engines: cars and trucks (inline 3 to 6, V6, flat 4 and 6, every common V8 order,
     flat-plane V8, V10, V12), motorcycles (singles, twins, triples, fours, crossplane,
     V4s, the CBX six), two-strokes and rotaries. Any firing order can be edited.
   - Sound handles pipes made of sections of different sizes and shapes (round, oval,
     flat oval), pipes that split one into two (set each section's Part to Main, Branch A
     or Branch B), gas that cools along the pipe, hangers and flex pipes. It checks for
     drone at cruise and boom at idle (the tailpipe-to-muffler resonance), and works out
     how far the pipe grows when hot, with slip-joint clearances.
   - 4-Stroke also sizes a resonance chamber on the header (sealed can on bleed holes,
     a shell around the pipe, or an inline bulge, as on KTM, Kawasaki and FMF headers),
     and runs a wave simulation: a gas-dynamics model that compares the header with
     primaries 10% shorter and longer, and with and without the chamber, across the RPM
     range. With a collector it models every cylinder on it, firing evenly or at the gaps
     you enter (a stock V8 preset fills in the cross-plane bank's 270, 180, 90, 180), and
     reports how evenly they fill. The designs run side by side; a 4-into-1 takes about
     half a minute. Use it to compare designs; it is not checked against a dyno.
   - Intake sizes a cold air intake, short ram, airbox or individual throttles: airflow, tube
     size, duct loss, the power cost of warm air (SAE J1349), filter size by K&N's rules for
     cone, cylinder, oval and panel filters, bellmouth shape, tuned lengths, MAF sensor
     placement, boosted setups (turbo, centrifugal, Roots or screw) with charge pipe sizing
     and intercooler temperatures, and induction noise.
   - The vehicle picker can be narrowed by maker, and the engine lists are grouped by maker.
   - Mufflers designs Helmholtz resonators and J-pipes and lists parts that fit,
     including 51 mm motorcycle silencers.
   - 2-Stroke builds Jennings' one-cone chamber or Blair's two-stage chamber, and checks
     one against the other.
   - Cats works out back pressure, power cost and sound for catalytic converters, with a
     dyno test of back pressure for comparison.
   - Boom tubes sizes NASCAR-style flattened and flared tubes.
   - Options lists every common change and what it does to tone, loudness and power.
   - Parts lists mufflers, resonators, flex pipes, bends, merge collectors, air filters,
     couplers (silicone, V-band style and Wiggins) and velocity stacks by brand and model,
     each with the maker's page. Add parts to a build list in flow order, or add your own
     part from a scan or drawing; the auto-router places them along the pipe.
   - Intake also designs the velocity stack or bellmouth (Blair and Cahoon's elliptical
     shape, Vizard's ram pipe chart), places the stack and filter, keeps the MAF's straight
     runs, and works out Helmholtz tuning by Engelman's ASME paper (runner peak, and the two
     peaks a plenum and its feed tube give).
   - 4-Stroke takes the port exit shape (round, oval, racetrack, rectangle with corner
     radius, or an odd shape's equivalent diameter) and the full cam card for the wave
     simulation, and downloads an Engine Simulator engine file for a rough listen (a
     preview only: Engine Simulator cannot judge a header).
   Inside Fusion each tab also gets a Fusion section near the bottom:

   Measure selection   Select one curve of each route first (a sketch path or edges), or
                       circular edges, tube faces or tube bodies. It reports:
                       - centerline length of each route and its bend radii
                       - a bend schedule for the bender: straight, rotation, bend angle, CLR
                       - an equal-length check when you select several routes
                       - tube OD and ID, bend radii and an estimated length for tube bodies
                       The "Use" buttons copy a measured value into the calculator
                       (runner space, primary ID, span length, tube OD).
   Build runner along selected path
                       Builds a hollow tube along each selected route using the primary
                       ID and wall from the Headers tab, and compares the route length
                       with the runner length the page asks for. On the Mufflers tab
                       ("Build J-pipe along selected path") it also caps the far end and
                       copes the end on the main pipe (select the main pipe's outside face
                       too, so it knows which end tees in).
   Build ... straight  Builds the page's profile as hollow revolved bodies along X.
   Set keep-outs from selection
                       Remembers the bodies the exhaust has to clear (frame, floor,
                       oil pan, steering shaft, starter...).
   Check clearance of selection
                       Minimum distance from each selected tube to each keep-out, flagged
                       when it is under the minimum clearance you enter.
   Draw centerlines    Crossover tab: draws the crossover centerlines in a new component.
   Auto-route ...      Headers, Intake, Mufflers and Parts tabs. Set keep-outs first: your
                       raw scan (mesh body) and any solids are the space limit. Draw a short
                       sketch line at each end, at the pipe center, pointing the way the gas
                       flows (for headers one per port, then the collector line last), select
                       them in that order and press the button. It finds a way through, keeps
                       your gap from the scan and between tubes, uses your bend radius and
                       straights, hits the target length (header primaries come out equal),
                       checks the result against the scan's triangles, and builds each tube as
                       a sketch plus a pipe feature sized by user parameters, so it stays
                       editable. Parts from the Parts tab are placed and turned for the most
                       room, with filters and stacks at the start and couplers at the end.
                       Weld-on fittings (blow-off valves, sensor bungs, MAF pads) are stood
                       on straight runs and clocked round the tube for clearance: valves
                       near the throttle, a MAF pad in the middle of the longest straight
                       with the maker's straight leads and at least 8 in from the throttle.
                       It reports bends, the tightest radius and the number of pieces, and
                       flags bends tighter than one tube diameter or too much bending, with
                       the way to build them (mandrel sections, pie cuts, or a short
                       metal-printed section).
                       Mufflers tab: it routes the J-pipe at its cut length, from a marker on
                       the main pipe wall where the branch tees in to one where the cap goes,
                       caps the far end and copes the tee end to the main pipe.
   Build the Helmholtz can
                       Mufflers tab: select a short sketch line drawn on the main pipe's outside
                       where the neck tees in, pointing the way the neck goes (Ctrl+click the
                       main pipe's outside face too if it is a body). Builds the neck, coped to
                       the main pipe, and the can along it, sized to hold the tab's volume
                       round the neck, with a hidden tool body for the hole.
   CAD library        Parts on the Parts tab marked "CAD model" have a STEP file in the shop's CAD
                       library folder (Desktop\claude training books\cad files in your user folder, or the
                       folders listed one per line in a cad_library.txt next to this add-in). When the
                       router places such a fitting it imports the real part and stands it at the same
                       spot (model Y out of the tube, X along it) beside the stand-in. Add a STEP whose
                       file name contains the part's key (for the Nissan pad: 22680-7S000). SolidWorks
                       .SLDPRT files cannot be imported by the Fusion API; save them as STEP.
   Part Design files   Fusion's newer "Part" documents hold one component only; there the add-in builds
                       into the root component (named bodies and sketches) instead of a new component.
   OpenWAM case        4-Stroke tab, "Run it in OpenWAM", Download: in Fusion a folder dialog opens and the
                       .wam files, run_all.bat and README are written there.
   Build this boom tube
                       Boom tubes tab: lofts the inside shape (round inlet, flat run,
                       flare) through the page's sections along X in a new component,
                       then shells it outward by the sheet thickness with both ends open.
                       A piece between two round sections is revolved, so it is exactly round.
                       Width runs along Y and height along Z (Z and Y in a Y-up setup).

2. Exhaust Tuner
   The native dialog from version 2: 4-stroke header + megaphone, 2-stroke chamber,
   header layout and crossover, with values saved as user parameters.

BUILD CONE CHAIN (a third button in Solid > Create; the panel action buildCones does the same)
Builds a design from the Cone Builder (web/cone) in Fusion: export its parts file (ConeCore.fusionJson, format
cone-builder-parts, .json), press Build cone chain and pick the file. conechain.py plans every part as a solid of its
wall, in a new component named "Cone chain <design>", one body per part named by its part code (CB7-04 and so on):
  - a cone or tube: an exact cone (or cylinder) between the outside radii, minus the same between the inside radii,
    both run on past the ends, then cut by the two face planes (in the part's own axes the start face is
    Z = X tan(angle 1), the end face Z = length - X tan(angle 2)). Fusion's exact cones, never a loft, so it is round;
  - a mandrel bend: the tube swept along its centreline arc (Pipe, outside diameter and wall; over 180 degrees the arc
    is drawn as two).
The file's own face frames are checked against the plan first: a part more than 0.01 mm (0.0004 in) or 0.01 degree
off is refused, naming it. An Assembly design is refused; anything built before a refusal is taken out again. No
sheet-metal bodies: Fusion's sheet-metal tools make bends from flat faces, not rolled cones cut at an angle, so the
flat patterns come from the Cone Builder (exact). Tests: tools/cone/test_conechain.py (the construction against the
Cone Builder's JS core on three designs, to 0.001 mm; the add-in's glue against a stand-in for Fusion's API),
tests/fusion_live_conechain.py (inside Fusion: not run yet).

BUILD EXHAUST SYSTEM (a fourth button in Solid > Create; the panel action buildSystem does the same)
Builds an exhaust from the Builder tab as a parametric assembly (sysbuild.py), always in a new design: in the panel press
Build it in Fusion on the Builder tab; from the Windows program or a browser press Save it for Fusion there, then this
button, and pick the file.
  - every size is a user parameter (Modify > Change Parameters): Pipe_OD, Pipe_Wall, Start_X/Y/Z/Yaw/Pitch, then one set
    a part, P03_Length, P04_Angle, P04_CLR, P04_Clock and so on, in inches or mm as the page shows
  - each part is its own component, drawn on its own origin planes with fully constrained sketches (Revolve; Sweep for
    bends), and a rigid joint puts its inlet on the outlet before it, turned by its clock. Change a parameter and
    everything after it follows
  - when it is built it is checked: sketches fully constrained, bodies solid, every end where the Builder has it
Kept simple on purpose: a pie-cut bend is one mitred tube, with as many cuts as the Builder had (their number is not a
parameter); a muffler is its can and, for a straight-through one, its core tube, without baffles or packing; the legs of a
Y are 0.5 mm (0.02 in) under the ball where they meet. The second side of a merge is placed where the Builder fitted it: it
is not tied to the first side, so after a change ahead of the merge fit it again in the Builder.
With a tack jig picked on the Builder tab (Cut list, shop sheet and tack jig), the jig for the whole system is built in the
same design (jig.plan_fab, every cradle clear of the welds between the cut pieces). A base frame larger than the print bed
comes as pieces with joining bars, half-lapped, two M6 bolts at each lap. Hangers and a flange's bolt holes are not drawn.
Tests: tests/test_sysbuild.py (the plan), tests/bridge_live_sysbuild.py and bridge_live_start.py (inside Fusion: run, passing).

BUILD MANDREL TUBE (a fifth button in Solid > Create)
Draw the path as a sketch (2D or 3D) of straight lines with a fillet at every corner, the fillet radius being the
centerline radius of your bends. Press the button, pick one line of it, and give the tube, the leg (the straight on each
end of the bends you buy) and the shortest straight worth cutting. Each bend comes out as one body with its two legs, and
each straight between them as another, named and numbered in the order they are welded, with a cut list in inches and mm
(angle, radius, legs, the turn from one bend to the next, the bend to cut it from) that can be saved for a spreadsheet.
  - Bends from: a maker (JMD Tubes, Stainless Bros, Vibrant, Alucon and others; bendstock_data.py, from their own pages) and the
    material. The legs come from that maker's list, and a fillet radius it does not sell is refused with the ones it does. "Any
    maker" counts on 45, 90 and 180 degree bends with the leg you type; "Bent to order" keeps both legs at any angle
  - a bend at an angle nobody sells is cut down from a bigger one. The saw goes through the curve, so that end has no leg: the
    piece is built with a leg on one end only, on the end that makes the fewest pieces. Two small bends share one where they fit
  - after building, "Save" writes the shop sheet (a page to print: the tube numbered, each weld's clocking as degrees and as a
    distance round the outside, every piece with its saw lines, what to buy; inches and mm) and the cut list for a spreadsheet
  - Tack jig to print: cradles that hold every piece, the plastic kept 15 mm (0.59 in) clear of every weld (jig.py)
  - more straight than two legs between bends: a cut piece in the middle; less: one weld, half way
  - everything follows the sketch and the parameters Tube1_OD, Tube1_Wall and Tube1_Leg. Which straights are separate
    pieces is decided when it is built: after a big change of length build it again
  - refused, with the reason: a spline, a corner without a fillet, a radius inside the tube
  - said: bends with little or no straight between them, a radius tighter than the tube is wide, mixed radii
Tests: tests/test_mandreltube.py (the plan), tests/bridge_live_mandreltube.py (inside Fusion: run, passing).

REFIT MERGED EXHAUST (a sixth button in Solid > Create)
For an exhaust sent from the Builder with pipes that merge. The page works out the last pipes of each side so that they reach
the merge; change a size in Fusion and they no longer do. Press the button and those pipes are worked out again from the
parameters as they are now (sysbuild.refit), keeping the pieces they are made of. When they cannot reach, it says so and
changes nothing for that side. Tests: tests/test_sysbuild.py, tests/bridge_live_refit.py (inside Fusion: run, passing).

SPLIT A TUBE FOR PRINTING (Split the selected tube for printing, on the Intake, Headers, Muffler, Parts and Boom tabs)
For a printed pipe longer than the printer: click the tube's outside face (Ctrl+click its centreline sketch curves too
if it was not made with Pipe). printsplit.py plans the cuts: only in straights, the whole joint clear of bends and of
anything raised or recessed on the tube (lettering, bosses, end lips), every piece standing on an end (its axis
vertical) within the printer's bed and height, the fewest pieces. Each joint is a flush lap: the receiving piece keeps
the inner half of its wall for the lap length, the other piece carries the outer half over it, with an epoxy gap
between, so neither the outside nor the bore shows a step and nothing sits in the flow. A 45 degree chamfer fills the
step each piece prints over (no supports). Every piece stands on an end with no outer tongue. The features go into a
"Print split" group at the end of the timeline; print-ready STLs (each stood on its end) go to
Documents\Exhaust Tuner\prints\<design>. Settings: printer (bed size), lap length (20 mm), epoxy gap (0.15 mm per
side), material (for the weight and filament length). Scuff both lap faces and use a plastic-rated epoxy.
It refuses, with a note saying why, a wall too thin for the lap (either tongue under 0.8 mm / 0.031 in, two 0.4 mm
perimeters; it warns under 1.2 mm / 0.047 in), a tube with no straight long enough for the lap both sides of a cut
plus 5 mm margins, straights all covered by lettering, a tube wider than the bed, and a body inside a moved
component (open that component on its own first). The result lists the gluing order: for each joint which piece
carries the outer tongue, the bonded area (cm2 and in2) and the epoxy in the bond line (mL; mix about three times
that). If a step fails part way, what was made sits in a "Print split (incomplete)" timeline group: delete it before
trying again. A chamfer Fusion will not make is reported (add it by hand) rather than stopping the split.
Each STL is meshed to a 0.01 mm (0.0004 in) chord error and measured square to the tube's centreline before the result
comes back (see ROUNDNESS CHECK); sections under lettering or other keep-outs are skipped, not judged.
Tests: tests/test_printsplit.py and tests/test_printsplit_edges.py (the planner), tests/test_printsplit_fusion_fake.py
(the add-in's glue against a stand-in for Fusion's API), tests/fusion_live_printsplit.py (inside Fusion).

ROUNDNESS CHECK (roundcheck.py: run on every STL the add-in writes, and on its own on any STL)
The standing rule: round parts must come out truly round. Tapers are revolved (exact cones and revolved profiles,
never lofts between circles), meshes are exported finely enough that the facets are below what the printer resolves,
and roundness is measured on the exported mesh before the file is handed over. roundcheck.py is the measurement. It
slices the mesh at 25 stations along its axis (found from the mesh when not given: the axis of best rotational
symmetry) or square to a bent tube's centreline, and for every closed loop round the axis (the outside and the bore
separately) reports the best-fit circle's centre and diameter, the largest and the RMS radial deviation from it, the
out-of-roundness (largest less smallest radius), the number of flat facets round the loop and the chord (sagitta)
error they make. A section is round when the deviation is 0.05 mm (0.0020 in) or less and the chord error 0.02 mm
(0.0008 in) or less: under Cura's default Maximum Deviation (0.025 mm, how far the slicer itself may move an outline)
and a twentieth of a 0.4 mm nozzle (the deviation limit is a judgement: an eighth of the nozzle, well under what an
FDM part holds across a diameter). For n facets round a radius r the chord error is r (1 - cos(pi / n)), so a chord
error s needs n >= pi / acos(1 - s / r): 158 facets round a 100 mm circle for 0.01 mm.
On its own, for an STL made anywhere (a CAD script, another program), in millimetres:
   python3 roundcheck.py part.stl                      (the axis found from the mesh)
   python3 roundcheck.py part.stl --axis 0,0,1         (the axis direction given; --point x,y,z for a point on it)
   python3 roundcheck.py bent.stl --centreline cl.txt  (a tube with bends: x,y,z points in mm along its middle,
                                                        one a line; it is sliced square to that line)
   --stations N, --dev MM, --sag MM change the defaults; --json prints the whole report.
It prints the verdict and one line per section; the exit code is 0 when round, 1 when not, 2 when it could not
check (an open mesh, no axis found). A single straight axis is all it can find: give a bent tube its centreline.
Tests: tests/test_roundcheck.py (straight, cone, quintic and bent tubes pass; a cone with three 0.2 mm lobes and one
with 24 facets fail), tests/test_roundcheck_fusion_fake.py (the add-in's mesh settings, the print split's and the CFD
export's checks, the boom tube's revolve, against a stand-in for Fusion's API).

PRINT-FILE RELEASE CHECK (releasecheck.py: every print STL or 3MF the add-in writes passes it first, or is not written)
A merged-surface seam once printed straight through a long print. Every print file now goes through the owner's
standing release rule, and the result carries a plain report of what was checked:
  1 one closed shell: BRepBody.isSolid, one lump, one shell, closed (BRepShell.isClosed), not a void;
  2 seams: across every fused joint (the print split's tongue joins) and every circular seam edge at the outside or
    bore radius, 60 exact sections of the solid (TemporaryBRepManager.planeIntersection) 0.1 mm (0.004 in) apart for
    3 mm (0.12 in) either side, and the same on the mesh as written: the loop count may not change, no loop's radius
    may step more than 0.02 mm (0.0008 in) or its area 0.5 % from its side's trend, and the two sides must meet flush
    (or step by what the joint is meant to, a lap tongue's bore). A 0.2 mm axial gap, a groove or a step is refused;
    faces under 1 mm2 and edges under 0.1 mm within 5 mm of a joint are refused too;
  2 sections along the tube (4.27.0): an exact section every 1 mm (0.04 in) along the whole centreline; every section's
    outside and bore radius within 0.02 mm (0.0008 in) of the median of all of them, and none missing a loop. Faces
    that leave the wall by more than 0.3 mm (0.012 in) on purpose (a cone, lettering, a lap) are features: their
    stretch is left out and listed. Catches a defect between seam edges or with no circular edge (a blended dip);
  2 unjoined neighbours (4.27.0): another solid on the same axis (within 0.05 mm (0.002 in), 0.1 degree) with the same
    outside radius (within 0.05 mm) ending within 1.0 mm (0.04 in) of an end of the piece: refused, naming it and the
    gap, because two parts of one tube that were not joined look exactly like that (Fusion's Join leaves bodies that do
    not touch as two bodies without a word). If the piece is meant to end there, export with "meant_to_end": true
    (default off);
  3 joint fit and keying: the lap tongues thick enough (printsplit.check_joint), no piece overlapping another;
  mesh: every edge in exactly two triangles with opposite winding, no degenerate triangle, normals outward, one shell;
  round: facets round the outside at least n >= pi / acos(1 - s / r) for 0.02 mm (80 round a 2 in tube, 112 round a
    4 in) and roundcheck's verdict round;
  4 a close-up picture of each seam (Viewport.saveAsImageFile, shaded with visible edges), saved beside the file.
    Pictures are for you to look at; they cannot pass or fail a file.
A file that fails is not written, and an older file of the same name is removed so it cannot be printed by mistake.
Export for printing (action exportPrint): select the tube (its outside face; Ctrl+click its centreline if it was not
made with Pipe, and circular edges to name the seams), STL, 3MF (millimetres in the file) or both. The print split
writes its STLs the same way. Tests: tests/test_releasecheck.py (a broken case of every kind is refused), tests/
tests/test_releasecheck_live_cases.py (the live cases, each one body, through exportPrint), fusion_live_release.py
(inside Fusion: a good tube passes; six grooves and steps, each one body, are refused; two bodies 0.2 mm apart on one
axis are refused and 5 mm apart pass; the print split's pieces pass with every tongue join walked).

LONG ACTIONS DO NOT HOLD FUSION (jobs.py)
Auto-route, Recommend charge piping, Build the chosen pipes, Check clearance, the tack jig, the print split and Export
for printing run as jobs: the searching and planning in a background thread that never calls Fusion, the building on
Fusion's main thread one tube or part at a time, handed back through a custom event, so Fusion repaints and takes
clicks in between; adsk.doEvents is no longer called. Stop works by run: it stops the search at its next progress line
or the build between tubes, and removes the half-built component. The panel reaches this through hostCall (as an
OpenWAM run); the plain action call still works and gives the same answer, all at once. Tests: tests/test_jobs.py,
tests/fusion_live_jobs.py.

KEEP-OUTS ARE KEPT IN THE DESIGN (persist.py)
Set keep-outs and Mark hot write an attribute on each body (Fusion's Attributes API, group ExhaustTuner), so after a
restart the next action reads them back and says so. Each built tube records its size, bend table and revisionId; the
last route request and the last clearance check are kept too. savedState lists them and says what is out of date: a
tube changed since it was built, a keep-out changed since a tube was routed past it or since a clearance check. A
changed keep-out is always read again as it is now. Tests: tests/test_persist.py, tests/fusion_live_persist.py.

BEND FILES (bendfiles.py)
Every bend table's header gives the rotation sign: +R is counter-clockwise viewed from the bender front, looking back
along the tube as it feeds toward you (right-hand rule about the feed); change every R's sign for a left-hand machine.
And what each column is: L (Y) straight before the bend, tangent point to tangent point; R (B) the turn of this bend's
plane from the last, measured on the part; A (C) bend angle as designed; CLR centreline radius. Each routed tube comes
with five files: the LRA table (mm with inches in brackets), YBC in mm and in inches, and XYZ intersection points in
mm and in inches, each with the total centreline length. Tests: tests/test_bendfiles.py (the brief's worked examples
in both units; XYZ back to LRA equals the route's own table).

TEST AN INTAKE TUBE IN CFD (Test this intake (CFD) and Use this tube in the Intake tab, on the Intake tab)
Click the intake tube's outside face near the end the air goes in (or click that end face), then Test this intake
(CFD). Nothing else to set and no files to handle. The add-in reads the tube (tubecfd.py): its centreline from the
Pipe feature that made it (or Ctrl+click the centreline sketch curves too), trimmed to the part the tube covers, the
bore and wall from its faces, every bend's centre-line radius, angle, start (mm from the mouth) and direction round
the tube, and a fillet on the mouth's inside edge as a lip radius (else a square-cut mouth with the real wall). The
bore is then probed all along from the centreline (rays out to the first solid, so only the bore counts, never the
outside), with the centreline run on straight past both ends so a cone, cuff or bellmouth joined on past the Pipe path
is found too. The mouth is matched to the case's mouths: square cut, a rounded lip (the fillet's own radius when it is
a torus face), an elliptical bellmouth (length and entry diameter fitted) or a straight flare with a rounded lip; a
flare that fits one of them only roughly is modelled as the nearest and the panel says by how much it differs; a flare
none of them matches within 0.15 mm (0.006 in), or 5 % of its height, is sent as the probed points themselves (the
case's measured-profile mouth) and the panel says so. After the mouth the case takes one bore and then any number of
diameter changes one after the other, each a straight cone from the bore before it: a reducer mid-run, the cone to
the throttle bore at the end, or both. An S-shaped reducer is modelled as the straight cone of the same
length and end diameters (the panel gives the largest difference); a sudden step up is modelled as a 60 degree cone;
a step of under 0.5 mm (0.02 in) is let go (said so). With the cone to the throttle bore the case's tract end is half
a tube bore past the throttle face, in the throttle bore, where the Intake tab's own CFD case measures, and the
results also give the loss at the end of the constant tube (tube_end) and at the throttle face (throttle_face); a
reducer gets planes at both its ends. The
mouth is the end nearer where you clicked; "Air goes in at: the other end" turns it round. The airflow is the Intake
tab's (engine, RPM, VE, the same cycle-mean flow its own CFD case uses), with the tube from Fusion in place of the
tab's. The case is a steady-flow OpenFOAM case of the tube alone with its mouth flush in a flat wall (or, with mount
'free', standing in open air, the tube's outside a wall back to a plenum wall that must come before the first bend or
cone) (a straight tube
in 2-D, a bent one in 3-D, medium mesh), written by the same generator as the tab's CFD case and run on this PC by the
Exhaust Tuner program (its exhaust-tuner-host, the bundled OpenFOAM; the add-in bundles no solver). The panel shows
the meshing and solving steps, the iteration count and a Stop button; a bent tube takes minutes on one core. The
result: the total-pressure drop at the tube's far end, its loss coefficient K, the tab's quick 1-D estimate for the
same tube, the airflow used, the cell count and the run time; "Open the case folder" shows the case and its logs
(in %LOCALAPPDATA%\ExhaustTuner\runs). A tube tested before (same tube, airflow, mesh and program build) shows its
result at once from Documents\Exhaust Tuner\cfd-cache.
It takes round tubes whose centreline is straights and circular arcs, end to end and tangent, read as above. It says
why, in a sentence, when the tube is not that: a spline or a mitre in the centreline, an oval or flattened bore, a
bore that narrows and opens
again (an inside bead or ring), a step down steeper than 60 degrees, a mouth narrower than the tube or of a shape none
of the case's mouths comes near (and that is no measured profile either: one that leaves the mouth plane at under 45
degrees), a bend tighter than 0.6 times the bore, a bend right at the mouth, a free-standing mouth (mount free) with
a bend or cone too close behind it, a mesh body,
nothing or two bodies selected, no centreline. If the Exhaust Tuner program (or its OpenFOAM) is not installed it says so, and still shows
the tube it read and the 1-D estimate.
Use this tube in the Intake tab: the same reading fills the tab's tube length, inside diameter, bend angles (from the
mouth), bend radius (their mean, said so, when they differ), mouth (plain cut, lip radius, or Elliptical bellmouth for a
bellmouth or flare, the tab sizing its own bell), the throttle bore (the cone's large end, when the tube ends in that
cone; the length is then the case's, to half a tube bore past the throttle face, so the tab's own CFD case puts its
cone's end at the same throttle face) and the CFD panel's bend starts, so the tab's own 1-D figures and CFD case
describe the tube in the model. The tab has no reducer mid-run: it keeps the bore at the mouth and says so.
The program is looked for where its installer puts it: exhaust-tuner-host.exe in Exhaust Tuner under
%LOCALAPPDATA%\Programs or Program Files (settings.json "program_host", or EXHAUST_TUNER_HOST_EXE, point elsewhere),
its OpenFOAM in engines\openfoam\OpenFOAM-v2412 beside it.
Tests: tests/test_tubecfd.py (the tube to the design; the design rebuilt with the generator's own path),
tests/test_intakecfd_fusion_fake.py (the add-in's glue against a stand-in for Fusion's API), tests/test_foamrun.py
(the run, with a stand-in for the program), web/tests/fxcfd_ui.js (the panel), tests/fusion_live_intakecfd.py
(inside Fusion, on the owner's PC).

WORKING TO REAL PARTS
- Model each route as a 3D sketch of lines with fillets at your bender's centerline radius.
  The bend schedule then matches the tube bender, and the length is exact.
- For a scanned exhaust (mesh), sketch a centerline through the scan and measure the sketch.
- On the Headers tab, fill in "Space you have" (or use a measured route). If the ideal
  runner does not fit, it tells you what RPM the runner that fits is tuned for, and what to
  change to get closer.
- Fusion does not update these numbers when you edit the model. Measure again after changes.

FIRST-RUN CHECKLIST (please try these on a throwaway design)
1. Open Exhaust Tuner Panel. The panel should dock on the right and say "Connected to Fusion".
2. Make a 3D sketch: a line, a fillet, another line, a second fillet in a different plane,
   a last line. Select one line and press Measure selection. Compare the length with
   Inspect > Measure, and the bend angles with your sketch.
3. With that line still selected, press Build runner along selected path (Headers tab).
   Check the tube's OD and wall with Inspect > Measure on a face.
4. Select the new tube body and press Measure selection. OD, ID and length should match.
5. Draw a box near the tube, select it, press Set keep-outs. Select the tube and press
   Check clearance. Compare the gap with Inspect > Measure.
6. Boom tubes tab: press Build this boom tube. Check the inside height and width at the flat
   run and the wall with Inspect > Measure, and that both ends are open.
7. Pick a stock vehicle at the top of the panel and check that the tabs fill in.
8. Run the Exhaust Tuner dialog once in each mode.
9. Drone parts: run tests/fusion_live_drone_parts.py as a script (Utilities > Scripts and
   Add-Ins, or through the Fusion connector). It makes its own throw-away design, builds a
   Helmholtz can, a J-pipe along a path and an auto-routed J-pipe on a test pipe (and the can
   again on a scan of it), checks each in Fusion's own numbers, prints the results and closes
   the design without saving.
If anything fails or looks wrong, note what was selected and the message shown.

WHAT IS SOLID AND WHAT IS A RULE OF THUMB
- The primary-length formula, collector, megaphone, belly and stinger defaults are rules of
  thumb. The Method and sources section at the bottom of the panel lists every source.
- Pulse spacing, Tri-Y pairing, bend schedules, measured lengths and clearances are
  exact geometry.
- Body length estimates count cylindrical and toroidal faces only; collectors, cones and
  free-form tubes are not counted. Splines give a length but no bend schedule.
- Auto-routing was tested on a real engine-bay scan (about 300,000 triangles) and in
  simulated scenes; every gap it reports was checked against the scan's own triangles.
- This version was checked against the web calculator's math and run against a stand-in for
  Fusion's API, not in Fusion itself. The first-run checklist above is the real test.
  To try auto-routing: import a scan as a mesh body, Set keep-outs with it selected, sketch
  the two end lines and press Auto-route on the Intake tab.

CHANGE LOG (newest first)

Unreleased (Cone Builder round two, 2026-11-29)
  * Build cone chain (button and panel action buildCones, conechain.py): a Cone Builder design built as solids, one
    body per part named by its part code. Checked against the Cone Builder's JS core and a stand-in for Fusion's API;
    tests/fusion_live_conechain.py is the live check, not run yet.
  * saveBase64 takes "remember" (a key: the folder last saved into under that key is where the save dialog opens next
    time, kept in exports.json beside the add-in's settings) and "open_folder" (show the folder after saving).

4.27.0 (November 24, 2026) - round three: what the first live run taught
  Checked against stand-ins for Fusion's API that now behave the way live Fusion was measured to behave
  (tests/fusion_facts.py): any change to the design clears the selection; a slicing plane that misses a body raises;
  a Join of bodies that do not touch succeeds and leaves two bodies; an attribute written through an occurrence proxy is
  found by findAttributes and not on the native body. The live scripts for the coordinator to run are listed in
  docs/ADDIN_LIVE_RUN_2026-11-24.md, "Round three (offline)".
  * The selection is read once, at the very start of every panel action and every job, before anything can change the
    design, and handed on from there. Until now reading the keep-outs back at the start of an action could rewrite
    their records (a keep-out changed since it was set), which in live Fusion clears the selection, so every action
    but Set keep-outs could find nothing selected. Inside actions: the J-pipe's main-pipe face is no longer read again
    after the scan (auto-route) or after the first tube of a multi-route Build (the second route lost it).
  * A Join that leaves its tools separate (they do not touch) is now caught by counting the component's bodies: the
    boom tube refuses with a plain message instead of shelling one piece, a print split's tongue that did not join
    stops the split, a coped end that did not join says so.
  * Release check, two new checks on every exported or split piece:
    - Sections along the tube: an exact section every 1 mm (0.04 in) along the centreline; each section's outside and
      bore radius must be within 0.02 mm (0.0008 in) of the median of all sections. Stretches where a face leaves the
      wall by more than 0.3 mm (0.012 in) on purpose (a cone, lettering, a lap) are left out and listed. This catches a
      defect between seam edges or one with no circular edge at the wall radius (a blended dip), which the seam walk
      cannot see.
    - Unjoined neighbours: another solid on the same axis (within 0.05 mm (0.002 in) and 0.1 degree) with the same
      outside radius (within 0.05 mm) whose end lies within 1.0 mm (0.04 in) of an end of the piece is refused, naming
      that body and the gap in mm and inches: two parts of one tube that were not joined. If the piece is meant to end
      there, send "meant_to_end": true with the export (exportPrint or printSplit data; default off). A print split
      checks the tube's two outer ends only (its own cut ends meet the other pieces on purpose).
  * A passing seam report now names every joint it walked and the step declared at it ("walked: the tongue join at
    cut 1 (exact B-rep and mesh; the bore steps ... as declared)"); before, it only counted the walks.
  * Live scripts: fusion_live_jobs can no longer leave Fusion able to crash (after the 4.26.1 run Fusion crashed five
    seconds after the script had closed its designs, in a custom-event handler opening a document): every event id
    carries a token made for that run, every handler checks a finished flag first, the clean-up removes every handler
    and unregisters every event before anything else and never touches a document, the "second design during a job"
    step opens and closes that design from the script's own Run (never from an event), and stop() does the clean-up,
    then closes the test design. fusion_live_release builds each defect as ONE body (its old "0.2 mm gap" case joined
    two tubes that do not touch, which live Fusion leaves as two bodies, so it tested nothing) and adds the two-body
    neighbour cases; its tongue-join line reads what the report says. fusion_live_persist reads the sub-component
    keep-out with findAttributes, as the add-in does. The other nine live scripts now find the add-in by its id, set
    their design to Hybrid, write a PASS/FAIL result file to the temp folder and define stop().

4.26.1 (November 24, 2026) - fixes from the first run in live Fusion
  * Every route failed live with "Select two marker lines": the route wrote its inputs to the design before it read
    the selection, and in live Fusion any change to the design (an attribute write included) clears the selection.
    The markers are now read first.
  * The release check refused a good tube ("the exact slices could not be made"): in live Fusion a slicing plane that
    misses the body raises an error instead of returning an empty section. That case is now an empty section.
  * The tube-wall finder looked only at the middle of the tube; it now tries other places along it before giving up.
  Live results on 2026-11-24 (Fusion 2706.1.17, Python 3.14): the add-in loads; jobs check ALL PASS (the job answers
  what the one-shot route does, progress in order, 176 heartbeats with the latest 0.24 s late, 12 building steps
  inside the hidden command and none outside, Stop removes what was built, a job ends when another design is opened);
  saved-state check passes except one line of the check itself; release check passes the good tube, refuses the
  0.05 mm step, and the print split's three pieces pass. Still open: see docs/ADDIN_LIVE_RUN_2026-11-24.md.

4.26.0 (November 23, 2026)
  First-live-run round (risk table of docs/RESEARCH_FUSION_ADDIN_2026-11-23.md, pass 3). Checked against stand-ins
  for Fusion's API only (tests/test_firstrun_safety.py, tests/test_live_scripts.py). FIRST_RUN.md is the step-by-step
  list for the first run in Fusion.
  One undo per tube: each building step of a job now runs inside a hidden command ("Exhaust Tuner build"), so it is one
  undo step instead of one per API call. Without the command it falls back to the old behaviour.
  Design intent: in a Part design, Stop or an error removes the bodies and features the job made (timeline items since
  the job began); in an Assembly design every build is refused at once with a plain message; a Fusion without design
  intent behaves as before. An error half way through a route or a charge-pipe build now also removes what was built.
  Documents: closing the job's design, switching away from it or another design becoming active ends the job with a
  message (ended_by "document"); switching away first cleans up in the design being left; a late event for a closed
  design does nothing. Each building step checks its design is still the active one.
  One job at a time: a second job or build while one runs is refused ("busy"). Stopping the add-in ends the running
  job, lets its clean-up run and waits for its worker before the event handler is removed and the event unregistered.
  Pipes and sweeps in a sub-component set creationOccurrence. Keep-outs picked inside a sub-component remember the
  occurrence path and come back in it after a restart.
  Live scripts: find the add-in by its id through Fusion's add-in list (or the standard folders), set their design to
  Hybrid, write a PASS/FAIL result file to the temp folder, and say how to run them; fusion_live_jobs no longer ends
  itself, checks that Stop removes a tube really built, the hidden command and a design switch.
  tests/layout_live_scripts.py puts each live script in a folder of its own name, as Fusion requires.

4.25.0 (November 23, 2026)
  Reliability round (docs/ADDIN_RELIABILITY_2026-11-23.md). Checked against stand-ins for Fusion's API only; the
  three new live scripts are the first checks to run in Fusion.
  Long actions no longer hold Fusion's main thread: auto-route, charge piping (recommend and build), clearance, the
  tack jig, the print split and the new Export for printing run as jobs (jobs.py): computing in a worker thread, the
  Fusion work one tube or part per custom event, no adsk.doEvents. Stop removes a half-built component. The panel
  must call these through hostCall to get this (see the doc's notes for the page); the direct call still works.
  Print-file release check (releasecheck.py) before every print STL/3MF: one closed shell, exact and mesh slice
  walks across every fused joint and seam edge (0.1 mm steps, 3 mm either side), slivers and short edges by joints,
  watertight edge-manifold mesh, facets for 0.02 mm, roundness, fit and keying, seam pictures. Failing files are not
  written. New: Export for printing (exportPrint), STL and 3MF.
  Keep-outs, hot marks, route records and the last clearance check are kept as design attributes and read back after
  a restart; data older than a body's last change (revisionId) is reported as out of date (savedState). A changed
  keep-out is meshed again (the mesh cache was keyed by body only).
  Bend tables print the rotation sign convention and each column's meaning; LRA, YBC and XYZ files in mm and inches.
  Tack jig: the weld gap comes from the plastic (jig.jig_gap): 15 mm (0.59 in) each side for ASA and PC, 12 mm
  (0.47 in) for PA6-CF, PAHT-CF and PPS-CF, "calculated, confirm with temperature crayons"; a narrower gap from the
  page is widened and the note says so. With no plastic named, ASA.

4.24.1 (November 21, 2026)
- Mounts: a bracket with nothing hot within the search distance now says "more than" that distance on a real
  scan too. A scan's distances are measured less its mesh tolerance, so the capped distance came back a tolerance
  under the cap and was shown as the gap (253.0 mm for a turbo 593 mm away). Found in the live run of 4.24.0; the
  route's "at least" gaps had the same comparison and are fixed with it.

4.24.0 (November 16, 2026)
  Fixes from the first live Fusion run of the turbo tools (Fusion 2706.1.17, add-in 4.23.0; docs/STATUS.md).
  Mounts: a bracket with no hot body within the search radius (4 hot clearances + 50 mm, 253.2 mm at the default
  50.8 mm) reported that radius as its distance (Fusion measured 593 mm, the add-in said 253 mm). Now hot_gap_mm is
  None and hot_gap_over_mm gives the radius, to be shown as "more than 253.2 mm"; the same for the ordinary gap
  (gap_mm / gap_over_mm). The clear/not-clear flags were right and are unchanged.
  Turbo manifold: in the live scene the runners came out 275 and 335 mm against 380 mm. Not a turbo-glue defect: the
  stand-in reproduces Fusion's lengths to the micrometre, and with 71.4 mm (2.81 in) bends between ends only 216 to
  237 mm (8.5 to 9.3 in) apart no runner that does not loop is longer than about 307 to 354 mm there (a whole loop
  adds 449 mm). The router now also tries whole-route shapes (a bow, a bump, an S, at the target length) when its
  zig-zags fail, and when a runner misses its target because of this says so in its row, and the manifold's message
  says it in one line with what to change (move the turbine flange marker further out, a tighter bend, a shorter
  length). Each route row now carries its clearance slacks and what the length stage tried.
  Test this intake (CFD): a mouth lip whose face is not a torus is read from the probed section as the radius it is
  (a 3.5 mm lip read as 3.5 mm); a straight flare whose fitted rim radius is under 0.5 mm (0.02 in) is said as a
  chamfer with a square rim, with its measured section points, instead of "a 0.26 mm lip radius"; the reply carries
  the mouth's measured section and the body's face types by position along the tube.
  Print split: the folder the STLs go to can be set by a script (cadtools.PRINT_DIR); the live test scripts now write
  to a temporary folder and remove it.

4.23.0 (November 13, 2026)
  Turbo manifold: "Route the manifold in Fusion" routes equal-length runners from the port markers (in cylinder
  order) to one turbine-flange marker, or one per scroll for a divided housing, with the page's tube, bend radius
  and hot clearance. The wastegate branch is not routed. Not run in live Fusion yet:
  tests/fusion_live_turbomani.py is the check to run first.

4.22.0 (November 12, 2026)
  Charge piping from a scan: mark the scan as a keep-out (and hot bodies), select a marker at each pipe end, and
  "Recommend piping" ranks routes built from stocked bend radii by estimated pressure loss; "Build the chosen pipes"
  builds them with a cut list. Mounts: place a part (or a stand-in box or cylinder), pick pairs of points on the part
  and the chassis, and "Build" makes the brackets the page's Mounts designer sized, with clearance and socket-access
  checks. "Test this intake (CFD)" has a mouth choice: flange, free-standing or auto. Neither new tool has been run
  in live Fusion yet: tests/fusion_live_chargeroute.py and tests/fusion_live_mounts.py are the checks to run first.

4.21.0 (November 11, 2026)
  "Test this intake (CFD)" takes more real intakes as they are: a bore that changes size more than once (a reducer
  mid-run and the cone to the throttle bore, or any number of cones one after the other) goes to the CFD case as the
  generator's list of diameter changes, each from the bore before it, with measuring planes at each reducer's ends
  and at the throttle cone; a mouth flare that none of the fitted shapes (lip, elliptical bellmouth, straight flare)
  matches within 0.15 mm (0.006 in), or 5 % of the flare's height, is sent as its measured profile (the probed
  points); and the mouth can be tested standing in open air (data mount: 'free') as well as flush in a plenum wall
  ('flange', the default; 'auto' picks free when no other body is against the mouth face). A cone that runs into a
  bend (the throttle cone starting in the last bend, say) is now read and run as it is instead of refused.
  See TEST AN INTAKE TUBE IN CFD below.

4.20.0 (November 11, 2026)
  Round parts come out round. A printed reducer came out "not perfectly round" in its taper: Fusion's 'high' mesh
  preset sets the surface tolerance from the part's bounding box (box diameter / 8192), which leaves about 80 flat
  facets round a 100 mm (3.94 in) tube 300 mm (11.8 in) long, and about 60 round a 95 mm circle on a bigger part.
  Every STL the add-in writes is now meshed to a 0.01 mm (0.0004 in) chord error (surface tolerance 0.001 cm, and
  for the print split's pieces the largest angle between adjacent vertex normals that holds the tube's outside to
  the facets it needs: 158 round a 100 mm circle), and is then measured by roundcheck.py: the verdict, and any
  section that fails (where along the tube, its size, its facets, its deviation and chord error, in mm and inches),
  is in the result. A piece that fails says "Do not print this file as it is" and the panel shows the note as a
  warning. The CFD STL export (Export the STL from Fusion) is meshed to 0.01 mm too (it was 0.05 mm) and its note
  gives the same measurement for anyone who prints it. A boom tube piece between two round sections is now revolved
  (exactly round) instead of lofted; flat-oval pieces are lofted as before, and the loft is kept as the fallback if
  Fusion refuses the revolve. roundcheck.py also runs on its own on any STL: see ROUNDNESS CHECK below.
  "Test this intake (CFD)" reads real intakes: the bore is probed from the centreline (so beads, hose barbs and a
  filter cuff on the outside do not matter) and the tube may end in a cone to the throttle bore (even one joined on
  past the Pipe path), have a reducer mid-run, and have a rolled lip, an elliptical bellmouth or a straight flare at
  the mouth. With a throttle cone the panel gives the loss at the end of the constant tube, at the throttle face and
  at the tract end (half a tube bore past the throttle face, as the Intake tab's own CFD case measures), and "Use this
  tube in the Intake tab" also fills the throttle bore and the mouth. See TEST AN INTAKE TUBE IN CFD below.

4.18.0 (November 10, 2026)
  "Test this intake (CFD)" on the Intake tab: select an intake tube in the model, click once, and the pressure drop
  at its far end comes back in the panel (inH2O, Pa and kPa, the loss coefficient, the tab's own 1-D figure for the
  same tube beside it, the mesh size and the run time). The tube is read from the model (tubecfd.py) and run on the
  Exhaust Tuner program's own OpenFOAM (foamrun.py); "Use this tube in the Intake tab" fills the tab from it. See
  TEST AN INTAKE TUBE IN CFD below.

4.15.1 (November 6, 2026)
  The Sound tab's "Save the last sound (WAV)" saves through Fusion's file dialog (saveBase64). The panel's sound
  estimate also runs at no load (a free-rev hold), and "Hear a misfire" can stop any cylinder on a Headers layout.

4.15.0 (November 5, 2026)
  The panel runs OpenWAM itself (hostrun.py): "Run in OpenWAM on this PC" on the 4-Stroke and Two-Stroke tabs,
  the Muffler designer's check, the dyno fit and the header optimiser now work inside Fusion, and the results go
  straight into the tables and the Sound tab, with no case to save, run by hand or load back. Runs go to
  Documents\Exhaust Tuner\runs. OpenWAM is taken from engines\openwam\OpenWAM.exe in this folder, else the Exhaust
  Tuner program's copy, else one on the Desktop, in Downloads or in Documents; "Find OpenWAM.exe" in the panel
  points to any other. The Sound tab's estimate and "Hear a misfire" need no OpenWAM at all.

4.14.1 (November 5, 2026)
  Chamber baffles are cut to the chamber's bore (a line-on-line fit for welding in) instead of reaching
  0.5 mm into the shell wall, and the gas volume the chamber reports now takes the baffles off. Checked
  live in Fusion (tests/fusion_live_chambers.py): the plain, baffled and reverse-flow chambers, every
  body's volume against its section, the tubes and baffles clear of each other and the gas reported.

4.14.0 (November 5, 2026)
  Build the reverse-flow chamber: a round or flat-oval case with both tubes through one end plate
  (the Mufflers tab's reverse-flow layout), as a shelled extrusion, two cut holes and two revolves.
  Build the expansion chamber: an inline chamber with extended inlet and outlet tubes from the
  Mufflers tab (Munjal's double-tuned layout with the tab's Set button), three sketch-driven
  revolves along one marker on the pipe's centreline; clearance against the keep-outs.

4.13.1 (November 3, 2026)
- Starts with Fusion: the add-in is set to run on startup, so after the Windows program installs it
  there is nothing to switch on. (Untick "Run on Startup" in Utilities > Add-Ins to stop that.)

4.13.0 (November 2, 2026)
- Faster: the router runs in a Rust core, et_core.dll, which the Windows program installs next to
  the add-in. It is the router's own search, fit and clearance check rewritten line for line, and
  it gives the same routes to the last digit (tests/test_native.py checks every query, fit, search
  and whole route both ways), as long as the Python run is not stopped by the route's time limit
  (40 s a tube unless set): the 75 cm pipe below takes the Python 77 s, so at the default limit the
  Python router stops early with the best route it has by then, where the core finishes the search.
  On the test scenes, Python before and now:
    a pipe round a block                      2.4 s    0.05 s
    a 75 cm pipe off a port, under a shelf     77 s    0.8 s
    a four-primary header with a collector    137 s    1.0 s
    the scan fit under a J-pipe or Helmholtz   0.6 s    0.02 s
  Placing parts along a route, the collector check and the scan-to-tube gap check send their points
  to the core in one call too. Without the DLL (on a Mac, or a folder copied without it) the add-in
  runs its Python as before: the same answers, slower. The route report ends with which ran: "Rust router
  core", or "Python router" and why.
  Windows keeps a loaded DLL open until Fusion quits, so the add-in loads a copy of et_core.dll (in
  the "native" folder beside it) and an update can always replace the installed one. After an
  update, restart Fusion to load the new core; if an older one is still loaded the route report says
  so and the Python router runs.
  The core checks what it is given, and a fault inside it comes back to the add-in as an error
  instead of stopping Fusion. If one of its calls ever fails, that work and everything after it
  runs in the add-in's Python instead (a tube that was part way through is laid out again from the
  start, all in Python), with the same answers, and the route report says "Python router (the Rust
  core failed: ...)" with the reason until Fusion is restarted.
- Fixed: a pipe with a length target could fail ("Length is ... the target is ...") when the widest
  corridor's clear route came out longer than the target: only that route was fitted to length, and
  the fit can add length but not take it away. A route too long for the target now leads on to the
  narrower corridors; the clear routes no longer than the target are fitted to length first (the
  longest of them, needing the least added), the next only when one does not fit. The choice no
  longer depends on how long a search took, so a slow computer and a fast one give the same route.
- Fixed: a trial centreline that folded back on itself during the fit (no length, so no points to
  check along it) gave the fit a shorter list of numbers than the trial before; the fit then compared
  numbers that did not belong together, or stopped with an error. Zeros now stand in for the missing
  points, in the Python router and the core alike.
- The core's sin, cos, tan and acos come from the same C library Python's math module uses (on
  Windows the Universal C Runtime), also when the DLL is built with MinGW or zig instead of Visual
  C++: MinGW's own maths differ from it by a unit in the last place now and then, which was enough
  for a route through the block scene to come out a little different from the Python one.
  tests/test_native.py passes with such a build on Windows, run in Fusion's own Python.
- Fixed (found running the drone parts in Fusion itself): a J-pipe whose route had no room for its
  bends, so they overlapped, made a centreline that folded back through itself, and Fusion stopped
  with a sweep error; the router can also leave a bend a fraction of a millimetre long at a corner,
  which Fusion will not sketch. A bend that small is now part of the straight around it, and a route
  whose bends overlap is refused with how far, and what to change (end marker farther away, a smaller
  bend radius or a shorter target length).
- Fixed (also found in Fusion): a J-pipe the same size as a main pipe read from the scan was left
  square ("the branch is wider than the main pipe"). The cylinder fitted to a scan is never exactly
  square to the marker, so one side of a same-size branch passed a hair beside the main pipe. A side
  that passes within the same-size allowance (1 % of the radius, at least 0.5 mm) is taken as
  touching it; one leaning farther across is left square with that reason, not "wider".

4.12.0 (November 2, 2026)
- New: drone-fix parts, all from the Mufflers tab.
  J-pipes (built along a path or auto-routed) get a flat cap plate on the far end (the J-pipe
  cap plate on the tab, 1/8 in by default; its inside face sits on the tube's end, so the inside
  length stays the cut length) and their tee end coped to the main pipe: the fishmouth is cut
  to the main pipe's outside and joined to the tube, and a hidden "tee hole (cut tool)" body is
  left for the hole: Combine > Cut the main pipe with it, Keep Tools off. The report gives how
  deep the fishmouth runs at its sides and the tube's cut length at its longest side.
  "Build the Helmholtz can": draw a short sketch line on the main pipe's outside where the neck
  tees in, pointing the way the neck goes, select it and press the button. It builds the neck
  (the tab's ID, length and wall, coped to the main pipe the same way) and the can along it: the
  tab's can (inside diameter) with its wall and end plates, its inside length set so the gas
  round the neck is exactly the tab's volume, also when the neck runs into the can (the can
  grows by the neck's outside area times that length, over the can's area). With the scan set
  as a keep-out it checks the can's clearance. The panel reads the built can back as the
  frequency it tunes to, with the tab's own formula.
  The main pipe comes from its outside face (Ctrl+click it with the marker or path), else from
  a solid the marker sits on, else from the scan: a cylinder fitted to the keep-out scan round
  the marker (all five numbers of the cylinder, so a marker a little off the surface or off
  square is fine; it is refused, and the end left square, when the scan there is not a round
  pipe or shows too little of the way round it). A marker drawn off square, or a lateral, is
  fine: the tube's first part, which runs inside the main pipe, is cut to it too, and the hole
  tool runs as far up as the wall does. A branch wider than the main pipe, one running along it,
  or a marker pointing into the main pipe is left square (the Helmholtz can is refused) with the
  reason. A branch the size of the main pipe (the tab's default J-pipe) meets it tangentially at
  the tips of the fishmouth, and its bore meets the main pipe's bore the same way at the sides of
  the hole; the last 2.5 mm of those tips is left off, ending in a small flat: finish them by
  hand. A size read from a scan a hair under the branch's is taken as the same size.
  The main pipe is the round face the marker sits on: a flange or slip-joint end on the same
  axis is not taken for it, and a selected face away from the marker is not used.
  The can, the neck and the cap are sketch-driven revolves; the coped piece and the hole tool
  are fixed bodies cut from the main pipe's shape.
- Fixed: two fallbacks that were called but never written. When Fusion refused the parametric
  merge collector or a part's outline, the route stopped with an error after building the
  tubes; now the collector and the part outlines are added as fixed bodies, as the message
  always said. A part's outline now keeps an offset inlet or outlet on its own port (the
  outlet stub was centred on the case), and a half-made part is removed before its outline is
  added. Bodies added as fixed bodies are now named after the base feature is closed (a name set
  while it is open came back as "BodyN").
- Tests: tests/test_drone_parts.py (the geometry against closed-form and brute-force answers,
  the scan fit), tests/test_drone_fusion_mock.py (the builders against a stand-in for Fusion's
  API that records what they ask for) and tests/fusion_live_drone_parts.py, to run inside
  Fusion: it builds each part in a throw-away design and checks it in Fusion's own numbers.

  "Build the expansion chamber": draw one sketch line along the pipe's centreline where the chamber's
  near end plate goes, pointing the way the gas flows. Sizes come from the Mufflers tab (pipe inside
  diameter and wall, chamber inside diameter and length, the inlet and outlet tube extensions, the
  chamber wall, and the Mufflers tab's baffle count and hole); sketch-driven revolves in one component
  (shell with end plates, inlet tube, outlet tube, a washer per baffle spaced evenly between the tube
  mouths), each stub 2 in past the plates. The straight-through layout only: the reverse-flow
  chamber's pipes sit side by side and are not a revolve.

  "Build the reverse-flow chamber": the layout of most chambered street mufflers, inlet and outlet
  side by side through one end plate, the far plate blank. Draw one sketch line along the case's
  axis from the middle of the pipe end plate's outside face, pointing into the case; the tubes sit
  either side of it across the case's width (the longer way of a flat oval). Sizes from the Mufflers
  tab with the reverse-flow layout: the case is round (the chamber bore) or a flat oval of the same
  inside area at the cut-file height, the tubes run in by the tab's inlet figure at OD + 12 mm
  centres. Built as a shell (outer extrusion, inside cut away between the plates), two holes cut
  through the pipe plate, and the two tubes as revolves. Gussets are yours to add.

4.11.1 (November 2, 2026)
- Fixed: "Auto-route the J-pipe through the scan" (Mufflers tab) dropped the J-pipe's cut
  length, so the tube came out at whatever length fit between the two markers and missed the
  drone frequency. The route now comes out at the cut length (pipe wall to cap). Put the start
  marker on the main pipe wall where the branch tees in, pointing away from the pipe, and the
  end marker where the cap goes, closer than the cut length in a straight line. If the markers
  are too far apart for that length, it says so and flags the route instead of passing it.
  It still builds an open tube: weld a cap on the far end.
- New: on the Mufflers tab, a measured or built path shows how far it is from the cut length
  and the frequency it tunes to as a J-pipe (the tab's own quarter-wave formula, inverted).

4.11.0 (October 31, 2026)
- New: "Export the STL from Fusion" in the Headers tab's exhaust component CFD section. Model
  the gas space inside the part as one solid body with every opening capped by a flat face,
  select the caps in the order the page lists (inlet1, inlet2 ... then outlet) with
  Ctrl+click, press the button and save the file next to design.json. Every face of that
  body is written from Fusion's own triangulation (0.05 mm surface tolerance), the caps
  under their names and all other faces as wall, as one ASCII STL in millimetres - the form
  the case generator (intake_cfd.py) reads. The Windows program takes the same file
  ("STL of the part, to run on this PC"). Earlier page text said the add-in already did
  this; it did not until now.

4.10.0 (October 30, 2026)
- New: "Lay out 180-degree headers (V8 template)" on the Headers tab (route mode 'bundle180',
  templates.py). Select the eight port markers in cylinder order (1 to 8), then the two
  collector markers (either order). The template is the LS3 plan built by hand on October
  30: each collector takes the cylinders that fire 180 degrees apart (alternate cylinders in
  the firing order), the front and rear tube of each bank stay on their side, the two middle
  tubes cross under the bellhousing on two levels, and every tube is trimmed to one length
  (the longest minimum, or the target you enter). Checked numerically against the keep-outs
  and tube to tube; bends overlapping, gaps under your rule and near pairs are reported.
  Tubes into one collector close to touching over the jog into the slots (tack them). The
  bay frame comes from the markers (front = cylinders 1-2 side, up = the model's up axis),
  so the engine can sit anywhere in the model. The template fits a 90-degree cross-plane V8
  in a front-engine bay; other orders raise a clear error.
- Unequal-length headers: the header route accepts targets_mm, one centreline length per
  port marker in selection order (router.route_header spec['targets']); each primary is
  routed to its own length and the result lists the lengths and the largest miss.
- saveFiles now writes sub-folders (a CFD case: name/system/controlDict) and the exec bit
  for Allrun/Allclean, so the page's "Save in Fusion" works for OpenFOAM cases.

4.9.1 (October 30, 2026)
- Fix: building a route inside a new component failed in the current Fusion build
  (Path.create wanted the curve in its occurrence context: "InternalValidationError
  getObjectPath", after which TemporaryBRepManager also failed until the command ended).
  The sketch path and the wire fallback now use the occurrence proxy.
- Fix: a CAD-library model imported for a fitting came back named "BodyN" (the name set
  while the base feature was open did not stick); it is named after finishEdit now.
- When the real CAD model is imported, the round footprint outline is hidden (turn it on in
  the browser to see the clearance it was checked with) and the MAF note keeps the import note.
- Router: route_header() can share one tube set between headers (spec['tubes'],
  spec['owner_base']) and take a routing order (spec['order']), for 180-degree pairs.
