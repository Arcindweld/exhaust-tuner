# Parts in the gas path: converters, filters, turbos, junctions, valves, flex sections, heat (research, 2026-11-23)

Reading and writing only: no solver, sound or CFD runs. One small script (seconds) replicated the tool's own converter
formulas against published measurements (Appendix A). Companion data: `validation/gaspath/` (README there).
Every claim carries a tag: **verified** (read in the source named), **maker's claim**, **derived** (arithmetic shown or
in Appendix A), **unverified**. Statements about the tool come from grepping `web/index.html` on branch windows-app
(commit bba9330); line numbers are approximate. Nothing here is legal advice.

The web-search budget for this session ran out part-way through section 4. Items after that point rest on pages already
found or already cited in the repo; what that left unanswered is listed at the end.

---

## Summary for the fabricator (one page)

The tool's converter maths is good, and a published test supports it. Its sound path still leaves the converter out.
Its turbo back-pressure default is higher than every measured car in this note. Its X-pipe is an idealisation that
real cars do not follow. Ranked by what it buys you against the work:

| # | Change | Kind | Why it matters | Effort |
|---|---|---|---|---|
| 1 | **Turbo back-pressure default: 2.0 × boost → 1.5 × boost (gauge), and show the measured spread 1.3–1.8.** Eight measured street-turbo points (a WRX on 8 turbos at 6,000 rpm; an LS single turbo) all fall between 1.3 and 1.8 × boost in gauge terms. A diesel with a big fixed turbine ran *below* boost (0.74 ×). | rule change + new data | Wastegate size, turbine work, power estimate and the turbo's sound all start from this number. 2.0 is above all the data. | S |
| 2 | **Correct the "a turbo mutes about 15 dB(A)" target.** The Honda paper says the 15 dB(A) is the turbo's cut in **intake** noise, not exhaust. `validation/target-sounds/targets_draft.json` → `turbo_muted_note` uses it for the exhaust. | rule change | Stops a promise the evidence does not make. No exhaust before/after-turbine figure was found. | S |
| 3 | **Keep the converter pressure-drop formula, and lock it in with a test.** The tool's laminar-channel + face-loss model lands within −6 % to +14 % of measured losses on five bare 400 cpsi bricks, 17–100 mm (0.67–3.94 in) long, at 2.5–20 m/s (8–66 ft/s) face speed (Quadri 2008). | new check (regression test) | You can trust the Cats tab's back pressure for a bare brick. Washcoat, hot gas and real cones are still not tested. | S |
| 4 | **Use maker open-area figures, not the square-cell formula alone.** The formula reads 2–3 % high on open frontal area (it ignores corner fillets and the skin). That is about 4–6 % low on brick back pressure. | new data | Small, but free. | S |
| 5 | **Put the converter into the sound.** The wave model says outright that it has no converter (≈ line 13551). The tool already has a two-port for the brick and its cones (`catTL`); feed it into the linear part of the sound path (or put the shell's area change in the wave pipe). | new feature | A converter body is an expansion chamber. With 2–3× area it gives reactive attenuation in bands, and the pipe after it rings differently. | M |
| 6 | **Check the converter's sound loss against a measurement before you trust it.** For a 76 mm (3.0 in), 400 cpsi sample in a 42 mm (1.65 in) duct, the tool's narrow-tube model gives 1.2–1.6 dB at 1.0–1.2 kHz with no flow. The measurement on such a sample reached about 7–8 dB there on ceramic, and flow raised it. Likely missing: porous ceramic walls, and flow separation at the channel inlets. | needs data (the paper's figure) | It decides whether a cat-back with converters sounds "dark" in the model. | M |
| 7 | **The X-pipe: stop treating it as a perfect mixer.** In the model, a point junction makes both outlets carry the same pressure, so the half orders cancel exactly. A real X is about 0.25 m (10 in) long, so it is no longer "small" above about 200 Hz (kl > 0.6). Gas also keeps its momentum through a shallow X. Model it as a short four-port with its real crossing length, or give it a mixing fraction, and **measure it**: one mic at each tip, recorded at the same time. | new feature + needs an owner measurement | The owner's recording kept half orders that the model deletes. | M–L |
| 8 | **Add an exhaust valve (active or cutout) element.** A published OEM valve system: 18 L silencer, 134 L/s closed against 444 L/s open at 600 mmH₂O (effective area 2.1 in² / 1,353 mm² against 6.95 in² / 4,484 mm², derived); main order about 25 dB(A) apart; 48 against 34 dB attenuation at 100 Hz. | new feature + new data | Valves are the most common modern street-exhaust part, and today the tool only lists them (`tab:null`). | M |
| 9 | **Wastegate: keep the "two nozzles in parallel" turbine.** A 2025 measured study found a parallel-flow wastegate model within about 2 % (3.4–8 % if the two flows are simply added). Opening the gate fully raised the turbine's flow parameter by 65 %. | confirms current model | No change. Cd values are only in the paper's figures, so a Cd is still not given. | – |
| 10 | **Converter legal text: add the federal citations.** EPA's 2020 tampering policy names straight pipes in place of catalysts as prohibited. It points to the 1986 aftermarket-converter policy (51 Fed. Reg. 28,114 and 28,132). Penalties are up to $4,819 per act for an individual and $48,192 for shops and dealers. | new data | The Cats tab already warns. This makes the warning sourced. | S |
| 11 | **Gas temperature at the turbine and tip: measure it.** Every resonance moves with √T. No measured wrap or coating effect on *gas* temperature was found beyond vendor anecdotes. | needs an owner measurement | See docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md Part 2, item 1. | S (owner) |

Not ranked (no usable evidence found): particulate-filter numbers, measured turbine TL values, butterfly loss at part
angles, flex-pipe pressure loss and life data, and any measured X against H against none on the same car.

---

## 1. Catalytic converters

### 1.1 Substrate geometry

**Findings.**
- Corning publishes these ceramic substrate figures (**verified**; web = wall thickness, given without a unit on the pages,
  mil by convention). Open frontal area (OFA), geometric surface area (GSA), hydraulic diameter (Dh):
  300/5: OFA 0.819, GSA 24.7 cm²/cm³, Dh 1.33 mm (0.052 in); 400/3: 0.865, 29.3; 400/4: 0.828, 28.7, Dh 1.16 mm
  (0.046 in); 600/2: 0.881, 36.2; 600/3: 0.836, 35.3, Dh 0.95 mm (0.037 in); 600/4: 0.800, 34.5; 750/2: 0.868, 40.2;
  900/2: 0.856, 43.7. Heat capacity at 200 °C: 131–193 J/(K·L); bulk density 220–324 g/L (Corning Celcor product
  page; Corning Celcor LFA PI sheet).
- **Square-cell formulas** (derived): pitch p = 25.4 mm/√cpsi; channel w = p − t; OFA = (w/p)²; GSA = 4w/p²; Dh = w.
  Against Corning these read **OFA +1.7 to +3.2 % high**, GSA +0.9 to +1.6 % high, Dh within 1 %
  (`validation/gaspath/substrate_geometry.csv`). The gap is the corner fillets and the outer skin.
- DieselNet: 400 cpsi was the most common gasoline density; gasoline parts above 1,000 cpsi now exist; washcoat
  20–40 µm (0.0008–0.0016 in) thick and it collects in cell corners (**verified**, free preview only).
- Metal substrates: Emitec gives foil 25–110 µm (1–4.3 mil) and 50–1,600 cpsi for its standard design (**maker's
  claim**). No maker OFA or GSA for metal was found. The square-cell numbers in the CSV for 100/200/300 cpsi with 2 mil
  foil (OFA 0.96/0.94/0.93) are an **approximation**: a corrugated foil wound on a flat foil is not square, and those
  figures are probably high.

**The tool today (checked).** `CAT_TYPES` (≈ line 8962): 600/4, 400/6, 900/2.5, metal 300/2, 200/2, 100/2. `catGeom`
uses exactly the square-cell formulas. Note that the "Factory 400" preset is 6 mil, while Corning's current 400 is 3 or 4
mil (an older 400/6.5 appears in Ibrahim et al. 2017, so 6 is a fair "old factory" value).

**Proposed change.** Scale the formula OFA by 0.975 for ceramic (the mean of the eight Corning ratios, derived). Or,
simpler, add the Corning rows as presets with their published OFA and Dh. Leave metal as it is, but tag it
"approximate".

### 1.2 Pressure drop

**Findings.**
- Quadri (Coventry PhD 2008, **verified**) measured bare NGK/Johnson Matthey 400 cpsi bricks (Dh 1.12 mm, porosity 0.77)
  on an isothermal rig. The zero-angle losses fit dp = aU² + bU (Pa, U = upstream velocity, m/s): 17 mm: 0.889, 10.914;
  27 mm: 1.1181, 16.706; 40 mm: 1.3158, 20.985; 69 mm: 1.7513, 33.475; 100 mm: 2.1573, 44.822 (R² ≥ 0.9998).
  The thesis uses Shah's developing-flow constants (square C = 0.00029, K(∞) = 1.43; round 0.000212, 1.25) and
  fRe = 14.227 (square), 16 (round).
- Oblique entry (flow arriving at an angle to the brick face, as behind a short cone) adds a loss after Küchemann and
  Weber. Quadri's correlation has constants A 0.447, B 1.233, C 0.0756, D 0.1287 in sin α, Re and L/Dh. The equation's
  layout could not be read cleanly. At 70–75° it is larger than the brick's own loss (**verified**; formula
  **unverified** in form).
- Flow separates in diffusers with an included angle above about 11°, and maldistribution grows with Reynolds number
  and cone angle and falls as the brick gets longer (Quadri, citing Clarkson 1995; **verified**, qualitative).
- **Measured on-car back pressure, stock against high-flow converters:** nothing traceable found. Grassroots Motorsports
  (1992 Miata, chassis dyno, SAE-corrected) found every aftermarket cat and a test pipe within **1–2 whp** of the stock
  cat, with no pressure taps (**verified**). A Viper owner's dyno thread claims 12–14 rwhp for high-flow over stock cats,
  with no pressure data (forum, **unverified**). G-Sport says its pressure taps showed "no significant pressure
  differential" against a 3 in pipe, with no numbers (**maker's claim**). Tuner University gives stock systems as
  8–10 psi, a decent aftermarket exhaust as 4–5 psi and large ones as 1–2 psi peak (55–69, 28–34, 7–14 kPa) with no
  test shown (**unverified**).

**The tool today (checked).** `catDp` (≈ line 8977): Shah–London apparent friction for a square duct, a face loss
0.5(1 − OFA) + (1 − OFA)² on the channel head, Rennels' cone diffuser and contraction on the pipe head, and gas density
at the local pressure. There is a laminar warning above channel Re 2,000, a warning above Mach 0.3 in the feed pipe, and
the Davis dyno table for the power cost.

**Check (derived, Appendix A).** With OFA 0.77 and w 1.12 mm in 20 °C air, the tool's formula against Quadri's fits:
17 mm −2 to +11 %; 27 mm −6 to +2 %; 40 mm +2 to +5 %; 69 mm −4 to +8 %; 100 mm −5 to +14 % (U 2.5–20 m/s, channel
Re 240–1,930). A fully developed (Hagen–Poiseuille only) model would read 30–60 % low on the short bricks, so the
developing-flow and face terms matter. The air temperature was not stated ("isothermal"), so 20 °C is an assumption.

**Proposed change.** Add `validation/gaspath/cat_dp_quadri2008.json` as a regression test: tool within ±15 %. No formula
change. Put the oblique-entry term on the list for when the equation can be read in the original.

### 1.3 Sound

**Findings.**
- Tiikoja's thesis (TalTech 2014; Paper III = Lavrentjev, Rämmal, Tiikoja, SAE 2011-24-0219) measured 76 mm long,
  400 cpsi ceramic and metal cores in a 42 mm duct (**verified**, text). Ceramic TL rose to **about 7–8 dB at
  1,000–1,200 Hz**, above metal's. Mean flow up to 60 m/s (197 ft/s) raised TL across the band, put down to flow
  separation in the capillaries. Heating to 200 °C moved the ceramic peak up with the speed of sound. Reflection was
  small and nearly independent of flow and temperature.
- Elnemr (KTH licentiate 2011, **verified**) modelled a converter as two parallel paths: an absorptive chamber
  (flow resistivity 1,800 N·s/m⁴, about 70 % of the section) and a narrow-tube path of Dh 1.3 mm. The measured TL values
  are in figures that were not read.
- Sánchez-Orgaz, Denia et al. (ICSV24, 2017, **verified**) treat a 75 mm monolith as an equivalent fluid with flow
  resistivity 1,500 rayl/m, porosity 0.88 and geometric factor 1.14, inside an expansion chamber of radius ratio
  0.1275/0.0258 (about 4.9). The 1-D four-pole agreed with measurement except at the "domes" and low frequency.
- Dickey, Selamet et al. (SAE 2004-01-1002, Ohio State with Ford; abstract only, **verified**): the housing, substrate,
  mat and seals were measured separately, including sound paths *around* the substrate and through its outer wall.
  The conclusions are not in the abstract.

**The tool today (checked).** `catTL` (≈ line 9000): Stinson's narrow-tube model with an equivalent round radius
0.530 w, the cones as stepped pipe, and the result shown on the Cats tab only. The wave sound has no converter
(≈ line 13551: "the wave model has no converter"). The validation script treats a cat as plain pipe (≈ line 13109).

**Check (derived, Appendix A).** The tool's model for Tiikoja's sample (no cones, 20 °C, no flow) gives 1.2–1.3 dB at
1.0–1.2 kHz for 400/4, and 1.5–1.6 dB for 400/6.5. That is several dB under the reported 7–8 dB. The model has no wall
porosity (ceramic walls are porous, metal foil is not, which would explain ceramic > metal), and no flow. The measured
figure was not seen, so treat the gap as **probable, not proven**.

**Proposed change.** (a) Put the converter in the sound path, with the shell's area change (reactive, the larger effect
at low frequency) plus the brick's resistance. (b) Before relying on the brick's own dissipation, get the SAE 2011-24-0219
figure and fit either a wall-porosity term or Elnemr's two-path form. (c) Add a flow-dependent inlet loss: Tiikoja shows
TL rising with flow.

