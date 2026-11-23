# validation/engine-noise

Numbers behind docs/RESEARCH_ENGINE_NOISE_2026-11-23.md (engine, intake, shell and other sound that is not the tailpipe
pulse). Numbers and citations only; no audio. Tags: **verified** (read in the opened source), **secondary** (read in an
opened source that cites an older original that was not opened), **derived** (arithmetic shown in the doc or in the
row), **owner** (measured in this repo's own recordings or video checks), **assumption** (not sourced; a placeholder).

| File | What | Fields |
|---|---|---|
| `level_laws.json` | Engine-radiated level laws (ISVR/Anderton family, Priede exponent), worked values, the owner's no-load slopes, load effects, an SI combustion-noise metric | `laws[]`: id, formula, units, engine, conditions, slope_dB_per_doubling_speed, tag, source, url. `load_effects[]`: what, dB or dBA, tag, source |
| `events_and_bands.json` | Frequency bands of each mechanical/combustion source, measured event timings (crank angle of 720), GDI findings, synthesis-practice findings, and the timing placeholders that are not sourced | `bands_Hz[]`: source, band [lo, hi], tag, ref. `measured_events[]`: what, crank_angle_deg_of_720, conditions, tag, ref |
| `source_levels_and_asymmetry.csv` | Source levels (truck sideline, shell vs outlet), orifice directivity, surface contributions of a V6, the owner's learned-layer residual levels, published cylinder-to-cylinder spreads | kind, item, value, unit, conditions, tag, source |
| `derived_suborders_from_cylinder_spread.csv` | DERIVED: expected level of the non-firing cycle orders produced by fixed per-cylinder pulse-amplitude spread (standard deviation, %) and timing spread (crank degrees), relative to the firing harmonic, for 2, 4 and 8 cylinders; Monte Carlo over 4000 draws of a train of identical pulses | n_cyl, amp_spread_pct_sd, timing_spread_deg_sd, suborder_mean_dB_re_firing (mean over cycle orders 1..n-1 in dB), min_dB, max_dB |
| `derived_suborders_log_manifold_v8.csv` | DERIVED illustration: a V8 (firing order 1-8-7-2-6-5-4-3) whose pulses reach a common point after an extra path of 0-3 port spacings (111.8 mm, sound speed 550 m/s assumed) as in an end-outlet log manifold, equal legs between banks | rpm, outlet (rear/front), powermean_suborder_dB_re_firing (crank orders 0.5-3.5), max_suborder_dB |

The two derived tables are pulse-train (source) levels only: the pipes filter each line, and the wave solver already
handles per-cylinder primaries. They show orders of magnitude, not a prediction for a given car. The formula for the
first table is in the doc (section 6.3): sub-order power / firing power = (sigma_a^2 + (k sigma_phi)^2) / n.

Follow-up pass 2 (2026-11-23): `events_and_bands.json` gained three measured events (piston-slap onset window from a
Honda skirt-pressure study, a measured slap band on a single-cylinder SI engine, GDI pump/injector peak alignment from a
Hitachi patent) and one band; `source_levels_and_asymmetry.csv` gained the 1 m engine-noise measurement convention and
two pass-by ranking rows.
