# validation/job-outputs

Data behind docs/RESEARCH_JOB_OUTPUTS_2026-11-23.md. Numbers and citations only. Read 2026-11-23.
`evidence` / `confidence`: verified (read on the page), maker's claim (a maker's or shop's own statement), derived
(worked from sourced inputs; the arithmetic is in the row), unverified (forum or not found). Prices are as shown on
the date read and are not for use as the shop's own figures.

| File | Rows are | Fields |
|---|---|---|
| labour_hours_published.csv | published hours for a job type | job_type, scope_note, figure, unit, who, source_title, source_url, date_read, evidence |
| estimating_coefficients.csv | coefficients for the hours model (§1.4) | coefficient, value_low, value_high, unit, basis, source_title, source_url, confidence |
| consumables.csv | gas, filler, tungsten, purge figures | item, value, unit, metric_value, metric_unit, condition, source_title, source_url, date_read, evidence |
| torque_and_checks.csv | torque values, clearances, expansion, leak-test pressures | item, value_imperial, value_metric, condition, source_title, source_url, date_read, evidence |
| warranty_and_care.csv | public warranty terms and care guidance (paraphrased; not legal advice) | maker_or_shop, kind, period, covers, excludes, other, source_title, source_url, date_read, evidence |
| lead_times_and_outside_services.csv | coating, bending, dyno, print-time | service, provider, lead_time, price, unit, notes, source_title, source_url, date_read, evidence |
| job_log_template.csv | header only: one row per finished job for the calibration in §1.5 | job_id … ratio_actual_over_est, notes (est_hours_model is the estimate made before the job; actual_* are logged hours by phase) |

Conversions done here: 1 ft-lb = 1.3558 N·m; 1 in-lb = 0.11298 N·m; 1 cfh = 0.4719 L/min; 1 psi = 6.895 kPa;
µm/m/°C ÷ 1.8 = µin/in/°F.
