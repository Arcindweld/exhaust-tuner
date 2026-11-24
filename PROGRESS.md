# Sound round eight - progress (branch agent122/snd8)

Brief: items 1-7 in order (target search vs playback, street-test level, valve swing, bikes, Sound-tab usability, mufflers, extras).

## Status
- [ ] 1 target search agrees with playback
- item 1 finding so far: the X-pipe designs' read-back reads order 8 loud where the card has it 17 dB down: suspect the intake mouth added in playback (sndInMix) but not in the card. Testing inplay=ex.
- item 6 (early, needed for item 2c): sndMuf3 three-pass (C05 proportions, shared perforate annulus perfOf c.share / c.rev); tl3w.js: 10 mm cells, peak 30.4 dB at 270 Hz (target 34.5 at 245), curve within ~1 dB elsewhere below 1 kHz except 230 Hz.
- item 1 cause CONFIRMED (roundtrip.js, results/roundtrip_x2.json): with the intake muted in the clip the X design is #1 at 0.41 steps (true duals 0.11); with it 5.51 / #2. Fix: tgtInMixG / tgtHeardCyc / tgtSlimCx put the intake into the cards as the player mixes it. Verifying (rt_fix1).
- item 4 prep: e.burnMax (JS + Rust source; wasm NOT yet rebuilt) and HEAD_LAW.burnMax (unset); tools/sound/snd8/twinpow.js.
- note found: wamLevels skips the jet whenever x.intake exists (`!x.intake`): every wave run has an intake now, so the jet is never in wsndLA. Not changed yet.
- item 1 second cause: the card was made at the Sound tab's listener (path on: 6 ft behind, intake 3 m further) and the test's clip with path off (25 ft, intake beside): one listener now (TGT_EAR 6 ft, free field, tgtClipP) for both. rt_fix2 running.
- item 2a measured (noload.js, results/noload.json): 3,750 no load: manifold 21.2 kPa, VE 0.163, net IMEP 1.265 bar (= the friction target 1.25), gross 2.36, cylinder at EVO 119 kPa (WOT 732), tip mass-flow rms 0.273 against 0.344 kg/s (-2.0 dB), order 4 -9.4 dB, test level 112.9 vs 119.7. Operating point fine; the no-load tip pulse is not the blowdown: suspect overlap backflow (OVL=0 run queued).
- item 5 done in code: street panel, drone tile, cruise preview, labels/time, twin words. item 4: bike can by volume rule + bikeloud_ui (queued).
