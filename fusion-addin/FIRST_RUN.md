# Exhaust Tuner add-in 4.27.0: first run in Fusion

This is the list to work through the first time the add-in runs in real Fusion. No programming is needed. Do it on
Windows first, in throw-away designs, with nothing else open that is not saved.

Each step says what a pass looks like, the most likely failure, and the cure. "Text Commands" is Fusion's log window
(File > View > Show Text Commands): the test scripts print their results there too.

The first live run (4.26.0 and 4.26.1, November 24, 2026, docs/ADDIN_LIVE_RUN_2026-11-24.md) has been done. Since then
the stand-ins the add-in is tested against offline behave the way live Fusion was measured to behave. Note what you
see, pass or fail, and keep the result files (see "Where the results are" at the end).

## What the live run taught (4.27.0)

- **Any change to the design clears the selection** (an attribute write included). Every action now reads the
  selection once, first, and never again. If an action ever says "Select ..." although you had selected it, note
  which action: that is this fault again.
- **A slicing plane that misses a body raises an error** in Fusion. The release check treats that as an empty section.
- **Join does not join bodies that do not touch.** It succeeds and leaves two bodies ("X" and "X (1)"). The release
  check now refuses a piece when another body sits on the same axis within 1.0 mm (0.04 in) of its end, and the
  boom tube, the print split's tongue and a coped end say so when a Join left a body on its own.
- **A test script must never open or close a design from one of its events.** Fusion crashed five seconds after the
  jobs check had finished, in an event handler opening a design. The scripts now do that only from their own Run and
  Stop.
- **The add-in can be reloaded without restarting Fusion:** Utilities > Add-Ins (Shift+S), Add-Ins tab, select Exhaust
  Tuner, press Stop, then Run. Stop removes the old modules, so Run loads the files now in the folder. Do this after
  copying a new version in; restart Fusion only if the fast router core (`et_core.dll`) changed.
- **Release check, two new checks:** the sections along the tube (an exact section every 1 mm (0.04 in), each within
  0.02 mm (0.0008 in) of the median) and unjoined neighbours. A passing report now names every joint it walked.

## What changed in 4.26.0

- **One undo per tube.** Before, one routed header could leave hundreds of separate undo steps. Now each tube or part
  a job builds is a single undo step, named "Exhaust Tuner build".
- **Part and Assembly designs.**
  - In a Part design, Stop or an error now removes the bodies and features the job had made.
  - In an Assembly design, the build buttons now refuse at once with a plain message saying what to switch.
- **Switching or closing the design during a job.** This now ends the job, with a message on the panel. A job never
  builds into the wrong design.
- **One job at a time.**
  - A second build while one is running is refused with "Exhaust Tuner is still working on ...".
  - Stopping the add-in ends a running job and cleans up after it first.
- **Tubes in sub-components** are placed where their path is.
- **Keep-outs inside a moved sub-component** come back in the right place after a restart.
- **The test scripts** find the add-in by themselves, set their test design to Hybrid, and write a result file.

## The steps, in order

### 1. Install the add-in

1. Close Fusion.
2. Copy the whole `fusion-addin` folder into Fusion's add-ins folder, renamed `ExhaustTuner`:
   - Windows: `%APPDATA%\Autodesk\Autodesk Fusion 360\API\AddIns\ExhaustTuner`. Some installs use `Autodesk Fusion`
     instead of `Autodesk Fusion 360`: use whichever already exists.
   - Mac: `~/Library/Application Support/Autodesk/Autodesk Fusion 360/API/AddIns/ExhaustTuner`.
3. Two more files must be in that folder:
   - `palette.html`, made with `python3 web/make_palette.py`;
   - `et_core.dll`, the fast router core. Without it the router still works, only slower.
4. The Windows program can also install the add-in (its file list now has every file).

**Pass:**
- The folder holds `ExhaustTuner.py`, `ExhaustTuner.manifest`, `cadtools.py`, `jobs.py`, `persist.py`,
  `releasecheck.py`, `bendfiles.py`, `chargeroute.py`, `mounts.py`, `turbomani.py` and `palette.html`.
