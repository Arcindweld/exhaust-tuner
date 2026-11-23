# Sound, round five (2026-11-23): pipe ends, pipe walls, the solver's own loss, the idle pulse, flow noise and rasp

Branch agent57/snd5. Everything new is in the JavaScript sound path; the 4-Stroke tab's power runs and the Rust /
WebAssembly model are unchanged (each new solver option is refused by `WS.rustSpec`, as the earlier JavaScript-only
options are). Nobody has listened to the new files yet.

## In plain language

**What was wrong.**
1. **The pipe ends were perfect mirrors.** The solver's open end (tips, intake mouths, open headers) held the face at
   the outside pressure, so every note reflected back up the pipe at full strength, with no end correction and nothing
   lost to radiation. Measured on a quiet 2 in pipe: |R| = 1.00-1.04 from ka 0.05 to 1, end correction 0.000 a. A real
   unflanged pipe reflects 0.99 at ka 0.1, 0.89 at 0.5 and 0.68 at 1, with an end correction of 0.61 a.
2. **The pipe walls lost nothing to sound.** The pipes' friction and wall heat are steady-flow laws (they act on u|u|
   and the mean temperature), so a sound wave in the pipe lost nothing to the wall. Real ducts lose to the thin
   oscillating boundary layer at the wall (Kirchhoff's attenuation). This was the larger of the two: a 2 m hot pipe's
   first resonance had Q 110 in the model; the boundary layer alone gives about 29. The only loss the model had at the
   upper resonances was the solver's own numerical smoothing (the minmod limiter), which is the wrong shape: too little
   below 500 Hz, too much above 1.5 kHz on the 20 mm grid.
3. **The idle pulse barely follows the combustion** because at idle the exhaust pulse is almost all displacement, not
   blowdown: in the RS 660 model only 0.02 g of the 0.85 g a cylinder sends out each cycle leaves before bottom dead
   centre (2.4 %); the rest is pushed out by the piston, the same every cycle whatever the burn did. A weak burn can only
   change that 2.4 %, and a very weak one drops the cylinder below the exhaust pressure so gas rushes back in, which is
   also a pulse. That is the model's physics, not a bug, given its 1.26 bar at exhaust opening (the owner's cylinder-
   pressure measurement would settle it). One part of the earlier "weak firings louder" was an artefact of the sound's
   source: see 2 below.
