# Special engines: turbocharged, rotary, two-stroke (data, 2026-11-23)

Numbers with citations only; the reasoning is in docs/RESEARCH_TURBO_ROTARY_TWOSTROKE_2026-11-23.md.

- `cases.json` — check cases. Per case: `engine`, `inputs` (geometry, timing), `measured` (what the source measured),
  `derived` (arithmetic shown, assumptions named), `use` (what to compare in the tool), `source`, `url`, `tag`
  (verified / maker's claim / derived / unverified). Inch and metric both given.
- `turbine_attenuation.csv` — turbine and compressor acoustics, surge and wastegate items. Fields: item, value, units,
  conditions, tag, source, url.
- `rotary_port_timing.csv` — production rotary port events in eccentric-shaft degrees (same 1,080 deg convention as
  the page's `ROT_PORTS`: duration = EO BBDC + 270 + EC ATDC; crank-equivalent = x 2/3). Fields as named.
- `twostroke_design_constants.csv` — expansion-chamber constants, temperatures, noise limits, sensitivity data. Fields:
  item, value, units, conditions, tag, source, url.
