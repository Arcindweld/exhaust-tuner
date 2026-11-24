# Usability audit, round three (2026-11-24)

Reviewer's brief: act as a first-time user who builds exhausts for a living, has a sound-engineering background, reads
inches first, and wants to design an exhaust and hear it before building it "without learning a bunch of stuff".
Follows docs/USABILITY_AUDIT_2_2026-11-24.md (its walk-throughs, change numbers and "looked broken" numbers are used
below) and checks what docs/USABILITY_ROUND2_2026-11-24.md, docs/FLOW_FIX_ROUND_2026-11-24.md and
docs/SOUND_ROUND8_2026-11-24.md say they changed. Nothing in the page or the tests was changed.

**How it was done.** The real page, web/index.html at `windows-app` 8c953ca (worktree branch `agent125/ux4`), driven
with Playwright in Chromium at 400 px (phone) and 1280 px (desktop), light and dark colour schemes. Only clicks, typing
and pick-lists were used to do the user's job; `window.*` hooks were used only to read state (busy flags, verdicts).
Every screenshot named below was looked at before it was judged; they are in the session scratchpad folder `ux4/` (not
committed). Times are wall-clock on a shared 2-core machine **while another agent ran heavy sound tests on it**, so
long jobs read slower than on a quiet PC. The repo's test suites were not run.

Element names in brackets (`#q-legal-run`) are for the build agents only. "Audit two" means the previous audit.

**Page errors:** none. No `pageerror` and no console error in any run of this audit (about 20 page loads, every tab,
both colour schemes, all the long jobs below).

---

## 1. Walk-throughs

### A. "Small-block V8 street car with true duals; deeper, no highway drone"

Phone, 400 px. Preset: Cars and trucks → Chevrolet → "1967–69 Chevrolet Camaro SS 350 (L48)".

| Step | Taps | What happened | Wait |
|---|---|---|---|
| First screen | 0 | Start here, 4 steps, now with a fourth button "Hear it at cruise". On the phone the one-line hints under each step are still hidden (CSS `.st-why{display:none}` under 700 px), so nothing says what "at cruise" means or that the other preview is a full-throttle pull. f_400_light.png, f_400_dark.png | page 0.7 s |
| 1. Pick | 3 | "Choose from the list" focuses Maker; Maker, car. Picker note unchanged and good ("Idle 800 and cruise 2,800 RPM are typical values, not factory data"). | under 0.1 s |
| 2. Exhaust | 1 | Scrolls to "What you want". **Highway cruise RPM is now on the form in Simple mode** (2,800) with "A typical value for this vehicle, not factory data. Check your tach at 65 mph (105 km/h)". A3_exhaust_400.png | 0.3 s scroll |
| 3. Result | scroll | Tiles now carry a confidence word ("rule of thumb", "maker's flow rule") and a fifth tile "Street test: Not checked · check it below". | live |
| 4. Street test | 1 | "Check the street test (about 30 s)": **Likely over, 103 dB(A), likely 98 to 109**, next to "Real cars of this kind 85 dB(A), median, most 70 to 94 · measured", then a "To bring it down" list (packed resonator, converters, quieter muffler type with a one-tap "Set How loud to Mild", turned-down tips, longer case). A4_street_result_400.png | **27.8 s** |
| 5. Hear it | 1 | "Hear a quick preview" jumps to the Sound tab and plays. | **16.2 s** |
| 6. Hear at cruise | 1 | Back on Quick, "Hear it at cruise": one steady run at 2,800 RPM, part throttle. | **23.4 s** |

**Decisions the user had to make: 2** (maker, car). The five "What you want" pick-lists were fine at their defaults.
**Taps to a sound: 5** (audit two: about 8). **To a street verdict: 5.** Both better.

**Terms used without explanation:** "1.5× crank speed", "quarter wave", "Helmholtz", "J-pipe", "dB(A)" and "dB(C)",
"wave model", "manifold half an atmosphere" (the cruise preview), "austenitic, 309 or 253MA", "Nimonic 80A",
"class 8.8 or 10.9", "15° included", "cpsi".

**Numbers in one unit only:** the preview message's "the pipe runs at 100 mm" (3.9 in); the Mufflers tab's
"2.34 mm holes, 4.5 %" (0.092 in).

**Where the user had to already know something:** that the cruise figure is a guess for this car (said, good); that the
drone answer needs the head-to-tip length (said on Sound and Quick); that the street result's 103 dB(A) is not to be
believed (said in the caption below it, see contradiction 2).

**Contradictions met:**

1. **The preview contradicts itself about the H-pipe, three ways, in one screen** (A5_preview_400.png, Sound tab
   after "Hear a quick preview"):
   - First line of the message: "… the head-to-tip length (102.0 in (2591 mm)) leaves no room for the pipe after the
     header, the muffler and the tailpipe: the pipe runs at 100 mm. **The H-pipe is in it.**"
   - The bullet list directly below: "The crossover, 12.0 in (305 mm) from the collectors, has to sit on the line pipe
     (3.9 in (100 mm)): **left out**."
   - The "Playing:" line: "… Change: the pipe and its length, the muffler, H-pipe."
   The user asked for "deeper"; the layout gives depth through the H-pipe; the page tells them in its first line that
   the H-pipe is in what they hear, and it is not.
2. **The 102 in (2,591 mm) length the preview plays is an example nobody entered**, and the preview does not say so.
   The Sound tab's drone tile right above calls the same figure "the page's example, not your car's". With 42 in
   (1,067 mm) primaries and a 23 in (584 mm) muffler, the example leaves a 3.9 in (100 mm) line pipe, so the H-pipe
   and the converter fall out of the sound.
3. **The preview plays a different muffler from the one the build sheet orders.** The build sheet orders "Flowmaster
   50 Series Delta Flow 942450, 2"; the "Playing:" line says "chamber 6.00 in (152.4 mm) × 14.0 in (356 mm)".
4. **"Line is too short for the converter (10.0 in (254 mm) with its cones): left out of the sound"** on a 1967 car
   whose build sheet now says "Built without catalytic converters (model year 1967 …): the build adds none". The Cats
   tab on the same car still shows 2 converters and "Back pressure added 0.89 psi (6.1 kPa)" (T_cat_400_light.png).
5. **Which way the street model errs is stated two opposite ways.** Quick, under the verdict: "The model currently
   reads high for stock-type systems: the default build reads about 16 dB above a stock V8 car … A fix is being worked
   on." Sound tab, same build, same result: "a stock-like dual system on the default V8 … reads 79.5 dB(A) on this
   model, against about 86 (81 to 94) measured on such cars", i.e. 6.5 dB *low*. Sound round eight's own finding is
   that the model is close on a stock-like system and that the default build's small can is what reads loud. The user
   is told both "ignore the number, the model reads high" and "the model reads a stock system slightly low".
