# The sounds that happen only while the engine changes state — research brief, 2026-11-23

Start-up, cold fast idle, blips, the pull through the gears, lift-off and overrun (burble, pops, crackle), shifts, the
rev limiter and launch control. Reading and writing only: no solver, sound or CFD runs; small arithmetic scripts only
(shown). Statements about what Exhaust Tuner does today come from reading `web/index.html` on branch windows-app (commit
58aff35). Data: `validation/transient-sounds/` (README there). Tags: **verified** (read in the opened source),
**maker's claim / maker's help** (patent, ECU help page, service bulletin), **press claim**, **derived** (arithmetic
shown), **unverified** (forum, or not opened).

This brief adds to, and does not repeat: RESEARCH_SOUND_ACCURACY (pass 2 P2-10 blip rates, P2-6 after-fire patents),
RESEARCH_TWIN_IDLE_THROB (inertia data, coast-down test), RESEARCH_LOUDNESS_AND_DRONE (+20 dB pops-and-bangs case),
RESEARCH_VALVED_EXHAUST (cold-start valve step), RESEARCH_EMISSIONS_LEGAL_BUILDS (light-off delay), RESEARCH_TAILPIPE_TO_EAR.

**Emissions note that governs this whole brief.** Calibrations that keep fuel on during overrun with the spark near
zero advance, ignition-cut limiters and ignition-cut launch/antilag all send unburned fuel into the exhaust, where it
burns in the manifold, the catalyst or the muffler. Every source that discusses it ties this to catalyst overheating or
failure (HP Tuners, MaxxECU, Wikipedia, HP Academy, the US 7,497,805 patent; § 3.5). The tool should model the after-fire
a *stock* calibration produces and show how the exhaust design makes it more or less audible; it should never offer
"add pops" as a calibration recommendation, and it should label any after-fire played from a non-stock map as a
catalyst-damaging, non-compliant condition.

---

## Part 0. One-page summary for the fabricator

What people judge an exhaust by — the bark, the blip, the pull, the burble — is mostly the *same pipes* driven by a
changing engine. The tool already plays a physically modelled blip (throttle travel, manifold filling, inertia, fuel cut)
and a linear sweep. What it lacks is the rest of a drive: a start, a cold idle, real gear pulls, the lift-off before the
fuel cut, and the limiter. Most of these are cheap rules on top of runs the solver can already do.

### Ranked changes

| # | Change | Kind | Why you would hear it (evidence) | Effort |
|---|---|---|---|---|
| 1 | **Add the fuel-cut delay to the blip and every lift-off.** Today the fuel is cut the moment the throttle has closed. Real calibrations wait 0.2–0.5 s at low rpm and up to 1–3 s at high rpm before cutting. During that wait the engine fires at closed throttle, about 20–25 kPa manifold pressure (6–7.5 inHg absolute): weak, late, scattered burns. That is the stock "burble" on lift-off. | rule change | Haltech: 200–500 ms low rpm, 2,500–3,000 ms high rpm; MoTeC tutorial: about 1,000 ms typical; MaxxECU: engine-braking MAP about 20 kPa (§ 3.1). The tool's existing part-throttle and idle runs bracket this state. | S |
| 2 | **A drive-cycle player**: start → cold fast idle → warm idle → blips → pull through the gears → lift-off → overrun → idle. Each element is listed in the table below with what drives it. | new feature | It is how owners listen to an exhaust. Most elements reuse runs the tool already makes. | M |
| 3 | **Pull through the gears from the power curve**, not a linear 6 s sweep of no-load runs. Per-gear rise for a typical 1,600 kg (3,530 lb) V8 car: about 2,800 / 1,350 / 760 / 470 / 230 rpm/s in 1st–5th, with 40–150 ms (DCT, automatic) or about 0.5–1 s (manual) torque gaps between them. | rule change + new feature | Standard longitudinal dynamics (§ 2.1); shift times § 2.2. The tool's pull uses the no-load runs and a straight ramp (checked: `how==='pull'`, `base=t=>r0+(r1-r0)*t/dur`), so it plays neither the full-load sound nor the gear rhythm. | M |
| 4 | **Make the idle variation not repeat within 20 s.** The idle's cycle-by-cycle sequence is looped every 20 cycles (checked: `SND_Q.n = 20`), which is 3.0 s at 800 rpm and 1.6 s at 1,500 rpm (derived). Listeners detect repeated noise with periods up to 10 s untrained and 20 s trained. | rule change | Warren et al. 2001 (§ 6.3). | S–M |
| 5 | **Cold start and fast idle as a state with its own runs**: 1,200 rpm, combustion centred 80–110° ATDC for 10–60 s, then decaying to warm idle; the exhaust gas still cool, so every pipe resonance starts 15–35 % lower in pitch and drifts up over the first minutes. | new feature | Hedinger et al. 2017 (1,200 rpm, CoC 80–110° ATDC); Audi TSB: louder, different, afterburning in the manifold; warm-up temperatures in `validation/durability/` (§ 4). | M |
| 6 | **Inertia default and free-rev check.** Instant full torque on the tool's 0.10 kg m²/L gives about 8,400 rpm/s at 11 bar BMEP; a dual-mass-flywheel four in a published driveline model has about 0.32 kg m² in neutral (about 0.16 kg m²/L if 2.0 L), giving about 5,200 rpm/s, close to the one measured road-car report (4,600 rpm/s). Offer presets: light flywheel 0.04, single-mass 0.07–0.10, dual-mass 0.14–0.18 kg m²/L; bike crank+clutch separately. Down rates are 3–6× slower than up rates (derived from friction + pumping). | new data + rule change | § 1. | S |
| 7 | **Overrun after-fire as an event model tied to the exhaust design**, not a level knob: pops only while rpm falls, only from fired-but-unburned cycles (the DFCO delay, the re-entry, misfires), more audible with less volume and fewer mufflers before the tip, louder with leaks letting air in, quieter with a catalyst (which burns the fuel instead — and is damaged by it). | new feature | Mechanisms: US 4,098,241, US 5,425,233, Audi TSB, forum consensus on air leaks (§ 3). The energy of one unburned 0.5 L cylinder charge at 25 kPa MAP is about 400 J, enough to raise a 6 L (366 in³) muffler 27 kPa if burned at constant volume (derived upper bound). | M |
| 8 | **Rev limiter rhythm.** Hard fuel cut bounces at about 5–18 Hz in neutral and 2–9 Hz in a low gear (derived from up/down rates and 100–400 rpm hysteresis); soft cut drops random single firings (10–30 % target cut). Spark cut is the one that crackles. | new feature (rule-based) | ECU help pages (§ 5). | S |
| 9 | **Owner measurement: log rpm at ≥ 10 Hz through one blip, one coast-down and one pull**, with the recording. Settles inertia, the DFCO delay and the fuel-return rpm for his own engines. | needs an owner measurement | No published free-rev data for road cars was found. | S (owner) |

