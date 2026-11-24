# validation/junctions

Data for docs/RESEARCH_JUNCTION_MODELS_2026-11-24.md (how pipe junctions are modelled in the 1-D sound solver).
Numbers and citations only; tags: verified (read in the named source), verified (abstract/text) (no figure values),
derived (arithmetic in derive_junctions.py), exact (follows from a stated law), ASSUMED.

- **pulse_tests.csv**: measured or 3-D reference behaviour of junctions under pulses and shocks. Fields: row,
  geometry, branch_sizes, excitation, mean_flow, quantity, measured (value or the source's qualitative finding),
  constant_pressure_prediction, other_model, source, url, tag, note. Only the T-junction rows (Torregrosa 2017) carry
  transmission numbers; the others are qualitative because the full texts were not reached.
- **x_h_transmission.csv**: bank-to-bank (differential-mode) and common-mode transmission of an X or H in dB. Fields:
  row, element, geometry (inches and mm), frequency_Hz, mean_Mach, differential_T_dB (what keeps a cross-plane V8's
  half orders at the tips), common_T_dB (whole orders), basis (formula), tag, source. All rows are derived except the
  last (Kang & Yang overall levels).
- **verification_cases.json**: implementation tests with inputs, expected results and tolerances (no-flow limit,
  reciprocity, conservation, steady loss law against Idelchik, T pulse against measurement, momentum X, window X, H, the
  Selamet Y upper bound, leg-difference X).
- **derive_junctions.py**: the formulas, run with `python3 -I derive_junctions.py` (under a second; no dependencies).