- The folder name, the `.py` name and the `.manifest` name are all `ExhaustTuner`.

**Likely failure:** "Exhaust Tuner failed to start ... No module named ...".
**Cure:** copy the file it names into the folder.

### 2. Set new designs to Hybrid

1. Open Preferences > General > Design and set the default design type to **Hybrid**.
2. In an open design, check that Document Settings says Hybrid.

**Pass:** Create Component is offered in the Solid tab.

Why it matters:
- The add-in builds best in a Hybrid design. A Part design also works.
- An Assembly design cannot hold tubes, and the add-in refuses it at once (step 11).

### 3. Start the add-in

1. Open Utilities > Add-Ins (or press Shift+S) and go to the Add-Ins tab.
2. Select Exhaust Tuner and press Run.

**Pass:**
- The list shows version 4.27.0.
- Solid > Create now has "Exhaust Tuner" and "Exhaust Tuner Panel".
- No message box appears.

**Likely failure:** an error box with a traceback.
**Cure:**
- If the last line names a missing file, go back to step 1.
- Otherwise copy the box's text into a note.

**Updating later without restarting Fusion:** copy the new files in, then in the same dialog press Stop on Exhaust Tuner
and Run again. The version shown should change. Restart Fusion only if `et_core.dll` changed.

### 4. Open the panel

Press Solid > Create > Exhaust Tuner Panel.

**Pass:** the calculator docks on the right and its tabs work.

**Likely failure:** a blank panel. This means `palette.html` is missing or old.
**Cure:** make it again (step 1) and copy it into the folder.

### 5. Set up the test scripts

Fusion runs a script only when it sits in a folder of the same name, with a manifest of that name. There are two ways
to set this up.

**The easy way, if Python is installed:** run `python3 fusion-addin/tests/layout_live_scripts.py`.
- It copies all twelve test scripts into Fusion's Scripts folder, each in its own folder.
- It prints the folders it made.
- If it cannot find the Scripts folder, it makes them beside itself, in `tests/fusion_live_scripts`. In that case,
  open Fusion's Scripts and Add-Ins dialog, Scripts tab, and add each folder with the plus button ("Script from my
  computer").

**By hand:**
1. Open Utilities > Scripts and Add-Ins, Scripts tab, and press Create.
2. Choose Python script, name it `fusion_live_release`, and press Create.
3. Press Edit. Replace all its text with the text of `fusion-addin/tests/fusion_live_release.py`, then save.
4. Repeat for `fusion_live_persist` and `fusion_live_jobs` (and any other `fusion_live_*.py` you want to run).

**Pass:** they are listed under Scripts.

**Likely failure:** "The script and manifest do not have the same name as the folder".
**Cure:** keep the folder name Fusion made, or use the helper above.

### 6. Run fusion_live_release

Pick it under Scripts and press Run. It takes a minute or two. It builds test tubes, writes print files to a temporary
folder, and closes its design without saving. It uses no events, so it is safe to run twice.

**Pass:** the result file ends **ALL PASS**. It includes these lines:
- "the test design is Hybrid";
- "planeIntersection across the tube: a wire body with 2 edges" (or more);
- "good tube: PASSED, STL and 3MF written" and "good tube: 2 Sections along the tube: ... exact sections ...";
- "seam pictures saved";
- six lines "GROOVE MID ... REFUSED, no file" to "STEP MID ... REFUSED, no file", each one body;
- "two bodies on one axis 0.2 mm (0.008 in) apart: REFUSED, no file" naming GAP B;
- "two bodies on one axis 5 mm (0.20 in) apart: PASSED, written";
- "print split: every piece passed and was written";
- "each cut's tongue join was walked on the exact B-rep and on the mesh with its declared bore step".

**Likely failures and cures:**
- **No edges from planeIntersection:** the slicing needs fixing before any print export is trusted. Stop here and
  send the file.
- **The good tube is refused:** copy the report lines under it. They name the threshold that refused it.
- **No pictures:** the viewport was busy. Run it again with the design visible.

