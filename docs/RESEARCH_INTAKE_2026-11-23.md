# Intake, airflow and 3D-printed intake parts: research for Exhaust Tuner (2026-11-23)

Scope: the Intake tab (web/index.html: `calcIntake`, `helmTune`, `stackSection`, `cfdSection`, `printSection`, the
filter and MAF sections), the intake CFD generator and the Fusion add-in's print tools (`printsplit.py`,
`roundcheck.py`). Exhaust sound and exhaust performance are covered by other agents.

Rules used here: a claim is kept only if it was read in a source that was actually opened in this session. Numbers
from abstracts are marked "(abstract)". Figures that were only in plots are not used. Anything not opened is listed
in section 11. Sources are paraphrased; any quotes are short.

---

## 1. One-page summary (ranked)

1. **Rule change: correct the Blair and Cahoon discharge coefficients in "Printing it → Bellmouth at every runner
   entry".** That caption gives "0.78 plain cut, 0.90 simple radius, 0.96 elliptical, from memory, to be verified".
   The paper gives **CD 0.567 (plain pipe), 0.719 (6 mm radius), 0.743 (best elliptical bell)** on a 23 mm
   (0.906 in) pipe, in Blair's vena-contracta definition. CD also changes by about 20% between pressure ratio 1.04
   and 1.1, so it is not a constant. The mass flows the tool already quotes (30.0 / 34.8 / 36.2 g/s) are correct.
2. **Rule change: make the cone-angle rule depend on direction.** The tool's "treat 7° per side as the limit" holds
   for a *contraction* (tube narrowing to the throttle). For an *expansion* (diffuser), measured maps put the best
   recovery at 3.5–5° *included* angle on long diffusers (NASA CR-2299). A fitted chart gives effectiveness
   1 − 0.0415 × half-angle (°), so 7° per side keeps only about 71% of the recoverable pressure, against about 86% at
   3.5° per side (Ishikawa and Nakamura 1989). Default for expansions: ≤ 3.5° per side (7° included). Warn above 5°
   per side (10° included).
3. **New automatic check: vacuum collapse of printed tubes and couplers** that sit ahead of the throttle or the
   compressor. Use the Bryan–Bresse long-tube formula, p_cr = 2E/(1−ν²)·(t/D)³, valid at L/D above about 10 (ASME
   PVP2022-78354), with a safety factor of at least 3 for imperfections (CERN cryostat design notes). Today the tool
   checks only hoop stress and flat-panel bending, and neither of those governs under vacuum.
4. **Rule change: widen the Engelman peak uncertainty from ±10% to about ±15%, and say why.** On a measured single
   cylinder, the uncalibrated k = 2.1 put the peak 15% off (4,314 against 3,750 RPM). After calibrating k to 2.416 on
   that engine, tapered runners came within 1.6–5.4%. A quasi-1D code predicted VE within 0.9–1.7% on average and
   4.8% at worst (Mariucci 2006). So: show "±15% uncalibrated, about ±5% once one dyno point fixes k", and point to
   the wave simulation for VE.
5. **Rule change: Garrett's 130 ft/min (0.66 m/s) is a pleated *media* area rule, not an outside-area rule.**
   Garrett's formula is pleat height × pleat depth × number of pleats × 2. The tool shows it next to K&N's
   outside-area rule as "a stricter rule than K&N's", which compares two different areas. Relabel it. Also, K&N
   rates its filters at **1.5 in H₂O (374 Pa)** (K&N test method); the tool says "rated at 2 in of water".
6. **New automatic check: a printed sealing face is too rough for an O-ring.** Static O-ring glands want Ra 16–32
   µin (0.4–0.8 µm) (Marco Rubber). Printed PETG measured Ra 5.5 / 9.2 / 13.1 µm at 0.1 / 0.2 / 0.3 mm
   layers (Djurović et al. 2025), 7 to 30 times rougher. An uncoated 1/8 in (3.2 mm) PLA vessel leaked below 1 psi
   (7 kPa); with epoxy it held 55–140 psi (UMD 2019). Require "face or coat the gland and soap-test" whenever an
   O-ring groove or a gasket face is printed.
7. **New data: under-hood material rows the tool lacks, from makers' datasheets.**
   - PETG: HDT 68 °C (154 °F) at 1.8 MPa, interlayer adhesion 16.4 MPa (Prusament). Only a cold cosmetic part.
   - Stratasys Nylon 12CF: HDT 130–154 °C, but **Tg only 37.5 °C (100 °F)**, and ZX strength 31–50% of XZ.
   - ULTEM 9085: HDT 170–173 °C (338–343 °F), ZX 58% of XZ.
   - PEEK (Victrex AM 450): Tg 143 °C, HDT 152 °C unannealed, needs a chamber of 150 °C or more. Not an X1C
     material.
   - TPU 95A: Bambu publishes no HDT, Vicat or Tg at all ("N/A").
   - SLS PA12: after 168 h in petrol, weight +1.2% and tensile retention 91–93% (Stratasys SAF white paper).
8. **New automatic checks: bends and straights.**
   - Bend centreline radius R/D ≥ 1.5 on intake and charge pipes (Garrett).
   - Charge-pipe and compressor-inlet speed 200–300 ft/s (61–91 m/s) (Garrett).
   - After a 90° bend, the velocity profile takes about 10 D to recover (Sudo et al., cited in Bilde et al. 2023).
     Warn when a MAF or a compressor inlet sits closer than that, beyond GM's MAF minimums.
9. **New feature: a NACA submerged-duct generator** for bodywork or bumper inlets. Proportions from NACA RM A7I30
   (Mossman and Randall 1948): ramp angle 5–7°, width-to-depth ratio 3–5, curved diverging ramp walls. Recovery
   after diffusion was about 70–80%. A thicker boundary layer cost about 0.12 of recovery, so place the duct where
   the boundary layer is thin.
10. **New data and validation: a public validation set for the automatic intake test (section 10), and an honest
    CFD error statement (section 7).**
    - Validated steady RANS is within about 2–4% on discharge coefficients against benches with about 4%
      uncertainty (Soriano et al. 2012).
    - Blair and Cahoon's FLUENT runs matched Lau's QUB bench measurements on CD and mass flow.
    - Report k-ω SST results downstream of bends as less reliable: SST had trouble with the downstream turbulence of
      90° bends against LDV (Gotfredsen et al. 2020, cited in Bilde 2023).

Also found, lower rank:
- The tool's 1.5 mm printed hose bead is at the bottom of the aviation range. MS33660 / SAE AS5131, as quoted by
  Kitplanes, gives 0.060–0.080 in (1.5–2.0 mm) for 1–3 in tubes.
- A single Helmholtz resonator can have negative insertion loss away from its tuned speed and downstream of its
  neck (Selamet et al. 2001).
- Printed cylinders are least round at the extrusion weld line (seam). Diameter error is smallest with the axis
  vertical (Knoop and Schoeppner 2017).
- Measured airbox IAT: a box over a cone filter took 16 °F (9 K) off on the highway and 30–38 °F (17–21 K) off in
  town or at idle (Cobb).
- The SAE J1349 form the tool uses matches the published form (99 kPa dry, 25 °C), so the temperature and duct-loss
  power estimates are self-consistent.

---

## 2. Runner length, runner diameter and plenum tuning

### Established findings

- **Engelman's model and its accuracy** (Mariucci, OSU MS thesis 2006, opened). The lumped Helmholtz model treats
  the cylinder as the spring and the runner as the mass; the runner peak sits where the resonance is about k × crank
  frequency, with k usually 2.1 and 2.0–2.5 in the literature. Engine: single cylinder, bore 89.0 mm (3.50 in), stroke
  79.5 mm (3.13 in), CR 10.5, runner test pieces 264.5 mm (10.41 in) long, 42.0 mm (1.654 in) ID.
  - Baseline measured peaks: about 3,000 / 3,750 / 4,750 RPM.
  - Engelman, k = 2.1: predicted 4,314 RPM against 3,750 measured, **+15%**.
  - Calibrated k = 2.416 (fitted to that baseline), tapered runners: errors 1.6%, 2.3%, 2.8%, 5.4% (error grows with
    taper severity). Not independent, because k was fitted to the same engine.
  - Quarter-wave (Capetti): +11.8%. Morse harmonics: +11.8% to +17.7%. All over-predicted.
  - Quasi-1D (MANDY): VE error 0.93% average on the baseline; tapers 1.1–1.7% average, 2.5–4.8% maximum;
    bellmouths ≤ 1.1% average.
  - Bellmouth inlet radius on the same runner: Ri/D 0.05 lowered peak VE 3.1–3.8% (the model needed an inlet loss
    factor of 0.2). Ri/D 0.20 matched the baseline. Ri/D 1.0 moved the peaks down by about 100 RPM (3,750 → 3,650;
    4,750 → 4,650) because the end correction lengthens the runner. Peak power stayed similar.
  - VE swings from taper: +11% at 4,000 and −9.4% at 3,750 RPM (intake 4); +13% at 4,250 and −11% at 3,750
    (intake 6).