6. **Drone, three answers on the Sound tab for the same blank length.** Tile: "Drone near cruise: Not checked, pipe
   length assumed". "What this means for your build", a few lines below: "No drone expected from the pipe length at
   cruise." "Drone check" section: "No tone crosses a resonance within ±10% of 2800 RPM." The last two are worked out
   from the example length the tile refuses to use.
7. With a real length typed (150 in (3,810 mm) on Quick's Exhaust length), Sound says "Drone near cruise: Clear".
   Quick's own drone check does not change: it still lists "Pipes near these lengths, from the collector to the tip,
   … drone: 67.6 in (1717 mm) · 204.1 in (5185 mm)" and leaves the user to subtract the header and collector from the
   head-to-tip figure they typed. (Hand check: 150 − 42 − 4.1 − 3.7 ≈ 100 in (2,540 mm) from the collector, more than
   10 % from both, so "Clear" is right; the user should not have to do this.)
8. The cabin-drone pick-list's first entry reads "Not set (the 2,200 rpm guess)" directly under a cruise field that says
   2,800.

**Dead ends:** following the fix list with the only fix that changes the build in one tap ("Set How loud to Mild")
gives **96 dB(A), "Near the limit"**; "Stock quiet" gives the same 96 dB(A) (the same turbo-style can). The two fixes
with the biggest measured effect (packed resonator 10 to 12 dB(A), converters 3 to 10 dB) only open an Options card;
there is no way to add a packed resonator to the build. The street test on this preset cannot be brought under 95 from
the Quick tab. (Each re-check took 59 to 62 s under load against "about 30 s" on the button.)

**Compared with audit two: better.** Fewer taps (5 against about 8 to a sound), a street verdict on Quick with fixes, a
cruise preview, cruise on the form, the drone tone now the same 70 Hz on Quick, Sound and Mufflers, and the left-out
list now first in the preview message. **But** the preview message now says something false (the H-pipe), and the
drone and model-error contradictions moved rather than went (6 and 5 above). Quick also grew: **6,455 words and
19,536 px tall on the phone** (audit two: about 4,000 words, 13,200 px).

### B. "A customer's 270° twin, full system, must pass a roadside sound check"

Phone, 400 px. Motorcycles → Yamaha → "2014+ Yamaha MT-07 / FZ-07 (270° parallel twin)".

| Step | Taps | What happened | Wait |
|---|---|---|---|
| Pick | 4 | Choose from the list, Type: Motorcycles, Maker, bike | under 0.1 s |
| Exhaust | 1 | Primaries 23.3 in (592 mm) tuned for 7,750 RPM, 2-into-1, 1.75 in pipe. No "banks" in the build text any more: "from the crank: 2 cylinders firing at uneven gaps give the off-beat note, and a 2-into-1 keeps it; no header layout evens them out." No "outlet ?" on any silencer card. | live |
| Street test, Moderate | 1 | The street section opens with the motorcycle rule where it is registered (California: the EPA label rule, VC 27202.1, "California's referee does not run a stationary test on motorcycles", J2825 96 dB(A) named as a reference). Result: **Well under, 75 dB(A), likely 70 to 81**, beside "Real bikes of this kind **93 dB(A)**, median, most 90 to 99 · measured". B1_street_mod_400.png | **14.9 s** |
| How loud: Race | 1 | The old result is withdrawn at once: "Not checked yet for this build. The last check was for an earlier version of the build, so it is not shown as a result." | |
| Street test, Race | 1 | **Well under, 79 dB(A), likely 74 to 85.** "How loud" now changes the reading (audit two: 79 for both). | **15.3 s** |

**Decisions: 3** (type, maker, bike) plus How loud. **Taps from Quick to a street verdict: 1** (audit two: 11 taps or
long scrolls, on the Sound tab).

**The verdict is the wrong way round for this job, and the page's own tiles show it.** The model reads 75 to 79 dB(A);
the tile beside it says stock bikes of this kind read a median 93 (90 to 99) on the same test. Sound round eight
measured that the model reads bikes **12 to 17 dB under** real ones. Yet the panel says "Well under" in large type, and
the caption under it is the car caption: "The model currently reads high for stock-type systems: the default build
reads about 16 dB above a stock V8 car … read 'likely over' as 'check it'". For a bike the model errs low, so "Well
under" is the one verdict that cannot be trusted, and nothing says so. A fabricator checking a customer's roadside test
gets false reassurance, which is worse than audit two's useless "79 for both".

**Other stumbles:**
- The Sound tab's street panel opens with the bike rule (fixed), then continues with the car paragraph: "California's
  limit is 95 dBA for cars under 6,000 lb (2,722 kg) GVWR …", and its verdict paragraph explains the error with the
  V8 stock-like check.
- Sound tab on the bike: "Jump to" lists "Two notes on true duals"; "What this means for your build" says "Drone is
  possible: the 2.5× tone lines up with the pipe's own resonance at 3349 RPM (140 Hz)" and the Drone check says "Minor
  risk", both on the 102 in (2,591 mm) example length and a 2.37 in (60.2 mm) bore, while the tile says "Not checked"
  and the bike's pipe is 1.75 in (44.4 mm). A bike's whole exhaust is nowhere near 102 in.
- The bike's traveller has "Drive cycle done; monitors ready (2000 and newer California: all but evaporative)" and a
  customer-sheet sentence about "a California Smog Check". California does not Smog Check motorcycles.
- Silencer cards in one unit: "51 mm inside the inlet (54 mm outside), listed as 390 mm long and 110 mm wide";
  "51 mm inlet, 60 mm outlet, 350 mm sleeve, 130 mm tall" (2.0, 2.1, 15.4, 4.3, 2.0, 2.4, 13.8 and 5.1 in). These are
  the makers' words, but the user reads inches.
- Good: the Quick muffler line now says the listed cans are all rated "Aggressive", so the sound and the test use "a
  packed can of the volume above instead (a rule-of-thumb can, not one of these): size your own can to it", with the
  volume in L and cu in.

**Terms unexplained:** "SAE J2825", "EPA noise label", "dB(C)", "no-load hold", "two-ray, hard ground".

**Compared with audit two: mixed.** Better on reach (1 tap), the bike rule first on Quick, no V8 words in the build
text, How loud now heard. **Worse on the one answer the job needs:** "Well under" on a model known to read bikes 12 to
17 dB low, with a caption that says the opposite.

### C. "Make it sound like a named target"

Desktop 1280 px. Camaro SS 350 (V8), then MT-07 (twin). Sound → "Design to a target sound".

- **Getting there:** unchanged. The section is the 11th of 13 on the Sound tab. Quick, Start here and Options have no
  link to it (no "target" or "sound like" anywhere in their text).
- **Named list:** now grouped (`<optgroup>`): "Measured on the owner's own recordings", "Measured elsewhere",
  "Worked out from the firing pattern", "What listening studies preferred", "Limits and checks (add them to any target
  with the boxes below)", "Not supported". Clearer. The checks are still in the same picker, still marked "(not
  searchable)". 3 taps to pick (open the fold, pick, "Use this named target").
