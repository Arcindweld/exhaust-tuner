# Advice round 2026-11-24 (agent117/adv1) — progress

Items 1–8 from the advice-round brief. Each item gets a WIP commit.

- [x] 1 label fixes: Parts list measured lines (meas field + card row), straight-through not "Loud", turndown sign, ±4 dB on type guidance (Parts, Mufflers guide, Quick muffler line, shop-parts tags, reference list). Test: web/tests/advice_ui.js item 1.
- [x] 2 emissions-legal card: emisCard/emisHtml on the Cats tab ("Legal check for this design"), zone rule, CA 3 in (76 mm) position check, light-off ~2 s/in estimate, O2 sensor checks, readiness; checklist on the Quick traveller (HTML + copy text). Note: first named legalHtml, which collided with the Sound tab street-test function; renamed (emis*). Tests: advice_ui item 2, traveller_ui pass.
- [x] 3 cams: EVO_OFFS per-type table + Cam type selects (f-camtype, h-camtype), 40 aftermarket cams (CAM_LIB_AFTER, cam-only fill, optgroups), LS3 check lift 0.004 in shown, 1 mm label, 0.053 in on Headers only, phaser label. fourParams gains evoCard (the typed card figure) for the sound agent: simInputs passes the seat-converted evo with camAt 050 (pre-existing cam_ui failure, reported).
- [x] 4 drone: Quick tab "Cabin drone: gearing and body" (DR_UI, drRpm/drCruise/drBand/drNotch/drTones); gearing feeds quickParams().cruise when q-cruise is blank (2,200 fallback named); body bands 0.90·c/2L ±15 %, trunk and pumping bands, formula-only label; J-pipe at 20/43/95 °C with cut long trim back; notch widths; raise-outside note; V4 mode flag.
- [x] 5 muffler families: Mufflers tab "Muffler family (fills this tab)" (MF_UI, MF_FAM 7 families, MF_PACK limits, wear control with two sourced points, MF_PERF patterns, pitch rule). Fill button writes m-dch/m-lch/m-case/m-caseh/m-chlay/m-pack/m-por/m-ph/m-pw/m-core/m-fibre.
- [x] 6 presets: CBX 79–80 torque 53@6500 + red 9500; 1981–82 CBX with crossover; K1600 note + current-rating preset; KZ1300; CB750 Hornet; diesel group (Cummins 6.7 HO, L5P with new dmax key, Power Stroke 6.7); powersports group (Rotax 900/1630 ACE, GX200, GX390, LO206 locked with VEH_LOCK note on Quick); Mazda rotary port events in ROT_PORTS. build_presets.py records + check_presets VTYP_IDLE; worklist and preset_check.csv regenerated (413 rows 21 flags -> 419 rows 22 flags).
- [ ] 7 durability and flow
- [ ] 8 other engines
