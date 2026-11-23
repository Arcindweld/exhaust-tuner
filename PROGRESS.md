# Usability round 1 (agent56/ux1), progress

Branch agent56/ux1 from windows-app. Scope: Quick / Start here flow, defaults and prefill plumbing, unit display,
hints and labels, README. Not touched: the tgt* "Design to a target sound" block, the wave-solver / crossover Y path.

- [ ] 1 Tabs agree (build fills every tab, overrides marked, labels for different quantities)
- [ ] 2 Units (heat inputs, speed of sound, tube hint, slip-joint clearances, grep pass)
- [ ] 3 Simple-mode jargon (cam pick-list, CAF to Expert, Sound tile wording)
- [ ] 4 Hear it, step 4 of Start here
- [ ] 5 Neutral labels
- [ ] 6 fusion-addin/README.txt order
- [ ] tests: consistency_ui.js, units test, timings
- [ ] doc docs/USABILITY_ROUND1_2026-11-23.md

## Log
- Reproduced on the default page: Quick 39.9 in / 4,760 RPM; Headers and 4-Stroke 28.4 in (h-rpm, f-rpm example 6,500);
  drone 55 Hz Quick (1.5x, one bank of a dual system), 147 Hz Sound (s-feed "all", 4x), 144 Hz Mufflers (m-f example),
  73 Hz Cats (firing rate into each converter, 2x). After "Fill in every tab" all but Cats agree.