- **Winterbone and Yoshitomi (1990), as summarised by Mariucci:** a two-pipe model matched the intake pressure
  traces but over-predicted the absolute VE.
- **Ohata and Ishida (SAE 820407, 1982, abstract):** VE is set mainly by the inlet pressure in the short interval
  before intake valve closing. The pressure trace has a short-period and a long-period component, both shaped by the
  intake design. No numbers in the abstract.
- **Inlet choking limit (Fukutani and Watanabe, SAE 790484, 1979, abstract):** VE falls sharply once the mean inlet
  Mach number Mim approaches **0.5**.
- **Measured runner-length sweep on a V8** (Holdener, StreetMuscle, 2016; 5.4 L Ford 4-valve, variable runners,
  dyno):

  | Runner | Peak hp @ RPM | Peak torque @ RPM |
  |---|---|---|
  | 20 in (508 mm) | 430 @ 5,800 | 442 lb-ft (599 N·m) @ 4,100 |
  | 16 in (406 mm) | 448 @ 5,900 | 439 lb-ft (595 N·m) @ 4,400 |
  | 14 in (356 mm) | 456 @ 6,400 | 433 lb-ft (587 N·m) @ 4,300 |
  | 11 in (279 mm) | 464 @ 6,500 | 430 lb-ft (583 N·m) @ 4,500 |

  Runner length is not stated as valve-to-mouth; treat it as the manifold runner. Useful as a trend check: 9 in
  (229 mm) shorter moved peak power up 700 RPM and cost 12 lb-ft (16 N·m) of peak torque.
- **Measured plenum-volume sweep** (Ceviz and Akın, Energy Conversion and Management 51, 2010; Ford 1.8 L four, port
  injection). Plenum lengthened by 16 / 32 / 48 / 64 mm (0.63–2.52 in), +40 / 80 / 120 / 160 cm³ (2.4–9.8 cu in):
  - +32 mm raised torque at 1,500 RPM from 80.7 to 84.2 N·m (59.5 → 62.1 lb-ft), +4.3%.
  - No significant torque change above 2,500 RPM.
  - +48 and +64 mm reversed the gains.
  - BSFC was best with +32 mm at 1,500–3,000 RPM, +16 mm at 3,000–4,000 and stock above.
- **Formula SAE, restricted engines:**
  - Hamilton, Cowart and Rozich (SAE 2009-01-0302, abstract): CBR600 F4i, short runners of 0.25–0.45 m (9.8–17.7 in)
    were best for FSAE. Reflected pressure waves are the main tuning mechanism. 180° bends in the runners were an
    acceptable way to package them.
  - Shami (Duke MS 2014, GT-Power, dyno-checked trends; the GT-Power model matched the chassis dyno well only at
    7,000–12,000 RPM):
    - Runner 5.0 in (127 mm): +2.4% peak. Runner 8.0 in (203 mm): −5.8% against 5.945 in (151 mm).
    - Plenum 0.54 L (33 cu in): +0.4% against 1.08 L.
    - Diffuser after the 20 mm (0.79 in) restrictor: 12.3° → 6.0° gave +2.9% peak (lengths 5.5 → 9.5 in,
      140 → 241 mm). The angle is "as reported"; whether it is included or half was not stated in the section read.
  - Vichi et al. (Energy Procedia 2015, 1-D Wave, 498 cc single): plenum swept 1–10 L. 4 L was chosen as the best
    compromise between power and response time.

### What the tool does today
- Engelman tuning with k = 2.1 and a stated 2.0–2.5 band (about ±10%).
- Grape Ape wave lengths, Vizard and Magnante rules, plenum percentage rules.
- The 180–210 ft/s runner speed attributed to Engelman. The Engelman paper itself was not opened here; see
  section 11.

### Proposed change
- Show the Engelman peak as "± 15% uncalibrated (Mariucci: +15% at k 2.1); once one measured peak sets k, ± 5%".
- Add an optional "measured peak RPM" input that back-solves k, as Mariucci did.
- Add an inlet-Mach warning at Mim ≥ 0.5 (needs the valve-area input the 4-Stroke tab already has).
- Keep the wave simulation as the source for VE magnitude: simple models give only the peak position.

### Validation
- Run the tool's Engelman and wave models on the Mariucci geometry (single cylinder, 264.5 mm × 42.0 mm runner).
- Check the peak at 3,750 RPM (±15% uncalibrated) and the VE trend with taper.
- Run the wave simulation on the Holdener 5.4 L lengths; the peak-power RPM should rise from 5,800 to 6,500 as the
  runner shortens.

---

## 3. Bellmouths, velocity stacks, airboxes and filters

### Established findings
- **Blair and Cahoon, "Design of an Intake Bellmouth" (Race Engine Technology; date not printed in the copy
  opened).**
  - CFD (FLUENT), checked against Lau's QUB flow-bench measurements, which agreed "closely" in both value and trend
    on CD and mass flow.
  - Typical bench: about 28 in H₂O (7 kPa) depression, PR ≈ 1.07. Bellmouths normally run at PR ≤ 1.1.

  | Shape, 23 mm (0.906 in) exit | Blair CD | Mass flow |
  |---|---|---|
  | Plain sharp-edged pipe | 0.5672 | 30.02 g/s |
  | Simple 6 mm (0.24 in) radius | 0.719 | 34.83 g/s (+16.0%) |
  | Best elliptical bell | 0.743 | 36.15 g/s (+3.8% over the radius) |

  - The radius gives +27% CD over the plain pipe. Up to PR 1.1 the optimum profile adds about 3.5% CD and 1.5% mass
    flow over the simple radius. CD varies about 20% between PR 1.04 and 1.1.
  - Best proportions: length ≈ 1 × exit diameter De; entry ≈ 2.13 × De; lip radius ≈ 0.08 × entry. Elliptical
    narrowly beats aerofoil. The entry diameter matters most and the profile least. A full ball radius is not needed.
  - Rectangular 2:1 duct of equal area (29.9 × 14.9 mm, 1.18 × 0.59 in, 6 mm corner radii): computed CD loss of no
    more than 0.83% for the duct, but the rectangular bellmouth was worse than the round simple radius. Avoid
    rectangular bellmouths.
  - The copy read gave no wall, floor or neighbour spacing data.
- **Filters, from makers' ISO 5011 reports:**

  | Filter | Test flow | Initial restriction | Efficiency | Capacity | Terminal restriction |
  |---|---|---|---|---|---|
  | K&N 33-5142, in an OE airbox | 120 cfm (56.6 L/s) | 1.09 in H₂O (272 Pa) | 98.74% overall | 428.5 g | 15 in H₂O (3.7 kPa) |
  | S&B 66-2129D (Duramax) | 609 cfm (287 L/s) | 12.9 in H₂O (3.2 kPa) | 99.03% | 253 g | 22.6–23.3 in H₂O (5.6–5.8 kPa) |
  | AC Delco A1618C (same report) | ~608 cfm | 16.6 in H₂O (4.1 kPa) | 98.67% | 459 g | 25.6–27.1 in H₂O (6.4–6.8 kPa) |
  | K&N 33-2135 (same report) | ~608 cfm | 13.8 in H₂O (3.4 kPa) | 97.45% | 215 g | 23.2–24.2 in H₂O (5.8–6.0 kPa) |

  These are vendor reports. S&B notes that its procedure may vary from the exact ISO method. The pattern is
  consistent: the oiled-cotton and the less-pleated element trade lower restriction for lower efficiency or
  capacity.
- **K&N's own figures:**
  - Test method: every element is flowed at a fixed **1.5 in H₂O (374 Pa)** on a SuperFlow SF-1020, round elements
    on a base plate with a 0.25 in (6.4 mm) entry radius.
  - Sizing formulas, published with K&N's permission on gnttype.org:
    - area (in²) = CID × RPM ÷ 20,839
    - 4-stroke cfm = CID × RPM ÷ 3,456
    - round filter cfm = D × H × 6 × π, panel cfm = L × W × 6, taper using the mean diameter
    - boost multiplies the cfm by (psi ÷ 14.7 + 1)
- **Garrett** (air filter selection article): filter face velocity ≤ 130 ft/min (0.66 m/s) at redline. Area =
  pleat height × pleat depth × pleats × 2, which is media area. Worked example: 40 lb/min (18.1 kg/min) ≈ 526 cfm →
  582 in² (3,755 cm²) of media.

### What the tool does today
- Blair and Cahoon proportions and mass flows: correct.
- The `printSection` bell caption carries the unverified 0.78 / 0.90 / 0.96 CDs.
- K&N, Vizard and Garrett filter rules. The Garrett row is presented as comparable to outside area.
- "Filters are rated at 2 in of water depression" (PowerTech10 video context).

### Proposed change
- Rule change: replace the printSection CD sentence with the table above and the definition: Blair's CD is mass
  flow over the isentropic flow through the exit area at the bench PR; it varies with PR.
- Rule change: Garrett row → "pleated media area ≥ cfm ÷ 130 × 144 in²; compare with the element's pleat count ×
  height × depth × 2, not its outside". K&N rating basis → 1.5 in H₂O.
