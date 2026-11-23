# Other tools, usability and next features, 2026-11-23

Scope: (A) what other header, exhaust, sound and fabrication tools do, checked against their makers' own pages where
those could be read; (B) a usability audit of this tool against "usable without learning a bunch of stuff"; (C) feature
ideas ranked for a one-person fab shop. No code was changed. The page was opened headless in Chromium at 1440 px and
400 px wide (device scale 1), with every one of the 13 tabs in Simple mode and inch units. The screenshots are kept
outside the repo. Earlier audits (docs/USABILITY_AUDIT_2026-11-14.md, docs/UI_REDESIGN_2026-11-16.md) are not
repeated here.

## Summary in plain words

The tool already does more in one place than any single product found. Header programs size pipes but do not lay
them out or play the sound. Bend software lays tubes out but knows nothing about tuning. The big 1-D suites (GT-SUITE,
WAVE, BOOST) have acoustics and audio output, but they are enterprise products with no published prices and a long
learning curve. Its weak point is not missing physics. It is that **a first-time user sees different answers on
different tabs for the same engine**, and that a few questions and units still assume an engineer is using it.

Top 10 actions, in order:

1. **One build everywhere.** Each tab opens on its own example values until "Fill in every tab" is pressed. On the
   default V8 the primary length reads 39.9 in (1012 mm) on Quick and 28.4 in (721 mm) on Headers and 4-Stroke. The
   drone tone reads 55 Hz on Quick, 147 Hz on Sound, 144 Hz on Mufflers and 73 Hz on Cats. Carry the picked vehicle and
   Quick build into every tab automatically, or put a one-click "use my build" bar on any tab that is not using it. (M)
2. **Make "hear it" step 4 of Start here.** "Hear my exhaust" on the Sound tab runs from the 4-Stroke tab's engine. Its
   default idle run is 20 cycles, "about 4 min". Start with a seconds-long preview of the Quick build, then offer the
   longer run. (M)
3. **A street-legal loudness check.** The page already works out an absolute A-weighted level at roadside distance
   from the wave model. Add a "stationary test" estimate against the common 95 dBA limit (California VC 27151(b) for
   vehicles under 6,000 lb GVWR; Maine and Montana also use 95 dB(A)). Show it as a range with the model's stated
   error, never as pass or fail. (M)
4. **Loudness-matched A/B.** The page offers several comparisons (true duals, H-pipe or X-pipe; each part added in
   turn; kept designs). No level matching for these was found in the page text. A louder clip tends to be judged
   "better", so add a "same loudness" switch and print the dB difference beside each pair. (S)
5. **Defaults for questions a builder can't answer.** "Exhaust valve opens, ° BBDC" (`h-evo`, `f-evo`) and "Flow
   enhancement for pulsing gas (CAF)" appear in Simple mode. Replace the first with a cam pick-list (stock, street,
   race, or "type the cam card"). Hide the second under Expert. (S)
6. **Fix the remaining one-unit spots.** The Headers skin-temperature inputs (`.heatx`, keys `Tg`, `Ta`, `v`, `Lf`)
   are °C, m/s and mm only, even with the page set to in · °F. Also: the speed of sound on Sound is in m/s only, and
   the Headers tube hint and the slip-joint clearances are in inches only. (S)
7. **Order list from off-the-shelf bends, with cost.** Parts already carries mandrel-bend data and about 330 listed
   prices, and the Fusion router already uses stocked bend radii. Turn a route into "buy N U-bends of this OD and CLR
   from this supplier, plus one spare per CLR", with a total and a date on each price. icengineworks' tally sheet is
   the paper version of this. (M)
8. **Run the print-file release check before every STL export.** `fusion-addin/printsplit.py` checks joint fit only.
   There is no closed-shell check, no seam slice walk and no seam render, so the shop's standing four-step rule is not
   enforced in code. (M)
9. **A customer page.** Export a one-page quote from a saved project (`proj-dlg`): the build in plain words, two
   loudness-matched clips (stock and proposed), the parts total and the shop rate. (M)
10. **Shorten the longest tabs and the add-in README.** At 1440 px, Parts is about 39,000 px tall, Mufflers 22,900 and
   Hangers 14,400. Give each a jump list and answer-first cards. `fusion-addin/README.txt` puts 275 lines of change
   log before INSTALL and the first-run checklist, so move those to the top. (S to M)

