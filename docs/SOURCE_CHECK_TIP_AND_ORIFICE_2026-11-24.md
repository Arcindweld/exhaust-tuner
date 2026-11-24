# Source check: tailpipe exit term and baffle-hole (orifice) loss — 2026-11-24

Reading and writing only. Two owner decisions in `docs/ADVICE_ROUND_2026-11-24.md` ("Decisions for the owner") were
waiting on what the original sources say. Data: `validation/gaspath/tip_exit_sources.csv`,
`validation/gaspath/orifice_formulas.csv`. The comparison tables are reproduced by
`validation/gaspath/analysis/tip_orifice_check.py` (standard library only, under a second). Tags: verified / maker's
claim / derived / unverified. q = ½ρV², the velocity head. K is a loss of total pressure in q. 1 psi = 6.895 kPa.

## Summary for the fabricator

| # | Decision | Recommendation | What changes | Kind | Confidence | Effort |
|---|---|---|---|---|---|---|
| 1 | **Tip exit (0.4 q)** | **Drop it.** A straight tip leaves at the outside air's static pressure, and the whole velocity head is lost outside the pipe (K 1.0 total, 1.04–1.10 with a real turbulent profile). No opened source holds the exit static 0.4 q above ambient. The only geometry where about +0.4 q is right is a **turned-down tip** (90° elbow at the exit, ASHRAE 2-10: 1.4–1.5 total). So keep 0.4–0.5 q as an option for turn-downs only. | At 3 in (76 mm) and 100 m/s (328 ft/s) the back pressure falls by **0.72–1.04 kPa (0.10–0.15 psi)** between 700 °C and 400 °C. On the open 4 in (102 mm) Holdener pipe the tool's 1.0–1.7 psi becomes about 0.4–0.6 psi, against 0.7 psi measured. | rule change | high on the physics. Munjal's own table was **not** opened, so it is still unknown what his "0.4" refers to. | S |
| 2 | **Baffle holes** | **Replace** the contraction-plus-expansion sum with Idelchik's orifice formula (diag. 4-15, with the plate thickness). The page's `orificeK` is its thin-plate limit and agrees within 3 % at hole/duct area 0.1–0.56, so it can stay as coded. | Baffle-hole back pressure goes up **× 1.9–2.2** (× 2.0 at 16 mm in 32 mm). Four steady-flow sources agree within about ±10 % (Idelchik 4-15, ASHRAE 6-8, ISO 5167 permanent loss, Borda–Carnot with a vena contracta), and all are about twice the page's sum. | rule change | high (steady flow, sharp edges) | S |
| 3 | Cones under 20° (optional) | Keep Rennels as the central value. Show the ASHRAE 4-1 (Idelchik 1986) figure as the upper end. | At area ratio 0.25: Rennels 0.078 / 0.113 / 0.167 at 8° / 12° / 16°. Idelchik's 1966 table is +15 / +6 / +2 %. ASHRAE 4-1 (Idelchik 1986) is about +60 / +40 % at 12° / 16°, and not tabulated at 8°. | new check | medium (no exhaust data) | S |

The engine test (Gülmez & Özmen 2021) agrees with decision 2 when compared like for like. It cannot prove decision 2
by itself, because the gas temperature and the pulsation were not published (section 2.4).

## 1. Tailpipe exit

### 1.1 What the page does (code read, `web/index.html` on `agent121/p48` = windows-app at ca93331)

- `exhMarch`, the compressible march back from the tip, around line 31763–31767:
  `let p=P_ATM, se=s0; for(...){ const nx=P_ATM+0.4*se.q; ... p=nx; se=xSt(last.m,A,p,last.T0in); }`.
  The tip row is labelled `how:'free jet'`, and the parts list shows `'free jet, 0.4 H (Munjal 1987, 8.3), the exit at the
  outside pressure'` (line 31830).
- The comment block at lines 31654–31656 says: *"the exit's static pressure is the outside air's while the jet is
  subsonic, plus Munjal's measured free-jet element 0.4 x 1/2 rho V^2 (kept from the first method): p_e = P_atm +
  0.4 q(p_e)."* The comment contradicts itself: the exit static is said to be the outside air's, and then 0.4 q is
  added to it.
