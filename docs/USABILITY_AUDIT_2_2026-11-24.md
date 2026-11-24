# Usability audit, round two (2026-11-24)

Reviewer's brief: act as a first-time user who builds exhausts for a living, is not a programmer or an acoustics
engineer, and wants to design an exhaust and hear it before building it "without learning a bunch of stuff".
Follows docs/USABILITY_ROUND1_2026-11-23.md. Nothing in the page or the tests was changed.

**How it was done.** The real page, web/index.html at `windows-app` d38a9f8 (worktree branch `agent119/ux2`), driven with
Playwright in Chromium at 400 px (phone), 820 px (tablet) and 1440 px (desktop), deviceScaleFactor 1. Every screenshot
named below was looked at before it was judged. They are in the session scratchpad folder `ux2/` (not committed). Page
text was read as drawn (innerText of the open tab, folded sections left folded unless stated). Times are wall-clock on
the shared 2-core machine **while two build agents were running tests on it**, so long jobs read slower than on a quiet
PC. They are still what a user on a weak laptop would see.

Element names in brackets (`#legal-run`, `q-cruise`) are for the build agents only.

---

## 1. Walk-throughs

### A. "Small-block V8 street car with true duals; deeper, no highway drone"

Phone, 400 px. Preset: Cars and trucks → Chevrolet → "1967–69 Chevrolet Camaro SS 350 (L48)".

| Step | Taps | What happened |
|---|---|---|
| First screen | 0 | Start here box with 4 steps. On the phone the one-line explanations under each step are hidden, so "Say what you are building: Exhaust / Intake / Turbo build" has no hint (A0_first_phone.png; the 820 and 1440 px views show them, A0_first_tablet.png). |
| 1. Pick | 3 | "Choose from the list" scrolls to Maker; pick maker; pick car. The note under the picker is good: power, torque, source, and "Idle 800 and cruise 2,800 RPM are typical values, not factory data" (A4_picked_phone.png). |
| 2. Exhaust | 1 + 3 | Scrolls to "What you want" (smooth scroll, lands correctly, A6b_exhaust_btn_400.png). Four plain pick-lists: How loud, Tone, Power where, Used on, plus What are you building. Tone "Deep" is already the default. |
| 3. Result | scroll | Tiles "Primary length 42.0 in · 1067 mm · tuned for 4,533 RPM", "Primary ID 1.37 in", "Collector ID 2.45 in", "Main pipe 2 × 2.25 in". Then "Your starting build" in sentences, a drone check, three mufflers, the build sheet. |
| 4. Hear it | scroll up + 1 | "Hear a quick preview" took **14 s** (26 s on the default page). It jumps to the Sound tab, 10,700 px down the page (A9_hear_done_phone.png). |

**Nothing to hearing a sound: about 8 taps and 60–90 s including reading.** That target (under two minutes) is met.
**To a recommended layout: yes**, on Quick, about 4,000 words long on desktop and 13,000 px tall on the phone.

Stumbling points, in the order a user meets them:

1. **The preview cannot answer the question asked.** The user asked for "no highway drone". The preview is "your build
   held at full throttle at 4,500 RPM (the speed the headers are tuned for, a pull)". There is no cruise preview, and
   the message does not say that drone is not in it.
2. **The H-pipe, the part that makes it "deeper", is left out of what is played:** "The crossover, 12.0 in (305 mm) from
   the collectors, has to sit on the line pipe (3.9 in (100 mm)): left out." (A9_hear_done_phone.png). The user is
   told the layout gives "the deeper note" and then hears a sound without it, with nothing on the first screen of the
   preview saying so.
3. **Stale wording in the player:** "Playing: … (from the Quick build (Fill in every tab))". There is no "Fill in every
   tab" button any more (round one removed it). The same caption is on "System to hear".
4. **Quick and Sound disagree on whether it will drone.** On the default page Quick says "the strongest exhaust tone is
   about 55 Hz" and puts a 55 Hz resonator in the build sheet. The Sound tab's first screen shows "Strongest tone at
   cruise 55 Hz" directly above "Drone near cruise: Likely" (T_sound_400.png), but the drone it found is a different
   tone: "the 4× tone lines up with the pipe's own resonance at 2093 RPM (140 Hz)". A user reads the tiles as "55 Hz
   drones" and builds the 55 Hz can Quick and Mufflers give them. On the muscle-car preset Quick still adds a 70 Hz
   resonator while Sound says "No drone expected from the pipe length at cruise". The cause is a hidden assumption:
   Quick's length field is blank ("blank if not known"), while Sound quietly uses its own 102 in (2591 mm) valve-to-tip
   length, which nothing marks as assumed.
5. **The default build fails its own street test.** On the muscle-car preset, "Work out the street test level" gives
   **103 dB(A), "Likely over", against 95** for the default "Moderate" chambered build, and **97 dB(A)** for "Stock
   quiet" with a turbo-style muffler. Quick's "Before you build" says street cars in California "must pass the 95 dBA
   stationary sound test", but Quick never runs that test and never shows the result. The same panel then says the model
   reads high: "over 100 dB(A) … is above every measured stationary reading the research found for a road car (a stock
   car 80 to 81 …)". A first-time user gets "Likely over" in large type and the reason not to believe it in small type
   below (A10_legal_race_camaro_1440.png).
