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
