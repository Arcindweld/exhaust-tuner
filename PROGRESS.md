# Sound round six (agent93/snd6) - progress

## Done
- item 1 intake as a second playback source (rec.mouths in runSpeed, read only and bit-identical to the base; sndIntakeOf,
  sndInTwin, sndInMix, wsndRender = mix of wsndRender1; Sound tab controls; tests/intakesnd_ui.js 23 PASS). Throttle rule:
  transparent unless choked (an R-C lumped plate model was tried and dropped: it made 0.8 atm opaque above 5 Hz).
  Default V8 behind the car at WOT 3,500: intake -37.6 dB under the exhaust.
- coordinator add-on: stationary test 104.9 -> 103.7 dB(A) on this machine (the centre two-tip sum replaced by one
  outlet + the other at its distance/phase, legalSpl); single tip 102.4; open headers 116.5 (muffler -12.8 dB); no-load
  manifold 19.8 kPa; source mass-flow (volume source would be louder); still trips "check the model". legalnoise_ui PASS.
- item 2 (part): TL harness tools/sound/snd6/tl.js (long-pipe anechoic in time, straight-pipe reference); C01 agrees with
  1-D theory within 0.15 dB; side-branch defect found (one FV cell holds one gas speed: lumped branch passes ~half the
  wave, C03 6 dB flat); fix = 1-D stubs at a junctionN node (wsndStubify; helm neck +0.85a): C03 peak 88 Hz 34.9 dB
  (meas 89, 38), 60/70 Hz within 2 dB, 80-120 Hz 3-4 dB low. Perforate Cc 0.61 in branchStep (PERF_CC). C04 lumped slices
  miss badly (no axial annulus waves): documented.

- items 2-5 code done (see docs/SOUND_ROUND6_2026-11-24.md); listening files rendered (render6.js, wav16raw)
- tests so far: intakesnd 22, mufval (C02 600 Hz now a documented miss), legalnoise 20, endrad 45, wavekat 21, wavegas 136,
  rec 17, consistency 70, jobs 59, wsnd 26, ls3sig 16, restemp 12, hearstep 8, idle6 3 + 1 documented miss

## Running
- nothing

## Next
- see docs/SOUND_ROUND6_2026-11-24.md (C04/C05/C06 coupled annulus, momentum junction for the X, idle loop retune, valve element, heat-transfer fit, RS 660 1,500 RPM relabel)
