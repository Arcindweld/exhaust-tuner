# Source audit data (2026-11-23)

`claims.csv`: one row per claim audited in `web/index.html`. Brief: docs/SOURCE_AUDIT_2026-11-23.md.

Fields:
- `id`: row id. The letter gives the tab: S Sound, H Headers/4-Stroke/Quick/Two-Stroke, X Crossover, M Mufflers, C Cats, I Intake/turbo, F model defaults, B Boom tubes, G Fabrication/hangers/flex, T Turbo exhaust, U Options/whole page.
- `tab/section`: where the claim sits (section heading, o-list note or code constant). Line numbers are not used because the page is being edited.
- `quoted phrase`: short quote from the page that identifies the claim.
- `value`: the number(s) and units.
- `cited source`: the source the page names.
- `URL status`: loads / loads (after search) / not retrieved / n/a.
- `verdict`: A wrong or contradicted (changes a number); B right number but missing condition, confidence or a fixable link; C unsourced or unretrievable rule; D fine (D = checked at the source, D-derived = checked by arithmetic, D-book = book or standard value, D-unchecked = not opened); "already found" = reported in another 2026-11-23 brief.
- `what the source says`: paraphrase, with short quotes where needed.
- `proposed fix`: before → after wording or action.
- `checked-how`: WebFetch, arithmetic, grep, brief, or not checked.

## Pass 2 (2026-11-23, docs/SOURCE_AUDIT_2026-11-23.md "Follow-up 2026-11-23 pass 2")

- `claims.csv` gains 35 rows. An id ending `.p2` re-audits the pass-1 row of the same id (the pass-1 row is unchanged and
  the `.p2` row supersedes its verdict). New prefixes: P 3D-printing materials, Q MAF placement and couplers, K source
  tables in the code (`CAM_SRC`, `K_MANI_SRC`, `MT_SRC`), N Sound-tab idle internals. `H16b.p2` is a new finding.
  Verdict `D-bounded` = the page's value is inside a published range, with no single published value to match.
- `pass2_stats.py` reads `../preset-data/presets_verified.json` and writes:
  - `pass2_torque_ratio.csv`: `id`, `class` (car-NA / car-boosted / bike / rotary, from keyword lists in the script),
    `power_rpm`, `torque_rpm_lo`, `torque_rpm_hi` (a plateau when they differ), `plateau` (0/1), `ratio_lo` and
    `ratio_mid` (torque RPM / power RPM). First rating of each record; -p2/-p3 duplicates once.
  - `pass2_bmep.csv`: `id`, `class`, `hp`, `hp_rpm` (top of a range), `cc`, `bmep_bar` = hp × 745.7 × 2 × 60 / (cc × 1e-6 × rpm) / 1e5
    (four-stroke; rotaries left out).
  Run: `python3 -I validation/source-audit/pass2_stats.py` (under a second; prints medians and p10/p90 by class).
- `pass2_evo_by_class.csv`: one row per cam. `dur050_*`, `adv_*` (advertised or seat duration), `lsa`, `icl_atdc`,
  `evo050_bbdc` (exhaust opening at 0.050 in), `evo_seat_bbdc` (at `seat_check_lift`), each with a tag column
  (verified / derived with arithmetic / page data not re-opened), `source`, `url`. Derived events use
  ECL = 2 × LSA − ICL and EVO = ECL + duration/2 − 180 (straight up, ICL = LSA, when no ICL is published).
