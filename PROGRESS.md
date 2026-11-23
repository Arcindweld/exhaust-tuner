# PROGRESS (agent50/ls3): video check of the sound model (LS3 contrast, LS7, drone tricks)
Done:
- Task A: LT+X, true duals, paired 180 + Y (equal / unequal legs), LS7 180; tables in docs/SOUND_VIDEO_CHECK_2026-11-23.md
- code: Crossover-tab Y reaches the sound (was never merged: pos null); new x-ydl "second pipe to the Y longer by" -> W.merge.dL -> wsndSpec
- Task B: C5 drone baseline (order 2, 2812 rpm, 93.7 Hz); steps 4/8 in at 4 places: <= 25 rpm, <= 0.5 dB; split: -390 rpm, +1 dB
- Task C: validation/v8-video-2026 (README, signatures.json), web/tests/ls3sig_ui.js (116 s, all pass), timings entry
- tests: specparity_ui 44 PASS, jobs_ui 59 PASS; irregular_ui first run hit my 540 s limit with 14 PASS 0 FAIL (rerun with 1450 s)
- WAVs + levels.txt in the session scratchpad ls3_ab/
Running: irregular_ui (longer limit), then wsndreal_ui
Next: final commit