- New data: offer "restriction at rated flow" as an optional filter input, scaled as Δp ∝ Q² to engine flow. The
  square law is the tool's own duct assumption; no maker curve was opened that tests the exponent, so mark the
  scaling as an assumption.

### Validation
The CFD generator should reproduce Blair's 30.0 / 34.8 / 36.2 g/s at Blair's PR. The tool's reference line gives Cd
0.786 / 0.963 / 0.985 at PR 1.039 in its *own* definition, so compare the separate "Blair CD" output (CDb) against
0.567 / 0.719 / 0.743, at matching PR.

---

## 4. Throttle bodies, MAF placement, bends, transitions and reducers

### Established findings
- **Throttle sizing:** only shop-level sources were found.
  - Holley blog: about 300 ft/s (91 m/s) as the critical air speed, and NA VE 0.8 for sizing.
  - An oversized body can flow 50–60% of the engine's maximum air at 10% throttle, so the pedal gets touchy.
  - Boosted: on 3 in (76 mm) piping, 75 mm is the practical maximum throttle; 4 in (102 mm) piping suits 90–100 mm.
  - All anecdotal; no dyno comparison of sizes.
- **ITB vs single throttle** (HP Academy):
  - With ITBs a MAP-only load signal is poor at part throttle. Use alpha-N (TPS × RPM) and keep a MAP reference from
    a balance tube.
  - Airflow changes sharply over 0–25% throttle and little over 80–100%.
  - Unbalanced butterflies cause misfire at idle or cruise.
  - No dyno or sound numbers were given.
- **Throttle flow models:**
  - Holmbom and Eriksson (SAE 2018-01-0876, abstract): the isentropic restriction model predicts choking at a
    pressure ratio of 0.52, but measured butterflies choke at 0.4 or lower.
  - Haddad, Chalet and Chesse (Proc IMechE D 2019, abstract): a CD that is linear in pressure ratio at each throttle
    angle cut the mass-flow error against a turbo engine bench.
- **MAF straight lengths:**
  - Industrial thermal meters need 25 D of straight pipe after a single in-plane 90° elbow (Russell, Processing,
    2018).
  - A MAF study cites about 55 D needed without a flow conditioner and about 10 D with one (Savcı et al., Flow Meas.
    Instrum. 2022, abstract). Its own MAF-to-flow-lab difference was ≤ 3%.
  - Automotive MAFs are calibrated in their housing or tube on the car, so GM's 6 in centre-of-straight rule is a
    system-calibration rule, not a flow-profile guarantee.
- **Bend recovery:**
  - After a 90° bend with R/D = 4, the velocity profile recovers in about 10 D (Sudo et al. 1998, as cited in Bilde,
    Sørensen and Hærvig, Phys. Fluids 2023).
  - A 180° bend takes longer than a 90° (Sudo et al. 2000, abstract).
  - Tighter bends make stronger secondary flow, and their profile recovers faster (Bilde 2023, 180° bends,
    R/D 1–3.375).
- **Minimum bend radius:** R/D > 1.5 for compressor inlet and charge tubing (Garrett, two pages).
- **Diffusers (expansions):**
  - Dolan and Runstadler (NASA CR-2299, 1973): the best recovery is at an included angle 2θ ≈ 3.5–5° at L/D = 25.
    Throat blockage (the inlet boundary layer) is the strongest variable, costing 15–20 points of Cp between blockage
    0.03 and 0.12. Past the optimum ridge, Cp drops steeply.
  - Ishikawa and Nakamura (JSME Int. J. 1989, abstract): for 2α = 6.8–30° and area ratio > 3, effectiveness
    ηp = 1 − 0.0415 α (α the half-angle, °). So 3.5° per side → 0.86, 5° → 0.79, 7° → 0.71.
- **Contractions:** no measured contraction-angle limit was opened. The tool's 7° per side stays as a rule of thumb
  (Corky Bell) and is not verified.

### What the tool does today
- Crane K for bends (1.5 D default).
- Cone at 7° per side "as the limit" and 3–3.5° as the low-loss choice, for any diameter change.
- GM and LS1Tech MAF lengths. Housing and card guidance.

### Proposed change
- Rule change: cone check by direction.
  - Expansion: default 3.5° per side (7° included); warn > 5° per side (10° included); fail > 7° per side.
  - Contraction: keep the 7° per side guideline, marked "rule of thumb".
- New automatic checks:
  - Bend R/D < 1.5 → warn.
  - A MAF less than 10 D after a bend, or a compressor inlet less than about 3–5 D (see section 5) after a bend →
    info note, with a suggestion to fit a honeycomb straightener, as Hawks, TurboZentrum and the Bosch HFM-8 do (the
    tool already says this).

### Validation
- Dolan and Runstadler maps (2θ 3–16°) for any diffuser the CFD generator writes.
- Sudo 90° bend data (R/D 4, Re 6×10⁴, hot-wire profiles) for the 3-D bend case.

---

## 5. Charge air: pipe sizing, BOV, compressor inlet, heat

### Established findings
- **Charge and compressor-inlet tubing:** about 200–300 ft/s (61–91 m/s), R/D > 1.5, no abrupt changes in size or
  shape (Garrett, "How to size charge air tubing"). Garrett's formula is written in ft/min, so check the units when
  coding it.
- **BOV placement:** on MAF engines, put the bypass valve close to the turbo outlet if it can take the heat
  (Garrett, turbo system optimization). The tool's "recirculate after the MAF" note agrees.
- **Inlet distortion:**
  - Elbow position relative to the volute visibly changes efficiency and the surge/choke range (Zhao et al., Appl.
    Therm. Eng. 2017, abstract; no numbers in the abstract).
  - Twisted bent inlet pipes changed the stable range by +6.4% and −22% (Zhang et al. 2019, cited on that page).
  - A tighter elbow radius raised inlet noise near surge (Broatch et al. 2018, cited; full text not retrieved).
- **Temperatures and couplers** (Mishimoto CAC article):
  - Turbo outlet about 250 °F (121 °C) in their tests. A hot-side boot reached about 260 °F (127 °C).
  - EPDM is good to about 300 °F (149 °C); silicone holds from −50 °F (−45 °C) to above 400 °F (204 °C).
  - Their boots are 5 mm (0.20 in) wall against 2 mm (0.08 in) stock.
  - Clamp on the flat beyond the bead, not on it.
- **Airbox heat** (Cobb, SF intake on WRX/STI, vendor data):

  | Condition | Max IAT, no box → box | Average IAT, no box → box |
  |---|---|---|
  | Highway | 124 → 108 °F (51 → 42 °C) | 91.6 → 74.9 °F |
  | City | 149 → 111 °F (65 → 44 °C) | 117.4 → 87.5 °F |
  | Idle | 149 → 113 °F (65 → 45 °C) | 133.5 → 99.2 °F |

  The tool's Racing Beat airbox heat note agrees in direction.
- **SAE J1349:** CF = 1.18 × (99/Pd) × √((T+273)/298) − 0.18, Pd dry kPa (as given by ajdesigner; that page quotes
  990 mbar). This matches the tool's `J1349()` exactly.

### What the tool does today
- Charge-pipe sections, MAF and BOV notes, printed-part temperatures from MotoIQ and others, J1349 power estimates.
- No coupler temperature check was found in the code read here. Not checked further.

### Proposed change
- New automatic checks:
  - Charge pipe speed outside 200–300 ft/s → info.
  - An EPDM coupler on the hot side above 300 °F (149 °C) → warn, suggest silicone.
- New data: the Cobb IAT table as a second airbox heat reference.

### Validation
Use the Cobb highway and city deltas as a plausibility band for any "box vs open cone" IAT the tool estimates.

---

## 6. Induction sound

### Established findings
- **Helmholtz resonator on a running V6** (Selamet, Kothamasu and Novak, Applied Acoustics 62, 2001; 3.0 L V6, WOT):
  - Resonator tuned to 89 Hz, the 3rd firing order at 1,780 RPM. There it gave **>40 dB insertion loss** on that
    order at the neck and upstream, and about 16 dB on the overall level at the neck.
  - Off tune it can be negative: the 3rd order at 1,000 RPM got louder. Downstream of the neck the overall level
    rose at most speeds.
  - Above about 3,000 RPM the insertion loss was within about 4 dB.
  - VE changed by < 2%.
  - The time-domain model (MANDY, 0.5 cm grid) under-predicted by < 4 dB in the pipe and 3–7 dB at the bellmouth.
- **Novak (Windsor PhD 2005), literature review:**
  - The intake can be up to 11% of the cabin sound level (Pricken).
  - Pulse noise left after the airbox lies at about 80–150 Hz (the firing range). Valve-seat noise is near 1 kHz.
    Turbulence noise above 1 kHz is mostly absorbed before the cabin.
  - Active control reached 20–30 dB on tones over about 40–400 Hz (Hansen).
- **Tip-in airflow noise** (Yamagishi and Wakamatsu, Honda R&D Tech. Rev. 2012; 2.4 L four, plastic manifold):
  - The manifold surface radiates. The pressure fluctuation peaks 40–90 mm (1.6–3.5 in) downstream of the throttle.
  - A plenum film mode was found at 1,280 Hz.
  - Slower opening and a splitter board in the duct reduced it.
