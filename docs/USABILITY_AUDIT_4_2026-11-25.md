# Usability audit, round four (2026-11-25)

Reviewer's brief: act as a first-time user who builds exhausts for a living, has a sound-engineering background, reads
inches first, and wants to design an exhaust and hear it before building it "without learning a bunch of stuff".
Follows docs/USABILITY_AUDIT_3_2026-11-24.md (its walk-throughs, change numbers and "looked broken" numbers are used
below) and checks what docs/USABILITY_ROUND3_2026-11-24.md, docs/SOUND_ROUND9_2026-11-24.md, docs/ROUND10_2026-11-24.md
and docs/ROUND11_2026-11-25.md say they changed. Nothing in the page or the tests was changed.

**How it was done.** The real page, web/index.html at `windows-app` 87ab388 (worktree branch `agent132/ux6`), driven
with Playwright in Chromium at 400 px (phone) and 1280 px (desktop), light and dark colour schemes. The user's job was
done only with clicks, typing and pick-lists (Start here buttons, the vehicle picker, the Quick form, the fix-list
buttons, the legal check's choices, the target section's controls). `window.*` hooks were used only to read state (the
street test's busy flag). Screenshots were looked at before being judged; they are in the session scratchpad folder
`ux6/` (not committed). Times are wall-clock on a shared 2-core machine **while another builder ran heavy sound tests**.
The repo's test suites were not run.

Element names in brackets (`#q-legal-run`) are for the build agents only. "Audit three" means the previous audit.

**Page errors:** none. No `pageerror` and no console error in any of about 30 page loads (every tab, both colour
schemes, the street test on a car and a bike, three previews, four target searches with Cancel, printing emulated).

---

## 1. Walk-throughs

### A. "Small-block V8 street car with true duals; deeper, no highway drone"

Phone, 400 px, light (and the cruise preview in dark). Preset: Cars and trucks → Chevrolet → "1967–69 Chevrolet
Camaro SS 350 (L48)".

| Step | Taps | What happened | Wait |
|---|---|---|---|
| First screen | 0 | Start here, four steps. On the phone step 4's hint now shows ("Hear it at cruise plays one steady run at the highway cruise RPM, part throttle"); steps 1 and 2 still have no hint on the phone (they do at 1280). New link under step 4: "Make it sound like a car or a sound you name". f_400_light.png, f_1280_dark.png | page 0.8 s |
| 1. Pick | 3 | "Choose from the list" focuses Maker; Maker, car. Picker note unchanged and good. | under 0.4 s |
| 2. Exhaust | 1 | Smooth-scrolls to "How loud" (2,341 px down) and focuses it. A new sixth choice under "What you want": **"Packed resonator in the line: None / One 3 × 14 in (76 × 356 mm) ahead of the muffler, each side (sized by rule for this pipe)"**. At 400 px the select shows only "One 3 × 14 in (76 × 356 mm) ahead of th…" (A2_res_400.png). | about 1 s |
| 3. Street test | 1 | "Check the street test (about 30 s)": **Likely over, 109 dB(A), likely 103 to 115** beside "Real cars of this kind 85 dB(A)". Audit three read 103 on the same build (round eleven now counts every harmonic). | **25.9 s, 28.1 s** |
| 4. Fix: resonator | 1 | Fix list item 1 now has a button "Add a 3 × 14 in (76 × 356 mm) packed resonator to the build's sound". It sets the Quick choice above and withdraws the old reading at once. Re-check: **Near the limit, 100 dB(A), likely 95 to 106**. | 28.0 s |
| 5. Fix: Mild | 1 + 1 | "Set How loud to Mild", re-check: **Near the limit, 93 dB(A), likely 88 to 99**. The list now says "“Stock quiet” orders the same muffler on this build (Cherry Bomb Turbo 16825CB, rated “Mild”) … so it would not change the reading". | **50.1 s** (button says about 30 s) |
| 6. Hear it | 1 | Jumps to Sound and plays. First line: "Pipe length not entered: this plays an example 102 in (2,591 mm), at which the H-pipe does not fit. The muffler played is the one the build sheet orders, Cherry Bomb Turbo 16825CB: its published case, 8.75 × 4.25 × 14 in (222 × 108 × 356 mm) …". | **30.3 s**; 14.5 s on a quieter moment |
| 7. Hear at cruise (with 150 in, 3,810 mm typed) | 1 | "The H-pipe is in it." "Playing" now lists the H-pipe at 12.0 in (305 mm) with its 3.8 in (95 mm) tube. | 19.7 s |

**Decisions the user had to make: 2** to a first verdict (maker, car); **4** to a reading under 95 (plus resonator,
How loud). **Taps to a sound: 5** (audit three 5). **To a street verdict: 5** (same). **To a reading under the limit:
9 taps and three checks, 104 s of waiting** (audit three: not reachable from Quick).

**Terms used without explanation:** "Helmholtz resonator" (now on the default build sheet as a side branch, alongside
the new packed resonator: two different "resonators" on one sheet), "quarter wave", "dB(A)" and "dB(C)",
"manifold half an atmosphere" (cruise preview), "15° included", "austenitic, 309 or 253MA", "Nimonic 80A",
"class 8.8 or 10.9", "texturized glass roving", "staggered pitch", "Lighthill" (Sound, jet noise), "steps" (the target
search's score unit).

**Numbers in one unit only:** "the pipe runs at 100 mm" in both previews' first paragraph (3.9 in); "1.5 in OD tube"
in "Your starting build" (38.1 mm); the target search's tube list "1.5, 1.75 … 5 in OD"; "about 3.7 kHz in a 3 in pipe"
in the valve hint (76 mm).

**Where the user had to already know something:** that "Helmholtz resonator" (side branch, 8 × 14.7 in, 203 × 374 mm)
and "Packed resonator" (in line, 3 × 14 in, 76 × 356 mm) are different parts, because the preview's "Left out" list
says only "the build sheet's resonator"; that the street caption's "default build … reads about 101 dB(A)" is not this
car (this car read 109).

**Contradictions met:**

1. **The preview's own lines still disagree about the H-pipe.** First paragraph: "The H-pipe is not in it: The
   crossover … has to sit on the line pipe (3.9 in (100 mm)): left out." "Playing:" line under it: "… Change: the pipe
   and its length, the muffler, H-pipe." (A4_preview_400.png, G2_preview_1280_dark.png). The first-line falsehood is
   gone; the third statement audit three listed is still there.
2. **"Left out: the build sheet's resonator" beside "Playing: … packed resonator 3.00 in (76.2 mm) × 14.0 in
   (356 mm)".** The left-out one is the Helmholtz side branch (no place until a length is typed); the played one is the
   new packed resonator. Same word, opposite statements, one screen.
3. **"The line is that much longer than typed"** ("the line pipe's length for the packed resonator: the pipe is too
   short to give up its 14.0 in (356 mm), so the line is that much longer than typed") when nothing was typed (the
   example length).
4. **The street caption explains a different car.** On the 1967 Camaro, reading 109 dB(A), the caption says "The
   default build's small generic chambered can (7 × 13 in, 179 × 330 mm) is what reads loud: the default V8 reads about
   101 dB(A) …". This car's build has no 7 × 13 in can (it orders a Flowmaster 50 Series Delta Flow, played as a 6 × 14 in,
   152 × 356 mm chamber). The caption is one sentence for every car, so it is true only of the page's default car.
5. **Two "first resonance" figures for the same pipe.** With 150 in (3,810 mm) typed, Quick: "That pipe's first
   (quarter wave) resonance is at about 47 Hz" (collector to tip, 100.2 in, 2,546 mm); Sound tile: "Pipe's own lowest
   note 32 Hz, its first resonance (a quarter wave)" (head to tip). Both say "Clear", so the verdict agrees, but a sound
   engineer will notice 47 against 32. (Hand check: c = 4 × 2.546 m × 47 Hz = 479 m/s and 4 × 3.810 m × 32 Hz =
   488 m/s: the same gas, two lengths.)
6. **Sound's cruise drone line names another tone.** Sound: "Drone at cruise (2,800 RPM …): the strongest line under
   200 Hz is order 4 at 187 Hz, 73 dB(A) but 84 dB(C)". Quick, Sound's own tile and Mufflers: the drone tone is 1.5× at
   70 Hz. Not wrong (one is the louder line in the run, the other the design tone), but nothing says which to design
   for.
7. **The preview goes stale silently.** After "Hear a quick preview", setting How loud to Mild on Quick (which changes
   the muffler to the Cherry Bomb) and going back to Sound still shows "The muffler played is a generic chamber … not the
   Flowmaster 50 Series Delta Flow 942450 the build sheet orders" and the old "Playing:" line, with no "this was for an
   earlier version" note. The street test does withdraw an old result (good); the preview does not.

**Dead ends:** none that stop the job. The Mild + resonator build reads 93 dB(A), under 95, but the page still says
"Near the limit" (the 88 to 99 band crosses 95); there is no further one-tap fix (converters are "Show on Options" only;
"A quieter muffler type" now says it would not change the reading).

**Compared with audit three: better.** The biggest fix is now one tap and changes the build, the sheet and the reading
(109 → 100); the preview says which muffler it plays and that the length is an example; the drone answers agree. The
remaining problems are wording (contradictions 1 to 4) and the stale preview (7). Quick is shorter: **4,593 words and
14,738 px on the phone** (audit three 6,455 words, 19,536 px).

### B. "A customer's 270° twin, full system, must pass a roadside sound check"

Phone, 400 px. Motorcycles → Yamaha → "2014+ Yamaha MT-07 / FZ-07 (270° parallel twin)".

| Step | Taps | What happened | Wait |
|---|---|---|---|
| Pick | 4 | Choose from the list, Type: Motorcycles, Maker, bike | under 0.5 s |
| Exhaust | 1 | 23.3 in (592 mm) primaries tuned for 7,750 RPM, 2-into-1, 1.75 in (44.4 mm) pipe. Resonator choice "One 2.5 × 14 in (64 × 356 mm)". Street section opens with the California motorcycle rule and says "The stock band below belongs to the type-approval test at 4,500 RPM, not to this one". | live |
| Street test | 1 | Button "Check the street test (about 30 s)". Running message: "… at 2,000 and 4,500 RPM (about 2 min, on 5 mm cells …)". Result at **about 150 to 177 s**: **"Cannot show a pass", 78 dB(A), likely 72 to 84**, then "Model on the type-approval test 88 dB(A) at 4,500 RPM, the hold" and "Real bikes on that test 93 dB(A), median, most 90 to 99". At 177 s the check was still busy (B1_after_400.png). | **over 177 s** |
| Region: EU or UK | 1 | Rule rewritten for UN R92 (plate + 3 dB(A)), type-approval test named. Button still "about 30 s". | |

**Decisions: 3** (type, maker, bike) plus the region. **Taps from Quick to a verdict: 1.**

**The verdict is now honest.** "Cannot show a pass" in large type; the model's type-approval figure (88) is set beside the
measured band (93) on the same test; the caption says the model reads stock bikes about 9 dB low "so a figure under the
limit cannot show a pass", and that stock systems are "catalysts and chambers". This was audit three's most harmful
finding; it is fixed.

**Other stumbles:**
- **Three different waits are stated for the same bike check, none right.** Quick button: "about 30 s". Quick running
  message: "about 2 min". Sound tab button: "Work out the street test level (about 3 to 4 min)", and the caption right
  under that button: "This runs the wave model once with no load at 4,500 RPM (about 30 s on a slow 2-core PC)". Seen:
  the first figures after about 2.5 min, still busy at 177 s.
- **The caption speaks about another bike and the page's history:** "on the [another bike's] preset with its Stock quiet can it
  reads about 87 dB(A) … (round eleven, on 5 mm cells; Moderate reads about 92)" and two repository paths
  (docs/RESEARCH_ABSOLUTE_LEVELS…, docs/RESEARCH_SILENCER_FLOOR…). The user has an MT-07 that read 88 at Moderate.
