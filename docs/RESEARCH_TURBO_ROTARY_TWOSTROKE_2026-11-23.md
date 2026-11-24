# Turbocharged, rotary and two-stroke exhausts: what measurement supports (research, 2026-11-23)

Scope: how a turbine changes the exhaust sound and the sizing around it, rotary (Wankel) exhausts, and two-stroke
expansion chambers, with numbers the tool can use and check cases. Earlier briefs already cover turbine-inlet pressure
against boost (RESEARCH_GASPATH_PARTS 3.1, `validation/gaspath/turbine_inlet_pressure.csv`), turbo runner sizing and
manifold type (RESEARCH_EXHAUST_DESIGN section 4 and pass 3), the turbine TL regimes in Helmholtz number
(RESEARCH_GASPATH_PARTS 3.3 and F3), the Honda 15 dB(A) correction (it is intake), the Jones and Brown radiation
formula (`validation/jones-brown-1981/`), bike noise rules and Astrup's 125 cc source ranking
(`validation/motorcycle/`). This note does not repeat them except to cite.

Rules: every number is from a source opened in this pass, tagged verified / maker's claim / derived (arithmetic shown) /
unverified. Quotes under 15 words. Data: `validation/special-engines/` (README there).

---

## Summary for a fabricator: what to change in the tool, ranked

