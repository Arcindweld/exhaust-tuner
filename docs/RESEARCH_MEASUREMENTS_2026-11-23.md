# Cheap owner measurements that improve the predictions (research, 2026-11-23)

Behind docs/MEASUREMENT_PROTOCOL_2026-11-23.md (the one-page version). Data: `validation/measurements/` (README there).
Reading and writing only; two small table scripts (seconds) were run, their formulas are in the README. Tags:
**verified** (read in a source opened for this note), **maker's claim**, **derived** (arithmetic shown),
**unverified** (no opened source), **assumption**. Builds on the measurement lists in RESEARCH_SOUND_ACCURACY (both
passes), RESEARCH_ENGINE_NOISE, RESEARCH_LOUDNESS_AND_DRONE § 4.6, RESEARCH_FABRICATION, RESEARCH_MUFFLERS and
RESEARCH_PRESETS; those are not repeated.

---

## Summary for the fabricator (one page)

The measurements, ranked by how much they move the predictions, and what the tool needs so they can be typed in.

| # | Change | Kind | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Idle vacuum input** ("Idle manifold vacuum", inHg or kPa, plus altitude or barometer). It fixes the idle manifold pressure the Sound solver now finds for itself. A normal 18–21 inHg at sea level is exactly the band (30–40 kPa absolute) where the idle pulse flips between blowdown and backflow (derived, `vacuum_conversion.csv`). Show the derived pressure at exhaust opening next to it. | new feature + needs an owner measurement | The single most consequential idle guess, settled by a 5-minute gauge reading. | S |
| 2 | **Measured gas-temperature stations** (distance from valve, gas and skin temperature, RPM; two or three rows) and a **pipe heat-transfer multiplier** fitted to them. Correct the probe reading for radiation using the skin reading (table in `thermocouple_radiation_error.csv`). | new feature + needs an owner measurement | A 1/8 in probe at idle reads 34–53 K low (gas 450–650 °C) when the wall is 100 K cooler (derived), and the published heat-transfer factors span 1.6–30 times, so both the input and the correction matter for every resonance pitch. | M |
| 3 | **Infrared warning**: "IR on bare stainless reads hundreds of degrees low; paint a flat-black spot or use a thermocouple". Polished stainless at 0.14 emissivity read at 0.95: a true 400 °C (750 °F) shows about 144 °C (290 °F) (derived). | new check | Stops the commonest wrong temperature entering the tool. | S |
| 4 | **Cabin transfer import** (the three tip/head-rest pink-noise pairs → T(b)), already specified in RESEARCH_LOUDNESS_AND_DRONE § 4.6; plus **generated test signals** (exponential sweep 20 Hz–5 kHz, 15 s; pink noise 30 s) as WAV downloads so the owner does not hunt for files. | new feature + needs an owner measurement | Turns the drone flag into a dB number for that car. | M |
| 5 | **Lift table input** (lift at every 10° crank, from the dial indicator) next to the existing cam card, and a hint that seat and 0.050 in / 1 mm figures must not be mixed. The cam card section with seat / 0.050 in / 1 mm already exists. | new feature + needs an owner measurement | The model's lift is a symmetric sin² curve; a measured curve gives the real exhaust opening rate. | S |
| 6 | **RPM log import** (CSV time, RPM) giving idle hunting and the free-rev rate (RPM/s), and fitting "Engine rotating inertia" (already an input) as J = T_model / α. | new feature + needs an owner measurement | Settles the "blip too quick" question; single-PID OBD logging reaches 11–24 Hz (verified). | S–M |
| 7 | **Per-cylinder spread input** (compression, leak-down, ITB sync vacuum or per-primary skin temperature) replacing the fixed 2 % RMS offset. Warn that compression spread is a sealing number, not a charge number. | new feature + needs an owner measurement | The idle "throb"; small but real. | S |
| 8 | **Muffler bench insertion-loss import** and a matching model case (speaker source, open end, room temperature, no flow). Insertion loss depends on the source and end impedances (UKy VAC 2020), so it can be compared only with the same case modelled. | new feature + needs an owner measurement | Checks generic muffler insides against the real can. | M |
| 9 | **Weld shrinkage per joint, printer hole compensation, scanner scale factor** inputs on the build sheet and add-in. | new feature + needs an owner measurement | Cut lists and jigs that match the shop. | S |
| 10 | **Normal-range checks on every measured input** (`normal_ranges.csv`): flag vacuum outside 15–22 inHg at idle, compression spread over 25 %, a gas temperature that rises toward the tip, cam events more than 1° off the card. | new check | A mistyped or bad reading is obvious before it moves a model. | S |