- **The fix list under a bike is the car list:** "measured 10 to 12 dB(A) on one car", "Keep or fit catalytic
  converters: measured 3 to 10 dB standing still on two cars", "A longer muffler case … 17 to 22 in (432 to 559 mm) on one
  car". Nothing says how a car figure carries to a bike.
- **Car items left on the bike's Quick tab:** the emissions job sheet says "Needs a CARB Executive Order … without one it
  fails the Smog Check visual as 'Modified'" while the customer wording a few lines below says "California does not Smog
  Check motorcycles"; "Oxygen sensor bungs … one behind it on OBD-II cars"; "Main pipe tube … 0.0 in (0 mm) up to the
  resonator" and "Muffler … Behind the resonator" on a build with no resonator; the Sound tab's drone tile uses the
  "102.0 in (2591 mm) … not your car's" example on a bike, and says "On the example length the check would read
  'Minor'" while Quick says "No pipe length that fits on a bike resonates with it at cruise". The target search's limit
  line on a bike: "Keep under the street test: 95 dBA at 20 in (0.5 m), 45°" (the car limit).
- **Bike intake and cam as estimates:** only in Expert. In Simple mode the 4-Stroke tab says "an intake runner 7.9 in
  (200 mm) long" in "Assumed for this run" with no "estimate" and no "Measure yours". In Expert both fields carry
  "ESTIMATE for a middleweight twin (650 to 900 cc): 7.9 in (200 mm), range 5.9 to 11.8 in (150 to 300 mm) … Measure
  yours: valve seat to the bellmouth lip, airbox lid off" and the cam "ESTIMATE … Kawasaki Ninja 650R … Measure yours:
  degree one cam at 1 mm (0.040 in)" (B3_four_expert_1280.png). Clear when found.

