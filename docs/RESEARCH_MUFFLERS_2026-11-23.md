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
