# PROGRESS: sound target, round two (branch agent49/target2)

Brief: make "Design to a target sound" find the right design (round trips), see docs/SOUND_TARGET_2026-11-22.md.
Scratch (not in repo): /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/target2_ab/

## Done
- tgtRunG: a design's speeds chained on one worker (warm start), short runs (tgtShortRun), slim entries, cache limit.
- tools/sound/target/bench.js: benchmark (ndjson cache in scratch bench/).

## Running / next
- bench rs (f20,s20,s30), then four, then v8.
- analysis: old screen per dimension; two-load source; short runs vs fine.
- new search; round trips (15); physics checks; LS deliverables; tests; doc.
