# Exhaust Tuner add-in 4.26.0: first run in Fusion

This is the list to work through the first time the add-in runs in real Fusion. No programming is needed. Do it on
Windows first, in throw-away designs, with nothing else open that is not saved.

Each step says what a pass looks like, the most likely failure, and the cure. "Text Commands" is Fusion's log window
(File > View > Show Text Commands): the test scripts print their results there too.

Everything in this add-in was tested only against stand-ins for Fusion on another computer. These steps are the first
real test. Note what you see, pass or fail, and keep the three result files (see "Where the results are" at the end).

## What changed in 4.26.0 (what these steps check)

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
- The list shows version 4.26.0.
- Solid > Create now has "Exhaust Tuner" and "Exhaust Tuner Panel".
- No message box appears.

**Likely failure:** an error box with a traceback.
**Cure:**
- If the last line names a missing file, go back to step 1.
- Otherwise copy the box's text into a note.

### 4. Open the panel

Press Solid > Create > Exhaust Tuner Panel.

**Pass:** the calculator docks on the right and its tabs work.

**Likely failure:** a blank panel. This means `palette.html` is missing or old.
**Cure:** make it again (step 1) and copy it into the folder.

### 5. Set up the three test scripts

Fusion runs a script only when it sits in a folder of the same name, with a manifest of that name. There are two ways
to set this up.

**The easy way, if Python is installed:** run `python3 fusion-addin/tests/layout_live_scripts.py`.
- It copies every test script into Fusion's Scripts folder, each in its own folder.
- It prints the folders it made.
- If it cannot find the Scripts folder, it makes them beside itself, in `tests/fusion_live_scripts`. In that case,
  open Fusion's Scripts and Add-Ins dialog, Scripts tab, and add each folder with the plus button ("Script from my
  computer").

**By hand:**
1. Open Utilities > Scripts and Add-Ins, Scripts tab, and press Create.
2. Choose Python script, name it `fusion_live_release`, and press Create.
3. Press Edit. Replace all its text with the text of `fusion-addin/tests/fusion_live_release.py`, then save.
4. Repeat for `fusion_live_persist` and `fusion_live_jobs`.

**Pass:** all three are listed under Scripts.

**Likely failure:** "The script and manifest do not have the same name as the folder".
**Cure:** keep the folder name Fusion made, or use the helper above.

### 6. Run fusion_live_release

Pick it under Scripts and press Run. It takes up to a minute. It builds test tubes, writes print files to a temporary
folder, and closes its design without saving.

**Pass:** the result file ends **ALL PASS**. It includes these lines:
- "the test design is Hybrid";
- "planeIntersection across the tube: a wire body with 2 edges" (or more);
- "seam pictures saved".

**Likely failures and cures:**
- **No edges from planeIntersection:** the slicing needs fixing before any print export is trusted. Stop here and
  send the file.
- **The good tube is refused:** copy the report lines under it. They name the threshold that refused it.
- **No pictures:** the viewport was busy. Run it again with the design visible.

**What it proves:**
- Fusion's exact slicing works.
- The check refuses a 0.2 mm (0.008 in) gap and a 0.05 mm (0.002 in) step.
- The print split's pieces pass and are written.

**What it does not prove:**
- That real parts print well, or that the thresholds suit your printer.
- That the 3MF opens in your slicer. Open one by hand to check.

### 7. Run fusion_live_persist

It takes a few seconds and closes its design.

**Pass:** the result file ends **ALL PASS**. It includes these lines:
- "findAttributes finds the three keep-outs, Turbo hot";
- "the sub-component keep-out keeps its occurrence path";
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

1. Press Run **once**. The message comes back at once, and the work goes on in the background.
2. Do not click in Fusion for a minute or two. The script opens a second design on its own; that is part of the test.
3. Open the result file `et_live_jobs.txt` (see the end of this page).
   - While the test is still working, the file says RUNNING.
   - When it is done, it ends ALL PASS or SOME FAIL.
4. When it is done, stop the script in the Scripts and Add-Ins dialog. It stays loaded so that a second Run cannot
   start the test over by accident.
5. To test again, delete the result file first. Within 10 minutes a second Run only shows the last result.

**Pass:** ALL PASS. It includes these lines:
- "building steps ran inside the hidden command: N, outside it: 0" (one undo per tube works);
- "heartbeats ... (limit 2 s)" (Fusion stayed free while the router searched);
- "Stop: a tube was built before the Stop" and "after it everything is as before the job";
- "second design opened during a job: ended_by document".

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

| Script | Result file |
|---|---|
| fusion_live_release | `et_live_release.txt` |
| fusion_live_persist | `et_live_persist.txt` |
| fusion_live_jobs | `et_live_jobs.txt` |

To open the temporary folder:
- **Windows:** type `%TEMP%` in File Explorer's address bar and press Enter.
- **Mac:** in Finder press Cmd+Shift+G and type the folder printed in Text Commands.

How to read a result file:
- The first lines say when it ran and which add-in folder it loaded. Check that this is the copy you installed.
- Then there is one PASS or FAIL line per check.
- The last lines are ALL PASS or SOME FAIL, then FINISHED.

Keep all three files, and your notes from steps 9 to 13.