**Missing tool inputs (checked by grep in web/index.html):** idle vacuum / MAP and barometer or altitude (none: no
"altitude", "barometric", "idle vacuum" input; the solver finds the idle pressure, ≈ line 13690); measured
temperature stations and a heat-transfer multiplier (none; single-number "Exhaust gas temp" `f-egt`, "Effective gas
temp in the pipe" `t-egt`, "Average gas temp" `s-egt`, "Gas temp at the tip" `s-ttip`, "Pipe wall temp" `s-twall`
exist); lift table (none; cam events at seat / 0.050 in / 1 mm exist, `f-camat`); RPM log or RPM/s (none;
"Engine rotating inertia" `wsnd-inertia` exists); cabin transfer (none); per-cylinder spread (none; the Sound tab
uses a fixed 2 % RMS, ≈ line 14208); muffler bench insertion loss (none; muffler designer inputs for porosity
`m-por` and packing `m-pack` exist); MAF idle air flow (none); weld shrinkage per joint (none); scanner scale factor
(none; the printed sheets carry 100 mm and 4 in scale-check bars); printer hole compensation (not checked).
Whether the Sound tab can take an owner's measured muffler insides: not checked.

---

## 1. Exhaust gas temperature along the pipe

**Findings.**
- **Probe size matters.** Thermocouples for engine exhaust run from 0.05 mm fine wire to a few millimetres; one study
  saw up to about 80 K between sizes (50.8, 127, 254 µm wires against a 3 mm sheathed probe) depending on the operating
  point, and recovered the true gas temperature within about 1.5–2 % of the peak with a dynamic compensation
  (Papaioannou, Leach and Davy, SAE 2018-01-1765, abstract; verified). Their later abstract adds that conduction errors
  "approaching ~80 K" occur and that time-averaged readings understate the exhaust enthalpy by 15–18 % against
  mass-averaged values (Oxford abstract; verified).
- **Radiation, size and speed (derived).** Energy balance on the tip, h (T_g − T_p) = ε σ (T_p⁴ − T_w⁴), with
  Churchill–Bernstein for h (verified as listed) and air properties at 1 atm (Çengel Table A-9, verified), ε = 0.8
  (assumption; NACA TN 3766 used 0.7–0.8 for bare-wire theory). Error, gas 450 °C (842 °F), wall 350 °C (662 °F):

  | Gas speed | 0.5 mm exposed | 1.6 mm (1/16 in) | 3.2 mm (1/8 in) | 4.8 mm (3/16 in) |
  |---|---|---|---|---|
  | 3 m/s (idle) | 17 K | 27 K | 34 K | 39 K |
  | 10 m/s (≈ 2,500 RPM no load) | 10 K | 17 K | 23 K | 26 K |
  | 30 m/s | 7 K | 11 K | 15 K | 17 K |

  At 650 °C gas and a 550 °C wall the same columns read 30–58 K at 3 m/s. A 50 K wall difference roughly halves them.
  Full grid: `thermocouple_radiation_error.csv`.
- **Idle gas speed is low (derived).** 5.7 L V8, 700 RPM, 35 kPa MAP, 320 K charge: ρ = 35,000 / (287 × 320) =
  0.381 kg/m³; air = 0.381 × 5.7 × 10⁻³ × 700/120 × 0.8 (VE, assumption) = 10.1 g/s, about 5.4 g/s per bank with fuel.
  In a 2.5 in 16 ga pipe (60.2 mm bore, 2.85 × 10⁻³ m²) at 450 °C (ρ 0.488 kg/m³): 0.0054 / (0.488 × 0.00285) ≈
  3.9 m/s. Radiation error is worst exactly at idle.
