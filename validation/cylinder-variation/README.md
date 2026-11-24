# validation/cylinder-variation

Numbers behind docs/RESEARCH_CYLINDER_VARIATION_2026-11-24.md: how unequal real cylinders are, and what that does to the
sub-firing orders. Numbers and citations only; no audio, no figures copied. Tags: **verified** (read in the opened source),
**verified (abstract)** (only the abstract was open), **maker's claim** (patent or vendor statement), **forum report**
(a named public forum post; anecdote, not a measurement programme), **owner** (measured or modelled in this repo, path
given), **derived** (arithmetic in the row or in the analysis script), **secondary** (read in a source that cites the
original). Inches and millimetres are both given where a length appears.

| File | What | Fields |
|---|---|---|
| `imep_spread.csv` | Measured cylinder-to-cylinder spread of air (VE), fuel (trim, lambda), compression, spark timing and IMEP; service limits; the tool's own pulse-sensitivity runs | engine, fuel_system, manifold_or_setup, condition, quantity, value, unit, statistic, tag, source, url |
| `afr_egt_by_cylinder.csv` | Exhaust temperature and fuel-air spreads by cylinder (aircraft rules of thumb, tuner reports), and which cross-plane V8 cylinders are hurt by a same-bank neighbour | engine, setup, condition, quantity, value, unit, tag, source, url |
| `suborder_levels.csv` | Published or repo-measured levels of sub-firing orders relative to the firing order (tailpipe, in-duct, crank speed), plus the derived source-pattern levels from the script | engine, setup, condition, signal, quantity, value, unit, tag, source, url |
| `analysis/suborder_from_imbalance.py` | Pulse-train arithmetic: random fixed spread (Monte Carlo against the closed form), one weak cylinder, bank offset and per-bank trains on the five cross-plane V8 firing orders in the tool, the cycle-to-cycle floor, the inversion (spread needed for a given dominance) and path-length offsets. Run `python3 -I analysis/suborder_from_imbalance.py` (about 1 s) | prints `analysis/out_table.txt`; writes `analysis/results/*.csv` |
| `analysis/results/random_spread.csv` | n_cyl, amp_sd_pct, timing_sd_crank_deg, powermean_dB (mean power of the sub-orders below the firing line, re firing), closed_form_dB, loudest_median_dB and loudest_p90_dB (the loudest sub-order over 4,000 draws) | |
| `analysis/results/one_weak_cylinder.csv` | n_cyl, deficit_pct, numeric_dB, exact_dB = 20 log10(delta / (N - delta)) | |
| `analysis/results/bank_offset_v8.csv` | firing_order, bank_sequence (A/B along the firing order), level of crank orders 0.5-3.5 re order 4 for a 10 % bank-to-bank amplitude offset; -300 means exactly zero | |
| `analysis/results/follower_penalty_v8.csv` | firing_order, follower_cylinders (the two that fire 90 deg after a bank neighbour), deficit_pct, levels of crank orders 0.5-3.5 re order 4 (integer orders only) | |
| `analysis/results/crossplane_bank_trains.csv` | per bank: cylinder sequence, firing gaps, which cylinder fires 90 deg after its bank neighbour, levels of orders 0.5-4 of that bank's own pulse train | |
| `analysis/results/cycle_floor.csv` | n_cyl, sigma_c_pct, floor per analysis bin (numeric and closed form sigma_c^2 B / f_fire), floor integrated over one firing-frequency band (= sigma_c^2) | |
| `analysis/results/inversion.csv` | n_cyl, dominance_dB, pipe_tilt_dB, random_amp_sd_pct_needed, one_weak_deficit_pct_needed ("impossible" when it would take more than a dead cylinder) | |
| `analysis/results/path_offset.csv` | n_cyl, rpm, extra_path_mm, extra_path_in, offset_crank_deg, loudest_suborder_dB (one cylinder's pulse arriving later; sound speed 550 m/s ASSUMED) | |

All script levels are SOURCE pattern levels at equal pulse spectrum: the pipes' own transfer adds a tilt (dB at the
sub-order minus dB at the firing order). They are not a prediction for a car; the wave solver supplies the transfer.
