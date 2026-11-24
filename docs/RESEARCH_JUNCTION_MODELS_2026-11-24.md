# Pipe junctions in the 1-D sound model: Y, X, H, collectors (research, 2026-11-24)

Branch agent113/p42. Documentation and data only (no change to web/index.html or tests). Data:
`validation/junctions/` (pulse_tests.csv, x_h_transmission.csv, verification_cases.json, derive_junctions.py, README.md).
Builds on docs/RESEARCH_GASPATH_PARTS_2026-11-23.md § 4 and F1, validation/gaspath/junction_models_followup.json and
junction_loss.csv, docs/SOUND_ROUND5_2026-11-23.md and docs/SOUND_ROUND6_2026-11-24.md (branch agent93/snd6); those are
not repeated, only extended or corrected.

## One-page summary for the shop

**What is wrong today, in one paragraph.** Every place where pipes meet (collectors, Y, X, the ends of an H tube) is one
point with one pressure. For an X that means both tailpipes are fed by the same pressure, so each tip carries exactly
the same signal and a cross-plane V8's in-between ("half") orders cancel completely. Round six gave the X a crossing
length, but built it as *both banks into one point, a short pipe, one point out to both tails*. The second point still
feeds both tails with one pressure, so **that layout can never make the tips differ, at any crossing length**. That is
why the length moved nothing. It is a wiring problem, not a physics limit (§ 1, derived from the code).

**What a real X does (derived from the literature; no measured two-tip data on any X was found).** At idle and cruise
a real merged X behaves almost like the point: a compact junction with no gas flow splits sound evenly (measured on a
T: 0.63-0.65 of the incident wave into each branch against 0.667 for the point model, Torregrosa et al. 2017). That
matches the owner's long-tube X clip, whose idle shows no half orders. At full throttle the gas from each bank goes
mostly straight through, and the straight path gets more of each pulse than the crossing path. A momentum-carrying
junction model (Winterbone, Bassett and Pearson) then lets each bank's half orders reach the tips about 24-27 dB under
one bank's own level at the gas speeds of a 400 hp V8 (Mach 0.2-0.3, the builder's default 20° crossing). The model
today gives 52-65 dB under.

**Ranked changes.**

| # | Change | Tag | Expected effect | Effort |
|---|---|---|---|---|
| 1 | **Rewire the finite X.** Keep each bank's line continuous through the crossing (bank A to its straight-through outlet, bank B to its own), and join the two lines in the crossing through a window (an opening of area A_w and mass length l_w), or use the four-way momentum node of change 2. Drop the "node, pipe, node" layout. | rule change (solver topology) | Tips can differ at all. With a window alone and no flow, a merged X stays close to the point model: half orders 48 dB under at 50 Hz, 36 dB under at 200 Hz, 24 dB under at 800 Hz (builder geometry, derived) | M |
| 2 | **Momentum-carrying junction** (Winterbone-Bassett-Pearson pressure-loss law, made symmetric by weighting the inflows by mass) for X, Y and collectors, with each pipe's direction as input. With no flow it reduces exactly to today's node. | new feature | X at full throttle: half orders at each tip about 24-27 dB under one bank's own level (today 52-65). Idle: about 50 dB under (no change you could hear). Collectors: 1-2 dB less pulse into the other primaries. Y with one straight leg: a floor on the equalised half orders, too small alone to explain the measured case (below) | M-L |
| 3 | **Do not blame the junction for the Y-pipe miss.** With the two legs equal, *any* symmetric junction model cancels the half orders exactly. The measured 1.5-order floor (13-21 dB under the unequal case) has to come from cylinder-to-cylinder variation and leg-to-leg differences. A directional junction with one straight leg adds a floor only about 20-50 dB under the unequal case (derived) | rule change | Points the V6 Y gap at the cylinder-variation model | S |
| 4 | **Leg-length difference ahead of an X or Y: show its half-order level** with the formula in § 5 (e.g. 4 in / 102 mm of difference, orders 1.5-3.5: 23-31 dB under a single bank at 2,000 rpm, 16-23 dB under at 5,000 rpm) | new check | Tells the fabricator when equal legs matter | S |
| 5 | **Verification tests for any new junction** (§ 6, verification_cases.json): no-flow limit equals today's node; energy and mass conserved to rounding; entropy never falls; reciprocity; steady loss within a factor 2 of Idelchik's wye tables; H-pipe and window formulas | new check | Stops a junction change from breaking muffler and collector results | S |
| 6 | **Two microphones, one at each tip, recorded together, X car, 3,000 rpm and full-throttle pulls.** (L − R)/2 against (L + R)/2 at each half order measures the X's leak directly | needs an owner measurement | Fixes the size of change 2 (confidence now low) | S |
| 7 | **H-pipe: keep the model, add end corrections.** The tool's H (two three-way nodes and a 1-D balance tube) is the right linear model. The balance tube passes the bank-to-bank difference fully near f = c / (2 L_eff), e.g. 733 Hz for a 12 in (305 mm) tube on 2.5 in pipes, and blocks it at low frequency (8 dB under at 100 Hz) | new data | Small (end corrections of about 0.3 d per end move that frequency by a few per cent) | S |

