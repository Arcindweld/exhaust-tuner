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

## Status (2026-11-23 10:00)
- Round trips (final search logic, Normal 40): RS 5/5, four 5/5, V8 4/4 done by the brief's test; stricter (exact card) RS 5/5,
  four 2/5, V8 0/2 (2 n/a). V8 case 5 running. Table: scratch rttable.py rt/.
- LS race (ls2, Normal): #1 180-degree headers + Y + cone + three-pass, 1.41 (order 12 at top); round one's #1 re-run = 0.55
  (not found). ls2t (Thorough) running. Deliverables ls2_*.wav + ls2_report.txt written (add note on round one's design).
- Tests passed one at a time: target_ui (39, 135 s), rec_ui, jobs_ui, progress_ui (34), wsnd_ui (26), staleness_ui (12),
  incremental_ui (no difference, 337 s), wsndreal_ui (51, 1092 s). ui_ui crashed (page closed in timeEdits, under load): rerun.
- Doc: Round two R2.1-R2.10 written; RT_TABLE / RT_SUMMARY / LS2T_PENDING placeholders to fill.

## Next
- V8 case 5; ls2t; fill placeholders; ui_ui rerun; the full suite once; final commit.
