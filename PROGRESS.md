# Sound realism round 3 — progress (branch agent44/sound3)

Worktree /home/claude/wt-sound3. WAVs: scratchpad/sound_ab3/ only.

## Status
DONE (all items worked; see docs/SOUND_REALISM_ROUND3_2026-11-21.md). Files in scratchpad/sound_ab3 with levels.txt.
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
- 1b done: wsndSpec builds opt.merge (W.merge from wsndAutoSys: Quick nPipes 1 on V engines (Y 305 mm assumed) or Crossover tab Y; also OpenWAM line with Crossover 'y'); legs at collector outlet bore, merged pipe = line; pieces (three-pass stubs, auger) -> no merge (note). Tested: Mustang q-pipes=1 -> exits 1, half orders cancel.
- 2 done in code: sndBlipTrack3/sndBlip3/sndSynthMix (MVEM, ETC 0.1 s, J 0.255 kg m2 per 2.5 L, Vm 1.45 Vd, IMEP linear in p via part runs at 0.55 atm, lift speed bisected so peak = top, 15 kPa floor). Default V8 (5.7 L, J 0.585): 750->2900 peak in 0.29 s (round 2: 0.13 s with J 0.32). Mustang TBD.
- 3: correction is not doubled (slices bare); now at run's tip gas T, core Mach, Rk = mu(T)/mu(293). TL calc: packed-bare at 1k/2k: design 14.3/25.0 -> hot+flow+Rk 15.9/29.7 (i.e. fixes do NOT brighten it). Real-world data numbers not found (Lee thesis only qualitative).
- 5: flow noise stage implemented (SRL damper law), sources at muffler openings; idle power tiny.
- 6/0: AR(2) cycle sequence with RS 660 measured lag1 -0.09 lag2 0.544 (sndCycZ, cyc3). Solver's own cycles do not alternate (0.8 % COV); pulse insensitive to burn (-23 % IMEP -> +3 % pulse). Patent US5921221 (Daw model quoted): no anti-correlation at stoich V8 idle. Engine mechanical noise: NOT implemented (only diesel structure attenuation found: Cao 2015 Purdue thesis fit; AVL curve only plotted).
- recordings idle stats: work/idlestats.json
- item 4: work/exp4.jsonl (Mustang WOT 2500 variants). Centre sum of tips exact (+6 dB, identical tips).
- 17:55 deliverables: mustang dual/single, v8_xo done (sound_ab3); v8_muf, v8_res, rs660 running. Tests passed so far: restemp_ui, wave_wasm, wsnd_ui (pin 10.1->3.7 dB updated), wsndwav, wsndpar, wsndxo, wsndmis, wsndload, sound_ui, progress_ui, staleness_ui, jobs_ui 59, jobfix_ui 76, ui_ui 312, incremental_ui. wsndreal_ui running.
- item 4: order 9 = primaries' half-wave (f L ~ 300 Hz m), passed by H near collectors; 10 mm grid same. Doc drafts in work/doc_s*.md
- Mustang blip: 650->3300 in 0.34 s (r2 0.17 s), J 0.505.
