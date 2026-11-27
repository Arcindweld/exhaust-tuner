# Round fifteen progress (branch agent136/r15)

Brief: the scratch brief_r15.md (outside the repo). Scratch: r15/, r15_ab/ beside it.

| item | state | measured | left |
|---|---|---|---|
| 1 grid share split (tail + slugs) | data running | FOUND: grid12/14 (and grid15_5) never passed the run's dx to wsndEntry, so finer runs' panel hold was cut at the 20 mm limit: their rise is all below ~2.8 kHz (part ii was never in +3.6). Rerun 5 mm with MDX=1 -> grid15_5mdx.json (running) | tail15.py on mdx, 1b range, panel |
| 2 collector node chokes | code done (page junctionNChoke + Rust junction_n_choke, wasm rebuilt) | twin open 2-into-1 20 mm: spread 8500 0.00 / 9000 0.01 / 9250 0.81 / 9500 0.00 %; 10 mm 0.03 / 0.42 / 0.74 %, finite, no fallbacks (twin15_20/10.json); parity15 20 mm 356 branch solves, 10 mm 679, all same double | guard15 running; power curve open vs line; r15_ui check |
| 3 plenum port end correction | done (page plenPortOf + Rust plen_port_of, wasm rebuilt; volume not reduced) | helm15: within 0.01 % of analytic with correction on 40/20/10 mm (was 3.3-6.9 % high); plen15: default+plenum tuned VE 5000->4848, peak kW 45.77->45.58; RBC 5205->5102; Skunk2 Pro 5103->5046 | wave_wasm rerun |
| 4 target short-run settling | running tset15.js | | |
| 5 twin ranking cause | running tsearch15 choke-only / grid-only (pages from tvar15.js) | | |
| 6 unequal headers from Quick | done: q-uel/q-uellen on Quick, wsndPrimDL (Headers uel -> sound), Playing line per-cylinder both units, notes; r15_ui uel 5/5, hdruel 2/2 | Headers layout was already in the played spec when WAM_UI.src != four, but unsaid and Playing line wrong | before-page fail check |
| finish (tests, doc) | not started | | |
