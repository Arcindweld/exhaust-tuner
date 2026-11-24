# Absolute stationary exhaust levels (validation data, 2026-11-24)

Brief: docs/RESEARCH_ABSOLUTE_LEVELS_2026-11-24.md.

## Files

| file | what |
|---|---|
| stationary_levels.csv | one row per vehicle variant: RDW type-approval / registration values (generated) plus manual_levels.csv rows (other sources) |
| manual_levels.csv | hand-entered rows from non-RDW sources (UBA, DfT, magazine/maker tests already in the repo, an RDW aggregator) |
| source_formulas.csv | empirical source-strength formulas, load dependence, silencer insertion-loss grades, with the 300 kW predictions worked out |
| method_differences.csv | R51 / J1492 / J1169 / ISO 5130 / 13 CCR 1036 / NZ LVVTA / UK track rules side by side, and what each difference does to the reading |
| analysis/rdw_fetch.py | pulls the RDW open data (curl; public API) into analysis/rdw_stationary_raw.csv |
| analysis/rdw_classic.py | classic US V8s (first registered 1964-79) into analysis/rdw_classic_v8.csv |
| analysis/summarise.py | builds stationary_levels.csv and analysis/summary_output.txt (class medians, spread, stationary vs pass-by regression) |
| analysis/rpm_pairs.py | same model and power approved at two test speeds: level change with test rpm (analysis/rpm_pairs_output.txt) |

Run order: `python3 -I rdw_fetch.py` (about 7 min), `python3 -I rdw_classic.py` (about 7 min), `python3 -I summarise.py`,
`python3 -I rpm_pairs.py` (seconds). `rdw_fetch.py "<label part>"` re-runs only the matching queries.

## stationary_levels.csv fields

vehicle, variant (net kW; fuel; first-registration years), class (car V8 / car six / car four / car V10 / motorcycle /
car V8 classic; "diesel" suffix for diesel), engine (the query label), displacement_L, cylinders, exhaust_state, load,
test_rpm (modal test speed of the variant), level_dBA (registration-weighted median stationary level), level_min /
level_max (range within the variant), n_registrations (how many registrations carry the value; sample is the latest 400
registrations per query), passby_dBA (median RDW pass-by value of the same variant), method, source, quality.

Quality: A = type-approval value (EU approval number present) or a government test with the method stated;
B = Dutch individual approval of an import (value recorded on the car as presented; the RDW import page says noise is a
frequent rejection reason and advises fitting the right exhausts and EU software) or a secondary copy of RDW data, or
a magazine test with the method mostly stated; C = maker's claim.

## What the RDW fields mean (verified, dataset metadata 8ys7-d773)

- geluidsniveau_stationair: level of a stationary vehicle with the engine running, dB(A), measured at the associated
  engine speed as the regulations prescribe (UN R51 / 70/157/EEC Annex: 0.5 m, 45 deg, outlet height, max over hold and
  release).
- toerental_geluidsniveau: engine speed of that stationary measurement, rpm.
- geluidsniveau_rijdend: level of the moving vehicle, dB(A), as the regulations prescribe (the approval pass-by figure:
  R51.02 full-throttle or R51.03 urban value depending on the approval date; not split in the data).
- Not recorded for electric and plug-in hybrid vehicles.

## Caveats

- The sample per query is the most recent 400 registrations, so older generations of long-running models are under-sampled.
- A label match can catch another model (the "Civic 2.0" query is mostly the 2024+ e:HEV hybrid at 57 dB(A) / 1,200 rpm;
  only the 242 kW row is the Type R). Read the kW and years in the variant column.
- Valved cars carry the loudest-mode value (R51.03 Annex 3 rule; UBA TEXTE 116/2022).
- An LPG/CNG/E85 conversion repeats the petrol row; only petrol and diesel rows are counted.
- The plate number (kenteken) is used for the join only and is not stored.
