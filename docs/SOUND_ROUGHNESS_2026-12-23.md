# Why the sound was not there: the roughness (2026-12-23)

Question from the owner: why does ours still not sound like a car when other simulators do? Measured on the owner's recordings
(`validation/outback-2004`, fixed gain) against Listen (`sound/pulse_sound.js`), same script on both.

## What was missing

Each cell: correlation of a cycle with the next (1 = a copy) / level against the whole, dB.

| | 60-250 | 250-500 | 500-1k | 1-2k | 2-4k | 4-8k Hz |
|---|---|---|---|---|---|---|
| real, idle 730 | 0.92/-0.7 | 0.32/-23.7 | 0.21/-26.5 | 0.11/-29.4 | 0.07/-30.1 | 0.04/-32.0 |
| ours before, 735 | 0.87/-3.7 | 0.57/-24.6 | 0.63/-30.5 | 0.50/-42.5 | 0.49/-55.5 | 0.22/-77.9 |

1. **No roughness.** Above 1 kHz a real idle is almost all non-repeating sound, 13-46 dB louder than ours. It is not only background: it
   pulses with the firings (1-2 kHz: 3 dB over the cycle at idle, 9 dB at 3,550 rpm; steady noise reads about 1), while ours swung
   25-39 dB, i.e. silent between pulses. AngeTheGreat's engine-sim (MIT) multiplies its exhaust flow by noise and plays it through a
   recorded impulse response; ECU Lab adds 15 % turbulence. Ours had that switched off, and rounds 17-19 looked for it in published jet
   laws, whose steep speed dependence leaves nothing at idle.
2. **Too much cycle variation above idle.** 17 % at any light load; the car repeats 0.93-1.00 (60-500 Hz) from 1,980 rpm up.
3. **The packed muffler absorbed too little** below its 1,330 Hz corner: 500-1,000 Hz 11-15 dB high at 2,955-3,550 rpm.
4. **A held speed was perfectly constant**; the car drifts 1.1-1.4 %.

## The law

The non-repeating part at the five no-load speeds (735, 1,978, 2,585, 2,955, 3,550 rpm; 1-8 kHz mean) rises 0 / 8.7 / 7.9 / 7.9 / 10.6 dB.
The model's own tip gas speed (RMS, mean flow included) to the power 1.5 gives 0 / 8.1 / 8.4 / 9.1 / 9.4 dB. So: pressure = `ROUGH` x
sqrt(tip area) x speed^1.5 / distance, one constant for all speeds, dying away over 2 pipe diameters of travel (`ROUGH_DECAY`), tilt
-1.3 dB an octave (`ROUGH_TILT_DB`). It is a fit to one car, not a published law.

## After (non-repeating part, dB of the whole; real / ours, ROUGH 0.027; shipped 0.032, 1.5 dB higher)

| rpm | 1-2k | 2-4k | 4-8k |
|---|---|---|---|
| 735 | -31.5 / -35.7 | -34.3 / -36.9 | -36.5 / -38.3 |
| 1,980 | -35.6 / -36.9 | -37.4 / -38.1 | -37.8 / -39.4 |
| 2,585 | -34.0 / -37.0 | -36.2 / -38.5 | -37.7 / -39.7 |
| 2,955 | -34.2 / -36.0 | -36.9 / -37.4 | -37.9 / -38.7 |
| 3,550 | -33.5 / -31.8 | -34.8 / -33.2 | -36.8 / -34.6 |

## Second pass, after the owner listened ("significantly better but still needs some work")

Every fault below was found by comparing third-octaves with the recording or by a failing test; numbers are Listen on the Outback.

5. **The pipe was driven by the gas's mass, not its volume.** Gas leaving the cylinder hotter than the pipe's takes up more room, so a
   wide-open blowdown came out too quiet and the cold air of a fuel cut too loud. The flow into the pipe is now scaled by T_cylinder / T_pipe
   on the way out. With no constant changed, the 2-8 kHz part went to -32.0 / -32.0 / -31.7 dB of the whole at 735 / 1,980 / 3,550 rpm
   (recording -32.2 / -32.1 / -30.0).
6. **Steepening pulses were re-added, not reshaped.** Samples that bunched up in one slot were summed (up to five times too tall) and
   stretched parts left holes: false harshness, about 30 dB at 2-8 kHz on a V8 fuel cut at 4,500 rpm. Now interpolated.
7. **The port could go below vacuum**: NaN, then silence for the rest of the render (V8 bank from about 4,500 rpm, wide open and fuel cut).
   Floored at 5 kPa; test 10.
