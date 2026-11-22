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
| their share p(xb) | (c(xb)^2 - cn^2) / E2: what brings the COV of IMEP to c(xb) beyond the normal cycles' cn (the design's own IMEP response to the duration and the phasing, measured on the design first); E2 the mean square IMEP loss of a weak cycle, with the design's own IMEP loss per unit of charge not burned (about 1.9 at these idles: the pumping loop stays) | construction from the cited c(xb) |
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
  **Idle cycles simulated** 20 / 40 (default) / 80. With it off nothing is run and the output is the previous one sample
  for sample (`irregular_ui.js` check 6, against the base commit's page).
- Where it runs (the criterion): only the no-load idle run, and only when that run is at a closed throttle and low speed
  (the idle weight sndIdleW >= 0.5: manifold under about 0.5 atm and under about 1,700 RPM). The full-throttle,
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
  residual gas 24 %, about 1 firing in 330 weak; cycle-to-cycle spread 10 % (of the work of each firing), the idle speed
  hunting 1.4 %", what it comes from, and what makes it smoother (less overlap, a lower pressure at the port during the
  overlap, with the model's own port pressure against the manifold's) or rougher; under "The numbers": the predicted
  spread, the weak and misfire shares drawn, the lag-1 and lag-2 correlation of each cylinder's cycles, the manifold
  hunting, the controller's crossover, the design's IMEP response.
- Progress ("letting the idle settle first", "cycle k of n"), Cancel stops it (the worker ends). A design run the same
  way again (same spec, speed, cycles, seed, inertia, grid) is taken from a cache of four, not run again.
- New project key `sndSeq` ({on, n}), written only when not the defaults; older projects load with the defaults.

RESULTS_PLACEHOLDER
