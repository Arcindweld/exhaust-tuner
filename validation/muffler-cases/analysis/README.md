# Transfer-matrix targets for the perforated cases (2026-11-24)

`perf_tmm.py` (Python 3 with NumPy and SciPy; runs in about one second): plane-wave coupled-duct transfer matrices for
the perforated muffler cases, independent of web/index.html. Background, equations and the build plan:
docs/RESEARCH_PERFORATE_TIME_DOMAIN_2026-11-24.md.

    python3 -I validation/muffler-cases/analysis/perf_tmm.py [outdir]

It prints a JSON report (self-checks, the model at each measured point of C04-C07, the peaks and troughs of each curve,
the segmentation-convergence study) and writes four CSV files next to the case files (or into `outdir`).

## Output files (in validation/muffler-cases/)

All TL in dB, 1-D plane-wave theory, no mean flow, room air, anechoic termination, equal inlet and outlet pipes.

| File | Columns |
|---|---|
| `c04_tmm_target.csv` | `f_Hz` 20-3,000 step 10; `TL_long_SC_dB` long resonator (257.2 mm, shell 101.5 mm, tube OD 50.8 / ID 49.22 mm, 2 %, 2.49 mm holes, 0.79 mm wall, 3.6 mm unperforated at each end) with the Sullivan-Crocker perforate; `TL_long_pageZ_dB` the same with the page's `perfZ` (no packing); `TL_long_lumped_slices_today_dB` the wave solver's present model in frequency-domain form (core with lumped 50 mm slice side volumes, no axial annulus wave, no linear hole resistance); `TL_short_SC_dB` short resonator (66.7 mm, shell 76.2 mm, 3.7 %) |
| `c05_tmm_target.csv` | `f_Hz` 10-1,200 step 5; `TL_SC_rec150_lec102_dB` Selamet, Easwaran and Falkowski (1999) prototype three-pass (end chambers 150 / 102 mm); `TL_SC_rec102_lec150_dB` chambers swapped (identical: reciprocity); `TL_pageZ_rec150_lec102_dB` with the page's `perfZ` |
| `c06_tmm_target.csv` | `f_Hz` 10-1,200 step 5; `TL_3pass_SC_dB` Dickey, Selamet and Novak (1998) three-pass (geometry from Dickey et al. 2000 Table I: central 254.8 mm, 5.5 mm unperforated each end, end chambers 42.9 and 46.0 mm, baffles 12.7 mm, 4.8 %); `TL_3pass_SC_chambers_swapped_dB`; `TL_2pass_crossflow_SC_dB` the two-pass cross-flow variant (pass tube out, inlet sealed at the far baffle, outlet sealed at its start) |
| `c07_tmm_packed_models.csv` | `f_Hz` 50-2,500 step 10; Kirby (2001) silencer A (74 mm airway, 152.4 mm shell, 315 mm, E-glass 30,716 Pa s/m2, 26.3 % perforate): `TL_DelanyBazley_type_dB` with the page's `fibreProps` packing fit, `TL_Darcy_time_domain_form_dB` with the simplest packing a time-domain annulus line can carry (Darcy sink, porosity 0.95, tortuosity 1) |

Tags: every column is **derived** (computed here from the published geometry). Measured values stay in the case JSON
files. The 1-D curves are not valid above about 900-1,000 Hz for C05 and C06 (165 mm shells; first diametral mode
1,220 Hz) or above about 1.5 kHz for C07 (Kirby: reliable 150-1,500 Hz).

## Assumptions (stated in the script)
- c 343 m/s for C04 and C07 (not printed in the papers' figures), 343.7 m/s C05, 344 m/s C06; rho 1.2 kg/m3.
- Porosity on the tube's outer wall (Dickey et al. 2000: "computed with respect to the outer diameter"); C05 thin-wall
  as Selamet et al. (inner diameter throughout).
- End chamber: a closed duct of the shell area less the one tube passing through it; tube mouths with Ingard's end
  correction 0.425 d (1 - 1.25 d / D_eff) (Selamet 1999 eq. 40; Dickey 1998 eq. 13).
- C04 short: shell 76.2 mm (Dickey 1998 Table 2); Dickey 2000 Table I gives 72.7 mm for its resonator 2: not resolved.