**Confidence.** The wiring fault in the round-six X: high (it follows from the code). The size of the momentum effect:
low to medium. It is derived from a steady-flow loss law applied to waves, which the literature calls quasi-steady and
unproven. The only check is qualitative pulse-rig and shock-tube evidence. No measured X or H transmission versus
frequency was found anywhere.

---

## 1. What the tool does today (checked in web/index.html)

Line numbers are on branch windows-app; agent93/snd6 shifts them by about 3-12.

- **The solver.** Each pipe is a collocated finite-volume line (MUSCL-Hancock with HLLC fluxes, `stepPipe` ≈ 10158 and
  `hllc` ≈ 10099). Its two end fluxes come from boundary functions. A junction is a boundary: it writes the end-face
  fluxes f1-f4 (mass, momentum, energy, fresh fraction) of every pipe end it joins.
- **`junction(a,b)`** (≈ 10294): two pipes of different area. Characteristic method with a direction-dependent step law
  (isentropic contraction, Borda-Carnot expansion). Falls back to equal static pressure.
- **`junctionN(J)`** (≈ 10502): any number of ends. Each end's state lies on its own incoming Riemann invariant,
  J = u ± 2c/(γ−1), isentropic from the end cell to the junction pressure p_s. One unknown, p_s, found by Newton (with a
  bisection fallback) so that the mass flows sum to zero. The outflowing ends take the mass-weighted total enthalpy of
  the inflows. The momentum flux written to each end is f·u + p_s·A. **No angle, no loss, no momentum carried between
  pipes, no sonic limit at the ends.** This is Benson's constant-pressure junction (Baig 2022, eqs. 3.1-3.15).
- **`collectorNets`** (≈ 10785): a collector stage is one `junctionN` with all primaries in and the collector line out.
  A **Y-merge** (`opt.merge`) is one three-way `junctionN`. An **H** (`xo.type 'h'`) is a three-way node on each bank
  line joined by a 1-D balance tube (L, d; Tw 650 K). An **X** is one four-way node (both bank lines in, both outlet
  lines out).
- **Round six (agent93/snd6, `xo.len > 0`).** The X becomes node 1 (both banks in, crossing pipe out), a crossing pipe of
  bore √2 × the crossover's and length `xo.len` (default 0.12 m / 4.7 in), and node 2 (crossing pipe in, both outlets
  out). **Node 2 gives both outlet pipes one pressure.** With identical tail lines the outgoing waves are identical for
  all time, and with different tails they differ only by what the tails reflect back. The bank-to-bank difference is
  stopped at node 1 whatever the crossing length. That is why round six measured −52/−53 dB (3,000 rpm) and
  −65/−65.5 dB (5,600 rpm) for both the point and the 120 mm X (derived from the code).
- **An earlier trial** (docs/SOUND_VIDEO_CHECK_2026-11-23.md, "Why the X takes out the half orders") wired the X as
  *two three-way nodes joined by a short window tube*: one node on each bank's through line, and the window tube
  between them. That is the right topology. It gave half orders −20 to −35 dB with 30-100 mm window tubes. It was not
  kept, because the owner's idle clip shows no half orders. The momentum model in § 2 predicts exactly that pattern:
  nothing at idle, some at full throttle.
- **Side branches (round six).** A branch as a source term in one cell passed half the wave (one cell, one gas speed).
  Branches are now dead-end pipes on a `junctionN`. Lesson for § 4: put a junction's coupling at a boundary between
  pipe ends, not as a source in one cell.
- **OpenWAM writer** (`openwam/make_wam.py`): junctions → `TCCRamificacion` (BC 12, constant pressure). Optional loss
  → `TCCPerdidadePresion` (BC 10, K on the velocity head of the pipe the flow leaves), placed 3 cells away.

## 2. Junction models in the literature (Q1)

Notation: duct j, area F_j, velocity u_j (positive into the junction for inflow ducts), density ρ, mass flow m_j.
θ_ij is the angle between ducts i and j measured as in Bassett: **θ = 180° is straight through.** With e_j the unit
vector pointing from the junction out along duct j, θ_ij = arccos(e_i · e_j).

### 2.1 Benson constant pressure (the tool's junctionN)
- p_1 = p_2 = … = p_n; Σ ρ_j u_j F_j = 0. Outflow total enthalpy = mass-weighted inflow total enthalpy (Corberán's
  mixing). Inflow ducts keep their entropy (Baig 2022 eqs. 3.1-3.15, 4.51-4.59; verified as restated).
- Linear, no flow: **T_ij = 2F_i / ΣF, R_ii = T_ii − 1** (derived, docs/RESEARCH_GASPATH_PARTS Appendix A). Equal T:
  0.667/−0.333. Equal X: 0.5/−0.5. 4-1 collector, 1⅝ in (41.3 mm) ID primaries into a 2.87 in (72.9 mm) ID collector:
  0.281 into every other primary *and* into the collector, R −0.719 (derived).
- Stated limits: acceptable when "the velocity of flow is not too high" and the angles not too large (Benson, as
  restated by Baig). It cannot show any directional effect, so Torregrosa et al. did not even run it against their
  measurements.