**What it proves:**
- Fusion's exact slicing works.
- The check refuses a groove 0.1 to 0.2 mm (0.004 to 0.008 in) wide and 0.05 to 1.5 mm (0.002 to 0.059 in) deep,
  outside or in the bore, at the middle or elsewhere, and a 0.05 mm (0.002 in) step, each in one body.
- It refuses a piece with an unjoined second part 0.2 mm (0.008 in) beyond its end, and passes one 5 mm (0.20 in) away.
- The print split's pieces pass and are written, and each tongue join is really walked.

**What it does not prove:**
- That real parts print well, or that the thresholds suit your printer.
- That the 3MF opens in your slicer. Open one by hand to check.

### 7. Run fusion_live_persist

It takes a few seconds and closes its design.

**Pass:** the result file ends **ALL PASS**. It includes these lines:
- "findAttributes finds the three keep-outs, Turbo hot";
- "the sub-component keep-out keeps its occurrence path: ['...']" (read with findAttributes, as the add-in does; a
  note under it says what the body's own attribute list gives, for the record);
- "after the restart the held box comes back in its occurrence ..., still 300 mm (11.81 in) along X";
- "moving Turbo changed its revisionId";
- "after cutting the tube: ... has changed".

**Likely failure:** "the test design is Hybrid" fails, then `addNewComponent` errors.
**Cure:** do step 2, then run it again.

**The real restart (optional, phase 2):**
1. Set the Windows user environment variable `ET_KEEP_DOC=1` and run the script.
2. Save the design and quit Fusion.
3. Set `ET_LIVE_PHASE=2`, start Fusion, open the saved design, and run the script again.

**Pass:** it lists the three keep-outs and the hot one.

### 8. Run fusion_live_jobs, then wait

1. Press Run **once**. A second design opens and closes within a few seconds (that is the first check, done while
   Run is pressed); then the message comes back and the work goes on in the background.
2. Do not click in Fusion for a minute or two.
3. Open the result file `et_live_jobs.txt` (see the end of this page).
   - While the test is still working, the file says RUNNING.
   - When it is done, it ends ALL PASS or SOME FAIL, then FINISHED.
4. When it says FINISHED (its last line then says NOW STOP THIS SCRIPT), stop the script in the Scripts and Add-Ins
   dialog. **Stop removes its events and its hidden command and closes the test design** (without saving). Nothing is
   removed, and no design opened or closed, from inside one of its events: until you press Stop its handlers stay
   registered but do nothing.
5. To test again, delete the result file first. Within 10 minutes a second Run only shows the last result. A second
   run never receives the first run's events: each run's events carry their own name.

**Pass:** ALL PASS. It includes these lines:
- "building steps ran inside the hidden command: N, outside it: 0" (one undo per tube works);
- "heartbeats ... (limit 2 s)" (Fusion stayed free while the router searched);
- "Stop: a tube was built before the Stop" and "after it everything is as before the job";
- "second design opened during a job (from the script's own Run, not from an event): ended_by document";
- "clean-up from the event path: the finished flag is set ... removed when you stop the script";
- after you press Stop, one more line at the very end: "AFTER STOP: PASS 2 of 2 events unregistered with their
  handlers, hidden command deleted, 0 document hooks left, test design closed". It appears only after Stop.

**Likely failure (new):** Fusion closes or freezes after the result file says FINISHED. Note the time and send the
crash report: the script should have nothing registered left at that point.

**Likely failures:**
- **Late heartbeats:** note the worst figure.
- **"outside it" is not 0:** Fusion did not run the hidden command. Builds still work, but undo is per API call
  again. Send the file.
- **The job answer differs from the one-shot answer:** copy both messages.
- **"chunk ran off the main thread":** stop here. That is a real bug.

**What it does not prove:**
- the panel's own buttons (step 9 checks those by hand);
- the fast Rust core (the test forces the Python router);
- a Mac.

### 9. Count the undo steps (by hand)

1. In a Hybrid design, set a keep-out.
2. Select two marker lines and press Auto-route in the panel.
3. Press Ctrl+Z until the tube is gone, and count the presses.

**Pass:** one press per tube. Where Fusion shows the name of the step to undo, it should say "Exhaust Tuner build"
(not checked yet). Before 4.26.0 this took dozens of presses.

**Likely failure:** many presses.
**Cure:** none on your side. Note the count and the result of step 8's "outside it" line.

### 10. Switch designs during a job (by hand)

1. Have two designs open.
2. Start a header route from the panel.
3. Before it finishes, click the other design's tab.

**Pass:**
- The panel says "You switched away from ..., so the job building in it was ended there first", followed by "The
  tubes built so far were removed".
- Nothing is built in the other design.
- Closing the design during a job also ends the job. Its message says the job was not cleaned up: if you keep that
  design, delete what was built.

### 11. Part and Assembly designs (by hand)

**Part design:**
1. Make a design set to Part.
2. Auto-route, and press Stop after the first tube appears.

**Pass:** the tubes, their sketches and their timeline features are all gone, and your own bodies stay.

**Assembly design:**
1. Make a design set to Assembly.
2. Press Auto-route.

**Pass:** at once, the message "This design is an Assembly design ... Build in a Hybrid design (or a Part design) ...".
Nothing is built.

### 12. Two jobs at once (by hand)

While an auto-route is running, press Build fabrication jig.

**Pass:** "Exhaust Tuner is still working on the auto-route. Wait until it has finished ..., then press this button
again." The route goes on.

### 13. Stop and restart the add-in

1. Start an auto-route.
2. While it builds, open Utilities > Add-Ins and press Stop on Exhaust Tuner.
3. Then press Run.

**Pass:**
- The half-built tubes are gone.
- There is one copy of each button.
- The panel opens and there is no error.

**Likely failure:** duplicate buttons, or "failed to stop".
**Cure:** copy the text and restart Fusion.

## Where the results are

Each test script writes one file to the system's temporary folder and prints the full path in Text Commands.

| Script | Result file | What a pass proves now |
|---|---|---|
| fusion_live_release | `et_live_release.txt` | exact slicing works; six one-body defects refused, a sound tube written; an unjoined second part refused; the split's tongue joins walked |
| fusion_live_persist | `et_live_persist.txt` | keep-outs, hot marks and route records survive in the design and come back where they were |
| fusion_live_jobs | `et_live_jobs.txt` | jobs answer like the one-shot actions, Fusion stays free, one undo per tube, Stop and a design switch clean up, nothing left registered |
| fusion_live_cfd_stl | `et_live_cfd_stl.txt` | the CFD STL export of a moved component |
| fusion_live_chambers | `et_live_chambers.txt` | the chamber builders |
| fusion_live_chargeroute | `et_live_chargeroute.txt` | charge-pipe recommend and build through a scan |
| fusion_live_drone_parts | `et_live_drone_parts.txt` | Helmholtz can, J-pipe and its route |
| fusion_live_intakecfd | `et_live_intakecfd.txt` | reading an intake tube for the CFD test |
| fusion_live_merge | `et_live_merge.txt` | the merge collector bodies |
| fusion_live_mounts | `et_live_mounts.txt` | mount stand-in, picks and brackets |
| fusion_live_printsplit | `et_live_printsplit.txt` | the print split's pieces, joints and STLs |
| fusion_live_turbomani | `et_live_turbomani.txt` | the turbo manifold route |

To open the temporary folder:
- **Windows:** type `%TEMP%` in File Explorer's address bar and press Enter.
- **Mac:** in Finder press Cmd+Shift+G and type the folder printed in Text Commands.

How to read a result file:
- The first lines say when it ran and which add-in folder it loaded. Check that this is the copy you installed.
- Then there is one PASS or FAIL line per check.
- The last lines are ALL PASS or SOME FAIL, then FINISHED.

Keep the files, and your notes from steps 9 to 13. Every script defines Stop: pressing Stop in the Scripts and Add-Ins
dialog leaves nothing of it registered and closes any test design it left open.
