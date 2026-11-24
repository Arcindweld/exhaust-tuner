# Cam library data (2026-11-24)

Numbers with citations only. No catalogue page or cam card is copied into the repo. The brief that explains these
files is `docs/RESEARCH_CAM_LIBRARY_2026-11-24.md`.

| File | What it holds |
|---|---|
| `cams.csv` | 145 cams: 52 stock or factory-performance, 93 aftermarket. One row per cam, with the basis of every event. |
| `seat_vs_050_offsets.csv` | How far the seat-basis (advertised) event sits from the 0.050 in (or 1 mm) event, by maker, cam type and basis, plus the recommended value for each type. |
| `idle_vacuum.csv` | Idle manifold vacuum reported for a cam on an engine (maker claims and owner reports, tagged). |
| `conventions.csv` | Which lift each maker quotes its advertised duration and events at. |
| `page_corrections.csv` | Proposed changes to the page's cam library (`CAM_LIB`, `CAM_CHECK_SEAT`, `f-camat`, `QUICK_EVO`). The page was not edited. |
| `analysis/build_tables.py` | Holds the entered numbers and their sources. Builds the five CSVs above and works out the derived columns. Run `python3 -I build_tables.py`. |
| `analysis/catalogue_offsets.py` | Parses the Crane 2019 catalogue text (`pdftotext -layout`) and gives the offsets by cam type. |
| `analysis/kelford_offsets.py` | The same for the Kelford 2020 catalogue: 0.1 mm to 1 mm (OHC) and 0.006 / 0.004 / 0.010 in to 0.050 in (pushrod). |
| `analysis/flank_offsets.csv` | Cards that give the events on both bases. Opening and closing flanks are kept separate. |

Neither catalogue is in the repo. To rerun the two parsers, download the catalogue (URLs are in `build_tables.py`
SOURCES `crane19` and `kel20`) and run `pdftotext -layout`. Then pass the text path. Their parsed rows go to a
scratch file and are never committed.

## cams.csv fields

* `id`, `family`, `engine`, `cam`, `part_no`, `maker`.
* `kind`: stock / factory performance / aftermarket.
* `cam_type`: hydraulic flat tappet, hydraulic roller, solid flat tappet, solid roller, OHC (the follower type is given where the source says it).
* `adv_basis`, `adv_in`, `adv_ex`: the advertised (seat) duration in crank degrees, and the lift it is quoted at. The basis is written as the source gives it. If the source does not state one, the field says so.
* `dur_basis`, `dur_in`, `dur_ex`: the duration at the checking lift (0.050 in tappet, 1 mm valve, 0.053 in for Harley).
* `ev_basis`, `ivo`, `ivc`, `evo`, `evc`: events on the `dur_basis` lift. IVO is ° BTDC, IVC ° ABDC, EVO ° BBDC and EVC ° ATDC. A negative value is on the other side, so IVO −19 means the intake opens 19° ATDC.
  * `ev_tag`: `given` means read from the source. `derived` means rebuilt from the durations, the LSA and the card's ICL, assuming a symmetric lobe (ECL = 2 × LSA − ICL).
* `seat_ivo` … `seat_evc` and `seat_tag`: the events on the advertised basis. They are given, or derived the same way.
* `lift_in_in`, `lift_ex_in`, `lift_in_mm`, `lift_ex_mm`: valve lift in inches and millimetres. One unit is converted from the other at 25.4 mm/in. `lift_kind` says valve or lobe, and the rocker ratio where stated.
* `rocker`, `lsa`, `icl` (installed intake centreline, ° ATDC).
* `vvt`: the phaser, VANOS, VTC or MIVEC range as published, with its units.
* `rpm_range`: the maker's stated range.
* `overlap_dur_basis`: overlap at the checking lift. It is IVO + EVC, or (dur_in + dur_ex)/2 − 2 × LSA when there are no events. That second form does not depend on advance.
* `overlap_seat`: the same on the advertised basis.
* `source`, `source_title`, `source_url`, `quality`, `tag`, `note`:
  * Quality A is a maker card, catalogue or manual opened this pass.
  * Quality B is maker figures through a distributor, or a maker document reached through another site.
  * Quality C is a vendor article or an owner report.

## Caveats

* "Advertised" is not one basis. COMP and Lingenfelter use 0.006 in tappet lift. GM's LS3 seat events are at 0.004 in.
  Crane says its advertised durations are not taken at any consistent point. Edelbrock's "0.006 in" durations run
  74–85° longer than its 0.050 in durations, against about 50° for COMP, so they are not comparable.
* Crane part numbers were read from the catalogue's column layout. A few can belong to the neighbouring row, so check
  before ordering.
* Red Shift's four printed timing figures are unlabelled. The order used here (IVO, IVC, EVO, EVC) does not reproduce
  the printed durations for the RS 525 (see the row note).