- **NACA radiation coefficients**: bare-wire crossflow probe K_rad 3.6, unshielded wedge 4.8, shielded 0.7–2.0; a
  shield cuts radiation error but slows response (time constants 0.24–1.6 s at their conditions) (Glawe, Simmons and
  Stickney, NACA TN 3766, 1956; verified). Shielding is for a lab; a fabricator's fix is a small probe plus the skin
  correction.
- **Response.** A 3/16 in (4.75 mm) exposed, ungrounded EGT probe on a 1/8-27 NPT fitting: 250 ms time constant,
  ±0.4 % or ±1.1 °C special-limits wire, to 1,300 °C (Alliance Sensors data sheet; maker's claim, medium not stated).
  Sheathed probes respond with the square of sheath diameter (Carroll and Shepard, ORNL/TM-4573, 1977, in sodium;
  verified); grounded or ungrounded junctions are about 1.5 times slower than the curves for exposed ones (Omega/Dwyer
  response-time page; verified; its curves are in air at 65 ft/s, values only in figures). For mean temperature the
  probe's speed hardly matters: the pipe wall itself takes minutes (derived: 1.6 mm steel, ρ c t ≈ 7,900 × 500 ×
  0.0016 = 6,300 J/m²K, over h_in + h_out ≈ 120 W/m²K gives about 53 s, so 5 time constants ≈ 4–5 min; property
  values are assumptions). Hence "5–10 minutes until it moves less than 3 °C a minute".
