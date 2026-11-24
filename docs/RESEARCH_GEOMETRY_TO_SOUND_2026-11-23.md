# Which geometry change makes which change in sound: measured before/after cases (research, 2026-11-23)

DRAFT IN PROGRESS (commit after each question). Data: `validation/geometry-to-sound/`.

## Cases that already existed in the repo before this note (not repeated, only cited)

| Change | Case | Where in repo | Quality |
|---|---|---|---|
| Crossover Y / X / H | Kang & Yang 2019, V6 sports sedan, idle and 3,750 RPM stationary | validation/target-sounds/measured/exhaust_only_character_changes.json (`kang_yang2019_v6_yxh`) | A- (this note adds the X backpressure, the test rpm and the mic standard) |
| Y-pipe leg difference | Selamet et al. 2004, GM 4.3 L V6, 540 mm (21.25 in) leg difference removed | validation/gaspath/junction_y_pipe_equalizer_selamet2004.json | A |
| Header grouping on a V8 | Owner's LS3: cross-bank paired vs long tubes + X | validation/v8-video-2026/signatures.json | B (owner video, rpm inferred) |
| Per-cylinder pipe area | Honda Gold Wing flat-6, 2018 | exhaust_only_character_changes.json (`honda2018_goldwing`) | B (levels only in figures) |
| 4-1 vs 4-2-1 | Honda R&D TR 17-2, 2005 | same file (`honda2005_4_1_vs_4_2_1`) | B |
| Muffler path matching (V6) | US 11,391,195 | same file | C (patent) |
| Muffler shell | Biswas SAE 2020-28-0478 | same file | B (abstract) |
| Cat-back on a Focus ST, overrun map | AJJV for UK DfT 2023 | validation/loudness/measured_levels.csv | B |
| Motorcycle slip-on | AJJV 2023; makers' dB-killer figures | validation/loudness/measured_levels.csv; validation/motorcycle/maker_static_noise_claims.csv | B / maker's claim |
| Muffler insertion loss on an engine | NACA TN-1688 flat six | validation/open-cases/naca-tn1688-flat-six-muffler.json | A |
| Pipe length / tuned chamber, radiated Pa | Jones & Brown TS125 | validation/open-cases/jones-brown-ts125-2stroke.json | A |
| Valve open/closed | Honda NSX, ARAI 600 cc, Tata bus | docs/RESEARCH_VALVED_EXHAUST_2026-11-23.md | B |
| Lab mufflers, Helmholtz, packing, perforates | Selamet et al., Kirby, Lee | validation/muffler-cases/ C01-C16 | A (lab, no engine) |
| DPF TL | Torregrosa 2017 | docs/RESEARCH_GASPATH_PARTS_2026-11-23.md F2 | A (lab) |
| Crinkle vs mandrel bends, straight pipe after cat (dB) | The Drive / The Fabrication shop | docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md ~line 792 | B |