### 2.2 Bingham and Blair (1985), angle-only loss
- C = 1.6 − 1.6 θ_d/167 (θ_d in degrees between the branches; C = 0 above 167°). Classify each junction as collector or
  supplier. Inflow ducts share one pressure. The loss is applied between the reference (fastest inflow) duct and each
  other duct (Baig eq. 4.69, rendered ambiguously as θ^1.6; the text calls it linear; the earlier gaspath file used the
  linear form). Verified only as restated; the original was not opened.
- Validation: Fleck, Long, Thornhill and Blair (SAE 982055, 1998) sent single pressure waves through quiescent
  three-pipe junctions. Correlation was "generally good" and better than constant pressure; refining the loss
  coefficient improved it (abstract only; no numbers).

### 2.3 Winterbone, Bassett and Pearson (SAE 2003-01-0370), generalised pressure-loss junction
Verified as restated in Baig 2022 ch. 4 (eqs. 4.48-4.81); the SAE original was not opened.
- Datum = the duct with the largest inflow. **All inflow ducts sit at the datum pressure.** Mass: eq. 4.48. Energy:
  Corberán mixing, as in 2.1.
- Each outflow duct j: **p_dat − p_j = ρ u_j² − ρ u_dat u_j cos[¾(π − θ_dat,j)]** (eq. 4.81). Equivalently
  K_j = (qψ)² + 1 − 2qψ cos[¾(π − θ)] (eq. 4.79, on the datum velocity head) and C_j = 1 − cos[¾(π − θ)]/(qψ), with
  q = m_j/m_dat and ψ = F_dat/F_j. It comes from a momentum balance with Hager's rule that flow turning into a branch
  deflects by θ/4.
- In the characteristic solution (eqs. 4.66-4.68, A* = a/a_ref): A*_dat = A*_j {1 + k C_j (U*_j/A*_j)²}^((k−1)/2k).
  Iterate on A*_dat until mass balances.
- **How angles enter:** only through cos[¾(π − θ)]. Straight through (θ = 180°): p_dat − p_j = ρ u_j (u_j − u_dat), a
  Borda-type term. A 90° side branch: cos 67.5° = 0.383. A reversal into a parallel primary (θ ≈ 20°): cos 120° = −0.5,
  i.e. a resistance against back-flow.
- Validation: Pearson et al. (ICES2006, CORE draft), 170° Y on a shock tube. The constant-pressure model gives the two
  outlets equal pressures. The measurement had P3 "significantly higher" than P2. The pressure-loss model gave an
  "excellent prediction of the mean pressure levels of the transmitted waves" (quoted; no numbers in the text). On an
  F1 5-into-1 (140° between primary and secondary) a much lower wave entered the adjacent primary, and 1-D and 3-D
  agreed (text only).

### 2.4 Hager, Abou-Haidar and Dixon, compressible T-junction losses
- Hager: the θ/4 deflection rule used in 2.3 (via Baig). Abou-Haidar and Dixon (ASME 1992, "Pressure losses in
  combining subsonic flows through branched ducts"): incompressible coefficients hold below about M 0.2 (as restated by
  Baig). Their compressible correlations were not reached.
- Pérez-García et al. (Exp. Therm. Fluid Sci. 33(2), the OSTI record): 90° T losses K(M_3*, q), logarithmic in the mass
  ratio and in the common-branch Mach number extrapolated to the junction (abstract only; no numbers).

### 2.5 Measured and 3-D checks of 1-D junction models
- **Torregrosa, Broatch, García-Cuevas, Hernández (Appl. Sci. 7, 480, 2017; verified).** Impulse rig, three 51 mm
  (2.01 in) branches, 15 m ducts, no mean flow stated. T-junction above 200 Hz: |T12| 0.65 (±0.065), |T13| 0.64
  (±0.05), |T31| 0.64 (±0.125), |T32| 0.63 (±0.08). Below 200 Hz the straight path transmits more. The Y: the path that
  turns less transmits "significantly" more at low frequency, and more so for a larger turn (no numbers; the angle is
  only in a figure). Time-domain errors: the conventional 1-D pressure-loss junction (a three-way junction volume with
  loss coefficients) gave the lowest reflection errors (e.g. T-junction R(1) 1.45 × 10⁻⁴ against 1.51-1.84 × 10⁻⁴ for
  the staggered 0-D volume models), but it "cannot reproduce" the difference between the two transmission paths. Its
  Y-junction transmission became unrealistic above 750 Hz. The staggered volume model (connector momentum
  (ρuA)ⁿ⁺¹ = (ρuA)ⁿ + Δt/ΔL [(ρu² + p)_L − (ρu² + p)_R] A) was more directional.
- **Payri, Galindo, Bermúdez et al. (SAE 2000-01-0914; abstract).** Twelve three-branch exhaust junctions on a
  single-cylinder engine. A larger outlet/inlet diameter ratio raises reflection and directionality, which limits
  transmission into the adjacent branch. Junction length matters little. A reed divider raises directionality. A small
  angle between the inlets is the best compromise (no numbers).
- **Nikita, Hardalupas, Taylor (SAE 2015-24-2399; abstract).** 3-D URANS reference, 25 mm (0.98 in) pipes, Y at 30° and
  60° and a 60° T, 1.8 bar blow-down pulses at 45 Hz. The 1-D steady-loss model departs at the start of the pulse and
  during deceleration. The 30° Y was the worst.
