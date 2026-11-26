# Round fourteen progress (branch agent135/r14, from windows-app 4151b04)

Brief: the coordinator's round-fourteen brief (six items). Scripts and results: tools/sound/r14/.

| item | state | measured | left |
|---|---|---|---|
| 1 Taylor mixing and the cell-size share | grid runs going (grid14.js, runA/runB in scratch) | sources read (Taylor 1954; Dewey & Sullivan 1977 JFM 80: asymptotic only after t u*/d ~ 1e5/R*, about 3 to 26 s against 0.1 to 0.3 s in an exhaust; Morgans, Goh & Dahan 2013 JFM 733 R2: entropy-wave decay is shear dispersion, dissipation negligible); mix14.js reference: kernel+mixing within 0.1-0.7 dB of the analytic decay at 31-125 Hz on 20/10/5 mm (results/mix14.json); test inlet of r13 over-specified (fixed here) | grid results (results/grid14_*.json), decision, plain lines |
| 2 intake side (airbox ring, mouth boundary) | done: neither fault present | airbox: not a pipe (Sound tab: post filter; 4-Stroke plenum: lumped volume, Helmholtz within 0.02 % of the analytic tan(kLe)=A/(kV) on 20/10/5 mm, intake14_helm.json); mouth: the same radiating unflanged end as the tail (runSpeed openEnd ... RAD); mouth vs tip at 1 m (intake14_levels.json): V8 WOT mouth +6.5 dB(A) (8 open runners, muffled exhaust), single WOT -9.6 dB | finding: plenEnd has no inner end correction (0.82 a): plenum Helmholtz 3-7 % high; owner decision |
| 3 valve-law corners, high band | not started | | |
| 4 piston work, closed-open pipe note | not started | | |
| 5 double the header; unequal-length headers | not started | | |
| 6 twin open 2-into-1, twin ranking, short-run settling | not started | | |
| finish: tests, doc, final commit | not started | | |
