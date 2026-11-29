# Cone Builder, round one (2026-11-29)

The owner bought another exhaust design program ("the reference program" here) and asked for all of its function in
Exhaust Tuner. This round builds that as a separate module and a standalone page, clean-room: from a list of what the
reference program does and its English screen texts, never from its code, files or data. Our wording, our maths, our
data (the bend list comes from our own Parts tab). `web/index.html` was not edited; `web/cone/INTEGRATION.md` says how a
later round adds the module as a tab.

Open `web/cone/cone_builder.html` from disk in a browser: it works offline.

## What was built

| File | What it does |
|---|---|
| `web/cone/cone_core.js` | Parts and frames, the chain in 3D, definition groups to parts (by number or length, straight or spline, linked and locked), every part operation (split, combine, equalize, even out diameters, set and nudge values, lock, reset, mirror, add, remove, cone to bend and back, a library bend, line up seams, change apart from the rest), undo/redo as a stack of states, exact volumes, start position from three points, the parts-with-frames JSON for the Fusion add-in |
| `web/cone/cone_flat.js` | Exact flat patterns of cones and cylinders cut by two planes, on the neutral line, with allowances, marking side, resolution, longest line piece, quarter ticks; warnings |
| `web/cone/cone_font.js` | Our own single-stroke font (digits, A to Z, a to z, `- _ . / # , : + = ( ) ° ?` and space) on a 4 x 6 grid |
| `web/cone/cone_export.js` | Part codes (ten templates and manual), file names, DXF R12 (a file per part or one sheet, CUT and MARK layers, colour index 1 to 7, mm or inch header, closed polylines, the code as text or as strokes), SVG at 1:1, a PDF writer of our own (vector, 1:1 on A4, A3, Letter, Tabloid, tiled with overlap and crosses, a check square on every page, info line, black lines), a store-only ZIP with CRC-32, .xlsx, CSV |
| `web/cone/cone_doc.js` | The production document: sheet-metal cones list, tubes / pie cuts / bends list, order list of bends, tube-bending table; HTML, PDF (with flat-pattern pictures and project pictures), .xlsx, CSV; both units |
| `web/cone/cone_calc.js` | Two-stroke tuned length and the rpm it tunes (the page's own formulas, checked equal), volume with and without the port, seven templates, the import hook for the other tuning program's files |
| `web/cone/cone_view3d.js` | Our own WebGL 3D view: tube surfaces, picking by ID colour, orbit / pan / zoom, orthographic or perspective, front / top / right / iso, a grid with a scale bar in both units, wireframe, opacity, section colours, part numbers, centreline, wheel editing after a key, change apart from the rest, start from three clicked points, pictures, scans (lighter while moving), collision colours, a loaded path |
| `web/cone/cone_scan.js` | STL scans (binary and ASCII), placement (move, turn, scale), measuring, scale to a known dimension, a lighter copy for drawing, a uniform-grid distance query, collision states against scans, a comparison design and this design's own non-neighbouring parts |
| `web/cone/cone_path.js` | Paths: the centreline saved as points, read back (mm or inches), cones aligned to a path or laid on another design's path from a marked cone, with the largest deviation |
| `web/cone/cone_bends.js`, `bends.json`, `bends_data.js` | The bend library (1,065 bends from our Parts data) and its filters; own bends |
| `web/cone/cone_builder.html` | The standalone page: definition, parts, 3D view, flat pattern, side view, chart, calculation, templates, export, production document, scans and collision, paths and pipes, bend library, settings; project save and open; dark and light; works at phone width |
| `web/cone/INTEGRATION.md` | How to add it to `web/index.html` as a tab, and what the add-in needs |
| `tools/cone/check_names.js`, `page_fn.js`, `extract_bends.js` | The merge check (names, comments); loading the page's own functions into Node for the agreement checks; making the bend list |
| `web/tests/cone_*.js` | The checks below |

## Conventions

![The part conventions](cone_builder_conventions.svg)

- Lengths in mm in the data (every number on screen is shown in both units), angles in degrees.
- A **joint** is the face between two parts. Its frame: the normal `n` (along the flow) and two directions `u`, `v = n x u`
  in the face. The design's start frame (the flange face) is the first joint; part `i` lies between joint `i` and joint
  `i+1`, so each part starts on the last one's end face.
- **Rotation** turns `u` about `n` by the right-hand rule (clockwise looking along the flow) to the tilt direction `t`.
- **Angle 1** (`a1`): the part's axis leans from the start face normal toward `t`. **Angle 2** (`a2`): the end face normal
  leans a further `a2` toward `t`. Both cuts tilt in one plane, the plane of `n` and `t`, so one rotation per part is
  enough. In the part's own axes (Z along the axis, X = `t` made square to it, Y = Z x X) the start face is the plane
  `Z = X tan(a1)` and the end face `Z = len - X tan(a2)`; the X side is the short side (the inside of a bend).
- The end joint is the start joint turned rigidly by `a1 + a2` about `n x t`: a following part with rotation 0 keeps
  turning the same way (a flat bend); rotation 180 turns back (an S). Two angled faces meeting make a kink of
  `a2 + a1` (the next part's angle 1): that is how a bent chamber is built from cones.
- **Length** is along the axis between the two face centres; **d1** and **d2** are square to the axis at those centres.
- **Seam**: the angle round the axis from local X, the same sense as rotation, -179 to +180.
- A **mandrel bend** (angle `A`, centreline radius `R`) is placed as `a1 = a2 = A/2` and `len = 2 R sin(A/2)`: its chord.
  Its ends are square to its own arc, so the chain is the same as for the arc. A negative angle is stored as the
  positive one with the rotation turned 180 degrees.
- **Sizes entered** are inside or outside of the sheet. The neutral line (mid-wall) is half the thickness away, square to
  the surface: `(t/2) / cos(b)` in radius on a cone of half angle `b`. Tube parts and bends take their own wall.

## The maths, in short

- **Flat pattern** (`cone_flat.js`). A generator at angle `phi` (X = r cos phi) meets a cut plane where z is linear in
  itself, so in closed form: `z0 = r1 c T1 / (1 - k c T1)`, `z1 = (len - r1 c T2) / (1 + k c T2)`, `c = cos phi`,
  `T = tan(angle)`, `k = (r2 - r1)/len`. A cylinder unrolls to `(r (phi - seam), z)`; a cone about its apex: a point at
  radius `r` lies `r / sin b` from the apex at angle `(phi - seam) sin b`. Lengths and areas on the surface are kept. The
  pattern opens at the seam; outside face up has `phi` increasing to the right with the flow up. The length allowance
  is the exact development of the surface carried on past each cut; the circumference allowance (a total) carries
  each cut edge on round the part by half of it either side and joins the ends straight.
- **Volume** (`coneVolume`): divergence theorem with the origin at the start face centre, which lies on the start plane,
  so that face adds nothing: `V = (1/3) [lateral integral of P.n dA + (distance to the end plane) x (end face area)]`.
  On `r = r0 + k z`, `P.N dphi dz = r0 (r0 + k z) dphi dz` exactly, so the lateral term is one integral round the
  axis of a closed form; the end face area is a loop integral of `P x dP/dphi` with `dP/dphi` in closed form. Both are
  periodic and smooth: the trapezoid rule on 2,048 points is exact to rounding. Bends: Pappus, `pi r^2 R A`.
- **Tube-bending table** (`cdBendTable`): the centreline as straights and bends; each bend's point is where the
  extended tube axes meet, `start + R tan(A/2)` along the incoming tangent; a kink (two straight parts at an angle) is
  listed with CLR 0 at the joint centre; a bend of 180 degrees or more is split into `floor(A/180) + 1` equal partial
  bends. Straight before = tangent point to tangent point; plane rotation = the turn of the bend's plane from the last
  one's about the tube. Developed length = straights + arcs.
- **Path alignment** (`cpAlign`): each cone ends on the path at its own length from its start (the first crossing of a
  sphere of that radius with the path beyond the last point used), so every cone ends on the line with its length
  kept. Each joint face then lies in the plane of its part's start-face normal and axis (the one-rotation rule) as near
  the mitre direction (half-way between the two axes) as that allows; angles and rotations follow from the faces. A
  chain longer than the path carries on along the path's last piece, extended straight.
- **Collision** (`csCollide`): a uniform grid of the scan's triangles; each part's outside surface sampled about every
  4 mm, each sample's nearest triangle searched shell by shell through the grid and the distance signed by that
  triangle's normal (behind the surface is inside the model: a touch); the scan's vertices are also tested against each
  part's exact surface (a vertex inside the tube is a touch). Part to part: the exact signed distance to the other part's
  surface (cones in their own axes, bends from their arc). Red: touching or inside (0.05 mm or less); yellow: closer than
  the clearance. Neighbouring parts of one design are never checked against each other.

## Checks and results

Every check runs as `node web/tests/<name>.js` from the worktree root and prints PASS or FAIL per check and a count.
All pass: 379 checks.

| Check | Count | What it shows |
|---|---|---|
| `cone_core` | 83/83 | Pie-cut chains of 3, 6 and 11 pieces turning 90 deg on 150 mm CLR end at (150, 0, 150) within 1e-6 mm (the brief asks 0.01), pointing +Z, every weld on the circle; one 90 deg bend the same; an S; four bends with rotations 0/90/90/90 end at (100,0,100), (100,-100,200), (200,-200,200), (300,-200,300) (worked by hand: the right-hand rule about +Z takes -X to -Y); groups to parts (by number, by length, minimum length, spline through the group ends without overshoot, locked parts stop a regeneration, angles kept, hand-added bend kept in place, across groups); split + combine gives the same cone and design back; combine in one plane exact; equalize keeps total length, end angles, the sum of joint angles, end diameters, gives equal lengths and joint angles (also with the ends shared out); linearize; set length shared; minimum length refused; lock refuses; reset; mirror twice = the same design, once = every joint and seam reflected; to bend and back in place; add + remove; aim; seams lined up to 0.01 deg; free change keeps the rest put (length +15 mm: the pipe end unmoved; a 3 deg kink in a flat chain: end unmoved); undo/redo round-trips all 15 operations and the whole stack; volumes: square frustum = `pi L (r0^2 + r0 r1 + r1^2)/3` to 1e-9, a cylinder cut at 20 and 35 deg keeps `pi r^2 L`, three cut cones against 200,000-slice integration (cross-sections are disks between two chords, closed form) within 2e-5; outside sizes; a bend by Pappus; circle through three points; start from points, flip, move; add-in JSON chains up |
| `cone_flat` | 43/43 | (1) square cone: arc radii 206.4314 / 407.9879 mm and sweep 44.6525 deg equal to the page's `coneFlat` (loaded out of index.html in Node) to 1e-9 and to the textbook arc formula; with the raw sizes the page's radius is 0.0376 mm shorter, exactly its radial wall offset against our offset square to the surface. (2) cylinder cut 15, 30, 45 deg: the edge is `r tan(a) cos(phi)` to 1e-14 mm, the length pi d. (3) five parts (opening and closing cones, a cylinder, 300 mm long ones, cuts both ways, seams anywhere) rolled back on the cone in 3D against the plane/cone crossing found by bisection: edge points within 1e-11 mm, segment middles within 0.0003 mm of the plane at 720 points (the brief asks 0.02); each opens at its seam. (4) pattern area against a separate surface integral (bisection bounds, Simpson) within 1e-6 % (the brief asks 0.1 %). (5) each edge's length in the flat against the 3D cut curve within 1e-5. Allowances, longest piece 1.5 mm, inside face up = mirrored, ticks, no pattern for a bend, the three warnings |
| `cone_export` | 57/57 | Font: every required glyph, on the grid, strokes, width, rotation, centring. Codes: all ten templates (`04`, `04_B`, `CB7 04`, ... `CB7 Pos04_B`), empty code or index drops out, manual; file names. DXF: per part and one sheet, mm and inches, text and strokes: a reader in the test gets back the same closed cut outlines, marks, codes, layers, colours and units header. SVG sized in mm. PDF on A4, A3, Letter, Tabloid: the cross-reference table re-parsed (every entry points at its object, every stream length right), page sizes in points, the 100 mm check square 283.465 pt on every page (4 in = 288 pt in inches), tiles cover the sheet with 15 mm overlaps, a point at exactly 72/25.4 pt per mm, black lines. .xlsx: every zip entry's CRC-32 right by an independent bitwise routine, the test sentence's CRC 414FA339, numbers and escaped UTF-8 text. CSV quoting. (Outside the repo, `qpdf --check` finds no errors and pypdf and openpyxl read the files.) |
| `cone_doc` | 25/25 | The three-bend tube below against the hand calculation: points, radii, angles, straights, plane rotations, developed length by two routes; a 180 deg bend split into 1a and 1b, 270 deg into two of 135; kinks of 10 deg listed with CLR 0 at the joint centre; pie-cut long and short sides `L +- r (tan a1 + tan a2)` and where the short side is from the seam; lists, order list, changed library angle flagged, HTML in both units, .xlsx, CSV, PDF with flat pictures and a JPEG picture |
| `cone_calc` | 24/24 | Our single-stage and Blair formulas against the page's `calcTwo` and `calcTwoBlair` (loaded out of index.html) on three cases each: every section to 1e-9; the Blair template tunes back to its rpm; volumes with and without the port; all seven templates make valid parts; the pie-cut template closes; the mandrel template is the three-bend tube; the stations parser; the import hook asks for a sample |
| `cone_page` | 37/37 | The page in Chromium: no errors; pick, split, undo, redo, Ctrl+Z; Shift-pick and equalize; an angle typed and undone; Make parts refuses hand-changed sections and says which; a longer section remade; inches first with mm beside; flat, side, chart, calculation tabs; side view as DXF; DXF sheet and a zip of twelve PDFs; production PDF and .xlsx; a template and Undo; save, new, open gives the same project; dark theme; at 400 px no sideways scroll on five tabs |
| `cone_view3d` | 19/19 (20 with screenshots) | The WebGL view draws; a click picks part 5 by ID colour; A + two wheel notches add 0.5 deg to both cuts and the table follows; Ctrl+Z twice restores; R + wheel 5 deg, Shift 1 deg; Esc then the wheel zooms; L + F + wheel lengthens part 5 while the next part takes it up and the pipe's end stays (0 mm); views, wireframe, orthographic, opacity; the grid in both units; numbers; a picture kept as JPEG; three clicks set the start, D + wheel moves it 1 mm, Ctrl+Z restores |
| `cone_scan` | 29/29 | STL binary and ASCII round trips, a bad file refused, the model kept as base64; placement, measuring, scale to a dimension keeping the first point; the grid's nearest triangle equals brute force on 300 points; a 100 mm cube at 0, -6 (into the tube), 3, 4.9, 5.2 and 20 mm from a 76.2 mm tube with 5 mm clearance: touch, touch (-5.9 mm), near (3.000), near (4.900), clear (5.200), clear; a wall through the tube with no vertex inside it: touch; a scanned tube alongside at 0, 2, 12 mm; a hidden model left out; a comparison pipe at 0, 3, 8 mm; a U-bend's legs 43.8 mm apart against 50 and 40 mm clearances; bend signed distances; the lighter copy |
| `cone_refs_ui` | 8/8 | The scans tab in Chromium: STL loaded, listed and drawn; the belly 2.2 mm from the box is yellow, the counts in the status line; Page Down moves the scan 5 mm and the belly touches; two clicks measure 100.00 mm in X; two clicks scale the scan to 300 mm |
| `cone_path` | 18/18 | A bent chamber aligned to its own exported path: joints move 8e-7 mm (the brief asks under 0.01), lengths kept exactly; cones on a 90 deg arc end on it (deviation 0) and run on along its extended last piece, rotations 0 or 180, equal kinks cut as mitres; twelve cones on a helix, all valid; laid on another design's path from part 4, parts 1 to 3 unchanged; a bend and a locked part refused; a path in inches read in mm |
| `cone_paths_ui` | 12/12 | Pipes and paths in Chromium: a copied pipe offset 160 mm shown as the comparison in the side view, chart and 3D view; path saved, loaded, drawn; align to its own path moves nothing; pipe 2 laid on pipe 1's path from a picked cone with the report; Undo |
| `cone_bends` | 20/20 | `bends.json` equals a fresh extraction from index.html; `bends_data.js` holds the same; a JMD bend as listed in the Parts data; filters by 10 %, angle, material, words; own bends first and checked; a library bend keeps its id, a changed angle is flagged; own bends kept in the project; the tab: list near the picked part, Use, the flag and back to the library angle, an own bend added |
| `cone_names` | 4/4 | No function name twice across the Cone Builder files, none clashing with `web/index.html`, every `//` comment alone on its line |

Screenshots of the page at desktop and 400 px width in both themes, and of the 3D view, were taken by `cone_page.js`
and `cone_view3d.js` (give a folder as the second argument) and looked at; they are not kept in the repo.

### The three-bend tube by hand

A 50.8 x 1.65 mm tube from (0, 0, 0) along +X, the start frame's `u` = +Z (so `v = n x u` = -Y): 200 straight; a 90 deg
bend on 100 CLR, rotation 0; 150 straight; 90 deg on 100 CLR, rotation 90; 100 straight; 45 deg on 150 CLR, rotation
-90; 120 straight.

1. Straight to (200, 0, 0). Bend 1 turns toward `t = u` = +Z. Its meeting point is `R tan(A/2) = 100` further along X:
   **(300, 0, 0)**. It ends at (300, 0, 100) heading +Z; the frame turns with it: `u` = -X, `v` = -Y.
2. Straight 150 to (300, 0, 250). Bend 2, rotation 90: `t = v` = -Y. Meeting point 100 further along Z:
   **(300, 0, 350)**; plane rotation from bend 1: +90. It ends at (300, -100, 350) heading -Y; now `u` = -Z, `v` = +X.
3. Straight 100 to (300, -200, 350). Bend 3, rotation -90: `t = -v` = -X. Meeting point
   `150 tan 22.5 = 62.132` further along -Y: **(300, -262.132, 350)**; plane rotation -90. It ends at
   `(300 - 150 (1 - cos 45), -200 - 150 sin 45, 350)` = (256.066, -306.066, 350), heading (-0.7071, -0.7071, 0).
4. Straight 120 to the end: **(171.213, -390.919, 350)**.

Developed centreline: 200 + 150 + 100 + 120 = 570 straight, plus `100 pi/2 x 2 + 150 pi/4` = 431.969 of arc:
**1001.969 mm**. From the points alone: legs 300 + 350 + 262.132 + 182.132 = 1094.264, less `2 R tan(A/2)` at each bend
(200 + 200 + 124.264) = 570, plus the arcs = 1001.969. The table gives exactly these (`cone_doc` checks 1 to 7).

## Not done, or only in part

- **The other tuning program's export files.** The reference program reads them; we do not know the format.
  `ConeCalc.importForeign(text, name)` is the hook and the page has a "Read another program's file" button that says
  plainly the format is not known yet. **The owner can send a sample file** and a reader will be written for it.
- **Export folder and "open the folder after export".** A browser page saves to its downloads; in the app the host's
  file call would choose the folder. The host and the add-in save text today; PDFs, spreadsheets and zips need a binary
  save there (INTEGRATION.md).
- **The bend library holds 1,065 bends**, not the "about 2,000" the brief expected: that is everything in our Parts data
  that can be placed (229 bends with part numbers from the Parts tab, 3 from the stock list, 833 size/angle rows of the
  availability table naming the suppliers that sell them; 5 availability rows with no angle are left out).
- **Moving a scan by dragging it with the mouse**: scans move by typed values, the arrow keys, Page Up/Down, `[` `]`,
  and H / V / T with the wheel; not by a mouse drag.
- **The 2D side view's text height** is the number height in the drawing; very small heights are raised so the numbers
  stay readable on screen. "Quality for 2D graphics" has no counterpart: the drawing is vector.
- The reference program's licence screens, languages and live tips have no counterpart (not asked for).
- Not merged into `web/index.html` this round (by the brief): INTEGRATION.md.

## The reference program's features and where they are here

| # | Feature | Status | Where |
|---|---|---|---|
| 1 | Chain of cones, tubes, pie cuts, mandrel bends; two cut angles, rotation, seam; kinks | done | `cone_core.js` (place, makePart, makeBend), the parts table |
| 2 | Definition groups, split by number or length, straight or spline, slope, linked / locked, minimum length, within / across | done | `cone_core.js` (generate, profile, pchip), the Definition panel |
| 3 | Part operations, undo/redo, mirror, add/remove, type change, bend from library, info | done | `cone_core.js` (ops, editor, info), the Parts toolbar and keys |
| 4 | Exact flat patterns: angled cuts, neutral line, inside/outside, allowances, marking side, resolution, segment length, preview, warnings | done | `cone_flat.js`, the Flat pattern tab |
| 5 | Marking: part code templates, single-stroke text or entities, height, offset, marks | done | `cone_font.js`, `cone_export.js`, the Export tab |
| 6 | DXF (per part / all, colours), PDF 1:1 on four papers tiled, info, black lines, file names, units | done (folder choice in the host: partly) | `cone_export.js`, the Export tab |
| 7 | Production document: both lists, bending table (kinks, split bends), PDF and spreadsheet, pictures | done | `cone_doc.js`, the Production document tab |
| 8 | 3D view: orbit, pan, zoom, ortho/persp, views, grid and scale, wireframe, opacity, colours, numbers, centreline, picking, wheel editing, free change, start from three points, screenshots | done | `cone_view3d.js`, the 3D view tab |
| 9 | Reference models: STL both kinds, move, turn, scale, scale to a dimension, measure, kept with the project, lighter while moving | done (no mouse-drag move) | `cone_scan.js`, the Scans and collision tab |
| 10 | Collision: scans, comparison design, own non-neighbours; red / yellow; counts | done | `cone_scan.js` (collide), the same tab, the 3D colours |
| 11 | Paths: save, align, lay on another design's path from a marked cone, largest deviation | done | `cone_path.js`, the Paths and pipes tab |
| 12 | Several pipes in a project with offsets; switch; comparison in 2D, 3D and the chart | done | the Paths and pipes tab |
| 13 | 2D view: centreline, numbers, grid 10/50/100 mm (1/2, 2, 4 in), comparison, smooth (hydroformed) outline, text height, scale, DXF or picture | done | the Side view tab |
| 14 | Chart: definition, parts, spline, comparison | done | the Chart tab |
| 15 | Calculation: port timing, gas temperature, tuned length to the reflection point and its rpm, volume with and without the port | done | `cone_calc.js` (resonance), the Calculation tab |
| 16 | Templates: single-stage, two-stage, four-stroke, bends, pie cuts, free, rebuild from measurements; import of the other program's files | done; import: hook only (format unknown) | `cone_calc.js` (template, importForeign), the Templates tab |
| 17 | Bend library: filter by diameter (10 %), angle, material; own bends; library id and changed-angle flag | done (1,065 bends) | `cone_bends.js`, `bends.json`, the Bend library tab |
| 18 | Settings: units, theme, file naming, saved defaults, mouse buttons | done | the Settings and Export tabs (kept in the browser) |

## For the owner to decide or supply

1. A sample export file from the other tuning program, so its reader can be written.
2. Whether the app's host and the add-in should get a binary file save (PDF, spreadsheet, zip, PNG from the tab), and
   whether exports should go to one chosen folder there.
3. The bend list: 1,065 placeable bends come from the Parts data now; more makers or sizes go into the Parts data first
   (then `node tools/cone/extract_bends.js`).
4. The defaults: the sheet thickness warning (2 mm), the collision clearance (5 mm), the default code template
   (`{code}-{nn}_{index}`), the 15 mm page overlap. All can be changed on the page.

## Review note (conductor, 2026-11-29)
Re-ran all 13 cone tests on the branch: 379 checks pass. Independent spot checks, separate from the round's tests:
- Tube Ø76.2 mm (3.000 in) OD, 1.65 mm (0.065 in) wall, 100 mm (3.937 in) on the centreline, ends square, at 22.5°/22.5° and at 30°/0°: blank width = π × mid-wall diameter (234.206 mm, 9.221 in) every time; blank height = length + r tan(a) at each end (100.000, 130.880 and 121.521 mm; 3.937, 5.153 and 4.784 in); area = π d L in all three (the cut ends only shift material along the tube).
- Frustum Ø100 to Ø60 mm × 150 mm, 1.2 mm wall: area 37457.2 mm² against 37462.2 mm² from π (R1+R2) s at the radial half-thickness. The 0.013 % difference is the round's wall taken normal to the cone face (radial offset t / (2 cos β), β = 7.4°), which is the correct mid-wall for a rolled cone.
Screenshots looked at: desktop and phone, light and dark. Small layout points for the tab merge: the Slope column's unit note is clipped at the right edge of the section table, and the tab strip scrolls so its first label shows cut off.
