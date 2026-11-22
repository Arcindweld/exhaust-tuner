# Uneven combustion simulated cycle by cycle (2026-11-22)

The owner asked how the irregularity can be put INTO the model. Until now every played idle cycle was one averaged
cycle of the solver, scaled from firing to firing after the simulation (rounds two to four). That cannot change a
pulse's shape, the waves a weak cycle leaves in the pipes or the next cycle's breathing. This round runs the solver itself
for a sequence of different cycles at idle, each cylinder's combustion drawn for each cycle from distributions whose width
follows that cylinder's own simulated dilution, and plays the recorded tip flow of the whole sequence. Nobody has listened
to the files yet; the owner must.

**Core change (said prominently)**: yes, in the JavaScript solver only (`wsFactory`), gated behind a new spec field
`e.cyc` (with `e.cycM`). Like `e.dead` (the misfire comparison) it is a sound-only part: `jsOnly` lists it, `rustSpec`
refuses a spec that carries it, so the WebAssembly is never handed it and every caller runs the JavaScript (the sound's
worker always does). The Rust crate and the embedded WebAssembly are NOT changed, so their bit parity with the
JavaScript for every spec without the field is untouched; a spec without `e.cyc` runs to the last bit as at the base
commit a023a74 (proved: `tools/sound/irregular/bitsame.js`, five specs incl. a dead cylinder, history and tip recording
compared as JSON, all SAME; and `irregular_ui.js` check 1 in the browser test run). The spec-parity allow-list
(`web/tests/specparity_lib.js`) has the new entry and `specparity_ui.js`'s refusal check covers it. Why not Rust too: the
only caller is the sound's worker, which runs the JavaScript; the established pattern for sound-only parts (crossovers,
in-line pieces, side branches, dead cylinders) is JavaScript-only with refusal, and there was under 800 MB of disk.

## 1. Why the tip pulse ignores the burn (numerical experiments)

