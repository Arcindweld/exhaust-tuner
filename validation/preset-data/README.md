# Preset data, verified (2026-11-23)

What is here:

- `presets_verified.json` is the data: engine records with numbers and the source of each one. Nothing in it has been
  applied to `web/index.html`.
- `build_presets.py` writes that JSON. The records are typed in this script, so the script is the editable source:
  `python3 -I validation/preset-data/build_presets.py validation/preset-data/presets_verified.json`
- `check_presets.py` compares the page's presets with the records. It reads `tools/validation/presets/worklist.json`
  and writes `preset_check.csv`, one row per preset line a record matches, with the differences it finds. It runs in
  under a second: `python3 -I validation/preset-data/check_presets.py`
- `preset_check.csv` is the output of the last run (pass 4, against the corrected worklist): 364 preset lines matched by
  173 records, 48 with a flag (22 left from passes 1-3, 26 new). Earlier run: 298 preset lines matched by 133 records, 97 of them with a flag
  (pass 1: 123 lines, 35 flagged; pass 2 of 2026-11-23 added 53 records, see the brief's "Follow-up 2026-11-23 pass 2";
  pass 3 added 50 records, see "Follow-up 2026-11-23 pass 3"; the pass-2 rows are unchanged).

Write-up: `docs/RESEARCH_PRESETS_2026-11-23.md`.

## presets_verified.json

Top level:

- `about`: the date and the tag vocabulary.
- `sources`: `id -> {by, title, year, url, quality, read}`. `quality` is one of: maker data, maker manual,
  engineering magazine, magazine, reputable vendor, secondary, or prior repo research (sources not re-opened).
- `engines`: a list of records.

A record has these keys. Any of them can be missing.

| Key | Meaning |
|---|---|
| `id` | short key, e.g. `ford-coyote-gen3` |
| `engine` | plain name and the vehicles it covers |
| `match` | regular expression on the preset `name` that picks the presets this record covers |
| `layout` | `cyl`, `arrangement`, `bank_angle_deg`, `crank` |
| `firing_order` | string such as `1-5-4-8-6-3-7-2`, Ford/GM/Mopar cylinder numbering as the maker uses it |
| `firing_intervals_deg` | crank degrees between firings, in firing order, summing to 720 |
| `cyl_numbering`, `coil_pairs` | as written in the source |
| `geometry` | `bore_mm`, `stroke_mm`, `bore_in`, `stroke_in`, `cc_stated`, `cc_geometric`, `cuin_geometric` (pi/4 x B^2 x S x n) |
| `cr` | compression ratio, x:1 |
| `valves_per_cyl` | count |
| `valve_head_mm` or `valve_head_in` | `{in, ex}`: head diameter of one valve, in the unit the source uses |
| `cam` / `cam_by_year` | `dur050` = [intake, exhaust] duration at 0.050 in tappet lift (deg); `dur004` at 0.004 in; `duration_total_deg` = the maker's "total" duration (lift point not stated); `advertised_deg`; `lift_in` or `valve_lift_mm` = [intake, exhaust] valve lift; `lsa_deg`; `centerline_deg`; `events050_deg` = IVO/IVC/EVO/EVC at 0.050 in, each named with its reference (`ivo_atdc` = opens after TDC) |
| `rod_mm` | connecting rod centre-to-centre length |
| `chamber_cc`, `ports` | combustion chamber volume, port shapes and runner volumes |
| `rev_limit_rpm` / `redline_rpm` | maker's maximum engine speed or fuel cut-off |
| `idle_rpm` | warm idle from service data |
| `intake` | `throttle_mm` (bore of one throttle, or `"2 x 80"`), `runner_mm`, `plenum_L`, `carbs`, `manifold`, `active_runners` |
| `exhaust` | `manifold` (type), `cats` (count, `dia_mm`, `len_mm`, `vol_L`, position), `pipe_in` (outside diameter of the main pipe, inch), `crossover`, `muffler`, `valve`, `layout`, `dimensions` |
| `rated` | list of `{hp, hp_rpm, lbft, lbft_rpm}` (or `ps`, `kw`, `nm`) with the rating basis in `note` |
| `note`, `records` | free text; `records` holds whole crate-engine specifications |

Each number is an object `{v, unit?, src, tag, conf, note?}`:

- `v` is the value as written. Inch and mm figures are kept as the source gives them, and `geometry` adds the other
  unit, derived.
- `src` lists source ids. An empty list means the value is derived or unverified.
- `tag`:
  - `verified` means read in a source opened on 2026-11-23, or in prior repo research where the quality says so.
  - `derived` means worked out, with the arithmetic in `note`.
  - `unverified` means no source was opened for it (kept only to say so).
- `conf` is high, medium or low. Where sources disagree, the record keeps both (`..._alt`), and `note` says which one
  to use and why.

## preset_check.csv

