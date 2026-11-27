# Round fifteen progress (branch agent136/r15)

Brief: the scratch brief_r15.md (outside the repo). Scratch: r15/, r15_ab/ beside it.

| item | state | measured | left |
|---|---|---|---|
| 1 grid share split (tail + slugs) | done | study scripts cut finer runs at the 20 mm limit (fixed, MDX=1); tail above limit +0.2/0.0/+1.4/+0.7 dB, no 20 mm predictor within 1 dB (2.5-17 off) -> not per run; centres KEPT per coordinator (+3.6 car, +1.5 bike), ranges widened: car +0.1..+4.9, bike -3.5..+3.8; middles +2.5/+0.2 a decision | |
| 2 collector node chokes | done | twin settles (<=0.81 %), 10 mm finite; parity 356/679 same double; guard 21/25 identical, 4 moved all reached branch; fixtures four-on-one VE <=0.34 %, IMEP <=0.84 %; const ref re-pinned | |
| 3 plenum port end correction | done (page plenPortOf + Rust plen_port_of, wasm rebuilt; volume not reduced) | helm15: within 0.01 % of analytic with correction on 40/20/10 mm (was 3.3-6.9 % high); plen15: default+plenum tuned VE 5000->4848, peak kW 45.77->45.58; RBC 5205->5102; Skunk2 Pro 5103->5046 | wave_wasm rerun |
| 4 target short-run settling | done | V8 idle short +1.41 dB -> 0.33 with settle 0.25 %/4 pairs (12 vs 8 cycles; settled 15); cruise/top <=0.05; twin idle 0.40 unchanged | top-five ranking comparison not run |
| 5 twin ranking cause | done | choke-only = after-r13 ranking exactly; grid-only = before | |
| 6 unequal headers from Quick | done: q-uel/q-uellen on Quick, wsndPrimDL (Headers uel -> sound), Playing line per-cylinder both units, notes; r15_ui uel 5/5, hdruel 2/2 | Headers layout was already in the played spec when WAM_UI.src != four, but unsaid and Playing line wrong | before-page fail check |
| finish (tests, doc) | done | runner in scratch r15/tests/summary.txt; doc drafted (TESTS_TABLE placeholder) | targetpolicy_ui, ui_ui alone last; rerun r12/r13/bikestd/legalnoise |
