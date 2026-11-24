# Other engines: turbo-diesel pickups, powersports, small engines (data, 2026-11-23)

Numbers with citations only; the reasoning is in docs/RESEARCH_DIESEL_POWERSPORTS_SMALL_ENGINES_2026-11-23.md.
Tags: verified (read in the source opened), maker's claim, derived (arithmetic shown), secondary (dealer, enthusiast
site, track rules), unverified. Inch and metric both given where the field is a dimension.

- `preset_candidates.csv` — engine data for possible presets. Fields: engine, field, value, unit, source, confidence.
  Not applied; `validation/preset-data/presets_verified.json` is untouched. Conflicts between sources are noted in the
  row (e.g. 2019 Cummins compression ratio: Stellantis 16.2 / 19.0 against DieselHub 16.5 / 18.8).
- `backpressure_limits.csv` — maker and programme maximum exhaust back-pressure. Fields: engine, application,
  limit_kPa, limit_psi, limit_inHg, limit_inH2O, where_measured, conditions, tag, source, url. Conversions use
  1 kPa = 0.145 psi = 0.2953 inHg = 4.0147 inH2O (DieselNet).
- `ohv_sound_limits.csv` — off-highway and snowmobile sound limits and the stationary test set-up. Fields:
  jurisdiction_or_body, vehicle, limit_dBA, model_years, test, distance, engine_speed_rule, notes, tag, source, url.
- `spark_arrester_rules.csv` — USDA Forest Service qualification rules. Fields: item, value, units, conditions, tag,
  source, url.
- `cases.json` — check cases per family (diesel D1-D5, powersports P1-P5, small engine S1-S5). Per case: id, family,
  engine, inputs, measured, derived (with arithmetic), use, source, url, tag.