- `mufBackPressureH`, line 7869: `else if(it.kind==='tail') k=0.4;`. The comment at line 7856–7857 reads *"the free jet
  at the tailpipe end 0.4 H"* in its list of Munjal 1987 eq. 8.4 elements. The first method uses it too
  (line 31475, `head(M,v,T,[{kind:'tail',what:'free jet at the tip'}])` at line 31577). The Mufflers tab text says
  "the tailpipe's free jet 0.4 H" (line 22352).
- The Intake-tab help text (line 2836) says *"the gas leaves at the outside pressure plus Munjal's free jet (0.4
  dynamic heads)"*.

### 1.2 What the sources say

| Source (opened) | Exact location | Exit static | Total-pressure loss | Short quote |
|---|---|---|---|---|
| Idelchik et al. 1986 via ASHRAE fitting 2-1 | fitting 2-1, "Exit, Abrupt, Round and Rectangular" (diag. 11-1) | not printed; implied ambient | 1.0 uniform; 1.0–3.67 non-uniform profiles | Co "varies from 1.0 to 3.67" |
| Rennels & Hudson 2012 via `fluids` | `fittings.py`, `exit_normal()` | implied ambient | 1.0; turbulent 1.04–1.10; laminar about 2 | "ranges from about 1.04 to 1.10 for turbulent flow" |
| Neutrium (lists Crane TP-410) | "K-values for Pipe Exits" | velocity → 0 in the receiving body | 1.0 for all geometries | "all of the kinetic energy is dissipated" |
| Apsley, Manchester Hydraulics 2 | T2 §1.7 "Inlet/Outlet Head" | the receiving pressure | 1.0 | "the pressure in the jet leaving the pipe is essentially the hydrostatic pressure" |
| NASA Glenn, nozzle page | `nozzleh.html` | subsonic exit = free-stream static | — | "equal to free stream static pressure" |
| Panicker & Munjal 1981 (Part 1) | eqs. (38), (51); p. 8; conclusions p. 16 | — | no tail term; contraction (1−N)/2, expansion (1−N)²; extended outlet/inlet given the same values | "In the absence of any published data" (extended outlet, p. 8) |
| Panicker & Munjal 1981 (Part 2, flow reversal) | pp. 28, 31; conclusions p. 36 | — | no tail term; reversal-expansion ≈ 1, reversal-contraction as contraction | "approximately unity" (p. 31) |
| Munjal, Vijayasree & Chaitanya 2013 | Table 6 "Open pipe" (cites Kelkar & Patankar 2003) | — | formula unreadable in the text copy | the only 0.4 in the paper is the venturi meter's β (Eq. 2) |
| ASHRAE fitting 2-10 (Idelchik 11-14) | "Exit, Discharge to Atmosphere from a 90° Elbow" | ambient at the elbow exit | 1.4–1.5 incl. elbow | — |

**Not opened:** Munjal, *Acoustics of Ducts and Mufflers*, 1987 and 2014 (no open copy; Google Books API not allowed;
ResearchGate refused). Idelchik's handbook itself (TU Delft record embargoed; Thermopedia refused). Crane TP-410.
Miller. White. Munson. The Crane, White and Munson values for a pipe exit (K = 1.0) are therefore **not** quoted here.

### 1.3 Answers

- **(i) Correct boundary condition (verified, five sources).** For a subsonic jet the static pressure at the exit
  plane equals the surrounding static pressure. The jet's whole dynamic head is then lost downstream, outside the
  pipe. In a 1-D march with a uniform velocity this means p_e = P_atm and nothing more: the loss of 1.0 q is the jet's
  own head, which is already there. A developed turbulent profile carries 4–10 % more kinetic energy than ½ρV̄²
  (Rennels), but that extra energy is lost outside too. It does not raise the exit static.