8. **The packed body rang the tailpipe** at 400-500 Hz at every speed (9-21 dB over). It is now a perforated core (reflects like twice the
   pipe's area) with a 200 Hz corner. 100 Hz fitted the no-load recording better but choked a V8 by 20 dB at full throttle: not used.
9. The roughness tops out at 8.5 kHz instead of 12 (about 10 dB over at 12.5 kHz).

Tried and dropped: letting part of each pulse's edge straight through the packed body. It did not make the top end repeat as the recording's does.

Off the throttle at about 2,925 rpm the car is 1.5 dB louder at 40-250 Hz than held there; Listen is 6.6 dB louder (10.7 before 5).

## Third pass

10. **Half the engine was missing.** Listen played only the pipe entered. With a pipe per bank (the page's default car, a V8 on true duals)
    that is one lopey bank of four. The other bank now plays as this pipe's mirror image, in stereo (`q.other`, "The other cylinders'
    pipe"). Half orders against order 4, 5.7 L cross-plane V8 at 3,000 rpm: +2 dB with one bank, -29 dB with both.
11. **Wall loss is Kirchhoff's**, from each pipe's bore and gas, not ECU Lab's fixed corner: 1.6 dB at 4 kHz over 2.5 m instead of 9.5.
12. **Every pipe steepens the outgoing wave**, not only the first: 250-500 Hz came down to -22.2 / -26.5 / -20.6 / -22.5 / -20.1 dB of the
    whole at the five speeds (recording -23.2 / -23.8 / -23.6 / -23.0 / -22.0), and a V8 at 4,500 rpm gained 4-8 dB from 500 Hz to 8 kHz.

The recording's top end repeats from cycle to cycle at the holds (0.4-0.6 above 1 kHz); ours does not (0.05-0.13), and neither 11 nor 12
changed that. Injectors and valvetrain may be the cause; not shown. The fuel cut's level is the cylinder drawing gas back and pushing it out
again, about 13 kPa either way in the port; left as computed.

## Fourth pass: the main player, a test run, and flow losses

13. **The open end and every change of bore now take energy from the wave.** The pipes were damped only by the mean flow, which almost
    vanishes on a lift, so a V8 rang at 5,600 rpm 11 dB louder on the fuel cut than wide open. The end's reflection falls to
    (1 - M)/(1 + M) with the gas speed of the instant; a change of bore or a merge loses Borda-Carnot's (1 - sigma)^2 of the jet's dynamic
    pressure, about half of (1 - sigma) going into the smaller pipe (`END_FLOW_LOSS`, `STEP_FLOW_LOSS`, both 1: the textbook values).
    The default build's peak fell from 158 to 141 dB at 3 ft. On the Outback, 250-500 Hz is now -24.4 / -21.7 / -23.5 / -21.7 dB of the
    whole at the four holds (recording -23.8 / -23.6 / -23.0 / -22.0) and every band from 500 Hz to 8 kHz is within 3.5 dB (the worst, 1-2 kHz at 3,550 rpm).
14. **Fuel cut**: 65 kPa in the cylinder instead of 25, fitted to the Outback coming off the gas. A fit, not a manifold reading.
15. **Test run** (`plan.mode 'drive'`, `drivePlan`): idle, two blips, a pull in gear, a lift, idle. The throttle moves the cylinder
    pressure firing by firing. Its rates (5 s pull, revving at 2.6 x redline a second) are typical, not a car's.
16. **Listen is the Sound tab's main player**, on top, and plays the built exhaust: `listenBuild` turns the detailed model's own spec into
    this player's pipes (per-cylinder primaries, cones in steps, chambers, packed cans, Y-merges). Not carried: side
    branches, more than two collectors, expansion chambers; it says so on the card. The two banks render in two workers.
    The gas temperature along the built pipe falls 90 C a metre (assumed).

17. **X- and H-pipes** (`sys.xo`): both banks in one network, joined by the H's cross tube, or for an X by a shared opening of the pipe's
    bore 1.5 bores long. That length is assumed: a single ideal junction cancelled the banks' uneven orders by 28-31 dB against order 4 at
    one tip, more than a real X, which passes part of the gas straight on. As modelled, 2,000 / 3,000 / 4,500 rpm: duals -5 / +3 / -9 dB,
    a 10 in H -11 / -8 / -13, an X -18 / -15 / -27.

## Not settled

- The fuel cut is matched at one speed of one car (item 14).

- 400 Hz is still 5-14 dB high in single third-octaves on the holds (13).
- Part of the recorded roughness is engine and surroundings, not exhaust; one microphone cannot separate them.
- **Under load nothing has been checked**: the law is carried on. A full-throttle recording of any car whose exhaust is measured would do it.
- The RS 660's roughness hardly pulses (2 dB) and hardly rises with speed: mostly the engine. Its recording was not used for the fit.
- **"Hear the model"** has the roughness now (`sndRough`, Listen's constants; off where a recording's own noise plays), but its tones need
  work first. On the Outback's spec, with the muffler as an empty can (no packing), it is 7-23 dB over the recording at 500 Hz-2 kHz on
  the holds, and its tip flow swings by +/-0.13 kg/s at 1,980 rpm around a mean of 0.0055. At idle (735 rpm) 2-4 kHz went from -60.8 to
  -38.4 dB of the whole and 4-8 kHz from -87.2 to -40.1 (recording -34.0, -36.3).
