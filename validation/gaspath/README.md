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

All pressures: psi gauge unless stated; 1 psi = 6.895 kPa. Lengths: mm (in = mm / 25.4).
