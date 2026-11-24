# Sound round nine: progress

Worktree /home/claude/wt-snd9, branch agent126/snd9 (from windows-app 8c953ca). Logs in
/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/snd9/.

| item | state | notes |
|---|---|---|
| 1 bikes low on street test | DONE (commit) | bikestd_ui new (8 FAIL on base, all pass + 1 documented MISS after). J2825 2,000: 75.5/79.6/81.7; R41 5,250: 86.1/89.3/95.9 (Stock quiet/Moderate/Race); plate 96 -> -9.9 dB MISS. brief: RDW bike band 93 (90-99) is R41 stationary at 50 % S (S > 5,000) / 75 % S; RS 660 stamped 96 dB(A) at 5,250 (73.5 kW, 2021-24), 98 at 5,200 (77.2 kW, 2025-on); page ran J2825 at 2,000 and compared with that band |
| 2 closed valve leak | code in, measuring | leak mass (leff 5 mm) in junctionV via JDT; SND_Q.vleak/vleff; tests/valveleak_ui.js written (not yet run); tools/sound/snd9/vleak.js (TL: round-7 closed = open exactly; 0.01 % = dead legs), valve9.js (engine swing) running TAG _tp; then SYS=gen |
| 3 twin top-end power | | |
| 4 head flow hand-offs | code in, not measured | simPresetFlow (+PF_FAM family guard: 5.0 HO name also on a Chevy L69), simIron2v (Ford Windsor only: brief's 858 data contradict blanket 0.70), flowfix_ui 2 expectations changed; heads4list.js done; heads4.js to run with PICKS |
| 5 warm-up, weak cyl, 15 deg junction | | |
| 6 test robustness | | |
| 7 Quick caption | code in | qLegalSec real caption: both readings; bike sentence; ux3_ui expectation changed |
