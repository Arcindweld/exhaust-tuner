# Cone Builder, round one: progress

Branch agent142/cb1. Brief: build the Cone Builder module (new files only; web/index.html is not edited this round).

| Item | State | What was checked | What is left |
|---|---|---|---|
| A Geometry core (web/cone/cone_core.js) | done (WIP commit) | node web/tests/cone_core.js 79/79: pie-cut closure to 1e-6 mm, 3D bend chain, groups (number/length/min length/spline/locked/across), split+combine, equalize, linearize, mirror twice, undo/redo of 15 operations, volumes vs closed form and slicing, circle through 3 points; node web/tests/cone_names.js 4/4 | conventions figure goes in the doc (J) |
| B Flat patterns (web/cone/cone_flat.js) | done (WIP commit) | node web/tests/cone_flat.js 43/43: (1) square cone = page coneFlat (loaded from index.html in Node by tools/cone/page_fn.js) and textbook, raw-size gap = the radial/normal wall offset exactly; (2) cylinder cut 15/30/45 deg sine edge to 1e-14, length pi d; (3) roll-back of 5 parts incl. 300 mm ones vs bisection: points 1e-11 mm, segment middles under 0.0003 mm at 720 points; (4) area vs surface integral under 1e-6 %; (5) edge lengths vs 3D curves 1e-5; allowances, max segment, marking side, marks, warnings | |
| C Marking and exports (cone_font.js, cone_export.js) | done (WIP commit) | node web/tests/cone_export.js 57/57: own single-stroke font (digits, A-Z, a-z, symbols) on a 4x6 grid; 10 code templates + manual; DXF R12 per part / one sheet, mm and in, text or stroked, re-read by a reader in the test: same geometry, layers, colours; SVG 1:1; own PDF writer: xref re-parsed, A4/A3/Letter/Tabloid sizes, check square 283.465 pt (4 in = 288 pt), tiling with overlap and crosses, black lines; xlsx store zip CRC checked by an independent routine; CSV. Outside checks (not in repo): qpdf --check clean, pypdf and openpyxl read the files | |
| D Production document (web/cone/cone_doc.js) | done (WIP commit) | node web/tests/cone_doc.js 25/25: three-bend tube points = hand calculation (300,0,0), (300,0,350), (300,-262.132,350), end (171.213,-390.919,350); straights, plane rotations, developed 1001.969 mm by two routes; 180/270 deg split; kinks CLR 0; pie-cut long/short sides vs closed form; lists, order list, HTML both units, xlsx, CSV, PDF with flat pictures and a JPEG picture (qpdf clean) | hand calculation written into the doc (J) |
| E Standalone page (cone_builder.html) | in progress | cone_calc.js done: node web/tests/cone_calc.js 24/24 (page calcTwo and calcTwoBlair loaded from index.html in Node agree on 3 cases each; resonance round trip; 7 templates valid; stations parser; import hook) | the page itself and its Playwright test |
| F 3D view (cone_view3d.js) | not started | | |
| G Reference models and collision (cone_scan.js) | not started | | |
| H Paths and multi-pipe | not started | | |
| I Bend library (bends.json) | not started | | |
| J Write-up and INTEGRATION.md | not started | | |
