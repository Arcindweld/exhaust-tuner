# Round eighteen progress (branch agent141/r18, from windows-app 28a2291)

Order taken: B's first point (the cylinder state at exhaust opening, flagged "first" in the brief) as a time-boxed diagnosis
before A, because a kernel fault there would move every number item A measures; then A, B (friction), C, D, E.

| item | state | measured | left |
|---|---|---|---|
| B0 cylinder at EVO | DONE (fix in page) | the two rounds measured different runs (idle engine vs averaged no-load run, which always opened below the port); real regression in the idle engine bisected to 006ac35 (burn growth with speed vs 4,000 RPM applied to the idle law): 106.7 -> 115.6 kPa, 1,577 -> 1,661 K, manifold 27.3 -> 28.0 kPa (results/evo18_bisect.json) | levels old -> new in write-up |
| A muffler stand-ins played; full band through mufflers and converters; idle full band | DONE (measurements of levels at the end) | MUF1 in page; network carries branches, converters, valve joints, a perforated core with packing (net18_unit all pass); chambered stand-in in the solver (partitions as valve joints, short chambers nMin 2: Camaro 2,300 run 24.7 -> 30.3 s); cd18 Camaro/M8/Civic | 5 mm check of the stand-in (running), idle path from the idle engine's valves, idleFull, measurements, listening |
| B friction law against published | DONE: no change | my PNH restatement (fric18.json) puts the page 5-27 kPa ABOVE the component law (Camaro idle 66 vs 38.5); the lost attempt's 2003 reconstruction said within 1-3 kPa; the two disagree, paper not readable here, Kamil 2014 PDF unreachable (robots); lowering friction would deepen the idle vacuum further from the published 27-48 kPa, so friction is not the cause: law left | write-up |
| E-owner (futuristic): flatness, broadband sources, variation at every load, fixed lines | in progress (coordinator: before D) | baseline A idle 1.5-3 kHz flatness 0.005, refs 0.4-0.48 | |
| C volume flow ready | not started | | |
| D render a drive | not started | | |
| E A/B again | not started | | |
