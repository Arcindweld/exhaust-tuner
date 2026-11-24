# Intake sound: what the intake adds to what people hear, in numbers (research, 2026-11-23)

Follow-up and deep dive on the intake half of the sound. It builds on, and does not repeat, the induction-sound parts of
`RESEARCH_INTAKE_2026-11-23.md` (section 6 and pass 3), `RESEARCH_ENGINE_NOISE_2026-11-23.md` (section 3, pass 2 P6),
`RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md` (section 8) and `RESEARCH_TARGET_SOUNDS_2026-11-23.md` (pass 2 P2-1).
Data: `validation/intake-sound/` (README, `intake_sound_findings.json`, `intake_sound_cases.json`).

Tags: **verified** (read in a source opened this pass), **secondary** (an opened source citing an older one I did not
open), **maker's claim** (OEM or supplier statement, no data shown), **derived** (arithmetic shown here), **unverified**.
Numbers that were only in plots are not used. Inch and mm are given for every length.

---

## Summary for the fabricator (one page)

**What was found.** A thesis that earlier passes could not open, Knutsson (KTH 2009), opened this time. So did four
Cranfield papers by Harrison, including a racing single-cylinder intake and a measured throttle acoustic model. Honda
published a coupe with its intake moved to make it sporty: **+20 dB on order 3 at high RPM** against the sedan, with the
tube sizes given. Honda also gives the NSX intake numbers: the **turbo removes about 15 dB(A)**, and the sound-pipe
resonances are tuned to **450 Hz**. Ford's symposer works on **200–450 Hz**, and Mazda's ND MX-5 on **300–400 Hz**. A Honda
pass-by breakdown puts the **intake at 2 %** of the sound energy. The compressor-blocking statement comes from a
Loughborough thesis. Still not found: an open, measured airbox against open-filter against ITB orifice spectrum in dB.
Nobody publishes that comparison openly, so the airbox-quiet / ITB-loud order stays a reasoned ranking with anchors.

**Ranked changes to the tool**

| # | Change | Type | Evidence | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **Play the intake mouth as a second source** in the sound, radiated with cold-air physics and placed at the listener. A cold mouth radiates **about +4 dB** more than a 500 °C tailpipe for the same in-pipe wave (derived). Default it **on** for the rider and the cabin, **off** behind a car. | new feature | Knutsson's monopole model fits the measured orifice at 75–600 Hz. Harrison's 1-D model is within 5 dB of measured up to the 10th harmonic. | High for bikes, ITBs and open filters (half of what the rider hears below about 500 Hz) | L |
| 2 | **Mouth position is the biggest lever. Show it.** Add an input for where the mouth is (engine bay / fender / behind seat / under tank / open stacks) and a caption with the anchors: Honda **+20 dB** order 3 from the tube plus moving the mouth to the fender; the orifice radiates **8–15 dB(A)** more to the front than to the rear. | new input + caption | Honda 2002, Braun et al. | High (it explains why the same engine sounds so different) | S |
| 3 | **Turbo engines: the compressor blocks the valve pulses.** Default **−15 dB(A)** on the intake source upstream of the compressor (NSX), and add compressor noise bands instead: whoosh 1.5–3 kHz, whistle 1.2–4.5 kHz, surge rig peak 3.25 kHz. | rule change + new data | Honda NSX 2017, Pai 2015, Ford symposer release | Medium | S |
| 4 | **Throttle: model it as transparent above about 5° open.** Use a short neck whose acoustic length is 20–30 % of its geometric equivalent. The quietening at part throttle comes from the weaker source (lower manifold pressure), not from the blade reflecting the sound. | rule change | Harrison, De Soto, Rubio 2004 (measured) | Medium (part-throttle cruise and blip sound) | M |
| 5 | **Filter element: add a small loss, not a big one.** Paper adds **> 5 dB** only around the box's first resonance (about 350 Hz in Knutsson's case). Kia found the element matters mainly **above 500 Hz**. No foam or cotton numbers were found, so no difference by type. | new data | Knutsson 2009, Kwon & Song 1996 | Low to medium | S |
| 6 | **Intake targets in the target-sound feature**: "sporty intake" = boost the firing order and its 2nd harmonic in the 200–500 Hz band at high RPM. Anchors: LFA 250 Hz at 3,000 / 500 Hz at 6,000, MX-5 300–400 Hz, Ford 200–450 Hz, NSX 450 Hz, bike +6–10 dB on orders 1 and 2. FEV: raise the 250 Hz octave above 4,000 RPM and cut the 500 Hz octave. An order counts as audible when it is within 7 dB(A) of the overall level (NSX). | new data | OEM papers and releases | Medium | S |
| 7 | **Side branches: show the RPM band, the 40 dB peak and the negative band.** Already proposed in pass 1. New tunings to quote: Honda coupe 195 Hz branch, NSX 450 Hz quarter-wave pipes, Kia/Malaysian 300–500 Hz quarter-waves, Hanyang 75 and 87 Hz Helmholtz. | caption | as listed | Low | S |
| 8 | **Recording protocol for the owner**: intake mic 100 mm (4 in) from the mouth at 45°, tip mic 0.5 m (20 in) at 45°, throttle steps, and a "muffle one source" pass (section 5). | needs an owner measurement | Oh & Han, Knutsson, Novak, Dahlan, Lu & Jen | High (turns guesses into his own data) | S |
| 9 | **Validation cases** for the intake sound (section 6, JSON). | new data | as listed | Medium | S |

Still not found (section 7): measured airbox / open filter / ITB / carburettor orifice levels on one engine; filter TL
by type (paper, foam, oiled cotton); ITB "bark" in dB; aftermarket cold-air-intake dB (makers show only charts); the
rider's-ear split of intake against exhaust on a big bike.

---

## 1. Measured intake orifice noise

### Findings

**Levels and conditions (all verified unless tagged)**

- **Six-cylinder NA car engine, KTH (Knutsson 2009, doctoral thesis):**
  - Measured at 100 mm (3.9 in) from the orifice.
  - The 3rd, 6th and 9th orders dominate the source data. The 3rd and 6th orders behave linearly; the weaker 5th and
    9th are sometimes nonlinear.
  - A monopole radiation model and a full FEM/BEM model both fit the measured 9th order between **75 and 600 Hz**.
  - Linear acoustics holds while the fluctuation is about 1 % of the static pressure, about **150 dB** re 20 µPa at
    1 bar.
  - For the 3rd order at 4,400 RPM, a wave would need about **14 m (46 ft)** to steepen into a shock, longer than any
    car intake. So upstream of the manifold the intake is linear; near the valves and at constrictions it is not.
  - Levels themselves are in plots only.
- **Racing single (one cylinder of an F1 V10), Cranfield (Harrison and Dunkley 2004, JSV 271):**
  - Setup: 30 L (1,830 cu in) plenum, air horn 570 mm long × 150 mm (22.4 × 5.9 in), intake pipe 150 × 50 mm
    (5.9 × 2.0 in), WOT.
  - At 13,000 RPM: **0.6 bar** peak before IVC, of which about 0.35 bar is inertial ram; a 0.25 bar depression at about
    90° ATDC.
  - The dominant spectral line is the **4th harmonic of the cycle** (438 Hz at 108 Hz cycle frequency). At 7,000 RPM it
    is the 3rd (174 Hz).
  - Plenum attenuation is **about 12 dB away from its resonances** (from the area ratio) and about **0 dB near them**.
  - Their model was within **5 dB** of measured for most of the first ten harmonics.
- **0.5 L single (Ricardo E6), Cranfield (Harrison and Stanev 2004, JSV 269):**
  - Flow at the valve is sonic for an instant after IVO and averages about Mach 0.25.
  - Port about Mach 0.15; the 1.4 m × 50 mm (55 × 2.0 in) pipe about Mach 0.07.
  - So the source is a strong, short flow pulse at the valve, and the pipe only carries it.
