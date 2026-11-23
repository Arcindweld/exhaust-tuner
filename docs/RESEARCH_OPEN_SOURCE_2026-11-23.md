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
  categories were searched: open FEM muffler tutorials, openCFS, two-stroke expansion-chamber designers (one search
  found only books and forum posts), open LRA/XYZ tube-bending tools, open dyno and cam datasets, JS CMA-ES and Bayesian
  optimisation ports, open Python Vold–Kalman code, and Gasdyn-type academic codes. A follow-up message can resume
  them.
- Not retrieved: OpenAIR's IR licences; the Engine Simulator engine catalogue's terms; the MathWorks Vold–Kalman
  licence file; OpenWAM's example decks on its website; the aeolus1d source repository (`git clone` from GitLab not
  tried).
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