### 1.4 Light-off, position, temperature

- G-Sport puts its converters 8–24 in (203–610 mm) from the turbo outlet or collector, closer if possible, and gives its
  coating 1,700 °F (925 °C) (**maker's claim**).
- Corning: heat capacity 131–193 J/(K·L) across its range, low-mass 400/3 and 600/2 lowest (**verified**). That is the
  number that sets light-off time for a given position. No light-off temperature was found in an opened source.
- The tool already says closer means sooner light-off but hotter (≈ line 23372). Proposed: show the brick's heat
  capacity from the table beside the position.

### 1.5 Legality (facts, not advice)

- **Federal** (EPA Tampering Policy, Nov 2020, **verified**): removing or disabling emission controls, catalysts named,
  is prohibited. "Hollow 'straight' pipes" replacing catalysts or filters are a named example (p. 4). Replacement
  converters for light-duty gasoline vehicles beyond warranty fall under the 1986 policy, 51 Fed. Reg. 28,114 and
  28,132 (Aug. 5, 1986). A same-kind replacement beyond warranty has a reasonable basis if tested for at least 50 % of
  useful life and permanently labelled (p. 8). Penalties: up to **$48,192 per act** (manufacturers and dealers),
  **$4,819** (individuals), $4,819 per defeat device, adjusted for inflation (p. 5). Vehicles built and used only for
  competition are outside the policy (p. 2).
- **California** (CARB "About" page, **verified**): Vehicle Code 27156 and the Clean Air Act forbid changes that raise
  emissions; parts proven by their maker and CARB not to raise them are allowed. CARB's own converter page and EO lookup
  were **not retrieved** this session.
- The tool today: the Cats tab's street note (≈ line 20831) already says California needs an approved replacement and
  that removal is federal tampering. Proposed: cite the two documents above.

## 2. Gasoline and diesel particulate filters

Nothing with numbers was opened. The Allam & Åbom narrow porous channel model appears only as a citation in Knutsson
(KTH 2009, **verified** that it is cited). The KTH thesis record (Allam) was blocked. Konstandopoulos's wall-flow
pressure-drop model was not reached (search budget). The tool lists a GPF as "noticeably muted; fewer pops"
(≈ line 21100, Car Throttle), which is not checked.

**Proposed.** Nothing until data exists. If the model is added later, a wall-flow filter is Elnemr's two-path form with
the wall's flow resistivity. That is a placeholder, **unverified**.

## 3. Turbochargers

### 3.1 Turbine-inlet pressure against boost (closes the gauge/absolute question with data)

| Case (measured) | rpm | boost psi | turbine inlet psi | ratio, gauge | ratio, absolute (derived) |
|---|---|---|---|---|---|
| WRX FA24, factory turbo, 14 psi | 6,000 | 14 | 25.1 | 1.79 | 1.39 |
| same car, 7 aftermarket turbos at 14–20 psi | 6,000 | 14–20 | 18.5–31.1 | 1.32–1.56 | 1.16–1.32 |
| 6.0 L LS, single S480, peak (Holdener, prior brief) | peak | 11.7–12.9 | 18.6–19.4 | about 1.5 | about 1.2 |
| L5P Duramax 510 hp, factory VGT | 3,000 | 30.3 | 43 | 1.42 | 1.28 |
| L5P Duramax 510 hp, Precision 7675 fixed | 3,000 | 30.9 | 23 | 0.74 | 0.83 |

Sources: AMS Performance WRX shootout (2026-10-20, MoTeC logged, ΔP = manifold − boost at 6,000 rpm, so the gauge or
absolute question does not affect ΔP; **verified**); Banks Power L5P (reference not stated, ambient given as 14.4 psi;
**verified** values); Holdener (opened in docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md). Ratios **derived** with 14.7 psi
(101.3 kPa) ambient, 14.4 for Banks. 1 psi = 6.895 kPa. The same turbo on the WRX went from ΔP 4.5 to 7.2 psi as boost
went 14 → 20 psi (EQT-770). The factory turbo's ΔP of 11.1 psi at 14 psi was the highest. A larger turbine lowered ΔP
by up to 6.6 psi at the same boost.

**The tool today (checked).** `tsTipK` (≈ line 28681) defaults to **2** × boost in gauge (p3 = P_atm + k·boost). The
wastegate is sized across 0.8–2.5 (`TS_WG_KS`, ≈ line 28727).

**Proposed change.** Default k = **1.5** (gauge) for gasoline street turbos, with the measured 1.3–1.8 shown beside it
and "gauge" written on it. Keep the 0.8–2.5 sizing range, which brackets all the data. **Validation:** the eight AMS
rows at 6,000 rpm, if the tool's wave model can be set up for an FA24.

### 3.2 Wastegate

- Cordalonga, Marelli, Usai (Machines 13(1) 54, 2025, **verified** text): the gate is an orifice, m = C_D A_ref ρ_is u_is,
  with flow parameter Φ = m√T₃/p₃. Opening the gate 100 % raised the turbine's flow parameter by 65 % over shut. The mass
  flow is sensitive at small openings and barely changes at large ones. A parallel-flow model came within about 2 % on
  average; simply adding the two separately measured flows was 3.4–8 % off, most at full opening. The C_D curve is in
  Fig. 3, not read.
- The tool's wave turbine (≈ line 10431) already has the gate as a second nozzle in parallel with the turbine, with the
  gate flow joining the downpipe or dumping to air. This study supports that model. The page states that no published
  wastegate C_D was found (≈ line 28661); still true for a number in text.

### 3.3 Turbine as an acoustic element

- Tiikoja, Rämmal, Åbom, Bodén (SAE 2011-01-1525; thesis, TalTech 2014, **verified** text): the turbine and compressor
  are acoustic two-ports. Plotted against Helmholtz number, the TL falls into three regimes: below He ≈ 0.2 nearly
  constant, set by losses, and rising with mass flow; 0.2–0.35 rising, set by the free internal volume acting as a small
  expansion chamber; above 0.35 peaks from bypass-gate resonances and blade-passage effects. A VTG turbine was tested
  closed, half and fully open; a smaller opening gave higher TL at the same mass flow (Elnemr 2011, **verified**).
  Downstream TL of a fixed turbine barely depends on mass flow or pressure ratio; upstream TL rises with both (Elnemr).
  The plotted axes run to about 40–45 dB; **no individual values could be read**. Which length the He number uses was
  not legible.
- Ruppert, Günther, Pischinger (RWTH, Stuttgart Symposium 2019, abstract, **verified**): four turbochargers including
  wastegate and VTG types; TL rises with mass flow and pressure ratio; at low frequency it is dominated by impedance
  steps.
- **Correction to a prior brief.** Honda's "about 15 dB(A) in the combustion-noise range" (Eich, Cox, Yanagase, Honda
  R&D Technical Review 29-1, 2017, **verified**) is the turbocharger's cut in **intake** noise during acceleration. It
  varies with load (turbine opening). Honda fed intake sound into the cabin through a diaphragm and 450 Hz quarter-wave
  pipes to make up for it. It is not an exhaust figure.

