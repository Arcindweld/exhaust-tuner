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

## Added in the follow-up pass (2026-11-23, pass 2)

| File | What it holds | Fields |
|---|---|---|
| `recording_chain.csv` | Phone and external-microphone facts for recording: Android unprocessed-capture requirements, iOS measurement mode, MEMS overload points, measured phone errors at low frequency and high level, external and USB measurement mics, calibrator, windscreens, rpm logging | item, value, unit, conditions, tag, source, url |
| `recording_distance.csv` | DERIVED: how far from the tip a microphone must be so the level stays under a chosen ceiling, from the level at 0.5 m (free field, compact source; r = 0.5 · 10^((L − T)/20)) | L_0p5m_dB, target_max_dB, distance_m, distance_ft, note |
| `playback_weighting.csv` | DERIVED: BS.1770 K-weighting computed from its published 48 kHz biquad coefficients (normalised at 997 Hz), with IEC 61672 A and C weighting from the standard formulas | f_Hz, K_weighting_dB_re_997Hz, A_weighting_dB, C_weighting_dB |
| `playback_devices.csv` | Measured or published low-frequency limits of playback devices (micro-speakers, laptops, earbuds, car audio) | device_class, finding, value, tag, source, url |

Rows were also appended to `legal_tests.csv` (BAR's J1492 statement, 13 CCR 1036, the CHP driving procedures, the federal
motorcycle Appendix I-1, Laguna Seca day types) and to `measured_levels.csv` (a measured minivan cabin with and without
seats, a hatchback boom, a path-analysis case).

## Added in follow-up 2026-11-24 pass 2 (cabin drone prediction)

All derived files: the formula is in the file or in the brief (docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md, section
"Follow-up 2026-11-24 pass 2"). c = 343 m/s in the cabin (20 °C / 68 °F); inches and mm, °C and °F given where a row has a
dimension or a temperature.

| File | What it holds | Fields |
|---|---|---|
| `cabin_modes.csv` | Published cabin acoustic modes by body style (measured, FE, analytical, patent), with trim state, damping and box-model comparison where stated | vehicle, body_style, data_kind, condition, interior_length_m, interior_length_in, mode, f_Hz, damping_pct, box_estimate_Hz, box_vs_reported_pct, tag, source, url, notes |
| `cabin_boom_band.csv` | DERIVED lookup: body style + ASSUMED interior length → rigid box f1 = c/(2L), furnished f1 × 0.90 (one measured minivan), boom band = furnished f1 × (0.85 … 1.15), the second longitudinal mode, and the RPM at which V8 order 4, V6 order 3, I4 order 2 and a V8 in V4 mode (order 2) hit the band | see header; tag says the lengths are assumptions: measure the car |
| `cruise_firing_frequency.csv` | DERIVED: engine RPM in top gear (converter locked, no slip) = mph × axle × top gear × 336.13 / tyre diameter (in); firing frequency f = RPM × N_cyl / 120 (four-stroke); V8 in V4 mode = RPM/30; V6 in 3-cylinder mode = RPM/40. Top-gear ratios from the sources named per row; Muncie direct top gear is an assumption | transmission, top_gear_ratio, ratio_source, axle_ratio, tire_diameter_in/mm, speed_mph/kmh, engine_rpm_locked, f_fire_I4/V6/V8_Hz, f_V8_in_V4_mode_Hz, f_V6_in_3cyl_mode_Hz, tag |
| `drone_cures_measured.csv` | Published drone cures with numbers: side branches and Helmholtz cans (dimensions, measured branch gas temperature, where measured), ANC, body and isolator fixes, cylinder-deactivation bulletins, what packing absorbs at 125 Hz | case, cure_type, vehicle_or_rig, engine, drone_Hz, drone_rpm_and_order, dimensions_in, dimensions_mm, gas_temp_C, gas_temp_F, where_measured, before_dB, after_dB, change_dB, quality, tag, source, url, notes |
| `panel_transmission.csv` | DERIVED mass-law TL (field incidence, 1/3 octave: TL = 20 log10(m f) − 47.5) for typical steel and glass, 31.5–250 Hz; open-area limits TL_max = 10 log10(1/open fraction); measured panel resonances on cars (30–190 Hz); leak paths behind the rear bumper (pressure-relief valves, extractors) from service bulletins | row_kind, element, thickness_mm/in, surface_density_kg_m2/lb_ft2, f_Hz, TL_dB, formula_or_value, tag, source, url, notes |