- **Toyota 4A-GE four, motored, 100 mm from the intake opening (Novak, Windsor PhD 2005):**
  - The 125 Hz and 250 Hz third-octave bands were the loud ones at 3,500 RPM.
  - The WAVE model's mean level at 3,500 RPM was **114.8 dB**. This is a model figure at 100 mm, motored, so it is not
    a fired level.
  - A manifold bridge cut the measured level by 2.2–5.7 dB unweighted (7.1 dB(A) best).
- **NA petrol car, post-filter in the box (Pai, Loughborough PhD 2015):**
  - 93.9 dB at a 1,000 RPM idle, 94.5–95 dB at 75 % pedal in a transient.
  - Idle lines at 16.5 / 33 / 49.5 Hz.
  - The energy during the run-up sat at **150–620 Hz**.
- **Whole-vehicle anchors:**
  - Heavy truck at 50 ft (15 m): intake **75 dB(A)** against exhaust 85 (TRB SR 152, from the engine-noise brief).
  - Honda pass-by example: **intake 2 %**, engine 69 %, tyres 15 %, exhaust 11 %, exhaust-shell radiation 3 % (Kitahara
    et al. 2002, Honda R&D Tech. Rev. 14-2; one example vehicle).
  - The 2 % share is −17 dB relative to the total (derived: 10 log 0.02).
- **Bikes:**
  - 125 cc motocross: intake sound power **111 dB(A)** against silencer 123, cylinder 115, total 124.
  - Intake dominant **below 500 Hz**. Polyurethane filter in a box of about **6 L (366 cu in)**, about 48 × the
    displacement (derived: 6 ÷ 0.125). Astrup, IOA, re-opened this pass.
  - 400 cc single: intake the main contributor **up to about 125 Hz** (Lu and Jen 2014).
  - ACEM 900 cc test: cutting intake *and* exhaust energy by 37 % and 75 % (−2 and −6 dB at the sources; derived:
    10 log 0.63 and 10 log 0.25) lowered the urban pass-by level by only **0.9 and 2.0 dB** (ACEM, Euro 5 sound study,
    2018).

**WOT against part throttle**

- Intake noise rises **10–15 dB from idle to full load** (Smith 2002, as cited; secondary, engine-noise brief).
- On a 1.0 L four (Harrison et al. 2004, JSV 278), the in-runner pressure amplitude at a 1,400 RPM low-torque point was
  about **one third** (−9.5 dB; derived: 20 log 1/3) of the peak-torque point, while torque fell only about 20 %. The
  15 %-open part-throttle case was also measured; its levels are in plots only.
- **Throttle plate as a reflector** (same paper, measured):
  - The peak specific impedance at resonance is about 15 ρc wide open, about 9.5 ρc at 5° open, and over 20 ρc closed.
  - **Above 5° open, the resonance and anti-resonance frequencies hardly move.**
  - The throttle acts acoustically as a short neck whose length is **20–30 %** of its geometric equivalent length
    (table in `intake_sound_findings.json`).
  - The model did not reproduce the drop in standing-wave ratio seen as the throttle closes. Energy is lost at the
    nearly closed blade, which the linear model misses.
- **Reading (derived):**
  - A part-open throttle is almost transparent to the low-frequency intake tones.
  - What mutes the intake at part load is the weaker valve pulse: the manifold is at low pressure, so the inflow pulse
    and the backflow at IVO are smaller.
  - A nearly closed blade adds loss.
  - Turbulent jet noise from the blade is what Honda found on tip-in: a 1 kHz-plus rush radiated by the manifold walls
    (pass-1 brief).

**Airbox + snorkel against open filter against ITBs against carburettors: still not measured in an open source.**
What can be said with numbers:

- **Taking the box away removes one of these:**
  - the plenum's area-ratio loss, about 12 dB away from its resonances (Harrison and Dunkley);
  - the Helmholtz low-pass that a box and snorkel form, at 60–80 Hz for typical sizes (derived examples in section 2).
- **Moving and resizing the snorkel alone gave +20 dB on order 3** at high RPM on a Honda coupe (section 3). The
  airflow tube was 80 mm × 1,000 mm (3.1 × 39.4 in) with a 7 L (427 cu in) resonator and several branches on the sedan,
  and 90 mm × 700 mm (3.5 × 27.6 in) with one 195 Hz branch on the coupe.
- **Aftermarket cold-air intakes (maker tests, no dB in the text):**
  - Mishimoto WRX/STI: the gain is in **40–160 Hz**, with "substantial" increases at 125 and 250 Hz.
  - Mishimoto E46: the open element is "still more audible" with the hood closed.
  - Maker's claim; levels only in charts.
- **ITBs:** no measured level. The measured physics points the same way as practice (derived):
  - no plenum loss and no box low-pass;
  - one radiating mouth per cylinder, so the per-cylinder differences that make half orders are not averaged in a
    plenum first;
  - the open-end reflection **falls with inflow** (Cranfield racing-intake thesis abstract), so more of each pulse
    leaves the mouth;
  - a flared mouth with mean flow can **itself become a sound source** over a critical Strouhal range (Peters,
    Hirschberg et al. 1993 abstract).

### What the tool does today

- Intake tab:
  - Helmholtz and half-wave resonances of airbox + snorkel or tube + plenum (`calcIntake`, `res.push(... 'airbox and
    snorkel')`, near line 11581).
  - Mouth end correction by type; quarter-wave and Helmholtz fixes; whistle check.
  - A guide that ranks airbox < open filter < ITB, captioned "general practice, not a measurement" (line 2777, line
    30930).
- Wave-solver path (OpenWAM): an "intake mouth" order column when `ins_intake = 1` (line 25311).
- Native sound engine:
  - The intake mouth is a pressure boundary (`openEnd(-1,mouthP,...)`, line 10836), with `opts.pIn` behind a part-open
    throttle.
  - A grep found no intake source mixed into the played sound, so no intake sound is heard (consistent with the
    engine-noise brief).
  - The idle intake (`intake.idleMan`, plenum or ITB) is used for the cylinder filling only.

### Proposed change

See items 1–4 in the summary and section 6.

---

## 2. Physics a 1-D intake sound model needs

**Source**

- **The valve is the source.** Knutsson's linear one-port (source strength plus source impedance) is valid below the
  first cross-mode. For a 40 mm (1.6 in) radius duct that is above 2,500 Hz:
  - f_c = 1.841 c ÷ (2π R), so 343 × 1.841 ÷ (2π × 0.04) = 2,512 Hz (derived).
- The main orders' source data hardly changed across three intake systems. So one engine source can drive many intake
  designs. This is the hybrid method that Harrison found within 5 dB up to the 10th harmonic.
- The tool's time-domain solver already computes the valve flow. What it lacks is radiating the mouth.
- **Valve-closing and opening events:** the pressure peak arrives 20–50° before IVC when tuned (Harrison and Perez
  Arenas 2004). The ringing frequency after IVC is the closed-valve pipe resonance:
  - 600–690 Hz at 13,000 RPM in the racing single, drifting about 15 % across the cycle;
  - this matches no engine harmonic.
- **This is why intake sound has a "formant"** (derived): a fixed-frequency tone, set by the runner, excited once per
  cycle. It is the same idea as Yamaha's LFA statement of a harmonic structure centred on 250 Hz at 3,000 RPM.

**Plenum, runners and airbox**

- **Plenum** as an expansion chamber: about 12 dB away from resonances, about 0 dB near them (Harrison and Dunkley).
- **Airbox + snorkel Helmholtz:** f = c/(2π) √(A ÷ (V Le)), where Le = L + 0.6133 a (outer end, unflanged) +
  0.85 a (inner end in the box wall). This is the tool's form. Derived examples, c = 343 m/s:

| Box | Snorkel ID × length | f_H |
|---|---|---|
| 6 L (366 cu in) | 40 × 100 mm (1.57 × 3.94 in) | 69.5 Hz |
| 6.6 L (403 cu in), Gold Wing box size | 60 × 150 mm (2.36 × 5.91 in) | 81.1 Hz |
| 8.35 L (510 cu in), 2004 CBR1000RR box size | 50 × 150 mm (1.97 × 5.91 in) | 61.3 Hz |
| 10 L (610 cu in) | 75 × 200 mm (2.95 × 7.87 in) | 71.9 Hz |
| 12 L (732 cu in) | 90 × 250 mm (3.54 × 9.84 in) | 70.7 Hz |

