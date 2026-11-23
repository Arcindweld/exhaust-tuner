# agent57/snd5 — sound round 5 progress

## Done
- radiating open end (opt.endRad), wall boundary-layer loss (opt.wallLoss), limiter option (opt.limiter), all JS-only and
  refused by rustSpec; the sound path uses all three by default (Sound tab "Pipe acoustics")
- volume-flow monopole (SND_L.src 'volume', Jones and Brown 1981 eq. 26) default
- rasp indicator (rec.steep, sndRasp) in the "Playing" captions
- measurements: |R(ka)|, pipe Q, limiter loss, wall loss vs Kirchhoff, RS 660 / Outback orders vs recordings, weak/strong trace
- web/tests/endrad_ui.js; specparity allow-list; validation/jones-brown-1981

## Running
- run caches (Mustang r5, glasspack WOT), then sequence caches, drone sweep, listening pairs

## Next
- tests one at a time; docs/SOUND_ROUND5_2026-11-23.md; engine-layer set recalibration
