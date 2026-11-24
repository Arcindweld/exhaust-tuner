# Sound round eight - progress (branch agent122/snd8)

Brief: items 1-7 in order (target search vs playback, street-test level, valve swing, bikes, Sound-tab usability, mufflers, extras).

## Status
- [ ] 1 target search agrees with playback
- item 1 finding so far: the X-pipe designs' read-back reads order 8 loud where the card has it 17 dB down: suspect the intake mouth added in playback (sndInMix) but not in the card. Testing inplay=ex.
- item 6 (early, needed for item 2c): sndMuf3 three-pass (C05 proportions, shared perforate annulus perfOf c.share / c.rev); tl3w.js: 10 mm cells, peak 30.4 dB at 270 Hz (target 34.5 at 245), curve within ~1 dB elsewhere below 1 kHz except 230 Hz.
- item 1 cause CONFIRMED (roundtrip.js, results/roundtrip_x2.json): with the intake muted in the clip the X design is #1 at 0.41 steps (true duals 0.11); with it 5.51 / #2. Fix: tgtInMixG / tgtHeardCyc / tgtSlimCx put the intake into the cards as the player mixes it. Verifying (rt_fix1).
- item 4 prep: e.burnMax (JS + Rust source; wasm NOT yet rebuilt) and HEAD_LAW.burnMax (unset); tools/sound/snd8/twinpow.js.
- note found: wamLevels skips the jet whenever x.intake exists (`!x.intake`): every wave run has an intake now, so the jet is never in wsndLA. Not changed yet.
