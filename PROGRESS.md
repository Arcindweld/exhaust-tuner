# Round eleven progress (branch agent130/r11, worktree /home/claude/wt-r11)

Scratch and logs: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/r11/
Listening pairs: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/r11_ab/

## Items
1. Bike silencer: measured (bc_set1-3, bc_grid25, bandil, absorb11, v8_before/after). Changes in page: calcAbsorb modal
   solve (lost digits at >=20 % open); test level to all resolved harmonics + jet (legalSpl/legalLevel/legalJet);
   bike hold on 5 mm cells (LEGAL_BIKE_DX); captions (LEGAL_BIKE_LOW, bike mufSay: R41 Annex 5). TODO: three-pass stock
   bike measurement; r11_ui 'bike' part; listening pair; doc. Kirby hole 3.5 vs 5.3: text layer scrambles digits, unresolved.
2. Target search: DONE (worker ticks -> rate; first() formula; TGT_NC measured). before: V8 237 s vs "1 min", twin 37 s vs "1 min"; after: 240/230 s, 40/36 s. Fixed total after runs finish (re-verify in final r11_ui).
3. Gen III Hemi names: DONE (ENGLIB.hemi3, 18 presets); r11_ui 'hemi'
4. Packed resonator sized by pipe: DONE in page (qResDims/qResSize/qResBasis); r11_ui 'res'; expected expectation
   changes: r10_ui res row (default V8 pipe 60.2 mm now 3.5 x 14 in), handoff9_ui J (D 101.6)
5. 660 twin top end: not started

## Notes
- legalLevel/legalSpl use W.exitOrd: harmonics 1-24 of the 720 cycle = half orders 0.5-12 only (1,050 Hz on the twin at
  5,250 RPM); no jet, no flow noise, no shell in the test-point level.
- Bike can (wsndAutoSys bikeV): packed straight-through, core from the Mufflers tab (m-por/m-ph/m-pw), packing m-pack;
  wsndExt adds no `flow` entry for a packed can and no shell (no w/h).
- Packing is the after-run filter (calcAbsorb TL packed - bare) at the run's gas T and core Mach (sndPackAt, r3).
- Street test cell size: WSND.dx 0.02 m.