| # | Change | Kind | Benefit | Effort | Confidence |
|---|---|---|---|---|---|
| 1 | **Say what a turbine does to the sound with a measured size of effect.** Planning standards subtract **6 dB** from unmuffled exhaust sound power for a turbocharged engine (UFC 3-450-02 / 3-450-01: Lw = 119 + 10 log hp − T − L/4, T = 6 dB turbo). A VGT turbine's measured TL sits within 0–25 dB below 600 Hz and **falls as the vanes open**; it rises then falls with pressure ratio (Torregrosa et al. 2021); opening a wastegate cut a twin-inlet turbine's downstream TL by only about 4 dB below 1 kHz (Kabral, KTH 2016). Show "turbine: about 6 dB overall, more at low flow / closed gate, less at full gate" beside the "Tail sound after the turbine" result. | rule change + new data | stops over-promising "turbo silences it" | S | high on 6 dB as a planning figure; medium on frequency shape |
| 2 | **Error band through a turbine: ±6 dB per firing harmonic below 500 Hz.** The best published 1-D turbine (nozzles + energy sink, or a map-interpolated two-port) stayed under 6 dB error below 500 Hz and reached about 12 dB near 500 Hz. The tool's quasi-steady nozzle cannot be better than that; print it. | new check (honesty) | correct expectations | S | high |
| 3 | **Rotary port-timing presets from Mazda's own figures.** 13B-REW peripheral exhaust: opens 75° BBDC, closes 48° ATDC (393 shaft°, 262 crank-equivalent; overlap 3° primary, 16° secondary). Renesis side exhaust: 50° (high) / 40° (std) BBDC, closes 3° BTDC (317 / 307 shaft°), no overlap. 1975 12A-size: 71° / 48.5° (389.5°). Add these to the rotary card next to Norbye's RC2-60 rows (`rotary_port_timing.csv`). | new data | real engines instead of a 1965 prototype | S | high |
| 4 | **Rotary gas temperature default about 925–935 °C (1,700–1,715 °F) at full load** (1975 Mazda, DOT dynamometer series, thermal-reactor engine), up to 1,003 °C (1,837 °F) listed; 730–820 °C peak on a 13B with a racing header (NASA 1988). The page's "set the gas temperature from those" text should carry these as the default for the Sound tab when cyc = r. | rule change | resonances move with √T: 930 °C vs a piston 750 °C shifts every pipe mode about +7 % | S | medium (probe location not stated) |
| 5 | **Jennings tuned-length event: say which event the length times.** His 1964 Villiers pipe: lead-in 10.75 in (273 mm) from 20° at 6,500 rpm and **3,500 ft/s** near the port; closed end 35.75 in (908 mm) from 140° (exhaust open → transfer close) at 1,700 ft/s. The tool's form (full 160° duration) gives 41.8 in (1,063 mm), 17 % longer. Both are "Jennings"; the page should show which one it uses and the 1964 check case. | new check | avoids a 15–20 % length disagreement with an old article confusing a builder | S | high (arithmetic) |
| 6 | **Twin-scroll / divided-manifold pairing helper by firing order** (derived from firing order with the tool's own pulse-spacing code): four 1-3-4-2 → 1+4 / 2+3; cross-plane V8 BMW 1-5-4-8-6-3-7-2 → turbo A 1+6 / 4+7, turbo B 2+8 / 3+5 (each scroll 360° apart; autozine); GM numbering 1-8-4-3-6-5-7-2 → 1+6 / 4+7 and 8+5 / 3+2 (derived). Same-bank V8 grouping gives 90-180-270-180 and blowdown interference (Ford/AVL SAE 2011-01-0337). | new feature | correct divided housings on V8 builds | M | high (geometry) |
| 7 | **Temperature drop across the turbine: derived formula with measured anchors.** T4 = T3 [1 − η (1 − PR^−(γ−1)/γ)]: at T3 950 °C, γ 1.33, η 0.65–0.75 → ΔT ≈ 80–90 K at PR 1.5, 125–145 K at PR 2.0, 160–190 K at PR 2.5. HP Academy (educator) quotes 150–200 °C or more; one measured rotary turbo pair dropped only 18–34 K (NASA 1007R). Use T4 from this for every pipe after the turbine (sound and sizing). | rule change | post-turbine resonances and gas speed | S | medium |
| 8 | **Wastegate mounting check:** Garrett: 45° entry ideal, a 90° mount can cut gate flow by up to 50 %, never on the turbine housing. Add as a warning in the gate sizing. | new check | over-boost risk | S | maker's claim |
| 9 | **Surge / flutter is a 4–20 Hz event, not a pipe tone.** Deep surge about 4 Hz, mild surge about 12 Hz near the plenum Helmholtz frequency (14.6 Hz calc.) (Liu et al. 2026); automotive surge detection uses <20 Hz (Bühler et al. 2019). If the tool adds lift-off flutter to the audio, it is a 5–20 Hz modulation of compressor noise set by the charge-pipe volume (Helmholtz), not exhaust. | new data | sound realism | M | medium |
| 10 | **Two-stroke noise limits for the tab:** CIK-FIA karting 108 dB dynamic pass-by (2012); FIM motocross 2 m max 112 dB(A) (ACU copy). Competition kart LEP 100 dB(A) at 4 m against a rental four-stroke's 81. Show beside the chamber result. | new data | compliance | S | high |
| 11 | **Stinger by displacement as a sanity range** (Jennings 1964): 250 cc 1.25 in (31.8 mm), 125 cc 1.0 in (25.4 mm), 80 cc 0.875 in (22.2 mm), 50 cc 0.75 in (19.1 mm). | new data | catches typo-sized stingers | S | high (old source) |
| 12 | **Which temperature to type in:** a thermocouple reads about 20 K below the time-averaged gas, and energy from a time-average is about 10 % below the mass-averaged (Caton SAE 820050). Note this beside every EGT input. | rule change | consistent inputs | S | high |
| 13 | **Measure:** pre- and post-turbine EGT and pressure on one customer turbo car at 3 loads; a rotary tailpipe recording at 3 rpm with EGT. | needs an owner measurement | closes rows 4 and 7 | M | — |
| 14 | **Post-turbine pipe check against Holdener with a Mach readout.** Same 6.0 L S480: single 3.0 in (76 mm) with 90° bends and a muffler 847 hp, 3.5 in (89 mm) 884 hp, open 4.0 in (102 mm) 920 hp; 1.9 / 0.9 / 0.7 psi (13.1 / 6.2 / 4.8 kPa) after the turbine. Derived exhaust flow 0.82–0.89 kg/s (108–118 lb/min) puts the 3.0 in near Mach 0.8, so compare *static* pressure and show Mach; flag post-turbine Mach above about 0.5. | new check | catches undersized downpipes at high power | S | medium (tap location unknown) |

---

## 1. The turbine as a muffler

**Findings.**
- *Overall effect, planning standard (verified, three copies).* US Unified Facilities Criteria (Power Plant Acoustics
  UFC 3-450-02, and UFC 3-450-01 2022 appendix B-14.3) estimate the unmuffled exhaust sound power of a reciprocating
  engine as Lw = 119 + 10 log10(rated hp) − T − L/4 dB, with T = 6 dB for a turbocharged engine and 0 without, and L the
  exhaust pipe length in feet. One extraction of the 2022 PDF read the base as 134 (garbled); the tpub copy and the
  CED course copy both read 119. Octave-band corrections (Table B-19) were not legible. This is for industrial engines
  (generators, compressors), so treat 6 dB as the order of magnitude, not a car figure. The same standard's turbo air
  inlet table (B-18) gives octave corrections for intake noise (31 Hz to 8 kHz), recorded but not used here.
- *Frequency, vane and pressure-ratio dependence (verified trends).* Torregrosa, García-Cuevas, Inhestern, Soler (IJER
  22(4), 2021, CMT Valencia) measured and modelled a VGT radial turbine: TL plotted 0–25 dB over 0–600 Hz; "The
  transmission loss decreases as the stator vanes open"; TL grows as effective area drops; with pressure ratio it rises
  to a peak at low expansion ratio then falls slightly. Individual dB values are only in figures (not read).
- *Regimes (verified, earlier brief, extended).* Tiikoja's thesis defines He = ka with a = the mean of the inlet and
  outlet duct radii and c the mean of the two sides (closes that open question). Below He 0.2 TL is flat and set by
  losses, 0.2–0.35 it rises as the internal volume acts as a small expansion chamber, above 0.35 peaks from bypass-gate
  cavities and blade-path cancellation. Tested turbines: GT1752 (A/R 0.47, 40 mm scroll inlet, 9 blades, 22 mm rotor
  radius), GT1749V VTG (A/R 0.42, 43 mm, 9 blades, 21 mm; closed / 50 % / open), KKK K24 (A/R 0.41, 52 mm, 12 blades,
  29 mm).
- *Wastegate (verified, slide text).* Kabral (KTH CCGEx doctoral conference 2016): opening the wastegate lowered the
  downstream TL of a twin-inlet turbine by only about 4 dB below 1 kHz; below 1 kHz the inlet-to-outlet TL was the same
  for either inlet, and the TL between the two inlets was of the same order as inlet-to-outlet. So a twin-scroll
  housing passes sound between its scrolls about as strongly as through the turbine, and a fully open gate does not
  remove the turbine's muting. In the tool: the gate's parallel nozzle should cut the turbine's attenuation by a few dB
  at most, not bypass it.
- Ruppert et al. (SAE 2019-01-1488, abstract): low-frequency attenuation set by impedance steps and rising with mass flow
  and pressure ratio; high-frequency TL from interference in the stator; their generic model improved accuracy up to 5 dB.

**How 1-D codes represent the turbine (verified).** Torregrosa 2021: stator and rotor as variable-area nozzles with an
energy sink between, areas from an effective-section model, power from the map efficiency; or the whole turbine as an
interpolated acoustic transfer matrix over reduced speed, expansion ratio and vane position. The tool's quasi-steady
equivalent nozzle (≈ line 10440, checked in the earlier brief) is the first approach without the internal volume, so it
covers He < 0.2 (firing orders of car engines; ka 0.2 ≈ 550 Hz in a 2.5 in, 63.5 mm duct at 550 m/s, earlier brief) and
misses the volume-driven rise above it.

**Error the tool should show.** ±6 dB per harmonic below 500 Hz is the published best for a 1-D turbine (Torregrosa
2021: under 6 dB in most cases, about 12 dB near 500 Hz, RMSE of the first six harmonics under 5 dB).

**Simple element the tool can add (proposal).** Nozzle (as now) + a lumped volume equal to the turbine housing's free
volume between inlet flange and wheel, placed upstream of the nozzle. This adds the 0.2–0.35 He rise. No measured
housing volumes were found; estimate from the scroll inlet diameter × scroll length in Tiikoja's table (for example
GT1752: π/4 × 40² × 285 mm ≈ 0.36 L, **derived**, an upper bound because the scroll tapers). Expected error: the ±6 dB
above; unvalidated.

