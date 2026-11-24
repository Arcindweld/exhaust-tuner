# Mufflers and resonators: published test mufflers, packing, perforates and products (research, 2026-11-23)

Scope: measured muffler and resonator data that the tool's transfer matrices (Mufflers tab) and the wave solver can be
run against, plus the inputs a builder can actually specify (packing, perforated core, body size). Not repeated here:
the three-pass and Kirby pointers and the flow-noise review in docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md, the
untraceable cfm table in docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md, the shell-thickness COMSOL note in
docs/RESEARCH_TARGET_SOUNDS_2026-11-23.md. The data files are in validation/muffler-cases/ (12 cases + a packing table).

Rules kept: every number is from a source opened in this session (named beside it) or is marked **derived** (arithmetic
shown) or **read from figure** (digitised by eye, with a tolerance). Maker statements are marked **maker's claim**.
Lengths in mm and inches. No solver runs were made (machine rule); the tool's code was only read.

**Correction to an earlier note.** docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md § 6 gives Kirby's perforate hole as
5.3 mm and the friction velocity as 56.2 m/s. The paper (Kirby 2001, p. 26) says **3.5 mm (0.138 in) holes** and
**u\* = 2.56 m/s**; the earlier figures were text-extraction errors.

---

## Summary for the fabricator: what should change in the tool, ranked

| # | Change | Type | Why (evidence) | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **Run the side-branch cases C03 (Helmholtz) and C02 (extended inlet/outlet) through both the wave solver and the transfer matrices**, and report the gap before any fix. | new check | Measured TL of a 4,500 cm³ (275 in³) Helmholtz branch is about 15-20 dB at 0.85-0.9 of its tuning and 12 dB at 0.78 (Selamet et al. 1997). Round four found the solver's branch gives about 0.6 dB at 0.88 of tuning. These cases pin the defect down with no engine involved. | Puts a number on the known side-branch weakness | S |
| 2 | **Rebuild the three-pass in the wave solver as three perforated tubes opening into one shared middle cavity, with two end chambers**, not as two closed stubs. Validate against C05 and C06. | new feature | Dickey, Selamet and Novak (1998) did exactly this in a 1-D time-domain finite-difference solver (the same family as the tool's) with a lumped momentum equation for each row of holes, and matched a measured three-pass to about 1 kHz (resonance 455 Hz, 47 dB). | Replaces the stub; the three-pass gets its real 240-460 Hz resonance and domes | L |
| 3 | **Glasspack preset: louvered core with low open area** (about 2-4 %, effective hole 2.3-3.0 mm (0.09-0.12 in), wall about 1 mm (0.04 in)), real body sizes, instead of the 10 % round-hole default. | rule change + new data | Two production louver samples measured 2.2 % and 3.8 % open area (Dickey et al. 2001). On one packed shell, changing the core from 25.7 % to 8.4 % open area and 2.49 to 4.98 mm holes cut the TL at 3 kHz from about 27 dB to about 13 dB (Lee and Selamet 2006, read from figure). Open area is the brightness lever, not packing alone. | Directly attacks "glasspack too dark above 1 kHz" | S |
| 4 | **Packing input by fibre type as well as density**, with a resistivity table, and a ± band when the fibre is unknown. | new data | At about the same density, measured flow resistivity runs from 4,896 Pa·s/m² (texturized roving, 100 kg/m³) to 30,716 (E-glass, 120 kg/m³): six times apart (Selamet et al. 2003; Kirby 2001). The tool's fit gives 6,679 at 120 kg/m³ (derived). Fibre diameter explains it (derived from a fibre-radius formula, § 2). | Stops one density number standing for every product | S |
| 5 | **Flag when the packing model runs below its fitted range in hot gas** (ρ₀ f / R < 0.01). | new check | Kirby (2014) shows Delany-Bazley-type fits give non-physical density below 0.01. Hot (600 °C / 1,112 °F) gas and 100 kg/m³ packing fall below 0.01 under about 255 Hz; 200 kg/m³ under about 900 Hz (derived, § 2). | Honest error bars where the packing model is extrapolated | S |
| 6 | **Perforate constants from measurement**: fibre-backed resistance and end correction (Lee, Selamet and Huff 2006, 11 plates), grazing-flow resistance (Kirby 2001 eq. 47; Dickey 2001 eq. 21), and compare with the tool's 0.006 + Rao-Munjal term. | new data | Against fibre the measured hole resistance is 4-17 times the bare-plate value and the end-correction coefficient 0.40-0.78 (Table III). | Better packed-can and resonator peaks | M |
| 7 | **High-level warning on resonators and perforates.** | new check | Measured exhaust levels at a production V6: 164-166 dB at the resonator inlet, 154-161 dB at the muffler inlet; orifices turn non-linear from 120-130 dB; computed resonator TL can fall 10 dB or more at high level (Dickey et al. 1998, 2000). | Stops over-promising narrow-band fixes | S |
| 8 | **Worn-packing option with a measured floor.** | new feature | A void under 10 % of the packing volume cost at most 2 dB of a 38.2 dB peak and nothing below 250 Hz (Selamet et al. 2006). | Lets the owner hear a tired can without inventing numbers | S |
| 9 | **Plane-wave limit rules for chambers**: number of clean TL domes ≈ 2.44 × l/d; chambers with l/d < 0.41 have no complete dome. | new check | Selamet and Radavich 1997, eq. 28, confirmed on nine chambers. | Warns when a short fat can is outside the model | S |
| 10 | **Measure the owner's own mufflers' insides** (core OD and wall, louver or hole size and pitch, open area, packing mass, body inside size) and a bench sweep. | needs an owner measurement | No maker publishes core porosity, louver geometry or packing mass (§ 4). | Replaces generic insides | owner |

What would diagnose what: C03/C02 the side-branch defect; C04/C10 the perforate model; C07/C08/C09 the packing model;
C05/C06 the three-pass layout; C12 the back-pressure row. Recommended order and tolerances: § 7.

---

## 1. Published test mufflers with measured TL

All are laboratory tests at room temperature in impedance tubes (two-microphone or impulse method, anechoic end), with
no flow unless stated. Most are from the Ohio State University group (Selamet and co-workers), whose author copies are
on the university's site; the index of those files was scanned (about 70 papers) and the relevant ones read. Every
dimension is in the case files; the essentials are here.

### 1.1 Simple expansion chambers (C01)
Selamet and Radavich, J. Sound Vib. 201 (1997) 407-426 (Table 1, Figs. 3-18). Pipe 48.59 mm (1.913 in), chamber
153.18 mm (6.031 in), area ratio 9.938; nine lengths 31.4-540.0 mm (1.24-21.26 in), l/d 0.205-3.525.
- 1-D theory peak 14.0 dB (derived: 10 log₁₀(1 + ¼(m − 1/m)²)). For l/d 3.525 the measured domes repeat every
  c/2l = 318 Hz (derived, c 343.7 m/s) at 13-15 dB up to about 1.5 kHz, then rise above 1-D to about 20 dB by 2.4 kHz
  and peak near 2.7 kHz at the first radial mode (2,737 Hz stated) (read from figure).
- For l/d 0.205 the measured TL bears little resemblance to 1-D theory (stated).
- Rule (stated): complete 1-D domes ≈ 2.440 × l/d before higher modes take over; below l/d 0.41 there is none.

### 1.2 Extended inlet and outlet (C02)
Selamet and Ji, J. Sound Vib. 223 (1999) 197-212. Chamber 153.2 mm (6.03 in) × 282.3 mm (11.11 in), pipes 48.6 mm
(1.91 in), c 346.1 m/s. The plain chamber has troughs at 618, 1,236, 1,854 and 2,471 Hz (stated). With the inlet
extended 131 mm (5.16 in, about l/2) and the outlet 61 mm (2.40 in, about l/4), the first two troughs are filled and
the measured TL stays about 18-28 dB from 400 to 2,200 Hz, with a peak about 37 dB near 1.2 kHz (read from figure,
±3 dB). The authors' 1-D model needed an end correction of 0.6 a (14.6 mm, 0.57 in) per extension for the short
extensions (stated). These pockets are closed quarter-wave side branches in the solver's terms.

### 1.3 Helmholtz side branch (C03)
Selamet, Radavich, Dickey and Novak, J. Acoust. Soc. Am. 101 (1997) 41-51. Main pipe 48.59 mm (1.913 in), neck
40.44 mm (1.592 in) × 85 mm (3.35 in), volume 4,500 cm³ (274.6 in³) in eight shapes from 260.8 mm diameter ×
84.2 mm long (10.27 × 3.32 in) to 62.1 × 1,485.7 mm (2.44 × 58.49 in).
- Measured resonance (read from Fig. 11, ±2 Hz): about 91, 92, 90, 88 Hz for cavity l/d 0.32-2.77, then 82, 76, 67
  and 51 Hz for l/d 5.47, 8.01, 12.43, 23.92: a long thin cavity acts as a distributed (1-D axial) volume.
- Measured TL for l/d 1.59 (read from figure): about 9, 12, 18, 38, 20, 16, 13 dB at 60, 70, 80, 89, 100, 110,
  120 Hz. The off-tuning attenuation is what round four's solver branch misses.
- 1-D axial with Ingard's end correction agrees with 2-D above cavity l/d 0.1 (stated). Lumped estimate 85-91 Hz
  (derived, two end-correction choices).

### 1.4 Concentric-tube resonators (C04)
Dickey, Selamet and Novak, J. Sound Vib. 211 (1998) 435-448, Table 2 (the Sullivan and Crocker "short" and "long"
geometries). Long: perforated 257.2 mm (10.13 in), pipe 50.8 mm (2.00 in), shell 101.5 mm (4.00 in), wall 0.79 mm
(0.031 in), open area 2.0 %, holes 2.49 mm (0.098 in). Measured TL (read from figure): dome about 8 dB at 350 Hz, near
zero at 690 Hz, about 11 dB at 1.1 kHz, peaks of about 14.5, 25 and 23.5 dB at about 1,440, 2,020 and 2,720 Hz. Short:
66.7 mm (2.63 in) long, shell 76.2 mm (3.00 in), 3.7 % open area.

### 1.5 Three-pass mufflers (C05, C06)
- **Selamet, Easwaran and Falkowski, J. Acoust. Soc. Am. 105 (1999) 1548-1562** (dimensions chosen to copy a production
  muffler). Shell 165.1 mm (6.50 in); three tubes 48.9 mm (1.93 in) ID, 0.8 mm (0.031 in) wall; perforated 274.3 mm
  (10.80 in) with 27.9 mm (1.10 in) plain each side; end cavities 150 and 102 mm (5.91, 4.02 in); baffles 12.7 mm
  (0.50 in); 448 holes of 2.34 mm (0.092 in) per tube, 4.5 % open; c 343.7 m/s. Measured TL (read from figure): about
  12.5 dB at 100 Hz, 22 at 190, **33 dB at about 245 Hz**, 4 at about 308, a 14 dB dome at about 410, 1.5 at about 610,
  18.5 at 800, 25 at about 975 Hz. 1-D theory good to about 900 Hz (stated). Their perforate impedance:
  z = [6×10⁻³ + i k₀ (t + 0.75 d_h)] / σ (eq. 68).
- **Dickey, Selamet and Novak 1998** (second three-pass): tubes 50.8 mm (2.00 in) OD, 0.8 mm wall; casing 165.1 mm
  (6.50 in) ID; central cavity 255 mm (10.04 in); baffles 12.7 mm; end volumes 831 and 892 cm³ (50.7, 54.4 in³);
  400 holes of 2.49 mm per tube, 4.8 % open. Measured (read from figure): **resonance about 455 Hz at about 47 dB**,
  troughs about 375 and 820 Hz, domes about 18 dB (250-300 Hz) and 13 dB (about 630 Hz). Their 1-D time-domain
  finite-difference model matched to about 1 kHz. The same shell as a **two-pass cross-flow** (pass tube out, tube ends
  sealed) gave a 15 dB first dome and a trough at about 674 Hz (c/2l, stated), 1-D valid to about 900 Hz.
- The end chambers act as Helmholtz resonators whose neck is lengthened by the perforated section (stated, Dickey
  1998); computed: lowering open area from 5 % to 1 % lowers that resonance and its peak.
- Not opened: Ji and Selamet's BEM three-pass paper (Noise Control Eng. J. 2000; scanned copy J41 on the same site,
  not read); Huang, Ji and Li 2018 (three-pass with packing).

### 1.6 Reverse-flow chambers
Selamet and Ji, J. Acoust. Soc. Am. 104 (1998) 2867-2877 (opened): analytical and BEM only, using the C01 chamber
sizes; the short reversing chamber shows no likeness to 1-D theory, and a 90° outlet offset behaves like a side-branch
resonator. **No measured TL** in that paper. Denia, Antebas, Selamet and Pedrosa 2011 (dissipative reversing chamber,
J83 on the site) was scanned only: it has two mentions of experiment and was not read in detail.

### 1.7 Packed (dissipative) silencers (C07, C08, C09)
- **Kirby, J. Sound Vib. 243 (2001) 403-426.** Airway 74 mm (2.91 in). Silencer A 315 mm (12.40 in) × 152.4 mm
  (6.00 in) E-glass; B 330 × 203.2 mm (12.99 × 8.00 in) E-glass; C 450 × 152.4 mm (17.72 × 6.00 in) A-glass. Packing
  120 kg/m³ (7.5 lb/ft³): E-glass 30,716, A-glass 5,976 Pa·s/m², material porosity 0.952. Perforate 1 mm (0.039 in)
  wall, 3.5 mm (0.138 in) holes, 26.3 % open. M 0 and 0.15 (u\* 2.56 m/s). Silencer A measured (read from figure,
  ±2 dB): M 0: about 6, 16, 25, 31, 37, 37, 32 dB at 250, 500, 750, 1,000, 1,150, 1,500, 2,000 Hz. M 0.15: about 5, 13,
  19, 23, 27, 26 dB at 250-1,500 Hz (3-8 dB lower in the mid band). The 1-D model without the perforate keeps rising
  to about 44 dB at 2 kHz; the measurement turns down above about 1.5 kHz (reliable 150-1,500 Hz, author).
- **Lee and Selamet, J. Acoust. Soc. Am. 120 (2006) 3706-3713.** One shell 164.4 mm (6.47 in) × 257.2 mm (10.13 in),
  core 49.0 mm (1.93 in) ID, 0.9 mm (0.035 in) wall; four cores (8.4 or 25.7 % open; 2.49 or 4.98 mm (0.098 or
  0.196 in) holes); empty, 100 and 200 kg/m³ texturized roving. Measured (read from figure, ±2-4 dB): empty cores give
  16 dB domes with troughs near 660 and 1,330 Hz; at 100 kg/m³ the 8.4 % / 2.49 mm core peaks about 37.5 dB near
  1.45 kHz and falls to about 18 dB at 3 kHz; the 25.7 % / 2.49 mm core peaks about 40 dB near 1.9 kHz and keeps about
  27 dB at 3 kHz; the 8.4 % / 4.98 mm core has only about 13 dB at 3 kHz. At 200 kg/m³ peaks rise to about 52 dB
  (950 Hz, 8.4 %) and 63 dB (1.3 kHz, 25.7 %). Stated: denser packing raises the peak and moves it lower; hole size
  matters more at low open area.
