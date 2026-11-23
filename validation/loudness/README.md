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