**The tool today (checked).** The wave model's turbine is a quasi-steady equivalent nozzle (≈ line 10440). The Intake
tab reports "Tail sound after the turbine" against the same pipes without a turbine (≈ line 24461), so the muting is
the nozzle's own effect. No measured exhaust-side turbine TL is used.

**Proposed change.** Keep the nozzle (it carries the low-He, loss-dominated regime, which is where the firing orders of a
car engine sit). Add no turbine TL curve until values are read from SAE 2011-01-1525 or 2011-24-0221. Drop the 15 dB(A)
exhaust expectation (Summary #2).

### 3.4 Not reached

Measured turbine maps, A/R sweeps, manifold-volume pulse effects beyond the prior brief, screamer against recirculated
gate sound, blow-off acoustics, and measured downpipe tests beyond Holdener's three sizes: nothing new opened (search
budget). Corrected flow, for reference (**derived**, standard definition): ṁ√T₀₃/p₀₃, as the Cordalonga flow parameter
above.

## 4. Junctions: X, H, Y

**Findings.**
- **Constant-pressure node, linear (derived, Appendix A).** For a pressure wave p⁺ arriving from pipe i into a compact
  node, the node pressure is p_J = 2A_i p⁺ / ΣA. Every other pipe gets p_J, and pipe i gets back p_J − p⁺. So
  **T = 2A_i/ΣA, R = T − 1**. X with four equal pipes: T = 0.5 into each of the other three (including back up the other
  bank), R = −0.5. H node with a 0.8 D balance tube: from a main pipe T = 0.76, R = −0.24; from the balance tube 0.49
  into each main. A Y into one pipe of the summed area: T = 0.5, R = −0.5.