**Terms unexplained:** "SAE J2825", "UN R41 / ISO 5130", "type-approval test", "the hold", "plate + 3 dB(A)", "5 mm
cells", "EPA noise label".

**Compared with audit three: better on the one answer that mattered** (no false "Well under"); **worse on waiting**
(audit three 15 s with "about 30 s" on the button; now about 3 min with three stated times).

### C. "Make it sound like a named target"

Desktop 1280 px. MT-07 (twin, light) and Camaro SS 350 (V8, dark). Start here → "Make it sound like a car or a sound
you name".

- **Getting there: 1 tap** from Start here (audit three: no way in from Quick). It lands on the section (7,284 px down
  the Sound tab), but the named list is inside a closed fold: **3 more taps** to pick (open the fold, pick, "Use this
  named target"), then depth, then Find.
- **Named list:** grouped as in audit three. The card for the twin reads "Confidence: high, but from one bike only" and
  still cites a repository path under validation/ and names the owner's own vehicle; the V8 card cites
  docs/RESEARCH_TARGET_SOUNDS… and the owner's own car.
- **"Or describe it":** loudness inputs still in **phon** (three fields).
- **The countdown, twin (Quick depth):** "(timing this computer's first runs…)" for 5 s, then "the first designs take
  40 s … 30 s to go", then "30 s … 10 s to go", "nearly there"; **the first ranked designs appeared at about 35 s**. The
  stated time matched what was seen (round eleven: 36 to 37 s measured). Cancel in 0.15 to 0.55 s, "Stopped. The designs
  run so far are kept".
- **The countdown, V8 (Quick depth):** "timing this computer's first runs…" for about 20 s, then from 25 s "the first
  designs take about 2 min … about 2 min to go", counting down to "10 s to go" at 111 s and "nearly there" at about
  130 s; **the first designs appeared at 141 s** (stated about 120 s: 1.2×). The bar moved the whole time (1 % → 20 %).
  Much better than audit three's 0 % at 106 s.
- **The overall "time left" disagrees with the first-designs time on the V8:** at 35 to 105 s the bar says "about 5 min
  left" while its own label says the first designs are under 2 min away; both are true of different things, but they sit
  in one line.
- **One counter, still confusing:** on the V8 at 116 s: "Best so far on the short runs (20 designs tried, 0 at every
  speed …; 20 of at most 20 designs' worth of runs …)" directly above "No design has finished its short runs yet."
- **The designs searched are not the Quick build.** Twin: every design reads "2-into-1; two separate pipes (no link);
  reducer cone **2.45 in (62.3 mm)** to 1.62 in (41.1 mm) × 5.9 in (151 mm) … 26.4 in (670 mm) tailpipe". The Quick
  build's reducer is 1.73 in (44.0 mm) to 1.62 in (41.1 mm) × 7/16 in (11 mm). The 2.45 in is the 4-Stroke tab's
  megaphone tip on this bike. On the V8 the designs start "reducer cone **3.47 in (88.0 mm)** to 2.12 in (53.9 mm) ×
  9.6 in" while Quick's reducer is 2.45 in (62.2 mm) to 2.12 in: the 3.47 in is the 4-Stroke tab's megaphone ("opens
  from 2.45 in (62.2 mm) to 3.47 in (88.0 mm) over 7.3 in (184 mm)"). A street V8 gets a megaphone in every searched
  design. And "2-into-1; two separate pipes (no link)" says two things at once on a one-pipe bike.
- In a first, longer twin run (155 s, before Cancel) the top design read "reducer cone 2.45 in (62.3 mm) to 2.12 in
  (53.9 mm) … 2.12 in (53.9 mm) pipe": a car's pipe on a 1.75 in (44.4 mm) bike. Not seen in two later runs; noted, not
  reproduced.
- **Scope text** now says converters are in the played sound, but adds "(one in each line, since sound round seven)".

**Decisions:** 5 (open fold, named target, Use, depth, Find). **Waits:** twin first designs 35 s; V8 141 s.
**Compared with audit three: better** (a way in from Start here, a moving bar, an honest countdown), **but** the designs
are built from the 4-Stroke tab's megaphone, not from the build the user made on Quick.

### D. "Build it"

Desktop 1280 px, Camaro SS 350 with the packed resonator on; the 2016 Camaro SS (LT1) for the converter line.

- **Build sheet: 1 tap** ("Open the build sheet", 0.6 s). The five Headers checks are one line each with "Why" folds.
  Still first: "Port flange bolts or studs … Needed: fasteners rated to at least 596 °C (1105 °F): Nimonic 80A or better"
  (audit three change 23, a decision left to the owner).
- **Quick's own build still breaks one of its checks:** "Collector straight shorter than the rule of thumb: 3.7 in
  (93 mm) against 21.0 in (533 mm)".
- **The packed resonator row** is on the sheet, the order list (shell, core, packing), the build order ("Build the
  packed resonators …") and the copied build sheet and traveller, all "3.00 in (76.2 mm) ID × 14.0 in (356 mm)". The
  copied **summary** does not mention it. The sheet's row says "14 in (355.5 mm) long" in its length field and "14.0 in
  (356 mm)" in its text (14 in is 355.6 mm).
- **Converter line (2016 LT1):** "Catalytic converters, each side … at the factory position: measure it before you cut",
  with the 3 in (76 mm) rule; H-pipe "right after the converter outlets … measure from there"; build order step 5 "Measure
  where the factory converters sit … before you cut". Audit three's change 8 landed.
- **Folds:** the traveller's seven parts (joints, leak test, torque table, order list, hours, consumables, Headers checks),
  the five "Why" notes and the notch-width table are closed by default (13 folds). **Nothing a fabricator cuts to is
  hidden:** every build-sheet row with its start point and length, the J-pipe and crossover cut lengths stay open. But the
  order list (what to buy, 16 lines) is a closed fold.
- **"Expand all" on the Quick tab does not open those 13 folds** (0 of 13 open after pressing it; it opens the tab's
  sections, which were already open). Round ten says "Printing and 'expand all' open every fold": printing does (13 of 13
  open under print media); the visible button does not.
- **Copy buttons** work (clipboard read back): build sheet 10,799 characters, traveller 6,186, summary 1,770. The copied
  sheet gives lengths in decimal inches ("starts at 51.0 in (1296 mm)") where the page gives fractions ("51 1/16 in"), and
  one note ends with a stray colon ("… first-generation catalytic converters built):").
- **Bends:** "the pie-cut calculator on the Headers tab" is now a link and lands on the calculator's first field (`pc-od`).
  Still no bend table for this build.
- **Hours:** "about 4.1 to 13 h, not calibrated" (a 3.2× range, as before).
- **Fusion hand-off:** the tab notes no longer show a file path. The build order still says "the Fusion add-in routes the
  primaries through the scan and lists every bend" and the order list "the Fusion add-in builds the can and cope", with no
  way forward in the browser.

**Decisions: 0** beyond A (1 for the resonator). **Compared with audit three: better** (no made-up converter distance,
the resonator a real part, a working pie-cut link, a shorter page). Same: Nimonic 80A, collector straight, hours range,
Fusion steps. New: the visible "Expand all" does not do what the round notes say.

### E. "What's legal?" (headers, moving a converter, a cat-back, where the oxygen sensor goes)

Desktop 1280 px, 2016 Camaro SS (LT1).

- **One tap** from Quick ("Is this legal?", two such buttons on Quick) opens the Cats tab's legal check at its top, model
  year and zone filled in (0.7 s). E1_legal_1280.png.
- **Headers** ("Ahead of the last converter"): "Needs an EO … fails the Smog Check visual as 'Modified'". Answered.
- **Moving a converter** 12 in behind: "✗ Converter front face 12.0 in (305 mm) behind the factory position: outside the
  3 in (76 mm) California replacement rule" and "Light-off later by about 27 s (estimate: about 2 s per inch, 0.09 s per
  mm …)". Hand check: (109 − 44) s ÷ (900 − 150) mm = 0.087 s/mm × 304.8 mm = 26.4 s; the page rounds the rate to 0.09
  first (0.09 × 305 = 27.4). Fine as an estimate.
- **Cat-back:** "Fine for emissions … noise law (95 dB(A)) still applies".
- **Oxygen sensor:** "No, a new bung" brings angle, distance after the collector, distance before the tip, outside of a
  bend, slip joint ahead, and the sensor hex and element temperature limits.
- **"None, test pipe" on this street car:** the legal check now opens with "✗ No converter … running a street-registered
  vehicle without a converter it requires is tampering under federal law …" (E1_testpipe_1280.png), the Cats tab says the
  setting is for comparison, and the Quick traveller repeats the flag. **But the zone verdict a few lines below still
  reads "Fine for emissions."** (zone left at cat-back), so the same panel says "tampering" and "Fine for emissions".
- **Nothing seen on any page advises removing or defeating emissions equipment.** The "Never:" line is still there.

**Decisions:** 1 (where the change is) per question. **Compared with audit three: better** (converter position and test
pipe both handled); one leftover contradiction under the test-pipe flag.

---

## 2. Per-tab table

Camaro SS 350 preset, Simple mode, 400 px light. Inputs: visible fields. Words and height: the open tab's drawn text and
the page height. Small text: HTML text under 12 px (chart labels inside SVG, 11 px and below, not counted; they exist
on Quick, Headers, Cats, Mufflers, Sound, Hangers). Overflow: elements past the 400 px edge outside a scrolling box.
Paths: repository file paths in the tab's visible text. History: "round seven/eight/nine/eleven", "before round",
"the model before 2026-…". Response: tap to settled page.

| Tab | Inputs | Words (audit 3) | Height at 400 (audit 3) | HTML text < 12 px / overflow | Paths | History words | Response | Main new problem |
|---|---|---|---|---|---|---|---|---|
| Quick | 47 | 4,593 (6,455) | 14,738 px (19,536) | 0 / 0 | 1 (street caption) | "sound round eight", "round eleven" (street caption) | 0.18 s | caption about another car; "Expand all" leaves 13 folds shut |
| Options | 2 | 4,229 | 28,578 px | 0 / 0 | 0 | 0 | 0.13 s | – (engine changes now "Street in CA: an engine change …") |
| Headers | 45 | 6,070 | 16,702 px | 0 / 0 | 1 | 0 | 0.13 s | – |
| Crossover | 5 | 445 | 3,158 px | 0 / 0 | 0 | 0 | 0.12 s | – |
| Cats | 23 | 1,930 | 7,740 px | 0 / 0 | 0 (was 3) | 0 | 0.14 s | first line now "Converters on this car: 0 …" on the 1967 car |
| Mufflers | 45 | 7,418 | 19,290 px | 0 / 0 | 3 | 0 | 0.18 s | budget's pipe friction uses the 102 in (2,591 mm) example without saying so |
| Sound | 73 (77) | 5,756 | 17,635 px | 0 / 0 | 0 before a preview | "sound round nine" ×2, "since sound round seven" | 0.17 s | stale preview; history words in Simple |
| Parts | 18 | 1,510 | 6,052 px | 0 / 0 | 0 | 0 | 0.14 s | – |
| Hangers | 87 | 5,551 | 22,412 px | 0 / 0 | 1 | 0 | **0.61 s** (slowest) | – |
| 4-Stroke | 34 | 4,513 | 12,381 px | 0 / 0 | 3 | 0 | 0.15 s | megaphone 2.45 → 3.47 in (62 → 88 mm) on a street V8, used by the target search |
| 2-Stroke | 6 | 1,026 | 5,037 px | 0 / 0 | 0 | 0 | 0.11 s | – |
| Intake | 29 | 6,525 | 16,439 px | 0 / 0 | 0 | 0 | 0.12 s | – |
| Boom tubes | 19 | 993 | 5,478 px | 0 / 0 | 0 | 0 | 0.21 s | – |

No horizontal scroll on any tab at 400 px (checked light and dark, car and bike). **A tab now opens at its top**: from
6,000 px down Quick, Crossover opens at 57 px with its panel at 257 px (audit three: 2,236 px down). Every tab keeps the
one-line vehicle summary and "this tab is for" line.

**Shared figures:** cruise is one figure everywhere. The packed resonator is one size everywhere it appears (see 7).
Exhaust length: when blank, Sound, the preview and the Mufflers budget use the 102 in (2,591 mm) example; Sound and the
preview say so, the budget row "Pipe friction, 102.0 in (2591 mm)" does not.

---

## 3. The changes that would most reduce what a new user has to learn (25)

Ranked by harm first (a wrong answer the user will act on), then by how much they cut what a new user must learn.

| # | Problem (one line) | Evidence | Where | Proposed change | Effort |
|---|---|---|---|---|---|
| 1 | The target search designs from the 4-Stroke tab's megaphone, not the Quick build | Twin designs "reducer cone 2.45 in (62.3 mm) to 1.62 in" against Quick's 1.73 in (44.0 mm) to 1.62 in; V8 designs "reducer cone 3.47 in (88.0 mm) to 2.12 in" against Quick's 2.45 in (62.2 mm); 4-Stroke "opens from 2.45 in to 3.47 in over 7.3 in (184 mm)" | Sound → Design to a target sound (the spec it starts from) | Start the search from the same spec the quick preview plays (whose "Playing" line matches the Quick build), or say in the first line "searched designs use the 4-Stroke tab's collector and megaphone" | M |
| 2 | The preview does not say it is out of date after the build changes | Preview, then How loud → Mild (muffler changes): Sound still names the Flowmaster and plays the old "Playing" line | Sound, preview message and "Playing" | Withdraw it as the street test does: "This preview was for an earlier version of the build" plus the replay button | S |
| 3 | Three stated waits for the bike street test, none near the 2.5 to 3 min seen | Quick button "about 30 s"; Quick running "about 2 min"; Sound button "about 3 to 4 min" with "about 30 s" in the caption under it; still busy at 177 s | Quick → Street noise test (`#q-legal-run`); Sound → Street-legal loudness | One figure from the same rule on both tabs (round eleven's measured clock, as the target search does) | S |
| 4 | Preview: "Left out: the build sheet's resonator" beside "Playing: … packed resonator" | A4_preview_400.png | Sound preview message | Name the part: "the Helmholtz side branch (no place until the length is typed)" | S |
| 5 | Preview "Playing … Change: … H-pipe" under "The H-pipe is not in it" | A4_preview_400.png, G2_preview_1280_dark.png | Sound "Playing:" line | Drop parts that were left out from "Change:", or say what "Change:" means | S |
| 6 | The street caption describes the default car, not the user's | 1967 Camaro reads 109; caption "the default V8 reads about 101 dB(A) … small generic chambered can (7 × 13 in)" | Quick `#q-legal-real`; Sound verdict | Lead with this build's own can and reading; keep the stock-like comparison as the second sentence | S |
| 7 | The bike caption speaks of another bike's preset, "round eleven, on 5 mm cells", and two repo paths | B1_after_400.png | Quick and Sound bike caption | "On a stock bike the model reads about 9 dB under the measured figure, so a reading under the limit cannot show a pass"; history and paths to Method and sources | S |
| 8 | Bike fix list quotes car measurements | "on one car", "on two cars", "17 to 22 in (432 to 559 mm) on one car" | Quick and Sound fix list (bike) | Say "measured on cars; not measured on a bike" once, or show only the fixes a bike can take | S |
| 9 | "None, test pipe" on a street car: "✗ tampering" at the top, "Fine for emissions." below | E1_testpipe_1280.png | Cats → Legal check | When the test-pipe flag shows, replace the zone verdict with "See above" | S |
| 10 | Quick's "Expand all" does not open the traveller, the "Why" notes or the order list | 0 of 13 folds open after the button; 13 of 13 under print | Quick fold bar | Make "Expand all" open the inner folds too (as `__expandAll` and print do) | S |
| 11 | Bike items still on car wording | job sheet "fails the Smog Check visual" over "California does not Smog Check motorcycles"; "on OBD-II cars"; "0.0 in (0 mm) up to the resonator" and "Behind the resonator" with no resonator; target "Keep under … 95 dBA"; Sound drone tile "your car's" with a 102 in (2,591 mm) example | Quick traveller and sheet (bike), Sound | Branch these on the bike flag as the customer wording already is | S |
| 12 | Target designs on a bike read "2-into-1; two separate pipes (no link)" | C, twin | Target design names | Leave out the crossover clause for a one-pipe system | S |
| 13 | Two first-resonance figures, 47 Hz (Quick) and 32 Hz (Sound), for one pipe | 150 in (3,810 mm) typed | Quick → Drone check; Sound tile | Name the length each uses ("collector to tip", "head to tip"), or use one | S |
| 14 | V8 target counter: "20 designs tried" over "No design has finished its short runs yet" | C, V8, 116 s | Target "Best so far" | Count designs finished, or say "20 started" | S |
| 15 | V8 target: "about 5 min left" beside "first designs … under 2 min" in one line | C, V8 | Target progress bar | Show the first-designs countdown alone until they arrive | S |
| 16 | History and repo paths in Simple mode | Quick caption "sound round eight; round eleven …", docs/RESEARCH_ABSOLUTE_LEVELS…; Sound valve hint "(sound round nine)", weak-cylinder hint "(sound round nine)", scope "since sound round seven"; target cards validation/… and docs/…; Mufflers 3 paths, 4-Stroke 3 | Quick, Sound, target, Mufflers, 4-Stroke | Move to Method and sources (audit three change 16, unfinished) | S |
| 17 | Bike intake and cam estimates are visible only in Expert | Simple 4-Stroke: "an intake runner 7.9 in (200 mm)" with no "estimate"; Expert: "ESTIMATE … Measure yours" | 4-Stroke | Put "(estimate: measure yours)" beside the figure in Simple | S |
| 18 | Packed resonator choice cut off on a phone | "One 3 × 14 in (76 × 356 mm) ahead of th…" | Quick → What you want | Shorter option text ("One per side, 3 × 14 in (76 × 356 mm)") with the place in the hint | S |
| 19 | The button says "to the build's sound" but changes the build sheet and order list too | "Add a 3 × 14 in (76 × 356 mm) packed resonator to the build's sound" / "Take the resonator out of the sound" | Quick and Sound fix list | "Add … to the build" / "Take it out of the build" | S |
| 20 | Nimonic 80A header bolts still the first line of a street small-block's sheet | D | Quick build sheet | Owner's decision from usability round three (word it as the port tube's temperature, bolts cooler, not measured) | S (decision) |
| 21 | Quick's build fails its own collector-straight check | "3.7 in (93 mm) against 21.0 in (533 mm)" | Quick build | Apply the extension when it fits, or say why not | M |
| 22 | Target "describe it" loudness in phon | three phon fields | Target → Or describe it | Plain choices (quiet, moderate, loud) with phon in a fold | S |
| 23 | Copied summary leaves out the packed resonator; copied sheet in decimals, page in fractions | D_ss350_copy_summary.txt; "51.0 in" against "51 1/16 in" | Quick copy buttons | Add the resonator line; copy the same fractions the page shows | S |
| 24 | Budget's pipe friction uses the 102 in (2,591 mm) example silently | "Pipe friction, 102.0 in (2591 mm) at 2.12 in (53.8 mm)" with the length blank | Mufflers → Back-pressure budget | Add "(the page's example: enter yours on Quick)" | S |
| 25 | Small leftovers | "the pipe runs at 100 mm" (3.9 in); "1.5 in OD tube" (38.1 mm) in Your starting build; "3.7 kHz in a 3 in pipe" (76 mm); "line is that much longer than typed" with nothing typed; stray colon in the copied converter note; "14 in (355.5 mm)" against "14.0 in (356 mm)"; Start here steps 1 and 2 have no hint on the phone | Sound, Quick, Mufflers | Add the missing unit; reword; round the same way | S |

### The top five, argued

**1. The target search is not designing the user's exhaust.** The point of "make it sound like X" is to change the
build the user made. Every design it proposes on the twin starts with a 2.45 in (62 mm) reducer that the bike's build
does not have (its collector is 1.73 in, 44 mm), and every V8 design carries the 4-Stroke tab's 3.47 in (88 mm)
megaphone into a street car's 2.25 in (57 mm) pipes. "Use this design" would then put those parts on the tabs. The quick
preview already plays the Quick build correctly ("collector 2.45 in (62.2 mm); reducer 2.45 in to 2.12 in"), so the
right spec exists on the page.

**2. A preview that silently stays old.** The street test learned to withdraw an old reading; the preview has not.
For a sound engineer comparing "before" and "after", hearing the old muffler under a message naming the old muffler
after changing it is the one way to get a wrong conclusion from a correct model.

**3. Three waits for one bike check.** A customer's bike check now takes about three minutes; the button promises 30 s.
A user who waits 30 s, sees nothing, and presses again or leaves, never sees the honest "Cannot show a pass".

**4 and 5. The preview's message still contradicts itself in small ways.** The big falsehood is gone, but "resonator"
now means two parts and "H-pipe" is listed under "Change" while left out. Both are one-line fixes.

---

## 4. Already good: do not touch

- **The bike verdict "Cannot show a pass"** with the model's type-approval figure beside the measured band on the same
  test, and "stock systems are catalysts and chambers".
- **The packed resonator as a real part:** one Quick choice, one fix-list button, the same size (sized by rule from the
  pipe, said so) on the choice, the note, the sheet row, the order list, the build order, the budget, the copied sheet,
  the traveller and the sound; the street result withdrawn when it changes; 109 → 100 dB(A) on the 1967 car.
- **The preview's first sentence** naming the example length, whether the H-pipe fits, and which muffler is played (the
  ordered one where its case is published, a generic chamber "not the … the build sheet orders" where not).
- **The drone answers:** the tile, the summary and the Drone check all say "Not checked" on the example length (car and
  bike), and Quick answers for a typed length ("about 100.2 in (2546 mm) from the collector … clear … 48 % away";
  hand-checked: 150 − 42 − 4.125 − 3.6875 = 100.19 in; 47 ÷ 70 × 2,800 = 1,880 RPM, page 1,895 from 47.4 Hz;
  (100.2 − 67.6) ÷ 67.6 = 48 %).
- **The converter line** "at the factory position: measure it before you cut" and the H-pipe "right after the converter
  outlets", with the build order measuring first.
- **The pre-1975 car:** Cats "Converters on this car: 0", budget "none (built without them) 0.00 psi (0.00 kPa)", the
  preview "the Cats tab has none set".
- **The back-pressure budget's lead line** ("About 1.45 psi (9.97 kPa) at full power: within the budget below of 1.5 psi
  (10.3 kPa)") and the Quick muffler named in it. Hand check: 0.56 + 0.81 + 0.08 = 1.45 psi; 3.84 + 5.60 + 0.53 =
  9.97 kPa; 9.97 ÷ 10.3 = 97 % ("within (97 %)").
- **Tabs open at their top**; the Start here link to the target section; the pie-cut link; "Not set (the cruise above is
  used)"; the engine names (Chevy big-block, Pontiac 400, Chrysler 440, 426 Hemi, Gen III Hemi, Buick 455, each saying
  what is assumed).
