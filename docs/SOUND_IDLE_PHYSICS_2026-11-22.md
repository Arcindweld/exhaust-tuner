# The idle's physics behind the cycle-by-cycle sound (2026-11-22, branch agent48/plenum)

Follows docs/SOUND_IRREGULARITY_2026-11-22.md ("the previous round"). Everything here is in the JavaScript sound path only:
the cycle-by-cycle switch (`e.cyc`) on, the sound's idle run (`wsndSeqRun`). Nobody has listened to the files yet.

**What did not change (proved)**: with the switch off the sound is the base commit's (a786ac9) sample for sample
(`irregular_ui.js` check 6, 96,000 samples, largest difference 0); every solver run without the new fields is the base
commit's to the last bit (`tools/sound/irregular/bitsame.js a786ac9`: five specs, history and tip recording, all SAME) and
so are the 4-Stroke tab's power runs (`tools/sound/idle/powersame.js`: `WS.sweep` at full throttle, 3,000/5,000/7,000 RPM,
on five specs: single with a chamber, four on one collector, unequal-length Tri-Y, RS 660 estimate, the page's V8 with its
auto system: all SAME). The Rust crate and the WebAssembly are untouched; the one new spec field, `intake.idleMan`, is in
`jsOnly`, so `rustSpec` refuses it (`irregular_ui.js` check 9).

## 1. Burned gas pushed back into the intake

**What the solver already had.** Every pipe already carries the burned-gas composition: the fresh share x is the fourth
conserved variable of the MUSCL-Hancock / HLLC scheme (`q4 = rho x A`, flux `f4 = mdot x`), advected with the mass flux,
the standard species transport of 1-D engine codes. So the runner did carry burned gas back to the cylinder; nothing had
to be added there. (Winterbone and Pearson and Heywood ch. 14 were not read here; the claim rests on the code.) What threw
the gas away was the runner's mouth: a fixed-pressure open end of fresh air (x = 1). Whatever reached it left the model and
fresh air came back in.

**Measured before** (`tools/sound/idle/before.js`, base commit a786ac9, the no-load search's state, 4 cycles; g a cycle,
summed over the cylinders):

| case | manifold | out of the mouths | of it burned (lost) | drawn in | lost / drawn in | trapped burned gas |
|---|---|---|---|---|---|---|
| V8 stock cam 20/60/60/20 | 22.3 kPa | 0.98 | 0.109 | 1.69 | 6.5 % | 24.1 % |
| V8 long cam 45/80/85/45, auto system | 26.7 kPa | 2.56 | 1.342 | 1.87 | 72 % | 26.4 % (falling to 19 %) |
| V8 long cam, open headers | 22.2 kPa | 2.44 | 0.891 | 1.61 | 55 % | 15.9 % |
| RS 660 estimate | 30.4 kPa | 0.23 | 0.000 | 0.32 | 0 | 33.7 % |
| Outback | 19.5 kPa | 0.25 | 0.000 | 0.61 | 0 | 19.7 % |

With the long cam more gas left the mouths than came in: exhaust flowed from the tail pipe through the cylinders into the
"manifold", which discarded it. On the RS 660 and the Outback the gas that reaches the mouth is fresh: their burned gas
never got that far.