- **Why an ideal X removes the half orders.** At a compact node, both outlets carry the single node pressure. Content
  that is equal and opposite in the two banks (the uneven-bank part, which carries the half orders on a cross-plane V8)
  sums to zero there. That content is reflected back up the banks and never reaches the tips. This is exact only while
  the junction is small next to the wavelength.
- **Compactness (derived).** A 0.25 m (9.8 in) crossing region at c = 450–550 m/s (1,480–1,800 ft/s) has kl = 0.14–0.17
  at 50 Hz, 0.29–0.35 at 100 Hz, 0.57–0.70 at 200 Hz, 1.1–1.4 at 400 Hz. So the point node is fair for V8 half orders
  below about 100 Hz (order 1.5 at 4,000 rpm = 100 Hz). It is doubtful above about 200 Hz, where half orders between the
  firing harmonics live at speed (orders 4.5–7.5 at 3,000 rpm = 225–375 Hz).
- **Momentum.** In a shallow X the gas from each bank keeps its direction. A constant-pressure node throws that
  momentum away. A pressure-loss junction keeps it, so pulses pass more strongly straight through than across. Pearson,
  Bassett, Batten, Winterbone (ASME J. Eng. Gas Turbines Power 122, 2000, **verified**) measured, in a 180° three-pipe
  junction, a transmitted wave in one leg "substantially smaller" than in the other. So transmission is directional, but
  the paper gives no ratios. Their 2-D model got the mean transmitted levels right even on a coarse mesh. The 2-D model
  cost about 13 × a 1-D engine run.