6. **Measured or estimated is not clear on the main result.** The tiles have no confidence mark. The only statement is
   in the intro paragraph ("Every figure is a first cut to build, listen to and trim"). The Sound tab says how far the
   played sound can be trusted only in long notes. There is no one-line "how much to trust what you hear" next to the
   play button.
7. **A 1967 car gets catalytic converters and 4 oxygen-sensor bungs** ("one ahead of each converter, one behind it on
   OBD-II cars") in its build sheet and order list, and "Street cars in California need working catalytic converters".
   The build does not use the model year. See E.
8. **Defaults that mislead on this job.** Cruise is 2,800 RPM ("typical values"). Drone advice depends on it, and many
   overdrive street cars cruise far lower. The cruise field is not on the Quick tab in Simple mode, so the user never sees
   the number the drone advice rests on unless they read the picker note.

### B. "A customer's 270° twin, full system, must pass a roadside sound check"

Phone, 400 px. Motorcycles → Yamaha → "2014+ Yamaha MT-07 / FZ-07 (270° parallel twin)".

- **Pick to layout: 3 taps.** Quick gives primaries "23.3 in (592 mm) · tuned for 7,750 RPM", a 2-into-1 and a 1.75 in
  pipe, plus three silencers. It says plainly that "The silencers listed below are 2 in (51 mm) at the inlet, so the
  1.75 in (44.4 mm) pipe needs a sleeve or reducer". Good.
- **V8 wording on a twin.** "The pulses in each collector are uneven (closest 270° apart), the source of the classic
  burble. A 180° header evens them out, but its tubes cross between the banks." A parallel twin has no banks and one
  collector. The target-sound panel does the same: "the source of the burble on true duals (a cross-plane V8's
  banks …)", "A crossover joins the banks instead".
