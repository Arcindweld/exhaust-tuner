# Measuring a car or bike for the tool: one-page protocol (2026-11-23)

The cheap measurements (no recording) that most improve the predictions, best value first. Sources, error sizes and
arithmetic: docs/RESEARCH_MEASUREMENTS_2026-11-23.md; tables in `validation/measurements/`. Recording steps stay in
docs/RECORDING_PROTOCOL_2026-11-23.md. Engine fully warm (fan has cycled) unless a step says otherwise. Write every
number with its unit, RPM, air temperature and the date.

**Safety for all of it.** Exhaust parts reach 500–1,000 °F (260–540 °C) at idle; wear gloves and keep wiring off
them. Fans and belts start on their own: hair, sleeves and leads clear. Wheels chocked, parking brake on, neutral or
park; on a bike, on a stand. Never run the engine in a closed shop. Hearing protection near the tip.

**1. Idle manifold vacuum (5 min, a vacuum gauge, cheap).** Decides whether each idle exhaust pulse is a *blowdown*
(cylinder above the pipe when the valve opens) or a *backflow* (below it), and so the idle's whole character.
1. Tee into a large central manifold port (brake booster or PCV line), never one runner or a ported (above-plate)
   carb port. ITB or bike: each runner's sync port; read all of them.
2. Short hose, gauge level. Warm idle, accessories off, 30 s settle.
3. Write down the needle's average **and** how it moves: steady, regular flicks, slow float, fast shake.
4. Snap test: hold 2,500 RPM 15 s, release; the needle should jump up at least 2 inHg, then settle.
- Write: vacuum in inHg (or kPa), the altitude, and per-runner readings on ITBs. Convert with
  `vacuum_conversion.csv`: absolute = (29.92 − 1 per 1,000 ft − reading) × 3.386 kPa.
- Normal: 18–22 inHg at sea level (some healthy engines 15–17; 1 inHg less per 1,000 ft / 305 m). 18–21 inHg is the
  borderline band where the idle pulse could go either way, so this one reading moves the model most. Regular flicks of
  2–4 inHg point to a leaking valve; a steady low reading to late timing, a leak or a big cam. ITB runners: within
  1.33 kPa (10 mmHg) of each other is in spec for one maker.
- Modern car: log PID 0x0B (manifold absolute pressure, kPa) and 0x33 (barometer) with an OBD app instead.
- In the tool: no input yet (the solver finds its own idle pressure). Note it on the job for now.

**2. Exhaust gas temperature at two or three points (an hour, K-type probes and a reader, cheap to mid).** Sets the
pipe heat-transfer factor, which published studies put anywhere from 1.6 to 30 times the textbook value, and with it
the pitch of every pipe resonance.
1. Probes: 1/8 in (3 mm) or smaller sheathed K-type, exposed or ungrounded tip, on a 1/8-27 NPT compression fitting.
   Places: 1–2 in (25–50 mm) after the head on one primary (or just after the collector), mid-pipe before the
   muffler, and 6 in (150 mm) inside the tip. Tip at the pipe centre.
2. Mount: a weld bung where you will keep it; otherwise a clamp-on saddle over a 5/16 in (8 mm) drilled hole,
   finger-tight plus a quarter turn, not crushed (the pipe grows hot).
3. Beside each probe, a clamped surface thermocouple on the outside of the pipe, wrapped with a scrap of exhaust wrap.
4. Hold idle until no reading moves more than 5 °F (3 °C) in a minute (allow 5–10 minutes), write all; then hold
   2,500 RPM the same way.
5. Correct the gas readings up (the probe radiates to the cooler wall). With the wall 180 °F (100 °C) below the gas,
   a 1/16–1/8 in (1.6–3.2 mm) probe reads low by about 49–61 °F (27–34 °C) at idle and 31–41 °F (17–23 °C) at
   2,500 RPM no load with gas near 840 °F (450 °C); roughly half that if the wall is only 90 °F (50 °C) cooler, and
   more in hotter gas (`thermocouple_radiation_error.csv`). The skin reading in step 3 bounds the wall temperature.
- Write: each station's distance from the valve along the pipe, gas and skin temperature, RPM.
- Normal: one minivan read 802 °F (428 °C) in the manifold after 11 min idle; welded-on runner skins at high idle
  read 514–970 °F (268–521 °C) on three cars. Gas falls along the pipe; a reading that rises toward the tip is a probe fault.
- An infrared thermometer is useless on bare or polished stainless (emissivity 0.14 reads a 750 °F part at about
  290 °F). Only on flat black high-temperature paint (0.9–0.95) or heavily oxidised steel (about 0.85–0.88).
- In the tool: the mean into "Average gas temp" and the tip reading into "Gas temp at the tip" (Shell tab); a fitted
  pipe heat-transfer factor needs a new input.

