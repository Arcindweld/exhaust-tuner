# silencer-floor (2026-11-25)

Data behind docs/RESEARCH_SILENCER_FLOOR_2026-11-25.md. Numbers and citations only.

- `self_noise_estimates.csv`: self-noise of the stationary-test flow worked out from published laws (all rows *derived*).
  Fields: case; VE (volumetric efficiency, model's own); gas_T_K; outlet_ID_mm; peak_factor (instantaneous / mean
  velocity, assumed); mass_flow_kg_s; U_m_s; mach; SRL attenuator law (55 log V + 10 log N + 10 log H − 45, octave
  shape −4…−28) as LwA and LpA at 0.5 m over hard ground (Lw − 2.0 dB); Woods (47 + 10 log S + 55 log V − 45, shape
  −6…−29); VDI 3733 overall Lw (unweighted; K = 8 − 0.16 U); jet Lw with the tool's K = 6e-5; tag; inputs_source.
- `breakout_estimates.csv`: ASHRAE 1991 duct break-out TL (via Arup Strutt) for can-sized shells (all *derived*):
  shell, material, wall_mm, mass_kg_m2, TL at 125–2,000 Hz (dB), min_TL_dB (geometric floor), tag, formula_source.
  These are long-duct formulas without end plates: an order of size, not a muffler measurement.
- `measured_facts.csv`: individual published numbers: topic, item, value, unit, conditions, tag, source, url.
