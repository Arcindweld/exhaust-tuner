# Round seventeen progress (branch agent138/r17)

The brief is the coordinator's brief_r17 (scratch). Order: A, A2 (owner's decision on the default detail and honest time guesses), B, C,
D, E, F, G, H. Scripts and result files: tools/sound/r17/ (results/).

| item | state | measured | left |
|---|---|---|---|
| A trust gate | done | valve reversals a cycle 2-4 (Camaro, dead band 2 %), 2,103 with round fifteen's valve (chatter17.json); mass balance 1e-11 %; time step below half the grid's limit within 0.3 dB (idle) and 0.22 dB (2,300 RPM), the top octave 2.2 dB (trust17_camaro20.json); "Hear my exhaust" on the Camaro shows the four checks and plays | the played levels before/after (A_levels.json) |
| A2 default detail, time guess | in progress | default rule changed (4+ cores: Detailed) | timing of four presets at 20 mm and two at 10 mm; the guess corrected |
| B valve-event noise | code in the page | law against measured valve noise: mean -0.7 dB, sd 5.7 over 32 points (b17_law.json) | listening measures, renders |
| C full-band linear path | code in the page | network solver against analytic: resonances within 0.04 %, Q within 1.7 % (c17_unit.json) | against the 5 mm solver, renders |
| D damping | not started | | |
| E A/B builds | not started | | |
| F render a drive | not started | | |
| G order map | not started | | |
| H leftovers | not started | | |