**The fix** (`wsFactory`: `imOf`, `imFresh`, `orificeFlow`, the `IM` block of `runSpeed`): `intake.idleMan = {vols:[{cyls,
V, CdA}]}`, the runner mouths on well-mixed volumes (the same mouth boundary `plenEnd` the power runs' plenum uses), each
volume with its own mass, energy and fresh share, filled from the still air through its throttle, a compressible
restriction (choked below 0.53 of the upstream pressure; Heywood 1988 App. C, as the previous rounds' mean-value manifold).
One volume for every cylinder is a shared plenum; one per cylinder is a throttle body per cylinder. The power runs' own
plenum (`intake.plenum`, its 50 mm throttle step) is not used for the idle: at an idle pressure ratio of 0.3 that step
would need a 6 mm pipe of 6 cells and cut the time step 2.4 times.

- Plenum volume: the 4-Stroke tab's plenum when it has one, else 1.0 x the displacement (EngineLabs, "Custom Racing Intake
  Manifolds", quoting Todd Berry: a custom plenum "generally matches the displacement"; ASSUMED range 0.8-1.5; SAE
  2008-01-3007 ran 2-10 x on a restricted engine).
- ITBs: one volume per cylinder of 0.05 L (ASSUMED: the bore below the plate; range 0.03-0.15 L), the plate taken at the
  runner's mouth. The RS 660 has two 48 mm throttle bodies, ride-by-wire, from an airbox (motorcyclespecs.co.za, 2021 RS
  660). "Idle intake" select on the Sound tab: automatic (ITBs for one or two cylinders, a plenum for more), plenum, or
  ITBs; project key `sndSeq.man` only when changed.
