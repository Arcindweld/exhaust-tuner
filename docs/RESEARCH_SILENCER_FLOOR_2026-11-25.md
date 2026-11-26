# The silencer floor: flow self-noise, shell break-out, packed silencers under engine conditions, and what stock bike systems take out (research, 2026-11-25)

Question behind this brief: on the motorcycle stationary test (UN R41 Annex 3; 5,250 RPM no load on a 660 cc 270° twin;
microphone 0.5 m (19.7 in) from the outlet at 45°) the model reads 86.8 dB(A) against a plate of 96. With no silencer
it reads 115.2, close to a maker's near-open can (115, maker's claim). So the model's packed can removes 28.8 dB where
a stock system removes about 19 (round 10, §4). This brief asks what physics puts a floor under a real silencer's
output that the linear, no-self-noise, rigid-shell model leaves out, and how big each floor is at this test point.

Evidence tags: **verified** (read in a source I opened), **maker's claim**, **derived** (my arithmetic, shown),
**unverified**. No solver, sound or test runs were made; two small arithmetic scripts (seconds) are described in the
text and their numbers are in `validation/silencer-floor/`.

---

## One-page summary for the fabricator

**The short answer.** None of the three "floors" the question names can hold a stock can up at 96 dB(A) on this test.

- **Flow noise made inside the silencer is far too weak at no load.** At 5,250 RPM with no load the engine pumps
  about 0.006 kg/s (0.013 lb/s). Through a 40 mm (1.57 in) outlet that is about 9 m/s (28 ft/s), Mach 0.017. Four
  published self-noise laws put that at **13–29 dB at 0.5 m** (bore and gas temperature varied). Even at pulse peaks of 4–5 times the mean flow it
  is **47–68 dB**, 22–43 dB under 90. It would need a steady 204–218 m/s (670–715 ft/s) through the outlet to
  reach 90 dB(A), about 24 times the no-load flow (derived, §1).
- **Sound through the shell is small for a round or oval can.** Published duct break-out formulas give a 0.8–1.5 mm
  steel or titanium can **33–61 dB** of shell loss at 125–2,000 Hz. To lift 86.8 to 96 on its own, the shell would
  need to radiate 95.4 dB(A), which means an effective shell loss of only about **20 dB**. A flat-sided underbelly
  pre-box is the weak case: about 29–41 dB, so it could add **0 to about 3 dB** at most (derived, §2). Measured
  shares agree that the shell sits below the outlet: on a truck the shell read 8.4 dB(A) under the outlet, and on a
  125 cc motocross bike the pipe shell read 17 dB under the silencer (verified, §2).
- **What the literature does say: a linear 1-D model of a straight-through (coaxial) can reads too quiet.**
  - Honda's 1-D analysis of small bikes found its coaxial single-chamber can predicted **lower than measured at every
    frequency, by more than 20 dB at high frequencies**. Honda's explanation is that the gas passes into the inner
    pipe without expanding in the chamber. Finer cells did not fix it (verified, §3.1).
  - Kirby's measured packed silencer turns down above about 1.5 kHz while the 1-D model keeps rising to about 44 dB
    (repo, verified earlier).
  - At no load the mean flow is far too low (Mach 0.02) to matter. Amplitude effects, where computed, raise
    attenuation rather than lower it (verified, §3).

  So the most likely home of the 9 dB is the can model itself, at mid and high frequencies.
- **Stock bike systems are not built as packed straight-through cans.** R41 Annex 5 (verified) lets a packed silencer
  pass only if it still meets the limits with its packing removed, its packing passes heat and acid tests out of the
  gas path, or it is tested after 4,000–8,000 km of conditioning (or the bench equivalent). Makers' own descriptions
  (in the repo) show catalysts, 3-pass chambers and pre-boxes. No open source gives the split between the box and the
  can, or a measured transmission loss for a stock bike system (§4, §5).

**Ranked changes to the tool**

