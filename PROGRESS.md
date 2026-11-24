# Flow-fix round (agent123/flow1) — progress

Brief: tailpipe exit, baffle holes, bends/cones in the march, port-flow tables, 4-stroke basis and export, back-pressure budget.

All six items done; doc docs/FLOW_FIX_ROUND_2026-11-24.md; standing tests pass one at a time; ui_ui 1 contrast failure (not this round's colours).

| # | Item | State |
|---|---|---|
| 1 | Tailpipe exit term | done: tail k 0, turndown 0.45 option (i-xtip), march tip at P_ATM; tests perfflow, turboguide, xflow updated and pass; xflow.py updated |
| 2 | Baffle holes by orificeK | done: kind orifice; thickness row (Idelchik 4-15), old sum row, validity note, jet-Mach flag; physaudit, xflow pins updated; no preset sets baffles |
| 3 | Bends and cones | done: bendRunK/bendCountK/bendOneK, march real angles (90+45 counts), radius, pie cut; series factor in march, first method, manifold runners; intake tube and charge pipes NOT applied (cascade, owner decision); cone upper end (ASHRAE 4-1) shown |
| 4 | Port flow tables | done: LS1 (read), LS7 closest (read), LS3 second curve with stub (stored), Hemi x2, 427 L72, 5.0 HO E7TE stored in PORT_FLOW_PRESET; 4-Stroke section pf-tab, CF_LD labelled, pre-1990 note; cam_ui portcam camevo7 pass |
| 5 | 4-stroke basis, export check lift | done: f-camat 053 option; esSeatCheck (library seat basis, LS3 0.004 in), file states check lift in mm and in with its basis; export_es.js mirrored; es_ui passes |
| 6 | Back-pressure budget | done: mufBudgetParts/mufBudgetHtml, m-tip select, budgets by type with sources, power band, flow-rating ceiling row |
