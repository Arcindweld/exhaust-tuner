# Flow-fix round — 2026-11-24

Branch `agent123/flow1`, worktree `/home/claude/wt-flow1`, from windows-app at 9ef9a9c. Not pushed. Sources:
`docs/SOURCE_CHECK_TIP_AND_ORIFICE_2026-11-24.md`, the flow-loss follow-up in `docs/RESEARCH_GASPATH_PARTS_2026-11-23.md`,
`docs/RESEARCH_PORT_FLOW_2026-11-24.md`, `docs/RESEARCH_CAM_LIBRARY_2026-11-24.md`. 1 psi = 6.895 kPa. q is the velocity
head, ½ρV².

## What changed, item by item

### 1. Tailpipe exit
- `mufBackPressureH`: `'tail'` is now 0. Before, it was 0.4. A new `'turndown'` is 0.45 (ASHRAE 2-10 against 2-1, the
  middle of 0.4–0.5). Confidence: high for a straight tip, medium for a turned-down one.
- `exhMarch`: the tip's exit static pressure is now `P_ATM + tipK·q`, with tipK 0 for a straight tip. Before, it was
  `P_ATM + 0.4·q`. The first method (`exhAfterTurbine`) follows the same choice.
- New input **Tailpipe tip** on the Intake tab, under the turbo exhaust inputs (`i-xtip`). It offers straight or turned
  down.
- The tip row now says that a straight tip leaves at the outside pressure. It also says the jet's velocity head is lost
  outside the pipe as a loss of total pressure, which is not a static rise, and that the 0.4 came from an unverified
  citation that was retired on the evidence of five references. "Total pressure there" was already labelled as static
  plus the outlet's dynamic head.
- The help text and the Mufflers chamber row have the same wording.
- When the static pressure at the turbine outlet comes out below ambient, the page now says so in words. The Use button
  is switched off, and the turbine balance takes ambient, as it did before for any figure of 0 or less.
- Arithmetic check at 3 in (76 mm) and 100 m/s (328 ft/s): the retired term was 1.05 kPa (0.152 psi) at 400 °C and
  0.73 kPa (0.105 psi) at 700 °C. That matches the source check's −1.04 / −0.72 kPa.
- **The wave solver is not touched.** Its exit is `openEnd` → `openState` (web/index.html, about line 10165 and 10254),
  plus `radEnd`. Subsonic outflow there already leaves at the outside pressure, and there is no 0.4 term. Nothing needs
  handing over.

### 2. Baffle holes
- Each inner baffle hole is now `{kind:'orifice'}`, with k = (1 + 0.707√(1−s) − s)² on the hole's head. That is the
  page's `orificeK` × s². Before, it was a contraction plus an expansion.
- The Mufflers baffled-chamber section now shows:
  - the orifice figure (high, sharp holes, steady flow);
  - a row "With the baffle's thickness", Idelchik 4-15 with τ (new `orificeKthick`);
  - the old sum, for comparison;
  - a validity note: sharp edges are the upper value; punched or flanged holes lose less; several holes use their total
    area (type d·√N); a jet-Mach flag above 0.3 using Rennels' vena contracta (new `orificeCc`);
  - the corrected engine-test readings: rises of 0.495 / 1.744 / 6.036 kPa over the 28 mm plate. The formula reads −13
    to +3 % at 450 °C and −25 to +17 % over 350–550 °C.
- The turbo march's muffler uses the same function, so it changes with it.
- **One correction to the brief:** `orificeK` does not match Idelchik 4-15 thin within 3 % across the whole range.
  Against the source check's own table it reads 1–8 % under it (8 % at s 0.56). It is within about 3 % of ASHRAE 6-8.
  The page now says this.
- **No preset muffler has baffles.** Every Mufflers-family preset sets baffles to 0, and no vehicle or engine preset sets
  them. So no preset changes by more than 10 %. Only a baffled chamber the user types in changes. Example, default pipe
  60.2 mm (2.37 in) in a 152.4 mm (6.00 in) chamber, 3 chambers, 50 mm (1.97 in) holes:

