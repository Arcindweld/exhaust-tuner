# Usability round three (branch agent127/ux5) — progress

Brief: items 1–10 from docs/USABILITY_AUDIT_3_2026-11-24.md (changes 8, 9, 7, 20/21, 5, 10, 15, 16/17/18/25, 24, 23).
Scratch: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/ux5/
Test: web/tests/ux5_ui.js (parts per item).

| Item | State | Notes |
|---|---|---|
| 1 converter position on build sheet | done | quickSheet catFact; rows where/noLen; test ux5 conv (fails before, passes after) |
| 2 test pipe on street car | done | emisCard out.top (EM_TESTPIPE, catTestPipe); Cats explain+compare+summary; traveller; test ux5 testpipe |
| 3 pre-1975 cats count | done | CAT_ADD, catNoneByYear, catTabParams, catTabBP; Cats note+tiles; budget row; test ux5 pre75. Hand-off: sound wsndCatOf still plays converters on pre-1975 |
| 4 back-pressure budget | done | budget quotes catTabBP (old: per-pipe flow /count again, gas at m-tmain: 1.71 vs 6.11 kPa); budQuickMuffler; lead line; Method and sources fold; test ux5 budget; flowfix_ui passes |
| 5 fix list resonator one tap | partly | qLoudStep: Mild=Stock quiet same can said on page; packed resonator one-tap = HAND-OFF (wsndAutoSys never sets W.res from the build) |
| 6 tab scroll | done | showTab was/cur, tabTop(); test ux5 scroll (fails before) |
| 7 drone line for typed length | done | qDroneLenHtml #q-drone-len; test ux5 drone |
| 8 small leftovers | done | fxOffline path -> Method and sources (+Cats OFA, legal rules, welding facts paths); emList/emCustomer bike; Start target link + phone hint; DR_TRANS label; pie-cut link; STREET_TXT engine/enginem; ENGLIB.b455 (assumed FO); test ux5 small. Not done: Sound-tab paths, other data-file citations |
| 9 fold Quick | done | qFold/QFOLD, durOneLine, drt + notch folds, beforeprint/afterprint; test ux5 fold. Quick 6,455->6,013 words, 19,536->18,442 px (Camaro SS 350, 400 px). Traveller (6,051 px) not folded |
| 10 Nimonic proposal (doc only) | done | in docs/USABILITY_ROUND3 decisions |

Tests: all listed pass; ui_ui run 2 fails only the 3 four-stroke field-edit timing lines under load (run 1 passed them). Doc written. Finished.
