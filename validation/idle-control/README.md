# Idle control and rotating inertia: data for the idle model (2026-11-23)

Numbers with citations only. Findings and reasoning: `docs/RESEARCH_TWIN_IDLE_THROB_2026-11-23.md`, section
"Follow-up 2026-11-23 pass 2". Tags: verified (read in the opened source), maker's claim, derived (arithmetic shown
in the JSON or the brief), secondary (value quoted by another document), low confidence, ASSUMED.

| file | fields |
|---|---|
| `idle_control_parameters.json` | loop structure (fast spark loop, slow air loop, per-cylinder balance loop, lambda loop) with update rates; delays in crank degrees; idle spark and spark authority; gain examples in deg of spark per rpm; torque per degree of spark; exhaust temperature/enthalpy rise with retard; the loop-gain formula and its stability ranges; per engine class: inertia range and default, idle rpm, ASSUMED indicated work per cycle and torque-per-degree, the spark gain K_theta for a loop gain g = 0.5 (well-behaved) and g = 1.6 (the RS 660's alternation) |
| `inertia_data.csv` | engine, class, displacement (L), components included, inertia (kg m2), per litre, how obtained, tag, source |
| `idle_specs_and_bulletins.csv` | vehicle, engine, item (idle spec or service bulletin), value, how idle is controlled, tag, source |
| `analysis/b1_rs660_order_of_events.py` -> `rs660_order_of_events.json` | RS 660 idle: per firing lobe (two per cycle): mean preceding/following lobe interval (ms), correlation of lobe energy with the preceding and following interval, same-lobe lag-1 correlations, elasticity of ln energy on ln interval; per cycle: fast (9-cycle-detrended) and slow (9-cycle means) elasticity of ln energy on ln duration, their correlations, sd (%) |
| `analysis/b2_outback_alternation.py` -> `outback_alternation.json` | Outback warm idle: cycles, rpm, energy (broadband, 30-200 Hz) and duration autocorrelation lags 1-4, energy-duration correlation, signed alternation correlation, fast sd (%), cycle-rate sd (%), hunting spectrum top peaks (Hz, resolution), hunting rpm sd, mean hunting period from up-crossings (s) and in cycles |

Scripts: numpy/scipy, seconds each, run from `analysis/`; they import the RS 660 helpers from
`validation/rs660-2026/analysis/throb_common.py` and read only the repo's own recordings.

Limits: one phone microphone per recording; speed from the sound (no crank sensor); no spark, rpm or lambda log.
In b1 the lobe finder failed on the 28-31 s stretch (its lobe intervals, 15 and 63 ms, are not 270/450 degrees
apart), so only the 2.3-11.5 s lobe results are usable; the per-cycle numbers of both stretches are. In b2 the
0.5-5.5 s stretch has only 28 cycles (too short to read).
A free-rev rate measurement from the same recordings was tried and dropped: the comb tracker jumped between
order labels (about 1,150 <-> 1,500 rpm) instead of following the blips.
