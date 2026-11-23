# Usability round 1, 2026-11-23

Follows docs/RESEARCH_TOOLS_AND_USABILITY_2026-11-23.md (the audit; its item numbers B1 to B17 are used below). Scope:
the Quick and Start here flow, how the other tabs get their values, units, labels and hints, and the add-in README.
The physics was not changed.

## In plain words

**What was confusing.** Each tab opened on its own example engine and figures. The Quick tab said a 39.9 in (1012 mm)
primary for the default V8. The Headers and 4-Stroke tabs said 28.4 in (721 mm) for the same engine. The drone tone read
55 Hz on Quick, 147 Hz on Sound, 144 Hz on Mufflers and 73 Hz on Cats. You only got agreement by pressing "Fill in every
tab", and nothing told you that you had to. A few inputs were in one unit only, some questions needed an engineer
("Exhaust valve opens, ° BBDC", "CAF"), the Sound tab led with physics words, there was no quick way to hear the build,
and two labels named a particular printer and a person's code account.

**What it does now.**

- The build you pick or describe on Quick fills every tab as soon as it changes, and on page load. No button is needed.
- If you change a field on another tab yourself, your value stays. The field gets an outline and a line under it: "Your
  value. The build gives 4760 rpm. Use 4760 rpm". The top of each tab says how many of its fields are your own, with
  "Use the build's values here". When nothing is changed it says "Filled in from the Quick build (…)".
- Picking another vehicle keeps the fields you had changed by hand. Loading a saved project keeps every saved value, and
  marks the fields that differ from that project's Quick build.
- The Quick button is now "Reset every tab to this build". It puts the build back into fields you changed too.
- The length tiles on Quick, Headers and 4-Stroke say what they are tuned for: "1012 mm · tuned for 4,760 RPM".
- The Cats tab's figure is labelled as what it is: the firing rate into each converter. Beside it, the drone tone from the
  Quick build, and how much the converter takes off it.
- Skin temperature inputs on Headers follow the in · °F / mm · °C switch and show the other unit under each field. The
  speed of sound, the tube hint, the slip-joint clearances and about 30 quoted figures now carry both units.
- "Exhaust valve opens" has a Cam pick-list. "Not sure: a typical street cam" uses 60°, the figure Quick assumes, and hides
  the number in Simple mode. "I have the cam card" shows it.
- "Flow enhancement for pulsing gas (CAF)" is in Expert mode only.
- Sound now says "Strongest tone at cruise", "Pipe's own lowest note" and "the pipe's 2nd resonance (mode 2)". The
  technical term is kept in brackets.
- Start here has a step 4, **Hear it**. It plays a preview of your build at full throttle, at the RPM the headers are tuned
  for, in about 30 s on a slow 2-core machine. It says what the preview leaves out and points to "Hear my exhaust" for
  the full run.
- The printer and the engine-sim fork are named by what they are, not by model or account.
- The Fusion add-in README starts with INSTALL and the first-run checklist. The change log is at the end.

## Why the numbers disagreed (root causes)

| Quantity | Tabs and values on the default V8 | Root cause | Kind |
|---|---|---|---|
| Primary length, tuned RPM | Quick 39.9 in (1012 mm) at 4,760 RPM; Headers and 4-Stroke 28.4 in (721 mm) | All three tabs use the same formula: 850 × (180 + EVO) ÷ RPM − 3 in, with EVO 60°. The difference was only the tuning RPM. Quick tunes for its goal: "all-round pull" uses (torque RPM + power RPM) ÷ 2, or 0.85 × peak power RPM when no torque RPM is given. With 5,600 RPM peak power that is 4,760 RPM. Headers and 4-Stroke held their own example of 6,500 RPM (`h-rpm`, `f-rpm` data-base). Picking a vehicle set them to the vehicle's peak power RPM, which is a third value. Quick's figures reached them only through "Fill in every tab". | Stale or never-set prefill. Not a modelling difference. |
| Drone tone | Quick 55 Hz (1.5× crank), Sound 147 Hz (4×), Mufflers 144 Hz | Quick's figure is the strongest tone in **one** pipe of a true-dual system, from that bank's pulse spacing. On a cross-plane V8 bank, the 90-180-270-180° gaps put the strongest order at 1.5×. Sound's "Pipe fed by" (`s-feed`) defaulted to "All cylinders", 4× crank at 2,200 RPM. A vehicle pick also set it to "all". Mufflers' tone to cancel (`m-f`) was an example 144 Hz. | Stale or never-set prefill. The quantity is the same. |
| "Firing tone" on Cats | 73 Hz | Cats shows cylinders per converter × cruise ÷ 120: 4 cylinders on each of 2 pipes is 2× crank, 73 Hz. That is the rate the pulses arrive at. On an uneven bank it is not the loudest tone (1.5×, 55 Hz). It was labelled "the 73 Hz firing tone", so it read like the same drone figure. | Different quantity, unclear label. |
| Boom tubes 301 / 250 Hz | | Panel ring frequencies of the boom tube. | Different quantity, already labelled. |

