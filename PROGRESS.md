# Round thirteen progress (branch agent134/r13 from windows-app 23cac1d)

One row per item: state, what was measured, what is left. Scripts and results: tools/sound/r13/.

| item | state | measured | left |
|---|---|---|---|
| 1 loose end (82.34 vs 79.9) | done | not two routes: two systems. grid12's VARS gave the three-pass case D 201.3 mm; legalnoise_ui gives sqrt(4 w h / pi) = 227.5 mm (9 x 7 in). Same D, both routes read the same to the last digit: 79.908 (227.5) and 82.340 (201.3) dB(A) raw on 20 mm (loose.js, results/loose_*.json, dsens.json). The panel's caption figure is the 227.5 mm system | re-measure the grid share on the 227.5 mm system |
| 1 isolation by element | runs done (iso13.js, logs to results) | open headers alone 107.85/113.12/115.17/116.57 dB(A) to 1 kHz on 40/20/10/5 mm; a plain line +3.3/+1.4/+0.6; every element adds little. Valve source and face mass flux converge at low orders; the tip's u (volume source) does not: tip density (hot/cold slugs, ambient air drawn back) set by numerical diffusion of entropy waves | write up; Taylor dispersion tried (open 40/20/10 108.6/112.8/113.7) not wired |
| 1 scheme test | done | scheme13.js: pipe acoustic loss small (20 mm, CFL 0.2, MC: 0.03 dB at 250 Hz, 1.0 dB at 1 kHz over 3 m); chamber TL within 0.1 dB; 20 kPa wave converged; entropy wave at U 30 m/s: 7.7 dB/m at 125 Hz on 20 mm, 0.25 on 5 mm (analytic 0) | |
| 2 twin breakdown | done: page junction + Rust + wasm; guard 21/23 identical (twin line 9000 -0.005 dB, 9250 -1.30 dB: corrected runs); parity13 482 choke steps same doubles; twin 9500-10400 finite, spread <0.03 % | trace13.js: the junction's constant-pressure fallback feeds a 66.6 mm megaphone end into the 47.5 mm converter cone beyond its sonic flux; the cone's flow runs to Mach 11 and vacuum. patches13 'choke' (choked contraction) runs finite | sweep twin13.js, guard, then page + Rust |
| 3a-f | a-e done, r13_ui groups pass (fail before: esttime, bikewords x2 checked); f running (Moderate 1.25 mm) | 3c: seq time 142 x k(idle) x (c/8)^0.6 s from round-12 measures (V8 426, twin 41, V-twin 46 vs 427/40/46) | r13_ui; 3b, 3f |
| 4 | not done (time) | | |
| tests | quick set passed (heads9 handoff9 bothunits consistency ux5 presetfix presetfix2 sourcefix durability traveller motocheck estimate advice addinwire endrad sqm_unit 39/40 sndux9 flowfix ux3 cam camevo7 drive7 portcam jobs hearstep weak9 valveleak rec intakesnd junction7 bikeloud targettwin bikestd ls3sig) | | left: r13 full, r12, r11, r10, legalnoise, wsnd, wsndxo, idle6, target, mufval, irregular, targetpolicy, ui_ui |