- **Mounting.** Tip at the pipe centre (Alliance mounting instructions), or in the middle two-thirds of the stream with
  a clamp-on (Auto Meter 2650-1088; maker's claim). Non-turbo location 1–2 in (25–51 mm) from the head; after a turbo
  it reads "over 200˚" lower (Auto Meter). Holes: 5/16 or 11/32 in for a tapped 1/8-27 NPT, 5/16 in for the clamp
  saddle, 1/2 or 3/4 in for 0.55 / 0.86 in OD weld bungs; compression fitting a quarter turn past finger tight, high
  temperature anti-seize (Alliance; maker's claim).
- **Skin temperature is not gas temperature.** One minivan: manifold gas 802 °F (428 °C) at 900 RPM idle against a
  front manifold surface of 277 °F and a catalyst surface of 396 °F; hose-clamped surface thermocouples may
  underestimate, welded ones were used for the runner figures of 514–970 °F (268–521 °C) at high idle (University of
  Washington vehicle-fire page relaying several tests; verified as relayed). The full Colwell and Biswas comparison of
  clamped and welded thermocouples (SAE 2009-01-0013) was abstract only. **Do not convert skin to gas with a fixed
  offset** (the gap depends on flow, wrap and wind); use the skin reading only to bound the wall temperature for the
  radiation correction, or compare it with the model's own wall temperature when the model gets one.
- **Readers.** Type K standard limits ±2.2 °C or ±0.75 %, special limits ±1.1 °C or ±0.4 %, whichever is greater
  (REOTEMP; verified). Any two- or four-channel K-type handheld with cold-junction compensation, or a logging one,
  is enough; reader accuracy (≈ 1 °C) is far smaller than the radiation error. Bare K wire of 0.51–0.33 mm is rated
  to 870 °C in a protection tube (Tempco; verified).
- **Infrared and crayons.** Emissivity: polished stainless 0.14, sandblasted 0.70, oxidised 18-8 0.85, oxidised steel
  0.74–0.88, polished titanium 0.15–0.20, dull black paint 0.96–0.98 (Optris table; verified). Electrical tape 0.95–0.96
  but temperature-limited; flat engine or grill paint 0.90–0.95 for hot parts (FLIR; verified). Temperature crayons
  only say "reached or not", ±1 % of rating (Markal product page; maker's claim), single-use, range about 38–1,370 °C
  (TWI; verified).

**What the tool does today (checked).** Single-number gas temperatures (`f-egt`, `t-egt`, `s-egt`, `s-ttip`) and a
fixed pipe wall temperature `s-twall` for shell vibration; the wave model's pipe heat transfer uses a Reynolds analogy
with no augmentation factor (RESEARCH_SOUND_ACCURACY § 5).
**Proposed change.** Summary items 2 and 3.
**Validate.** Model gas temperatures at the measured stations at idle and 2,500 RPM within the corrected readings'
band (± the radiation correction's spread); then the strongest tailpipe resonance pitch in a recording.

## 2. Idle manifold vacuum

**Findings.**
- Normal warm idle 18–22 inHg at sea level, some engines 15–17; about 1 inHg less per 1,000 ft (305 m); cranking
  about 5 inHg at about 200 RPM; snap-throttle rise of at least a couple of inches; connect to a manifold tap, never
  ported vacuum, purge hose plugged (Motor, "Mastering the basics"; verified). Another Motor article: 17–21 inHg,
  cranking 3–6, use a large central port, not one runner or one plane of a V8 (Motor, July 2006; verified).
- Needle patterns (hobby compilation, IH8MUD "Vacuum 101", J. Conrad; unverified as to origin): leaky valve regular
  2 inHg drop, burned valve 4 inHg, sticking valve occasional 4 inHg flicks, worn guides ±2 inHg, weak springs ±5 inHg
  rising with RPM, late timing about 2 inHg low, head gasket 5–19 inHg float, mixture ±1.5–2.5 inHg slow float.
- **Cam overlap.** Narrower lobe separation lowers idle vacuum (Austin CC cam terminology sheet; verified,
  qualitative). A measured overlap-to-vacuum relationship was not retrieved (the cam-maker article failed to load).
- **Units (derived).** Absolute = barometer − gauge vacuum; 1 inHg = 3.386 kPa; sea-level 29.92 inHg = 101.3 kPa.
  `vacuum_conversion.csv` adds the derived exhaust-opening pressure (2.5–3.6 × MAP, idle only) and the regime:
  12–17 inHg blowdown; 18–21 borderline; 22 and deeper backflow, at sea level.
- **Per-cylinder.** ITBs: synchrometer on each body's ports, bleed screws to equalise, recheck after two heat cycles
  (Jenvey instructions; maker's claim, no tolerance number). Bike: balls within one ball diameter at 1,150 RPM
  (Suzuki GSX-R1000 manual; maker's claim); 1.33 kPa (10 mmHg) maximum difference (Yamaha; earlier brief).
- **OBD.** PID 0x0B manifold absolute pressure 0–255 kPa in 1 kPa steps; 0x33 barometer; 0x10 MAF g/s; 0x0C engine
  speed in 0.25 RPM steps (Wikipedia, OBD-II PIDs; verified). A 1 kPa step is 3 % of a 33 kPa idle (derived).

**Proposed change / validate.** Summary item 1. Validate by the RS 660 and any owner car: entered vacuum → model
p_EVO; if above 1.03 bar, weak firings must come out quieter (RESEARCH_SOUND_ACCURACY pass 2 validation (1)).

## 3. Compression, leak-down and cam timing

- **Compression.** Warm engine, throttle wide open, crank to maximum; minimum 689 kPa (100 psi), maximum 25 % variation
  (Chrysler/Jeep JK service page, hosted copy; maker's claim, maker inferred). First pulse about 90 psi on a good engine
  (Raven 1992; verified).
- **Leak-down.** Cylinder at TDC, in gear, 90–100 psi supply (Raven); 5–10 % great to good, 10–20 % watch, over 20 %
  teardown; listen at intake, tailpipe, crankcase and radiator to find which (Mobil / automedia; verified). New engines
  can read 10–15 % from bore distortion (Raven). Readings from different testers are not comparable (not verified:
  the Wikipedia page redirect was not followed).
- **Meaning for the model (derived + earlier brief).** Production charge spreads are 0.1–1.7 % and IMEP spreads under
  1 % (RESEARCH_ENGINE_NOISE), far smaller than a 25 % compression tolerance; a compression or leak-down spread mostly
  reports sealing at cranking speed. Use it to catch a bad cylinder; use per-primary skin temperature or ITB sync
  vacuum for the running spread.
- **Cam timing.** True TDC by piston stop both ways and halving; indicator on the retainer in line with the valve
  (Web-Cam instructions; maker's claim). Check at 0.050 in cam lift on pushrod engines and 1 mm valve lift on OHC;
  set lash per card, solid checking lifter for hydraulics, about 0.1 mm for custom OHC checking lifters; opening and
  closing within ±1° of the card; centreline-only methods mislead because lobes are often asymmetric, and low-lift
  events are asymmetric too, which is why checking heights exist (Kelford; maker's claim). Duration = opening + 180 +
  closing; lobe centre = duration ÷ 2 − opening (Web-Cam, Kelford). The tool's cam card already has the seat / 0.050 in
  / 1 mm choice and a "measure your own" note (`f-measure`, ≈ line 1094).

## 4. RPM without a dyno

- **OBD.** RPM alone at about 11–24 Hz on a Bluetooth adapter (13–22 Hz on a PC program); several PIDs 23–75 per second
  on Bluetooth, 160–200 on USB, on one 2006 car; gateway cars slower (about 7–20 PIDs/s); a J2534 tool refreshed one
  parameter every 100–150 ms (Birch, "Data refresh rates from OBD-II", v5.8, 2022; verified). So log RPM alone.
- **Tach video / audio.** Recording protocol step 8 (earlier brief: audio trackers within about 2 % on steady speeds).
- **Inductive pickup.** A clamp on one plug lead counts that cylinder's sparks; wasted-spark and coil-on-plug systems
  need a setting or a different pickup (unverified; no opened source).
- **Blip rate (derived).** α = 2π/60 × (RPM/s); J = T / α. 4,000 RPM/s → α = 419 rad/s²; with the default V8's
  0.51 kg m² that needs 213 N m. Take the steepest 0.2 s of the log; three blips should agree within 10 % (assumption).

## 5. Geometry of an existing system

- **What matters acoustically** (earlier briefs): every length between area changes (port, primaries, collector,
  crossover position, muffler body, core, tail), each bore, tip height (ground reflection), muffler body and core sizes,
  perforate open area. Centreline length of a bend = CLR × angle in radians (derived geometry).
- **Perforate open area (derived geometry).** Square pattern σ = (π/4)(d/p)² = 0.785 (d/p)²; 60° staggered
  σ = π/(2√3)(d/p)² = 0.907 (d/p)². Example: 3/32 in (2.4 mm) holes at 3/16 in (4.8 mm) staggered: 0.907 × 0.25 = 23 %.
- **Packing.** Density = packing mass / annulus volume, annulus = π/4 (D_shell,in² − D_core²) L (derived). Weighing a
  sealed muffler gives total mass only; without the empty shell's weight it cannot give packing mass (no method found).
  When repacking, weigh the packing.
- **Scanner scale.** VDI/VDE 2634 Part 2: a dumbbell at least 0.3 × the measuring volume's diagonal, spheres
  0.1–0.2 × the diagonal, 7 positions, calibrated to better than 1/5 of the parameter (cnblogs summary of the
  guideline; verified as summarised, guideline itself not opened). One industrial structured-light scanner measured
  0.69–0.76 mm on a 240 mm ball bar, 0.3 % (Fabris et al., ISPRS Archives 2022; verified). A shop version: a straight
  bar with two printed or bonded spheres, measured with calipers, scanned in three orientations.

## 6. Muffler bench, cabin transfer and two-tip test

- **Definitions.** Transmission loss needs an anechoic end and four microphones (two-load method, ASTM E2611);
  insertion loss = level without minus level with the muffler at one point, and depends on source and termination
  impedance; noise reduction = inlet minus outlet level (UKy Vibro-Acoustics Consortium webinar, 2020; verified). A
  phone bench test therefore gives **insertion loss for that speaker and an open end**, which the tool can model as the
  same case.
- **Signals.** Exponential sine sweep x(t) = sin[ω₁T / ln(ω₂/ω₁) · (e^{(t/T) ln(ω₂/ω₁)} − 1)]; one long sweep is
  preferred over averaging several; abrupt ends excite a step, so cut at a zero crossing; the inverse filter rises
  +3 dB per octave (Farina, AES 122nd Convention 2007; verified). Suggested tool downloads: 20 Hz–5 kHz, 15 s, 48 kHz,
  peak −6 dBFS; pink noise 30 s (assumption on levels; the signal at the receiving phone must be ≥ 10 dB over background,
  RESEARCH_LOUDNESS_AND_DRONE § 4.6).
- **Bench arithmetic (derived).** Per 1/3-octave band: IL(b) = L_pipe(b) − L_muffler(b), each background-corrected as
  in § 4.6; same speaker level, phone spot and adapter; equal-length straight pipe.
- **Cabin transfer.** Unchanged from RESEARCH_LOUDNESS_AND_DRONE § 4.6.
- **Two-tip X-pipe test (derived).** Two phones cross-calibrated on pink noise side by side (offset ΔL₀); record both
  tips with one clap. Per tip, per order k: L_k from the RPM-tracked spectrum. Report (a) the half-order index
  H = L_(half orders, energy sum) − L_(firing order) at each tip, and (b) left − right − ΔL₀ per order. An X-pipe should
  show lower H than an H-pipe or dual system on the same engine; no published X vs H order spectrum exists (earlier
  brief), so this is a comparison with the model, not with a standard.

## 7. Shop checks for the printed jigs and cut lists

- Crayons at 10/15/25 mm from a tack and a full weld (unchanged from RESEARCH_FABRICATION); crayons melt to a glossy
  liquid at the rating (Markal; maker's claim), several ratings side by side bracket the temperature (TWI; verified).
- Shrinkage coupon: three 4 in (102 mm) pieces, two joints (RESEARCH_FABRICATION § 3).
- Round fits: an uncalibrated Ø45 mm hole printed 0.20 mm small; with 0.13 mm hole compensation within 0.005 mm
  (Grgić 2023, earlier brief). Print a stepped ring set at the tube OD in 0.1 mm steps.

---

## Sources (opened)

1. Papaioannou, Leach, Davy, "Effect of thermocouple size on the measurement of exhaust gas temperature in IC engines", SAE 2018-01-1765 (abstract). https://saemobilus.sae.org/content/2018-01-1765
2. Papaioannou, Leach, Davy, "Improving the uncertainty of exhaust gas temperature measurements in IC engines" (abstract). https://intelligent-earth.ox.ac.uk/node/3994906
3. Glawe, Simmons, Stickney, NACA TN 3766, 1956. https://ntrs.nasa.gov/api/citations/19930084456/downloads/19930084456.pdf
4. Carroll, Shepard, ORNL/TM-4573, 1977. https://www.osti.gov/servlets/purl/7221079
5. Omega / Dwyer, "Thermocouple response time". https://www.dwyeromega.com/en-ca/resources/thermocouples-response-time
6. Alliance Sensors, EGT-EP probe data sheet Rev 5. https://alliancesensors.com/sites/default/files/2021-09/EGT-EP%20Exhaust%20Probe_90%20Degree_Compression%20Fitting_Type%20K_Data%20Sheet_Rev5.pdf
7. Alliance Sensors, EGT probe mounting instructions 13.0. https://alliancesensors.com/sites/default/files/2021-01/EGT%20Probe%20Mounting%20Instructions_13_0.pdf
8. Auto Meter, EGT kit manual 2650-1088. https://www.autometer.com/media/manual/2650-1088.pdf
9. University of Washington, vehicle fire research, surface temperatures. https://depts.washington.edu/vehfire/ignition/autoignition/surftemperdetail.html
10. Colwell, Biswas, SAE 2009-01-0013 (abstract). https://saemobilus.sae.org/content/2009-01-0013
11. REOTEMP, "Thermocouple accuracies". https://reotemp.com/thermocouple-accuracies
12. Tempco, "Temperature sensor tolerances and temperatures". https://www.tempco.com/Tempco/Resources/Engineering-Data/Temperature-Sensor-Tolerances-and-Temperatures.htm
13. Optris, emissivity table. https://optris.com/us/technology/emissivity-table/
14. FLIR, "Use low-cost materials to increase target emissivity". https://flir.com/discover/rd-science/use-low-cost-materials-to-increase-target-emissivity
15. TWI, "What is a Tempil stick?". https://www.twi-global.com/technical-knowledge/faqs/faq-what-is-a-tempil-stick
16. Markal Thermomelt 175 °F stick (Airgas page). https://www.airgas.com/product/Welding-Products/Welding-Support-Equipment/Heat-Indicators/p/MKL89175
17. Çengel, Table A-9 properties of air (PSU copy). https://www.me.psu.edu/cimbala/me405/Links/Table_A_9_CC_Properties_of_Air.pdf
18. Churchill–Bernstein correlation as listed (citing Incropera). https://alinbobolea.github.io/docs/htcie/correlations/external.html
19. Motor, "Mastering the basics — reading a vacuum gauge". https://www.motor.com/magazine-summary/mastering-the-basics-reading-a-vacuum-gauge/
20. Motor, "Vacuum gauge & transducer testing", July 2006. https://www.motor.com/magazine-summary/vacuum-gauge-transducer-testing-july-2006/
21. J. Conrad, "Vacuum 101", IH8MUD. https://www.ih8mud.com/tech/vacuum.php
22. Cam terminology sheet, Austin CC. https://www.austincc.edu/wkibbe/camterminology.pdf
23. Web-Cam, "Degreeing in your camshaft". https://www.WebCamshafts.com/pdf/degreeing_in_your_camshaft.pdf
24. Kelford Cams, "Sole purpose to degree camshaft", 2023. https://kelfordcams.com/wp-content/uploads/2023/10/Sole-purpose-to-Degree-Camshaft.pdf
25. Chrysler/Jeep JK compression test page (hosted copy). https://s3.amazonaws.com/jeepwranglerjk2010/7c0334a1.html
26. Mobil / M. Bumbeck, "How to do a leakdown test". https://www.mobil.com/en/lubricants/for-personal-vehicles/auto-care/vehicle-maintenance/how-to-do-a-leakdown-test
27. G. Raven, "Compression and leakdown testing", 1992. https://gregraven.org/articles/199202-Leakdown
28. R. G. Birch, "Data refresh rates from OBD-II over Bluetooth or USB", v5.8, 2022. https://scithings.id.au/OBD_rate.pdf
29. Wikipedia, "OBD-II PIDs". https://en.wikipedia.org/wiki/OBD-II_PIDs
30. Jenvey, throttle body instructions TB I v2. https://www.jenvey.co.uk/media/documents/instructions/TB_I_v2.pdf
31. Suzuki GSX-R1000 service manual p. 247 (manualsonline). https://fitness.manualsonline.com/manuals/mfg/suzuki/gsxr1000.html?p=247
32. UKy Vibro-Acoustics Consortium, "Mufflers and silencers: advanced topics", 2020. https://vac.engr.uky.edu/sites/vac/files/Webinars/07_VAC_Muffler_Metrics_Advanced_Topics.pdf
33. VDI/VDE 2634 Part 2 summary (cnblogs). https://cnblogs.com/gshang/articles/18352990
34. Fabris et al., ISPRS Archives XLVIII-2/W2-2022, 39–43. https://isprs-archives.copernicus.org/articles/XLVIII-2-W2-2022/39/2022/isprs-archives-XLVIII-2-W2-2022-39-2022.pdf
35. A. Farina, "Advancements in impulse response measurements by sine sweeps", AES 122, 2007. https://angelofarina.it/Public/papers/226-AES122.pdf
Opened without usable numbers: OSTI radiation-correction review (abstract only), Engineers Edge emissivity (values
not in text), BYU Hilpert table (form only), AndrOBD wiki (no figures).
Not retrieved: PMC12349096 (bot check), JEGS cam-overlap article (site error), ThermoWorks emissivity (redirect off
the allowlist), Wikipedia Churchill–Bernstein and leak-down pages (allowlist / redirect).

## What could not be found or verified

- A measured skin-to-gas temperature relation for exhaust tube (only one minivan pair, relayed); the Colwell–Biswas
  clamp-versus-weld numbers (abstract only).
- The radiation table rests on an assumed ε = 0.8 and assumed wall temperatures; conduction along the sheath and the
  pulsating-flow error are not in it.
- Sheathed-probe time constants by diameter in air (Omega's are only in figures).
- A measured cam-overlap-to-idle-vacuum relationship.
- Inductive pickup behaviour on wasted-spark and coil-on-plug systems.
- Measured free-rev rates of cars or bikes (still open from RESEARCH_SOUND_ACCURACY).
- A way to get packing mass without cutting the muffler.
- Whether leak-down readings from different testers are comparable (orifice standards).
- Phone-speaker / speaker level needed for a bench sweep through a packed muffler (assumed; check ≥ 10 dB over
  background as in § 4.6).