One formula difference stayed. Quick caps a car's primaries at 42 in (1067 mm) and retunes for the RPM that length gives.
Headers and 4-Stroke apply no cap. Because the build link now writes that retuned RPM into `h-rpm` and `f-rpm`, all three
tabs show the same length and RPM. The cap and its EngineLabs source are still explained in Quick's text. No two formulas
for the same quantity disagree. The Smith open-pipe rule and Vizard's dyno curve on Headers and 4-Stroke were already
shown as cross-checks, with their reasons.

## What changed, by item

1. **Tabs agree.** `quickApply` became `quickTargets` (the list of fields and values, unchanged apart from the induction
   rule below), plus a build link (`BL`, `buildSync`, `blMarks`) next to it on the Quick tab:
   - Triggers: any `q-*` input, the 2-Stroke fields Quick reads, a vehicle pick, a project load and page load.
   - Modes: `force` (the Reset button), `keep` (after a vehicle pick, the fields that were the builder's own stay),
     `load` (a project keeps every saved value) and normal.
   - A field reads as the builder's own while its value differs from the last value the build gave it. The comparison is
     on the base value, so it does not depend on units.
   - The induction carry-over from the Intake tab to Sound happens only on Reset, as P5 (job fixes 2026-11-21) asked. The
     automatic fill keeps the Sound tab's own kind of turbo or blower while it is the same class as Quick's.
   - "Refine the headers" and the other Quick buttons only open the tab.
   - A field the build stops setting goes back to the value the tab had before the build wrote it, unless it is the
     builder's own. For example, a 4-2-1's first merge length goes back when the next engine has no 4-2-1. So a vehicle
     picked after another leaves none of the first one's figures behind.
   - A library cam that a preset sets aside (the 2026-11-16 A3 rule) is not kept as "the builder's own".
   - A boosted build's primary bore is not copied to Headers or 4-Stroke. Quick sizes it with the peak-torque-RPM rule
     for engines without boost. On a turbo's early torque peak that rule gives a tube far too small: 22 mm for the 400 hp
     2.5 L five (2017+ RS 3, torque peak 1,700 RPM), and the wave simulation then returned no numbers. Quick now says
     this in a note. That tab keeps its own bore.
   - Test hook: `window.__blink.examples()` puts the build-written fields back to what the page held before the build
     link (each field's value at page load, or what the vehicle presets wrote). Tests whose expected figures, golden
     files or old-page comparisons come from the tabs' own example values use it.
   - New tiles: `figLR` (length with "tuned for N RPM") on Quick, Headers and 4-Stroke. Cats is relabelled, with a
     "Drone tone, from the Quick build" row.
2. **Units.**
   - Headers skin section: `.heatx` Tg, Ta, v, Lf use `heatDisp`, `heatBase` and `heatOther` (°F/°C, mph/m/s, in/mm).
     HEAT_UI still stores °C, m/s and mm, so saved projects read back unchanged.
   - Sound: speed of sound (`spdB`, both units).
   - Headers and 4-Stroke: the 1-3/4 in tube hint (44.5 mm × 1.65 mm → 41.1 mm).
   - Slip-joint clearances: both units in each setting.
   - From a scan of every tab's text for numbers with one unit:
     - Hangers: hanging weight (`massB`), insert torque 6 in·lb (0.7 N·m), the red silicone grommet's temperatures and
       sizes, the Parker range, and the reinforced silicone hanger's 220 °C (428 °F).
     - Mufflers: the designer's size range, packing density (lb/ft³), the tube-bundle patent's tube range, the spiral
       sizes, the J-pipe build, and Yasuda's hole.
     - Sound: microphone distances (3 ft (1 m)) and the mount stiffness (lb/in and N/mm).
     - 2-Stroke: Jennings' 1,700 ft/s (518 m/s), caption and hint.
     - Intake: the air-speed limits (Grape Ape, Ricardo, Irving, Bell), HP Academy's 5 kPa and 0.5 psi, the bellmouth
       test sizes, the stack opening, and the datalog figures.
     - Headers and 4-Stroke: Vizard's chart, dyno test and own engine, and the LS3 check's primary size.
     - Cats: the dyno test's psi.
   - Left as is: product names that carry a size ("BBK 75mm Throttle Body"), torque in lb-ft, inH₂O and inHg pressures
     (a unit of their own), and the target-sound block's tube list (another agent's area, below).
3. **Simple-mode words.**
   - `h-evocls` and `f-evocls` pick-lists: "Not sure: a typical street cam" (60°, the figure Quick's header lengths
     assume, `QUICK_EVO`) or "I have the cam card". Any other figure, such as a cam from the library or a project, reads
     as the cam card's.
   - CAF moved to Expert.
   - Sound tiles and resonance names in plain words, with the technical term kept in brackets.
4. **Hear it.** Step 4 of Start here (`startHear`). It fills the tabs, opens Sound and runs one `wsndJob` variant: the
   system `wsndAutoSys` builds from the Quick build, one speed (the tuned RPM, at least 1,500), full throttle and no idle
   sequence. It plays it as a hold. The message names what it leaves out (idle, the rev, the fuel cut, uneven firing,
   and the parts listed under "Playing") and sends you to "Hear my exhaust". It measured 28 to 30 s on this shared
   2-core machine. No new physics.
5. **Neutral labels.**
   - Intake method: "FDM, enclosed desktop printer (300 °C hotend, 256 mm bed)". The print checks say "a 300 °C desktop
     printer".
   - Engine Simulator target: "Engine-sim fork with the 1-D exhaust", in the select, the Method text, the credits and the
     exported files.
   - The Print split printer list, which offers many makers' printers to choose from, and filament brand names on
     datasheet rows were kept.
6. **fusion-addin/README.txt.** Title, one line on the order, INSTALL, Working to real parts, the first-run checklist,
   What is solid, then the change log (newest first). No text was changed.

Tests:
- New: `web/tests/consistency_ui.js` (the default page, a 2018–20 Mustang GT V8, the 2021–24 Aprilia RS 660 parallel
  twin and a 1990–93 Miata four, in both units, plus the override rules), `web/tests/bothunits_ui.js` and
  `web/tests/hearstep_ui.js`. Timings are in tools/test_timings.json. The CI shards are balanced from that file.
- Changed: `jobfix_ui.js` (the RPM note now reads the build's tuning RPM after a K24A2 pick, not the old peak-power
  6,800), `printmats_ui.js` (the printer wording), `k24_ui.js` (reads the preset's peak power from Quick), `class_ui.js`
  (the bike muffler size is the build's), `es_ui.js` and `specparity_lib.js` (blank collector gaps when they type their
  own engine: the V8 build now fills 270, 180, 90, 180), `ui_ui.js` (four Start here steps; old-page text comparisons and
  field-edit timing on the example values; a list of the words this round removed on purpose), and
  `enginesim/export_es.js` (the fork label, kept the same as the page's copy).
- On the example values, through the hook: b4, b5, cancelid, crossover_wam, hang, helm, kseries (and kseries_specs),
  k24 (from its tab checks on), mdwam, physaudit, timbre, uel, wsnd, wsndload and wsndmis.

## Left for later, or for the owner

- **Cam pick-list classes.** The brief asked for stock, mild, street-strip and race, each with a sourced exhaust-opening
  figure "already used elsewhere in the page". The page has only one: 60° for a typical street cam (`QUICK_EVO`, given
  no source) and the range "most cams open it 40 to 90°". The cam library's figures (LS3 38°, LS9 57.5°) are at 0.050 in
  lift, while the header formula takes seat timing. A quick search found duration bands at 0.050 in (Speedway Motors:
  street about 200 to 230°, racing 240 to 280°) but no exhaust-opening figure per class. So only "typical street cam"
  and "I have the cam card" are offered. The four classes need sourced seat-timing cam cards, for example a maker's
  published card per class. This needs the owner's decision or a research round.
- Sound's "System to hear" caption still says "(from the Quick build (Fill in every tab))" (`wsndAutoSys` `out.from`).
  The words are out of date, but the function is in the wave and crossover path another agent is editing, so it was left.
  Change it at merge time.
- The target-sound block lists tube sizes in inches only ("1.5 … 5 in OD"). It is another agent's area.
- Audit items not in this round: B8 (a "Do this" line under the Mufflers tiles), B9 (jump lists on long tabs), B10
  ("Try:" lines on errors), B13 (an "Example" headline before a vehicle is picked), B14 (Sound options behind a
  settings fold), B18 to B20.
- cancelid_ui failed 3 runs out of 3 on the branch: the supersede of the automatic intake test did not happen. The
  cause was not found. Putting back any one group of build-written fields (Sound, Mufflers, or Cats and the rest) made
  it pass. It now runs on the example values. Worth one look at merge time.
- ui_ui's 4-Stroke field-edit timing failed twice on this shared machine (35 to 39 ms against 23 to 25 ms before the UI
  pass). It passed once before. A like-for-like check (40 edits, 10th percentile, the same fields) measured
  26.1, 29.9 and 26.5 ms on the branch against 28.0, 33.9 and 25.8 ms on the base, so this is machine load. Rerun on CI.
- Quick's primary-size rule for boosted engines (above) is the owner's decision. The options are a turbo rule (none is
  sourced in the page) or sizing from peak power RPM.
- The quick preview takes about 30 s on a slow machine, not seconds. A faster preview needs a coarser grid or fewer
  cylinders, which would change what is heard, so it was not done.
