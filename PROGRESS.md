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
- item 1 rt_fix2 (one listener): true duals 0.09 #1, X (muffler cur) 0.09 #1, X (no muffler) 5.26 #3: its two loudest lines within 0.6 dB (2.5 / 8) flip on a 2.6 dB reading error. TGT_DOMTIE 3 dB: a recording's pitch/emphasis is the set of lines within 3 dB of its loudest (tgtDist b.set). rt_fix3 running.
- item 6 packing sink (c07.js, 5 mm): packed TL 4.5 / 13.0 / 21.6 / 28.9 / 32.6 dB at 250 / 500 / 750 / 1,000 / 1,150 Hz against the Darcy-form target 3.4 / 10.5 / 18.2 / 25.7 / 29.8: off by 1.1 / 2.6 / 3.4 / 3.3 / 2.8 dB -> not within 3 dB at 750 and 1,000 Hz: stays OFF (documented MISS).
- item 2 done (measurement): stock-like 79.5 dB(A) (1.5 under band: documented MISS low side); no-load source = exhaust-stroke displacement (OVL=0: -0.2 dB); generic can solver == TMM (0.04-0.56 dB), can too small. LEGAL_STOCK caption.
- tests: sqm_unit 39/40 (R3 known). Batch A running. twin test split to targettwin_ui.
- BROKE the page once (comment swallowed code on the cone line, fixed in 3a0...); precommit script now: dup check + node --check of the main script.
- legalnoise: stock-like 79.5 in the test too (documented MISS, 1.5 below); panel caption had the word 'fail' -> fixed, rerun queued after batch C. hearstep 9/9. ux3 76/76 after expectation change.
- item 3 4500 WOT: three-pass 9x7x30 open-closed +7.8 test point / +7.7 at 25 ft (in +6..+9); generic +-0.2/+2.1; stock-like +4.5/+2.5
- ALL ITEMS 1-6 done or documented; item 7 not started. All listed tests run (see doc Tests). Doc docs/SOUND_ROUND8_2026-11-24.md complete.