- **Sound "symposer" practice** (US 8,011,469 B2, Mann+Hummel, 2011):
  - A duct from the intake after the filter, closed by a tuned membrane, carries pulses to the firewall without any
    airflow.
  - Tuned by membrane tension, thickness and material, duct lengths and volumes, and a foam element. No Hz or
    dimensions are published.

### What the tool does today
- Tube and box resonances, quarter-wave and Helmholtz fixes, Levine–Schwinger end correction.
- Whistle check (Strouhal 0.25).
- LFA sound-tube note; Calton and Sommerfeldt two-can interaction.

### Proposed change
- New data, in the sound model or caption:
  - A side-branch fix is narrow-band. Expect up to about 40 dB on the tuned order at the tuned RPM, a few dB
    elsewhere, and possibly worse off-tune or downstream (Selamet).
  - Show the RPM band where insertion loss is positive, not just the tuned RPM.
- New automatic check: resonator placement. Put it at or ahead of the loud location, not downstream of it
  (Selamet's location results).
- New data: a symposer is a membrane-closed duct with no airflow. Model it as a tuned branch radiating to the cabin,
  with no published Hz to use.

### Validation
Selamet geometry: a single resonator at 89 Hz on a V6 intake pipe. The tool's Helmholtz insertion loss should peak
at 1,780 RPM on the 3rd order, and the predicted band should show negative loss near 1,000 RPM.

---

## 7. CFD practice and honest reporting

### Established findings
- **Steady discharge coefficient** (Soriano et al., ENCIT 2012; Honda GX35 port):
  - k-ε with wall functions, about 750,000 tetrahedral cells with three prism layers.
  - **Maximum error 3.8%** on CD, 2.3% on the global CD, against a bench with **4%** mass-flow uncertainty.
  - The measured CD itself changed 0.9–4.6% between 6 and 10 kPa (0.9–1.5 psi) of depression.
- **Blair and Cahoon:** FLUENT steady runs matched QUB measurements of CD and mass flow for the plain and radiused
  pipes. Steady CFD is the analogue of a flow bench.
- **Anaclerio et al.** (Energies 17, 2024): steady Fluent with standard k-ω gave "excellent agreement" with
  steady-flow tests and < 1% VE error after validation. Larger bend radius in the manifold: +1.5% VE.
- **Bends:** k-ω SST struggled with the downstream turbulence of a 90° bend against LDV; k-ε did better except at
  the bend inlet; DES did well (Gotfredsen et al. 2020). RANS under-predicted near-wall velocity against LES (Röhrig
  et al. 2015). Both are cited in Bilde 2023 without numbers.
- **Near-wall mesh:** a low-Re ω formulation needs y+ < 2 and at least 10 nodes in the boundary layer. Automatic wall
  treatment blends to wall functions on coarser meshes (ANSYS CFX theory guide).

### What the tool does today
- k-ω SST compressible RANS, nutUSpaldingWallFunction (valid y+ ≈ 1 to the log layer).
- Flags y+ > 15, reports K, Cd, Blair CD and uniformity, compares cases at equal mesh.

### Proposed change
- New feature: an "expected error" line on every CFD result:
  - "Steady RANS on bench-style cases is typically within 2–4% on CD against benches that are themselves ±4% (Soriano
    2012). Treat differences below about 3% between two designs as not proven."
  - Downstream of a bend, add: "SST is weakest on post-bend turbulence; the MAF-plane uniformity is indicative."
- Simple correlations that are as good: for a straight tube with a bellmouth, Blair's CD curve together with the
  Crane K values reproduces bench mass flow within the bench uncertainty, so CFD adds little there. Recommend CFD
  only for bends, plenums and non-round shapes.

### Validation
Blair's three shapes at the paper's PR; the Soriano port if a port case is ever added.

---

## 8. 3D-printed intake parts

### 8.1 Material data that matters under the hood (makers' sheets)

| Material | HDT 1.8 MPa / 0.45 MPa | Tg | Across-layer strength | Notes | Source |
|---|---|---|---|---|---|
| Prusament PETG | 68 / 74 °C (154 / 165 °F) | not stated | interlayer 16.4 MPa | water 0.19% (7 d) | Prusament PETG TDS 2023 |
| Polymaker PolyLite PETG | 75 / 78 °C | 81 °C (178 °F) | Z 42.8 vs XY 50.8 MPa | Vicat 84 °C | PolyLite PETG TDS v5.4 |
| Stratasys Nylon 12CF | XY 130 / 160 °C, XZ 154 / 168 °C | **37.5 °C** | ZX 32.7–38.4 vs XZ 76.5–106.7 MPa (31–50%) | CTE XY 116–297 µm/m·°C | Stratasys MDS 0824a |
| Stratasys ULTEM 9085 | XY 170.2 / 178.2 °C, XZ 172.6 / 178.4 °C | 177.3 °C (molded) | ZX 39.4 vs XZ 68.1 MPa (58%) | UL V-0 | Stratasys MDS 0426a |
| Victrex AM 450 PEEK filament | 152 °C (306 °F), unannealed / not given | 143 °C onset | Z yield 20–85 MPa (wide) | bed > 150 °C, chamber ≥ 150 °C | Victrex TDS |
| Bambu TPU 95A | N/A | N/A | Z 23.2 vs XY 29.6 MPa | oil resistant; not acid, alkali or some solvents; water 1.16% | Bambu TPU 95A TDS |
| Stratasys SAF PA11 / PA12 | n/a here | n/a here | n/a here | 168 h immersion: petrol +1.2% weight, UTS 99% (PA11) and 91–93% (PA12); oil 98–102%; antifreeze 99–101%; brake fluid not tested | Stratasys SAF white paper 0624a |

Reading: Nylon 12CF keeps a high HDT only because of the fibre. With Tg at 37.5 °C, the matrix is above its glass
transition at every under-hood temperature, so creep under clamp load is the risk; this is my inference from the Tg,
not a measured creep value. TPU has no published heat rating, so a printed TPU coupler cannot be given a
temperature margin; keep silicone hose for couplers.

**What the tool does today:** a solid materials table (Bambu PAHT-CF, PA6-GF, PET-CF, PPA-CF, PPS-CF, PC, ASA,
Polymaker PA6-CF20, MJF PA12, PA 3200 GF, PA 1101, Windform XT, AlSi10Mg) and the min(HDT₁.₈ − 30, 0.85 × HDT₀.₄₅)
rule. PETG appears only as a warning elsewhere (Bambu HDT 69 °C) and in the Hangers material list. Nylon 12CF, ULTEM
9085, PEEK and TPU are not in `PRINT_MATS`.

**Proposed (new data):**
- Add PETG (tube only, ≤ about 40 °C by the rule from HDT 68: min(38, 63) = 38 °C).
- Add Nylon 12CF and ULTEM 9085 as Stratasys-bureau options with a "Tg below service temperature" flag for
  Nylon 12CF.
- Add PEEK as "industrial printer only".
- Add TPU as "no thermal data: not for couplers".
- Add the SAF chemical-resistance row as the only fuel/oil/coolant immersion data found.

### 8.2 Wall collapse under vacuum (new automatic check)
- Long-tube elastic collapse (Bryan–Bresse; Kirkland and Bett, ASME PVP2022-78354):
  p_cr = 2E·t³ / [(1 − ν²)·D³], for L/D ≳ 10. Shorter tubes need the von Mises or Windenburg–Trilling forms (same
  paper), which are not reproduced here because the extracted equation was garbled.
- Safety factor ≥ 3 for geometric imperfections (Parma, CERN, "Cryostat Design").
- Required wall: **t ≥ D · [SF · p · (1 − ν²) / (2E)]^(1/3)**, with p the worst depression: up to 101 kPa (14.7 psi)
  behind a closed throttle. Changing ν from 0.3 to 0.4 changes t by under 3%.
- E must come from the datasheet. `PRINT_MATS` has no modulus field today, so add one, using the hot, wet,
  across-layer value where it is published. Flag a printed tube whose out-of-roundness is large: imperfections are
  why the safety factor is 3.

### 8.3 Orientation and anisotropy
- Across-layer strength is 31–50% of in-layer on Nylon 12CF, 58% on ULTEM 9085, 78% (Z/XY) on TPU and 84% on
  Polymaker PETG (sheets above). The tool's 25–73% FDM range for its own materials is consistent.
- No published burst test of an FDM *tube* by orientation was opened. The UMD 2019 vessels did not state their
  orientation.

### 8.4 Sealing
- Static O-ring glands: 20–30% squeeze, about 75% gland fill, sealing surface Ra 16–32 µin (0.4–0.8 µm), stretch
  0–5% (Marco Rubber).
- FDM Ra (one value per layer height; the paper does not say which surface): 5.5 / 9.2 / 13.1 µm at 0.1 / 0.2 / 0.3 mm layers (PETG; Djurović et al. 2025).
- An uncoated PLA 1/8 in (3.2 mm) wall leaked below 1 psi. Epoxy-coated 1/16 in (1.6 mm) PLA walls held 55–140 psi
  (380–965 kPa) to the first leak, mostly at the tap (UMD Team SPACE 2019).