4. **Flow noise, checked:** the played sound already has a tip jet-noise term (Lighthill's law) and a flow-noise term at
   the muffler's openings; nothing new was added (section 3).

**What changed (the default "Hear my exhaust" sound).** The Sound tab has a new select, **Pipe acoustics**, "As real
pipes" by default:
- every open end radiates: it reflects and corrects for length as a real unflanged pipe does (Levine and Schwinger, in
  Silva et al.'s causal form), so high notes leave the pipe instead of ringing in it;
- every pipe wall has its acoustic boundary-layer loss (Kirchhoff), so resonances are as damped as a real smooth pipe's;
- the solver uses a sharper, less smoothing slope limiter (monotonised central instead of minmod), so the model's own
  numerical loss no longer stands in for the wall's.
"Ideal" plays the model as before. A **rasp indicator** now appears under "Playing": from each straight pipe's own
steepest pressure rise it says whether pulses sharpen into weak shocks before the tip (the published cause of metallic
rasp under throttle). It is a warning only; no rasp is synthesised.

**What you will hear.** Fewer and softer pipe "rings": the upper resonances of a straight pipe lose 2-7 dB against the
fundamental; at the tip the 0.5-4 kHz content mostly falls, 1-8 dB depending on the system (biggest on the V8 at
full throttle, -5 to -8 dB above 1 kHz), the total 1-2.5 dB; the RS 660's idle is the exception (+2 to +4 dB at
0.5-4 kHz: the solver's numerical loss was hiding upper content there). The V8's order-9 primary ring at 2,500 RPM stays the strongest
order but its lead over the firing order shrinks from 6.9 to 4.9 dB. The C5 drone stays where it was (2,827 against 2,803 rpm, 0.5 dB lower). Idle character is
nearly unchanged (the ring-down of the pipes matters little at idle).

**What is still not right.**
- Against the two recordings, the order balance improves a little on the RS 660 (RMS error over orders 0.5-12: 7.5 ->
  6.8 dB at idle, 8.4 -> 7.6, 6.9 -> 6.7 at 5,460) and gets a little worse on the Outback (9.8 -> 10.6, 8.3 -> 8.8,
  8.8 -> 9.3). Both stay 7-11 dB: the models of those stock systems are estimates.
- The sound's source formula: the cited radiation law (Jones and Brown 1981) uses the atmosphere's density times the
  outlet's volume flow; the page uses the hot gas's mass flow. The cited one is now an option, but it makes the match to
  the recordings worse (RS 660 5,460: 6.7 -> 12.8 dB), so the default stays as before and the choice is the owner's.
- The cycle-to-cycle throb at half the cycle rate (6.2-6.7 Hz) on the RS 660 recording is not reproduced. A fixed
  difference between cylinders cannot make it at all (it repeats every cycle, which is the cycle rate, 12 Hz, not half
  of it); the coordinator's new research also shows production spreads (1-2 %) give lines 36-43 dB down. Nothing was
  added for it.
- The glasspack is still too dark above 1 kHz; round five makes it darker at 2,500 RPM (the pipes now lose what real
  pipes lose). The muffler research (docs/RESEARCH_MUFFLERS_2026-11-23.md) gives the likely cause: real louvred cores have
  2.2-3.8 % open area against the tool's 10 % round-hole default, and the core's open area is the main lever on
  brightness above 1 kHz. Not changed in this round.
- Above about 2.3-3 kHz the 20 mm grid still plays nothing but the jet's roar.
- The recordings' floor between the orders above 1 kHz (orders only 1-6 dB above it) is the engine and room, not the
  exhaust's flow (section 3).

**Decisions for the owner.** (a) Keep the cited volume-flow source as an option only (as now), or adopt it and accept a
worse match to the two recordings and a 0-9 dB rise in the wave model's dB(A) tables (the OpenWAM path would then differ
from the wave path until changed too). (b) Whether the 4-Stroke tab's power runs should also use the round-five pipe
acoustics: they move VE and IMEP by about -2 % on a single cylinder with a 2 m pipe (it needs the same change in the
Rust model for parity). (c) A cylinder-pressure measurement at idle (research brief Part 2, item 2) is still the most
valuable number for the idle.

---

## 1. The open end, and the walls

### 1.1 What the code did (confirmed by test)

`openState` (Benson's closed-form characteristic end) solved the end state for the face at the outside pressure pa.
`tools/sound/snd5/refl.js`: a 100 Pa right-going Gaussian pulse down a quiet 6 m, 50.8 mm pipe, two runs (with and
without the pulse, so a steady flow's own transients cancel), p' and u' at two stations 0.6 m apart split into the
waves toward the end and back, the scheme's own loss over 0.6 m (measured on the incident wave) taken out twice.

| ka | pressure-release end |R| (5 mm, cold) | end correction / a | Silva's fit |R| | end correction / a |
|---|---|---|---|---|
| 0.1 | 1.000 | -0.002 | 0.995 | 0.612 |
| 0.3 | 1.004 | -0.002 | 0.957 | 0.602 |
| 0.5 | 1.010 | -0.001 | 0.891 | 0.583 |
| 0.75 | 1.024 | -0.001 | 0.786 | 0.552 |
| 1.0 | 1.043 | 0.000 | 0.678 | 0.517 |

(|R| slightly over 1 is the loss correction's upward bias at high ka; at 2 mm cells it is 1.014 at ka 1.) The same at
800 K. With a mean outflow of 40 m/s at 800 K the old end gives |R| 0.98-0.95 (the flow's own convective loss).

### 1.2 The radiating end (`radEnd`, `opt.endRad`)

Silva, Guillemain, Kergomard, Mallaroni and Norris, "Approximation formulae for the acoustic radiation impedance of a
cylindrical pipe", arXiv:0811.3625 (journal version not opened): R = -(1 + n1 s) / (1 + d1 s + d2 s^2), s = i omega a / c,
unflanged n1 0.167, d1 1.393, d2 0.457 (flanged 0.182, 1.825, 0.649), exact |R| and end correction at low ka, under 8 %
error to ka 2. It is applied as the radiation impedance it implies, Z = p' / (rho c u') = (1 + R)/(1 - R) = 1 - H(s),
H = (2 + 2 n1 s) / (2 + (d1 + n1) s + d2 s^2), on the face's outward gas speed: openState is solved against the face
pressure pa + rho c (u - H*u). H(0) = 1, so a steady flow still leaves at pa; H is two complex poles integrated exactly
over each (variable) solver step with u linear over the step, its new value implicit, solved by three Newton steps on u.
Everything nonlinear is still openState's: outflow, inflow from still air, choking, the supersonic exit. rho, c and
tau = a / c are the end cell's (hot gas), as the research brief proposed; Munt's hot-jet theory (validated to 500 C by
Rämmal and Lavrentjev 2008) was not read, so no flow or temperature correction beyond that.

Measured (5 mm cells; `web/tests/endrad_ui.js` checks these):

| ka | cold |R| | Silva | end corr. / a | Silva | 800 K |R| | 800 K, 40 m/s outflow |R| |
|---|---|---|---|---|---|---|
| 0.1 | 0.995 | 0.995 | 0.607 | 0.612 | 0.995 | 1.002 |
| 0.3 | 0.963 | 0.957 | 0.598 | 0.602 | 0.963 | 0.950 |
| 0.5 | 0.905 | 0.891 | 0.580 | 0.583 | 0.905 | 0.880 |
| 0.75 | 0.815 | 0.786 | 0.551 | 0.552 | 0.815 | 0.770 |
| 1.0 | 0.724 | 0.678 | 0.519 | 0.517 | 0.724 | 0.654 |

At 2 mm cells |R| is 0.696 at ka 1 (Silva 0.678): the remaining excess is the loss correction's bias, as for the old
end. At 20 mm cells it holds to ka 0.75 (about 1.6 kHz cold in 2 in), the grid's own limit. Stability and conservation
(endrad_ui.js): a -100 Pa dip comes back at 0.996 (not amplified; the defect D1 of WAVE_VALIDATION_2026-11-11 stays
fixed); steady inflow from 1.15 bar through a cone: steady to 1e-4, mass flow 0.2228 against the isentropic 0.2238 kg/s,
exit stagnation temperature 300.00 K; choked outflow from 3 bar: 0.8687 kg/s against 0.8687; the radiation pressure in
steady flow 1e-11 Pa; +-10 kPa pulses and an 80 m/s, 800 K outflow with a 30 kPa pulse finite. Mass and energy leave by
the end state's own fluxes, as before.

### 1.3 The wall's boundary layer (`wallLossStep`, `opt.wallLoss`)

Kirchhoff's attenuation alpha = sqrt(omega nu / 2) (1 + (gamma - 1)/sqrt(Pr)) / (a c) (Kirchhoff 1868; Pierce,
Acoustics, ch. 10; restated with flow by Tiikoja, Auriemma and Lavrentjev, SAE 2016-01-1816, arXiv:1812.11063, who find
turbulence changes it only at low frequency). In time the Stokes layers' wall shear and heat flux are half-order
derivatives, tau_w = rho sqrt(nu) D^1/2 u and q_w = rho cp sqrt(kappa) D^1/2 T, here on each cell's u and T (a steady
value has none: the existing steady friction and Reynolds-analogy heat keep the mean). D^1/2 is 16 first-order lags from
1 Hz to 200 kHz with positive least-squares weights (every term a loss at every frequency), relative error 0.02 % at
10 Hz - 10 kHz. nu and kappa are air's (Sutherland) at the cell's temperature (burned gas within about 10 %: not
corrected). Measured on a quiet 2 in pipe at 800 K, 10 mm (dB/m, option on minus off; `tools/sound/snd5/wallloss.js`):

| f | 250 Hz | 500 | 1,000 | 2,000 |
|---|---|---|---|---|
| model | 0.232 | 0.323 | 0.453 | 0.686 |
| Kirchhoff | 0.221 | 0.313 | 0.442 | 0.625 |

(below 250 Hz the 2 m station spacing is too short to measure.) Run time of the sound's runs rises about 50 %.

### 1.4 The solver's own loss: limiters (item 4a)

`tools/sound/snd5/limiters.js`: a 100 Pa pulse (10 mm wide) down a quiet 2 in pipe at 800 K, loss between stations 2 m
apart, dB/m (phase-speed error under 0.1 % everywhere up to 2.8 kHz; minmod +2.9 % at 4 kHz on 20 mm):

| f | 500 | 1,000 | 1,414 | 2,000 | 2,828 | 4,000 Hz |
|---|---|---|---|---|---|---|
| 20 mm minmod | 0.14 | 0.58 | 1.16 | 2.33 | 4.97 | 9.85 |
| 20 mm van Leer | 0.07 | 0.30 | 0.62 | 1.28 | 2.80 | 8.91 |
| 20 mm monotonised central | 0.05 | 0.22 | 0.44 | 0.92 | 2.02 | 5.65 |
| 10 mm minmod | 0.06 | 0.24 | 0.47 | 0.94 | 1.87 | 3.88 |
| 10 mm van Leer | 0.03 | 0.11 | 0.22 | 0.45 | 0.92 | 1.94 |
| 10 mm monotonised central | 0.02 | 0.08 | 0.15 | 0.31 | 0.63 | 1.35 |
| Kirchhoff (physical) | 0.31 | 0.44 | | 0.63 | | |

So minmod on the 20 mm grid loses more than the real wall above about 1.2 kHz and less below; with the wall loss
modelled, the least lossy limiter is the right one. Sod's shock tube (400 cells): no overshoot with any of the three
(largest density 1.000000), star pressure 31,032-31,038 Pa (friction on; wavekat_ui's inviscid check is 30,526 exact).
Monotonised central (LeVeque 2002, 6.12; Toro ch. 13-14) is adopted for the sound's runs only (`opt.limiter`).

### 1.5 What it does to the pipes and the played sound

Pipe-mode peaks (`tools/sound/snd5/pipeq.js`: a 2 m, 2 in pipe at 800 K, closed at one end, rung by a pulse; the open
face's flow over 4 s; peak relative to mode 1 and Q = f / -3 dB width; 20 mm):

| | mode 1 (69 Hz) Q | mode 4 (486 Hz) re mode 1, Q | mode 8 (1,040 Hz) re 1, Q | mode 12 (1,598 Hz) re 1 |
|---|---|---|---|---|
| before (ideal end, minmod) | 110 | -18.7 dB, 357 | -34.8 dB, 860 | -45.5 dB |
| radiating end only | 88 | -20.6, 254 | -36.9, 145 | -47.1 |
| radiating end + wall loss + MC (round five) | 28 | -10.1, 65 | -17.1, 73 | -24.1 |

(10 mm, radiating end only: mode 8 Q 571 -> 284; the radiation alone predicts Q 600 at 900 Hz, so the pair halves as
1/Q adds.) The radiation matters only at the upper modes; the wall loss brings every mode's Q down to a real pipe's
(Kirchhoff alone: Q 29 at 69 Hz, 110 at 1 kHz). With the uniform damping the upper modes stand relatively higher in this
impulse test because the solver no longer kills them numerically; in the engine runs (below) the tip's upper content
falls.

At the tip (the run's own tip flow, cycle-averaged, orders up to 24; round five against before, same source):

| case | total | <500 Hz | 0.5-1 kHz | 1-2 kHz | 2-4 kHz | strongest order |
|---|---|---|---|---|---|---|
| RS 660 idle 1,442 | -1.2 | -1.2 | +2.1 | +3.0 | +4.0 | 4 -> 4 |
| RS 660 5,460 no load | -2.0 | -2.1 | -1.6 | -2.3 | -1.3 | 2.5 |
| RS 660 5,500 full throttle | -0.8 | -0.9 | -0.8 | -0.2 | -0.3 | 2.5 |
| Outback idle 735 | +1.4 | +1.5 | -2.8 | -1.8 | (+3.3: -55 dB re the firing order) | 4 |
| Outback 1,980 | -2.0 | -1.9 | -4.4 | -5.1 | +2.0 | 2 |
| V8 (Mustang GT, Quick 180 in, H) idle 650 | -2.5 | -2.4 | -6.0 | -0.5 | -1.2 | 36 -> 32 (390 -> 347 Hz) |
| V8 2,500 full throttle | -2.2 | -1.8 | -5.5 | -8.2 | -8.4 | 9 |
| V8 glasspack (Thrush-size 4 x 23 in) 2,500 full throttle | -2.1 | -1.7 | -4.0 | -5.8 | -8.4 | 9 -> 8 |
| V8 glasspack 4,000 / 5,500 full throttle | -1.3 / -0.1 | -1.1 / +0.1 | -1.9 / -1.0 | -3.7 / +0.5 | -1.8 / +1.5 | 4 |

V8 2,500 full throttle, orders re the strongest (order 9, the primaries' half-wave ring): order 4 -6.9 -> -4.9 dB,
order 8 -8.4 -> -4.4, order 12 -10.8 -> -11.8: order 9 still leads but by 2 dB less. Tip level (total, same source): -0.8
to -2.5 dB except the Outback's idle (+1.4: its firing order sits near a sharp system resonance that the end correction
moves).

Against the recordings (`tools/sound/snd5/vsrec.js`: model orders 0.5-12 re its strongest minus the recording's, where
the recording is above -35 dB, mean offset removed, RMS):

| | RS 660 idle (27.5-31 s) | RS 660 idle (2-9 s) | RS 660 5,460 hold | Outback idle (14-26 s) | Outback idle (24-36 s) | Outback 1,980 |
|---|---|---|---|---|---|---|
| before | 7.5 | 8.4 | 6.9 | 9.8 | 8.3 | 8.8 |
| radiating ends only | 6.9 | 7.7 | 6.7 | 10.2 | 8.6 | 9.2 |
| round five | 6.8 | 7.6 | 6.7 | 10.6 | 8.8 | 9.3 |
| round five, volume source (option) | 8.4 | 9.4 | 12.8 | 12.1 | 10.3 | 7.6 |

### 1.6 The C5 drone (SOUND_VIDEO_CHECK task B)

The video check's C5 LS1 true dual (its `base2` geometry, 50 kPa fixed manifold, 20 mm, order 2 at the microphone, dB in
the model's units; peak by a parabola through the three highest points):

| rpm | 2000 | 2200 | 2400 | 2600 | 2700 | 2800 | 2900 | 3000 | 3100 | 3200 | 3400 | 3600 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before | 94.1 | 97.7 | 97.0 | 97.1 | 99.9 | 103.4 | 100.3 | 97.5 | 90.8 | 98.9 | 106.9 | 110.8 |
| round five (mass source) | 91.7 | 95.9 | 95.8 | 96.7 | 99.4 | 102.7 | 101.7 | 99.9 | 79.3 | 97.4 | 106.2 | 109.9 |
| round five, volume source (option) | 87.0 | 98.2 | 96.6 | 94.1 | 94.0 | 90.5 | 90.9 | 95.3 | 96.9 | 98.0 | 101.8 | 105.1 |

Peak: before 2,803 rpm (93.4 Hz), 103.4 dB; round five 2,827 rpm (94.2 Hz), 102.9 dB: 24 rpm higher and 0.5 dB lower,
a little broader (2,900 rpm +1.4 dB). Each option alone at 2,800 rpm: radiating ends 103.4, wall loss 101.8, monotonised
central 103.8 dB. So the drone's place and height stand; the video's 2,300-2,700 rpm (77-90 Hz) is still 5-15 % below the
model's. With the cited volume source (option) the 2,800 rpm peak is gone (90.5 dB): the source choice matters more to
this drone than the pipe acoustics, another reason it needs the owner's decision and a measurement.

### 1.7 Power and torque

Single cylinder, 2 m pipe, 10 mm (endrad_ui.js check 7): radiating ends VE -2.0 / -2.2 %, IMEP -2.2 / -2.4 % at 3,000 /
6,000 RPM; with all three round-five options VE -1.9 / -2.7 %, IMEP -2.0 / -2.9 %. The 4-Stroke tab's runs do not use them (Rust parity),
so its power and torque do not move; the wave validation tests run unchanged (section 6).

## 2. Why the tip pulse ignores combustion variation (item 2)

`tools/sound/snd5/trace.js` (the RS 660 estimate at its settled 1,442 RPM no-load idle, the sound's idle engine of
wsndSeqRun, 20 mm; cylinder 1's second cycle burning 100 / 70 / 30 / 0 % of its charge; tip energies per firing window):

| burn | pressure at exhaust opening | T there | IMEP | its firing window: energy of d(mdot)/dt | of rho0 d(Q)/dt | swing of mdot | of Q | next firing |
|---|---|---|---|---|---|---|---|---|
| 100 % | 1.261 bar | 1,696 K | 0.79 bar | ref | ref | ref | ref | |
| 70 % | 0.998 | 1,356 | 0.37 | +9.5 % | +1.0 % | +17.9 % | +10.4 % | -4 % |
| 30 % | 0.626 | 863 | -0.22 | +90 % | +66 % | +48 % | +34 % | -18 % |
| misfire | 0.313 | 436 | -0.71 | +141 % | +91 % | +77 % | +49 % | -43 % |

(Round five's pipe acoustics change these by under 1 %.) Where it goes:
- **Blowdown is 2.4 % of the exhaust flow at this idle**: 0.020 g leaves before bottom dead centre, 0.829 g after
  (the piston's displacement). The displacement is set by the crank, so the 97.6 % is the same in every cycle: that is
  why the played cycle spread (5-6 %) is so much smaller than the IMEP's (23-32 %). This is physics at a 1.26 bar
  opening pressure, not a defect.
- **Weak firings louder**: a burn weak enough to leave the cylinder below the exhaust (0.31-0.63 bar) draws gas back
  in at opening, a suction pulse whose |d/dt| is larger than the normal 0.26 bar blowdown. Physical, given the model's
  pressures. For weak firings to come out quieter, a normal idle cycle would have to open well above 1.5 bar (round
  four). The owner's firing cylinder-pressure measurement at idle would decide it.
- **Part of it was the source**: the tip's end cell alternates between hot outflow and cold air drawn back in (its
  density swings 17 % RMS at idle, 25-49 % at speed), and the page's source, the face's mass flow, carries that swing.
  The cited law (Jones and Brown 1981, NASA TM-84061 eq. 26, opened: "p, c = atmospheric conditions") radiates
  rho0 A du/dt. With it the 70 % burn's excess falls from +9.5 % to +1 % and the misfire's from +141 % to +91 %. It is
  implemented (`SND_L.src`, Sound tab "Sound source at the tip", `sndSrcOf`: rho0 u A with A = sum(mdot)/sum(rho u)),
  but not the default: against the recordings it is worse (table 1.5), and at full throttle it raises the level 7-9 dB
  (the tip gas at 0.4 kg/m3 against 1.18). A first version, mdot / rho_cell, added 3-8 dB above 500 Hz from slugs passing
  the end cell and was replaced.
- **Pipe ringing** does not swamp it: round five's damping changes the firing-window energies by under 1 %.
- **The recording's half-cycle throb** (6.2-6.7 Hz on the RS 660, round four A.8) is at half the cycle rate, a
  two-cycle pattern (its firings correlate -0.49 one cycle on, +0.62 two on). A fixed per-cylinder difference repeats
  every cycle (12 Hz, order 0.5) and cannot produce it at any size. The coordinator's research brief
  (docs/RESEARCH_ENGINE_NOISE_2026-11-23.md section 6) also finds production cylinder spreads of 0.1-1.7 % (lines 36-43
  dB down on a V8). So **no per-cylinder offset option was added**. Both stock presets already carry their real unequal
  primaries (RS 660 575 / 625 mm; Outback 430 / 600 mm), which make the model's order 0.5: -35 dB re the strongest on the
  RS 660 idle (recording -44 to -58 dB) and -50 dB on the Outback (recording -47 to -49 dB). The two-cycle pattern is the
  residual-gas coupling the solver already has (cycDraw from each cycle's own trapped burned gas); its played lag-2
  correlation was +0.35 against +0.59 recorded (SOUND_IDLE_PHYSICS 5). Played idle (the sequence run, 20 cycles, layer off, heard
where the recording's microphone was; analyze.py): RS 660 cycle / firing spread 3.99 / 6.40 % before, 3.99 / 6.43 % with
round five, 4.51 / 7.58 % with the volume source; half-cycle envelope depth 1.04 / 1.04 / 1.16 % (recording 10-11 %, its
cycle-locked part 2.5-4.6 %); skewness of cycle energy -0.62 / -0.67 / -0.62 (recording -0.95 / -0.43). Outback 5.11 /
8.89 % before, 5.23 / 9.04 % after, half-cycle depth 3.88 / 3.92 %. Round five does not change the idle's statistics.

**From the coordinator's follow-up (research brief, pass 2), folded in as notes and next steps:**
- Idle manifold pressure decides whether the cylinder is above or below the pipe at exhaust opening (normal warm idle
  18-22 inHg vacuum, 27-40 kPa absolute; 0.67-1.8 bar at opening). In the sound's idle run the manifold pressure is an
  outcome, not an input: the throttle (idle-air) is trimmed until the net work meets the friction law (SOUND_IDLE_PHYSICS
  4), with the cited 13 deg spark and burn angles. This round's settled idles: RS 660 38.1 kPa (pEVO 1.26 bar), V8 stock
  cam 28.5 kPa, Outback 19.3 kPa (below the cited range: too little friction or too efficient a burn in its model). The
  "0.77 bar" figure was the V8 before the idle-intake round (22 kPa). Next (not done): an "idle vacuum (inHg / kPa)"
  input the owner reads off a gauge; with it the trim would hold that manifold pressure and the friction law would
  become the output to compare (a change to wsndSeqRun's loops).
- Throttle-body sync: a bike's service limit between bodies at idle is 1.33 kPa (3-4 % of a 30-45 kPa idle), which near
  the exhaust-pressure line moves the blowdown's driving pressure 10-31 %. That is a legitimate per-cylinder offset for
  ITB engines (the RS 660 idles on two ITBs in the model: intake.idleMan's per-cylinder volumes, each with its own CdA).
  It repeats every cycle, so it makes the order-0.5 line, not the recording's two-cycle (6.5 Hz) throb. Next: a
  "throttle-body balance (kPa)" input, default 0, range 0-1.33 kPa, applied as one body's CdA offset.
- The lift curve (`liftAt`) is a symmetric sin^2; a gentler opening ramp would lower the pulse's high-frequency content
  (note only).

## 3. Flow noise (item 3)

Found and checked: the played audio already contains (a) the tip's jet noise, Lighthill's W = K rho U^8 D^2 / c^5,
K = 6e-5, a hot-jet density exponent, spectrum peaking at fD/U = 0.2, its envelope following the outflow U(t)^4 through
each cycle (`jetPower`, `jetNoise`, `sndSynth`'s `jx`), on by default; (b) the muffler openings' flow noise (U^5 dipole
law, `sndFlowPrep`, "Flow noise" select, on). Nothing new was added. The coordinator's follow-up (research pass 2) adds two
leads, written up as next: Gordon's pressure-drop law W = 2.5e-4 dP^3 D^2 / (rho^2 c^3) (English 2010 eq. 4.21, originals
Gordon JASA 1968-69 not opened), which has a constant and would give the muffler elements' flow noise peaked on the
pulse (W ~ dP^3); and that low-Mach tailpipe data follow U^6, not the jet law's U^8 (no constant found), so the tip's
jet term likely underestimates idle and low-RPM flow noise relative to high RPM. Before this, no source with constants for a pipe-exit or valve
flow-noise law was opened (the research brief lists Davies and Holland's n 4.3-5.3 for chambers with no
spectrum, and Mak et al.'s spoiler law, neither for a plain exit), and the existing laws already modulate with the flow.

The recordings' floor between the orders above 1 kHz (`tools/sound/snd5/floor.py`: Welch 0.5 s, the median order peak
and the median minimum in the middle half of each gap):

| | 1-2 kHz order - floor | floor re total | 2-4 kHz | floor | 4-8 kHz | floor |
|---|---|---|---|---|---|---|
| RS 660 idle (27.5-31 s) | 2.8 dB | -43.1 | 2.2 | -47.6 | 2.4 | -55.7 |
| RS 660 idle (0.5-11.5 s) | 1.5 | -42.2 | 1.3 | -47.3 | 1.4 | -55.3 |
| RS 660 5,460 hold | 6.1 | -45.4 | 5.9 | -47.5 | 5.2 | -53.3 |
| Outback idle (14.2-26.3 s) | 0.8 | -59.8 | 0.8 | -64.3 | 0.9 | -70.2 |
| Outback 1,980 hold | 2.3 | -62.2 | 2.9 | -66.8 | 2.4 | -70.4 |
| model RS 660 idle, layer off, before / after | 2.5 / 2.3 | -58.5 / -58.4 | (nothing played above the 2.3 kHz limit but the jet: floor -128) | | | |
| model RS 660 5,460, layer off | 9.6 / 10.1 | -56.6 / -56.5 | 2.5 / 6.1 | -101.8 / -103.7 | | |
| model Outback idle | 1.5 / 1.5 | -59.3 / -59.7 | | -130 | | |
| model Outback 1,980 | 4.5 / 5.3 | -56.4 / -55.7 | 2.6 / 2.4 | -113 / -111 | | |

The model's own floor between orders (jet noise and the muffler-opening flow noise, no layer) sits 14-16 dB under the
recordings' at 1-2 kHz relative to the total (RS 660 idle -58.5 against -42 to -43 dB) and is absent above the grid's
limit (the 2-8 kHz rows are the jet alone, 50-80 dB under). Round five does not change it. Above 1 kHz both recordings are broadband: the orders stand only 1-6 dB over the floor. Round four already found that
floor's rise with speed is rpm^1.1 at 2-8 kHz, not a jet's rpm^8, so it is mostly engine and room; the learned engine
layer is what supplies it, and the exhaust's flow laws are not tuned to fill it.

## 4. Rasp: shock-formation distance (item 4b)

x_s = 2 gamma p0 c0 / ((gamma + 1) dp/dt) (Rienstra and Hirschberg 2006, 4.2.4, eqs. 4.25-4.26), with each exhaust
pipe's own steepest rise at its first cell over the recorded cycles (`runSpeed`'s `rec.steep`, read only), its mean
pressure and sound speed; judged on straight pipes of one bore at least 0.3 m long (`sndRasp`, `sndRaspHtml`, shown as
"Rasp (wave steepening): likely / unlikely" under "Playing"). RS 660, 5,500 RPM full throttle: primaries' first part
x_s 0.07-0.09 m (the blowdown front at the port is already near a shock), the 350-400 mm second parts 0.43-0.51 m (just
longer than the pipe), the outlet 2.2 m. Judged on the round-five runs (primaries' valve-fed first pipes excluded: the front is made there, it does not travel):
RS 660: nearest the 400 mm x 48 mm second primary at 5,500 RPM full throttle, x_s 0.57 m (1.4 times its length):
unlikely. Outback: its 2.4 m line at 1,980 RPM no load, x_s 3.5 m: unlikely. Mustang GT chambered at 2,500 full
throttle: the 2 m x 60 mm line, x_s 5.8 m: unlikely. **The glasspack system (3.25 m x 60 mm straight-through line):
likely at 4,000 RPM full throttle (x_s 2.5 m) and 5,500 (1.2 m)**, the published rasp situation (a long straight-through
system under throttle). Nothing is synthesised; Jones and Brown's 1.3 m pipe (a weak
shock by 1.12 m) is in validation/jones-brown-1981 as the reference case, but the solver is four-stroke only and cannot
run it.

## 5. Pipe heat transfer (item 5): not done, written up

The wall-loss result changes the question. The large effect the simulator developer reported for "friction and wall
heat" is most likely the acoustic boundary layer now added (Q 110 -> 28 at 69 Hz). The steady heat transfer's effect on
the sound is through the gas temperature (sound speed, so pitch): sqrt(T), 1 % in frequency per 2 % in T. Next: run the
idle with the pipe Reynolds-analogy heat multiplied by 1, 2, 5 (Spyrounakos and Mavropoulos 2025: measured 20-30 times
the classic correlations near the valve; Wendland's 1.6-3.0 by section) and report the tip temperature, the strongest
resonance's frequency and the played spectrum; then a "measured gas temperature at two points" input that fits the
multiplier from two thermocouple readings (research Part 2, item 1). Not started.

## 6. Tests

One at a time from web/, on the round-five code, on the shared 2-core machine (times about 2-3 times
tools/test_timings.json's): endrad_ui 45 PASS (54 s; new: |R| and end correction against Silva at ka 0.1-1, cold and
800 K; the old end at 1 and 0; a -100 Pa dip; steady inflow; choking; strong pulses; rustSpec refusals; one engine's VE
and IMEP with the options; the wall loss against Kirchhoff; the D^1/2 fit; the limiters' loss and Sod); wavekat_ui 21
(11 s); wavegas_ui 136 (126 s); wave_wasm 50 (627 s; a first run was killed from outside at 803 s with 30 PASS and no
FAIL, rerun); specparity_ui 44 (631 s; its refusal check now includes the three options, the allow-list three entries);
wsnd_ui 26 (187 s); wsndreal_ui 51 (1,322 s); irregular_ui 23 PASS 1 FAIL (854 s), the failure check 1 (the solver
against the base commit a023a74 to the last bit) because the recording now carries the read-only `rec.steep`; the
check now leaves that field out and passes (re-run on its own in Node: bit-identical history and recording; the full
test was not re-run); ls3sig_ui 16 (270 s; its contrast bounds hold under the round-five default); restemp_ui 12
(118 s); rec_ui 17 (56 s); jobs_ui 59 (43 s).

Changed expectations: irregular_ui check 1 compares the recording without `rec.steep` (before: the whole `rec`;
why: a new read-only field, no arithmetic change). specparity_ui's refusal list gained endRad, wallLoss, limiter. No
numeric expectation was changed.

## 7. Listening files

Not in the repository: /tmp/claude-0/-home-claude/edc59f9c-4fbd-54e8-940b-111545c463b9/scratchpad/snd5_ab/ (levels.txt
there; made by tools/sound/snd5/render5.js with one gain per pair). Pairs, before = "ideal" pipe acoustics, after = round
five, both with the mass-flow source; 6 ft behind on asphalt; RS 660 and Outback with their learned engine layers:

| pair | after - before |
|---|---|
| rs660_idle (sequence run, 10 s) | 0.0 dB |
| rs660_blip (idle, rev and back) | -0.9 |
| outback_idle (sequence run) | 0.0 |
| v8_idle (Mustang GT, averaged idle) | -2.4 |
| v8_2500_wot | -1.5 |
| v8_glasspack_wot_2500 / _4000 | -1.0 / -1.0 |
| rs660_idle_volume_source (round five, mass against volume source) | -1.5 |

## 8. Files

- web/index.html: `ENDRAD`, `endRadOf`, `radEnd` and `openEnd`'s new argument; `vanLeer`, `mcLim`, `LIMITERS` and
  `stepPipe`'s slope (`P.slope`); `WL`, `WL_FIT`, `wallLossStep` and `stepPipe`'s wall terms; `makeEngine`'s `endRad`,
  `limiter`, `wallLoss`; `runSpeed` passes them to every open end and pipe, and records `rec.steep`; `jsOnly` lists
  opt.endRad, opt.limiter, opt.wallLoss; `wsndSpec` adds the three when `SND_Q.end` is 'rad' (default); Sound tab
  "Pipe acoustics" (`wsnd-end`, project key sndSeq.end) and "Sound source at the tip" (`wsnd-src`, `SND_L.src`);
  `sndSrcOf`, `SND_RHO0` in `wsndAvg`, `wsndEntry` and the sequence's grid; `sndRasp`, `sndRaspHtml` in
  `wsndPlayingHtml`; ENG_SETS cal.src shifted (RS 660 25.23 -> 23.96, Outback 21.29 -> 22.71: `tools/sound/snd5/calset.js`,
  the change of the calibration model's tonal power under the round-five pipes, so each learned layer keeps its balance).
- web/tests/endrad_ui.js (new), specparity_lib.js and specparity_ui.js (allow-list and refusal for the three options).
- tools/sound/snd5/: refl.js, pipeq.js, limiters.js, wallloss.js, orders.js, vsrec.js, trace.js, floor.py, calset.js,
  render5.js; tools/sound/round4/runcache.js (--end ideal|rad|r5, --lim, --wl; cases mustang5, v8gp);
  tools/sound/idle/seq.js (SEQ_OPT).
- validation/jones-brown-1981/ (README and case.json: numbers and citation only).