**3. Cabin drone transfer (10 min, a speaker that plays 30–200 Hz, the phone).** No generic body transfer exists, so
without this the tool can only flag drone risk, not give a cabin dB. Steps: RESEARCH_LOUDNESS_AND_DRONE § 4.6 (speaker
at the tip, pink noise 30 s on and 30 s off at the 20 in / 0.5 m point, then the same at the head rest, three
times). Write: the three pairs of WAV files and the air temperature. Normal: peaks within ±15 % of the box-mode
frequencies. In the tool: no input yet.

**4. Cam timing as installed (2 hours, degree wheel, dial indicator, piston stop, mid).** Exhaust opening point and
rate shape the pulse.
1. True TDC: piston stop, turn both ways, split the two readings, set the pointer.
2. Indicator on the retainer in line with the valve, lash set (solid checking lifter on hydraulics), zeroed on the base circle.
3. Read the crank angle at the card's checking lift, opening and closing, both lobes: 0.050 in lifter lift on pushrod
   engines, 1 mm valve lift on most overhead-cam engines. Also read lift every 10° from opening to closing.
4. Duration = opening + 180 + closing. Never mix seat ("advertised") and 0.050 in figures.
- Normal: within ±1° of the card. In the tool: cam card section with "Cam events measured at" set to the same lift.
  The lift-every-10° table has no input yet.

**5. RPM log and a blip (15 min, OBD app or the phone, cheap).** Gives idle hunting and how fast the engine revs, which
sets its rotating inertia. Log engine speed only (one PID: 11–24 times a second on a Bluetooth adapter; more PIDs
slow it). Idle 60 s; then three quick blips from idle to about 3,000 RPM. No OBD: film the tach at 60 frames a second,
or let the tool read RPM from the firing note. Write: the steepest rise in RPM per second (over 0.2 s). Normal: no
measured car figure was found; one small engine without a flywheel reached about 3,800 RPM a second and one forum
four 4,600, while the default V8 model revs at about 7,500 (unproven, which is why this is worth logging). In the tool: "Engine rotating inertia"
can be set by hand; an RPM-per-second or log input does not exist.

**6. Geometry of an existing system (1–2 hours, tape, calipers, borescope, the scanner).** What matters acoustically
is the length between every change of area: port to collector, collector to muffler, muffler body and core,
crossover position, muffler to tip, tip height. Measure along the pipe centreline (straight + radius × angle in
radians for each bend). OD and wall with calipers (bore = OD − 2 × wall). Scan the stock manifold when it is not
published, with a reference bar in the scene (step 9). Muffler without cutting: weigh it, look straight through with
a light (light visible = straight-through core), borescope the core holes with a caliper jaw in view for scale, and
count holes per inch: open area = 0.785 (d/p)² on a square pattern, 0.907 (d/p)² staggered. In the tool: lengths and
pipes in the system editor; muffler insides in the muffler designer (porosity, packing kg/m³).
Bench muffler test: printed adapter seals a speaker to the inlet; phone 20 in (0.5 m) on axis past the outlet; play
a 20 Hz–5 kHz sweep; replace the muffler with a straight pipe of the same length, same speaker level. Insertion
loss = pipe level − muffler level, per band (room temperature, no flow). No input yet.

**7. Cylinder-to-cylinder spread (1 hour, compression and leak-down gauges, cheap).** Fixed differences between
cylinders make the slow idle "throb". Warm engine, all plugs out, throttle wide open, same number of strokes
each; then leak-down at TDC with 90–100 psi supply. Write each cylinder. Normal: lowest at least 100 psi and within
25 % of the highest (one maker); leak-down 5–10 % good, over 20 % bad. Per-primary skin temperature 2 in (50 mm)
after the flange after 5 min idle is the better running-spread number. In the tool: no per-cylinder input yet.

**8. Two-tip X-pipe check.** Recording protocol step 6 (two phones, one clap). Write both WAVs; the tool compares
the firing-order and half-order levels at the two tips.

**9. Shop checks (each under 30 min).**
- Jig clearance: temperature crayons at 10, 15 and 25 mm (0.4, 0.6, 1.0 in) from a tack and from a full weld on
  16 ga scrap, crayons near your print material's softening point; write which marks melted.
- Weld shrinkage: three 4 in (102 mm) pieces welded into one stick; (length before − after) ÷ 2 per joint; repeat
  on a 45° pie pair for the angle change.
- Printer round fit: print a ring at the tube OD in 0.1 mm (0.004 in) steps; note the one that slides.
- Scanner scale: scan a calibrated bar at least 0.3 × the scanned part's diagonal; measured ÷ true length is the
  scale factor (one industrial scanner was 0.3 % out).