- The tool's Parker groove proportions (0.75–0.8 depth, 1.3–1.4 width, 20–30% squeeze) agree with Marco on squeeze.
  The finish requirement is missing.

### 8.5 Hose retention beads
- Bead height 0.030–0.040 in (0.76–1.02 mm) for ¼–¾ in tubes and **0.060–0.080 in (1.52–2.03 mm) for 1–3 in tubes**
  (MS33660D → SAE AS5131, per Kitplanes).
- SAE J1231 ("Beaded Ends for Hose Connections and Hose Fittings") covers low-pressure clamped hoses. Its tables are
  paywalled and were not retrieved.
- Clamp on the flat beyond the bead, never on the bead (Mishimoto).
- Tool: 1.5 mm printed bead. **Proposed:** 1.5–2.0 mm for 25–76 mm (1–3 in) tubes, scaled down below 1 in. Add a
  "bead present" check on every printed hose end.

### 8.6 Roundness and tolerance of printed round and tapered tubes
- Knoop and Schoeppner (SFF 2017; ABS-M30, Fortus 400mc, 0.178 mm layers):
  - Roundness error about 0.1–0.32 mm (0.004–0.013 in), growing with diameter.
  - Z-aligned (axis vertical) cylinders had the smallest diameter error but rising roundness error at large
    diameters.
  - The **largest deviations are at the weld line** (the seam). A larger XY shrink factor fixed XY-aligned diameters
    but not roundness.
- The Fusion add-in's `roundcheck.py` already checks the mesh: best-fit circle, deviation, and facet sagitta
  r(1 − cos(π/n)).
- **Proposed (new feature, print side):**
  - Print tubes axis-vertical.
  - Place the seam on one straight line along a non-sealing side (or "aligned", not "random"), away from O-ring
    lands and bead lands.
  - Allow machining stock on sealing bores.
  - Report the expected 0.1–0.3 mm roundness error beside the mesh check, so the mesh is not blamed for printer
    error and the reverse.

### 8.7 Friction of printed walls
- The tool says no printed-tube friction test at intake flow was found. The search turned up:
  - Shepard et al., ASME FEDSM2020-20252 (ABS FFF pipes, 5 mm bore, layers parallel, perpendicular and at 45° to the
    flow, water up to Re 62,000). The abstract gives no friction numbers; the full text was not retrieved.
  - Favero et al., Int. J. Thermofluids 2024: metal L-PBF channels. Darcy f 0.058–0.114, ks 0.12–0.38 mm. 45–90°
    build angles were best, and a horizontal channel had about twice the friction of the best.
- Proposed: cite Favero for AlSi10Mg printed parts. Keep the FDM factor-of-two caveat.

### 8.8 NACA submerged duct (new feature)
Mossman and Randall, NACA RM A7I30 (January 1948):
- Width-to-depth ratio 3–5 (best recovery at about 4–6), curved diverging ramp walls, ramp angle 5–7°.
- Pressure recovery after diffusion about 70–80%.
- A thicker boundary layer cut recovery by about 0.12. Deflectors added 0.02–0.14, depending on velocity ratio.
- The wall ordinates were only in a drawing (Fig. 4), so a generator would have to digitise that figure. **Not
  done; no ordinates claimed.**

---

## 9. Checks the tool should enforce automatically (intake)

| Check | Threshold | Source | Today |
|---|---|---|---|
| NA runner and tube speed | 180–210 ft/s (55–64 m/s) runner; tube sized for 180 ft/s | tool's Engelman note (Engelman not opened) | yes |
| Charge and compressor-inlet speed | 200–300 ft/s (61–91 m/s) | Garrett | partly; not checked |
| Inlet choking | Mim ≥ 0.5 → warn | Fukutani and Watanabe 1979 (abstract) | no |
| Bend radius | R/D ≥ 1.5 | Garrett | Crane K only |
| Expansion cone | ≤ 3.5° per side default, warn > 5°, fail > 7° | NASA CR-2299; Ishikawa and Nakamura 1989 | 7° per side for all cones |
| Contraction cone | ≤ 7° per side (rule of thumb) | Corky Bell, via the tool | yes |
| MAF straight | GM: 6 in (152 mm) centred straight plus GM distances; info if < 10 D after a bend | GM via CPP; Sudo via Bilde | GM: yes; 10 D: no |
| Filter area | K&N outside area = CID × RPM ÷ 20,839; Garrett *media* area at 130 ft/min | K&N, Garrett | yes (Garrett mislabeled) |
| Engelman peak on cruise | show the ±15% band against cruise RPM | Mariucci 2006 | ±10% |
| Resonator IL band | show where insertion loss is positive | Selamet 2001 | no |
| Material temperature margin | suggested max ≥ wall temperature; flag Tg < service temperature | makers' TDS | yes (add Tg flag) |
| Vacuum collapse | SF ≥ 3 on Bryan–Bresse | PVP2022-78354; CERN | no |
| Hose bead | 1.5–2.0 mm on 1–3 in ends; clamp beyond it | MS33660 / AS5131 via Kitplanes; Mishimoto | 1.5 mm noted, not checked |
| Printed seal face | require facing or coating (Ra 0.4–0.8 µm needed against 5.5–13 µm printed) | Marco Rubber; Djurović 2025 | no |
| Overhang and support | not researched further: no source with a number was opened | — | not checked |
| Hot-side coupler | EPDM ≤ 300 °F (149 °C), else silicone | Mishimoto | no |

---

## 10. Public validation data for the automatic intake test

| Case | Geometry given | Measured quantity | Source |
|---|---|---|---|
| Bellmouth shapes | 23 mm (0.906 in) exit, 6 mm radius, ellipse 49 mm (1.93 in) entry, 23 mm long | mass flow 30.02 / 34.83 / 36.15 g/s; CD 0.567 / 0.719 / 0.743 | Blair and Cahoon |
| Runner taper and bellmouth on a single cylinder | 264.5 × 42.0 mm runner, tapers, Ri/D 0.05–1.0 | VE vs RPM, peaks 3,000 / 3,750 / 4,750 | Mariucci 2006 |
| V8 runner sweep | 11–20 in (279–508 mm) runners, 5.4 L | peak hp and torque with RPM | Holdener 2016 |
| Plenum sweep | +40–160 cm³ (2.4–9.8 cu in), 1.8 L four | torque at 1,500 RPM, BSFC trends | Ceviz and Akın 2010 |
| Intake resonator | 89 Hz Helmholtz, 3.0 L V6 | insertion loss by order, RPM, location | Selamet et al. 2001 |
| 90° bend flow | R/D 4 (180° also published), Re 6×10⁴ | hot-wire profiles, recovery about 10 D | Sudo et al. 1998 / 2000 |
| Conical diffusers | 2θ 3–16°, L/D to 25 | Cp maps vs blockage | Dolan and Runstadler 1973 |
| NACA duct | W/D 2–6, 7° ramp | recovery vs velocity ratio | Mossman and Randall 1948 |
| Filters | OE box, 120 cfm; Duramax element, 609 cfm | initial restriction, efficiency | K&N 33-5142; S&B ISO 5011 |

---

## 11. Not found, not verified or not retrieved

- **Not opened:** Engelman's ASME paper 73-WA/DGP-2 (the 180–210 ft/s and the 1.19 feed-area figures stay "as cited
  by the tool"). Also Winterbone and Pearson's books, Heywood ch. 6–7 (Taylor's Z = 0.6 inlet Mach index), Blair's
  *Design and Simulation of Four-Stroke Engines*, Blair's Airbox Design parts 1–2, and the SAE J1231 tables.
- **Not retrieved** (site refused or errored): Broatch et al. 2018 (elbow radius and whoosh), the KTH/DiVA compressor
  installation thesis (robots unreachable), the ResearchGate pages, a K&N heat-soak blog, the Fast Radius / HP MJF
  chemical chart (redirect), a PMC nylon-CF roughness paper (not on the allowlist), and the Bambu ASA TDS (not on the
  allowlist).
