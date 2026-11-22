# Sound realism round 3 — progress (branch agent44/sound3)

Worktree /home/claude/wt-sound3. WAVs: scratchpad/sound_ab3/ only.

## Status
- [ ] 0 (owner, top) low-end rumble: idle time structure (half-cycle-rate modulation, serial correlation of cycles, Daw et al.), engine mechanical/combustion-noise estimate from cylinder pressure (evaluate), analyze.py: envelope modulation spectrum, per-cycle autocorrelation lags 1-4, roughness metric; rs660_round3 with >=5 s idle; v8_idle_r3.wav 8 s
- [ ] 1a Tw passed to muffler pockets / slices / Helmholtz / J-pipe; IL re-check
- [ ] 1b Y-merge for single-exit systems
- [ ] 1c resonator 3 ft / 6 ft compare
- [ ] 2 blip: manifold filling, throttle time, inertia, friction; manifold-pressure-interpolated sound
- [ ] 3 straight-through packed muffler correction
- [ ] 4 order 9 at 2,500 RPM WOT investigation
- [ ] 5 flow noise search
- [ ] 6 idle roughness
- [ ] deliverables, levels.txt, report, tests

## Notes
- 1a done in code: wsndExt pockets/perforated slices get lineTw -> collector Tw (650 K) in wsndSpec; Helmholtz/J-pipe Tw = m-tres (W.tres for Quick) +273.15; parts.tw=false = round two. Baffle chambers are line segs (already line Tw). Three-pass stubs are pipes (already line Tw) -> its 21 dB miss is NOT the Tw: TM with stub at 650 K changes <=2.5 dB.
- ilcheck.js extended (keys baffle,pass3,ext,perf,helm; tw; TM in tip gas and shell gas). After: work/il_after.json.
- Sources found: Tao 2016 thesis (K_m = f_tau df/f^2, f_tau 0.245 Hz, eq 4.22/4.41, cold, beta .5-.8, 7-25 m/s, <2 kHz); SRL damper formula via Arup Strutt help: Lw(f0)=K_D-18+10lg f0+50lg Uc+10lg S+10lg D, K_D=5.0-10.7lg St (St<25), 40.2-35.9 lg St (St>25), St=f0 D/Uc. Inertia: Stotsky, Egardt, Eriksson 2000 JDSMC 122: Je 0.255 kg m2, Vm 5 L, 2.5 L I5; McMahon & Hedrick 1989 PATH UCB-ITS-PRR-89-5: 0.1454 kg m2 engine+converter pump, V6 3.8 L?, Vm 3.4 L. ETC settling <=100 ms design criterion: Loh et al 2013 Engineering 5:587.
