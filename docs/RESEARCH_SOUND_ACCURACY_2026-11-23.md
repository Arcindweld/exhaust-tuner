# What would make the predicted sound more accurate (apart from more recordings) — research brief, 2026-11-23

Reading and writing only: no solver runs were made for this brief. Every claim below is tied to a source that was
opened (author, title, year, URL); anything not opened is marked **unverified**. Statements about what Exhaust Tuner does
today come from reading `web/index.html` and `docs/SOUND_*_2026-11-2*.md` on branch windows-app (commit 8ad8212); where
the code was not checked it says so.

---

## Part 0. One-page summary for the fabricator

The tool already gets the big things from the pipes: firing pitch, which pipe lengths ring, how a crossover pairs the
pulses. What it gets wrong falls into five groups. Ranked by how much you would hear the improvement, against how much
work it is:

| # | What to change | Why you would hear it | Needs |
|---|---|---|---|
| 1 | **Make the tailpipe end "leak" high notes like a real pipe end.** Today the simulated tip reflects every frequency perfectly back up the pipe. A real open pipe lets more of the high notes out and reflects less of them. | Every design: the simulated pipes ring too much and too evenly at their upper resonances; real straight pipes show mainly their lowest resonance. A developer of a similar simulator says this one fix changed his waveforms "considerably". | needs only code |
| 2 | **Find out whether your engine at idle is above or below atmospheric pressure when the exhaust valve opens.** The model says below (0.77–0.88 bar), which is why weak firings come out *louder* in the model — the opposite of what you hear. | The idle's character (lope, which firings stand out). This is the single most consequential guess in the idle model. | needs a measurement from the owner (a running cylinder-pressure transducer in one plug hole, or a published idle pressure trace for a similar engine) |
| 3 | **Give each cylinder its own small, fixed personality** (a little more or less air, fuel or spark) instead of only random cycle-to-cycle scatter. | A fixed difference between cylinders repeats every engine cycle and makes the slow "throb" at half the engine-cycle rate that your recordings have and the model lacks. Engine-control patents use exactly this half-order signal to detect a cylinder that is off. | needs only code to add; a compression/leak-down spread or per-pipe temperatures from the owner to set it |
| 4 | **Measure exhaust gas temperature at two points** (near the head and before the muffler) at idle and at a steady 2,500 RPM. | Sound speed goes with the square root of temperature, so every resonance's pitch, and how fast it dies, depends on it. Published heat-transfer factors for exhaust pipes disagree by more than ten times, so the model's temperature along the pipe is a guess. | needs a measurement from the owner |
| 5 | **Extend the high end**: let the wave solver handle what it is good at (below about 2.5 kHz) and add the part above with a cheaper linear (straight-pipe acoustics) calculation; also test a less smoothing slope limiter. | The "nothing above 3 kHz" problem: glasspacks sound too dark, nothing sizzles. | needs only code |
| 6 | **Rasp from wave steepening**: loud pulses in long pipes sharpen into weak shock fronts; that is published as the origin of metallic "rasp" in car exhausts. The solver captures the steepening but its 20 mm cells smear the front. | Rasp on long straight-through systems under throttle. | needs only code (a check of how far a pulse runs before it sharpens; then add the missing top end where it does) |
| 7 | **Check the muffler models against published lab tests** with full dimensions: a three-pass muffler (Selamet et al. 1999) and packed silencers with and without flow (Kirby 2001). | Fixes the three-pass stub and the side-branch weakness found in round four, before you trust a muffler A/B. | needs data we found |
| 8 | **Measure your own mufflers on the bench**: inside dimensions, packing weight, and a sweep or clap through each one. | Catalogue mufflers' insides are not published; the model uses generic insides. | needs a measurement from the owner |
| 9 | **Make the phone recordings trustworthy**: turn off automatic gain and voice processing, calibrate with a reference tone, correct the phone's low-frequency cut, keep the mic at a fixed spot. | Every comparison between model and recording rests on this. | needs a measurement from the owner |
| 10 | **Score the target sound with standard hearing measures** (loudness, sharpness, roughness, half-order against whole-order balance) and ignore differences smaller than people can hear (about 5–7 dB per octave at 63–125 Hz, 2–3 dB at 2–4 kHz in one car-interior study). | Stops the search chasing differences you cannot hear and makes "sporty" or "rumbly" mean the same thing as in published listening tests. | needs only code |

Lower in the list: cabin drone needs the car's own body response (a generic one is not defensible: § 8); junction
losses (§ 7); catalytic converter and turbo (§ 12); the blip length (no published data found, round four B3).

**Cheap measurements (other than exhaust recordings)**, each a few minutes to an hour, are listed in Part 2.

---

## Part 1. Topic by topic

### 1. The tailpipe end: frequency-dependent reflection and radiation

**Established.**
- An unflanged open pipe reflects low frequencies almost totally with |R| → 1 − (ka)²/2 and an end correction of
  0.6133 a (a the radius); the plane-wave model holds up to the first cross mode, ka < 3.832 (Levine and Schwinger 1948,
  as summarised by Silva et al., below). Rienstra and Hirschberg give the low-frequency limit as R ≈ −exp(−2iδka) with
  δ = 0.6127 (An Introduction to Acoustics, 2006 edition, § 7.9, pp. 231–233).
- **A causal form usable in a time-domain code exists.** Silva, Guillemain, Kergomard, Mallaroni and Norris,
  "Approximation formulae for the acoustic radiation impedance of a cylindrical pipe" (arXiv:0811.3625; the journal
  version was not opened — reported as J. Sound Vib. 2009, **unverified**), fit
  R(ω) = −(1 − n₁ jka) / (1 − d₁ jka + d₂ (jka)²) with, for the unflanged pipe, **n₁ = 0.167, d₁ = 1.393,
  d₂ = 0.457** (flanged: 0.182, 1.825, 0.649), constrained to reproduce the exact low-frequency |R| and end correction
  (d₁ − n₁ = 2η, η = 0.6133; d₁² − n₁² − 2d₂ = 2β, β = 1/2). Causal; relative error of |R| and end correction below 8 %
  for ka ≤ 2; a second causal form R = −(1 − jka/α)^−(ν+1) with α = 1.2266, ν = 0.504 (unflanged) also given; their
  impulse response is in closed form (eq. 18). In time, with τ = a/c, this is a second-order IIR filter: a biquad by the
  bilinear transform, or exact discretisation of its two poles. Source: https://ar5iv.labs.arxiv.org/html/0811.3625
