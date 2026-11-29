# Cone Builder: wiring it into web/index.html as a tab

Round one built the Cone Builder as separate files and a standalone page (`web/cone/cone_builder.html`); `web/index.html`
was not touched. This note says how a later round adds it to the main page as a tab, what it needs from the page, and
what the Fusion add-in would need to build a cone chain.

## Files and the globals they define

Load in this order (each is a plain script; in Node each also works with `require`):

| File | Global | What it is |
|---|---|---|
| `cone_core.js` | `ConeCore` | parts, frames, chain placement, definition groups, operations, undo stack, volumes, start from 3 points, add-in JSON |
| `cone_flat.js` | `ConeFlat` | exact flat patterns, warnings |
| `cone_font.js` | `ConeFont` | the single-stroke marking font |
| `cone_export.js` | `ConeExport` | part codes, file names, DXF R12, SVG, PDF writer (1:1, tiled), ZIP, .xlsx, CSV |
| `cone_doc.js` | `ConeDoc` | production document (parts lists, order list, tube-bending table), both units |
| `cone_calc.js` | `ConeCalc` | two-stroke tuned length and rpm, volumes, templates, the import hook |
| `cone_view3d.js` | `ConeView3D` | the WebGL 3D view (DOM code) |
| `cone_scan.js` | `ConeScan` | STL scans, measuring, collision |
| `cone_path.js` | `ConePath` | paths: save, read, align, lay on |
| `cone_bends.js` | `ConeBends` | bend library filters, own bends |
| `bends_data.js` | `CONE_BENDS` | the bend list (the same as `bends.json`), made by `tools/cone/extract_bends.js` |

The page's own script (inline in `cone_builder.html`) defines one global, `ConeBuilderPage`. Every function in these
files is named with a module prefix (`cone`, `cf`, `cfn`, `ce`, `cd`, `cc`, `cvw`, `cs`, `cp`, `cbn`, and `cbu` for the
page script); `node web/tests/cone_names.js` checks that none is declared twice and none clashes with a name in
`web/index.html` (run it again after the merge, since index.html keeps changing).

## Making the tab

1. Add a tab button and a panel the way the others are made (`<button role="tab" id="tab-cone" data-tab="cone"
   aria-controls="panel-cone">`, `<section class="panel" id="panel-cone" role="tabpanel" hidden>`), and an entry in
   `TABS` (around `const TABS={...}`): `'cone':{panel:'panel-cone',tab:'tab-cone',render:renderCone}`.
2. Move the page's markup into the panel: the contents of `<header class="cb-bar">` (without the title, the units and
   theme selects, which the main page already has) and of `<main class="cb-main">`, plus the status `<div>`. Every id
   starts with `cb-` and every class with `cb-`, so nothing collides.
3. Move the page's `<style>` rules into the main stylesheet without the three `:root` token blocks: the Cone Builder
   uses the main page's token names (`--bg`, `--panel`, `--raised`, `--field`, `--ink`, `--muted`, `--faint`, `--line`,
   `--line-2`, `--accent`, `--on-accent`, `--accent-soft`, `--warn`, `--warn-bg`, `--bad`, `--bad-bg`, `--ok`, `--ok-bg`,
   `--grid`, `--well`, `--inset`, `--t1` to `--t6`, `--f-ui`, `--f-mono`), and adds two: `--cmp` (the comparison pipe,
   `#3F5DC8` light, `#6384EE` dark) and `--sel` (picked parts, `#C47A30` light, `#F4C266` dark). Add those two to the
   main page's three token blocks. The theme then follows the main page's `data-theme` with no code.
4. Move the inline script into a function, `renderCone()`, whose first call runs what `cbuStart()` runs now and whose
   later calls run `cbuRender()`. The 3D view mounts when its tab inside the panel is open and is destroyed when another
   inner tab opens (`S.view.destroy()`); call `ConeBuilderPage.state.view && ConeBuilderPage.state.view.destroy()` when
   the main page leaves the Cone tab, so the WebGL context is let go.
5. The page's `keydown` handler (Ctrl+Z, Ctrl+Y, Ctrl+E, Ctrl+L, Ctrl+M, Ctrl+0, Ctrl+S) must only act while the Cone
   tab is the one shown: wrap its body in `if (cur !== 'cone') return;`.

## What it uses from web/index.html

- Units: the main page's `U` is `'imp'` or `'met'` and `setUnits(u)` changes it. In the tab, set
  `ConeBuilderPage.state.set.units = U === 'imp' ? 'in' : 'mm'` before each render (in `renderCone`) and drop the tab's
  own units select. Every number on the tab is shown in both units either way.
