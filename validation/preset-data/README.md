# Preset data, verified (2026-11-23)

What is here:

- `presets_verified.json` is the data: engine records with numbers and the source of each one. Nothing in it has been
  applied to `web/index.html`.
- `build_presets.py` writes that JSON. The records are typed in this script, so the script is the editable source:
  `python3 -I validation/preset-data/build_presets.py validation/preset-data/presets_verified.json`
- `check_presets.py` compares the page's presets with the records. It reads `tools/validation/presets/worklist.json`
  and writes `preset_check.csv`, one row per preset line a record matches, with the differences it finds. It runs in
  under a second: `python3 -I validation/preset-data/check_presets.py`
- `preset_check.csv` is the output of the last run: 123 preset lines matched, 35 of them with a flag.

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
