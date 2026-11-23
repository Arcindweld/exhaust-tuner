# validation/exhaust-design — data for the exhaust-design and intake research follow-ups

Numbers and citations only, from docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md and docs/RESEARCH_INTAKE_2026-11-23.md
("Follow-up 2026-11-23 pass 3"). Tags: **verified** (read in the named source), **maker's claim**, **derived**
(arithmetic in the brief), **unverified**.

| Key in `exhaust_design_followup_p3.json` | What | Fields |
|---|---|---|
| `turbo_runner_rules` | Turbo manifold sizing rules from books (via AutoSpeed) and makers | rule, who, via/url, tag |
| `kim_2023_simulated_sweep` | Simulated runner diameter, length and volume sweep on a 1.0 L triple | engine, baseline (mm), ratios, results, tag |
| `measured_turbo_layout` | Dyno tests of cast vs tubular manifold, extra pre-turbine length, OEM vs tubular | engine, configs, hp, lbft, boost/back pressure (psi gauge), source |
| `derived_turbo_example` | Worked gas-speed check for a 400 hp 2.5 L five | per-runner flow (kg/s), density (kg/m³), cycle-mean speed by runner ID (mm → m/s) |
| `bends_backpressure_lancer` | Seven post-cat bend styles on one car | system, hp, psi, dB |
| `motorcycle` | Twin and V4 exhaust tests | rows per `fields` |
| `materials` | Aluminized steel limits from mill sheets | limits °F/°C, expansion µm/m·°C |
| `bend_thinning` | Wall-thinning formula, LANL table, a measured Honda hot bend | percentages by D of bend (CLR ÷ OD) |
| `intake` | Contraction K (Crane), inlet gas-speed history, throttle tests, FSAE diffuser angles | see keys |

Units: psi gauge unless stated (1 psi = 6.895 kPa); mm with inches in the briefs (in = mm ÷ 25.4).
