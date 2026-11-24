# Perforated muffler elements in a 1-D time-domain solver: theory, published codes, and a build plan (research, 2026-11-24)

Scope: how to model concentric-tube resonators, plug and cross-flow elements, three-pass mufflers and packed
straight-through cans in the page's wave solver (a 1-D finite-volume time-domain code), so that the published cases the
solver fails today (C04, and C05/C06 which it cannot build) can pass. Not repeated here: the perforate-impedance and
packing data already in docs/RESEARCH_MUFFLERS_2026-11-23.md (passes 1-3, C10, C13, C14) and the round-six test
harness results in docs/SOUND_ROUND6_2026-11-24.md.

Rules kept: every number is from a source opened in this session (named beside it), or is **derived** (computed here,
method shown; the transfer-matrix script is validation/muffler-cases/analysis/perf_tmm.py), or **read from figure** in
the case files. Lengths in mm and inches. No solver, sound or test runs (machine rule); the page's code was only read.
The machine-run part is a one-second Python transfer-matrix script.

New files: this brief; validation/muffler-cases/analysis/perf_tmm.py and its README; validation/muffler-cases/
c04_tmm_target.csv, c05_tmm_target.csv, c06_tmm_target.csv, c07_tmm_packed_models.csv,
perforate_time_domain_models.csv.

---

## Summary for the fabricator: what should change in the tool, ranked

The short version: a perforated tube inside a shell has **two pipes** in it, the core and the space around it, and sound
runs along **both**, leaking between them through the holes. The tool today treats the space around the core as a row
of separate little jars, each tuned to the same note (about 740 Hz for C04), so it makes a huge false notch there. The fix
is to make the space around the core a real pipe in the solver, joined hole-row by hole-row to the core. The published
code that did exactly this (Ford/Ohio State, 1998) matched the measured mufflers to about 1 kHz.

| # | Change | Type | Why (evidence) | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **Annulus as a second solver pipe, coupled to the core cell by cell through an orifice law** (pseudo-code § 5). Same cell size on both lines; annulus ends are walls. | new feature | The present lumped slices all resonate together at 742 Hz (derived) and give 83 dB at 690 Hz in their frequency-domain form, where the coupled-duct theory gives 0.4 dB and the test measured 0.5 dB (C04). Dickey, Selamet and Novak (1998) did this coupling in a 1-D finite-difference engine code and matched both concentric resonators and two multi-pass mufflers. | C04 and every packed straight-through can stop showing a false notch; resonators get their real length modes | M |
| 2 | **Give the hole a linear resistance** (Sullivan-Crocker 0.006 ρc per hole velocity) in the orifice ODE, beside the existing quadratic loss. | rule change | The solver's orifice has inertia and a ρU\|U\|/(2 Cd²) loss only: at small amplitude it is lossless. The case papers all use 0.006 (Selamet 1999 eq. 68; Dickey 1998 takes Sullivan-Crocker's values). | Finite peak heights at low level (C04 peaks 15-29 dB, not hundreds) | S |
| 3 | **Three-pass as three coupled tubes in one shared cavity line, with two end chambers as closed stubs joined at constant-pressure nodes** (§ 5.4). Replace the generic "two reversing chambers" layout for turbo-style mufflers. | new feature | Built in the transfer-matrix script, this layout reproduces the measured three-pass resonances: C05 34.5 dB at 245 Hz (measured 33), C06 45.5 dB at 450 Hz (measured 47 at 458) (derived, § 1.5). | The turbo-style muffler gets its real 240-460 Hz resonance and domes | L |
| 4 | **Use the TMM target curves as the solver's pass criterion**, not single points: `c04_tmm_target.csv`, `c05_…`, `c06_…`. | new check | The TMM curves agree with the measured read-off points within 3.5 dB to 900 Hz (C05) and 5 dB to 1 kHz (C06, 535 Hz the worst), and for C04 within 2.7 dB to 2.4 kHz except the narrow 2,020 Hz peak (TMM peak 1.5 % lower in frequency, 4.6 dB lower) (§ 1.5). | A full curve to compare, frequency by frequency | S |
| 5 | **Cell size 10 mm (0.39 in) or finer on perforated lines**; 5 mm (0.20 in) where an end chamber is shorter than 40 mm. Keep ωh·dt ≤ 0.5 for the hole's local resonance (table § 5.2) or update the hole velocity implicitly. | rule change | Segmenting C04's perforate into 10 mm planes stays within 0.5 dB of the continuous theory up to 2.7 kHz; 20 mm within 2.1 dB; 50 mm misses by 18 dB at 2.7 kHz (derived, § 2.6). High-porosity cores (25 %) have ωh·dt 0.6-0.7 at 10 mm. | Stable, converged perforates | S |
| 6 | **Packed annulus: carry the packing inside the annulus line as a Darcy momentum sink** instead of the present after-the-run filter, once item 1 exists. | new feature | The simplest time-domain packing form (Darcy sink, porosity 0.95) stays within 1.6 dB of the page's own frequency-domain packing model to 1,150 Hz on Kirby's silencer A (derived, § 4). Montenegro et al. (2013) and GASDYN put the packing in the momentum equation in the same way. | The packing works inside the solver, with level and flow | M |
| 7 | **High-level hole law from Dickey 2000** (or keep Cd 0.61-0.65 quadratic): the measured high-level resistance −0.121 + 0.966 ρU equals the quasi-steady law with Cd ≈ 0.65 (derived). | data check | Confirms the page's `PERF_CC` 0.61 within 6 %. Dickey 2000 computed 10 dB or more lost near resonances at 130-160 dB. | Real-level resonators lose their peaks honestly | S |
| 8 | **Grazing-flow resistance as 9.57 ρu_τ** (Dickey 2001) or Rao-Munjal's 0.53 ρU; they agree within 0-22 % over 20-60 m/s (derived, § 3.3). | data check | The two published flow terms give the same number in exhaust conditions. | One flow term, defensible either way | S |

What would diagnose what: C04 long (the coupling and the hole law at 2 %), C04 short (a Helmholtz-type resonance), the
two-pass cross-flow of C06 (coupling with both tube ends sealed: through-flow only via the holes), C06 and C05 three-pass
(the network: tube mouths, end chambers, shared cavity), C07 (packing in the annulus).

---

## 0. What the tool does today (read, not run)

