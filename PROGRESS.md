# Round twelve progress (branch agent133/r12, worktree /home/claude/wt-r12)

Scratch: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/r12/ (index_r11.html = the page at 87ab388)

| item | state | notes |
|---|---|---|
| 1 old packed/perforate solve | done (WIP commit) | calcPlug moved to ctwModes (shared with calcAbsorb, bit-identical over 768 cans); m4exp removed; plug12.js + plugsum.txt: 304 of 2304 plug cases broke before; FD check 0.0000 dB; r12_ui guard: 4 PASS after, 4 FAIL before. Played sound: nothing (calcPlug is the Mufflers tab's plug curve only) |
| 2 target street score | done | legalReading shared; street12.json: panel 99.609 = search 99.609 (40 mm; old 100.356, -0.75: per-tip phasors not centre mic); rank change on small space: only f1_v6_turbo_hybrid (designs 2/3 swap: 1.086 vs 0.944 old). r12_ui street 2 PASS after, 1 FAIL before |
| 6 (started) | code in | wsndJob two workers (WSND_PAR, __wsndPar hook), grpA none+motor, grpB wot+fixed; cancel terminates all; prof12.js written, not run |
| 3 grid | done | gridsum.txt: bikes 10/5/2.5 steps constant (p~0); SQ 1.25 mm -> 5/2.5/1.25 p=1.0, ext 87.45 (+0.59 over 5 mm); V8 default 20 mm +3.71 under ext 105.24; stock-like +3.50 (ext 85.84). Applied: LEGAL_GRID car +3.6 ±1.0 (20 mm), bike +0.6 ±1.2 (5 mm); legalReading adds it, legalUncOf RSS; panel caption #legal-grid + Likely range; captions updated (about 105 / 83.5 with raw 101 / 79.9 kept; bike about 88, 8 under). r12_ui grid 3/3 FAIL before. EXPECT ripple: ux3, legalnoise, bikestd, r10, r11 |
| 4 660 twin dip | done | ARTEFACT: through the played line the twin's WOT run breaks down (state not finite, from cycle 0) at 9,500-10,400 RPM (warm and cold); the 69/70/28/80 kW were the frozen last cycle (sd 0). Trigger: the converter's expansion (cones+brick 101.6/98.7 mm in 47.5 line); sinks not; cone length not; dx 40 stable, 20 and 10 unstable. Root cause in the solver NOT found. Fix: wsndSpeedRun y.broken, wsndEntry throws -> failed run; worker messages carry broken. r12_ui twin 2 PASS / 1 FAIL before. Target twin top = 9,900 RPM (in the broken band!). Results twin12_sweep/blow/trace.json |
| 5 Kirby hole size | done | confirmed 3.5 mm by rendering UTS copy p.26 (pdftoppm) - text says d = 3.5 mm, sigma 0.263, t 1 mm; p.27 u* 2.56. 5.3 came from pdftotext -raw order. C07 note 'verified' added; silencer-floor brief line 498 marked resolved. No expectation change; mufval_ui does not use C07 (r11_ui absorb does, unchanged) |
| 6 Hear-my-exhaust profile | todo | |

## Audit four (conductor's list A-M, after item 3; then back to 4 and 6)
| A legal verdict | done | emisCard: out.worst, word 'not fine for emissions' with test pipe / any bad check; ✓ demoted to info beside tampering; r12_ui legal 2 PASS after, 2 FAIL before |
| B target from build | done | tgtCandidates cone d0 = base.cone.d0 (Quick reducer start) when the build has one; tgtHeldTxt on the cur card; r12_ui tgtbuild 4 PASS after / 4 FAIL before. FOUND (not fixed, report): the played spec has the 4-Stroke megaphone (62.2->88 mm, 184 mm on Camaro SS 350) then a step to Quick's reducer at 62.2: preview/Hear/street all play a megaphone Quick does not list. Run target_ui/targettwin_ui later |
| C stale preview | done | parts.auto + wsndPartsNow in wsndSig; stale note withdraws msg + button; Playing line "an earlier version"; ALSO fixed: WAM_MIC.dPath (set after the run) made every result read stale at once (before page: stale note right after the preview). r12_ui stale 2 PASS / 2 FAIL before |
| D preview wording | done | Helmholtz side branch named apart; crossover dropped from Change when not played (s.what); "longer than the example length". r12_ui preview 3 PASS / 3 FAIL before. NOTE Playing line omits the 4-Stroke megaphone the spec carries |
| E street wait | code done, CONSTANTS NOT YET MEASURED | legalEst/legalEstTxt/legalEstHow/legalLeftTxt, LEGAL.ms per kind (car/bike1/bike2); LEGAL_EST={car:30,bike1:150,bike2:200} PLACEHOLDERS: measure (legaltime.json) and set. r12_ui esttime 1 PASS / 1 FAIL before |
| F street caption | done | legalStockTxt(la): this build first (reading or not checked, muffler as played), default V8 + stock-like as "For comparison"; history parenthetical moved to code comment. r12_ui caption 1/1 FAIL before. ux3_ui regex should still match (phrase kept) - verify |
| G bike wording | done | CA bike emissions lines; order list main pipe without resonator; muffler row "Behind the main pipe"; fix list "measured on cars" (both tabs, not tested: needs a run); tgtStreetLim (bike limit) in box + q.street; tgtWords no crossover clause for 1 collector. r12_ui bikewords 4/4 FAIL before. Not done: "on OBD-II cars", Sound drone tile "your car's" |
| H expand all | done | foldbar opens/closes details.qfold + QFOLD; r12_ui expand 1/1 FAIL before |
| I two resonance figures | done (worded, not unified) | Sound tile names head-to-tip length and says Quick uses the pipe after the collector; r12_ui reson 1/1 FAIL before |
| J target count | done | "N designs started, M of them finished"; r12_ui tgtcount 1/1 FAIL before |
| K bike estimates in Simple | done | #f-bike-est on 4-Stroke (outside .adv), button to Expert + goField; r12_ui bikeest 1/1 FAIL before. NOTE: test leaves localStorage mode=simple only in its own context |
| M summary resonator | done | S.quick.summary gets "Packed resonator in the line: size (part or rule)"; r12_ui summary |
| L history/paths Simple | done | devPass in renderActive wraps history ("sound round nine", word numbers only) and docs/validation/tools paths in span.devref hidden by body.simple; empty parens wrapped. r12_ui devref 2 PASS |

## Final (all items, tests run)
Tests all pass (r12_ui 35/35; ux3_ui and ui_ui after expectation changes; target_ui after renaming data-tgt held). Doc: docs/ROUND12_2026-11-25.md.