| Case | Before | After |
|---|---|---|
| Mach 0.10 | 4.51 kPa (0.65 psi) | 8.06 kPa (1.17 psi) |
| 40 mm (1.57 in) holes, Mach 0.15 | 23.63 kPa (3.43 psi) | 44.42 kPa (6.44 psi), jet-Mach flag shown |
| default V8 at redline (Mach 0.26), whole system | about 38.0 kPa (5.5 psi) | 60.4 kPa (8.76 psi) |

### 3. Bends and cones
New helpers sit next to `bendK`:
- `bendPairF`: the Idelchik 6-16 factor 1.70 / 1.67 / 1.40 / 1.38 / 1.55 at 0 / 1 / 2 / 4 / 8 D, and the full sum
  from 8 D.
- `bendRunK` / `bendCountK`: these apply the factor pair by pair. Where only a count is known, the bends are taken as
  evenly spread (an assumption, stated on the page).
- `bendOneK`: a pie cut is the mandrel bend + 0.385 ÷ welds. That is the middle of the pie-cut calculator's 0.25–0.52.

Changes in the turbo march (`xPipeBack`, `exhMarch`, `xGather`):
- each bend's own angle and radius;
- new inputs: 45° bends in the downpipe (`i-dpb45`), 45° bends after it (`i-xb45`), bend centreline radius (`i-xbr`,
  blank = 1.5 D), and how the bends are made (`i-xbt`: mandrel, or pie cut with 4/6/8/10 pieces per 90°);
- the pair factor applies;
- the row names the bends, K, spacing and factor.

The pair factor also applies to the first method's runs (`chargeSide` with `series:true`) and to the turbo manifold's
runner bends.

Cones: `tsStep` now returns `KconeHi` for widening cones under 20°. This is Rennels × the ASHRAE 4-1 ratio (1.73 / 1.63 /
1.41 / 1.26 at 10 / 12 / 16 / 20°; 10°'s ratio is used below 10°, where 4-1 has no value). It is shown as the upper end
in the march's cone row and in the charge side's step table. The central value is unchanged.

**Not applied (owner decision):** the intake tube (`calcIntake`) and the charge pipes (`chargeSide` without `series`).
Their losses feed the compressor's pressure ratio and t2, so every boosted figure on the page moves. The intake
breakdown now says how much it may read high.

**Left alone:** `crLoss`, the parity copy of `tools/.../chargeroute.py`.

Turbo four example: 0.22 kg/s (29.1 lb/min), 2 × 90° in a 600 mm (23.6 in) downpipe, 1.17 D apart. Bend K is 0.415
with the pair factor (1.62), against 0.512 summed in full.

### 4. Port-flow curves
- `CAM_LIB.ls1.flow`: the stock 241 head (heads.json `ls1-241-stock`, quality B, 28 in H₂O, pipe not stated). The wave
  model reads it when the LS1 is picked from the engine list with its own valve sizes.
- `CAM_LIB.ls7.flow`: an as-cast LS7-type head from an aftermarket maker's sheet. Quality B, depression not printed (28
  in H₂O assumed), labelled the closest sourced head and not the GM casting. The wave model reads it.
- `CAM_LIB.ls3.flowAlt`: the L92 head on a 4.155 in bore with a 2.5 in (63.5 mm) exhaust stub, with its no-pipe column.
  Stored only, because the solver reads `flow` only.
- `PORT_FLOW_PRESET`: the 5.7 Hemi Eagle (matches the 2009–23 5.7 presets exactly), the 5.7 Hemi 2003–08 (no preset of
  those years), the 427 L72 858 heads (close to the 1969 COPO L72 preset) and the 5.0 HO E7TE (close: the presets are
  1982–86, and E7TE is 1987–92). Each record carries its source, depression and pipe note. The existing LS3 and LT1
  curves gained pipe and quality fields.
