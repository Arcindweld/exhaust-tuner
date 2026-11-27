# Chord resonator, round one (branch agent139/res1)

One row per item of the round's brief: state, what was measured, what is left. Updated at every WIP commit.

| Item | State | Measured / found | Left |
|---|---|---|---|
| Setup | done | worktree from windows-app at 552de20; new files only (tools/resonator/, docs/RESONATOR_1_*.md, web/tests/res1_unit.js) | - |
| 1. What Borla's unit does | done (numbers in tools/resonator/borla_check.js) | patent: tubes between two lobed collectors, no shell, unperforated, 3-5 x 1-1.5 in x 1-8 in (claims 9-11), outer longer and bent (FIGS. 7-11). Representative 4 x 1.5 in on 3.5 in at 400 C: TL ~0-1 dB except narrow notches between tube half-waves (1218 Hz 17.5 dB, 1592 Hz 11.2 dB, 2116, 2257 ... at cruise; 8.2 / 4.9 dB at full flow); passes everywhere else. In a 5 in shell: a small muffler (median 12.9 dB 300-2500 Hz). Cut-on 3.5 in: 3465 Hz at 400 C, 2326 Hz cold (the brief's 'near 2 kHz' is the cold figure) | doc write-up |
| 2. Design method (tools/resonator/design.js) | code + unit test pass (web/tests/res1_unit.js, 0 failures) | network solver with convected waves, junction losses, wall damping; bundle / in-shell (annular) / chamber styles; 'carve' mode puts the bundle's notches on the harmonics between chord notes (converges for the bundle; the in-shell form in a 4 in shell does not: its end spaces act as chambers, flagged) | cancel option is straight quarter-wave branches only (helix packing not done) |
| 3. Outback candidates + WAV previews | to do | | |
| 4. Build package (sheet, DXF, jig STL, part STL) | to do | | |
| Finish (tests, doc, report) | to do | | |