`tools/sound/irregular/perturb.js` (the page's solver in Node, the RS 660 stock estimate, 20 mm grid): from the converged
state, ONE cycle of cylinder 1 is changed and the next cycles follow freely, against the same run unchanged. Tip pulse =
the energy of d(mdot)/dt (the played signal's source) in the window of that cylinder's pulse (+- half the firing gaps
round each firing's pulse peak). Columns: the perturbed cycle's IMEP, cylinder pressure at exhaust opening, its
temperature there, the trapped mass; the tip energy in that firing's window, the next firing's (the other cylinder) and
the one after; the next cycle of the same cylinder: IMEP, trapped mass, burned-gas share.

### Idle, no load (1,442 RPM, manifold 30.4 kPa; base IMEP 0.78 bar, pEVO 0.88 bar, T_EVO 1,311 K, burned gas 0.339)

| perturbation (one cycle) | IMEP % | pEVO % | T_EVO K | trapped % | tip, its firing % | next firing % | after % | next cycle IMEP % | its trapped % | its burned-gas share |
|---|---|---|---|---|---|---|---|---|---|---|
| burn duration x1.3 | -16.3 | +9.7 | +127 | 0 | -19.8 | +6.9 | +5.4 | -3.4 | -2.0 | -0.004 |
| burn duration x0.7 | +5.4 | -10.4 | -136 | 0 | +23.8 | -3.8 | -5.6 | +2.6 | +1.8 | +0.005 |
| burn 10 deg later (CA50) | -14.6 | +9.1 | +120 | 0 | -18.8 | +6.5 | +4.9 | -2.9 | -1.7 | -0.004 |
| burn 10 deg earlier | +1.7 | -8.9 | -117 | 0 | +20.4 | -3.5 | -5.0 | +2.3 | +1.5 | +0.005 |
| combustion 70 % | -56.9 | -17.8 | -223 | 0 | +41.8 | -3.3 | -16.9 | +17.9 | +4.2 | -0.030 |
| combustion 30 % | -137.7 | -44.0 | -561 | 0 | +105.0 | +20.6 | -18.4 | +37.1 | +8.7 | -0.059 |
| misfire (0 %) | -204.2 | -66.5 | -858 | 0 | +149.1 | +115.2 | +19.3 | +50.1 | +12.0 | -0.075 |
| fuel +10 % (heat x0.963, the model's chemistry at the richer mixture) | -6.6 | -2.1 | -27 | 0 | +4.6 | -1.1 | -1.2 | +0.5 | +0.4 | +0.001 |
| fuel -10 % (heat x0.914) | -15.2 | -4.8 | -63 | 0 | +10.9 | -2.3 | -2.7 | +1.0 | +0.8 | +0.003 |
| trapped air +10 % | +20.6 | +10.3 | +4 | +10 | -21.5 | +6.5 | +1.6 | +0.8 | +0.3 | -0.001 |
| trapped air -10 % | -20.6 | -10.3 | -5 | -10 | +24.2 | -2.9 | -2.0 | -1.1 | -0.3 | +0.001 |
| residual +30 % (relative) | -28.1 | -8.7 | -115 | 0 | +19.9 | -3.5 | -4.8 | +2.2 | +1.5 | +0.004 |
| residual -30 % | +27.3 | +8.4 | +110 | 0 | -17.4 | +5.8 | +4.7 | -3.0 | -1.7 | -0.004 |

### Part load (3,000 RPM, manifold 55.7 kPa fixed; base IMEP 5.65 bar, pEVO 3.00 bar, T_EVO 1,672 K, burned gas 0.074)

| perturbation | IMEP % | pEVO % | T_EVO K | tip, its firing % | next firing % | next cycle IMEP % | its trapped % |
|---|---|---|---|---|---|---|---|
| burn duration x1.3 / x0.7 | -10.6 / +6.8 | +9.0 / -9.2 | +150 / -154 | +6.1 / -6.8 | +1.1 / -2.3 | -0.2 / +0.2 | -0.4 / +0.5 |
| burn 10 deg later / earlier | -9.8 / +4.7 | +8.5 / -7.8 | +142 / -131 | +5.9 / -5.8 | +1.1 / -1.9 | -0.1 / +0.1 | -0.4 / +0.4 |
| combustion 70 / 30 / 0 % | -31 / -74 / -110 | -22 / -53 / -79 | -351 / -866 / -1310 | -16.4 / -67.2 / -60.7 | -2.9 / +14.3 / +19.9 | +2.9 / +9.5 / +12.3 | +1.3 / +4.6 / +6.3 |
| fuel +10 / -10 % | -3.6 / -8.3 | -2.6 / -6.0 | -43 / -100 | -2.1 / -4.4 | -0.5 / -1.4 | +0.1 / +0.1 | +0.1 / +0.3 |
| trapped air +10 / -10 % | +11.2 / -11.2 | +10.2 / -10.2 | +3 / -4 | +5.3 / -6.5 | +3.4 / -5.6 | 0.0 / +0.1 | +0.1 / -0.1 |
| residual +30 / -30 % | -2.3 / +2.3 | -1.7 / +1.7 | -28 / +28 | -1.5 / +1.2 | -0.3 / +0.2 | 0.0 / 0.0 | +0.1 / -0.1 |

### What moves the tip pulse, and by how much

- **Under load the pulse follows the cylinder's pressure at exhaust opening**, as expected: completeness and charge mass
  move pEVO a lot (30 % combustion: -53 % pEVO, -67 % pulse energy, about -43 % in amplitude), burn rate and phasing
  little (+-30 % duration or +-10 degrees: +-8-9 % pEVO, +-6-7 % pulse energy, about 3 % amplitude), because a slower
  or later burn loses work but keeps most of its heat in the gas at EVO. Residual +-30 % hardly moves it (+-1.5 %).
- **At the no-load idle the cylinder is BELOW the atmosphere when the exhaust valve opens** (0.88 bar on the RS 660
  estimate, 0.77 bar on the default V8 at 750 RPM, 22 kPa). There is no blowdown: the header gas flows back into the
  cylinder and the pulse the tip sees is that suck-back and then the piston's displacement. So everything that RAISES
  pEVO towards 1 bar makes the tip pulse WEAKER, and a weak cycle makes it STRONGER (a misfire: pEVO 0.30 bar, tip
  energy +149 %, the next firing's window +115 %; trapped air +10 %: -21.5 %; a 30 % slower burn: pEVO +9.7 %, pulse
  -19.8 %). This is why round three found "a 30 % slower burn: IMEP -23.5 %, tip pulse +3 %": at this idle the pulse is
  not a blowdown and does not scale with the burn's work. Whether a real engine at this idle is sub-atmospheric at EVO
  depends on its spark timing and burn; the model's idle burn (12 degrees BTDC, 65 degrees long, combustion efficiency
  0.72 on the RS 660 estimate) is an estimate. It is the single most consequential assumption for the idle's sound and
  it is stated here, not changed (it would move the 4-Stroke tab's idle).
- **Prior-cycle coupling appears by itself**: a weak cycle leaves its unburned charge (the exhaust gas's fresh share
  +0.12 / +0.24 / +0.31 for 70 / 30 / 0 % at idle) and a cooler, smaller residual; the next cycle traps +4 / +9 / +12 %
  more charge with 3-7.5 points less burned gas and does +18 / +37 / +50 % more work (the cycle after +7.5 / +16 / +19 %).
  The lag-1 response of IMEP to a completeness drop is -0.31 / -0.27 / -0.25 (the next cycle's change over the weak
  one's), -0.09 / -0.13 / -0.11 at part load. This is Daw's mechanism (SAE 962086, as quoted in round three) arising
  from the solver's gas exchange, not added. It needs the new field: until now a dead cylinder's charge was booked as
  burned (its fresh share went to zero without heat), so nothing could carry over.
- The default V8 at idle (same experiment, `p_v8_idle.json`): pEVO 0.77 bar; a misfire raises its own pulse window's
  energy by about +195 % (amplitude +72 %) and the next cycle does +27.5 % more work with 4.9 points less burned gas.

## 2. The variation model (SND_SEQ, wsFactory `cycDraw`), driven by the simulation's own state

Each cylinder's cycle starts at its intake closing; there `cycDraw` takes four seeded numbers and the burned-gas share
xb the cylinder has just trapped (residual plus any EGR, the solver's own) and gives the cycle's burn: duration multiple,
phasing shift, and the share of the charge that burns (ce; the rest stays as fresh charge). Every relation:

| relation | value | source (read) or ASSUMPTION |
|---|---|---|
| stability limit (COV of net IMEP 10 %) | burned-gas share 0.27 at MBT spark (0.20 at 20 degrees retard); the same limit at 1,000-2,000 RPM and at every load (a constant gas-to-fuel ratio of 24) | N. M. Brown, PhD thesis, University of Nottingham 2009, abstract, 5.2, 5.5 (eprints.nottingham.ac.uk/10821) |
| COV of IMEP against dilution c(xb) | c0 exp(k (xb - x0)): 1.5 % at x0, 10 % at 0.27; capped at 30 % | 1.5 % with no EGR and 8 % at 18 % EGR (Scarcelli et al., SAE 2016-01-0593, 2,000 RPM, 6 bar, 500 cycles; osti.gov 1502847); 10 % at the limit (Brown); 15 to over 25 % past it (Brown 7.4). ASSUMED: x0 = 0.08, the no-EGR case's residual, which the paper does not state (range 0.05-0.12); the exponential shape (it gives 9.0 % at 0.26, the 18 % EGR case measured 8 %) |
| burn-duration spread of normal cycles | COV 7 % x (1 + 2 (xb / 0.27)^2), lognormal, mean 1 | Brown 6.2: the 0-10 % burn's COV about 7 % at every dilution, the 10-90 % burn's "nearly trebling as the stability limit is reached". ASSUMED: the 10-90 % COV equal to 7 % with no dilution, the quadratic rise |
| phasing spread | SD 7 % of the 0-10 % burn angle (0.276 of the Wiebe duration): 1.0 degree on the V8, 1.3 on the RS 660 | Brown 6.2 (7 %) |
| weak cycles | partial burn: 5-70 % of the charge burns; misfire: 0-5 % | Brown 5.2 footnote 5 (under 70 % and under 5 % of the mean IMEP) |
| their share p(xb) | (c(xb)^2 - cn^2) / E2: what brings the COV of IMEP to c(xb) beyond the normal cycles' cn (the design's own IMEP response to the duration and the phasing, measured on the design first); E2 the mean square IMEP loss of a weak cycle, with the design's own IMEP loss per unit of charge not burned (1.6-2.1 at these idles: the pumping loop stays) | construction from the cited c(xb) |
| misfires among weak cycles | 10 % | ASSUMED (range 0-30 %): Brown 5.3, misfires appear only at higher dilution than partial burns |
| fixed cylinder-to-cylinder fuel | seeded normal offset, SD 2.5 %, its heat from the model's own chemistry at the shifted mixture | Teodosio et al., Appl. Sci. 11 (2021) 6035: a port-injected twin's cylinders at lambda 1.03-1.08 and 0.96-0.98 on a test rail (their commercial rail did not show it). ASSUMED 2.5 % (range 0-5 %). Heywood 7.6 was not readable here and is not used |
| load and speed | only through xb (dilution falls with load in the solver); Brown's limit does not move with speed or load | Brown 5.2; Ozdor, Dulger and Sher (SAE 940987, abstract: variability limits low load and high dilution) qualitatively |
| no artificial correlation | none added: the lag statistics are the solver's | - |

Not read and so not used for numbers: Heywood 9.4 (the figures relating COV to dilution), Young 1981 (SAE 810020), the
full text of Ozdor et al. Read but without numbers for this: Sandquist et al., SAE 972936 (abstract: at idle, shifting
the overlap 10 degrees ATDC raised burn duration and IMEP variation while lowering the residual; burn duration "can be as
important as" the residual), Finney et al., Int. J. Engine Res. 16 (2015) (deterministic effects strongest near
stability limits and at high dilution).

**The idle speed** responds to the cycles' work: the solver is run one cycle at a time, each at the speed the crank has
then; between cycles the net indicated work less the load goes into the rotating inertia J (round three's 0.255 kg m^2
per 2.5 L; Stotsky et al. 2000). The load is the settled idle's own work, changing with speed as the friction law (the
no-load search meets 0.5 + 0.012 rpm/60 bar only within 0.04 bar, so without this the sequence started out of balance).
The manifold is round three's mean-value one (V = 1.45 Vd at 320 K, the throttle a compressible restriction) and an idle-air
PI controller moves the bypass area; its crossover is 4.5 rad/s (Wang, Stefanopoulou and Smith, Int. J. Robust Nonlinear
Control 11 (2001) 1023-1042: 4.5 rad/s the least bandwidth of their sensitivity analysis, 1.5 rad/s their H-infinity
design, 13.3 rad/s the most a throttled engine's zero allows) unless the manifold's own lag and one cycle's delay leave
less than 50 degrees of phase margin there (ASSUMED design rule); then the highest crossover that keeps it: 1.26 rad/s on
the RS 660, about 0.7-0.9 rad/s on the V8 and the Outback (the first version without the margin rule hunted with 3
degrees of margin, +-15 % manifold pressure). Spark-advance idle control is not modelled.

**Settling first**: the no-load search converges the volumetric efficiency, not the tip's pulse. With every cycle
burning alike and the speed held, the Outback's tip pulse grew 40 % in RMS over 20 cycles at a constant IMEP (its 7.2 L
volume's gas); so the sequence first runs nominal cycles until the tip's pulse energy changes by under 1 % three cycles
running (at most 30). (Rounds one to four played runs recorded before this settling; on the Outback the averaged idle's
tip pulse was then about 23 % under its settled RMS. Not changed here: it is not part of the switch.)

## 3. How it reaches the ear; what the owner sees

- Sound tab, inside the "Hear my exhaust" controls: **Simulate uneven combustion (cycle by cycle)**: "On for Hear my
  exhaust at idle, off for A / B" (default), "On for every play that has it", "Off (one averaged cycle, as before)"; and
  **Idle cycles simulated** 20 (default) / 40 / 80 (20 for the run time: 40 adds 3-6 minutes on a V8 here). With it off nothing is run and the output is the previous one sample
  for sample (`irregular_ui.js` check 6, against the base commit's page).
- Where it runs (the criterion): only the no-load idle run, and only when that run is at a closed throttle and low speed
  (the idle weight sndIdleW >= 0.5: (1 - p/p0) / 0.8 x (2,500 - rpm) / 1,500, each capped at 1; at a 0.3 atm idle manifold that is up to about 1,640 RPM). The full-throttle,
  part-throttle and fuel-cut runs, and every speed above, keep the measured-statistics scaling of round four.
- "Hear my exhaust" plays idle, a blip and back to idle; with the switch on, the idle before the throttle opens and after
  the speed is back are the sequence run (cross-faded over 0.1 s; the second stretch starts half-way through the loop),
  the blip itself as before. A hold at the idle speed plays the sequence throughout. The sequence's own post-hoc
  firing-to-firing scaling is none (it replaces it: no double counting); the engine layer learned from a recording keeps
  only its residual noise (its third octaves, crank-angle envelope and the residual's level stepping), not its firing
  statistics.
- The loop: n cycles simulated plus two before them; the last two of the loop are cross-faded (aligned in crank angle)
  into the two before its first, so the loop's end runs into its start. The speed of each simulated cycle is played.
- The caption, under the switch (plain words, numbers on demand): "Idle roughness predicted for this cam and exhaust:
  residual gas 23 %, about 1 firing in 84 weak; cycle-to-cycle spread 15 % (of the work of each firing), the idle speed
  hunting 1.7 %" (the default V8, end to end), what it comes from, and what makes it smoother (less overlap, a lower pressure at the port during the
  overlap, with the model's own port pressure against the manifold's) or rougher; under "The numbers": the predicted
  spread, the weak and misfire shares drawn, the lag-1 and lag-2 correlation of each cylinder's cycles, the manifold
  hunting, the controller's crossover, the design's IMEP response.
- Progress ("letting the idle settle first", "cycle k of n"), Cancel stops it (the worker ends). A design run the same
  way again (same spec, speed, cycles, seed, inertia, grid) is taken from a cache of four, not run again.
- New project key `sndSeq` ({on, n}), written only when not the defaults; older projects load with the defaults.

## 4. The cam demonstration (default page V8, idle 750 RPM, the page's auto system, 40 cycles, seed 777, 20 mm grid)

Through the page's cam inputs (seat-to-seat events, `dumpspec.js`); everything else the same.

| | stock cam 20 / 60 / 60 / 20 (overlap 40 deg) | long-overlap cam 45 / 80 / 85 / 45 (overlap 90 deg) |
|---|---|---|
| idle manifold pressure (no-load search) | 22.3 kPa | 26.7 kPa |
| burned gas at intake closing (the solver's) | 24.0 % | 19.0 % (27.9 % at the search, falling as the runner flushes: below) |
| predicted COV of IMEP, c(xb) | 7.4 % | 4.5 % |
| simulated COV of IMEP (328 firings) | 15.4 % | 7.0 % |
| weak firings drawn | 0.9 % (about 1 in 110) | 0.3 % (about 1 in 330) |
| idle speed hunting (simulated) | 2.34 % | 0.66 % |
| played (6 ft behind): firing / cycle spread | 12.8 / 6.2 % | 6.1 / 2.7 % |
| round four's method, stock cam (v8_idle_previous.wav) | 6.6 / 3.6 % | (8.1 / 3.5 % with the long cam) |

(The long cam's no-load search ran on a state that had not settled: settled at the search's 26.7 kPa it makes 0.92 bar
against the 0.65 bar the friction law asks, and the sequence takes the settled work as the load, so it idles at a manifold
pressure a true no-load idle would not need. Run instead against the friction law (the first version), the controller
took the manifold down to 22 kPa and the burned-gas share settled at 18 %: the same conclusion.)

**The model gets this backwards for the long cam, and the reason is measured** (`settle.js`, `mouthloss.js`): each
cylinder's intake runner (300 mm of 39 mm) ends at a fixed-pressure "manifold" of fresh air, with no shared plenum. During
the long overlap at 27 kPa the cylinder pushes 2.6 g of gas a cycle back up its runner, more than the 1.9 g it draws in;
1.4 g of it is burned gas that reaches the runner's mouth and is lost there (53 % of the inflow, against 6.5 % with the
stock cam), replaced by fresh air. A real manifold keeps that gas and the next cylinder breathes it. Held at the search's
manifold pressure for 24 more cycles, the burned-gas share: overlap 40 deg 0.241 (steady); 60 deg (30 / 60 / 60 / 30,
the same durations otherwise) 0.252 (steady: more dilution, the expected direction); 90 deg with the longer durations
0.279 at the search, falling to 0.192 as the runner flushes, while the IMEP rises 0.75 -> 0.92 bar. So the
design-dependent part works where the intake model holds (the RS 660 estimate with 25 degrees more opening and closing
overlap: 78.8 % burned gas against 33.2 %, predicted spread 30 against 18.6 %, simulated 36.7 against 8.3 %:
`irregular_ui.js` check 5), and fails for a long-duration cam on the page's V8 because of the intake boundary. Fixing it
needs a shared intake plenum in the sound's spec (the solver has one, `intake.plenum`), which would change the idle runs
of every design (their manifold dynamics and the no-load search), so it is NOT done here; it is the first thing to do
next. The caption's advice (less overlap, lower port pressure during the overlap: smoother) is the cited physics and the
40 -> 60 deg result, not the 90 deg one.

## 5. Validation (heard where the recordings' microphone was: on the ground, 3 ft behind; 20 mm grid; nothing fitted)

Recordings read in place. "Round 4" is the page as before (the switch off, proved sample-identical to the base commit's
page). Two playback seeds (12345 and 222; the sequence itself is seed 777 in both). The RS 660 with its bundled engine
layer; for the sequence that layer supplies only its residual noise.

### RS 660 idle (1,442-1,468 RPM)

| measure | recording 0.5-8.5 s | recording 6.5-11.5 s | round 4 | round 4, seed 222 | sequence | sequence, seed 222 | round 4, exhaust only | sequence, exhaust only |
|---|---|---|---|---|---|---|---|---|
| per-firing spread % | 15.1 | 19.5 | 20.7 | 21.2 | 19.7 | 17.9 | 5.6 | 13.2 |
| per-cycle spread % | 10.8 | 11.6 | 14.6 | 15.8 | 15.2 | 13.7 | 4.9 | 7.8 |
| skewness of cycle energy | -0.82 | -0.43 | +0.79 | +0.85 | +1.56 | +0.82 | +0.32 | +2.14 |
| weak cycles | 0.03 | 0.05 | 0.03 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 |
| cycle energy lag 1/2/3/4 | -0.04/+0.63/-0.04/+0.35 | -0.48/+0.59/-0.37/+0.39 | +0.32/+0.39/+0.19/+0.35 | +0.28/+0.34/-0.02/+0.08 | +0.26/+0.31/+0.38/+0.20 | +0.28/+0.11/-0.03/+0.18 | +0.37/+0.39/+0.15/+0.21 | +0.09/-0.12/-0.08/+0.32 |
| firing energy lag 1/2/3/4 | +0.04/-0.14/+0.18/+0.60 | -0.14/-0.38/+0.02/+0.62 | +0.04/+0.23/-0.02/+0.44 | +0.12/+0.10/+0.13/+0.40 | +0.10/+0.22/+0.09/+0.25 | +0.16/+0.09/+0.10/+0.15 | +0.52/+0.11/+0.24/+0.39 | +0.12/-0.24/-0.10/+0.01 |
| envelope depth, half cycle / cycle % | 10.7/16.6 | 9.7/16.6 | 5.8/11.9 | 9.3/12.7 | 4.0/13.1 | 7.1/11.8 | 3.3/16.6 | 4.5/16.9 |
| envelope 6.2-6.7 Hz % | 8.0 | 9.8 | 5.4 | 5.5 | 3.3 | 3.6 | 2.6 | 3.3 |
| gap between orders dB | 3.1 | 3.2 | 2.6 | 2.2 | 3.3 | 3.6 | 13.9 | 7.0 |
| tonal-to-noise dB | -8.0 | -6.5 | -11.4 | -10.9 | -7.5 | -9.2 | 17.8 | 5.8 |
| speed std % (tracked) | 4.76 | 4.17 | 4.30 | 4.04 | 2.36 | 2.33 | 1.12 | 1.92 |

The sequence's own cylinders: burned gas 32.8 % (beyond the 27 % limit), predicted COV of IMEP 18 %, simulated 32 %,
weak firings 4.9 % (misfires 1.2 %), each cylinder's lag 1 / 2 of IMEP -0.11 / +0.07; the tip itself (before playback)
varies 8.1 % per cycle, skewness +2.85.

What moved: the exhaust model by itself now varies 13 % from firing to firing (round four's cited scaling 5.6 %); with the
layer the spreads (19.7 / 15.2 %) are within or near the recording's (15-19.5 / 11-12 %) without the measured firing
statistics, the gap and the tonal-to-noise ratio moved towards the recording (-7.5 against -8.0 / -6.5 dB; round four
-11.4). What did not, or got worse: the skewness has the wrong sign (+0.8 to +1.6 against -0.4 to -0.8): in the model a
weak firing makes a STRONGER tip pulse (section 1: sub-atmospheric at EVO), so its weak cycles are loud, the recording's
are quiet; no weak cycles (0 against 3-5 %); the alternation two cycles apart (+0.3 against +0.6) and the half-cycle line
(4-7 % against 10-11 %; round four's measured statistics gave 6-9 %), since the solver's own coupling is negative at lag 1
for each cylinder and nothing in it alternates; the speed hunts 2.3 % against 4.2-4.8 %.

### Outback idle (735-737 RPM)

| measure | recording 14.2-20 s | recording 20-26.3 s | round 4 | sequence |
|---|---|---|---|---|
| per-firing / per-cycle spread % | 17.9 / 15.2 | 13.2 / 7.9 | 15.5 / 11.0 | 22.8 / 21.5 |
| skewness, weak cycles | +0.25, 0.12 | +0.65, 0.00 | +0.43, 0.00 | -0.09, 0.20 |
| cycle energy lag 1/2/3/4 | +0.75/+0.71/+0.63/+0.56 | -0.12/+0.45/-0.10/+0.47 | +0.61/+0.49/+0.36/+0.17 | +0.84/+0.54/+0.12/-0.28 |
| firing energy lag 1/2/3/4 | +0.65/+0.53/+0.55/+0.49 | +0.21/-0.03/-0.10/-0.18 | +0.55/+0.28/+0.21/+0.19 | +0.92/+0.86/+0.82/+0.80 |
| envelope depth half / cycle %; 6.2-6.7 Hz % | 1.9/9.6; 8.7 | 4.0/14.4; 3.3 | 7.3/11.5; 9.1 | 1.6/5.1; 2.2 |
| gap dB; tonal-to-noise dB | 5.5; 11.5 | 5.4; 11.9 | 3.8; 8.6 | 4.0; 7.1 |
| speed std % | 1.07 | 1.18 | 0.86 | 1.20 |

The sequence's cylinders: burned gas 19.5 %, predicted 4.7 %, simulated 9.1 % COV of IMEP, no weak firings. The played
spread is too large and too slow (lag 1 +0.84): the tip pulse itself varies 19 % from cycle to cycle with the speed
hunting (1.5 %) but only 2.9 % with the same combustion draws at a held speed (`SEQ_FIX_SPEED`): the speed moves the
orders along the system's resonances (the 7.2 L volume and the long pipes), and the slow loop (crossover 0.9 rad/s)
makes that a slow swell. Whether a real Outback's 1.1 % hunting does the same depends on how sharp those resonances are
in the real system (the Spintech is modelled as a plain volume, round one).

### The 6.2-6.7 Hz modulation (RS 660)

Not produced: the sequence has 3.3-3.6 % there against the recording's 8.0-9.8 % (round four 5.4 %). The closed loop of
cycle work -> speed -> next cycles hunts at 0.2-0.5 Hz (the controller's crossover 1.26 rad/s, 0.2 Hz, with 50 degrees
of margin; the speed trace's strongest line 0.27 Hz); a cycle-locked process would sit at 5.9 Hz (half the cycle rate),
not drift between 6.2 and 6.7 Hz; the two throttle bodies' imbalance enters the model as fixed fuel offsets (2.2 % and
-3.7 % on this seed), which make only cycle-locked lines. So the closed loop does not explain it; it stays unexplained
(round four: probably structural or in the room).

### The cycle-rate line on the 270-degree twin (`lobes.py`, `lobes2.js`)

The tip pulse's energy against crank angle (24 bins of 30 degrees, mean 1) and its first, second and fourth harmonics
(the envelope's components at the cycle rate, the firing pattern and twice it):

| | h1 (cycle) | h2 | h4 | strongest bin |
|---|---|---|---|---|
| recording, order part (the bundled set's oEnv) | 0.63 | 0.28 | 0.33 | 3.54 |
| model, averaged idle | 0.50 | 0.15 | 0.15 | 2.51 |
| model, cylinder B not firing (A alone) | 0.73 | 0.52 | 0.18 | 4.57 |
| model, cylinder A not firing (B alone) | 0.92 | 0.52 | 0.26 | 5.09 |
| model, the box as a 58 mm pipe | 0.41 | 0.37 | 0.09 | 2.55 |
| model, no 2-into-1 (separate pipes summed) | 0.55 | 0.45 | 0.09 | 3.03 |

- The two cylinders' pulses are not too different: alone, A peaks at 4.6 and B at 5.1 (ratio 0.90); the recording's two
  lobes are 3.1 and 3.5 (0.88). The per-slot level analyze.py finds is 0.88 / 1.12 for the model's exhaust and 0.96-1.00 /
  1.00-1.04 for the recording, but its slots are fixed 360-degree halves, not cylinders, on a 270-degree twin.
- What differs is the shape: in the model each firing makes two lobes about 120-150 degrees apart (its direct pulse and a
  reflection), which fill the gaps between the firings (the model's envelope minimum 0.09 against the recording's 0.06,
  but most of its bins at 0.3-1.3 where the recording's are at 0.1-0.8), so the model's envelope has less at the firing
  pattern (h2 0.15 against 0.28) and twice it (0.15 against 0.33). Without the 10 L box (as a plain pipe) or without the
  2-into-1, h2 rises to 0.37-0.45: the box model (two generic chambers joined by a 58 mm hole: the real inside is not
  published) is what smears the pulses.
- The cycle-rate line itself: on this 20 mm grid it is NOT too strong against the recording (round four 11.9-12.7 %, the
  sequence 11.8-13.1 %, recording 16.6 %); round four's 21 % was on the 10 mm grid with its higher orders. The sequence
  did not change it, as expected: it is set by the geometry of the pulses (the 270 / 450 spacing and the box), not by the
  variation.

## 6. Run times (this two-core machine, 20 mm grid, Node with the page's code; the page's worker is about the same)

| case | converged no-load idle | settling (cycles) | sequence of 40 cycles with its 8 response cycles and 3 extra |
|---|---|---|---|
| RS 660 estimate (twin) | 42 s | 5 | 157 s in all |
| Outback (flat four) | 90 s | 21 | 270 s |
| V8 stock cam | 89 s | 30 (never calm to 1 %) | 352 s |
| V8 long cam | 110 s | 30 | 282 s |

(Several runs shared the two cores, so these are upper bounds.) About 0.9-1.3 s per cycle per two cylinders. The page's
settling is now to 2 % over at most 20 cycles (the validation runs used 1 % / 30); the default is 20 cycles (40 and 80
offered; the listening files and the validation used 40). End to end on the page (`e2e.js`, the default V8, 20 cycles, 30 mm grid): "Hear my exhaust" took 149 s, of
which the sequence 71 s; the idle stretches 0-2.0 s and 4.0-5.4 s round the blip were the sequence, the caption read
"residual gas 23 %, about 1 firing in 84 weak; cycle-to-cycle spread 15 %, the idle speed hunting 1.7 %". With 40
cycles on the 20 mm grid expect 3-6 minutes more on a V8 on a machine like this one. The test's twin on the 30 mm grid: 1.27 s per cycle.

## 7. Limits, and what is still wrong

- The idle cylinder is below atmospheric pressure at exhaust opening in the model, so weak firings make the tip louder
  (wrong skewness). This rests on the idle burn estimate (spark, duration, combustion efficiency 0.72 on the RS 660), not
  changed here.
- The intake runners end at a fixed manifold that discards the burned gas a long overlap pushes back (section 4): the
  long-cam lope is not reproduced on the page's V8.
- The speed is updated once a cycle (the solver runs one 720-degree cycle at one speed); the crank's speed within a cycle
  is not modelled; spark-advance idle control is not modelled.
- 40 cycles at 735-1,442 RPM are 3-7 s: statistics of rare events (weak cycles at 0.3-5 %) rest on one to a few events.
- The loop's two cross-faded cycles blend two waveforms; their phase is aligned in crank angle, so the blend is smooth but
  its level can dip slightly once a loop.
- In the blip, the engine layer's crank-locked pulsing in the idle stretches follows the averaged run's phase, not the
  sequence's (a few degrees off); in the hold it follows the sequence.
- Not done: Heywood 9.4 / 7.6 and Young 1981 could not be read here; their numbers are not used.

## 8. Tests

One at a time, from web/, on the final code (logs in the scratch folder irr/t_*.log):

- `irregular_ui.js` (new, 165 s, 18 checks, all pass): without e.cyc the solver is the base commit's to the last bit
  (history and tip recording, with and without a dead cylinder); rustSpec refuses e.cyc; mass and energy balance over a
  perturbed sequence (partial burns, a misfire, slower and later burns) to rounding; the misfire's charge leaves unburned;
  a forced misfire changes the next cycle (+12 % charge, -7.4 points burned gas, +49 % work); the variation model's curve
  and drawn shares; a long-overlap cam on the RS 660 estimate gives more dilution and a larger predicted and simulated
  spread with no knob turned; weak firings within the binomial bounds of the predicted share; run time (1.27 s a cycle);
  determinism; the switch off = the base commit's page sample for sample (96,000 samples, largest difference 0); the
  switch on plays the sequence; the controls and the project key; progress and cancel; no page errors.
- `wsndreal_ui.js` 51 pass (its Hear my exhaust runs now include the sequence; round three's and four's sample-for-sample
  checks with the stages off unchanged); `wsnd_ui` 26; `wsndmis_ui` 18; `wsndload_ui` 11; `wave_wasm` 50 (468 s);
  `wavegas_ui` 136; `specparity_ui` 44 (301 s; the refusal check now lists cycle-by-cycle combustion); `restemp_ui` 12;
  `rec_ui` 17; `progress_ui` 34; `ui_ui` 312; `incremental_ui` all pass; `staleness_ui` 12. All pass. (A first pass of
  ui_ui, incremental_ui and staleness_ui ended with the browser closing mid-run when the disk was down to about 580 MB;
  after the scratch caches were deleted all three passed.)
- Full suite once, on the final code: `python3 tools/run_all_tests.py --suite web,parity --no-build -j 2 --skip-slow`:
  152 tests, 145 passed, 0 flaky, 0 failed, 7 skipped (the host program, OpenWAM and the F-100 runs are not here, as in
  rounds two to four), 3,530 s.

## 9. Files

- web/index.html: wsFactory: `e.cyc` / `e.cycM` in runSpeed (the cycle's draw at intake closing, the burning share, the
  burn's duration and start, read-only records), `cycDraw`, `cycNinv`, `jsOnly` / `rustSpec` refusal, `opts.cycAt`; the
  sound: `SND_SEQ`, `SND_Q`, `wsndSeqRun` (also in the worker), `sndSeqBuild`, `sndSeqStats`, `sndSeqKeep`,
  `sndSeqPrep`, `sndSeqSynth`, `sndSeqSplice`, `sndSeqSrc`, `sndSeqInfo`, `sndSeqOn`, `sndSeqRun`, `sndSeqCaption`,
  `wsndSeqWant`, `wsndSeqCapNow`, `wsndSeqMin`; hooks in wsndJob (progress, results, cache), wsndRender, sndBlip3,
  wsndListen, wsndPlay; the two selects and the caption in the Hear my exhaust controls; project key `sndSeq`.
- web/tests/irregular_ui.js (new); web/tests/specparity_lib.js, specparity_ui.js (the new JavaScript-only field).
- tools/sound/analyze.py: per-slot levels and the 6.2-6.7 Hz and 3-40 Hz envelope bands (added keys only).
- tools/sound/irregular/: lib.js, bitsame.js, perturb.js, perturb_table.py, dumpspec.js, seqprobe.js, seqcache.js,
  seqrender.js, stats.py, tipcyc.py, lobes.py, lobes2.js, mouthloss.js, settle.js, e2e.js.
- The listening files and levels.txt: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/irr_ab/ (not in
  the repository).
