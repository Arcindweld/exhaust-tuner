# Cone Builder, round one: progress

Branch agent142/cb1. Brief: build the Cone Builder module (new files only; web/index.html is not edited this round).

| Item | State | What was checked | What is left |
|---|---|---|---|
| A Geometry core (web/cone/cone_core.js) | done (WIP commit) | node web/tests/cone_core.js 79/79: pie-cut closure to 1e-6 mm, 3D bend chain, groups (number/length/min length/spline/locked/across), split+combine, equalize, linearize, mirror twice, undo/redo of 15 operations, volumes vs closed form and slicing, circle through 3 points; node web/tests/cone_names.js 4/4 | conventions figure goes in the doc (J) |
| B Flat patterns (web/cone/cone_flat.js) | done (WIP commit) | node web/tests/cone_flat.js 43/43: (1) square cone = page coneFlat (loaded from index.html in Node by tools/cone/page_fn.js) and textbook, raw-size gap = the radial/normal wall offset exactly; (2) cylinder cut 15/30/45 deg sine edge to 1e-14, length pi d; (3) roll-back of 5 parts incl. 300 mm ones vs bisection: points 1e-11 mm, segment middles under 0.0003 mm at 720 points; (4) area vs surface integral under 1e-6 %; (5) edge lengths vs 3D curves 1e-5; allowances, max segment, marking side, marks, warnings | |
| C Marking and exports (cone_font.js, cone_export.js) | not started | | |
| D Production document | not started | | |
| E Standalone page (cone_builder.html) | not started | | |
| F 3D view (cone_view3d.js) | not started | | |
| G Reference models and collision (cone_scan.js) | not started | | |
| H Paths and multi-pipe | not started | | |
| I Bend library (bends.json) | not started | | |
| J Write-up and INTEGRATION.md | not started | | |
