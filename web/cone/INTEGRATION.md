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
| `cone_save.js` | `ConeSave` | (round two) every export's save: the host's save with a remembered folder, else a download |
| `cone_sound.js` | `ConeSound` | (round two) a design as the solver's `[name, length, d0, d1]` rows and as Sound tab sections |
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
- Saving files (round two): every export goes through `ConeSave.save(name, data, opt)` (`cone_save.js`): text (DXF,
  SVG, CSV, JSON) to the host's `saveText`, bytes (PDF, .xlsx, .zip, PNG as a `Uint8Array`) to its `saveBase64`, both
  with `remember: 'cone-builder'` (the save dialog opens in the folder the tab last saved into) and `open_folder` (the
  Export tab's "Open the folder after saving"). In the merge define, before the tab's script runs:

  ```js
  window.cbHostCall = (FUSION || HOST) ? saveCall : null;
  ```

  and the tab does the rest (with no host, or in a browser, it downloads; `window.cbHostSave`, the round-one hook, is
  no longer needed: leave it undefined). In the artifact viewer, pass the viewer's downloads object too: set
  `window.cbHostDl = await ES_DLP` and the tab hands it on as `opt.dl` (not wired in the standalone page, which has no
  viewer). Hosts: the Fusion add-in (`act_save_text`, `act_save_base64`) takes `remember` and `open_folder` from this
  round; the desktop program's Rust host (`rust/et_host/src/dispatcher.rs`) saves bytes already (`saveBase64`) but the
  two keys are not in it yet (its build needs crates this round's machine could not download; the change is written
  out in docs/CONE_BUILDER_2_2026-11-29.md); until then it saves where the user picks and ignores the keys.
- The two-stroke maths: `ConeCalc.jennings` and `ConeCalc.blair` are the page's `calcTwo` and `calcTwoBlair` written
  again (checked equal by `web/tests/cone_calc.js`). In the merged page the Templates tab can add "From the 2-Stroke
  tab": when `FX.two` is set, its `segs` are `[name, length, d0, d1]` rows (port face to stinger tip, the header from the
  flange) and become definition groups one for one (`ConeCore.makeGroup({name, len, d1: d0, d2: d1})`), with
  `sizes: 'inside'` and `t: FX.two.wall_mm`.
- Playing a design on the Sound tab (round two, `cone_sound.js`). `ConeSound.segments(design, {byGroup: true})` gives
  `{title, segs, kinks, length, wall_mm, notes}`: `segs` are `[name, length along the centreline, d0, d1]` in mm,
  inside diameters, the shape of `FX.two.segs` (bends as their arc, kinks listed in `kinks` and worded in `notes`, since
  the one-dimensional model runs straight through them). `ConeSound.fx(design)` is `{title, segs, wall_mm}`, the
  `FX.two` object itself. The Sound tab's sections are straight pipes of one size, two to ten of them;
  `ConeSound.soundRows(segs, {max: 10})` makes `{rows: [{L_mm, d_mm, from, name}], notes}` (each cone as the pipe of
  its length and volume, neighbours closest in size joined until ten are left). The exact call for a "Play on the
  Sound tab" button in the merged tab:

  ```js
  function coneToSound() {
    const d = ConeBuilderPage.state.project.designs[ConeBuilderPage.state.project.current];
    const h = ConeSound.segments(d, { byGroup: true }), r = ConeSound.soundRows(h.segs, { max: 10 });
    $('s-lay').value = 'secs';
    $('s-nsec').value = String(r.rows.length);
    r.rows.forEach((q, k) => {
      const i = k + 1;
      $('s-p' + i).value = 'main'; $('s-k' + i).value = 'pipe'; $('s-sh' + i).value = 'round';
      setBase('s-L' + i, q.L_mm); setBase('s-W' + i, q.d_mm);
    });
    syncSecRows();
    FX.two = ConeSound.fx(d);
    location.hash = 'sound';
    return h.notes.concat(r.notes);
  }
  ```

  (`setBase` and `syncSecRows` are the main page's, and the page's `hashchange` handler runs `showTab`; show the returned
  notes under the button.)
- Rebuilding from a scan (round two, `cone_scan.js`): `ConeScan.stations(tris, points, opt)` slices a loaded scan
  (`ConeScan.world(ConeScan.modelTris(model), model.tf)`, in mm) square to a picked centreline (two or more points:
  clicked on the scan, or a loaded path's points), fits a circle to each slice and refuses slices that are not round
  (`opt`: `step` 10 mm, `maxR` 100 mm search radius round the line, `rmsAbs` 0.25 mm and `rmsRel` 1 % of the radius,
  `minSpan` 270 deg of the circle, `refine` 1 pass that slices again square to a line through the fitted centres). Its
  `text` is the paste text of the Rebuild from measurements template: `ConeCalc.template('reverse', {text})`. The page
  has no button for it yet: in the merge, the Scans tab gets "Rebuild from this scan" (pick points as for measuring,
  then show `stations` as a table with each refusal's reason, and "Use" to make the design).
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

Round two: the add-in builds it. Its "Build cone chain" button (Solid > Create) reads a parts file, and the panel
action `buildCones` takes the same JSON: in the merged tab, a "Build in Fusion" button beside the exports when `FUSION`
is true calls `fusionCall('buildCones', ConeCore.fusionJson(d, {codes: d.parts.map((p, i) => ConeExport.codeFor(
S.set.codeTpl, d, i, p))}))` and shows the answer's `msg` (one body per part, named by these codes). The tab's export
of the parts file for the button is the same JSON saved as `<design>.cbparts.json`. The format (round two adds `code`
per part and `u` on each joint):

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
