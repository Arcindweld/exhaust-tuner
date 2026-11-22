# PROGRESS: uneven combustion simulated cycle by cycle (branch agent47/irregular)

Base commit: a023a74 (round four merged). Report: docs/SOUND_IRREGULARITY_2026-11-22.md.

## Done
- Core (JS only, refused by rustSpec like e.dead; Rust/WASM untouched): e.cyc / e.cycM per-cylinder per-cycle combustion,
  cycDraw variation model; bit identity against a023a74 proved (tools/sound/irregular/bitsame.js; irregular_ui check 1).
- Step-1 experiments (perturb.js): idle is sub-atmospheric at EVO (weak cycle -> stronger tip pulse); prior-cycle coupling
  appears by itself once unburned charge is kept.
- Sequence run wsndSeqRun (settle, response pre-runs, speed loop with PI idle-air control at 50 deg phase margin), playback
  (sndSeqBuild/Prep/Synth/Splice), switch + cycles + caption in Hear my exhaust controls, project key sndSeq, cache.
- Validation (RS 660, Outback), cam demo (V8: model gets the long cam backwards: intake runner mouth discards backflow),
  cycle-rate-line analysis, deliverables + levels.txt in scratchpad/irr_ab.
- Tests: irregular_ui.js (new), wsndreal_ui.js 51 pass.

## In progress
- Remaining tests one at a time (scratch irr/tests_summary.txt), then the full suite once; report section 8.
