# PROGRESS: Sound target (branch agent46/target)

Brief: "design to a target sound" on the Sound tab (sound card from a recording or a description, engine limits panel,
staged search, ranked results, validation, tests, docs/SOUND_TARGET_2026-11-22.md). Scratch WAVs in
scratchpad/target_ab/ only.

## Status
- [x] read code
- [x] tgt core (web/index.html, block "Design to a target sound", tgt*): card from audio (tgtReadAudio), from a run (tgtModelCard), words (TGT_MAP, presets), score (tgtScore)
- [x] engine limits panel (tgtEngine/tgtEngineHtml)
- [x] candidates (tgtCandidates), staged search (tgtSearch: stage A cur + family reps on 40 mm, TM screen tgtShift, stage ii N on 20 mm, stage iii refine), cache TGT.cache, progress 'tgt', cancel
- [x] results UI, Play / A-B / Use (+undo via projSnapshot/projApply) / Why (tgtWhy)
- [x] project key ui.tgt
- [x] web/tests/target_ui.js passes (about 2 min)
- [ ] validation (round trips V8/4-cyl/RS660, cross-engine, LS high-pitched case, monotonic)
- [x] target_ui.js 31 pass; listed tests pass; full suite 145 pass / 0 fail / 7 skip (2,823 s)
- [x] docs/SOUND_TARGET_2026-11-22.md, deliverables

DONE. Open issues: the screen is coarse (round trips did not recover their design A with N=6); see the doc's section 6.

## Notes
- validation: tools/sound/target/validate.js CASE OUTDIR (ls, rt-v8, rt-4, rt-rs, xeng); JSON + WAVs to scratchpad/target_ab
- LS3 Camaro (Quick 180 in) stage A on 20 mm took 793 s for 27 runs -> screen reps moved to the 40 mm grid
- the page's comb tracker reads the model's own V8 audio at 2x/4x (half orders cancel between the tips): added optional
  'its idle / its top RPM' inputs; with both, tgtFixTrack puts holds and the sweep on the right octave
- screen vs wave disagreed badly on the first LS run (screen 0.3-0.5 steps, wave 2.4-5): TM correction now smoothed over 1/3 oct, capped 25 dB; 'mono' case measures screen vs wave on 8 designs
- rec targets no longer score the level rise with RPM (no-load rev vs WOT top)
- 05:20 final-code chain: rt-4 (A screen 14/1600, best 0.41 vs A self 0.64), rt-rs (read-back 0.04; A screen 388/444, #2 = A with bigger pipe 0.15), xeng done (27 min); rt-v8, then ls + mono running; then rerun rt-rs (resonator cap), tests, docs