- Above f_H the box acts as a low-pass, which is why factory boxes sit below the firing frequency of the working range.
  The snorkel sizes in the table are illustrations, not the makers' (not published).
- Box-volume-to-displacement ratios published or derived: 2004 CBR1000RR 8.4; Gold Wing 3.6; Honda small bikes about
  17–30 (alignment ambiguous); 125 MX 48. These are in `validation/motorcycle/volumes_bikes.csv` and this pass.
- No open source for car box volumes was found. The only car-side volume is Honda's sedan **7 L** resonator on the
  intake tube.
- A large air-cleaner volume is no guarantee: the box's own 3-D modes **lower the open-end reflection** and limit 1-D
  models (Cranfield racing-intake thesis abstract). Knutsson recommends an orthotropic filter model where cross-modes
  appear in the box.

**Filter element**

- Paper: **> 5 dB extra TL at the first expansion-chamber resonance, about 350 Hz** (Knutsson, paper C).
- The element mainly matters **above 500 Hz** (Kwon and Song, Kia 1996).
- A micro-perforated-panel model with flow resistivity and porosity matches TL troughs (Kang and Ih 2005/2006,
  abstracts; no numbers in the text).
- **Proposed:** a resistive-sheet loss on the box's first mode, about 5 dB for paper, and no low-order effect.
- Foam and oiled cotton: **no measured numbers found**. Do not differentiate them in the sound; say so.

**Throttle**