- Conservation (`irregular_ui.js` check 9, the RS 660 estimate with 35 degrees more overlap at each end, a shared plenum, 3
  cycles, 30 mm grid): the intake's burned gas (runners and plenum) changes by what the valves pass, and its mass by the
  throttle's air less what the valves take, both to under 1e-6 (the test's bound; the pipes' clipping of x to 0-1 is the
  only non-conservative step); 41 mg of burned gas a cycle pushed into the plenum, 31 mg a cycle back into the runners over
  these 3 cycles (the plenum's own share still rising), 0.00 mg out through the throttle; the same run with the fixed
  manifold loses 111 mg a cycle at the mouths.

**After** (40-cycle sequences, 20 mm grid; g a cycle):

| case | intake | plenum | burned pushed into it | returned to the runners | lost | trapped burned gas | plenum's burned share |
|---|---|---|---|---|---|---|---|
| V8 stock cam | plenum 5.7 L | 28.5 kPa | 0.107 | 0.107 | 0 | 24.4 % | 4.5 % |
| V8 long cam, auto system | plenum | 76.8 kPa | 1.365 | 1.365 | 0 | 61.1 % | 39 % |
| V8 long cam, open headers | plenum | 79.1 kPa | 1.462 | 1.461 | 0 | 62.6 % | 41 % |
| V8 stock cam, open headers | plenum | 28.5 kPa | 0.109 | 0.109 | 0 | 24.5 % | 4.5 % |
| RS 660 estimate | 2 ITBs | 38.1 kPa | 0 | 0 | 0 | 26.9 % | 0 |
| Outback | plenum 2.5 L | 19.3 kPa | 0 | 0 | 0 | 17.4 % | 0 |

The manifold pressure now pulses and hunts by itself (the V8: 1.1 % RMS from cycle to cycle with the speed loop on).

## 2. The cam demonstration (default V8, 750 RPM, the page's auto system, 40 cycles, seed 777)

| | stock cam 20/60/60/20 (overlap 40) | long cam 45/80/85/45 (overlap 90) | previous round stock / long |
|---|---|---|---|
| plenum (manifold) pressure | 28.5 kPa | 76.8 kPa | 22.3 / 26.7 kPa |
| burned gas returned from the plenum | 0.107 g a cycle | 1.365 g a cycle | lost: 0.109 / 1.342 |
| trapped burned gas at intake closing | 24.4 % | 61.1 % | 24.0 / 19.0 % |
| predicted COV of IMEP c(xb) | 7.7 % | 30 % (the cap) | 7.4 / 4.5 % |
| simulated COV of IMEP (328 firings) | 22.7 % | 31.7 % | 15.4 / 7.0 % |
| weak firings drawn; under 70 % of the mean work | 0; 9.5 % | 1.2 %; 15.6 % | 0.9 / 0.3 % |
| idle speed hunting | 1.11 % | 1.46 % | 2.34 / 0.66 % |
| played, 6 ft behind: firing / cycle spread | 18.9 / 6.0 % | 11.1 / 5.7 % | 12.8 / 6.2; 6.1 / 2.7 % |

The long cam is now rougher, for the stated reason: its overlap pushes 1.37 g of burned gas a cycle into the plenum, which
the cylinders breathe again, so it traps 61 % burned gas against 24 %. No constant was tuned for this; the spark, burn law
and controller are the same for both. What is not right: 61 % burned gas at 77 kPa is more than a real long-cam engine
idles with (they idle lumpy at a higher manifold pressure, but not with most of their charge burned gas). The plenum is
one well-mixed volume, so the gas a runner pushes out is shared by all eight cylinders at once; a real manifold keeps more
of it near the runner that pushed it (plug flow in the runner is resolved; mixing in the plenum is not). At that dilution
the predicted spread is at its 30 % cap, so the played file is less rough than the simulated IMEP suggests: the played
spread is set as much by the pipes as by the IMEP.

**The exhaust effect** (pressure at the port during the overlap, 345-375 degrees, the model's own):

| | port pressure in the overlap | plenum | trapped burned gas | COV of IMEP |
|---|---|---|---|---|
| long cam, full system | 97.5 kPa | 76.8 kPa | 61.1 % | 31.7 % |
| long cam, open headers | 102.2 kPa | 79.1 kPa | 62.6 % | 30.6 % |
| stock cam, full system | 100.7 kPa | 28.5 kPa | 24.4 % | 22.7 % |
| stock cam, open headers | (same run family) | 28.5 kPa | 24.5 % | 22.5 % |

The direction is the cited one (the lower port pressure in the overlap traps less), but the effect is small: at 750 RPM
no-load the pulses are weak and the port sits near the atmosphere in the overlap with either exhaust. A primary length that
puts a rarefaction at the port during the overlap at idle was not searched.

## 3. The idle exhaust pulse

**The ingredients, checked:**

| ingredient | cited | the page before | the sound's idle now |
|---|---|---|---|
| manifold pressure, warm idle | 26-36 kPa (Pico Technology AGT-785: intake stroke -650 to -750 mbar gauge at idle); about 30 kPa (Sandquist et al., SAE 972936: true idle, exhaust-intake difference about 0.7 bar) | V8 22.3, RS 660 30.4, Outback 19.5 kPa | V8 28.5 (in range), RS 660 38.1 (just above), Outback 19.3 (below: see 6) |
| mixture | stoichiometric (warm closed-loop port injection) | V8 12.8:1 (the 4-Stroke tab's power AFR) | the fuel's stoichiometric AFR (14.6) |
| idle spark | about 13 deg BTDC, 10-16 at a steady idle (US 7,418,943, "Spark advance for engine idle speed control"); MBT at a light load is far earlier (31 BTDC at 1,500 RPM, 2.6 bar BMEP, 46 kPa: Wu, MTU 2013, Table 3.3) | burn start 18 BTDC (V8), 12 (RS 660, Outback) | spark 13 BTDC |
| burn angles | 0-10 % and 10-90 % each about 22 deg at low dilution, about doubling towards the stability limit, 45 at the most (Brown, PhD thesis Nottingham 2009, 6.2, Fig. 47) | 55-65 deg Wiebe, fixed | theta = 22 + 18 (xb - 0.08) / 0.19, at most 45, for both, per cycle from the cylinder's own trapped burned gas (ASSUMED linear between the cited ends; `cycTh`, `cycDraw` M.th) |
| CA50 | (no idle measurement found and read) | V8 about 10 ATDC, RS 660 22 ATDC | V8 stock 42 ATDC (24 % burned gas), RS 660 46 (27 %), Outback 33 (17 %): later than the 20-35 the brief quoted, because the model's idle dilution is high |
| friction to overcome | the page's law 0.5 + 0.012 rpm/60 bar (0.65 bar at 750 RPM); accessories alone 9-11 kPa at 600-1,000 RPM (Sandoval and Heywood, MIT 2003, 3.3.5) | not changed | not changed (the full Sandoval-Heywood total needs engine constants not at hand: unchecked) |
| torque reserve at idle | spark efficiency 0.75 (Son et al., arXiv 2012.02859, idle control at 700 RPM) | - | not used to set the spark (see the limits) |

The Wiebe is placed so its 10 % and 90 % points fall where the cited angles put them from the spark: duration
theta / 0.496, start (spark - 0.4435 theta) BTDC (the Wiebe a 5, m 2 has its 0-10 % in 0.276 and its 10-90 % in 0.496 of
its duration). The 4-Stroke tab's power and torque are unchanged (powersame.js above): none of this is outside the sound's
idle run.

**Re-measured** (the settled idle engine; `tools/sound/idle/pulse.js`, cylinder 1's cycle):

| | previous round (RS 660) | now RS 660 | now V8 stock |
|---|---|---|---|
| pressure at exhaust opening | 0.88 bar | 1.26 bar (T 1,696 K) | 1.26 bar (T 1,682 K) |
| 70 % burn: pEVO; its firing's tip energy | -; +41.8 % | 1.00 bar; +9.5 % | |
| 30 % burn | +105 % | 0.63 bar; +90 % | |
| misfire | +149 % | 0.31 bar; +141 % | |

The cylinder is now above the exhaust at opening, so there is a blowdown and a mild partial burn hardly changes the pulse.
A deep partial burn or a misfire still makes a LOUDER pulse in this energy measure: its cylinder falls well below the
exhaust (0.3-0.6 bar), gas rushes back in, and d(mdot)/dt squared does not care about the sign. With pEVO at 1.26 bar the
normal blowdown is a 0.26 bar step, the 30 % burn's suck-back a 0.37 bar step. For weak firings to be quieter the normal
cycle would have to open at well above 1.5 bar; from an idle charge at about 0.3 bar that needs either an earlier burn
than the cited spark and burn angles give or more charge. So this is the model's answer and it is reported, not forced.

| skewness of cycle energy (mic position) | recording | previous | now |
|---|---|---|---|
| RS 660 with the layer | -0.95 / -0.43 | +1.56 / +0.82 | +0.14 |
| RS 660 exhaust only | - | +2.14 | -0.57 |
| weak cycles (analyze.py) | 0.04-0.05 | 0.00 | 0.00 |

## 4. Settling

The sequence now starts from a settled idle of its own engine: nominal cycles at the held speed, the throttle trimmed (a
damped integral, 0.1 of the relative work error a cycle, at most 0.08 in ln CdA) until, as the mean of the last three cycles
against the three before (the solver's tip varies by itself from cycle to cycle), the work meets the friction law within
0.03 bar, the tip's pulse energy within 2 % and every exhaust pipe's mean gas temperature within 3 K, two cycles running; at
most 60 cycles. The slow part, the gas in large volumes, is taken to its limit by Aitken's extrapolation when a pipe's
temperature approaches it geometrically (three three-cycle steps with steady ratios under 0.85; at most twice; each cell's
density scaled at its pressure). On the RS 660 the box's second chamber and outlet were still rising 3-4 K a cycle after 40
cycles without it; with it the run settled at 50.

| | settling cycles | no-load search (averaged idle) | settling, responses and 43 cycles |
|---|---|---|---|
| RS 660 | 50 | 37 s | 158 s |
| Outback | 29 | 53 s | 228 s |
| V8 stock / long cam | 39 / 40 | 114 / 126 s | 439 / 479 s |
| V8 open headers long / stock cam | 60 (cap) / 60 (cap) | 104 / 47 s | 345 / 202 s |

(Two runs at a time on two cores.) The averaged idle with the switch off is unchanged, as required; its settling problem
remains there.

Octave bands, 6 ft behind, dB re total (levels.txt): see the scratch folder. Validation at the recordings' microphone:

### RS 660 idle (1,442-1,468 RPM)

| measure | recording 0.5-8.5 s | recording 6.5-11.5 s | previous (sequence, layer) | now (layer) | now exhaust only |
|---|---|---|---|---|---|
| firing / cycle spread % | 16.4 / 10.9 | 19.5 / 11.6 | 19.7 / 15.2 | 16.3 / 10.1 | 5.1 / 3.5 |
| skewness; weak cycles | -0.95; 0.04 | -0.43; 0.05 | +1.56; 0.00 | +0.14; 0.00 | -0.57; 0.00 |
| cycle energy lag 1/2/3/4 | -0.04/+0.59/-0.00/+0.31 | -0.48/+0.59/-0.37/+0.39 | +0.26/+0.31/+0.38/+0.20 | +0.33/+0.35/+0.45/+0.25 | +0.42/+0.14/-0.04/-0.26 |
| envelope depth half / cycle % | 10.8 / 16.1 | 9.7 / 16.6 | 4.0 / 13.1 | 3.2 / 15.4 | 1.0 / 23.6 |
| 6.2-6.7 Hz % | 8.0 | 9.8 | 3.3 | 2.9 | 1.0 |
| gap; tonal-to-noise dB | 3.1; -9.3 | 3.2; -6.5 | 3.3; -7.5 | 3.5; -7.7 | 13.0; 8.5 |
| speed std % | 5.23 | 4.17 | 2.36 | 1.92 | 0.89 |

### Outback idle (735-737 RPM)

| measure | recording 14.2-20 s | recording 20-26.3 s | previous (sequence) | now |
|---|---|---|---|---|
| firing / cycle spread % | 17.9 / 15.2 | 13.2 / 7.9 | 22.8 / 21.5 | 12.7 / 7.5 |
| skewness, weak cycles | +0.25, 0.12 | +0.65, 0.00 | -0.09, 0.20 | +0.37, 0.00 |
| cycle energy lag 1/2/3/4 | +0.75/+0.71/+0.63/+0.56 | -0.12/+0.45/-0.10/+0.47 | +0.84/+0.54/+0.12/-0.28 | +0.31/+0.15/+0.05/-0.06 |
| depth half / cycle %; 6.2-6.7 Hz % | 1.9/9.6; 8.7 | 4.0/14.4; 3.3 | 1.6/5.1; 2.2 | 3.5/8.6; 3.3 |
| gap; tonal-to-noise dB | 5.5; 11.5 | 5.4; 11.9 | 4.0; 7.1 | 2.8; 4.7 |
| speed std % | 1.07 | 1.18 | 1.20 | 0.70 |

## 5. The RS 660's half-cycle throb and lag-2 correlation

With a throttle body per cylinder the two cylinders trap the same burned gas (26.9 / 26.8 %): no plenum couples them and the
2-into-1 does not give one of them more residual in the model (port pressure in the overlap 100 kPa for both). One
cylinder does run persistently weaker: IMEP 0.84 against 0.77 bar (its seeded fuel offset and its 50 mm longer primary).
The played half-cycle depth is 3.2 % (recording 10-11 %), the lag-2 correlation of cycle energy +0.35 (recording +0.59):
not reproduced. Nothing was added to make it.

## 6. The Outback's variation and the idle-speed loops

Fast spark loop added (US 7,418,943: the speed error times a constant as a torque request, met by the spark within the
torque reserve; idle control uses at most about 30 % of the reserve): proportional, its crossover where a two-cycle delay
leaves 50 degrees of phase margin (2.2 rad/s at 750 RPM), at most 7 degrees either way (ASSUMED: 30 % of a 20-25 degree
retard from MBT); the air loop's crossover then at most a third of it (0.7 rad/s). The delay is two cycles (ASSUMED: with
one, the first runs held the spark in a limit cycle between its bounds). The inertia (round three's 0.255 kg m2 per 2.5 L,
Stotsky et al. 2000) was not changed: no source for a 2.5 L flat four with its converter or clutch was read.

The Outback's tip pulse now varies 7.5 % from cycle to cycle (previous 21.5 %; recording 7.9-15.2 %), its lag-1 +0.31
(previous +0.84). The speed hunts 0.70 % (recording 1.07-1.18 %) with its strongest line at 0.75 Hz (recording 0.17-0.34
Hz): now too small and too fast. Its plenum settles at 19.3 kPa, under the cited 25-40 kPa: at that speed the model needs
less air than a real Outback to meet the friction law (its friction, burn or charge estimate).

## 7. What is still wrong, and uncertain

- Simulated COV of IMEP exceeds the cited c(xb) (V8 stock 22.7 against 7.7 %): with CA50 at 33-46 ATDC the idle's net work
  responds 1.1-1.3 to a unit change of the burn's duration (sD), and the duration's spread (7 % x (1 + 2 r^2), the previous
  round's ASSUMED shape) gives 18-20 % by itself. Brown's c(xb) is at MBT spark; at the idle's retarded spark the real spread
  is larger, by how much is not known from what was read.
- Weak firings are still louder in the tip energy (3).
- The long cam's 61 % burned gas is too much (the plenum's full mixing) (2).
- The RS 660's speed hunts 1.9 % against 4.2-5.2 %, its throb and lag-2 are not reproduced (5); the Outback's hunting is
  too small and too fast (6).
- The idle spark is one production engine's; no idle CA50 measurement was read. Heywood, Winterbone and Pearson were not
  read.
- Run time: a V8 sequence of 40 cycles takes 9-10 minutes here (the page's default of 20 cycles about 6-7).

## 8. Tests

One at a time, from web/, on the final code (logs in the scratch folder plenum_ab/t_*.log):
`irregular_ui.js` 24 pass (724 s; new: 9 refusal of intake.idleMan, conservation of mass and burned gas in the intake,
burned gas returned not lost; 10 the page V8's long cam rougher than stock for the stated reason, the stock idle's plenum
28.4 kPa within the cited range and the cylinder above the exhaust at opening; 11 the idle pulse's response to a 70 % burn
+6 %, a 30 % burn still +58 % (stated in the check: louder, not forced); 6 the switch off = the base commit a786ac9's page
sample for sample, largest difference 0); `wsndreal_ui` 51 (884 s); `wsnd_ui` 26; `wsndmis_ui` 18; `wsndload_ui` 11;
`wave_wasm` 50 (770 s); `wavegas_ui` 136; `specparity_ui` 44 (452 s; allow-list and refusal check now include
intake.idleMan); `restemp_ui` 12; `target_ui` 31; `progress_ui` 34; `ui_ui` 312; `incremental_ui` all pass;
`staleness_ui` 12. Full suite once on the final code (`python3 tools/run_all_tests.py --suite web,parity --no-build -j 2
--skip-slow`): 153 tests, 146 passed, 0 flaky, 0 failed, 7 skipped (the host program, OpenWAM and the F-100 runs are not
here), 4,218 s. Plus `tools/sound/irregular/bitsame.js a786ac9` (5 SAME) and `tools/sound/idle/powersame.js` (5 SAME).

## 9. Files

web/index.html (wsFactory: `jsOnly` intake.idleMan, `imOf`, `imFresh`, `orificeFlow`, the IM block in `runSpeed`,
`cycTh` and `cycDraw` M.th / M.nov; the sound: `SND_SEQ` (settle 60, settleTol, settleT, jumps, trim, tdC, idle),
`SND_Q.man`, `wsndSeqRun` rewritten (idle engine, settling with the exhaust-temperature extrapolation, loops on throttle and
spark, budget), `sndSeqStats` (man, pEvo, bud), the caption (the 2026-11-22 known limit replaced by how the idle is run and
its remaining limits), the Idle intake select, project key sndSeq.man); web/tests/irregular_ui.js (checks 9-11),
specparity_lib.js / specparity_ui.js, fixtures idle_v8_stock.json and idle_v8_big.json; tools/sound/idle/ (before.js,
seq.js, pulse.js, probe.js, mkspec.js, render.js, powersame.js). The listening files and levels.txt:
/tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/plenum_ab/ (not in the repository).