### The drive-cycle player, element by element

| Element | What drives it | How the tool should make it | Expected audible value |
|---|---|---|---|
| Crank (starter) | starter speed, compression pulses | **cosmetic** (recorded starter layer or skip; cranking speed not verified) | low; but its absence is noticed |
| First fire and flare | first cycles reach ~1,200 rpm (one GDI study) | **rule-based** speed trace (rise in 1 cycle, overshoot, settle to fast idle over 1–3 s) on cold runs | high: "the bark" |
| Cold fast idle | 1,200 rpm, very late combustion, high friction (2.1× at 20 °C) | **physically modelled**: runs at cold-idle spark and wall/gas temperatures, through the real pipes | high: louder, harsher, lower-pitched resonances |
| Warm-up drift | gas temperature 50 → 300 °C at the manifold over ~2 min | **rule-based** from the temperature tables: resonance frequency ∝ √T | medium (heard on a long recording) |
| Blips | inertia, throttle travel, manifold filling, DFCO | **physically modelled** (exists, round three) + rule 1 (DFCO delay) | high |
| Pull through the gears | power curve, gearing, mass, shift time | **physically modelled** speed trace (§ 2.1) playing the full-throttle runs | high |
| Shift | torque cut / ignition retard, 40 ms–1 s gap, rpm drop to the next gear | **rule-based** (crossfade to fuel-cut/overrun runs for the gap) | medium-high |
| Lift-off burble | closed-throttle firing during the DFCO delay | **physically modelled** (closed-throttle runs at 20–25 kPa MAP) with larger cycle scatter | high |
| Overrun silence | fuel cut | **physically modelled** (motored runs exist) | medium |
| Pops/crackle | unburned fuel + air + heat in the pipe | **rule-based event model** on top of the runs; level uncalibrated | high when present; stock cars rarely |
| Limiter | cut pattern and hysteresis | **rule-based** | medium |
| Launch/antilag | retarded spark, cut | **cosmetic** and flagged as non-compliant street use | low for this owner |

---

## 1. Free-rev and blip dynamics

### 1.1 Findings

- **Measured free acceleration (verified, already in repo):** Honda GX160 single, 0.01486 kg m², 398.9 rad/s² peak
  (about 3,800 rpm/s); forum four 4,600 rpm/s (unverified); press claims 10,000–28,400 rpm/s for supercar V12s and a
  9,000 rpm flat-six. No measured road-car or motorcycle free-rev log was found in this pass either (one extended search
  returned dyno-sheet and forum pages without rates).
- **Dual-mass flywheel inertia (verified values, mapping partly inferred):** He et al. 2019 (Shock and Vibration,
  4-cylinder 4-stroke driveline model) give I7 = 0.133 kg m² and I8 + I9 = 0.062 + 0.0781 = 0.140 kg m², with the
  primary/secondary ratio µ = I7/(I8 + I9) ≈ 0.95 inside a recommended 0.7–1.1. Six smaller inertias (sum 0.046 kg m²)
  are not labelled; if they are the crank train, the whole engine side in neutral with the clutch engaged is about
  0.32 kg m² (derived). Schaeffler/LuK and x-engineer pages opened give no numbers; the LuK paper says a DMF moves part
  of the flywheel inertia to the gearbox side.
- **Friction:** Chen–Flynn form FMEP = A + B p_max + C S_f + D S_f², S_f = ωS/2; example coefficients (2 L four,
  S = 82 mm / 3.23 in): A 0.3 bar, B 0.006, C 0.05 bar·s/m, D 85 × 10⁻⁵ bar·s²/m² (x-engineer, tutorial values, not an
  engine fit). With p_max 4 bar at closed throttle: 0.68 / 1.11 / 1.79 / 2.59 bar at 1,500 / 3,000 / 5,000 / 7,000 rpm
  (derived). The tool's law 0.5 + 0.012 N/60 bar gives 0.8 / 1.1 / 1.5 / 1.9 bar — the same at 3,000 rpm, 25–30 % lower
  at 5,000–7,000 rpm. Sandoval (MIT 2002, the thesis behind SAE 2003-01-0725; OCR-degraded, verify before use):
  auxiliary FMEP 6.23 + 5.22 × 10⁻³ N − 1.79 × 10⁻⁷ N² kPa; ring boundary factor (1 + 500/N); valvetrain constants by
  type (data file); friction at 20 °C is about 2.1× that at 90 °C (3.0 L, 2,000 rpm).
