# Round sixteen progress (branch agent137/r16)

| item | state | measured | left |
|---|---|---|---|
| setup | done | worktree from windows-app 552de20; before-page copy kept in scratch | |
| 1-0 idle hiss (coordinator, first) | fix in page + Rust (valveFlow on the arriving wave; cycDraw spread held to its law) | valve chatter ~2,050 sign changes/cycle/valve -> 10; idle IMEP Courant 0.8 vs 0.2: 9 % -> 0.06 %; settled idle lag-1 corr >0.98 through 2 kHz; seq CoV 15.5 -> 9.9 % (law 9.7); ratings torque +0.3-0.6 %; played 20 mm idle 1-2.3 kHz swing 16.1 -> 19.9 dB | pairs (renders running), guard16 running, re-pin wave_const_ref, r16_ui valve/idle run, message coordinator |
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
