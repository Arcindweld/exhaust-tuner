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

## Working notes (Q1-Q3, to be folded into the final sections)

Q1 crossovers: Kang & Yang 2022 (Appl. Sci. 12(4) 1855) gives the 2019 car's junction geometry: Y on 63.5 mm (2.5 in) OD at 600 mm from origin; X and H on 50.8 mm (2.0 in) OD at 800 mm; H bridge centre about 117 mm (4.6 in). Idle back pressure (650 RPM): X lowest at all three taps (0.144-0.256 kPa). The 2019 paper's "max output" test is 75 % of 5,000 RPM = 3,750 RPM (derived), ISO 5130 exterior (0.5 m, 45 deg by that standard), ISO 5128 interior. X levels only in its Fig. 12 (not read). No other measured X/H/none case found.

Q2 mufflers: Fast Ford 2010 Focus RS (B); AutoSpeed Porsche TT straight-through (B); GRM 2010 Civic Burns vs SuperTrapp (B); 5.0 Mustang Dec 2002 repost (C); Car Craft SBC 355 repost (C); Ao 2025 KTM690 IL on engine (B).

Q3 resonators: Fast Ford middle silencer (B); Rennlist 944 Turbo SFR (B-); BTB quarter-wave tubes 200 Hz (B-, levels in charts).
