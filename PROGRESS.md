# Usability round two (branch agent120/ux3)

Brief: make the page usable by a fabricator without learning a lot, from docs/USABILITY_AUDIT_2_2026-11-24.md.
Another agent owns the wave solver, the Sound tab, playback and the stationary street-test computation; fusion-addin/
is not ours. Screenshots in the session scratchpad ux3/ (not committed).

| # | Item | State |
|---|---|---|
| 1 | Street-build dead end: Quick shows the street test, fixes in order of effect | done (qLegalSec, qLegalTile; ux3_ui street) |
| 2 | One cruise rpm; drone frequency with its inputs | done (cruiseSrc, droneInputs, mufDesignFor; ux3_ui cruise) |
| 3 | Headers durability warnings reach the build sheet | done (durBuildList, durBadge; ux3_ui durab) |
| 4 | Motorcycles: wording, rule, loudness choice | done (bikeLoudTxt, qLegalBikeRule; ux3_ui moto) |
| 5 | Legality in one place | done (legalOpen, emisCats, data-legal; ux3_ui legal) |
| 6 | Finding your way: tab order, intros, picker, sizes | done (ux3_ui nav; ui_ui fixes) |
| 7 | Add-in answers | done (fxAnswer, fxOffline; addinwire_ui round-two cases) |
| 8 | Remaining audit items in my area | done: #19 pie-cut named, #20 H-pipe cut length, #22 tile confidence words, broken #8 outlet; #24 left |

## Notes
- Item 1: Quick 'Street noise test' section + 'Street test' tile. Runs legalRun (Sound tab code, read-only); runs tagged with a build key at click time (capture listener on #legal-run and #q-legal-run). Screens i1_unchecked_400, i1_result_400, i1_quick_1440.
- Item 2: q-cruise in Simple mode ('Highway cruise RPM'), source line under it; typed on Sound/Intake/Cats/target = project's; gearing over preset typical; TGT.opt.cruise set in buildSync. Sound tab drone tiles still use s-len 102 in when Quick length blank -> for the sound agent.
- Item 3: DUR_LAST rows carry thr/src/conf/U; Quick build sheet top note, order list grades (V-band, fastener line), torque note, traveller table + copied text; Headers badge via data-count ::after. Screens i3_sheet_400, i3_badge_1440. jobs_ui job 8 caught stale units -> durBuildList re-renders Headers when units changed.
- Item 4: cause of Moderate=Race on a bike: every bike silencer in the parts list at 2 in is the same (packed, rated Aggressive); Quick ranks by type, which is 'moto' for every loudness, so wsndAutoSys gets parts[0] = same can. Fixed visibly in Quick (can volume per loudness, said the model hears the same can); the sound-path fix (a can sized by the volume rule) is for the sound agent / owner.
- Item 5: 'Is this legal?' buttons (Quick: Before you build + street test; Options: #o-legal). Model year from the preset into EMIS_UI.year; pre-1975 -> no converters (EPA timeline 1975 first-generation converters; web source added); 'Came with catalytic converters' select for <1976. Zone follows q-scope unless set on Cats. Screen i5_legal_1440.
- Item 6: nav reordered (Start: Quick, Options; Exhaust parts in flow order: Headers, Crossover, Cats, Mufflers; Hear and check: Sound; Order and fit: Parts, Hangers; More calculators: 4-Stroke, 2-Stroke, Intake, Boom tubes); TABS object order unchanged. #tabintro line per tab (TAB_INTRO), #vsum summary + change on non-Quick tabs, tabcap on Quick only, Start step 2 link to Options, Parts filtered to build size (PARTS_SIZE_OWN), --hit 44 px at touch widths, small >= 12 px, .tag 12 px, .fv small >= 12 px. Screens after_*_{400,820,1440}.
- ui_ui run 1: keyboard End now tab-boom (expectation updated), 'check it below' link made a 44 px linkbtn, picker words hidden behind 'change' -> __expandAll opens the picker (body.vopen); 'blank' (old cruise label) in UX3_GONE.
- Item 7: FHOST resolves busy/design_intent/ended_by answers; fxAnswer words them; 'nothing partial' only after a Stop pressed here; .fx-off line on each fx-<tab> host, hanger and mount panels outside Fusion.
- ui_ui run 2: Parts words (filtered by size) and 'Show the full engine notes' (fit ran while folded) -> expandAll shows every size; resize event after opening the picker.

- Standing tests all pass one at a time; target_ui expectation 2,000 -> 2,200 (project cruise); ui_ui passes after UX3_GONE (quick blank, crossover 5in, parts count words) and the keyboard End change. Round doc written.