- **Card wording:** the confidence line is fixed ("Confidence: high, but from one car only, phone audio, rpm
  inferred"). But the card now also carries developer notes: "pass 2: docs/SOUND_VIDEO_CHECK_2026-11-23.md favours
  'reading B' for this clip, under which the keys 1, 1.5, 2 would be orders 2, 3, 4 … the order keys may be off by a
  factor of two. No number changed." The sources line names repository files and the owner's own vehicle. The
  "describe it" inputs still ask for loudness in **phon**; result cards speak sone, acum, vacil and asper.
- **Search, V8, Quick depth:** no error this time ("nx is not defined" is gone). But after **106 s** the box said "0
  designs tried so far" and the progress bar read "Sound target search: the design you have now · 0 %", with no time
  left shown (C3_during_1280.png). The note above the button says a Normal search on a V8 takes "52 to 99 minutes";
  Quick "was not measured". Cancel stopped it in 0.25 s: "Stopped. The designs run so far are kept (and cached …)".
- **Search, twin, Quick depth:** the first three designs at about 50 s, then a ranked short-run list (17 designs by
  111 s). The A/B controls, "You are listening on" and the level-matching note are reachable now (Ctw4_after_1280.png).
  Problems:
  1. **The two counters disagree:** the message says "3 designs tried so far (3 of at most 20 designs' worth of short
     runs)" while the list right under it says "17 designs tried … 17 of at most 20".
  2. **After Cancel the "Your design now" card shows broken numbers:** "8,600 RPM **-238.9 dB(A)** at 25 ft; at 20 in
     (0.5 m) from the tip, full throttle, **-Infinity dB(A)**", "Loudness … **3.0 phon (0.0 sone)** at … top",
     "sharpness … **0.00 acum** at … top". The top-speed run did not finish; its emptiness is printed as a level.
  3. Every design on the twin is named "… true duals (no crossover) …".
  4. **The stated listener disagrees between two captions.** The A/B caption on the page: "the exhaust model only (the
     engine layer is off here, as for A / B), standing behind the car as set under Hear the model". The play message
     (read from the source, `tgtPlay`; not seen, Play was not pressed): "the wave model's exhaust (and the intake mouth
     when the Sound tab plays it), 6 ft (1.83 m) behind, free field". Sound round eight made one fixed listener for the
     search; the visible caption still describes the old one. "Free field" is not explained.
  5. "Catalytic converters are not in the played sound, so they are not searched" (search scope text). Sound round
     eight says converters have been in the played sound since round seven, and the Sound tab has a "Catalytic
     converter in the sound: As set on the Cats tab" choice.
- **The search's cruise field now follows the build** (2,800 on the Camaro, 3,600 on the twin). Fixed.

**Decisions:** 4 (open fold, named target, Use, depth) before a run, then nothing to decide until results. **Waits:**
V8 no result in 106 s; twin first result about 50 s. **Compared with audit two: better** (the search now returns
designs and can be listened to), **but** a V8 user still sees nothing for minutes with a 0 % bar, and the first card
shown after Cancel prints −Infinity.

### D. "Build it"

Desktop 1280 px, Camaro SS 350, default choices.

- **Build sheet: 1 tap** ("Open the build sheet", lands in Quick at the sheet). It now opens with "5 checks from the
  Headers tab change what you buy or how you build it" (flange bolts, V-band, rigid tie, leg flexibility, collector
  straight), each with threshold, source and how sure. The order list asks for "a high-temperature band (austenitic,
  309 or 253MA), not a standard-profile clamp"; a new line "Port flange studs or bolts: Needed: fasteners rated to at
  least 596 °C (1105 °F): Nimonic 80A or better"; the torque table says "Not class 8.8 or 10.9 at this heat". Audit
  two's change 6 landed. **But** the recommended fix for a street small-block's header bolts is a nickel superalloy few
  fabricators can buy, and it sits first in the sheet. Either the 596 °C flange figure ("errs hot", says the page) or
  the threshold needs a second look by the owner; a user will not trust the rest of the sheet if the first line asks
  for aerospace bolts on a Camaro.
- **Quick's own build still breaks one of these checks:** "Collector straight shorter than the rule of thumb: 3.7 in
  (93 mm) against 21.0 in (533 mm)". The build sheet lists the fix; the Quick build does not apply it.
- **Crossover:** one cut length now, "3.8 in (95 mm) between the pipe walls (cut length, outside to outside, before the
  cope)" on Quick and on the Crossover tab, with the gas path 3.9 in (99 mm) shown beside it on Crossover. Hand check:
  6.0 − 2.25 = 3.75 in (95 mm) outside; 6.0 − 2.12 = 3.88 in (99 mm) inside. Right. The flow-order list also gives the
  H-pipe "9 9/16 in (243.0 mm) long", a second length for the same part with no word on what it measures.
- **Bends:** the order list now says "Bends you cut yourself: the pie-cut calculator on the Headers tab", as plain text,
  not a link. Still no bend table in the browser.
- **Hours:** "Estimate 3.8 to 12 h · not calibrated: import your job log below" (audit two 4.7 to 15 h). Still a 3×
  range.
- **Order list:** 13 lines, "Total of the priced lines (0 of 13) 0.00". Main pipe is ordered as 10.7 in (273 mm)
  "plus the run to the muffler and the tailpipe; enter the head-to-tip length for the whole run".
- **Fusion hand-off:** each tab now ends with "Fusion tools, not available here: this page is not running inside
  Fusion. In Fusion's Exhaust Tuner panel (the same page, opened by the add-in: fusion-addin/README.txt, INSTALL) this
  tab can also …". Better than nothing; the "where to get it" is a repository file path. The build sheet's sentences
  are unchanged: "the Fusion add-in builds the can and cope", "the Fusion add-in routes the primaries through the scan
  and lists every bend".
- **Copy buttons:** "Copy traveller", "Copy summary", "Copy build sheet" present (not pressed for clipboard content).

**Decisions: 0** beyond A. **Compared with audit two: better** (warnings reach the sheet, one crossover length, the
pie-cut named). Same: no bend table, Fusion steps without a way forward, a 3× hours range.

### E. "What's legal?" (headers, moving a converter, a cat-back, where the oxygen sensor goes)

Desktop 1280 px, "2016+ Chevrolet Camaro SS (LT1)" and the 1967 car.

- **There is now one place.** "Is this legal?" sits in Quick's street section, in "Before you build" and on Options. One
  tap opens the Cats tab's "Legal check for this design", unfolded, with the model year (2016) and the zone of the
  build ("Ahead of the last converter", from "Full system") filled in (E1_legal_1280.png). It says "this tool never
  advises removing or defeating emissions equipment" and ends with a "Never: a straight pipe in place of a converter,
  spacers or simulators on the downstream sensor, or a tune that deletes monitors."
