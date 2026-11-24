# Target sound, round three (branch agent94/tgt3)

Brief: standard hearing metrics, named targets, honest limits, loudness-matched listening.
Docs: docs/SOUND_TARGET_2026-11-22.md, "Round three".

- [x] 1 metrics block (SQM) + node unit test (web/tests/sqm_unit.js): 39 of 40, R3 known
- [x] 2 scoring on the metrics; old score kept (tgtScoreOld); ranking change on the cached benchmark (rank_compare.js)
- [x] 3 named targets from validation/target-sounds/targets_draft.json (26, incl. sporty and refined)
- [x] 4 honest limits panel (before) and distance summary (after)
- [x] 5 loudness-matched A/B and Play, device and quieter-than-real notes
- [x] 6 time budget, unsure top speed note, seeding from saved designs
- [x] tests registered (tools/test_timings.json), run one at a time (ui_ui last)
- [x] doc "Round three"
