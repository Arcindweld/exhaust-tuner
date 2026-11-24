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

## Running
- C02 with stub pockets (c02s)

## Next
- item 3: Y-pipe case (tools/sound/snd6/ypipe.js written, needs tools/sound/snd6/v6_base_spec.json from the page),
  X crossing length (two nodes + crossing pipe), mic slightly off-centre for duals
- item 4 idle vacuum input; throb loop (one-cycle delay, gain 1.8, charge loop on ITBs, bike inertia 0.02 estimate)
- item 5 Gordon law + perforate whistle flag; item 6 valve write-up (part-open K/K0 = (1-sin th)^-3.02)
- listening files, doc, regression tests
