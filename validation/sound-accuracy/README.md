# validation/sound-accuracy

Data gathered for `docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md`. Numbers and citations only; no figures, audio or tables
copied wholesale.

## followup_2026-11-23_p2.json

One JSON object with one block per topic. Each entry names its `source` (author, title, year, where it was read) and a
`tag`:

- `verified`: read in the opened source.
- `verified as restated`: read in a secondary source that restates the original (the original was not opened).
- `maker`: a patent's or a service manual's claim.
- `derived`: arithmetic from sourced inputs; the method is in the entry and in the brief (follow-up pass 2, section P2-1).
- `forum`: an unverified user report, for plausibility only.

Blocks:

| Block | What it holds | Units |
|---|---|---|
| `idle_evo_pressure` | Measured inputs from a 2.0 L engine at 1000 rpm and 40 kPa, the derived cylinder pressure at exhaust opening, the model's own values, published idle vacuum specs, throttle-body balance tolerances, the derived amplification of small charge differences | bar, kPa absolute unless marked vacuum, inHg, J, N m |
| `cyclic_coupling` | When alternating strong/weak cycles appear (lean, not at stoichiometry), COV values, residual fraction against overlap | %, fraction, deg |
| `open_end_reflection` | Low-Mach reflection formula, measured |R| > 1 with outflow, end-correction fits, hot-gas radiation-resistance correlation | dimensionless, ka, M |
| `flow_noise` | Gordon's pressure-drop power law with its constant, velocity exponents, perforate whistle Strouhal range, engine broadband levels 2-5 kHz | W, dB re 1 pW, dB, Hz, m/s |
| `valve_opening_rate` | Patent rule for a gentler exhaust opening to cut high-frequency pulse noise | ratio, deg |
| `rasp` | Full citation of Ayadi et al.; a skewness criterion for crackle from jet work | dimensionless |
| `transients` | A measured free-acceleration rate with inertia, and one forum rate | rad/s^2, rpm/s, kg m^2 |
| `afterfire` | Conditions for combustion in the exhaust | % by volume, s |

Inch and millimetre values are both given where a dimension appears.