---

## Part A: the landscape

"Verified" means it was read on the maker's own page or manual. "Secondary" means it came from a reseller, magazine or
forum. Price class: free; low (under $300); mid ($300 to $1,000); enterprise (quote only, no public price).

### A1. Header and exhaust design calculators and programs

| Tool | Inputs | Outputs | Stated method | Validation claim | Price class | Idea worth taking, or the gap this tool fills |
|---|---|---|---|---|---|---|
| **PipeMax** (maxracesoftware) | Secondary (forum): VE, bore, stroke, rod, cylinders, peak-hp RPM, CR, valve sizes, lift, duration @0.050, cam centrelines; dyno data to refine VE | Secondary: "optimal intake and exhaust pipe sizes" | Not published | None found | Maker's page not retrieved | It refines from dyno data. This tool already has "Match a dyno curve" on the 4-Stroke tab. Gap PipeMax leaves: no layout, no sound, no parts. |
| **Burns Stainless X-Design** | Online "Race Engine Specification Form" (fields not shown publicly) | Primary diameter and length, collector size, tailpipe diameter, then a call with a Burns engineer | Proprietary parametric program plus a human | None published | $150 per consultation (verified) | Its value is that it asks only engine-spec questions and a person explains the result. Copy that: a short spec form, then a plain-words result. Its outputs are a subset of Quick's build sheet. |
| **Engine Analyzer Pro** (Performance Trends) | Full valve flow curve, cam profile, valvetrain data, engine specs | Exhaust pressure, velocity, temperature, Mach number, residuals, runner pressure-wave plots, power curves | Crank-angle simulation (0.1 to 0.4°). Wave method not named. | Maker says simulation "will never replace" the dyno. No figures. | Mid: $499 (verified) | "Chain calculations" try many changes and rank the best 5 to 30 by torque or power. The Sound tab's "Find designs for this target" and the 4-Stroke optimiser do the same. It has no sound and no fabrication output. |
| **Dynomation** (Pro Racing Sim) | Secondary: runner lengths, port taper, header tubing, collector, cam timing | Secondary: gas pressure and velocity analysis | Maker's page not retrieved | Not retrieved | Several packages; price not retrieved | Not retrieved, so no specific idea. |
| **EngMod4T** (Vannik) | Models built in the Dat4T pre-processor. Compressor maps and turbine curves digitised. Cam profiles from Cams4T. | Port and cylinder pressure traces, power curves | Full-cycle simulation with 1-D pipe gas dynamics ("GPB method"), plenums, boxes | Used on engines from utility to V8 and flat-6. No numbers. | Not stated | Small separate helper tools (map digitiser, cam converter) keep the main program simple. This tool already has a compressor-map digitiser on the Intake tab. No noise output listed. |
| **Virtual 4-Stroke** | Not found | Not found | Not found | Not found | Not found | Could not find a maker's page. |
| **Lotus Engine Simulation** | Not on the maker's page (page not found) | Not found | An abstract places it among 1-D tools | None in the abstract | Not found | Not verified. |
| **GT-SUITE / GT-POWER** (Gamma Technologies) | CAD import. GEM3D turns stamped mufflers, airboxes and plenums into models. | Tailpipe and snorkel noise level and spectrum, Campbell diagrams, order waterfalls and cuts, mode shapes, **audio output for sound quality** | Linear solver for concept work, Navier-Stokes for detail, 3-D Cartesian meshing at "1-D run times" | Marketing claim only ("accurate frequency predictions") | Enterprise | The benchmark for exhaust sound: orders against RPM, then a WAV. This tool already does orders, a Campbell-style chart (Sound tab) and WAV playback. GT has CAD-driven muffler geometry. Here the muffler is designed from parameters. |
| **Ricardo WAVE** (now Realis) | Element library. Simulink co-simulation. | Pressures, temperatures, emissions. Intake and exhaust design for noise. | 1-D engine cycle. WAVE-RT runs faster than real time. | None on the page read | Enterprise | Faster than real time is the bar a "live" sound preview must reach. See C, idea 10. |
| **AVL BOOST** | Elements (cylinders, catalysts, turbos, junctions, perforated pipes) joined by pipes | Sensor signals, acoustic analysis | 1-D, adapted Godunov scheme | None on the page read | Enterprise | It has a perforated-pipe element for mufflers. This tool's OpenWAM writer models mufflers as plenums (STATUS: "muffler = plain volume"). |
| **OpenWAM** (CMT, UPV) | Pipes, plenums, valves, turbo, 0-D cylinder (Wiebe) | Instantaneous and averaged results (INS and AVG files) | 1-D finite difference: two-step Lax-Wendroff, MacCormack, TVD or FCT | Not on the docs page | Free, open source (licence not named on the page) | Already the 1-D engine here. Gap it leaves: no GUI a builder can use. This tool writes the cases from the page. |
| **OpenFOAM-based** (COMSOL's blog as the method reference; no open exhaust product found) | Geometry, materials, boundary conditions, frequency range | Transmission loss, radiated power through the shell | Harmonic acoustic and structure coupling (COMSOL). No mean flow in that example. | Not stated | COMSOL is commercial. OpenFOAM is free. | This tool's CFD covers flow losses. The COMSOL example shows shell radiation is a separate path. The Sound tab already warns about "shell noise". |

### A2. Exhaust sound tools

| Tool | Inputs | Outputs | Method | Validation | Price class | Idea, or gap |
|---|---|---|---|---|---|---|
| **GT-SUITE acoustics** | See A1 | Orifice noise, order cuts, audio | 1-D / 3-D | Marketing only | Enterprise | See A1 |
| **Simcenter Testlab Sound Designer** (Siemens) | Recordings (grains), CAN data (speed, torque, RPM, pedal) | Live synthesis on PC or in the car through its speakers. Four designs switchable during an evaluation. | Order synthesis (up to four order maps by load band), granular synthesis, pitched playback, layers | Not stated | Enterprise | **Switching between designs while listening** is the key idea, and level matching goes with it. Order maps by load band look like this tool's split between "full throttle" and "no load". |
| **HBK / Brüel & Kjær NVH Simulator** | Road or bench recordings, FE data, benchmarks | Interactive drive with sound (and vibration in the full version). On-road version changes the car's sound live. | Recorded plus simulated data played in a virtual vehicle | Not stated | Enterprise | Set targets from benchmark cars, then pass them down to parts. This tool's "Design to a target sound" and "Compare with a recording" are a small-shop version. |
| **Crankcase REV** (Wwise plug-in) | Not stated on the page | Game engine audio without loops | Granular synthesis | None | Per-title game licences | Shows that recordings give believable texture. This tool's "engine and flow noise learned from a recording" layer does the same. |
| **Engine Simulator** (community edition) | Engine scripts | Real-time sound while you "drive" | Not described on the release page | None | Free download. The community edition says it is no longer open source. The original open repo exists. | Already integrated (export, listen). The release page says it is no longer maintained, so this tool should not depend on it for the main sound path. The page's own wave model already does that. |
| **Baldan, Lachambre, Delle Monache, Boussard 2015**, "Physically informed car engine sound synthesis for virtual and augmented environments" (IEEE SIVE 2015) | RPM, throttle, cylinder count, volume, compression, ignition timing, firing asymmetry, intake, header, exhaust, muffler and outlet lengths | Intake, block and exhaust listening points, in real time | Digital waveguides for the cylinders, collectors and muffler, driven by valve, piston and ignition functions. Backfire as a Poisson process. | Informal only. One spectrogram compared with a recorded idle: less mid-high energy than the recording. | Free paper | A cheap waveguide model could give an **instant preview** while the 1-D model runs. Their own limits (no listening tests, weak block vibration) say to use it only as a placeholder. |
| **Jagla, Maillard, Martin 2012**, "Sample-based engine noise synthesis using an enhanced pitch-synchronous overlap-and-add method" | Not retrieved | Not retrieved | Sample-based (PSOLA), from the title | Not retrieved | Paper | Full text **not retrieved** (the archive refused automated access). Only the title was confirmed. |
| **Doerfler and Wyse 2026**, "Physics-Informed Neural Engine Sound Modeling with Differentiable Pulse-Train Synthesis" (arXiv 2603.09391, EUSIPCO 2026) | Engine audio for training. Parameters a person can read. | Engine audio | Firing-timed pulse trains through Karplus-Strong resonators. Valve envelopes, throttle and fuel-cut modes. | 7.5 h of audio, 3 engines: harmonic reconstruction 21 % better than a harmonic-plus-noise baseline | Free paper. Code said to be open. | Same idea as this tool (pulses into pipe resonances), but trained on recordings. The recording-learned engine layer here could borrow the fuel-cut (overrun) mode. |

### A3. Fabrication and CAD tools

| Tool | Inputs | Outputs | Method | Price class | Idea, or gap |
|---|---|---|---|---|---|
| **Bend-Tech PRO** (via Baileigh) | Part by points, material database, CLR or inside radius per bend, K-factor | Cut length and bend locations, bend angles, rotation, bend order, **printable notch wrap templates**, printed sheets, saved parts | Flat development | Mid: $723.80 (reseller) | Rotation between bends and the wrap template are the shop-floor outputs. Add rotation to this tool's cut list for builds made from bends (see C1). |
| **Bend-Tech HD header module** | Not listed | "Where to cut and rotate each segment" of pre-bent mandrel tube, U-bend template | Not stated | Low: $295. **Listed as discontinued** at the reseller. | A gap this tool can fill: design headers from off-the-shelf U-bends, now that this module is listed as discontinued. |
| **icengineworks EH-series modelling blocks** | Physical ABS blocks, about 1 in long, by OD and CLR (2 to 6 in) | Mock-up, then a Control Sheet: shade the blocks per section, **total the U-bends per CLR, order one or two spares per CLR** | Physical | Kits sold by OD (price not checked) | The tally-sheet logic, and the spare per CLR, carry straight into a digital order list (C1). The 3-D printed tack jigs here replace the blocks once a scan exists. |
| **Pie-cut calculators** (calculator.academy) | OD, CLR (1, 1.5, 2, 3 × OD or custom), total angle, joints, optional kerf and saw passes, in or mm | Turn and miter angle per joint, long, centre and short side lengths, kerf total | Formulas published on the page | Free | This tool's Headers tab already does pieces, half end pieces and kerf, with SVG and DXF templates. Nothing to take, except that the page shows its formulas, as this tool does in Method and sources. |
| **Fusion "Tube Bending Data Exchanger"** (Autodesk App Store) | Fusion tube bodies | XYZ and LRA/YBC bend data, developed length, text or xlsx. Units mm to ft. | Geometry | Low: $9.99 | Its limits are worth knowing: straight segments at each end, constant diameter, no 180° bends. Add LRA/YBC export to the add-in's cut list so a CNC bender shop can quote. |
| **Inventor Tube & Pipe bending output** | Routed tubes | ASCII XYZ or YBC/LRA files. Not associative (run it again after changes). | Geometry | Enterprise CAD | Same format target as above. |
| **SOLIDWORKS Routing** (tube data export) | Routes | Help pages **not retrieved** (pages rendered empty to the fetcher) | | | Not verified |
| **Mandrel-bend supplier data** | | Ace Race Parts: dimension drawings and PDFs, 1.25 to 4 in OD, 45° and 90° (text in inches only). Stainless Headers: per-listing CLR and leg length (for example 2¾ in, 180°, 4.00 in CLR, 6 in legs). No CAD downloads seen on the pages read. | | | This tool's Parts and tube-sourcing data already holds this kind of table. Show every bend in inches and mm, and say when the supplier published only one unit. |

### A4. Noise rules (for the loudness check)

- California VC 27151(b): an exhaust on a vehicle under 6,000 lb GVWR, other than a motorcycle, complies at
  **95 dBA or less** under "the most current SAE International standard" (amended by AB 2956, 2022). The text read
  does not name J1492 or J1169.
- SAE J1492 (2023): light-vehicle stationary exhaust level by **engine-speed sweep**. It also helps find exhaust
  resonances. It does not cover levels under load. Microphone position was not in the public abstract.
- SAE J1287: stationary motorcycles. The abstract points on-highway motorcycles to **J2825**.
- From a state-by-state summary given to the Vermont legislature (2025): Oregon 91 to 94 dB(A) at 25 ft; Washington
  95 dB(A) at 20 in from the outlet (pre-1986 vehicles); Michigan 95 dB(A) at 20 in; Maine and Montana 95 dB(A) under
  SAE J1169.

### What this tool already beats, and what it can learn

- **Already ahead:** one place for sizing with sources, a 1-D wave model, OpenWAM, CFD, sound you can hear,
  scan-based routing in Fusion, mounts, cut files and print-split jigs. No other product found covers more than two
  of these. Burns charges $150 for the sizing part alone and adds a human explanation.
- **Learn:** (1) side-by-side listening with matched levels (Siemens, HBK); (2) ranking many variants automatically
  (Engine Analyzer Pro's chain calculations; partly here already); (3) shop-floor outputs: rotation between bends,
  wrap templates, CNC bender files, U-bend tallies with spares (Bend-Tech, icengineworks, Inventor, the Fusion app);
  (4) an instant preview synth while the heavy model runs (Baldan et al.).

---

## Part B: usability audit ("no study needed")

How it was checked: the page was loaded from `web/index.html` in headless Chromium. It loaded in about 3.9 s, with no
console errors. At 400 px there was no horizontal scroll. Each tab was opened at 1440 × 900 and 400 × 860; the visible
text, labels and buttons were saved per tab. Element ids come from `web/index.html`. Effort: S = hours, M = a day or
two, L = more.

| # | Where (tab / element) | What is wrong | Proposed fix | Effort |
|---|---|---|---|---|
| B1 | All tabs. Quick `q-details`, Headers `h-rpm` (default 6500), 4-Stroke `f-rpm`, Sound `s-feed`, Mufflers `m-f`, Cats summary | Every tab opens with its own example values. Same default V8: primary 39.9 in (1012 mm), tuned 4,760 RPM on Quick, against 28.4 in (721 mm) on Headers and 4-Stroke. Drone 55 Hz (1.5×, per pipe of a dual system) on Quick, against 147 Hz (4×, `s-feed` = "All cylinders") on Sound, 144 Hz on Mufflers, 73 Hz on Cats. A first-time user can't tell which is right. | Picking a vehicle or changing Quick fills every tab. Otherwise a bar on each tab: "This tab is using example values. Use my build." Show "Tuned for N RPM" in the headline tile on every tab. | M |
| B2 | Start here (`start`, `data-step` pick, build, sheet) | Three steps end at the build sheet. "Hear it" is not a step, although the brief's path is pick → buildable recommendation → hear it. | Add step 4, "Hear it", opening the Sound tab's "Hear my exhaust" already set to the Quick build. | S |
| B3 | Sound, "Hear the model". `wsnd-sys`, `wsnd-seqn` (default "20 (about 4 min)"), `wsnd-seq` | The first press of "Hear my exhaust" starts the long idle run. With no 4-Stroke engine the section says "Open the 4-Stroke tab and fill it in". | First press: the averaged-cycle preview (seconds), then "Make idle more realistic (about 4 min)". Fill the 4-Stroke engine from Quick automatically. | M |
| B4 | Headers, skin-temperature section (inputs `.heatx`, data-k `Tg`, `Ta`, `v`, `Lf`) | Inputs are °C, m/s and mm only ("Temperatures in °C, as entered"), while the page is set to in · °F. | Use the same unit handling as the other inputs, with the other unit shown under each field. | S |
| B5 | Headers `h-evo`, 4-Stroke `f-evo`: "Exhaust valve opens, ° BBDC" | A builder seldom knows this. It is visible in Simple mode, with no lookup. | Pick-list: stock, mild street, big street, race, or "from my cam card" (cam card shows it). Fill from the preset vehicle. Quick's "Before you build" already assumes 60°, so say that next to the field. | S |
| B6 | Headers, skin section: "Flow enhancement for pulsing gas (CAF)" | Research jargon in Simple mode. | Expert only, defaulting to the "whole exhaust" value. | S |
| B7 | Sound headline tiles: "Lowest resonance, 47 Hz, quarter wave". "What this means" text: "Flat panel 2,1", "mode 2" | Physics terms in the first lines a builder reads. | Tiles: "Main tone at cruise", "Drone: likely or unlikely", "What to change" (one line). Move mode and panel names into the detail. | S |
| B8 | Quick `q-details` (Drone check), Sound "What this means", Mufflers top tiles | Results mostly say what to do. Mufflers' top tiles (Helmholtz volume, J-pipe length, Tap in at) have no action line, and drone results on three tabs disagree (B1). | Add a one-line "Do this" under the Mufflers tiles: "Build either the can or the J-pipe, tapped in at X". Fix B1 first. | S |
| B9 | Parts (`panel-parts`, about 39,000 px at 1440), Mufflers (22,900 px), Hangers (14,400 px), Intake (9,200), Sound (9,000), Headers (8,900) | Very long tabs. The answer is near the top, but the tools further down (muffler designer, cut files, auger, timbre tubes) are hard to find. | A sticky jump list per tab, and "Show 20 more" paging on Parts. | M |
| B10 | Error and status messages (`wsnd-msg`, Fusion replies, host runs) | Messages that don't say how to fix it: "Fusion did not answer.", "Could not read the result.", "The run did not finish.", "Not running in the Exhaust Tuner program.", "The statistics could not be kept within the size allowed for a set." | Add a "Try:" line to each: is the add-in panel open, restart the add-in, run it from the program, record a shorter clip, and so on. | S |
| B11 | Sound, "Pipe resonances" text | "Speed of sound … is 485 m/s" with no ft/s. The slip-joint clearances quoted from MacInnes are in inches only. | Add the other unit. | S |
| B12 | Headers and 4-Stroke hint: "A 1-3/4 in tube with 0.065 in wall is 1.62 in inside." | Inch only. | Add (44.5 mm × 1.65 mm → 41.1 mm). | S |
| B13 | Quick, before a vehicle is picked (`v-pick` = "None, enter the engine yourself", `q-eng` = small-block V8) | Full results show for an engine the user never chose, labelled only by the Engine field lower down. | Headline: "Example: small-block V8. Pick yours above." | S |
| B14 | Sound, "Hear the model" controls (`wsnd-seq`, `wsnd-seqman`, engine-noise layer) | Six options sit before and around the first play button. | Put options behind "Settings for this sound" and keep one primary button. | S |
| B15 | Sound, "Compare: …" buttons, "Hear each part", kept designs | Level matching for comparisons was not found in the page text. | See C3. | S |
| B16 | 4-Stroke, "Listen in Engine Simulator", "For" select | One option names the maintainer's personal code account. It is public in a tool meant for customers. The Intake "Method" list also names the shop's own printer model. | Use neutral labels ("1-D exhaust fork", "FDM printer"). | S |
| B17 | `fusion-addin/README.txt` | 275 lines of change log come before INSTALL (line 276) and the FIRST-RUN CHECKLIST (line 530). | Order: what it does, install, first-run checklist, then a pointer to the change log in its own file. | S |
| B18 | Docs | `docs/` holds dated engineering audits and STATUS. There is no "how to use it" page for a builder, and README goes straight to folders. | A one-page "Your first build" guide (pick, build sheet, hear, save a project) linked from the page's Start here and from README. | S |
| B19 | Terms | Mixed names for the same thing: "Projects" (header button, `proj-btn`) against "jobs" in docs and history; "Mounts" (add-in) against "Hangers" (tab); "Exhaust length" button against "Valve to tailpipe tip" field. | Pick one name for each and add a short glossary under Options. | S |
| B20 | Phone width (400 px) | It works: the tab strip scrolls sideways, there is an "All" menu, and the vehicle picker stacks. The first result tiles are below the fold on Quick. | On phones, put the result tiles above the description paragraph. | S |

What works well already (keep): Start here with three steps; a stock-vehicle picker on every tab; result tiles in
both units; "What this means for your build" on Sound; a step-by-step build list and order list on Quick; a
California street-status note; the Options tab's "What do you want to change?" (Deeper, Less drone and so on), which
answers the question a customer actually asks.

---

## Part C: feature ideas, ranked by value to a one-person fab shop

| Rank | What | Why | Depends on | Risk | Effort |
|---|---|---|---|---|---|
| C1 | **Off-the-shelf bend matching, giving an order list, cut list and cost.** Each route segment is matched to a stocked U- or J-bend (OD, CLR, angle, leg). Output: bends to buy per CLR, plus one spare each (icengineworks practice); the cut for each piece with **rotation to the next bend** (Bend-Tech); supplier, part number, price and price date; total. Every length in inches and mm. | Fewer quoting hours, less wasted tube, and it follows the shop's rule of designing around off-the-shelf mandrel bends. | Parts data (bends and prices exist), router stocked radii, add-in cut list | Prices go stale: show the date and source. Suppliers' legs differ. | M |
| C2 | **Print-file release check** in `printsplit.py` and `jig.py` exports: closed single shell; fine-step slice walk across fused seams (groove, step or missing contour); joint fit; a flat-shaded close-up render per seam. Reported in the export dialog. | A missed seam has already cost a long print and filament. This is the shop's standing rule, and the code does not enforce it today. | Add-in mesh access | False alarms on scan meshes | M |
| C3 | **Loudness-matched A/B** with the dB gap shown, and a quick toggle between kept designs. | A customer picks the louder clip unless levels are matched. Siemens and HBK both build around switching designs while listening. | Sound tab playback (exists) | Low | S |
| C4 | **Street-legal loudness estimate**: a stationary engine-speed sweep (J1492-style) at the microphone position the user picks (20 in at 45° is common in state rules), with a band from the model's stated error, against 95 dBA (CA) or a typed limit. | Customers ask "will I get a ticket". The page already computes absolute A-weighted levels. | Wave-model absolute level. The SAE microphone geometry needs the paid standard text. | Model error (the page's own caption gives about 4 dB overall on its check case). Must not read as a certificate. | M |
| C5 | **Customer quote and sound page**: from a saved project, one shareable page with the build in plain words, stock and proposed clips (C3), the parts total (C1), labour at the shop rate, and the lead time. | It sells the job. No competitor found gives the customer something to hear. | C1, C3, Projects | A sound estimate taken as a promise: caption it. | M |
| C6 | **One shared build (B1) as a saved vehicle project.** The Projects dialog (`proj-dlg`) already saves every input. Add vehicle templates (engine, bay scan link, measured lengths) reused across jobs on the same model. | Repeat customers on the same car models. | Projects (exists) | Low | S |
| C7 | **Scan clearance envelope into the calculator.** The add-in sends the longest runner, collector length and OD that fit, measured from the keep-outs, into Headers "Space you have" (fields exist), so the tuned length is checked against the real bay automatically. | It removes hand measuring, and the page then says what RPM the fitting runner is tuned for. | Add-in to page messaging (exists for other tools) | Scan noise | M |
| C8 | **CNC bender export** (XYZ and LRA/YBC) beside the cut list. | Lets the shop send bending out or quote from a bender shop. Inventor and a $9.99 Fusion app both do it. | Router geometry | Bender-specific conventions differ | S |
| C9 | **Muffler internals as real elements** in the OpenWAM line (perforated pipes, as in AVL BOOST). | STATUS records the model as "too bright above order 6" with mufflers as plain volumes. | OpenWAM writer | Validation work | L |
| C10 | **Instant preview synth** (Baldan-style waveguides) that plays within a second of any change, replaced by the wave-model sound when that finishes. | It removes the wait in B3. | None | Can mislead if left as the final sound: label it "preview". | M |

---

## What could not be verified

- PipeMax, Dynomation, Virtual 4-Stroke, Lotus Engine Simulation: no maker's page retrieved. PipeMax inputs come from
  a forum post only. The Build and Click "4T Header Wizard" page was not fetchable (not allowed by the fetch tool).
- Jagla et al. 2012: full text not retrieved (the archive's bot check refused it). Only the title was confirmed.
- SOLIDWORKS Routing tube export: help pages came back empty to the fetcher.
- GT-SUITE, WAVE, BOOST, Simcenter and HBK prices are not published. Their accuracy claims are marketing only on the
  pages read.
- SAE J1492, J1169 and J2825 microphone positions and engine speeds: abstracts only (standards are paid). California
  VC 27151 does not name the SAE standard number in the text read.
- Mandrel-bend CAD libraries: none found on the supplier pages read. Ace Race Parts' PDFs were not opened.
- Level matching in the page's A/B playback: not found by text search. The playback code was not traced fully, so
  confirm in the code before building C3.
- Wait times: the page's own estimate ("about 4 min") was not timed; no sound runs were made on this shared machine.

## Sources

Maker and primary pages:
- Burns Stainless, X-Design consultation: https://burnsstainless.com/products/x-design-consultation
- MotoIQ, Burns X-Design web portal: https://motoiq.com/burns-stainless-announces-modern-paperless-x-design-web-portal
- Performance Trends, Engine Analyzer Pro: https://www.performancetrends.com/Engine-Analyzer-Pro.htm
- Vannik, EngMod4T: https://vannik.co.za/EngMod4T.htm
- Gamma Technologies, intake and exhaust acoustics: https://gtisoft.com/intake-and-exhaust-acoustics/
- MathWorks connections, Ricardo WAVE: https://www.mathworks.com/products/connections/product_detail/wave.html
- MathWorks connections, AVL BOOST: https://it.mathworks.com/products/connections/product_detail/avl-boost.html
- OpenWAM documentation: https://openwam.webs.upv.es/docs/
- Siemens, Simcenter Testlab Sound Designer: https://community.sw.siemens.com/articles/en_US/Knowledge/Introduction-to-Simcenter-Testlab-Sound-Designer
- HBK, NVH simulation: https://www.hbkworld.com/en/solutions/applications/nvh/nvh-simulation
- Audiokinetic, Crankcase REV: https://www.audiokinetic.com/products/plug-ins/crankcase-rev/
- Engine Simulator community edition: https://github.com/Engine-Simulator/engine-sim-community-edition
- Baldan et al. 2015 (paper PDF): https://core.ac.uk/download/53578982.pdf
- Doerfler and Wyse 2026: https://arxiv.org/abs/2603.09391
- Jagla et al. 2012 (not retrieved): https://hal.archives-ouvertes.fr/hal-00730614
- COMSOL, muffler sound emission: https://www.comsol.com/blogs/predicting-the-sound-emission-of-a-muffler-design-via-simulation/
- icengineworks EH-series manual (reseller-hosted): https://www.trick-tools.com/common/documentation/EHSeries.pdf
- Autodesk App Store, Tube Bending Data Exchanger: https://marketplace.autodesk.com/apps/687bbeaf-63aa-4444-ad29-d3da94b04784
- Autodesk Inventor help, tube bending output: https://help.autodesk.com/cloudhelp/2026/ENU/Inventor-Help/files/GUID-9845B870-C66D-4566-B56D-E045C355BEFF.htm
- Autodesk Fusion help, bend table (sheet metal): https://help.autodesk.com/cloudhelp/ENU/Fusion-Drawing/files/DWG-CREATE-BEND-TABLE.htm
- Ace Race Parts, mandrel bend dimensions: https://www.aceraceparts.com/pages/product-dimensions-mandrel-bends-tube-fittings
- SAE J1492 (2023): https://saemobilus.sae.org/standards/j1492_202311-measurement-light-vehicle-stationary-exhaust-system-sound-level-engine-speed-sweep-method
- SAE J1287 (2017): https://saemobilus.sae.org/content/J1287_201704
- California Vehicle Code 27151 (Justia): https://law.justia.com/codes/california/code-veh/division-12/chapter-5/article-2/section-27151
- Vermont legislature, exhaust noise laws by state (2025): https://legislature.vermont.gov/Documents/2026/Workgroups/Senate%20Transportation/Bills/S.66/Witness%20Documents/S.66~Karen%20Akins~Exhause%20Noise%20Laws%20by%20State~2-27-2025.pdf

Secondary (resellers, magazines, forums):
- Baileigh, Bend-Tech PRO: https://www.baileigh.com/bend-tech-pro
- Trick-Tools, Bend-Tech HD header module: https://www.trick-tools.com/Bend_Tech_HD_Header_Design_Software_BTHD_1542
- Stainless Headers, design software links: https://www.stainlessheaders.com/p-35871-header-design-software-and-articles.html
- Stainless Headers, 2¾ in 180° 4.00 in CLR bend: https://www.stainlessheaders.com/275-180-400-340
- The Kneeslider, Dynomation: https://thekneeslider.com/dynomation-engine-simulation-software/
- Rennlist forum, PipeMax inputs: https://rennlist.com/forums/928-forum/673064-pipemax-exhaust-design-software-numbers-for-a-928-a.html
- Scientific.net abstract, Lotus Engine Simulation: https://www.scientific.net/AMM.823.347
- Calculator Academy, pie cut calculator: https://calculator.academy/pie-cut-calculator/
- Not retrieved: everycalculators.com pie-cut page (site error); SOLIDWORKS help pages (empty to the fetcher);
  buildandclick.com (not fetchable).
