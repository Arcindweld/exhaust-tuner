# Add-in round two (branch agent112/addin2): make the first live Fusion run work

Scope: fusion-addin/ only (plus fusion-addin/tests/). Nothing here was run inside Fusion.

| # | Item | State |
|---|---|---|
| 1 | One undo per build (hidden command) | code in (cadtools host_event_notify, _run_in_command, _Build*), tested (tests/test_firstrun_safety.py: fails before, passes after) |
| 2 | Design type (Part / Assembly / Hybrid) | code in (design_intent, assembly_refusal, _root_mark/_rollback_root), tested (tests/test_firstrun_safety.py: fails before, passes after) |
| 3 | Document change cancels the job | code in (on_document, _doc_guard, jobs.Ended/abort), tested (tests/test_firstrun_safety.py: fails before, passes after) |
| 4 | Stop order and single job | code in (stop, RUNNER.drain, busy_answer), tested (tests/test_firstrun_safety.py: fails before, passes after) |
| 5 | Pipe in a sub-component (creationOccurrence) | code in (_creation_occurrence), tested (tests/test_firstrun_safety.py: fails before, passes after) |
| 6 | Keep-out restore position | code in (persist occ paths, _place_keepout), tested (tests/test_firstrun_safety.py: fails before, passes after) |
| 7 | Live test scripts | done (addin_folder by id, set_hybrid, result file, Stop proves a part, document switch check, no terminate; layout_live_scripts.py; tests/test_live_scripts.py) |
| 8 | First-run guide, version 4.26.0 | done (FIRST_RUN.md, manifest 4.26.0, README change note) |

## Notes as I go
- Existing test_jobs, test_persist, test_hostrun, test_install_list pass after the code changes (before new tests).
- tests/test_firstrun_safety.py: 46 checks pass; run against the windows-app add-in it gives 27 FAIL (every item fails).
- Next: run every fusion-addin/tests/test_*.py one at a time and record results here.
- Fixed during the full run: _cmd_waiting re-took _host_qlock (deadlock on its timeout path), the give-up check only ran with a second chunk queued, a given-up chunk went back to the same command, and nothing woke the event after a command that never ran. Now: a timer fires the event after CMD_WAIT_S, the chunk runs directly, and after 2 give-ups the command path is left for the session. Covered in test_firstrun_safety section 1. Print split's timeline group is not made while the job's design is closing.

## Test results (one at a time, this machine)
All fusion-addin/tests/test_*.py pass (36 files). test_native skips (the Rust core is not built here). Several older
tests print "FAILS: []" as their summary line: that means none failed. After the last cadtools edits these were run
again and pass: test_firstrun_safety (47 checks), test_jobs (41), test_hostrun (20), test_persist (19),
test_live_scripts (46), test_install_list (5), test_printsplit_fusion_fake (22), test_chargeroute_fusion_fake (21).
Slowest: test_header_uel 207 s, test_turbomani 195 s, test_turbomani_fusion_fake 179 s.