- **Tee losses.** Christian (OSU MS 2003, **verified**): 90° dividing tees in air. Branch loss → 1 as branch flow → 0.
  Turbulent loss coefficients do not depend on Re (6.2 × 10⁴ to 3.75 × 10⁵). An interface radius of 0.1–0.2 D and a
  tapered branch cut the losses significantly. No acute-angle (X or Y) data.
- **Measured X against H against none, same car:** none found. Bingham & Blair and Bassett's loss-coefficient tables were
  not reached.

**The tool today (checked).** `junctionN` (≈ line 10313) is one static pressure, flows summing to zero, inflows mixed, no
loss term. It is used for collectors, the X (one four-way node), the H (two three-way nodes and a balance tube) and the
Y (≈ lines 10573–10590). docs/SOUND_VIDEO_CHECK_2026-11-23.md records that the X therefore removes all half orders at the
tips, while the recorded car kept them.

**Proposed change** (in order of cost).
1. **Owner measurement first:** two mics, one at each tip, recorded at the same time, steady 3,000 and 4,500 rpm, X car.
   The half orders in (left − right)/2 against (left + right)/2 measure the X's mixing directly. Mic placement as in the
   prior brief.
2. **Finite X:** model the X as two pipes that share a short length of wall with a slot (the real geometry), or as two
   nodes joined by a short pipe of the crossing length. That restores the frequency-dependent mixing above about 200 Hz
   with no fitted number.