- **Not found with numbers:**
  - Bellmouth spacing from walls and neighbours.
  - Measured ITB vs single-throttle idle, response or sound.
  - ~~Throttle-body size vs dyno.~~ (two measured anchors in pass 3, P3.3)
  - Intake orifice noise spectra in dB from an open source (Selamet's levels are in figures).
  - Measured FDM tube burst by orientation.
  - Creep data for any printed nylon at under-hood temperature.
  - ~~A contraction-angle loss limit.~~ (closed pass 3: Crane and Rennels forms, see Follow-up pass 3, P3.1)
  - NACA duct wall ordinates (figure only).
  - The Shami diffuser angle convention (included or half): still not stated; pass 3 showed it cannot be recovered from his numbers.
- **Weak sources, used only as noted:** Holley and HP Academy blogs, the FSAE conference paper by Raj et al. 2016
  (inconsistent areas; not used for numbers), and vendor ISO 5011 reports.

## 12. Sources opened (author, title, year, URL)

1. G. P. Blair, W. M. Cahoon, Design of an Intake Bellmouth, Race Engine Technology (n.d. in copy) — https://ls1tech.com/forums/attachments/forced-induction/730811d1722642283-s-b-velocity-stack-plus-filterwears-best-bell-gordon-p-blair.pdf
2. V. E. Mariucci, Experimental and Computational Investigation of the Effect of Primary Intake Runner Geometry…, OSU MS thesis, 2006 — https://mae.osu.edu/media/document/2021-11-24/v_mariucci_thesis.pdf
3. M. A. Ceviz, M. Akın, Design of a new SI engine intake manifold with variable length plenum, Energy Conv. Mgmt 51, 2010 — https://www.slideshare.net/slideshow/design-of-intake-manifold/53146606
4. M. F. A. Harazi et al., Effects of air intake runner length and diameter on VE of SI engine, Jurnal Teknologi 87(5), 2025 — https://journals.utm.my/jurnalteknologi/article/view/21157
5. G. Vichi et al., Development of an engine variable geometry intake system for a Formula SAE application, Energy Procedia, 2015 — https://flore.unifi.it/retrieve/e398c37b-d5ca-179a-e053-3705fe0a4cff/ATI2014_Romani.pdf
6. R. Holdener, Attitude Adjustment: 5.4L Variable Runner Intake Test, StreetMuscle, 2016 — https://www.streetmusclemag.com/tech-stories/attitude-adjustment-5-4l-variable-runner-intake-test/
7. A. Ohata, Y. Ishida, Dynamic Inlet Pressure and Volumetric Efficiency of Four Cycle Four Cylinder Engine, SAE 820407, 1982 (abstract) — https://saemobilus.sae.org/papers/dynamic-inlet-pressure-volumetric-efficiency-four-cycle-four-cylinder-engine-820407
8. I. Fukutani, E. Watanabe, An Analysis of the VE Characteristics of 4-Stroke Engines Using the Mean Inlet Mach Number Mim, SAE 790484, 1979 (abstract) — https://saemobilus.sae.org/papers/analysis-volumetric-efficiency-characteristics-4-stroke-cycle-engines-using-mean-inlet-mach-number-mim-790484
9. B. Hall, G. Wheatley, M. Zaeimi, On the Design of the Manifold for a Race Car, Periodica Polytechnica ME 65(2), 2021 — https://researchonline.jcu.edu.au/67049/7/67049_Bevan_and_Wheatley_2021.pdf
10. L. J. Hamilton, J. S. Cowart, J. J. Rozich, The Effects of Intake Geometry on SI Engine Performance, SAE 2009-01-0302 (abstract) — https://saemobilus.sae.org/papers/effects-intake-geometry-si-engine-performance-2009-01-0302
11. C. J. Shami, Air Induction Design for Restricted Race Engines, Duke MS thesis, 2014 — https://dukespace.lib.duke.edu/server/api/core/bitstreams/8b4dd896-0774-4975-95c7-4db40287db95/content
12. K&N, Air Filter Test Document 33-5142 (ISO 5011) — https://media.knfilters.com/prod/media/dynocharts/33-5142.pdf
13. S&B Filters, ISO 5011 test results 66-2129D — https://1066071.app.netsuite.com/core/media/media.nl?id=54947&c=1066071&h=33c08b8699d3bb2d97de&_xt=.pdf
14. Garrett Motion, Air filter selection for your turbo — https://www.garrettmotion.com/knowledge-center-category/racing-and-performance/air-filter-selection-for-your-turbo
15. K&N, Test method — https://www.knfilters.com/testmethod.htm
16. C. Leeper (with K&N permission), Air Filter Flow Calculations — https://gnttype.org/techarea/turbo/airfilter.html
17. İ. H. Savcı, R. Şener, İ. Duman, Signal noise reduction of the MAF sensor using a flow conditioner, Flow Meas. Instrum. 83, 2022 (abstract) — https://www.sciencedirect.com/science/article/abs/pii/S0955598622000024
18. G. Russell, 5 factors that impact thermal mass flowmeter accuracy, Processing, 2018 — https://www.processingmagazine.com/process-control-automation/instrumentation/flow-measurement/article/55350292/5-factors-that-impact-thermal-mass-flowmeter-accuracy-flow-profile-and-conditioning
19. F. X. Dolan, P. W. Runstadler, Pressure Recovery Performance of Conical Diffusers at High Subsonic Mach Numbers, NASA CR-2299, 1973 — https://ntrs.nasa.gov/api/citations/19730022195/downloads/19730022195.pdf
20. K. Ishikawa, I. Nakamura, Performance Chart and Optimum Geometries of Conical Diffusers…, JSME Int. J. 32(4), 1989 (abstract) — https://www.jstage.jst.go.jp/article/jsmeb1988/32/4/32_4_559/_article/-char/en
21. Holley, Throttle body size explained — https://www.holley.com/blog/post/throttle_body_size_explained_why_bigger_isn_t_always_better/
22. HP Academy, The pros and cons of individual throttle bodies — https://hpacademy.com/blog/the-pros-and-cons-of-individual-throttle-bodies
23. B. Zhao et al., Impact of inlet distortion on turbocharger compressor stage performance, Appl. Therm. Eng. 124, 2017 (abstract page) — https://www.sciencedirect.com/science/article/abs/pii/S1359431117318574
24. AJ Design, Dyno correction factor — https://ajdesigner.com/dyno-correction-factor/
25. Cobb Tuning, SF Intake Air Box Testing — https://www.cobbtuning.com/sf-intake-air-box-testing/
26. A. Selamet, V. Kothamasu, J. M. Novak, Insertion loss of a Helmholtz resonator in the intake system of IC engines, Applied Acoustics 62, 2001 — https://mae.osu.edu/media/document/2021-12-08/j42.pdf
27. B. Olson (Mann+Hummel), US 8,011,469 B2 Tunable sound transmission device, 2011 — https://patents.google.com/patent/US8011469
28. J. Yamagishi, T. Wakamatsu, Visualization of Air Current when Noise Occurs with Throttle Rapidly Opening, Honda R&D Tech. Rev., 2012 — https://global.honda/en/technical-review/PDF/024-1/024-1_65e.pdf
29. C. Novak, Implementation of Manifold Bridge Tuning for Noise Control of an Automotive Intake System, U. Windsor PhD, 2005 — https://core.ac.uk/download/72776269.pdf
30. B. S. Soriano et al., Steady Discharge Coefficient in Internal Combustion Engine, ENCIT 2012 — https://abcm.org.br/anais/encit/2012/links/pdf/ENCIT2012-158.pdf
31. F. Anaclerio et al., The Influence of the Intake Geometry on the Performance of a Four-Stroke SI Engine for Aeronautical Applications, Energies 17, 2024 — https://www.mdpi.com/1996-1073/17/21/5309
32. K. Sudo, M. Sumida, H. Hibara, Turbulent flow through a circular-sectioned 180° bend, Exp. Fluids 28, 2000 (abstract) — https://link.springer.com/doi/10.1007/s003480050007
33. K. G. Bilde, K. Sørensen, J. Hærvig, Decay of secondary motion downstream bends in turbulent pipe flows, Phys. Fluids 35, 2023 — https://vbn.aau.dk/ws/portalfiles/portal/510200736/preprint_BILDE2022_Decay_of_secondary_motion_downstream_bends_in_turbulent_pipe_flows.pdf
34. Prusa Research, Prusament PETG V0 TDS, 2023 — https://cdn.shopify.com/s/files/1/1745/6181/files/prusament-petg-v0-technical-data-sheet.pdf
35. Polymaker, PolyLite PETG TDS v5.4 — https://polymaker.com/wp-content/uploads/lana-downloads/PolyLite_PETG_TDS_EN_V5.4.pdf
36. Stratasys, FDM Nylon 12CF MDS 0824a — https://prod-cms.stratasys.com/contentassets/fd47e7ef3b284c3e8485338bc7fc75b2/mds_fdm_nylon-12cf_0824a.pdf
37. Stratasys, FDM ULTEM 9085 MDS 0426a — https://www.stratasys.com/contentassets/264560ca109a4876a3761fde68c3ab5e/mds_fdm_ultem9085_0426a.pdf
38. Victrex, AM 450 filament TDS — https://www.victrex.com/-/media/downloads/datasheets/tds-am-450-fil.pdf
39. Bambu Lab, TPU 95A TDS — https://cdn.shopify.com/s/files/1/0645/5876/0155/files/Bambu_TPU_95A_Technical_Data_Sheet.pdf
40. Stratasys, SAF chemical resistance to automotive chemicals, white paper 0624a — https://prod.stratasys.com/contentassets/93ab3976bade4e2ca7d44c7da7ac4fc1/wp_saf_chemical-resistance-auto-chemicals_a4_0624a-2.pdf
41. W. M. Kirkland, C. R. Bett, Simplified Formulas for External Pressure Design, ASME PVP2022-78354 — https://www.osti.gov/servlets/purl/1897867
42. V. Parma, Cryostat Design, CERN (arXiv 1501.07154) — https://arxiv.org/pdf/1501.07154
43. Team SPACE, Development of an Additively Manufactured Rigid Spacesuit Component, U. Maryland, 2019 — https://api.drum.lib.umd.edu/server/api/core/bitstreams/7648ec7e-2eb0-422d-8072-518f9b035265/content
44. T. G. Shepard et al., Impact of Print Parameters on Pressure Drop in Turbulent Flow Through 3-D Printed Pipes, FEDSM2020-20252 (abstract) — https://researchonline.stthomas.edu/esploro/outputs/conferenceProceeding/IMPACT-OF-PRINT-PARAMETERS-ON-PRESSURE/991015164200403691
45. G. Favero et al., Effect of the building orientation on additively manufactured copper alloy: hydraulic performance, Int. J. Thermofluids 23, 2024 — https://www.research.unipd.it/bitstream/11577/3529103/2/1-s2.0-S2666202724002313-main.pdf
46. Mishimoto, Boots, Blowouts, and Boost Tubes, 2014 — https://www.mishimoto.com/engineering/2014/11/boots-blowouts-and-boost-tubes-how-to-build-a-reliable-cac-piping-system
47. SAE J1231_202104 Beaded Ends for Hose Connections and Hose Fittings (scope page) — https://saemobilus.sae.org/standards/j1231_202104-beaded-ends-hose-connections-hose-fittings
48. Road Race Engineering, IC pipe beading — https://roadraceengineering.com/eclipsetech/icpipebead.htm
49. Kitplanes, To Bead or Not to Bead? — https://www.kitplanes.com/to-bead-or-not-to-bead/
50. Marco Rubber, O-ring groove design considerations — https://www.marcorubber.com/o-ring-groove-design-considerations.htm
51. F. Knoop, V. Schoeppner, Geometrical Accuracy of Holes and Cylinders Manufactured with FDM, SFF 2017 — https://utw10945.utweb.utexas.edu/sites/default/files/2017/Manuscripts/GeometricalAccuracyofHolesandCylindersManufa.pdf
52. S. Djurović et al., Influence of Layer Height on the Surface Roughness of FDM Printed PETG Parts, ICPES 2025 — https://scidar-helper.kg.ac.rs/bitstream/123456789/22692/1/INFLUENCE%20OF%20LAYER%20HEIGHT%20ON%20THE%20SURFACE%20ROUGHNESS%20OF%20FDM%20PRINTED%20PETG%20PARTS.pdf
53. E. A. Mossman, L. M. Randall, An Experimental Investigation of the Design Variables for NACA Submerged Duct Entrances, NACA RM A7I30, 1948 — https://apps.dtic.mil/sti/tr/pdf/ADA800887.pdf
54. Garrett Motion, How to size charge air tubing — https://www.garrettmotion.com/knowledge-center-category/racing-and-performance/how-to-size-charge-air-tubing
55. Garrett Motion, Turbo system optimization — https://www.garrettmotion.com/racing-and-performance/choosing-a-turbocharger/turbo-system-optimization/
56. E. Haddad, D. Chalet, P. Chesse, Improved throttle valve modeling for SI engine simulations, Proc IMechE D 233(6), 2019 (abstract) — https://bvbvf1.bib-bvb.de/vufind/PrimoRecord/cdi_hal_primary_oai_HAL_hal_01802146v1
57. R. Holmbom, L. Eriksson, Analysis and Development of Compact Models for Mass Flows through Butterfly Throttle Valves, SAE 2018-01-0876 (abstract) — https://saemobilus.sae.org/papers/analysis-development-compact-models-mass-flows-butterfly-throttle-valves-2018-01-0876
58. B. Byam et al., Experimental Approach to Design, Build, and Test a Throttle Body and Restrictor System for FSAE, SAE 2006-01-0748 (abstract; no numbers) — https://saemobilus.sae.org/papers/experimental-approach-design-build-test-a-throttle-body-restrictor-system-formula-sae-racing-2006-01-0748
59. S. Raj et al., Analysis of Air Intake for Formula SAE Vehicle, ISFT 2016 (not used for numbers) — https://rdi.rmutsb.ac.th/digipro/isft2016/content/papers/Paper%2085.pdf
60. ANSYS, CFX theory guide 4.2.3 Automatic Near-Wall Treatment for Omega-Based Models — https://ansyshelp.ansys.com/public/views/secured/corp/v252/en/cfx_mod/i1346068.html
61. G. Herrmann, Instability Analysis of Cylindrical Shells Under Hydrostatic Pressure (NASA NTRS; nothing used) — https://ntrs.nasa.gov/api/citations/19630000951/downloads/19630000951.pdf
62. PubMed record, roundness and cylindricity deviations of AM parts, IJAMT 121, 2022 (abstract; nothing used) — https://pubmed.ncbi.nlm.nih.gov/35919564/

---

## Follow-up 2026-11-23 pass 3

Gaps from section 11 worked on: Engelman's constants and runner speed, bellmouth spacing, throttle-body sizing, ITB
against single throttle, printed-tube burst, printed-nylon creep, a contraction loss limit, and the Formula SAE
diffuser angle convention. Tags as in the exhaust brief (verified / maker's claim / derived / unverified).
Data: `validation/exhaust-design/exhaust_design_followup_p3.json` (intake block).

### Summary for the fabricator (pass 3), ranked

1. **Contractions: replace "7° per side is the limit" with a loss figure** — *rule change; benefit medium; effort
   S*. Crane TP-410's conical contraction loss is K = 0.8 sin(θ/2)(1 − β²) below 45° included (θ is the included
   angle in the code that encodes it): 0.097 (1 − β²) at 14° included (7° per side), 0.21 at 30°, 0.31 at 45°, 0.5 for
   a sharp step (derived from the formula). Rennels: a lip radius above 0.14 × the small diameter stops separation.
   So a contraction up to 45° included loses at most about 60 % of a sharp step and is never the governing loss; the
   tool's 7°-per-side wording is right for diffusers (pass 1 item 2) and over-strict for contractions. Show the K.
2. **Runner-speed band: cite the measured history instead of Engelman alone** — *new data; effort S*. Engelman's
   paper is still not open. An engine-history note collects inlet mean gas speeds at peak power: about 55 m/s (180
   ft/s) for supercharged or tortuous inlets, about 75 m/s (246 ft/s) for tuned naturally aspirated ones; Mundy
   1957 202 ft/s (61.6 m/s) at 4,000 ft/min piston speed, 253 ft/s (77 m/s) at 5,000; Taylor's Mach 0.58 for a
   methanol racer; Ricardo 250 ft/s (76 m/s) (Grand Prix Engines Note 34, unnamed author). The tool's 180–210 ft/s
   sits at the low (tortuous) end; a tuned NA runner may peak nearer 240–250 ft/s. Keep the band but widen the note.
3. **Throttle body size: two measured anchors** — *new data; effort S*. 5.3 L LS, 87 → 92 mm (+12 % area): +7.3 hp
   (+1.7 %) and +4.4 lb-ft, only above about 4,000–4,500 rpm (LSX Mag / Holdener). 427 cu in LS7, single 90 mm
   against eight 50 mm ITBs (2.47 × the area) on a new downdraft manifold: 641 → 673 hp (+5.0 %), 571 → 605 lb-ft
   (+6.0 %), torque peak 200 rpm earlier; runners changed too (Holdener, Speedmaster). The tool should show "a bigger
   throttle is worth 1–2 % when it is not the restriction" rather than a pass/fail.
4. **FSAE diffuser angle convention: still not stated anywhere** — *documentation; effort S*. Shami (Duke 2014)
   gives 12.3°, 9.2° and 6.0° for 5.5, 7.5 and 9.5 in (140, 191, 241 mm) diffusers without saying half or
   included. The first two lengths imply the same exit under either reading (81 mm if half angles, 50 mm if
   included; derived), the third fits neither, so the convention cannot be recovered. His GT-Power result: 9.2° and
   6.0° within 0.12 % of each other, both +2.8–2.9 % over 12.3°. Two more FSAE sources (UNESP 2024, CFR 2015) also do
   not state it. Measured bench (CFR 2015): 8° and 6.3° tapers, 138 and 134 cfm at 30 in H₂O. The tool should keep
   saying which convention it uses and treat outside sources as ambiguous.
5. Not closed (no source with numbers found): bellmouth spacing to walls and neighbours; ITB idle, response and sound
   measurements; printed-tube burst by orientation; printed-nylon creep at under-hood temperature.

### P3.1 Contraction losses (closes "a contraction-angle loss limit")

* Crane TP-410 (2009), as encoded in the MIT-licensed `fluids` library: K₂ = 0.8 sin(θ/2)(1 − β²) for θ < 45°, else
  0.5 √(sin(θ/2)) (1 − β²); θ from 2 atan((D₁ − D₂) ÷ 2L), so θ is the **included** angle; K₂ referred to the small
  pipe. **verified (code)**
* Rennels & Hudson (2012): sharp contraction K = 0.0696 (1 − β⁵) λ² + (λ − 1)², λ = 1 + 0.622 (1 − 0.215 β² − 0.785
  β⁵); rounded entry adds rc/D₂ terms, and rc > 0.14 D₂ prevents wall separation. **verified (code)**
* Derived values (Crane form, per unit (1 − β²)): 14° 0.097; 20° 0.139; 30° 0.207; 45° 0.31; 60° 0.354; 90° 0.420;
  180° 0.500.
* Proposed: on the Intake tab, label contractions with their K and the extra pressure loss at the computed runner
  speed; keep the 7°-per-side (14° included) wording only for expansions.

### P3.2 Runner speed history (Engelman still not opened)

Grand Prix Engines "Note 34: Optimum gas velocity at inlet" (author not named; initials DST): Pomeroy (c. 1910) about
200 ft/s (61 m/s); Ricardo (c. 1918) 250 ft/s (76 m/s) for most power per valve area; Ricardo's 1922 Vauxhall peak
at 173 ft/s (52.7 m/s); Mantell (1930s) 180 ft/s (54.9 m/s) at the inlet, 300 ft/s (91.4 m/s) at the carburettor
choke; Mundy (1957) 202 ft/s (61.6 m/s) at 4,000 ft/min (20.3 m/s) piston speed, 253 ft/s (77 m/s) at 5,000 ft/min
(25.4 m/s); Taylor (1968) Mach 0.58, about 70 m/s (230 ft/s), methanol; statistics 1906–1998 about 55 m/s for
supercharged or tortuous systems, about 75 m/s for tuned NA; turbo engines 1982–88 ran lower. The optimum falls
with inlet drag and better atomisation. **verified (secondary compilation)**. The tool (web/index.html near line
30907) reports the runner speed against "the 180 to 210 ft/s Engelman found best".

### P3.3 Throttle bodies and ITBs (narrows two gaps)

* LSX Magazine (N. Adams, words; R. Holdener, tests at Westech, Holley EFI, 2025): L33 5.3 L with cam and headers,
  stock 87 mm 426.5 hp / 411.4 lb-ft, AccuFab 92 mm 433.8 / 415.8; gains only above about 4,000–4,500 rpm.
  **verified**
* Speedmaster (R. Holdener, Westech SuperFlow dyno, 2016): 427 cu in LS7-type, factory composite intake with a
  90 mm throttle 641 hp at 6,700 / 571 lb-ft at 5,200; individual-runner downdraft with eight 50 mm throttles 673 hp
  at 6,700 / 605 lb-ft at 5,000. Runner geometry changed with the throttles. No idle vacuum reported. **verified**
* HP Academy, ITB pros and cons: no measurements; notes that a MAP signal averaged across ITB runners barely moves
  while each cylinder's runner pressure drops sharply, so load sensing needs throttle angle (qualitative).
* Earlier passes' Cavalcanti ITB case remains confounded.

### P3.4 Diffuser angle convention (FSAE)

* Shami 2014 (Duke MS): 12.315°, 9.17173°, 6.03477° for 5.5, 7.5, 9.5 in diffusers; "conical diffuser angle", no
  convention; GT-Power peak 68.98, 70.91, 70.99 hp at 9,000 rpm; torque 56.75, 57.97, 57.91 N·m at 8,000 rpm.
  Derived check: L × tan θ = 30.5, 30.8, 25.5 mm (half-angle reading) or L × tan(θ/2) = 15.1, 15.3, 12.7 mm
  (included reading); first two consistent with either, third with neither.
* Komatsu 2024 (UNESP TCC, CFD only): convergence 5–12° and divergence 3–10° labelled only "graus"; 6° convergence
  best (2,950 Pa), divergence 3° lowest (2,788 Pa); orifice plate 33,336 Pa.
* Shelagowski and Mahank 2015 (ASEE NCS): 20.0 mm (0.787 in) throat, 8° and 6.3° "taper"; CFD separation above 7°;
  bench 138 and 134 cfm at 30 in H₂O, above their own isentropic choked estimate of 132 cfm (a measurement or
  conversion problem the paper does not resolve). **verified**

### P3.5 Still not found (pass 3)

* Bellmouth spacing: the only opened source (AEDC-TR-95-5, 1995, plenum scale model) found vortices at bare bellmouths
  and recommends extension cones of 45° half-angle or less; gap guidance is in a figure not reproduced. No engine
  airbox spacing data.
* ITB vs single throttle idle, response and sound in numbers.
* Printed-tube burst by orientation (two candidates opened were tensile/bending and axial buckling only; a PMC paper
  was behind a browser check, **not retrieved**).
* Printed nylon creep at under-hood temperature: only room-temperature CF-PET (Gebrehiwot et al. 2024, CC BY: at 25
  MPa and 3,000 s, strain 0.0056 / 0.0050 / 0.0037 at 0° / 45° / 90° infill; rupture from 30 MPa at 0°) and PAHT-CF at
  45 °C (stage II rate only; Dimitrellou et al. 2024, CC BY). Neither is an under-hood figure.
* Engelman's ASME 73-WA/DGP-2 (not found online).

### P3 intake sources opened

* C. Bell, `fluids.fittings` (Crane TP-410 2009; Rennels & Hudson 2012). https://fluids.readthedocs.io/_modules/fluids/fittings.html
* Grand Prix Engines, "Note 34: Optimum gas velocity at inlet". https://www.grandprixengines.co.uk/Note_34.pdf
* N. Adams / R. Holdener, "Size Matters: TBSS Throttle Body Dyno Test", LSX Magazine 2025. https://www.lsxmag.com/?p=20045
* R. Holdener, "Speedmaster LS7 downdraft intake test", 2016. https://www.speedmaster79.com/blog/speedmaster-ls7-downdraft-intake-test
* BM Racing, 90 mm vs 105 mm (no numbers). https://bmracing.com/blog/post/dyno_tested_factory_ls_90mm_drive-by-wire_throttle_body_vs_holley_efi_105mm/
* HP Academy, "The pros and cons of individual throttle bodies". https://hpacademy.com/blog/the-pros-and-cons-of-individual-throttle-bodies
* C. J. Shami, Duke MS thesis 2014 (re-read for the angle). https://dukespace.lib.duke.edu/server/api/core/bitstreams/8b4dd896-0774-4975-95c7-4db40287db95/content
* J. A. Komatsu, UNESP TCC 2024. https://repositorio.unesp.br/bitstreams/c0dc59b4-8f14-4533-b17e-b5c8b2b6e3b9/download
* L. M. Shelagowski, T. A. Mahank, ASEE NCS 2015. https://www.asee-ncs.org/proceedings/2015/Paper%20files/Student_Papers/2015_ASEE_NCS_Conference_submission_29.pdf
* J. A. Reed, R. Hiers, AEDC-TR-95-5, 1995. https://apps.dtic.mil/sti/tr/pdf/ADA294993.pdf
* E3S Web of Conferences 2024, velocity stack diameter on a Honda single (abstract). https://doaj.org/article/6476e93a53404eac807bd81a867960b5
* S. Z. Gebrehiwot et al., *Composites Part C* 15:100530, 2024 (CC BY). https://acris.aalto.fi/ws/portalfiles/portal/164003634/1-s2.0-S2666682024000999-main.pdf
* S. Dimitrellou et al., *J. Mater. Eng. Perform.* 33(7), 2024 (CC BY). https://link.springer.com/content/pdf/10.1007/s11665-024-09144-9.pdf
* Also opened, no usable data: Ford patent US 4,501,235 (OSTI record and PDF); UVic 2020 report; EngrXiv buckling note; Polymer Testing 2023 PA12 abstract (DOAJ).

## Follow-up 2026-11-23 pass 4 (intake sound)

The intake-sound deep dive is written up separately in `docs/RESEARCH_INTAKE_SOUND_2026-11-23.md`, with data in
`validation/intake-sound/`. Headline points for this brief:

- **Knutsson (KTH 2009), opened.** This closes "not retrieved" from pass 1 and the engine-noise brief.
  - Filter paper adds more than 5 dB only around the box's first resonance (about 350 Hz).
  - The intake is linear upstream of the manifold (a 3rd-order shock would need 14 m / 46 ft).
  - A monopole mouth model fits the measured orifice level at 75–600 Hz.
- **Throttle acoustics, measured** (Harrison, De Soto, Rubio 2004).
  - Above 5° open, the throttle barely changes the intake resonances.
  - Model it as a neck 20–30 % as long as its geometric equivalent.
  - Part-throttle quiet comes from the weaker valve source, not from the blade reflecting the sound.
- **Section 6's Selamet item stands.** New tunings come from Honda: a coupe's 195 Hz branch, with the mouth moved to the
  fender for +20 dB on order 3, and the NSX's 450 Hz quarter-wave pipes.
- **Turbo.** About −15 dB(A) on intake sound through the compressor (Honda NSX). Compressor noise bands are from
  Pai (Loughborough 2015).

Could-not-verify update (section 11): **closed** "intake orifice noise spectra in dB from an open source", but only
partly. Knutsson's levels are in plots; the anchors that do have numbers are listed in the new brief. Still open:
airbox / open filter / ITB levels on one engine, TL by filter type, ITB sound in dB.
