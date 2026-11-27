# Round seventeen progress (branch agent138/r17)

The brief is the coordinator's brief_r17 (scratch). Order: A, A2 (owner's decision on the default detail and honest time guesses), B, C,
D, E, F, G, H. Scripts and result files: tools/sound/r17/ (results/).

| item | state | measured | left |
|---|---|---|---|
| A trust gate | done (Camaro's played sound byte-identical before/after, A_levels.json) | valve reversals a cycle 2-4 (Camaro, dead band 2 %), 2,103 with round fifteen's valve (chatter17.json); mass balance 1e-11 %; time step below half the grid's limit within 0.3 dB (idle) and 0.22 dB (2,300 RPM), the top octave 2.2 dB (trust17_camaro20.json); "Hear my exhaust" on the Camaro shows the four checks and plays | the played levels before/after (A_levels.json) |
| A2 default detail, time guess | done (code), r16_ui detail not re-run | default 4+ cores: Detailed; first guess x 1.226 c^-0.572 (time17.json: four presets within -19..+20 %; r17_ui guess 4 PASS); 10 mm factor by cylinders (3.73 V8, 1.90 twin) | 5 mm factor provisional |
| B valve-event noise | code in the page | law against measured valve noise: mean -0.7 dB, sd 5.7 over 32 points (b17_law.json) | listening measures, renders |
| C full-band linear path | code in the page, under review | analytic: resonances within 0.04 %, Q within 1.7 %; displacement source; against the 5 mm solver's tip VOLUME flow at 2,300 RPM within 3 dB 157-5000 Hz but four bands; idle 4-10 dB low; against the tip MASS flow (what the page plays) 3-30 dB low in 0.3-3 kHz (cd17_*.json) | the mass/volume question, the crossover dip, the top above 12.8 kHz |
| D damping | not started | | |
| E A/B builds | not started | | |
| F render a drive | not started | | |
| G order map | not started | | |
| H leftovers | not started | | |
