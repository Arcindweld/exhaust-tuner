# Open-source software that could make Exhaust Tuner better (research, 2026-11-23)

Scope: open-source code to learn methods from, check the tool against, port, or use as data. This note only reads and
writes. Nothing was built, installed, run or imported. Source code was read from shallow `git clone`s of public GitHub
repositories, kept outside the repo and deleted afterwards. No code was copied into the repo. Machine-readable
catalogue: `validation/open-source/catalogue.json` (fields in `validation/open-source/README.md`).

Evidence tags: **verified** means read in the project's own files (licence file, source file, README) or on a page opened
here. **maker's claim** means the project says it about itself. **derived** means arithmetic shown here. **unverified**
means no source was opened. "Last commit" is the date of the newest commit on the default branch at clone time
(2026-11-23). The licence notes are about compatibility, not legal advice.

**How the licences apply to this tool.** Exhaust Tuner is three things: the page (`web/index.html`, also the Fusion
panel), a public GitHub repo, and a Windows installer that ships other programs beside it. The page ships in the repo
and the installer, so treat it as *distributed*. (Being private while it runs does not change that.) The repo root has
**no LICENSE file of its own** (verified: `ls`; `licenses/` holds only GPL-3.0.txt for OpenWAM and NOTICE.txt). Picking
one would make every row below easier to settle.
- *Permissive* (MIT, BSD-2/3, ISC, Apache-2.0): code may be ported into the page or the Rust crates. Keep the copyright
  notice (and Apache's NOTICE file, if there is one) in `licenses/`. Safe for every part of the tool.
- *LGPL* (2.1 / 3): fine to ship as a separate library or program. Porting its code into the page makes that part of
  the page LGPL, and the page's source has to be offered under it. The source is already public, so the cost is mostly
  bookkeeping.
- *GPL* (2 / 3): fine to run as a separate program, as OpenWAM and OpenFOAM are now (NOTICE.txt says so). Porting GPL
  code into the page would make the whole page GPL. Read it for method only, or keep it as an offline oracle.
- *AGPL-3* (slicers, OpenModelica's alternative licence): the same as GPL, plus obligations when people use it over a
  network. Only use it as a separate command-line program the user installs.
- *CC BY-NC* or no licence: you cannot redistribute it, and a business may not use NC material. Ideas and published
  methods can still be reimplemented from the paper.

---

## Summary: top 10 by value to the tool

| # | Project (licence) | What we would do with it | Tag | Licence OK? | Effort |
|---|---|---|---|---|---|
| 1 | **MoSQITo** (Apache-2.0) | Port ISO 532-1 Zwicker loudness (steady and time-varying), DIN 45692 sharpness and Daniel–Weber roughness to JS, so "Design to a target sound" scores in sones / acum / asper instead of the page's approximate 24-band estimates. Check the port with the ISO 532-1 annex test signals that MoSQITo's own validation scripts use (within 5 %). | new feature | yes (port with notice) | M |
| 2 | **ebur128** Rust crate (MIT; a port of libebur128, MIT) | Add it to `rust/` beside `et_wave` and build it to WASM. It gives integrated loudness (LUFS) and true peak for **loudness-matched A/B** (the usability note's item 4) and a level readout on every clip. Its README says it passes every EBU Tech 3341/3342 test. | new feature | yes | S |
| 3 | **OpenWAM's own anechoic-end and incident-pulse boundaries** (GPL-3, already shipped) | Use them as an independent oracle for muffler transmission loss: a pulse in, an anechoic end out, the transmitted pulse compared with the incident one. The case writer (`make_wam.py`) uses neither boundary today. | new check | yes (run as a separate program, already done) | M |
| 4 | **StanShock** (LGPL-3) measured shock-tube data | Four published cases (`data/validation/case1-4`). Case 1 is a measured end-wall pressure trace, 60,000 samples at 1 µs, in a 4.5 in (114.3 mm) bore with a 9.73 m (383 in) driven section, with the stated conditions. Use it as a regression test of the wave solver's wall friction and heat transfer on a long real tube. Today's checks (`kat.js`) are inviscid or analytic. | new data / new check | yes, used as test data offline with citation; no code ported | M |
| 5 | **Clawpack PyClaw / Riemann** (BSD-3) | Add the classic stress cases the solver does not yet run: the Woodward–Colella blast (two blasts between reflecting walls; walls and interactions), the Shu–Osher shock–sine (a shock running into a sound wave), and a variable-impedance acoustic step (`rp1_acoustics_variable.f90`), where the reflection is exactly (Z2−Z1)/(Z2+Z1). The set-ups are documented in the example files. | new check | yes | S–M |
| 6 | **manifold3d** (Apache-2.0; npm `manifold-3d` WASM 3.5.1 and Python bindings) + **trimesh** (MIT; only dependency numpy ≥ 1.21) | The print-file release check the shop requires: one closed manifold shell per piece, slice contours walked across each seam in fine steps, volume and genus. Manifold can run in the page (WASM). Trimesh can run in a Python test without native code. | new check | yes | M |
| 7 | **Cantera** (BSD-3) | An offline oracle for the page's exhaust-gas γ and sound speed against temperature and AFR, using Cantera's own equilibrium solver. The repo already reads Cantera's `gri30.yaml` data and has its own equilibrium code (`tools/validation/wave/dissociation.py`), so this is a second, independent solver on the same data. | new check | yes | S |
| 8 | **pyroomacoustics** (MIT) | An offline oracle for the page's own space reverb (`sndSpaceIR`: image sources plus an Eyring tail). Compute RT60 and early-reflection times for each `SND_SPACES` room with pyroomacoustics' C++ image-source and ray-tracing engine and compare. | new check | yes | S |
| 9 | **Engine Simulator, upstream** (MIT; the shop's fork is already the shipped copy) | Methods read: how its audio is made, and why not to copy it (§ 4). Lesson one: its automatic leveler wipes out loudness differences, which is the opposite of what an A/B needs. Lesson two: its legacy sound source is a heuristic scaled by 1/L², not a wave model. | rule change (documentation) | yes | S |
| 10 | **cmaes** (MIT, numpy-only) / **egobox** (Apache-2.0, Rust) | Replace the target search's fixed candidate grid (`tgtCandidates` / `tgtSearch`: 6, 12 or 24 designs) with CMA-ES or Bayesian optimisation over continuous lengths and diameters, rounded at the end to stocked bends and tube sizes. | new feature | yes | M |

Next in line: **rinaldipp/tmm** (MIT; porous and perforated-layer models with a material database, for packing in
absorptive mufflers), **SQAT** (BSD-3 for its ISO 532-1 code, a second loudness oracle; GPL-3 for the rest),
**librosa** (ISC; pYIN pitch tracking as a second opinion for `sound/rpm_track.py`), and the **Faust libraries**
(LGPL-2.1+ with an explicit exception that lets the compiled output take any licence) for a live waveguide preview.

What not to use: Engine Simulator Community Edition binaries (no licence), the PTR engine-sound model (CC BY-NC 4.0),
slicer code (AGPL-3; the command line only), OpenModelica (no 1-D wave-action engine library was found), and the
dormant projects in § 11.

---

## 1. 1-D engine and gas-dynamics codes

| Project | URL | Licence | Lang | Last commit | What it is | Take for Exhaust Tuner | Effort / risk |
|---|---|---|---|---|---|---|---|
| OpenWAM | github.com/CMT-UPV/OpenWAM | GPL-3.0-or-later (file headers) | C++ | 2017-02-03 | 1-D wave-action engine code, already the tool's engine | Anechoic-end and incident-pulse boundaries for TL; concentric-pipe and DPF models (headers only) | M / low |
| Engine Simulator (upstream) | github.com/ange-yaghi/engine-sim | MIT | C++ | 2023-01-22 | Real-time engine game with audio | Methods (§ 4); valve flow from flow-bench CFM | S / low |
| Engine Simulator CE | github.com/Engine-Simulator/engine-sim-community-edition | **none** (binaries and tutorial only) | – | 2025-09-11 | Binary distribution, v0.1.14a | Only the `.mr` format, which the exporter already targets | – / do not bundle |
| StanShock | github.com/IhmeGroup/StanShock (older: VasuLab/StanShock) | LGPL-3.0 | Python | 2026-11-09 (VasuLab: 2023-11-02) | Quasi-1D shock-tube solver with wall friction and heat models and Cantera chemistry | Measured shock-tube traces; area-change test | M / low |
| pygasflow | github.com/Davide-sd/pygasflow | GPL-3.0 | Python | 2025-11-19 | Isentropic, shock and Fanno/Rayleigh relations, nozzles | An offline oracle for steady nozzle and shock tables | S / low (oracle only) |
| aeolus1d | pypi.org/project/aeolus1d | MIT (PyPI page) | Python + Numba | v0.6.0, 2026-11-22 | 1-D pipe network, HLLC + MUSCL/MP5, cylinders, TMM muffler (maker's claim) | Watch only: two days old, repo not located | – / high |
| Cantera | github.com/Cantera/cantera | BSD-3-Clause | C++ / Python | 2026-11-22 | Thermochemistry and equilibrium | Oracle for γ and c(T, AFR); already the data source | S / low |
| CoolProp | github.com/CoolProp/CoolProp | MIT | C++ | 2026-11-23 | Real-fluid properties (pure fluids, humid air) | Air and humid-air properties at the intake only; not needed for exhaust products | S / low value |
| fluids, ht (Caleb Bell) | github.com/CalebBell/fluids, /ht | MIT | Python | 2026-11-16 / 2025-12-07 | Pipe-flow loss and heat-transfer correlations | Already used as an oracle (docs/STATUS.md) | – |
| SU2 | github.com/su2code/SU2 | LGPL-2.1 | C++ | 2026-10-30 | CFD suite | Nothing beyond OpenFOAM for this tool | – |
| OpenModelica / Modelica Standard Library / VehicleInterfaces | github.com/OpenModelica/OpenModelica; modelica/ModelicaStandardLibrary; modelica/VehicleInterfaces | OSMC-PL 1.8 or AGPL-3 / BSD-3 / BSD-3 | Modelica | 2026-11 | System modelling | No open 1-D wave-action engine library found; lumped Modelica.Fluid pipes do not carry pressure waves (unverified, not read) | – |

**OpenWAM, what was read.** `Source/Includes/Globales.h` lists the boundary types (`enum nmTypeBC`): open end to the
atmosphere or a reservoir, closed end, **anechoic end** (`nmAnechoicEnd`), **incident pressure wave**
(`nmIncidentPressurWave`), pipe joints, valves, linear and quadratic pressure losses, branches, compressors and
others. The pipe schemes are Lax–Wendroff, MacCormack, CESE and TVD, with optional FCT (`nmLaxWendroff … nmTVD`,
`nmFCT`). `TCCPulso::CalculaCondicionContorno` (Boundaries/TCCPulso.cpp) interpolates a pressure and entropy history
and sets the incoming Riemann variable from it. `TCCExtremoAnecoico` passes the outgoing variable through. The
open-end boundary (`TCCDescargaExtremoAbierto.cpp`) is quasi-steady. No radiation impedance or end correction was found
in it, which agrees with docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md item 1. A `grep` of `openwam/make_wam.py` finds no
anechoic or pulse boundary, so the impulse method is unused. `ODModels/TAcousticTurbine.h` exists, and so do
`Concentric Pipe/TConcentrico*.h`. Their use was not checked. The repo has no example decks, and the case decks on the
OpenWAM website were not retrieved.

**StanShock, what was read.** `examples/validation/case1.py` gives Mach 2.4, T1 292.05 K, p1 2026.5 Pa, p2 13,340 Pa,
an end time of 60 ms, a 4.5 in (114.3 mm) bore for both sections, a 142 in (3.607 m) driver and a 9.73 m (383 in)
driven tube. It probes the end wall and loads the wall models `CompressibleHeatFlux` and
`CompressibleInertSkinFriction`. `data/validation/case1.csv` is "Time (s), Pressure (atm)" with 60,000 data rows (60,001
lines, read with `wc`). The repo cites Grogan and Ihme, *Shock Waves* 30 (2020). How the data were measured was not read
in the paper. `tests/models/test_area_change.py` tests a moving area region. *Use:* run the page's solver on case 1 with
its friction and wall heat and compare the end-wall arrival time and the pressure after the reflected shock. This is
the first check of the solver against a measured tube that has nothing to do with engines.

---

## 2. Duct acoustics and muffler codes

| Project | URL | Licence | Lang | Last commit | Take | Effort / risk |
|---|---|---|---|---|---|---|
| rinaldipp/tmm | github.com/rinaldipp/tmm | MIT | Python | 2026-11-16 | Porous layers, air gaps, membranes, perforated and slotted panels, and a database of measured materials (`tmm/database/_csv`). Use the porous and perforate equations as a reference for muffler packing (the page cites Delany; JCA is not found in the page) | S–M / medium (made for room treatments, normal incidence) |
| pytmm | github.com/DerPhysikeR/pytmm | MIT | Python | 2017-12-06 | Generic TMM | – / dormant |
| acoucalc | github.com/vyhyb/acoucalc | **no licence file** | Python | 2025-04-03 | TMM | do not copy |
| pyfar | github.com/pyfar/pyfar | MIT | Python | 2026-11-21 | Audio signal classes, filters, sweeps; for an offline analysis of the owner's bench sweeps through mufflers | S / low |
| python-acoustics | github.com/python-acoustics/python-acoustics | BSD-3-Clause | Python | 2023-08-20 | Octave bands, weighting, `reflection.py`, `room.py`, `atmosphere.py` | S / slowing |
| dolfinx (FEniCSx) | github.com/FEniCS/dolfinx | LGPL-3.0 (+ GPL-3 text) | C++ / Python | 2026-11-23 | `python/demo/demo_helmholtz.py` and `demo_pml.py` exist. A 3-D FEM TL oracle for one muffler shape is possible but has to be built | L / medium |
| Elmer FEM | github.com/ElmerCSC/elmerfem | GPL-2.0 / LGPL-2.1 (README badges) | Fortran / C | 2026-11-23 | A FEM acoustics solver, as an alternative 3-D oracle | L / medium |
| Bempp-cl | github.com/bempp/bempp-cl | MIT | Python | 2025-11-17 | Boundary elements: radiation from a tailpipe end or a muffler shell | L / medium |
| Acoular | github.com/acoular/acoular | BSD-3-Clause | Python | 2026-11-16 | Microphone-array beamforming. Only useful if the shop records with several mics (to separate tailpipe from shell noise) | L / low value now |
| pyroomacoustics | github.com/LCAV/pyroomacoustics | MIT | Python / C++ | 2026-11-21 | Image source and ray tracing for polyhedral rooms (README); oracle for `sndSpaceIR` | S / low |

**What the page does today (grep).** Muffler models with Munjal transfer matrices (56 mentions), Sullivan-type
perforates (6), "perforat" (90), Delany (4), Levine (13). No Mechel or Johnson–Champoux–Allard. The fully open-source
route to an independent TL check is #3 in the summary (OpenWAM pulse plus anechoic end), with dolfinx or Elmer only for
3-D shapes where plane waves fail. The open-end reflection improvement itself is in the sound-accuracy note and is not
repeated here.

---

## 3. Sound quality and psychoacoustics

| Project | URL | Licence | Lang | Last commit | Validated (per the project) | Take |
|---|---|---|---|---|---|---|
| MoSQITo | github.com/Eomys/MoSQITo | Apache-2.0 | Python | 2024-04-22 (master) | `docs/source/user_guide/scope.rst` marks as validated: ISO 532-1 loudness (steady and time-varying), ECMA-418-2 loudness, DIN 45692 sharpness, Daniel & Weber roughness, the ANSI S3.5 speech intelligibility index. ECMA-418-2 roughness and the hearing-model tonality are under development. ECMA-74 TNR/PR is available but not validated | **Port** loudness, sharpness and roughness |
| SQAT | github.com/ggrecow/SQAT | GPL-3.0 overall; per metric: ISO 532-1 **BSD-3**, Daniel roughness **MIT**, DIN sharpness / Osses fluctuation / Aures tonality / ECMA-418-2 **GPL-3** (README table) | MATLAB | 2026-11-02 | A validation folder per metric (synthetic signals with reference values for ISO 532-1; ECMA-418-2 compared with other software) | A second oracle offline. Port only the BSD and MIT parts |
| libebur128 | github.com/jiixyj/libebur128 | MIT | C | 2026-11-19 | Implements EBU Tech 3342 loudness range (README) | Reference |
| ebur128 (Rust) | github.com/sdroege/ebur128 | MIT (Cargo.toml) | Rust | 2026-10-27 | Passes every EBU Tech 3341 and 3342 test, same results as the C library (README, maker's claim); v0.1.11 | **Add to rust/ → WASM** |
| needles | github.com/domchristie/needles | MIT | JS | 2020-04-14 | LUFS meter for the Web Audio API | dormant; use the Rust crate instead |

**MoSQITo, what was read.** `validations/sq_metrics/loudness_zwst/validation_loudness_zwst.py` loads ISO 532-1 annex B2
test signal 1 (one-third-octave levels). It passes if the result is within `rtol 5 %` and `atol 0.1` of the reference
total loudness N = 83.296 sone and of the specific loudness. It also has test signals 2–5: 250 Hz at 80 dB, 1 kHz at 60
dB, 4 kHz at 40 dB, and pink noise at 60 dB. The files to port are `loudness_zwst/_main_loudness.py`,
`_calc_slopes.py`, `loudness_zwtv/_third_octave_levels.py`, `_nonlinear_decay.py`, `_temporal_weighting.py`,
`sharpness_din/_weighting_fastl.py`, `sharpness_din_from_loudness.py` and `roughness_dw/_roughness_dw_main_calc.py`,
`_gzi_weighting.py`, `_H_weighting.py`.

**What the page does today.** `tgtFluctRough` (web/index.html line 15357) estimates fluctuation strength and roughness
from Zwicker and Fastl (eq. 10.1 and 11.1) over 24 Bark bands, labelled "approximate". No ISO 532-1 loudness, no DIN
sharpness and no LUFS meter were found (grep for "ISO 532", "sharpness", "acum", "1770": none). *Validation of a port:*
a JS test that feeds the ISO 532-1 annex signals and requires the 5 % tolerance. MoSQITo's input files are derived from
the standard. Check whether they can be redistributed before copying any of them into `web/tests/`. Otherwise generate
the pure tones in the test itself.

---

## 4. Audio synthesis and auralization

**Engine Simulator, how its sound is made (read in `src/synthesizer.cpp`, `src/piston_engine_simulator.cpp`,
`src/jitter_filter.cpp`, `include/jitter_filter.h`, `src/convolution_filter.cpp`, `src/leveling_filter.cpp`,
`es/sound-library/impulse_responses.mr` of the shop's fork; the audio path matches upstream except for the 1-D monopole
the fork adds).**
- *Source (legacy exhaust).* `writeToSynthesizer` builds a per-cylinder signal from three parts: 1600 × (runner
  gauge pressure + 0.1 × dynamic pressure each way), × a cube-law fade-in below 40 rad/s of engine speed, delayed by
  `exhaustLength / 343 m/s` (a fixed cold sound speed, `m_delayFilters[i].initialize(delay, 10000)`), × 1/L² of the
  exhaust length. It is a heuristic. No wave travels in a pipe. The fork adds a monopole at the tailpipe, ρ0/(4πr)·dQ/dt.
- *Chain per channel (`renderAudio`).* A **jitter filter** reads the input history at a random, low-pass-filtered delay
  of up to `maxJitter` samples (the default `inputSampleNoise` is 0.5, cutoff 10 kHz). A 10 Hz DC filter follows. Then
  a mix of 1 % time derivative (`dF_F_mix = 0.01`) with 99 % of the signal × (1 − airNoise + airNoise × low-passed white
  noise at 2 kHz), so with the default airNoise = 1 the signal is amplitude-modulated by noise. Then a **direct
  time-domain convolution** with a recorded impulse response (an O(N) loop per sample), mixed by `convolution` (default
  1.0). The sum of channels goes through an anti-alias low-pass at 0.45 fs. Last, a **leveling filter**: peak follower
  ×0.999 per sample, gain = target / peak clamped to [min, max], smoothed 0.9/0.1.
- *Impulse responses.* `impulse_responses.mr` points at WAV files in `assets/sound-library` (for example
  `smooth/smooth_39.wav`, `new/mild_exhaust.wav`). They carry the repo's MIT licence. Their source recordings are not
  described.
- *Valve flow* (`GasSystem::flowRate`, `k_28inH2O`): the compressible orifice equation, choked or subsonic, with the
  flow constant from a flow-bench CFM at 28 in H₂O (7.0 kPa) and 25 °C, γ = 1.4 for the constant. The page already
  uses measured flow (docs/WAVE_VALIDATION § C1), so there is nothing to take.
- One code note: the air-noise low-pass is taken from `m_filters->` (always channel 0's filter) inside the loop over
  channels. This is harmless, but every channel shares one noise filter state.

*What to take.* (a) **Do not copy the leveler.** It brings every design to the same peak level, which hides the
loudness differences between designs. Use ebur128 matching instead, and print the difference. (b) The *jitter* idea (a
small random read-delay) is a cheap way to break up digital perfection. The page already models cycle-to-cycle and
per-cylinder variation from physics (docs/SOUND_IRREGULARITY), so add jitter only if a listening test needs it. (c) The
recorded-IR approach colours every engine the same way. The tool's per-design wave model is the better path.

| Other | URL | Licence | Take |
|---|---|---|---|
| Faust compiler / Faust libraries | github.com/grame-cncm/faust, /faustlibraries | LGPL-2.1+ (compiler); libraries LGPL with an exception that lets the generated code take any licence (`physmodels.lib` header) | Waveguide tube and filter blocks for a *live* preview that compiles to WASM. Optional, M |
| STK | github.com/thestk/stk | MIT-style (asks that modifications be sent back) | Waveguide reference. Low value next to the page's own solver |
| PTR model | github.com/rdoerfler/ptr-model | **CC BY-NC 4.0** | Pulse train + Karplus–Strong resonators trained on procedural audio (EUSIPCO 2026). Reimplement nothing from the code; the idea is published |
| Procedural Engines Dataset / thesis | zenodo.org/records/17304643 | CC BY 4.0 (record page) | About 2.5 h of *procedurally generated* (not recorded) engine audio with RPM, torque, throttle and DFCO labels. Not ground truth for real exhausts; useful only to test `rpm_track.py` on labelled RPM |
| OpenAIR impulse responses | – | **not retrieved** | For the reverb toggle's optional IRs. Licences per IR could not be checked |

---

## 5. Engine and vehicle data; RPM and order tracking

| Item | URL | Licence | Status |
|---|---|---|---|
| Engine Simulator community engine catalogue | catalog.engine-sim.parts (from the CE tutorial 02) | **not retrieved** (not on the fetch allowlist) | Hundreds of user `.mr` engines (tutorial). Do not import them without a per-file licence |
| librosa | github.com/librosa/librosa | ISC | pYIN/YIN pitch tracking, a second opinion for `sound/rpm_track.py` (a harmonic comb over orders 0.5–12) |
| Vold–Kalman order tracking | mathworks.com/matlabcentral/fileexchange/32639 | licence file not opened (page names none) | MATLAB, S. McNeill, v1.0.0, 2011. No open Python implementation found before the search budget ran out |
| Open dyno or cam datasets | – | – | None found (search budget) |

---

## 6. CAD and fabrication

| Project | URL | Licence | Lang | Last commit | Take | Effort |
|---|---|---|---|---|---|---|
| manifold (manifold3d) | github.com/elalish/manifold | Apache-2.0 | C++, WASM, Python | 2026-11-23 | npm `manifold-3d` 3.5.1 (bindings/wasm/package.json): guaranteed-manifold booleans and status checks in the page. Use it in the release check and the jig booleans | M |
| trimesh | github.com/mikedh/trimesh | MIT | Python | 2026-11-21 | Only dependency numpy ≥ 1.21 (pyproject), so it runs in `fusion-addin/tests`. Watertight and winding checks, plane sections for the seam slice walk | S–M |
| PyMeshLab | github.com/cnr-isti-vclab/PyMeshLab | GPL-3.0 | Python / C++ | 2026-02-03 | As a separate tool only | – |
| Open3D | github.com/isl-org/Open3D | MIT | C++ / Python | 2026-11-13 | Scan ICP / point-to-mesh distance for scan clearance checks. Large wheels | M |
| CadQuery / build123d | github.com/CadQuery/cadquery; gumyr/build123d | Apache-2.0 | Python (OCCT) | 2026-11-22 | Script-built STEP of tubes and jigs outside Fusion. Overlaps with the add-in; low priority | M |
| Dodo (FreeCAD piping) | github.com/oddtopus/dodo | LGPL-3.0 | Python | 2024-05-25 | Pipe and elbow routing in FreeCAD (`CPipe.py`, `pCmd.py`). Method reference for a FreeCAD path | – |
| Flamingo | github.com/oddtopus/flamingo | LGPL-3.0 | Python | 2019-03-30 | Dormant; superseded by Dodo | – |
| PrusaSlicer / OrcaSlicer / CuraEngine | github.com/prusa3d/PrusaSlicer; SoftFever/OrcaSlicer; Ultimaker/CuraEngine | AGPL-3.0 | C++ | 2026-11 | PrusaSlicer's CLI has `--info`, which prints the model statistics (`src/slic3r-app-cli/.../ProcessActions.cpp`, `perform_model_info`). Call it as a separate program the user installed. Never port it | S |

Open LRA/XYZ tube-bending tools and bend catalogues: **none found** (the search budget ran out before this category
was searched).

---

## 7. CFD and optimisation helpers

| Project | URL | Licence | Lang | Last commit | Take |
|---|---|---|---|---|---|
| cmaes | github.com/CyberAgentAILab/cmaes | MIT | Python (numpy) | 2026-11-06 | A small, readable CMA-ES to port to JS for `tgtSearch` |
| pycma | github.com/CMA-ES/pycma | BSD-3-Clause | Python | 2026-11-15 | The reference CMA-ES by its author (N. Hansen); an oracle for a port |
| egobox | github.com/relf/egobox | Apache-2.0 | Rust (+ Python) | 2026-11-20 | Bayesian optimisation (EGO) with mixtures of Gaussian processes. Pure-Rust linear algebra (`linfa-linalg`) and `web-time` among the dependencies, so it may build for wasm32. **Not verified** |
| argmin | github.com/argmin-rs/argmin | MIT / Apache-2.0 | Rust | 2025-10-02 | Nelder–Mead, particle swarm and others in Rust |
| nevergrad / optuna | github.com/facebookresearch/nevergrad; optuna/optuna | MIT | Python | 2026-11 | Offline studies only |
| SMT | github.com/SMTorg/smt | BSD-3-Clause | Python | 2026-11-16 | Kriging surrogates: fit a surrogate to OpenWAM runs offline |
| scikit-optimize | github.com/scikit-optimize/scikit-optimize | BSD-3-Clause | Python | 2021-10-12 | Dormant |

OpenFOAM, snappyHexMesh and cfMesh are already used or handled by the CFD generator; nothing new was read here.

---

## 8. Testing and validation infrastructure

The solver already passes Sod, acoustic modes, steady cone and sudden-area flow, open end, friction and wall heat
(docs/WAVE_VALIDATION_2026-11-11.md § 3, `tools/validation/wave/kat.js`, 105 rows). Read for **new** cases:
- PyClaw `examples/euler_1d/woodward_colella_blast.py`: γ 1.4, x in [0, 1], 800 cells, reflecting walls both ends,
  initial pressures 1000 / 0.01 / 100 on x < 0.1 / 0.1–0.9 / > 0.9 (energy written as p/(γ−1)). It tests wall
  boundaries and colliding shocks, which a closed valve with a strong pulse resembles.
- PyClaw `shocksine.py`: x in [−5, 5], 400 cells, end time 1.8, outflow (extrapolation) ends. It tests a shock running
  into a sound wave, the rasp mechanism the sound-accuracy note mentions.
- The PyClaw `*_regression_density.txt` files (400–800 rows) are the code's own coarse results, **not** exact solutions.
  Use a fine-grid run of the page's own solver, or Toro's published values, as the reference instead.
- Riemann `rp1_acoustics_variable.f90`: an acoustic Riemann solver with impedance Z and sound speed c per cell. Its
  impedance step gives R = (Z2 − Z1)/(Z2 + Z1) exactly. That is a clean test of a hot-to-cold gas interface (a temperature
  step in a pipe), which the area-step tests do not cover.
- ibackus/sod-shocktube (MIT, 2021): an exact Sod solver, already covered by the page's own exact solution.
- StanShock measured traces (§ 1).

---

## Cross-check oracles (to run offline later; none was run here)

| Prediction to check | Oracle | Set-up needed |
|---|---|---|
| Muffler TL from the page's TMM | OpenWAM pulse + anechoic boundaries (already installed) | Writer option: a pulse boundary upstream of the muffler and anechoic downstream; 0.5 m (19.7 in) lead pipes; TL = 20 log of the incident against the transmitted spectrum. Compare with the page's TL for the same expansion chamber, and both with the analytic expansion-chamber formula |
| 3-D muffler TL above the first cross mode | dolfinx (LGPL-3) or Elmer (GPL-2) Helmholtz FEM | A mesh of one chamber; plane-wave ports. L effort |
| Wave solver with friction and heat | StanShock case 1 measured end-wall pressure | 114.3 mm (4.5 in) tube, 3.607 m driver / 9.73 m driven, Mach 2.4 nitrogen; compare arrival time and post-reflection pressure |
| Solver shock robustness | PyClaw blast and shock–sine set-ups (BSD-3) | Fine-grid self-reference |
| Gas γ and sound speed vs T and AFR | Cantera `equilibrate` with gri30 | A table at 600–1200 K (620–1700 °F), AFR 12.5–15 |
| Loudness, sharpness, roughness of the tool's clips | MoSQITo and SQAT (offline Python / MATLAB) | Run on the WAVs the page writes; the JS port must agree within 5 % |
| Clip loudness for A/B | ebur128 / libebur128 | Integrated LUFS of each clip |
| Space reverb | pyroomacoustics | The same room dimensions and absorption as `SND_SPACES`; compare RT60 |
| Engine power | OpenWAM (in place) | Already the cross-check (WAVE_VALIDATION § 4) |
| Sound vs a second simulator | Engine Simulator fork | Only as a *rough listening preview*, as `enginesim/export_es.js` already states; its audio chain (§ 4) is not an acoustic reference |

---

## Do-not-use list

| Project | Why |
|---|---|
| Engine Simulator Community Edition binaries | No licence file; binary only (README) |
| Community `.mr` engine files | Licence per file unknown; catalogue not retrieved |
| PTR model code and weights | CC BY-NC 4.0, and the shop is a business |
| Slicer source code (PrusaSlicer, Orca, Cura) | AGPL-3.0; the CLI only, as a separate program |
| SQAT's GPL-3 metrics and PyMeshLab, as code to port | GPL-3 would cover the whole page; offline use is fine |
| acoucalc | No licence file |
| aeolus1d | v0.6.0 released 2026-11-22, the source repository not located, validation only the maker's claim |
| scikit-optimize, needles, pytmm, Flamingo | Dormant (last commits 2021, 2020, 2017, 2019) |
| OpenModelica as an engine model | No 1-D wave-action engine library found; OSMC-PL/AGPL |
| PyClaw regression files as "truth" | They are coarse numerical results, not exact solutions |
| Engine Simulator's leveler and IR approach for A/B | Equalises loudness and colours every design the same way (§ 4) |

---

## What could not be verified

- **The web search budget ran out after 9 searches in this session** (shared across agents), before these
  categories were searched: ~~open FEM muffler tutorials, openCFS, two-stroke expansion-chamber designers (one search
  found only books and forum posts), open LRA/XYZ tube-bending tools, open dyno and cam datasets, JS CMA-ES and Bayesian
  optimisation ports, open Python Vold–Kalman code~~ (all searched in pass 2, P2.1), and Gasdyn-type academic codes
  (still not searched).
- Not retrieved: ~~OpenAIR's IR licences~~ (pass 2: per IR); the Engine Simulator engine catalogue's terms (pass 2 read
  a community set on GitHub instead: no licence); the MathWorks Vold–Kalman licence file (pass 2: PyVKF, GPL-3, read
  instead); ~~OpenWAM's example decks on its website~~ (pass 2: two HSDI `.PCS` files on SourceForge, not real
  engines, not downloaded); the aeolus1d source repository (`git clone` from GitLab not tried).
- Not checked: whether egobox builds for wasm32; the exact fields of PrusaSlicer's `--info`; whether MoSQITo's ISO
  532-1 input files may be redistributed; the FreeCAD licence (LGPL-2.1+ from memory, **unverified**); OpenWAM's
  `TConcentrico` and `TAcousticTurbine` behaviour; how StanShock's measured traces were obtained (paper not opened).
- No code was run, so nothing here shows that any project gives correct numbers on this tool's cases. The "validated"
  columns are each project's own statements.

## Sources

Repositories read at their default-branch HEAD on 2026-11-23 (licence file, README and the files named above): CMT-UPV/
OpenWAM; ange-yaghi/engine-sim and the shop's fork (local); Engine-Simulator/engine-sim-community-edition;
IhmeGroup/StanShock; VasuLab/StanShock; Davide-sd/pygasflow; Cantera/cantera; CoolProp/CoolProp; CalebBell/fluids;
CalebBell/ht; su2code/SU2; OpenModelica/OpenModelica; modelica/ModelicaStandardLibrary; modelica/VehicleInterfaces;
Eomys/MoSQITo; ggrecow/SQAT; jiixyj/libebur128; sdroege/ebur128; domchristie/needles; python-acoustics/python-
acoustics; rinaldipp/tmm; DerPhysikeR/pytmm; vyhyb/acoucalc; pyfar/pyfar; FEniCS/dolfinx; ElmerCSC/elmerfem;
bempp/bempp-cl; acoular/acoular; LCAV/pyroomacoustics; grame-cncm/faust; grame-cncm/faustlibraries; thestk/stk;
rdoerfler/ptr-model; librosa/librosa; mikedh/trimesh; elalish/manifold; cnr-isti-vclab/PyMeshLab; isl-org/Open3D;
CadQuery/cadquery; gumyr/build123d; oddtopus/dodo; oddtopus/flamingo; prusa3d/PrusaSlicer; SoftFever/OrcaSlicer;
Ultimaker/CuraEngine; CyberAgentAILab/cmaes; CMA-ES/pycma; relf/egobox; argmin-rs/argmin; facebookresearch/nevergrad;
optuna/optuna; SMTorg/smt; scikit-optimize/scikit-optimize; clawpack/pyclaw; clawpack/riemann; ibackus/sod-shocktube
(all at https://github.com/<owner>/<repo>).
Web pages: aeolus1d on PyPI (https://pypi.org/project/aeolus1d/); R. Doerfler, *Neural Engine Sound Synthesis with
Physics-Informed Inductive Biases and Differentiable Signal Processing*, master's thesis, 2025
(https://zenodo.org/records/17304643); S. McNeill, *Vold-Kalman order tracking code*, 2011
(https://www.mathworks.com/matlabcentral/fileexchange/32639-vold-kalman-order-tracking-code).
K. Grogan and M. Ihme, "StanShock: a gas-dynamic model for shock tube simulations with non-ideal effects and chemical
kinetics", *Shock Waves* 30 (2020), cited from the StanShock README (paper not opened).

---

## Follow-up 2026-11-23 pass 2

Scope: the categories the first pass never searched, and porting notes for the three most valuable projects
(MoSQITo; OpenWAM's anechoic end and incident pulse; StanShock and Clawpack benchmarks). Source was read from shallow
clones of public repositories in the scratchpad (deleted afterwards); nothing was built, installed, run or copied.
The only things run were two small read-only scripts: one summarising StanShock's measured CSV files (numbers below)
and one doing the reference arithmetic shown as **derived**. Web searches used: about 9 for this note (shared budget);
GitHub repository searches were made with the `gh` command line. New rows: `validation/open-source/catalogue.json`
(field `pass` = 2).

### Summary for the fabricator (pass 2)

| # | Change | Tag | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Port ISO 532-1 loudness, DIN 45692 sharpness and Daniel–Weber roughness by the steps in P2.4**, with the test values listed there as the JS test (ISO 532-1 annex signals within 5 %; DIN 45692 sharpness within 5 % or 0.05 acum; roughness within 0.1 asper of the Zwicker–Fastl curve). | new feature | "Design to a target sound" scores in standard units instead of approximate bands | M |
| 2 | **Teach `openwam/make_wam.py` two boundary types, `anechoic` (type 4) and `pulse` (type 5), and add a transmission-loss run** (P2.5). First test: a 2 in (50.8 mm) pipe into a 6 in (152.4 mm) chamber 12 in (304.8 mm) long; the plane-wave TL must peak at 13.2 dB at 281.5 Hz and fall to 0 at 563 Hz (derived). | new check | an independent check of every muffler TL the page draws | M |
| 3 | **Add StanShock case 2 (a measured shock tube with a 7 in to 4.5 in, 178 to 114 mm, area step) beside case 1** as a regression test of the wave solver's friction, heat loss and area change on a 9.73 m (383 in) tube (P2.6). | new check | first measured, non-engine test of the solver's losses | M |
| 4 | **Add three Clawpack-defined stress tests** to `kat.js` (Woodward–Colella blast, Shu–Osher, hot/cold gas interface; P2.6). The interface has an exact answer: from 900 K into 300 K gas the reflected pressure is 0.268 of the incident wave (derived). | new check | catches wall, shock-sound and temperature-step errors | S |
| 5 | **RPM from recordings:** keep the harmonic comb in `sound/rpm_track.py`, add frame-to-frame tracking (a best path over the rpm grid with a limit on rpm change per frame) and sub-bin refinement; use Vold–Kalman only after rpm is known, to pull out order levels (P2.3). | new feature | automatic rpm tags on the owner's clips without octave jumps | S–M |
| 6 | Port CMA-ES from `cmaes` (MIT) or `pycma` (BSD-3) directly in double precision; the one JS port found (`cmaes-js`) uses 32-bit arrays and has no real tests. The one JS Bayesian optimiser found (`bayesian-optimizer`, MIT) fixes its kernel length scale; egobox (pass 1) stays the BO route. | rule change | avoids a weak dependency | – |
| 7 | Do not import: the engine-sim community engine files (no licence; the largest set says its values were partly guessed), `open-engine-data` (CC0 but 4 rows, with visible errors), or any OpenAIR impulse response without reading its own page's licence (each one is chosen by its contributor). | rule change | keeps the repo clean | – |

### P2.1 New categories: what exists

| Category | Project (URL github.com/…) | Licence (as read) | Last commit | What it is | Take |
|---|---|---|---|---|---|
| FEM/BEM acoustics | mscroggs/bempp-acoustic-tutorials | MIT (LICENSE) | 2022-12-15 | Bempp-cl notebooks: sphere scattering, convergence, impedance scattering, a loudspeaker radiating, FEM–BEM coupling with FEniCSx (`tutorials/5_loudspeaker.ipynb`, `6_fenicsx.ipynb`) | template for a tailpipe-radiation oracle (radiation from an open end with a flange or none) |
| FEM acoustics | MicheleCozzolino2000/Thermoviscous-fem-solver | MIT | 2026-03-11 | FEniCSx linearised Navier–Stokes acoustics; validated on Stinson's tube cases and a Helmholtz resonator (README) | oracle for viscous/thermal losses in narrow perforate holes and small resonator necks |
| FEM acoustics | openCFS/cfs (mirror of gitlab.com/openCFS) | MIT (GitHub metadata; licence file not read) | 2026-08-31 | FE coupled-field code; the acoustics paper (Schoder and Roppert, arXiv 2207.04443) lists PML, absorbing boundaries, harmonic and transient aeroacoustic operators; no muffler example mentioned | possible 3-D TL or flow-acoustic oracle; L |
| FEM acoustics | alexxior/fem-muffler | **none** | 2020-06-19 | Elmer `HelmholtzSolver` muffler insertion-loss sweep with Octave post-processing (`data/case.txt`) | shows an Elmer Helmholtz deck exists for a muffler; method only |
| FEM acoustics | stefano-tronci/elmerfem-acoustics | **none** | 2022-02-08 | one Elmer case (`case.sif`) with a meshed reducer | method only |
| 1-D TL scripts | tomas-petelin/Transmission-Loss-reactive-muffler; tomascufaro/quadrupoles; goto-95/Two_dimensional_transfer_matrix… | **none** | 2020-2022 | plane-wave four-pole TL of reactive silencers (Python), a 2-D TMM (MATLAB) | nothing beyond the page's own Munjal matrices |
| 2-stroke chamber | Dryrtan/Pipe (`pipe.py`) | **none** | 2020-08-17 | Blair-proportion chamber calculator, Python 2 | formulas compared in P2.2 |
| 2-stroke chamber | bosongpol/outlaw-2t-pipe-engineering | **none** | 2026-11-12 | first-order wave-timing web app (Thai), reflection at the baffle-cone midpoint | same approach as the tab; nothing to take |
| Header design | CorbenBriseno/Exhaust-Header-Dyno; JPChoom/exhaust-fabricator | none / GPL-3.0-or-later (blender_manifest.toml) | 2026-09 | a header "dyno" web page; a Blender add-on with mandrel and pie-cut routes, collectors, Y/X/H pipes and an equal-length header router with keep-outs (README) | exhaust-fabricator is the nearest open product to the add-in's router: compare features, copy nothing |
| Tube bending | Tetrees/xyz-lra-converter | **none** | 2018-06-21 | XYZ ⇄ LRA (`convertX2L.py`) | method in P2.2 |
| Tube bending | tayfurcnr/LRA | **none** | 2026-04-17 | XYZ → LRA with signed rotation, per-bend CLR, arc length, DXF import (`src/core/engine.py`) | method in P2.2 |
| Order tracking | CyprienHoelzl/PyVKF | GPL-3.0 | 2024-09-01 | second-generation Vold–Kalman filter, multi-order, sparse solve (`VoldKalmanFilter.py`) | method in P2.3; GPL, so reimplement from the papers |
| Order tracking | yuanjiang-lance/IDVKF | AGPL-3.0 | 2026-08-16 | iterative dispersive VKF (research code) | skip |
| RPM from audio | Glargod/rpmmeter | **none** | 2026-04-22 | browser autocorrelation on 2,048 8-bit samples | what not to do (P2.3) |
| Optimisers (JS) | taslater/cmaes-js | MIT | 2022-05-05 | JS port of CyberAgent `cmaes`; `Float32Array` state; the test file is a placeholder | do not depend on it |
| Optimisers (JS) | Afitzy98/bayesian-optimizer | MIT | 2023-04-09 | GP with a Matérn 1.5 kernel of fixed length scale, random candidates for the acquisition | do not depend on it |
| Engine data | jmcph4/open-engine-data | CC0-1.0 | 2019-05-17 | `engines.csv`: 4 engines | not usable: 4 rows; the NA 2JZ-GE and turbo 2JZ-GTE rows give the same 8.5:1 and "Direct Injection" (not checked against a maker's source) |
| Engine data | GearheadLydia/Engine-Sim-Engines | **none** | 2025-01-08 | 623 `.mr` engine files; README says most data came from catalogues and forums "or simply guessed" | do not import; firing-order notes only as hints |
| IR libraries | OpenAIR (openair.hosted.york.ac.uk) | **per IR**: contributors pick any CC licence or all rights reserved (site page); example: Jack Lyons Concert Hall is CC BY 4.0 with a five-name attribution | – | B-format room IRs | read each IR's page before use |
| IR libraries | Graphi07/room-impulse-responses | list, no licence for the list | 2026-08-21 | table of RIR datasets with licences: MeshRIR, Arni, Motus, dEchorate, BUT CC BY 4.0; SRIRACHA CC BY-SA 4.0; MIRACLE and C4DM CC BY-NC-SA; Aachen and SoundCam MIT; MIT IR Survey unspecified | CC BY sets are safe with attribution; NC sets are not for a business |
| OpenWAM examples | sourceforge.net/projects/openwam (Examples) | no licence stated | 2010 | two `.PCS` WAMer projects, 4-stroke HSDI and turbo HSDI (58.4 kB each); forum: the case "does not represent a real engine" | not downloaded; no measured data, so not a validation case |

Open dyno or cam datasets with a usable licence: **none found** (one web search, GitHub searches for "dyno dataset",
"engine dyno data", "camshaft database").

### P2.2 Formulas compared with the tool

*Two-stroke chamber (`Dryrtan/Pipe/pipe.py` against the Two-Stroke tab's Blair option).* Same method: tuned length
= 1000 × a × Eo ÷ (12 × N) mm (the tab writes 83.3 × a × Eo ÷ N; 1000/12 = 83.3), section shares 0.10 / 0.41 / 0.14 /
0.11 / 0.24 of the tuned length, the same K1, K2, K0 per class (Grand Prix 1.05 / 3.25 / 0.6, enduro 1.125 / 2.25 /
0.7, motocross K0 0.65), and the same (41/55)^1.33 = 0.6766 factor (derived) for the second-diffuser diameter. Two
defects in the script, read from the code: (a) the wave speed is `sqrt(401.80 * extmp)` with `extmp` = 400, 500, 580,
650 — Blair's class temperatures, which the tab treats as °C — with no +273, so if they are °C the speed comes out
about 16 % low at 650 (√(650/923) = 0.839, derived); (b) its comments swap two outputs (`d4 = k0 × port D` is labelled
the belly but is the stinger-size constant; `d2 = 0.67658 × d3` is labelled the outlet pipe). The tab has neither
defect (it uses 20.05 × √T in kelvin). Nothing to change in the tool.

*XYZ → LRA (Tetrees, tayfurcnr, against `fusion-addin/router.py` `lra_schedule`).* All three use the textbook steps:
bend angle A = angle between successive legs; straight L = leg length minus the tangent set-back CLR × tan(A/2) at each
end; rotation R = angle between successive bend-plane normals. Tetrees takes R from `acos`, so it loses the sign
(0-180° only, a bender cannot use it as is). tayfurcnr signs R with a triple product and, when two bends overlap,
**silently shrinks the radii** to fit — wrong for a shop that buys fixed-CLR mandrel bends. The add-in already signs R
with `atan2` about the feed direction and takes CLR from the arcs. *Proposed test:* round-trip LRA → XYZ → LRA on a
random 6-bend tube (R in −180…180°, A in 10…120°) and require L within 0.01 mm, R and A within 0.01°; and make overlap
an error, never a radius change.

### P2.3 RPM from audio and order tracking

*What the tool does* (`sound/rpm_track.py`, read): a 0.5 s Hann STFT every 0.1 s, then for each frame the rpm from 500 to
6,500 in 5 rpm steps whose orders 0.5…12 have the highest mean median-normalised log power, the firing order and its
multiples weighted 2. Each frame is chosen on its own (no continuity) and the rpm is quantised to the 5 rpm grid and
to the 2 Hz FFT bins (rounded bin index).

*What was found.*
- Hua and Hao (arXiv 2603.29354, vibration, not audio) fuse YIN, cepstrum and a harmonic comb on a 1 rpm grid and add
  a recursive grid tracker; on one real vibration-table run the tracker alone cut the RMS error from 77.2 to 3.0 rpm,
  and a Viterbi-on-STFT baseline drifted up to ±30 rpm in ambiguous stretches. On synthetic octave-ambiguity data the
  plain comb was as good as the fused method (RMS 12.6 vs 14.3 rpm). So the comb is fine; continuity is what matters.
- Kim (Chalmers MSc 2026) states the firing frequency f0 = rpm × cylinders ÷ 120 for a four-stroke and finds that
  0.25 s windows show several plausible peaks; a learned ranker reached about 2 Hz (about 60 rpm) mean error on 3- to
  10-cylinder engines and ±150 rpm in run-ups.
- Nielsen et al. (ICASSP 2017, "Fast harmonic chirp summation") extend harmonic summation to a pitch that changes
  within the window (an engine run-up is their motivating example) and show a coarse grid plus refinement matches a
  fine grid.
- Vold–Kalman (PyVKF, read): it needs the rpm first. Given the instantaneous frequency f(t), it forms the phasor
  exp(i 2π Σf/fs), and the order's complex envelope x solves (Aᵀ R² A + I) x = conj(phasor) · y, where A is a p-th order
  difference matrix (binomial coefficients with alternating sign, p = 1-3) and r is set from the wanted −3 dB bandwidth
  by Tuma's formula; the system is banded, so a banded Cholesky solve in JS is enough for minutes of audio. It is an
  extraction tool, not an rpm finder.
- `rpmmeter` (browser): autocorrelation over lags 40 … fs/120 samples, i.e. 120-1,200 Hz at 48 kHz, then the result is
  clamped to 120 Hz, so every answer is ≤ 120 Hz; plain autocorrelation of a raw exhaust signal also locks onto
  harmonics. A warning, not a method.

*Proposed change (owner recordings).* (1) Keep the comb score as the per-frame evidence over the whole rpm grid
(store the full score row, not only the best). (2) Pick the path through the frames that maximises total score minus a
penalty on rpm change per frame (dynamic programming / Viterbi), with a hard limit set from the recording type, e.g.
3,000 rpm/s for a free-revving pull (a proposed figure, not sourced). (3) Refine each picked rpm by a parabola through
the three neighbouring grid scores. (4) Then, if order levels are wanted, run a Vold–Kalman extraction on that rpm.
*Validation:* the procedural-engine data set (pass 1, CC BY 4.0, rpm labelled) and the owner's own clips with an OBD or
tach log; pass if 95 % of frames are within 1 % of the logged rpm and there is no octave jump.

### P2.4 Porting note 1: MoSQITo loudness, sharpness and roughness (Apache-2.0; method and constants)

Files read: `mosqito/sq_metrics/loudness/loudness_zwst/{loudness_zwst,_main_loudness,_calc_slopes}.py`,
`loudness_zwtv/{loudness_zwtv,_third_octave_levels,_square_and_smooth,_nonlinear_decay,_temporal_weighting,_lowpass_intp}.py`,
`sharpness/sharpness_din/{sharpness_din_from_loudness,_weighting_fastl}.py`,
`roughness/roughness_dw/{roughness_dw,_roughness_dw_main_calc,_H_weighting,_gzi_weighting,_ear_filter_coeff}.py`,
`sound_level_meter/noct_spectrum/{noct_spectrum,_n_oct_time_filter}.py`, `utils/{load,isoclose,LTQ}.py`, and the
validation scripts under `validations/sq_metrics/`. The numeric tables in these files are the normative tables of ISO
532-1 / DIN 45631 and DIN 45692 and published curves of Zwicker–Fastl and Daniel–Weber. Take them from the standards
(ISO 532-1:2017 annex A contains the reference program) or carry MoSQITo's files with its Apache-2.0 notice; do not
retype them from this note.

**Units and input.** Signal in pascals; fs ≥ 48 kHz (MoSQITo resamples to 48 kHz and warns). The ISO 532-1 annex WAV
files are read with full scale = 2√2 Pa peak (`load(..., wav_calib=2*2**0.5)`), i.e. a full-scale sine is 100 dB SPL.

**Stationary loudness, ISO 532-1 method (Zwicker), `_main_loudness` then `_calc_slopes`.**
1. 28 one-third-octave band levels, 25 Hz to 12.5 kHz, in dB re 20 µPa. Reject if any of the first 11 bands (25-250 Hz)
   is above 120 dB.
2. Bands 1-11: subtract a level-dependent attenuation (table DLL, 8 level ranges with upper limits 45, 55, 65, 71, 80,
   90, 100, 120 dB × 11 bands; the row is picked by the band's own level).
3. Power-sum bands 1-6, 7-9 and 10-11 into the first three critical-band levels.
4. Form 20 core levels: those three plus third-octave bands 12-28. Subtract the outer-ear transfer A0 (20 values; free
   field); for a diffuse field add DDF (20 values).
5. Where the level exceeds the threshold in quiet LTQ (20 values, 30 dB in the first band down to 3 dB), subtract the
   critical-band correction DCB and compute core loudness N = 0.0635 × 10^(0.025 LTQ) × [(1 − s + s × 10^((L − LTQ)/10))^0.25 − 1]
   with s = 0.25; elsewhere and where negative, 0.
6. Append a 21st core value of 0. For the first band multiply by k = 0.4 + 0.32 × N^0.2 when k ≤ 1.
7. Spread into 240 bins of 0.1 Bark (z = 0.1…24): each band holds its value up to its upper edge ZUP (21 edges, 0.9 to
   24 Bark); falling slopes come from table USL (18 loudness ranges RNS × 8 band groups, the last group repeated to 21)
   and the total N is the integral of N′ over z (trapezoids on the slopes).
8. Round N to 3 decimals up to 16 sone and 2 above. Output N (sone) and N′ (sone/Bark, 240 values).
- From a time signal, `loudness_zwst` uses MoSQITo's own one-third-octave filters (3rd-order Butterworth band-pass per
  band, decimating for low bands, rms over the whole signal; `_n_oct_time_filter`), not the standard's filter bank.
  For the port, use the standard's filter bank (below) for both the stationary and time-varying paths so the two agree.

**Time-varying loudness (`loudness_zwtv`).**
1. Filter bank: 28 bands, each three cascaded biquads whose coefficients are a common reference set minus per-band
   offsets, times a per-band gain (`_third_octave_levels`; 48 kHz only).
2. Square, then three passes of a one-pole low-pass with τ = 2/(3 fc) for fc ≤ 1 kHz and 2/3 ms above
   (`_square_and_smooth`); decimate to 2 kHz; level = 10 log10((x + 10⁻¹²)/(4 × 10⁻¹⁰)) dB.
3. Core loudness per 0.5 ms step as in the stationary steps 2-6.
4. Non-linear decay per core band (`_nl_loudness`): a two-time-constant release with t_short 5 ms, t_long 15 ms,
   t_var 75 ms, evaluated on 24 sub-steps per 0.5 ms with linear interpolation of the input.
5. Slopes as stationary step 7.
6. Temporal weighting of N(t): 0.47 × low-pass(τ 3.5 ms) + 0.53 × low-pass(τ 70 ms), each one-pole at 2 kHz × 24
   sub-steps (`_temporal_weighting`, `_lowpass_intp`).
7. Decimate by 4: outputs every 2 ms.

**Sharpness, DIN 45692 (`sharpness_din_from_loudness`).** S = 0.11 × Σ N′(z) g(z) z Δz ÷ N acum, Δz = 0.1 Bark,
g = 1 up to 15.8 Bark and 0.15 e^(0.42 (z − 15.8)) + 0.85 above; S = 0 where N < 0.1 sone (time-varying case). MoSQITo
also offers Aures, von Bismarck and Fastl weightings; the DIN one is the one validated.

**Roughness, Daniel and Weber 1997 (`roughness_dw`).**
1. 200 ms frames (overlap 0.5 by default; the validation uses 0), Blackman window, amplitude spectrum.
2. Ear filter a0(z) in dB (`_ear_filter_coeff`, 0 dB to 10 Bark, peak +7.38 dB at 16.5 Bark, falling to −40 dB at 24 Bark).
3. Keep lines above the roughness threshold in quiet (`LTQ(..., reference="roughness")`).
4. For each kept line, excitation on 47 channels at z = 0.5 … 23.5 Bark: lower slope −27 dB/Bark, upper slope
   min(−24 − 230/f + 0.2 L, 0) dB/Bark, floored at the threshold.
5. Per channel: complex excitation spectrum → inverse FFT → |e(t)|; h0 = mean; band-pass the envelope with one of five
   modulation weightings H (channels 1-4, 5-15, 16-20, 21-41, 42-47 use the curves named H2, H5, H16, H21, H42; their
   peaks sit at 32, 56, 79, 75 and 71 Hz modulation); modulation depth m = rms(band-passed) ÷ h0, capped at 1.
6. Correlation k between channel i and i + 2 envelopes.
7. Specific roughness R′ = g(z) × (m × k_{i−2} × k_i)² (end channels use one k), g(z) from `_gzi_weighting` (0.15 at
   0 Bark, 0.98 at 9-10 Bark, 0.30 above 20 Bark); R = 0.25 × Σ R′ asper.
- As read: `_H_weighting` stops the H16, H21 and H42 curves at 502 Hz modulation although H16's table runs to 645 Hz.
  Above 500 Hz modulation roughness is negligible, so this is harmless, but check it against the paper before
  porting.

**Expected values the port must reproduce** (from MoSQITo's validation scripts; tolerance semantics in `isoclose`:
pass if within the wider of ±rtol × reference and ±atol; its docstring says "min", the code takes the wider band):

| Test | Reference | Tolerance |
|---|---|---|
| ISO 532-1 annex B2 test signal 1 (a given third-octave spectrum), free field | N = 83.296 sone; N′ from the annex CSV | rtol 5 %, atol 0.1 |
| B3 test signal 2: 250 Hz tone, 80 dB | 14.655 sone | same |
| B3 test signal 3: 1 kHz tone, 60 dB | 4.019 sone | same |
| B3 test signal 4: 4 kHz tone, 40 dB | 1.549 sone | same |
| B3 test signal 5: pink noise, 60 dB | 10.498 sone | same |
| B4 test signals 6-13 (tones 30→80 dB at 250 Hz / 1 kHz / 4 kHz, pink noise 0→50 dB, 1 kHz tone pulses 10 / 50 / 500 ms at 70 dB, combined pulses), time-varying | the annex spreadsheet (not opened here) | per ISO 532-1 section 5.1 |
| DIN 45692 chapter 6, narrow-band noises (one critical band wide) at 250 … 10,500 Hz | 0.38 acum at 250 Hz, 1.00 at 1 kHz, 2.82 at 4 kHz, 8.55 at 10.5 kHz (21 values in the script) | ±5 % or ±0.05 acum, the wider |
| DIN 45692 chapter 6, broad-band noises "250" … "8500" | 2.70 … 7.46 acum (20 values in the script) | same |
| Roughness: 1.5 s sine carriers 125, 250, 500, 1k, 2k, 4k, 8k Hz at 60 dB, 100 % AM at 30-160 Hz | Zwicker–Fastl fig. 11.2 curves (interpolated in `references.py`) | ±0.1 asper; and within 30 % of Daniel–Weber fig. 3 |

The pure tones (B3 signals 2-4) and the AM tones can be generated inside the JS test; the B2 spectrum, the B4 signals
and the DIN noises come from the standards (whether MoSQITo's copies may be redistributed was not settled; pass 1
open item).

### P2.5 Porting note 2: OpenWAM anechoic end and incident pulse, for a TL oracle (GPL-3; used as a separate program)

Files read: `Source/Boundaries/TCCExtremoAnecoico.cpp`, `TCCPulso.cpp`, `TEntradaPulso.cpp`, `TCCDescargaExtremoAbierto.cpp`
(composition reading), `Source/TOpenWAM.cpp` (BC switch around lines 1285-1312), `Source/Includes/Globales.h`
(`enum nmTypeBC`), `Includes/Constantes.h` (`ARef`, `PRef`, `G5`), and the shop's `openwam/make_wam.py` BC writer.

**Conventions (verified).** Riemann variables are non-dimensional: λ (right-running) and β (left-running), with A =
a / ARef, ARef = 343.11 m/s, and the entropy level A_A. PRef = 1.0 bar. G5(γ) = (γ − 1)/(2γ). At a pipe's left end the
boundary sets λ (incoming) from the known β; at a right end it sets β from λ.

**Anechoic end (deck type 4, `TCCExtremoAnecoico`).** Reads no data after the type number. Each step it sets the
incoming variable equal to the pipe end's entropy level (β = A_A at a right end), so no perturbation re-enters: the end
is non-reflecting about the state p = PRef, u = 0 at that entropy level. Use it with the downstream pipe at about 1 bar
mean pressure.

**Incident pulse (deck type 5, `TCCPulso` + `TEntradaPulso`).** After the type number the deck gives N, then N rows
"time s, relative pressure bar, entropy level", then the composition fractions read with the same loop as the
reservoir boundary (make_wam writes three for the simple species model: burnt, fuel, air; they must sum to 1, checked).
Time should start at 0 (a warning is printed otherwise) and the table repeats with period = last time. Each step:
p and A_A are interpolated linearly in time; the incoming variable is set to λ = (2 × ((1 + p)/PRef)^G5 − 1) × A_A, and
the outgoing variable is overwritten with A_A. So the pulse end imposes the incident wave and absorbs whatever comes
back: it is a source and an anechoic end at once, which is what the impulse method needs (reflections from the muffler
pass out through the source end).

**Writer change (proposed).** In `make_wam.py`'s BC loop: `anechoic` → write 4, nothing else; `pulse` → write 5, N,
the rows, and the composition row (as `reservoir` does). Keep both out of engine decks.

**TL run (proposed).** Pulse end → lead pipe → muffler → tail pipe → anechoic end, no engine. Lead and tail pipes long
enough that the incident pulse and its first reflection do not overlap at the upstream probe: with a 1 ms pulse and
c ≈ 343 m/s the pulse is about 0.34 m long, so a probe 0.5 m (19.7 in) from the source and 0.5 m before the muffler
separates them (derived; pass 1 suggested 0.5 m leads). Pulse: a smooth (Gaussian or raised-cosine) relative
pressure of about 0.001-0.01 bar so the run stays linear (proposed). TL(f) = 20 log10(|P_inc(f)| ÷ |P_trans(f)|) +
10 log10(S_in ÷ S_out) from a time-windowed upstream probe and the downstream probe near the anechoic end.

**Expected values (derived, plane waves, air at 20 °C, c = 343.2 m/s).**
- Straight pipe, no muffler: TL = 0 at all frequencies (the numerical scheme's own loss shows here; it should stay
  below about 0.1 dB up to the frequency the mesh resolves).
- Simple expansion chamber, 2 in (50.8 mm) pipes, 6 in (152.4 mm) chamber, 12 in (304.8 mm) long, area ratio m = 9:
  TL = 10 log10[1 + ¼ (m − 1/m)² sin²(kL)] = 8.15 dB at 100 Hz, 12.29 at 200 Hz, **13.17 at 281.5 Hz** (kL = π/2),
  11.24 at 400 Hz, **0 at 563 Hz** (kL = π), 13.17 again at 845 Hz. The first cross mode of the chamber cuts on at
  1.8412 c ÷ (π D) = 1,320 Hz; compare only below that. The page's own TL for the same chamber must agree with both.

### P2.6 Porting note 3: StanShock and Clawpack set-ups (LGPL-3 / BSD-3; set-ups and data, not code)

**StanShock measured cases** (`examples/validation/case1-4.py`, `data/validation/case1-3.csv`, `src/stanshock/utils/csv_loader.py`).
- Data files: 60,000 samples each at 1 µs (0-60 ms), columns "Time (s)", "Pressure (atm)"; the loader multiplies by
  101,325 Pa. The scripts shift the measured time by +4.111 ms (12.211 − 8.10 ms) to line up with the simulation.
- **Case 1:** N₂ (`Nitrogen.yaml`), Ms 2.4, T1 292.05 K, p1 2,026.5 Pa, p2 13,340.2 Pa, driver and driven 4.5 in
  (114.3 mm) bore, driver 142 in (3.607 m), driven 9.73 m (383 in), driver T4 = T1, p4 from the shock-tube relation
  × 1.05 "to account for the diaphragm", 1,000 cells, CFL 0.9, reflecting ends, end-wall probe; wall models
  `CompressibleInertSkinFriction` and `CompressibleHeatFlux` with wall temperature T1.
- **Case 2:** as case 1 but Ms 2.518914, T1 291.75 K, p2 14,730.6 Pa, and a **7.0 in (177.8 mm) driver into the 4.5 in
  (114.3 mm) driven tube**, i.e. an area ratio of 2.42 (derived) at the diaphragm. **Case 3:** Ms 2.409616, T1 292.25 K,
  p1 1,999.8 Pa, with a stepped insert in the driver (outer 3.375 to 1.25 in over 102 in; inner rod 0.625 in, 117 in).
  **Case 4:** a N₂/O₂/He/Ar mixture, p1 = 390 torr; its data are an image (`case4.png`), not usable.
- Measured end-wall pressure, summarised by a small script (derived from the CSV; ±0.5 ms means): first rise above 0.1
  atm at 8.21 ms (case 1), 8.08 ms (case 2), 8.20 ms (case 3) in file time; +1 ms after it 0.488 / 0.567 / 0.500 atm;
  +2 ms 0.523 / 0.610 / 0.525; +10 ms 1.265 / 1.701 / 1.160; +20 ms 1.570 / 2.075 / 1.325. Before the rise the files read
  0.0066 / 0.0055 / 0.0212 atm against p1 = 0.0200 atm, so the transducer zero was offset in cases 1 and 2: compare
  pressure **rises**, not absolute levels.
- Reference arithmetic for case 1 (derived, γ = 1.4, no losses): p2/p1 = 6.553 (the script's own p2 gives 6.583);
  reflected-shock pressure p5 = 26.85 p1 = 54.4 kPa = 0.537 atm (measured 0.49-0.52 atm, i.e. 0.50-0.54 after the
  zero offset); incident shock speed 836 m/s (a1 348.4 m/s), so it reaches the end wall 11.64 ms after the diaphragm
  bursts; the scripts place the measured step at 12.211 ms of simulated time, 0.57 ms after that ideal arrival; part of
  this is shock attenuation from friction and heat loss and part the scripts' smoothed diaphragm (split not known).
- *Pass criteria (proposed):* the solver's arrival time within 0.2 ms of the aligned measurement and the p5 step within
  5 % with its wall models on; without them, it should arrive near the ideal 11.64 ms. Case 2 adds the area step.

**Clawpack set-ups** (`pyclaw/examples/euler_1d/woodward_colella_blast.py`, `shocksine.py`; `riemann/src/rp1_acoustics_variable.f90`).
- Woodward–Colella: γ 1.4, x ∈ [0, 1], 800 cells, reflecting walls at both ends, ρ = 1, u = 0, p = 1000 for x < 0.1,
  0.01 for 0.1-0.9, 100 for x ≥ 0.9; end time 0.038. Reference: a fine-grid run of the tool's own solver (the PyClaw
  regression files are coarse numerical results, as pass 1 said).
- Shu–Osher: γ 1.4, x ∈ [−5, 5], 400 cells, extrapolation (outflow) ends; for x < −4: ρ 3.857143, u 2.629369, p
  10.33333; for x ≥ −4: ρ = 1 + 0.2 sin(5x), u = 0, p = 1; end time 1.8. Reference: fine-grid self-run.
- Variable-impedance acoustics: the solver splits a jump at each cell face into a left-going wave of strength
  (−Δp + Z_i Δu)/(Z_{i−1} + Z_i) and a right-going wave of strength (Δp + Z_{i−1} Δu)/(Z_{i−1} + Z_i), speeds −c_{i−1} and +c_i.
  A pulse from medium 1 into medium 2 reflects R = (Z2 − Z1)/(Z2 + Z1) and transmits 1 + R in pressure. For the tool,
  a temperature step at equal pressure and γ: Z = ρc ∝ 1/√T, so from 900 K into 300 K (1,160 °F into 80 °F) Z2/Z1 = √3,
  R = 0.268 and the transmitted pressure 1.268 (derived). Small amplitude (≤ 0.1 % of p) keeps it linear. This is the
  first test of a hot-to-cold gas interface; the existing `kat.js` rows cover Sod, area steps, open and closed ends,
  friction and wall heat.

### P2.7 What could not be verified (pass 2)

- ~~Open FEM muffler tutorials, openCFS, two-stroke designers, LRA/XYZ tools, open dyno and cam datasets, JS CMA-ES and
  BO ports, open Python Vold–Kalman code~~ (searched in pass 2; see P2.1). Gasdyn-type academic 1-D codes: not searched.
- ~~OpenAIR licences~~ (per IR; one page read). ~~Engine-sim community data~~ (one large set read: no licence).
  ~~OpenWAM example decks~~ (found on SourceForge; not downloaded; not real engines).
- Not checked: openCFS's licence file (GitHub metadata says MIT); whether the Bempp tutorials run with current
  Bempp-cl; ~~the DIN 45692 test-signal levels and the ISO 532-1 B4 reference spreadsheet~~ (closed in pass 3: DIN noises
  are 4 sone each, levels measured; B4/B5 Nmax and N5 read); how StanShock's measured traces
  were taken (the paper was still not opened); MoSQITo's redistribution terms for the standards' test files; whether
  the exhaust-fabricator add-on's GPL declaration is backed by a licence file.
- Nothing was run except the two small read-only scripts named at the top; every "validated" statement is the
  project's own.

Sources (pass 2). Repositories read at default-branch HEAD on 2026-11-23 (https://github.com/<owner>/<repo>):
Eomys/MoSQITo, IhmeGroup/StanShock, clawpack/pyclaw, clawpack/riemann (re-read); Dryrtan/Pipe,
bosongpol/outlaw-2t-pipe-engineering, Tetrees/xyz-lra-converter, tayfurcnr/LRA, CyprienHoelzl/PyVKF, taslater/cmaes-js,
CorbenBriseno/Exhaust-Header-Dyno, JPChoom/exhaust-fabricator, tomascufaro/quadrupoles, Glargod/rpmmeter,
Graphi07/room-impulse-responses, mscroggs/bempp-acoustic-tutorials, alexxior/fem-muffler,
tomas-petelin/Transmission-Loss-reactive-muffler, GearheadLydia/Engine-Sim-Engines, stefano-tronci/elmerfem-acoustics,
MicheleCozzolino2000/Thermoviscous-fem-solver, jmcph4/open-engine-data, Afitzy98/bayesian-optimizer; OpenWAM source in
the shop's `ext/OpenWAM` (CMT-UPV clone). Listed from GitHub search metadata only: openCFS/cfs, yuanjiang-lance/IDVKF,
goto-95/Two_dimensional_transfer_matrix_for_Expansion_Chamber_Mufflers.
Web pages: S. Schoder, K. Roppert, *openCFS: open source finite element software for coupled field simulation — part
acoustics*, arXiv 2207.04443 (https://arxiv.org/abs/2207.04443); OpenAIR about page and Jack Lyons Concert Hall page
(https://www.openair.hosted.york.ac.uk/?page_id=2 ; https://www.openair.hosted.york.ac.uk/?p=571); W. Hua, C. Hao, *ARC:
alignment-based RPM estimation with curvature-adaptive tracking*, arXiv 2603.29354 (https://arxiv.org/html/2603.29354v1);
N. Kim, *Physics-informed two-stage learning framework for engine ignition frequency and RPM estimation*, MSc thesis,
Chalmers, 2026 (https://odr.chalmers.se/bitstreams/a754b320-6552-4a09-b6e8-1628febb7634/download); J.K. Nielsen et al.,
*Fast harmonic chirp summation*, ICASSP 2017 (https://vbn.aau.dk/ws/files/317717654/master.pdf); OpenWAM SourceForge
examples folder and forum (https://www.sourceforge.net/projects/openwam/files/OpenWAM%20Beta%20v.1.0/Examples ;
https://openwam.webs.upv.es/docs/?p=327). Repositories read: 24 (plus OpenWAM); web pages opened: 8.

## Follow-up 2026-11-23 pass 3: metric implementation notes

This pass turns the MoSQITo porting note (P2.4) into recipes a build round can code and test: loudness, sharpness,
roughness, fluctuation strength, tonality and order measures, boom and speech-interference indices, BS.1770 for playback
only, the published combined models, and a minimal metric set with a test plan. New data folder:
`validation/sound-metrics/` (`reference_values.json`, `test_signals.json` with 42 tests, `regression_models.json`,
README). Read: MoSQITo (Apache-2.0), SQAT (GPL-3.0 with MIT and BSD-3 files), libebur128 (MIT), each a shallow clone,
read only, nothing built or run except small scripts of my own that read numbers from their data files. Tags as before:
**verified** (read in the source), **derived** (worked out here, arithmetic shown), **secondary**, **conflict**.

### Summary for the fabricator (pass 3)

The tool already describes a sound with its own numbers: which order leads, the burble, the brightness slope, dB(A) at
25 ft, the drone line, and rough "fluctuation" and "roughness" figures (checked: `tgtQuant`, `tgtScore`,
`tgtFluctRough`, `web/index.html` around lines 15271-15560; `TGT_STEP` sets one step at 2-3 dB or semitones). None of
these is a standard hearing measure, and the A/B "level-matched" button matches raw RMS (`tgtRms`, line ~16015). The
changes below, ranked, make the scores mean what published listening tests mean.

| # | Change | Tag | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Loudness in sones (ISO 532-1) from the order lines the model already has**: power-sum the lines into the 28 standard third-octave bands, then run the standard's stationary procedure. No filter bank needed for the model; a filter bank only for recordings and revs. | new feature | Level targets and A/B matching in the unit listening tests use; 5 % accuracy is 0.7 dB, well under the 2 dB experts hear | M |
| 2 | **Match A/B clips by loudness (sones), not RMS**, and show the dB(A) gap. | rule change | RMS over-weights bass you cannot hear; louder wins blind tests | S (after 1) |
| 3 | **Unit tests first**: 42 signals with expected values (tones 4.019 / 14.655 / 1.549 sone, pulses, DIN noises 0.38-8.55 acum, AM tones 1 asper / 1 vacil, TNR/PR cases, LUFS cases). | new check | The port is right before it scores anything | S |
| 4 | **Sharpness (DIN 45692) as a penalty only**, from the same loudness pattern. | new feature | "Raspy" gets a standard number; juries punish sharpness, they do not reward it | S (after 1) |
| 5 | **Fluctuation strength for idle lope, roughness for the 30-300 Hz buzz**: the half-order beat is RPM / 120 Hz, 5.8 Hz at a 700 RPM idle, which is fluctuation-strength territory, not roughness. Port Daniel-Weber roughness (MIT file in SQAT, or MoSQITo) and a fluctuation model; keep both as "show, do not score" until checked on the owner's recordings. | new feature | Lope and rasp described in vacil / asper; measured exhaust roughness spans only 0.12-0.16 asper, smaller than the ±0.1 asper validation band, so roughness cannot rank exhausts reliably | M |
| 6 | **Order measures that juries used**: count orders within 7 dB(A) of the overall level (Honda); flag boom where the level leaves the rpm trend by 6 dB or more (Cerrato); keep the half-order balance and the dB-per-doubling rise the tool already computes. | rule change | Turns "power", "boom" and "linear" into checkable rules | S |
| 7 | **Tone prominence (ECMA-418-1 TNR / PR)** for whine and drone lines, with the standard's criteria (8 dB TNR / 9 dB PR above 1 kHz, more below). | new check | Says when a single line will stand out as a tone | S-M |
| 8 | **Playback warning from ISO 226:2023**: played 20 dB quieter than real, a 63 Hz drone loses 31.7 phon against 20 phon at 1 kHz (about 2.2 times more loudness lost). | new check | Stops bass and drone being judged too weak on quiet playback | S |
| 9 | **LUFS (BS.1770) only as a playback figure**, with the exact K-weighting coefficients and gating; never as the score. | rule change | Consistent playback level; LUFS is not meant for tonal sounds | S |
| 10 | **Published "sporty / powerful / pleasant" equations are direction only** (each fitted on one car set and one metric program); the one pleasantness formula found exists in two conflicting forms. | rule change | Avoids false precision | – |
| 11 | **Cabin metrics need the owner's measurement**: no exterior-to-cabin transfer was found; show cabin numbers only as "estimate" with the cabin-mode table. | needs an owner measurement | Honest cabin figures | – |

### P3.1 Loudness

**ISO 532-1 stationary, recipe** (method per P2.4; this pass adds the input path, tests and tolerances).
1. Input: pressure p(t) in Pa, 48 kHz (resample otherwise). For a model card: each order line m/2 at frequency
   f = (m/2) × RPM / 60 Hz with rms pressure p_m at the scoring position (the tool's lines are 1 m free-field levels; move
   them with −20 lg(r / 1 m) and the tool's +6 dB hard-ground term, as `tgtLA` does).
2. Third-octave band levels, 25 Hz to 12.5 kHz (28 bands): centres f_c = 1000 × 10^(0.1 k), edges f_c × 10^(±0.05)
   (base-10 bands, MoSQITo `_center_freq.py`, ANSI eq. 4; verified). For lines: L_band = 10 lg Σ (p_m / 20 µPa)² over the
   lines inside the band edges (derived; brick-wall bands; a line within about 1 % of an edge should be split 50/50 to
   mimic the real filter's crossover, a suggested rule, not from the standard). For a time signal: the standard's
   filter bank (P2.4, time-varying step 1) and rms over the signal after discarding the first 0.2 s (MathWorks
   `acousticLoudness` does this; secondary).
3. Run P2.4 steps 1-8 (tables DLL, A0, DDF, LTQ, DCB, ZUP, USL from the standard's annex A program or MoSQITo's files with
   the Apache-2.0 notice). Field: free field for the tip and behind-car positions; diffuse for a cabin estimate (the
   B.5 vehicle-interior test signal is scored in diffuse field; verified, reference spreadsheet).
4. Output N (sone), N′(z) (sone/Bark, 240 values), loudness level L_N = 40 + 10 log2 N phon for N ≥ 1 sone,
   40 N^0.35 below (MoSQITo `sone_to_phon.py`, as implemented; verified).

**Expected values** (`reference_values.json` → `loudness_iso532_1`). Stationary: B.2 spectrum 83.296 sone; 250 Hz 80 dB
14.655; 1 kHz 60 dB 4.019; 4 kHz 40 dB 1.549; pink noise 60 dB 10.498 sone; pass within ±5 % or ±0.1 sone, the wider
(verified: MoSQITo validation script; SQAT README restates ISO 532-1 § 6.1). Time-varying (annex B.4, read from the
spreadsheet copy; closes the pass-2 gap): Nmax / N5 = 14.36 / 11.86 (250 Hz 30→80 dB), 15.95 / 13.38 (1 kHz),
23.95 / 20.26 (4 kHz), 29.31 / 24.22 (pink 0→50 dB), 4.30 / 0.74 (1 kHz 70 dB, 10 ms pulse), 5.97 / 4.16 (50 ms),
8.08 / 7.67 (500 ms), 9.98 / 3.24 sone (combined pulses); B.5 vehicle interior at 40 km/h (diffuse) 9.61 / 8.76 sone.
Time-varying pass rule: ±5 % / ±0.1 sone within ±2 ms; ±10 % / ±0.2 sone allowed on at most 1 % of samples (verified).
The 10 ms pulse reaching 0.53 of the 500 ms pulse (derived) is the check that temporal integration works.

**What 5 % means here (derived).** Above 40 phon loudness doubles per 10 dB, so d dB changes N by 2^(d/10): 1 dB →
×1.072, 2 dB → ×1.149, 4 dB → ×1.320. The ISO tolerance (5 %) is about 0.7 dB, under the 2 dB that expert drivers detect
and well under the 4 dB that buys one "force" point (Mazda 2020, pass 2). So a compliant port is good enough to score;
a "simplified" loudness that is within about 10 % (1.4 dB) is still usable for ranking designs against each other.

**Simplified variant acceptable for ranking.** The line-to-band path above *is* the standard's stationary method on a
stationary spectrum; the only simplifications are (a) the model has lines only (no flow noise floor), so N reads low
when the floor matters (for example at the top of a WOT pull where jet noise dominates, RESEARCH_SOUND_ACCURACY P2), and
(b) each operating point is treated as steady. Test L6 checks that the line path and the time path agree within 5 %.
Lines below 25 Hz (half orders of a four-cylinder idle) are outside ISO 532-1; they are felt or heard as fluctuation of
the bands above, which P3.3 covers.

**ISO 532-2 (Moore-Glasberg) differences** (secondary, MathWorks documentation): binaural model (one value for both
ears); 29 third-octave bands to 16 kHz; specific loudness per Cam (ERB scale, 1.8-38.9) instead of per Bark; stationary
only; extra sound fields (eardrum, earphones); described as improving low-frequency loudness. ISO 532-3 (Moore-Glasberg-
Schlittenlacher, time-varying) maps 40 / 60 / 80 / 100 phon to 1.00 / 4.11 / 15.2 / 64.6 sone against ISO 532-1's
1 / 4 / 16 / 64 (Becker, Sottek, Liu, Bender, DAGA 2025; verified secondary table), within 5 % at every listed level.
Sottek et al. (Forum Acusticum 2023) put the RMS deviation from the ISO 226:2023 contours at 5.55 dB for ISO 532-1,
3.04 dB for ISO 532-3 and 1.57 dB for ECMA-418-2 (verified), i.e. ISO 532-1's frequency weighting is the least faithful
of the three at equal loudness. Recommendation: ISO 532-1 for the port (validated open code, test data in hand);
note that bass-heavy sounds may read a little off, and do not mix methods inside one comparison.

**ISO 226:2023 for the playback warning.** Ten table points (α_f, L_U, T_f) from the standard's proof preview, e.g.
63 Hz: 0.482 / −13.1 dB / 37.5 dB; 100 Hz: 0.433 / −8.2 / 26.5; 1 kHz: 0.300 / 0.0 / 2.4 (verified; all ten in the JSON).
Formula (reconstructed, derived): L_f = (10/α_f) lg{(4×10⁻¹⁰)^(0.3−α_f) [10^(0.03 L_N) − 10^0.072] + 10^(α_f (T_f+L_U)/10)} − L_U.
It returns L_f = L_N exactly at 1 kHz and differs by at most 0.2 dB from ISO 226:2003 (computed from MoSQITo's 2003
parameters) at 20 / 50 / 100 / 200 Hz for 40 and 80 phon, consistent with the published "at most 0.6 dB" change; check it
against the standard text before shipping. Valid 20-90 phon (20 Hz-4 kHz). Consequence (derived): a tone that is 80 phon
in the car, played 10 / 20 dB quieter, drops to 64.0 / 48.3 phon at 63 Hz, 65.6 / 51.4 at 100 Hz, 61.2 / 42.7 at 31.5 Hz,
against 70 / 60 at 1 kHz. Rule: when the playback level is known to be more than 10 dB under the real level, say
"played quieter than real: the drone and bass will seem weaker than in the car".

### P3.2 Sharpness

S = k Σ N′(z) g(z) z Δz / N acum, Δz = 0.1 Bark, k = 0.11 (DIN allows 0.105-0.115 for its weighting; secondary, SQAT
comment). Weightings (verified in both MoSQITo and SQAT): DIN/Widmann g = 1 below 15.8 Bark, 0.15 e^(0.42 (z−15.8)) +
0.85 above; von Bismarck g = 1 below 15 Bark, 0.2 e^(0.308 (z−15)) + 0.8 above; Aures g = 0.078 (e^(0.171 z)/z) ×
N / ln(0.05 N + 1), which depends on total loudness and suits sounds of very different loudness (SQAT README). Use DIN for
the tool (designs are compared at matched loudness). S = 0 where N < 0.1 sone. **Test signals** (closes the pass-2 gap):
41 stationary noises of total loudness 4 sone; 21 narrow-band, each one critical band wide (2.5-22.5 Bark), 20 broad-band
with lower edges 2.5-21.5 Bark and upper edge 10 kHz (SQAT README; verified). Expected 0.38 acum (250 Hz), 1.00 (1 kHz),
2.82 (4 kHz), 8.55 (10.5 kHz) narrow-band; 2.70 (250) to 7.46 (8500) broad-band; ±5 % or ±0.05 acum (verified). Read
from MoSQITo's WAV copies here (derived, 1 Pa full scale): the narrow-band edges are Zwicker's critical-band edges
(200-300, 920-1080, 3700-4400, 9500-12000 Hz, the same table as the tool's `TGT_BARK`) and the levels needed for 4 sone
run 58.5-75.1 dB, so the tests can be generated as band-limited noise (S1-S5). Engine context: sharpness only lowered
comfort and did not add sportiness in two juries (pass 2), so score it as a penalty above a target, never a reward.

### P3.3 Roughness and fluctuation strength

**Definitions** (verified, SQAT headers): 1 asper = 1 kHz tone, 60 dB, 100 % AM at 70 Hz; 1 vacil = the same tone
modulated at 4 Hz. The 60 dB is the rms of the whole modulated signal (MoSQITo `am_sine_generator`, SQAT Daniel-Weber
comment); the carrier alone is 1.76 dB lower (derived, 10 lg 1.5).

**Daniel & Weber, open code.** Method as in P2.4 (200 ms Blackman frames, ear filter, 47 channels at 0.5 Bark, Terhardt
slopes, five modulation band-passes, depth × correlation, g(z), R = 0.25 Σ). New this pass: SQAT's implementation is
**MIT-licensed** (file header; derived from D. Hermes' code), uses level conversion 90.97 dB = 20 lg(1/20 µPa) − 20 lg √2,
and rescales the constant to 0.25 / 1.006197 so its reference signal reads exactly 1 asper (verified). Either it or
MoSQITo (Apache-2.0) can be ported. Test: AM tones, 1.5 s, 48 kHz, 60 dB, carriers 125 Hz-8 kHz, modulation 30-160 Hz,
within ±0.1 asper of Zwicker-Fastl fig. 11.2 (MoSQITo validation; verified). Interpolated reference points (derived from
the digitised curves): at 1 kHz 0.431 / 0.846 / 0.991 / 0.754 / 0.344 asper at 30 / 50 / 70 / 100 / 160 Hz; the peak moves
from 34 Hz (125 Hz carrier, 0.35 asper) to 69 Hz (1 kHz, 0.99) and stays near 67 Hz at 2-8 kHz.

**ECMA-418-2 (Sottek hearing model) roughness, outline as implemented** (MoSQITo `roughness_ecma.py`, SQAT
`Roughness_ECMA418_2.m`; verified as code): 48 kHz only; 53 auditory band-pass filters (half-Bark_HMS); blocks of 16,384
samples, hop 4,096; envelopes by Hilbert transform, decimated by 32 (to 1.5 kHz) and analysed in 512-point Hann blocks;
envelope power spectra scaled by specific loudness, noise-reduced, peak-picked; high and low modulation-rate weightings
per band; amplitudes under 0.074376 set to zero; interpolated to 50 Hz; non-linear transform; low-pass; R(t) = 0.5 Σ over
bands; single value R = 90th percentile of R(t); calibration c_R = 0.0180909 (ECMA-418-2:2025 eq. 104) with a 1/1.0011565
adjustment in SQAT. Open implementations with test values: SQAT / refmap-psychoacoustics (GPL-3.0; verified against
Zwicker-Fastl AM curves and against commercial software on a train-station recording; Lotinga, Torjussen, Felix Greco,
Forum Acusticum 2025); MoSQITo's is "under development". The standard itself is a free PDF from Ecma (cited by SQAT;
not opened here). GPL-3 code cannot be pasted into the page; port Daniel-Weber first.

**Fluctuation strength.** Reference curve (Osses, Garcia, Kohlrausch 2016, via SQAT validation; verified secondary):
1 kHz tone, 70 dB, 100 % AM at 1 / 2 / 4 / 8 / 16 / 32 Hz → 0.39 / 0.84 / 1.25 / 1.30 / 0.36 / 0.06 vacil, ±10 % plotted as
the JND. Osses model constants as implemented (SQAT, GPL-3.0, read only): 47 channels at 0.5 Bark, 2 s windows with 90 %
overlap, Terhardt excitation, modulation band-pass, depth m compressed above 0.7, specific value g(z) × m^1.7 × |k|^1.7
(k = cross-correlation of neighbouring channels), g(z) 1 up to 13 Bark falling to 0.5 at 24 Bark, constant 0.498.
MoSQITo has no fluctuation strength yet. The tool's current formula (Zwicker-Fastl eq. 10.1 form, `tgtFluctRough`) is
the simplest acceptable variant for ranking; run tests F1-F3 on it before trusting its absolute vacil.

**Which one for engine lope (derived).** The once-per-cycle pulse of an uneven engine is the half order, RPM / 120 Hz:
5.8 Hz at 700 RPM, 8.3 Hz at 1,000, 30 Hz at 3,600 RPM. Fluctuation strength peaks at 4-8 Hz and is near zero by 32 Hz;
roughness starts around 15-20 Hz and peaks at 70 Hz. So idle lope is a fluctuation-strength quantity, the 30-300 Hz rasp
of a revving engine a roughness quantity, and the tool's existing split (0.5-20 Hz and 15-300 Hz envelope lines in
`tgtFluctRough`) is the right one. Honda's ≤ 30 Hz "pulse" window (pass 2) marks the crossover.

**Tolerance that matters.** Krüger 2004 (pass 2) found real tailpipe sounds within 0.12-0.16 asper; the validation band
is ±0.1 asper. Roughness from any implementation can therefore order exhaust sounds only relative to each other in one
program, and even then a 0.04 asper spread is near the noise. Show it; do not let it drive the search.

### P3.4 Tonality and order prominence

**ECMA-418-1 (3rd ed., 2024; free; verified) TNR and PR.** Critical band Δf_c = 25 + 75 [1 + 1.4 (f/1000)²]^0.69 Hz
(162.2 Hz at 1 kHz, 117.3 Hz at 500 Hz); constant-width band below 500 Hz, geometric-centred above. TNR: L_t from the tone
band minus the interpolated floor, L_n = 10 lg(10^(0.1 L_tot) − 10^(0.1 L_t)) + 10 lg(Δf_c/Δf_tot); prominent if
TNR ≥ 8 + 8.33 lg(1000/f) dB below 1 kHz, ≥ 8 dB from 1 to 11.2 kHz; two tones closer than 21 × 10^(1.2 |lg(f/212)|^1.8) Hz
are summed. PR: middle band = the critical band; lower and upper neighbouring bands from quadratic edge formulas
(constants in the JSON); PR = L_M − 10 lg[(10^(0.1 L_L) + 10^(0.1 L_U))/2], with the lower band normalised to 100 Hz at
or below 171.4 Hz; prominent if PR ≥ 9 + 10 lg(1000/f) dB below 1 kHz, ≥ 9 dB above; the standard's example gives 12.1 dB
at 1,600 Hz. FFT with Hann window, linear rms averaging, resolution under 1 % of the tone frequency (0.25 % for TNR).
MoSQITo implements both (Apache-2.0, "available, not validated"). **Derived test cases** (ideal tone in white noise of
density N0): 1 kHz, 60 dB, N0 = 20 dB/Hz → TNR 17.90 dB, PR 18.07 dB; 500 Hz → 19.31 / 19.35 dB (criteria 10.51 / 12.01);
150 Hz, 70 dB, N0 = 30 → 19.93 / 19.92 dB (criteria 14.86 / 17.24); 2.5 kHz, 55 dB → 9.13 / 9.38 dB (just prominent).

**Order measures used for engine sound** (all sourced in earlier passes; recipes here):
- *Audible orders (Honda)*: an order counts when its level is within 7 dB(A) of the **overall** A-weighted cabin level,
  set experimentally as the threshold of contribution to sound quality (Eich, Cox, Yanagase, Honda R&D TR 29-1, 2017;
  re-opened and verified this pass). Recipe: per frame, L_overall(A) from all lines plus noise; count orders with
  L_o(A) ≥ L_overall(A) − 7. Plot the count against overall level along the WOT run (Honda's own target chart).
- *Order balance / half-order share*: the tool's `bal` and `burble` (orders below firing re firing, floor −30 dB).
  Juries: integer-to-half-order balance at 200-800 Hz drives "sporty / aggressive" (Cerrato 2009); harmonics 3-7 dB under
  the fundamental fuse into one tone (Jung 2015) (pass 2).
- *Linearity*: the rise of level with RPM. The tool computes dB per doubling of RPM (`lvl`). Honda designed for "a linear
  sound increase with RPM" without peaks and valleys (TR 29-1, no number); Mazda's linearity index targets a pedal-to-
  level ratio of 1 (pass 2). Recipe: least-squares line of L against log2 RPM over the run; report the slope and the
  largest residual.
- *Order decay ratio*: |slope| of the line through the target order and its next two multiples × the target order (Lee
  & Lee 2019, pass 2).

### P3.5 Boom, drone and low-frequency weighting; speech interference

- **Boom flag**: level departing more than 6-7 dB from the rpm trend (Cerrato 2009, pass 2). Recipe (derived): fit the
  line of P3.4 leaving the tested point out, flag residuals ≥ 6 dB (test B1: a +7 dB bump on a 6 dB-per-doubling ramp is
  flagged at 7.0 dB; every other point sits within −2.0 to −0.95 dB). Cerrato's pass-by boom index is the A-weighted level
  below 250 Hz (RESEARCH_SOUND_ACCURACY).
- **Weighting choice (derived from IEC 61672 values in `validation/loudness/playback_weighting.csv`)**: dB(A) discounts
  63 Hz by 26.2 dB and dB(C) by 0.8 dB, so the gap dB(C) − dB(A) grows with the share of energy below about 100 Hz (25.4 dB
  for a pure 63 Hz tone, 0 for 1 kHz; derived; no published threshold for "bass-heavy" was found); dB(Z) (unweighted)
  is what the drone line itself should be reported in. A loudness-based alternative: the low-frequency part of the
  loudness pattern, N_LF = ∫ N′(z) dz from 0 to 2 Bark (0-200 Hz by Zwicker's band edges), in sones; it inherits the
  equal-loudness behaviour that a fixed weighting lacks. No published booming index with coefficients was retrievable
  (Lee et al. SAE 2003-01-1497 uses a neural network; Hashimoto 2000 and the 2007 NCEJ boom/rumble index: abstracts
  only).
- **Speech interference.** Vehicle AI: 16 third-octave bands 200-6,300 Hz, each scored 1 below a lower limit, 0 above an
  upper limit 30 dB higher, linear between; AI % = Σ weight × score with weights summing to 100 (200 Hz band weight 1;
  1-3.15 kHz together 57); target ≥ 70 % in cars and SUVs, 60 % good near redline (Siemens Simcenter article;
  secondary). The per-band limits and weights are in figures only and were **not found** in text. The open, validated
  alternative is the ANSI S3.5-1997 Speech Intelligibility Index: SII = Σ I_i A_i with A_i = L_i K_i,
  K_i = (E_i − D_i + 15)/30 clipped to 0-1 (MoSQITo, validated; octave importance 0.0617 / 0.1671 / 0.2373 / 0.2648 /
  0.2142 / 0.0549 at 250 Hz-8 kHz; the standard's worked example gives SII 0.504). Use SII for any cabin "can you talk"
  figure.

### P3.6 BS.1770 K-weighting and gating (playback matching only)

Analogue parameters (libebur128, MIT; verified): shelf f0 1,681.974 Hz, G 3.99984 dB, Q 0.70718; high-pass f0 38.1355 Hz,
Q 0.50033; bilinear transform with K = tan(π f0 / fs). At 48 kHz this gives shelf b = 1.53512485958697,
−2.69169618940638, 1.19839281085285, a = 1, −1.69065929318241, 0.73248077421585 and high-pass b = 1, −2, 1,
a = 1, −1.99004745483398, 0.99007225036621 (derived; the 44.1 kHz set is in the JSON). Gain (derived): −13.3 dB at
20 Hz, −5.6 at 40, −2.7 at 63, −1.1 at 100, +0.70 at 1 kHz, +4.0 dB at 4-10 kHz. Gating: 400 ms blocks with 75 % overlap,
absolute gate −70 LUFS, relative gate −10 LU, L = −0.691 + 10 lg Σ G_i z_i (G = 1 front, 1.41 surround) (verified).
EBU Tech 3341 checks as coded in libebur128 (stereo 1 kHz, ±0.1 LU): −23 dBFS 20 s → −23.0; −33 → −33.0; −36/−23/−36
→ −23.0; with −72 dBFS ends → −23.0; −26/−20/−26 → −23.0. Tech 3342 loudness range: 10 / 5 / 20 / 15 LU (±1). The page
plays mono, so (derived) the same tone in one channel reads 3.01 LU lower (−26.0 LUFS); tests K3-K6 use that.

### P3.7 Published combined models (equations in `regression_models.json`)

- **Powerful** = −0.114 SPL(2-5k rpm) + 0.134 SPL_A(2-5k) − 0.051 SPL(2-3.5k) + 10.688, R² 0.936; **Refined** uses SPL,
  SPL_A, sharpness and fluctuation, R² 0.892, with a sign printed two ways (conflict). 35 cars, 4/6/8 cylinders, interior
  dummy head, 3rd-gear WOT, 42 listeners (Moon et al., Appl. Sci. 2019; verified).
- **Honda preference** per listener cluster: e.g. high-rpm cluster 2 OPV = −5.3 Loudness + 2.1 Power − 0.4 Aliveness − 0.2;
  all but one cluster per rpm range prefer lower loudness; R 0.85-0.89; about 600 listeners in Japan, Germany and the
  USA, 18 cars, interior (Noumura & Yoshida, Honda R&D TR 18-1, 2006; verified). The terms are Honda in-house metrics.
- Hyundai preference (4.601 + 1.101 Powerfulness + 0.447 Comfort) and Mazda's 4 dB = one harmonic = −50 Hz trade: pass 2.
- **Sportiness as a function of roughness, sharpness and tonality at equal loudness** (Kwon, Jo, Kang, Applied Acoustics
  2018): 5 cars, 22 samples; coefficients behind a paywall, **not retrieved**.
- **Psychoacoustic annoyance** (as coded in SQAT): Zwicker/Widmann PA = N5 (1 + √(w_S² + w_FR²)), w_S = (S5 − 1.75) lg(N5 + 10)/4
  above 1.75 acum, w_FR = 2.18 N5^−0.4 (0.4 F5 + 0.6 R5); More 2010 and Di 2016 add a tonality term. Fitted on
  environmental and aircraft sounds, not engines.
- **Sensory pleasantness**: two secondary sources print different constants (Sensors 2022: e^(−(0.023 N/N0)²)
  e^(−1.08 (S/S0)²) e^(−0.7 R/R0) (1.24 − e^(−2.43 T/T0)); Salford page: e^(−0.7 R/R0) e^(−1.08 S/S0) (1.24 − e^(−0.7 T/T0))
  e^(−0.23 N/N0)); reference values not given; book not opened. **Conflict: do not implement.**
- Rule: use these models only for direction ("louder and more harmonics = more powerful; sharper = less refined"),
  never as an absolute score, because each was fitted with one program's metric definitions on one population; the
  tool's sporty and refined targets stay separate (pass 2).

### P3.8 Recommended minimal metric set, operating points and test plan

| Metric | Signal / position | Operating points | Score or show | Step that matters |
|---|---|---|---|---|
| Loudness N (sone, ISO 532-1 stationary, free field) and L_N (phon) | tip 0.5 m (20 in) at 45° (the legal stationary position) and the page's 25 ft (7.6 m) behind-car point | idle; steady cruise (the drone RPM if set); top of the rev (0.9 × redline, as `tgtCtx`) | score (replaces dB(A) when a level target is set) | 2 dB = ×1.15 N; one target step of 3 dB = ×1.23 |
| Rise of level with RPM (dB per doubling) and largest residual | 25 ft | the WOT run (or idle→top) | score (existing) + boom flag at ≥ 6 dB residual | 2 dB |
| Audible-order count (within 7 dB(A) of overall) | 25 ft; cabin estimate when available | along the run | show; score only for a "power" target | 1 order = one force point (Mazda) |
| Half-order balance / burble | 25 ft | idle, cruise | score (existing) | 3 dB (existing step) |
| Sharpness S (DIN, acum) | 25 ft | top | penalty above the target only | not found; suggest 0.1 acum |
| Fluctuation strength (vacil) | 0.5 m tip | idle | show | 10 % (JND, SQAT) |
| Roughness (asper, Daniel-Weber) | 0.5 m tip and 25 ft | cruise, top | show | below the ±0.1 asper validation band: show only |
| TNR / PR of the strongest line under 200 Hz | cabin estimate (diffuse) or 25 ft | drone RPM | flag (prominent or not) | criterion ± 0.5 dB |
| N_LF (0-2 Bark) and dB(C) − dB(A) | cabin estimate, 25 ft | cruise | show beside the existing drone line | 5 dB below 200 Hz (dead band, pass 2) |
| SII | cabin estimate with a speech spectrum | cruise | show | not found |
| LUFS | the playback clip | – | playback only | – |

Positions: the model's lines are 1 m free-field levels; scale with 20 lg(r) and the hard-ground +6 dB the tool already
uses. A cabin estimate needs an exterior-to-interior transfer the tool does not have (no source found); until the owner
measures one (tip and cabin microphones, same pull), label every cabin metric "estimate" and use the cabin-mode table in
`validation/loudness/cabin_mode_default.csv` only to warn where modes sit.

Calibration: model clips are generated in Pa, so keep the factor g that maps the playback buffer back to Pa and compute
every metric on g × buffer. Recordings: a 94 dB (1 Pa) calibrator tone or the meter-offset method of
`docs/RECORDING_PROTOCOL_2026-11-23.md` gives Pa; without it, loudness, sharpness (weakly level-dependent through N′)
and roughness are not absolute: show them as "assumed level" and use only the level-independent ratios.

**Test plan.** `validation/sound-metrics/test_signals.json` lists 42 tests with signal recipes, expected values,
tolerances, source and priority: L1-L7 and LT1-LT3 (loudness), S1-S6 (sharpness), R1-R5 (roughness), F1-F3
(fluctuation), T1-T5 (TNR/PR), K1-K7 (K-weighting, LUFS, LRA), E1-E2 (ISO 226), SII1, B1-B3 (boom flag, audible
orders, lope window). Priority 1 tests use generated signals only, so they run without any third-party audio. R5 and F3
record what the tool's present `tgtFluctRough` gives on the reference signals, as a baseline before replacing it.

### P3.9 Could not find or verify (this pass)

- ISO 226:2023 formula text (reconstructed and cross-checked only; the J-STAGE paper's PDF refused automated access).
- The ISO 532-1 test-file terms of use (the ISO download page was not reachable from here); the pink-noise band limits
  of B.3 signal 5; the step durations of B.4 signals 6-9 and the pulse shape of signals 10-13.
- Vehicle Articulation Index per-band limits and weights (figures only in the two pages found).
- Coefficients of the Kwon-Jo-Kang sportiness model; any booming index with published coefficients; any open
  exterior-to-cabin transfer function.
- Sensory pleasantness constants (two conflicting secondary versions; the Zwicker & Fastl book was not opened).
- A JND for sharpness and for roughness from a primary source; the 10 % fluctuation-strength JND is SQAT's statement.
- ECMA-418-2 text itself (free PDF, not opened; the outline is from two implementations' code). MoSQITo's ECMA roughness
  and TNR/PR are not validated by the project.
- Pass-2 items still open: the redistribution terms of MoSQITo's copies of the standards' test files.

Sources (pass 3). Repositories read at default-branch HEAD on 2026-11-23: Eomys/MoSQITo (validations, tests, sq_metrics
sources), ggrecow/SQAT (psychoacoustic_metrics, validation, README; GPL-3.0 code read only), jiixyj/libebur128
(ebur128.c, test generators). Web: J. Becker, R. Sottek, T.-L. Liu, M. Bender, *Considerations in modeling the
nonlinearity of human hearing for loudness perception*, DAS|DAGA 2025 (https://pub.dega-akustik.de/DAS-DAGA_2025/files/upload/paper/276.pdf);
MathWorks, *acousticLoudness* documentation (https://www.mathworks.com/help/audio/ref/acousticloudness.html); ISO 226:2023
proof preview (https://cdn.standards.iteh.ai/samples/83117/7d18fe0f9ae04beaa6f5567980201e7f/ISO-PRF-226.pdf);
Y. Suzuki, H. Takeshima, K. Kurakata, Acoust. Sci. Tech. 45(1), 2024, abstract page
(https://www.jstage.jst.go.jp/article/ast/45/1/45_e23.66/_article/-char/en); R. Sottek et al., Forum Acusticum 2023
(https://dael.euracoustics.org/confs/fa2023/data/articles/000585.pdf); Ecma International, ECMA-418-1 3rd ed., 2024
(https://ecma-international.org/wp-content/uploads/ECMA-418-1_3rd_edition_december_2024.pdf); S. Eich, J. Cox,
H. Yanagase, *Development of sports car sound for hybrid super sports cars*, Honda R&D TR 29-1, 2017
(https://global.honda/jp/technical-review/PDF/029-1/29-1_74.pdf); K. Noumura, J. Yoshida, *Study of interior sound
preferences at acceleration*, Honda R&D TR 18-1, 2006 (https://global.honda/en/technical-review/PDF/018-1/18-1_142e.pdf);
S. Moon et al., *A study on affective dimensions to engine acceleration sound quality using acoustic parameters*,
Appl. Sci. 9(3) 604, 2019 (https://www.mdpi.com/2076-3417/9/3/604); G. Kwon, H. Jo, Y. J. Kang, Applied Acoustics 136,
2018, abstract (https://www.sciencedirect.com/science/article/abs/pii/S0003682X17307624); S.-Y. Kim et al., Sensors 22,
6898, 2022 (https://pdfs.semanticscholar.org/2d8a/3e66929d5e21699fdd467b60a7507faa2663.pdf); University of Salford,
*More metrics* (https://acoustics.salford.ac.uk/psychoacoustics/sound-quality-making-products-sound-better/an-introduction-to-sound-quality-testing/more-metrics/);
Siemens Simcenter, *Articulation Index* (https://community.sw.siemens.com/articles/en_US/Knowledge/articulation-index);
Prosig, *Interpretation of the Articulation Index*, 2001 (https://blog.prosig.com/2001/04/11/interpretation-of-the-articulation-index/);
abstracts only: S. Lee et al., SAE 2003-01-1497 (https://saemobilus.sae.org/papers/booming-index-development-sound-quality-evaluation-a-passenger-car-2003-01-1497),
T. Hashimoto, Acoust. Sci. Tech. 21(6), 2000 (https://www.jstage.jst.go.jp/article/ast/21/6/21_6_337/_article), NCEJ 55(5)
2007 boom/rumble index (https://ince.publisher.ingentaconnect.com/contentone/ince/ncej/2007/00000055/00000005/art00004).
Opened with nothing usable: F. O. Tandoğan, MSc thesis, ITU 2006; M. Goswami, arXiv 2509.16901; Osses, Felix Greco,
Merino-Martínez, Forum Acusticum 2023 (TU Delft repository). Refused or failed: J-STAGE PDF (robots), mediaTUM
(bot wall), PMC (captcha), KU Leuven FTP (robots unreachable), standards.iso.org (not on the allowlist). Repositories
read: 3; web pages opened: 25 (17 with usable content). Searches used: 13.
