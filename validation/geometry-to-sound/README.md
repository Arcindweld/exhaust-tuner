# geometry-to-sound: measured one-change cases (2026-11-23)

Companion to docs/RESEARCH_GEOMETRY_TO_SOUND_2026-11-23.md. Numbers with citation only.

- `cases.json`
  - `cases_top10`: the ten best before/after cases. Fields: `id`, `rank`, `quality` (A measured with method;
    B measured, method partly stated; B- secondary or method thin), `change` (the one stated change), `inputs`
    (engine, pipe sizes in `{mm, in}`, test rpm/positions, meter), `measured_*` (as published; units in the key:
    dB, dBA, Pa), `delta_dB_derived` (after minus before, arithmetic by this note), `compare` (what the tool
    should reproduce), `caveat`, `source` (key into `sources`). Tags inside `inputs` mark facts that are background
    knowledge and not verified in the source (e.g. firing orders).
  - `supporting_cases`: smaller cases used in the brief's tables.
  - `sources`: author, title, year, URL for every key.
  - Existing repo cases (Selamet 2004 Y-pipe, Jones & Brown, NACA TN-1688, owner LS3, Honda) are referenced by
    file, not copied, except G10 which restates the three Jones & Brown peak values to compute the dB deltas.
- `leads.csv`: source, url, what_is_compared, why_not_usable_yet.