**Wastegate rejoining (screamer vs plumbed back).** No measured level or spectrum comparison found; forum audio only
(not used). Physics the tool already has: a dumped gate flow is an open-ended second outlet before the muffler, so its
level is the gate fraction of flow radiating with no muffler (the existing jet-noise model at the gate tube, `docs/research/jet_noise.md`).

**What remains audible on a turbo engine.** Whistle and blade-pass bands (Pai et al. ICSV22 2015: constant tone
500–1,000 Hz, whistle 1.2–4.5 kHz, rotating noise to 13 kHz; already on the page); surge: deep about 4.2 Hz, mild about
12 Hz near a 14.6 Hz Helmholtz estimate (Liu et al., ASME GT2026-176266); automotive systems flag surge at dominant
frequencies below 20 Hz (Bühler et al., IJTPP 2019, plenums 0.44–3.23 dm³). Blow-off valve acoustics: nothing measured
found.

## 2. Turbo manifold, downpipe and gate numbers

- **Pulse vs constant pressure, runner length/volume:** measured and simulated effects are in RESEARCH_EXHAUST_DESIGN pass 3
  (cast log vs tubular +6.5 %; 12 ft more pre-turbine pipe, boost about 500 rpm later, same peaks; Kim et al. sweep).
  Nothing new found.
