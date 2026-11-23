# Open-source catalogue (2026-11-23)

`catalogue.json` is the machine-readable form of the tables in `docs/RESEARCH_OPEN_SOURCE_2026-11-23.md`. It holds facts
only. Nothing from these projects is copied here.

Top level: `title`, `date`, `doc` (the note it belongs to), `note`, `fields` (the field order), `projects` (a list).

Fields of each project:

| Field | Meaning |
|---|---|
| `name` | Project name |
| `category` | `1d_gas_dynamics`, `duct_acoustics`, `psychoacoustics`, `auralization`, `engine_data`, `fabrication`, `optimisation`, `cfd`, `validation` |
| `url` | Where it was read |
| `licence_spdx` | SPDX identifier from the project's own licence file; `null` = no licence file found or not checked |
| `language` | Main language |
| `last_commit` | Newest commit on the default branch at shallow-clone time (YYYY-MM-DD), or the release date where stated |
| `what` | What it does, in a few words |
| `take` | What Exhaust Tuner could take from it |
| `effort` | S / M / L, or `-` when nothing is to be done |
| `risk` | low / medium / high, or `-` |
| `verdict` | port, use, oracle, learn, optional, skip, dormant, do not use, and so on |
| `evidence` | verified / maker's claim / unverified, as in the note |
| `files_read` | Files or pages actually read for this row |

The licence notes are about compatibility, not legal advice. Nothing was built or run.

## Pass 2 (2026-11-23)

Rows added in the follow-up pass carry `"pass": 2` (the field is listed in `fields`); rows without it are from pass 1.
Porting notes for MoSQITo, OpenWAM's anechoic and pulse boundaries, and the StanShock / Clawpack set-ups are in the
note's section "Follow-up 2026-11-23 pass 2" (P2.4-P2.6), not in this file. `licence_spdx` is `null` where the
repository has no licence file; for openCFS it comes from GitHub's metadata only.
