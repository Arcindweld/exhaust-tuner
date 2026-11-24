# Add-in first live run, 2026-11-24

Fusion 2706.1.17 (Python 3.14.7, Windows). Add-in 4.26.0 installed over 4.24.1 (backup kept in the add-in folder),
reloaded without restarting Fusion, then patched to 4.26.1 during the run. The three live check scripts were run from
Fusion's Scripts folder, each in a folder of its own name. Nothing of the owner's was open; every test design was a
new, unsaved document.

## What the live run proved

| Check | Result |
|---|---|
| Add-in 4.26.0 loads (all 19 modules, hidden build command created) | pass |
| A new design can be set to Hybrid | pass |
| Jobs: the job answers exactly what the one-shot route does | pass (after fix 1) |
| Jobs: progress lines in order; Fusion stays responsive (176 heartbeats, latest 0.24 s late, limit 2 s) | pass |
| Jobs: building steps inside the hidden command 12, outside 0 | pass |
| Jobs: Stop removes the half-built tube; counts back to before | pass |
| Jobs: opening another design ends the job ("ended_by document") | pass |
| Saved state: keep-outs with revision ids, hot mark, restore inside a moved sub-component, staleness notes | pass |
| Release check: good tube passes and is written as STL and 3MF with seam pictures | pass (after fix 2) |
| Release check: a 0.05 mm step is refused | pass |
| Print split: three pieces pass and are written | pass |

## Faults found and fixed in 4.26.1

1. **Every route failed: "Select two marker lines".** `_route_job` wrote the route inputs as an attribute before it
   read the selection. Measured live: an attribute write on the root component, an attribute write on a selected
   entity, and adding a body through a base feature each take the active selection from 2 to 0. The offline stand-in
   kept the selection. Fix: read the markers first.
2. **A good tube was refused: "the exact slices could not be made (InternalValidationError)".** Measured live on a
   100 mm tube: `TemporaryBRepManager.planeIntersection` returns a wire for planes at 0.0 to 100.0 mm and raises
   "2 : InternalValidationError : result" at −0.1 mm and +100.1 mm. The walk slices 3 mm either side of each circular
   edge, the tube's own ends included. Fix: that error is an empty section.
3. **The wall finder raised on a tube whose middle has no wall.** It now tries 50, 25, 75, 10 and 90 % along.

## Second session the same morning (Fusion restarted by the owner)

4. **A groove or step at the exact middle of a tube passed the release check and was written.** Measured live: a
   0.2 mm (0.008 in) wide, 1.5 mm (0.059 in) deep groove round the outside at 50 mm of a 100 mm tube: PASSED, STL
   written, "no fused joint or seam edge in this piece". Cause: the wall radii were measured only at the middle of
   the tube, so with the defect there the reference outside radius came out as the groove's (23.85 mm instead of
   25.4 mm) and the seam walk looked for edges at the wrong radius. The same groove at 30 mm was found. Fix
   (4.26.1): the radii are measured at five places along the tube and the middle value of each is used.
   Live after the fix, each as its own body, STL export through the add-in's own export action:

   | Piece | Result |
   |---|---|
   | groove outside at the middle, 0.2 mm wide, 1.5 mm deep | refused |
   | groove outside at 30 mm, 0.2 mm wide, 1.5 mm deep | refused |
   | groove outside at the middle, 0.2 mm wide, 0.05 mm deep | refused |
   | groove outside at 72 mm, 0.1 mm wide, 0.05 mm deep | refused |
   | groove in the bore at the middle, 0.2 mm wide, 1.0 mm deep | refused |
   | 0.05 mm step outside at the middle | refused |
   | sound tube | passed, file written |

   Still not caught, by design of the check: a second body on the same axis 0.2 mm from the piece's end (the piece
   exported is sound in itself). See "Still open".

## Still open

- **The 0.2 mm gap test does not test a gap in live Fusion.** Combining two bodies that do not touch leaves two
  bodies ("GAP" and "GAP (1)"), not one body with two lumps, so the exported piece is a sound short tube and passes.
  The test needs a real defect in one body (a groove part-way through the wall), and the release check should say
  when another body lies on the same axis within about 1 mm of the piece's end ("these look like two parts of one
  tube that were not joined").
- **"The tongue joins were walked (declared bore steps)"** fails while all three split pieces pass: check what the
  report says for a tongue joint against what the test looks for.
- **Saved state: "the sub-component keep-out keeps its occurrence path: None".** The restore works (the held box
  comes back in its occurrence), but the check reads the attribute from the native body, where it is not visible;
  `findAttributes` finds it. The check should read it the way the add-in does.
- **Fusion crashed after the jobs check had finished and written ALL PASS.** The log's crashing stack is the main
  thread: a custom event handler → a command definition's execute → New Document → activateDocument →
  Session::deactivate, five seconds after the script closed its test documents. The only code that opens a document
  from a custom event is the jobs check script itself (its "second design during a job" step). The script had also
  been started a second time after a first instance was stopped, so two sets of handlers may have been registered.
  The script must unregister its events and release its handlers before closing its documents, must not act on an
  event after its own clean-up, and must tolerate being stopped and started again. No add-in code opens documents.
- The stand-in used by the offline tests should behave like live Fusion in the three ways found here: a change to
  the design clears the selection; a plane that misses a body raises; combining bodies that do not touch leaves two
  bodies.
- Every action should be checked for the same order fault as the route (selection read after a write or after the
  hidden command starts).