- **Renberg, Westin, Ångström, Fuchs (SAE 2010-01-1050; abstract).** 1-D against 3-D. The 1-D isentropic power loss is
  higher by 10 % (90° T, steady), 115 % (45° junction, area ratio 1.78, steady), 30 % and 365 % pulsating. So **steady
  1-D loss coefficients over-state the loss of shallow junctions**, and more so with pulses.
- **Ortenzi and Vesco (SAE 2013-24-0069; abstract).** A datum built from the summed inflow, with an averaged area and
  stagnation enthalpy (close to the mass weighting proposed in § 4). Y-junction outlets reach sonic flow as the inlet
  pressure rises, so a junction needs a sonic limit.

### 2.6 Commercial and open codes
- **OpenWAM (local source copy, read only):** `TCCRamificacion` is Benson's constant pressure with entropy mixing (sound
  speed a mean weighted by each pipe's entropy level; inflow pipes get the outflow-weighted entropy). It reduces a sonic
  end to subsonic. `TUnionDireccional` is a **directional junction**: a constant-volume plenum with two inlets and one
  outlet. The back-flow discharge coefficient of each inlet falls linearly from CD0 to 0 as the *other* inlet's velocity
  rises from v_cut to v_end. It is a pulse-converter/ejector model with user coefficients. (Code observation: inlet 1's
  upper limit reads `FVelocidadFin[0]` where `[1]` is expected; harmless when both are equal.) `TCCPerdidadePresion`:
  quadratic loss between two pipe ends.
- **GT-POWER FlowSplit, Ricardo WAVE Y-junction:** no public documentation of the equations was found (could not
  verify; see the end).

### 2.7 Coupling-condition theory (for robustness)
Reigstad, Flåtten, Haugen, Ytrehus (NTNU/SINTEF, 2013; verified), for isothermal flow and equal areas:
- **Equal pressure** (the tool) satisfies the mechanical-energy (entropy) condition only for one-in/two-out flow, or
  when a pipe carries no flow. For **merges (two in, one out: every collector, Y and X in an exhaust)** it can create
  mechanical energy.
- **Equal momentum flux** (p + ρu²) fails for one-in/two-out.
- **Equal Bernoulli invariant** (h + u²/2, here p/ρ-based): proved entropic for all subsonic configurations.
- Practical reading (derived): at the Mach numbers of an exhaust at idle and cruise the error is tiny. At full throttle,
  a loss model must be checked for entropy production (a verification test in § 6).

## 3. What a real X and a real H do acoustically (Q2)

### 3.1 Evidence found
- **No published measurement or 3-D simulation of the bank-to-bank transmission of an X or H versus frequency was
  found.** Searches covered SAE, JSV, patents and maker pages.
- Kang and Yang (2019/2022; earlier brief): Y, X and H on one V6. Overall levels and third-octave peaks only (H 630 Hz,
  X and Y 2 kHz outside at 3,750 rpm). The X levels are only in a figure.