3. **Directional loss:** a momentum-keeping junction (pressure-loss boundary per leg, as the OpenWAM writer already has,
   ≈ line 4702), once acute-angle loss data are found.

**Validation target.** The owner's X car: half orders at the tips within the measured range (docs/SOUND_VIDEO_CHECK).
Confidence: medium on the cause (derived), low on the size of the effect until measured.

## 5. Valves and cutouts

- **Honda NSX active valve** (Eich et al. 2017, **verified**). Post-converter, dual-mode valve on an 18 L silencer: pass-
  through closed, side-branch open. Flow at 600 mmH₂O (5.88 kPa, 23.6 inH₂O): 134 L/s closed against 444 L/s open
  (284 against 941 cfm, derived). Attenuation at 100 Hz: 48 dB closed against 34 dB open. The main order is about
  25 dB(A) apart between states. Control: quiet mode closed; sport mode on a map of pedal, rpm and gear with hysteresis
  so it does not hunt; sport+ and track open; at start-up it opens for the flare, then closes.
  **Effective area (derived, air at 1.20 kg/m³):** closed C_dA ≈ 1,353 mm² (2.10 in², a 41.5 mm / 1.63 in orifice);
  open ≈ 4,484 mm² (6.95 in², 75.6 mm / 2.98 in).
- **Butterfly fully open** (Crane TP-410 as coded in `fluids`, **verified**): K = N·f_T with N = 45 for a centric
  butterfly, 74 for a double-offset and 218 for a triple-offset, 2–8 in (51–203 mm) valves. At f_T ≈ 0.019 (2–3 in pipe,
  Crane) a centric valve is K ≈ 0.85 (**derived**, f_T value **unverified** here). **No part-open loss data were opened.**
  As a placeholder only, a thin disc at angle θ from shut has a projected open area of A(1 − cos θ) (geometry,
  **derived**). Real loss at part angles is much higher than that area suggests, so do not ship it without data.
- **Cutouts:** the tool lists an electric cutout (QTP) with no model (≈ line 21115). No measured cutout flow or sound
  found.
- **Leakage:** no measured leakage of a closed exhaust butterfly found.

**Proposed change.** A "valve" element in the Sound tab's sections: a branch, or an in-line restriction, with C_dA open
and C_dA shut. Default to the NSX pair for an 18 L silencer system, labelled as one OEM's figures. Show both states'
sound and back pressure. Placement: as in the NSX, after the converter, switching the silencer between pass-through and
side-branch.

## 6. Flex sections and joints

- The tool has an unlined against lined flex choice and a whistle check: Strouhal 0.25–0.38 on groove width
  (≈ line 9248, Energies 2018, 11, 1954; that paper was not re-opened, MDPI not reachable this session). The parts list
  carries Vibrant flex couplings with interlock liners (≈ line 7940).
- **Pressure loss of interlock, braid or bellows, acoustic leakage or "tick", life against movement and temperature:**
  no maker data opened (search budget). The Vibrant listings in the tool give liner type and length only.
- Proposed: nothing new. Keep the whistle warning. Put flex pressure loss on the list for a maker data sheet.

## 7. Heat management and gas temperature

- No measured effect of wrap, ceramic coating or double wall on **gas** temperature at the tip or turbine was opened.
  The repo's docs/research/header_skin_temperature.md already holds the skin-temperature and conductivity data (Thermo-Tec
  0.047 W/m·K, HSP Lava 0.035 W/m·K, a Sartor Bros diesel flange 238 → 166 °C, vendor). It found the same gap.
- **Why it matters (derived).** Sound speed c = √(γRT). A 50 K change at 700 K (427 °C, 800 °F) moves every pipe
  resonance by √(750/700) − 1 = 3.5 %, about 0.6 semitone. Olmeda et al. (cited in the tool, ≈ line 30198) found up to
  45 % of exhaust energy going into the turbine case at low load, so turbine-inlet temperature at part load is very
  uncertain.
- Proposed: the owner's two-point EGT measurement (prior brief, Part 2). Wrap or coating: no gas-temperature claim in the
  tool until measured.

## 8. Ranked recommendations with formulas, validation and confidence