- **Pairing by firing order** (derived from firing order; source for the BMW layout: autozine technical school; for the
  problem: Agarwal et al., Ford/AVL, SAE 2011-01-0337, "uneven firing intervals (90°-180°-270°-180°)" per bank on a
  twin-turbo 90° V8 with log manifolds; fixes studied: twin-scroll, staggered exhaust cam timing, a balance tube).
  BMW order 1-5-4-8-6-3-7-2 at 90° steps puts 1, 4, 6, 7 at 0/180/360/540° and 2, 3, 5, 8 at 90/270/450/630°: each
  group of four is evenly 180° apart, and the scroll pairs 1+6, 4+7, 2+8, 3+5 are each 360° apart. GM order
  1-8-4-3-6-5-7-2 gives the same: {1,4,6,7} and {8,3,5,2}; scrolls 1+6 / 4+7 and 8+5 / 3+2. The Headers tab's
  `analyzeGroup` can find these by search over pairings; the new feature is to offer them for "twin-scroll".
- **Turbine-inlet ratio:** unchanged from the gaspath brief (1.5 × boost gauge default, 1.3–1.8 measured). No new
  engines found.
- **Downpipe sizing with mass flow basis (derived).** Holdener's 6.0 L S480 test (1.9 / 0.9 / 0.7 psi, 13.1 / 6.2 /
  4.8 kPa, after the turbine with 3.0 / 3.5 / 4.0 in pipes at 847–920 hp). Assumed BSFC 0.60 lb/hp·h and AFR 11.8:
  air 100–109 lb/min (0.76–0.82 kg/s), exhaust 0.82–0.89 kg/s (108–118 lb/min). In a single 3.0 in × 0.065 in wall
  pipe at 973 K the mean speed would be 480–520 m/s (Mach about 0.8; dynamic pressure about 49 kPa, 7 psi); 3.5 in
  gives 370–400 m/s, 4.0 in 285–310 m/s. The article (re-opened) confirms the 3.0 in is one pipe with a single
  straight-through MagnaFlow and 90° bends, so 1.9 psi (13.1 kPa) static after the turbine is low for that speed:
  either the flow assumption is high (fuel and BSFC not stated) or the tap reads a static pressure lowered by gas speed.
  **Use:** compare the tool's *static* pressure at the turbine outlet, and print its Mach; do not tune to this case until
  the tap is known. Practical reading for a builder: at about 850–920 hp, 3.0 in after the turbo cost about 73 hp
  (−8 %) against an open 4.0 in, 3.5 in with a muffler cost 36 hp (−4 %) (`cases.json` T1).
