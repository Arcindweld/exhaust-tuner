# validation/bike-inputs

Data for docs/RESEARCH_BIKE_INPUTS_AND_TEST_NOISE_2026-11-24.md. Plain facts with their source; no copied tables.

## plate_values.csv

Stock motorcycle stationary-test ("plate") values, one row per model family: the variant with the most Dutch
registrations among the rows already pulled into `validation/absolute-levels/stationary_levels.csv` (RDW open data,
read 2026-11-24). Rows from other sources (magazines, makers) are not included here.

| field | meaning |
|---|---|
| vehicle | model family as named in the absolute-levels file |
| variant_most_registered | RDW variant text (power, fuel, first-registration years) |
| cylinders, displacement_L | from the absolute-levels file |
| test_rpm | RDW `toerental_geluidsniveau`: the stationary test speed recorded for the variant |
| plate_stationary_dBA | RDW `geluidsniveau_stationair`, dB(A), 0.5 m (20 in) at 45 deg, UN R41 / ISO 5130 stationary method |
| n_registrations | registrations of that variant in the register |
| passby_dBA | RDW `geluidsniveau_rijdend` (the type-approval pass-by figure) |
| rated_speed_S_rpm_derived | S worked back from the R41 rule: target 0.5 S when S > 5,000 rpm, 0.75 S when S <= 5,000 rpm. Derived, not read from a maker document, except where the brief says it was checked |
| S_rule | which branch of the rule was used |
| tag | verified (register value) / derived (S) |
| source | where the row came from |

Cross-checks of the derived S against maker documents opened for this brief: Panigale V4 2018-21 test 6,500 rpm,
S 13,000 (Ducati 2021 catalogue: 214 HP at 13,000 rpm); RS 660 2021-24 test 5,250, S 10,500 (repo presets and the
round-nine write-up). The others are not checked.