- **Headers:** "Needs an EO … without one it fails the Smog Check visual as 'Modified'. Source: BAR Smog Check Manual
  Apr 2025, App. C; 13 CCR 2222(e)". Answered, 1 tap.
- **Moving a converter:** answered. Zone "The converters themselves": "a replacement converter must be on the EO list
  for this vehicle, its front face within 3 in (76 mm) of the factory one … Moving, consolidating or removing a
  converter otherwise is tampering." Typing 12 in behind: "✗ Converter front face 12.0 in (305 mm) behind the factory
  position: outside the 3 in (76 mm) California replacement rule" and "Light-off later by about 27 s (estimate: about 2 s
  per inch …)". Hand check: (109 − 44) s ÷ (35.4 − 5.9) in = 2.2 s per inch; × 12 in = 26 s. Right.
- **Cat-back:** a zone of its own ("After the last converter or particulate filter (cat-back)").
- **Oxygen sensor:** "No, a new bung" brings up angle, distance after the collector, distance before the tip, outside of
  a bend, slip joint ahead of it, with "✗ A street car keeps its oxygen sensors in the factory location …" and the
  sensor's hex and element temperature limits. A 1967 car gets one wideband bung per side "for a wideband while
  tuning". Answered.
- **Model year:** used. The 1967 build sheet adds no converters, "Before you build" says "A 1967 car in California is
  exempt from the Smog Check (gasoline 1975 and older …), but tampering law (VC 27156) still applies: keep every
  emissions part it came with."

**Still wrong or risky:**
1. **The 2016 build sheet places the converters at a fixed spot**: "Catalytic converters, each side … starts 67 15/16
   in (1725.0 mm) from the head flange", after the H-pipe, while the same line says the front face must be "within 3 in
   (76 mm) of the factory one". The page never asks where the factory converters are. A builder working from the sheet
   would move the converters; the legal check would call that tampering. The sheet should say "at the factory position
   (measure it before you cut)" instead of a number.
2. **The Cats tab offers "None, test pipe" as a converter type** for any vehicle. Picked on the 2016 California street
   car, the tiles read "Back pressure added 0, no converter / Power cost 0"; one sentence says "For a street car this is
   an emissions problem"; the legal check on the same tab does not react (it still reads "Needs an EO" for headers and
   "✓ Oxygen sensors at the factory position"). The comparison table lists "No converter (test pipe) 0 psi, 0 hp" as a
   row beside "Factory, 600 cpsi ceramic 2.64 psi (18.2 kPa), 7.5 hp". This is not advice to remove a converter, and the
   Options card for it says "On a street car, taking it out is tampering", but the legal check should flag it when it is
   picked on a street-registered car.
3. **The pre-1975 car's converters are gone from the build sheet only** (see A4): the Cats tab, the Mufflers tab's
   back-pressure budget and the sound preview still count two converters.
4. **Options still marks engine changes "Street: usually fine"**: "Firing-order cam swap (4/7, 2/3)", "Flat-plane crank
   V8", "Big-bang, crossplane and twin-pulse cranks" (audit two flagged the flat-plane crank).