- **The closed-valve gap box** (Expert): the arithmetic shown in both units. Hand check: 4 × 0.508 mm ÷ 41.1 mm =
  4.94 % (page 4.94 %); the default 10 % × 41.1 ÷ 4 = 1.03 mm (0.041 in) (page the same).
- **The target search's honest clock** on the twin (stated 40 → 30 s, seen 35 s) and a moving bar on the V8.
- **The legal check** (one tap, filled in, the 3 in (76 mm) rule, the test-pipe flag, "Never:").
- **Both units on every length a fabricator cuts to**, no horizontal scroll at 400 px, no HTML text under 12 px, no page
  errors.

---

## 5. Looked broken

| # | What | Screenshot | How to reproduce |
|---|---|---|---|
| 1 | Target search designs use a reducer from the 4-Stroke megaphone, not the Quick build: "reducer cone 2.45 in (62.3 mm) to 1.62 in (41.1 mm) × 5.9 in (151 mm)" on a bike whose Quick reducer is 1.73 in (44.0 mm) to 1.62 in × 7/16 in (11 mm); "reducer cone 3.47 in (88.0 mm) to 2.12 in" on the V8 | C_twin_during.png | 1280 px. Start here → Choose from the list → Type Motorcycles → Yamaha → "2014+ Yamaha MT-07 / FZ-07" → Start here "Make it sound like a car or a sound you name" → open "Or pick a named target" → "270° twin staccato" → Use this named target → How hard: Quick → Find designs for this target → wait about 40 s; read the "Best so far" list. Compare Quick's build sheet "Reducer cone" row |
| 2 | Quick's "Expand all" leaves all 13 inner folds (traveller parts, the five "Why", the notch table) closed | – | Any car → Quick → press "Expand all" under Jump to: the traveller's "34 joints … · the joints", "16 lines … · the list" stay closed. (Print preview does open them) |
| 3 | Preview stays as it was after a build change, with no stale note | G2_preview_1280_dark.png | 1280 px. Camaro SS 350 → Hear a quick preview (15 to 30 s) → Quick → How loud: Mild → Sound: the message still names the Flowmaster 50 Series Delta Flow and "chamber 6.00 in (152.4 mm) × 14.0 in (356 mm)" |
| 4 | Bike street test: "about 30 s" on the button, "about 2 min" while running, "about 3 to 4 min" on Sound with "about 30 s" under it; result after about 2.5 to 3 min, still busy at 177 s | B1_after_400.png | 400 px. MT-07 → Exhaust → Check the street test (about 30 s). Then Sound tab → Street-legal loudness: read the button and the caption under it |
| 5 | "✗ … tampering under federal law" at the top of the legal check and "Fine for emissions." at its foot | E1_testpipe_1280.png | 1280 px. Chevrolet → "2016+ Chevrolet Camaro SS (LT1)" → Is this legal? → Where is the change: cat-back → Converter type (Cats tab): "None, test pipe" |
| 6 | Bike traveller: "fails the Smog Check visual as 'Modified'" above "California does not Smog Check motorcycles"; "0.0 in (0 mm) up to the resonator" with no resonator | – | 400 px. MT-07 → Quick → Traveller, order list → order list and Emissions job sheet |
| 7 | Preview: "Left out … the build sheet's resonator" with "Playing: … packed resonator 3.00 in (76.2 mm) × 14.0 in (356 mm)"; "Change: … H-pipe" under "The H-pipe is not in it"; "longer than typed" with nothing typed | A4_preview_400.png | 400 px. Camaro SS 350 → Packed resonator: One → Hear a quick preview |
| 8 | V8 target: "20 designs tried … 20 of at most 20" above "No design has finished its short runs yet" | – | 1280 px. Camaro SS 350 → target link → "Muscle: cross-plane V8 burble" → Quick → Find → read "Best so far" at 60 to 130 s |
| 9 | First resonance 47 Hz on Quick, 32 Hz on Sound for one pipe | – | Camaro SS 350 → Exhaust length 150 → Quick Drone check line; Sound tile "Pipe's own lowest note" |