- A silencer card shows "outlet ?" (a missing figure shown as a question mark).
- **Header lengths** are on Quick and Headers and agree (the round-one link works).
- **Stationary test (Sound → Street-legal loudness → "Work out the street test level"): 11 taps or long scrolls from
  Quick on the phone; the run took 10 s** with a clear progress note ("Running the wave model with no load at 2,000
  RPM (about 30 s on a slow 2-core PC)…", B3_legal_running_phone.png). The result: "79 dB(A) … Likely range 73 to 84 …
  Against 96 dB(A): Well under" (B4_legal_result_phone.png).
- **Stumbles:**
  1. The panel opens with the **car** rule ("California's limit is 95 dBA for cars under 6,000 lb"), then at the end of
     the next paragraph: "California's referee does not test motorcycles." The 96 dB(A) it scores against is **another
     state's** motorcycle limit. A user checking a California roadside test is not told which limit applies to them.
  2. **"How loud" has no effect on the bike's reading.** Quick "Moderate" and "Race, near open pipe" both give exactly
     79 dB(A) (b3 run; the Quick muffler line changes, the test does not). The same check on the V8 does move
     (97 / 103 / 105 dB(A) for Stock quiet / Moderate / Race), so this is the bike path only. Either the bike silencer
     choice does not reach the model, or the result is reused. In both cases the number cannot guide a choice.
  3. **No "what to change if it fails".** When the V8 reads "Likely over", the panel lists no fixes (bigger can, more
     packing, a resonator, a turned-down tip, lower idle) and has no link to Options "Quieter". It explains why the
     number may be wrong and stops there. Dead end.
  4. The 92 dB(A) idle limit is in the table, but it is not computed.

### C. "Make it sound like a named target"

Tablet 820 px and phone 400 px, Sound tab → "Design to a target sound".

- **Getting there.** The section is the 11th fold on the Sound tab. It is 8 sections and about 3,000 words below the top,
  with no link to it from Quick, Start here or Options. Picking a named target takes 3 taps: open "Or pick a named
  target", pick, "Use this named target". The list has 26 entries. 6 of them say "(not searchable)" and 2 say "(direction
  only)" (C1_named_open_820.png). These are constraints and checks mixed in with sounds you can pick.
- **The honest-limits message is there and is right in substance:** "What the exhaust cannot do for this target … The
  exhaust can bring up the orders below the firing order (burble), not take the firing tone away"
  (C6_desc_card_phone.png, C7_limits_phone.png). But it is written in units a fabricator does not use: "loudest line
  90 to 180 Hz … 23.0 semitones (1.92 octaves) lower", "lope 0.1 to 0.2 vacil", "sharpness 0.0 to 0.7 acum", "62.0 to
  66.0 phon", "0.12 to 0.16 asper". "Deep and quiet" sets full-throttle loudness to "100.0 to 104.0 phon", which nobody
  would call quiet.
- **Confidence label contradicts itself:** "Confidence: high (one bike)."
- **The target search is broken. Every search that is not exhaustive stops with "The search stopped: nx is not
  defined".**
  - Reproduced on the twin after 15 s with "270° twin staccato", Quick depth (C4_results_820.png).
  - Reproduced on the V8 after 116 s with "Deep and quiet", Quick depth (C8_search_stopped_phone.png).
  - Cause: web/index.html line 16970. The statement `const nx=tgtPolicyNext(P,R.short); …` sits **after** a `//`
    comment on the same line ("(a time budget: … about a quarter of it) const nx=…"), so it is commented out. Next
    line: `if(!nx.cs.length)`. It first appears in the WIP commit f0c7e4f (target round three). Because of it, **no
    search result, and so no A/B listening of results, could be reached** in this audit.
  - Under the error the result box still says "Still searching: this list re-ranks as runs finish."
- The depth setting says "Quick: at most 20 designs on short runs". The first progress line says "Searching 1,078
  designs in 20 families". Both are true, because the search screens 1,078 and runs at most 20, but a user reads them as
  contradictory.
- The time note under the search says a V8 search takes "52 to 99 minutes" (Normal). That is an honest figure, and it is
  also the longest wait in the program. It is not on the button.
- **The search's own cruise speed field (`tgt-cruise`) defaults to 2,000 RPM and is not linked to the build.** Its text
  says "cruise 2,000 RPM → 133 Hz" while the same tab's Cruise field says 2,200 (default page) or 3,600 (the twin).

### D. "Build it"

Desktop 1440 px, muscle-car preset, default choices.

- **Build sheet: 1 tap ("Open the build sheet").** In flow order, every part with ID and OD in both units, start
  distance from the flange to 1/16 in, then the order list, build order, traveller (36 numbered joints, "weld on the
  bench" / "fit on the car"), torque table, heat growth, sign-off line, order list with price fields, hours, gas and
  filler. "Copy traveller", "Copy build sheet" and "Copy summary" all work. This is the best part of the program for this
  user. It speaks the shop's language.
- **Cut list.** Straight lengths only: "8 × 38.2 in (969 mm) straight length … plus whatever the bends take; the route
  sets them". **There is no bend table in the browser.** The bend data comes from the Fusion add-in ("the Fusion add-in
  routes the primaries through the scan and lists every bend"). The pie-cut calculator on Headers is the only bend tool
  on the page, and Quick does not link to it.
- **Hours:** "Estimate 4.7 to 15 h · not calibrated: import your job log below". Honest, but a 3× range. It needs 8
  per-task hour fields the user has to fill before it narrows.
- **Order list:** "Total of the priced lines (0 of 13) 0.00". Fine. The list is the build list with a price column.
- **Durability warnings do not reach the build sheet.** The Headers tab, on the same build, shows **11 warnings**,
  including:
  - "V-band clamp at the collector: Too hot for a standard clamp: 526 °C (979 °F) … Use a high-temperature band". The
    build sheet orders "V-band clamps: 2.5 in (63.5 mm) tube, 2" with no grade.
  - "Port flange bolts or studs: Too hot for these: the flange runs near 596 °C (1105 °F) … against 370 °C … for carbon
    steel, class 8.8 or 10.9". The build sheet's torque table lists "Header bolts, 3/8 in 25 ft-lb" with no grade.
  - "Collector straight shorter than the rule of thumb. 3.7 in (93 mm) against 21.0 in (533 mm)". That is Quick's own
    collector.
  - "Restraint across a rigid tie: Yields every heat cycle", "Leg flexibility: Too stiff".

  A user who works from the build sheet never sees these.
- **Fusion hand-off.** Outside Fusion the add-in buttons are **not shown at all** (`hgFusion()` returns '' when not in
  Fusion; the same for the other panels). They are not shown as unavailable. What a browser user does see are sentences
  that send them to it: "the Fusion add-in builds the can and cope", "the Fusion add-in routes the primaries …",
  "Charge piping from a scan runs in the Fusion add-in: open this page in Fusion's Exhaust Tuner panel …", "needs the
  Exhaust Tuner program or the Fusion panel". No sentence says how to get the add-in or the program, or that this page
  is the same page that runs inside it. "Install or update the Fusion add-in" exists only in the desktop program's menu.
- **The Crossover tab and Quick give different tube lengths for the same H-pipe.** Quick: "H-pipe balance tube … 3.5 in
  (89 mm) between the pipe walls". Crossover tab: "Tube length between the pipe walls 3.6 in (92 mm)". Same 6.0 in
  spacing. Crossover subtracts the inside diameter, Quick the outside. A fabricator cutting to the Crossover tab's figure
  is 1/8 in off.

### E. "What's legal?" (headers, moving a converter, a cat-back, where the oxygen sensor goes)

- **There is no place that answers this.** Searching as a user would, the legal facts are spread over:
  - Quick's "Before you build" (2 sentences).
  - A converter line in the build sheet ("In California a street car needs an approved replacement for that vehicle
    (CARB Executive Order)").
  - The last fold of the Cats tab, "Street use (reference)": one paragraph, which ends "Information, not legal advice".
  - Options: a "Street" row on each of 64 cards, e.g. "Long-tube headers: Street in CA: needs a CARB EO", "Resonator
    delete or straight mid-pipe: Street: watch the 95 dBA limit for cars".
  - The Sound tab's street-test panel (noise only).
- **Headers:** answered on Options only ("needs a CARB EO"). Found in about 6 taps if you think of looking at Options.
  Nothing on Headers or Quick says so.
- **Moving a converter:** not answered anywhere. The build sheet says "Closer to the engine they light off sooner but run
  hotter (Cats tab)", which reads as an invitation to move it.
- **Cat-back:** only by putting two facts together (noise limit on Sound; mufflers "Street: usually fine" on Options).
- **Model year is never used.** A 1967 car is told it needs converters and post-converter sensors (see A7).
- **Oxygen sensor position:** only "one ahead of each converter, one behind it on OBD-II cars; mount above horizontal so
  water drains off the sensor". There is nothing on distance from the collector or the converter, nothing for a
  wide-band tuning sensor on a car without converters, and nothing for headers that move the merge. The Sound tab does
  say that a probe "sings near 1181 Hz … so keep probes short", in the middle of a physics note.
- Options marks a flat-plane crank swap "Street: usually fine". An engine change on a California street car is a referee
  matter. The "Street" column is labelled "a California reference, not a filter", but it reads as advice.

---

## 2. Per-tab table

13 tabs: Quick, 4-Stroke, 2-Stroke, Sound, Intake, Headers, Crossover, Mufflers, Cats, Boom tubes, Hangers, Parts,
Options.

How the columns were measured. Inputs: the visible fields in Simple mode on the default page (the whole tab, since no
tab shows a result only after its inputs). Words: the tab's drawn text, sections folded as the page opens them.
Response: the time from opening the tab, or pressing its main button, to a settled page. Small text: computed font size
under 12 px. Targets: fields are 36 px tall and pick-lists 39 px at every width. At 400 px, buttons and "More about
this" are 40 px. At 1440 px "More about this" is 28 px and the Options chips 34 px. Nothing reaches 44 px. No tab
scrolled sideways at 400 px in its default state; the tab strip scrolls by design.

| Tab | What a first-time user thinks it is for | First screen says "what do I do here"? | Inputs | Words | Jargon met on the tab, unexplained | Units / both systems | Confidence on results | 400 px | Text < 12 px | Main action, time, progress |
|---|---|---|---|---|---|---|---|---|---|---|
| Quick | "Answer a few questions, get my system" | Yes, at desktop: Start here, then the picker. On the phone the step hints are hidden. | 37 | 4,000 | "1.5× crank speed", "Helmholtz", "J-pipe", "mean effective pressure", "15° included" | Good: both units nearly everywhere; tiles show ID while tube is bought by OD | Tiles: none. Text: "typical", "estimated", "not calibrated" | No overflow; 13,200 px tall | 69 traveller notes at 11.3 px, unit labels in fields at 10.4 px | Live; field edit under 0.1 s |
| 4-Stroke | "Same as Headers?" Its job (one-cylinder wave tuning and simulation) is not said | No: picker, then three tiles including "Megaphone length 8.6 in" on a street V8 | 33 | 3,600 | "Tuning RPM", "Exhaust opening … BBDC" (now behind the cam list), "merge loss K", "AVG.DAT / INS.DAT", "cycles per run" | Good | Sim result: assumptions listed under the button | OK | Unit labels 10.4 px | "Run the simulation": **71 s**, "Running…" + Cancel, no percentage |
| 2-Stroke | Clear to a 2-stroke builder | Yes: 4 inputs, 3 tiles | 4 | 880 | "Stinger", "belly", "diffuser", "port duration" (normal in that trade) | Good | None on tiles | OK | Unit labels | Live |
| Sound | "Hear it" | No: picker, then "Strongest tone at cruise 55 Hz / Pipe's own lowest note 47 Hz / Drone near cruise Likely", which read as one story and are not (A4 above) | **70** | 5,100 | "quarter wave", "mode 2", "span mode", "panel mode 1,1", "half-power width", "dB(C)", "phon", "acum", "vacil", "asper", "Levine-Schwinger", "Kirchhoff", "SRL, U^5", "Strouhal", "orders" | Good | Street test has a range (±5.6 dB). The sound itself has none next to the play button | OK; 16,900 px tall | Unit labels | Quick preview **14–26 s** (progress note); street test **10–35 s** (note); "Hear my exhaust" **not finished after 6 min 10 s**, progress said "about 48 min left"; target search fails |
| Intake | "Air filter / intake tube" | Partly. The first info box is a bend-loss cross-check with three citations | 28 | 6,300 | "K", "Helmholtz", "VE", "plenum", "bellmouth lip radius" | Good | Some | OK | Unit labels | Live |
| Headers | "Header lengths" | Yes: runner length, collector, a warning about pulse spacing | 42 | 5,250 | "Closest pulses 90°", "lobe separation", "CLR", "kerf", "sensitisation", "sigma phase", "chloride stress corrosion" | Good | Warnings have a "high/medium" column | OK | 7 notes at 11.3 px | Live |
| Crossover | "H or X pipe" | Yes. The shortest, clearest tab | 5 | 380 | none | Good; wall-thickness mismatch with Quick (D) | None | OK | Unit labels | Live |
| Mufflers | "Pick or design a muffler" | No: the first tiles are "Helmholtz volume 701 cu in", "J-pipe length 62.7 in", "Tap in at near valve · pipe is short for this tone" | 35 | 6,200 | "Helmholtz", "J-pipe", "quarter wave", "flow resistivity", "frequency parameter" | Good | 91 hedge words on the tab | OK; 34,300 px tall | 11 "maker's words" badges at 11.5 px | "Find designs" **3.5 s**, has a running state |
| Cats | "Converter choice" | Partly: tiles are fine; the first note is "Open frontal area 94.4 %: square-cell formula … (validation/gaspath/substrate_geometry.csv)" | 13 | 1,200 | "cpsi", "Reynolds number 888, laminar", "open frontal area" | Good | "about", "an approximation" | OK | psi/hp/dB labels | Live |
| Boom tubes | Unclear to most fabricators (the name) | No line on what a boom tube is | 19 | 940 | "boom tube", "flat run", "rib spacing" | Good | None | OK | Unit labels | Live |
| Hangers | "Hanger tabs and brackets" | Yes, with a drawing | **86** | 5,400 | "yield", "isolates … N/mm", "design acceleration g" | Good | 20 warning cells | OK; 22,000 px tall | **71 cells at 11.3 px, 28 at 10.4 px** | Tab opens in **0.4–0.5 s** (slowest tab) |
| Parts | "Catalogue" | Yes, but it is not filtered to the build: "Every size", "305 of 305 mufflers (the first 300 are shown …)" | 18 | **33,700** | "estimated from type" | Good | Each card: "maker's words" / "estimated from type" badge at 11.5 px | **127,000 px tall on a phone** | 108 badges at 11.5 px | 0.4 s |
| Options | "What can I change?" | **Yes, the best first screen:** "What do you want to change? Deeper · Louder · Quieter · Less drone · Less rasp …" | 2 | 3,200 | little | n/a | "Loudness and drone are against a stock-style system" | OK; 25,000 px tall | "new tech" tags at 11.5 px | Live |

Every tab except Quick and Options opens on the phone with the same vehicle picker and the same "Simple mode hides the
fine-tuning inputs…" sentence. That fills the whole first screen (T_*_400.png), and the tab's own content starts about
480 px down. None of the 11 other tabs has a one-line "This tab is for …".

**Order of the tabs against a real job.** A job runs engine → headers → collector → crossover → converters → mufflers →
tailpipe and hangers → sound and legal check → parts to order. The strip runs Quick, 4-Stroke, 2-Stroke, Sound, Intake,
Headers, Crossover, Mufflers, Cats, Boom tubes, Hangers, Parts, Options. So:

- Sound comes before any part is designed.
- Intake sits in the middle of the exhaust parts.
- Cats come after Mufflers, the reverse of flow order.
- Options, the friendliest page, is last.

**Duplicated inputs and whether they stay in step:**

- **Cruise RPM** is asked on Quick (Expert only, `q-cruise`), Sound, Intake, Cats and the target search (`tgt-cruise`,
  default 2,000, never linked). Changing Sound's cruise to 1,900 left Quick at 2,200 ("At a 2,200 RPM cruise …"),
  Cats and Intake at 2,200, Mufflers' tone at 55 Hz and the target at 2,000. That is the round-one rule ("your value
  stays"), but no other tab follows a value set by hand.
- **Exhaust length:** Quick (blank), Sound (102 in default, unmarked) and Mufflers. This causes the drone contradiction
  in A4.
- **Redline:** the Sound tab works with 6,500 RPM on the default page (the target panel: "at 6,500 RPM fires at
  433 Hz"). The 4-Stroke tab's Engine Simulator export shows "Redline 5700".
- **Engine and firing order:** a separate pick-list on Quick, 4-Stroke, Sound, Intake and Headers, plus a 3-way engine
  type on Cats and Boom tubes. Each list has about 90 entries, and car and bike engines are mixed.
- **Cam and pipe size:** in step (round one).

**Warnings and "estimate" labels on the busiest tabs** (muscle-car preset):

- Headers: 11 warning boxes or cells.
- Hangers: 20.
- Mufflers: 91 hedge words ("estimate", "about", "±", "assumed", "rough").
- Parts: 341, almost all "estimated from type" or "maker's words" badges.
- Sound: 28.

On Headers the two warnings that change what you buy (clamp grade, bolt grade) sit among chloride-stress-corrosion,
sensitisation and sigma-phase notes of the same weight.

**Dead ends** (a result with no "what next"):

- Street test "Likely over" (no fixes).
- Target search error (no retry advice).
- Quick resonator with no length ("where it goes depends on the whole length (enter it above)": the field is up at the
  top, and the link "Go to Exhaust length" does take you there, which is good).
- Order list with no prices.
- Every Fusion mention for a browser user.

**First 30 seconds on a phone.** The Start here box is the first thing seen and works. But:

- the step hints are hidden;
- "Hear a quick preview" works before any engine is picked and plays the example V8 without saying it is an example;
- the 13-tab strip shows 3½ tabs at a time;
- the Settings button hides Simple/Expert, units and the 1/16–1/64 fraction toggle, none of which a newcomer needs to
  find.

That is acceptable. The problem is the next 5 minutes, not the first 30 seconds.

---

## 3. The 25 changes that would most reduce what a new user has to learn

Ranked by how much they cut what a new user must learn or guess, with breakage first.

| # | Problem (one line) | Where | Proposed change | Effort | Kind |
|---|---|---|---|---|---|
| 1 | Target search always stops: "nx is not defined" | Sound → Design to a target sound; index.html line 16970 | Move `const nx=tgtPolicyNext(…)` out of the `//` comment onto its own line. Add a test that runs a Quick-depth search to the first result | S | flow (bug) |
| 2 | The build Quick recommends fails Quick's own street test, and Quick never says so | Quick, Sound street test | Run (or estimate) the street test from Quick for street builds and show one tile: "Street test: likely pass / borderline / likely over, ±6 dB, not calibrated". If over, list the 3 changes that drop it most | M | flow |
| 3 | Quick, Sound and Mufflers name different drone tones (55 Hz vs 140 Hz) for the same build; Sound uses a 102 in length nobody entered | Quick drone check, Sound tiles, Mufflers | One drone verdict for the build, computed in one place and shown the same on all three tabs. If the length is unknown, say "drone not checked: enter the head-to-tip length", and do not show "Likely" from an assumed length. Mark Sound's 102 in as assumed | M | flow / defaults |
| 4 | The street test gives no "what to change" when it fails, and disowns its own number in the small print | Sound → Street-legal loudness | Under "Likely over", a "To bring it down" list (bigger case, packed straight-through, resonator, turn-down tip, the Options "Quieter" cards). Move "the model reads high against measured cars" into the verdict line ("likely over (the model reads 10–15 dB high on measured cars)") | S | wording / flow |
| 5 | Quick preview is full throttle only and leaves the H-pipe out, while the user asked about drone and depth | Start here step 4, Sound | Offer "Hear it at cruise" beside the pull (one steady run at the cruise RPM, same cost). Put "Left out of this preview: the H-pipe" in the first line of the preview message, not in a list below | M | flow / wording |
| 6 | Headers durability warnings that change the order (clamp grade, bolt grade, collector straight) never reach the build sheet | Headers → Quick build sheet / order list | Carry every "change what you buy" warning into the order list line ("V-band clamps, high-temperature grade (collector runs 526 °C)") and the torque table ("studs: not class 8.8/10.9 at this heat") | M | flow |
| 7 | No one place answers "is this street-legal here?" | Cats fold, Options, Quick | One "Street-legal check" box on Quick: headers (EO needed), converters (approved replacement; moving them needs an EO), cat-back (noise only), with the vehicle's model year (no converters required on cars built without them) and a link to the street test | M | flow / wording |
| 8 | Model year is ignored: a 1967 car gets converters and OBD-II sensor bungs | Quick build sheet, order list | Use the preset's year. Before the model year converters were fitted, drop the converters and bungs (offer one wide-band bung) and change the "Before you build" sentence | S | defaults |
| 9 | Every tab's first phone screen is the vehicle picker and the Simple-mode sentence | All tabs but Quick and Options | Collapse the picker to one line on every tab but Quick ("Engine: 1967–69 … 350 (L48) · change"), and drop the repeated sentence. Put a one-line "This tab is for …" there instead | S | layout |
| 10 | Tab order does not follow the job; the friendliest tab (Options) is last | Tab strip | Order: Quick, Options ("What do you want to change?"), Headers, Crossover, Cats, Mufflers, Hangers, Sound, Parts, then a "More" group: 4-Stroke, 2-Stroke, Intake, Boom tubes | S | layout |
| 11 | Bike path uses V8 words ("banks", "true duals", "crossover", "180° header … cross between the banks") | Quick text, target limits panel | Branch the sentences on cylinder count/layout. For a twin: "the 270° gaps give the off-beat note; a 2-into-1 keeps it" | S | wording |
| 12 | Bike street test: car limit first, then "California's referee does not test motorcycles", then scored against another state's limit | Sound → Street-legal loudness | For a bike, open with what applies in the user's state (or "no state test; here is the nearest published limit"), and keep car text out | S | wording |
| 13 | Bike "How loud" choice does not change the street-test reading (79 dB(A) for Moderate and Race) | Quick → Sound street test (bikes) | Find why the silencer choice does not reach the no-load run, or why the result is reused. Add a test: Race reads louder than Moderate on a bike | M | flow (bug) |
| 14 | "Hear my exhaust" takes minutes to tens of minutes; the button says nothing about it, and the progress label reads "Hear a misfire" | Sound → Hear the model | Put the expected time on the button ("about 10 min on this PC"). Fix the progress name: `progSet` names it "Hear a misfire" whenever any variant has a dead cylinder, which the idle sequence's variants seem to have. The summary line "(4 designs × 1 speeds)" against "34 runs" also reads wrong | S | wording (bug) |
| 15 | Target card speaks phon, acum, vacil, asper, semitones | Sound → target card and limits | Lead each line with plain words ("deeper than this engine can go at the top: the lowest note it can make is about 340 Hz") and keep the units in a fold | S | wording |
| 16 | Named-target list mixes sounds with checks ("not searchable", "direction only") | Target picker | Two groups: "Sounds you can aim for" and "Checks to add" | S | layout |
| 17 | `tgt-cruise` defaults to 2,000 and is not linked to the build | Target search | Fill it from the build like the other cruise fields | S | defaults |
| 18 | Fusion features are invisible in a browser, but the text keeps sending the user there | Quick build sheet, Intake, Mufflers, Hangers | Where a Fusion step is mentioned, show a disabled button "Build it in Fusion (needs the add-in)" with one line on what the add-in is and where it comes from | S | layout / wording |
| 19 | No bend table in the browser; the pie-cut calculator is not linked from the build sheet | Quick build sheet → Headers | Under "Primary tube … plus whatever the bends take", link "Bends you cut yourself: pie-cut calculator" | S | flow |
| 20 | Crossover tab's tube length uses ID, Quick's uses OD (3.6 vs 3.5 in) | Crossover, Quick | Use the same cut length (pipe-wall to pipe-wall on the outside, plus cope) in both, and label it "cut length" | S | defaults |
| 21 | Parts tab is not filtered to the build: 305 mufflers, 127,000 px on a phone | Parts | Open filtered to the build's pipe size and kind, with "Show all" | S | defaults |
| 22 | Main tiles carry no confidence mark | Quick, Sound, Mufflers, Cats tiles | A small tag under each tile: "rule of thumb", "model, not checked on a car", "measured" | M | wording |
| 23 | The cruise RPM behind every drone answer is hidden in Simple mode on Quick, and defaults to 2,800 for older cars | Quick | Show "Highway cruise RPM" in Simple mode next to "Used on", with "check your tach at 65 mph" as its hint | S | defaults / layout |
| 24 | Repo file paths and paper citations in the first info boxes ("validation/gaspath/substrate_geometry.csv", "docs/SOUND_REALISM_…") | Cats, Intake, Sound, Quick | Move file paths and citations into "Method and sources". Keep the first screen to what it means | S | wording |
| 25 | Text and targets below size: traveller notes and hanger tables at 11.3 px, confidence badges at 11.5 px, unit labels at 10.4 px; fields 36 px, desktop "More about this" 28 px | Quick traveller, Hangers, Parts, all fields | 12 px minimum for any text that carries meaning (especially the confidence badges); 44 px field height at phone width | S | layout |

### The top five, argued

**1. The target search bug.** "I want it to sound like X" is the feature most likely to bring this user to the program,
and at d38a9f8 it cannot return a single design. The failure is cheap to fix (one line break) and expensive to leave
(a red error after up to two minutes, with "Still searching" under it). It also hid the whole A/B listening flow from
this audit, so that part is still unreviewed. A test that runs one Quick-depth search to its first ranked design would
have caught it. The existing target tests evidently cover only the exhaustive path.

**2. Quick's build against its own street test.** The user's first and simplest question about a street car is "will it
pass?". The program has the answer one tab away and gives the opposite of Quick's assurance: Quick recommends a
"Moderate" chambered system "for the street", and the Sound tab rates it "Likely over" at 103 dB(A). Either the build or
the test is wrong, and probably the test, by its own admission ("above every measured stationary reading the research
found for a road car"). Whichever it is, the user should not have to find the contradiction. Showing the verdict on
Quick, with the calibration caveat in the same line, makes the program honest in one place instead of confident in two
directions.

**3. One drone answer.** Drone is the reason a street customer pays for a custom exhaust. Today the answer depends on
which tab you read. Quick gives a 55 Hz resonator and a list of pipe lengths to avoid. The Sound tab's first screen puts
"Strongest tone 55 Hz" above "Drone: Likely", where the drone is actually a 140 Hz tone on a pipe length the user never
entered. Mufflers designs a 55 Hz can. A fabricator who builds the can Quick lists may fix nothing. The fix is to work
the verdict out once, say which tone and which length it uses, and refuse to say "Likely" or "No drone" until the length
is known.

**4. A failing street test must say what to do.** "Likely over" with no next step is the worst dead end on the page,
because it comes at the end of the job. The data needed is already there: the Options cards are tagged "Quieter", and
the muffler and resonator designers exist. A short list of the changes that lower the stationary reading most, each
linking to the tab that makes it, turns a verdict into a plan. Moving the "model reads high" caveat into the verdict
line stops the user from either panicking or ignoring it.

**5. Hearing what was asked.** The quick preview is a real success (14–26 s, clear about what it leaves out). But it
answers "what does a pull sound like" while the street customer asks "will it drone at 70 mph", and it drops the H-pipe
that the layout recommends for depth. A second preview button at the cruise speed, the same one steady run, costs no
new physics and matches the question. The left-out parts belong in the first line of the message, not in a bullet list
under it.

---

## 4. Already good: do not touch

- **Start here, steps 1–3, and the Quick form.** Four plain pick-lists ("How loud", "Tone", "Power where", "Used on")
  and a build in sentences. The Exhaust button scrolls to and focuses the form.
- **The build sheet, traveller, torque table and order list.** In flow order, both units on every length, lengths to
  the fraction, "weld on the bench / fit on the car", a hold point, a sign-off line, and "Copy traveller". This is the
  shop's own language.
- **The picker's note:** power with its source, gross vs net explained, and "Idle 800 and cruise 2,800 RPM are typical
  values, not factory data". This is the honesty pattern to copy elsewhere.
- **The round-one build link.** Header length and tuned RPM agree on Quick, Headers and 4-Stroke for both the V8 and
  the twin. "Filled in from the Quick build (…). Change any field: your value is kept and marked."
- **Options' first screen** ("What do you want to change? Deeper · Louder · Quieter · Less drone …") with a
  loudness/drone/power/street row on every card and "Work it out on the … tab" buttons.
- **The street test's honesty:** a likely range (±5.6 dB), dB(C) beside dB(A) "because A-weighting … hides drone", and
  the measured-cars sanity check. Keep all of it. Only move it (change 4).
- **The honest-limits panel of the target feature** ("No exhaust part changes it"). Keep the substance, change the units
  (change 15).
- **Progress and Cancel on every long job:** preview, street test, simulation, target search.
- **Both units everywhere** a fabricator reads a length (round one held). No horizontal page scroll at 400 px on any tab.
- **The Crossover and 2-Stroke tabs:** short, one job each, a drawing to scale.
- **"Go to Exhaust length"** on Quick, which takes the user to the one field the resonator position needs.

---

## 5. Looked broken

| # | What | Screenshot | How to reproduce |
|---|---|---|---|
| 1 | Target search stops: "The search stopped: nx is not defined" | C4_results_820.png, C8_search_stopped_phone.png | Any vehicle (e.g. Motorcycles → Yamaha → MT-07, or the default V8) → Sound → Design to a target sound → pick a named target or a described one, "Use …" → How hard to search: Quick → Find designs for this target. Fails in 15–120 s. Cause: index.html:16970, the `const nx=` statement inside a `//` comment |
| 2 | Under that error the box says "Still searching: this list re-ranks as runs finish" | C8_search_stopped_phone.png | As 1 |
| 3 | "Hear my exhaust" progress is labelled "Hear a misfire: uneven combustion, cycle 1 of 25 · step 2 of 34 · … about 48 min left"; message "Simulating 34 runs … (4 designs × 1 speeds)" | E5_hear_full_1440.png | Default page → Sound → Hear my exhaust. Label from `progSet(... name: Ss.some(S=>S.dead&&S.dead.length) ? 'Hear a misfire' …)` at index.html:14520. Not finished after 6 min 10 s (machine shared with two test runs) while the page says "the idle part takes about 4 min" |
| 4 | Bike street test identical for "Moderate" and "Race, near open pipe" (79 dB(A)) | B4_legal_result_phone.png, B5_legal_race_1440.png | MT-07 preset → Quick How loud: Moderate → Sound → Work out the street test level. New page, MT-07, How loud: Race → same. The V8 preset does change (97/103/105) |
| 5 | Stale caption "(from the Quick build (Fill in every tab))" in "Playing:" and "System to hear" | A9_hear_done_phone.png | Start here → Hear a quick preview. Known from round one, still there |
| 6 | Sound tiles "Strongest tone 55 Hz" over "Drone near cruise: Likely", where the drone is the 140 Hz 4× tone; Quick and Mufflers design a 55 Hz resonator | T_sound_400.png, T_mufflers_400.png | Default page, Sound tab first screen; compare Quick → Drone check |
| 7 | Crossover tube 3.6 in on Crossover vs 3.5 in on Quick for the same H-pipe | T_crossover_1440.png | Default page: Quick build sheet "H-pipe … 3.5 in (89 mm) between the pipe walls" vs Crossover "Tube length between the pipe walls 3.6 in (92 mm)" |
| 8 | Silencer card "outlet ?" | (text) | MT-07 → Quick → Silencers list, second card |
| 9 | 1967 car gets converters and "one behind it on OBD-II cars" sensor bungs | A_*_camaro screenshots (text_A_quick_camaro_deep.txt) | Chevrolet → 1967–69 … 350 (L48) → Quick build sheet and order list |
| 10 | "Classic GM and Chrysler V8 (small-block Chevy), 350 hp (as fitted: 1970 Buick GSX 455)": a 7.5 L big-block listed under the small-block firing-order name | A2_enginemode_phone.png | Start from: An engine on its own → All makers → engine list |

Not counted as broken: on the phone the "Exhaust" step looks as if it did nothing for about 0.3 s while the smooth
scroll starts. It lands correctly (A6b_exhaust_btn_400.png).

## Not covered

- A/B listening of target-search results, because of broken item 1.
- Audio quality itself: headless Chromium, no audio heard. Only the messages, timings and what is said to be played
  were checked.
- The Fusion-hosted page, which was outside the brief.
