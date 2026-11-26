# Round fourteen progress (branch agent135/r14, from windows-app 4151b04)

Brief: the coordinator's round-fourteen brief (six items). Scripts and results: tools/sound/r14/.

| item | state | measured | left |
|---|---|---|---|
| 1 Taylor mixing and the cell-size share | grid runs going (grid14.js, runA/runB in scratch) | sources read (Taylor 1954; Dewey & Sullivan 1977 JFM 80: asymptotic only after t u*/d ~ 1e5/R*, about 3 to 26 s against 0.1 to 0.3 s in an exhaust; Morgans, Goh & Dahan 2013 JFM 733 R2: entropy-wave decay is shear dispersion, dissipation negligible); mix14.js reference: kernel+mixing within 0.1-0.7 dB of the analytic decay at 31-125 Hz on 20/10/5 mm (results/mix14.json); test inlet of r13 over-specified (fixed here) | grid results (results/grid14_*.json), decision, plain lines |
| 2 intake side (airbox ring, mouth boundary) | done: neither fault present | airbox: not a pipe (Sound tab: post filter; 4-Stroke plenum: lumped volume, Helmholtz within 0.02 % of the analytic tan(kLe)=A/(kV) on 20/10/5 mm, intake14_helm.json); mouth: the same radiating unflanged end as the tail (runSpeed openEnd ... RAD); mouth vs tip at 1 m (intake14_levels.json): V8 WOT mouth +6.5 dB(A) (8 open runners, muffled exhaust), single WOT -9.6 dB | finding: plenEnd has no inner end correction (0.82 a): plenum Helmholtz 3-7 % high; owner decision |
| 3 valve-law corners, high band | not started | | |
| 4 piston work, closed-open pipe note | done (guard of 4a's effect on levels still to run) | 4a: kernel's p_start dV lost 0.11 % of compression work a closed adiabatic cycle at 0.25 deg (0.45 % at 1 deg; piston14.json); sealed unfired cylinder read 1,756 Pa IMEP at the 0.5 deg cap, now 1.7e-6 Pa; fixed in runSpeed and the Rust twin (trapezoid of start/end pressure, exact dV, 3 iterations), wasm rebuilt, wave_const_ref.json re-pinned. 4b: closed-open note within 0.5 cents on 40/20/10/5 mm (pipe14.json) | guard14 (old vs new levels), parity, r14_ui checks |
| 5 double the header; unequal-length headers | not started | | |
| 6 twin open 2-into-1, twin ranking, short-run settling | not started | | |
| finish: tests, doc, final commit | not started | | |
