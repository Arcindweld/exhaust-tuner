# Recording a reference car: one-page protocol (2026-11-23)

Sources and the reasons for each step are in docs/RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md, "Follow-up 2026-11-23 pass 2"
(data in `validation/loudness/recording_chain.csv` and `recording_distance.csv`). Parked car, neutral, engine warm.

**1. Kit (best to worst).** (a) USB or headset-jack measurement mic plus a 94/114 dB calibrator (calibrated external mics
read within about ±0.5 dB of a lab meter). (b) An iPhone with an app that uses measurement mode and saves WAV (one tested
iPhone was within about 1 dB up to 100 dBA and flat to 63 Hz). (c) An Android phone only if the app uses the
"unprocessed" source; even then Android allows ±20 dB below 100 Hz, and two current Android phones read 15–17 dB low at
100 dBA. Treat Android levels and anything under 100 Hz as unreliable unless checked against a meter. Foam windscreen on.
Same phone, app and settings for every take.

**2. Settings.** WAV (not AAC/MP3), 48 kHz, 24-bit if offered (16-bit is fine), mono, automatic gain off, noise and wind
filters off, fixed input gain. Peaks must stay below −6 dBFS on the app's meter.

**3. Calibrate.** With a calibrator: 94 dB (1 Pa) at the start and at the end; more than 0.5 dB drift = redo. Without
one: a borrowed Class 1/2 meter beside the phone, 30 s pink noise from a speaker, note meter minus phone. Write the
offset down.

**4. Site.** Hard flat ground, nothing reflective within 10 ft (3 m) of the car or mic, wind under 11 mph (5 m/s),
background at least 10 dB under the car (record 30 s of background first). Note air temperature and tip height.

**5. How close is safe for the mic.** Phone-class microphones overload somewhere between about 110 and 130 dB (maker
figures); a tested iPhone + external mic flagged overload at 120–123 dB; Android's unprocessed path clips a pure tone at
127 dB. Exhaust peaks sit above the meter reading (assume 10 dB; an assumption the check below catches). Built-in phones
were only shown to read correctly up to 100 dBA (iPhone) and 80 dBA (two Androids). The level falls about 6 dB each time
the distance doubles, so keep at least:
| Meter level at 20 in (0.5 m) | iPhone built-in (keep ≤ 100 dB) | Android built-in (keep ≤ 85 dB) | External mic (keep ≤ 110 dB) |
|---|---|---|---|
| 100 dB | 20 in (0.5 m) | 9 ft (2.8 m) | 20 in (0.5 m) |
| 105 dB | 3 ft (0.9 m) | 16 ft (5.0 m) | 20 in (0.5 m) |
| 110 dB | 5 ft (1.6 m) | 29 ft (8.9 m) | 20 in (0.5 m) |
| 115 dB | 9 ft (2.8 m) | 52 ft (16 m) | 3 ft (0.9 m) |
| 120 dB | 16 ft (5.0 m) | not practical | 5 ft (1.6 m) |
| 125 dB | 29 ft (8.9 m) | not practical | 9 ft (2.8 m) |
A bass-heavy V8 reads higher unweighted than in dBA, so treat these as minimums. Check every position: record one hold
at the spot and at twice the distance. A clean take drops about 6 dB (±2). If it drops much less, the near take was
clipping or compressing; use the far one. A mic lying on the ground reads up to 6 dB higher.

**6. Positions (one take each).**
- **Tip, legal point:** 20 in (0.5 m) from the outlet edge, 45° off the pipe axis, outlet height (not under 8 in / 0.2 m),
  outboard side. Chalk-mark it.
- **Tip, tool's comparison point:** on the ground 3 ft (0.9 m) behind and 1.5 ft (0.45 m) to the side of the tip.
- **Engine bay:** 3 ft 3 in (1 m) beside the open hood, at fender height, away from the fan and belts.
- **Intake:** 20 in (0.5 m) from the filter or inlet mouth, out of the airflow (hood open).
- **Cabin:** on the driver's head rest at ear height, mic up, doors and windows shut, fan off.
- **X-pipe or H-pipe question:** two recorders, one at each tip's legal point, started together; clap once in front of
  the car between them at the start for sync. Same model and settings on both, cross-checked side by side on pink noise
  first.

**7. Runs at each position (in this order).**
1. Idle 20 s.
2. Steady holds 5 s each: 1,500, 2,000, 2,500, 3,000 RPM and the stationary target (3,750 for most V8s; ¾ of maximum
   RPM for California's old station test, 3,000 RPM on pre-1972 cars at muffler stations).
3. Slow sweep: idle to the target over 10–15 s (about 200–300 RPM a second), hold 2 s.
4. Overrun: from that hold, snap the throttle shut and let it fall to idle (this is what the 95 dBA test also catches).
5. Blip: two quick stabs to about 3,000 RPM and release.
Do the sweep and overrun three times; the three should agree within 2 dB.

**8. RPM.** Best: an OBD-II app logging RPM at 10 times a second or more, started with the recording (clap in view of
the phone running the logger to sync). Cars without OBD: film the tachometer at 30–60 frames a second with the audio, or
let the tool read RPM from the firing note (cylinders × RPM ÷ 120 Hz; published audio trackers are within about 2 % on
steady speeds, worse on fast revs and near idle). Note that a dash tachometer can be 5 % off and lag on fast revs.

**9. Write down and send.** Car, engine, cylinders, exhaust as fitted, tip height and pipe size, each position with
distance in inches and metres, temperature, wind, offset from step 3, app, phone and settings. Send the WAV files and
the RPM log together.

Safety: hearing protection near the tip above about 100 dB; nobody in front of the car; never handle the phone while
driving, a passenger records the cabin if it is done on the road.
