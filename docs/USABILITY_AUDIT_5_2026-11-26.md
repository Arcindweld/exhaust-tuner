# Usability audit, round five (2026-11-26)

Reviewer's brief: act as a first-time user who builds exhausts for a living, has a sound-engineering background, reads
inches first, and wants to design an exhaust and hear it before building it "without learning a bunch of stuff". Follows
docs/USABILITY_AUDIT_4_2026-11-25.md (its change numbers are used in section 6) and checks what docs/ROUND12_2026-11-25.md,
docs/ROUND13_2026-11-26.md and docs/ROUND14_2026-11-26.md say they changed. Nothing in the page or the tests was changed.

**How it was done.** The real page, web/index.html at `windows-app` 69a99df (worktree branch `agent137/ux7`), driven
with Playwright in Chromium at 400 px (phone) and 1280 px (desktop), light and dark colour schemes. The user's job was
done with clicks, typing and pick-lists only. `window.*` hooks were used only to read state (the street check's and the
Sound tab's busy flags). In one check (history words per tab, section 5) the tab's folds were opened from the script so
their text could be read. Screenshots were looked at before being judged; they are in the session scratchpad folder
`ux7/` (not committed). **Times are wall-clock on a shared 2-core machine while a builder agent ran heavy sound tests**
(load average 3.3 to 4.8 for most of the audit, so most runs had about half the machine). The repo's test suites were
not run.

Element names in brackets (`#q-legal-run`) are for the build agents. "Audit four" means the previous audit.

**Page errors: none.** No `pageerror` and no console error in 24 page loads (every tab, both colour schemes, phone and
desktop, a car and a bike street check, three previews, one full "Hear my exhaust", three target searches with Cancel,
the legal check in California and the EU).

---

## 1. Findings, ranked

Ranks: **S** would stop or mislead a first-time user; **M** slows them down; **P** polish.

| # | Rank | Where | What the user sees | Why it matters to this user | Smallest fix |
|---|---|---|---|---|---|
| 1 | S | Headers → Primary lengths (`#h-lenmode`, `#h-len-c1..4`); Sound "Playing:" (`#wsnd-playing`) | On the 2004 Outback boxer, Headers → "Unequal: my own length for each cylinder", cylinders 3 and 4 set 12 in (305 mm) longer. The tab answers "You entered unequal primaries, 39.5 in (1003 mm) to 51.5 in (1308 mm)" and explains "What it does to the sound … the uneven 'rumble' of a Subaru with unequal-length headers". The quick preview then plays **"primaries 1.50 in (38.0 mm) × 39.5 in (1003 mm)"**, all equal, with no word that the Headers lengths were left out. | The one place a first-time user would set unequal primaries does not reach the sound, and the page talks about the rumble right there. The input that does work ("Primary lengths as built (optional)", `#wsnd-primdl`, inches longer or shorter, in cylinder order) is the 20th setting down the Sound tab's settings, with no link from Headers. | Feed the Headers tab's per-cylinder lengths into the sound when "Unequal" is chosen, or put one line under the Headers lengths: "Not in the sound yet: type the differences under Sound → Primary lengths as built [Go there]", and add "Headers' unequal lengths: left out" to the preview's "Left out" list |
| 2 | S | Cats → Legal check, a motorcycle, "Registered in: EU or UK" | MT-07, cat-back: **"R59 approval … A replacement silencer needs UN R59 approval"**. Under it, still: "✓ Oxygen sensors at the factory position … what CARB converter and header EOs require on a street car", "A 2000 or newer California gasoline car may show only the evaporative monitor incomplete at a Smog Check", "both are on the Smog Check visual list". The choice itself reads "California street car" on a bike. | UN R59 is the regulation for car silencers; replacement silencers for motorcycles fall under UN R92, which the page's own street panel uses for the same bike ("the plate + 3 dB(A) (UN R92)"). A fabricator quoting this to an EU customer cites the wrong approval. The California lines under an EU answer read as if they apply. | On a bike in the EU, name UN R92; hide the CARB EO / Smog Check / readiness lines outside California; label the choice "California street vehicle" |
| 3 | S | Quick → Street noise test (`#q-legal`, `#q-legal-real`); Sound → Street-legal loudness (`#legal-grid`, `#legal-check`) | 1967–69 Camaro SS 350 at Moderate: Quick shows **"Likely over · 113 dB(A), likely 107 to 118"** in large red type. Only the Sound tab adds: **"Check the model: over 100 dB(A) at 20 in (0.5 m) with no load is above every measured stationary reading the research found for a road car"**, and "It includes +3.6 dB for the grid, measured (on two V8 systems their 20 mm (0.8 in) cells read 3.5 and 3.7 dB under the value finer cells settle to), ± 1.0 dB, which the likely range carries." | The user cannot tell whether to trust 113. The page itself doubts any reading over 100, but says so only on the other tab. "The grid", "cells" and "settle to" are model words; nothing says what the +3.6 means for the user (that the raw model reads low, so the page adds 3.6 dB). The figure went up 4 dB from audit four (109) with no change to the build, which a returning user would notice. | On Quick, put the "Check the model" sentence under any reading over 100. Reword the grid sentence: "The model reads about 3.6 dB low at this speed; this figure has that added back (± 1 dB, inside the likely range)." Keep "cells" for Expert |
| 4 | S | Sound → "Hear my exhaust" (`button[data-wsnd="listen"]`, progress bar, `#wsnd-msg`) | Button: "Hear my exhaust (about 10 min)". Settings menu above it: "Idle cycles simulated: 20 (about 7 min)". Preview message: "the idle part takes about 7 min". While running: "step 0 of 34 · 0 %" for the first 60 s, then **"about 22 min left"** at 92 s, "about 18 min left" at 107 s, "about 10 min left" at 228 s, "about 9 min left" at 258 s; **finished at 318 s** (5.3 min). Start: "Simulating 34 runs"; end: **"Done: 9 runs … in 5 min"**. | Four different waits, and the running estimate is four times too long early on. A user told "22 min left" closes the tab. The run count changes from 34 to 9 with no reason given. | Use the button's own estimate (from the measured run times) for the running countdown until two or three steps are timed; count the same unit at start and end ("34 steps (9 runs)") |
| 5 | S | Quick and Sound, bike street caption (`#q-legal-real`) | MT-07: "The model reads stock motorcycles low on this test: **on the 660 twin preset** with its Stock quiet can it reads about 89 dB(A) on the type-approval test, the hold and the release together, with +1.5 dB for the grid, **against 96 on the bike's plate**, about 7 dB under (Moderate reads about 93)". | "The bike's plate" is another bike's. The user's own bike's plate figure is not shown anywhere, so they cannot do the one comparison the caption is about. "+1.5 dB for the grid" is unexplained. History and file paths are gone (good). | "The model reads stock bikes about 7 dB under their plate figure (checked on one twin), so a figure under the limit cannot show a pass." Show this bike's plate figure where the preset has one, or "Enter the figure on your bike's plate" |
| 6 | M | Sound → Design to a target sound (`#tgt-msg`, progress bar, `#tgt-live`) on the default V8, Quick depth | First designs at **382 s**. Stated: "the first designs take about 6 min … about 5 min to go" at 101 s, **"about 4 min to go" unchanged from 106 s to 176 s**, later "50 s to go", then **"80 s to go"** (counting up). The same line also says "14 % about 6 min left", then "about 16 min left". The message says **"Searching 1,225 designs in 20 families"** while the depth says "at most 20 designs on short runs", and the list says "**0 designs started**" for six minutes while the bar says it is running "the design you have now". | The stated first-designs time matched what was seen (about 6 min on a half-loaded machine: good), but the countdown stalls and runs backwards, and two different "time left" figures sit in one line (audit four change 15, still there). "1,225" against "20" and "0 started" against "running" make the user think it is stuck. | Show only the first-designs countdown until they arrive and never let it rise; say "1,225 possible designs; this depth runs 20"; count the running one as started |
| 7 | M | Target search, Cancel then start again (`button[data-tgt="cancel"]`, `button[data-tgt="run"]`) | Cancel: "Stopped. The designs run so far are kept (and cached: running it again does not repeat them)." The two ranked designs stay listed. Pressing Find again empties the list ("0 designs started … No design has finished its short runs yet") and shows "timing this computer's first runs…" for at least 60 s. | "Kept" and "cached" read as "it will pick up where it left off"; what the user sees is a blank list and a fresh start. | Keep the stopped list visible (greyed) until the new run's first result, and say "Re-using N cached runs" |
| 8 | M | Quick → Street noise test, bike, region pick (`#q-legal-where`) | After a finished MT-07 check, switching California → EU or UK: "Not checked yet for this build. **The last check was for an earlier version of the build**, so it is not shown as a result." | The build did not change; the region did (the EU test is a different test). The user wonders what they changed. | "The EU test is a different test: check again (about 2 min)" |
| 9 | M | Quick → Street noise test, bike, while running | The MT-07's verdict ("Cannot show a pass", 79 dB(A), type-approval 89 dB(A) "at 4,500 RPM, the hold") appears at about 170 s; the check keeps running to **243 s** with nothing in the panel saying it is still working, then the line changes to "hold 89, the highest with the release". Stated "about 3 min". | A user reads the figure at 170 s and leaves, or sees it change under them. (The stated 3 min is fair on a half-loaded machine.) | Add "Still running the release, about N s to go" under the figures until it ends |
| 10 | M | Quick → Street noise test → fix list (`#q-legal-fix`), car | "Add a 3 × 14 in (76 × 356 mm) packed resonator **to the build's sound**" (it changes the build sheet and order list too: audit four change 19). On the 1967 car with no converters: "**Keep or fit** catalytic converters: measured 3 to 10 dB". | "To the build's sound" undersells a button that orders parts; "keep" makes no sense on a car built without converters. | "Add … to the build"; on a pre-converter car, "Fit catalytic converters (this car was built without)" or leave the item out |
| 11 | M | Cats legal check with "None, test pipe" on a street car → Quick traveller, emissions job sheet | The legal check now says "✗ No converter … tampering" and "**Not fine for emissions**" (fixed). But the job sheet that prints with it still offers the customer wording **"This system keeps every emissions part in its factory place … We do not remove or bypass emissions equipment."**, and the build sheet still orders "Catalytic converters, each side … at the factory position". | Nothing reads as approval of the test pipe on the legal check itself. But a printed job sheet carrying both the ✗ tampering line and a customer statement that every emissions part is in place is a document a shop should not hand over. | While the test-pipe flag shows, replace the customer wording with "Not for the street: see the ✗ line above" |
| 12 | M | Sound → after "Hear my exhaust" (`#wsnd-msg`) | The quick preview's message begins "Pipe length not entered: this plays an example 102 in (2,591 mm)". After the full "Hear my exhaust" on the same build the message begins "Done: 9 runs … in 5 min" and **no longer says the length is an example**; the H-pipe line is under it ("has to sit on the line pipe (3.9 in (100 mm)): left out"). | The longer, "real" run is the one the user trusts most; it should say the same about the example length as the preview. | Put the same first sentence on the full run |
| 13 | M | Sound → target search results; preview "Playing:" | Default V8 designs: "2.37 in (60.2 mm) pipe, **6.7 in (170 mm)**". SS 350 preview: "2.12 in (53.9 mm) line, **3.9 in (100 mm)**". Both are what is left of the 102 in (2,591 mm) example length after header, muffler and tailpipe. | A 4 to 7 in "pipe" looks like a bug to a fabricator. The search "keeps the length from the collectors to the tip as it is now", so every design it proposes is built round an example length the user never typed. | Before the search starts with no length typed: "Exhaust length not entered: designs use the example 102 in (2,591 mm). [Enter yours]" |
| 14 | M | Sound → Pipe resonances, Pipe and shell vibration | The table and vibration figures use "a 2.37 in (60.2 mm) bore" and "Tube weight 1.73 lb/ft" (a 2.5 in, 63.5 mm, tube) on the SS 350 whose Quick build is 2.25 in (57.1 mm) tube. A hint says "The pipe size comes from the tube under Pipe and shell vibration". | The note frequencies barely move with bore, but the weight, span and Mach figures are for a pipe the user is not building. | Fill the Sound tab's tube from the Quick build as the other fields are |
| 15 | P | Wording only a modeller knows, Simple mode | Sound levels table and target: "Worked on 20 mm (0.8 in) cells: at full or part throttle finer cells read these levels about 0.5 to 1 dB higher (measured from 20 mm cells …)". Simple-mode settings: "Pipe acoustics … radiating ends (Levine-Schwinger), wall boundary-layer loss (Kirchhoff), sharper solver / Ideal … (**the model before 2026-11-23**)", "Idle alternation … fitted to one RS 660 recording" and "Throttle-body balance (ITB idle) … kPa" on a V8, "OpenWAM", "point source", target scores in "steps". | Each is one more thing to learn. The 20 mm line is honest and in both units, but "cells" is never explained; a sound engineer would read it as "the levels may be 0.5 to 1 dB low", which is the point, so say that. | "These levels may read 0.5 to 1 dB low (the model's resolution); more at no load." Move the solver, ITB and RS 660 settings to Expert |
| 16 | P | One unit only | "the pipe runs at 100 mm" (preview "Left out"; 3.9 in); "about 3.7 kHz in a 3 in pipe" (valve note; 76 mm); "1.5 in OD tube" (Your starting build, copied summary; 38.1 mm); target "(1.5, 1.75, 2 … 5 in OD)"; "with a 2.5 m line" (Hear the model; 98 in); the primaries-as-built hint "#3 305 mm" for a value typed in inches; "101 dB(A) on the 20 mm cells" (street caption). | The brief: every length in both. | Add the second unit |
| 17 | P | Phone, 400 px | Sound settings selects cut: "As real pipes: radiating ends (Levine-Schwinger), wall b…" (446 px of text in a 176 px box), "Automatic: a throttle per cylinder for one or two cylin…", "3 ft (0.9 m) to one side of the middle (def…", "On for 'Hear my exhaust' at idle, off fo…"; Quick's packed resonator option unchanged ("One 3 × 14 in (76 × 356 mm) ahead of the muffler, each side (sized by rule for this pipe)"). Start here steps 1 to 3 still have no hint on the phone. | Cut text in a closed pick-list hides the choice. | Shorter option text, the rest in the hint |
| 18 | P | Bike pages, leftovers | MT-07 Quick: "Packed resonator … **each side**" on a one-pipe bike; Sound: "What the check finds on the example length … **not your car**"; Sound "Compare with a recording of your car". | Small, but each tells a bike builder the page is for cars. | Branch on the bike flag |
| 19 | P | Leftovers from audit four | Nimonic 80A header bolts still the first build-sheet check (owner's decision); Quick's build still fails its own collector-straight check ("Needed: a collector extension of about 11.7 in (296 mm)" on the MT-07); target "Or describe it" loudness in **phon**; copied build sheet in decimals ("51.0 in") where the page shows fractions ("51 1/16 in"); the named target's card still cites the owner's own recordings and car. | – | As in audit four |
| 20 | P | Keyboard | Every main button on Quick and Sound is reached by Tab in a sensible order (skip link first, then the header switches, the tab list, Start here's eight buttons), each with a 2 px amber outline. Pick-lists show only a thin amber border when focused (computed `outline: none`). | Visible, but much weaker than on buttons. | Give `select:focus-visible` the same 2 px outline |

### The top five, argued

**1. Unequal primaries are the whole point of a Subaru rumble, and the obvious control does nothing to the sound.**
Round fourteen made the Sound tab's "Primary lengths as built" work on a shared collector, and it does (typed
"0, 0, 12, 12", the preview reports "#3 +12.00 in (305 mm), #4 +12.00 in (305 mm)"). But a first-time user goes to the
Headers tab, which has an "Unequal" choice, per-cylinder lengths and a paragraph on the boxer rumble, and hears equal
primaries with no warning. This is the same kind of fault audit three found with the H-pipe: the page saying a part is in
when it is not.

**2. The wrong regulation for a motorcycle in the EU.** The street panel gets the bike right (R41 test, plate + 3 dB(A),
R92); the legal check one tab away names R59, the car-silencer regulation, and leaves California's Smog Check lines
under the EU answer.

**3. A street figure the page itself does not trust, shown without that doubt on the tab where it is read.** The cell-size
sentence is now honest and in both units, but it is written for the modeller. The user needs two things from it: "the
model reads low, this has been corrected" and "over 100 is above anything measured on a road car: check the model".
Quick gives neither.

**4. "About 22 min left" for a 5-minute job.** The button and the measured time agree (10 min stated on a free machine,
5.3 min seen here); the running estimate is what drives a user away.

**5. "The bike's plate" is another bike.** Round twelve removed the history and the paths; the caption still teaches with
the wrong bike.

---

## 2. Walk-throughs

### A. Small-block V8 street car with true duals: "deeper, no highway drone"

Phone 400 px light (street, preview, stale mark), desktop 1280 px for "Hear my exhaust", phone dark for the Sound tab's
street panel. Preset: Chevrolet → "1967–69 Chevrolet Camaro SS 350 (L48)".

| Step | Taps | What happened | Wait (stated / seen) |
|---|---|---|---|
| Pick | 3 | Choose from the list → Maker → car. Note under the picker clear ("SAE gross … Idle 800 and cruise 2,800 RPM are typical values, not factory data"). | 0.3 s |
| Exhaust | 1 | Quick form. New: "The sound (the quick preview, 'Hear my exhaust' and this street check) uses the 4-Stroke tab's header, including its megaphone (2.45 in (62.2 mm) to 3.47 in (88.0 mm) over 7.3 in (184 mm)), which this build sheet does not list." | 0.07 s |
| Drone check | 0 | "At a 2,800 RPM cruise the strongest exhaust tone is about 70 Hz (1.5× crank speed)", the arithmetic shown, drone lengths 67.6 in (1717 mm) · 204.1 in (5185 mm) from the collector, a J-pipe 49.2 in (1251 mm) or a 12.13 L (740 cu in) can. Clear. Sound's tile now says "head to tip … Quick's drone check takes the pipe after the collector, a shorter length, so it gives a higher note". | – |
| Street check | 1 | "Check the street test (about 40 s)"; running: "about 40 s in all (as measured on a slow 2-core PC)". Result **"Likely over, 113 dB(A), likely 107 to 118"** beside "Real cars of this kind 85". Caption now about this build first ("This build reads 113 dB(A) (its muffler as the sound plays it …)"), then the default V8 "for comparison" (audit four change 6: fixed). | about 40 s / **20.7 s** (machine quiet); 34.8 s on Sound (loaded) |
| Fix list | – | Five items, biggest first; packed resonator one tap; "Set How loud to 'Mild'". See findings 10. | – |
| Quick preview | 1 | Jumps to Sound. First sentence: example length 102 in (2,591 mm), H-pipe does not fit, muffler a generic 6 × 14 in (152 × 356 mm) chamber "not the Flowmaster 50 Series Delta Flow 942450 the build sheet orders". "Left out … the build sheet's Helmholtz side branch (the drone fix, a can on a neck; not the packed resonator in the line)" (fixed). The megaphone is named in the message and in "Playing:". "Change: the pipe and its length, the muffler" (no H-pipe: fixed). | "under a minute" / **13.4 s** |
| Build change | 2 | Quick → How loud: Mild → Sound: **"Not for this build. The build changed since this preview (the engine, the header, the line, the muffler, the speeds, the load or the microphone), so the sound below is for the earlier version. [Hear a quick preview of this build]"**, and "Playing an earlier version of the build:". The old message is withdrawn. Fixed, and well worded. | – |
| Hear my exhaust | 1 | Button "Hear my exhaust (about 10 min)"; see finding 4 for the running estimate. Ends "Done: 9 runs (idle with no load, full throttle, the fuel cut) in 5 min … Playing idle, a blip to 2,300 RPM and back to idle". First sound at the end (nothing plays before the run finishes). | about 10 min / **318 s** (half-loaded machine) |

**Taps to a sound: 5. To a street verdict: 5.** Same as audit four.

**Terms met without explanation:** "the grid", "20 mm cells", "settle to", "Helmholtz side branch" (now explained as "a can
on a neck"), "quarter wave", "dB(A)" and "dB(C)", "OpenWAM", "point source", "Lighthill" (jet noise choice), "steps"
(target score), "Levine-Schwinger", "Kirchhoff", "ITB".

**Contradictions met:** the "Check the model" note on Sound but not on Quick (finding 3); four waits for one run (4);
the full run drops the example-length sentence (12); Sound's pipe is 2.5 in where Quick's is 2.25 in (14).

**Compared with audit four: better.** The preview's three self-contradictions are gone, the stale preview is marked, the
megaphone is named everywhere the sound is described, the street caption is about this car, and the car street check's
stated 40 s is honest.

### B. Motorcycle slip-on: Yamaha MT-07

Phone 400 px light; legal check at 1280 px dark.

- **Street check, California.** Button "Check the street test (about 3 min)"; running "Running the wave model with no load
  at 2,000 and 4,500 RPM on 5 mm cells, then the release: about 3 min in all (as measured on a slow 2-core PC)". One
  figure on Quick's button, its running line and the Sound tab's button ("Work out the street test level (about 3 min)"):
  audit four change 3 fixed. Seen: verdict at about 170 s, finished at **243 s** (half-loaded machine), see finding 9.
- **The verdict:** "Cannot show a pass · 79 dB(A), likely 73 to 86", "Model on the type-approval test 89 dB(A) at 4,500
  RPM, hold 89, the highest with the release", "Real bikes on that test 93 dB(A), median, most 90 to 99 · measured".
  Honest, as in audit four. The rule text says the limit is 96 dB(A) (SAE J2825 at 2,000 RPM) and that California's real
  rule is the EPA label.
- **The plate figure and reading low:** the caption explains reading low with another bike (finding 5); "+1.5 dB for the
  grid" is unexplained. The fix list now says "These effects were measured on cars; none was measured on a motorcycle"
  (fixed).
- **EU or UK (street panel):** the rule switches to R41, plate + 3 dB(A), button "about 2 min"; the old result is withdrawn
  as "an earlier version of the build" (finding 8). Not run.
- **Legal check, California:** "Needs an EO … California does not Smog Check motorcycles, but the tampering law (VC 27156)
  still applies" (right), but the choice reads "California street car" and the lines under it are car lines (readiness
  monitors, "Smog Check visual list").
- **Legal check, EU:** UN R59 (finding 2).
- **4-Stroke in Simple mode** now says "Estimates for a middleweight twin (650 to 900 cc), not measured on this bike: the
  intake runner, 7.9 in (200 mm) … Measure yours and enter them" (audit four change 17: fixed).
- **"Hear my exhaust (about 90 s)"** on the bike (round thirteen measured 79 s; not run here).

### C. Boxer four with unequal-length headers (2004 Subaru Outback 2.5i)

Desktop 1280 px light.

- Picking "Outback" first matched "2019–21 Subaru Ascent / Outback XT (FA24F)"; the 2004 EJ251 is the last of six Subaru
  entries. Quick's build: "One per cylinder, all the same length … Every collector gets evenly spaced pulses". **Quick
  has no unequal-length choice.**
- **Headers** (Simple): "Primary lengths: Equal length … / Unequal: my own length for each cylinder". Choosing Unequal shows
  four "Cylinder N, to its Y" fields and two secondaries, all in inches, and a full explanation of the rumble (Subaru's own
  account included). Clear, and the right place to look.
- **It is not in the sound** (finding 1): cylinders 3 and 4 at 29.8 in (757 mm) instead of 17.8 in (451 mm); the preview
  plays "primaries 1.50 in (38.0 mm) × 39.5 in (1003 mm)" and its "Left out" list does not mention them.
- **Sound → "Primary lengths as built (optional)"** (Simple, `#wsnd-primdl`): typed "0, 0, 12, 12"; the hint answers in mm
  only ("#1 0 mm, #2 0 mm, #3 305 mm, #4 305 mm"); the preview (7.6 s) reports "Primary lengths as built: #1 +0.00 in (0 mm)
  … #3 +12.00 in (305 mm), #4 +12.00 in (305 mm)" with the results. So the page does say they are in the sound when this
  input is used, though not in the "Playing:" line, which still lists one primary length.
- **Could a first-time user do it?** Only by finding the Sound setting, which has no link from Headers and sits among
  solver settings. **Partly.**

### D. Sound target search on the default V8

Desktop 1280 px dark, the page's default engine (small-block Chevy), Start here → "Make it sound like a car or a sound
you name" (1 tap, lands 7,440 px down the Sound tab) → open the named fold → "Muscle: cross-plane V8 burble" → Use →
How hard: Quick → Find.

- **What it says it holds and searches:** "The search keeps the length from the collectors to the tip as it is now …
  uses the stock tube sizes the page lists (1.5, 1.75, 2 … 5 in OD) … a megaphone into the pipe or a plain step … the
  tailpipe as it is or 12 in (305 mm) longer. The catalytic converters … the search does not change them." Clear, but
  the tube list is inches only and "the length as it is now" is the example length (finding 13). The "Held from your
  build …" text round twelve added was not seen: it belongs to the "Your design now" card, which no run here reached.
- **First run:** "Searching 1,225 designs in 20 families on the wave model: first the design you have now." The bar sat at
  "timing this computer's first runs…" then "the first designs take about 6 min … about 5 min to go". **First ranked
  designs at 382 s**; the stated time matched, but the countdown stalled and rose (finding 6).
- **The live list:** "Best so far on the short runs (20 designs started, 2 of them finished at every speed the target
  scores …)" then two designs, e.g. "2 collectors, 4-into-1 each (one per bank); H-pipe 4.3 in (110 mm) after the
  collectors; 2.37 in (60.2 mm) pipe, 6.7 in (170 mm); the muffler you have now; 26.4 in (670 mm) tailpipe · 1.02 steps
  on short runs". **No reducer from the 4-Stroke megaphone in the names** (audit four change 1's symptom is gone);
  "steps" is unexplained.
- **Cancel:** 0.15 to 0.44 s; "Stopped. The designs run so far are kept (and cached …)". **Start again:** an empty list for
  60 s (finding 7). A first, 300 s run had found nothing when cancelled.
- **The new 20 mm (0.8 in) line:** seen on the Sound tab's level table ("Worked on 20 mm (0.8 in) cells: at full or part
  throttle finer cells read these levels about 0.5 to 1 dB higher …"). In the target search it belongs to the final
  results, which no run reached; not seen there.

### E. Legal check with a test pipe on a street car (2016 Camaro SS, LT1)

Desktop 1280 px. "Is this legal?" → Cats → Converter type "None, test pipe".

- Top line: "✗ No converter (the Cats tab is set to 'None, test pipe'): … tampering under federal law … Information, not
  legal advice." Closing line now **"Not fine for emissions"**, and the zone line says "the zone's own rule does not
  decide it while the Cats tab has no converter" (audit four change 9: fixed).
- Cats tiles: "Back pressure added 0, no converter; Quieter at cruise 0 dB, no converter": plain, not approval.
- Quick traveller: the ✗ line is repeated in the emissions job sheet; but the customer wording under it still says every
  emissions part is in its factory place (finding 11).
- "Never: a straight pipe in place of a converter …" is still on the check. **Nothing on the page advises removing
  emissions equipment, and the legal check itself reads nothing as approval.**

---

## 3. What rounds twelve to fourteen changed: checked

| Change | Seen | Understandable to this user? | Both units? | True? |
|---|---|---|---|---|
| Street reading's cell-size correction | Sound: "It includes +3.6 dB for the grid, measured (… 20 mm (0.8 in) cells read 3.5 and 3.7 dB under the value finer cells settle to), ± 1.0 dB, which the likely range carries." Quick: only in the comparison sentence ("101 dB(A) on the 20 mm cells and +3.6 for the grid") | **No.** "Grid", "cells", "settle to" are solver words; the sentence does not say the figure was raised to correct a known low reading, or whether to trust it | Sound yes; Quick's "20 mm cells" mm only | Yes, as far as stated |
| Megaphone named in "Playing:" and on Quick | Yes, both, with sizes | Yes; a fabricator will ask why the sound has a megaphone the build sheet does not list, and the line says plainly that it does | Yes | Yes |
| Stale-preview mark | Yes, after How loud → Mild | Yes, well worded, with a replay button | – | Yes |
| Wait estimates | Car street "about 40 s" (20.7 s quiet, 34.8 s loaded: good). Bike street "about 3 min" (243 s loaded: fair). "Hear my exhaust (about 10 min)" (318 s loaded: high but safe). Running estimate for "Hear my exhaust": "22 min left" (finding 4). Target first designs "about 6 min" (382 s: matches; countdown stalls) | Mostly | – | Running estimates no |
| "Worked on 20 mm (0.8 in) cells" line | Sound level table, yes; target final results, not reached | Partly ("cells") | Yes in the lead, mm only in the bracket | Yes |
| "Expand all" | 13 of 13 inner folds open, "Collapse all" closes them | Yes | – | Yes |
| Development history hidden in Simple | Every tab (folds open) clean except Sound's "(the model before 2026-11-23)"; the "Check the model" note no longer shows its file path | Yes | – | – |
| Copied summary | 1,854 characters; includes "Packed resonator in the line: 3 × 14 in (76 × 356 mm) (sized by rule, not measured)" | Yes | Yes | Yes; it does not mention the played megaphone or the street reading (not needed) |
| Unequal primaries on a shared collector (round 14) | Works from the Sound input; not from Headers | Partly (finding 1) | Hint mm only | Headers' silence is untrue by omission |

---

## 4. Hand checks

1. **The pipe's first resonance (Sound → Pipe resonances), SS 350, example length.** Page: mode 1 **47 Hz**, meets 1.5× at
   **1860 RPM**; mode 2 **140 Hz**, meets 2.5× at **3349 RPM**; speed of sound "1,593 ft/s (485 m/s)" at 650 °F (343 °C);
   length 102.0 in (2,591 mm) plus the open-end correction for a 2.37 in (60.2 mm) bore. By hand: end correction
   0.6133 × 30.1 mm = 18.5 mm; f1 = 485.5 ÷ (4 × 2.6095 m) = **46.5 Hz** (47); 46.5 × 60 ÷ 1.5 = **1,860 RPM**; f2 = 3 × 46.5 =
   **139.5 Hz** (140); 139.5 × 60 ÷ 2.5 = **3,348 RPM**. Agrees. (485 m/s at 616 K needs γ ≈ 1.33, an exhaust-gas value; air's
   1.4 would give 498 m/s. The page does not say which it uses.)
2. **The drone lengths and the J-pipe (Quick → Drone check).** Page: 70 Hz; pipes of **67.6 in (1717 mm)** and **204.1 in
   (5185 mm)** from the collector; J-pipe **49.2 in (1251 mm)**, 2.12 in (53.8 mm) ID. By hand: 2,800 ÷ 60 × 1.5 = 70 Hz;
   485.5 ÷ (4 × 70) = 1.734 m, less 0.6133 × 26.95 mm = 16.5 mm: **1.717 m = 67.6 in**; 3 × 1.734 − 0.0165 = **5.185 m**. The
   J-pipe uses a cooler branch gas, 43 °C (110 °F) in the code: c = √(1.4 × 287 × 316.5) = 356.6 m/s, 356.6 ÷ 280 − 0.0165 =
   **1.257 m (49.5 in)** against the page's 1.251 m: within 0.5 %. Agrees; Quick does not say what gas temperature the
   J-pipe assumes.
3. **Conversions and a weight.** "12.13 L (740 cu in)": 12.13 × 61.024 = **740.2 cu in**. "2.8 sq in (18 cm²)": 2.8 × 6.452 =
   **18.06 cm²**. "Tube weight 1.73 lb/ft, 2.58 kg/m" for 2.5 in OD, 2.37 in ID 304: π ÷ 4 × (2.5² − 2.37²) = 0.497 sq in ×
   12 in × 0.289 lb/cu in = **1.72 lb/ft**, × 1.488 = **2.56 kg/m**. "Heat growth 8.4 mm (0.33 in)" over 2,591 mm at a 204 °C
   wall: 17.5 µm/m/°C × 184 °C × 2.591 m = **8.34 mm**. All agree (the weight to 1 %).

---

## 5. Accessibility at a glance

- **Contrast** (computed from the rendered colours, every visible text element on Quick and Sound, 400 px, both schemes):
  **none under 4.5:1** (691 elements on Quick, 473 on Sound). Lowest: the amber "Why" fold labels, 4.67:1 (rgb(147, 90, 6)
  on rgb(246, 232, 203), 13 px); "Expand all" 4.72:1; the grey captions 5.4:1 in light, 5.8 to 6.3:1 in dark.
- **Keyboard:** Tab reaches, in order, "Skip to the calculator", Simple / Expert, the unit and fraction switches, Start
  here, Projects, the theme switch, all 13 tabs, then Start here's buttons ("Choose from the list" … "Make it sound like a
  car …") and the picker, each button with a visible 2 px outline. Pick-lists: thin amber border only (finding 20).
- **400 px:** no page-wide horizontal scroll on any tab (scroll width 400 px); wide tables (Pipe resonances to 501 px, the
  Headers checks table) scroll inside their own boxes. Text cut off: the Sound tab's pick-lists (finding 17). Quick's
  Engine pick-list is cut at 1280 px too ("Classic GM and Chrysler V8 (sma…").
- **Words per tab, Simple mode, folds open:** Quick 7,455, Options 6,021, Headers 6,120, Crossover 445, Cats 1,930,
  Mufflers 7,755, Sound 6,686, Parts 1,591, Hangers 5,544, 4-Stroke 4,502, 2-Stroke 1,020, Intake 6,519, Boom tubes 1,003.
  (Not comparable with audit four's figures, which were with folds closed.)

---

## 6. Audit four's items: what happened to them

| Audit four | Item | Now | How it was checked |
|---|---|---|---|
| 1 / Broken 1 | Target designs from the 4-Stroke megaphone | **Fixed as far as seen** | Default V8 design names carry no 3.47 in (88 mm) reducer; the "Held from your build" card was not reached |
| 2 / Broken 3 | Preview not marked stale | **Fixed** | A, How loud → Mild |
| 3 / Broken 4 | Three waits for the bike check | **Fixed** (one figure, "about 3 min"; 243 s on a half-loaded machine); new: verdict shows at 170 s while still running | B |
| 4 / Broken 7 | "Left out: the build sheet's resonator" | **Fixed** | A |
| 5 / Broken 7 | "Change: … H-pipe" | **Fixed** | A |
| 6 | Caption about the default car | **Fixed** | A |
| 7 | Bike caption: another bike, history, paths | **Partly**: history and paths gone, another bike's plate still | B, finding 5 |
| 8 | Bike fix list quotes cars | **Fixed** ("measured on cars; none … on a motorcycle") | B |
| 9 / Broken 5 | "Fine for emissions" under tampering | **Fixed** | E |
| 10 / Broken 2 | Expand all | **Fixed** (13 of 13) | section 3 |
| 11 / Broken 6 | Bike car wording | **Partly**: traveller and job sheet fixed; Cats legal check still car lines, "each side" resonator, "not your car" | B, findings 2 and 18 |
| 12 | "Two separate pipes" on a bike design | **Not checked** (no bike target run) | – |
| 13 / Broken 9 | 47 Hz against 32 Hz | **Fixed** (each says its length) | A |
| 14 / Broken 8 | Target counter | **Partly**: "20 designs started, 2 finished" reads right; "0 designs started" while the first is running | D |
| 15 | Two "time left" figures in one line | **Not fixed** | D, finding 6 |
| 16 | History and paths in Simple | **Fixed except** "(the model before 2026-11-23)" on Sound | section 3 |
| 17 | Bike estimates only in Expert | **Fixed** | B |
| 18 | Resonator option cut on a phone | **Not fixed** (option text unchanged) | finding 17 |
| 19 | "to the build's sound" | **Not fixed** | finding 10 |
| 20 | Nimonic 80A first | **Not fixed** (owner's decision) | finding 19 |
| 21 | Collector straight check | **Not fixed** | finding 19 |
| 22 | Phon in "describe it" | **Not fixed** | finding 19 |
| 23 | Copied summary; decimals against fractions | **Partly**: resonator in; decimals remain | section 3 |
| 24 | Budget's pipe friction on the example silently | **Partly**: the Mufflers tab now says "Pipe length 102.0 in (2591 mm) is an assumed example, not your car's"; the budget row itself still does not | Mufflers text |
| 25 | Small leftovers | **Partly**: "longer than typed" fixed; "the pipe runs at 100 mm", "1.5 in OD tube", "3.7 kHz in a 3 in pipe", phone hints for steps 1 to 3 remain | finding 16 |

**Totals (25 changes; the 9 "looked broken" items fall under them): fixed 12 (1, 2, 3, 4, 5, 6, 8, 9, 10, 13, 16, 17; 1 as far
as seen), partly 6 (7, 11, 14, 23, 24, 25), not fixed 6 (15, 18, 19, 20, 21, 22), not checked 1 (12).** Nothing listed got worse.

---

## 7. Looked broken

| # | What | Screenshot (`ux7/`) | How to reproduce |
|---|---|---|---|
| 1 | Headers "Unequal" primaries not in the sound, nothing says so | C2_headers_uel_1280.png (the preview text is in c3.txt) | 1280 px. Subaru → "2004 Subaru Outback 2.5i" → Exhaust → Headers → Primary lengths: Unequal → cylinders 3 and 4: 29.775 → Start here "Hear a quick preview": "Playing: primaries 1.50 in (38.0 mm) × 39.5 in (1003 mm)" |
| 2 | UN R59 for a motorcycle silencer in the EU | B2_legal_eu_1280_dark.png | MT-07 → Exhaust → "Is this legal?" → cat-back → Registered in: EU or UK |
| 3 | "Hear my exhaust" says "about 22 min left" at 92 s and finishes at 318 s; "34 runs" then "Done: 9 runs" | A5_hearbtn_1280.png, A5_hear_done_1280.png (the bar's text is logged in a2.txt) | 1280 px. Camaro SS 350 → Exhaust → Sound → "Hear my exhaust (about 10 min)"; watch the bar |
| 4 | Target countdown stuck at "about 4 min to go" for 70 s, then "50 s to go" → "80 s to go"; "about 16 min left" beside it | D1_first_during.png, D_run1_during.png | 1280 px, default page → Start here "Make it sound like …" → named "Muscle: cross-plane V8 burble" → Use → Quick → Find |
| 5 | Region change reads as "an earlier version of the build" | b1_eu_400.png | 400 px. MT-07 → Exhaust → Check the street test → after it ends, Region: EU or UK |

---

## Not covered

- **Audio quality**: headless Chromium; nothing was heard.
- **A full target search** to its final ranking, "Use this design", and the "Your design now" card (so neither the
  "Held from your build" text nor the target's 20 mm line was seen); a bike target search.
- **The bike street check in the EU** (rule read, not run); "Hear my exhaust" on a bike.
- **The Fusion-hosted page, the desktop program, 820 px tablet width, printing.**
- Timings: the machine was shared with a builder running heavy sound tests (load 3 to 5 on 2 cores). The car street check
  took 20.7 s with the machine quiet and 34.8 s loaded; every other time here was taken loaded, so on a free 2-core
  machine expect roughly half.
