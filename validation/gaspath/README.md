# validation/gaspath — data for docs/RESEARCH_GASPATH_PARTS_2026-11-23.md

Numbers and citations only. Tags: **verified** (read in the named source), **maker's claim**, **derived** (arithmetic shown
in the note or reproducible from `docs/RESEARCH_GASPATH_PARTS_2026-11-23.md` Appendix A), **unverified**.

| File | What | Fields |
|---|---|---|
| `substrate_geometry.csv` | Ceramic substrate geometry from the maker against the square-cell formulas the tool uses (`catGeom`), plus metal-foil approximations | cpsi; wall_mil (web, mil = 0.001 in); wall_mm; pitch_mm = 25.4/sqrt(cpsi); channel_w_mm = pitch - wall; ofa_square_cell = (w/p)^2; gsa_square_cell = 4w/p^2 (cm²/cm³); dh_square_cell_mm = w; maker_ofa / maker_gsa / maker_dh_mm (Corning); maker_source; tag |
| `cat_dp_quadri2008.json` | Measured pressure-loss fits of bare 400 cpsi monoliths (5 lengths) and the tool's formula at the same conditions | fits_verified: length_mm -> [a, b] in dp = aU² + bU (Pa, U m/s upstream); rows: L_mm, U_ms, fit_Pa, tool_Pa, tool_fric_Pa, tool_face_Pa, hp_fully_developed_Pa (Hagen–Poiseuille only), Re_ch (channel), err_pct = (tool − fit)/fit |
| `cat_tl_check.json` | Measured TL statement for a 76 mm 400 cpsi sample and the tool's narrow-tube model of it | measured_verified[]: source, sample, result, tag; tool_model_derived.rows: sub, f_Hz, TL_dB |
| `turbine_inlet_pressure.csv` | Measured turbine-inlet (drive) pressure against boost | case; engine; rpm; boost_psi; turbine_inlet_psi; delta_p_psi; ratio_gauge = p3/boost; ratio_abs_if_gauge_14p7 = (p3+amb)/(boost+amb); source; tag |
| `parts_misc.json` | Junction transmission coefficients (derived), tee losses, the NSX valve flow and sound figures, wastegate flow findings, butterfly full-open K, US/California legal facts | see keys; each block carries source and tag |
| `junction_y_pipe_equalizer_selamet2004.json` | (pass 2) Measured half orders, in-duct and at the tailpipe, for an even-firing V6 with an unequal Y and the same Y equalized; full duct table | engine, configurations, geometry_table1.segments (length/diameter mm+in), measured_* (rpm, baseline_dB, equalized_dB; read from figure), stated_in_text, derived, solver_should_reproduce |
| `junction_models_followup.json` | (pass 2) Benson, Bingham–Blair and Winterbone–Bassett junction formulas; measured T-junction transmission (Torregrosa 2017); derived X-pipe numbers | formula / tag / derived values per model |
| `dpf_tl_torregrosa2017.json` | (pass 2) Measured TL of a 200 cpsi wall-flow DPF, clean and soot-loaded | geometry, conditions, measured_TL (f_Hz, TL_dB; read from figure) |
| `flow_losses_followup.json` | (pass 2) Round butterfly damper C0 vs angle and leakage (Idelchik via ASHRAE), corrugated-hose friction (NASA 1966) | individual values with source and tag; derived effective areas |
| `turbo_tl_followup.json` | (pass 2) Compressor upstream TL vs ka (CCGEx poster) and derived ka for exhaust ducts | values (read from figure), stated, derived_ka |

All pressures: psi gauge unless stated; 1 psi = 6.895 kPa. Lengths: mm (in = mm / 25.4).

Follow-up 2026-11-24 pass (flow losses and the cost of back pressure). CSV files, one source and tag per row; K on the
pipe velocity head q = ½ρV² unless the K_basis column says otherwise.

| File | What | Fields |
|---|---|---|
| `bend_loss.csv` | Smooth, gored (pie-cut) and mitred bends; method comparison incl. the tool's `bendK`; bend-pair interaction; Miller outlet factor; compressibility factor; derived weld-ring, mismatch, crush and pie-cut rule rows | row; element; rd_CLR_over_D; angle_deg; pieces_or_welds; conditions; K; K_basis; method; source; tag; note |
| `junction_loss.csv` | Converging wyes and tees (incl. symmetric Y), Crane tee formula, conical expansions/contractions, slip joints, probes, screens, perforated plates, bellows pointer | row; element; geometry; flow_split; K; K_basis; method; source; tag; note |
| `element_flow.csv` | cfm-to-K conversion and ceiling, maker muffler ratings converted to K, heavy-duty muffler K, flow-bench catalysts (forum), network-vs-measured mufflers, perforate friction, DPF, exits and tips, hot scaling | row; element; size_in; size_mm; test_condition; measured_or_stated; K_derived; K_basis; source; tag; note |
| `roughness.csv` | Roughness values, Haaland sensitivity, hot gas properties at 20–900 °C, pulsating-flow mean-loss factor | row; item; value; units; conditions; source; tag; note |
| `backpressure_power.csv` | Measured power/BSFC/VE against back pressure (NA diesel, NA V8, turbo cases), pumping-only estimate, maker limits and targets | row; engine; aspiration; test; rpm_load; back_pressure_kPa/psi/inH2O; effect; pct_per_kPa; source; tag; note |
| `system_checks.csv` | Measured systems against the tool's way of summing and the handbook way (orifice engine test, Holdener three post-turbine systems, Munjal plug mufflers) | row; system; geometry_known; flow_condition; measured; tool_method_prediction; handbook_data_prediction; verdict; source; tag |

Source check 2026-11-24 (tip exit term and orifice loss; `docs/SOURCE_CHECK_TIP_AND_ORIFICE_2026-11-24.md`). One source
and tag per row.

| File | What | Fields |
|---|---|---|
| `tip_exit_sources.csv` | What each opened source says about the static pressure at a pipe exit and its total-pressure loss; Munjal items and what could not be retrieved; the derived size of the page's 0.4 q term | row; source; location; element; exit_static_pressure; total_pressure_loss_K; K_basis; quote_under_15_words; retrieved; tag; url; note |
| `orifice_formulas.csv` | Orifice / baffle-hole loss formulas (page sum, page `orificeK`, Idelchik diag. 4-15, Borda–Carnot with Rennels' Cc, ISO 5167 permanent loss and its approximation, ASHRAE 6-8) evaluated at s = 0.10, 0.25, 0.391, 0.5625 | row; method; formula_K_on_duct_head; hole_head_conversion; source; location; validity; K_s0.10; K_s0.25; K_s0.391_20in32mm; K_s0.5625_24in32mm; retrieved; tag; url; note |
| `analysis/tip_orifice_check.py` | Reproduces the doc's tables (tip term at 3 in / 100 m/s; orifice formulas; the Gülmez & Özmen like-for-like check; cones under 20°) | run `python3 tip_orifice_check.py`; standard library only |

`system_checks.csv` rows 1–4: a "corrected 2026-11-24" note was appended to the verdict field (measured rise over the
28 mm plate from Table 2).
