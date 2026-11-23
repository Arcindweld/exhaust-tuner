# Target sounds: measured and published inputs (pass 2, 2026-11-23)

Numbers and citations only; no audio, no figures. Written for docs/RESEARCH_TARGET_SOUNDS_2026-11-23.md, section
"Follow-up 2026-11-23 pass 2". Tags: **M** measured, **J** jury (listening-test) result, **S** statement with a number,
**P** patent or maker's claim, **D** derived (method given in the file), **verified** = read in the cited source.

| File | What | Main fields |
|---|---|---|
| `jury_metrics.json` | listening-test results for sporty / powerful / refined / pulse | `items[]`: `id`, `finding`, `setup` or `stimuli`, `listeners`, `stats` (R, R²), `tag`, `source` (authors, title, venue, year, url); `conflicts[]` |
| `exhaust_only_character_changes.json` | published cases where the exhaust alone changed which orders lead | `cases[]`: `id`, `engine`, `change`, `effect` (or `effect_derived`, with `method`), `tag`, `source` or `data_file` |
| `f1_regulations.json` | FIA rule text for rev caps, cylinder layout, exhaust exits, crank material | `items[]`: `season`, `edition`, `article`, `max_rpm`, `other`, `source`, `tag`; `not_found[]` |

Units: dB re 20 µPa unless dB(A) is written; lengths in mm with inches beside them where they are dimensions; RPM is
crankshaft speed. "dB re order 4" in the derived pulse-train spectra is 20 log10 of |Σ exp(i k θ)| / 4 for equal unit
pulses at the firing angles θ (no pipes, no turbine), so it shows only the pattern's own sub-orders.

Figure-read values are marked "read from figure" with their tolerance in the source file they come from. Patent
"effects" are the applicant's statements, not independent tests.
