# PROGRESS: sound target, round two (branch agent49/target2)

Brief: make "Design to a target sound" find the right design (round trips). Doc: docs/SOUND_TARGET_2026-11-22.md "Round two".
Scratch (not in repo): /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/target2_ab/
  bench/ (benchmark ndjson + meta + analysis_*.json + fixture_*.json), rt/ (round trips rt2_*.json, logs), rt/dev (early runs)

## Done
- Runs: tgtRunG (a design's speeds on one worker, chained), tgtShortRun, watchdog, NaN guard, cache limit 600, cycle counts.
- Benchmark rs (111, f20/s20/s30/q20/r20) and four (65, f20/r20); analysis (old screen, z2/z3 source fit, add, short recipes).
- Finding: old screen loudest order right 5-57 %; source fit helps level not order; full runs at cruise/top + short idle = new screen.
- New search: policy (reps, seeds, one-part neighbours, recombination), staged runs with lower bound (tgtLB), gap rule,
  exhaustive on small spaces, best so far (tgtLiveHtml), time left from measured rates, depth select (#tgt-depth).
- Why rewritten on wave-run cards. Reader notes a top never reached. Test target_ui.js rewritten (not yet run).
- Round trips: RS dev 5/5 (old recipe; rerun needed), four 1-2 done (case 2 invalid read-back: top not followed).

## Running / next
- four round trips 3-5, then V8 round trips (queued), RS rerun on final code.
- V8 bench (BASES=1 f20,i20), physics.js v8, LS ls2 case (validate.js ls2 + report.py ls2), fixture v8 (mkfix.py).
- Fill V8_* placeholders in doc and TGT_ACC2 (grep V8_). Tests one at a time; full suite once.