- New 4-Stroke section **"Valve flow: measured curves and the type default"**:
  - what this build runs (a measured curve with source, depression, pipe and quality, or the type default with its caps);
  - a table of every engine with a curve and whether the wave model reads it;
  - a note when a preset's curve is stored but not read;
  - a warning on the E7TE that the default reads early iron 16–31 % high;
  - a warning for any pre-1990 two-valve preset with no curve.
- `CF_LD` table: captioned and headed as idealised textbook values.
- **Needs a code change in the solver path (the sound agent's area), so it is reported here and not done:** for the
  Hemi, 427 and 5.0 HO curves to run, `simFlowOf` must also look up `portFlowFor(VEH_CUR)`, or a "head flow curve"
  picker is needed. A second picker would choose `flowAlt`.

### 5. 4-Stroke basis and the Engine Simulator export
- `f-camat` gains "0.053 in (1.35 mm) lift (Harley-Davidson aftermarket cards)". `simSpec` already maps `'053'` to
  1.3462 mm. The cam-check message names 0.053 in.
- The export's check lift at seat events was a fixed 0.006 in. It is now `esSeatCheck()`:
  - the picked library cam's own seat basis (LS3: 0.004 in = 0.1016 mm; aftermarket cards from their `seat.at`);
  - else 0.006 in, said to be assumed.
- The file states it twice: "… at X mm (Y in) valve lift (basis)" and "Check lift: X mm (Y in)". The same two-line
  change is in `enginesim/export_es.js`, which es_ui requires to be identical.
- Tappet and valve lift are not told apart, as everywhere on the page (see the decisions below).

### 6. Back-pressure budget (Mufflers tab)
- New section **Back-pressure budget** (`mufBudgetParts`, `mufBudgetHtml`) and a new select **Tailpipe tip** (`m-tip`).
- The section sums:
  - pipe friction over the tab's whole length at its bore;
  - this tab's muffler (baffled, else plug, else chamber), or "not counted" with the reason;
  - the Cats tab's converters;
  - the tip.

  It works at the typed Mach, else at the Sound tab's engine at redline. Bends and the header are not counted (said).
- It states what the old 0.4 q term would have added.
- Budget table by engine type, each row with its source and a within/over verdict:
  - **Diesel** (preset group `diesel`): 10.3 kPa (1.5 psi) at the turbo outlet; 29–35 kPa (4.2–5.1 psi) with one-box
    after-treatment; generator sets 6.7–10.2 kPa. The lower end is used for the verdict.
  - **Turbo gasoline:** measured after-turbine systems of 4.8 / 6.2 / 13.1 kPa at 847–920 hp; a 2.0 L four's 9.8 → 19.5
    kPa after the converter for −0.3 % power.
  - **Naturally aspirated gasoline:** no maker limit found, and the "1.5–2 psi" rule has no engineering origin found;
    the high-overlap V8 test (10.3 kPa −5 %, 17.2 kPa −7 %); a small-engine maker's window of 6.5–14.0 kPa.
- Then the k 1–6 power-cost band (`bpPowerRow`), with a note on the turbo leverage.
- When a maker's cfm rating is typed, a ceiling row: Q = A√(2Δp/ρ), in cfm, L/s, lb/min and kg/s.

## Before and after

| Case | Before | After | Why |
|---|---|---|---|
| Default V8, Mufflers budget at redline Mach 0.26: pipe 3.48 + chamber 5.49 + 2 converters 1.87 kPa + tip | 12.78 kPa (1.85 psi) | 10.85 kPa (1.57 psi) | tip −1.94 kPa (−0.28 psi) |
| Turbo four, march: 0.22 kg/s, t4 780 °C, 60.2 → 72.9 mm cone, 600 mm downpipe 2 × 90°, chamber, 2.5 m tail, cooled | 5.42 kPa (0.79 psi), with the 0.4 q tip only | 3.97 kPa (0.58 psi) static; total 12.64 kPa (1.83 psi) | tip −1.45 kPa (−0.21 psi); the bend pair factor is in both figures |
| Turbo case A (450 hp, turboguide), static at the turbine outlet | +7.72 kPa (1.12 psi) | −1.21 kPa (−0.18 psi): below ambient; the page says so; balance at ambient | tip −9.21 kPa at tip Mach 0.57 |
| Turbo case A, first method | 39.30 kPa (5.70 psi) | 32.46 kPa (4.71 psi) | tip |
| Diesel preset (2019 Cummins 6.7 HO), Mufflers budget at redline Mach 0.14 | 5.98 kPa (0.87 psi) | 5.39 kPa (0.78 psi); within the 10.3 kPa turbo-outlet limit (52 %) | tip −0.59 kPa |
| Turbo K24 manifold loss while a valve is open | 6.93 kPa (1.01 psi) | 5.99 kPa (0.87 psi) | runner-bend pair factor |

## Tests

New test: `web/tests/flowfix_ui.js`, all pass, 12 s. It covers:
- tip 0 / 0.45 and the march's exit;
- the orifice element equal to `orificeK`, set against the Idelchik table;
- the pair factor table, three bends, the pie cut, bends as built, the cone's upper end;
- the curves on LS1 / LS7 / LS3 and the stored presets;
- the 4-Stroke section and the CF_LD label;
- the old-iron and E7TE notes;
- the 0.053 option;
- the LS3 seat check lift 0.1016 mm, the default 0.006 in, the exported file's check-lift line;
- the budget rows, the diesel limits and the rating ceiling.

Standing tests, run one at a time from web/, all pass:

| Test | Time | | Test | Time |
|---|---|---|---|---|
| consistency_ui | 10 s | | durability_ui | 12 s |
| bothunits_ui | 3 s | | traveller_ui | 9 s |
| jobs_ui | 27 s | | motocheck | 8 s |
| hearstep_ui | 29 s | | cam_ui | 10 s |
| advice_ui | 12 s | | camevo7_ui | 3 s |
| ux3_ui | 46 s | | portcam_ui | 7 s |
| presetfix_ui | 5 s | | turbofix_ui | 11 s |
| presetfix2_ui | 3 s | | intakefix_ui | 4 s |
| sourcefix_ui | 10 s | | designfix_ui | 9 s |
| | | | legalnoise_ui | 49 s |

ui_ui: see the addendum at the end.

Also run, all passing after the changes below: perfflow, turboguide, xflow, physaudit, baffles, es_ui, turbomani,
boostaudit, boostaudit2, boostaudit3, turboaudit, turbosize, turbolib, turbosim, b5, intakebend, chamber,
operatingpoint, project.

Not passing:
- easyflow_ui: 1 failure, "p3 assumption 1.5 × against 2 × boost". It fails the same way on the unchanged base. Its two
  units failures were fixed here: the bend reference now reads 4 in (102 mm), and "1938, K" is reworded.
- staleness_ui: 2 failures (Quick, Cats and Mufflers panel inputs not saved; a sound-estimate stale mark). See the
  addendum for the comparison with the base.

### Changed expectations (before → after, source)

| Test | Before | After | Source |
|---|---|---|---|
| perfflow_ui | chamber + tip = 1.06 kPa | 0.78 kPa; added: turndown 0.45 H | tip |
| turboguide_ui | hand tip 0.4 H | 0; first method 39.30 → 32.46 kPa; the in-use path checked with the turned-down tip (8.70 kPa); new checks: sub-ambient said and Use off | tip |
| xflow_ui | case A static 7700.128 → −1209.28 Pa; total 52380.10 → 47964.36 Pa; first method 39301.66 → 32455.32; steps 37083.22 / 36427.60 / 36377.42 / 7716.37 → 30722.91 / 30312.08 / 31269.76 / −1209.28 | — | tip. The "each change lowers it" check is now head, cooling and steps only: with no tip term, the compressible step raises it by 0.96 kPa |
| xflow_ui | Use button with the straight tip | Use button with the turned-down tip | tip |
| xflow_ui | baffle hand formula: contraction + expansion | orifice | holes |
| physaudit_ui | baffles 4.5 kPa | 8.06 kPa (1.17 psi) | holes |
| physaudit_ui | 23.6 kPa | 44.42 kPa, with the jet-Mach flag | holes |
| boostaudit2_ui | X7 141021.777 Pa | 138140.757 Pa | tip |
| boostaudit2_ui | X7 83212.416 Pa | 76832.513 Pa | tip and the two downpipe bends |
| operatingpoint_ui | legacy rows "Manifold loss … valve open" 1.01 psi, port pressure 17.01 psi | checked to fall (0.87 psi, 16.87 psi), the rest unchanged | runner-bend pair factor |

`tools/validation/boost/xflow.py` takes the same tip (0, or 0.45 with `tipK`) and the same pair factor. On
xflow_page.js and xflow_page2.js, before → after:
- static: 8e-3 (a small static figure) / 2e-5 → −6.5e-4 / −7.7e-4;
- total: 2e-4.

The in-test states of case A and X7 differ from those scripts' states, so those pins are the page's own values, and the
test comments say so.

## Handed to the sound agent
1. The wave solver's exit needs no change.
2. `simFlowOf` would need to read `portFlowFor(VEH_CUR)` (or a picker) for the stored Hemi, 427 and 5.0 HO curves, plus
   a selector for `CAM_LIB.ls3.flowAlt`.
3. For pre-1990 iron two-valve heads with no curve, the 2-valve exhaust cap of 1.10 (`HEAD_LAW.capEx2v` in `simSpec`)
   makes the default read high. The port-flow brief says about 0.70 would fit those heads.
4. The Sound tab's exhaust-valve note (`wsnd…`, about line 14288) is unchanged.

## Decisions for the owner
1. **Sub-ambient turbine-outlet static.** With a straight tip, a fast 60 mm outlet cone into a 73 mm pipe can recover
   more than the parts lose. Case A reads −1.2 kPa. Should the turbine balance use a negative p4 (more expansion), or
   keep ambient (now: ambient)?
2. **Bend series factor on the intake tube and the charge pipes.** It is not applied because it moves every boosted pin.
   Applying it lowers the default intake's bend loss by about 28 % for two close bends.
3. **Even spacing of bends** when only a count is known. The alternative is a typed spacing.
4. **Tappet against valve check lift.** The LS3's 0.004 in is tappet lift. On a 1.7 rocker it is 0.0068 in at the
   valve. The page uses the number as is everywhere.
5. **LS7 curve.** It comes from an aftermarket as-cast head (2.250 in intake valve against the stock 2.205 in), and its
   depression is not printed. Keep it, or run the LS7 on the default?
6. **The 1985 5.0 HO preset.** The E7TE curve is for 1987–92 heads. Accept it as close, or flow the actual castings?

## Files
- `web/index.html`
- `web/tests/flowfix_ui.js` (new)
- `web/tests/perfflow_ui.js`, `turboguide_ui.js`, `xflow_ui.js`, `physaudit_ui.js`, `boostaudit2_ui.js`,
  `operatingpoint_ui.js`
- `tools/validation/boost/xflow.py`
- `enginesim/export_es.js`
- `PROGRESS.md`

## Addendum: the last runs
- **ui_ui** (run once at the end, about 20 minutes): 311 passes and 1 failure. Every "nothing lost" wording check
  passed, so no gone-on-purpose entries were needed. The one failure is a contrast reading on the K24 journey's Intake
  tab: an existing material-source link in a warning note reads 4.43:1, against 4.5 needed. No colours or that note were
  changed in this round. Whether it also fails on the base was not checked (one ui_ui run fits the time).
- **staleness_ui:** the same 2 failures as the unchanged base (unsaved Quick, Cats and Mufflers panel inputs; the sound
  estimate's stale mark). None of this round's inputs are among them.
- **specparity_ui:** 28 checks passed (26 specs, 40,946 numbers compared). The run was then stopped at its 560 s limit.