| # | Implement | Formula / constant | Validate against | Confidence |
|---|---|---|---|---|
| 1 | Turbine-inlet default | p3 = P_atm + 1.5 × boost (gauge); show 1.3–1.8 | `turbine_inlet_pressure.csv` (8 gasoline rows) | high that 2.0 is high; medium on 1.5 for other engines |
| 2 | Remove exhaust "−15 dB(A) turbo" target | — (Honda figure is intake) | Honda TR 29-1 text | high |
| 3 | Cat dp regression test | existing `catDp`; tolerance ±15 % | `cat_dp_quadri2008.json` (25 rows, −6 to +14 %) | high (bare brick, cold); unknown hot and washcoated |
| 4 | Ceramic OFA | OFA = 0.975 (w/p)², or maker table | `substrate_geometry.csv` | high |
| 5 | Cat in the sound | `catTL` two-port, or shell area steps in the wave pipe | owner recording, cat in against test pipe | medium |
| 6 | Cat brick TL | add wall porosity / two-path (Elnemr: resistivity 1,800 N·s/m⁴, 70 % section; Dh 1.3 mm) | SAE 2011-24-0219 figure: 7–8 dB at 1–1.2 kHz, 76 mm 400 cpsi ceramic | low until the figure is read |
| 7 | X-pipe mixing | node T = 2A_i/ΣA (today); finite X of crossing length l, valid while 2πfl/c ≪ 1 | two-tip owner recording | medium (cause), low (size) |
| 8 | Valve element | C_dA shut 1,353 mm² (2.10 in²), open 4,484 mm² (6.95 in²); Δ main order ≈ 25 dB(A) | Honda TR 29-1 | medium (one OEM system) |
| 9 | Wastegate model | keep parallel nozzles | Cordalonga 2025: about 2 % | high |
| 10 | Legal citations | EPA 2020 policy; 51 FR 28,114 / 28,132 | — | high |

---

## Appendix A. Derived numbers

Script: square-cell geometry; the tool's `catDp` (no cones) and `catTL` (Stinson narrow tube, r = 0.530 w), re-coded in
Python with the tool's constants (γ 1.4, Pr 0.70, Sutherland viscosity, air R 287.05); junction coefficients. Output rows
are in `validation/gaspath/*.json`. Air in the checks: 20 °C, ρ 1.204 kg/m³, μ 1.81 × 10⁻⁵ Pa·s, c 343 m/s.
Turbine ratios: (boost + ΔP)/boost, and (boost + ΔP + 14.7)/(boost + 14.7). NSX areas: v = √(2·5,884/1.20) = 99.0 m/s;
C_dA = Q/v.

## Sources (opened this session)

