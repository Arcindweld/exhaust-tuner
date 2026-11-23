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
