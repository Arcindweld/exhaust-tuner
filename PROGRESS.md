# Add-in round three (4.27.0) — progress

Branch agent124/addin4 (from windows-app). Work only in fusion-addin/ and docs/ADDIN_LIVE_RUN_2026-11-24.md.

| Item | State |
|---|---|
| 1 stand-in behaves like live Fusion; selection captured first in every action | done: capture in dispatch + job starter, picks handed on (route tee, act_pipe 2nd route, helmholtz); fusion_facts.py; fakes updated; Join checked by body count |
| 2 jobs live script cannot crash Fusion | done: fusion_live_jobs rewritten (token ids, finished flag, cleanup before docs, switch from Run, stop()) |
| 3 release live script: real defects in one body | done: fusion_live_release one-body defects; offline test_releasecheck_live_cases.py |
| 4 new check: two parts of one tube not joined | done: releasecheck.neighbour_check + cadtools _unjoined_neighbours, meant_to_end option |
| 5 section consistency check | done: releasecheck.section_check + cadtools _along/_feature_stretches |
| 6 the two check lines that failed for the wrong reason | done: persist live reads findAttributes; seam report names walked joints; tongue check per cut |
| 7 other nine live scripts: id, Hybrid, result file, hygiene | done: nine scripts converted (convert.py in scratchpad), test_live_scripts covers all 12 |
| 8 FIRST_RUN, manifest 4.27.0, README, live run record | done; full suite run by the conductor at 37ac866 (all pass); jobs script end-of-test made event-safe after review, test_live_scripts/test_jobs/test_firstrun_safety re-run: all pass |

## Notes