- **Pumping at closed throttle:** the ideal loop gives PMEP ≈ p_exh − p_man ≈ 1.0 − 0.2 = 0.8 bar with the engine-braking
  MAP of about 20 kPa at 2,000 rpm (MaxxECU example; derived).
- **Rev hang:** press and forum descriptions only — the throttle is held slightly open for "a small period" after lift
  for emissions (Car Throttle); early-1990s cars hung near 1,800 rpm (forum). No durations from a primary source.

### 1.2 The simple model, with defaults

dω/dt = (T_ind − T_fric − T_pump)/I, with T = MEP · V_d/(4π) for a four-stroke (V_d total, m³).

Per litre this reduces to **dω/dt = MEP / (4π · J_L · 10⁻³)** with J_L in kg m²/L — the displacement cancels, so rates
depend only on the MEP and the inertia per litre (derived):

| | J_L 0.04 (light flywheel) | 0.07 | 0.10 (tool) | 0.16 (DMF estimate) |
|---|---|---|---|---|
| up, instant full torque, BMEP 11 bar | 20,900 rpm/s | 11,900 | 8,360 | 5,220 |
| up, BMEP 8 bar | 15,200 | 8,690 | 6,080 | 3,800 |
| down at 3,000 rpm (FMEP 1.11 + PMEP 0.8 bar) | 3,630 | – | 1,450 | 910 |
| down at 7,000 rpm (FMEP 2.59 + 0.8 bar) | 6,450 | – | 2,580 | 1,610 |

The up figures are upper bounds: the engine does not have full-throttle torque at once. **What the exhaust sees during a
blip** (derived from the tool's own mean-value model, `SND_B`):
- Manifold time constant τ = (V_m/V_d)/η_v engine cycles: 1.7 cycles (68 ms at 3,000 rpm, 256 ms at 800 rpm) for the
  tool's V_m = 1.45 V_d at η_v 0.85; 4.8 cycles at η_v 0.3 (closed-throttle filling). An individual-throttle engine
  (V_m/V_d about 0.8) is about twice as fast; a large plenum (3 V_d) twice as slow.
- Cylinder charge lag: 180–360 crank degrees from intake to torque (repo: Stotsky, Son, Di Cairano, Zhang).
- Exhaust gas temperature follows the cycle's combustion within that cycle; the pipe walls take tens of seconds to
  minutes (§ 4.3), so a blip from a warm idle plays at warm-idle wall temperatures.

**Ranges for the tool:** J_L presets 0.04 / 0.07 / 0.10 / 0.16 kg m²/L; bikes take the absolute value (0.0115 kg m²
crank + flywheel for a 0.84 L twin, plus an unsourced clutch basket). Down rate from the tool's FMEP plus the motored
runs' pumping (already how round three works).

### 1.3 What the tool does today (checked)

Round three blip (`sndBlipTrack3`): throttle opens and closes over 0.10 s, manifold filling, J = 0.255 kg m² per 2.5 L,
fuel cut when the throttle has closed, fuel back 400 rpm above idle. **No DFCO delay** — the fuel is cut as soon as the
throttle closes. Round two comment states the overrun crackle is not modelled.

### 1.4 Proposed change and validation

Add `dfcoDelay(rpm)` (default 0.3 s at idle + 500 rpm rising to 1.5 s at 6,000 rpm; range 0.2–3 s), during which the
closed-throttle *fired* runs play (the idle run's state at the speed of the moment, i.e. closed-throttle MAP), with the
cycle scatter of SND_COV's high end (8 %) or more. Add the J_L presets. Validate with the owner log (item 9): the time
from lift to the change in sound, and the coast-down slope, give the delay and I directly (I = −T_loss/(dω/dt)).

---

## 2. Acceleration through the gears

### 2.1 Building a pull (standard longitudinal dynamics, derived)

a = [T_e(N) · i_g · i_f · η / r − ½ ρ C_d A v² − C_rr m g] / m_eff, with m_eff = m + (I_e (i_g i_f)² η + I_w)/r²,
N = v · i_g · i_f · 60/(2π r).

Worked example (`example_pull_trace_derived.csv`; inputs in `shift_and_pull.csv`): 1,600 kg (3,530 lb), NA V8 420–550
N m (310–405 lb ft), gears 3.636/2.375/1.761/1.346/0.971 (a preset in the page), final 3.55, tyre radius 0.33 m (13.0 in),
η 0.90, I_e 0.5 kg m², C_dA 0.70 m², C_rr 0.012, 0.30 s torque gap, shift at 6,500 rpm. Mean rise: **1st ~2,800,
2nd ~1,350, 3rd ~760, 4th ~470, 5th ~230 rpm/s**; 1st lasts 1.7 s, 3rd 2.4 s, 4th 4.0 s. The effective-mass term
matters: in 1st the engine's 0.5 kg m² adds about 13 % (derived). No traction limit is applied (1st would be
wheelspin-limited on a real launch: not modelled).

### 2.2 Shift times (press claims, Wikipedia table without per-row citations)

- Dual clutch: 40 ms (McLaren SSG) to 150 ms (GT-R GR6); DSG and AMG about 100 ms.
- Automated manual: 50–150 ms (SMG III 65–250 ms).
- Torque-converter automatic: about 120–150 ms (Aisin 10-speed, 10L90).
- Manual (citation needed): 0.5–1 s straight, 1–2 s across the gate.
During the gap the engine sees closed throttle or a torque cut; the ECU help pages (Haltech, § 3.1) lengthen the DFCO
delay at high rpm precisely so a gear change does not trigger the cut. **Derived consequence for sound:** a manual upshift
is a short lift-off (burble, no fuel cut), a DCT upshift is an ignition-retard/cut "blat" lasting 40–150 ms. The exact
torque-reduction method and depth on upshift was not found in an opened source (§ 7).

### 2.3 What listeners expect during a run-up

- **Level slope cap in law:** R51.03 ASEP caps the analysis slope at 5 dB(A) per 1,000 rpm (verified). Use it as a
  check: a design whose tip level climbs faster than this over a pull is outside what new cars are built to.
- **Linearity:** listeners readily detect a non-linear loudness growth through a run-up and it lowers preference; size and
  position of the non-linearity matter (Otto et al., Ford, SAE 971982, abstract; numbers not opened). Honda set the
  Accord sedan's sound-pressure rise "linear" with speed and emphasised the 3rd order on the coupe at full throttle;
  the exhaust path dominated the 3rd order below 3,000 rpm (Sakamoto and Ozaki 2007). FEV: extreme level gradients are
  uncomfortable, too flat sounds merely comfortable; targets are set from listener panels (Alt et al. 1996). Honda's
  600-listener study models preference from loudness, smoothness, power and "aliveness", in 3–4 listener clusters
  (Noumura and Yoshida 2006). **No published numeric dB-per-1,000-rpm target** other than the ASEP cap was found.
- **Proposed check:** over each gear of the pull, fit the main firing order's level to rpm; report the slope (dB/1,000
  rpm) and the largest deviation from the straight fit (dB). Flag slopes above 5 and dips or humps larger than a
  few dB (threshold unverified; the resonances the tool already finds are what produce them).