**Mufflers tab (frequency domain) — already right for concentric resonators.** `calcAbsorb` (web/index.html, around
line 9412 of the working copy) solves the Sullivan-Crocker two-duct equations for a perforated core in a packed shell,
p1'' + k0² p1 − α (p1 − p2) = 0 and p2'' + km² p2 + β (p1 − p2) = 0, carries the state [p1, p1', p2, p2'] along the can by a
4 × 4 matrix exponential, and closes the annulus at both ends (p2' = 0). With no packing it is the classic concentric
resonator. Its perforate `perfZ` is [0.006 + 0.53 M + j k0 (t + 0.425 d_h (1 + Zm km) F(σ))]/σ, F the mean of Ingard's and
Fok's interaction functions. The plug muffler `calcPlug` uses Munjal's cross-flow expansion and contraction elements with
Sullivan's cross-flow impedance. Independent check here: the transfer-matrix script with the page's `perfZ` gives C04
long within 0-2.6 dB of the Sullivan-Crocker form at the measured frequencies (`TL_long_pageZ_dB`), so the Mufflers
tab's concentric resonator matches C04 as well as the theory does (derived; the page itself was not run).

**Wave solver (time domain) — the perforate is lumped, with no annulus wave.** `wsndExt`, branch `W.mufKind ===
'packed'` (around line 13704): the core runs straight through as one pipe, and the annulus is cut into
n = round(L / 50 mm) slices; each slice is a side volume (`branchOf` / `branchStep`) of the annulus's open volume, on a
"neck" of area σ π d l_s (the slice's holes) and length t_w + 0.85 d_h, with `cc: PERF_CC` (0.61). `branchStep` moves the
neck gas as a slug: (M / A) dQ/dt = A (p − p_can) − ρ Q\|Q\| / (2 cc² A) (plus a packing Darcy term Rp, now unused for
slices), and the slice volume is a perfectly mixed can with no axial connection to its neighbours. The packing's own
loss is applied afterwards to the run's outflow as a filter (the packed TMM's TL minus the bare TMM's). The turbo-style
muffler (`sndMufLayout`, kind '3pass') is two flow-reversing chambers of half the case length each, as closed stubs off
nodes, joined by plain tubes: generic, not the published layout. The harness tools/sound/snd6/tl_cases.js builds C04
the same way (`perfSlices`).

**Why C04 fails (derived).** Each slice is a Helmholtz resonator with f = (c / 2π) √(σ π d / (A_ann L_e)), the same for
every slice because volume and hole area both scale with slice length: 742 Hz for C04 long (σ 0.02, d 50.8 mm, annulus
area from a 101.5 mm shell, L_e = 0.79 + 0.85 × 2.49 = 2.91 mm). All slices resonate together, with no linear loss, so
the core sees a near short-circuit there. The frequency-domain equivalent of exactly this model (`TL_long_lumped_slices_
today_dB`) gives 83 dB at 690 Hz and 227 dB at 740 Hz; the solver's 31.7 dB at 690 Hz (round six) is the same defect with
the scheme's own damping. In the real can the annulus is a waveguide: its first length mode, near c / 2L = 667 Hz,
gives the measured near-zero TL at 690 Hz (§ 1.3).

---

## 1. The standard theory (frequency domain), written for implementation

### 1.1 Coupled equations (no mean flow, time factor exp(+iωt), k = ω/c)

N perforated tubes j (inner diameter d_j, outer d_oj, perforate specific impedance ζ_j normalised by ρc and referred to
the outer-wall area) inside one cavity of open area S_c = π/4 (D² − Σ d_oj²). With the radial (hole-averaged over the
wall) velocity v_j = (p_j − p_c)/(ρ c ζ_j), continuity and momentum give (Sullivan and Crocker 1978; Sullivan 1979;
written for three ducts by Selamet, Easwaran and Falkowski 1999, eqs. 1-17, opened):

- tube j: p_j'' + k² p_j − (4 i k d_oj / (d_j² ζ_j)) (p_j − p_c) = 0
- cavity: p_c'' + k² p_c + Σ_j (4 i k d_oj / ((D² − Σ d_o²) ζ_j)) (p_j − p_c) = 0
- axial velocity from momentum: ρ c u = i p' / k.

Selamet 1999 add mean flow in each tube (U_j, M_j) to the same system (their eqs. 14-23); the decoupling methods differ
only in how they solve it: Jayaraman and Yam (1981) analytically, which needs equal Mach numbers; Munjal et al. (1987)
by the roots of the characteristic polynomial; Peat (1988) by eigenvalues and eigenvectors, which removes the
instability of the earlier decoupling near TL peaks (as summarised by Selamet 1999, opened). Sullivan's segmentation
(1979) instead lumps the perforation into a number of planes with plain pipes between them (Munjal, Rao and
Sahasrabudhe 1986, opened: "near complete agreement" between segmentation and the distributed method at M 0-0.2). A
matrix exponential of the state [p, p'] (what the page and the script do) needs none of these.

**Segmentation is what a time-domain solver does**: one plane per cell. § 2.6 shows how fine the planes must be.

### 1.2 Boundary conditions (Selamet 1999 § III, Dickey 1998)

- **Cavity end plates and baffles:** rigid, p_c' = 0. Where the tubes run unperforated inside the cavity for a length
  l_a, the cavity continues as a closed duct: ρ c u_c = −i tan(k l_a) p_c at the perforate's end (Selamet eq. 36).
- **Tube mouth into an end chamber:** plain tube to the baffle's far face (remaining unperforated length + baffle t_b)
  plus an end correction δ = 0.425 d (1 − 1.25 d / D_eff) (Ingard, as Selamet eq. 40 and Dickey 1998 eq. 13 / 2000 eq. 27;
  D_eff the chamber diameter, Selamet uses √(D² − d_pass²) when one tube passes through).
- **End chamber (no extensions):** the mouths share one pressure and their volume flows add into a closed duct of the
  chamber's area A_ch and length l_ch: A_ch ρ c u_in = A_ch i tan(k l_ch) p (Selamet eq. 37).
- **Sealed tube end:** u = 0 (plug muffler, cross-flow elements, the two-pass variant of C06).
- **TL** with equal inlet and outlet pipes: 20 log10 \|(T11 + T12 + T21 + T22)/2\| with [p; ρcu]_in = T [p; ρcu]_out
  (Selamet eq. 67 at M 0).

### 1.3 What sets the resonances

- **Concentric resonator (C04):** a "long" resonator has length-controlled resonances (narrow spikes) above a
  volume-controlled (Helmholtz-type) dome; "short" when the volume-controlled resonance comes before the first axial
  mode f = c / 2 l_e (Dickey et al. 2000, opened). For C04 long, the TMM troughs at 700, 1,370, 1,840 and 2,410 Hz and the
  peaks at 370, 1,120, 1,470, 1,990 and 2,720 Hz (derived) are set by the annulus and core lengths coupled through the
  perforate, not by the annulus volume alone. The first trough sits just above c / 2L = 667 Hz (derived).
- **Three-pass (C05, C06):** an expansion chamber of the central section (troughs every c / 2l: 520 Hz for l = 330 mm,
  Selamet 1999) with a superimposed resonance from the end chambers acting as Helmholtz resonators whose necks are the
  tube runs; the perforated sections "show their presence by augmenting the effective neck length" (Dickey 1998,
  opened): needed neck 6.4 cm (2.5 in) for 450 Hz against 4.44 cm (1.75 in) from l_0 + 2δ with transparent perforations.
  Lower porosity lowers that resonance and its peak (Dickey 1998 Fig. 9: 5, 3, 1 %).
- **Two-pass cross-flow:** domes of 15.1 dB repeating every c / 2l_e = 674 Hz for l_e 255 mm, m 11.27 (Dickey 1998,
  stated). m = 11.27 implies a tube bore of 16.51 / √11.27 = 4.92 cm (derived): the tube ID.

### 1.4 Perforate impedance used by the case papers

Sullivan and Crocker: ζ = [6×10⁻³ + i k (t + 0.75 d_h)] / σ (Selamet 1999 eq. 68, opened; Dickey 1998 takes l_eq and R
from Sullivan and Crocker for its low-level runs). Variants are in § 3.

### 1.5 Transfer-matrix targets for the cases (derived; perf_tmm.py)

Geometry: C04 from Dickey 1998 Table 2 and Dickey 2000 Table I (OD 50.8 mm (2.00 in) as the porosity basis, wall
0.79 mm, 3.6 mm (0.14 in) unperforated at each end); C05 from Selamet 1999 Fig. 6 caption; C06 from Dickey 2000 Table I
(central 254.8 mm (10.03 in), 5.5 mm (0.22 in) unperforated each end, end chambers 42.9 and 46.0 mm (1.69, 1.81 in),
baffles 12.7 mm (0.50 in)). The C06 end-chamber lengths derived from the 1998 paper's volumes (831 / 892 cm³ over the
shell area less one tube: 42.9 / 46.0 mm) and the unperforated length derived from Dickey's l_0 + 2δ = 4.44 cm
(5.5 mm) both match Dickey 2000's Table I exactly, which confirms the layout (one tube passing through each end chamber).

| Case, f (Hz) | measured (read from figure) | TMM, Sullivan-Crocker | TMM, page `perfZ` | today's lumped slices (freq.-domain form) |
|---|---|---|---|---|
| C04 long 350 | 8 | 7.7 | 7.7 | 0.8 |
| 690 | 0.5 | 0.4 | 0.4 | 83.2 |
| 1,100 | 11 | 11.9 | 11.7 | 39.7 |
| 1,440 | 14.5 | 15.8 (peak 17.6 at 1,470) | 14.8 | 5.4 |
| 1,700 | 3.5 | 6.2 | 7.0 | 1.3 |
| 2,020 | 25 | 13.9 (peak 20.4 at 1,990) | 12.6 | 0.6 |
| 2,400 | 3 | 1.9 | 2.0 | 0.1 |
| 2,720 | 23.5 | 29.0 | 26.4 | 0.5 |

C04 short (66.7 mm, 2.63 in; shell 76.2 mm): TMM rises to 13.0 dB at 1.8 kHz, peaks 21.0 dB at 2,060 Hz and 33.8 dB at
2,840 Hz (derived) against "broad rise to about 13-16 dB by 1.8 kHz, sharp peaks about 2.1 and 2.9 kHz" (case file).

| C05 three-pass (Selamet 1999), f (Hz) | 100 | 150 | 190 | 245 | 308 | 410 | 610 | 800 | 975 |
|---|---|---|---|---|---|---|---|---|---|
| measured | 12.5 | 18 | 22 | 33 | 4 | 14.3 | 1.5 | 18.5 | 25 |
| TMM | 16.0 | 19.7 | 20.8 | 34.5 | 7.5 | 15.1 | 1.2 | 17.8 | 17.5 |

TMM extrema: peak 34.5 dB at 245 Hz, troughs 7.3 dB at 305 Hz and 1.2 dB at 610 Hz, dome 15.1 dB at 410 Hz, 19.2 dB at
890 Hz. Above 900 Hz the measurement departs (1-D limit, stated by Selamet).

| C06 three-pass (Dickey 1998), f (Hz) | 100 | 200 | 300 | 375 | 458 | 535 | 630 | 820 | 1,000 |
|---|---|---|---|---|---|---|---|---|---|
| measured | 10 | 17 | 18 | 8 | 47 | 6 | 13 | 2 | 16 |
| TMM | 11.2 | 16.0 | 17.0 | 9.2 | 44.9 | 10.8 | 14.9 | 2.1 | 13.4 |

TMM extrema: peak 45.5 dB at 450 Hz, troughs 8.8 dB at 380 Hz, 10.4 at 530 Hz, 1.5 at 835 Hz. Two-pass cross-flow:
15.6 / 15.5 dB at 330 Hz, 0.8 / 2 dB at 675 Hz (trough 0.3 dB at 685 Hz), and above 900 Hz the 1-D theory keeps
domes (18.3 dB at 1,050 Hz) where the test shows 36 dB (multi-dimensional; Dickey says the model "continues to predict
expansion chamber behaviour beyond 900 Hz, as expected").

Self-checks in the script: an almost closed perforate (σ 10⁻⁶) gives 0.004 dB; a light lossless perforate approaches the
plain expansion chamber of the shell (2.31 / 2.36, 5.11 / 5.17, 6.44 / 6.45 dB at 100-300 Hz).

**Limits of these targets.** 1-D only; C05/C06 valid to about 900-1,000 Hz (first diametral mode 1,220 Hz in the
165.1 mm shell); C04 to about 3 kHz (the 101.5 mm shell's cut-on is about 1,980 Hz by 1.841 c / π D (derived), yet
Dickey's 1-D model matched C04 to 3 kHz in the figure); figure read-offs carry ±1.5 dB, ±15 Hz. The narrow C04 peaks
(2,020 and 2,720 Hz) are within 1.5 % in frequency but differ in height, as expected for sharp peaks.

---

## 2. Time-domain implementations in published codes

### 2.1 Dickey, Selamet and Novak (Ohio State / Ford), 1998 and 2000 — the template to copy

- **Duct scheme:** explicit finite-difference solution of the 1-D compressible balance equations (Chapman, Novak and
  Stein), staggered mesh, vector quantities at nodes and scalars at cell midpoints (1998 § 2, opened).
- **Perforate:** each orifice treated as locally incompressible and independent; momentum over a control volume gives
  ρ l_eq dU_p/dt = p_i − p_o − R U_p (1998 eq. 11), l_eq = M_eq / A_p an equivalent length. Discretised explicitly:
  ρⁿ l_eq (U_pⁿ⁺¹ − U_pⁿ)/Δt = p_iⁿ − p_oⁿ − R U_pⁿ (eq. 12). **For each cell with perforations, the orifice area and
  perforate flow are spread evenly over the cell's wall**: one orifice velocity per cell pair, not per hole. Mass and
  internal-energy fluxes through the holes by upwind differencing (donor cell). Low-level runs: l_eq and R constant from
  Sullivan and Crocker.
- **End chambers:** lumped volumes (2000 § IV.A), with the Ingard end correction at the tube-to-chamber expansion.
- **Validation:** short and long concentric resonators "in close agreement" with experiment (to 3 kHz in the figures);
  three-pass satisfactory to about 1,000 Hz; two-pass cross-flow to about 900 Hz. No dB error is printed for the 1998
  cases.
- **Nonlinear (2000):** the same model with l_eq and R held constant over a half cycle and reset from the previous half
  cycle's peak velocity (fits in § 3.2). Against Sullivan's high-amplitude data for resonator 1 (66.7 mm, σ 0.037): mean
  discrepancy 1.1 dB over 12 points, all under 2 dB except 2.3 dB at 1,700 Hz. Up to 160 dB incident the model gives
  "reductions in transmission loss of 10 dB or more near resonance".
- **Cell size and time step: not printed** in either paper.

### 2.2 Cummings (Hull), 1988; Chang and Cummings, 1988

Linearised 1-D wave equations in pipe and annulus by finite differences (Cummings and Chang), the orifice ODE (inertance
with effective length l′, resistance r) by 4th-order Runge-Kutta alongside; r from steady-flow orifice data at high
velocity and low-amplitude data below; annulus ends rigid (IOA proceedings, opened through a fetch summary; equations
OCR-garbled). Test: 26.6 mm (1.05 in) duct, 254 mm (10.0 in) chamber, 120 holes of 3.15 mm (0.124 in), 3.97 % open; peak
about 167-168 dB at 112-178 Hz: TL within "just over 2 dB" at M 0.193, within 2 dB at M 0.018, within 3 dB for harmonics
9-10 with extended pipes. Better than the frequency-domain model at high pressure and low flow. Grid and step: not
stated. Chang and Cummings (J. Sound Vib. 122, 1988): **not opened**.

### 2.3 Politecnico di Milano (Onorati, Montenegro): GASDYN 1-D and the quasi-3D cells

- **GASDYN 1-D** (Krisnayudi 2019 master's thesis, supervisor Onorati, opened): perforated pipe and cavity as two 1-D
  ducts; each ring of n holes as n very short ducts of the hole diameter and a length of wall plus corrective length
  ("hole length correction" 0.8), a flow coefficient of about 0.61 for the effective area and a friction coefficient in
  the hole ducts for the dissipation; the junctions solved by a constant-pressure model (small amplitude, no mean flow)
  or a pressure-loss model (large amplitude, mean flow). Scheme: two-step Lax-Wendroff with method-of-characteristics
  boundaries; mesh 5 mm (0.20 in); white-noise excitation and FFT. Validation in the thesis: trends right, "slightly
  shifted to the left"; no dB numbers. (Student work: treat as a description of the code's options, not as validation.)
- **N-junction model** (Faezian, Modarres Razavi and Onorati, Scientia Iranica, fetch summary; PDF download refused):
  one hole-duct per perforation group, scaled by n_holes in continuity and energy; Lax-Wendroff / MacCormack with
  FCT/TVD limiting; "follow the experimental results closely, especially at resonance" (digits missing in the copy).
- **Quasi-3D cells** (Montenegro, Della Torre, Onorati and Fairbrother, Adv. Acoust. Vib. 2013, opened via core.ac.uk):
  a 3-D network of 0-D cells, mass and energy at the cells, momentum at the connectors (a staggered grid); a perforated
  connector solves the momentum of one hole over a corrected length L_corr = L_h + α d_h (α 0.85 for one hole, 0.8 used
  for perforates after Torregrosa et al.) and multiplies by the number of holes; explicit staggered leapfrog plus an
  added diffusion term in the momentum equation for stability. Perforate example: pipe 50 mm, 1.6 mm wall, 4.6 %, 3.2 mm
  holes, chamber 305 × 114 mm; 7 × 7 × 20 cells, about 0.5 min. Agreement described as good, frequencies of resonance and
  transparency located; **no dB error given**.

### 2.4 CMT Valencia (Torregrosa, Broatch, Payri) and OpenWAM

- Desantes, Torregrosa, Broatch and Moya (Acoustique & Techniques 31, opened through a fetch summary): the muffler as a
  network of 0-D and 1-D elements in the time-domain code; perforations as ducts with a friction coefficient tuned to the
  nonlinear hole flow; "the model underestimates the dissipation at the attenuation spikes", most at high perforated
  area ratio. Engine tests on a 2 L SI engine at 1,250 and 4,250 rpm: "mostly satisfactory" at low frequency and the
  first engine orders. No dB numbers.
- Torregrosa, Broatch, Gil and Moreno (J. Sound Vib. 331, 2012, author's copy opened): linear staggered finite volume
  for acoustic networks; for an expansion chamber up to kL 9.68, 10 / 14 / 24 divisions give 5 / 1 / 0.1 % overall
  error, i.e. about 6.5 / 9 / 16 cells per wavelength at the top frequency (derived: n · 2π / kL); about 10 cells per
  wavelength gave < 0.7 %.
- Torregrosa, Broatch, Arnau and Hernández (J. Comput. Appl. Math. 291, 2016, author's copy opened): FCT on the momentum
  equation of a staggered quasi-3D model (stability of shocks); no perforate case.
- **OpenWAM public source** (the patched copy in ext/OpenWAM, read): `Source/Concentric Pipe/TConcentrico*.h` couple
  concentric pipes for wall heat transfer only (`CalculaTemperaturaPared`, `CalculaResistenciasdePared`); 0-D volumes
  `TDeposito`, plenum-to-plenum `TCCUnionEntreDepositos`; **no acoustic perforate element** was found. CMT's perforate
  models are in their papers, not in the open code.
- Torregrosa, Broatch and González-Contreras (SAE 960300, abstract): a linear 2-D FE model gives "qualitative guidance"
  for concentric perforated mufflers under high-amplitude impulse excitation, "but with important quantitative
  differences" — evidence that level matters (the nonlinear hole law, § 3.2).

### 2.5 GT-Power and others

Morel, Silvestri, Goerg and Jebasinski (SAE 1999-01-1665, abstract only): a 1-D fluid-dynamics solution with mufflers
built from a library of basic elements; "good results" on two engines; **the perforate discretisation is not described
in anything open**. Morel, Morel and Blaser (SAE 910072, abstract): both a nonlinear 1-D model and a linear acoustic
model "performed well" on concentric-tube resonators with speaker excitation; no numbers. Chiavola: nothing on
perforates found in two searches.

### 2.6 How fine must the cells be? (derived: segmentation convergence on C04 long)

A time-domain pair of lines coupled cell by cell is Sullivan's segmentation with one plane per cell. The script lumps
C04 long's perforate into planes at a given spacing (Sullivan segmentation, plain core and annulus ducts between) and
compares with the continuous solution at the measured frequencies:

| f (Hz) | 350 | 690 | 1,100 | 1,440 | 1,700 | 2,020 | 2,400 | 2,720 |
|---|---|---|---|---|---|---|---|---|
| 50 mm (1.97 in) planes | 7.8 | 0.5 | 14.0 | 12.3 | 3.5 | 21.6 | 1.0 | 11.0 |
| 25 mm (0.98 in) | 7.7 | 0.5 | 12.4 | 16.7 | 5.2 | 17.1 | 1.6 | 31.8 |
| 20 mm (0.79 in) | 7.7 | 0.5 | 12.2 | 16.7 | 5.4 | 16.0 | 1.7 | 30.9 |
| 10 mm (0.39 in) | 7.7 | 0.5 | 11.9 | 16.1 | 6.0 | 14.4 | 1.9 | 29.5 |
| 5 mm (0.20 in) | 7.7 | 0.4 | 11.9 | 15.8 | 6.1 | 14.0 | 1.9 | 29.1 |
| continuous | 7.7 | 0.4 | 11.9 | 15.8 | 6.2 | 13.9 | 1.9 | 29.0 |

So: **even the present 50 mm slicing gets 690 Hz right once the annulus is a pipe** — the failure is the missing axial
wave, not the slice size. 10 mm planes are within 0.5 dB to 2.7 kHz; 20 mm within 2.1 dB. The solver's own dispersion
adds to this (round six: C01 within 0.15 dB of 1-D theory at 10 mm, to 1.43 kHz).

---

## 3. The perforate impedance as a time-domain orifice element

### 3.1 General form (per hole velocity U; Dickey 2000 eqs. 5-7)

ρ l_eq dU/dt = Δp − R_lin U − (ρ / (2 C_d²)) U\|U\|,   l_eq = t + δ_e

Dickey 2000 writes the loss as C_τ U + C_M ρ U\|U\| with C_M = 1/(2 C_D²) for steady flow and lumps both into R. The page's
`branchStep` already has the inertia (slug of the neck gas) and the quadratic term (cc = `PERF_CC` 0.61) but **no linear
term**.

### 3.2 Coefficients, checked against the originals opened

| Item | Value | Source (opened) | Tag | Page today |
|---|---|---|---|---|
| Linear resistance, still air | 0.006 ρc (i.e. ζ_R = 0.006/σ) | Sullivan-Crocker via Selamet 1999 eq. 68 | verified | `perfZ` 0.006 (TMM); solver none |
| Linear resistance, viscous theory | R = ρ √(νω) √8 (1 + t/d) | Dickey 2000 eq. 20 | verified | none |
| Linear resistance used in the time-domain model | R = 4.0 ρ √(ν ω_mid) | Dickey 2000 eq. 22 | verified | none |
| ...as ρc multiples (ν 1.5×10⁻⁵ m²/s, t/d 0.33) | 0.0016 / 0.0025 / 0.0036 at 200 / 500 / 1,000 Hz, below 0.006 | derived | derived | — |
| End correction, linear | Δl_eq / 0.85 d = 0.97 (≈ 0.82 d) | Dickey 2000 eq. 21 | verified | 0.85 d F(σ) (solver 0.85 d) |
| End correction, Sullivan-Crocker | 0.75 d | Selamet 1999 eq. 68 | verified | — |
| End correction, quasi-3D | α d, α 0.85 single hole, 0.8 perforates | Montenegro 2013 eq. 19 | verified | — |
| End correction vs level | 0.97 (η ≤ 1.15); 1.23 e^(−0.18 η) (1.15-5.37); 0.46 (η ≥ 5.37), × 0.85 d; η = (U₁ / ωd)(d / δ_BL)^0.4 | Dickey 2000 eqs. 23-24 | verified | none |
| δ_BL | √(ν/ω): the paper's example d/δ_BL ≈ 16 for d 2.5 mm, 100 Hz | derived from Dickey 2000 | derived | — |
| Resistance, transition | R / (ρ √(νω)) = 4.17 + 0.0421 (U₁ / √(νω))^1.72 (within 10 % of nearly all points) | Dickey 2000 eq. 25 | verified | — |
| Resistance, high level | R = −0.121 + 0.966 ρ U₁ (SI; within 5 % of Sullivan's 1,000-1,300 Hz data) | Dickey 2000 eq. 26 | verified | — |
| Same, as quasi-steady C_d | the fundamental of ρU\|U\|/(2C_d²) is (8/3π) ρU₁/(2C_d²): C_d 0.66; with Cummings' 2.464: C_c 0.65 | derived | derived | cc 0.61 (6 % lower) |
| Contraction coefficient | 0.61-0.65 sharp holes | Cummings (IOA) | verified (summary) | 0.61 |
| Flow coefficient in GASDYN hole ducts | about 0.61 | Krisnayudi 2019 | verified (thesis) | — |
| Grazing flow, Rao-Munjal | ρc 7.337×10⁻³ (1 + 72.23 M) = ρ (0.0073 c + 0.530 U) | restated (pass 2/3) | restated | `perfZ` 0.53 M / σ |
| Grazing flow, Dickey 2001 | R ≈ ρ (9.57 u_τ − 0.32 ω d), u_τ/(ωd) ≥ 0.05 | J46 eq. 21 (earlier pass) | verified | none in solver |

Transition between regimes in the 2000 model: R from eq. 25 below U₁/√(νω) = 35, else the minimum of eqs. 25 and 26
(stated; eq. 25 and 26 meet there). Valid range of the 2000 fits: 2.49 mm (0.098 in) holes, 0.81 mm (0.032 in) wall,
100-800 Hz, 110-135 dB across the plate (data); the model was run to 160 dB.

### 3.3 Cross-checks (derived)

- **Grazing flow:** with Blasius λ = 0.316 Re^−0.25 on a 50 mm (2 in) pipe and u_τ = U √(λ/8): at 20 / 40 / 60 m/s
  (66 / 131 / 197 ft/s), Dickey's 9.57 u_τ is 9.5 / 17.4 / 24.8 m/s in room air and 11.5 / 21.0 / 30.0 m/s at 700 K,
  against Rao-Munjal's 0.53 U = 10.6 / 21.2 / 31.8 m/s. The two flow terms agree within 0-22 %, closest in hot gas.
  Dickey's fit was measured only to u_τ 1.6 m/s; Rao-Munjal to M 0.2.
- **Linear resistance:** Dickey's measured still-air resistance (0.0016-0.0036 ρc over 200-1,000 Hz) is below
  Sullivan-Crocker's 0.006 and below I. Lee's measured 0.0044-0.0084 (C10). Use 0.006 for the case tests (all three
  case papers used it) and treat 0.002-0.008 as the band.

### 3.4 Validity ranges against the tool's cores

| Core | σ | d_h | Fits that cover it |
|---|---|---|---|
| Louvred glasspack | 2-4 % | 2.25-2.97 mm effective | Sullivan-Crocker / Dickey (2-4.8 %, 2.34-2.49 mm); louvre treated as round hole (no louvre time-domain law found) |
| OSU multi-pass | 4.5-4.8 % | 2.34-2.49 mm | all of § 3.2 |
| Punched 8-10 % | 8-10 % | 3 mm | Rao-Munjal range (3-10 %); Lee-Selamet fibre data (C10) |
| Punched 25 % | 25-26 % | 2.5-5 mm | Kirby 2001 (fibre-backed, with flow); Lee: 25.2 % plates gave negative resistance with flow (whistle) |

Level: linear below about 120-130 dB at the holes (Dickey 1998, 2000); in-pipe levels at a muffler inlet 154-161 dB
(Dickey 1998): the nonlinear law matters on a running engine.

---

## 4. Absorptive (packed) annulus in the time domain

- **Published practice:** Montenegro et al. 2013 treat the packing as a cell property and add its effect as a source
  term in the connector momentum equation, from a flow-resistivity correlation with a viscous term and a
  velocity-dependent term (fibre radius, packing density ratio); tested at 8,000 N s/m⁴, and at 300,000 N s/m⁴ the
  interface behaved like a rigid wall. GASDYN's 1-D packed duct uses R = (μ / r_m²) a η^b + c [(μ / r_m²) a η^b]^d \|u\|
  (as printed in the thesis; glass wool a 3.2, b 1.42, c 0.75, d 0.57; rock wool 4.4, 1.59, 0.75, 0.57), and the thesis
  also set a duct friction coefficient 0.1 and a closed-end reflection coefficient 0.9 by hand, with a "consistent
  deviation" from the measurement. Montenegro and Onorati (SAE 2009-01-0305, abstract) used the 1-D correlations inside
  a multi-D solver and report agreement on an extended-outlet chamber with packing and a perforated pipe in steel wool
  (no numbers). **No time-domain equivalent-fluid model (effective density and compressibility with relaxation) was found
  in an opened source**; the porous-media transients paper opened (Kergomard, Lafarge and Gilbert) works in the frequency
  domain and Green's functions and gives no time-domain Zwikker-Kosten form.
- **The simplest time-domain form (derived):** in the annulus line, with u the superficial velocity, porosity φ and
  tortuosity α: (ρ₀ α / φ) ∂u/∂t + R u = −∂p/∂x and (φ / (ρ₀ c²)) ∂p/∂t = −∂u/∂x. In the frequency domain this is
  km² = α (1 − iX) and km Zm = (α/φ)(1 − iX), X = φR / (ωρ₀α), which plugs straight into the coupled equations of § 1.1
  (the page's β uses km Zm the same way). In a finite-volume line: the cell's storage scaled by φ and a momentum sink
  R u per unit volume, taken implicitly (the page already does this for `Rp`).
- **How good is it?** Kirby 2001 silencer A (C07: 74 mm (2.91 in) airway, 152.4 mm (6.00 in) shell, 315 mm (12.4 in),
  E-glass 30,716 Pa s/m², 26.3 % perforate, M 0), derived (`c07_tmm_packed_models.csv`):

| f (Hz) | 250 | 500 | 750 | 1,000 | 1,150 | 1,500 | 2,000 |
|---|---|---|---|---|---|---|---|
| measured | 6 | 16 | 25 | 31 | 37 | 37 | 32 |
| page's packing model (Delany-Bazley type) | 4.5 | 11.7 | 19.3 | 26.9 | 31.4 | 41.6 | 56.0 |
| Darcy form (α 1, φ 0.95) | 3.4 | 10.5 | 18.1 | 25.7 | 29.8 | 38.3 | 48.0 |

  The Darcy form is within 1.6 dB of the frequency-domain packing model to 1,150 Hz and 3.3 dB at 1,500 Hz. Both are
  1.5-6 dB under the measurement at 250-1,150 Hz, and both overshoot above 1.5 kHz where Kirby's 1-D model is not
  reliable; so the time-domain simplification costs less than the packing model's own error. Isothermal compressibility
  in the fibre at low frequency is neglected (not quantified).

---

## 5. Build plan for this tool

### 5.1 The smallest change that makes C04 pass

A second solver pipe for the annulus, the same cell size, coupled to the core cell by cell. In the harness first
(tools/sound/snd6/tl.js / tl_cases.js), then in `wsndExt` 'packed'.

Data: for a perforated stretch [x0, x1] of core pipe Pc, an annulus pipe Pa built with `makePipe` (area A_ann =
π/4 (D² − d_o²), same dx, walls at both ends: `wallEnd(-1)`, `wallEnd(+1)`), and one coupling record per overlapping
cell pair:

    perf = { pairs: [{ic, ia, Ah, U: 0}],      // Ah = sigma * pi * d_o * dx_overlap (hole area in that cell pair)
             leq: t + 0.75*dh,                 // Sullivan-Crocker; 0.85*dh*F(sigma) or Dickey 0.82*dh as options
             Rlin: 0.006,                      // x rho*c (Dickey 2000: 4.0*sqrt(nu*w_mid)/c)
             Cd: PERF_CC,                      // 0.61 (Dickey 2000's high-level fit corresponds to 0.65)
             graz: 0 }                         // optional: + 0.53*|u_core| (Rao-Munjal) or 9.57*u_tau (Dickey 2001)

One step, after the junctions and before `stepPipe` (where `branchStep` runs now):

    function perfStep(perf, Pc, Pa, dt){
      for (const q of perf.pairs){
        const i = q.ic, j = q.ia;
        const pc = Pc.p[i], pa = Pa.p[j], up = q.U >= 0 ? 'c' : 'a';        // U > 0: core -> annulus
        const rho = up === 'c' ? Pc.r[i] : Pa.r[j], c = sqrt(gamma * (up==='c'?pc:pa) / rho);
        const R = rho * (perf.Rlin * c + perf.graz * abs(Pc.u[i]));         // linear part, per hole velocity
        // semi-implicit: inertia explicit in dp, losses implicit (stable for any loss)
        q.U = (q.U + dt * (pc - pa) / (rho * perf.leq)) /
              (1 + dt * (R + rho * abs(q.U) / (2 * perf.Cd * perf.Cd)) / (rho * perf.leq));
        const dm = rho * q.U * q.Ah * dt;                                   // kg moved this step
        const h0 = up === 'c' ? H0(Pc, i) : H0(Pa, j);                      // donor stagnation enthalpy
        const xf = up === 'c' ? Pc.x[i] : Pa.x[j];                          // donor fresh fraction
        Pc.q1[i] -= dm / Pc.dx;  Pa.q1[j] += dm / Pa.dx;                    // mass
        Pc.q3[i] -= dm * h0 / Pc.dx;  Pa.q3[j] += dm * h0 / Pa.dx;          // energy
        Pc.q4[i] -= dm * xf / Pc.dx;  Pa.q4[j] += dm * xf / Pa.dx;          // fresh charge
        // axial momentum: the donor loses its own axial momentum with the mass; the receiver gains none (radial jet)
        if (dm > 0) Pc.q2[i] -= dm * Pc.u[i] / Pc.dx; else Pa.q2[j] -= (-dm) * Pa.u[j] / Pa.dx;
      }
    }

(H0: h + u²/2 of the cell, with the gas tables when `G` is set; signs reversed when dm < 0.) This is Dickey 1998's
eq. 12 with the losses made implicit and the fluxes upwinded as Dickey did. The momentum rule matches the linear theory
of § 1.1 (no momentum source in the duct equations: a radial outflow removes axial momentum in proportion, so the
velocity is unchanged). The present `branchStep` already does the donor-momentum rule for its outflow.

Not needed for C04 (and left out to keep it small): the two-parcel tracked neck of `branchStep` (hot/cold gas in the
neck), the wall heat loss of the neck. Both can be added later from `branchStep`.

### 5.2 Cell size and time step

- dx: 10 mm (0.39 in) on both lines (segmentation within 0.5 dB to 2.7 kHz, § 2.6); 5 mm where any piece (end chamber,
  unperforated stub) is shorter than 4 cells at 10 mm (round six's stub rule). Align the annulus cell faces with the
  core's over the perforate (build both lines from the same x0 and dx; let unperforated core cells simply have no pair).
- dt: the solver's CFL step (tl.js uses 0.8 dx / c). The hole adds a local oscillation between the core cell and the
  annulus cell, ω_h = c √((σ π d_o / l_eq)(1/S_core + 1/S_ann)) (derived). Explicit inertia is stable while ω_h dt < 2;
  keep ω_h dt ≤ 0.5 for accuracy, or take the pressure response implicitly (Δp = ρc² ΔV/V in both cells) if not:

| Core | f_h = ω_h / 2π | ω_h dt at 5 / 10 / 20 mm cells |
|---|---|---|
| C04 long, 2 % | 1,572 Hz | 0.12 / 0.23 / 0.46 |
| C05 tube, 4.5 % (shared cavity) | 2,192 Hz | 0.16 / 0.32 / 0.64 |
| louvred glasspack 3 %, 2.5 in core in 4 in shell | 1,733 Hz | 0.13 / 0.25 / 0.51 |
| Lee-Selamet 25.7 %, 2.49 mm | 5,072 Hz | 0.37 / 0.74 / 1.49 |
| Kirby 26.3 %, 3.5 mm | 3,971 Hz | 0.29 / 0.58 / 1.16 |

  (derived, room air, c 343 m/s, l_eq = t + 0.75 d_h.) Hot gas raises c and ω_h but dt falls with c in the same ratio:
  ω_h dt does not change with temperature (derived).

### 5.3 End plates and tube ends

- Annulus / cavity ends: `wallEnd` (rigid). Unperforated core cells inside the shell simply have no pair.
- Tube mouth into an end chamber: lengthen the tube by δ = 0.425 d (1 − 1.25 d / D_eff) and join the mouths and the
  chamber at a `junctionN` node (one pressure, flows summed); the chamber is a closed stub of the shell area less the
  tubes passing through (round six's stub machinery). A lumped `branchOf` volume is **not** suitable there (round six:
  a lumped branch on one cell passes half the wave).
- Sealed tube ends (plug, cross-flow): `wallEnd` on that tube.

### 5.4 Three-pass (C05, C06) and two-pass

Lines: tubes T1 (inlet), T2 (pass), T3 (outlet) over the central section, cavity line C (area π/4 (D² − 3 d_o²)), end
chambers E_L, E_R (stubs, area π/4 (D² − d_o²), closed at the end plate). T1 runs through E_L as plain pipe from the
inlet; T3 runs through E_R to the outlet. Nodes: J_R = {T1 right end, T2 right end, E_R start}; J_L = {T2 left end,
T3 left end, E_L start}. Perforate couplings: T1-C, T2-C, T3-C over the perforated length, each its own `perf` record,
each adding its flows into the same cavity cells (sum the three sources). Cavity ends: walls at the baffles. Two-pass
cross-flow: drop T2, wall at T1's right end and T3's left end, no end chambers.

C05: d 48.9 mm (1.925 in), wall 0.8 mm, shell 165.1 mm (6.50 in), perforated 274.3 mm (10.80 in) with 27.9 mm (1.10 in)
plain each side, baffles 12.7 mm, end chambers 150 and 102 mm (5.91, 4.02 in), 2.34 mm holes, 4.5 %. C06: OD 50.8 mm,
wall 0.81 mm, central 254.8 mm, 5.5 mm plain each side, end chambers 42.9 and 46.0 mm (use 5 mm cells), 2.49 mm holes,
4.8 %.

### 5.5 Staged verification (pass criteria; numbers from § 1.5 and the CSVs)

1. **Unit:** σ → 10⁻⁶ in the coupling: TL < 0.05 dB (TMM 0.004 dB). Mass and energy conserved to rounding over a run.
2. **C04 long at 10 mm:** against `TL_long_SC_dB`: within 1 dB below 1.4 kHz and 2 dB to 2.7 kHz, except within 50 Hz
   of the narrow peaks; the case file's criterion: trough at 690 ± 20 Hz, peaks 1,440 / 2,020 / 2,720 Hz within 3 %,
   heights within 4 dB. At 690 Hz expect ≤ 2 dB (today 31.7). dx sweep 5 / 10 / 20 mm: the 20 mm run may be up to about
   2 dB off at 1.4-2.0 kHz (segmentation, § 2.6).
3. **C04 short:** the rise to about 13 dB at 1.8 kHz and peaks near 2,060 and 2,840 Hz (TMM).
4. **C06 two-pass cross-flow:** 15.6 ± 1.5 dB at 330 Hz, trough 685 ± 20 Hz ≤ 2 dB.
5. **C06 three-pass:** peak 450-458 Hz ≥ 40 dB (TMM 45.5), troughs 380 ± 15 Hz (≈ 9 dB) and 835 ± 20 Hz (≈ 2 dB).
6. **C05:** 245 ± 10 Hz peak 31-35 dB (TMM 34.5), troughs 305 ± 10 Hz and 610 ± 15 Hz, dome 410 Hz within 2 dB of 15.
7. **Level:** C04-type resonator 1 at 130-160 dB incident with the Dickey 2000 or Cd law: the peak TL falls, by 10 dB
   or more near resonance at the top level (computed by Dickey; only the direction and order are a check).
8. **Packing:** C07 silencer A with the Darcy sink in the annulus: against `TL_Darcy_time_domain_form_dB` within 1.5 dB
   to 1.5 kHz; against the measurement within the case file's tolerance where the TMM itself is.

### 5.6 Effort and cost (estimates)

C04: one new function (~60 lines), annulus pipe built beside the core, the harness case. Three-pass: a small network
builder (5 pipes, 2 nodes, 3 couplings) — the page's `lineWithPieces` builds only trees off one line, so a custom builder
in the harness first. Run cost: an extra pipe of the core's length per perforate; cells 2-3 times the core's.

---

## How to validate

Run the staged list in § 5.5 through tools/sound/snd6/tl.js (10 Pa pulse, the straight-pipe reference); compare with
the CSVs at every 10 Hz, not only the read-off points; report the dB difference at each case-file frequency and the
frequency of each peak and trough. Then a dx sweep. Then the 130-160 dB runs.

---

## Could not find or verify

- Chang and Cummings 1988 (J. Sound Vib. 122): not opened; its grid and step not known.
- Cell size and time step in Dickey 1998/2000 and in Cummings 1988: not printed.
- GT-Power's perforated-pipe discretisation and orifice law: not described in anything open (abstracts only).
- Chiavola's time-domain perforate work: not found.
- Onorati's 1990s GASDYN perforate papers (Noise Control Eng. J.) and the Faezian et al. numbers (the PDF download
  failed; the fetch copy lost its digits).
- Montenegro 2013's absorbent correlation constants and its eq. 20 porosity end correction (garbled in the copy);
  dB errors for any quasi-3D case (none given).
- A time-domain equivalent-fluid (relaxation) packing model in an opened source; the Darcy form in § 4 is derived.
- Elnady-Åbom and Lee-Ih perforate constants: still not retrieved (as in the earlier passes).
- Sullivan 1979, Jayaraman-Yam 1981, Peat 1988, Munjal's book: not opened; their roles are as summarised by Selamet 1999
  and Munjal, Rao and Sahasrabudhe 1986.
- C04 short: shell 76.2 mm (Dickey 1998 Table 2) vs 72.7 mm (Dickey 2000 Table I, resonator 2): which one the 1998
  figure used is not resolved.
- Louvre-specific time-domain law: none found; louvres run as round holes of the effective diameter.
- The isothermal-compressibility effect in packing at low frequency (not quantified).

---

## Sources (opened)

1. N. S. Dickey, A. Selamet, J. M. Novak, "Multi-pass perforated tube silencers: a computational approach", J. Sound
   Vib. 211(3), 435-448, 1998. https://mae.osu.edu/sites/default/files/2021-12/J24.pdf
2. A. Selamet, V. Easwaran, A. G. Falkowski, "Three-pass mufflers with uniform perforations", J. Acoust. Soc. Am. 105(3),
   1548-1562, 1999. https://mae.osu.edu/sites/default/files/2021-12/J32.pdf
3. N. S. Dickey, A. Selamet, J. M. Novak, "The effect of high-amplitude sound on the attenuation of perforated tube
   silencers", J. Acoust. Soc. Am. 108(3), 1068-1081, 2000. https://mae.osu.edu/sites/default/files/2021-12/J40.pdf
4. A. Cummings, "A time domain analysis of perforated tube exhaust silencers", Proc. IOA 10(2), 1988.
   https://www.ioa.org.uk/system/files/publications/A%20CUMMINGS%20A%20TIME%20DOMAIN%20ANALYSIS%20OF%20PERFORATED%20TUBE%20EXHAUST%20SILENCERS.pdf
5. A. Cummings, "Attenuation of high amplitude acoustic waves in perforated structures", Proc. IOA.
   https://www.ioa.org.uk/system/files/publications/A%20CUMMINGS%20ATTENUATION%20OF%20HIGH%20AMPLITUDE%20ACOUSTIC%20WAVES%20IN%20PERFORATED%20STRUCTURES.pdf
6. G. Montenegro, A. Della Torre, A. Onorati, R. Fairbrother, "A nonlinear quasi-3D approach for the modeling of mufflers
   with perforated elements and sound-absorbing material", Adv. Acoust. Vib. 2013, 546120.
   https://core.ac.uk/download/357380169.pdf (record: https://re.public.polimi.it/handle/11311/704126)
7. I. W. Krisnayudi, "One-dimensional numerical approach for predicting attenuation performance of stand-alone
   silencers of internal combustion engine", MSc thesis, Politecnico di Milano, 2019.
   https://www.politesi.polimi.it/bitstream/10589/146727/1/2019_04_Krisnayudi.pdf
8. A. Faezian, M. R. Modarres Razavi, A. Onorati, "N-junction modeling in perforate silencers for internal combustion
   engines", Scientia Iranica (fetch summary).
   https://scientiairanica.sharif.edu/article_2504_d47ea7893848429a5026b9b754b5c5df.pdf
9. J. M. Desantes, A. J. Torregrosa, A. Broatch, D. Moya, "Development of time-domain models for automotive exhaust
   mufflers", Acoustique & Techniques 31. https://www.bruit.fr/revues/78_09954.PDF
10. A. J. Torregrosa, A. Broatch, A. Gil, D. Moreno, "Analysis of acoustic networks including cavities by means of a
    linear finite volume method", J. Sound Vib. 331(20), 4575-4586, 2012 (author's copy).
    https://riunet.upv.es/bitstream/10251/84436/2/manuscript_rev.pdf
11. A. J. Torregrosa, A. Broatch, F. J. Arnau, M. Hernández-Marco, "A non-linear quasi-3D model with Flux-Corrected-
    Transport for engine gas-exchange modelling", J. Comput. Appl. Math. 291, 103-111, 2016 (author's copy).
    https://riunet.upv.es/bitstream/10251/84584/3/PR-2016-02_version-autor.pdf
12. A. J. Torregrosa, A. Broatch, F. González-Contreras, SAE 960300, 1996 (abstract). https://saemobilus.sae.org/content/960300
13. T. Morel, J. Silvestri, K.-A. Goerg, R. Jebasinski, "Modeling of engine exhaust acoustics", SAE 1999-01-1665 (abstract).
    https://saemobilus.sae.org/papers/modeling-engine-exhaust-acoustics-1999-01-1665
14. T. Morel, J. Morel, D. A. Blaser, "Fluid dynamic and acoustic modeling of concentric-tube resonators/silencers",
    SAE 910072, 1991 (abstract). https://saemobilus.sae.org/content/910072
15. G. Montenegro, A. Onorati, SAE 2009-01-0305 (abstract). https://saemobilus.sae.org/content/2009-01-0305
16. M. L. Munjal, K. Narayana Rao, A. D. Sahasrabudhe, "Aeroacoustic analysis of the two-duct reverse-flow perforated
    elements", J. Indian Inst. Sci. 66, 639-653, 1986. https://journal.iisc.ac.in/index.php/iisc/article/download/2687/4145
17. J. Kergomard, D. Lafarge, J. Gilbert, "Transients in porous media: exact and modelled time-domain Green's functions"
    (checked; no time-domain Zwikker-Kosten form). https://arxiv.org/pdf/1205.3775
18. K. Han, Z. Ji, "Nonlinear acoustic behavior prediction and analysis of straight through perforated tube silencer with
    flow", Int. J. Acoust. Vib. 29(1), 2024 (3-D CFD; checked).
    https://www.iiav.org/ijav/content/volumes/29_2024_1481721711744050/vol_1/2018_fullpaper_803471711744293.pdf
19. OpenWAM source (CMT-UPV, GPL), repo copy ext/OpenWAM/Source (Concentric Pipe, ODModels, Boundaries): read.
    Project page: https://sourceforge.net/p/openwam
20. Checked, nothing usable for this topic: COMSOL perforated muffler model (no equations printed),
    https://doc.comsol.com/6.3/doc/com.comsol.help.models.aco.perforated_muffler/models.aco.perforated_muffler.pdf;
    Mohammad et al., Jurnal Teknologi 79 (2017, GT-Power, no perforate detail),
    https://journals.utm.my/jurnalteknologi/article/download/12263/6298; Elsayed et al. 2017 (Ricardo WAVE,
    frequency domain), https://core.ac.uk/download/228149008.pdf.

Not retrieved: University of Reading porous-media time-domain paper (bot protection; not worked around); SourceForge
code browser (not on the allowlist); Scientia Iranica PDF (connection reset); the SAE 960307 page (empty).
