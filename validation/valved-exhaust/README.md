# validation/valved-exhaust — data for docs/RESEARCH_VALVED_EXHAUST_2026-11-23.md

Numbers and citations only. Tags: **verified** (read in the named source), **maker's claim**, **derived** (arithmetic in
the file), **unverified** (forum or secondary; do not use as a validation target). Lengths in mm with inches in brackets.

| File | What | Fields |
|---|---|---|
| `valve_cases.json` | Measured or stated open/closed results (Honda NSX, three Faurecia valve types, a 600 cc race muffler, a CNG bus, two lab rigs) and, separately, forum dyno claims | `cases[]`: case, source, engine, layout, result fields (flow L/s, dB, % back pressure), derived values with formula, tag, use_as; `not_validation_grade[]`: case, source, claim, tag |
| `valve_hardware_and_maps.json` | Passive-valve design data from patents (coverage, spring, temperature, placement, start angle, dampers, materials), an illustrative derived passive valve, actuator ratings, cutout specs and install rules, failure modes, control maps | `passive_valves[]`, `passive_valve_example_derived`, `actuators[]`, `electric_cutouts[]`, `failure_modes[]`, `control_maps[]`; each item: item/system, value/map, source, tag |
| `valve_model_and_legal.json` | Formulas for the valve element (parallel paths, series impedance, dead leg, passive flapper, flow noise), damper position map, derived examples, legal provisions | `formulas`, `position_map_round_damper` (theta, C0, area ratio), `derived_examples`, `legal[]` (rule, text, source, tag) |

Pressures: Pa or kPa unless stated (1 kPa = 0.145 psi = 4.01 inH2O). Flows: L/s or m3/s at the stated temperature.
Legal entries are paraphrases of the texts read, not legal advice.