1. Corning, "Corning Celcor substrates" product page (AU). https://www.corning.com/au/en/products/environmental-technologies/products/ceramic-substrates/corning-celcor-substrates.html
2. Corning, "PI sheet Corning Celcor LFA substrates". https://www.corning.com/media/worldwide/cet/documents/PI_sheet_Corning_Celcor_LFA_substrates.pdf
3. DieselNet, "Cellular Monolith Substrates" (free preview). https://www.dieselnet.com/tech/cat_substrate.php
4. DieselNet, "Metallic Catalyst Substrates" (free preview, no numbers). https://dieselnet.com/tech/cat_subs_met.php
5. Emitec, "METALIT Standard Design". https://emitec.com/portfolio-item/metalit-standard-design/
6. S. S. Quadri, The effect of oblique entry into an automotive catalyst on the flow distribution within the monolith, PhD, Coventry University, 2008. https://pure.coventry.ac.uk/ws/files/41619756/Quadri2008.pdf
7. H. A. Ibrahim, S. Abdou, W. H. Ahmed, "Understanding Flow through Catalytic Converters", FFHMT'17, 2017. https://www.avestia.com/FFHMT2017_Proceedings/files/paper/FFHMT_135.pdf
8. G-Sport, "Catalytic Converter Technology FAQ". https://www.gsportbygesi.com/g-sport-catalytic-converter-technology-faq
9. Grassroots Motorsports, "Catalytic converter face-off" (Miata). https://www.grassrootsmotorsports.com/articles/catalytic-converter-face-
10. Viper Club forum, "High Flow Catalytic Converter Test Results". https://www.viperclub.org/vca/threads/high-flow-catalytic-converter-test-results.521776
11. Tuner University, "How to Measure Exhaust Backpressure", 2012. http://www.tuneruniversity.com/blog/2012/08/how-to-measure-exhaust-backpressure-for-smarter-exhaust-upgrades/
12. E. M. Sánchez-Orgaz, F. D. Denia, J. Martínez-Casas, L. Baeza, "Efficient approaches for the acoustic modelling of automotive exhaust devices", ICSV24, 2017. https://www.ioa.org.uk/system/files/publications/EM%20S%C3%81NCHEZ-ORGAZ%20FD%20DENIA%20J%20MART%C3%8DNEZ-CASAS%20L%20BAEZA%20EFFICIENT%20APPROACHES%20FOR%20THE%20ACOUSTIC%20MODELLING%20OF%20AUTOMOTIVE%20EXHAUST%20DEVICES.pdf
13. H. Tiikoja, Experimental Acoustic Characterization of Automotive Inlet and Exhaust System, PhD, Tallinn University of Technology, 2014. https://digikogu.taltech.ee/en/Download/f817b3ba-f185-4a4d-aeff-f059e315c995
14. Y. Elnemr, Acoustic Modeling and Testing of Exhaust and Intake System Components, Lic. thesis, KTH, 2011. https://kth.diva-portal.org/smash/get/diva2:456766/FULLTEXT01
15. H. Ruppert, M. Günther, S. Pischinger, "Acoustic transmission loss in turbochargers", 19th Stuttgart Symposium, 2019 (abstract). https://link.springer.com/chapter/10.1007/978-3-658-25939-6_105
16. C. Cordalonga, S. Marelli, V. Usai, "Performance Analysis of a Waste-Gated Turbine for Automotive Engines", Machines 13(1) 54, 2025. https://www.mdpi.com/2075-1702/13/1/54/xml
17. AMS Performance, "2022+ Subaru WRX Turbo Shootout: 8 Turbos Tested at the Same Boost", 2026. https://www.amsperformance.com/blog/2026/10/20/2022-subaru-wrx-turbo-shootout-8-turbos-tested-at-the-same-boost/
18. Banks Power, "65% Better Turbo? The Real Win Is 21 Pounds Less Drive Pressure". https://official.bankspower.com/video_llm/65-better-turbo-the-real-win-is-21-pounds-less-drive-pressure/
19. C. Bell, `fluids` library, fittings.py (Crane butterfly K). https://raw.githubusercontent.com/CalebBell/fluids/master/fluids/fittings.py
20. CARB, "Aftermarket, Performance, and Add-On Parts: About". https://ww2.arb.ca.gov/our-work/programs/aftermarket-performance-and-add-parts/about
21. US EPA, Tampering Policy, Nov 2020. https://www.epa.gov/sites/production/files/2020-12/documents/epatamperingpolicy-enforcementpolicyonvehicleandenginetampering.pdf
22. A. M. Christian, The Effect of Interface Geometry on Flow Losses in Right-angled Tee Junctions, MS, Ohio State, 2003. https://mae.osu.edu/media/document/2021-11-24/a_christian_thesis.pdf
23. R. J. Pearson, M. D. Bassett, P. Batten, D. E. Winterbone, "Two-Dimensional Simulation of Wave Propagation in a Three-Pipe Junction", ASME J. Eng. Gas Turbines Power 122, 2000. https://core.ac.uk/download/357527355.pdf
24. N. S. Dickey, A. Selamet et al., "Acoustic Characteristics of Automotive Catalytic Converter Assemblies", SAE 2004-01-1002 (abstract). https://saemobilus.sae.org/papers/acoustic-characteristics-automotive-catalytic-converter-assemblies-2004-01-1002
25. H. Tiikoja, H. Rämmal, M. Åbom, H. Bodén, "Sound Transmission in Automotive Turbochargers", SAE 2011-01-1525 (abstract). https://saemobilus.sae.org/papers/sound-transmission-automotive-turbochargers-2011-01-1525
26. M. Knutsson, Modelling of IC-Engine Intake Noise, PhD, KTH, 2009. https://kth.diva-portal.org/smash/get/diva2:219077/FULLTEXT01.pdf
27. S. Eich, J. Cox, H. Yanagase, "Development of Sports Car Sound for Hybrid Super Sports Cars", Honda R&D Technical Review 29-1, 2017. https://global.honda/jp/technical-review/PDF/029-1/29-1_74.pdf

Not retrieved (site refused, blocked or not on the fetch allowlist): installuniversity.com converter flow-bench test
(redirect loop); Rennlist 928 back-pressure thread; KTH thesis of R. Kabral (robots file); the Allam thesis record
(bot wall); MDPI Energies 11(8) 1954 (allowlist); SAE 2007-01-2205 (allowlist).

## What could not be found or verified

- Any traceable on-car measurement of pressure before and after a stock against a high-flow converter.
- Hot-gas and washcoated brick pressure drop. The Quadri check is cold and bare, and its air temperature is assumed.
- The layout of Quadri's oblique-entry correlation (constants read, equation not).
- Numeric TL of converters (SAE 2011-24-0219 figure), DPF/GPF TL and wall-flow pressure drop (Allam & Åbom;
  Konstandopoulos), turbine TL values against frequency (SAE 2011-01-1525 / 2011-24-0221 figures), and the Helmholtz
  length they use.
- Any measured exhaust spectrum before and after a turbine; screamer against recirculated wastegate sound; blow-off
  acoustics; wastegate C_D values (Cordalonga Fig. 3 not read).
- Bingham & Blair, Bassett–Pearson–Winterbone loss tables for acute junctions; measured wave transmission ratios through
  Y, T or X junctions; any measured X against H against none on one car.
- Butterfly-valve loss at part-open angles; closed-valve leakage; cutout flow or sound.
- Flex-pipe pressure loss (interlock, braid, bellows), acoustic leakage, life against movement and temperature.
- Measured effect of wraps, coatings or double wall on gas temperature at the tip or turbine.
- CARB's converter page and EO list.
- The web-search budget ran out during section 4. A follow-up session could chase the items above, starting with the
  two SAE figures (converter TL, turbine TL) and Bassett's junction losses.

