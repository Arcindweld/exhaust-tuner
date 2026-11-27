# Round seventeen progress (branch agent138/r17)

The brief is the coordinator's brief_r17 (scratch). Order: A, A2 (owner's decision on the default detail and honest time guesses), B, C,
D, E, F, G, H. Scripts and result files: tools/sound/r17/ (results/).

| item | state | measured | left |
|---|---|---|---|
| A trust gate | done (Camaro's played sound byte-identical before/after, A_levels.json) | valve reversals a cycle 2-4 (Camaro, dead band 2 %), 2,103 with round fifteen's valve (chatter17.json); mass balance 1e-11 %; time step below half the grid's limit within 0.3 dB (idle) and 0.22 dB (2,300 RPM), the top octave 2.2 dB (trust17_camaro20.json); "Hear my exhaust" on the Camaro shows the four checks and plays | the played levels before/after (A_levels.json) |
| A2 default detail, time guess | done (code), r16_ui detail not re-run | default 4+ cores: Detailed; first guess x 1.226 c^-0.572 (time17.json: four presets within -19..+20 %; r17_ui guess 4 PASS); 10 mm factor by cylinders (3.73 V8, 1.90 twin) | 5 mm factor provisional |
| B valve-event noise | done | law against measured valve noise -0.7 dB mean, sd 5.7; none at a no-load idle (cylinder below the port at EVO, evo17_*.json) | idle manifold vs published friction (next round) |
| C full-band linear path | done (r16_ui idle swing 1-2.3 kHz fails with it on) | analytic: resonances within 0.04 %, Q within 1.7 %; displacement source; against the 5 mm solver's tip VOLUME flow at 2,300 RPM within 3 dB 157-5000 Hz but four bands; idle 4-10 dB low; against the tip MASS flow (what the page plays) 3-30 dB low in 0.3-3 kHz (cd17_*.json) | the mass/volume question, the crossover dip, the top above 12.8 kHz |
| D damping | done | no published pipe loss missing (cd17_*.json) | packing / baffles: muffler round |
| E A/B builds | done (open pipes) | E1-E4 in scratch r17_ab, band shares and measures in the write-up | like-for-like silencers |
| F render a drive | not done | | all |
| G order map | done | beside every Sound-tab play; om17.py for files | reference maps not made |
| H leftovers | not done | | all |