---

## 3. Overrun, burble, pops and crackles

### 3.1 Deceleration fuel cut-off (DFCO) parameters

| Parameter | Value | Tag, source |
|---|---|---|
| Enable | closed throttle, 500–800 rpm above idle | trainer's claim, HP Academy MoTeC M1 tutorial |
| Throttle threshold | 0.1–0.6 % | same |
| Delay | ~1,000 ms typical; Haltech 200–500 ms low rpm, 2,500–3,000 ms high rpm | trainer's claim; maker's help |
| MAP threshold example | 25 kPa (idle 35 kPa, engine braking ~20 kPa at 2,000 rpm) | maker's help, MaxxECU |
| Ramps | cut ramp in/out, overrun ignition retard, reactivation enrichment exist as settings; no defaults | MaxxECU |
| Re-entry | rich for one or more cycles to clear the catalyst's stored oxygen | maker's claim, US 7,497,805 |
| Catalyst | up to +100 °F (56 °C) entering DFCO hot; DFCO frequency limited for this | same |
| Torque ramp at transition | 0.5–1 s, ~10° retard (forum cars) | unverified |

### 3.2 Mechanisms (evidence)

1. **Closed-throttle firing before the cut and after re-entry** (the DFCO delay, § 3.1): low MAP, high residual, slow
   and partial burns — the stock lift-off burble. A partial burn ends late, so the cylinder is hotter and at higher
   pressure at exhaust opening, and unburned fuel leaves with the gas (derived from § 4.2's late-combustion physics).
2. **Too rich to fire on closed-throttle deceleration (carburetted/older):** unburned mixture meets air (injected or
   leaking) and ignites in the converter; "sonic blast" at the tip (US 4,098,241, maker's claim). Forum consensus for
   carburetted cars (NCRS): popping on overrun is usually a lean mixture or a vacuum leak (unverified; opposite
   explanations coexist).
3. **Air in the exhaust:** afterburning needs H₂ above 3–5 % (typically 6 %) and O₂ at least 6 % by volume (US 5,425,233,
   maker's claim). Secondary air does this on purpose at cold start (§ 4); leaks at slip joints and open headers do it by
   accident (no measured case found).
4. **Hot-wall auto-ignition of residual fuel and air in the manifold** (US 12,247,512, via repo; no constants).
5. **Deliberate overrun fuel with near-zero spark** (burble maps; press claims): this is the calibration route; not a
   design lever, and damaging (§ 3.5).
6. **Spark-cut limiter / launch / antilag**: fuel without spark; flames and backfire (maker's help, § 5).

### 3.3 Where it happens and what it sounds like

- Location: manifold (hot-wall, secondary air), catalyst (oxygen plus catalytic surface), muffler/tip (fresh air drawn
  back in by the pulse suction). No opened source measures where, on a stock car.
- **Amplitude: no measured pop pressure was found** (searched again this pass). Derived upper bound: a whole unburned
  stoichiometric charge from a 0.5 L (30.5 in³) cylinder at 25 kPa MAP is 0.136 g air / 9.3 mg fuel / about 410 J;
  burned at constant volume it raises 2 / 6 / 12 L (122 / 366 / 732 in³) by 81 / 27 / 14 kPa. A vented deflagration
  gives far less; for scale, the only level data stays the +20 dB LAFmax of a pops-and-bangs map over the same car's
  sports exhaust (RESEARCH_LOUDNESS_AND_DRONE).
- **Rhythm:** Baldan et al.'s synthesiser fires backfires only while rpm falls, tests once per engine cycle, and squares
  the probability after each event so they thin out (verified model description; their probability values were not
  given).

### 3.4 What the exhaust design changes on an unchanged calibration (derived from the mechanisms; no measured A/B case found)

- **Less volume and less absorption between the event and the tip** (no mufflers or resonators, short system,
  straight-through packing burned out): the pop reaches the tip with less attenuation. The tool's muffler transmission
  loss already applies to any impulse injected upstream of it, so this falls out of the model if the event is injected
  at the right station.
- **Leaks and slip joints upstream of a hot zone** add oxygen: more pops. Air drawn into an open tip during the suction
  half of each pulse can sustain burning at the tip.
- **Catalyst:** burns the fuel on its surface — fewer audible pops, at the cost of catalyst temperature.
- **Valve-open modes** remove the bypass muffler: louder pops when the valve is open (RESEARCH_VALVED_EXHAUST).
- **High overlap** raises residual and short-circuit flow at closed throttle: more partial burns (Brown 2009 via repo).

### 3.5 Catalyst damage (honest numbers)

- Normal operating 1,200–1,600 °F (650–870 °C); a single misfiring plug adds ≥ 2,500 ppm HC; a 200 °F (111 °C)
  outlet-over-inlet rise means unburned fuel is overheating it (aa1car, trade article).
- Lean ageing at 1,600 °F (871 °C) for 20 min gave appreciable conversion loss; rich ageing to 2,000 °F (1,093 °C)
  nearly none (SAE 840549 abstract via OSTI).
- Burble maps: "a decade or more" catalyst life cut to "months" (press claim, unverified). Spark-cut limiters may damage
  catalysts and exhaust valves (HP Tuners help). No opened source logged catalyst temperatures under a pops map.

### 3.6 Regulations

R51.03 ASEP covers wide-open-throttle acceleration (≤ 5.0 m/s², from ≥ 20 km/h) and has no deceleration test (verified);
RD-ASEP (monitoring from 1 July 2023) covers 0–100 km/h, 0–4 m/s², any gear and mode, and also no deceleration
(Siemens blog). **No regulation text opened addresses overrun pops directly.** US state statements were not found in
this pass; California's noise and tampering law is in RESEARCH_EMISSIONS_LEGAL_BUILDS.

### 3.7 Two-strokes and carburettors

- Two-stroke **four-stroking** (Wikipedia, citing Irving 1967): at idle and light throttle scavenging falters, the
  diluted charge fires only every second (or third, fourth) revolution, irregularly; when it fires, cylinder pressure
  approaches double normal — loud and uneven. Rule for the tool's two-stroke mode: at light load make firing
  probabilistic per revolution (fire/skip), with skipped revolutions doubling the next pulse.
- Carburetted overrun: see mechanism 2; the idle circuit keeps feeding fuel at closed throttle (no DFCO), so a
  carburetted engine burbles on every lift-off for as long as the overrun lasts. (Derived from the absence of fuel cut;
  no measured case.)

### 3.8 Proposed change

Event model on the overrun branch: candidates are the fired cycles inside the DFCO delay and the first cycles after
re-entry (and every closed-throttle cycle for a carburetted preset); each has a probability of after-fire rising with
exhaust gas temperature and with an "air available" factor (leak, open tip, secondary air), falling with a catalyst in
the path; the event is a short burned-gas pressure pulse injected at the station chosen (collector / catalyst / muffler)
so the tool's own pipes and mufflers shape it. Level uncalibrated: say so on screen.

---

## 4. Start-up and cold fast idle

### 4.1 Findings

- **Fast idle and spark:** 1,200 rpm held during catalyst heating; start at 25° BTDC, then retarded to a combustion
  centre of 80–110° ATDC (misfire beyond 110°); idle phase 20 s on FTP-75, 11 s NEDC/WLTP; heating "several tens of
  seconds"; TWC light-off about 250 °C (482 °F) (Hedinger, Elbert, Onder 2017, verified). A GDI catalyst-heating surrogate
  at 1,300 rpm, 2 bar NIMEP swept spark from −10 to +30° ATDC and reached exhaust above 800 °C (1,470 °F) at 25° ATDC, with
  COV held below 20 % (Jatana et al., ORNL). Light-off in about 30 s, > 90 % at 40 s, 650 °C exhaust target (Amini and
  Shahbakhti).
- **Secondary air:** best case light-off 4.2 s, 20 % rich with 100 % secondary air (Lee, MIT PhD 2010, abstract).
- **Maker's statement (TSB 2028344/5, Feb 2015, all non-diesel 2005–2016 models of one maker):** late ignition leaves
  unburned fuel; secondary air burns it in the exhaust manifold; the engine idles faster, may vibrate more and **sounds
  different**; owners may mistake it for misfire; duration varies with conditions; target catalyst > 300 °C (572 °F).
- **First fire:** one GDI study reached about 1,200 rpm by the end of the first firing cycle (1,300 rpm with four
  injections), after three unfuelled cranking cycles, spark 10° BTDC (Hu et al. 2023). A stop-start patent targets
  700–900 rpm after the start. **Cranking speed and the flare's peak and decay were not found** in an opened source.
- **Cold friction** about 2.1× warm at 20 °C (Sandoval): a cold engine needs more air at idle for the same speed — a
  second reason the cold idle is louder (derived).
- **Valved systems:** a cold-start fast-idle rattle at 1,000–1,200 rpm was fixed by a 25 s calibration step (repo).

### 4.2 Why the cold start is louder and harsher (derived; no measured dB found)

With combustion centred 80–110° ATDC instead of about 8° ATDC (MBT), much of the heat is released while the piston is
already far down the stroke; less is turned into work, and the cylinder is at much higher pressure and temperature when
the exhaust valve opens. The blowdown pulse — what the tip radiates — grows with that pressure, and unburned fuel burning
in the manifold adds its own pulses. More air is needed (lower efficiency plus 2× friction), so the mass per pulse is
larger too. The size of the increase in dB was **not found** in any opened source; the tool can compute it with its own
solver by running the idle at the cold spark (one run) and comparing pulse amplitude — this is the right validation.

### 4.3 Warm-up drift of the resonances (derived from `validation/durability/temperatures_by_station.csv`)

Every pipe resonance scales with sound speed, c ∝ √T (absolute). Using the opened warm-up data:
- Manifold gas 50 → 300 °C in the first 125 s at 1,200 rpm (Fiat 1580 cc, read off plots): **+33 %** in frequency.
- Exhaust port > 400 °C after 60 s from −2 °C (Ford 1.8 Zetec); catalyst inlet 300–500 °C after ~200 s: 300 → 500 °C
  gives **+16 %**.
- Tail pipe and dead legs run far cooler (downpipe metal 100–120 °C; closed side branches near ambient): 20 → 120 °C
  gives **+16 %**; a side-branch resonator tuned warm is about 15 % flat on a cold start.
- Rule for the player: drift each station's gas temperature from a cold value to the tool's warm value with a first-order
  lag of about 60–120 s near the head and several minutes near the tip (the time scales in those tables); recompute the
  runs at 2–3 temperatures and interpolate.

---

## 5. Rev limiter and launch control

- **Cut types (maker's help):** hard cut — all outputs off at the end rpm and back on after a hysteresis drop; soft cut —
  random individual cylinders cut to hold the speed (Haltech). Soft-cut control range 200–400 rpm (50 % cut halfway,
  100 % at the top); patterns random or sequential; regulator target cut 10–30 %; cut-type options fuel, ignition, or one
  then the other 100 rpm later (MaxxECU). Ignition cut responds sharper and may damage catalyst/exhaust valves; fuel cut
  is safer but sluggish because of fuel transport delay; rotating mass sets the bounce (HP Tuners). Road cars mostly fuel
  cut (Wikipedia).
- **Launch / two-step (maker's help):** auxiliary limit (example 5,000 against a 9,000 main limit); for a turbo with a
  clutch the spark is pulled to about −20° or further so combustion runs past exhaust opening to spool the turbine, with
  slight enrichment (Haltech). Ignition-cut antilag throws flames and builds intake and exhaust pressure; a fuel-cut
  variant does not; EGT shutdown limits exist (MG Flasher). Turbo and exhaust stress, ear and fire risks are stated.
- **Bounce frequency (derived):** f = 1/(H/a + H/d + t_delay). Neutral (a 8,000, d 3,000 rpm/s, t 10 ms): H 100 / 200 /
  400 rpm → 18 / 10 / 5 Hz. Low gear (a 1,500): 9 / 5 / 2.4 Hz.
- **Order content (derived):** a hard cut gates the whole firing train on and off at f (sidebands at ±f around every
  order); a soft cut removes single firings at random, which puts energy between the orders, rising with the cut share,
  and doubles the interval at each dropped firing. A spark cut adds after-fire events (§ 3.8) on the cut cycles.
- **Proposed change:** a limiter element in the player, hard or soft, fuel or spark, with H and the cut share as inputs;
  spark-cut and launch flagged as catalyst-damaging.

---

## 6. Cycle-to-cycle variation and "liveness"

### 6.1 Measured COV of IMEP (by condition)

| Condition | COV | Source |
|---|---|---|
| Stable SI, low EGR (stoichiometric) | 2–4 %, Gaussian | Havstad et al. 2010 (repo) |
| Research stability limit at 1,500 rpm 5.6 bar IMEP | 3 % | Sevik et al. 2017 |
| Port-injected single cylinder, 1,000 rpm, net IMEP ~150 kPa, 37 kPa intake | 8.74 % | Haramiishi et al. 2019 (Yamaha) |
| Large overlap at 1,000 rpm, 0.44 bar MAP | ~15 % (instability > 10 %) | Brown 2009 (repo) |
| Cold-start catalyst heating (retarded) | kept < 20 % | Jatana et al. |
| Heat-release noise-to-signal, 2.0 L MPFI 1,000 rpm 40 kPa, spark 5/15/30° BTDC | 13 / 17 / 25.5 % | Kamiński et al. 2003 (repo) |

No opened source gave a PFI-versus-DI comparison at the same point with numbers in text. The tool's defaults
(SND_COV 1.5 / 3 / 8 %, idle 10 %) sit inside these ranges. Parameter ranges for the player: full load 1–3 %, cruise
2–4 %, warm idle 5–10 %, big cam idle 10–15 %, cold catalyst heating 10–20 %, closed-throttle lift-off (DFCO delay)
10–20 % (derived from the low-MAP and retarded rows; not measured on overrun).

### 6.2 Synthesis practice

- Baldan et al. 2015: physically informed synthesiser (waveguides, half-sine ignition pulses); irregularity from a
  "cycle asymmetry" 0–1 that gives oscillation at low rpm and growl at high rpm; no jitter values; backfire model in § 3.3.
- Game audio: Project CARS uses well over 100 wave files per car; REV slices a ramp into single piston cycles that can be
  skipped, duplicated, held or reversed; Forza asks whether a car burbles or backfires on deceleration and how often
  (Designing Sound 2014). Loop-based engines blend idle + four steady-rpm loops with on-load and off-load layers
  (Audiokinetic). Greg Hill: "a sonic response to every physical event" — variation should come from the physics.
- Jagla, Maillard and Martin (JASA 2012, pitch-synchronous overlap-add of sampled cycles): **not retrieved** (HAL bot
  check). Heitbrink: not found.

### 6.3 When does it stop sounding like a loop?

Warren, Bashford, Cooley and Brubaker (Perception & Psychophysics 63(1), 2001): trained listeners tapped in time to
repeating noise with periods of 10, 15 and 20 s; untrained listeners with brief training detected 10 s repetition 70 %
of the time at 370 Hz, 57 % at 1,500 Hz, 20 % at 6,000 Hz (53 / 30 / 0 % without cueing). The idle's energy is in the low
band where detection is easiest. **The tool's 20-cycle idle loop repeats every 1.6–3.0 s** (derived) — well inside what
listeners can hear. Fix: generate the cycle sequence for the whole play length (or ≥ 30 s), or stitch several
independent 20-cycle blocks in random order with the speed wander unlooped.

---

## 7. Could not find or verify (this brief)

- Measured free-rev and coast-down logs for road cars and motorcycles (rates by inertia); flywheel inertia for a named
  single-mass / lightweight car flywheel; the labels of He et al.'s six small inertias.
- Heywood's/Barnes-Moss FMEP polynomial coefficients (searched; not opened); Sandoval's full equations (OCR-degraded);
  Patton–Nitschke–Heywood SAE 890836 and SAE 2003-01-0725 (paywalled).
- OEM DFCO values (enable rpm, delay, resume rpm) from a primary OEM source; patents opened give none. Rev-hang durations.
- Drive-by-wire tip-in torque filtering time constants (one search; SAE papers paywalled).
- Upshift torque-reduction method and depth (ignition retard degrees, cut duration) for DCT and automatics.
- Numeric run-up targets (dB per 1,000 rpm, allowed deviation) beyond the ASEP 5 dB(A)/1,000 rpm cap; SAE 971982 full
  text.
- **Any measured pop/crackle pressure amplitude, spectrum or rate**; measured catalyst temperature under a pops map;
  which station the after-fire occurs at on a stock car; a measured A/B of exhaust design against pop audibility.
- Regulation text on overrun pops (EU, UK, US states).
- Cranking speed; first-fire flare peak and decay time; fast-idle speed against coolant temperature tables (USPTO PDFs
  had no text; Google Patents not on the allowlist).
- **Measured dB increase of a cold-start catalyst-heating idle over a warm idle.**
- Hard-cut hysteresis defaults; OEM limiter cut patterns.
- PFI vs DI COV at matched points; COV on closed-throttle overrun.
- Jagla et al. 2012 (not retrieved, bot check); Heitbrink engine synthesis (not found); a published "amount of jitter
  that removes the loop impression" for engine sound specifically.
- Not retrieved: hal.archives-ouvertes.fr (bot check), patents.google.com URLs not found by search (allowlist),
  grassrootsmotorsports forum (client error), USPTO image PDFs without text (US 6,668,547; 5,235,946; 6,957,636).

## 8. Sources opened (author, title, year, URL)

1. Cardoso, Amaro, Fael, Inertial dynamometer for Shell Eco-marathon engine, 2020 (via repo).
2. He et al., Parametric investigation of dual-mass flywheel based on driveline start-up torsional vibration control,
   Shock and Vibration 2019. https://www.hindawi.com/journals/sv/2019/3171698/
3. Albers (LuK), Advanced development of dual mass flywheel (no year). https://www.schaeffler.com/remotemedien/media/_shared_media/08_media_library/01_publications/schaeffler_2/symposia_1/downloads_11/1_Dual_Mass_Flywheel_1.pdf
4. x-engineer, Dual mass flywheel. https://x-engineer.org/?p=3595
5. x-engineer, Mechanical efficiency and friction mean effective pressure. https://x-engineer.org/mechanical-efficiency-friction-mean-effective-pressure-fmep/
6. D. Sandoval, An improved friction model for spark ignition engines, MIT 2002. https://dspace.mit.edu/bitstream/1721.1/80657/2/52940875-MIT.pdf
7. Matching model of dual mass flywheel and power transmission (authors not read), MDPI Symmetry 11(2) 187, 2019 — opened, no values in the retrieved part. https://www.mdpi.com/2073-8994/11/2/187
8. US 6,918,287 (engine acceleration measurement) — no values. https://patents.google.com/patent/US6918287
9. Car Throttle, What is rev hang. https://www.carthrottle.com/news/what-rev-hang-and-why-do-petrolheads-hate-it?page=2
10. US 5,337,715 (deceleration air reduction and fuel shut-off) — no values. https://patents.google.com/patent/US5337715
11. US 7,497,805 (DFSO injector reactivation). https://patents.google.com/patent/US7497805
12. MaxxECU help, Overrun fuel cut. https://www.maxxecu.com/webhelp/settings-fuel-overrun_fuel_cut.html
13. Haltech, Decel (Nexus help). https://support.haltech.com/portal/en/kb/haltech/nexus-help/engine-functions/decel
14. Haltech, Decel cut delay time. https://support.haltech.com/portal/en/kb/articles/decel-cut-delay-time
15. HP Academy, MoTeC M1 tutorial: engine overrun. https://hpacademy.com/courses/motec-m1-software-tutorial/additional-functions-engine-overrun
16. Link ECU forum, Overrun fuel cut and ignition retard. https://forums.linkecu.com/topic/8932-overrun-fuel-cut-and-ignition-retard/
17. aa1car, Catalytic converter. https://www.aa1car.com/library/converter.htm
18. Effect of high temperatures on three-way automotive catalysts (SAE 840549), OSTI record. https://www.osti.gov/biblio/5603689
19. UN R51.03 amendment text (ASEP). https://www.marklines.com/statics/unece/pdf_201808/R051r3am2e.pdf
20. Siemens Simcenter blog, Real driving ASEP. https://blogs.sw.siemens.com/simcenter/real-driving-asep-pass-by-noise/
21. GlobalAutoRegs, RDASEP-14-04-Rev.1. https://globalautoregs.com/documents/43309
22. HP Academy blog, What's really killing your catalytic converter. https://www.hpacademy.com/blog/whats-really-killing-your-catalytic-converter/
23. HP Academy forum, Red glowing catalytic converter. https://www.hpacademy.com/forum/general-tuning-discussion/show/red-glowing-catalytic-converter/
24. Engineer Fix, Are burble tunes bad for your car. https://engineerfix.com/are-burble-tunes-bad-for-your-car/
25. Jatana et al. (ORNL), Effect of split-injection strategies on engine performance and emissions under cold-start. https://www.osti.gov/pages/servlets/purl/1971044
26. Hedinger, Elbert, Onder, Optimal cold-start control of a gasoline engine, Energies 2017. https://www.mdpi.com/1996-1073/10/10/1548/htm
27. Audi TSB 2028344/5 (NHTSA file), 2015. https://static.nhtsa.gov/odi/tsbs/2015/MC-10120682-9999.pdf
28. US 8,635,987 (engine speed control). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8635987
29. Rodriguez and Cheng, Cycle-by-cycle analysis of cold crank-start in a GDI engine, 2016 (record). https://dspace.mit.edu/handle/1721.1/102389
30. Hu et al., First firing cycle emissions of a GDI engine during cold start, IJER 2023. https://par.nsf.gov/servlets/purl/10398257
31. D. Lee, Effects of secondary air injection during cold start of SI engines, MIT PhD 2010. https://dspace.mit.edu/handle/1721.1/57990
32. Amini and Shahbakhti, Design of an SI engine cold start controller. https://arxiv.org/pdf/1710.03303
33. Wikipedia, Shift time. https://en.wikipedia.org/wiki/Shift_time
34. Alt, Wilhelm, Wagner, Composition of characteristic vehicle interior sound, Internoise 1996. https://www.ioa.org.uk/system/files/proceedings/n_alt_m_wilhelm_t_wagner_composition_of_characteristic_vehicle_interior_sound_-_development_process_with_r.pdf
35. Noumura and Yoshida, Study of interior sound preferences at acceleration, Honda R&D Tech. Rev. 2006. https://global.honda/en/technical-review/PDF/018-1/18-1_142e.pdf
36. Otto, Feng, Cheng, Wisniewski, Linearity of powertrain acceleration sound, SAE 971982 (abstract). https://saemobilus.sae.org/content/971982
37. Cha, Shin, Yang, Design of optimal car interior sound improving driving feeling, ICA 2019. https://www.pub.dega-akustik.de/ICA2019/data/articles/001093.pdf
38. Sakamoto and Ozaki, Interior sound enhancement of vehicle acceleration for new model Accord, Honda R&D Tech. Rev. 2007. https://global.honda/en/technical-review/PDF/019-2/19-2_66e.pdf
39. Zhang et al., EV interior sound quality under acceleration, PLOS ONE 2024. https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0290150
40. Haltech, RPM limiter. https://support.haltech.com/portal/en/kb/articles/rpm-limiter
41. HP Tuners, Hard limiter cut mode. https://docs.hptuners.com/CORE_ECU_Parameter_Guide/Engine_Protection/Hard_Limiter/Tunable_Parameters/Hard_Limiter_Cut_Mode/
42. Wikipedia, Rev limiter. https://en.wikipedia.org/wiki/Rev_limiter
43. Haltech, How launch control works. https://support.haltech.com/portal/en/kb/articles/how-launch-control-works
44. MaxxECU help, Rev limit. https://maxxecu.com/webhelp/settings-limits-rev_limit.html
45. MG Flasher wiki, Antilag (launch control). https://mgflasher.atlassian.net/wiki/spaces/MGFLASHER/pages/614760467/Antilag+Launch+Control
46. Baldan, Lachambre, Delle Monache, Boussard, Physically informed car engine sound synthesis for virtual and augmented environments, IEEE SIVE 2015. https://core.ac.uk/download/53578982.pdf
47. Doerfler and Wyse, Physics-informed neural engine sound modeling, arXiv 2603.09391, 2026. https://arxiv.org/abs/2603.09391
48. Damiano et al., Acoustic simulation of passing vehicles using variable length delay lines, EURASIP JASMP 2024. https://pmc.ncbi.nlm.nih.gov/articles/PMC11446978
49. Audiokinetic, Engine sound modeling: from sampling to granular synthesis in Wwise. https://www.audiokinetic.com/engine-sound-modeling-from-sampling-to-granular-synthesis-in-wwise
50. Designing Sound, Vehicle engine design: Project CARS, Forza Motorsport 5 and REV, 2014. https://designingsound.org/2014/08/11/vehicle-engine-design-project-cars-forza-motorsport-5-and-rev/
51. Sevik, Pamminger, Wallner, Scarcelli, ASME ICEF2017-3661. https://www.osti.gov/servlets/purl/1501889
52. Haramiishi et al., Cycle-to-cycle variation in a port injection gasoline engine (PIV/PLIF), SAE/JSAE 2019. https://global.yamaha-motor.com/design_technology/technical_review/pdf/browse/56gr06.pdf
53. Wikipedia, Four-stroking. https://en.wikipedia.org/wiki/Four-stroking
54. NCRS forum, C2 side exhaust popping. https://www.forums.ncrs.org/forum/technical-discussion-archives/13257-c2-side-exhaust-popping
55. Autosport forum, An engine's ability to gain revs. https://forums.autosport.com/topic/196000-an-engines-ability-to-gain-revs/
56. Chao, Bauwens, Dorofeev, An analysis of peak overpressures in vented gaseous explosions, Proc. Comb. Inst. 2011 (abstract). https://www.sciencedirect.com/science/article/abs/pii/S1540748910002877
57. Warren, Bashford, Cooley, Brubaker, Detection of acoustic repetition for very long stochastic patterns, Perception & Psychophysics 2001. https://isidore.co/misc/Physics%20papers%20and%20books/Zotero/storage/36B8DFKW/Warren%20et%20al.%20-%202001%20-%20Detection%20of%20acoustic%20repetition%20for%20very%20long%20stochastic%20patterns.pdf
