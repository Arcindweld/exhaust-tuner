# Usability round two, 2026-11-24 (branch agent120/ux3)

Follows docs/USABILITY_AUDIT_2_2026-11-24.md (its finding and change numbers are used below) and
docs/USABILITY_ROUND1_2026-11-23.md. Goal: a fabricator can use the page "without learning a bunch of stuff".

The wave solver, everything it calls, the Sound tab, playback and the stationary street-test computation were **not
edited** (another agent owns them); the Quick tab only reads the street-test functions (`legalCtx`, `legalSpl`,
`legalLevel`, `legalVerdict`) and starts its run (`legalRun`). fusion-addin/ was not touched. What those areas need is
under "For the sound agent". Screenshots are in the session scratchpad folder `ux3/` (not committed).

## In plain words: what is different

1. **"Will it pass the street test?" is answered on the Quick tab.** A "Street test" tile sits with the key figures and a
   "Street noise test" section below the drone check. Until the check has run for *this* build it says "Not checked
   yet" with one button ("Check the street test (about 30 s)"); it never shows a pass it has not worked out. A result
   from an earlier version of the build is not shown as this build's. Beside the result: what real cars of that kind
   read on the same test (stock V8 cars: median 88 dB(A), most 78 to 94; classic US V8s 85, 70 to 94; sixes, fours and
   motorcycles from the same register data, measured) and the plain caption that the model currently reads high for
   stock-type systems. When the result is "likely over" (or "near"), a list of fixes in order of measured effect: packed
   resonator, converters, a quieter muffler type (one tap sets How loud a step quieter), turned-down tips, a longer
   case. Each opens the Options card that holds the measured figure and its source; nothing is copied.
2. **One cruise RPM for the whole job.** "Highway cruise RPM" is on the Quick tab in Simple mode, with a line saying
   where the figure came from (your figure, the gearing under Cabin drone, the vehicle's typical value, or a typical
   value) and "check your tach at 65 mph (105 km/h)". Typing cruise on the Sound, Intake or Cats tab, or in the target
   search, changes it for every tab. Entered gearing beats a preset's typical value; a typed figure stays, with the
   gearing's figure offered as "Use 2,127". The drone check now states its inputs: cruise and its source, cylinders, how
   each pipe is fed and the firing gaps, and the sum (2,800 ÷ 60 × 1.5 = 70 Hz). The Mufflers tab says what tone and
   pipe length it designs for; a length nobody entered is called "an assumed example, not your car's", with a button to
   the Quick tab's Exhaust length.
3. **Headers warnings reach the build sheet.** The checks that change what you buy or how you build (port flange bolts,
   V-band clamp, rigid-tie restraint, leg flexibility, 304 above 800 °C, wrap, flange step, collector straight against
   the rule of thumb) are listed at the top of the build sheet with threshold, source and how sure; the order list asks
   for a high-temperature V-band and adds a fastener line with the grade it needs; the torque table says "not class 8.8
   or 10.9 at this heat"; the traveller has a "Before you build" table to tick, in the copied text too. The Headers tab
   shows a count badge (5 on the classic Camaro).
4. **Motorcycles.** No "banks" on a twin: the collector line speaks of the crank's own off-beat gaps. No car-cabin drone
   section on a bike; the traveller says "on the bike". The street section opens with the rule for a motorcycle where it
   is registered (California: the EPA label rule, VC 27202.1, and "California's referee does not test motorcycles", the
   J2825 figure named as a reference; another US state: J2825 where adopted, federal label; EU/UK: R92 plate + 3 dB(A)).
   "How loud" now changes the can volume the build asks for (Stock quiet: at least 10 × the displacement; Moderate: 6 to
   10 ×; Aggressive and Race: under 6 ×) and says plainly that the model hears the same can whatever is picked (cause
   below).
5. **"Is this legal?"** One button on Quick (Before you build, and the street section) and on Options opens the Cats
   tab's legal check, unfolded, with the vehicle's model year and the zone of the build filled in (a full system starts
   ahead of the converters; a cat-back or axle-back after them). The model year decides what is asked: a car built
   before 1975 gets no converters or OBD-II sensor bungs on its build sheet (one wideband bung instead), "Before you
   build" gives the California Smog Check exemption with the tampering-law caveat, and the legal check does not ask for
   converter position or downstream sensor; a "Came with catalytic converters" choice overrides the year. The converter
   line on the build sheet now says where a converter may sit (within 3 in (76 mm) of the factory one, 13 CCR 2222(h))
   instead of reading as an invitation to move it. Information, not legal advice; nothing advises removing equipment.
