# validation/fusion-addin

`api_changes.csv` — Fusion API and runtime changes from about late 2022 to November 2026 that touch what the Exhaust
Tuner add-in uses (docs/RESEARCH_FUSION_ADDIN_2026-11-23.md, "Follow-up 2026-11-23 pass 3", part B).

Fields:
- `release` — Fusion release month (YYYY-MM) the change appeared in, from the member's "Introduced in / Retired in"
  version note, the What's New page or the release notes; `undated` for long-standing documented behaviour.
- `item` — API object, member or runtime change.
- `change` — new / changed / retired / removed / fixed / runtime / documented limit.
- `affects_addin` — yes / no / maybe (as read from fusion-addin/ 4.25.0; not run).
- `where_in_addin` — module and function that touch it.
- `action` — what to do (report only; no code was changed).
- `source`, `source_url` — where it was read.
- `tag` — verified (read in the source) / verified (pass 1) / verified (release note only: the API member itself was
  not read).

Not covered: Autodesk's per-release API "What's New" pages before November 2026 are not indexed by the help search
used and were not retrieved; dates for those rows come from member pages and release notes instead.
