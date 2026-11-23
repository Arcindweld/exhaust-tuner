# Muffler validation cases (2026-11-23)

Published, fully dimensioned test mufflers with measured transmission loss (TL), plus measured perforate and packing
data, collected for checking the Mufflers-tab transfer matrices and the wave solver. Background and ranking:
docs/RESEARCH_MUFFLERS_2026-11-23.md.

All cases are room-temperature laboratory tests (impedance tube, two-microphone or impulse method, anechoic end).
TL does not depend on the source or the tailpipe, so compare against the model's TL, not an engine insertion loss.

## Files

| File | Case | Main use |
|---|---|---|
| C01_simple_expansion_chamber_length_series.json | 9 chamber lengths, l/d 0.205-3.525 | baseline; plane-wave limit |
| C02_extended_inlet_outlet_chamber.json | extended inlet/outlet incl. double-tuned | side branches inside a muffler |
| C03_concentric_helmholtz_side_branch.json | 4,500 cm3 Helmholtz, 8 cavity shapes | the solver's side-branch defect |
| C04_concentric_tube_resonator_long_and_short.json | Sullivan-Crocker concentric resonators | perforate at 2-4 % open area |
| C05_three_pass_selamet1999.json | three-pass (copy of a production muffler) | three-pass layout |
| C06_three_pass_and_two_pass_dickey1998.json | second three-pass + cross-flow two-pass | three-pass in a 1-D time-domain solver |
| C07_dissipative_kirby2001.json | packed straight-through, M 0 and 0.15 | packing + perforate with flow |
| C08_perforated_reactive_vs_dissipative_lee_selamet2006.json | one shell, 4 cores, empty / 100 / 200 kg/m3 | porosity and density as brightness levers |
| C09_packing_voids_selamet2006.json | voids in the packing | worn-packing floor |
| C10_perforate_impedance_data.json | measured R and end correction, fibre, grazing flow, high level | perforate constants |
| C11_sidebranch_whistle_with_flow.json | closed side branch in flow | J-pipe whistle check |
| C12_pressure_drop_two_systems.json | pressure drop vs mass flow, two exhaust systems | back-pressure row |
| C13_porous_and_perforate_models_followup.json | (pass 2) Delany-Bazley (cross-checked), Miki, Komatsu constants; Rao-Munjal with range, Bauer, Sullivan, Garrison, Kooi-Sarin perforate forms | model constants and validity |
| C14_perforate_nonlinear_and_hot_absorbent_pass3.json | (pass 3) Sullivan-Crocker, Rao-Munjal sign, Fok, high-level resistance with a derived 3 mm hole check; hot packing 0.6 temperature law and fitted coefficients; fibre-diameter resistivity law; anisotropy | non-linear perforate; hot packing |
| C15_flow_noise_sources_pass3.json | (pass 3) perforate whistle band, regenerated-noise velocity laws, silencer self-noise, packing erosion speed, source recipe | flow-noise source |
| C16_construction_presets_pass3.json | (pass 3) default insides by construction type with confidence | presets |
| absorbent_materials.csv | flow resistivity vs bulk density and fibre diameter | packing input |

## Fields (JSON)

- `id`, `what`: case name and one-line description.
- `source` (or `sources`): authors, title, journal, year, URL that was opened, and where in the paper the numbers are.
- `usability`: where the copy lives and what may be reused. Individual numbers with citation only; no figures or tables
  are copied into this repository.
- `geometry`: every length as `{"mm": .., "in": ..}`; porosity as a fraction; volumes in cm3 and in3. Keys ending
  `_derived` are worked out here (the basis is stated beside them).
- `perforate`, `packing`: hole diameter, wall, porosity; bulk density (kg/m3 = g/L) and flow resistivity (Pa s/m2 =
  MKS rayl/m).
- `conditions`: mean-flow Mach number, sound speed `c_m_s` (and its basis), medium.
- `measured`: TL points as `{"f_Hz", "value_dB", "tag"}`. The tag says how the number was obtained:
  `read from figure, +-x dB and +-y Hz` (digitised by eye from the published plot; treat as approximate) or a
  statement given in the paper's text (`stated_in_text`, paraphrased).
- `theory_check`: closed-form numbers worked out here (with the formula), for a quick sanity check.
- `solver_should_reproduce`: the pass criterion proposed for the tool.
- `diagnoses`: which defect or model the case isolates.

## absorbent_materials.csv

`material, fibre_diameter_um, bulk_density_kg_m3, bulk_density_lb_ft3, flow_resistivity_Pa_s_m2, tag, source, where`.
Pass 2 added nine building glass-wool and rock-wool rows (Komatsu 2008, fibre diameter not stated). Pass 3 added five derived rows (Williams et al. 2014 fits at 100 kg/m3; Bies-Hansen fibre-diameter law).
`tag` is verified (measured value printed in the source), or derived (a formula evaluated here, with the formula named).