- Use the Harrison equivalent-length table: at 45° open, R₂ = 10.3 mm and L_E = 17.1 mm, best-fit acoustic length 5.5 mm.
- Model it as a neck of 0.2–0.3 × L_E. Transparent above about 5°.
- The source amplitude scales with manifold pressure (Harrison's one-third amplitude at the low-torque point).
- **Proposed simple law (derived, an assumption until calibrated):** scale the valve source's pressure amplitude with
  MAP ÷ p_atm. The native solver already does this if the mouth pressure is `opts.pIn`.

**Mouth radiation (the same as the tailpipe, but cold)**

- Low-frequency open-end radiation: p_far² ∝ p₊² S (ka)² ÷ (4π r²). The ρc terms cancel, so at the same frequency and
  in-pipe wave amplitude, a mouth with lower sound speed radiates more.
- **Cold intake (343 m/s) against a 500 °C tailpipe (545 m/s, γ 1.34): +4.0 dB** (derived: 20 log(545 ÷ 343)).
- End correction:
  - 0.6133 a unflanged without flow (Levine and Schwinger; tool).
  - With mean flow it falls to **0.19 a at low Strouhal** and returns to 0.61 a at high Strouhal (Peters, Hirschberg et
    al., JFM 1993, measured).
  - A horn (bellmouth) end behaves similarly, but **with flow a horn can act as a sound source** over a critical
    Strouhal range.
  - For a 50 mm (2 in) mouth, the drop from 0.61 a to 0.19 a moves a 300 mm (11.8 in) runner's quarter-wave from about
    272 to 281 Hz (derived: 343 ÷ (4 × 0.3153) and 343 ÷ (4 × 0.3048)), only about 3.5 %.
- Open-end reflection **falls with inflow** and rises with coaxial external flow (Cranfield thesis abstract).
- Directivity of an orifice rig: 8–15 dB(A) more to the front than to the rear, about 8 dB(A) less to the side (Braun,
  Walsh, Horner; engine-noise brief).
- Fuel in the runner (carburettor, port injection on the stack) lowers the sound speed by about **10 %** (Cranfield
  abstract), so it tunes about 10 % lower.

**Resonators OEMs add (tunings found)**

| Who | Device | Tuning | Source |
|---|---|---|---|
| Ford V6 (3.0 L) | Helmholtz on the intake pipe | 89 Hz (3rd order at 1,780 RPM); > 40 dB on that order | Selamet et al. 2001 |
| Hanyang study car | main + auxiliary Helmholtz | 87 and 75 Hz | Oh and Han 1997 |
| Honda coupe | branch | 195 Hz | Iwai et al. 2002 |
| Malaysian 1.6 L study | quarter-waves | 300, 360, 380, 500 Hz | Dahlan et al. 2019 |
| Honda NSX 2016 | Intake Sound Control pipes L1–L3 | quarter-waves on 450 Hz, valve-switched 0–90° by RPM and pedal | Eich, Cox, Yanagase 2017 |
| Air cleaner patent | chamber + passage | 300–700 Hz, up to about 5 dB(A) | US 7,441,532 |
| Herschel–Quincke on a turbo intake | HQ tube | TL 7.5 dB; 15.5 with one quarter-wave; 23.5 with two | Pai 2015 (secondary) |

Quarter-wave lengths for reference (derived, L = c ÷ 4f, before end correction):

| f | L |
|---|---|
| 195 Hz | 440 mm (17.3 in) |
| 300 Hz | 286 mm (11.3 in) |
| 350 Hz | 245 mm (9.6 in) |
| 400 Hz | 214 mm (8.4 in) |
| 450 Hz | 191 mm (7.5 in) |
| 500 Hz | 172 mm (6.8 in) |

**Sound generators routed to the cabin**

- **Ford Focus ST (2012):** a composite "paddle" on the intake manifold vibrates with the pulses. It amplifies
  **200–450 Hz**, with an electronic valve mapped by RPM, pedal and gear: more in low gears, less at part throttle.
  Ford says the turbo absorbs much of the sound. Maker's claim.
- **Mann+Hummel (earlier Focus ST, Volvo 2.5 T5):** four chambers and a spring-mass flap ahead of the throttle, with a
  sound pipe through the bulkhead. Little effect outside; aimed at the driver. Maker's claim.
- **Mazda ND MX-5 ISE:** **300–400 Hz**, now opened through the dash panel straight into the cabin for a more direct
  response to the pedal. Mazda Tech. Rev. 2015, verified.
- **MAHLE Sound Creator (Subaru BRZ):** no numbers (Toyota Times).
- **Yamaha MT-09 (2024):** a passage from the top of the airbox to two grilles facing the rider. The tank wall between
  them is tuned to absorb some frequencies and pass others. No numbers (MCN; maker's description).
- **Lexus LFA:** intake sound with a structure centred on 250 Hz at 3,000 RPM and 500 Hz at 6,000 RPM (firing order 5;
  derived), piped to the cabin through a duct with a 500 Hz resonance. Half orders were added on the intake side at
  high RPM (Toyota Times no. 4; Yamaha statement from the target-sounds brief).

**Turbo compressor**

- **Blocks the valve pulses:**
  - The compressor suppresses intake-valve pulsations; its housing acts as a small reactive silencer (Pai 2015, stated,
    no dB).
  - Honda NSX: the twin-turbo removed **about 15 dB(A)** in the combustion-noise range during acceleration, which is why
    Honda added the 450 Hz sound pipes.
  - Compressor TL (Tiikoja, TalTech 2014):
    - nearly flat and set by losses at ka below about 0.2, rising with mass flow;
    - rising between ka 0.2 and 0.35 (the inner volume acts as an expansion chamber);
    - peaks above that from wastegate cavities and blade paths. Levels in figures only.
- **Its own noise** (Pai 2015 and ICSV22):
  - whoosh, broadband, about **1.5–3 kHz**;
  - constant tone 0.5–1 kHz;
  - unbalance whistle 1.2–4.5 kHz;
  - rotating noise up to about 13 kHz on trucks;
  - blade-pass frequency = blades × RPM ÷ 60 (Tiikoja);
  - rig surge peak at **3,250 Hz**;
  - a cross-ribbed pipe cut surge noise **116 → 106 dB**;
  - lagging the intake cut 4.5 dB(A); a 50 % thicker compressor outlet hose cut 1.5 dB(A) (Evans et al., secondary).
- Compressor noise travelling upstream to the mouth is **not** reduced by the charge-air cooler, but the cooler does
  reduce it downstream (Knutsson). The cooler's measured TL is up to about 14 dB at 0–1,600 Hz and rises with flow.

---

## 3. Sound design by intake: published OEM practice

- **Honda coupe, 2002** (verified; the clearest case with numbers):
  - Target: the interior sound's strongest order is the 3rd; the 3rd-order intake noise at high RPM should be **about
    20 dB above the sedan's**. Result: about 20 dB, met.
  - How:
    - the intake mouth moved from the front-left of the engine bay to the **left front fender**, which has higher
      airborne transfer to the cabin at 100–300 Hz;
    - the tube went from 80 × 1,000 mm with a 7 L resonator and branches to 90 × 700 mm with one 195 Hz branch;
    - same engine, air cleaner and airflow tube.
  - Method: work backwards from the target interior sound through the orifice-to-cabin transfer to the intake level
    needed.
- **Honda NSX, 2017:**
  - Intake orifice directly behind the driver's head.
  - Intake Sound Control: valve-switched quarter-wave pipes on 450 Hz, the "guttural" resonance of the first NSX.
  - Active sound adds orders 1.5 and 3 (low-RPM power) and 3.5 and 4.5 (high-RPM "shrill").
  - An order counts as audible when it is **within 7 dB(A)** of the overall A-weighted cabin level.
  - Maker's paper, verified.
- **Honda Prelude, 2025:** a four's even orders (2, 4, 6) come out easily and sound harmonic. For a "last push" near the
  redline, the team mixed in orders a four rarely makes, through Active Sound Control speakers. Maker's description, no
  numbers.
- **FEV, Internoise 96:** an intake change lowered the 500 Hz octave over the whole range and **raised the 250 Hz octave
  above 4,000 RPM**, for a "more powerful" character. Synthesis tools then shape up to 20 orders. Verified, no dB.
- **Mazda ND MX-5, 2015:**
  - low RPM "light" from the exhaust;
  - mid RPM "pulsing" from the rear differential mount (350 Hz);
  - high RPM "extended" from the intake (ISE 300–400 Hz).
- **Bikes:**
  - Lu and Jen, 400 cc single: target **+6 to +10 dB on orders 1 and 2 of both intake and exhaust**.
  - Kawasaki tuned an inline-four airbox for the rider's sound and found that the exhaust layout changes intake
    pulsation during overlap (SAE 2013-32-9164, abstract).
- **LFA:** intake equal-length; intake sound piped in; half orders added on the intake side at high RPM; solid orders
  1–3.

**Which orders are boosted, summarised (derived from the above)**

- Cars: the **firing order and its 2nd harmonic** in the **200–500 Hz** band, rising with RPM. Examples: Honda's order 3
  on a V6; Mazda's 300–400 Hz on a four (orders about 3–5 over 4,500–6,000 RPM; derived: 300 × 60 ÷ 6,000 = 3, 400 × 60 ÷ 4,500 = 5.3).
- Half orders are added at high RPM only (LFA, NSX active sound).
- Bikes: **orders 1 and 2** on a single.

**ITB "bark" in measured terms.** No measurement. The physics account is in section 1 (no plenum or box loss, per-cylinder
mouths, lower inflow reflection, flow-excited bellmouth).

**Trumpet length and box volume:**

- Trumpet length moves the runner's closed-valve ringing and its quarter-wave. That is the frequency of the formant,
  not its level.
- On a four with two 40 mm Dellorto carburettors, 60 against 240 mm (2.4 against 9.4 in) trumpets changed the
  valve-opening depression at 5,750 RPM from 0.4 to 0.6 bar (Lešnik et al. 2017; power study, no sound).
- Box volume sets f_H (section 2).

---

## 4. Relative contribution by listening position

| Position / case | Intake share | Source |
|---|---|---|
| Car pass-by, 7.5 m (24.6 ft), Honda example | 2 % of energy (−17 dB re total) | Kitahara et al. 2002 |
| Car pass-by ranking | engine > tyre/road > exhaust; intake named among the four main sources, no split | Braun et al. (engine-noise brief) |
| Car cabin | up to 11 % of the cabin level (Pricken, secondary via Novak); sporty coupe +20 dB on order 3 by design | Novak 2005; Honda 2002 |
| Mid-engine car (NSX), cabin | orifice behind the head; turbo −15 dB(A); 450 Hz pipes added back | Honda 2017 |
| Heavy truck, 50 ft (15 m) | intake 75 dB(A) against exhaust 85 | TRB SR 152 |
| 125 cc MX bike, sound power | intake 111 dB(A) against silencer 123; intake dominant below 500 Hz | Astrup |
| 400 cc single, run-up | intake dominant up to about 125 Hz | Lu and Jen 2014 |
| 900 cc bike, urban pass-by | intake + exhaust −6 dB at source → −2.0 dB at the meter | ACEM 2018 |
| Rider's ear | Yamaha and Kawasaki tune the airbox for the rider; no split | MCN 2023, SAE 2013-32-9164 |

**Reading (derived):**

- Behind a car or at a pass-by microphone the intake is small: 2 % of the energy at 7.5 m (24.6 ft), and the body
  shields it from the rear.
- In the cabin of a front-engined car it is the designed half of the sound.
- On a bike at the rider's ear, the airbox under the tank is often closer than the tip and dominates below about
  125–500 Hz.

---

## 5. For the owner's work: design levers ranked by audible effect

| Rank | Lever | Evidence | Size of effect |
|---|---|---|---|
| 1 | Where the mouth is, relative to the listener | Honda +20 dB on order 3 (with tube changes); front-to-rear directivity 8–15 dB(A) | 10–20 dB |
| 2 | Turbo or not | NSX −15 dB(A) | about 15 dB(A) |
| 3 | Box or plenum present, or bare stacks or filter | plenum about 12 dB off resonance; box Helmholtz low-pass above f_H | about 10 dB off resonance, 0 near it |
| 4 | Side branch or Helmholtz on one tone | Selamet > 40 dB on that order at the tuned RPM; can be negative off tune | narrow band |
| 5 | Snorkel or tube diameter and length | smaller section = more reduction (Kia); sets f_H and the tube modes | moves tones; level unquantified |
| 6 | Throttle opening | transparent above 5°; source weaker at low MAP (amplitude one third at a low-torque point) | about 10 dB idle to WOT |
| 7 | Filter element | > 5 dB at the box's first mode only; matters above 500 Hz | small |
| 8 | Trumpet length | moves the formant frequency; no level data | frequency |

**Applied to his work:**

- **3D-printed intakes on a car (single throttle):** the mouth position and the tube are the levers. Keep a branch or
  resonator if drone is a problem.
- **Parallel-twin bike with an airbox:** the box Helmholtz (f_H) and any rider-facing passage set what he hears.
  - The 270° twin's order 1.5 and 2.5 come through both pipe and box.
  - Example (derived): order 2 at 10,000 RPM is 333 Hz, inside the 200–500 Hz "sporty" band.
- **V8 with one throttle:** the zip tube and box. An open cone under the hood gives the 40–160 Hz rise that the CAI
  makers report.
- **ITB builds:** expect the intake to rival the exhaust at the driver. A box around the stacks is the only big quieting
  lever (about 12 dB off resonance).

**What to record to separate intake from exhaust**

- **Mics:**
  - Intake mic **100 mm (4 in)** from the snorkel or filter mouth, at **45°** to its axis: Oh and Han used 45° and
    0.1 m; Knutsson, Novak and Dahlan used 100 mm / 10 cm on axis or in front.
  - Exhaust mic **0.5 m (20 in) at 45°** from the tip (Lu and Jen; the ISO 5130 style the tool already uses).
  - A third mic at the listening position (rider's helmet or driver's ear) if possible. Record all at once.
- **Throttle:**
  - Steps at fixed RPM: 25, 50, 75 and 100 % on a dyno or uphill in gear.
  - Plus a slow WOT run-up and a snap.
- **"Muffle one source" pass (Lu and Jen method):**
  - Duct the intake away through an extra silencer, or wrap the airbox in fibrous material and insulation, and record
    again. Then do the reverse with a temporary large silencer on the tip.
  - The level change at the listening position, order by order, is that source's share.
  - Caution: a long hose on the intake mouth changes its tuning, so use a big box or silencer close to the mouth rather
    than a long duct.
- **Analysis:**
  - Orders by RPM tracking.
  - An order is "intake" where the intake mic leads the exhaust mic by more than its usual offset and drops in the
    muffled-intake pass.
  - Compare against the tool's mouth prediction (cold-air radiation, section 2).
- **Do not trust a phone mic below about 60 Hz** (motorcycle brief).

---

## 6. What the tool should change

### 6.1 Model additions

1. **Intake mouth radiation in playback** (new feature, L):
   - p_mouth(t) comes from the solver's first intake node (native: the `openEnd` boundary; OpenWAM: the `ins_intake = 1`
     column).
   - Radiate with the open-end law, using **c and ρ of the intake air**.
   - Per-listener gain: directivity from the Braun et al. table; body shielding "off behind a car" (unsourced amount;
     keep the caption).
   - Mix with the exhaust.
2. **Box low-pass and filter loss** (S): one Helmholtz + expansion chamber from `boxV`, `snd` and `snl`, plus a 5 dB
   resistive loss at the box's first mode for paper, and none for foam or cotton until data exists.
3. **Throttle neck** (M): the acoustic length is 0.25 × L_E from the Harrison geometry
   (L_E(θ): 24.1, 22.3, 17.1, 12.6, 6.2, 2.1, 0 mm at 90, 67.5, 45, 30, 15, 5, 0° for a 38 mm bore).
   - Scale this table by bore. Treating it as linear in bore is an assumption.
   - Above 5° it hardly changes the resonances. Use it mainly near idle and on overrun.
4. **Turbo option** (S): when a compressor sits between the mouth and the valves, apply −15 dB(A) to the valve source.
   Add an optional whoosh band at 1.5–3 kHz with a "maker's anchor, not a level" caption.
5. **ITB mode** (M): one mouth per runner, each radiating at its own position, with no plenum loss.
   - The flow-excited bellmouth source is **not** modelled: Peters gives no level.

### 6.2 New inputs

- **Mouth location:** engine bay / fender or bumper / behind the seats / under the tank / open stacks.
- **Filter type:** paper / foam / oiled cotton / none.
- **Compressor upstream:** yes or no.
- **Throttle type for sound:** single / ITB / carburettor (carb: sound speed −10 % in the runner when wet).
- **Rider-facing passage:** yes or no (MT-09 style).
- Airbox volume and snorkel length and diameter already exist (`boxV`, `snd`, `snl`).

### 6.3 Targets in the target-sound feature

Add an "intake" row per target:

- Sporty car: firing order + 2nd harmonic, 200–500 Hz band, rising with RPM. Reference points: 250 Hz at 3,000 and
  500 Hz at 6,000 (LFA), 300–400 Hz (MX-5), 450 Hz (NSX), 200–450 Hz (Focus ST). Orders count only within 7 dB(A) of
  the overall level.
- Sporty bike: orders 1 and 2 +6–10 dB.
- "Powerful" (FEV): 250 Hz octave up above 4,000 RPM, 500 Hz octave down.

### 6.4 Validation cases (JSON in `validation/intake-sound/intake_sound_cases.json`)

1. **Honda coupe against sedan:** two intake tubes (dimensions above). Expect order 3 at high RPM about +20 dB for the
   coupe at the cabin (the transfer path is the unknown; check the trend and the 195 Hz branch).
2. **Selamet V6 89 Hz resonator:** > 40 dB on order 3 at 1,780 RPM in the pipe; negative near 1,000 RPM; within 4 dB
   at 3,000.
3. **Harrison and Dunkley racing single:**
   - geometry above; dominant harmonic 4 at 13,000 and 3 at 7,000;
   - closed-valve ringing 600–690 Hz at 13,000;
   - plenum about 12 dB off resonance.
4. **Harrison throttle table:** the resonant frequencies must not move above 5° open.
5. **Knutsson filter:** about 5 dB extra at the box's first mode (about 350 Hz).
6. **NSX:** quarter-wave pipes on 450 Hz (lengths about 191 mm / 7.5 in before end correction; derived); turbo −15 dB(A).
7. **Box Helmholtz table** (section 2): the tool's `res[0]` for these inputs must match within 1 Hz.

---

## 7. What I could not find or verify (this pass)

- An open measured airbox / open filter / ITB / carburettor orifice spectrum on one engine. Knutsson's thesis is now
  open, but it covers one engine and has its levels in plots. van der Walt (ISVR 2002) was not retried after the earlier
  403.
- Filter TL by element type: foam and oiled cotton not found; Kang and Ih numbers are not in their abstracts. *(Pass 2: paper media data and frequency behaviour found, P2-3. Foam and cotton still open.)*
- ITB "bark" or bellmouth flow-noise levels in dB.
- Aftermarket cold-air-intake sound in dB (Mishimoto, SubiSpeed and forum tests have charts or videos only;
  upownersclub and s14net pages failed). *(Pass 2: partly closed. Golf R aftermarket intake gave +2 dB(A) on a regulation pass-by, P2-1. No spectrum.)*
- Rider's-ear intake/exhaust split on a big bike: Kawasaki SAE 2013-32-9164, abstract only; MCN and HEAD acoustics give
  no numbers. *(Pass 2: the split is still open, but wind dominates above 60–70 km/h, P2-4.)*
- Car airbox volume against displacement: no open OEM figure. *(Pass 2: bikes only, 7.4× and 8.6×, P2-2. Cars still open.)*
- A numeric body-shielding loss for a front intake heard from behind.
- Compressor TL in dB (figures only, Tiikoja); Pai's compressor-blocking statement has no dB. *(Pass 2: still open; compressor tone formulas and inlet-shape effects added, P2-5.)*
- Inflow-specific reflection coefficient values: Peters et al. abstract only; the Cranfield racing-intake thesis gives
  only qualitative results (no PDF link on the record).
- Novak's fired orifice levels (his tests were motored).
- ~~Racing Beat Miata intake shootout: not on the fetch allowlist this session, not retrieved.~~ (Pass 2: retrieved; no sound data.)

---

## Sources opened this pass (author, title, year, URL)

1. M. Knutsson, Modelling of IC-engine intake noise, doctoral thesis, KTH, 2009. https://kth.diva-portal.org/smash/get/diva2:219077/FULLTEXT01
2. M. F. Harrison, I. De Soto, P. L. Rubio Unzueta, A linear acoustic model for multi-cylinder IC engine intake manifolds including the effects of the intake throttle, JSV 278, 2004. https://core.ac.uk/download/137264.pdf (record: https://dspace.lib.cranfield.ac.uk/items/ffc863f1-3bf9-4a0d-81ba-ba6e27d087c8/full)
3. M. F. Harrison, A. Dunkley, The acoustics of racing engine intake systems, JSV 271, 2004. https://core.ac.uk/download/137278.pdf (record: https://dspace.lib.cranfield.ac.uk/items/ec6ed945-2a48-4e85-aca5-c8975afe0414/full)
4. M. F. Harrison, P. T. Stanev, Measuring wave dynamics in IC engine intake systems, JSV 269, 2004. https://core.ac.uk/download/137277.pdf
5. M. F. Harrison, R. Perez Arenas, A hybrid boundary for the prediction of intake wave dynamics in IC engines, JSV 270, 2004. https://core.ac.uk/download/137294.pdf
6. Intake acoustics of naturally aspirated racing engines, Cranfield thesis record (abstract). https://dspace.lib.cranfield.ac.uk/items/5211e261-092a-447e-bf3c-88a74642a5f4
7. M. Iwai et al., Development of interior sound for a medium coupe using sportiness as an objective evaluation index, Honda R&D Tech. Rev. 14-2, 2002. https://global.honda/jp/technical-review/PDF/014-2/014-2_175.pdf (record: https://global.honda/en/technical-review/papers/10003482/)
8. S. Eich, J. Cox, H. Yanagase, Development of sports car sound for hybrid super sports cars, Honda R&D Tech. Rev., 2017. https://global.honda/en/technical-review/PDF/029-1/29-1_74e.pdf
9. J. Kitahara, J. Ray, M. Pafumi, Development of pass-by noise analysis technology with utilization of engine control data, Honda R&D Tech. Rev. 14-2, 2002. https://global.honda/jp/technical-review/PDF/014-2/014-2_189.pdf
10. M. Iwai et al., Modeling method for simulating acoustic attenuation of intake systems, Honda R&D Tech. Rev. 8, 1996. https://global.honda/jp/technical-review/PDF/008/008_115.pdf
11. J. Yamagishi, T. Wakamatsu, Visualization of air current when noise occurs with throttle rapidly opening, Honda R&D Tech. Rev., 2012. https://global.honda/en/technical-review/PDF/024-1/024-1_65e.pdf
12. H. Itoh et al., Establishment of method for analyzing radiation noise in intake system, Honda R&D Tech. Rev. 16-1, 2004 (abstract page). https://global.honda/en/technical-review/papers/10003063/
13. H. Yokota et al., Development of horizontally-opposed six-cylinder engine for 2018 Gold Wing, Honda R&D Tech. Rev. 30-2, 2018. https://global.honda/jp/technical-review/PDF/030-2/30-2_15.pdf
14. H. Horikawa et al., Prediction technology of output power and intake-exhaust noise using 1D simulation for small-displacement motorcycles, Honda R&D Tech. Rev. 22-2, 2010 (re-opened). https://global.honda/en/technical-review/PDF/022-2/22-2_158e.pdf
15. Honda, PRELUDE sound development story, 2025. https://www.honda.co.jp/sportscar/prelude_sound/?from=global_JMS2025
16. Mazda, Mazda Technical Review 2015 no. 21 (ND MX-5 powertrain and sound). https://www.mazda.com/contentassets/c8bdee142bcb4b3b8da1a0f9b4a46785/files/2015_no021.pdf
17. Toyota Times, Sound series no. 2 (Subaru BRZ Sound Creator). https://toyotatimes.jp/en/series/sound/002.html
18. Toyota Times, Sound series no. 4 (Lexus LFA). https://toyotatimes.jp/en/series/sound/004_1.html
19. Ford, The sound of science (Focus ST sound symposer), press release, 2012. https://ophelia.sdsu.edu:8443/ford/06-03-2012/news-center/press-releases-detail/pr-the-sound-of-science2658-ford-36499.html
20. WardsAuto, Mann+Hummel tweaks turbo whistle. https://www.wardsauto.com/news/archive-wards-mann-hummel-tweaks-turbo-whistle/768700/
21. Motorcycle News, Yamaha MT-09 gets an air intake amplifier, 2023. https://motorcyclenews.com/news/new-tech/2023/december/yamaha-mt-09-gets-air-intake-amplifier
22. A. V. Pai, Air induction noise investigation during turbocharger surge events in petrol engines, PhD, Loughborough, 2015. https://repository.lboro.ac.uk/articles/Air_induction_noise_investigation_during_turbocharger_surge_events_in_petrol_engines/9219035/files/16795913.pdf
23. A. V. Pai, S. Walsh, D. O'Boy, R. Chen, Turbocharger surge noise measurement and solution using experimental techniques, ICSV22, 2015. https://core.ac.uk/download/288375143.pdf
24. H. Tiikoja, Experimental acoustic characterization of automotive inlet and exhaust system, PhD, TalTech, 2014. https://digikogu.taltech.ee/en/Download/f817b3ba-f185-4a4d-aeff-f059e315c995
25. H. Tiikoja, CCGEx poster, 2012. https://www.ccgex.kth.se/polopoly_fs/1.386107!/Menu/general/column-content/attachment/Heiki%20Tiikoja%20CCGEx%20Poster%202012.pdf
26. M. C. A. M. Peters, A. Hirschberg, A. J. Reijnen, A. P. J. Wijnands, Damping and reflection coefficient measurements for an open pipe at low Mach and low Helmholtz numbers, JFM, 1993 (abstract). https://core-prod.cambridgecore.org/core/journals/journal-of-fluid-mechanics/article/damping-and-reflection-coefficient-measurements-for-an-open-pipe-at-low-mach-and-low-helmholtz-numbers/176F64F8EDC5D7B2E8C2777D6FAA6FE2
27. C. Novak, Implementation of manifold bridge tuning for noise control of an automotive intake system, PhD, Windsor, 2005. https://core.ac.uk/download/72776269.pdf
28. A. Selamet, V. Kothamasu, J. M. Novak, Insertion loss of a Helmholtz resonator in the intake system of IC engines, Applied Acoustics 62, 2001 (re-opened). https://www.mustang6g.com/forums/attachments/helmholtz-resonator-pdf.735891/
29. J.-E. Oh, K.-H. Han, A design technique for reducing the intake noise of a vehicle, ICSV5, 1997. https://www.acoustics.asn.au/conference_proceedings/ICSVS-1997/pdf/scan/sv970168.pdf
30. M. Alt, M. Wilhelm, T. Wagner (FEV), Composition of characteristic vehicle interior sound, Internoise 96. https://www.ioa.org.uk/system/files/proceedings/n_alt_m_wilhelm_t_wagner_composition_of_characteristic_vehicle_interior_sound_-_development_process_with_r.pdf
31. M.-H. Lu, M. U. Jen, Target setting and source contribution for sound quality of a motorcycle, Inter-noise 2014 (re-opened). https://www.acoustics.asn.au/conference_proceedings/INTERNOISE2014/papers/p70.pdf
32. T. Astrup, Reduction of noise from a 125 cc moto-cross motorcycle, IOA (re-opened). https://www.ioa.org.uk/system/files/publications/T%20ASTRUP%20REDUCTION%20OF%20NOISE%20FROM%20A%20125%20CC%20MOTO-CROSS%20MOTORCYCLE.pdf
33. ACEM, Sound level Euro 5 (EC study comments), 2018. https://circabc.europa.eu/sd/a/53ceb694-c86a-4217-a045-f90ea7c6147c/Sound%20Level%20Euro%205_ACEM_14Mar2018.pdf
34. A. A. Dahlan et al., Acoustic study of an air intake system of an SI engine using a 1-D approach, IJAME 16(1), 2019 (re-opened for dimensions). https://journal.ump.edu.my/ijame/article/download/257/298
35. O. Kwon, J. Song, A theoretical and experimental study of the intake noise of a passenger car, Internoise 96 (re-opened). https://www.ioa.org.uk/system/files/proceedings/o_kwon_j_song_a_theoretical_and_experimental_study_of_the_intake_noise_of_a_passenger_car.pdf
36. J.-H. Kang, J.-G. Ih, Acoustical characteristics of air filter in the engine intake system, KSNVE 2005 (abstract). https://koreascience.or.kr/article/CFKO200534513454350.page?lang=en
37. J.-G. Ih, J.-H. Kang, Acoustic modeling of an air cleaner filter in the engine intake system, KSNVE 2006 (abstract). https://koreascience.kr/article/CFKO200629734094822.page?lang=ko
38. US 7,441,532, Four-stroke internal combustion engine having reduced noise emissions (air cleaner chamber 300–700 Hz). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7441532
39. Mishimoto, 2008+ WRX/STI intake part 5: sound testing, 2014. https://www.mishimoto.com/engineering/2014/02/2008-subaru-wrxsti-performance-air-intake-part-5-sound-testing
40. Mishimoto, BMW E46 intake R&D part 2, 2015. https://www.mishimoto.com/engineering/2015/05/bmw-e46-3-series-intake-system-rd-part-2-power-and-sound-testing
41. Mishimoto, ND Miata stock intake review, 2015. https://www.mishimoto.com/engineering/2015/10/the-2016-miata-intake-part-1-stock-system-review
42. L. Lešnik et al., The optimization of a race car intake system, JET 10(3), 2017. https://www.fe.um.si/images/jet/oktober-2017/01-poglavje-JET-oktober-2017.pdf
43. D. Thompson, Trail bike exhaust noise, ICA 2010 (no intake data). https://www.acoustics.asn.au/conference_proceedings/ICA2010/cdrom-ICA2010/papers/p437.pdf
44. M. S. Ozer et al., A study on noise source localization in motorcycles, Inter-noise 2017 (no intake data). https://eprints.whiterose.ac.uk/192121/1/A%20study%20on%20noise%20source%20localization%20in%20motorcycles.pdf
45. Canadian Audiologist, The sound of a motorcycle: three points of view, 2022. https://canadianaudiologist.ca/the-sound-of-a-motorcyclethree-points-of-view/?output=pdf
46. HEAD acoustics, Sound on the move (motorcycle testing). https://www.head-acoustics.com/technology-focus/sound-on-the-move-unique-solutions-for-motorcycle-acoustic-testing/
47. P. O. A. L. Davies, M. F. Harrison, Hybrid systems for IC engine breathing noise synthesis, Proc. IOA 15(3), 1993 (methods only). https://www.ioa.org.uk/system/files/publications/POAL%20DAVIES%20MF%20HARRISON%20HYBRID%20SYSTEMS%20FOR%20I.C.%20ENGINE%20BREATHING%20NOISE%20SYNTHESIS.pdf
48. M. F. Harrison, Intake and exhaust modelling, Proc. IOA 15(1), 1993 (no levels). https://www.ioa.org.uk/system/files/publications/MF%20HARRISON%20INTAKE%20AND%20EXHAUST%20MODELLING.pdf

Opened with no usable content: Honda CB350 2022 review; Yamaha Technical Review TR48 and foreword 47ts00; Tokai Univ.
duct paper; Siano et al. ICSV26 (engine covers); OSU J60 (exhaust only); eng-tips airbox thread; SubiSpeed WRX
shootout; CivicXI Tegiwa thread; KAIST record (JavaScript). Failed: eeworld (WAF), upownersclub, s14net, ResearchGate,
pan.pl (browser check), Honda Australia (bot check), Racing Beat (not allowlisted).

---

## Follow-up 2026-11-23 pass 2

Data: `validation/intake-sound/intake_sound_pass2.json` (new) and two cases appended to `intake_sound_cases.json`.
Tags as above.

### Summary for the fabricator (pass 2)

**What was found.** Still no open source puts airbox, open cone, ITBs and carburettors on one engine with dB numbers. The
nearest new hard number is a **type-approval-style pass-by of an aftermarket intake**. TÜV SÜD measured a VW Golf R
(221 kW 2.0 T) with a larger-bore aftermarket intake module and the factory exhaust at **74 dB(A) against the 72 dB(A)
type-approval value (+2 dB(A))**. The stationary level did not change, and the increase was heard only as intake noise at
full-load acceleration. Makers give airbox sizes for two big bikes: about **7.4× and 8.6× the displacement** (KTM 1390:
10 L; Hayabusa: 11.5 L). An automotive paper filter box: 7.7 L (470 cu in), resonance about 400 Hz. The paper element
matters only above about 350 Hz. Its media data are now numbers a model can use: 0.3 mm thick, permeability 10⁻¹² m². A helmet-noise study
shows wind noise overtakes the bike's own noise above **60–70 km/h (35–45 mph)**. So the intake-versus-exhaust
split at the rider's ear only matters at low speed and standing still. An anechoic compressor study gives tone formulas and how inlet
shape changes compressor noise (tapered +3 dB, reservoir −2 to −4 dB).

**Ranked changes to the tool (pass 2)**

| # | Change | Type | Evidence | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **Rider's-ear listener: add a wind-noise floor.** Use 78–90 dB(A) at 48 km/h (30 mph), +15.5 dB per doubling of speed above 25 m/s (56 mph), with energy peaking at 300–400 Hz. Show "wind dominates" above 60–70 km/h (35–45 mph) so the intake/exhaust split is judged at low speed. | new feature (small) | Lower et al. 1994 (verified) | High for bikes: stops the tool overstating intake and exhaust detail at speed | S |
| 2 | **Validation anchor for an aftermarket intake**: +2 dB(A) on a regulation pass-by at 7.5 m (Golf R, full-load acceleration, factory exhaust). Stationary unchanged. The intake-mouth source should move the full-load pass-by by about +2 dB(A) when a bigger, straighter intake replaces a stock box on a turbo four. | new data | UBA 2022 (TÜV SÜD measurement, verified) | Medium: the first measured exterior number for an aftermarket intake | S |
| 3 | **Airbox default size for bikes**: volume ≈ 7–9 × displacement for big sport bikes (KTM 1390: 7.4×; Hayabusa: 8.6×). Use it to seed the Helmholtz airbox when the owner leaves volume blank, and show "typical 7–9×; check yours". No open car figure was found. | new data | maker statements (ratio derived) | Medium | S |
| 4 | **Filter element model (paper)**: resistive layer R = μh/q = 5,580 Pa·s/m per unit flat area (h = 0.3 mm, q = 10⁻¹² m²; derived). Divide by the pleated area ratio. Effect: nothing below about 350 Hz, damps the box resonance, small TL gain above 450 Hz. Foam and oiled cotton are still unknown. | new data | Veerababu et al. 2023 | Low to medium | S |
| 5 | **Compressor tones** (the tool already shows shaft and blade-pass frequencies; add the rest): BPF = N·z/60 (z = main blades) and rotation order = N/60. Example: 160,000 RPM with 6 blades gives 16 kHz and 2.67 kHz. Inlet shape: a tapered inlet before the compressor adds about +3 dB orifice noise near surge (plane-wave part about +10 dB). A reservoir or plenum takes −2 dB at the orifice and up to −4 dB radiated. A 90° elbow is about neutral. | new data + caption | Broatch et al. 2018 (anechoic rig, verified) | Low to medium (turbo builds, charge-pipe layout) | S |
| 6 | **Validation cases**: filter box (frequencies only) and compressor tones (JSON). | new data | as listed | Medium | S |

### P2-1. Aftermarket intake measured on a regulation test (verified)
UBA TEXTE 116/2022, section 4.1, measured by TÜV SÜD. The car is a VW Golf R (221 kW, 2.0 L turbo) with an aftermarket intake module
(larger duct diameter, fewer bends) and the factory exhaust. The test is UN R51.02 pass-by in drive range D, standard mode. Measured
74.2 / 74.8 dB(A) on the left and 75.1 / 75.0 dB(A) on the right. After the 1 dB(A) tolerance the result is 74 dB(A), against 72 dB(A) in the type approval
and a 74 dB(A) limit. The stationary level did not rise, and the drive modes made no difference. The authors heard the increase only as louder
intake noise during full-load acceleration. Duct sizes are not given, so this is a level anchor and not a geometry case.

### P2-2. Airbox volume against displacement (maker statements; ratios derived)
| Vehicle | Displacement | Airbox | Ratio |
|---|---|---|---|
| KTM 1390 Super Duke R (2024) | 1,350 cc | about 10 L (610 cu in) | 7.4 |
| Suzuki Hayabusa (2026 page) | 1,340 cc | 11.5 L (702 cu in) | 8.6 |
| Car paper-filter box (Veerababu et al.; engine not stated) | – | 7.7 L (470 cu in) | – |

Suzuki also says the stiffer airbox lid and simpler inside "enhance the intake air sound quality" (maker's claim, no data).
Honda's CBR1000RR-R release gives 52 mm (2.05 in) throttle bodies and a filter 25 % larger, but no volume. No open
car airbox-to-displacement figure was found. A forum rule of thumb exists but was not used.

### P2-3. Filter element (paper) in numbers
Veerababu et al. (IJAV 2023) measured a 7.7 L box with a maximum diameter of 195 mm (7.68 in) in an impedance tube, without flow.
The pleated paper element has 119 pleats, thickness 0.3 mm and permeability 1 × 10⁻¹² m². Inlet cone 15 → 35 mm radius over 65 mm,
outlet cone 30 → 15 mm over 68 mm. Results: the box resonance is about 400 Hz. The element has a negligible effect below about 350 Hz. It acts as
a damper on the 350–450 Hz TL peak and gives a moderate TL increase above 450 Hz. The plane-wave model holds to about 1,080 Hz. TL values in dB are
in plots only. Derived: flat-sheet flow resistance R = μh/q = 1.86×10⁻⁵ × 3×10⁻⁴ / 10⁻¹² = 5,580 Pa·s/m. This agrees with
pass 1 (Knutsson: more than 5 dB only near the box's first resonance; Kia: matters above 500 Hz).

### P2-4. Rider's ear: when intake and exhaust stop mattering (verified)
Lower, Hurst, Claughton and Thomas (Proc. IOA 1994) measured under helmets on BMW K100 and K1100LT motorcycles.
Aerodynamic noise exceeds the bike's own noise above about **60–70 km/h (35–45 mph)**. On the open road they measured 78–90 dB(A) at 13 m/s
(48 km/h, 30 mph) and 114–116 dB(A) at 54 m/s (193 km/h, 120 mph), about +15.5 dB per doubling of speed above 25 m/s (90 km/h). The A-weighted
level is dominated by 300–400 Hz, which is also where intake and exhaust orders sit at mid RPM. Riding position changes it by
4–9 dB. The paper does not split engine, intake and exhaust. For the tool: the rider's-ear mix should add a wind floor that depends on speed.
The intake share proposed in pass 1 should be judged at standstill and at low speed.

### P2-5. Compressor inlet (verified, anechoic gas stand)
Broatch et al. (IJER 2018) tested a passenger-car turbo compressor at 160,000 RPM with 6 main blades. The orifice mic was 10 mm (0.4 in)
from the inlet, plus 4 radiated-noise mics. The BPF is 16 kHz and the rotation order 2.67 kHz. Near surge the tapered inlet reached 128 dB at the orifice,
3 dB above the straight duct, with its plane-wave content about 10 dB higher. The reservoir inlet reduced orifice noise by 2 dB and radiated
noise by up to 4 dB. The 90° sharp elbow was practically neutral, or −2 dB at one condition. The companion paper (Exp. Therm. Fluid Sci.
2018) collects whoosh bands from earlier work: 0.8–2 kHz and 4–12 kHz, and 1–2 kHz and 5–7 kHz in another study (secondary). For the tool: add these
as compressor bands next to pass 1's whoosh and whistle bands. Placing a small plenum just ahead of the compressor is a −2 to −4 dB lever.
Compressor TL in dB is still not available (KTH/SAE papers are paywalled, abstracts carry no numbers).

### What the tool does today (pass 2)
`web/index.html` has an intake-type selector ("Open air (individual runners, or a big airbox)" / plenum), the Helmholtz airbox
note and the airbox/open-filter/ITB loudness-order text from pass 1. No rider's-ear wind floor was found (grep "wind noise": none). A turbo table with shaft whistle and full-/all-blade-pass
frequencies already exists (around line 12782), so change 5 is only the inlet-shape caption and the whoosh bands. Not checked further while the
build round edits the page.

### Sources opened in pass 2
1. F. Schneider et al., Analyse der Auswirkungen von Klappenauspuffanlagen, UBA TEXTE 116/2022 (section 4.1). https://www.umweltbundesamt.de/system/files/medien/479/publikationen/texte_116-2022_analyse_der_auswirkungen_von_klappenauspuffanlagen.pdf
2. D. Veerababu et al., Acoustic modeling and analysis of automotive air-filters, IJAV 28(4), 2023. https://iiav.org/ijav/content/volumes/28_2023_777961679948577/vol_4/1959_fullpaper_1516041703703174.pdf
3. M.C. Lower, D.W. Hurst, A.R. Claughton, A. Thomas, Sources and levels of noise under motorcyclists' helmets, Proc. IOA 16(2), 1994. https://generic.wordpress.soton.ac.uk/isvr-new/wp-content/uploads/sites/422/2022/07/mcyclesioa.pdf
4. A. Broatch, X. Margot, J. García-Tíscar, F. Roig-Villanueva, Impact of simple surge-enhancing inlet geometries on the acoustic behaviour of a turbocompressor, IJER 2018 (author version). https://riunet.upv.es/bitstream/10251/123501/3/version_autor.pdf
5. A. Broatch, S. Ruiz, J. García-Tíscar, F. Roig-Villanueva, On the influence of inlet elbow radius on recirculating backflow, whoosh noise and efficiency in turbocharger compressors, ETFS 96, 2018 (author version). https://riunet.upv.es/bitstream/10251/122871/2/broatch2018influence_autor.pdf
6. A.J. Torregrosa, A. Broatch et al., Compact high-pressure intake silencer with multilayer porous material, SAE 2016-01-1819 (author version; TL only in plots). https://riunet.upv.es/bitstream/10251/84387/3/Autor_2016-01-1819%20.pdf
7. A.J. Torregrosa et al., Local flow measurements in a turbocharger compressor inlet, ETFS 2017 (author version; flow only). https://riunet.upv.es/bitstream/handle/10251/102203/PR-2017-52%20manuscript.pdf?sequence=2
8. KTM, 1390 Super Duke R 2024 model page. https://ktm.com/en-nl/models/naked-bike/2024-ktm-1390-superduker.html
9. Suzuki, Hayabusa 2026 product page. https://www.globalsuzuki.com/motorcycle/smgs/products/2026hayabusa/
10. Honda, 2020 CBR1000RR-R Fireblade press release (EU and CA). https://hondanews.eu/be/fr/motorcycles/media/pressreleases/198208/2020-honda-cbr1000rr-r-fireblade ; https://hondanews.ca/en-CA/hci-power/releases/release-b6701d6c6a3ec3934c67bf479d61e09a21b3cd41-2020-honda-cbr1000rr-r-fireblade-sp
11. Ducati, New Panigale V4 news pages (variable horns 25/80 travel, no volume). https://www.ducati.com/se/sv/news/new-ducati-panigale-v4-wonder-engineered ; https://www.ducati.com/au/en/news/panigale-v4-2027-the-class-benchmark-evolves
12. Racing Beat, The great Miata intake shootout (Sport Compact Car), retrieved this time: no sound data, dyno in charts only. https://www.racingbeat.com/mazda/performance/reviews/great-miata-intake-shootout.html
13. Off Road Xtreme, 4-way cold-air-intake shootout (no sound data). https://www.offroadxtreme.com/?p=15010
14. MotoIQ, Project S2000 part 20 (airbox mods; sound only described). https://motoiq.com/project-S2000-part-20-stock-air-box-modifications-and-not-going-faster/3/
15. D. D'Agostino, Modelling and acoustic optimization of an intake system for an ICE, PhD, Naples, 2017 (record only; PDF not retrieved). https://www.fedoa.unina.it/11566/
16. D. Siano, M. Costa, F. Bozza, Prediction and enhancement of the acoustic performance of a SI engine intake air filter box, Proc. IMechE D 227(4), 2012 (record; no open PDF). https://www.iris.unina.it/handle/11588/561905
17. E.J. English, A measurement based study of the acoustics of pipe systems with flow, PhD, ISVR Southampton, 2010 (in-duct orifice flow noise; values in plots). https://eprints.soton.ac.uk/198723/1/P2673.pdf
18. P.O.A.L. Davies, K.R. Holland, Intake and exhaust system orifice noise assessment, 2000 (record only, no file). https://eprints.soton.ac.uk/10136
19. Mazda Technical Review no. 24, 2006 (Bose audio for the NC Roadster; nothing on intake). https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2006/files/2006_no011.pdf
20. Honda R&D Technical Review 34-1, H'ness CB350 (re-opened; nothing on intake). https://global.honda/en/technical-review/PDF/034-1/34-1_10e.pdf
21. SAE abstracts 2011-01-1525 and 2009-01-2045 (KTH compressor two-port; no numbers in abstracts). https://saemobilus.sae.org/papers/sound-transmission-automotive-turbochargers-2011-01-1525 ; https://saemobilus.sae.org/papers/experimental-determination-sound-transmission-turbo-compressors-2009-01-2045

Not retrieved in pass 2: KTH "Air Induction System (AIS) – Optimization" thesis (kth.diva-portal.org and diva-portal.org
connections reset; robots unreachable); D'Agostino thesis PDF (not on the fetch allowlist, connection reset); Mazda Technical
Review 2009 (proxy 502).
