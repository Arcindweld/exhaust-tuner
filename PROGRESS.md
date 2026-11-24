# Sound round nine: progress

Worktree /home/claude/wt-snd9, branch agent126/snd9 (from windows-app 8c953ca). Logs in
/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/snd9/.

| item | state | notes |
|---|---|---|
| 1 bikes low on street test | DONE (commit) | bikestd_ui new (8 FAIL on base, all pass + 1 documented MISS after). J2825 2,000: 75.5/79.6/81.7; R41 5,250: 86.1/89.3/95.9 (Stock quiet/Moderate/Race); plate 96 -> -9.9 dB MISS. brief: RDW bike band 93 (90-99) is R41 stationary at 50 % S (S > 5,000) / 75 % S; RS 660 stamped 96 dB(A) at 5,250 (73.5 kW, 2021-24), 98 at 5,200 (77.2 kW, 2025-on); page ran J2825 at 2,000 and compared with that band |
| 2 closed valve leak | DONE (commit): valveleak_ui all pass (2 FAIL on base); results valve9_tp/_tpleak/_gen.json. 3-pass WOT none 94.2/97.8, open 103.7/109.0, closed 97.6/100.7 (2500/4500 test pt); 0.1 % 97.4/93.0 (dead legs). gen none 105.3/113.5 open 104.4/110.8 closed 104.0/110.9. Hint text (audit I) done. | leak mass (leff 5 mm) in junctionV via JDT; SND_Q.vleak/vleff; tests/valveleak_ui.js written (not yet run); tools/sound/snd9/vleak.js (TL: round-7 closed = open exactly; 0.01 % = dead legs), valve9.js (engine swing) running TAG _tp; then SYS=gen |
| 3 twin top-end power | DONE (no code; documented) | twin3_A/B.json: runs steady (sd <=0.1 kW, last 10 of 40); 4-valve cap unchanged 0.85; as built 68.6/74.2/65.6 kW ind at 7000/9000/10400; runner 150 mm (page's 300 mm car example) 83.1 at 10400; cam 300 deg 74.7; lift 0.30 69.0; burn hold 67.4; capEx 1.10 65.6; all three assumptions 90.1 (~77.2/0.85). Intake length and cam are car examples the bike preset leaves: owner decision |
| 4 head flow hand-offs | DONE (commit): heads9_ui; results/heads4.json (1982 'before' run anomalous -2.1 kW: rerun or flag) | simPresetFlow (+PF_FAM family guard: 5.0 HO name also on a Chevy L69), simIron2v (Ford Windsor only: brief's 858 data contradict blanket 0.70), flowfix_ui 2 expectations changed; heads4list.js done; heads4.js to run with PICKS |
| 5 warm-up, weak cyl, 15 deg junction | DONE (commit) | cyc5_W/K.json; warm-up: 2500 all orders settle after cycle 12, 4500 after 5; wsndSpeedRun records 10-15 (6-cycle avg within 0.43/0.10 dB; first rec cycle 0.63 at 2500); tgtShortRun records 7-8 (2.1/1.4 dB off at 2500): documented, owner/next. Weak: control SND_Q.weak + select (adv); weak9_ui. 15 deg: node floor ~0.25 at small angle (0.255/0.269/0.293 at 15/30/45), model-form limit, unchanged |
| 6 test robustness | code in; to verify in runs | ui_ui reTry interleaved minima; targetpolicy cap TGT_CAP_S 900 |
| 7 Quick caption | code in | qLegalSec real caption: both readings; bike sentence; ux3_ui expectation changed |

## Added by the conductor mid-round (usability audit three, docs/USABILITY_AUDIT_3_2026-11-24.md on windows-app 788f6ce, sections 3 and 5)
After the current items; each needs a test that fails before and passes after; audit numbers in brackets.
- A DONE (bikestd_ui extended: legalVerdict bike -> 'no pass' Cannot show a pass; LEGAL_BIKE_LOW caption on panel and Quick tile) [1, 9] bike street verdict falsely reassuring: no "Well under"/"Likely under" for a motorcycle until shown in band on the right test; say the model reads stock bikes low by the measured amount; error caption per vehicle class; same on Quick's street tile (that tile only). (fold into item 1)
- B DONE (sndux9_ui; 14 FAIL on base) [2] preview first line says "The H-pipe is in it" while bullet says crossover left out: say what was built; blank pipe length -> open with example 102 in (2,591 mm) played and what did not fit; same for "Hear it at cruise".
- C [3] preview plays generic 6 x 14 in chamber, not the ordered muffler: play ordered when case and type known (advice-round muffler families), else say so in first line.
- D [4] = item 7: one sentence true on both tabs; drop "a fix is being worked on".
- E DONE (sndux9_ui; 14 FAIL on base) [6] drone: tile "Not checked" on example length but summary and Drone check still give verdicts: apply the rule to all three.
- F DONE (sndux9_ui; 14 FAIL on base) [11, 12, 13] target search after Cancel: "Your design now" card prints -238.9 dB(A), -Infinity, 3.0 phon: show "not run (stopped)"; two progress counters disagree (3 vs 17): count one way; V8 bar 0 % for 106 s: move bar during first design, say when first designs due.
- G DONE (sndux9_ui; 14 FAIL on base) [14] A/B caption old listener; scope text says converters not in sound: use play message wording (6 ft (1.83 m) behind, free field in plain words, intake mouth), fix converter sentence.
- H DONE (sndux9_ui; 14 FAIL on base) [16, 17, 19, Sound only] Simple mode shows internals/history ("(round seven)", "Duct constriction fit (SRL...)", "pass 2 ... reading B"): solver choices to Expert, history to "Method and sources". Bike: jump list "Two notes on true duals", target "true duals (no crossover)", street car paragraph: branch on bike flag. Target cards lead with phon/sone/acum...: plain words first, fold units.
- I [22] "Exhaust valve: Closed (10 % leak past the plate)" (item 2): hint says what closed means in the model and how it compares with no valve.

## Phase: final test runs (runner /tmp/.../scratchpad/snd9/runt.sh, summary in scratchpad/snd9/t/summary.txt); doc written docs/SOUND_ROUND9_2026-11-24.md (tests table and listening table to fill)

## Second conductor addition (usability round three hand-offs, docs/USABILITY_ROUND3_2026-11-24.md on windows-app)
- J DONE (handoff9_ui) packed resonator one-tap fix: wsndAutoSys sets W.res (round-eight stock-like defaults) when a Quick build flag is on; flag in qLegalKey; name the flag (key, default off, where read); optionally a fix-list button in the street panel.
- K DONE (handoff9_ui) pre-1975 cars (catNoneByYear() true) -> wsndCatOf null unless the user chose "Work out converters I add" on the Cats tab.
- L DONE (handoff9_ui) crossover after the factory converters in the played layout; play message says converter position is factory, assumed at a stated distance.
- M DONE (handoff9_ui) repo paths in Sound-tab text (docs/SOUND_REALISM..., docs/SOUND_TARGET...) -> Method and sources.
- N = H (done).

FINAL: all tests run (doc table). ui_ui 2 FAIL open (word guard vs audit E). Write-up complete.