6. **Finding your way.** The tab strip follows a job: Start (Quick, Options) · Exhaust parts in flow order (Headers,
   Crossover, Cats, Mufflers) · Hear and check (Sound) · Order and fit (Parts, Hangers) · More calculators (4-Stroke,
   2-Stroke, Intake, Boom tubes). Each tab opens with one plain line saying what it is for and what to do first. On
   every tab but Quick the vehicle picker is one line ("Vehicle: 1967–69 Chevrolet Camaro SS 350 (L48) · change"); the
   Simple-mode sentence shows on Quick only. Start here links to Options ("Or start from what you want to change").
   Parts opens at the build's pipe size with "Show every size". At touch widths every field and button is at least
   44 px tall (was 40); no text that carries meaning is under 12 px (traveller notes, hanger tables, badges, tile units).
   Deep links (#sound and the rest) and every element id are unchanged; only the strip's order changed, not `TABS`.
7. **Add-in answers.** The page words the add-in 4.26 answers itself: busy ("Not started: Fusion is still busy with
   another job, building the fabrication jig…"), an Assembly design ("Nothing was built… Switch to a Hybrid design (File
   > New Design; Document Settings should say Hybrid) or a Part design"), and a job ended by its design or by stopping
   the add-in ("The job ended before it finished… Parts it had already built may still be in that design: check its
   timeline"). The add-in's own words follow in brackets. "Nothing partial is left" now appears only after a Stop pressed
   on the page. Outside Fusion each tab's Fusion block says in one line why the tools are missing and what they would do.
8. **From the ranked list:** the H-pipe tube is one cut length on Quick and Crossover (outside to outside, 3.5 in
   (89 mm) on the default page; the Crossover tab also shows the inside-to-inside gas path), Quick and Mufflers tiles
   carry a confidence word ("rule of thumb", "maker's flow rule", "formula, not measured on a car", "model"), the order
   list names the pie-cut calculator where bends are left to the builder, and a silencer card no longer reads
   "outlet ?".

## Where it is (web/index.html)

| Item | Functions and ids |
|---|---|
| 1 | `qLegalSec`, `qLegalTile`, `qLegalState`, `qLegalKey`, `qLegalSync`, `QLEG_REAL`, `QLEG_FIX`; `#q-legal`, `#q-legal-run`, `#q-legal-fix`, `#q-legal-real`; buttons `data-qloud`, `data-optcard`, `data-optgoal`; test hook `window.__qlegal` |
| 2 | `QCR`, `cruiseSrc`, `cruiseFromHtml`, `droneInputs`, `mufDesignFor`; `#q-cruise-from`, `#q-drone-in`, `#m-for`, `#m-for-len`; `buildSync` sets `TGT.opt.cruise`; `quickTargets` writes `i-cruise`; hook `window.__cruise` |
| 3 | `DUR_BUILD`, `durBuildList`, `durBadge`, `durBuildHtml`; DUR_LAST rows carry `thr`, `src`, `conf`, `U`; `#q-dur`, `table.jobd`, `#tab-headers[data-count]` |
| 4 | `bikeLoudTxt` (`#q-bikeloud`), `qLegalBikeRule` (`#q-legal-rule`, `#q-legal-where`), the collector sentence in `renderQuick` |
| 5 | `EPA_CAT75`, `emisCats`, `emisNoCatsTxt`, `legalOpen`, `data-legal`, `#o-legal`; `EMIS_UI.cats`, `yearOwn`, `zoneOwn` |
| 6 | `TAB_INTRO`, `tabIntro`, `vSumText`; `#tabintro`, `#vsum`, `#vsum-x`, `#start-opt`, `#p-fbuild`, `#p-all`, `PARTS_SIZE_OWN`; CSS `--hit:44px` at touch widths, `small{font-size:max(12px,.85em)}` |
| 7 | `fxAnswer`, `FX_JOB_WORDS`, `FX_STOP_TXT`, `FXJOB.userStop`, `fxOffline`, `fxOfflineFill`; FHOST keeps the round-two answers |
| 8 | `figConf`; Crossover `xCut`; the outlet text on part cards |

Screenshots (scratchpad `ux3/`): before_{quick,headers,sound,options}_{400,1440}; after_{quick,headers,sound,parts,
options}_{400,820,1440}; i1_unchecked_400, i1_result_400, i1_quick_1440; i3_sheet_400, i3_badge_1440, i5_legal_1440.

## Tests

New: `web/tests/ux3_ui.js` (parts street, cruise, durab, moto, legal, nav, misc; `node tests/ux3_ui.js index.html
[part]`; about 45 s, the street part runs the wave model once). All pass.

Extended: `addinwire_ui.js` (busy, Assembly design in the job path and the direct call, ended_by document and stopped,
and the browser's one-line notes); all pass.

Standing tests, one at a time from web/: consistency_ui 13 s, bothunits_ui 4 s, jobs_ui 26 s, hearstep_ui 28 s,
advice_ui 12 s, presetfix_ui 5 s, presetfix2_ui 3 s, sourcefix_ui 9 s, durability_ui 12 s, traveller_ui 8 s,
motocheck 7 s, addinwire_ui 14 s, legalnoise_ui 46 s, targetpolicy_ui 135 s, target_ui about 450 s (after its one
changed expectation, below): all pass. ui_ui (about 9 min) passes at the end, after the expectations below; ux3_ui
(all parts) passes in 39 s.

## Changed expectations

| Test | Before | After | Why |
|---|---|---|---|
| ui_ui, tabs by keyboard | End lands on Options (`tab-opt`) | End lands on Boom tubes (`tab-boom`) | the strip now follows a job; Boom tubes is last, under More calculators |
| ui_ui, words kept | "blank" on Quick | in `UX3_GONE` (commented) | the label "Cruise RPM, blank for typical" became "Highway cruise RPM" with a line under it |
| ui_ui, words kept (all tabs) | the picker drawn open | `__expandAll` also opens the picker (`body.vopen`) and shows Parts at every size | the picker is one line behind "change", not removed; Parts opens filtered |
| target_ui, the firing-tone line | "cruise 2,000 RPM → 133 Hz" (the target panel's own default) | "cruise 2,200 RPM → 147 Hz" | the target search's cruise is the project's (audit change 17) |
| ui_ui, words kept on Crossover | "5in" (a textContent join of 3.6 in) | in `UX3_GONE` | the tube length is the cut length, 3.5 in, as on Quick |
| ui_ui, words kept on Parts | the count line's "(the first 300 are shown; narrow by brand, size or search)" | in `UX3_GONE` | Parts opens at the build's size, under 300 cards; the other sizes stay in the page, hidden, until "Show every size" |
| Quick build sheet, pre-1975 car | converters and 2 OBD-II bungs per side | none; one wideband bung per side, with the reason and source | EPA timeline: first-generation converters 1975; brief §1.6 "n/a if no cat fitted originally" |
| Quick cruise with a preset and gearing | the preset's typical value | the gearing's figure | gearing is the car's own; advice round's intent |
| Crossover tab "Tube length" | S − inside diameter (3.6 in) | S − outside diameter (3.5 in), the cut length; the gas path shown beside it | audit change 20; `CROSS_LAST.tube` (sound path) unchanged |
| Legal check zone | stays "after" unless changed | follows Quick's "What are you building" until set on the Cats tab | a full system starts ahead of the converters |

No physics or source figure was changed. Nothing sourced lost its source or confidence word; no warning was removed
(the durability rows are copied to the build sheet, not moved off the Headers tab).

## For the sound agent (not edited here)

1. **Street test panel (Sound tab, `legalHtml`).**
   - For a motorcycle it opens with the car rule. Use the Quick tab's order: `qLegalBikeRule(C,lim)` returns the region
     rule (it reads `EMIS_UI.where`) and can be called at the top of `legalHtml` when `C.bike`.
   - Under "Likely over"/"Near the limit" add the fixes: `QLEG_FIX` and the `data-optcard` buttons work on any tab.
   - Put "the model reads high for stock-type systems" in the verdict line and show the real-car band (`QLEG_REAL`,
     `qLegalClass(C)`).
   - `LEGAL.res` is shown whatever the build has become since. Tag it as the Quick tab does: compare `LEGAL.res._qk`
     with `qLegalKey(legalCtx())` (the capture listener already tags runs started from `#legal-run`), and show "not
     checked for this build" otherwise. The 92 dB(A) idle figure is not computed.
2. **Drone readout (Sound tab tiles).** The tiles now agree on the tone (both 1.5× at the project cruise: 70 Hz on the
   classic Camaro, 55 Hz on the default page). They still disagree on the verdict: "Drone near cruise" comes from `s-len`,
   which is the example 102 in (2,591 mm) unless the Quick tab's Exhaust length is entered (`quickTargets` writes `s-len`
   only then). On the default page that gives "Likely" from the 4× tone crossing the pipe's resonance at about 2,093 RPM
   (140 Hz), a different tone from the one named in the tile above. To agree: when `s-len` is still `BL.init`'s example
   (not in `BL.nb`, not touched), say "Pipe length assumed (102 in, 2,591 mm): drone not checked" instead of
   Likely/Clear, name the order and Hz of the drone found, and offer the same "Go to Exhaust length" button (FIX_RULES
   already matches "Enter the real head-to-tip length on the Quick tab").
3. **Bike loudness reaches nothing the model hears.** Every bike silencer in the parts list at 2 in is a packed can rated
   "Aggressive"; Quick ranks by type, which is "moto" for every How loud, so `wsndAutoSys` takes `r.parts[0]`, the same can
   (MT-07: Lextek OP1 for Stock quiet, Moderate and Race). Options: size the bike can in `wsndAutoSys` from the volume rule
   (`bikeLoudTxt`'s 10 × / 6 to 10 × / 6 × of the displacement) when no part matches the loudness, or add bike silencers
   of other loudness ratings to the parts data. Then add a test: Race reads louder than Moderate on a bike.
4. **Quick preview.** Offer a cruise preview (one steady run at `cruiseSrc().rpm`, the project cruise) beside the
   full-throttle one; put "Left out of this preview: the H-pipe" (the crossover) in the first line of the message, or
   include the crossover; the caption "(from the Quick build (Fill in every tab))" in `wsndAutoSys` `out.from` is still
   stale.
5. **Progress labels and times.** `progSet(... name: Ss.some(S=>S.dead&&S.dead.length) ? 'Hear a misfire' …)` labels
   "Hear my exhaust" as "Hear a misfire" when any idle variant has a dead cylinder; "(4 designs × 1 speeds)" against
   "34 runs"; put the expected time on the "Hear my exhaust" button.
6. **Target sound panel.** V8 words on a twin ("banks", "true duals", "A crossover joins the banks"): branch on
   `e.banks&&e.banks[0].length>=2` as `renderQuick` now does. The cruise field now follows the project (`TGT.opt.cruise`
   is set by `buildSync`; a value typed in `#tgt-cruise` becomes the project's). Lead units with plain words (change 15),
   group the named targets into sounds and checks (change 16), and fix "Confidence: high (one bike)".
7. **Sound tab's cruise field** (`s-cruise`) now follows the project and typing in it changes the project's figure; no
   change is needed there, but `soundParams` readers should expect it to move when gearing is entered on Quick.

## Decisions for the owner

- **Model-year cut-off for converters.** The build uses "before 1975: none" from the EPA timeline (1975:
  first-generation converters built). Some 1975–76 cars had none; the legal check's "Came with catalytic converters"
  overrides it. Is 1975 the right default, or should every pre-1976 car be asked?
- **Bike silencer volume by loudness** (10 ×, 6 to 10 ×, under 6 × the displacement) is the industry rule of thumb read
  three ways; is that mapping how you would size a can for each loudness?
- **Tab order.** Hangers is under "Order and fit" after Parts, and Intake and Boom tubes are under "More calculators".
  Move them if your jobs run differently.
- **The street verdict on Quick** shows "Likely over" for the default-type builds until the sound agent's calibration
  lands, with the caption. Hide the tile until then, or keep it honest as it is?
- Left from the audit's list in this area: change 24 (repo file paths in first info boxes, e.g. the Cats tab's open
  frontal area note) and the engine pick-lists that mix car and bike engines (about 90 entries each).

Commit attribution: the commits end with the session's attribution lines from the system reminder (Co-Authored-By:
Claude Opus 5.5); the task brief asked for a different model name in that line.