- **Wastegate:** Garrett GVW 40/45/50/60 mm; 45° entry ideal; "90°" mounting can reduce gate flow capacity by up to 50 %;
  never mount it on the turbine housing (maker's claim). A retailer guide ties 38–40 mm to 1.6–2.0 L small turbos, 45 mm
  to 2.0–3.0 L street singles, 50–60 mm to big six/V8 (maker's/retailer's claim, no test). Turbosmart's sizes are in the
  exhaust-design brief.
- **Temperature across the turbine.** Measured pairs found only for a turbocharged single-rotor rotary (NASA 1007R,
  1988): 1,423 → 1,361 °F (773 → 738 °C) at 7,990 rpm, 167.6 psi BMEP; 1,457 → 1,425 °F (792 → 774 °C) at 8,003 rpm,
  197 psi; simulated 1,573 → 1,410 °F (856 → 766 °C). HP Academy (diesel course, educator's claim): 150–200 °C or more
  across the turbine. Derived isentropic drops in the summary table (row 7). The measured NASA drops are small;
  whether gas bypassed the turbine is not stated, so use them as a lower bound.

## 3. Rotary (Wankel) exhausts

**Port timing (verified).** In eccentric-shaft degrees on the 1,080° rotor cycle (the page's convention; duration =
EO BBDC + 270 + EC ATDC):

| Engine | Exhaust port | EO BBDC | EC ATDC | Duration shaft° (crank-equiv.) | Overlap | Source |
|---|---|---|---|---|---|---|
| 13B-REW | peripheral | 75 | 48 | 393 (262) | 3° primary, 16° secondary | Mazda Tech. Review 21 (2003); MotoIQ |
| Renesis high power | side, two per chamber | 50 | −3 (3 BTDC) | 317 (211) | about −6° | Turner et al. 2021; RX-8 service manual |
| Renesis standard | side | 40 | −3 | 307 (205) | none | RX-8 service manual |
| 1975 Mazda 1.1 L (12A size) | peripheral | 71 | 48.5 | 389.5 (260) | 16.5° | DOT-TSC-NHTSA-78-8 |

Mazda's own reason for the side port: later exhaust opening for a longer expansion, and no overlap to cut retained
exhaust (Mazda TR 2003, as paraphrased by australiancar.reviews, which also says the Renesis exhaust port area is
"almost double" the 13B-REW's, not confirmed in the Mazda PDF). The Mazda review's table is garbled in extraction and
one cell reads 3° ATDC for Renesis exhaust closing; the service manual and Turner's measured engine say 3° BTDC, used here.
Bridge-port and full peripheral-port race timing: **not found** in an opened source (Racing Beat's header page has no
numbers).

**Temperature (verified).** 1975 Mazda 1.1 L, DOT series dynamometer test (thermal reactor and air injection, probe
location not stated, OCR): about 1,700 °F (927 °C) at full load across 2,000–6,000 rpm (1,702 °F at 2,000; 1,700 °F at
5,000 / 95.5 bhp; 1,714 °F at 6,000 / 99.8 bhp), the highest listed 1,837 °F (1,003 °C) at 5,000 rpm part load, idle
1,268–1,409 °F (687–765 °C); exhaust pressure up to 128 in H₂O (31.9 kPa, 4.6 psi) at 5,000 rpm and 100 lb-ft.
NASA (1988): a 13B with a racing header peaked at 730 °C, 820 °C with a thin rotor coating. The page's existing figures
(street RX-7 turbo about 700 °C at 12 bar, 12A racer 960 °C, 1,300 K full load) agree in range.

**Firing frequency and sound (derived; spectra not found).** One exhaust pulse per rotor per shaft turn (already in the
tool). A two-rotor at rpm N fires at 2N/60 Hz, the same as a four-cylinder four-stroke; the R26B (700 PS, 515 kW at
9,000 rpm; 62 kg-m, 608 N m at 6,500; Mazda) fires at 4 × 9,000/60 = 600 Hz, the V8 four-stroke's rate. The difference
is the pulse shape: each peripheral exhaust event lasts about 260 crank-equivalent degrees out of 360 between pulses
from one rotor and opens a sharp-edged port with no valve curtain (Norbye, already on the page), so per-rotor the pipe
sees an almost continuous, sharply opened flow; Mazda's switch to side ports cut the event to about 205–211. **No
measured order spectrum of a rotary exhaust was found** (787B, 13B peripheral, or any). The only acoustic rotary study
opened (Magryta et al., Combustion Engines 2026, Aixro XR50 294 cc single rotor) gives band maxima of 86.6 dB at
4–6 kHz at 5,000 rpm with no order analysis; not used.

**What a piston 1-D model needs for a rotary (from Turner 2021 and the port table).** AVL BOOST has a dedicated Wankel
domain (Turner et al.: "the only 1-D" package with one, their claim). The changes: chamber volume law from the
trochoid geometry instead of slider-crank; port open area against shaft angle from the port edge crossing by the apex
seal (a ramp, no valve lift curve); 1,080° cycle with three chambers per rotor sharing each port; overlap as a port
geometry result (side ports cannot overlap, Norbye). The tool's 4-stroke solver can approximate a rotor as a
"cylinder" with 360° firing interval, exhaust duration from the table above × 2/3 and a square-edged lift profile —
proposal, unvalidated. Check data: Turner's measured Renesis timing and 1.7 bar absolute exhaust boundary; the DOT EGT
and exhaust-pressure table.

**Header and muffler guidance.** Racing Beat sells long-primary road-race headers and recommends presilencers on early
cars but publishes no lengths (opened, no numbers). Ro-80 separate silencer per rotor (Norbye) is already on the page.
One documented street build (MotoIQ FD RX-7, 13B-REW bridge and semi-peripheral port, turbo, recirculated gates): 4 in
(102 mm) downpipe, 3.5 in (89 mm) system, a 8 × 5 × 13 in resonator plus a 10 × 7 × 16 in oval muffler, 1,640 in³
(26.9 L) of boxes, about 20 × the 1.3 L rated displacement (**derived**); the author calls rotaries hot and loud and
chose the largest boxes that fit; no dB measured. A volume check for rotary builds could start from that ratio
(proposal, unvalidated).

## 4. Two-stroke expansion chambers

The tool already implements Blair (temperatures 650 / 600 / 500 / 350 °C by class, section shares 0.10 / 0.41 / 0.14 /
0.11 / 0.24, K0 / K1 / K2) and Jennings (1,700 ft/s, header 6–8 diameters, 10–15 % over port area). New this pass:

- **Jennings 1964 (verified):** 3,500 ft/s (1,067 m/s) for about the first foot after the port; divergent 8° to a 6:1
  area ratio; convergent 15° tuned to its midpoint; stinger diameters by displacement (row 11); stinger length
  calculated then +50 % and trimmed. Villiers check case in `cases.json` S2 (row 5).
- **Stinger and seizure:** no measured temperature or power against stinger diameter was found in an opened source
  (forum threads only). Not added.
- **Mean EGT by type:** nothing beyond Blair's table (in the tool) and Ismail's 450 / 300 °C (already rejected on the
  page). Outboard, chainsaw, scooter: not found. QUB's Kee et al. (SAE 983072) measured EGT with paired thermocouples
  but the abstract gives no values. Caton (SAE 820050): thermocouple ≈ time-averaged −20 K; energy from time-average
  ≈ 10 % below mass-averaged (row 12).
- **Sensitivity check (Motocross Action, KTM 125, magazine dyno):** a 1 × 0.5 in dent 6 in from the flange cost 0.5 hp at
  6,000 and 11,000 rpm and 1.0 hp at peak; belly dents changed +0.1 to +0.2 hp; a centre-cone dent nothing. A model that
  loses area in the header should drop more than one that loses it in the belly.
- **Sound:** Jones formula (verified, in repo): p(r,t) = ρ₀ A (du/dt) / (2πr) at the retarded time, u the outlet
  velocity, A the outlet area, ρ₀ and c₀ atmospheric, hemispherical (monopole above a reflecting plane), compact outlet,
  no jet turbulence term — already the page's default. Order content: one pulse per cylinder per revolution (in the
  tool). Silencer: Astrup 0.62 → 1.85 L, −4 to −5 dB, no power loss (in repo). Limits: row 10.
- **Diffuser angle, steady-flow evidence:** Ishikawa and Nakamura (JSME Int. J. 32(4), 1989, abstract) correlate conical
  diffuser effectiveness as ηp = 1 − 0.0415α for cone angles 2α of 6.8–30° and area ratio above 3 (steady, uniform
  inlet). Read with α as the half-angle: 8° included → 0.83, 15° → 0.69, 30° → 0.38 (**derived**; if α is the full
  angle the numbers fall faster: check the paper before coding). It supports Jennings's 7–10° diffusers on recovery
  grounds; it says nothing about unsteady pulse reflection, which is what sets band width.
- **Measured pipe-length optimum:** Kelsay and Margolis (SAE 750859, 1975) ran a variable-length chamber with five
  tailpipes on a Yamaha 360 and found an optimum; Blair and Johnston (SAE 700123, 1970) proposed design from measured
  port pressure diagrams. Abstracts only, no numbers.
- **Bell, Naitoh & Nomura, Cartwright & Fleck:** not opened (a full-book copy found online was not used: copyright).

## 5. Check cases

`validation/special-engines/cases.json`: turbo T1–T6, rotary R1–R5, two-stroke S1–S5. Full geometry plus a measured
result exists for T1 (with the single/dual caveat), T2, R1 (timing + EGT + back pressure), S1 and S2 (design only).
The rest are partial and say so.

## Sources opened

1. UFC 3-450-02 Power Plant Acoustics, engine exhaust (tpub mirror). https://buildingcriteria2.tpub.com/ufc_3_450_02/ufc_3_450_020017.htm
2. UFC 3-450-01 Noise and Vibration Control, 2022. https://www.wbdg.org/FFC/DOD/UFC/ufc_3_450_01_2022.pdf
3. CED Engineering, "An Introduction to Sound Level Data for Mechanical and Electrical Equipment" (adapted from UFC). https://www.cedengineering.com/userfiles/Intro%20to%20Sound%20Level%20Data%20for%20Mech%20&%20Elec%20Equip.pdf
4. A. J. Torregrosa, L. M. García-Cuevas, L. B. Inhestern, P. Soler, "Radial turbine sound and noise characterisation with acoustic transfer matrices by means of fast one-dimensional models", IJER 22(4), 2021. https://riunet.upv.es/bitstream/10251/163203/7/
5. H. Tiikoja, thesis, TalTech 2014. https://digikogu.taltech.ee/en/Download/f817b3ba-f185-4a4d-aeff-f059e315c995
6. H. Ruppert et al., SAE 2019-01-1488 (abstract). https://saemobilus.sae.org/content/2019-01-1488
7. R. Veloso, Y. Elnemr, F. M. Reich, S. Allam, SAE 2012-01-1560 (abstract, no numbers). https://saemobilus.sae.org/content/2012-01-1560
8. A. V. Pai, S. Walsh, D. O'Boy, R. Chen, "Turbocharger surge noise measurement and solution", ICSV22, 2015. https://core.ac.uk/download/288375143.pdf
9. I. Jaimes, A. Millot, J. Charley, compressor acoustic characterisation, CFM 2017 (compressor only). https://core.ac.uk/download/199285199.pdf
10. Y. Liu, S. Spence et al., ASME GT2026-176266. https://www.tara.tcd.ie/bitstreams/16e2add5-7fcb-43ff-a757-9001981f7c0e/download
11. Bühler et al., "Surge limit prediction for automotive air-charged systems", IJTPP 4(4) 34, 2019. https://www.mdpi.com/2504-186X/4/4/34
12. Garrett Motion, GVW external wastegates. https://www.garrettmotion.com/racing-and-performance/performance-catalog/gvw-external-wastegates/
13. NZ Performance, external wastegate size guide (retailer). https://nzperformance.co.nz/blogs/tech-guides/external-wastegate-size-guide
14. HP Academy, diesel tuning, EGT sensors. https://www.hpacademy.com/courses/practical-diesel-tuning/required-sensors-exhaust-gas-temperature/
15. A. Agarwal et al., "Blowdown Interference on a V8 Twin-Turbocharged Engine", SAE 2011-01-0337 (abstract). https://saemobilus.sae.org/articles/blowdown-interference-a-v8-twin-turbocharged-engine-2011-01-0337
16. Autozine Technical School, forced induction 4 (twin-scroll). https://www.autozine.org/technical_school/engine/Forced_Induction_4.html
17. H. Kinoshita et al., "New Rotary Engine RENESIS", Mazda Technical Review 21, 2003. https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2003/files/2003_no002.pdf
18. Mazda RX-8 service manual, engine specification. https://www.foxed.ca/rx7manual/2003mazdarx8/esicont/en/srvc/html/BHE010002000T04.html
19. australiancar.reviews, Mazda 13B-MSP Renesis. https://australiancar.reviews/?p=52354
20. J. Turner et al., "Further Investigations into ... Eliminating Port Overlap in Wankel Rotary Engines", 2021. https://core.ac.uk/download/376906819.pdf
21. MotoIQ, Project FD RX7 part 13, porting the 13B-REW. https://motoiq.com/project-fd-rx7-restomod-part-13-porting-the-13b-rew
22. W. F. Marshall, K. R. Stamper, DOT-TSC-NHTSA-78-8 (1975 Mazda rotary), 1978. https://rosap.ntl.bts.gov/view/dot/10498/dot_10498_DS1.pdf
23. R. Kamo, P. Badgley, D. Doup, "Adiabatic Wankel Type Rotary Engine, Phase II", NASA, 1988. https://ntrs.nasa.gov/api/citations/19890008228/downloads/19890008228.pdf
24. Mazda, R26B pages. https://www.mazda.com/en/experience/mspr/motorsports/lemans/r26b/ ; https://origin.wwwmazdacom.mazda.com/en/innovation/lemans30th/r26b
25. Mazda, SAE 920309 (abstract). https://saemobilus.sae.org/papers/mazda-4-rotor-rotary-engine-le-mans-24-hour-endurance-race-920309
26. P. Magryta, G. Barański, M. Biały, Combustion Engines 204(1), 2026. https://www.combustion-engines.eu/pdf-210988-129490?filename=Acoustic+source.pdf
27. Racing Beat, rotary exhaust headers tech tip (no numbers); misc tips (intake only). https://www.racingbeat.com/mazda/performance/rotary-tech-tips/headers.html
28. G. Jennings, "Tuned exhaust for the two-stroke", Cycle World, Nov 1964. https://issues.cycleworld.com/article/1964/11/1/tuned-exhaust-for-the-two-stroke
29. F. Ortenzi, A. Bossaglia, Energies 16, 4947, 2023. https://iris.enea.it/retrieve/d3f7bf65-ba6e-4575-a345-c01c478ac13f/A%20One-Dimensional%20Numerical%20Model%20for%20High-Performance%20Two-Stroke%20Engines.pdf
30. R. J. Kee et al., SAE 983072 (abstract). https://saemobilus.sae.org/papers/measurement-exhaust-gas-temperatures-a-high-performance-two-stroke-engine-983072
31. J. A. Caton, SAE 820050 (abstract). https://saemobilus.sae.org/content/820050/
32. FIA, "Noise limitation and control in Karting", 2012. https://www.fia.com/news/noise-limitation-and-control-karting-directions-use
33. A. Bevilacqua et al., "Racing in Kart Dromes", Acoustics 6(4) 64, 2024. https://mdpi.com/2624-599X/6/4/64
34. Motocross Action, speed dents test. https://motocrossactionmag.com/this-much-we-know-the-truth-about-speed-dents-rock-dings-and-pipe-catastrophies
35. MotoIQ, Project FD RX7 part 27, exhaust. https://motoiq.com/project-fd-rx7-restomod-part-27-fabricating-the-exhaust-with-vibrant-performance-and-sp-mufflers/
36. K. Ishikawa, I. Nakamura, conical diffusers, JSME Int. J. Ser. 2 32(4), 1989 (abstract). https://www.jstage.jst.go.jp/article/jsmeb1988/32/4/32_4_559/_article/-char/en
37. R. E. Kelsay, D. Margolis, SAE 750859 (abstract). https://saemobilus.sae.org/content/750859 ; G. P. Blair, M. B. Johnston, SAE 700123 (abstract). https://saemobilus.sae.org/content/700123
38. M.-H. Lu, M. U. Jen, "Gain and Loss of NVH Characteristics from Naturally Aspirated to Turbocharged Engine", SAE 2007-01-2282 (abstract, no numbers). https://saemobilus.sae.org/content/2007-01-2282
39. R. Kabral, CCGEx doctoral conference slides, 2016. https://www.ccgex.kth.se/polopoly_fs/1.683879!/CCGEx_CoD_2016_10_28_RaimoKabral.pdf ; Kabral CCGEx page (no numbers). https://www.ccgex.kth.se/polopoly_fs/1.746686!/RaimoKabral.pdf
40. H. Tiikoja, H. Rämmal, M. Åbom, H. Bodén, SAE 2011-24-0221 (abstract, no numbers). https://saemobilus.sae.org/articles/investigations-automotive-turbocharger-acoustics-2011-24-0221
41. Opened, no usable numbers: Perrin exhaust decibel testing (charts not in text); Brusa et al. Energies 18 1721 (T4 model, no pairs); Usai et al. 2022 (cold gas stand); ih8mud 1HD-FTE thread (data in images); mvdirona Cummins (post-turbo only).

## Could not verify / not retrieved

- Turbine TL values in text against frequency, pressure ratio or gate position (figures only in Torregrosa 2021 and
  Tiikoja; diva-portal theses of Rämmal, Kabral, and the CCGEx report refused fetching by robots rules; academia,
  contentdm failed). UFC Table B-19 octave corrections not legible.
- Screamer vs plumbed-back gate: no measured level or spectrum. Blow-off valve acoustics: none.
- Downpipe sizing with measured backing beyond Holdener; where Holdener's post-turbo pressure tap sits (single 3.0 in pipe confirmed).
- Measured T3/T4 pairs on a piston gasoline turbo engine (Aghaali's KTH thesis refused by robots rules).
- A same-engine NA vs turbo exhaust noise comparison (SAE 2007-01-2282 has one; abstract gives no numbers).
- Bridge- and peripheral-port race timing for 13B / 20B / 26B; measured rotary exhaust order spectra (787B or any);
  published rotary header lengths; SAE 920309 full text.
- Bell, Naitoh & Nomura, Cartwright & Fleck constants; measured stinger-diameter effects on temperature and power;
  mean EGT for outboards, chainsaws, scooters; published two-stroke dyno comparisons with full pipe geometry
  (a student design report on jawamania.info redirected in a loop and was not retried).