- **Voids** (Selamet, Xu, Lee and Huff, Int. J. Vehicle Noise and Vibration 2 (2006) 357-372, scanned; conclusions
  read from the page image): a void under 10 % of the packing volume cost at most 2 dB of a 38.2 dB peak, wherever
  placed; below 250 Hz negligible.
- Further OSU dissipative/hybrid papers with measured data, scanned but **not extracted**: Selamet, Lee and Huff 2003
  (hybrid silencers, J. Sound Vib. 262, 509-527: shells 101.0 and 164.4 mm (3.98, 6.47 in), 257.2 mm long, 8 % core);
  Selamet, Xu, Lee and Huff 2005 (with inlet/outlet extensions); Lee and Selamet 2003 SAE 2003-01-1643 (coupled
  dissipative and reactive). Their geometry is in the same family as C08.

### 1.8 Plug mufflers
No plug muffler with measured TL was found in the opened papers. The tool's plug model follows Munjal 1987 (already in
the code). Not found.

---

## 2. Packing (absorbent) data a builder can map to products

**Measured flow resistivity** (validation/muffler-cases/absorbent_materials.csv):

| Material | Fibre | Density | Resistivity (Pa·s/m²) | Source |
|---|---|---|---|---|
| Texturized E-glass roving (Owens Corning) | 24 µm mean | 100 kg/m³ (6.2 lb/ft³) | 4,896 | Selamet et al. 2003 (verified) |
| same | same | 200 kg/m³ (12.5 lb/ft³) | 17,378 | same |
| E-glass | not stated | 120 kg/m³ (7.5 lb/ft³) | 30,716 | Kirby 2001 (verified) |
| A-glass | not stated | 120 kg/m³ | 5,976 | Kirby 2001 (verified) |
| Tool's fit 1.316 ρ^1.782 | (roving) | 120 kg/m³ | 6,679 | derived from web/index.html `packR` |

- **Fibre diameter matters as much as density** (derived). The fibre-radius formula for fibreglass,
  σ = 3.2 η (1 − ε)^1.42 / a² (Cox and D'Antonio, as restated on Arup's help page; solidity 1 − ε = bulk density /
  2,540 kg/m³ assumed), gives 4,138 at 24 µm and 100 kg/m³ (15 % under the measured 4,896), 11,071 at 200 kg/m³ (36 %
  under), and **29,422 for 9 µm fibre at 100 kg/m³**, close to Kirby's E-glass. Fine continuous E-glass or basalt
  (roving filaments are often 9-17 µm; Mafic lists 9 and 17 µm basalt rovings, product titles only, not read further)
  can be several times more resistive than texturized roving at the same g/L. **Unverified**: the fibre diameter of any
  muffler-maker's packing.
- **Impedance fits in use.** The tool's fibre impedance and wavenumber constants (0.09534, 0.754; 0.08504, 0.732;
  0.16, 0.577; 0.18897, 0.595 in X = ρ₀f/R) are exactly Nice's fit for texturized roving in Selamet et al. 2003
  (eqs. 22-23: 0.0855, 0.0765, 0.1472, 0.1734 in f/R, with ρ₀ = 1.1555 kg/m³ folded in) (derived: 0.0855 × 1.1555^0.754
  = 0.0953 etc.). Lee, Selamet and Huff 2006 measured another set for the same material type (Table I: 100 kg/m³
  a₁..b₄ = 33.20, 0.7523, 28.32, 0.6512, 39.20, 0.6841, 38.39, 0.6285; 200 kg/m³ = 25.69, 0.5523, 71.97, 0.7072, 56.03,
  0.6304, 62.05, 0.5980, in f directly, 100-3,200 Hz). Kirby 2001 Table 2 gives an eight-coefficient set with tortuosity
  for E- and A-glass.
- **Validity.** Kirby (Applied Acoustics 86, 2014) shows Delany-Bazley-type fits give a negative real equivalent
  density below ρ₀f/σ = 0.01, and that the Miki and Komatsu "fixes" are worse; he points to Mechel's low-range
  equation, Allard-Champoux, Kirby-Cummings 1999 or Wilson's relaxation model instead. Kirby's text lists the
  Delany-Bazley coefficients as 0.189/0.595, 0.089/0.7, 0.057/0.754, 0.087/0.732; the widely quoted wavenumber
  coefficient is 0.0978, so his "0.089" may be a misprint: **not resolved** (the 1970 original was not opened).
  Mechel's and Allard-Champoux's coefficients: **not retrieved**.
- **Hot gas** (derived). At 600 °C (1,112 °F), ρ₀ = 0.404 kg/m³ and viscosity 2.11 × the 20 °C value (Sutherland), so
  the resistivity the tool uses (R × μ(T)/μ(293 K)) is about 10,300 for 100 kg/m³ texturized roving: ρ₀f/R < 0.01 below
  about **255 Hz**; for 200 kg/m³ below about **907 Hz**; for a fine E-glass like Kirby's below about **1.6 kHz**. The
  tool has an `xRange` flag in `calcAbsorb`; this round did not check where it is shown.
