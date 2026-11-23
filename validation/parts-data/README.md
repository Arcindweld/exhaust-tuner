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