| # | Change | Type | Expected benefit | Effort |
|---|---|---|---|---|
| 1 | **Band-by-band loss of the "Stock quiet" can** at the test point. Take the open-header run minus the can run in octaves at 125 Hz–4 kHz and show it beside two bounds. Bound one is Kirby's measured 5.75 L (351 cu in) packed can: 6 / 16 / 25 / 31 dB at 250 / 500 / 750 / 1,000 Hz cold. Hot at 650 K (710 °F) that becomes about 3 / 10 / 23 / 31 dB at 250 / 500 / 1,000 / 1,500 Hz (§3.4). Bound two is Honda's finding that 1-D reads coaxial cans more than 20 dB too quiet at high frequency. If most of the 28.8 dB sits above 1 kHz, that is the error. | new check | Says where the 9 dB is before anything is tuned | S |
| 2 | **Do not add flow self-noise or shell noise to the stationary figure to close the gap.** They are worth 0 dB (flow) and 0–3 dB (shell, flat pre-box only) here. State this in the bike caption, and keep "cannot show a pass". | rule change (caption) | Stops a wrong fix | S |
| 3 | **Owner measurement on any bike he has on the stand**, at R41 settings (0.5 m, 45°, outlet height, hard ground). (a) Stock system against open headers, A-weighted and in 1/3 octaves: a measured system insertion loss, the number nothing published gives. (b) A heavy moving blanket over the can and box only: the shell share. (c) A 1–2 m (3–7 ft) flexible extension carrying the outlet away from the bike: the outlet share. | needs an owner measurement | Turns the 19 dB "about" into a measured number and spectrum | S (one afternoon) |
| 4 | **"Carry-over" option for straight-through cans.** A fraction of the inlet pulse reaches the outlet without expanding, Honda's mechanism. No published fraction exists, so it can be set only from item 3(a), and the page should say so. | rule change, needs an owner measurement | Likely the largest single correction, but it is a fit | M |
| 5 | **Label the bike "Stock quiet" can as a packed straight-through can, which is not how stock systems are built** (catalyst plus chambers or 3-pass; R41 Annex 5). A reactive stock preset is a separate job. The earlier brief warned it may read quieter still in 1-D, so do item 1 first. | new data (label) | Honest description | S |
| 6 | **At full load, flow noise is not negligible.** The same laws give 64–75 dB(A) at 0.5 m on the mean flow and up to 90–96 at Mach 0.37 pulse peaks (outside the laws' tested range). The dB(A) table leaves flow noise out (the page says so). That matters for the full-load and pass-by figures, not for this test. | new check | Keeps the full-load figure honest | S |
| 7 | **Check the packing's flow resistivity against temperature.** The page uses σ × (T/T₀)^0.6. Denia et al. confirm the 0.6 law and say Sutherland's law over-reads by about 10 % at 500 °C (932 °F). They also say a uniform-temperature model over-predicts TL by 5–28 % near 2 kHz against real radial and axial gradients (computed). | new check | Small (≤ 2–5 dB near 2 kHz) | S |

---

## 1. Flow-generated (self, regenerated) noise

### 1.1 Published formulas, ready to compute

All levels are sound power in dB re 1 pW. U is in m/s, S in m², H in mm and f in Hz. "Octave correction" means
L_W,band = L_W + correction.

**(a) Splitter (dissipative) attenuator regenerated noise.** Sound Research Laboratories, *Noise Control in Building
Services*, p. 255, as given by Arup's Strutt manual (verified):

    L_W = 55 log10(V) + 10 log10(N) + 10 log10(H) − 45

- V = velocity in the airway (m/s); N = number of airways; H = airway height (mm).
- Octave corrections, 63 Hz to 8 kHz: −4, −4, −6, −8, −13, −18, −23, −28 dB.
- Velocity range: not stated on the page. These are ventilation attenuators.

**(b) Duct fitting regenerated noise, Woods method.** Woods, *Practical Guide to Noise Control*, p. 101, via Strutt
(verified):

    L_W = 47 + 10 log10(S) + 55 log10(V) − 45 + ΔL_turb

- Octave corrections, 63 Hz to 8 kHz: −6, −6, −7, −7, −8, −10, −17, −29 dB.
- Strutt's worksheet is titled for a 3:1 contraction. No velocity range is stated.
- CIBSE Guide B's simple form (via Strutt) is K_t + 10 log S + 60 log V + C, with K_t = 1 for a gradual and 4 for a
  sudden contraction. Its spectrum table C was not on the page.

**(c) Damper (constriction) noise, SRL**, already in the tool (web/index.html, the comment above `SND_FLOW`):
50 log Uc with a Strouhal-dependent K_D. It is not repeated here.

**(d) Pipe-flow internal noise, VDI 3733**, as written out by Donkin (U. Kentucky M.Eng. thesis, 2024, eqs. 3.3.7–3.3.11;
verified):

    W_i = K_D ρ U^6 S / c^3

    L_Wi = K + 60 log10(U/1) + 10 log10(S/1) + 10 log10(p/101325)
           − 25 log10(R T / (287·273)) − 15 log10(γ/1.4),   with K = 8 − 0.16 U

- One-third-octave correction: +5 dB for f/U < 12.5 m⁻¹; otherwise 7.23 − 15.5 log10(f/U).
- Radiated from an open end: + 10 log10(1 − |R|) − 4.77.
- Donkin measured the outlet jets of 1.2 m (47 in) long pipes, 18.9–47.5 mm (0.75–1.87 in) inside diameter, at
  Mach 0.10–0.45. The model came within 5 dB at most frequencies (Pipe B at M 0.2; Pipe C at 0.1–0.2; Pipe D at
  0.1–0.15).
- Caution, derived: K = 8 − 0.16 U goes strongly negative above about 100 m/s (330 ft/s), so the law should not be
  used beyond the tested Mach. How the one-third-octave correction adds up to the overall level is not clear from the
  thesis text, so only the overall L_W is used below.

**(e) Scaling exponents, measured.**
- Expansion chamber with D/d = 3, Mach below 0.4: power ∝ M^n with n = 4.3–5.3, mean just under 5. Other studies:
  4–6 (Davies & Holland, IOA, verified).
- Car exhaust bend (Wiemeler et al., via Le Roy, MTU thesis 2011, verified): cutting the local Mach from 0.30 to 0.23
  cut the sound power by 6 dB. That implies n = 6 / (10 log10(0.30/0.23)) = 6 / 1.15 = **5.2** (derived). Dipole
  behaviour up to about Mach 0.25, quadrupole above.
- Donkin (verified): dipole below about Mach 0.2, quadrupole above. Sharp-edged mufflers make more flow noise;
  absorbent and baffles reduce it, and it radiates mainly downstream (Vanelderen et al., ISMA 2010, verified;
  M 0.1–0.3, levels shown only in figures).

**(f) Perforate whistle** (Donkin 2024, verified). A peak at St 0.20–0.35 on 3.0–4.7 mm (0.12–0.19 in) holes at 2–20 %
open area. A 45 %-open plate gained 10–20 dB of sound power above 40 m/s (131 ft/s). It is a risk at full load, not
at no load (§1.2).

**(g) Tail-pipe jet noise.** The tool uses W = K ρ₀ U⁸ D² / c₀⁵ with K = 6×10⁻⁵ (web/index.html `JET_K`; its source is
the repo's sound/realism.py). The value of K was not re-verified this pass (Wikipedia's page was cut off).

### 1.2 The stationary test's flow, and the self-noise it makes

**Mass flow (derived; inputs from the model's own no-load point in round 10, `bikeop.js`):**
- Volumetric efficiency at 5,250 RPM, no load: **0.161**, at a manifold pressure of 24 kPa.
- Swept air: 0.659 L × 5,250 / 2 / 60 = 28.8 L/s (1.02 ft³/s).
- Air mass: 0.0288 m³/s × 1.184 kg/m³ × 0.161 = 0.00550 kg/s.
- Plus fuel at 14.7:1: × (1 + 1/14.7) = **0.00587 kg/s (0.0129 lb/s)**.

**Outlet (assumed: the stock outlet bore was not found; 40 mm (1.57 in), gas at 650 K (710 °F)):**
- ρ = 101,325 / (287 × 650) = 0.543 kg/m³.
- Q = 0.00587 / 0.543 = 0.0108 m³/s.
- S = π × 0.040² / 4 = 1.257×10⁻³ m².
- **U = 8.6 m/s (28 ft/s)**. c = √(1.35 × 287 × 650) = 502 m/s, so **M = 0.017**.

Pulse peaks are higher than the mean. No measured no-load peak-to-mean ratio was found, so 4× and 5× are shown as a
sensitivity.

Results. Lp at 0.5 m = L_W − 10 log10(2π × 0.5²) = L_W − 2.0 (hemisphere over hard ground). Script:
a few-second arithmetic script (not kept in the repo; every input is listed), values in `validation/silencer-floor/self_noise_estimates.csv`.

| Case | U m/s (ft/s) | Mach | Attenuator (a) L_WA → L_pA at 0.5 m | Woods (b) L_WA → L_pA | VDI 3733 (d) L_W (unweighted) | Jet (g) L_W |
|---|---|---|---|---|---|---|
| No load, mean, 40 mm, 650 K | 8.6 (28) | 0.017 | 15.4 → **13.5** | 20.9 → **18.9** | 24.5 | −1.4 |
| No load, peak 4× | 34 (113) | 0.069 | 48.5 → 46.6 | 54.0 → 52.0 | 56.5 | 46.8 |
| No load, 35 mm (1.38 in), 800 K (980 °F), mean | 13.8 (45) | 0.025 | 26.2 → 24.2 | 31.1 → 29.1 | 32.6 | 13.9 |
| Same, peak 5× | 69 (227) | 0.124 | 64.6 → 62.7 | 69.5 → 67.5 | 65.7 | 69.9 |
| Full load, mean (VE 0.98, 900 K / 1,160 °F, 40 mm) | 72.5 (238) | 0.123 | 66.3 → 64.4 | 71.8 → 69.8 | 66.3 | 72.7 |
| Full load, peak 3× (outside every law's range) | 217 (713) | 0.37 | 92.6 → 90.6 | 98.0 → 96.1 | (invalid) | 110.8 |

- **Answer (derived): no-load self-noise at 0.5 m is 13–29 dB(A) on the mean flow and at most about 68 dB at
  pulse peaks.** That is nowhere near 90 dB(A).
- The attenuator law reaches 90 dB(A) at 0.5 m only at a steady 204–218 m/s through a 35–50 mm (1.4–2.0 in) opening.
- The same holds for every internal opening of the can. The flow is the same few grams a second, and the perforate's
  holes see only the grazing flow of a core running at Mach 0.02.
- Self-noise is a full-load matter (row 5 on), and the tool already plays it (Sound tab, "Flow noise"). It is left
  out of the dB(A) table.

---

## 2. Shell (break-out) noise

### 2.1 Formulas (ASHRAE *Algorithms for HVAC Acoustics* 1991, via Strutt; verified)

Units: q in lb/ft², d, a and b in inches, L in ft, f in Hz. TL_out = 10 log(W_inside / W_radiated).

- **Round:** TL_out = max[17.6 log q − 49.8 log f − 55.3 log d + 231.65 ; 17.6 log q − 6.6 log f − 36.9 log d + 97.4].
- **Flat oval:**
  - P = 2(a − b) + πb.
  - σ = 1 / (1 + πb / (2(a − b))).
  - TL_out = 10 log(q² f / (σ² P)) + 20, valid below f_L = 8,115 / b.
  - Minimum TL_out = 10 log(A₀ / A_i), with A₀ = 12 L P and A_i = b(a − b) + πb²/4.
- **Rectangular (a flat-faced box):**
  - TL_out = 10 log(q² f / (a + b)) + 17 below f_L = 24,134 / √(ab).
  - Above f_L: 20 log(q f) − 31.
  - Minimum TL_out = 10 log[24 L (1/a + 1/b)]. Strutt caps TL_out at 50 dB.

Cummings (2001 review, verified) adds three points:
- An ideal round duct has very high low-frequency TL because plane waves only stretch its wall as a membrane.
- Real ducts lose most of that to out-of-roundness. A 356 mm (14 in), 1.22 mm (0.048 in) long-seam duct measured up
  to 60 dB below the ideal at 63 Hz.
- Rectangular ducts have the lowest break-out TL, and flat-oval ducts behave like rectangular ones at low frequency.

None of these is a muffler test. They are long HVAC ducts without end plates, so treat them as an order of size.

### 2.2 The numbers for bike cans (derived; `validation/silencer-floor/breakout_estimates.csv`)

Wall mass: steel 7,850 kg/m³, titanium 4,500 kg/m³, and 1 kg/m² = 0.2048 lb/ft².

| Shell | 125 Hz | 250 | 500 | 1,000 | 2,000 |
|---|---|---|---|---|---|
| Round 100 mm (3.9 in), steel 1.0 mm (0.039 in) | 97.9 | 82.9 | 67.9 | 59.3 | 57.3 |
| Round 100 mm, titanium 0.8 mm (0.031 in) | 92.0 | 77.0 | 62.0 | 53.3 | 51.3 |
| Round 130 mm (5.1 in), titanium 1.0 mm | 87.4 | 72.4 | 57.4 | 50.8 | 48.8 |
| Oval 200 × 100 mm (7.9 × 3.9 in), L 0.4 m (16 in), steel 1.0 mm | 40.2 | 43.3 | 46.3 | 49.3 | 52.3 |
| Same oval, titanium 0.8 mm | 33.5 | 36.5 | 39.5 | 42.5 | 45.5 |
| Same oval, steel 1.5 mm (0.059 in) | 43.8 | 46.8 | 49.8 | 52.8 | 55.8 |
| Flat box 300 × 200 mm (11.8 × 7.9 in), L 0.3 m (12 in), steel 1.0 mm | 29.2 | 32.2 | 35.2 | 38.2 | 41.2 |

The oval's minimum TL_out is 10.6 dB and the box's 7.0 dB. Both are geometric floors, not the levels expected in the
bands shown.

### 2.3 When break-out limits the insertion loss (rule; derived)

Outlet and shell powers add:

    IL_achieved = −10 log10(10^(−IL_outlet/10) + 10^(−TL_out/10))

- So the shell caps the insertion loss near TL_out, and it matters once TL_out is within about 10 dB of the outlet's
  loss.
- Using the inlet power as the power inside the can overstates the shell, because a packed can's internal field
  decays along its length.
- On this test, closing 86.8 → 96 by the shell alone needs 10^9.6 − 10^8.68 → **95.4 dB(A)** from the shell. That is
  an effective TL_out of 115.2 − 95.4 = **19.8 dB** (derived).
- Round and oval cans: 33–61 dB, so they add **under 0.5 dB**.
- A flat pre-box upstream of the catalyst sees nearly the full source. At about 29–35 dB in the bands that carry the
  A-weighted energy, its shell would give roughly 115 − 29…35 = 80–86 dB(A). Adding that to 86.8 gives
  **87.6–89.4**, a lift of **0.8–2.6 dB**. This is a crude upper estimate: the box is farther from the microphone
  than the outlet, and the duct formula ignores the end plates.

### 2.4 Measured shell shares and shell fixes (verified)

- **Truck** (Close & Wesler, US DOT, early 1970s; Detroit 8V71 bank at 2,100 rpm, 50 ft / 15.2 m): muffler shell
  72 dB(A), outlet 80.4, pipe and leaks 78.6, total 83.0. The shell is 8.4 dB under the outlet. Typical muffler
  attenuation was 20–30 dB.
- **125 cc motocross two-stroke at full load** (Astrup, IOA; repo file `noise_source_ranking_astrup.csv`, re-read):
  - Sound power: silencer 123 dB(A), exhaust-pipe surface 106 (17 dB under), cylinder 115, intake 111, residual 110.
  - Astrup did not separate the silencer shell from its outlet.
  - The 620 cc stock absorption can was weak at about 400 Hz–1.6 kHz. One unit was also weak above 1.6 kHz because
    its packing was too flow-resistive.
  - An 1,850 cc can cut the bike's total by 4–5 dB and the exhaust to 108 dB(A).
- **Car mufflers, shell countermeasures** (Rajadurai et al., IJISET 2015; shell measured 100 mm (3.9 in) away, tailpipe
  at 500 mm and 45°, 3rd-gear wide-open throttle):
  - Shell noise is dominant at 500–800 Hz.
  - 0.8 → 1.0 mm shell: about 3 dB(A) on the shell, with the 630–660 Hz resonance removed and no change at the tailpipe.
  - Support baffle: 2–4 dB(A).
  - 500 g of glass wool in the first chamber: about 6 dB(A) (795–870 Hz).
  - Double 0.6 + 0.6 mm (0.024 + 0.024 in) shell with 2 mm ceramic paper: 4 dB(A) at 1,000–2,600 rpm and 1.7 dB(A)
    above.
  - Embossed inner skin: 3.4 / 1.3 dB(A).
  - Average fix: 2–6 dB(A) on the shell itself.
- **Honda laminated shell** (SAE 2022-32-0016, abstract): two touching steel sheets, round and non-round sections.
  Radiated noise equal to a conventional shell at 13 % less weight. Stiffness was best at a 2:1 thickness ratio.
  No dB figures.
- **Kawasaki SAE 1999-01-3256** (abstract, from the earlier brief): on-engine TL of a one-chamber bike can differed from
  the speaker test until shell vibration was included. No numbers.
- **Not found:** a measured ratio of shell to outlet for a production motorcycle can, and measured break-out TL of a
  real muffler shell by thickness.

---

## 3. Packed silencers under engine conditions

### 3.1 Linear 1-D models read straight-through cans too quiet (the main finding)

- **Honda R&D Technical Review 22-2, 2010** (Horikawa et al.; small single-cylinder bikes; verified):
  - When the exhaust pipe and inner pipe are coaxial (a straight-through single chamber), the 1-D result was lower
    than measurement at all frequencies, and more than 20 dB lower at high frequencies.
  - Honda attributes this to gas passing into the inner pipe without expanding in the chamber.
  - Finer volume cells did not help. Honda concluded 1-D alone is not enough there, and that 1-D–3-D coupling may be
    needed (tried only on multi-chamber cans, with qualitative agreement).
  - For 3-pass cans the correlation was good on two bikes. On the third, the model read much lower than measured
    above 200 Hz. The verified range was 0–500 Hz.
- **Kirby 2001** (repo, `C07_dissipative_kirby2001.json`): the measured TL of a 315 mm (12.4 in) × 152.4 mm (6.0 in)
  packed can turns down above about 1.5 kHz while the 1-D no-perforate model keeps rising to about 44 dB at 2 kHz.
  Kirby (UTS copy, verified this pass) says agreement worsens above about 1 kHz and his measurements are unreliable
  above about 1.5 kHz.
- **Montenegro et al. 2013** (quasi-3-D cells, verified): they state that 1-D and linear approaches are inadequate for
  non-planar waves and higher-order modes. Their validations show frequencies, not dB errors.

### 3.2 Mean flow (grazing and bias)

- **At this test point the core runs at about Mach 0.02 (derived, §1.2), so flow does not matter.**
  - Lee (OSU thesis, verified): Mach 0.05 had an insignificant effect on packed-perforate impedance.
  - At Mach 0.1, resistance rose and the end correction fell, to 90 % and 73 % of the no-flow value, more at low open
    area.
  - At Mach 0.1 the silencer's TL was barely changed with a 25.7 % core. With an 8.4 % core it changed substantially
    at high frequency.
- **At full load** (about Mach 0.12, §1.2): Kirby's silencer A measured about 3–8 dB lower in the mid band at
  Mach 0.15 than at Mach 0 (repo, read from figure).
  - Denia, Sánchez-Orgaz, Martínez-Casas and Kirby (FE, computed): raising the inlet Mach number from 0 to 0.2 lowered
    attenuation over most of 0–3.2 kHz.
  - Kirby and Cummings (IOA, verified): grazing flow raises the orifice resistance and lowers its end correction.
    Packing behind the perforate raises both parts of the impedance a lot. Tested at u\* = 0.48–2.19 m/s and open
    area 20–27 %.

### 3.3 Amplitude (nonlinear) effects

- **Level in the pipe (derived, upper bound).** The model's cylinder opens at 116 kPa at no load, 15 kPa over
  ambient. If all of that reached the pipe as a wave it would be 20 log10(15,000 / 20×10⁻⁶) = **177.5 dB peak**.
  So the can probably sees peaks above 150 dB even at no load.
- **Cummings 1988** (IOA, verified; perforated expansion chamber, no packing, 115 Hz, Mach 0.02, computed):
  - TL changed little below 147 dB peak.
  - From 147 to 187 dB peak, TL generally increased with level, and its shape changed most at 187 dB.
  - Bench measurements reached 168 dB peak at Mach 0.018 and were predicted within 2 dB.
  - So at high level and low flow, which is this test's condition, nonlinear perforate loss makes a reactive perforate
    attenuate more, not less.
- **Torregrosa et al. 2017 and 2023** (catalyst and filter canning, verified):
  - Raising the pulse from 150 to 230 mbar mainly moved the reflection coefficient.
  - Cold data extrapolated to hot pulsating flow (200–500 °C, 300–500 kg/h) matched the trends qualitatively, mostly
    within 5 dB. No systematic over- or under-prediction was found.
- **Packed perforate at high level: no measurement found.** Lee's thesis assumes finite-amplitude effects are
  negligible.

### 3.4 Temperature

- **Flow resistivity** (Denia et al., verified): σ(T) = σ(25 °C) × [(273.15 + T) / 298.15]^0.6, from Christie and
  supported by Williams et al. Sutherland's viscosity law over-reads σ by about 10 % at 500 °C (932 °F).
- **Gradients** (Denia et al., computed):
  - An axial gradient alone moved basalt-wool TL by about 5 % (39.9 against 37.7 dB at 3.2 kHz).
  - Radial gradients made a uniform-temperature model over-predict E-glass TL by 9 %, 20 % and 28 % near 2 kHz.
  - With combined gradients the gap was 2 dB for texturised glass and 3 to over 5 dB for E-glass.
- **Hot gas moves the whole curve up in frequency (derived).** At 650 K, c = 502 m/s against 343, a ratio of 1.46. A
  can behaves at f roughly as it would cold at f / 1.46, before allowing for the packing's own change. Kirby
  silencer A cold reads 6 / 16 / 25 / 31 dB at 250 / 500 / 750 / 1,000 Hz. Hot that is about:

  | Hot frequency | Equivalent cold frequency | Estimated attenuation |
  |---|---|---|
  | 250 Hz | 171 Hz | about 3 dB (extrapolated) |
  | 500 Hz | 342 Hz | 9.7 dB |
  | 1,000 Hz | 685 Hz | 22.7 dB |
  | 1,500 Hz | 1,027 Hz | about 31 dB |

  That can holds 5.75 L (351 cu in): π/4 × 0.1524² × 0.315 (derived). This is a reference band for change 1, not a
  bike can.

### 3.5 Does a linear no-flow model over-predict attenuation, by how much, and where? (summary)

- **Yes, at mid and high frequency.**
  - Honda: more than 20 dB at high frequency for a coaxial can on the engine. Honda gives no frequency figure; the
    verified range was 0–500 Hz.
  - Kirby: above about 1–1.5 kHz.
  - Denia: 5–28 % near 2 kHz from temperature gradients (computed).
  - Kirby: 3–8 dB mid band with flow at Mach 0.15, which does not apply at no load.
- **Amplitude, where computed, works the other way** (Cummings).
- **No source gives the over-prediction for a packed bike can at no load.** Change 3(a) would measure it.

---

## 4. Measured insertion or transmission loss of real motorcycle silencers

**No open source with numbers was found.** What exists:

- **Kabral et al.** (SAE 2012-32-0109, arXiv copy, verified):
  - Cruiser 1,326 cc 90° V-twin, Euro 4.
  - Three chambers, 1.5 mm (0.059 in) 304 stainless shell and baffles, two 38 × 1.25 mm micro-perforated 316 tubes at
    10 % porosity, no packing, removable guide valves.
  - TL measured hot at 40 m/s (131 ft/s) mean flow, shown only in figures.
  - Pressure drop 35 mbar measured straight-through, 118 mbar with the valves.
  - The 1-D model agreed to about 1 kHz.
- **Fioravanti et al. with Ducati** (SAE 2014-32-0122, abstract): a commercial three-chamber can with a catalyst, cold,
  no flow; 3-D FEM in good agreement. No numbers.
- **Lavrentjev and Rämmal** (SAE 2009-32-0015, abstract): two bike cans in hot mean flow; inlet conditions change the
  TL. No numbers.
- **Dobusch, TU Wien diploma thesis 2011**: a motorcycle intake and exhaust test bench (TL, IL, NR). The record has no
  full text.
- **Tan et al. 2020** (IJIE, verified): Honda EX5 97 cc, SAE J1287 stationary at 0.5 m and 45°.
  - Stock reflective can at idle 68.9 dB.
  - Packed with glass wool 50 / 100 / 150 g: 60.4 / 55.8 / 51.9 dB at idle.
  - At 20 km/h in 2nd gear: stock 79.5, 100 g glass wool 69.5.
  - These are changes on one bike, not TL.
- **Already in the repo:**
  - Road King, stock against straight pipes: 18 dB.
  - SC-Project RS 660 can with and without its dB killer: 101 / 105, and the open titanium can 115 (maker's claim).
  - Stock RS 660 system weight 6.4 kg (14.1 lb) against 2.4–4.4 kg (5.3–9.7 lb) aftermarket (maker's claim,
    `maker_static_noise_claims.csv`).
- **Car, under engine conditions against the cold bench:** no straight-through or absorptive muffler pair with numbers
  was found.
  - Torregrosa et al.: catalyst cannings only, qualitative, within about 5 dB.
  - Le Roy (MTU 2011, verified) cites Ji et al.'s GT-Power result of 10–15 dB more TL at 60 m/s (computed, which he
    notes contradicts theory) and Anderson's flow bench (30 m/s) flattening peaks and troughs.

---

## 5. What a stock motorcycle system must meet, and how it is built

- **UN R41 04 series** (MLIT copy, verified):
  - Lurban limits, Annex 6:
    - Class 1 (PMR ≤ 25): **73 dB(A)**.
    - Class 2 (25 < PMR ≤ 50): **74**.
    - Class 3 (PMR > 50): **77**.
    - +1 dB(A) for bikes tested in 2nd gear only, until the 12.7 date.
  - PMR = Pn / (m_kerb + 75) × 1,000.
  - Lwot may not exceed the Lurban limit by more than 5 dB.
  - ASEP (Annex 7, L3, PMR > 50): Lwot + 0 or 1 × (n − n_wot)/1,000 + 3 below n_wot, and + 5 × (n − n_wot)/1,000 + 3
    above. The first coefficient becomes 1 from the 12.7 date. Conformity of production allows +1.0 dB(A).
  - **No stationary limit.** The stationary figure is a reference value displayed on the bike for in-use checks.
- **05 series and 06 drafts** (globalautoregs.com listing, verified): the 05 series changed the test procedures. In late
  2024 an informal group and the makers' association (IMMA) were drafting a 06 series with a new RD-ASEP limit line.
  Whether the 05 series changed the 73/74/77 limits: **not verified**.
- **Packing rule, R41 Annex 5** (verified). Fibrous material must be asbestos-free and held in place for life, and one
  of three options must be met:
  - The bike meets the limits with the packing removed.
  - The packing sits out of the gas path and passes three tests:
    - 4 h at 650 °C (1,200 °F) with no change in fibre length, diameter or bulk density.
    - At least 98 % retained on a 250 µm sieve after 1 h at 650 °C.
    - At most 10.5 % weight loss after 24 h at 90 °C in an HBr/H₂SO₄ condensate.
  - The system is conditioned before the test:
    - On the road: 4,000 / 6,000 / 8,000 km (2,500 / 3,700 / 5,000 mi) by class.
    - By pulsation: 2,500 flow interruptions.
    - On a bench: 6 / 9 / 12 cycles of 2.5 h.
- **Historic US industry targets at 50 ft (15.2 m)** (Close & Wesler, verified): engines over 240 cc at 92 (1971),
  90 (1973), 86 (1978) and 77 dB(A) (1983).
- **Volumes:**
  - Honda R&D Technical Review 22-2 (verified again): 3-pass cans of 4.7 / 3.6 / 2.2 L (287 / 220 / 134 cu in) on
    150 / 125 / 110 cc singles, that is 31 / 29 / 20 × displacement. The source table was jumbled and the rows were
    matched by order.
  - **No maker, thesis or teardown volume for a middleweight or larger road bike was found.**
  - **No published split between collector box and end can.**
  - Forum teardown pages for the Ninja 650 and SV650 were not retrieved (site errors).

---

## What the tool does today (grep, not run)

- **Flow noise** is played on the Sound tab: SRL damper law at muffler openings, optional Gordon ΔP³, Lighthill jet
  with K = 6×10⁻⁵. Grazing-flow noise of a perforate is left out with a stated reason. The caption says the dB(A)
  table "come from the model alone and do not change with these choices", so the stationary figure has no
  self-noise.
- **Shell noise** is played only for catalogue cases with a published width and height (plate model, wall 1.5 mm
  assumed). It is not in the dB(A) table.
- **Packing resistivity** is scaled with temperature (σ × (T/T₀)^0.6). The fibre options cite Kirby 2001 and Selamet.
- **The bike "Stock quiet" can** is 12 × displacement, packed, 10 % open core, 100 kg/m³ (round 10). Whether its
  per-band loss has been compared with Kirby's hot-shifted values: not checked.

## How to validate

- Change 1: open-header run minus can run, in octaves, at the stationary point. Pass if the bands up to 500 Hz lie
  within a few dB of the hot-shifted Kirby band (§3.4, scaled for volume). If most of the 28.8 dB comes from above
  1 kHz, it confirms §3.1.
- Change 3: the owner's three readings give (a) system IL in 1/3 octaves, (b) the shell share with a blanket, and
  (c) the outlet share with an extension. Any one of them falsifies or confirms §2.3.

---

## Sources (opened this pass)

1. Arup, Strutt help, "Insert attenuator regenerated noise" (SRL, *Noise Control in Building Services*, p. 255). https://strutt.arup.com/help/Mechanical_Services/InsertAttenuatorRegen.htm — formula (a).
2. Arup, Strutt help, "Woods regenerated noise" (Woods p. 101; CIBSE Guide B 2005 §5.5.1). https://strutt.arup.com/help/Mechanical_Services/WoodsRegen.htm — formula (b).
3. Arup, Strutt help, "Duct TL" (ASHRAE *Algorithms for HVAC Acoustics*, 1991). https://strutt.arup.com/help/Mechanical_Services/DuctTL.htm — break-out formulas.
4. S. Donkin, *Measurement and Simulation of Aeroacoustic Sources Generated by Elementary Muffler Components*, M.Eng. thesis, U. Kentucky, 2024. https://uknowledge.uky.edu/cgi/viewcontent.cgi?article=1238&context=me_etds — VDI 3733 form, pipe and perforate tests.
5. P.O.A.L. Davies, K.R. Holland, "Flow noise generation in expansion chambers", Proc. IOA. https://www.ioa.org.uk/system/files/proceedings/poal_davies_kr_holland_flow_noise_generation_in_expansion_chambers.pdf — M^4.3–5.3.
6. Vanelderen et al., ISMA 2010 paper 575, K.U.Leuven. https://lirias.kuleuven.be/bitstream/handle/123456789/283084/isma2010_0575.pdf — flow-noise trends.
7. T.W. Le Roy, *Muffler Characterization …*, M.S. thesis, Michigan Tech, 2011. https://core.ac.uk/download/151507867.pdf — Wiemeler 0.30 → 0.23 Mach −6 dB; Ji, Anderson flow results.
8. J. Chen, *Development of a Muffler Insertion Loss Flow Rig*, U. Kentucky, 2019 (abstract). https://uknowledge.uky.edu/me_etds/131 — rig only.
9. SAE 2017-01-1795 and 2021-01-1050 (abstracts). https://saemobilus.sae.org/papers/measurement-flow-generated-noise-inside-mufflers-2017-01-1795 ; https://saemobilus.sae.org/papers/measurement-sound-power-due-flow-noise-outlet-a-straight-pipe-2021-01-1050 — no numbers.
10. A. Cummings, review of sound transmission through duct walls (2001). https://www.ece.uvic.ca/~bctill/papers/numacoust/Cummings_2001.pdf — break-out physics, measured ducts.
11. A. Banerjee, *Study of Sound Attenuation in Elliptic Ducts*, PhD, UIUC, 2015 (first part). https://core.ac.uk/download/158301807.pdf — elliptic +30 dB radiated power (model).
12. Narayana & Munjal, SAE 2007-26-040 (abstract); Munjal, Applied Acoustics 53 (1998) record. https://saemobilus.sae.org/papers/computational-prediction-measurement-break-noise-mufflers-2007-26-040 ; https://repository.ias.ac.in/73448 — no numbers.
13. W.H. Close, J.E. Wesler, *Vehicle Noise Sources and Noise-Suppression Potential*, TRB SR 152. https://onlinepubs.trb.org/Onlinepubs/sr/sr152/sr152-003.pdf — truck shell/outlet split, bike targets.
14. S. Rajadurai et al., "Countermeasures to Reduce Muffler Shell Radiation Noise", IJISET 2(7), 2015. https://ijiset.com/vol2/v2s7/IJISET_V2_I6_64.pdf — shell fixes in dB(A).
15. T. Astrup, "Reduction of noise from a 125 cc moto-cross motorcycle", IOA. https://www.ioa.org.uk/system/files/publications/T%20ASTRUP%20REDUCTION%20OF%20NOISE%20FROM%20A%20125%20CC%20MOTO-CROSS%20MOTORCYCLE.pdf — source powers, can sizes.
16. Honda, SAE 2022-32-0016 (abstract). https://saemobilus.sae.org/papers/development-light-weight-low-noise-exhaust-muffler-using-a-laminated-structure-muffler-shell-2022-32-0016 — laminated shell.
17. J. Blanco, A. Earnshaw (Triumph), SAE 2001-01-1209 (abstract). https://saemobilus.sae.org/content/2001-01-1209 — BEM only.
18. D. Rana et al., SAE 2013-01-0116 (abstract). https://saemobilus.sae.org/content/2013-01-0116 — no numbers.
19. R. Kirby, A. Cummings, "The acoustic impedance of perforated plates subjected to grazing flow and backed by porous media", Proc. IOA. https://www.ioa.org.uk/system/files/proceedings/r_kirby_a_cummings_the_acoustic_impedance_of_perforated_plates_subjected_to_grazing_flow_and_backed_by_por.pdf — flow effects on packed perforate.
20. I. Lee, PhD thesis, Ohio State. https://mae.osu.edu/media/document/2021-11-24/i_lee_thesis.pdf — Mach 0.05 / 0.1 effects.
21. F.D. Denia, E.M. Sánchez-Orgaz, J. Martínez-Casas, R. Kirby, FE analysis of dissipative silencers with high temperature (c. 2015). https://opus.lib.uts.edu.au/bitstream/10453/114495/1/FINEL%20101%202015.pdf — 0.6 law, gradient and flow effects.
22. R. Kirby, "Simplified techniques for predicting the transmission loss of a circular dissipative silencer" (UTS copy). https://opus.lib.uts.edu.au/bitstream/10453/114525/1/JSV%20243%202001.pdf — dimensions, agreement above 1 kHz.
23. A. Cummings, "A time domain analysis of perforated tube exhaust silencers", Proc. IOA 10(2), 1988. https://www.ioa.org.uk/system/files/publications/A%20CUMMINGS%20A%20TIME%20DOMAIN%20ANALYSIS%20OF%20PERFORATED%20TUBE%20EXHAUST%20SILENCERS.pdf — nonlinear TL rises with level.
24. A.J. Torregrosa et al., Acoustics Australia 51 (2023) 115–128. https://riunet.upv.es/bitstream/handle/10251/194504/TorregrosaPiquerasSanchis%20-%20On%20the%20applicability%20of%20cold%20acoustic%20measurements%20to%20high-amplitude%20....pdf?sequence=3 — cold against hot.
25. A.J. Torregrosa et al., J. Sound Vib. 396 (2017) 289–306. https://riunet.upv.es/bitstream/10251/132135/3/Torregrosa%3bArnau%3bPiqueras%20-%20Phenomenological%20methodology%20for%20assessing%20the%20influence%20of%20flow%20cond....pdf — flow and amplitude on catalysts.
26. G. Montenegro et al., Adv. Acoust. Vib. 2013, 546120. https://core.ac.uk/download/357380169.pdf — 1-D limits.
27. D. Siano et al., SAE 2011-24-0217 (abstract). https://saemobilus.sae.org/papers/validation-1d-3d-analyses-performance-prediction-automotive-silencer-2011-24-0217 — no numbers.
28. Honda R&D Technical Review 22-2 (Horikawa et al., 2010). https://global.honda/en/technical-review/PDF/022-2/22-2_158e.pdf — 1-D against measured, small-bike can volumes.
29. R. Kabral et al., SAE 2012-32-0109 (arXiv 1901.07206). https://pdf.arxiv.org/pdf/1901.07206 — cruiser can construction.
30. A. Fioravanti et al. (Ducati), SAE 2014-32-0122 (abstract). https://saemobilus.sae.org/articles/assessment-experimental-validation-a-3d-acoustic-model-a-motorcycle-muffler-2014-32-0122
31. J. Lavrentjev, H. Rämmal, SAE 2009-32-0015 (abstract). https://saemobilus.sae.org/papers/experimental-techniques-determine-acoustic-performance-small-exhaust-silencers-2009-32-0015
32. P. Dobusch, TU Wien diploma thesis 2011 (record). https://repositum.tuwien.at/handle/20.500.12708/160223?mode=full
33. W.-H. Tan et al., IJIE 12(8), 2020. https://core.ac.uk/download/480425173.pdf — EX5 stationary readings.
34. A. Ahmedov et al., Loughborough 2018. https://core.ac.uk/download/327067382.pdf — simulation only.
35. K.J. Moezer et al., *Acoustics* 8(2) 40, 2026. https://www.mdpi.com/2624-599X/8/2/40 — no dB values.
36. S. Mang, M.S. thesis, Pittsburgh 2013 (first part). https://core.ac.uk/download/16751888.pdf — no numbers in part read.
37. SAE 2025-01-0024 (abstract, CBR600RR FSAE can). https://saemobilus.sae.org/papers/design-a-reactive-style-muffler-a-formula-sae-race-car-2025-01-0024
38. UN Regulation No. 41, 04 series (MLIT copy). https://www.mlit.go.jp/jidosha/un/UN_R041.pdf — limits, ASEP, Annex 5.
39. GlobalAutoRegs, UN R41 documents 2024. https://globalautoregs.com/rules/52/documents?year=2024 — 05 / 06 series status.
40. Repo: validation/motorcycle/noise_source_ranking_astrup.csv, maker_static_noise_claims.csv, validation/muffler-cases/C07_dissipative_kirby2001.json; web/index.html (`SND_FLOW`, `JET_K`, `PACK_FIBRE`, the Sound-tab caption).

Not retrieved (refused or failed; not worked around): SWOV "shell noise car exhaust systems" (bot challenge); Chalmers ODR
thesis (client error); Kirby 2001 Brunel copy (robots unreadable); ScienceDirect two-stroke muffler paper; PMC diesel muffler
airflow paper (allowlist); MSU thesis (access notice); riderforums Ninja 650 page; WashU FSAE report (redirect, not followed).

## Could not verify

- A measured self-noise level (dB) for any automotive or bike muffler, with its dimensions. Only laws, exponents and
  figure-only data were found. The VDI 3733 one-third-octave correction's reference (how the bands add up) is unclear.
- The Lighthill jet constant K (6×10⁻⁵ in the tool), not re-verified.
- A measured break-out TL of a real muffler shell by thickness. A measured shell-to-outlet ratio on a production
  motorcycle. Measured oval against round. Double-skin numbers beyond Rajadurai's shell-only dB(A).
- Measured amplitude effects in a packed perforated silencer.
- Any measured insertion or transmission loss of a stock or aftermarket motorcycle silencer with numbers. Any
  engine-against-bench pair for a car straight-through or absorptive muffler.
- The stock RS 660 outlet bore, and its no-load exhaust temperature (40 mm and 650 K assumed). The peak-to-mean flow
  ratio at no load (4–5× assumed).
- Whether the R41 05 series changed the Lurban limits. Silencer volumes or volume-to-displacement ratios for
  middleweight and larger stock bikes. The split between collector box and end can.
- Kirby 2001's hole diameter: the UTS copy read 5.3 mm, against 3.5 mm in docs/RESEARCH_MUFFLERS_2026-11-23.md §1.7 and
  C07. Re-check against the journal before the C07 test is tightened. [Resolved 2026-11-25, round twelve item 5: the UTS copy's
  page 26 rendered as an image reads d = 3.5 mm (and page 27 u* = 2.56 m/s); 5.3 came from the PDF's raw text order. C07 stands.]

Left for the next pass: the Honda Tech. Review 22-2 figures (the exact frequency where the coaxial gap opens); the FEDRO
paper "Are motorcycles becoming louder?" (RDASEPL-05-06); type-approval information documents that describe the
silencer; full texts of SAE 2014-32-0122 and 2009-32-0015.
