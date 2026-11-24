# PROGRESS (agent125/ux4, usability audit three)

Read-only audit of web/index.html at windows-app 8c953ca. Report: docs/USABILITY_AUDIT_3_2026-11-24.md.
Scripts and screenshots: session scratchpad ux4/ (not in the repo). common.js = helpers.

- [x] worktree + read audit two, round two, flow fix, sound round eight
- [x] first look (tabs, Start here) 1280/400 light/dark: no errors, no h-scroll; phone hides step hints still; tab strip grouped
- [x] A V8 street car (notes below)
- [ ] B 270 twin
- [ ] C target
- [ ] D build it
- [ ] E legal
- [ ] new items (street panel, drone tile, cruise preview, hear time, target caption, valve/three-pass, budget, Quick caption)
- [ ] broken checks (errors, 400 px overflow, stale)
- [ ] report + commit

## Notes A (Camaro SS 350, 400 px)
- pick: Choose from list focuses v-make; maker+car 2 picks; Exhaust scrolls to What you want; cruise field visible (2800, typical)
- Quick 6,455 words, 19,536 px tall on phone (audit2: 4,000 words, 13,200 px)
- street test from Quick 27.8 s: Likely over 103 dB(A) 98-109; real cars 85 (70-94); fix list present (4+ items, Options buttons, set How loud Mild)
- caption still says "model reads high for stock-type systems ... default build reads about 16 dB above"; round 8 says stock-like now reads 1.5 under; cause = default muffler
- repo path docs/RESEARCH_ABSOLUTE_LEVELS... in Quick street caption
- preview 16.2 s; cruise preview 23.4 s; message: "the head-to-tip length (102.0 in) leaves no room ... the pipe runs at 100 mm" (mm only, assumed length not said assumed) and "The H-pipe is in it." while bullet below says crossover "has to sit on the line pipe (3.9 in): left out" -> CONTRADICTION; also "line too short for the converter: left out" on a pre-1975 car whose build sheet has no converters
- Sound drone tile "Not checked / pipe length assumed 102 in" OK; with 150 in typed: Sound "Clear"; Quick gives lengths to avoid (collector-to-tip) but no verdict for the typed head-to-tip length
- Hear my exhaust (about 9 min) on button with caption first guess; preview message says idle part about 4 min
- build sheet: 5 Headers checks at top incl. Nimonic 80A bolts; collector straight 3.7 in vs 21 in rule still in Quick's own build
- Transmission pick-list "Not set (the 2,200 rpm guess)" while cruise shows 2,800 typical
- tab click keeps scroll position mid-page? (check)

## Notes B (MT-07, 400 px) [done]
- pick 3 (Type, Maker, bike); Exhaust 1; Quick no "banks" in build text (collector sentence fixed); "outlet ?" gone
- street from Quick: Moderate 75 dB(A) (70-81) Well under, 14.9 s; Race 79 (74-85) 15.3 s: now changes (fixed); stale after change: "Not checked yet ... earlier version" (good)
- BUT real bikes tile 93 (90-99) beside "Well under"; caption on Quick says "model reads high ... 16 dB above a stock V8 car" on a bike; round 8 says bikes read 12-17 dB LOW -> false reassurance
- Sound street panel: bike rule first (fixed) but car paragraph (95 dBA cars under 6,000 lb) still follows; verdict text cites the V8 stock-like check; repo paths (docs/..., validation/..., fusion-addin/README.txt)
- Sound "What this means for your build": "Drone is possible ... 140 Hz" and "Drone check: Minor risk" from the 102 in example while tile says Not checked; uses 2.37 in pipe (bike is 1.75); "Two notes on true duals" in jump list on a bike; "Resonator for 60 Hz"
- bike traveller: "Drive cycle done; monitors ready", customer sheet "California Smog Check" on a motorcycle

## Notes C (target) [done]
- section is 11th of 13 on Sound; named list now in optgroups (checks in "Limits and checks" group, still same picker, "(not searchable)")
- describe still in phon; card confidence "high, but from one car only, phone audio, rpm inferred"; developer text "pass 2: docs/SOUND_VIDEO_CHECK... reading B ... order keys may be off by a factor of two"; sources name repo files
- V8 Camaro, Quick depth: no nx error; 106 s and 0 designs tried, progress "the design you have now · 0 %", no time left shown; Cancel 0.25 s, "Stopped... kept"
- twin: first 3 designs at ~50 s; ranked short-run list appears; msg says "3 designs tried (3 of 20)" while list says "17 designs tried (17 of 20)" -> contradiction
- after Cancel, "Your design now" card: "8,600 RPM -238.9 dB(A) at 25 ft; ... -Infinity dB(A)", "3.0 phon (0.0 sone) at top", sharpness 0.00 -> broken numbers shown
- A/B caption: "the exhaust model only ..., standing behind the car as set under Hear the model" vs play message (code) "6 ft (1.83 m) behind, free field" incl. intake mouth -> stated listener disagrees; caption not seen (play not pressed)
- "Catalytic converters are not in the played sound, so they are not searched" vs round 8: converters in the sound since round 7
- twin design names say "true duals (no crossover)"
- tgt-cruise follows project (2800 / 3600) fixed

## Notes D/E/new/broken [done]
- D: sheet 1 tap (lands y 4621 in Quick); Copy traveller/summary/build sheet; crossover 3.8 in both tabs (6.0-2.25=3.75); pie-cut named in text not link; hours 3.8-12 h; Fusion sentences unchanged + "fusion-addin/README.txt, INSTALL" note; Nimonic 80A bolts; Playing line: generic chamber 6.00 x 14.0 in not the Flowmaster; "Change: ... H-pipe"
- E: Is this legal? on Quick (2) + Options -> Cats legal check unfolded, year 2016, zone ahead; converters themselves: 3 in rule, 12 in -> X, light-off +27 s; new bung -> sensor fields; Never list; 2016 build sheet puts converters at 67 15/16 in (1725 mm) after H-pipe; Cats "None, test pipe" -> legal check does not react; Options flat-plane/cam swap "usually fine" still
- 1967: Cats tab 2 converters 0.89 psi; Mufflers budget converters 0.25 psi (1.71 kPa) at redline -> two numbers for same parts
- Sound street (V8) 28.7 s: fix list, band, stale -> "Not checked for this build" ok; Mild 96 Near (62 s loaded), Stock quiet 96 (same)
- tab click keeps scroll: from Quick y 6000 -> Crossover lands at its bottom (y 2236)
- 400 px all tabs: no overflow, no text <12 px; field wrapper 44, field 36-39 px; desktop fold buttons 27 px
- no page errors / console errors anywhere
- tally audit-two: fixed 19 / partly 13 / not 3 / worse 0 (of 25 + 10)