| Column | Meaning |
|---|---|
| `record` | engine record id |
| `arr` | VEH (vehicle preset) or MOTORS (engine-only preset) |
| `preset` | preset name as on the page |
| `eng` | the preset's ENGLIB key, which sets its firing order |
| `cc`, `bore`, `stroke`, `red` | the preset's own values (empty = none) |
| `flags` | each difference: a firing order that differs from a verified one; cc more than 1 % from the sourced bore and stroke; bore or stroke more than 0.1 mm off; a missing bore/stroke the source has; a redline missing or more than 50 rpm off; an idle the page takes from the class default (`VTYP`) where the source gives one |

## Pass 2 additions (2026-11-23)

- Records whose `id` ends in `-p2` add fields to an engine that already has a pass-1 record; both rows appear in
  `preset_check.csv`.
- New keys used by pass-2 records (all with the usual `{v, src, tag, conf, note}` form):
  - `firing_order_maker`: the order as the maker numbers it, where it is the tool's order run in reverse (not checked
    against the page, so it raises no flag), e.g. Kawasaki 1-2-4-3.
  - `firing_order_candidates`: orders that fit the evidence when none is stated (CBX).
  - `cam.vanos_spread_deg`, `cam.vanos_range_deg`, `cam.opening_period_deg`: BMW cam spread limits and ranges in crank
    degrees; `cam.events_deg` uses the `ivo_btdc`/`ivc_abdc`/`evo_bbdc`/`evc_atdc` naming (a string such as "10-35" is
    a phaser range); `cam.lobe_height_mm`, `cam.vtec_rpm`, `cam.vtc_range_deg`.
  - `port_timing_deg`, `port_area_cm2`: rotary port events (RENESIS).
  - `rev_note`: a maker speed figure that conflicts with the preset and is not used as a rev limit.
  - `idle_rpm` may be a dict by transmission or engine size; the checker prints it as written.
  - `ignition`, `bore_spacing_mm`, `fuel`, `lubrication`: as written in the source.

## Pass 3 additions (2026-11-23)

- Records whose `id` ends in `-p3` settle a conflict on an engine that already has a record (S58 rated speed, S55 in
  the M2 Competition, VQ35DE redline, Gen 4 Coyote firing order). Their `rev_limit_rpm` / `firing_order` supersede the
  earlier record's `rev_note` or medium value.
- Records whose `match` hits no preset (`hon-j32-j35-07`, `hon-j32-03`, `toy-1jz-gte`, `toy-g16e-gts`, `sub-ej255-08`,
  `vw-vr6-fsi`, `audi-42-fsi`, `vw-1600-t1`, `por-997-1-cs`, `hd-xl1200-evo`, `hon-crf1100l`) are data for proposed
  new presets; they produce no CSV row.
- New keys (usual `{v, src, tag, conf, note}` form):
  - `geometry_alt`: a second engine size in the same record (J35 beside J32, VR6 3.2 FSI beside 3.6). Not checked.
  - `valve_angle_deg`, `lubrication`, `cam.avs` (Audi valvelift), `cam.vct` as a dict `{in, ex}` of crank degrees,
    `cam.duration_crank_deg`, `intake.supercharger`, `intake.flaps`, `intake.injection`, `exhaust.banks`.
  - `rated` entries may carry `ps_net`, `kgm_net` (Japanese net ratings) or `kw_rpm`.
- Compression ratios: the checker does not compare `cr`; the brief lists the 25 preset lines whose `cr` is empty or
  differs from a pass-3 record.

## Pass 4 additions (2026-11-23)

- Records whose `id` ends in `-p4` add to an engine that already has a record (S85 compression, 997.2 GT3 redline,
  VR38 firing order, 6.2 Boss conflict, ND2 exhaust, 3S-GTE geometry, ZX-10R idle, measured stock exhausts for the
  2015-17 Mustang GT, the Mustang EcoBoost and the 2015 WRX/STI).
- Records whose `match` hits no preset (`vw-vr6-12v`, `sub-ej207-gr`, `sub-ej205-us02`, `maz-skyg25`, `maz-skyg15-nd`,
  `jeep-jl-26`, `hd-tc88`) are data for proposed new presets.
- New keys (usual `{v, src, tag, conf, note}` form):
  - `firing_order_conflict`: `{order: [source ids]}` where makers' own documents disagree. Not checked, raises no flag.
  - `idle_note`: a maker statement about idle that carries no rpm.
  - `geometry_alt` may be a dict of engine name to a `geometry` block (Wrangler 2.0T and 6.4).
  - `exhaust.dimensions`: a dict of named measured sizes (downpipe, cat-back, WRX/STI pipes) in inches as the source
    gives them, with mm in `note` or in the text.
  - `cr` may be a dict by year or engine.
- Mishimoto teardown sources are quality "reputable vendor (teardown of the stock part)": treat their sizes as maker's
  claim (one measured car each).
