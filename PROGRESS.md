# Round sixteen progress (branch agent137/r16)

| item | state | measured | left |
|---|---|---|---|
| setup | done | worktree from windows-app 552de20; before-page copy kept in scratch | |
| 1-0 idle hiss (coordinator, first) | running | stage replays on the 20 mm runs (results/stage16_20mm.json): no listening stage brings the hiss in; the plain settled cycle looped repeats (acf 1.0) but even it swings only 16.6 / 19.1 dB; seqan16: the solver's own idle with every cycle the same repeats poorly above 500 Hz (lag-1 corr 0.64 at 533-1067 Hz, 0.42 above 1 kHz): numerical/flow cause being isolated with idle16.js | find the fault, fix, before/after pair, SendMessage, r16_ui check |
| 1a reference renders | 20 and 10 mm done (199 s / 849 s, 2 workers, before page) | fLim 2301 / 4171 Hz | 5 mm Camaro, twin 5/2.5 mm (after 1-0) |
| 1b worker cap | code in page (wkCount, queue in wsndJob, guess schedule); WK_MB / WSND_DXK placeholders | renderer RSS: 320 MB idle page, 1065 MB peak on 10 mm with 2 workers | measure 20/5 mm memory, fill constants, r16_ui workers |
| 1c scheme candidates | | | |
| 1d linear extension | | | |
| 1e Quick/Detailed/Full choice | code in page (wsndHearDx, #wsnd-detail, #wsnd-limit, run's own dx at play) | | test, after-numbers |
| 2 listener positions, ground | 2a code in page (tip1m, tip30) | ground is already Delany-Bazley + spherical wave | 2b numbers, 2c WAVs |
| 3 render a drive | | | |
| 4 A/B reference files | | | |
| 5 audit five 2-10 | | | |
| 6 r15 leftovers | | | |
