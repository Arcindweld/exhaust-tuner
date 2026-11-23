# Add-in reliability round (branch agent86/addin1)

Scope: fusion-addin/ only (plus docs/ADDIN_RELIABILITY_2026-11-23.md). web/index.html is not touched.

| # | Item | State |
|---|---|---|
| 1 | Freeze fix: worker thread + custom events, chunked main-thread builds, no doEvents | done (tests/test_jobs.py) |
| 2 | Print-file release gate | done (releasecheck.py, tests/test_releasecheck.py; print split + new exportPrint) |
| 3 | Keep-outs and route data persist (attributes, revisionId) | done (persist.py, tests/test_persist.py; savedState action) |
| 4 | Bend tables: header with sign convention, XYZ and YBC files | done (bendfiles.py, tests/test_bendfiles.py) |
| 5 | Jig defaults by material | done (jig.jig_gap, tests/test_jig_gap.py) |
| 6 | Live scripts for 1-3 | written, not run (fusion-addin/tests/fusion_live_jobs.py, fusion_live_release.py, fusion_live_persist.py) |

Notes for the merge (page changes needed, not made here) are collected in docs/ADDIN_RELIABILITY_2026-11-23.md.

Final offline run: 35 test files, all exit 0, 1046 PASS lines, 0 FAIL lines (live scripts not run).
