# Port-flow library (flow-bench data for preset heads)

Brief: `docs/RESEARCH_PORT_FLOW_2026-11-24.md`. Numbers and citations only. Every flow number is the source's own;
nothing is scaled or estimated. Derived columns (coefficients, tool cfm) are computed by the script and say so.

## Files

| File | What it is |
|---|---|
| `heads.json` | Master data: `sources` (id → author, title, test conditions as the source states them, URL) and `heads` (one record per head as published). |
| `port_flow.csv` | One row per head per lift (built from `heads.json`). |
| `patterns.csv` | Medians and spreads by head type and subset (Q3 of the brief). |
| `tool_comparison.csv` | Bench cfm against the page's current valve law, and against the proposed exhaust cap, for eight heads. |
| `analysis/port_flow_analysis.py` | Builds the three CSVs plus the two below. `python3 -I validation/port-flow/analysis/port_flow_analysis.py` (seconds, standard library only). |
| `analysis/head_summary.csv` | One row per head: peak flows, E/I, best seat coefficient and its L/D, low-lift curtain Cd, L/D at 95 % of peak, tool/bench at the best lift. |
| `analysis/fitted_caps.csv` | Median seat coefficient at the best lift per head type, and the seat cap that would centre the page's law on it with cd 0.7 kept. |

## `heads.json` record fields

`id`, `engine`, `preset` (closest id in `validation/preset-data/presets_verified.json`, or null), `family`
(`2v-wedge`, `2v-wedge-ls`, `2v-wedge-bbc`, `2v-hemi`, `2v-sohc`, `3v-sohc`, `4v-pentroof`, `4v-pentroof-moto`,
`4v-moto-twin`, `2v-aircooled-hemi`, `2v-hemi-dohc`), `head`, `dIn` / `dEx` (valve head diameter, inches, as
published; null = not in the source), `nv` / `nvIn` / `nvEx` (valves fed by the flowed port; default 1, or 2 for
`4v*` families), `dp` (test depression, in H₂O; null = not stated), `bore` (in), `pipe` (`y` stub/curved pipe on the
exhaust, `n` none, `manifold`, `unstated`), `pipe_d` (in), `src` (key into `sources`), `q` (quality, below), `stock`
(true = factory casting as delivered or with only a valve job), `lift` (in), `in` / `ex` (cfm; null = not given),
`ex_nopipe` (same head without the pipe, where the source gives both), `note`.

## `port_flow.csv` columns

engine, head, valve diameters `d_int_in`/`d_int_mm`/`d_exh_in`/`d_exh_mm`, `n_int`/`n_exh`, `lift_in`/`lift_mm`,
`int_cfm`, `exh_cfm`, `exh_cfm_nopipe`, `depression_inH2O` (blank = not stated), `depression_basis`, `bore_in`,
`exh_pipe` (y/n/unstated/manifold), `pipe_d_in`, `source`, `quality`, `note`, and derived:
`cd_curtain_*` (effective area ÷ n·π·D·L), `cf_seat_*` (effective area ÷ n·π·D²/4), `l_over_d_*`, `tool_cfm_*`
(what the page's law 0.7 × min(π D L, 0.85 π D²/4) gives at that lift and depression).

Effective area from cfm: the page's own `benchCdA` law (isentropic orifice, bench reference air 101.325 kPa and
288.71 K, 249.089 Pa per in H₂O, γ 1.40). Where the depression is not stated the derived columns assume 28 in H₂O;
if the true value was 25 in, those coefficients are 5.4 % high; if 10 in, 63 % high (so 10 in data must be stated).

## Quality

* **A** maker's published sheet or catalogue with the bench conditions printed (depression, and for AFR bore,
  intake radius plate and exhaust pipe).
* **B** magazine or named-shop test with depression stated (or a maker's sheet without conditions), numbers in text.
* **C** forum post, compilation, single point, or depression / valve size missing.

## Limits

Bench data are cold steady flow at about 7 kPa (28 in H₂O, pressure ratio 1.07). The engine's exhaust valve
sees pressure ratios of 2 to 5 at blowdown, hot gas, and moving valves; see brief section 1.4. Valve sizes for E7TE
(1.78/1.45 in), 2JZ-GTE (33.6/29 mm), 1JZ-GTE (31/30 mm) and LS7 stock (2.205/1.610 in) come from a different source
than the flow numbers (stated in each `note`).
