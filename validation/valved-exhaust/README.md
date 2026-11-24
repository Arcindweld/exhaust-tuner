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

## Follow-up 2026-11-23 pass 2
| File | What | Fields |
|---|---|---|
| `valve_cases.json` (appended) | Three measured open/closed cases with the method stated: VW Arteon R stationary (UN R51.03, 3,750 rpm), Audi TT RS and Mercedes-AMG GLC 63 S pass-by (R51.03 L_wot/L_crs/L_urban, R51.02, worst case). Differences only; no geometry. Plus one unverified tip-butterfly student test in `not_validation_grade` | same as above; `use_as` says how to use each |
| `valve_pass2.json` (new) | `position_maps[]` (HVAC butterfly Kv vs angle with derived zeta; engine-measured exhaust back-pressure valve flow law with derived relative flow and K/K0), `passive_valve_spring_production` (torsion spring of a production EVV, derived rate), `whistle_part_open` (duct-flap rig tones, derived c/(2D) rule with exhaust examples), `official_noise_texts_california[]`, `official_type_approval_notes_germany[]` | each item: values, formula where derived, source, tag |

Angle conventions differ: the HVAC table measures from CLOSED (90 deg = open); the exhaust flow law measures from FULLY OPEN.
