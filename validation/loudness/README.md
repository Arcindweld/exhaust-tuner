# validation/loudness — data for absolute loudness, legal tests and cabin drone

Numbers with citations only. Written for docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md. Read on 2026-11-23.
Tags: verified (read in the source named), secondary (a compilation of other sources), organiser's claim,
derived (worked out here; arithmetic in the brief or in the column names), do not use (retracted source).
Not legal advice: limits change; check the current statute or the circuit's own page before relying on any row.

| File | What it holds | Fields |
|---|---|---|
| `legal_tests.csv` | Stationary, pass-by and circuit noise tests | test, jurisdiction_or_operator, vehicle_class, mic_distance, mic_angle, mic_height, engine_speed_rule, limit, limit_notes, source, url, date_read, tag |
| `stationary_target_rpm.csv` | Engine speed for the 0.5 m stationary test from the rated speed S (UN R51.03 Annex 3; SGI's J1492 procedure uses the same rule) | rated_speed_rpm, target_rpm |
| `ground_tworay.csv` | Derived: gain of a point source over hard ground against free field (two-ray model, reflection coefficient 1, c = 343 m/s) for the stationary and roadside microphone positions | geometry, horiz_dist_m, src_h_m, mic_h_m, path_diff_m, first_null_Hz, f_Hz, gain_vs_free_field_dB_hard_ground |
| `cabin_mode_default.csv` | Derived: first rigid-wall longitudinal cabin mode f1 = c / (2 L) for an ASSUMED range of interior lengths per body style, and the RPM at which a V8 (order 4), inline-6 (order 3) and inline-4 (order 2) firing tone hits it. The lengths are assumptions, not data: measure the car. Calibration point: a measured Rover Metro f1 = 72.6 Hz gives L_eff = 2.37 m (Whear 1994) | body_style, assumed lengths (m and in), f1 min/max (Hz), rpm min/max per engine |
| `measured_levels.csv` | Published measured levels (stationary, pass-by, interior, cabin modes) for sanity checks | vehicle, exhaust_state, test, position, level_dB, weighting_metric, rpm_or_speed, source, url, tag, notes |
| `uncertainty_budget.csv` | Published error terms for close-proximity tests, phone measurement and the tool's ground model | item, typical_error_dB, kind, source_or_derivation, url |

Regenerate the derived files with a short Python script (two-ray: p = 1/r1 + e^(−jk(r2−r1))/r2, gain = 20 log10(|p|·r1);
modes: f = c/(2L); rpm = f·60/order). The script is not kept in the repo; the formulas above are all it does.
