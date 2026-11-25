# Round eleven progress (branch agent130/r11, worktree /home/claude/wt-r11)

Scratch and logs: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/r11/
Listening pairs: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/r11_ab/

## Items
1. Bike silencer over-attenuation: STARTED (reading code; measuring script tools/sound/r11/bikecan.js)
2. Target search time estimate: not started
3. Gen III Hemi names: not started
4. Packed resonator sized by pipe: not started
5. 660 twin top end: not started

## Notes
- legalLevel/legalSpl use W.exitOrd: harmonics 1-24 of the 720 cycle = half orders 0.5-12 only (1,050 Hz on the twin at
  5,250 RPM); no jet, no flow noise, no shell in the test-point level.
- Bike can (wsndAutoSys bikeV): packed straight-through, core from the Mufflers tab (m-por/m-ph/m-pw), packing m-pack;
  wsndExt adds no `flow` entry for a packed can and no shell (no w/h).
- Packing is the after-run filter (calcAbsorb TL packed - bare) at the run's gas T and core Mach (sndPackAt, r3).
- Street test cell size: WSND.dx 0.02 m.
