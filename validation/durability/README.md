# Durability data (2026-11-23)

Numbers and citations behind `docs/RESEARCH_DURABILITY_2026-11-23.md`. Every row names a `source_id` that is listed
in `sources.csv` (author or publisher, title, year, URL, and what part was actually read). Tags: **verified** (read in
the source), **maker's claim** (a producer's or seller's own statement or test), **derived** (worked here; the
formula is in the row), **unverified** (forum or trade claim, kept only as context).

| File | Fields |
|---|---|
| `sources.csv` | id, author_or_publisher, title, year, url, what_was_read |
| `material_hot_properties.csv` | material, property, temp_C, temp_F, value, unit, value_alt (other units), source_id, tag, note. Proof/yield, creep, rupture, expansion, conductivity, modulus, limits. |
| `degradation_windows.csv` | mechanism, materials, temp_C_low/high, temp_F_low/high, condition, consequence, source_id, tag. Sensitisation, sigma, 475 °C, 625 ageing, alpha case, chloride SCC, condensate, heat tint, coating alloying, fastener softening. |
| `joints_fasteners_gaskets.csv` | item, parameter, value, unit, value_alt, source_id, tag, note. V-band ratings and torques, sliding-clamp leak and insertion, flex rules, joint placement, fastener alloy limits, gaskets. |
| `position_temperatures_and_walls.csv` | position, quantity, value_C, value_F, condition, source_id, tag, note. Temperatures by position and wall/material choices by use. |
| `heat_management_tests.csv` | test, configuration, location, value_F, value_C, source_id, tag, note. Shield/wrap maker tests, warranty terms, part limits, clearance rules. |
| `welding_ti_ni_stainless.csv` | material, item, value, unit, value_alt, source_id, tag, note. Gas, interpass, heat input, filler, prep, pickling. |
| `tube_weight_per_length_derived.csv` | material, density_kg_m3, density_source, od_in, od_mm, wall_in, wall_mm, wall_name, kg_per_m, lb_per_ft, tag. Mass per length = ρ·π·(OD − t)·t. |
| `restraint_flex_derived.csv` | material, temp_C/F, yield_MPa + source, E_GPa + source, mean α + source, temperature difference to first yield under full restraint (°C/°F), end deflection to first yield of a 1.75 in (44.5 mm) OD leg as a cantilever at 300 and 600 mm and guided at 600 mm. |
| `proposed_checks.csv` | id, check, trigger, threshold, message_summary, source_id, tag, confidence. The automatic checks the brief proposes. |

Notes:
* Modulus values in the derived files come from the page's own ASME B31.1 table (`ETAB`, web/index.html ~7444);
  Inconel 718 uses the 625 modulus (Special Metals 625 table) because the 718 modulus table was not read.
* Rolled Alloys' 321 creep table looked column-shifted in extraction (a stress that rises with temperature between
  1100 and 1150 °F); it is not used. Euro Inox's 321H values are.
* Densities: 304/321 8.00 g/cm³ (Superior Tube), 441 7.711 (ATI), 625 8.44, 718 8.19 (Special Metals, 0.296 lb/in³), Ti grade 2
  4.51 (Nippon Steel), Ti-6Al-4V 4.42 (TIMET), mild 7.87 and 409 7.75 (the page's `MATS`).

## Follow-up 2026-11-23 pass 2 files

| File | Fields |
|---|---|
| `temperatures_by_station.csv` | system_type, engine_vehicle, station, distance_from_valve_mm, quantity (gas / skin), condition, value_C, value_F, source_id, tag, note. Measured or OEM-stated temperatures by position; diesel rows are for scale only. |
| `pass2_hot_strength.csv` | material, property, temp_C, temp_F, value, unit, value_alt, source_id, tag, note. Hot 0.2 % yield, EN minimum Rp0.2, creep and rupture, expansion, weld strength reduction. |
| `pass2_tmf_fatigue.csv` | material, test, condition, strain_or_constraint, cycles, source_id, tag, note. Isothermal LCF of 304/316, ferritic pipe thermal-fatigue lives by restraint, crack locations from failure cases. |
| `pass2_derived.csv` | item, case, inputs, result, formula, tag, note. Gas temperature decay length, restraint strain and estimated heat-cycle life, radiant flux versus clearance. |
| `pass2_heat_protection.csv` | item, rule_or_limit, value, unit, value_alt, source_id, tag, note. OEM clearance rules, brake hose test temperatures, cable classes. |
| `pass2_corrosion_finish.csv` | item, test_or_rule, result, source_id, tag, note. Hot-salt and cyclic oxidation by grade; heat-tint removal, pickling, passivation, safety. |
| `proposed_checks_pass2.csv` | id, status_pass2, change_or_new_threshold, source_id, tag, confidence. Status of D1–D20 after this pass (sourced / still calculated) and new checks D21–D27. |

All new source ids are appended to `sources.csv` (rows after `TOOL_MATS`).
