# PROGRESS (agent48/plenum): idle physics of the cycle-by-cycle sound

Task: docs/SOUND_IDLE_PHYSICS_2026-11-22.md (to write). Items 1-6 (plenum + burned-gas return, cam demo, idle EVO pulse
sign / idle burn, settling, RS 660 throb, Outback hunting).

## State
- [x] read docs; finding: the solver ALREADY carries the fresh share x conservatively in every pipe (HLLC with x, flux f4);
  the loss is the runner mouth's fixed-pressure open end (fresh air in, gas out lost).
- [x] solver: intake.idleMan (JS only, jsOnly/rustSpec refuse): runner mouths on well-mixed volumes (shared plenum or one
  per cylinder = ITB) fed from the atmosphere through a compressible orifice; opts.imK scales the throttles; st.im.g[i].acc
- [ ] bit-same vs a786ac9 (tools/sound/irregular/bitsame.js a786ac9)
- [ ] wsndSeqRun: idle engine (manifold + idle burn), CdA search + settle (tip energy + exhaust T), controller on CdA, spark loop
- [ ] experiments, WAVs, levels.txt, doc, tests

## Sources read so far
- Pico AGT-785 (in-cylinder pressure at idle): intake stroke -650 to -750 mbar gauge (0.26-0.36 bar abs)
- Sandquist et al. SAE 972936 abstract: true idle, exhaust-intake pressure difference about 0.7 bar
- US 7418943 (spark advance for idle speed control): idle spark ~13 BTDC, 10-16 BTDC; speed error -> torque request x constant -> spark via torque ratio table; idle uses <= ~30 % of the torque reserve
- Brown PhD 2009 6.2 / Fig 47: 0-10 and 10-90 burn angles each ~22 deg CA at low dilution to ~45 at high (about doubling 20->40 over GFR 18-27)
- Wu MTU 2013 Table 3.3: 1500 rpm 2.62 bar BMEP MAP 46 kPa: MBT spark 31 BTDC
- Sandoval & Heywood (MIT thesis, 2003) 3.3.5: accessory fmep 6.23 + 5.22e-3 N - 1.79e-7 N^2 kPa (9-11 kPa at 600-1000 rpm)
- EngineLabs (Berry): custom plenum volume generally matches displacement; SAE 2008-01-3007: 2-10x Vd on a restricted FSAE engine
- motorcyclespecs RS 660: 2 x 48 mm throttle bodies, airbox, ride-by-wire

## Status 2026-11-22 late
- all items implemented/measured; doc docs/SOUND_IDLE_PHYSICS_2026-11-22.md written; WAVs + levels.txt in scratch plenum_ab/
- bitsame.js a786ac9: 5 SAME; powersame.js: 5 power sweeps SAME
- irregular_ui.js: all pass except check 11 fixed (cycle fragment) -> rerun; then the other tests one at a time
