# validation/intake-sound

Numbers behind docs/RESEARCH_INTAKE_SOUND_2026-11-23.md (intake orifice noise, intake acoustics, OEM intake sound design).
Numbers and citations only; no audio, no copied figures. Tags: **verified** (read in the opened source), **secondary**
(an opened source citing an older one), **maker's claim** / **maker's description** (OEM or supplier statement without
data), **derived** (arithmetic in the row or the doc), **not found**.

| File | What | Fields |
|---|---|---|
| `intake_sound_findings.json` | Measured levels and shares, throttle acoustic data, filter loss, open-end behaviour with flow, turbo/compressor bands, OEM sound-design statements, resonator tunings, microphone positions used in the literature, aftermarket claims | each entry: item/who, value (+unit), position/note/how, tag, source (URL) |
| `intake_sound_cases.json` | Validation cases with geometry and published results for an intake-sound model | id, engine, geometry (mm, some inch), expect, check/how, tag, source |

Units: lengths mm (inches given where the doc needs them: 25.4 mm = 1 in), volumes L (1 L = 61.02 cu in), levels dB re
20 µPa unless dB(A). Speed of sound 343 m/s for derived rows unless stated.

## Follow-up 2026-11-23 pass 2
| File | What | Fields |
|---|---|---|
| `intake_sound_cases.json` (appended) | `veerababu_air_filter_box_2023` (7.7 L box, cones, paper element; frequencies only) and `compressor_tones_broatch_2018` (BPF/rotation-order formula, inlet-shape level changes) | id, engine, geometry, expect, check, tag, source |
| `intake_sound_pass2.json` (new) | aftermarket intake measured on a regulation pass-by (Golf R +2 dB(A)), airbox volume vs displacement (maker statements, derived ratios), paper filter media numbers, rider's-ear wind dominance, compressor inlet effects and whoosh bands, list of items not found | each entry: item/vehicle, values, tag, source |