- Saving files: the page saves through `window.cbHostSave(name, data, type)` when it is defined, else it downloads.
  Define it in the merge as: text (a string: DXF, SVG, CSV, JSON) goes to `saveTextFile(name, data, type, say)`; bytes
  (a `Uint8Array`: PDF, .xlsx, .zip, PNG) need a binary save in the desktop host and the add-in. The add-in's file call
  today takes text (`saveText` through `saveCall`); it needs a `saveBytes` action taking base64, or the tab downloads
  bytes in the browser view and says that PDFs and spreadsheets save only there. The export folder and "open the folder
  after export" belong to that host call (the browser chooses its own download folder).
- The two-stroke maths: `ConeCalc.jennings` and `ConeCalc.blair` are the page's `calcTwo` and `calcTwoBlair` written
  again (checked equal by `web/tests/cone_calc.js`). In the merged page the Templates tab can add "From the 2-Stroke
  tab": when `FX.two` is set, its `segs` are `[name, length, d0, d1]` rows (port face to stinger tip, the header from the
  flange) and become definition groups one for one (`ConeCore.makeGroup({name, len, d1: d0, d2: d1})`), with
  `sizes: 'inside'` and `t: FX.two.wall_mm`.
- The bend list: `bends_data.js` is made from `PARTS`, `BEND_STOCK_DATA` and `BEND_AVAIL` by
  `node tools/cone/extract_bends.js`. In the merged page the tab can build the same list at load from those arrays (the
  script's mapping is short) instead of loading `bends_data.js`; until then run the script whenever the Parts data
  changes (`web/tests/cone_bends.js` fails if `bends.json` is out of date).
- The 3D view reads colours from the CSS tokens and listens for `data-theme` changes on `<html>`.

## Project files and storage

A project is JSON with `format: 'cone-builder-project'` (designs, current, compare, refModels with each scan as base64
of a binary STL, ownBends, images as base64 JPEG, settings). The standalone page keeps the last project in
`localStorage['coneBuilder.project']` and its settings in `localStorage['coneBuilder.settings']`; in the merged page
keep those keys, or move them into the main page's own save if it has one. Big scans can be over the browser's storage
limit: the page then still works and the project file (Save) holds them.

## The Fusion add-in

The add-in builds expansion chambers and routes tubes through scans; to build a Cone Builder design it needs the parts
with their frames. `ConeCore.fusionJson(design)` gives that now:

```json
{ "format": "cone-builder-parts", "version": 1, "units": "mm", "name": "...", "sizes": "inside", "sheet": 1.0,
  "parts": [ { "i": 1, "kind": "cone", "tube": false, "d1": 41.3, "d2": 44.9, "len": 117.2, "a1": 0, "a2": 6, "rot": 0,
    "seamDeg": 0, "radii": { "outside": [r1, r2], "inside": [r1, r2], "neutral": [r1, r2] },
    "start": { "o": [x, y, z], "n": [nx, ny, nz] }, "axis": { "o": [...], "z": [...], "x": [...], "y": [...] },
    "end": { "o": [...], "n": [...] } } ] }
```

A cone is the surface `r(z) = r1 + (r2 - r1) z / len` about `axis.z` from `axis.o`, cut by the plane through `start.o`
with normal `start.n` and the plane through `end.o` with normal `end.n`; `axis.x` is the side its cuts lean toward and
the seam sits `seamDeg` from it about `axis.z`. A bend (`kind: "bend"`) is the arc of radius `clr` from `start.o`,
starting along `start.n`, turning toward `axis.x` through `angle` degrees, with `od` and `wall`. The add-in would build
each part as a thin solid (a revolve of the wall section, then two plane cuts) or as a surface for its routing checks,
and could send a scan's clearance results back in the shape `ConeScan.collide` returns. A new add-in action, for example
`buildCones`, taking this JSON is the only change it needs; the page would add a "Build in Fusion" button beside the
exports when `FUSION` is true.

## Checks to run after the merge

`node web/tests/cone_names.js` (names and comments), the Node checks `cone_core`, `cone_flat`, `cone_export`, `cone_doc`,
`cone_calc`, `cone_scan`, `cone_path` and `cone_bends`, and the Chromium checks `cone_page`, `cone_view3d`,
`cone_refs_ui` and `cone_paths_ui` (these open `web/cone/cone_builder.html`; after the merge point a copy of them at
`index.html#cone`).