- **(ii) A source that holds the exit static above ambient by part of q?** **None of the sources opened does, for a
  straight exit.** The upstream static does rise above a straight exit's when something sits at or just before the
  exit:
  - a turn-down tip: +0.4 to +0.5 q (ASHRAE 2-10 against 2-1, **derived** difference);
  - a perforated or orificed end plate (ASHRAE 2-1's orifice-exit table);
  - a grille or screen.

  A flared (diffusing) tip does the opposite: it lowers the upstream static, recovering 0.6–0.8 of the head
  (ASHRAE 2-4, earlier pass).
- **(iii) Where the page's term most likely came from.** The code cites Munjal 1987 §8.3, eq. 8.4, and that book
  could not be opened. **Unverified.** What was verified:
  - Munjal's source papers for the element coefficients the page uses (Panicker & Munjal 1981, both parts) give no
    tail-pipe or free-jet coefficient.
  - Munjal's later back-pressure network paper models the open pipe from Kelkar & Patankar (2003), not with 0.4.

  If a "0.4 H" does appear in Munjal's table, the page uses it as a *static* rise at the exit plane, and that cannot be
  right for a straight subsonic exit. **Derived:** when the inlet and the tip have the same bore, the static back
  pressure at the inlet equals the sum of the *internal* stagnation-pressure losses, with no exit term. The exit head
  cancels against the inlet head. So the tip term should be 0 for a static back pressure. It should be +1.0 q only
  when the page reports a total pressure. Neither convention gives 0.4. The most likely explanations, none verified:
  - a coefficient for another element (an extended outlet or a turned exit) carried into the tail row;
  - a term with a different reference point (total, or another section's head) read as a static rise.
- **(iv) Recommended value and the size of the change.** Set the tip to p_e = P_atm. In `mufBackPressureH`, make
  'tail' k = 0 for the static back pressure. In `exhMarch`, drop the `0.4*se.q` loop. Keep "turn-down tip +0.45 q
  (ASHRAE 2-10)" as an option. Optionally show the total pressure as static + 1.0 q. **Derived**, 3 in (76.2 mm) bore,
  100 m/s (328 ft/s); the bore does not change q at a given speed:

| Gas | ρ kg/m³ | q kPa | Page tip term 0.4 q | Handbook | Change |
|---|---|---|---|---|---|
| 400 °C | 0.524 | 2.62 | 1.04 kPa (0.151 psi) | 0 | −1.04 kPa (−0.15 psi) |
| 600 °C | 0.404 | 2.02 | 0.80 kPa (0.116 psi) | 0 | −0.80 kPa (−0.12 psi) |
| 700 °C | 0.363 | 1.81 | 0.72 kPa (0.104 psi) | 0 | −0.72 kPa (−0.10 psi) |

The mass flows are 0.24 / 0.18 / 0.17 kg/s (32 / 24 / 22 lb/min). At the turbine outlet the change is about the same
in kPa. It is a larger share of the total on short, open systems. On the Holdener open 4 in (102 mm) case the tip term
was 60–75 % of the tool's figure (`system_checks.csv` row 7).

**Validate:** after the change, `system_checks.csv` row 7 should read 0.4–0.6 psi, against 0.7 psi measured. No
test expectation was edited here. Tests that pin a muffler back-pressure total that includes 'tail' will move by
0.4 H.

## 2. Orifice and baffle-hole loss

### 2.1 What the page does (code read)

- `mufElems('baffle', q)`, around lines 7898–7905. For each inner baffle it pushes
  `{kind:'contraction',n:nh,what:'into baffle hole i'},{kind:'expansion',n:nh,what:'out of baffle hole i'}` with
  `nh=(dh/dch)**2`. The `how` text is *"each baffle hole at the hole's own speed (Munjal 1987, eq. 8.4)"*.
- `mufElemLoss` evaluates these on the hole head `H*nHole*nHole` through `mufBackPressureH`: `contraction`
  k = (1 − n)/2 and `expansion` k = (1 − n)² (line 7868). Per hole, on the hole head: **K_h = (1 − s)/2 + (1 − s)²**,
  where s = hole area / chamber area. On the chamber head: K = K_h / s².
- Since the advice round, line 22213 has `const orificeK=n=>(1+0.707*Math.sqrt(1-n)-n)**2/(n*n);` with the comment
  *"thin-plate orifice on the approach head (Idelchik's thin-orifice form...)"*. It is shown beside the sum at line
  22402 as "Back pressure by the thin-plate orifice formula", on the chamber head, not in place of the sum.

### 2.2 Formulas found (on the duct, i.e. approach, velocity head; × s² gives the hole head)

| Method | Formula | Source and location | Validity |
|---|---|---|---|
| Idelchik, thick- or thin-edged orifice in a straight tube | ζ = [0.5(1−s)^0.75 + τ(1−s)^1.375 + (1−s)² + λ·l̄] / s²; τ = (2.4 − l̄)·10^−φ, φ = 0.25 + 0.535 l̄⁸/(0.05 + l̄⁸) | Idelchik 2006 (3rd ed.) diag. 4-15 p. 222, τ from diag. 4-12 p. 219, as written out in the Modelica.Fluid.Dissipation documentation (`dp_thickEdgedOverall`) | Re > 10³, l̄ = t/d_h > 0.015, λ 0.02 |
| Idelchik thin orifice (the page's `orificeK`) | (1 + 0.707√(1−s) − s)² / s² = [√(0.5(1−s)) + (1−s)]² / s² | earlier brief, from memory; **numbers confirmed** by the row above and ASHRAE 6-8 | thin, sharp |
| ASHRAE 6-8 (Idelchik 1986 diag. 8-6), perforated plate | table: s 0.2 → 52, 0.3 → 18, 0.4 → 8.3, 0.6 → 2.0 at t/d 0.015; 2–20 % lower at t/d 0.2–0.6 | ASHRAE PHVAC 9 supplement, fitting 6-8 | many holes; s = total open area / duct area |
| ISO 5167-2 / ASME MFC-3M permanent loss | K = [√(1 − β⁴(1 − C²)) / (Cβ²) − 1]², β² = s, C from Reader-Harris/Gallagher | `fluids.flow_meter` (`discharge_coefficient_to_K`, `C_Reader_Harris_Gallagher`) citing ISO 5167-2:2003, ASME MFC-3M-2004 | D 50 mm–1 m, d > 12.5 mm, β 0.1–0.75, Re_D > 5,000 (β ≤ 0.56); the loss is recovered by about 6 D |
| ISO approximation | permanent loss ≈ (1 − β^1.9) × meter Δp | same, `dP_orifice` notes: "This formula can be well approximated by" | as above |
| Borda–Carnot with a vena contracta | K = (1/(Cc·s) − 1)², 1/Cc = 1 + 0.622(1 − 0.215 s − 0.785 s^2.5) | Cc from Rennels & Hudson 2012 as encoded in `fluids.fittings.contraction_sharp`; the form is the classical momentum balance (**derived**) | inlet side taken as loss-free |
| Miller, *Internal Flow Systems* 2nd ed. | not read | Fig. 14.3 (thin sharp orifice), 14.4 (edge radius), 7.14 (compressibility), 14.32 (Re), pointer only, via the Altair FlowSim manual | — |
| Crane TP-410 orifice | not read | — | — |

### 2.3 Values (script output; K on the duct head)

| s = A_hole/A_duct | hole in 32 mm (1.26 in) | Page sum | `orificeK` | Idelchik 4-15 thin | Idelchik 4-15, t = 2 mm | Borda + Cc | ISO 5167 (D 32 mm*) | ASHRAE 6-8 | page ÷ Idelchik |
|---|---|---|---|---|---|---|---|---|---|
| 0.10 | 10.1 mm (0.40 in) | 126 | 247 | 243 | 235 | 227 | 188 | — | 0.52 |
| 0.25 | 16 mm (0.63 in) | 15.0 | 29.7 | 29.9 | 29.3 | 28.0 | 24.7 | 29.0 (interp.) | 0.50 |
| 0.391 | 20 mm (0.79 in) | 4.43 | 8.84 | 9.14 | 9.00 | 8.41 | 7.71 | 8.8 (interp.) | 0.48 |
| 0.5625 | 24 mm (0.94 in) | 1.30 | 2.59 | 2.82 | 2.78 | 2.38 | 2.35 | 2.5 (interp.) | 0.46 |

\*ISO 5167 at D 32 mm is outside the standard (D ≥ 50 mm). Its small-pipe term lowers K by 10–15 % here. At D 100 mm
and Re 10⁵ the same formula gives 51.3 / 18.7 / 8.3 / 2.0 at s 0.2 / 0.3 / 0.4 / 0.6: ASHRAE 6-8 within 4 %. The ISO,
Idelchik and ASHRAE values are the same physics measured independently, and they agree within about ±5 % in the
range they share.

**Why the page's sum is half (derived).** The page adds the contraction's loss and the expansion's loss as if the
jet in the hole moved at the hole's mean speed. A sharp hole makes a vena contracta about 0.6–0.7 × the hole area.
The jet that re-expands moves 1.4–1.6 × faster than the hole's mean speed. Idelchik's form is [√(0.5(1−s)) +
(1−s)]². The page's is 0.5(1−s) + (1−s)². The missing cross term, 2(1−s)√(0.5(1−s)), is that faster jet. The two
coefficients are each right for a step between two *pipes*, where the small pipe is long enough for the jet to
reattach. They are not right for a thin plate.

### 2.4 The engine test, like for like

Gülmez & Özmen (2021) Table 2 (re-opened, **verified**): a 32 mm (1.26 in) pipe with 2 mm square-edged plates. The
lowest case is the 28 mm plate itself. The paper says the largest orifice was fitted first; there is no no-plate run.

| Load | 28 mm | 24 mm | 20 mm | 16 mm | 12 mm |
|---|---|---|---|---|---|
| 40 Nm | 1.285 kPa | 1.780 | 3.029 | 7.321 | 25.95 |
| 8 Nm | 1.275 | 1.764 | 2.943 | 6.936 | 24.11 |

The rise over the 28 mm plate at 40 Nm is 0.495 / 1.744 / 6.036 / 24.66 kPa. Compare it with [K(d) − K(28)] × q,
with ṁ 0.0116 kg/s (derived from VE in the earlier pass). No gas temperature or flow was published.

| Formula | 350 °C (24/20/16 mm) | 450 °C | 550 °C | Gas temperature × pulsation factor needed to fit |
|---|---|---|---|---|
| Page sum | −63 / −56 / −55 % | −57 / −49 / −48 % | −51 / −42 / −41 % | 1,400 K (1,124 °C if steady) |
| Idelchik 4-15, t = 2 mm | −22 / −13 / −13 % | −10 / +2 / +1 % | +3 / +16 / +15 % | 717 K (444 °C) |
| `orificeK` | −25 / −13 / −11 % | −13 / +1 / +3 % | −1 / +15 / +17 % | 705 K (432 °C) |
| ISO 5167 (out of range) | −33 / −25 / −27 % | −22 / −13 / −15 % | −12 / 0 / −3 % | 847 K (574 °C) |

- **Correction to the earlier pass** (marked in `system_checks.csv` rows 1–4). The figures headed "measured ... added
  over the 28 mm orifice" (0.62 / 1.86 / 6.15 / 24.75 kPa) are not Table 2's rise over the 28 mm plate. That rise is
  0.495 / 1.744 / 6.036 / 24.66 kPa. The earlier figures appear to add back the 28 mm plate's own predicted loss. The
  verdict does not change.
- Like for like, the orifice formula fits at a plausible 430–450 °C if the flow were steady. The page's sum would need
  about 1,100 °C. **But** the quasi-steady Δp scales with h·T, where h is the pulsation factor. A single cylinder can
  have h of 1.5–2+ (pass 1: h = 1 + 0.35η²; η is not known here). So "page sum at 450 °C with h ≈ 2" cannot be ruled
  out from this test alone.
- A second warning sign (**derived**): back pressure barely rises from 8 Nm to 40 Nm (+5.5 % on the 16 mm plate),
  although a diesel's exhaust temperature rises strongly with load. The orifice housing may sit where the gas has
  cooled, or pulsation may change with load. Either way, this test cannot calibrate an absolute K.
- **Conclusion.** The decision rests on the steady-flow data (Idelchik, ASHRAE, ISO 5167). They agree, and the page's
  sum is half of them. The engine test agrees with them in a physically plausible way, and it needs a pulsation
  factor near 2 to agree with the page's sum.

### 2.5 Recommendation and validity

Use Idelchik diag. 4-15 on the chamber (approach) head, s = hole area / chamber area, l̄ = baffle thickness / hole
diameter:
K = [0.5(1−s)^0.75 + τ(1−s)^1.375 + (1−s)² + 0.02 l̄] / s². For l̄ < 0.2 the page's `orificeK` is the same within 3 %
at s ≤ 0.56. It is 18 % low at s 0.77, where both are small. So the change can simply put `orificeK` in place of the
sum and add the τ term later.

- **Edges.** Sharp, square, unchamfered. Punched holes with a rounded or flanged (extruded) lip lose less: Idelchik
  and Miller have edge-radius charts, which were **not** opened. Label the formula "sharp-edged: upper value".
- **Thickness.** Covered by τ. It falls from 1.35 (thin) to 0 by l̄ ≈ 2–3, where a thick plate behaves as a short tube.
  The Altair manual's τ table falls to 0 at l/d 3.
- **Reynolds number.** Idelchik Re > 10³ (as transcribed); ISO Re_D > 5,000. Exhaust baffles run at 10⁴–10⁵.
- **Mach number.** The formulas are incompressible. The vena contracta moves at V_pipe/(Cc·s). On the 12 mm plate
  at 450 °C that is about 330 m/s, Mach about 0.6 (**derived**), and all formulas read 15–35 % low there (earlier
  pass). Flag a hole whose vena-contracta Mach exceeds about 0.3. Miller's Fig. 7.14 has the correction (not read).
- **Several holes in one baffle.** ASHRAE 6-8's perforated plate matches the single orifice within about 5 % for the
  same total open area. Use the **total** hole area for s. This holds while the holes are spread over the plate
  (pitch of several hole diameters) and the next baffle is far enough away for the jets to mix. No source opened
  gives the spacing at which closely spaced baffles start to interact (not verified).

## 3. Cones under 20° (decision 3, optional)

K on the inlet (small) head, area ratio 0.25 (2:1 diameter), f 0.02 in Rennels' friction term:

| Angle | Rennels 2012 (via `fluids`) | Idelchik 1966 table (via `fluids`, expansion + friction) | Idelchik 1986 (ASHRAE 4-1) | 1966 ÷ Rennels | 1986 ÷ Rennels |
|---|---|---|---|---|---|
| 8° | 0.078 | 0.090 | not tabulated | 1.15 | — |
| 10° | 0.093 | 0.110 | 0.160 | 1.19 | 1.73 |
| 12° | 0.113 | 0.120 | 0.184 (interp.) | 1.06 | 1.63 |
| 16° | 0.167 | 0.170 | 0.236 (interp.) | 1.02 | 1.41 |
| 20° | 0.238 | 0.210 | 0.300 | 0.88 | 1.26 |

Rennels and Idelchik's 1966 tables agree within 20 % below 20°. The 1986 values, as ASHRAE prints them, are
40–70 % higher. The reason (a different inlet profile, Re basis, or friction allowance) was **not** found: the 1986
diagram's conditions were not read. None of these sources is exhaust data. A megaphone or reducer right after a bend,
a merge or a turbine sees a distorted, pulsing inlet, which is expected to raise diffuser loss (qualitative, not
sourced here). **Recommendation:** keep Rennels as the central value. Show the ASHRAE 4-1 value as the upper end below
20° (as F10 proposed), and do not pick a "least-loss angle" finer than the 8–16° band, because the two families
disagree there.

## Could not verify

- Munjal, *Acoustics of Ducts and Mufflers* (1987 and 2014): the table of stagnation-pressure-drop coefficients, and
  what its "0.4 H" refers to. **Not retrieved.** The decision does not depend on it, because the physics and five
  sources agree, but the origin of the page's term is still unknown.
- Idelchik's handbook opened directly (diag. 4-14/4-15, 11-1). Used via Modelica's transcription and ASHRAE only.
- Crane TP-410 (pipe exit K 1.0; orifice permanent loss), Miller (Figs. 14.3, 14.4, 7.14), White and Munson exit
  loss: **not opened**.
- Rennels' own thin-orifice formula (with its 0.0696 term): not opened. Only his contraction coefficient was used.
- ASHRAE 2-1's orifice-exit table (s 0.2–0.9 against Re): read, but its exact geometry was not clear from the text
  extraction. Not used.
- Edge-radius and punched-lip corrections for baffle holes; baffle-spacing interaction; orifice loss under pulsating
  flow. **Open.**
- The Gülmez & Özmen gas temperature, orifice position and tap location are not published. That test cannot fix an
  absolute K.
- Why Idelchik 1986 (ASHRAE 4-1) diffuser values exceed the 1966 table by 40–70 % at 10–16°. **Open.**

## Sources opened (17)

1. ASHRAE, Principles of HVAC 9th ed., online supplement "Fitting Loss Coefficients" (fittings 2-1, 2-10, 4-1, 6-8; Idelchik et al. 1986). https://xp20.ashrae.org/SupplementalFiles/PHVAC9/Fitting_Loss_Coefficients.pdf
2. C. Bell, `fluids` library, fittings.py (`exit_normal`, `contraction_sharp`, `diffuser_conical`, Idelchik 1966 tables). https://raw.githubusercontent.com/CalebBell/fluids/master/fluids/fittings.py
3. C. Bell, `fluids` library, flow_meter.py (`dP_orifice`, `discharge_coefficient_to_K`, `C_Reader_Harris_Gallagher`; ISO 5167-2:2003, ASME MFC-3M-2004). https://raw.githubusercontent.com/CalebBell/fluids/master/fluids/flow_meter.py
4. Modelica.Fluid.Dissipation documentation, PressureLoss.Orifice (Idelchik 2006 diags. 4-1, 4-9, 4-12, 4-15). https://simulationresearch.lbl.gov/modelica/releases/msl/Modelica%203.2.1/help/Modelica_Fluid_Dissipation_Utilities_SharedDocumentation_PressureLoss_Orifice.html
5. Altair FlowSim solver manual, Orifice Plates element (Miller and Idelchik pointers, τ table). https://help.altair.com/flowsim/topics/internal/solver_technical_manual/elements/elements_orifice_plates_internal.htm
6. Neutrium, "Pressure loss from pipe entrances and exits". https://neutrium.net/articles/fluid-flow/pressure-loss-from-pipe-entrances-and-exits/
7. D. D. Apsley, Hydraulics 2, Topic T2, University of Manchester. https://personalpages.manchester.ac.uk/staff/david.d.apsley/lectures/hydraulics2/t2.pdf
8. NASA Glenn Research Center, nozzle page. https://www.grc.nasa.gov/www/BGH/nozzleh.html
9. V. B. Panicker, M. L. Munjal, J. Indian Inst. Sci. 63(A), 1981, pp. 1–14. https://journal.iisc.ac.in/index.php/iisc/article/download/3711/3749
10. V. B. Panicker, M. L. Munjal, J. Indian Inst. Sci. 63(A), 1981, pp. 21–38. https://journal.iisc.ac.in/index.php/iisc/article/download/3712/3750
11. M. L. Munjal, N. K. Vijayasree, P. Chaitanya, IJEMS 20, 2013. https://eprints.soton.ac.uk/435591/1/IJEMS_20_5_339_349_2.pdf
12. M. L. Munjal, "Recent Advances in Muffler Acoustics", IJAV 18(2), 2013. https://iiav.org/ijav/content/volumes/18_2013_27821361889035/vol_2/615_fullpaper_1238981371122068.pdf
13. M. L. Munjal, "Advances in the acoustics of flow ducts and mufflers", Sādhanā 15(2), 1990. https://www.ias.ac.in/article/fulltext/sadh/015/02/0057-0072
14. Y. Gülmez, G. Özmen, J. ETA Maritime Science 9(3), 2021 (Table 2 re-read). https://pdf.journalagent.com/jems/pdfs/JEMS_9_3_177_191.pdf
15. TU Delft repository record, Idelchik handbook (embargoed, metadata only). https://repository.tudelft.nl/islandora/object/uuid%3A70a84fdd-521c-4ee9-aeca-cecdda606052
16. Thermopedia, "Hydraulic Resistance" (refused: bot protection, not retrieved). https://www.thermopedia.com/content/857/
17. ResearchGate, double-expansion-chamber back-pressure paper (refused, not retrieved). https://www.researchgate.net/publication/344172751