Arithmetic checked by hand and found right: the drone tones (2,800 ÷ 60 × 1.5 = 70 Hz; the twin 3,600 ÷ 60 × 1 = 60 Hz);
Quick's typed-length line (above); the resonator size rule (2.12 in × 4/3 = 2.83 → 3.0 in; 2.37 × 4/3 = 3.16 → 3.5 in;
1.62 × 4/3 = 2.16 → 2.5 in, matching the 1967 car, the 2016 car and the MT-07); the budget sum (above); the crossover
cut length on the 2016 car (6.0 − 2.5 = 3.5 in, 89 mm); the primary tube total (8 × 42 = 336 in, 8,534 mm); the bike
test speeds (the lesser of 2,000 and 75 % × 9,500 = 2,000 RPM; half of 9,000 = 4,500 RPM); the valve gap (above); the
converter light-off (26.4 s by hand, 27 on the page from a rounded rate).

---

## 6. Audit three's items: what happened to them

| Audit three | Item | Now | How it was checked |
|---|---|---|---|
| Change 1 | Bike "Well under" | **Fixed** | MT-07: "Cannot show a pass", model 88 on the type-approval test beside 93 measured (B) |
| Change 2 | Preview says the H-pipe is in it | **Partly** | First line now "The H-pipe is not in it"; "Playing … Change: … H-pipe" still there (A, contradiction 1) |
| Change 3 | Preview plays a generic chamber, not the ordered muffler | **Fixed** | At Mild it plays the Cherry Bomb's published case and says so; at Moderate it says "a generic chamber … not the Flowmaster … its case size is not published" |
| Change 4 | Quick and Sound give opposite reasons | **Fixed** (new problem) | One sentence on both tabs; but it describes the default car, not the user's (change 6 above) |
| Change 5 | No one-tap fix reaches under 95 | **Fixed** | Resonator button + Mild: 109 → 100 → 93 dB(A) (A) |
| Change 6 | Sound drone verdict on the example length | **Fixed** | Tile, summary and Drone check all "Not checked" on the Camaro and MT-07 |
| Change 7 | Pre-1975 converters counted on Cats, budget, preview | **Fixed** | Cats "Converters on this car: 0"; budget "none … 0.00 psi"; preview "the Cats tab has none set" |
| Change 8 | Made-up converter position | **Fixed** | LT1 sheet "at the factory position: measure it before you cut" (D) |
| Change 9 | Test pipe not caught | **Partly** | Flag at the top; "Fine for emissions." still below it (E) |
| Change 10 | Tab opens at the last scroll | **Fixed** | From 6,000 px, Crossover opens at 57 px |
| Change 11 | V8 target 0 % with no time | **Fixed** | Bar moves; "first designs … about 2 min"; seen at 141 s |
| Change 12 | −238.9 dB(A), −Infinity after Cancel | **Fixed** (not reproduced) | No −Infinity, NaN or −238 in the results or card after four Cancels; the "Your design now" card itself was not opened |
| Change 13 | Two counters disagree | **Partly** | One counter; on the V8 "20 designs tried" over "No design has finished" |
| Change 14 | A/B caption listener; converters "not in the sound" | **Fixed** | Scope text "The catalytic converters as set on the Cats tab are in the played sound"; the A/B caption was read from round nine's notes, not seen |
| Change 15 | Quick drone ignores a typed length | **Fixed** | 150 in line, hand-checked (section 4) |
| Change 16 | Model internals and history in Simple | **Partly** | Solver choices are Expert-only; history words and paths remain on Quick, Sound, target cards, Mufflers, 4-Stroke |
| Change 17 | Bike pages carry car items | **Partly** | Sound "Two notes on two pipes", traveller customer wording fixed; job sheet Smog Check, OBD-II cars, target 95 dBA limit, "two separate pipes" on a 2-into-1, car fix list remain |
| Change 18 | No way into the target search | **Fixed** | Start here link, 1 tap |
| Change 19 | Target words in phon, sone, acum | **Partly** | Describe inputs still in phon; cards not opened to full results here |
| Change 20 | Cats and budget give two converter figures | **Fixed** (1967 car only checked here) | Budget row "none (built without them)"; round ten's check on the default car not repeated |
| Change 21 | Budget counts the Mufflers tab's chamber; method words first | **Fixed** | Lead line, Quick muffler named, method in a fold |
| Change 22 | Closed valve reads louder: not said | **Fixed** | Hint: "closed reads about 3 dB(A) louder than the same system with no bypass"; gap box in Expert |
| Change 23 | Nimonic 80A on the first line | **Not fixed** | Still first line (owner's decision pending) |
| Change 24 | Quick too long on a phone | **Fixed** | 14,738 px, 4,593 words (from 19,536 px, 6,455) |
| Change 25 | Small leftovers | **Fixed** | Step 4 hint on phone; "Not set (the cruise above is used)"; pie-cut link opens the calculator; Options "Street in CA: an engine change …"; Buick 455 named |
| Broken 1 | "The H-pipe is in it" over "left out" | **Partly** | As change 2 |
| Broken 2 | −238.9 / −Infinity card | **Fixed** (not reproduced) | As change 12 |
| Broken 3 | Counters 3 against 17 | **Partly** | As change 13 |
| Broken 4 | V8 target 0 % after 106 s | **Fixed** | 20 % and a countdown at 106 s |
| Broken 5 | Tab opens at the previous scroll | **Fixed** | As change 10 |
| Broken 6 | Drone tile against verdicts | **Fixed** | As change 6 |
| Broken 7 | 1967 converters on Cats, budget, preview | **Fixed** | As change 7 |
| Broken 8 | 0.89 against 0.25 psi | **Fixed** (1967 car) | As change 20 |
| Broken 9 | Bike "Well under" with a V8 caption | **Fixed** | As change 1 |
| Broken 10 | Buick 455 under the small-block name | **Fixed** | "Buick 455 V8 · 1-8-4-3-6-5-7-2 (firing order assumed …)" |

**Totals (25 changes and 10 broken items): fixed 26, partly 8, not fixed 1, made worse 0.** One thing is worse although
no listed item got worse: the bike street check went from about 15 s to about 3 min while its button still says 30 s.

## 7. New since audit three: the specific checks

| Item | Understandable to this user? | Both units? | Says something untrue? |
|---|---|---|---|
| Packed resonator, Quick control | Yes; the text is cut off on a phone | Yes: "3 × 14 in (76 × 356 mm)" | "(sized by rule for this pipe)" true; fix-list button says "to the build's sound" but changes the sheet too |
| …its build-sheet row | Long, but the cut sizes are clear; "staggered pitch", "texturized glass roving" unexplained | Yes; "14 in (355.5 mm)" in the length field against "14.0 in (356 mm)" | No |
| …order list, traveller, budget | Yes ("Packed resonator shell 3.00 in (76.2 mm) ID × 14.0 in (356 mm)"; budget 0.08 psi (0.53 kPa)) | Yes | The order list's "Main pipe … up to the resonator" also appears on a bike with no resonator ("0.0 in (0 mm)") |
| …same size everywhere? | **Yes**: 3 × 14 in (76 × 356 mm) on the 1967 car (choice, note, sheet, order list, budget, preview "packed resonator 3.00 in (76.2 mm) × 14.0 in (356 mm)", copied sheet and traveller); 3.5 × 14 in (89 × 356 mm) on the 2016 car; 2.5 × 14 in (64 × 356 mm) on the MT-07 choice. Only the copied summary omits it | | |
| Preview's first line names the muffler played | Yes, both cases | Yes | No; but the message goes stale after a change (broken 3) |
| Bike street panel: test named for the region | Yes (California: J2825 at 2,000 RPM as a reference, label rule first; EU/UK: UN R41, plate + 3 dB(A)) | dB only | No |
| …hold and highest-over-release figures | "Model on the type-approval test 88 dB(A), at 4,500 RPM, the hold" seen; the release figure was not seen (still busy at 177 s) | – | Not checked |
| …"Cannot show a pass" | Yes | – | No |
| …"stock bike system is catalysts and chambers" | Yes, in the caption and on the bike's silencer text | – | No |
| …the 3 to 4 minute wait | Only on the Sound button; Quick says 30 s, then 2 min | – | **Yes**: three figures (broken 4) |
| Bike intake and cam as estimates, "Measure yours" | Yes in Expert; not marked in Simple | Yes ("7.9 in (200 mm), range 5.9 to 11.8 in (150 to 300 mm)"; "1 mm (0.040 in)") | No |
| Closed-valve gap input (Expert) | Yes; arithmetic shown; the box shows even with valve "None" | Yes | No (hand-checked) |
| Target search countdown | Yes | – | Twin: matches (35 s seen, 40 → 30 s stated). V8: 141 s seen against "about 2 min" (1.2×) |
| Folded traveller and build-sheet checks | Yes; one-line summaries say the count and total | Yes | Nothing a fabricator cuts to is hidden; the order list is folded; **"Expand all" does not open them** (print does) |
| Converter position line | Yes | Yes ("within 3 in (76 mm)") | No |
| "None, test pipe" on a street car | Yes, flagged first | – | The zone line under it still says "Fine for emissions." |
| Big-block and Hemi names | Yes; long but say what is assumed | – | No |

## Not covered

- **"Hear my exhaust"** (button says about 9 min on a car, about 2 min on the bike) and the bike street test's release
  figure: over this audit's 3-minute limit per script.
- **A full target search to its final ranking, "Use this design", A/B listening and the "Your design now" card**: only
  Quick-depth runs, cancelled, as briefed.
- **The bike street test on the EU/UK region** (the rule text was read; not run).
- **Audio quality**: headless Chromium, nothing was heard.
- **Printing to paper**: print was emulated (print media and the beforeprint event; a PDF was rendered but not read page
  by page).
- **The Fusion-hosted page and the desktop program**; **820 px tablet width**.
- Timings are from a shared 2-core machine under another builder's load: the same car preview took 14.5 s once and 30 s
  another time; the car street test 26 to 28 s at Moderate and 50 s at Mild.