- **Filling densities in practice.** A silencer-filling patent (US 7,077,922, text on the USPTO server; it names
  Owens Corning's ADVANTEX roving) gives 80-200 g/L, preferably about 100 g/L (patent statement). Kirby used 120 kg/m³;
  OSU and Škoda's prototype 100 kg/m³ (Lee et al. 2005). A UK motorsport supplier says a 24 × 6 in (610 × 152 mm)
  silencer takes nearly 3 kg (6.6 lb) of basalt (maker's claim); if round with a 2.5 in (63.5 mm) core that is about
  **326 g/L** (derived; 270 g/L if the core is ignored), far denser than the lab tests.
- **Degradation and blow-out.** Measured: voids under 10 % of the volume cost ≤ 2 dB (Selamet et al. 2006). Huff
  (SAE 2005-01-2367) tested large radial and axial density variations and voids in straight-through silencers (abstract
  only; numbers not seen). Cofer, Bielert and Kullmann (SAE 1999-01-1655) compared Advantex, standard E-glass and basalt
  wool for blow-out, thermal shock and weight loss (abstract only). The filling patent describes disintegrating winding
  yarn letting the wool "spring out" (patent statement). FMF advises repacking every 10-30 riding hours (maker's claim,
  no dB figure). **No measured dB-vs-hours data found.**

---

## 3. Perforated cores

- **Open area of real cores.** Dickey, Selamet and Ciray (J. Acoust. Soc. Am. 110, 2001, Table I) measured two
  production muffler louvers: effective diameter 2.97 mm (0.117 in), 1.0 mm (0.039 in) metal, 3.83 % open; and
  2.25 mm (0.089 in), 1.0 mm, 2.18 % open (wall "nominal" for louvers). Lab perforates in the papers: 2.0-4.8 %
  (multi-pass, resonators), 8.4-25.7 % (packed), 26.3 % (Kirby), 40 % with 5 mm (0.197 in) holes (Škoda prototype).
  No maker of exhaust perforated tube publishing hole size and open area was found (Vibrant, MagnaFlow, Pypes pages
  say "perforated" only).
- **Measured hole impedance in air and against fibre (no flow).** ζ_h = R + i k₀ (t_w + α d_h); perforate = ζ_h / σ
  (Lee, Selamet and Huff 2006, eqs. 3-6). Table III (11 plates, 2.49 and 4.98 mm holes, 0.8 and 1.6 mm walls,
  2.1-25.2 % open): R in air 0.0044-0.0084 (the classic 0.006 sits in this range); against 100 kg/m³ fibre 0.023-0.047;
  200 kg/m³ 0.036-0.093. α in air 0.11-0.54, falling with open area; against fibre 0.40-0.78. All rows are in C10.
  The tool uses 0.006 resistance and 0.425 d_h (1 + Z_m k_m / Z₀k₀) F(σ) for the fibre-backed end correction
  (Antebas eqs. 32-34) - **not compared numerically this round**; that is the S-M check in summary item 6.
- **With grazing flow.**
  - Kirby 2001 (eqs. 45-50, the Kirby and Cummings 1998 model): orifice resistance
    θ = (26.16 (t/d)^-0.169 − 20) u\*/c₀ − 0.6537 k₀d + (t/d)√(8k₀ν/c₀); reactance k₀(δ + t) with δ₀ = 0.849 d reduced
    by flow (eq. 49); fibre backing adds 0.425 d z_a Γ / ρ₀c₀. Uses the wall friction velocity u\*, not Mach.
  - Dickey et al. 2001 (circular orifice 2.49 mm, 0.91 mm wall, 2.1 %): R/(ρωd_p) = −0.32 + 9.57 u_τ/(ωd_p) for
    u_τ/(ωd_p) ≥ 0.05 (eq. 21); grazing flow 0-36.6 m/s (0-120 ft/s), u_τ to 1.6 m/s. At high flow the equivalent length
    drops by about one one-sided Rayleigh end correction (0.35 d_p for louver 1). Louver resistance is less
    flow-sensitive than the round hole.
  - Lee and Selamet (Noise Control Eng. J. 60(3), 2012): fibre-backed plates at M 0.05 and 0.1: resistance first falls at
    low flow then rises; end correction falls, most for small holes at high speed (stated).
  - The tool uses Rao and Munjal's 7.337×10⁻³ (1 + 72.23 M)/σ (Munjal 1987, already in the code). Rao-Munjal 1986,
    Lee and Ih 2003 and Elnady and Bodén originals: **not retrieved** (search budget ran out; no open copy found earlier).
- **High level (non-linear).** Orifice non-linearity from 120-130 dB without flow; measured levels on a 1992 3.0 L V6 at
  WOT: 167 to over 180 dB before the catalysts, 164-166 dB at the resonator inlet, 154-161 dB at the muffler inlet; mean
  gas temperature fell from about 825 K to 500 K (552 to 227 °C) from runner to muffler at 1,000 rpm (Dickey et al.
  1998). High-level resistance fit R[1] = −0.121 + 0.966 ρ U_p (Dickey et al. 2000, eq. 26; Sullivan's data within 5 %).
  Computed: 10 dB or more lost near a resonance at high level; at 160 dB one resonator's TL became broadband and under
  6 dB over much of the range (stated).

---

## 4. Commercial products: what makers publish, by construction type

The tool already carries a catalogue (web/index.html, lines about 7,910-7,990: Flowmaster chambered, Thrush glasspack,
MagnaFlow, Borla, Spintech and others). This round checked what makers publish about the insides.

| Type | Example (page opened) | What is published | Internal data that matters but is not published |
|---|---|---|---|
| Straight-through packed, round | MagnaFlow 14419 (JEGS listing): 4 in (101.6 mm) round body, 14 in (355.6 mm) case, 20 in (508 mm) overall, 3 in (76.2 mm) in/out, perforated stainless core with packing, stainless mesh wrap, 409 stainless | dimensions; "smooth, deep tone" (maker's claim) | core open area, hole size, packing type and mass. Derived: annulus only about 12.7 mm (0.50 in) thick minus wall |
| Straight-through packed, short race | Vibrant 1769 (Summit): 3 in (76.2 mm) in/out, 3.75 in (95.3 mm) round, 9 in (228.6 mm) long, 304 stainless, perforated straight-through core | dimensions | as above |
| Straight-through packed, oval | Pypes MVR44 (Summit): 3.5 in (88.9 mm) in/out, oval, 14 in (355.6 mm) case, perforated tube in stainless mesh, **basalt** packing, 409 stainless | dims, packing type | open area, density |
| "Resonator" (packed bottle) | Vibrant Ultra Quiet (JEGS): straight-through perforated core in multilayer absorption material; aimed at the "rifling" of 6- and 8-cylinder cars | descriptive only (maker's claim) | everything; it is a packed can, not a tuned Helmholtz |
| Glasspack | Thrush 24214 (already in tool): 4 in (101.6 mm) round × 23 in (584 mm) on 2.5 in (63.5 mm) | dims | louvered core, open area; Wikipedia's glasspack page says louver direction trades flow for muffling (no numbers) |
| Chambered | Flowmaster (already in tool): case sizes, chamber count in text, "Moderate/Aggressive" ratings (maker's claims) | case size, chamber count | baffle-hole sizes and positions |
| Custom / hybrid | Billy Boat product sheet: 18 or 20 gauge 304 cases, 14 gauge end plates, square perforated core, stainless mesh plus ceramic packing, internal dead-end Helmholtz tubes said to cancel drone | construction words, dyno table (maker's claims) | every dimension |
| Valved | none opened this round | - | - |

- No maker page opened gives a TL or dB curve, a core open area, or a packing mass. The only dB-type numbers are
  qualitative ratings.
- A trade article (Brake & Front End, no author or date) gives 700, 940 and 570 cfm at 20 in H₂O for three unnamed
  "Camaro mufflers" and stock back pressure of 3 to 16 in Hg at 200-300 cfm: **no lab or brand named, unusable**, like
  the cfm table already rejected.

---

## 5. Shell (breakout) noise and the "tinny" sound

No new measured source was opened this round (the web-search budget ran out before this topic). What exists in the
repository: the COMSOL shell-thickness study (0.5 mm shell, about 18 dB TL swing at its 180 Hz mode; 2 mm about rigid),
in docs/RESEARCH_TARGET_SOUNDS_2026-11-23.md. Maker data seen: Billy Boat uses 18 or 20 gauge (about 1.2 or 0.9 mm,
0.048 or 0.036 in) cases with 14 gauge (about 1.9 mm, 0.075 in) end plates (maker's statement); gauge-to-mm is the
usual sheet-steel table, not from the maker. Measured evidence on double-wall or wrapped shells and oval against round
bodies: **not found**.

---

## 6. Flow restriction

- **One traceable lab curve** (Lee, Selamet, Huff and Hrdlička, SAE 2005-01-2349, Fig. 9): a production 1.2 L three-
  cylinder system (two reactive silencers and a joining pipe, 39 mm (1.54 in) pipes) against a same-size hybrid
  replacement (packed straight-through with a 49 mm (1.93 in), 40 % open, 5 mm hole core at 100 kg/m³, plus a 90 Hz
  Helmholtz). Read from figure (±500 Pa): production 2.4, 5.2, 9.9, 15.0, 20.1 kPa at 0.028, 0.043, 0.059, 0.072,
  0.082 kg/s; prototype 2.0, 4.2, 8.2, 12.0, 18.9 kPa at 0.032, 0.047, 0.064, 0.076, 0.094 kg/s. Gas temperature not
  stated. Derived, **assuming air at 1.2 kg/m³**: at 0.07 kg/s the pipe velocity is 48.8 m/s (160 ft/s), and the
  whole-system loss coefficients are about 9.8 (production) and 6.8 (hybrid).
- The tool's back-pressure rows use Munjal's measured junction and plug/cross-flow losses (eqs. 8.4, 8.7), already
  cited. No SAE flow-bench comparison by muffler type with method stated was opened (searches for one ran out of
  budget). The trade figures in § 4 are not usable.

---

## 7. Recommended validation set (in order of value)

All at room temperature and zero flow unless stated, TL with an anechoic end, transfer matrix and wave solver both.
"Read from figure" tolerances are in the files.

| Order | Case | Reproduce | Tolerance | Diagnoses |
|---|---|---|---|---|
| 1 | C03 Helmholtz branch, l/d 1.59 and 23.92 | resonance about 90 and 51 Hz; TL at 0.8 and 1.2 of tuning | 3 % in frequency; 3 dB off-tuning | side-branch defect (B1) |
| 2 | C02 extended inlet/outlet, 131/61 mm | 618 and 1,236 Hz troughs filled; TL ≥ 15 dB from 300 to 2,200 Hz | 3 dB | quarter-wave pockets (side branches) |
| 3 | C05 three-pass (Selamet 1999) | 245 Hz peak 31-35 dB; troughs about 305 and 610 Hz; 14 dB dome at 410 Hz | 3 % / 2-3 dB to 900 Hz | three-pass layout, side branches, perforate coupling |
| 4 | C06 three-pass and two-pass (Dickey 1998) | 455 Hz peak ≥ 40 dB; two-pass dome 15 dB, trough 674 Hz | 15 Hz; 1.5 dB | proof the solver type can do it |
| 5 | C07 Kirby A, M 0 and 0.15 | rise to about 31 dB at 1 kHz (M 0) and 23 dB (M 0.15) | 3 dB (M 0), 4 dB (M 0.15) to 1.2 kHz | packing + perforate with flow; "too dark" |
| 6 | C08 Lee-Selamet four cores × three fills | order of the eight packed curves; peak frequencies; 3 kHz level vs open area | 10 % in frequency, 4 dB | perforate against fibre; open area as brightness |
| 7 | C04 long concentric resonator | 690 Hz trough; peaks 1,440, 2,020, 2,720 Hz | 3 %, 4 dB | perforate model at 2 % open |
| 8 | C01 chambers l/d 3.525 and 0.205 | 14.0 dB domes every 318 Hz; flag the short one | 1 dB, 2 % | baseline and plane-wave limit |
| 9 | C09 voids | 10 % void ≤ 2 dB | - | worn-packing floor |
| 10 | C12 pressure drop | loss ratio about 1.4 : 1 production : hybrid | ±20 % | back-pressure row |

---

## What the tool does today (read, not run)

- Packed can (`calcAbsorb`, web/index.html about line 9,316): coupled core/annulus plane waves, Antebas fibre fit and
  Nice/Selamet impedance constants (§ 2), perforate after Antebas with Rao-Munjal flow resistance, no mean flow in the
  wave equations, room-temperature resistivity scaled by μ(T) when the Sound tab calls it.
- Wave solver (`wsnd…` layout, about line 13,399): the packed can is a perforated core with the annulus in about 50 mm
  (2 in) slices as side volumes (defaults 10 % open, 3.5 mm holes, 1.2 mm wall, 400 °C), and the packing's loss is
  applied afterwards as a filter (packed TL less bare TL from `calcAbsorb`).
- Turbo/three-pass in the solver (`sndMufLayout`, about line 13,344): two closed stubs of the case's bore, each half the
  case long, joined by pipe-size tubes ("a generic three-pass layout").
- Not checked: where the `xRange` warning appears; whether the Mufflers-tab extended-tube element uses 0.6 a.

## How to validate the proposed changes

Code each case's geometry from its JSON, run TL at 10 Hz steps from 50 Hz to the case's stated limit in both models,
and tabulate model minus measurement at the listed points. Keep the cases' numbers private to the test (they are read
from copyrighted figures; cite the source). Then run the owner's own muffler once its insides are measured (summary
item 10).

## Could not find or verify

- Delany-Bazley 1970, Mechel 1976, Allard-Champoux 1992 originals and coefficients (Kirby 2014 lists D-B with one value
  that may be a misprint).
- Rao and Munjal 1986, Lee and Ih 2003, Elnady and Bodén, Kirby and Cummings 1998 originals (Kirby's restatement used).
- Any measured plug-muffler TL; any measured reverse-flow chamber TL with full dimensions (Selamet and Ji 1998 is
  analytical).
- Full texts of Huff 2005 (density variation), Cofer et al. 1999 (fibre durability), Huff 2001 (materials).
- Measured TL or dB of any commercial muffler; core open area or packing mass from any maker; packing g/L from any
  muffler maker's own technical page (only a supplier's bag count and a patent range).
- Shell breakout measurements (wall thickness, double wall, oval vs round).
- A flow-bench or SAE comparison of pressure drop by muffler type with method stated (one two-system curve found).
- Owens Corning's product page (redirected); a KTH DiVA thesis on exhaust-system optimisation (robots.txt unreadable);
  Speedway's perforated-tube muffler page (empty).
- The web-search budget for this session ran out partway (items 5 and 6 and the impedance originals were affected);
  a follow-up round can continue those searches.

## Sources (opened)

1. A. Selamet, P. M. Radavich, "The effect of length on the acoustic attenuation performance of concentric expansion chambers", J. Sound Vib. 201(4), 1997. https://mae.osu.edu/sites/default/files/2021-12/J20.pdf
2. A. Selamet, Z. L. Ji, "Acoustic attenuation performance of circular expansion chambers with extended inlet/outlet", J. Sound Vib. 223(2), 1999. https://mae.osu.edu/sites/default/files/2021-12/J33.pdf
3. A. Selamet, Z. L. Ji, "Acoustic attenuation performance of circular flow-reversing chambers", J. Acoust. Soc. Am. 104(5), 1998. https://mae.osu.edu/sites/default/files/2021-12/J30.pdf
4. A. Selamet, P. M. Radavich, N. S. Dickey, J. M. Novak, "Circular concentric Helmholtz resonators", J. Acoust. Soc. Am. 101(1), 1997. https://mae.osu.edu/sites/default/files/2021-12/J18.pdf
5. A. Selamet, V. Easwaran, A. G. Falkowski, "Three-pass mufflers with uniform perforations", J. Acoust. Soc. Am. 105(3), 1999. https://mae.osu.edu/sites/default/files/2021-12/J32.pdf
6. N. S. Dickey, A. Selamet, J. M. Novak, "Multi-pass perforated tube silencers: a computational approach", J. Sound Vib. 211(3), 1998. https://mae.osu.edu/sites/default/files/2021-12/J24.pdf
7. N. S. Dickey, A. Selamet, J. M. Novak, "The effect of high-amplitude sound on the attenuation of perforated tube silencers", J. Acoust. Soc. Am. 108(3), 2000. https://mae.osu.edu/sites/default/files/2021-12/J40.pdf
8. N. S. Dickey, A. Selamet, M. S. Ciray, "An experimental study of the impedance of perforated plates with grazing flow", J. Acoust. Soc. Am. 110(5), 2001. https://mae.osu.edu/sites/default/files/2021-12/J46.pdf
9. A. Selamet, I. J. Lee, Z. L. Ji, N. T. Huff, "Acoustic attenuation performance of perforated absorbing silencers", SAE 2001-01-1435. https://mae.osu.edu/sites/default/files/2021-12/J50.pdf
10. A. Selamet, I. J. Lee, N. T. Huff, "Acoustic attenuation of hybrid silencers", J. Sound Vib. 262, 2003. https://mae.osu.edu/sites/default/files/2021-12/J53.pdf
11. B. D. Knotts, A. Selamet, "Suppression of flow-acoustic coupling in sidebranch ducts by interface modification", J. Sound Vib. 265, 2003. https://mae.osu.edu/sites/default/files/2021-12/J56.pdf
12. I. J. Lee, A. Selamet, N. T. Huff, M. Hrdlička, "Design of a hybrid exhaust silencing system for a production engine", SAE 2005-01-2349. https://mae.osu.edu/sites/default/files/2021-12/J67.pdf
13. I. Lee, A. Selamet, N. T. Huff, "Acoustic impedance of perforations in contact with fibrous material", J. Acoust. Soc. Am. 119(5), 2006. https://mae.osu.edu/sites/default/files/2021-12/J68.pdf
14. I. Lee, A. Selamet, "Impact of perforation impedance on the transmission loss of reactive and dissipative silencers", J. Acoust. Soc. Am. 120(6), 2006. https://mae.osu.edu/sites/default/files/2021-12/J69.pdf
15. A. Selamet, M. B. Xu, I.-J. Lee, N. T. Huff, "Effect of voids on the acoustics of perforated dissipative silencers", Int. J. Vehicle Noise and Vibration 2(4), 2006. https://mae.osu.edu/sites/default/files/2021-12/J70.pdf
16. I. Lee, A. Selamet, "Measurement of acoustic impedance of perforations in contact with absorbing material in the presence of mean flow", Noise Control Eng. J. 60(3), 2012. https://mae.osu.edu/sites/default/files/2021-12/J87.pdf
17. M. B. Xu, A. Selamet et al., "Sound attenuation in dissipative expansion chambers", J. Sound Vib. 272, 2004 (skimmed). https://mae.osu.edu/sites/default/files/2021-12/J58.pdf
18. A. Selamet, M. B. Xu, I.-J. Lee, N. T. Huff, "Analytical approach for sound attenuation in perforated dissipative silencers with inlet/outlet extensions", J. Acoust. Soc. Am. 117(4), 2005 (skimmed). https://mae.osu.edu/sites/default/files/2021-12/J64.pdf
19. R. Kirby, "Simplified techniques for predicting the transmission loss of a circular dissipative silencer", J. Sound Vib. 243(3), 2001. https://opus.lib.uts.edu.au/bitstream/10453/114525/1/JSV%20243%202001.pdf
20. R. Kirby, "On the modification of Delany and Bazley formulae", Applied Acoustics 86, 2014. https://opus.lib.uts.edu.au/bitstream/10453/114497/1/AA%2086%202014.pdf
21. Arup, Strutt help, "Flow resistivity" (Cox and D'Antonio fibre formulas). https://strutt.arup.com/help/Fundamentals/FlowResistivity.htm
22. US Patent 7,077,922, "Technique to fill silencers" (USPTO text). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7077922
23. Merlin Motorsport knowledge base, "Basalt silencer packing material coverage". https://jp.merlinmotorsport.co.uk/knowledge_base/view/basalt_silencer_packing_material_coverage-719
24. SAE abstract pages: Cofer, Bielert, Kullmann 1999-01-1655; Huff 2005-01-2367. https://saemobilus.sae.org/papers/durability-acoustic-performance-process-efficiencies-absorbent-fibers-muffler-filling-1999-01-1655 ; https://saemobilus.sae.org/papers/impact-fiber-filling-density-variation-acoustic-performance-silencers-2005-01-2367
25. FMF Racing, packing instructions PDF. https://cdn.shopify.com/s/files/1/0415/2354/4214/files/premierpacking.pdf
26. Summit Racing, Vibrant 1769. https://www.summitracing.com/parts/vpe-1769
27. JEGS, Vibrant Ultra Quiet resonators. https://jegs.com/p/Vibrant-Performance/Vibrant-Performance-Ultra-Quiet-Resonators/3151027/10002/-1
28. JEGS, MagnaFlow 14419. https://www.jegs.com/i/magnaflow-642-14419-round-straight-through-performance-exhaust-muffler-brushed
29. Summit Racing, Pypes MVR44. https://www.summitracing.com/parts/PYE-MVR44
30. Billy Boat Exhaust product information sheet. https://images.carid.com/billy-boat-exhaust/items/pdf/fcor-0240-product-information.pdf
31. Brake & Front End, "Muffler Technology: A Look Inside". https://www.brakeandfrontend.com/?p=38428
32. Wikipedia, "Glasspack". https://en.wikipedia.org/wiki/Glasspack

---

## Follow-up 2026-11-23 pass 2

Reading and writing only; small arithmetic shown. New data: `validation/muffler-cases/C13_porous_and_perforate_models_followup.json`
and nine measured glass-wool / rock-wool rows added to `absorbent_materials.csv`. The X/H/Y junction, particulate
filter, valve, flex and turbo findings of this pass are in docs/RESEARCH_GASPATH_PARTS_2026-11-23.md, "Follow-up
2026-11-23 pass 2". The Kirby perforate correction above has now also been written into
docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md (marked "corrected 2026-11-23", re-checked in the author's copy: "d = 3.5 mm",
"u* = 2.56 m/s").

### Summary for the fabricator (this pass)

| # | Change | Kind | Why (evidence) | Effort |
|---|---|---|---|---|
| M1 | **Delany–Bazley wavenumber coefficient is 0.0978, not 0.089.** If anything in the tool or its docs uses Kirby 2014's "0.089", change it. | rule change | Komatsu 2008 prints the model in f/σ form with r = 0.0858; converting back with ρ₀ 1.205 kg/m³ gives 0.0978 exactly, while 0.089 would give 0.0781 (derived). All four D-B coefficients cross-check the same way. | S |
| M2 | **Flag Rao–Munjal outside its fitted range.** Its stated range is Mach 0.05–0.2, open area 3–10 %, wall 1–3 mm (0.04–0.12 in), holes 1.75–7 mm (0.07–0.28 in). Packed cores of 25 % open area (Kirby; Lee–Selamet) and wall-shear-based models (Kirby–Cummings, Dickey) are outside it. | new check | Range as restated in a 2020 review (verified as restated). | S |
| M3 | **Chambered (Flowmaster-type) preset from the patent**: case width 2–4.5 × height (preferred 2.4), case-to-inlet area 3–8 (preferred 4), diverging and converging baffles at 45–70° each, back pressure 3–4 × higher when the converging angle goes from 65° to 80°. The tool's catalogue 50 Series (9.75 × 4 in on 3 in) is 2.44 wide-to-high and 4.3 area ratio (derived): consistent. | new data | US 4,574,914 and US 4,809,812 (maker's claims in a patent). First published internal geometry for a chambered muffler. | S |
| M4 | **Packing resistivity table extended with building glass and rock wool** (6,000–72,900 Pa·s/m² at 20–102 kg/m³): fine fibres at 80–100 kg/m³ are 9–15 × texturized roving at 100 kg/m³. Reinforces pass 1 item 4 (fibre type matters as much as density): never let "glass wool insulation" stand in for muffler roving. | new data | Komatsu 2008 Table 3 (verified, ISO 9053). | S |
| M5 | **Shallow reverse-flow chamber = straight-duct two-port at low frequency** (with FE needed above); mean flow mainly adds low-frequency loss. | confirms current model / rule | Lindborg, Karlsson, Glav, Karlsson, SAE 2011-01-1519 (abstract, verified). Numbers not public. | – |
| M6 | **Packing temperature limit for Advantex-type roving**: annealing 736 °C (1,357 °F), softening 916 °C (1,681 °F). Use as a warning line for packed cans near the head or turbo. | new data | Automotive Industries 2004 trade article (maker's claim via trade press). | S |

### G1. Absorbent impedance models (gap 2: closed for D-B and Miki, open for Mechel and Allard–Champoux)

- **Delany–Bazley** in X = ρ₀f/σ: Zc/ρ₀c₀ = 1 + 0.0571 X^−0.754 − j 0.087 X^−0.732; k/k₀ = 1 + 0.0978 X^−0.700 − j 0.189 X^−0.595.
  Komatsu (Acoust. Sci. & Tech. 29, 2008, Table 1) prints the same model in f/σ: 0.0497/0.754, 0.0758/0.732, 0.169/0.595,
  0.0858/0.700 (verified). Derived back-conversion with ρ₀ = 1.205: 0.0496, 0.0759, 0.1692, 0.0858 → matches 0.0571,
  0.087, 0.189, 0.0978. **The 0.089 in Kirby 2014 is a misprint** (it would print as 0.0781). Original 1970 paper: still not
  opened; the cross-check is two independent restatements agreeing.
- **Miki** (as printed by Komatsu, Table 2; f/σ): 0.0699/0.632, 0.107/0.632, 0.160/0.618, 0.109/0.618 (verified as
  restated).
- **Komatsu 2008** (eqs. 15–18; f/σ in m³/kg): R = ρ₀c₀[1 + 0.00027 (2 − log₁₀ f/σ)^6.2]; X = −ρ₀c₀ 0.0047 (2 − log₁₀ f/σ)^4.1;
  α = (ω/c₀) 0.0069 (2 − log₁₀ f/σ)^4.1; β = (ω/c₀)[1 + 0.0004 (2 − log₁₀ f/σ)^6.2]. Fitted on 15 glass wools (20–102 kg/m³)
  and 9 rock wools, 100–5,000 Hz; claimed better for f/σ < 0.01 and > 0.1 m³/kg. Kirby 2014 (pass 1) found this fix
  behaves worse than D-B at low ρ₀f/σ, so it is not recommended for hot packing; listed for completeness.
- **Measured resistivity of building wools** (Komatsu Table 3, ISO 9053 direct airflow; verified): glass wool 20.0 kg/m³
  6,000; 43.6 kg/m³ 18,600; 81.2 kg/m³ 44,600; 90.9 kg/m³ 53,100; 102.3–102.4 kg/m³ 63,900–72,900 Pa·s/m²; rock wool 29.7
  kg/m³ 10,100, 42.8 kg/m³ 21,600. Fibre diameters not stated (building glass wool is typically a few µm: **unverified**).
- **Allard–Champoux 1992, Mechel 1976**: coefficients **not found** in any opened source (three open papers citing the
  Johnson–Champoux–Allard model were checked; none prints the 1992 empirical constants).
- **The tool today**: uses the Nice/Selamet roving fit (pass 1 § 2), not D-B, so the misprint does not affect the code
  (grep of web/index.html for "0.089": no match).

### G2. Perforate models (gap 2: partly closed)

From "Acoustic impedance of orifices with grazing flow" (MATEC Web Conf., ASO 2020, paper 00015; review, read through a
fetch summary, verified as restated):
- **Rao and Munjal 1986**: ζ = [7.337 × 10⁻³ (1 + 72.23 M) + j 2.2245 × 10⁻⁵ f (1 + 51 t)(1 + 204 d)]/σ (t, d in m). Range:
  0.05 ≤ M ≤ 0.2; 0.03 ≤ σ ≤ 0.1; t 1–3 mm; d 1.75–7 mm. The copy opened prints the reactance brackets with minus signs;
  the plus form is the usual one (**the sign is unverified** in the original). The tool uses only the resistance
  (pass 1).
- **Bauer**: resistance √(8μρ₀ω)/(ρ₀c₀σ)(1 + t/d) + 0.3 M/σ + 1.15 (U₀/c₀)/σ, reactance k(t + 0.25d)/σ. The 1.15 U₀/c₀ term is a
  high-level (non-linear) resistance in the hole particle velocity U₀: usable with Dickey 2000's fit (pass 1 § 3) for the
  154–166 dB in-pipe levels.
- **Sullivan**: [2.57 U₀/c₀ + j k (t + 0.75 d)]/σ. **Garrison**: (1 + 1.9 M) R₀ + j (1 − 1.65 M) I₀.
- **Kooi and Sarin**: Rf/ρ₀c₀ = (5 − t/d)(9.9 u − 3.2)/4; end-correction ratio 0.92 − 0.75 u + 0.11 u² for 0.2 ≤ u ≤ 3.5
  (u a dimensionless shear velocity, definition garbled in the copy).
- **Kirby and Cummings**: the review's restatement (−0.17 exponent, −4.06 constant) differs from Kirby 2001's eq. 45
  (−0.169, a −0.6537 k₀d term). Use Kirby 2001 (C10) as the primary.
- Wall shear for these models: u_τ = √(τ_w/ρ₀), τ_w = ρ₀U²λ_D/8, Blasius λ_D = 0.316 Re^−0.25 (10⁴–10⁵).
- **Lee and Ih 2003** (five constants in each part, per the review) and **Elnady–Bodén**: still **not retrieved**.
- Louvred vs round hole: nothing beyond Dickey 2001 (pass 1).

### G3. Commercial construction (gap 3: one real advance, the chambered patent)

- **Chambered, divider/converger type** (US 4,574,914, filed 1983, and continuation-in-part US 4,809,812, filed 1986,
  inventor R. T. Flugger, assigned to Flowmaster; read on Google Patents; **maker's claims**): flat oval case 2–4.5 times as
  wide as high (preferred about 2.4) and not much taller than the inlet pipe; case-to-inlet area 3:1 to 8:1 (about 4:1
  preferred); a diverging, imperforate divider (two flat faces at about 45–70°) that stops short of the side walls, then a
  converging partition (45–70°) with one central opening; up to three such pairs in series. Lips 1/2–3/4 in (13–19 mm) on
  the divider edges in a 12 in (305 mm) wide case said to add 20–30 % attenuation. Back pressure said to rise 3–4 × when
  the converging angle goes from about 65° to 80°. The later patent adds parallel "corridor" walls, an optional Helmholtz
  chamber inside the divider fed by a tube coaxial with the inlet, and a common tube said to give about 1 dB per inch
  (25 mm) up to about 4 in on a 2.5 in tube. Example figures in the patents (e.g. a turbo 2.2 L at 6,000 rpm: 3.5 psi
  (24 kPa) system back pressure with a stock muffler against 2.7 psi (19 kPa); 5 dB(A) quieter at 3,000 rpm) are the
  inventor's, with no method beyond SAE J986 named.
  **Derived consistency** with the tool's catalogue: 50 Series Delta Flow 9.75 × 4 in (248 × 102 mm) oval on 3 in →
  width/height 2.44, case/inlet area 4.3 (ellipse area assumed).
- **Makers re-checked, no internal data**: Burns Stainless race muffler page (304 stainless, removable "floating core",
  Glasmat or Scrubble packing, bodies 3.5–6.25 in OD, lengths 6.5–22 in; no core size, hole size, open area or packing
  mass); Borla "The Borla Sound" (straight-through "multicore", T-304; qualitative ranking ATAK > S-Type > Touring, no dB).
  Owens Corning's ST2070 product pages redirect away (not retrieved).
- **Packing in production (maker's claims via trade press)**: Automotive Industries 2004: Advantex roving texturized to
  about 4,000 filaments per strand, annealing 736 °C, softening 916 °C, modulus 76.6 GPa; about 60 % of European and
  Japanese systems absorptive against about 10 % in North America; about 20 million Silentex-filled mufflers in 2003; no
  durability numbers.

### G4. Plug, reverse flow, shell, packing durability (gap 4: little new)

- Plug mufflers with measured TL: still **not found** (a METU thesis opened repeats the Selamet three-pass and Lee
  packed geometries already in C05/C08).
- Reverse-flow: Lindborg et al. SAE 2011-01-1519 (abstract): shallow reversal chambers measured with two-microphone
  decomposition; FE matched over the whole range; two-ports usable at low frequency; mean flow mainly adds low-frequency
  loss; recommended first model: a straight-duct two-port joining inlet and outlet. No numbers public. Denia et al. 2011
  (J83, opened this pass) is analytical against FE only: no measurement.
- Shell breakout: Honda SAE 2022-32-0016 (abstract): laminated two-sheet shells, best surface dynamic stiffness at a
  thickness ratio near 2:1, matched the radiated noise of a conventional muffler at 13 % less weight, circular and non-
  circular sections tested; no dB in the abstract. Measured oval-vs-round breakout: **not found** (a book on non-circular
  shells exists but Google Books refused fetching).
- Packing durability in dB vs hours: **not found**.

### G5. Flow restriction (gap 5)

- Chambered patent statements above (angle → back pressure). A 1996 magazine dyno test of 11 mufflers was seen only via a
  forum relay (unverified, not used). No flow-bench comparison with method was found this pass.

### Could not find or verify (updated list for this brief)

- ~~Delany-Bazley 1970 coefficients~~ (resolved by cross-check, pass 2; original still unopened); Mechel 1976 and
  Allard–Champoux 1992 coefficients: **open**.
- ~~Rao and Munjal 1986 constants and range~~ (as restated, pass 2; reactance sign unverified); Lee and Ih 2003,
  Elnady–Bodén: **open**; Kirby–Cummings 1998 original: open (two restatements differ slightly).
- Any measured plug-muffler TL; measured reverse-flow TL with dimensions: **open** (only a qualitative SAE abstract).
- Full texts of Huff 2005, Cofer et al. 1999, Huff 2001: open.
- ~~Internal layout of a chambered muffler~~ (patent geometry, pass 2); measured TL or dB of any commercial muffler; core
  open area or packing mass from any maker: **open**.
- Shell breakout measurements (wall thickness, double wall, oval vs round): open (one abstract).
- Flow-bench comparison of muffler types with method stated: open.

### Sources opened in pass 2 (muffler side)

1. R. Kirby, "Simplified techniques for predicting the transmission loss of a circular dissipative silencer", JSV 243, 2001 (re-read for the correction). https://opus.lib.uts.edu.au/bitstream/10453/114525/1/JSV%20243%202001.pdf
2. R. Kirby, "On the modification of Delany and Bazley formulae", Applied Acoustics 86, 2014 (re-read). https://opus.lib.uts.edu.au/bitstream/10453/114497/1/AA%2086%202014.pdf
3. T. Komatsu, "Improvement of the Delany-Bazley and Miki models for fibrous sound-absorbing materials", Acoust. Sci. & Tech. 29(2), 2008. https://www.jstage.jst.go.jp/article/ast/29/2/29_2_121/_pdf/-char/en
4. "Acoustic impedance of orifices with grazing flow", MATEC Web of Conferences (ASO 2020), 00015. https://www.matec-conferences.org/articles/matecconf/pdf/2020/16/matecconf_aso2020_00015.pdf
5. R. T. Flugger, US 4,574,914 (1986). https://patents.google.com/patent/US4574914
6. R. T. Flugger, US 4,809,812. https://patents.google.com/patent/US4809812
7. Burns Stainless, "1 stage race muffler". https://burnsstainless.com/products/1-stage-race-muffler
8. Borla, "The Borla Sound". https://www.borla.com/products/the-borla-sound/
9. Automotive Industries, "Glass shatters muffler mayhem", 2004. https://www.ai-online.com/glass-shatters-muffler-mayhem
10. F. D. Denia, A. G. Antebas, A. Selamet, A. M. Pedrosa, "Acoustic characteristics of circular dissipative reversing chamber mufflers", Noise Control Eng. J., 2011. https://mae.osu.edu/sites/default/files/2021-12/J83.pdf
11. M. Lindborg, M. Karlsson, R. Glav, T. Karlsson, SAE 2011-01-1519 (abstract). https://saemobilus.sae.org/papers/acoustic-characterization-shallow-flow-reversal-chambers-2011-01-1519
12. Honda, SAE 2022-32-0016 (abstract). https://saemobilus.sae.org/papers/development-light-weight-low-noise-exhaust-muffler-using-a-laminated-structure-muffler-shell-2022-32-0016
13. Acoustical analysis of exhaust mufflers for earth-moving machinery, MSc thesis, METU (skimmed). https://open.metu.edu.tr/bitstream/handle/11511/19024/index.pdf
14. M. Meissner, T. G. Zieliński, Vibrations in Physical Systems 33(2), 2022 (checked; no D-B constants). https://www.ippt.pan.pl/repository/open/o8049.pdf
15. X. Yu et al., "On the retrofitted design of a truck muffler with cascaded sub-chambers", Noise Control Eng. J., 2016 (skimmed). https://www.polyu.edu.hk/researchgrp/chengli/assets/pdf/175.pdf

---

## Follow-up 2026-11-23 pass 3

Reading and writing only; small arithmetic in a scratch script (seconds), no solver runs. New data:
`validation/muffler-cases/C14_perforate_nonlinear_and_hot_absorbent_pass3.json`,
`C15_flow_noise_sources_pass3.json`, `C16_construction_presets_pass3.json`, and five derived rows in
`absorbent_materials.csv`. About 52 web searches and 42 opened sources (list at the end of this section).

### Summary for the fabricator (this pass)

| # | Change | Kind | Why (evidence) | Benefit | Effort |
|---|---|---|---|---|---|
| P3-1 | **Perforate holes lose far more at real exhaust levels than the linear model says.** In the Mufflers-tab transfer matrices add the high-level resistance 1.15 v_h / (c σ) (v_h the hole velocity amplitude) on top of 0.006/σ, driven by the level the Sound tab predicts at the can. | new feature | Bauer's 1.15 equals the quasi-steady orifice law with a contraction coefficient of 0.61 (derived: (8/3π)/(2 × 0.61²) = 1.14); Cummings measured 1.6 mm holes at 120-150 dB and matched this law. For 3 mm (0.118 in) holes in 1 mm (0.039 in) wall at 500 K and 500 Hz the hole resistance is **7-14 × the linear value at 150 dB and 13-36 × at 160-166 dB** (derived, C14). Measured levels at production resonator / muffler inlets are 154-166 dB (Dickey 1998). | Resonator and three-pass peaks stop being over-promised (expect 10 dB or more off a sharp peak) | M |
| P3-2 | **Wave solver: put the hole contraction coefficient into the perforated slices' exit loss.** Today the neck loss is ρQ\|Q\|/(2 CdA²) with CdA = open area (Cc = 1). Use Cc ≈ 0.61-0.65 in the loss term (loss 2.4-2.7 × larger) and keep the geometric area for the slug's inertia. | rule change | The solver already carries the right quasi-steady non-linearity (web/index.html side-volume step, line about 10,711) but with Cc = 1; sharp-edged holes measure 0.61-0.65 (Cummings). | Makes the time-domain packed can, resonators and three-pass lose the right amount at high level | S |
| P3-3 | **Hot packing: scale resistivity by (T/293 K)^0.6, not by Sutherland viscosity.** | rule change | Williams, Kirby, Malecki and Hill (2014) measured rock wool, basalt and E-glass to 500 °C (932 °F): the 0.6 law collapses all the data. The tool's Sutherland ratio is 6-10 % higher at 200-700 °C (derived). Small effect; aligns the tool with measurement. | Consistency | S |
| P3-4 | **Packing choice: basalt wool is about twice as resistive as E-glass at the same density; offer fibre type with a measured fit.** Williams 2014 fits: glass σ₀ = 0.616 ρ^1.946 (4,804 Pa·s/m² at 100 g/L, within 2 % of texturized roving's measured 4,896), basalt 1.939 ρ^1.850 (9,718), rock 0.164 ρ^2.748 (51,386). | new data | Verified table, derived values. Also the Bies-Hansen fibre-diameter law σ = 3.18×10⁻⁹ ρ^1.53/d² reproduces roving within +29 % (100 g/L) and +5 % (200 g/L), and puts Kirby's E-glass at 12.5 µm fibre. | Packing input that means something | S |
| P3-5 | **Low-X packing fix: use the Williams 2014 hot-fitted coefficients for basalt/glass in hot gas,** and keep the X < 0.01 warning (already shown on the Mufflers tab at the target and cruise tones). Mechel and Allard-Champoux constants still not found. | rule change | Their fits were made on hot data (ξ = ρ₀(T) f/σ(T)), the regime where Selamet's room-temperature fit is extrapolated. | Honest hot packing | S-M |
| P3-6 | **Perforate model by range** (upgrade plan below): σ ≤ 0.10 unpacked → Sullivan-Crocker (no flow) / Rao-Munjal (flow, plus signs confirmed by a second restatement); packed 0.08-0.30 → Lee-Selamet measured fibre-backed R and α; σ > 0.30 → treat as open; louvres → 2-4 % with Dickey's lower flow sensitivity. | rule change | UKy muffler-design guidance: above 30 % the perforate can be ignored; Rao-Munjal stated range 3-10 %. | Right model in each preset | S |
| P3-7 | **Whistle risk flag for perforated cores**, St = f d_h / U 0.2-0.35, flagged when open area ≤ about 25 %, holes not backed by packing and core speed above about 30 m/s (98 ft/s); show the band, not a level. | new check | Production muffler whistle at 6.5-8 kHz, 2,000-4,000 rpm (SAE 2013-26-0099); 25 % open fibre-backed plates showed negative resistance in flow (I. Lee dissertation); level law not published. | Explains a real complaint ("it whistles at cruise") | S |
| P3-8 | **Regenerated broadband noise: chamber flow noise ∝ M^4.3-5.3 (13-16 dB per doubling of flow speed).** Use as a check on the Gordon source of pass 2. | new data | Davies and Holland (2004), chamber D/d = 3, M < 0.4; +25 dB when the chamber locks on. | Flow noise that rises the right way with rpm | M |
| P3-9 | **Packing blow-out line: fibre erosion above about 30 m/s (6,000 ft/min) gas speed past the fill.** Warn when a packed core has no mesh/louvre protection and the core speed exceeds it. | new check | NASA GRC gas-flow design guide (industrial silencers). Core speeds at power are 50-100 m/s. | Explains short packing life | S |
| P3-10 | **Shell construction matters little to the outside level in the one measured case** (0.6 dB(A) pass-by between best and worst of four shells on one truck muffler), but a thin single shell booms. Keep breakout as a warning, not a dB term. | new data | Biswas, SAE 2020-28-0478 (abstract). An oval shell can radiate up to 30 dB more power than a round one of the same area (model, Banerjee 2015). | Avoids over-modelling | S |

### G6. Perforate impedance: what was closed

- **Sullivan and Crocker (no flow):** ζ = [0.006 + j k₀ (t_w + 0.75 d_h)]/σ, from a plate of σ = 0.042 (verified as restated in I. Lee's
  OSU dissertation, eq. 6.2). The 0.006 matches Lee's measured still-air R of 0.0044-0.0084 (pass 1, C10).
- **Rao and Munjal, reactance sign:** the University of Kentucky Vibro-Acoustics Consortium slides (2020) print the
  reactance as 2.2245×10⁻⁵ f (1 + 51 t)(1 + 204 d_h)/σ, with plus signs, as pass 2 assumed. Two restatements now
  agree; the minus form in the MATEC copy is an extraction error. Original still not opened. Derived check (t 1 mm,
  d_h 3 mm, 500 Hz): 0.0188 per hole against Sullivan-Crocker's 0.0232 at c = 440 m/s (1,444 ft/s): same order. Note
  Rao-Munjal is written in f, not k₀, so it does not move with gas temperature; prefer the k₀ form in hot gas
  (inference).
- **Fok interaction function:** ψ = 1 − 1.40925 ξ + 0.33818 ξ³ + 0.06793 ξ⁵ − 0.02287 ξ⁶ + … (I. Lee eq. 6.4; a 2004
  Korean Acoustical Society paper gives the same first coefficients). The tool's F(σ) uses the first three terms: matches.
- **Allam and Åbom (2011):** δ = 0.85 d_h per side and an edge resistance factor of 2 (rounded) or 4 (sharp) (UKy
  slides; full form not legible).
- **Kirby and Cummings 1996/98 original** (Internoise 96 copy on the IOA site): OCR-garbled; legible parts confirm the
  u\*/(f d) resistance form with −20 and −4.055 constants, δ₀ = 0.849 d, and the end-correction cut-off at
  u\*/(f t) = 0.18 d/t; tested t/d 0.29-0.54, σ 0.20-0.27, u\* 0.48-2.19 m/s with A-glass, E-glass and basalt
  backing. Use Kirby 2001 (C10) as the clean restatement.
- **Fibre-backed plates in flow (I. Lee dissertation, ch. 6):** at Ma 0.05 resistance is below the no-flow value; at
  Ma 0.10 above it for two of three plate groups; end correction within about 10 % at Ma 0.05 and strongly reduced at
  Ma 0.10 for low open area. **Plates of 25.2 % open area gave negative resistance with flow** (they make sound) and
  were dropped from the fits. Numbers are only in figures.
- **High level (non-linear), with numbers:** quasi-steady Δp = ρ₀ v_h |v_h|/(2 Cc²), Cc = 0.61-0.65 for sharp holes;
  fundamental resistance about ρ₀|V₁|/(2.46 Cc²) (Cummings, IOA, 120-150 dB on 1.6 mm holes, theory matched with a pipe
  termination). Melling (IOA 1971): resistance rises with particle velocity, falls as 1/Cc², Cc depends on hole
  Reynolds number, porosity and edge shape. Bellucci's form (as restated in a 2022 TUM dissertation): loss coefficient
  1/Cd² in the quasi-steady regime. **Derived for 3 mm holes** (C14 table): the non-linear term overtakes the hole
  reactance near 135-140 dB and is 7-36 × the linear 0.006 over 150-166 dB. So a linear transfer-matrix model
  understates hole resistance by about an order of magnitude at real in-pipe levels.
- **What the solver does today (read):** the side-volume neck momentum includes the exit loss ρQ|Q|/(2 A²) with A =
  the slice's open area, i.e. Cc = 1; the transfer matrices (`perfZ`) are linear (0.006 + Rao-Munjal flow term).
- **Still not retrieved:** Lee and Ih (2003) constants; Elnady's thesis (KTH DiVA link found, fetch refused by the
  allowlist); Bauer 1977 original; Dickey/Selamet louvre impedance beyond pass 1.

### G7. Absorbent models: what was closed

- **Hot gas, measured:** Williams, Kirby, Malecki, Hill (Applied Acoustics 77, 2014): rock wool, basalt wool, E-glass at
  60-130 kg/m³, 20-500 °C (68-932 °F), up to 1,951 Hz cold and 3,120 Hz at 500 °C. σ(T) = σ₀ (T/T₀)^0.6 (Christie)
  plus hot-gas ρ₀ and c₀ collapses all data in ξ = ρ₀f/σ. Fitted eight-coefficient Delany-Bazley-type sets per
  material and σ₀ = b₁ρ^b₂ fits are in C14 (the pairing of coefficients to Re/Im must be checked in the paper before
  coding). Derived: at 600 °C (1,112 °F) the 0.6 law gives ×1.93 against the tool's Sutherland ×2.11, so ρ₀f/σ = 0.01
  falls at 233 Hz instead of 255 Hz for 100 g/L roving, 827 instead of 906 Hz at 200 g/L.
- **Which model holds at low X in hot gas:** no source opened gives Mechel's or Allard-Champoux's constants (COMSOL's
  documentation confirms Mechel's split at X = 0.025 and Champoux-Allard's 45-11,000 Hz range, coefficients as images
  only). Practical answer: use the Williams hot fits (made on hot data) for basalt and glass; keep the X < 0.01 warning.
- **Fibre diameter law:** Bies-Hansen σ = 3.18×10⁻⁹ ρ^1.53 / d² (fibreglass, d < 15 µm) (restated in Hurrell et al.
  2018). Checks in C14. Garai-Pompoli σ = 25.989 ρ^1.404 is for polyester (not an exhaust fill).
- **Anisotropy:** flow across fibres sees about half the permeability (about twice the resistivity) of flow along them
  (Lafarge, Lemarinier, Allard, Tarnow 1997). For wound roving, radial sound crosses the fibres, axial runs along them:
  model the annulus with the measured σ radially and about σ/2 axially (inference; the tool uses one isotropic σ).
- **Low-frequency limit of physical fibre models:** Voronina's model needs f > (c₀/4πd)×10⁻⁴, about 275 Hz for 10 µm
  fibre (Alba et al. 2011): physical fibre models are not automatically safe at low frequency either.
- **Mean flow along the absorbent:** Kirby 2001 (C07) remains the only measured case (M 0.15 cost 3-8 dB mid-band); no
  newer measured source was opened.

### G8. Flow-induced tones and regenerated noise

- **Perforate whistle:** St 0.2-0.35 (Donkin 2024, pass 2 of the sound-accuracy brief). New: a production muffler with
  perforated pipes whistled at 6.5-8.0 kHz between 2,000 and 4,000 rpm; the fixes studied were perforation pattern,
  hole size and shape, and a glass-fibre mat (SAE 2013-26-0099, abstract). With 3 mm holes that band needs 56-120 m/s
  (184-394 ft/s) core speed (derived). Eberspächer studied the same with Strouhal correlation (SAE 2005-01-2361,
  abstract only). Tonon (TU/e thesis 2011, abstract): perforations produce sound at high Strouhal numbers and their
  behaviour depends on perforation shape. Dequand et al. 2003 (abstract): some neck shapes suppress Helmholtz whistling;
  sharp edges and rounded edges behave differently. **Onset velocities and whistle levels: not found** (full texts
  closed).
- **Broadband:** expansion chamber D/d = 3: power ∝ M^n, n 4.3-5.3 for M < 0.4, about 25 dB louder when locked on
  (Davies and Holland, IOA 2004). Industrial silencer self-noise 55 log₁₀ U (16.6 dB per doubling; NASA GRC guide).
  English 2010 (Southampton thesis) cites U⁴ (Nelson-Morfey, below cut-on), U⁶/U⁸ (Gordon, below/above cut-on).
- **Source recipe for the time-domain code** (C15): broadband from Gordon's law using the solver's instantaneous ΔP at
  each area change and perforated core; check its rpm scaling against M^4.3-5.3; perforate whistle as a narrow band at
  St 0.27 × U/d_h within 0.2-0.35, raised only as a **risk flag** with a user gain (the level is not published).

### G9. Product internals (C16)

- **Borla-type multi-core** (US 5,198,625, 1993; US 8,439,159, 2013; maker's claims): seven nested equal perforated tubes,
  optional crimps, packing optional; perforation 20-40 % of tube wall preferred, about 29.6 % typical. No hole size.
- **AutoSpeed "Giant Muffler Comparison"** (Edgar and Pring, exterior description, one unit cut open): turbo (tri-flow)
  units with internal tubes reduced to 40-45 mm (1.57-1.77 in); resonators with inward louvres plus absorption or outward
  punching over half the tube and no absorption; a factory muffler with four chambers and fibreglass between two skins.
  The measured flow and dB pages exist but could not be reached (links not exposed; guessed URLs refused).
- **Packed straight-through length:** Burns 22 in vs 17 in (559 vs 432 mm), 4.5 in (114 mm) body, 2.25 in (57 mm) inlet:
  1.3 dB(A) quieter, about 1 % more power on a track test with ±6 dB meter scatter between events (Grassroots
  Motorsports 2010). Weak but real.
- **Glasspack louvre direction:** only forum opinion found; **no measurement** (not used).
- Defaults by type with confidence tags: C16.

### G10. Plug, reverse flow, breakout

- Plug muffler: Kimura, Walber and Gerges, SAE 962394 (1996) measured four plug-muffler configurations against FEM and
  transfer matrix (abstract; numbers not public). A Michigan State thesis on cross-flow mufflers exists (repository access
  limited). **No open measured plug TL with dimensions.**
- Reverse flow: Panicker and Munjal (J. Indian Inst. Sci. 63A, 1981) measured noise reduction (not TL) of two flow-
  reversal mufflers, end chamber 300 mm (11.8 in); model within about 1 dB except near peaks/troughs (up to 5 dB); OCR
  of the dimensions is not reliable. Karlsson, Åbom and Glav (SAE 2011-24-0218, abstract): quasi-steady T-junction
  models with grazing/bias flow; a resonator made by short-circuiting the inlet and outlet ducts of a reversal chamber
  matched tests.
- Breakout: Biswas SAE 2020-28-0478 (four shells, 0.6 dB(A) pass-by spread, thin single shell booms, full double shell
  with ceramic blanket best); Banerjee UIUC 2015 (elliptic e = 0.6 up to 30 dB more radiated power than round, model);
  NASA GRC guide (doubling pipe wall about 3-5 dB(A) more attenuation, industrial piping).

### G11. Model upgrade plan for a build round

| Element | Use | Range | Test that proves it |
|---|---|---|---|
| Unpacked perforate, no flow | Sullivan-Crocker 0.006 + j k₀(t + 0.75 d_h), Fok-corrected | σ 0.02-0.10 | C04 long: 690 Hz trough, peaks 1,440/2,020/2,720 Hz within 3 %, 4 dB; C05/C06 three-pass to 900 Hz |
| Unpacked perforate, grazing flow | Rao-Munjal resistance 7.337×10⁻³(1 + 72.23 M) (today) plus its reactance in k₀ form | M 0.05-0.2, σ 0.03-0.10 | C10 Dickey grazing rows; flag outside range (pass 2 M2) |
| Packed perforate | Lee-Selamet measured R 0.023-0.093 and α 0.40-0.78 by density (C10 Table III), or today's Antebas form if it lands inside those bands | σ 0.08-0.30 | C08: order of the eight curves, 3 kHz level vs open area within 4 dB |
| Packed perforate with flow | Kirby (2001) u\* model | σ about 0.26, u\* to 2.6 m/s | C07 M 0.15 within 4 dB to 1.2 kHz |
| Very open core | treat as open | σ > 0.30 | C08 25.7 % core vs open: difference small at low f |
| Louvred core | σ 0.022-0.038, d_eff 2.25-2.97 mm, Dickey's flow law | glasspacks | owner bench test (no published TL) |
| High level | add 1.15 v_h/(c σ) (transfer matrix); Cc 0.61-0.65 in the solver's neck loss | above about 130 dB at the holes | C04 at 150-160 dB loses ≥ 10 dB at its peak (Dickey 2000, computed); C03 off-tuning attenuation should not get worse |
| Packing, cold | Selamet/Nice fit (today) | ρ₀f/σ 0.01-1 | C07, C08 |
| Packing, hot | σ × (T/293)^0.6; Williams hot fits for basalt/glass | 20-500 °C measured | C07 geometry at 500 °C: result within 1 dB of today's Sutherland version (check) |
| Flow noise | Gordon ΔP³ source per element; M^4.3-5.3 check; perforate whistle flag | M < 0.4 | C11 side-branch whistle; no measured muffler flow-noise case with dimensions yet |

Order: P3-2 (one line, S) → P3-1 → P3-6 → P3-3/P3-4 → P3-7/P3-9 flags → P3-8.

### Could not find or verify (updated list for this brief)

- ~~Rao-Munjal reactance sign~~ (plus, two restatements; original still unopened). Lee and Ih 2003 constants: **open**.
  Elnady thesis (KTH DiVA, link known, fetch refused): **open**. Bauer 1977 original: open.
- ~~High-level resistance formula with numbers~~ (quasi-steady law, Cc 0.61-0.65, derived 3 mm check).
- ~~Temperature scaling of packing resistivity~~ (0.6 law, measured to 500 °C). Mechel 1976 and Allard-Champoux 1992
  coefficients: **open**.
- Louvre impedance beyond Dickey 2001; louvre direction (forward vs backward) measured: **open**.
- Whistle onset velocities and levels for perforates; any measured muffler regenerated-noise level with dimensions:
  **open** (laws only).
- Any measured plug-muffler TL; measured reverse-flow TL with dimensions: **open** (abstracts only).
- Measured breakout oval vs round, wall thickness: open (one shell-design abstract, one model).
- AutoSpeed's measured muffler flow and dB results: page exists, not reached.
- Measured TL or dB of any commercial muffler; packing mass from any maker: open.
- Left for the next pass: Kirby-Cummings 1999 low-X model; Huff 2005 full text; full texts of SAE 2005-01-2361 and
  2013-26-0099; Tonon thesis chapter on perforations (TU/e PDF, fetch refused).

### Sources opened in pass 3

1. I. Lee, "Acoustic characteristics of perforated dissipative and hybrid silencers", PhD dissertation, Ohio State Univ. https://mae.osu.edu/media/document/2021-11-24/i_lee_thesis.pdf
2. Univ. of Kentucky Vibro-Acoustics Consortium, "Muffler design" webinar slides, 2020. https://vac.engr.uky.edu/sites/vac/files/Webinars/06_VAC_Muffler_Design.pdf
3. R. Kirby, A. Cummings, "The acoustic impedance of perforated plates subjected to grazing flow and backed by porous media", Internoise 96. https://www.ioa.org.uk/system/files/proceedings/r_kirby_a_cummings_the_acoustic_impedance_of_perforated_plates_subjected_to_grazing_flow_and_backed_by_por.pdf
4. A. Cummings, "Attenuation of high amplitude acoustic waves in perforated structures", Proc. IOA. https://www.ioa.org.uk/system/files/publications/A%20CUMMINGS%20ATTENUATION%20OF%20HIGH%20AMPLITUDE%20ACOUSTIC%20WAVES%20IN%20PERFORATED%20STRUCTURES.pdf
5. T. H. Melling, "Some aspects of the parametric dependence of the non-linear impedance of perforated plates", IOA 1971. https://www.ioa.org.uk/system/files/publications/TH%20MELLING%20SOME%20ASPECTS%20OF%20THE%20PARAMETRIC%20DEPENDENCE%20OF%20THE%20NON-LINEAR%20IMPEDANCE%20OF%20PERFORATED%20PLATES.pdf
6. A. Javareshkian, PhD dissertation, TU München, 2022 (impedance-model review). https://www.epc.ed.tum.de/fileadmin/w00cgc/td/Forschung/Dissertationen/javareshkian2022.pdf
7. Korean Acoustical Society 2004 conference paper (perforate impedance, Fok coefficients). https://koreascience.kr/article/CFKO200420828501360.pdf
8. X. Zhang, L. Cheng, "Acoustic impedance of micro-perforated panels in a grazing flow", JASA 145(4), 2019. https://www.polyu.edu.hk/researchgrp/chengli/assets/pdf/219.pdf
9. Rao and Munjal 1986 record, IAS repository (no full text). https://repository.ias.ac.in/73641
10. T. Elnady, "Modelling and characterization of perforates in lined ducts and mufflers", KTH 2004 (record). https://www.avhandlingar.se/avhandling/d31b7b5774/
11. S. Shah, "Experimental acoustic characterisation of perforates", KTH 2024 (defence page). https://www.kth.se/en/om/upptack/kalender/disputationer/experimental-acoustic-characterisation-of-perforates-1.1374003
12. COMSOL Acoustics Module docs, "Interior perforated plate models" and "About the poroacoustics models". https://doc.comsol.com/6.3/doc/com.comsol.help.aco/aco_ug_pressure.05.178.html ; https://doc.comsol.com/6.4/doc/com.comsol.help.aco/aco_ug_pressure.05.185.html
13. T. L. Parrott, W. R. Watson, M. G. Jones, NASA TP-2679, 1987 (checked; not relevant). https://ntrs.nasa.gov/api/citations/19870011365/downloads/19870011365.pdf
14. H. Huang, Z. Chen, Z. Ji, Advances in Mech. Eng. 2019 (DOAJ abstract). https://doaj.org/article/372f9b998a3a4fe782f2bee56fb0183a
15. P. Williams, R. Kirby, C. Malecki, J. Hill, "Measurement of the bulk acoustic properties of fibrous materials at high temperatures", Applied Acoustics 77, 2014. https://opus.lib.uts.edu.au/bitstream/10453/114502/1/AA%2077%202014.pdf
16. A. I. Hurrell, K. V. Horoshenkov, M. T. Pelegrinis, "The accuracy of some models for the airflow resistivity of nonwoven materials", Applied Acoustics 130, 2018. https://core.ac.uk/download/132212295.pdf
17. J. Alba, R. del Rey, J. Ramis, J. P. Arenas, Archives of Acoustics 36(3), 2011. https://www.czasopisma.pan.pl//Content/104435/PDF/06_paper.pdf
18. D. Lafarge, P. Lemarinier, J. F. Allard, V. Tarnow, JASA 102(4), 1997. https://backend.orbit.dtu.dk/ws/files/5335549/Tarnow.pdf
19. arXiv 2309.09388, polydisperse fibrous structures (checked). https://arxiv.org/html/2309.09388v4
20. D. Tonon, PhD thesis TU Eindhoven 2011 (record); Tonon, Moers, Golliard, Hirschberg, AIAA 2012-2054 (record). https://research.tue.nl/en/publications/ed43a80f-3795-48e9-a6b8-8168820dcd2e ; https://research.tue.nl/en/publications/aeroacoustics-of-a-wall-perforation-in-the-pure-grazing-flow-regi/
21. S. Dequand, X. Luo, J. Willems, A. Hirschberg, AIAA J. 41(3), 2003 (record). https://research.utwente.nl/en/publications/helmholtz-like-resonator-self-sustained-oscillations-part-1-acous/
22. SAE abstracts: 2005-01-2361 (Jebasinski et al.), 2013-26-0099, 2016-01-1820 (Karlsson et al.), 2011-24-0218 (Karlsson, Åbom, Glav), 962394 (Kimura et al.), 2020-28-0478 (Biswas). https://saemobilus.sae.org/content/2005-01-2361 ; https://saemobilus.sae.org/content/2013-26-0099/ ; https://saemobilus.sae.org/papers/predicting-fluid-driven-whistles-automotive-intake-exhaust-systems-2016-01-1820 ; https://saemobilus.sae.org/content/2011-24-0218 ; https://saemobilus.sae.org/papers/acoustical-modelling-experimental-measurement-plug-type-muffler-962394 ; https://saemobilus.sae.org/papers/experimental-investigation-effect-shell-design-noise-quality-performance-automotive-exhaust-muffler-2020-28-0478
23. T. Yamada et al., JASA 133(5) 2013 (record). https://petit.lib.yamaguchi-u.ac.jp/22139
24. A. Borla, US 5,198,625 and US 8,439,159. https://uspto.report/patent/grant/5198625 ; https://uspto.report/patent/grant/8,439,159
25. J. Edgar, G. Pring, "Giant Muffler Comparison - The Mufflers!", AutoSpeed. https://autospeed.com.au/a_0381/article ; also https://autospeed.com.au/a_1296/page1 and https://blog.autospeed.com/category/automotive-technologies/mufflers/ (checked)
26. A. Hollis, "How to build an inexpensive, quiet exhaust that doesn't cost horsepower", Grassroots Motorsports, 2010. https://www.grassrootsmotorsports.com/articles/how-build-inexpensive-quiet-exhaust-doesnt-cost-ho
27. S. Banerjee, "Study of sound attenuation in elliptic ducts", PhD, UIUC 2015. https://core.ac.uk/download/158301807.pdf
28. S. Mang, MSc thesis, Univ. of Pittsburgh 2013 (checked). https://core.ac.uk/download/16751888.pdf
29. V. B. Panicker, M. L. Munjal, J. Indian Inst. Sci. 63(A), 1981. https://journal.iisc.ac.in/index.php/iisc/article/download/3712/3750
30. D. A. Nelson, NASA GRC "Reduced-Noise Gas Flow Design Guide", rev. 2005. https://files.engineering.com/files/420f7771-11a8-41fe-9cae-314e8d629c49/Reduced-Noise_Gas_Flow_Design_Guide_6_copy.pdf
31. P. O. A. L. Davies, K. R. Holland, "Flow noise generation in expansion chambers", Proc. IOA 26(2), 2004. https://www.ioa.org.uk/system/files/proceedings/poal_davies_kr_holland_flow_noise_generation_in_expansion_chambers.pdf
32. E. J. English, PhD thesis, Southampton 2010 (literature section). https://eprints.soton.ac.uk/198723/1/P2673.pdf

Not retrieved (fetch refused or failed): KTH DiVA full texts (Elnady 2004, Shah 2024), TU/e Tonon PDF, SAGE (Huang 2019),
Cambridge J. Mech. (perforated-tube flow noise), ResearchGate (two whistle papers), Michigan State thesis, Chalmers
breakout thesis, Reading (bot check), AutoSpeed results pages.

---

## Follow-up 2026-11-23 pass 3 — internals library

(Separate from the "pass 3" section above: this pass is about what is inside real mufflers.) Reading and writing only;
small arithmetic in a scratch script, no solver runs. New data in `validation/parts-data/`: `muffler_internals.json`
(19 family records), `packing_materials.csv`, `packing_density_by_application.csv`, `perforate_patterns.csv` (README
updated). About 52 web searches, 60 pages opened. Quality letters: **A** measured on production hardware or a
peer-reviewed lab copy of it; **B** patent text (maker's claim; dimensions as printed, often "approximately"); **C**
marketplace listing, information site or forum relay; **maker** catalogue or datasheet.

**The honest bottom line.** Patents give layouts, ratios and a few dimensions; none names the catalogue model it
embodies, and none publishes a core open area for a branded product. The only real internal numbers for production
hardware remain the OSU lab copies (C05, C06), the two production louvres (Dickey 2001) and the production-engine
system (C12). So "a muffler like brand X model Y" can be offered honestly only as **family template + the maker's real
case size + a label saying which internals are sourced and which are assumed**.

### Summary for the fabricator: what to build, ranked

| # | Build | Kind | Evidence | Benefit | Effort |
|---|---|---|---|---|---|
| L1 | **Muffler pick-list by family, not by brand**: chambered/deflector, straight-through packed, multi-core, glasspack (louvred), reverse-flow turbo, tri-flow/three-pass, bullet/bottle resonator, motorcycle can + dB killer. Picking a catalogue part fills the case size (already in the tool's catalogue); the internals come from the family record with a badge: "internals from patent (B)", "from a lab copy of a production muffler (A)", "assumed". | new feature | `muffler_internals.json`; the tool already holds case sizes for these brands (web/index.html catalogue, about lines 7,969-8,042). | The owner can pick "a Super Turbo-like can" and hear something defensible, with the uncertainty shown | M |
| L2 | **Packing age slider (new → empty)** with two modes: *settled* (a void grows, the rest keeps its density) and *thinned* (density falls uniformly, resistivity by the measured fit). Floor and ceiling from measurement: a void under 10 % costs ≤ 2 dB (Selamet 2006, C09); an emptied straight-through can measured about 9 dB(A) louder at the same rpm than after repack (C). | new feature | § I4 | Lets the owner hear a tired can and tell a customer when to repack | S-M |
| L3 | **Packing input = fibre type + fill density**, with resistivity from the measured fits (glass 0.616 ρ^1.946, basalt 1.939 ρ^1.850) and a warning outside 60-130 g/L; show the race-can range (270-330 g/L) as extrapolated. | new data | `packing_materials.csv`; basalt is about 2 × glass at the same g/L (derived from Williams 2014). | Packing choice means something | S |
| L4 | **Temperature line per packing**: E-glass mat about 427 °C (800 °F, patent); Advantex roving use < 740 °C (1,364 °F), sintering 800 °C (1,472 °F); basalt loose wool 750 °C (1,382 °F); ceramic blanket 1,093-1,180 °C (2,000-2,150 °F) continuous. Warn when the Sound tab's gas temperature at the can exceeds it. | new check | makers' and patents' claims, § I3 | Stops a glass-packed can being specified right behind a turbo | S |
| L5 | **Perforate picker with real stock patterns**: 3 mm on 5.66 mm triangular (25 %, stock exhaust tube) plus sheet patterns (3/32 on 5/32 in = 32 %, 1/8 on 3/16 = 41 %, 1/8 on 1/2 = 5 %), and the rule pitch = d √(0.9069/σ) for a staggered pattern. | new data | `perforate_patterns.csv` | Owner can buy or punch what the model assumed | S |
| L6 | **Louvre open-area rule for "flow-through" louvre patches**: patch open area 100-110 % of the tube area (Tenneco patents) gives σ = 1.1 D/(4 L) over a patch of length L: 27.5 % at L = D, 9.2 % at L = 3 D (derived). Glasspack louvres stay 2-4 % (measured). | rule change | US 4,111,279; US 4,192,401; Dickey 2001 | Right open area for OEM-style louvred tubes | S |
| L7 | **Blow-out risk flag** combining: no mesh/wool wrap, holes larger than about 1/16-1/8 in (1.6-3.2 mm) facing loose fibre, core gas speed above about 30 m/s (98 ft/s), short-fibre fill. | new check | pass 3 (30 m/s NASA guide); continuous strand and wool wraps are the makers' fixes (§ I4) | Explains short packing life | S |
| L8 | **Chambered template dimensions from US 6,089,347**: case 13-17 × 9.5-10 × 4-5 in (330-432 × 241-254 × 102-127 mm), partitions 1-9/16 in (39.7 mm) apart, 3-4 in (76-102 mm) expansion chamber, 5 in (127 mm) Helmholtz chambers. Mark the angles and openings as assumed. | new data | § I1.1 | First dimensioned chambered layout | S |
| L9 | **Ranking check** against the one flow+dB comparison found: on one V8, straight-through and glasspack were 4-11 dB louder at WOT than the turbo/chambered group and flowed 1.5-2.3 × more; average power spread 4 %. | new check | Car Craft relay (C), § I2 | Sanity check of the family ordering, not of absolute levels | S |
| L10 | **Owner measurement**: cut or scope one can of each family he sells (core OD and wall, hole d and pitch or louvre size, packing mass and type, chamber lengths) and weigh the packing at each repack. | needs an owner measurement | No maker publishes these. | Replaces "assumed" badges with numbers | owner |

### I1. Internal geometry by family (from patents; full records in `muffler_internals.json`)

**I1.1 Chambered / deflector (the delta-deflector family and successors), quality B.**
- *US 4,574,914 / 4,809,812 (Flugger, Flowmaster)*: ratios already in pass 2 (case width/height 2-4.5, case/inlet area
  3-8, baffles 45-70°).
- *US 5,444,197 (Flugger, 1995)*: V-shaped first partition, a **cupped intermediate partition about 2-1/4 in (57 mm)
  behind it** (2, 1-1/2 and 1 in (51, 38, 25 mm) tested; at 1 in "high resonance"), second converging partition at about
  twice that spacing; 14-20 gauge sheet. Test (patent text, 350 cu in V8, microphone 4 ft (1.22 m) from the pipe ends):
  back pressure about 0.2 → 0.9 psi (1.4 → 6.2 kPa) at 1,500 → 5,500 rpm for the earlier design and 0.2 → 0.6 psi
  (1.4 → 4.1 kPa) for the new one; 109-128 dB(A) against 106-127 dB(A) (maker's claim; kPa derived).
- *US 6,089,347 (Flugger, Flowmaster, 2000)*: **the only chambered patent with a dimensioned layout found**. Case about
  4-5 in (102-127 mm) high, about 13 in (330 mm) long × 9-1/2 in (241 mm) wide (FIG. 1) or 17 × 10 in (432 × 254 mm)
  (FIG. 3); 16 gauge aluminized. FIG. 4 partition array: divider apex 1/2 in (12.7 mm) behind the first partition,
  partitions 1-9/16 in (39.7 mm) apart, last partition 1-1/4 in (31.8 mm) from the collector; partition ends at 1-1/8,
  1-15/16 and 2-11/16 in (28.6, 49.2, 68.3 mm) from the centreline; divider/intermediate angle about 90° (≤ 100°).
  Expansion chamber 3 in (76 mm) (FIG. 3); 3 or 4 in (FIG. 6, text inconsistent); Helmholtz chambers about 5 in
  (127 mm) long (neck not given). Claims: more than 7 dB quieter at 205 Hz at 1,500 rpm; 3-6 dB(A) above 3,500 rpm.
  The case matches the envelope of the tool's Super 40/44 entries; **that the patent is those models is inference**.
- **Parametric template**: inlet → V divider (two flat faces, angle θ) → n partitions at spacing s → collector with one
  central opening → outlet chamber (+ optional Helmholtz). Sourced: s, case size, chamber lengths; assumed: opening
  sizes, θ within 45-90°.

**I1.2 Straight-through packed (round/oval), quality A for lab internals, maker for sizes.**
Core open area 8-40 % and 2.5-5 mm (0.10-0.20 in) holes in lab and prototype work; a stock exhaust perforated tube in
Europe is 3 mm holes on 5.66 mm triangular pitch, 25 % open, 1.2 mm (0.047 in) wall (Aalco "6011"). Packing named by
makers: CRF continuous roving (DynoMax Ultra Flo, Race Bullet, VT), CFF (Borla ProXS), steel wool (Borla XR-1 Multicore),
basalt (Pypes). Case sizes added: Ultra Flo 4.5 × 9.75 in (114 × 248 mm) on 14 in (356 mm) shell, 6 in (152 mm) and 9 in
(229 mm) rounds, 8.25 × 11.5 in (210 × 292 mm) on 25 in (635 mm); MagnaFlow 12589 11 × 5 in (279 × 127 mm) × 22 in
(559 mm); Granatelli 13 × 9.5 × 6 in (330 × 241 × 152 mm). Patent variants (B): Tenneco US 5,365,025 (packed sleeve plus
annular resonating chamber; sleeve volume 10-90 % of the resonating chamber; louvres; fibreglass, wire mesh, steel wool
or basalt); US 6,158,546 (tuning chamber 3-4 D long tuned to 20-40 Hz, expansion 3-4 D, inlet gap 2-3 D). Derived check
on the latter: 20-40 Hz in a 4.9 L (300 in³) chamber needs a neck with L_eff/A about 1,430 m⁻¹ at 500 m/s, e.g. a 1 in
(25.4 mm) tube 0.72 m (28 in) long, so treat it as needing a long internal neck. Flowmaster US 5,892,186 (packed, conical
dispersing shell): retaining shell 1/16 in (1.6 mm) holes, ≥ 40 % open, 18 gauge; 3/4 in (19 mm) long-strand glass mat;
1/2 in (13 mm) ceramic layer to keep the glass under 800 °F (427 °C); A3, A4, A5 ≥ inlet area.

**I1.3 Multi-core** (Borla US 5,198,625 / 8,439,159, B): seven nested perforated tubes, 20-40 % open (about 29.6 %
typical); XR-1 Multicore bodies 4.25 × 7.88 in (108 × 200 mm) to 5.56 × 8.56 in (141 × 217 mm), steel-wool packed.
Core diameters not published (assumed: total core area 1.0-1.2 × inlet).

**I1.4 Glasspack.** Production louvres 2.2-3.8 % open, effective 2.25-2.97 mm (0.089-0.117 in), 1 mm wall, laid out as
4 rows × 4 pairs per patch in a butterfly pattern projecting into the duct (A, Dickey 2001). Two-tube variant with each
tube wrapped in glass or ceramic mat (US 4,234,054, B). Cherry Bomb 87522 13.8 × 4.3 × 4.2 in (351 × 109 × 107 mm),
2.5 in (63.5 mm) (C).

**I1.5 Reverse-flow "turbo"** (Tenneco US 4,735,283, B; DynoMax names "patented flow director" for Super Turbo, the
patent number is inferred from assignee and subject): three chambers, three tubes louvred only in the centre chamber,
example tube 2-1/4 in (57.2 mm) OD, curved flow-director plates in the end chambers about half the chamber length high
and 2-1/2 in (63.5 mm) wide, optional glass pack in the centre. Super Turbo bodies 4.25 × 9.75 in (108 × 248 mm) × 14 in
(356 mm) and 5.5 × 11 in (140 × 279 mm) × 16 in (406 mm). Perforate default from the lab copy of a production three-pass:
4.5 %, 2.34 mm (0.092 in), 0.8 mm (0.031 in) wall (A, C05).

**I1.6 Tri-flow / OEM three-pass with Helmholtz** — A from C05/C06 (all dimensions there), B from Tenneco patents: oval
tri-flow with five chambers, three louvre tubes through a phenolic-bonded glass cartridge about 3.9 × 10.3 in
(99 × 262 mm), glass about 7 µm, tuning tubes in the end chambers (US 4,846,302); louvre-flow mufflers whose tuning tube
is the unperforated end of the flow tube, louvre patch area 100-110 % of the tube area, Helmholtz band 40-700 Hz
(US 4,111,279); resonator orifices passing 5-15 % of the flow, shell about 6 in (152 mm), example tubes 1.75 in (44.5 mm)
(US 4,192,401); a stamped tri-flow with "no Helmholtz tuning" (US 5,012,891). **No OEM patent opened gives a tuning-tube
length, diameter and chamber volume together** (the formula's variables are listed; numbers are not).

**I1.7 OEM dissipative with real numbers** (Owens Corning / Futaba AU2001276892, B): outer housing 5 in ID (printed
"120 mm"; 5 in is 127 mm), perforated partition 3.3/3.2 in (83/80 mm), inner housing 2 in (50 mm) OD, 1/4 in (6 mm)
perforations, two fibre layers each 80-200 g/L (max about 300), 10-30 µm fibre; derived layer thicknesses 0.6 in
(15 mm) inner and 0.85 in (22 mm) outer. Gas 650-900 °C; 10-15 °C per mm gradient through the fill.

**I1.8 Bullet/bottle resonators** (maker): DynoMax Race Bullet 4 in (102 mm) round × 12-16 in (305-406 mm) shell on
2.5-3 in, 6 in (152 mm) × 16 in on 5 in, Mini 4 × 6.5 in (102 × 165 mm); CRF packing "up to 4 dBA" (maker's claim). Model
as a short packed straight-through.

**I1.9 Motorcycle cans.** Straight-through packed (as I1.2) plus a dB-killer: marketplace inserts for 51 mm (2.0 in)
pipes are 37-51 mm (1.46-2.01 in) OD × 150 mm (5.9 in) long; bores sold 20-35 mm (0.79-1.38 in) (C). Makers' static
claims −2 to −4 dB and repack intervals are in docs/RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md. OEM multi-chamber can
dimensions: **not found** (a Honda 1974 patent opened has none).

**I1.10 Valved**: see docs/RESEARCH_VALVED_EXHAUST_2026-11-23.md; DynoMax VT is a 4.5 × 9.75 in CRF-packed straight-
through body with a valve (catalogue).

**I1.11 Other liners (B)**: fibre-metal liner 0.125 in (3.2 mm) with normalized flow resistance about 1.0 (target 0.2-2.0)
instead of punched perforate (US 6,571,910; derived bulk resistivity about 130,000 Pa·s/m²); continuous basalt yarn
9-24 µm over stainless wool on the perforated pipe (Nakagawa / Toyota US 6,467,571).

### I2. Teardowns and measured comparisons

| Item | What was measured | Numbers | Quality |
|---|---|---|---|
| OSU three-pass copy of a production muffler (C05) | full internals, TL | in C05 | A |
| Two production louvres (Dickey 2001) | open area, effective hole, layout | 2.18 / 3.83 %, 2.25 / 2.97 mm | A |
| Production 1.2 L system vs hybrid (C12) | back pressure | in C12 | A |
| Volvo mufflers with continuous glass after 100,000 mi (161,000 km) | acoustic performance "as new" | no numbers; OSU press release 2003 | maker's claim via university |
| Car Craft shootout (forum relay; issue and mic position not given) on a 355 cu in V8 | flow at 28 in H₂O, idle / WOT dB, average hp 2,500-6,000 rpm | Race Magnum 529 cfm, 94/133 dB, 298.8 hp; Thrush glasspack 507, 92/128, 297.7; Summit welded 343, 92/125, 295.6; Flowtech Afterburner 342, 92/124, 294.8; DynoMax Super Turbo 334, 89/123, 292.6; Summit Turbo 331, 89/124, 291.5; Hooker Super Comp 321, 90/125, 292.8; Thrush Boss Turbo 297, 90/123, 292.1; Hooker Competition 232, 92/122, 286.8 | C |
| Repack on a kit car with straight-through cans after about 6,000 mi (9,700 km), "no significant packing left" | B&K 2260 meter, distance not given | 107 dB(A) before, 98 dB(A) after at 4,750 rpm (derived: 9 dB(A)); 93 at 3,750, 85 at idle after; a second owner recalls 4-5 dB(A) | C |
| Burns 22 vs 17 in (pass 3) | track dB | 1.3 dB(A) | C |
| AutoSpeed comparison (pass 3) | exteriors, internal tube sizes 40-45 mm | results pages not reached | C |

No university thesis that cuts open a branded aftermarket muffler and tabulates its insides was found (a KTH DiVA thesis
on production mufflers was refused by robots.txt again; ResearchGate and SAGE copies refused).

### I3. Packing materials

- **Resistivity vs density** (`packing_materials.csv`): measured roving 4,896 / 17,378 Pa·s/m² at 100 / 200 g/L; Williams
  fits evaluated for glass 3,112-18,509 and basalt 6,431-35,033 at 80-200 g/L (measured range 60-130); rock wool batts
  5,600-8,690 at 68-73 g/L and 3,380-3,860 at 36-40 g/L (Bies and Hansen 1980, Table 1, verified). The Bies-Hansen law
  σ = 3.18×10⁻⁹ ρ^1.53/d² is now verified in the original (K stated for d in metres); it gives 45,076 at 9 µm and 6,339 at
  24 µm for 100 g/L, and puts the basalt fit at an equivalent 19 µm fibre (derived).
- **Fibre diameters** (makers/patents): Advantex roving 24 µm (Owens Corning ST2000, ST2070); E-CR roving 17-24 µm
  (3B R25H); OEM fill 10-30 µm (OC/Futaba patent); OEM basalt yarn 9-24 µm (Nakagawa); basalt felt 13 µm (Sudaglass);
  Tenneco cartridge glass about 7 µm; AES ceramic-type bulk 4.0 µm mean (Alkegen); refractory ceramic fibre blankets:
  diameter not stated by the maker.
- **Fill densities used** (`packing_density_by_application.csv`): lab 100-200 g/L (6.2-12.5 lb/ft³); OEM patents
  80-200, max about 300 g/L (18.7 lb/ft³); one dissipative patent 150 g/L (9.4 lb/ft³) example; race-can basalt repack
  270-326 g/L (16.9-20.4 lb/ft³, derived from a supplier's bag count). 1 lb/ft³ = 16.02 g/L.
- **Temperature limits**: in L4 above. Note the two maker numbers for Advantex annealing (≥ 720 °C guide, 736 °C trade
  press). Chemical durability in simulated exhaust condensate (pH 2, 96 °C, 100 h): < 2 % (Owens Corning; table garbled,
  "weight loss" is the likely reading).
- **Stainless wool or mesh layer between core and glass**: used by MagnaFlow (mesh), Pypes (mesh), Two Brothers (wool,
  "leave it in place"), Nakagawa/Toyota (wool under basalt), Merlin ("wire wool may be needed to reduce loss"). Its
  **acoustic** effect: **no measurement found**. Modelling suggestion (inference): treat a thin wool/mesh layer as a
  resistive screen in series with the perforate (normalized resistance about 0.2-2, as for the fibre-metal liner patent)
  and expect little change below 1 kHz; the documented purpose is keeping fibre in.

### I4. Packing loss and aging

- **Measured loss of mass over time: not found.** Owens Corning's < 2 % in 100 h acid soak is a chemical test, not
  blow-out. Cofer et al. 1999 and Huff 2005 (SAE) remain abstract-only.
- **Effect on level**: void < 10 % of the fill → ≤ 2 dB at the TL peak, nothing below 250 Hz (A, C09). Fully emptied
  straight-through can → about 9 dB(A) louder overall at 4,750 rpm, 4-5 dB(A) in a second account (C). Which bands: the
  measured void study shows the loss at and above the TL peak (mid-high, about 1-2 kHz for those cans); an empty can
  falls back to a bare perforated concentric resonator (C04/C08 "empty" curves: domes about 16 dB with troughs), so the
  upper band rises most (inference from C08's empty vs packed curves).
- **Repack intervals with reasons**: Two Brothers road 5,000 mi (8,000 km) in one place and 3,000 mi (4,800 km) in another
  of the same sheet, off-road 10 h, no reason given; motorcycle brief: Yoshimura 7,000-10,000 mi, LeoVince about
  15,000 mi, FMF 10-30 h, Pro Circuit 10-15 h. Stated reasons: heat makes the packing brittle and loose so sound escapes
  the core (Dirt Bike magazine on FMF); packing compresses and breaks down, getting louder and raspier (GGB, maker's
  blog); short fibres blow out through the perforations (Owens Corning patents; OSU press release).
- **How to model a part-packed can (the slider in L2)**: settled mode (loose or bagged fill): void fraction v = 1 − f of
  the annulus at the top, rest at the original density (the C09 geometry). Thinned mode (wound continuous roving that
  stays in place but loses fibre): density f·ρ₀, resistivity from the fit (glass: 100 → 75 g/L drops σ from 4,804 to
  2,744 Pa·s/m², −43 %, derived). Bound the result between the C09 floor and the empty-can case. Both modes are
  inference built on measured end points; say so on screen.
- **Features that slow it** (makers' and patents' statements): continuous strand instead of short fibre (Owens Corning,
  Nakagawa); stainless wool or mesh wrap; small retaining-shell holes (1/16 in, 1.6 mm, at ≥ 40 % open in a Flowmaster
  patent); a ceramic inner layer to keep the glass under its limit (Flowmaster, Owens Corning/Futaba); louvres, which keep
  gas off the fibre (inference, pass 1); gas speed past the fill below about 30 m/s (NASA guide, pass 3). **Louvre
  direction (forward vs backward) effect on packing life: not found.**

### I5. Perforate details

- **Production patterns**: see L5 and `perforate_patterns.csv`. Pitch for a target open area with a 60° stagger:
  p = d √(0.9069/σ); for 3 mm holes 13.5 mm at 4.5 %, 10.1 mm at 8 %, 5.7 mm at 25 % (0.53, 0.40, 0.22 in) (derived).
  US perforated-tube makers publishing exhaust patterns: **not found**; the sheet patterns are a perforator's standard
  list, not exhaust-specific.
- **Louvres**: Dickey's effective diameter is the diameter of a circle with one opening's area; the true path is longer
  than the nominal wall (stated, not quantified). Patch geometry per L6. Louvre length, opening height and direction:
  **not published** in anything opened.
- **Grazing flow** (usable formulas, ranges): Dickey 2001 round hole: R/(ρ₀ωd) = −0.32 + 9.57 u_τ/(ωd) for
  u_τ/(ωd) > 0.05 (slope **9.57 re-checked in the PDF**: the text layer prints "19.57" where the "1" is the plus sign);
  l_eq/l_eq,0 = 1 for u_τ/(ωd) ≤ 0.03, else 0.58 + 0.42 exp[−23.6 (u_τ/(ωd) − 0.03)] (eq. 20); measured 200-1,000 Hz,
  grazing 0-36.6 m/s (0-120 ft/s), u_τ ≤ 1.6 m/s, d 2.49 mm, σ 2.1 %. Kirby 2001 (fibre-backed, σ about 0.26) and
  Rao-Munjal (M 0.05-0.2, σ 3-10 %) as in passes 1-3. Lee and Ih 2003 constants: still not found (a 2001 KAIST paper
  cites but does not print them).

### What the tool does today (read, not run)
- A louvred core choice exists ("Louvred (glasspack): 2 to 4 % open", web/index.html about line 2,247): pass 1 item 3
  is in.
- No worn-packing or repack option (grep for "worn", "repack": none).
- Catalogue already carries case sizes for the brands above (about lines 7,969-8,042); no link from a catalogue part to
  internals.

### How to validate
- L1: for each family template, run C05/C06 (three-pass), C07/C08 (packed) and C04 (resonator) through the same code path
  the template uses; the template must reproduce its source case within that case's tolerance (§ 7) before a brand case
  size is applied.
- L2: settled mode at 10 % void must stay within 2 dB of new (C09); empty mode must equal the bare-core result.
- L9: rank order only: straight-through/glasspack loudest, turbo/chambered group 4-11 dB lower at WOT on the same engine.

### Could not find or verify (updated list for this brief)
- ~~Internal layout of a chambered muffler with dimensions~~ (US 6,089,347 FIG. 3-6, approximate; angles and openings
  still unpublished).
- ~~Packing fibre diameters and temperature limits from makers~~ (glass, basalt, AES; refractory ceramic fibre diameter
  still not stated by its maker).
- ~~Bies-Hansen constant in the original~~ (verified).
- ~~Dickey 2001 eq. 21 slope~~ (9.57 confirmed; the louvre fits are qualitative only).
- Any patent or service literature giving an OEM tuning-tube length, diameter and chamber volume together: **open**.
- Core open area, hole size or packing mass of any branded aftermarket muffler: **open** (no maker publishes it).
- Measured packing mass loss vs hours or miles; measured dB vs packing age beyond C09 and one forum account: **open**.
- Flow resistivity of stainless steel wool (JASA 1963 paper not retrieved); acoustic effect of a wool/mesh layer: open.
- Louvre length/height/direction and forward-vs-backward louvre effect: open.
- OEM motorcycle multi-chamber can dimensions; dB-killer perforation patterns: open.
- A university teardown of a branded muffler: open (KTH DiVA, ResearchGate, SAGE refused).
- US perforated-tube makers' exhaust patterns (only a UK stockist's 6011 and sheet patterns found): open.
- Lee and Ih 2003 constants; Mechel and Allard-Champoux: still open.
- Left for the next pass: Holley/Hooker Aero Chamber pages (fetch failed); Car Craft original issue; Huff 2005 and
  Cofer 1999 full texts; image-ppubs PDFs that had no text layer (US 6,776,257; 4,124,092; 6,467,571 image; 9,644,509;
  8,550,210; 7,281,605) via Google Patents next time.

### Sources opened in this pass
1. R. T. Flugger, US 5,444,197 (1995). https://uspto.report/patent/grant/5444197
2. R. T. Flugger, US 6,089,347 (2000). https://patents.google.com/patent/US6089347A/en
3. R. T. Flugger, US 5,892,186 (1999). https://patents.google.com/patent/US5892186
4. Justia, patents assigned to Flowmaster Inc. https://patents.justia.com/assignee/flowmaster-inc
5. Kraai, Sager, Hill, US 5,365,025 (1994). https://patents.google.com/patent/US5365025
6. Hanson, Sterrett, US 6,158,546 (2000). https://patents.google.com/patent/US6158546
7. T. W. Hetherington, US 4,846,302 (1989). https://patents.google.com/patent/US4846302A/en
8. D. E. Sterrett, US 4,111,279 (1978). https://patentimages.storage.googleapis.com/6f/72/63/60ae3b7a8c4dd2/US4111279.pdf
9. Deaver, Sterrett, US 4,192,401 (1980). https://patentimages.storage.googleapis.com/78/db/ea/f88c884ee40c0c/US4192401.pdf
10. H. C. Macaluso, US 4,735,283 (1988). https://patents.google.com/patent/US4735283
11. H. C. Macaluso, US 5,012,891 (1991). https://uspto.report/patent/grant/5012891
12. US 4,234,054 Multi-duct muffler (1980). https://patents.google.com/patent/US4234054
13. T. R. and R. T. Harris, US 4,605,092 (1986, diesel; little used). https://patentimages.storage.googleapis.com/61/b4/c4/d491bcaa3b7584/US4605092.pdf
14. OSTI record, US 4,673,058 High performance automotive muffler. https://www.osti.gov/biblio/6168985
15. C. J. Hettich, US 12,163,450 (2024; spiral-slit core, no numbers). https://patents.google.com/patent/US12163450
16. Cofer, Knutsson, Komori, Sakai, AU2001276892A1. https://patents.google.com/patent/AU2001276892A1/en
17. G. Knutsson, US 2001/0011780 A1 (preform). https://patents.google.com/patent/US20010011780A1/en
18. D. L. and R. G. Huff, US 8,256,569 (2012). https://patents.google.com/patent/US8256569
19. M. Storm, US 6,571,910 (2003). https://patents.google.com/patent/US6571910
20. Y. Nakagawa, US 6,467,571 (2002). https://patents.google.com/patent/US6467571
21. Soichiro Honda et al., US 3,949,829 (1976; no dimensions). https://patents.google.com/patent/US3949829A/GUID-C5D7CC26-194C-43D0-91A1-9AE8C70A9BFF.html
22. Owens Corning, Composite Solutions Guide p. 14 (Silentex). https://www2.owenscorning.com/composites/pdf/rft-guide/Composite_Solutions_Guide_page14.pdf
23. 3B Fibreglass R25H (Knowde). https://knowde.com/stores/3b-fibreglass/products/3b-fibreglass-r25h
24. D. A. Bies, C. H. Hansen, "Flow resistance information for acoustical design", Applied Acoustics 13, 1980. https://www.auralexchange.com/wp-content/uploads/2020/08/Acoustic-Mateirals-Gas-Flow-Resistivity.pdf
25. Sudaglass basalt felt (DirectIndustry). https://www.directindustry.com/prod/sudaglass/product-108307-1009985.html
26. Merlin Motorsport, basalt packing product page. https://merlinmotorsport.co.uk/p/basalt-exhaust-silencer-packing-material-15-kilo-bag-ex-basalt-15
27. Morgan Thermal Ceramics, Cerablanket/Cerachem datasheet. https://www.morganthermalceramics.com/media/3993/cerablanket_cerchem-blankets_eng.pdf
28. Morgan Advanced Materials, Kaowool blankets. https://www.morganadvancedmaterials.com/media/2975/5-14-205_kaowoolblankets_072018.pdf
29. Morgan Thermal Ceramics, Superwool Plus blanket. https://morganthermalceramics.com/media/5855/3-superwool-plus-blanket.pdf
30. Alkegen, Bulk 1100T. https://alkegen.com/wp-content/uploads/product_Info_north%20america/Bulk%20Fibers/Bulk%201100T_A-5289%20_0224.pdf
31. Ohio State University news, "Study tests new muffler technology for American auto industry", 2003. https://news.osu.edu/study-tests-new-muffler-technology-for-american-auto-industry/
32. Two Brothers Racing, M2/M5 road repack kit sheet. https://cdn.shopify.com/s/files/1/1391/6795/files/Two_Brothers_Racing_M2_M5_ROAD_Re-pack_Kit.pdf
33. Two Brothers Racing, MX repack kits sheet. https://cdn.shopify.com/s/files/1/1391/6795/files/MX_Re-pack_Kits.pdf
34. Dirt Bike magazine, "Packed tight" (Mr. Know-It-All). https://dirtbikemagazine.com/silencer-packing-mr-know-it-all/
35. GGB Exhaust blog, "Why your SxS exhaust never needs repacking". https://ggbexhaust.com/blogs/tech/why-your-sxs-exhaust-never-needs-repacking-and-what-that-says-about-how-it-is-built
36. GT40s forum, "Repack silencer, what noise reduction?". https://www.gt40s.com/threads/repack-silencer-what-noise-reduction.42347/
37. Bangshift forum, "Some muffler test info" (Car Craft relay). https://bangshift.com/forum/forum/bangshift/tech-section/3202-some-muffler-test-info
38. Aalco, stainless automotive exhaust tubing datasheet. https://www.aalco.co.uk/datasheets/Stainless-Steel-Automotive-Exhaust-Tubing-Tube_459.ashx
39. WPS International perforated tube (steel-technology.com). https://www.steel-technology.com/products/wps-international/stainless-steel-perforated-tube
40. Accurate Perforating, Patterns Booklet 2023. https://accurateperforating.com/sites/default/files/2025-03/Patterns%20Booklet%202023.pdf
41. N. S. Dickey, A. Selamet, M. S. Ciray, JASA 110(5), 2001 (re-read for louvre layout and eq. 20-21). https://mae.osu.edu/sites/default/files/2021-12/J46.pdf
42. S.-H. Lee, J.-G. Ih, KAS 2001 conference paper (Lee-Ih model cited, not printed). https://koreascience.kr/article/CFKO200120828515388.pdf
43. Tenneco, DynoMax All Products Guide. https://www.usautoforce.com/wp-content/uploads/2023/03/Dynomax-All-Products-Guide.pdf
44. Borla, Pro Installer Catalog. https://www.borla.com/media/pro-installer-catalog.pdf
45. Summit Racing, MagnaFlow 12589. https://www.summitracing.com/parts/MPE-12589
46. Speedway Motors, Granatelli 91001322. https://www.speedwaymotors.com/Perforated-Tube-Muffler-w-Packing-Stainless-Steel-3-Inch-Oval,486660.html
47. cherry-bomb.org, "Glasspack mufflers". https://cherry-bomb.org/glasspack-mufflers.html
48. Walmart listing, 51 mm dB-killer insert. https://www.walmart.com/ip/51mm-Universal-Motorbike-Exhaust-Silencer-Exhaust-Insert-Muffler-Pipe-Baffle-Silver-Tone/877790155
49. AliExpress wiki, dB killer insert. https://www.aliexpress.com/s/wiki-ssr/article/db-killer-insert
50. A. Vimaladass, MSc project, Kaunas Univ. of Technology 2022 (checked; no teardown). https://epubl.ktu.edu/object/elaba:117176460/117176460.pdf
51. Checked, nothing usable: Aalto 2026 softwood-fibre paper; ICSV23 wool-carpet paper (core.ac.uk); image-ppubs PDFs without a text layer (US 6,776,257; 4,124,092; 6,571,910; 6,467,571; 9,644,509; 8,550,210; 7,281,605).

Not retrieved: Owens Corning ST2070 page (redirect), JASA 1963 steel wool (redirect off-allowlist), Huang 2018 three-pass
(SAGE client error), Justia US 5,892,186, Holley Aero Chamber page, Corvette Forum and Moparts muffler tables, a
67-72 Chevy truck forum (robots), DiVA (robots), locostbuilders (robots).