- **Hot jet and mean flow.** Rämmal and Lavrentjev, "Sound reflection at an open end of a circular duct exhausting hot
  gas", Noise Control Eng. J. 56(2), 107–114, 2008, doi:10.3397/1.2898681: two-microphone measurements with jets from
  room temperature to 500 °C; magnitude and phase of R agreed well with Munt's theory, which they call its first
  experimental validation for hot flow (abstract only opened:
  https://www.ingentaconnect.com/contentone/ince/ncej/2008/00000056/00000002/art00002). Munt (J. Fluid Mech. 1977, 1990)
  and Peters, Hirschberg, Reijnen and Wijnands (J. Fluid Mech. 1993, "Damping and reflection coefficient measurements for
  an open pipe at low Mach and low Helmholtz numbers") were **not opened** (Cambridge Core refused the fetch), so no
  numbers from them are used here.
- A 1-D engine-sound simulator developer reported that an ideal open end "excites all pipe modes", while his recorded
  straight pipe showed a peak only at the fundamental, and that a frequency-dependent end "improved the predicted waveform
  considerably" (owner's video notes, sim_video_2026-11-23.md, YouTube sUdnJTC2w9I; not a publication).

**What the tool does today (checked).** The wave solver's open end is Benson's characteristic method, closed form
(`openState`, `web/index.html` ≈ line 9988–10000): outflow leaves at the outside pressure (sonic at most). It has no end
correction and no radiation loss: a pressure-release end, the same at every frequency. The frequency-domain parts
already use Levine–Schwinger via Davies' fits (drone screen, insertion loss, line 9414 onward). The radiated sound is the
tip's d(ṁ)/dt as a monopole, p = (1/4πr) dṁ/dt, with the ground added as an image (Delany–Bazley impedance). This agrees
with Jones's thesis (§ 3 below), whose 1/(2πr) is the same monopole over a reflecting plane.

**Proposed change.** Replace the pressure-release condition by a reflection filter on the characteristic variables at
the tip: the outgoing Riemann invariant from the pipe is split into mean and fluctuating parts; the fluctuating part
returning into the pipe is the outgoing one passed through Silva's R(ω) (biquad at the solver's step, τ = a/c of the tip
gas); the mean (steady outflow at ambient pressure) keeps Benson's state so the steady flow and choking are unchanged.
The radiated signal stays d(ṁ)/dt at the face (its high-frequency share rises automatically because less is reflected).
Mean flow and hot jet (Munt) as a later refinement: the cited measurements say Munt is right up to 500 °C, but its
numbers were not read here.

**Validation.** (i) A straight pipe on a fixed-pulse source: the solver's |R| from the incident/reflected split against
Silva's curve, ka 0–2. (ii) Jones and Brown's 0.4 m and 1.3 m pipes (§ 3, § 10): third-octave radiated spectra at 5 m.
(iii) The owner's straight-pipe recording if any: the upper pipe resonances should fall relative to the fundamental.

### 2. Flow noise at the tip and across restrictions; "rasp"

**Established.**
- **Expansion chambers, measured** (Davies and Holland, "Flow noise generation in expansion chambers", Proc. IoA 26(2),
  2004, https://www.ioa.org.uk/system/files/proceedings/poal_davies_kr_holland_flow_noise_generation_in_expansion_chambers.pdf):
  overall flow-noise power ∝ Mⁿ with n between 4.3 and 5.3 (mean about 5) for M < 0.4, depending non-linearly on the
  chamber or free-shear-layer length over pipe diameter (x/d); flow noise described as the major contributor to orifice
  emission above about 200 Hz at higher engine speeds; coherent and total power flux spectra 10–15 dB apart except at the
  first chamber and tailpipe resonances. No Strouhal law given; existing codes (APEX) have no distributed flow-noise
  sources.
- **In-duct spoilers** (Nelson and Morfey framework as restated by Mak, Wu, Ye and Yang, "Flow noise from spoilers in
  ducts", J. Acoust. Soc. Am. 125(6), 3756–3765, 2009, https://core.ac.uk/download/61028512.pdf): power ∝ U_c⁴ below the
  duct's cut-on and ∝ U_c⁶ above, scaled by the drag coefficient from the measured static pressure drop,
  C_D = ΔP / [½ ρ U_c² · 2(1 − σ)], U_c = U/σ, spectrum collapsed on S = f r / U_c via K(S) = fluctuating/steady drag;
  Mak et al. found Nelson and Morfey's trend lines needed shifting down 6 dB. (The extraction of the full formula was
  partly garbled; the exponents and C_D definition are as quoted.)
- **Perforated tubes** (University of Kentucky Vibro-Acoustics Consortium webinar, Donkin, "Flow Noise of Perforated
  Concentric Tubes", 2022, https://vac.engr.uky.edu/sites/vac/files/Webinars/48_VAC_Web_Meeting_Flow_Noise_Perforated_Tubes.pdf;
  and the related 2022 INTER-NOISE abstract): 2–45 % open area, 0.8–4.7 mm holes, M 0.10–0.28; tones from shear-layer /
  cavity feedback, whistle frequency rising with flow speed and inversely with hole diameter; generated flow noise
  amplitude proportional to the open area; smaller holes and lower porosity give less flow noise. **No velocity exponent
  and no source model with constants.**
- **Rasp** (Ayadi, Frikha, Hennion and Willats, "Characterization of rasping noise in automotive engine exhaust ducts",
  J. Sound Vib., 2001, pp. 79–106; abstract only, https://manuscript.isc.ac/Inventory/10/1391270.htm): a metallic,
  strident sound in abrupt acceleration; a high-frequency component appears suddenly at a critical engine speed; in-pipe
  pressures show it originates in the intermediate tube while the manifold exit has no high-frequency content; attributed
  to "non-linear coupling between resonance modes", which is why it depends on the rate of acceleration.
- **Wave steepening** (Rienstra and Hirschberg 2006, § 4.2.4, eqs. 4.25–4.26, pp. 79–82,
  https://mulyanto.staff.uns.ac.id/wp-content/blogs.dir/406/files/2010/03/boek.pdf): a weak compression becomes a shock
  after x_s ≈ 2γ p₀ c₀ / ((γ + 1) ∂p/∂t); for a harmonic wave x_s ω / c₀ = 2γ p₀ / ((γ + 1) p̂). They note shocks are
  common in engine mufflers and that steepening raises a horn's high-harmonic content. Jones (§ 3) measured and computed
  a low-strength shock forming by 1.12 m in a 1.3 m straight pipe on a 125 cc two-stroke, and recommended avoiding long
  straight pipes from a port because steepening raises the radiated peak. Knutsson (§ 11) quotes about 14 m shock distance
  for an intake upstream of the throttle (weak waves) — so steepening matters on the exhaust side, not the intake.
- Exhaust-port flow noise was minor on Jones's engine: estimated 107 dB (shock) and 102 dB (turbulent mixing) re 1 pW
  against 123 dB measured total (thesis § 1.1).

**Which is most likely for a straight-through glasspack.** No source measured a glasspack's rasp. On the evidence:
(1) non-linear steepening in the long pipe run (Ayadi: origin in the intermediate tube, throttle-dependent; a
straight-through adds little reflection, so the pipe acts long) — consistent, and the solver already contains the
mechanism; (2) perforate grazing-flow noise and whistles (UKy: amplitude ∝ open area) — plausible, no constants;
(3) shell (sheet-metal) radiation — no source found. Ranked 1 > 2 > 3, **inference, not measured**.

**What the tool does today (checked).** Jet noise at the tip: Lighthill W = K ρ₀ U⁸ D² / c₀⁵, K = 6 × 10⁻⁵, hot-jet
density exponent after Hoch et al., spectrum peaking at fD/U = 0.2, power following U(t)⁸ through the cycle
(`jetPower`, ≈ line 12881). A "Flow noise" stage (≈ line 14660): a duct-element dipole fit with U⁵ power for area steps,
baffle holes and three-pass tubes, hot-gas scaling (ρ/ρ₀)(c₀/c)³ after Nelson and Morfey, transmitted by area ratio and
radiated with 1 − |R|²; it says itself that the fit is extrapolated (±10 dB) and that the straight-through perforate and
junctions are not included. No rasp mechanism beyond what the 20 mm grid resolves.

**Proposed change.** (a) A shock-distance check per run: from the model's own ∂p/∂t at the collector, x_s from the
formula above, compared with the pipe length to the tip; where x_s is shorter, flag "the pulse steepens into a weak
shock before the tip: expect rasp" and (b) add the missing band above the grid's limit by sharpening the resolved front
(a step's spectrum falls 6 dB per octave, so the top end could be extended from the step height and timing the solver
gives) — an inference and a modelling choice to be validated, not a cited method. (c) Re-fit the
flow-noise stage's exponent to Davies and Holland's n ≈ 5 range for chambers (it is already U⁵). (d) Perforate noise:
leave out until a source with constants is found; if added, scale with open area (UKy) and say it is uncalibrated.

**Validation.** Jones's 1.3 m pipe (shock at 1.12 m, radiated peak 22 Pa at 5 m): the shock-distance check must flag it
and the 0.4 m pipe must not. Rasp onset against throttle rate on an owner recording of a straight-through system.

### 3. A. D. Jones, 1978 thesis (University of Adelaide)

**Found and opened.** A. D. Jones (the library record gives the given names as "Adrian Daviden", probably a cataloguing slip), "Noise characteristics and
exhaust process gas dynamics of a small 2-stroke engine", PhD thesis, Dept. of Mechanical Engineering, University of
Adelaide, 1978, 256 leaves, appendix 6 on microfiche; open access, copyright with the author. Record:
https://digital.library.adelaide.edu.au/items/bfdc255a-2118-44cc-891e-4f4aa9c6ab2b/full ; handle
http://hdl.handle.net/2440/20904 ; full text (read through WebFetch; a direct download through this machine's proxy
failed with 502): https://thesis.library.adelaide.edu.au/dspace/bitstream/2440/20904/2/02whole.pdf . The text layer has no
reliable page numbers in its first part; page numbers below come from the second half of the text where they were legible.
A shorter open version exists: Jones and Brown, "Determination of two-stroke engine exhaust noise by the method of
characteristics", NASA TM-84061, 1981 (a journal version in J. Sound Vib. was seen in search results only: **unverified**),
https://ntrs.nasa.gov/api/citations/19820005954/downloads/19820005954.pdf .

- **Radiation formula** (thesis § 2.9, eq. 2.15; TM eq. 26, p. 21): the outlet is a monopole in an infinite baffle,
  p(r, t) ≈ ρ₀ A (du/dt) / (2π r) at retarded time, u the outlet velocity, A the outlet area; "slowly varying"
  condition ωd/c ≪ 1. Ground reflection outside the analysis (TM p. 25). Heat transfer and friction neglected (§ 2.3).
- **Engine** (TM Appendix 1, p. 32): Suzuki TS 125, single-cylinder air-cooled crankcase-scavenged two-stroke, 123 cc,
  56 × 50 mm, CR 6.7, 9.7 kW at 7,000 RPM; port timings and areas tabulated.
- **Exhaust systems**: straight pipes 0.4 m and 1.3 m, 0.04 m diameter, and a five-segment tuned expansion chamber about
  1.38 m (its other dimensions not legible in the TM scan).
- **Measurements** (thesis ch. 3, pp. 59–85): pressure 0.10 m from the port (short pipe, Fig. 11); 0.10, 0.84, 1.12 m
  (long pipe, Fig. 13); 0.10, 0.34, 0.87, 1.17 m (chamber, Fig. 18). Radiated sound at 5 m, free field over ground
  (p. 61). 4,000 RPM high load, except the 1.3 m radiated measurement at 6,000 RPM low load (p. 60).
- **Usable validation numbers**: measured peak radiated pressure 12 Pa (0.4 m pipe), 22 Pa (1.3 m), 6 Pa (chamber)
  (thesis p. 73, 84; TM p. 30); calculated 1.3 m peak about 20 Pa (p. 84); overall sound power about 123 dB re 1 pW at
  4,000 RPM high load (§ 1.1); third-octave spectra compared in Figs. 16 (short pipe, p. 72, "satisfactory") and 20
  (chamber, p. 82, "excellent" except near 1 kHz); the 0.4 m pipe's narrow-band spectrum is harmonic to about 6 kHz with
  no broadband hump (Fig. 3).
- **Findings that bear on Exhaust Tuner**: radiated noise "almost totally" from the wave action, flow noise minor
  (§ 1.1); omitted heat loss explains the magnitude and timing error at 1.12 m (p. 73); sensitivity to the initial sound
  speed (590/630/670 m/s) is large (Fig. 12, p. 65); steepening to a weak shock in the long pipe (Fig. 14, p. 69).

### 4. Cycle-to-cycle variation at idle, cylinder imbalance and the half-order throb

**Established.**
- **Deterministic coupling** exists and is strongest near stability limits with high dilution (Finney, Kaul, Daw, Wagner,
  Edwards, Green, "A review of deterministic effects in cyclic variability of internal combustion engines", Int. J.
  Engine Res. 16(3), 366–378, 2015, doi:10.1177/1468087415572033, abstract,
  https://www.ornl.gov/publication/review-deterministic-effects-cyclic-variability-internal-combustion-engines). Partial
  burns and misfires couple the next cycle through the residual gas, and the "uncorrelation assumption no longer holds"
  near the ignition limit (Maldonado and Kaul, Int. J. Engine Res. 2021, doi:10.1177/1468087420983087,
  https://www.osti.gov/pages/servlets/purl/1756265). Daw et al.'s simple model (OSTI 390645,
  https://www.osti.gov/biblio/390645): stochastic noise plus prior-cycle coupling through residual gas; "good agreement
  with our experimental data", no numbers in the abstract.
- **At idle, burn duration matters as much as residual fraction**, and effective compression ratio most (Sandquist,
  Wallesten, Enwald, Strömberg, SAE 972936, 1997, single-cylinder Volvo at true idle; abstract only,
  https://saemobilus.sae.org/content/972936).
- Fox, Cheng and Heywood, SAE 931025 (1993): residual-fraction model with overlap backflow, calibrated on in-cylinder HC
  (abstract only, https://saemobilus.sae.org/papers/a-model-predicting-residual-gas-fraction-spark-ignition-engines-931025;
  the formula was not read).
- **Cylinder imbalance shows up at half order.** US patent 11,225,924 ("Imbalance detection device…", assignee not read;
  https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11225924): an air–fuel imbalance in one cylinder
  changes torque once per 720° cycle, so the half-order component of crank speed is "particularly large" and rises
  linearly with the imbalance ratio. A 1-D study (Irimescu et al., Machines 11(2), 135, 2023,
  https://www.mdpi.com/2075-1702/11/2/135) found volumetric efficiency differing 25.7 / 26.3 / 27.5 % between three
  cylinders of one manifold at a light load (relative AFR 0.91 / 0.97 / 1.09) — simulated, not measured; gasoline IMEP
  differences under 1 % at 50 km/h.
- **Measured exhaust-pulse amplitude variation with combustion**: not found (searched; see Part 3).

**What the tool does today (checked in docs).** Per-cycle combustion is drawn in the solver from distributions whose
width follows each cylinder's simulated dilution (SOUND_IRREGULARITY § 2); the RS 660 set imposes one shared firing
sequence (round four A.3). The recording's half-cycle line is mostly *not* cycle-locked (round four A.8: locked part
2.5–4.6 % of a 9–11 % line; the rest a 6.2–6.7 Hz modulation of unknown origin). There is no fixed per-cylinder offset.

**Proposed change.** Add per-cylinder fixed offsets: trapped-mass factor (runner/plenum distribution), fuel factor
(injector flow), burn-rate factor, and per-cylinder valve lash (EVO/IVC timing ±). Default zero; settable from owner
measurements (Part 2: compression or leak-down spread, per-primary EGT). A fixed offset of a few percent produces a
cycle-locked half-order line by construction; the patent above says its amplitude rises linearly with the imbalance.
Keep the random part as now. Do **not** use this to fit the unlocked 6.5 Hz part.

**Validation.** On the RS 660 idle: the cycle-locked part of the half-cycle line (round four's `half.py` measure,
4.6 % / 2.5 % / 9.9 % by stretch) against the model with an offset fitted to one stretch and tested on the others.

### 5. Valves, ports, exhaust gas temperature

**Established.**
- **Exhaust heat transfer is very uncertain.** Spyrounakos and Mavropoulos, "Heat losses in the exhaust manifold of a
  4-stroke DI diesel engine subjected to pulsating flow", Computation 13(9), 223, 2025, doi:10.3390/computation13090223
  (https://mdpi.com/2079-3197/13/9/223): measured heat-transfer coefficient 100 mm from the valve 20–30 times the classic
  pipe correlations (Sieder–Tate, Petukhov); they cite convective augmentation factors of about 2.3 (manifold), 3.0
  (downpipe), 1.6 (tailpipe) from Wendland, and below 10 near the cat and tailpipe in other studies. Depcik and Assanis,
  SAE 2002-01-0372, propose a one-coefficient universal Nu–Re correlation for intake and exhaust (abstract only; the
  constants were not read).
- Jones found omitted heat loss was the main error at the far end of a 1.3 m pipe (§ 3), and that the predicted
  reflections are sensitive to the assumed sound speed.
- The developer of the 1-D sound simulator called friction and wall heat "a large effect on subjective sound"
  (video notes; not a publication).
- Benson's valve boundary and Blair's discharge-coefficient maps were **not opened** here; the effect of exhaust valve
  opening rate on the pulse's high-frequency content: **no source found**.

**What the tool does today (checked).** Valves: compressible orifice law with a discharge coefficient on the curtain
area, or a measured effective area against lift when given (`e.flowEx`). Exhaust port: Caton and Heywood 1981,
Nu = 0.35 Re^0.6 toward a 450 K head, with Malchow, Meisner and a high option (`PORT_NU`, ≈ line 9835). Pipes:
Reynolds-analogy wall heat with the cell's c_p. No augmentation factor for pulsating flow.

**Proposed change.** Expose a single "pipe heat-transfer multiplier" (default 1, range 1–10 as the cited augmentation
factors suggest) and fit it to two owner thermocouple readings (Part 2). Allow a measured flow-bench table, which the
code already accepts, to be entered from the owner's head.

**Validation.** Predicted gas temperatures at the two thermocouple stations at idle and 2,500 RPM, against the readings;
then the pitch of the strongest tailpipe resonance in a recording.

### 6. Mufflers

**Established, with datasets usable for validation.**
- **Three-pass, fully specified prototype**: Selamet, Easwaran and Falkowski, "Three-pass mufflers with uniform
  perforations", J. Acoust. Soc. Am. 105(3), 1548–1562, 1999 (https://mae.osu.edu/sites/default/files/2021-12/J32.pdf).
  Shell 165.1 mm diameter; three perforated tubes 48.9 mm, wall 0.8 mm; perforated length about 274 mm; extensions
  about 28 mm; end cavities 150 and 102 mm; baffles 12.7 mm; porosity 0.045 (448 holes of 2.34 mm per tube); no flow,
  c₀ 343.7 m/s. Measured TL (Fig. 6, p. 1556): 1-D model good to about 900 Hz (first diametral cut-on about 1,220 Hz);
  troughs spaced about 520 Hz, end-cavity resonance near 240 Hz. Two production mufflers also given (Figs. 7–8,
  elliptical, less suited). Perforate impedance z = [R + i k₀ (t + 0.75 d_h)] / φ (eq. 68; R not legible in the
  extraction).
- **Packed (dissipative) silencers with and without flow**: Kirby, "Simplified techniques for predicting the transmission
  loss of a circular dissipative silencer", J. Sound Vib. 243(3), 403–426, 2001 (author's copy,
  https://opus.lib.uts.edu.au/bitstream/10453/114525/1/JSV%20243%202001.pdf). Silencers 315 mm × 152.4 mm (E glass),
  330 × 203.2 mm (E glass), 450 × 152.4 mm (A glass); airway radius 37 mm; flow resistivity 30,716 (E) and 5,976 (A)
  Pa s/m² at 120 kg/m³, porosity 0.952; perforate t 1 mm, d 3.5 mm (0.138 in), σ 0.263; M = 0 and 0.15
  (u* 2.56 m/s) [corrected 2026-11-23: earlier text said d 5.3 mm and u* 56.2 m/s, text-extraction errors; re-checked
  in the author's copy, section on the perforate, "t = 1 mm, d = 3.5 mm, σ = 0.263", "u* = 2.56 m/s"]; measured
  150–1,500 Hz reliable (Figs. 3–6, pp. 39–42). Perforate impedance with grazing flow eq. 45–50 (partly garbled in
  extraction: read the PDF before coding).
- **Three-pass and packing**: Huang, Ji, Li, Adv. Mech. Eng. 2018, doi:10.1177/1687814017748012 — **not retrieved**.
- Lee's thesis (already in the tool) confirmed the fibre fit (round four B2).
- Grazing-flow perforate impedance: Zhang and Cheng, J. Acoust. Soc. Am. 145(4), 2461–2469, 2019 (micro-perforates;
  https://www.polyu.edu.hk/researchgrp/chengli/assets/pdf/219.pdf) compares with Kirby and Cummings and Allam and Åbom but
  does not give Rao–Munjal or Lee–Ih constants; Lee and Ih 2003, Rao and Munjal 1986, Elnady's KTH thesis: **not opened**.
- Shell breakout noise: **no source opened**.

**What the tool does today (checked).** Packed can: core and annulus plane waves coupled through the perforate, 4 × 4
transfer matrix in Sullivan and Crocker's form, Antebas et al. 2013 fibre fits (R = 1.316 ρ^1.782) and their
Delany–Bazley-type impedance; cross-flow perforate after Sullivan (Munjal eq. 3.153). In the wave solver the three-pass is
a pair of closed stubs (round four B1: the solver's side branch acts only near its quarter-wave resonance).

**Proposed change.** Build Selamet's prototype exactly in both the transfer-matrix path and the wave solver, at zero
flow with a constant-volume-velocity source (TL, not IL), and compare with their Fig. 6 to 900 Hz. Do the same for
Kirby's silencer A at M = 0 and 0.15. This separates the solver's side-branch defect (B1) from layout assumptions.

**Validation.** TL curves digitised by the owner from the two papers' figures (figures are copyrighted: keep the numbers
private to the test, cite the source).

### 7. Junctions, X-pipes, Y-merges, headers

**Established.** 1-D junction pressure-loss models need steady-flow loss data in each direction as a function of
pressure ratio; a 2-D inviscid calculation predicts the transmitted mean levels even on a coarse mesh (Pearson, Bassett,
Batten, Winterbone, "Two-dimensional simulation of wave propagation in a three-pipe junction", ASME J. Eng. Gas Turbines
Power 122, 2000, https://core.ac.uk/download/357527355.pdf). Interface radius and taper cut T-junction losses
significantly; turbulent loss coefficients independent of Re (Christian, MS thesis, Ohio State, 2003,
https://mae.osu.edu/media/document/2021-11-24/a_christian_thesis.pdf). Bassett, Winterbone and Pearson's loss-coefficient
paper and Bingham and Blair: **not opened**. **Measured effect of X against H pipe on order content: no publication
found**; only the owner's video measurement (two_videos_2026-11-23.md: same LS3, the firing order 11–19 dB above the
rest with a 4-2-1 merge, orders 1–2 within 0–6 dB of it with an X-pipe system; phone audio, rpm inferred).

**What the tool does today (checked).** Constant-pressure junction nodes (`junctionN`, ≈ line 10570); a quadratic
pressure-loss boundary into a junction is available in the OpenWAM writer (≈ line 4702); area steps use Benson's
direction-dependent law.

**Proposed change.** Low priority for sound: the order balance across a crossover is set mainly by the pulse paths,
which the constant-pressure node already carries. Add a loss coefficient on the merge legs only if a test shows the
order balance depends on it.

### 8. Cabin drone

**Established.** A four-door sedan has about 10–15 acoustic cavity modes between about 50 and 200 Hz; minivans and trucks
lower, two-seaters higher; boom is a level that departs from its trend with RPM by more than about 6–7 dB; firing-order
excitation reaches the cabin from engine and exhaust through body panels; exhaust tuning is judged on the level
difference between integer and half orders, especially 200–800 Hz (Cerrato, "Automotive sound quality: powertrain, road
and wind noise", Sound & Vibration, April 2009, pp. 16–24, http://www.sandv.com/downloads/0904cerr.pdf). Tailpipe-to-cabin
transfer is measured per vehicle with an artificial source and transfer-path analysis (Ju and Yoo, Tenneco, SAE
2009-01-2044, abstract), or by body patches with a tailpipe simulator (Van der Linden, Daenen, Komada, Ogawa, Siemens /
Toyota, SAE 2017-01-1865, abstract). No published generic tailpipe-to-cabin transfer function was found.

**What the tool does today (checked).** A pipe-resonance screen (Levine–Schwinger radiation loss) and an idle boom check
citing Bönnen et al. 2016 (≈ line 7386).

**Proposed change.** A generic cabin transfer function is **not defensible** (cavity modes vary with body type, and the
OEM papers measure each car). Keep the screen; add an optional measured transfer for the owner's car (Part 2: speaker at
the tip, phone at the head rest), applied as a filter to the tip signal when present.

### 9. Perception: which numbers should drive the target sound

**Established.**
- Sportiness of interior sound at equal loudness: a function of roughness, sharpness and tonality (Kwon, Jo, Kang, Appl.
  Acoust. 136, 16–25, 2018, abstract, https://www.sciencedirect.com/science/article/abs/pii/S0003682X17307624).
- BMW: four perceptual dimensions (comfort/loudness, sportiness, harshness, timbre); sportiness correlated with the rise
  of engine level on load change; harshness with engine roughness (Zeitler and Zeller, SAE 2006-01-0098, abstract).
- Smallest perceivable octave-band changes in car interior noise: about 5–7 dB at 63 and 125 Hz, 2–3 dB at 2 and 4 kHz,
  independent of level between 60 and 75 dB(A) (Bavonese and Gibian, GM Research, SAE 850980, 1985, abstract; bands
  250 Hz–1 kHz not stated in the abstract).
- Standard implementations exist: ISO 532-1 loudness, DIN 45692 sharpness, ECMA-418-2 roughness and tonality, Daniel and
  Weber roughness (MoSQITo, https://mosqito.readthedocs.io/en/latest/source/reference/mosqito.sq_metrics.html; licence not
  stated on that page).
- Pass-by metrics in preliminary use: a boom index (A-weighted level below 250 Hz), loudness below 2 kHz against 2–5 kHz,
  sharpness, prominence ratio (Cerrato 2009).

**What the tool does today (checked in docs).** A "sound card" of order levels, burble, brightness slope, loudness,
rise with RPM, drone; tonal-to-noise, fluctuation and roughness approximated (24 Bark bands) and shown, not scored
(SOUND_TARGET § 1).

**Proposed change.** Score with ISO 532-1 loudness, DIN 45692 sharpness, ECMA-418-2 roughness, the half-order against
integer-order balance in 200–800 Hz, and the level rise on load; set each score's step at no less than the smallest
perceivable change above (5 dB below 200 Hz, 2–3 dB above 1 kHz), so the search stops chasing inaudible error.

### 10. Open data for validation

| Case | What it has | Usable for | Licence / access |
|---|---|---|---|
| Jones and Brown 1981, NASA TM-84061 (+ thesis) | 123 cc two-stroke, port data, 0.04 m pipes 0.4 / 1.3 m, chamber; in-pipe pressures; radiated peaks and third octaves at 5 m | radiation, steepening, 2-stroke path | NASA TM public; thesis open access, copyright with author |
| Selamet et al. 1999 | full three-pass geometry, measured TL to 1.2 kHz | muffler models, side branches | journal article; author's PDF on OSU site |
| Kirby 2001 | packed silencers, fibre data, M 0 / 0.15, TL 150–1,500 Hz | packed can with flow | author's copy at UTS |
| "Sounds of Vehicle Internal Combustion Engines", Ciric and Milivojčević, Zenodo 2024, doi:10.5281/zenodo.18777405 | 320 usable idle (and some rev) recordings of cars entering a garage, petrol and diesel | idle statistics (variation, hunting) by engine type — **no makes, no geometry, no calibration stated** | CC BY 4.0 |
| EU / UN-ECE type-approval stationary noise (certificate of conformity) | one dB(A) value at a stated engine speed per vehicle, near-field at the outlet | level sanity check only | regulation text found, values per vehicle not collected |

Not found: any public dataset with calibrated exhaust recordings plus full exhaust geometry for a four-stroke road
engine.

### 11. Numerics

**Established.**
- Flux limiters change a 1-D engine code's acoustics: on a staggered finite-volume model, above about 500 Hz FCT and
  momentum-diffusion schemes over-predicted levels with spurious oscillations above 800 Hz, the TVD scheme tracked a
  measured pulse spectrum, but default TVD departed from linear theory in an expansion chamber's TL; no single method best
  everywhere (Torregrosa, Broatch, Arnau, Hernández, "On the effect of different flux limiters on the performance of an engine gas
  exchange gas-dynamic model", Int. J. Mech. Sci. 133, 740–751, 2017, doi:10.1016/j.ijmecsci.2017.09.029, author's copy
  on riunet.upv.es, handle 10251/148872). The developer video: first-order schemes
  sound muffled; high-resolution schemes with limiters sharper but every limiter tried left some artefacts.
- **Hybrid works**: a linear source extracted from a 1-D non-linear simulation, coupled to linear transmission and
  monopole or BEM radiation, was "mostly as good as, or … at higher frequencies even better" than the full non-linear
  prediction (Knutsson, Modelling of IC-engine intake noise, PhD, KTH, 2009, Paper B,
  https://kth.diva-portal.org/smash/get/diva2:219077/FULLTEXT01.pdf); FIR two-ports inside a non-linear time-domain run
  within 5 dB of frequency-domain results 100–500 Hz (Paper C). Van der Walt (PhD, ISVR Southampton, 2002,
  https://eprints.soton.ac.uk/465030/1/905545.pdf, pp. 20–34) reviews the same three families: linear (fast), non-linear
  (less accurate for radiated noise above about 200–500 Hz in the reviewed work), hybrid (reasonable below 500 Hz).
- Turbulent flow changes duct damping only at low frequency (acoustic layer thicker than the viscous sublayer) and can
  lower it near δ_A⁺ ≈ 10–15 (Tiikoja, Auriemma, Lavrentjev, SAE 2016-01-1816, https://arxiv.org/pdf/1812.11063);
  Kirchhoff's no-flow attenuation formula is given there.

**What the tool does today (checked).** MUSCL-Hancock / HLLC with the **minmod** limiter (`minmod`, ≈ line 9944; slopes at
≈ line 10031), 20 mm cells on the Sound tab (10 mm in tests), a stated limit of about 2.3–3 kHz from 8 cells per
wavelength (`sndLimit`, SOUND_REALISM § 3.1). That minmod is the most dissipative of the common TVD limiters (it sets
the slope to zero at every extremum, which flattens wave peaks) is textbook knowledge, **not sourced or measured here**:
the test in (a) below is what would establish it for this code.

**Proposed change.** (a) Measure the scheme's own amplitude loss per metre against frequency on a straight pipe with a
small pulse at 20 and 10 mm (cheap: one pipe, no engine) for minmod against van Leer and monotonised-central slopes;
keep the least lossy that stays free of overshoot on the shock-tube test. (b) Above the solver's limit, carry the tip's
source (the tip flow's high-frequency part from the collector, or the steepened-front model of § 2) through the
tailpipe and mufflers with the existing transfer matrices (linear, valid above the non-linear range per Knutsson's
Paper B). (c) Audio: render at the solver's own step, low-pass at the solver's limit before resampling to 48 kHz
(standard practice; no source opened).

### 12. Other items

- **Catalytic converters**: reactive (area change) and resistive (visco-thermal capillary) effects, two-port
  measurements (Lavrentjev, Rämmal, Tiikoja, SAE 2011-24-0219, abstract). Tool: the validation model treats the cat as
  plain pipe (round four A.2). Proposal: a capillary-duct resistance in the monolith (formula not read here).
- **Turbochargers**: measured as acoustic two-ports; transmission loss organised on a Helmholtz-number scale (Tiikoja,
  Rämmal, Åbom, Bodén, KTH, SAE 2011-01-1525, abstract). Tool: quasi-steady equivalent nozzle (≈ line 10432). Not a
  priority for the owner's naturally aspirated work.
- **Gas composition**: the solver already uses the engine's gas tables for γ and R (comments ≈ line 9997); no change.
- **Phone microphones**: before iOS 6 a high-pass made built-in and headset inputs of limited value below about 200 Hz;
  iOS 6 added a "measurement mode" that also disables automatic gain control; OS speech processing may otherwise be
  unavoidable; a meter must be calibrated against a qualified sound level meter (Pa per full scale) ("Acoustical
  measurements with smartphones", Acoustics Today, Summer 2017, p. 14,
  https://acousticstoday.org/issues/2017AT/2017Summer/files/basic-html/page14.html; author from the SignalScope maker).
  Tool: detects AGC as a level jump at steady speed (≈ line 13216). Proposal: ask for measurement mode, and a reference
  tone (Part 2) so a low-frequency correction can be applied.
- **Microphone position**: in a duct, 9 mm of probe position changed SPL by 8–10 dB near a pressure node (Idrees, MSc,
  Vaasa, 2023, https://osuva.uwasa.fi/bitstream/10024/16842/2/Uwasa_2023_Idrees_Muhammad-Danish.pdf, p. 2) — in-duct, but
  the lesson (mark the spot) holds for near-field tip recordings. Ground reflection is already modelled.

---

## Part 2. Cheap measurements the owner could make (other than exhaust recordings)

1. **Exhaust gas temperature at two points** (a K-type probe through a welded bung or a clamp-on surface thermocouple,
   1–2 in from the head and just before the muffler), at idle and at a steady 2,500 RPM after warm-up. Sets the pipe
   heat-transfer multiplier (§ 5).
2. **Firing cylinder pressure on one cylinder at idle**, read at exhaust opening. It needs a sensor that sees a firing
   cycle (a spark plug with a built-in pressure sensor, or a sensor in a separate port); a transducer screwed into the
   plug hole in place of the plug gives a motoring trace and does not answer the question. Equipment cost is the obstacle;
   skip if not available. Settles whether the cylinder is above or below 1 bar at exhaust opening
   (§ 4, open problem b). Most valuable single number for the idle.
3. **Compression or leak-down test, all cylinders**, and if possible per-primary EGT at idle (a contact thermometer on
   each primary 2 in from the flange after 5 min). Sets the per-cylinder offsets (§ 4).
4. **Cam lift at the valve** every 10° with a dial indicator (or the cam card), and valve lash. Replaces the generic
   lift curve; exhaust opening rate shapes the pulse.
5. **Muffler insides**: overall and internal dimensions (a borescope through the inlet), perforate hole size and pattern,
   packing weight (weigh before and after repacking). Replaces generic layouts (§ 6).
6. **Bench impulse through each muffler**: a speaker playing a sine sweep into one end, phone at the other end, then the
   same with a straight pipe of equal length; the difference is an insertion loss at room temperature and no flow, to
   compare with the model at the same conditions.
7. **Phone calibration**: record a 1 kHz calibrator (or a 94 dB reference from a borrowed sound level meter) with the
   same app and settings, measurement mode on, AGC off; record a slow 20–200 Hz sweep from a full-range speaker next to a
   meter to get the phone's low-frequency roll-off.
8. **Cabin transfer**: speaker at the tailpipe playing a sweep, phone at the driver's head rest, doors shut, engine off.
   Gives the car's own tip-to-cabin filter (§ 8).
9. **Microphone spot**: a chalk mark at a fixed distance and angle from the tip, on the same surface, for every
   recording; note the ground (asphalt, concrete, grass).
10. **Idle speed trace** (OBD logger at 10 Hz or more): separates the engine's own speed hunting from the 6.5 Hz
    modulation in the recordings (round four A.8).

---

## Part 3. Looked for and not found, or not verified

- Peters, Hirschberg, Reijnen, Wijnands (J. Fluid Mech. 1993) and Munt (1977, 1990): not retrieved (publisher refused);
  no numbers used. Davies 1988 "Practical flow duct acoustics": not opened.
- Silva et al.: journal reference not verified (arXiv opened).
- Kuhn and Morfey (pipe-exit turbulence noise), Lighthill's and the low-Mach dipole laws from a primary source: not opened
  (the tool's existing Lighthill constants were not re-checked). Pass 2: U⁶ trend restated (Norton, Cargill, Donkin), a
  pressure-drop law with constant (Gordon, via English 2010); primary sources still not opened.
- Measured flow-noise law with constants for perforates in grazing flow (~~not found~~: whistle Strouhal range and
  levels found in pass 2; a broadband constant still open), and any measured glasspack rasp: not found.
- Ayadi et al. 2001 (rasp): abstract only; ~~authors partly garbled in the index page; volume not shown~~ (J. Sound Vib.
  244(1), 79–106: pass 2); full text still not retrieved.
- Measured exhaust-pulse amplitude variation against cycle-to-cycle combustion variation: not found (pass 2: qualitative
  misfire statements only).
- Yun and Mirsky; Heywood's COV–residual figures; measured idle cylinder pressure at exhaust opening: not opened or not
  found. (Pass 2: the idle pressure at exhaust opening derived from a measured heat release; a measured trace is still open.)
- Benson's valve boundary paper, Blair's discharge-coefficient maps, Caton and Heywood's port paper, Shayler's exhaust
  heat transfer: not opened in this round (the code's Caton–Heywood constants were not re-checked).
- ~~Effect of exhaust valve opening rate on high-frequency content: not found.~~ Partly closed in pass 2 (a maker's rule,
  US 5,647,310, no dB values).
- Measured X-pipe vs H-pipe order spectra; 180° headers and 8-into-1 collectors: no publication found.
- Generic tailpipe-to-cabin transfer function: not found (and argued not to exist in a useful form).
- Smartphone microphone accuracy papers on PMC / PubMed: blocked by a browser check, not retrieved.
- Huang, Ji, Li 2018 (three-pass with packing), Lee and Ih 2003, Rao and Munjal 1986, Elnady (KTH thesis): not retrieved
  or not opened.
- A motorcycle exhaust psychoacoustic index (Materials Today Proceedings, 2022): not retrieved.
- Public calibrated four-stroke exhaust recordings with geometry: not found.
- Blip / free-rev rates: ~~not searched again~~ searched in pass 2: one measured small single-cylinder rate and one forum
  report only; car and bike rates still open.

**Sources opened with content: 48** (plus 14 attempts refused or empty, listed above where they mattered).

---

## Follow-up 2026-11-23 pass 2

Reading and writing only; no solver, sound or CFD runs; small arithmetic only (shown). New data file:
`validation/sound-accuracy/followup_2026-11-23_p2.json` (README beside it). Tags: **verified** (read in the opened
source), **verified as restated** (read in a source that restates the original; the original not opened), **maker's
claim** (patent or service manual), **derived** (arithmetic shown), **unverified** (forum or not opened).

### Summary for the fabricator (this pass)

The biggest finding: **whether your idle is above or below atmospheric pressure when the exhaust valve opens is set
mainly by the idle manifold vacuum, and real engines sit right on the line.** The tool's in-cylinder physics checks out
against a measured engine; its default V8 simply idles at a deeper vacuum than a normal engine does. At pressures that
close to the pipe's, a 2–3 % difference in air between cylinders becomes a 10–30 % difference in the exhaust pulse.
That is a plausible source of the twin's missing idle throb, and of the "weak firings come out louder" problem.

| # | Change | Kind | Why (evidence) | Effort |
|---|---|---|---|---|
| P2-1 | **Ask for (or default to) a realistic idle vacuum, and show the cylinder pressure at exhaust opening next to it.** Normal warm idle: 18–22 inHg vacuum at sea level (27–40 kPa absolute, 3.9–5.8 psia); some normal engines read 15–17 inHg (44–51 kPa). The default V8 idles at 22 kPa absolute (23.4 inHg), deeper than that range, so its cylinder is at 0.77 bar when the valve opens. At 30–40 kPa the same physics gives about 0.75–1.45 bar. | rule change + needs an owner measurement (a vacuum gauge at idle, 5 min) | Idle-vacuum specs (Motor magazine; Suzuki and Mazda manuals, maker's claim). A measured 2.0 L engine at 40 kPa and 1,000 RPM gives 1.0–1.4 bar at 50° BBDC (derived). Cylinder pressure at exhaust opening divided by manifold pressure comes to 2.5–3.6; the model's 2.9 (twin) and 3.5 (V8) fall inside that range, so the model's physics agrees. | S |
| P2-2 | **Per-cylinder charge offset, sized from the throttle-body balance tolerance.** A bike's service limit is 1.33 kPa (10 mmHg) between throttle bodies at idle: 3–4 % of a 30–45 kPa idle. With the cylinder only 0.07–0.27 bar above the pipe at exhaust opening, ±2 % of charge moves the pulse's driving overpressure by ±10–31 %. That is the size of the missing half-order throb (envelope line 0.14–0.16 against the model's 0.04). The earlier "2–3 % adds only −35 to −45 dB lines" estimate (RESEARCH_ENGINE_NOISE item 5) was made at loads where the overpressure is large; at idle the same spread is amplified. | new feature (refines pass 1 item 3) | Yamaha R25 and FZ8 manuals (maker's claim); amplification derived (P2-1 section). | S–M |
| P2-3 | **Do not model the idle throb as alternating strong/weak cycles from the residual gas.** That alternation is published only for lean mixtures (λ ≈ 1.3); at stoichiometry no alternation was found. Stable spark ignition at low dilution has a COV of 2–4 % with uncorrelated (Gaussian) cycles. | rule change | Ford/ORNL patent US 5,921,221 (maker's claim, with test data); Havstad et al. 2010 (verified). | – |
| P2-4 | **Tip reflection with flow and heat: two concrete formulas.** (a) Low-Mach form, \|R\| ≈ [16 + (2M − 1)(ka)⁴] / [(ka)² + 4]², valid for ka < 1. (b) Hot gas raises the tip's radiation resistance by 10^(0.0008 ΔT): about 1.5× (ΔT 100 K) to 2.6× (ΔT 400 K) over the cold Levine–Schwinger value. So a hot tip lets more of the upper resonances out, which strengthens pass 1 item 1. Measured \|R\| with outflow rises slightly above 1 near Sr = ωa/U ≈ π, which is 600–1,000 Hz for 2–3 in (51–76 mm) tips at 30–80 m/s (derived). | rule change (in pass 1 item 1) | Hruška and Dlask 2021, restating Hirschberg and Hoeijmakers 2014; English 2010 (measured); Mahan, Cline and Jones 1984 (measured, ±1 dB). | S |
| P2-5 | **Flow noise from pressure drop: Gordon's law with a constant.** W = κ ΔP³ D² / (ρ² c³), κ = 2.5 × 10⁻⁴ (total power; ΔP is the drop across the element, D the duct diameter). It gives 65 dB (0.5 kPa) to 104 dB re 1 pW (10 kPa) for a 2.5 in (63.5 mm) pipe in hot gas (derived). The tool already computes ΔP(t) at every restriction, so the source can follow the pulse. Measured exponents run from 4 to 8 with frequency: use the law for the level and a spectrum peaking at St ≈ 1 (area ratio 2). | new feature (replaces the extrapolated fit, pass 1 § 2) | English 2010 thesis (verified as restated, within about 3 dB on orifices); Oldham 1987 and Nelson–Morfey exponents (4 below cut-on, 6 above). | M |
| P2-6 | **Perforate whistle as the first physical source above 2 kHz.** Grazing flow over perforate holes whistles at St = f d_h / U ≈ 0.2–0.35. That is 3–8 kHz for 3 mm (0.12 in) holes at 50–70 m/s (derived), and it raised the measured sound power about 20 dB above 2 kHz. More open area (8 → 20 %) added about 5 dB overall. Glasspacks and straight-throughs are where this fits. | new feature | Donkin 2024 (UKy thesis, measured, 6 perforates, M 0.10–0.28); Vanelderen et al. 2010 (a muffler whistling at 3.5 kHz). | M |
| P2-7 | **Engine data for the top end: broadband flow noise 2–5 kHz rises 65 → 75 dB from 3,000 to 4,500 RPM at full throttle, and stays flat at 35 % throttle** (4.3 L V6, full system, 0.5 m). Tailpipe jet noise was found to dominate above about 3,000 RPM on a 1.8 L car; Honda gives flow noise as SPL = n · 10 log V + m. Use the V6 numbers as the first validation of P2-5/P2-6 levels. | new check (validation case) | Selamet et al. 2004 (verified text); US 4,589,515 (maker's claim); Honda R&D 2001 (verified). | S |
| P2-8 | **A gentler exhaust opening ramp lowers high-frequency pulse noise.** One maker caps the opening acceleration at 70 % (range 60–90 %) of the closing acceleration and advances opening to keep the flow area. The tool's lift is a symmetric sin² (checked: `liftAt`, ≈ line 10247), so it cannot show this. Offer an asymmetric lift option, or take the cam card's lift table. | new feature (needs the owner's cam data, pass 1 Part 2 item 4) | US 5,647,310 (maker's claim; no dB in the text). | S–M |
| P2-9 | **Rasp check: add a waveform-skewness test** to the tip signal: crackle-type steepening when the skewness of dp/dt exceeds that of p and the latter is above 0.3. It is a cheap flag to use alongside pass 1's shock-distance check. | new check | Punekar, Avital and Li 2017 (verified; supersonic jets, so this transfer is an inference). | S |
| P2-10 | **Blip: no measured car or bike free-rev rates were found.** One measured single-cylinder engine (no flywheel) reached 399 rad/s² (about 3,800 RPM/s), and a forum report gives 4,600 RPM/s for a four. The tool's default V8 would rev at roughly 7,500 RPM/s (derived: 400 N m / 0.51 kg m² ≈ 780 rad/s²). So "too quick" may be right, but it is not proven. The fix is still a measurement: log RPM at 10 Hz or faster during the owner's next recorded blip. | needs an owner measurement | Cardoso et al. 2020 (verified); classiczcars forum (unverified). | S (owner) |

### P2-1. Cylinder pressure at exhaust opening at idle (gap 1)

**Measured inputs (verified).** Kamiński, Wendeker, Urbanowicz and Litak, "Combustion process in a spark ignition
engine: dynamics and noise level estimation", arXiv nlin/0312067, 2003 (https://arxiv.org/pdf/nlin/0312067): Holden
2.0 L MPFI four, bore 86 mm (3.39 in), crank radius 43 mm, rod 143 mm, CR 8.8, 1,000 RPM, intake 40 kPa; 10,000 cycles
per case; mean apparent heat release 270 / 237 / 181 J per cycle at 5 / 15 / 30° BTDC spark (computed by them with the
adiabatic first law, κ ≈ 1.4); heat-release noise-to-signal 13 / 17 / 25.5 %.

**Derived cylinder pressure at exhaust opening.** V_d = 0.4996 L per cylinder, V_c = 0.0640 L. Compression from
p_IVC = 0.35–0.40 bar, the measured heat release added at TDC, expansion with γ = 1.3–1.4 (the authors' own γ is 1.4,
so the apparent heat release is self-consistent with it):

| spark | Q (J) | p at BDC (bar) | p at 130° ATDC = 50° BBDC (bar) |
|---|---|---|---|
| 5° BTDC | 270 | 1.10–1.20 | 1.30–1.44 |
| 15° BTDC | 237 | 1.01–1.11 | 1.19–1.32 |
| 30° BTDC | 181 | 0.85–0.94 | 1.00–1.12 |

So p_EVO / p_IVC ≈ 2.5–3.6. A constant-volume burn understates the late burning of real idle combustion, which keeps
more pressure at exhaust opening; so these are low-side estimates. **Model check (verified from repo docs):** the
twin idle at 30.4 kPa gives 0.88 bar (ratio 2.9); the V8 at 22 kPa gives 0.77 bar (ratio 3.5) — inside the derived
range. The model is consistent; the open question is the idle manifold pressure.

**Idle vacuum in practice.** Motor magazine, "Mastering the basics — reading a vacuum gauge"
(https://www.motor.com/magazine-summary/mastering-the-basics-reading-a-vacuum-gauge/): 18–22 inHg at idle at sea level for
an engine in good condition, some normal engines 15–17, about 1 inHg less per 1,000 ft (305 m) (verified). Suzuki M13
manual: 59–73 kPa vacuum at idle, sea level (maker's claim, manualslib Suzuki Jimny p. 487). Mazda RX-8: 53.4–67.3 kPa
vacuum (maker's claim, manualslib p. 224). In absolute terms (derived): 27–51 kPa (3.9–7.4 psia). Taking 2.5–3.6 times
that: **0.67–1.8 bar at exhaust opening**. The boundary between "blowdown" and "backflow at exhaust opening" therefore
falls inside the normal idle range, near 28–40 kPa. A big-cam engine with low idle vacuum (higher MAP) is likely above;
a small-cam engine idling at 21–22 inHg may be below.

**Why it amplifies small differences (derived).** With the exhaust side at about 1.03 bar at opening, the blowdown is
driven by p_EVO − 1.03. A cylinder with ±2 % charge moves p_EVO by ±2 %. That is ±31 % of the overpressure at
p_EVO = 1.10, ±14 % at 1.20 and ±10 % at 1.30. Below 1.03 the sign reverses (backflow), and a weaker cylinder gives the
larger pressure difference, which is the model's "weak firings louder". The sign of p_EVO − p_exhaust is the switch.
The model's own perturbation table (SOUND_IRREGULARITY § 1) shows the same switch.

**Per-cylinder charge differences (maker's claim).** Yamaha YZF-R25 and FZ8 service manuals: throttle-body vacuum
difference at idle "should not exceed 1.33 kPa (10 mmHg)" (manualslib R25 p. 108, FZ8 p. 139). At 30–45 kPa idle, that
is 3–4.4 % of the charge, inside tolerance. Uneven-firing twins are known to need per-cylinder fuel control because
the intervals unbalance the cylinders (Cavina et al., SAE 2017-01-0610, abstract only, no numbers).

**Measured exhaust-pulse change with combustion (qualitative only).** Regular firings give pulses of "similar
amplitudes"; a misfire substantially modifies that cylinder's pulse (Ceccarani, Rebottini, Bettini, SAE 980518, V12,
abstract). Partial or full misfire reduces the pulse strength in the manifold (Cummins, US 6,243,641, maker's claim;
illustrative numbers only). Both are at loads where p_EVO is well above the pipe pressure, so they do not settle the
idle case.

**Alternating strong/weak cycles (gap 1, second half).** US 5,921,221 (Davis, Daw, Feldkamp, Hoard, Yuan, Connolly;
granted 1999; maker's claim with test data) restates Daw's model, m(i+1) = m(i)(1 − CE) F + (1 − F) MF + δMF(i) and
a(i+1) = a(i) − R CE m(i) F + (1 − F) AF (F the retained fraction, R ≈ 14.6). The period-2 bifurcation and alternating
low/high strokes appear as fuelling goes lean: the vehicle test was at LAMBSE ≈ 1.3 on a 4.6 L V8 at 400–700 RPM, and
there was no anti-correlation at stoichiometry. Havstad et al. (SAE 2010, OSTI 977228, verified): stable SI at low EGR
has an IMEP COV of 2–4 %, Gaussian; deterministic patterns appear only at 41–55 % EGR. Brown (PhD, Nottingham 2009,
verified): residual up to 0.35 at 1,000 RPM, 0.44 bar MAP and 42° overlap; overlap matters only above about 20°;
instability (COV > 10 %) reached about 15 % steady with large overlap. **Conclusion:** at a stoichiometric idle the
half-order throb is not residual-driven alternation. Fixed per-cylinder differences (P2-2) and the interval-dependent
wave state are the candidates; for a big-cam engine add the larger stochastic spread.

**Backflow during overlap:** Brown confirms backflow into the intake port at low manifold pressure with advanced
intake timing (qualitative, verified). Fox–Cheng–Heywood's formula was still not read.

**Validation.** (1) The owner's vacuum gauge at idle → set MAP → model p_EVO; if above 1.03 bar, check that a weak
firing now gives a quieter pulse. (2) A fixed 2–4 % charge offset on one cylinder of the twin; compare the cycle-locked
half-order envelope line with the recording's 0.14–0.16 (round four `half.py`).

### P2-2. Papers that pass 1 could not open (gap 2)

- **Peters, Hirschberg, Reijnen, Wijnands 1993; Munt 1977/1990:** still not opened (Cambridge Core redirect not
  allowed). What was found instead:
  - *Hirschberg and Hoeijmakers 2014* (JASA, as restated by Hruška and Dlask, "Revisiting the open-end reflection
    coefficient and turbulent losses in an organ pipe with low Mach number flow", Archives of Acoustics 46(2),
    197–204, 2021, doi:10.24425/aoa.2021.136575, https://czasopisma.pan.pl/Content/119917; verified as restated):
    \|R\| ≈ [16 + (2M − 1)(ka)⁴] / [(ka)² + 4]² (O(M²) dropped; the full form is in the paper; derived check: M = 0
    gives (4 − (ka)²)/(4 + (ka)²) ≈ 1 − (ka)²/2, Levine–Schwinger). Energy reflection R_E = ((1 − M)/(1 + M))² \|R\|²
    ≈ (1 − 4M) \|R\|². Ronneberger's damping ratio α₋/α₊ ≈ 1 + 6.7 M. Measured end correction 0.72 − 0.19 (ka)² times
    a, for one pipe (a = 28 mm, 1.10 in; M 0.005). Munt predicts \|R\| above 1 near Sr = ωa/U ≈ π (also Cargill).
  - *English, "A measurement based study of the acoustics of pipe systems with flow"*, PhD, ISVR Southampton, 2010
    (https://eprints.soton.ac.uk/198723/1/P2673.pdf; verified): with outflow at M = 0.047 / 0.094 / 0.143 the measured
    \|R\| exceeds 1; its peak lies at a Helmholtz number 27 / 20 / 16 % above Munt's and is 2.9–8.3 % larger than Munt's,
    depending on the edge; the energy reflection stays below 1 and falls with M. No flow: 0.25 % below Levine–Schwinger
    for ka 0.05–0.45. Formulas restated there: plane-wave limit ka < 1.84 √(1 − M²); Rienstra's low-Strouhal end
    correction 0.2554 a √(1 − M²); Dalmont's fit of Levine–Schwinger, δ = 0.6133 a [(1 + 0.044 x²)/(1 + 0.19 x²)
    − 0.02 sin²(2x)], x = ka < 1.5; flanged (Norris–Sheng) 0.8216 a [1 + 0.77 x²/(1 + 0.77 x)], ka < 3.5.
  - *Cargill, "The aeroacoustics of jet pipes and cascades"*, PhD, Leeds, 1981
    (https://etheses.whiterose.ac.uk/id/eprint/26089/1/755100.pdf; verified): with a full Kutta condition the incident
    energy goes partly into jet instability waves; without one \|R\| would rise to (1 + M)/(1 − M); with mean flow \|R\|
    first rises to a peak (Strouhal about 0.5 in his scaling) then falls, staying above the no-flow value; a contracting
    nozzle has R positive and below 1 (relevant to turned-down or necked tips). Hot low-Mach jets scale as U⁶ from
    density-gradient scattering (Morfey 1973, restated), not U⁸.
  - *Mahan, Cline, Jones, "A temperature correlation for the radiation resistance of a thick-walled circular duct
    exhausting a hot gas"*, JASA 75(1), 63–71, 1984 (author's copy
    https://vtechworks.lib.vt.edu/bitstreams/dff5bfeb-9036-476f-a567-b6690d700ce4/download; verified):
    log₁₀ Θ = 0.00080 ΔT − 0.508 + 1.960 log₁₀(k a₁), k at the exit gas temperature; Pyrex tube 74.6 mm (2.94 in) ID,
    exit gas 17–236 °C, 0.25 m/s, ka 0.45–1.0, fit ±1 dB; reactance shows no temperature trend; other data sets to
    1,000 °C (Fricker and Roberts). Derived: at ΔT = 0 the correlation gives 0.31 (ka)², close to Levine–Schwinger's
    (ka)²/4; the ratio to the cold value is 1.49 / 1.79 / 2.16 / 2.59 at ΔT = 100 / 200 / 300 / 400 K. Since
    \|R\| ≈ 1 − 2Θ at low ka, a hot tip loses about twice as much per reflection.
  - Masovic, Nijman, Rejlek, Höldrich, DAGA 2017 (https://pub.dega-akustik.de/DAGA_2017/data/articles/000142.pdf;
    verified): hot-jet directivity; refraction matters for ka > 0.2; up to about 7 dB downstream against upstream in an
    engine case, 1,500–5,500 RPM. Relevant to microphone placement behind the tip.
- **Davies 1988 "Practical flow duct acoustics":** not opened (no open copy found); English 2010 (his student's thesis)
  gives no Davies fits.
- **Kuhn and Morfey (pipe exit):** not opened. Restated in Norton's Adelaide thesis
  (https://drmc.library.adelaide.edu.au/dspace/bitstream/2440/21099/2/02whole.pdf; verified as restated): the radiated
  power from a 90° mitred bend at the exit rises roughly as U⁶ (exponent garbled in the OCR); in-pipe wall-pressure
  spectra scale as U³ and overall mean-square pressure as U⁴ (U⁵/U⁶ above the first cross mode for strong
  disturbances); pipe 72.5 mm (2.86 in) ID, M 0.22–0.50.
- **Nelson and Morfey (in-duct spoilers):** the framework, restated by Oldham, "Pressure based techniques for
  predicting regenerated noise levels", Proc. IoA 9(1), 21–28, 1987, and by Oldham and Waddington (IoA proceedings;
  both verified as restated): U⁴ below cut-on, U⁶ above; St = f d / U_c, U_c = U/σ; data below St = 1 deviate
  systematically. **The K(St) curve's constants are not legible in either copy.** Usable instead: Gordon's law (P2-5).
- **Kårekull (KTH 2015 thesis):** the record was found
  (https://www.dissertations.se/dissertation/59e1df9672/); its full text link was not fetchable (not on this session's
  allowlist).
- **Blair's discharge-coefficient maps:** abstracts only. Blair and Drouin, SAE 962527 (1996): inflow and outflow Cd
  measured at each valve of a 600 cc four-valve head; the traditional "ideal" Cd was substantially wrong in some
  conditions. Blair, Lau, Cartwright, Raghunathan, Mackey, SAE 952138 (1995): a corrected Cd method that matched CFD.
  No values. Old reference values: NACA Report 24 (1919,
  https://ntrs.nasa.gov/api/citations/19930091052/downloads/19930091052.pdf; verified, OCR): flow coefficient of a
  pair of 1.75 in (44.5 mm) valves 0.887 / 0.818 / 0.608 / 0.489 / 0.418 / 0.296 at L/D 0.029 / 0.114 / 0.286 / 0.429 /
  0.571 / 0.857; roughly independent of pressure drop below 1 psi (6.9 kPa), so not an outflow map at blowdown ratios.
  **Benson's valve boundary:** not found.
- **Bassett / Winterbone / Pearson junctions:** see RESEARCH_GASPATH_PARTS pass 2 (P3, P4); not repeated.

### P2-3. Valve opening rate and the top end (gap 3)

- **Opening-rate rule (maker's claim).** US 5,647,310: limiting the exhaust opening acceleration to 60–90 % (preferred
  70 %) of the closing acceleration, with the maximum about 20° BBDC and opening advanced to keep the time-area, cut the
  high-frequency exhaust pulsation noise "remarkably" near 2,000 RPM and above 3,500–4,000 RPM. The effect is marked at
  ratios of 0.9 or less; below 0.6 the exhaust loss grows. No dB values in the text. US 4,068,630 (staged or recessed
  valve, diesel) limits the blowdown rise the same way (qualitative). US 6,622,694: engine-brake noise correlates with
  peak manifold pressure (qualitative).
- **Tool today (checked):** `liftAt` is a symmetric sin² over the duration (≈ line 10247), and the measured flow-bench
  table is optional (`flowTab`). There is no asymmetric profile.
- **Where the energy above 2 kHz comes from (measured):**
  - Selamet, Kothamasu, Jones, Lim, "Effect of unequal Y-pipes on sound propagation in the exhaust system of
    V-engines", J. Sound Vib. 275, 151–175, 2004 (https://mae.osu.edu/sites/default/files/2021-12/J60.pdf; verified):
    a wideband 2–5 kHz component called subjectively significant; at full throttle it rises from about 65 to 75 dB
    between 3,000 and 4,500 RPM; at 35 % throttle it is flat or falls slightly. They attribute it to flow through
    internal elements and at the tip (not quantified).
  - US 4,589,515 (maker's claim): tip jet noise dominates above about 3,000 RPM on a 1.8 L car, pulsation noise below;
    tailpipe ID 39.5 mm (1.56 in).
  - Watanabe, Ishii, Akiyama, Honda R&D Tech. Review 13(1), 2001
    (https://www.jstage.jst.go.jp/article/hondatechnicalreview/13/1/13_2001_13_1_8/_supplement/_download/13_2001_13_1_8_1.pdf;
    verified): total = pulsation + flow noise; flow-noise SPL = n · 10 log V + m; narrowing a pipe raises flow noise;
    pulsating-noise prediction within ±2 dB.
  - Jones 1978 (pass 1 § 3): a small two-stroke's 0.4 m pipe was harmonic to about 6 kHz with no broadband hump — wave
    action, not flow.
  - Gaspar, Reif, Sridhar (IoA, small rotary engine; verified): 75 % of operating points above the linear-acoustic
    amplitude limit; the blowdown wave is a distorted half sine; the shock-formation point moves toward the port at
    high speed.

  **Reading (inference):** below about 3,000 RPM, or at part throttle, the top end of a real exhaust is mostly harmonic
  (steepened wave action); at high RPM under load it is broadband flow noise from restrictions, perforates and the tip
  jet. That is why P2-5/P2-6 are the first "physical" sources to add above the solver's limit, and pass 1's
  steepened-front extension is the second.

### P2-4. Rasp (gap 4)

- Ayadi et al., "Characterization of rasping noise in automotive engine exhaust ducts", **J. Sound Vib. 244(1),
  79–106, 2001** (index page https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/87069465; verified citation,
  abstract only). This closes pass 1's "volume not shown". The full text was not retrieved (ScienceDirect refused).
- Lee, Lee, Cha, "Analysis on the interactions of harmonics in exhaust pipes of automotive engines", J. Mech. Sci.
  Tech. 17(12), 1867–1875, 2003 (abstract, https://koreascience.or.kr/article/JAKO200311922064097.page; verified):
  nonlinearity from harmonic interaction in real exhaust pipes, detected with the bispectrum and bicoherence (quadratic
  phase coupling). The PDF was refused (robots), so no numbers.
- Okuda and Okumura (IoA, year not legible; verified): linear acoustics underestimates harmonic amplitudes compared with
  characteristics, more so with amplitude and pipe length; the temperature gradient has a very large effect.
- **A usable detector (inference from jet work):** Punekar, Avital, Li, JASA 141, EL567, 2017
  (https://qmro.qmul.ac.uk/xmlui/bitstream/123456789/24502/1/Avital%20Experimental%20investigation%20of%20nonlinear%202017%20Published.pdf;
  verified): crackle is present when the skewness of dp/dt exceeds the waveform skewness and the latter exceeds 0.3
  (crackle 0.65 / 0.71; screech 0.22 for dp/dt). Applying this to the tool's tip pressure, or to the owner's recording
  of a straight-through under a hard pull, is P2-9.
- No measured rasp levels, frequencies, or effects of pre-muffler length, perforate cores or resonator position were
  found. Still open.

### P2-5. Flow-noise source constants (gap 5)

- **Gordon's law** (P2-5 in the table): English 2010, eq. 4.21: "ΔP is the pressure drop across the spoiler, D is the
  duct diameter", κ = 2.5 × 10⁻⁴, W the total radiated power, within about 3 dB except one point (verified as
  restated; originals Gordon, JASA 43(5), 1041–1048, 1968, and 45(1), 214–223, 1969, not opened). Derived levels with
  ρ = 0.5 kg/m³, c = 550 m/s: 2.5 in (63.5 mm) pipe, ΔP 0.5 / 2 / 10 kPa → 64.5 / 82.9 / 103.8 dB re 1 pW; 2 in
  (50.8 mm), 2 kPa → 80.9 dB. Since W ∝ ΔP³, the source is strongly peaked on the pulse. **Caveat:** Gordon's data were
  at high speeds near a pipe exit, and English's tests were M < 0.1; exhaust restrictions see both.
- **Measured exponents and spectra** (English 2010, verified): area ratio 2: mean n ≈ 5.75 (6.2 at St 0.1, 4.8 at
  St 2), source spectrum peak St ≈ 1.12 (Hardin–Pope predict 0.9; St definition not given in the extracted text);
  area ratios 3 and 4: n from 4 or 5.5 at low ka up to 7.4–7.8 at ka = 1.48. Expansion chamber with flow: 5.5 dB above
  the no-flow prediction at 1,010 Hz (M = 0.033).
- **Pipe-exit jet** (Donkin, "Measurement and simulation of aeroacoustic sources generated by elementary muffler
  components", MEng thesis, Univ. Kentucky, 2024,
  https://uknowledge.uky.edu/cgi/viewcontent.cgi?article=1238&context=me_etds; verified): pipes 18.9 / 25.3 / 38.0 /
  47.5 mm ID (0.74 / 1.00 / 1.50 / 1.87 in); dipole U⁶ below about M 0.2, quadrupole U⁸ at M 0.3–0.45; VDI 3733 within
  about 5 dB at M 0.1–0.2; no Lighthill constant reported. **Tool today (checked):** `jetPower` is Lighthill U⁸ with
  K = 6 × 10⁻⁵ and Hoch's density exponent (≈ line 12890). At tailpipe Mach numbers (0.1–0.3) the measured trend and
  Morfey's hot-jet law (P2-2) are U⁶, so the tool's U⁸ likely underestimates jet noise at idle and low RPM relative to
  high RPM (inference; no constant for a U⁶ term was found).
- **Perforates** (Donkin 2024, verified): six perforates, holes 0.8–4.7 mm (0.03–0.19 in), 2–45 % open, M 0.10–0.28;
  whistle at St = f d_h / U₀ ≈ 0.2–0.35; perf 1 (4.7 mm, 6 %) at 2–3 kHz below 50 m/s and 3–4 kHz at 60–70 m/s;
  whistles raise SWL about 20 dB above 2 kHz (below 50 m/s, five of six); 45 % open raises it 10–20 dB above 40 m/s;
  8 → 20 % open (3 mm holes) widens the band and adds about 5 dB overall; an expansion chamber rises about 10 dB above
  45 m/s at 0.8–1 kHz and above 2 kHz. Derived whistle bands: 3 mm holes, 30 / 50 / 70 / 100 m/s → 2.0–3.5 /
  3.3–5.8 / 4.7–8.2 / 6.7–11.7 kHz.
- **Whole mufflers with flow** (Vanelderen, De Roeck, Vandeun, Mattheys, Sas, Desmet, ISMA 2010,
  https://lirias.kuleuven.be/bitstream/handle/123456789/283084/isma2010_0575.pdf; verified): broadband sources at
  M 0.1–0.3, larger downstream, sharp edges louder, absorbent and baffles quieter, one muffler whistling near 3.5 kHz.
  No levels in the text. Abosrea and Elnady, SAE 2017-01-1795 (abstract): scaling laws for orifices, pipes and open
  ends inside a two-port muffler model, compared with measurements; no numbers.

### P2-6. Transients (gap 6)

- **Measured free acceleration:** Cardoso, Amaro, Fael, "Inertial dynamometer for Shell Eco-marathon engine:
  validation", KnE Engineering (ICEUBI2019), 2020
  (https://knepublishing.com/index.php/KnE-Engineering/article/download/7091/12765; verified): Honda GX160 single;
  engine internal inertia 0.01486 kg m², peak free acceleration 398.9 rad/s² at 3,256 RPM (derived about 3,800 RPM/s);
  with a 0.0745 kg m² flywheel 18.95 rad/s². No deceleration rate. Forum report (unverified): a four-cylinder free-rev
  3,400 → 5,200 RPM in 389 ms, 4,600 RPM/s (classiczcars.com thread 17167).
- **Tool today (checked):** `SND_B` J = 0.255 kg m² per 2.5 L (0.51 for 5.0 L); throttle 0.10 s; manifold fill
  1.45 × displacement. Derived rate for a 5.0 L V8 at about 400 N m net: 780 rad/s² ≈ 7,500 RPM/s, about twice the two
  measured rates above. Those come from much smaller engines, so this is not a contradiction, only a reason to measure.
- **Driver pedal rates:** not found (NHTSA 812058 and SAE 2025-01-8675 give none in the text).
- **Afterfire (maker's claims):** US 4,098,241: closed-throttle deceleration makes the mixture too rich to fire, the
  unburned mixture meets injected air and ignites explosively in the converter, and a sonic blast leaves the tip. US
  5,425,233: spark-ignited exhaust afterburning needs H₂ above 3–5 % (typically 6 %) and O₂ at least 6 % by volume; a
  steady flame formed within 1 s. US 12,247,512: residual fuel and air burn in the manifold by auto-ignition on hot
  walls, with burn duration log-linear in 1/T_wall (no constants). **No measured pop amplitudes were found.**
  RESEARCH_LOUDNESS_AND_DRONE (+20 dB on an overrun map) is still the only level.
- **Proposal:** keep the blip physics; add an optional "pops" event on the fuel-cut branch only when the user enables
  an overrun map. Make it a short broadband impulse injected at the collector, with a rate rising with exhaust gas
  temperature, and say plainly that its level is uncalibrated.

### P2-7. Open recordings (gap 7)

Nothing new with geometry. Found and rejected: a 19 h engine-sound dataset (Doerfler, Hugging Face, CC BY-NC 4.0) that
is **synthetic** ("all audio samples are synthetically generated"), and a muffler paper on Zenodo (Devarshi and
Hargude 2017, CC BY 4.0) with no data files. The best validation case with full geometry stays Selamet et al. 2004
(4.3 L V6, P2-7 and RESEARCH_GASPATH_PARTS P1), which publishes broadband 2–5 kHz levels as well as orders.

### Could not verify (updated list for this brief)

- ~~Ayadi et al. 2001: volume not shown~~ (J. Sound Vib. 244(1), 79–106, pass 2); full text still not retrieved.
- Peters et al. 1993 and Munt 1977/1990: still not opened; ~~no reflection-with-flow numbers~~ (Hirschberg–Hoeijmakers
  formula, English's measured |R| > 1 and Mahan's hot-gas correlation, pass 2).
- Davies 1988: not opened. Kuhn and Morfey: restated only (U⁶ trend, no constant). Nelson–Morfey K(St) constants: not
  legible; ~~no flow-noise constant~~ (Gordon κ = 2.5 × 10⁻⁴, pass 2).
- ~~Measured flow-noise law for perforates~~ (whistle St 0.2–0.35 and levels, pass 2); perforate broadband constant and
  any measured glasspack: open.
- ~~Effect of exhaust valve opening rate on high-frequency content: not found~~ (one maker's rule, no dB; pass 2).
  Benson's valve boundary, Blair's Cd values (abstracts only), Caton–Heywood, Shayler: open.
- ~~Measured idle cylinder pressure at exhaust opening: not found~~ (partly: derived from measured heat release, pass 2).
  A directly measured idle pressure trace and a measured idle exhaust-port trace: still open. Yun–Mirsky,
  Fox–Cheng–Heywood formula, Heywood's COV–residual figures: open.
- Measured exhaust-pulse amplitude against IMEP, cycle by cycle: still open (qualitative misfire statements only).
- Rasp levels and frequencies; effect of pre-muffler length, perforate cores, resonator placement: open.
- Free-rev rates for cars and bikes by inertia; pedal application rates; pop and crackle amplitudes: open.
- Public calibrated four-stroke recordings with geometry: still not found.
- Not retrieved this pass: scispace (allowlist), Cambridge Core (allowlist), ScienceDirect (2, client error),
  ResearchGate (client error), koreascience PDF (robots), DiVA (Hahlin thesis, robots unreachable twice), OAKTrust
  (client error), KTH DiVA Kårekull (allowlist), USPTO PDF of 5,921,221 (empty; Google Patents used instead).

### Sources opened in pass 2

Opened with content: about 76, of which about 40 had usable numbers or statements; the ones cited above carry their URL. Others
opened with nothing usable for this brief: SAE abstracts 2014-01-0026, 2003-01-1655, 2006-01-2575, 971872, 2003-01-1645,
2019-01-1171, 932751, 2003-32-0040, 971060, 2025-01-8675; OSTI 220572, 625855, 1756265 (abstracts); Green and Daw
ORNL–Ford CRADA report 2003 (30 % RMS reduction near the lean limit, no idle numbers); Wang, Ma, Zhao (Brunel, two-stroke
valve study; at its latest EVO the simulation alternated strong and weak cycles); Darmstadt engine (motored, 0.95 bar);
Wu 2013 (MTU); Öberg and Eriksson SAE 2006-01-0660; Larimore et al. 2015; Connolly 1992 thesis record; Moezer et al.
2026; US 4,302,815; Belt 2015 (autosafety); Cycle World 1973; autosport and hpacademy forums; NHTSA 812058; Da Silva,
Mareze, Lenzi 2012; the Rienstra–Hirschberg book (re-opened, pp. 251–282, no flow-reflection text).
Web searches used: 36.
