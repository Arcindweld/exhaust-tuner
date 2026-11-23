# validation/sound-metrics — reference values and unit-test plan for standard sound-quality metrics

Written for the "Follow-up 2026-11-23 pass 3" section of `docs/RESEARCH_OPEN_SOURCE_2026-11-23.md`. Numbers with
citations only. No audio, no copied code, no figures. The tool does not read these files yet.

Tags used in the files: **verified** (read in the named source: a standard's free preview, a paper, or an open
implementation's code, data file or validation script), **derived** (worked out here from verified constants; the
arithmetic is in the doc), **secondary** (software documentation or a compilation), **conflict** (two sources disagree:
do not use until resolved).

| File | What it holds | Main fields |
|---|---|---|
| `reference_values.json` | Constants, formulas and expected values per metric: ISO 532-1 loudness (stationary B.2/B.3 and time-varying B.4/B.5 Nmax and N5), sone-phon rules and ISO 532-3 vs 532-1, DIN 45692 sharpness (three weightings, 41 test noises, levels measured from MoSQITo's WAVs), Daniel-Weber and ECMA-418-2 roughness (calibration, test, interpolated reference curves), fluctuation strength (definition, Osses 2016 reference, model constants), ECMA-418-1 TNR/PR (formulas, criteria, derived analytic cases), BS.1770 K-weighting (analogue parameters, 48 / 44.1 kHz coefficients, gains, gating, EBU 3341/3342 cases), ISO 226:2023 (10 table points, reconstructed formula, derived contour levels, playback turn-down), SII (ANSI S3.5) and the vehicle Articulation Index | per metric: `unit`, `formula`, `test_signals` / `rows`, `tolerance`, `source`, `tag` |
| `test_signals.json` | 42 unit tests a build round can implement directly: signal recipe, expected value, tolerance, source, priority | `id`, `metric`, `signal`, `expected`, `unit`, `rtol` / `atol` / `atol_dB`, `source`, `priority`, `note` |
| `regression_models.json` | Published combined models (power, refined, preference, annoyance, pleasantness) with the population each was fitted on | `id`, `attribute`, `equation`, `R2` / `R`, `population`, `source`, `tag`, `use` |

## Calibration

All metrics take pressure in pascals. The ISO 532-1 annex WAVs use full scale = 2√2 Pa peak (a full-scale sine is
100 dB SPL); MoSQITo's DIN 45692 copies use 1 Pa full scale. In `test_signals.json` the stated level of an AM tone is the
rms of the whole modulated signal (the carrier alone is 1.76 dB lower at 100 % modulation). See
`calibration_conventions` in `reference_values.json`.

## Where the reference signals live

- Pure tones, pulses, AM tones, band noises and tone-plus-noise signals: generate them in the test (recipes in
  `test_signals.json` → `conventions`).
- ISO 532-1 annex B.2 spectrum, the B.3 pink noise, the B.4/B.5 WAVs and the DIN 45692 WAVs: copies exist in MoSQITo
  (Apache-2.0) and SQAT's Zenodo data set (doi 10.5281/zenodo.7933206). The ISO set is offered by ISO itself (cited by
  SQAT as standards.iso.org/iso/532/-1/ed-1/en; the page was not reachable here). Their redistribution terms were not
  checked, so do not commit them; read them from a local folder the owner downloads.

## Sources (opened 2026-11-23)

Repositories read at default-branch HEAD (shallow clones, read only): Eomys/MoSQITo (Apache-2.0), ggrecow/SQAT (GPL-3.0,
with MIT / BSD-3 files as stated in their headers), jiixyj/libebur128 (MIT). Documents: ECMA-418-1 3rd ed. (2024);
ISO 226:2023 iTeh proof preview; MathWorks `acousticLoudness` documentation; Becker, Sottek, Liu, Bender, DAS|DAGA 2025
paper 276; Moon et al., Appl. Sci. 9(3) 604, 2019; Noumura & Yoshida, Honda R&D TR 18-1, 2006; Eich, Cox, Yanagase,
Honda R&D TR 29-1, 2017; Kim et al., Sensors 22 6898, 2022; University of Salford "More metrics"; Siemens Simcenter
"Articulation Index"; Prosig "Interpretation of the Articulation Index" (2001); Kwon, Jo, Kang, Applied Acoustics 136
(2018) abstract. Full URLs are in the doc section and in each JSON `source` field.