- Ford patent US 10837333 B2 (Ayesh, Carney, Ma; filed 2017; verified via Google Patents): staggered perforations
  between the banks in a crossover muffler are said to *enhance* the V8 half order. Banks that do not mix at all are
  said to give a "flutter" noise error state. No numbers (maker's claim).
- Hosomi (SAE 1999-01-1651, abstract via earlier brief): a junction volume adds the first engine order. Causes: uneven
  bank intervals and the phase delay at the junction.

### 3.2 Physics, written for implementation (derived; arithmetic in derive_junctions.py)
Split the two bank signals into a **common mode** (A + B)/2 and a **differential mode** (A − B)/2. On a cross-plane V8
the banks are the same pattern 360° apart (checked for firing order 1-8-4-3-6-5-7-2: left bank intervals 270-180-90-180°,
right bank the same sequence one revolution later). So whole orders are common-mode and half orders are
differential-mode. Whatever passes the differential mode to the tips is what keeps the half orders.

1. **Point node (today).** Differential transmission T_d = 0 exactly; common mode T_c = 1. Correct for a compact
   junction with no flow at low frequency.
2. **X as two through pipes coupled by a window** (area A_w, mass length l_w, normalised resistance r). The window
   carries flow (p_A − p_B)/Z_w with Z_w = (ρ/A_w)(r c + iω l_w). For the differential mode it acts as a shunt to zero
   pressure of half that impedance. So
   **T_d = z / (z + A_w/S), z = r + i k l_w**, k = ω/c, S the pipe area; T_c = 1.
   Low frequency: T_d → k l_w S/A_w (tends to the point node). Decoupled when k l_w ≈ A_w/S.
   Builder geometry (2.5 in 16 ga, 2.37 in / 60.2 mm ID; each pipe crossing at 20°; merge 1 × ID): shared opening
   L_o = D/sin 20° + D = 9.3 in (236 mm); A_w ≈ (π/4) D L_o = 3.9 S; l_w ≈ 0.4 D = 24 mm (ASSUMED). Then T_d: −48 dB
   (50 Hz), −42 (100), −36 (200), −30 (400), −24 (800), −18 dB (1.6 kHz). A short fabricated X with a small cut window,
   A_w = 0.5 S and l_w 19 mm: −32, −26, −20, −15, −9, −4 dB. **A fully merged X is acoustically almost a point; only a
   small window leaks.**
3. **Momentum (Winterbone-Bassett law, mass-weighted inflows, linearised about a mean bank Mach M).**
   **T_d = 2M (1 − cos(3δ/4)) / [1 + M (3 − cos(3δ/4))/2]**, δ the turn from a bank into the far outlet (δ = 2 × the
   crossing angle of each pipe; builder default 40°). Builder default: −52 dB at M 0.01 (idle), −38 at M 0.05,
   −32 at 0.1, −27 at 0.2, −24 dB at 0.3. The earlier gaspath estimate M(1 − cos(3δ/4)) is a factor 2 (6 dB) lower: it
   took one datum, while this weights both inflows. Derivation in verification_cases.json (case X-MOM).
   Mach of a 400 hp V8 at full throttle in 2.5 in pipe: 0.168 kg/s a bank, 800 K, 1.05 atm → 127 m/s, c 557 m/s,
   **M 0.23** (derived; BSFC 0.30 kg/kWh and AFR 12.5 assumed). Blow-down pulses run at higher local Mach, and the
   non-linear model will leak more than this linear figure.
4. **Combined.** At idle and cruise both leaks are 40-50 dB down: the point model is fine, as the owner's idle clip
   shows. At full throttle the momentum leak (−24 to −27 dB) dominates below about 800 Hz.
5. **When do the legs decouple?** Window: when k l_w > A_w/S (for a merged X, above several kHz, where 1-D no longer
   holds anyway: the first cross mode of a 2D-wide merged throat cuts on near c/(4D) ≈ 2 kHz for 2.5 in pipe). So in
   the plane-wave range a merged X never decouples acoustically; only the gas momentum separates the banks.

### 3.3 H-pipe (derived; the tool's H already models this)
Balance tube area S_h, effective length L_e = L + end corrections (≈ 0.3 d_h per end, ASSUMED) between mains of area S.
The differential mode sees the tube's middle as zero pressure; the common mode sees it as a closed end:
- **|T_d| = 1 / √(1 + (S_h/2S)² cot²(k L_e/2))**: blocked at low frequency, fully passed at f = c/(2L_e).
- **|T_c| = 1 / √(1 + (S_h/2S)² tan²(k L_e/2))**: a notch at the same frequency (each half tube is a quarter-wave stub).
- 2.37 in (60.2 mm) ID mains, c 500 m/s: a 2.37 in × 12 in (305 mm) tube passes the difference fully at 733 Hz; at
  100 Hz T_d is −8 dB. A 6 in (152 mm) tube: −12.7 dB at 100 Hz, full at 1,326 Hz. A 24 in (610 mm) tube: −3.7 dB at
  100 Hz, full at 387 Hz, with the common-mode notch there (−19.7 dB at 400 Hz). Table: x_h_transmission.csv.
- Consistency only: Kang and Yang's H peaked in the 630 Hz band. That fits L_e ≈ c/(2·630) ≈ 0.44 m (17 in) at
  550 m/s, but their tube length is not published (unverified).

### 3.4 Recommended minimal models
- **X:** two through lines (bank A → its straight-through outlet, bank B likewise) joined at the crossing by
  (a) the four-way momentum node of § 4.2 with δ = 2 × crossing angle (first choice), or (b) the window element of
  § 4.3 with A_w = (π/4) D (D/sin α + L_merge), l_w = 0.4 D (ASSUMED until the two-mic measurement). The window alone
  without momentum leaves a merged X near the point model.
- **H:** as today, plus end corrections and the § 4.2 node at each T (the straight run θ = 180°, the tube θ = 90°).

## 4. Collectors and Y-merges (Q3)

- **Constant pressure over-states cross-talk only modestly in the linear sense (derived).** Bassett linearised for
  back-flow into a non-firing primary at angle θ to the firing one: p_dat − p_j ≈ −ρ u_dat u_j cos[¾(π − θ)], a
  resistance R = −ρ u_dat cos[¾(π − θ)]. A tight collector has θ ≈ 15-30° (cos ≈ −0.45 to −0.53). So p_j = p_dat / (1 +
  0.5 M_dat): at M 0.3 in the firing primary, 0.87 of the constant-pressure wave (−1.2 dB) enters each other primary,
  and the rest goes down the collector.
- **Measured:** Pearson 5-1 (140°): the wave into the adjacent primary is "much lower" than the incident wave; 1-D and
  3-D both predicted it. Constant pressure already gives 0.26-0.28 of it, which is "much lower" too, so this case does
  not separate the models. Payri 2000: a larger collector/primary ratio and a small angle between the inlets raise
  directionality (no numbers). Renberg 2010: steady 1-D loss coefficients over-state shallow-junction losses (115 %
  steady, 365 % pulsating at 45°).
- **What it does to tuning and orders (derived):** less pulse into the other primaries means a weaker
  interference pulse at each exhaust valve during overlap (pulse-converter effect) and slightly more energy down the
  collector: a few per cent on the collector's firing-order content. The same applies to an X at full throttle (§ 3).
- **The V6 Y-pipe case re-read (Selamet et al. 2004).** The paper has no simulation and no junction model. The
  mechanism given is the different travel times of the pulses arriving at the Y. The Y was "rotated 90°" in the
  equaliser build, and an equaliser loop was added to the short leg. **Derived:** with ΔL 540 mm (21.25 in) against
  19 mm (0.75 in) and c 550-590 m/s, an ideal symmetric junction drops orders 1.5/4.5/7.5 by 29/28-29/25-28 dB at
  2,000-4,000 rpm and raises order 3 by 0.4-1.8 dB. The tool's 18-28 dB is inside that; the measured 8-22.5 dB is far
  from it. A directional junction with one leg in line and one at β (45°), at the V6's M 0.06-0.13 (4,000 rpm: 79 m/s),
  leaves a floor ΔT ≈ M(1 − cos(3β/4)) ≈ 0.009-0.019. That caps the drop at 24-45 dB (20-52 dB for β 30-60°), which does
  not reach the measured 8-22.5 dB. **The Y gap belongs to cylinder variation and leg-to-leg transfer differences (catalysts, loop
  bends), not the junction law.**

## 5. Other junction-related sources of half orders (Q5)

**Formula (derived).** Banks with identical trains, the second delayed by τ = ΔL / c_eff (c_eff = c + u downstream,
≈ 550-600 m/s hot), meeting at a point merge. At order k (frequency f = k · rpm/60):
- half order (antiphase banks): |p| = |p_bank| · |1 − e^(−iωτ)| = **2 |p_bank| |sin(π f τ)|**;
- whole order (in phase): **2 |p_bank| |cos(π f τ)|**;
- each tip after a four-way point X (p_J = (p_A + p_B)/2): half order = |p_bank| |sin(π f τ)|.
Example: Selamet's V6, ΔL 540 mm, 2,000 rpm, order 1.5 (50 Hz): 2 sin(π · 50 · 0.98 ms) = 0.31 (−10.3 dB re one bank).

| ΔL ahead of a point X | 800 rpm, orders 0.5 / 1.5 / 2.5 / 3.5 | 2,000 rpm | 3,000 rpm | 5,000 rpm |
|---|---|---|---|---|
| 1 in (25 mm) | −60 / −51 / −46 / −43 | −52 / −43 / −38 / −35 | −49 / −39 / −35 / −32 | −44 / −35 / −30 / −28 |
| 4 in (102 mm) | −48 / −39 / −34 / −31 | −40 / −31 / −26 / −23 | −37 / −27 / −23 / −20 | −32 / −23 / −18 / −16 |
| 12 in (305 mm) | −39 / −29 / −25 / −22 | −31 / −21 / −17 / −14 | −27 / −18 / −13 / −11 | −23 / −13 / −9 / −6 |

(dB at each tip re one bank's own half order; c_eff 550 m/s.) **Production and custom left/right differences: no
published number found** except Selamet's 21.25 in (540 mm) on a GM V6 Y. A Ram TRX equal-length mid-pipe maker page
calls the stock pipes "drastically unequal" with no figure (maker's claim). Use the measured lengths of the job.

## 6. Implementation in the tool's finite-volume solver (Q4)

### 6.1 Principles
1. Keep junctions as **boundaries that write pipe-end fluxes** (as junctionN), not as cell sources (round six: a
   one-cell source passed half the wave).
2. **No-flow limit = today's node.** Every loss term must be proportional to a velocity (u|u| or u_i u_j), so small waves
   at no flow scatter as 2F_i/ΣF. That is the regression test that protects mufflers and collectors.
3. **Datum switching.** Bassett's datum (largest inflow) flips every half cycle on an X or Y. That makes the boundary
   non-smooth and causes chatter. Use mass-weighted inflows (below; a derived proposal, close in spirit to Ortenzi's
   summed-inflow datum), or blend over a ±5 % band of inflow ratio.
4. **Entropy and energy.** Outflow total enthalpy = mass-weighted inflow mix (as today). Check per step that the total
   entropy flux out ≥ in (Reigstad: equal pressure can break this at merges; a loss law with negative K, the ejector
   effect, must too). If violated, scale the loss term back toward zero for that step and count it.
5. **Sonic ends.** Limit |u_j| ≤ c_j (OpenWAM's ReduceSubsonicFlow; Ortenzi: Y outlets do reach sonic).
6. **Robust solve.** Newton on the one datum pressure with the inner per-end relation solved by a few fixed-point steps
   (it is mildly implicit in u_j). Fall back to bisection on mass, then to constant pressure (as junctionN), and count
   fallbacks.
7. **Quasi-steady losses on waves are an assumption** (Baig: "cannot be proven"). Renberg: steady 1-D coefficients
   over-state shallow-junction losses. Start from the Bassett law (no fitted data) and use Idelchik/Crane tables only as
   a factor-2 check.

### 6.2 Pseudo-code: momentum-carrying N-way node (replaces junctionN's residual)
```
input: ends k = 1..n, each {pipe end P, side s_k, unit vector e_k pointing from the junction along the pipe}
precompute cosT[i][k] = cos(0.75 * (pi - acos(dot(e_i, e_k))))      // 1 for straight through
state of end k at node pressure p: (r_k, u_k, c_k) from its incoming Riemann invariant, isentropic (as junctionN.inflow)
in_k(p) = mass flow into the junction from end k

solve for p0 (the common inflow pressure):
  repeat Newton on G(p0) = sum_k mdot_k = 0:
     classify ends: inflow if in_k(p0) > 0 at p_k = p0
     W = sum over inflows of mdot_i ; w_i = mdot_i / W               // mass weights (no datum switching)
     for each outflow end j:                                          // fixed point, 2-4 passes
        p_j = p0 - rho_j*u_j^2 + rho_j*u_j * sum_i w_i*u_i*cosT[i][j]
        clamp p_j > 0; recompute (r_j, u_j) at p_j; limit |u_j| <= c_j
     G = sum_k mdot_k(p_k)
  if no convergence: bisection on p0; else constant-pressure fallback (count it)
energy: h0 of outflows = mass-weighted h0 of inflows (as today); fresh fraction likewise
fluxes: f1 = mdot, f2 = mdot*u + p_k*A_k (each end its own p_k), f3 = mdot*h0, f4 = mdot*x
check: entropy flux out >= in (tolerance 1e-9 relative); else halve the loss terms and redo once
```
With all u = 0 every p_j = p0: the constant-pressure node.

### 6.3 Pseudo-code: window-coupled X (through lines + aperture)
```
cut bank line A at the crossing into A_in | A_out; same for B
through joint A: two-pipe junction(A_in, A_out) with an extra mass sink -rho*Q (Q = window volume flow A -> B)
through joint B: junction(B_in, B_out) with source +rho*Q
window state Q, inertance M_w = rho*l_w/A_w, resistance R_w = rho*(r*c)/A_w + 0.5*rho*|Q|/(Cd*A_w)^2
per step, implicit (trapezoidal) in Q together with the two joint pressures pA, pB:
   M_w*(Q_new - Q_old)/dt = (pA - pB) - R_w*Q_new
   joint A: mass in from A_in = mass out to A_out + rho*Q_new (characteristics give each end on its invariant)
   joint B: likewise with -Q_new
   3 unknowns (pA, pB, Q_new): 3x3 Newton, start from the last step
gas moved by Q: track as the side-volume neck does (parcels), enthalpy carried with the flow direction
limit l_w -> 0, A_w large: pA = pB, the four-way constant-pressure node (regression test)
```
The tool's existing neck slug equation for side volumes, (M/CdA) dQ/dt = CdA (p − p_c) − loss, is the same equation
with the can replaced by the other pipe.

### 6.4 Verification cases (verification_cases.json)
1. No-flow linear scattering equals 2F_i/ΣF (T, X, 4-1), within 1 %.
2. Reciprocity at no flow: T_ij/T_ji = F_i/F_j. Lossless energy: R_ii² + Σ_(j≠i) (F_j/F_i) T_ij² = 1.
3. Steady split/merge loss: the formula's own values exactly (for example a symmetric 30° wye with equal areas and equal
   flows: K = 1.076 on the datum head, 0.269 on the common head). Then against Idelchik's 0.28 (30°), 0.56 (45°) and 0.1
   (15°) within a factor 2. The formula is flatter with angle than Idelchik.
4. Single pulse at no flow into a T: transmission 0.63-0.67 to each branch (Torregrosa).
5. Momentum X: linearised T_d at M 0.2 and δ 40° = −27 dB ± 2 dB, from a small-amplitude run with mean flow.
6. Window X: T_d formula at the listed frequencies ± 1 dB; l_w → 0 equals the point node.
7. H formulas ± 1 dB; a full pass of T_d at c/(2L_e) ± 3 %.
8. Selamet Y with identical cylinders and any symmetric junction: equalised half orders ≥ 25 dB under the baseline (the
   ideal is 29 dB). The measured 8-22.5 dB is *not* the target until cylinder variation is on.
9. Conservation: mass and energy through each node to 1e-9 relative per step; entropy non-decreasing.

## 7. Sources (opened unless marked)

1. A. J. Torregrosa, A. Broatch, L. M. García-Cuevas, M. Hernández, "A Study of the Transient Response of Duct
   Junctions: Measurements and Gas-Dynamic Modeling with a Staggered Mesh Finite Volume Approach", Applied Sciences 7
   (2017) 480. https://riunet.upv.es/bitstream/10251/148864/1/ (author copy)
2. M. F. A. Baig, "1-D fluid dynamic modelling and analysis of pipe junctions in IC engines", MSc thesis, Politecnico di
   Milano, 2022, part 1. https://www.politesi.polimi.it/retrieve/cff9e570-579c-426f-a232-ff25824797db/2022_07_Baig_MirzaFaizanAli_01.pdf
3. R. Pearson, M. Bassett, P. Virr, S. Lever, A. Early, "Exhaust system gas-dynamics in internal combustion engines",
   ASME ICES2006-1444 (draft). https://core.ac.uk/download/357383576.pdf
4. R. J. Pearson, M. D. Bassett, P. Batten, D. E. Winterbone, "Two-dimensional simulation of wave propagation in a
   three-pipe junction", ASME J. Eng. Gas Turbines Power 122 (2000). https://core.ac.uk/download/357527355.pdf
5. R. Fleck, P. Long, D. Thornhill, G. Blair, "Validation of a non-isentropic, pressure loss, branched pipe junction
   model", SAE 982055 (1998), abstract. https://saemobilus.sae.org/papers/validation-a-non-isentropic-pressure-loss-branched-pipe-junction-model-982055
6. F. Payri, J. Galindo, V. Bermúdez, P. Gutierrez, H. Mathieu, "Experimental analysis of the influence of exhaust
   manifold junction geometry on its fluid-dynamic behavior", SAE 2000-01-0914, abstract. https://saemobilus.sae.org/content/2000-01-0914
7. C. Nikita, Y. Hardalupas, A. Taylor, "Study of pressure losses of unsteady compressible flows in three-way
   junctions", SAE 2015-24-2399, abstract. https://saemobilus.sae.org/content/2015-24-2399
8. U. R. Renberg, F. Westin, H.-E. Ångström, L. Fuchs, "Study of junctions in 1-D & 3-D simulation for steady and
   unsteady flow", SAE 2010-01-1050, abstract. https://saemobilus.sae.org/content/2010-01-1050
9. F. Ortenzi, E. Vesco, "An improved multi-pipe junction model for engine thermodynamic and gas dynamic simulations",
   SAE 2013-24-0069, abstract. https://saemobilus.sae.org/papers/improved-multi-pipe-junction-model-engine-thermodynamic-gas-dynamic-simulations-2013-24-0069
10. G. A. Reigstad, T. Flåtten, N. E. Haugen, T. Ytrehus, "Coupling constants and the generalized Riemann problem for
    isothermal junction flow", NTNU preprint 2013. https://www.math.ntnu.no/conservation/2013/007.pdf
11. A. Selamet, V. Kothamasu, Y. Jones, T. C. Lim, "Effect of unequal Y-pipes on sound propagation in the exhaust
    system of V-engines", J. Sound Vib. 275 (2004) 151-175 (re-read for modelling). https://mae.osu.edu/sites/default/files/2021-12/J60.pdf
12. "New experimental correlations to characterize compressible flow losses at 90-degree T-junctions", Exp. Therm.
    Fluid Sci. 33(2), OSTI record (abstract only). https://www.osti.gov/scitech/biblio/21137941
13. H. Ayesh, S. Carney, M. Ma (Ford Global Technologies), "Exhaust system having tunable exhaust sound", US 10837333 B2.
    https://patents.google.com/patent/US10837333
14. OpenWAM source (GPL v3), local copy already in the repository's ext/ folder: Source/Boundaries/TCCRamificacion.cpp,
    Source/ODModels/TUnionDireccional.cpp (read only, not run).
15. O. Igra, L. Wang, J. Falcovitz, W. Heilig, "Shock wave propagation in a branched duct", Shock Waves 8 (1998)
    375-381, abstract only. https://cris.bgu.ac.il/en/publications/shock-wave-propagation-in-a-branched-duct/
16. Ram TRX equal-length mid-pipe product page (maker's claim). https://www.americantrucks.com/ram1500-equal-length-mid-pipe-kit-drdtrx21.html
Also opened, nothing usable: Honda R&D Tech. Review 17-2 (4-1 manifold noise), Pollard 1978 thesis (CORE 77014368),
a Concordia thesis (CORE 211515196), a UCT shock-in-tee thesis (90° only, no transmission ratios), a CE/SE T-junction
paper (CORE 61028451).

## 8. Could not find or verify

- Any measured transmission (fraction of an incident pulse) per branch for 30°, 45° or 90° junctions with numbers.
  Fleck 1998, Bingham-Blair 1985, Payri 2000, Bassett 2003 and Igra 1998 full texts were not reached; the HAL copy of
  Igra's 90° experiment was blocked by a bot check (not retrieved).
- The Winterbone-Bassett-Pearson SAE 2003-01-0370 original (used as restated by Baig).
- Corberán's junction paper itself (only its energy/entropy rule, via Baig); Pérez-García / Paz "directional" junction
  equations; Blair's non-isentropic junction equations.
- GT-POWER FlowSplit (expansion diameter, characteristic length, port angles) and Ricardo WAVE Y-junction equations:
  no public documentation found.
- Any measured or 3-D bank-to-bank transmission of an X (stamped, merged, scavenger/"double-D") or an H versus
  frequency; Dickey, Dimitriadis or Hynninen papers on this topic (none found); Kang & Yang's X levels (figure only).
- Measured half-order levels behind an X on a cross-plane V8 at full throttle (the only owner data are an idle clip
  without half orders and rev frames whose reading is ambiguous).
- Typical production or custom left/right leg-length differences on V8 duals (only the V6 Y's 21.25 in).
- Abou-Haidar & Dixon compressible correction values.
- The window model's l_w and the momentum law's applicability to waves (both ASSUMED/derived; change 6 measures them).
- The DAGA 1999 "idealized exhaust system by coupled FEM" paper (redirect loop; not retrieved). Dimensions of maker X
  pipes (maker pages refused or redirected).
