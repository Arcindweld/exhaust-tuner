# validation/parts-data (fabrication research, 2026-11-23)

Numbers with citations only. Written for docs/RESEARCH_FABRICATION_2026-11-23.md. Dates are the day the page was read.
Evidence tags: verified (read on the page named), maker's claim, derived (worked here; method in the row), unverified.
Prices appear only where the page showed one, with its currency; they are as of the date read.

| File | What | Fields |
|---|---|---|
| bend_availability_matrix.csv | The tool's own stock-bend data (web/index.html: packed catalogue, inline PARTS, PARTS_BENDS2; 1,523 bends) regrouped by material and OD: which CLRs and angles exist. Derived from data that cites makers' pages; regenerate if Parts changes. | material (304, 316, 321, Inconel 625, aluminium, mild, titanium CP; 409 has no rows), od_in, od_mm, clr_in, clr_mm, clr_over_od, angles_deg (space separated), brands, basis |
| bend_catalogue_additions.csv | Bends read this session that the tool lacks or should check (Vibrant 5 in and U-J, Stainless Headers CP2 Ti, Ace Ti, turbozentrum Ti, Stainless Bros Inconel, UK suppliers). | supplier, part_no, material, od_in, od_mm, wall_in, wall_mm, clr_in, clr_mm, angle_deg, legs_in, price, price_currency, in_tool (no / check), source_title, source_url, date_read, evidence |
| tolerances.csv | Tube OD/wall/ovality/length tolerances (ASTM A554-16), one OEM finished-tube tolerance spec, bend flattening claims, springback, fit-up limits. | item, value_in, value_mm, applies_to, source_title, source_url, date_read, evidence |
| welding_buildsheet.csv | Filler by base metal, purge O2 targets and flows, shielding, heat-tint acceptance, fit-up, tacks, shrinkage, GTAW arc efficiency. | topic, base_metal_or_case, value, source_title, source_url, date_read, evidence |
| components_stock.csv | Slip joints, flex couplings, merge collectors, reducers, oval bends, NPS pipe bends. | component, supplier, part_no, size, dimensions, ratings_or_notes, source_title, source_url, date_read, evidence |
| jig_heat_distance_derived.csv | DERIVED minimum distance from a TIG joint at which a printed jig reaches its HDT, for 300-series stainless walls 0.889/1.24/1.651 mm, net heat input 100/150/200 J/mm, four filaments. A model, not a measurement. | tube_material, wall_mm, wall_in, net_heat_input_J_per_mm, plastic, limit_C, limit_basis, full_weld_min_distance_mm/_in, tack_5mm_min_distance_mm/_in, model, inputs_source |

Model in jig_heat_distance_derived.csv: full weld ΔT = H / (4.13 ρ c t y); 5 mm tack ΔT = (5H) / (π e ρ c t r²);
ρ = 7,900 kg/m³, c = 500 J/kg·K, start 25 °C, no surface losses, one weld at a time. H must come from the owner's
volts, amps and travel speed times an arc efficiency of about 0.67–0.77.

## Added in follow-up pass 2 (2026-11-23)

Rows were appended to bend_catalogue_additions.csv (409, aluminized, mild U-bend, UK 1.5D/2D bends), tolerances.csv
(ISO 370 rounding, FDM fits and measured hole accuracy) and welding_buildsheet.csv (tacks, distortion, heat input,
fixture zone). New files:

| File | What | Fields |
|---|---|---|
| measured_temperature_vs_distance.csv | Thermocouple peak temperatures at measured offsets from a TIG bead (only thick-plate data found), with a model check. | material, thickness_mm/_in, process, current_A, voltage_V, travel_mm_per_min, offset_from_weld_line_mm/_in, peak_C_measured, n, model_check, source_title, source_url, date_read, evidence |
| printed_material_heat.csv | Tg, HDT at 0.45 and 1.8 MPa, Vicat, annealing for heat-resistant print materials (generic names; maker TDS in the URL). | generic_material, tg_C, hdt_0_45MPa_C, hdt_1_8MPa_C, vicat_C, anneal, annealing_dimension_change, notes, source_title, source_url, date_read, evidence |
| jig_heat_distance_pass2_derived.csv | DERIVED tack and full-weld keep-out distances on 16 ga 300-series using the loaded limit (HDT 1.8 MPa, or Tg for amorphous and as a worst case for nylons) instead of HDT 0.45 MPa. Same model as jig_heat_distance_derived.csv. | tube_material, wall_mm/_in, net_heat_input_J_per_mm, plastic_generic, limit_C, limit_basis, tack_5mm_min_distance_mm/_in, full_weld_min_distance_mm/_in, model |
| scanner_accuracy.csv | VDI/VDE 2634-3 parameter definitions and published handheld-scanner test results by class (no models named). | item, value, units, scanner_class, meaning, source_title, source_url, date_read, evidence |
| mesh_libraries.csv | Offline mesh-check libraries: licence, wheel type, numpy need, stated checks; Autodesk's rule for extra modules in Fusion's Python. | library, version_seen, released, licence, needs_numpy, wheel, python, checks_offered_stated, fit_for_fusion_bundled_python, source_url, date_read, evidence |

## Added in muffler internals pass (2026-11-23, docs/RESEARCH_MUFFLERS_2026-11-23.md "pass 3 — internals library")

Quality letters: A = measured on production hardware or a peer-reviewed lab replica; B = patent text (maker's claim;
dimensions as printed, often "approximately"); C = marketplace listing, information site or forum relay; maker = maker
catalogue, listing or datasheet. Derived values show their method in the row. No patent drawings or catalogue images
are copied: numbers with citation only.

| File | What | Fields |
|---|---|---|
| muffler_internals.json | 19 family records (chambered/deflector x3, packed dispersing shell, straight-through packed, reactive+dissipative straight-through, conical-outlet tuning, multi-core, glasspack, reverse-flow turbo, tri-flow/three-pass, louvre-flow Helmholtz, OEM two-layer dissipative, frusto-conical dissipative, bullet/bottle resonator, fibre-metal liner, basalt over stainless wool, motorcycle dB-killer, valved pointer). Each has `elements` (dimension objects `{in, mm}`, `sourced` flag, `source`), optional `case_sizes_maker`, `test_claims`/`test_data`, `derived`, `estimated_for_model`, `quality`. | id, family, maker_type, quality, elements[], case_sizes_maker[], catalogue_match, derived |
| packing_materials.csv | Flow resistivity vs density by fibre (measured, fitted, Bies-Hansen fibre-diameter law), fibre diameters, temperature limits from makers and patents. | material, form, fibre_diameter_um, bulk_density_kg_m3, bulk_density_lb_ft3, flow_resistivity_Pa_s_m2, temp_limit, quality, tag, source, where_or_method |
| packing_density_by_application.csv | Fill densities actually used, lab to race can. | application, density_g_L, density_lb_ft3, quality, tag, source |
| perforate_patterns.csv | Hole diameter, pitch, arrangement and open area: stock exhaust tube, sheet-perforator standard patterns, lab and production cores, louvres, patent rules. `open_area_pct_check` = 0.9069 (d/p)^2 for 60 deg stagger or 0.7854 (d/p)^2 for square, worked here. | pattern, hole_d_in, hole_d_mm, pitch_in, pitch_mm, arrangement, open_area_pct_stated, open_area_pct_check, wall_in, wall_mm, use, quality, tag, source |

Measured-relay table (quality C, kept in the brief, not as a data file): a Car Craft muffler shootout relayed on a forum
(flow at 28 in H2O, idle and WOT dB, average hp on a 355 cu in V8; microphone position and issue not given).