5. The legal text cites repository files ("Rules: validation/emissions-legal/rules_table.csv; sensor thresholds:
   sensor_placement.csv").

**Nothing seen on any page advises removing or defeating emissions equipment.** Items 1 and 2 are the closest.

**Compared with audit two: much better.** Audit two found no place that answered this; now one tap answers headers,
converter position, cat-back and the oxygen sensor with sources, and the model year is used on the build sheet.

---

## 2. Per-tab table

Measured on the Camaro SS 350 preset in Simple mode. Inputs: visible fields at 1280 px. Words and height: the open
tab's drawn text and page height at 400 px. Small text: elements with their own text under 12 px. Overflow: elements
wider than the 400 px viewport outside a scrolling box. Response: tab tap to a settled page at 400 px. "Paths": file
paths from the repository in the tab's text (`docs/…`, `validation/…`, `fusion-addin/…`).

| Tab (strip order) | Opens with one line on what it is for? | Inputs | Words | Height at 400 px | Confidence on the tiles | Small text / overflow at 400 | Paths | Response | Main new problem |
|---|---|---|---|---|---|---|---|---|---|
| Quick | Yes ("Start here: pick your vehicle …") | 45 | 6,455 | 19,536 px | Yes: "rule of thumb", "maker's flow rule", "model estimate" | 0 / 0 | 3 | 0.15–0.23 s | Grew 50 % since audit two; "model reads high" caption wrong for bikes |
| Options | Yes | 2 | 4,165 | 28,396 px | per card "Measured … quality B" | 0 / 0 | 0 | 0.19 s | engine swaps "Street: usually fine" |
| Headers (badge "5") | Yes | 44 | 5,959 | 16,702 px | none on tiles | 0 / 0 | 2 | 0.21 s | – |
| Crossover | Yes | 5 | 432 | 3,158 px | none | 0 / 0 | 1 | 0.14 s | – |
| Cats | Yes ("On a street car, start with the legal check") | 23 | 1,811 | 7,460 px | none; first info box ends "(validation/gaspath/substrate_geometry.csv)" | 0 / 0 | 3 | 0.18 s | 2 converters on a 1967 car; "None, test pipe" not caught by the legal check |
| Mufflers | Yes, and says what tone and length it designs for | 44 | 7,494 | 19,360 px | Yes: "formula, not measured on a car", "model" | 0 / 0 | 6 | 0.34–0.46 s | budget counts converters and a generic can |
| Sound | Yes | **77** (audit two 70) | 5,674 | 17,754 px | drone tile "Not checked" when assumed; none on the other tiles | 0 / 0 | 3 | 0.22 s | summary contradicts tile; model internals in Simple ("round seven", "SRL, U^5") |
| Parts | Yes; opens at the build's pipe size | 18 | 1,497 | **6,052 px** (audit two 127,000) | badges | 0 / 0 | 1 | 0.23 s | – |
| Hangers | Yes | 86 | 5,525 | 22,374 px | – | 0 / 0 | 3 | 0.45–0.63 s (slowest) | – |
| 4-Stroke | Yes ("Most builds need only the Headers tab") | 33 | 4,460 | 12,340 px | none; "Megaphone length 7.3 in (184 mm)" on a street V8 | 0 / 0 | 5 | 0.18 s | – |
| 2-Stroke | Yes | 5 | 1,013 | 5,037 px | – | 0 / 0 | 1 | 0.18 s | – |
| Intake | Yes | 28 | 6,414 | 16,420 px | – | 0 / 0 | 1 | 0.19 s | first box still a bend-loss citation |
| Boom tubes | Yes ("flattened pipes run flat under the car to a side exit") | 19 | 980 | 5,478 px | – | 0 / 0 | 1 | 0.24 s | – |

Every tab but Quick now shows the vehicle as one line ("Vehicle: 1967–69 Chevrolet Camaro SS 350 (L48) · change") and a
one-line "what this tab is for". The tab strip is grouped: Start (Quick, Options) · Exhaust parts, in flow order
(Headers, Crossover, Cats, Mufflers) · Hear and check (Sound) · Order and fit (Parts, Hangers) · More calculators.
Both are audit-two changes 9 and 10, landed. No horizontal scroll and no text under 12 px on any tab at 400 px, light
or dark. At touch widths the box around each field is 44 px tall; the field inside is 36 to 44 px and pick-lists
39 px. At 1280 px the section fold buttons are 27 px tall.

**New: a tab opens where the last one was scrolled, not at its top.** From 6,000 px down Quick on the phone, tapping
Crossover lands at the bottom of Crossover ("Method and sources", the Fusion note), 2,236 px down; tapping Sound lands
1,949 px down, past the tab's intro and the drone tile (S_cross_from6000.png). From near the top it lands at 0. The new
"this tab is for" line is above the fold the user lands on.

**Duplicated inputs:** cruise now follows one project figure on Quick, Sound, Intake, Cats and the target search
(fixed). Exhaust length: Quick's figure reaches Sound and Mufflers when typed ("Pipe length 150.0 in (3810 mm): the
exhaust length entered on the Quick tab"); while blank, Sound and the preview use the 102 in (2,591 mm) example (see A).
The converter count is not shared with the build sheet's model-year rule (see E3).

---

## 3. The changes that would most reduce what a new user has to learn (25)

Ranked by harm first (a wrong answer the user will act on), then by how much they cut what a new user must learn.

| # | Problem (one line) | Evidence | Where | Proposed change | Effort |
|---|---|---|---|---|---|
| 1 | Bike street test says "Well under" on a model that reads bikes 12 to 17 dB low; the caption says it reads high | MT-07: 75 / 79 dB(A) "Well under" beside "Real bikes 93 (90 to 99)"; caption "reads high … 16 dB above a stock V8 car" | Quick → Street noise test; Sound → Street-legal loudness (bikes) | For a motorcycle, do not show "Well under / Likely under": say "the model reads stock bikes 12 to 17 dB under the register; this figure cannot show a pass". Write the error caption per vehicle class | S |
| 2 | The preview says "The H-pipe is in it" while the list under it says the crossover is left out | A5_preview_400.png; three statements on one screen | Sound, preview message (`startHear`, `wsndAutoSys`) | Take "in it" from what was actually built in the run, not from the build; when the length is blank, open with "Pipe length not entered: this plays an example 102 in (2,591 mm); at that length the H-pipe and converter do not fit" | S |
| 3 | The preview plays a generic 6 × 14 in (152 × 356 mm) chamber, not the muffler the build sheet orders | "Playing: … chamber 6.00 in (152.4 mm) × 14.0 in (356 mm)" against "Mufflers: Flowmaster 50 Series Delta Flow 942450, 2" | Sound preview; Quick build sheet | Play the ordered muffler (its case is published) or say in the first line "the muffler played is a generic chamber of …, not the one you will buy" | M |
| 4 | Quick and Sound give opposite reasons not to trust the street number | Quick "reads high for stock-type systems … 16 dB above"; Sound "stock-like … reads 79.5 dB(A) … against about 86" | Quick → Street noise test caption (`QLEG_REAL` text); Sound verdict | One sentence, true on both tabs: "a stock-like system reads within a few dB of real cars; this build's small chambered can is what reads loud" (round eight's finding). Drop "a fix is being worked on" | S |
| 5 | The street fix list cannot get the default V8 under 95 from Quick: only How loud is one tap, and Mild and Stock quiet both read 96 | Mild 96 dB(A) "Near the limit", Stock quiet 96 (same can); resonator and converter fixes open Options only | Quick → To bring it down | Make "Add a packed resonator in the line" a one-tap change to the build (it is the biggest measured fix), as How loud is | M |
| 6 | Sound tab: tile says drone "Not checked", the summary and the Drone check below give a verdict on the same example length | "No drone expected …", "No tone crosses …" (V8); "Drone is possible … 140 Hz", "Minor risk" (twin, on a 2.37 in (60.2 mm) bore) | Sound → What this means, Drone check | Apply the tile's rule to both: no verdict while the length is the example | S |
| 7 | A pre-1975 car's converters are gone from the build sheet only | Cats: 2 converters, 0.89 psi (6.1 kPa); Mufflers budget: converters 0.25 psi (1.71 kPa); preview: "too short for the converter" | Cats, Mufflers budget, Sound | Feed the model-year rule (`emisCats`) into the Cats tab's count (0, with "built without converters") | S |
| 8 | The 2016 build sheet puts converters at 67 15/16 in (1,725 mm), after the H-pipe, while saying "within 3 in (76 mm) of the factory one" | E, item 1 | Quick build sheet, converter line | Replace the number with "at the factory position: measure it before you cut", and place the H-pipe relative to it | S |
| 9 | Picking "None, test pipe" on a street car is not caught by the legal check | E, item 2 | Cats → Converter type; Legal check | When Type is "None" and Registered in is a street registration, show "✗ No converter on a street car is tampering" at the top of the legal check | S |
| 10 | A tab opens where the last one was scrolled | From 6,000 px down Quick, Crossover opens at its bottom (2,236 px) | Tab strip, all tabs | Scroll to the tab's intro line on every tab change | S |
| 11 | Target search on a V8 shows "0 %" and "0 designs tried" after 106 s, no time left, and the time note says 52 to 99 min | C3_during_1280.png | Sound → Design to a target sound | Put the expected time on the button and in the bar ("first designs in about N min"), and move the bar during the first design | M |
| 12 | After Cancel the current design's card prints "-238.9 dB(A)", "-Infinity dB(A)", "3.0 phon (0.0 sone)" | Ctw4_after_1280.png | Target results, "Your design now" | Show "not run (stopped)" for a speed whose run did not finish | S |
| 13 | The two target counters disagree (3 against 17 designs) | C, twin, 55 to 111 s | Target progress message against the short-run list | Count one way in both | S |
| 14 | The A/B caption names the old listener; the scope text says converters are not in the sound | "the exhaust model only … standing behind the car as set under Hear the model"; "Catalytic converters are not in the played sound" | Target section captions | Use the play message's wording (6 ft (1.83 m) behind, free field, intake mouth included) and explain "free field" in five words; correct the converter sentence | S |
| 15 | Quick's drone check never answers for the length the user typed | 150 in (3,810 mm) typed: Quick still lists collector-to-tip lengths to avoid; Sound says "Clear" | Quick → Drone check | Add one line: "Your head-to-tip 150 in: about 100 in (2,540 mm) after the collector: clear of both" | S |
| 16 | Model internals and change history shown in Simple mode | Sound: "(round seven)", "(before round seven)", "Duct constriction fit (SRL, U^5; …)"; Mufflers budget: "Until 2026-11-24 a straight tip added 0.4 velocity head …"; target card "pass 2: … reading B …"; repo paths on 12 of 13 tabs | Sound, Mufflers, target card, every tab's Fusion note | Move solver choices to Expert; move history and file paths to "Method and sources" | S |
| 17 | Bike pages still carry car items | Sound jump list "Two notes on true duals"; target designs "true duals (no crossover)"; traveller "Drive cycle done; monitors ready", "California Smog Check"; Sound street panel's car paragraph after the bike rule | Sound, target, Quick traveller | Branch these on `C.bike` as Quick's build text now does | S |
| 18 | Target search is still the 11th of 13 Sound sections with no way in from Quick, Start here or Options | grep of Quick and Options text: no "target" | Start here step 4, Options | Add "Make it sound like …" under Start here's Hear it, linking to the section | S |
| 19 | Target words: phon in the description inputs; sone, acum, vacil, asper on the cards | C | Target "Or describe it", result cards | Lead with plain words, units in a fold (audit two change 15) | M |
| 20 | Cats and Mufflers give two back pressures for the same converters | Cats "0.89 psi (6.1 kPa) at 4800 RPM"; Mufflers budget "0.25 psi (1.71 kPa)" at redline (Mach 0.26, 5,100 RPM): higher speed, a third of the pressure | Cats tiles, Mufflers → Back-pressure budget | Compute the converters once (the Cats tab's) and quote it in the budget, or say why they differ | M |
| 21 | The back-pressure budget counts the Mufflers tab's own "straight-through chamber, 6.00 in (152.4 mm)", not the build's muffler, and speaks Mach, dynamic head, BMEP, Haaland | Am budget text | Mufflers → Back-pressure budget | Use the Quick build's muffler; lead with one line ("about 1.9 psi (13 kPa) at full power: within / over …") and fold the method | M |
| 22 | "Exhaust valve: Closed (10 % leak past the plate)" does not say a closed valve reads louder than no valve | Round eight: three-pass 98.7 against 92.3 dB(A), stock-like 90.2 against 79.5 (no load) | Sound → Exhaust valve | Add to the hint: "Closed is modelled with an assumed 10 % leak; it can read 6 to 10 dB(A) above the same system with no valve" | S |
| 23 | The first line of the build sheet asks for Nimonic 80A header bolts on a street small-block | D | Quick build sheet, Headers → Port flange bolts | Owner to check the 596 °C (1,105 °F) flange figure and the 370 °C (698 °F) threshold; show grade 8 / stainless studs with a re-torque schedule as the common practice if that is what the sources support | S (decision) |
| 24 | Quick is 6,455 words and 19,536 px tall on a phone | per-tab table | Quick | Fold the build sheet's five check paragraphs to one line each ("V-band: high-temperature band needed · why"), and fold the cabin-drone and J-pipe notch tables | M |
| 25 | Small leftovers that each cost a newcomer a minute | Start here phone hides what "Hear it at cruise" does; cabin-drone list "Not set (the 2,200 rpm guess)" under a 2,800 cruise; pie-cut calculator named but not linked; Options marks cam swap / flat-plane crank / big-bang crank "Street: usually fine"; "1970 Buick GSX 455" still filed under the small-block Chevy firing order (`eng:'sbc'`) | Start here, Quick, Options, engine list | Show the one-line hint for step 4 on phones; reword to "Not set (the cruise above is used)"; make the pie-cut name a link; "Street in CA: an engine change is a referee matter"; give the 455 its own engine name | S |

### The top five, argued

**1. A bike "Well under" that the page itself shows is not credible.** Walk-through B is a customer's bike that must
pass a roadside check. The page used to give one number for every silencer; now it gives a number that moves with the
silencer and is 14 to 18 dB under the register median it prints in the next tile. Round eight measured the cause (the
model reads bikes 12 to 17 dB low) but the panel kept the car caption ("reads high … read 'likely over' as 'check
it'"). The only safe wording for a model that errs low is "this cannot show a pass". The fix is one branch in the
caption and the verdict.

**2 and 3. The preview must say what it played.** The new cruise preview answers audit two's drone question, and the
left-out list now comes first, as asked. But the first line now asserts the H-pipe is in, the line below says it is
out, and the muffler played is not the muffler ordered. For a sound engineer who wants to "hear it before building
it", a preview that silently swaps the muffler and the length is the one thing that makes the whole feature
untrustworthy. Saying "example length, H-pipe and converter not fitted, generic can" in the first sentence costs one
sentence.

**4 and 5. The street test needs one story and a reachable pass.** On Quick the user reads "the model reads high,
read likely over as check it"; on Sound "a stock-like system reads 79.5 against 86 measured". Both come from the same
research; only round eight's finding (the default can is what reads loud) explains them together. Then the fix list
should be able to reach a pass: the biggest measured fix (a packed resonator, 10 to 12 dB(A)) is a part the page
already designs, but it can only be read about on Options.

---

## 4. Already good: do not touch

- **Start here** (4 steps) and the Quick form. With cruise on the form and "Check your tach at 65 mph (105 km/h)", the
  number every drone answer rests on is now in front of the user.
- **The legal check** (Cats tab, opened by "Is this legal?" from Quick and Options): one choice ("Where is the change?")
  decides the paperwork; the model year and zone are filled in; the 3 in (76 mm) converter rule, the sensor rules and a
  plain "Never:" list. Walk-through E went from "no place answers this" to one tap.
- **The pre-1975 build sheet:** no converters, one wideband bung per side, and "keep every emissions part it came with".
- **The street test's honesty pattern:** "Not checked yet. Nothing on this page counts as a pass until the check has
  run"; an old result withdrawn as soon as the build changes, on Quick and on Sound ("The last check was for an earlier
  version of the build, so it is not shown as a result"); the real-car tile beside the model figure; the fix list in
  order of measured effect. Keep all of it; fix only the caption (changes 1 and 4).
- **The drone tile's "Not checked, pipe length assumed: 102.0 in (2591 mm)"** with "Go to Exhaust length". Extend it to
  the summary (change 6), do not remove it.
- **The headers checks on the build sheet**, the high-temperature V-band line, the torque table's fastener note, and the
  Headers tab badge.
- **One crossover cut length** (3.8 in (95 mm)) on Quick and Crossover, with the gas path beside it on Crossover.
- **One cruise figure** across Quick, Sound, Intake, Cats and the target search.
- **The grouped tab strip**, the one-line vehicle summary and the one-line "this tab is for" on every tab.
- **Parts opening at the build's pipe size** (6,052 px on a phone, from 127,000).
- **The bike's Quick text:** no "banks", the volume rule in L and cu in, "How loud" now heard.
- **Cancel on every long job** (0.25 s on the target search) with "the designs run so far are kept".
- **Both units on every length a fabricator cuts to**, fractions to 1/16 in, no horizontal scroll at 400 px, no text
  under 12 px, no page errors.

---

## 5. Looked broken

| # | What | Screenshot | How to reproduce |
|---|---|---|---|
| 1 | Preview message says "The H-pipe is in it." directly above "The crossover … has to sit on the line pipe (3.9 in (100 mm)): left out." | A5_preview_400.png | New page, 400 px. Start here → Choose from the list → Maker: Chevrolet → "1967–69 Chevrolet Camaro SS 350 (L48)" → Exhaust → Hear a quick preview. Read the blue box and the bullets under it on the Sound tab (16 s). "Hear it at cruise" says the same (23 s) |
| 2 | Target result card prints "-238.9 dB(A)", "-Infinity dB(A)", "3.0 phon (0.0 sone)", "0.00 acum" | Ctw4_after_1280.png | 1280 px. Type: Motorcycles → Yamaha → "2014+ Yamaha MT-07 / FZ-07" → Sound → Design to a target sound → Or pick a named target → "270° twin staccato" → Use this named target → How hard to search: Quick → Find designs for this target → wait about 110 s → Cancel. Read "Your design now" |
| 3 | Target counters disagree: "3 designs tried so far (3 of at most 20 …)" against "Best so far … (17 designs tried …; 17 of at most 20 …)" | (log C2, 55–111 s) | As 2, read the blue message and the list under it between 55 and 110 s |
| 4 | V8 target search: 0 % and "0 designs tried" after 106 s, no time remaining shown | C3_during_1280.png | 1280 px. Chevrolet → Camaro SS 350 → Sound → Design to a target sound → named "Muscle: cross-plane V8 burble" → Use → Quick → Find. (Shared 2-core machine; may be slow rather than stuck, but nothing on the page says which) |
| 5 | A tab opens at the previous tab's scroll position | S_cross_from6000.png | 400 px, any preset. Scroll Quick about 6,000 px down, tap Crossover in the strip: the page shows Crossover's last screen ("Method and sources"), not its top |
| 6 | Sound tab: tile "Drone near cruise: Not checked" over "No drone expected from the pipe length at cruise" and "No tone crosses a resonance within ±10% of 2800 RPM" | T_sound_400_dark.png | Camaro SS 350, Exhaust length blank → Sound. On the MT-07 the same text says "Drone is possible … 140 Hz" and "Minor risk" |
| 7 | 1967 car: build sheet has no converters; Cats tab shows 2 and 0.89 psi (6.1 kPa); Mufflers budget counts converters; preview "too short for the converter" | T_cat_400_light.png | Camaro SS 350 → Quick build sheet ("Built without catalytic converters …") → Cats tab first screen; Mufflers → Back-pressure budget; Hear a quick preview |
| 8 | Same converters, two back pressures: Cats "0.89 psi (6.1 kPa), at 4800 RPM"; Mufflers budget "0.25 psi (1.71 kPa)" at redline | (text) | Camaro SS 350 → Cats tab tile; Mufflers → Back-pressure budget, row "converters (Cats tab): 2 side by side, 200 cpsi" |
| 9 | Bike "Well under" beside "Real bikes of this kind 93 dB(A)", with a caption about V8s reading high | B1_street_mod_400.png | MT-07 → Exhaust → Check the street test (15 s). Read the tiles and the caption |
| 10 | "1970 Buick GSX 455" filed under "Classic GM and Chrysler V8 (small-block Chevy)" | (source: preset `eng:'sbc'`) | Start from: An engine on its own → All makers → engine list (audit two item 10; not changed) |

Arithmetic checked by hand and found right: the drone tone (2,800 ÷ 60 × 1.5 = 70 Hz); the Cats firing rate at cruise
(2,800 ÷ 60 × 2 = 93 Hz); the J1492 test speed (75 % × 4,800 = 3,600 RPM) and the bike's (the lesser of 2,000 and
75 % × 9,500); the crossover cut length (6.0 − 2.25 = 3.75 in, 95 mm); the back-pressure budget sum (5.65 + 5.60 + 1.71
= 12.96 kPa, 1.88 psi), its old tip term (0.4 × 4.66 = 1.86 kPa) and its percentages (12.97 ÷ 10.3 = 126 %, ÷ 14.0 =
93 %); the power band (12.97 ÷ 1,160 kPa × 1 to 6 = 1.1 to 6.7 %); the rating ceiling (√(2 × 5,080 ÷ 1.204) = 91.9 m/s
through 2.273 × 10⁻³ m² = 0.209 m³/s = 443 cfm); the converter light-off (2.2 s per inch × 12 in ≈ 26 s).

## 6. Audit two's items: what happened to them

Checked on the page as described in sections 1 and 2 unless marked "source" (read from web/index.html because the
job was too long to run here).

| Audit two | Item | Now | How it was checked |
|---|---|---|---|
| Change 1 | Target search stops with "nx is not defined" | **Fixed** | V8 ran 106 s and twin 111 s with no error; the twin returned a ranked list |
| Change 2 | Quick's build fails its own street test and never says so | **Fixed** | "Street test" tile and section on Quick, run in 28 s without leaving Quick |
| Change 3 | Three drone answers; an assumed length shown as fact | **Partly** | Tone now 70 Hz on Quick, Sound, Mufflers; Sound tile "Not checked"; but Sound's summary and Drone check still judge the example length, and Quick gives no verdict for a typed length |
| Change 4 | No "what to change" when over; caveat in small print | **Partly** | Fix list on Quick and Sound; the caveat now contradicts itself between tabs and is wrong for bikes |
| Change 5 | Preview full throttle only; H-pipe left out silently | **Partly** | "Hear it at cruise" works (23 s); left-out list first; but the first line says "The H-pipe is in it" when it is not |
| Change 6 | Headers warnings never reach the build sheet | **Fixed** | Five checks at the top of the sheet; V-band and fastener lines in the order list; torque table note |
| Change 7 | No one place answers "is it street-legal?" | **Fixed** | "Is this legal?" on Quick (2) and Options opens the legal check filled in |
| Change 8 | Model year ignored | **Partly** | Build sheet and "Before you build" use it; Cats, the budget and the preview still count converters |
| Change 9 | Picker fills every tab's first phone screen | **Fixed** | One-line vehicle summary and intro on 12 tabs |
| Change 10 | Tab order does not follow the job | **Fixed** | Grouped strip in flow order |
| Change 11 | V8 words on a bike | **Partly** | Quick fixed; Sound jump list, target designs and the traveller still carry car items |
| Change 12 | Bike street test opens with the car rule | **Partly** | Bike rule first on Quick and Sound; Sound continues with the car paragraph |
| Change 13 | Bike "How loud" does not change the reading | **Fixed** | 75 (Moderate) against 79 (Race) dB(A) |
| Change 14 | "Hear my exhaust": no time on the button; "Hear a misfire" label | **Fixed** | Button reads "Hear my exhaust (about 9 min)" with "a first guess for a slow 2-core PC"; label rule changed (source, `progSet`: misfire only when fewer than all cylinders are dead). Not run here (over the 3-minute limit) |
| Change 15 | Target card in phon, acum, vacil, asper | **Not fixed** | Describe inputs in phon; cards in sone, acum, vacil, asper |
| Change 16 | Named list mixes sounds and checks | **Partly** | Grouped with optgroups; checks still in the same picker |
| Change 17 | Target cruise not linked | **Fixed** | 2,800 (Camaro) and 3,600 (twin), same as Quick |
| Change 18 | Fusion features invisible, text sends users there | **Partly** | One-line note on each tab; "where to get it" is a repository path; build-sheet sentences unchanged |
| Change 19 | No bend tool linked from the build sheet | **Partly** | Pie-cut calculator named in the order list, not a link |
| Change 20 | Crossover 3.6 against 3.5 in | **Fixed** | 3.8 in (95 mm) on both on the Camaro, hand-checked |
| Change 21 | Parts not filtered (127,000 px) | **Fixed** | 6,052 px at 400 px, opens at the build's size |
| Change 22 | No confidence mark on tiles | **Partly** | Quick and Mufflers tiles have one; Headers, Sound, Cats, 4-Stroke tiles do not |
| Change 23 | Cruise hidden in Simple mode | **Fixed** | On the Quick form with its source line |
| Change 24 | Repo paths and citations in first info boxes | **Not fixed** | Cats first box still ends "(validation/gaspath/substrate_geometry.csv)"; paths on 12 of 13 tabs |
| Change 25 | Text and targets below size | **Partly** | No text under 12 px at 400 px; field boxes 44 px but fields 36–39 px; desktop fold buttons 27 px |
| Broken 1 | "nx is not defined" | **Fixed** | As change 1 |
| Broken 2 | "Still searching" under the error | **Fixed** | After Cancel: "Stopped: what was found is kept" |
| Broken 3 | "Hear a misfire" label; "(4 designs × 1 speeds)" against 34 runs | **Fixed** (source) | `progSet` label rule read in the source; the run-count wording taken from sound round eight's notes, not seen; not run here |
| Broken 4 | Bike Moderate = Race | **Fixed** | 75 against 79 dB(A) |
| Broken 5 | "(Fill in every tab)" caption | **Fixed** | Not in the Sound tab's text after a preview |
| Broken 6 | Strongest tone 55 Hz over a drone at 140 Hz | **Partly** | Tile fixed; summary and Drone check still judge the example length (broken 6 above) |
| Broken 7 | Crossover 3.6 / 3.5 in | **Fixed** | As change 20 |
| Broken 8 | Silencer "outlet ?" | **Fixed** | Not in the MT-07 Quick text |
| Broken 9 | 1967 car gets converters and OBD-II bungs | **Partly** | Build sheet fixed; Cats, budget, preview not |
| Broken 10 | Buick GSX 455 under the small-block name | **Not fixed** | Preset still `eng:'sbc'` (source) |

**Totals (25 changes and 10 broken items): fixed 19, partly 13, not fixed 3, made worse 0.** Two things are worse
than at audit two although no item got worse as listed: the bike street verdict now reads "Well under" (falsely
reassuring) where it used to be merely unresponsive, and Quick is 50 % longer.

## 7. New since audit two: the specific checks

| Item | Understandable to this user? | Both units? | Says something untrue? |
|---|---|---|---|
| Sound street panel: fix list under "Likely over" | Yes. Plain, ordered by measured effect, each with a button | Yes ("17 to 22 in (432 to 559 mm)") | No, but only How loud changes the build (change 5) |
| Sound street panel: real-car band | Yes ("Real cars of this kind 85 dB(A), median, most 70 to 94 · measured") | dB only (no lengths) | No; but the verdict text beside it explains the error with a V8 check on a bike |
| Sound street panel: regional motorcycle rule | Yes, and opens the panel | – | The car paragraph after it ("95 dBA for cars under 6,000 lb") does not apply |
| Drone tile "Not checked" on the example length | Yes | "102.0 in (2591 mm)" | The summary and Drone check below it still give a verdict on that length |
| "Hear it at cruise" | The button is plain; what "cruise" means is hidden on phones (step hint hidden) | – | Its message repeats the full preview's false "The H-pipe is in it" |
| What each preview says it leaves out | Yes, first in the message | One "100 mm" without inches | The H-pipe line; the example length is not called an example |
| Expected time on "Hear my exhaust" | Yes ("about 9 min", "a first guess for a slow 2-core PC; once it has run here, the button shows how long it took") | – | Not checked by running (over the time limit) |
| Target search's stated listener in its clip caption | The play message (source) is clear; the on-page A/B caption still says "exhaust model only … standing behind the car as set under Hear the model" | "6 ft (1.83 m)" | The two captions disagree; "free field" unexplained |
| Bypass valve choice | Plain option names ("Open: most gas skips the muffler", "Closed (10 % leak past the plate)"), measured swing in the hint | "3.7 kHz in a 3 in pipe" (no mm: 76 mm) | Does not say that "Closed" reads louder than no valve (change 22) |
| Three-pass muffler | No visible choice on the Sound tab; it plays automatically for a catalogue turbo-style muffler. The Mufflers tab names it in a perforation table ("2.34 mm holes, 4.5 % (lab copy of a three-pass, A)") | mm only there | – |
| Back-pressure budget | Hard: Mach, dynamic head, velocity head, BMEP, Haaland, "k 1 to 6" | Yes (psi and kPa) | Counts converters on a pre-1975 car and a generic can, not the build's muffler; its converter figure disagrees with the Cats tab by 3.6× |
| Quick caption about the stationary level | Plain words | – | "Reads high for stock-type systems … 16 dB above a stock V8" contradicts the Sound tab's stock-like check and is wrong for bikes |

## Not covered

- **"Hear my exhaust" itself** (the button says about 9 min): over this audit's 3-minute limit per script. Its progress
  label and run count were checked in the source only.
- **A full target search to its final ranking and A/B listening of finished designs**: only Quick-depth short runs, then
  Cancel, as briefed. The clip caption was read from the source.
- **Audio quality**: headless Chromium, nothing was heard. Only the messages, timings and what is said to be played.
- **Copy buttons' clipboard content** (the buttons exist and are visible).
- **The Fusion-hosted page and the desktop program.**
- **820 px tablet width** (audit two used it); this audit used 400 and 1280 px.
- Timings on a shared 2-core machine: the street test took 28 s on a quieter moment and 59 to 62 s under load for the
  same work.
