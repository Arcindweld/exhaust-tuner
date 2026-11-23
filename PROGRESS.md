# Usability round 1 (agent56/ux1), progress

Branch agent56/ux1 from windows-app. Scope: Quick / Start here flow, defaults and prefill plumbing, unit display,
hints and labels, README. Not touched: the tgt* "Design to a target sound" block, the wave-solver / crossover Y path.

- [x] 1 Tabs agree (build fills every tab, overrides marked, labels for different quantities)
- [x] 2 Units (heat inputs, speed of sound, tube hint, slip-joint clearances, grep pass)
- [x] 3 Simple-mode jargon (cam pick-list, CAF to Expert, Sound tile wording)
- [x] 4 Hear it, step 4 of Start here
- [x] 5 Neutral labels
- [x] 6 fusion-addin/README.txt order
- [x] tests: consistency_ui.js, units test, timings
- [x] doc docs/USABILITY_ROUND1_2026-11-23.md

## Log
- Reproduced on the default page: Quick 39.9 in / 4,760 RPM; Headers and 4-Stroke 28.4 in (h-rpm, f-rpm example 6,500);
  drone 55 Hz Quick (1.5x, one bank of a dual system), 147 Hz Sound (s-feed "all", 4x), 144 Hz Mufflers (m-f example),
  73 Hz Cats (firing rate into each converter, 2x). After "Fill in every tab" all but Cats agree.
- Build link done (quickTargets + buildSync); Cats relabelled; tuned-for tiles. jobfix_ui RPM expectation updated.
- Units, cam pick-list (two choices only: no sourced per-class EVO in the page), Sound wording, Hear it (about 30 s here),
  neutral labels, add-in README order, three new tests, doc. Test runs in progress.
- Full web suite run (5 shards plus the listed tests one at a time). Default-dependent tests moved onto the example values
  through window.__blink.examples(). Final: all pass except ui_ui's 4-Stroke field-edit timing (machine load; a
  like-for-like check shows no difference). Done.
