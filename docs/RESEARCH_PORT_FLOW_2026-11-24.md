# Cylinder-head port flow library: flow-bench data for the preset engines (2026-11-24)

Data: `validation/port-flow/` (`heads.json`, `port_flow.csv`, `patterns.csv`, `tool_comparison.csv`, README, and
the script in `analysis/`). Documentation and data only: `web/index.html`, the tests and
`validation/preset-data/presets_verified.json` were not edited.

## Summary for the fabricator (one page)

A flow bench pulls air through a port at a fixed suction (normally 28 in of water, 6.97 kPa) and reads cfm at each
valve lift. That reading converts exactly into an "effective valve area", the number the page's wave model uses at
each crank angle. This pass collected **90 head records (509 lift points) from 75 sources opened**: 23 maker sheets
(A), 24 named tests (B), 43 forum or single-point records (C). 61 records have four or more lifts and 76 have valve
sizes, so their coefficients can be worked out. Coverage is strong for American V8s (LS family, small- and
big-block Chevy, Windsor Ford, Gen III Hemi, 385-series Ford), thin for Japanese sixes (2JZ, 1JZ), and close to empty
for four-valve fours, BMW, VW/Audi, Porsche and all motorcycles. For those, no public source states a depression
and a valve size together.

What the data say about the page today. Its law, used for every head without a flow table, is
0.7 × min(π D L, 0.85 π D²/4):

* **Intake: close for stock heads.** Across 7 stock 2-valve heads with good data the law gives 0.97 of bench flow at
  the best lift (p10–p90 0.93–1.08). It is about 12 % low on aftermarket and ported heads, and 8–17 % low on the 5.7 Hemi.
* **Exhaust: too low on modern heads.** On stock LS-family heads the law gives 0.73–0.77 of bench flow at full lift.
  Across 39 good-quality 2-valve heads it gives 0.73 (median). The cap is the cause: the law tops out at 0.595 of the
  seat area, but modern exhaust ports reach 0.77–0.82.
* **Old iron heads are the exception.** On the Ford E7TE and the early GT-40 iron heads the law reads 16–31 % high,
  because both ports stop at about 0.46–0.51 of seat area. One default cannot serve every head, so per-preset curves
  matter.

Ranked changes:

| # | Change | Kind | Expected benefit | Effort |
|---|---|---|---|---|
| 1 | For 2-valve heads with no flow table, raise the **exhaust cap from 0.85 to 1.10 of the seat area** (cd 0.7 kept, so the most it gives is 0.77 of seat). Label it "fitted to bench data, n = 42 two-valve heads (A/B), median seat coefficient 0.80, p10–p90 0.69–0.89". | rule change | Exhaust flow on the LS3, LT1, L92, Z304 and AFR 190 moves from 12–27 % low at full lift to within about ±6 %. Blowdown and the header pulse sizes change with it. | S |
| 2 | **Per-preset flow tables** (the `CAM_LIB` `flow:{dp,lift,in,ex}` path the LS3 and LT1 already use) for LS1 (241), L92/LS3 (with a 2.5 in, 63.5 mm stub), 5.7 Hemi 2003–08, 5.7 Eagle, 427 L72 (858 castings), 5.0 HO (E7TE) and LS7 (Mast as-cast as the closest sourced head). Each is labelled with its source and quality. | new data | The named presets run on their own heads. The 5.0 HO preset stops over-breathing by about 25 %. | S–M |
| 3 | **Head-class selector** used when no table exists: stock 2-valve wedge / ported or aftermarket 2-valve / early iron 2-valve / 2-valve hemi / 4-valve. Each class has its own intake and exhaust seat caps and curtain cd from `patterns.csv`, labelled "estimated from n heads". | new feature | Brings the "no data" case within about ±10 % for the classes the data cover. | M |
| 4 | **Useful-lift check:** warn when cam lift ÷ valve diameter is over 0.30 (intake) or 0.40 (exhaust). In the data, intake flow reaches 95 % of peak at L/D 0.26 (median; p10–p90 0.24–0.30) and exhaust at 0.32 (0.29–0.38). | new check | Stops the user expecting gains from lift the head cannot use. | S |
| 5 | **Show the exhaust-to-intake flow ratio** when a table is loaded. Typical is 0.72 (median of 84 heads; p10–p90 0.65–0.80). Stock heads run 0.68, and the stock Hemi 0.56–0.65. | new check | A quick sanity check of typed-in bench data. | S |
| 6 | Relabel the page's `CF_LD` table (Kirkpatrick & Ferguson Fig. 5.6, exhaust seat coefficient 0.43–0.58) as idealised textbook values. Measured modern exhaust ports reach 0.77–0.82. | rule change (label) | Removes a contradiction inside the page. | S |
| 7 | State on the wave card that bench data are cold, steady flow at a pressure ratio of 1.07. The exhaust valve sees 2–5 at blowdown, and published work moves its coefficient by up to about 20 % at small lift. Offer a ±10 % exhaust-flow sensitivity run. | new check | An honest range on blowdown-sensitive outputs. | S |
| 8 | Four-valve and motorcycle heads: no good-quality (B or better) public data found. If a flow bench is available, flow one stock sport-bike head and one 4-valve car head at 28 in, with a stub pipe on the exhaust, at 1 mm (0.040 in) lift steps. | needs an owner measurement | Fills the biggest gap. The few 4-valve records disagree: the 2JZ-GTE exhaust reads the law 24 % high, while a ported Coyote reads it 13 % low. | M |

## 0. What the tool does today (checked by grep)

* Valve area in the wave model, `web/index.html` about line 10551:
  `area = nv · e.cd · min(π d l, 0.85 · π/4 · d²)` with `e.cd` = 0.7. The same law is used for intake, exhaust and
  reverse flow. The OpenWAM writer builds the same table: `cdTable()` (about line 4166), with `valve_cd: 0.7` and
  `curtain_cap: 0.85` in the defaults (about line 4095).
* Measured path: `e.flowIn` / `e.flowEx` tables of effective area against lift, from `benchCdA(cfm, dpIn, T0, p0)`
  (about line 10484). This is the isentropic orifice law with bench reference air at 101.325 kPa and 288.71 K, and
  249.089 Pa per in H₂O. It is used only where `CAM_LIB` has a `flow:` entry, which today means the LS3 (Hot Rod 2011)
  and the LT1 (EngineLabs).
* `CF_LD` (about line 9663) holds seat-area coefficients from Kirkpatrick & Ferguson Fig. 5.6 for the Mach-index card:
  intake 0.22–0.50 and exhaust 0.25–0.58 at L/D 0.1–0.5.
* The source audit (docs/SOURCE_AUDIT_2026-11-23.md, P2.2) found the exhaust law 20–25 % low on the LS3 and LT1. This
  pass widens that to 42 good-quality 2-valve heads and confirms it for modern heads, but not for early iron heads.

## 1. The conversion (Q1)

### 1.1 The law, written out

A bench reports Q (cfm) at the bench's reference state: upstream stagnation pressure p₀ and temperature T₀,
normally 101.325 kPa and 60 °F (288.71 K). It holds a depression Δp across the head, so the pressure ratio is
pr = (p₀ − Δp)/p₀. Treat the valve as an isentropic nozzle of effective area A_eff = C·A_ref:

    ψ(pr) = √[ 2γ/(γ−1) · ( pr^(2/γ) − pr^((γ+1)/γ) ) ]
    ṁ = A_eff · √(p₀ ρ₀) · ψ(pr),     ρ₀ = p₀/(R T₀)
    Q = ṁ / ρ₀   →   A_eff = (Q / 2118.88) · ρ₀ / ( √(p₀ ρ₀) · ψ )        (Q in cfm, A in m²)

This is the page's own `benchCdA`. It is also the textbook form: Mohr et al. (2017) define the flow coefficient as
the actual mass flow over the ideal isentropic flow with no friction loss, and so as effective area over geometric
area. The FSU propulsion notes give the same subsonic and choked forms. Above the critical ratio
(pr < 0.528 for γ 1.4) the flow is choked and ψ is held at its maximum. A bench never gets near that.

Then:
* **Discharge coefficient on the curtain:** Cd = A_eff / (n · π · D · L). D is the valve head diameter, L the lift
  and n the valves fed by the port (2 for a 4-valve port). The FSU notes and Kirkpatrick (CSU) use this area. Kirkpatrick
  gives "a representative value" of 0.6, falling slightly with lift.
* **Flow coefficient on the seat (head) area:** Cf = A_eff / (n · π · D²/4). This is the FSU notes' C_f and the
  form Kirkpatrick & Ferguson Fig. 5.6 plots. The two are related by Cf = 4 · (L/D) · Cd.
* **Blair's convention** uses the true minimum flow area: the frustum normal to the seat, which depends on seat angle
  and lift regime. Soriano et al. (2012) say they compute it "following Blair (1999)", and Mohr et al. (2017) use the
  same cone area. It gives Cd values nearer 1 at low lift. Blair's book was not opened, so its regime formulas are not
  restated here.
* **Head porters' "percent of theoretical"** divides cfm by 146 cfm per in² of area (Burns 2024; Wallace Racing
  credits SuperFlow for the 146 figure). That is the incompressible Bernoulli speed at 28 in with ρ = 1.225 kg/m³:
  about 106.7 m/s (350 ft/s). Derived: with the compressible law above and 60 °F reference air, the ideal figure is
  **140.5 cfm/in²** at 28 in (133.4 at 25 in, 86.1 at 10 in). A porter's "% of 146" therefore reads 3.8 % lower
  than the page's Cd for the same head. Wallace Racing calls 133 cfm/in² good for one intake valve and 137 for two,
  but does not say which area the ratio uses.
* **"Port energy density":** no defining source was found (one search). Treated as not a standard term.

### 1.2 Worked example (derived)

LS3 exhaust, stock, 1.590 in (40.39 mm) valve, 0.600 in (15.24 mm) lift, 216 cfm at 28 in H₂O (Hot Rod 2011, the
page's `hr11` table):
* pr = (101,325 − 28 × 249.089)/101,325 = 0.93117; ψ = 0.35709; ρ₀ = 1.2227 kg/m³.
* A_eff = 216/2118.88 × 1.2227/(√(101,325 × 1.2227) × 0.35709) = 9.917 × 10⁻⁴ m² = **991.7 mm² (1.537 in²)**.
* Curtain π × 1.590 × 0.600 = 2.997 in² (1,933.6 mm²), so **Cd = 0.513**. Seat π × 1.590²/4 = 1.986 in²
  (1,281.0 mm²), so **Cf = 0.774**.
* The page's law gives 0.7 × min(2.997, 0.85 × 1.986) = 1.181 in² = **166.0 cfm (0.77 of bench)**. With the
  proposed cap of 1.10 it gives 214.8 cfm (0.99 of bench).

### 1.3 Converting between depressions

* Incompressible rule: Q₂ = Q₁ · √(Δp₂/Δp₁). The Supramania compilation converts that way (×√(28/x)). Century
  Performance's chart gives ×1.670 from 10 in to 28 in, against √2.8 = 1.673.
* Exact (derived, the ψ ratio above, 60 °F reference): 25 → 28 in **×1.0538** (√ gives 1.0583); 10 → 28 in
  **×1.632** (√ gives 1.673); 25 mbar = 10.04 in H₂O → 28 in **×1.629**. So a √ conversion from 10 in overstates
  28 in flow by 2.5 %, and from 25 in by 0.4 %.
* Units: 1 cfm = 1.699 m³/h = 0.4719 L/s. Metric benches often quote m³/h at 25 mbar. Convert to cfm (÷ 1.699), then
  multiply by 1.629.
* The coefficient itself barely depends on depression on a bench. Soriano et al. (2012) measured intake Cd changes of
  4.6 % between 6 and 10 kPa at 1.0 mm (0.039 in) lift, and 0.9 % at 2.5 mm (0.098 in). NACA Report 24 (1919) found the
  coefficient "essentially constant" below about 1 psi. The EngineLabs flowbench article (Sicht 2019) notes the 25 → 28
  in correction "may not be exact at higher velocities".

### 1.4 From a cold bench reading to hot blowdown

* **Pipe on the exhaust.** The same stock L92 head (4.155 in, 105.5 mm bore; West Coast Cylinder Heads) flowed with
  and without a 2.5 in (63.5 mm) stub: with the stub it read 0.97–1.05 of the no-pipe flow up to L/D 0.19, then
  1.08–1.13 above L/D 0.22 (max +12.9 % at 0.650 in, 16.5 mm). AFR's catalogue flows every exhaust with a curved pipe
  of 1¾–2⅛ in (44–54 mm). The 5.7 Hemi data were taken with no pipe. Most magazine and forum data do not say. An engine
  always has a primary pipe, so the with-pipe figure is the one to model, and unstated data carry about 10 %
  uncertainty at high lift.
* **Intake radius.** Removing a clay entry radius cost 24.7 cfm at 0.700 in on stock LS heads, and a builder quotes
  40 cfm on an SBF (Acosta 2021, EngineLabs; absolute flows not given).
* **Pressure ratio.** On a bench pr ≈ 1.07. At exhaust opening the cylinder-to-port ratio is 2–5. Published findings,
  in usable form:
  * Woods & Khan (1965), as summarised by Winroth et al. (2018): steady tests up to a ratio of 4.8. Effective area
    did not depend on pressure ratio at L/D < 0.04 and became constant above a ratio of about 2.2.
  * Mohr et al. (2017): at 0.5 mm (0.020 in) lift the steady flow coefficient fell by up to 21 % over pressure ratios
    from 1.2 to 5.6 (pr 0.826 to 0.179). Transient values departed from steady ones from about 0.5 mm lift.
  * Holmberg, Cronhjort & Stenlaas (SAE 2017-01-0530): two heavy-duty heads, ratios 1.1 to 5. On one single valve the
    coefficient "dropped significantly"; on the other the effect was small. With twin valves it showed only at low
    lift, or the coefficient rose at mid-lift. The abstract gives no numbers.
  * Winroth, Ford & Alfredsson (2018): dynamic coefficients were always significantly lower than steady ones at the
    same lift, and fell as cylinder pressure rose (300–500 kPa initial). Their review cites Benson (1959), dynamic
    "considerably lower" at a ratio of about 4, and LES that put the pulsation loss at about 2 %. No tabulated values.
  * Blair, Callender & Mackey (SAE 2001-01-1798) published coefficient maps against area and pressure ratio up to
    2.0. They warn that a single low pressure ratio is inadequate for simulation. Blair & Drouin (SAE 962527): abstract
    only.
  * **Usable number:** none of the sources opened gives a single correction factor. Model the exhaust coefficient as
    the cold bench value, with ±10 % uncertainty above L/D 0.1 and up to −20 % at L/D below about 0.03 during
    blowdown. Kastner, Williams & White (1963) and Heywood's figures were not opened.

## 2. The data (Q2)

All records are in `validation/port-flow/heads.json`, one row per lift in `port_flow.csv`. Valve sizes are given in
inches and mm and lifts in both. Coverage, with preset ids from `presets_verified.json`:

| Family | Heads (records) | Best records (quality) | Presets matched |
|---|---|---|---|
| GM LS cathedral, rectangle, LS7, LT1 | 27 | Stock 241, L92 (stub and no pipe), LS3, LT1 (B); AFR Mongoose and LS3 260 (A); 10 aftermarket (B); LS7 stock intake (C), Mast LS7 as-cast (B) | gm-ls1, gm-ls2, gm-ls3, gm-ls6, gm-ls7, gm-ls9, gm-lt1-gen5, gm-l83 |
| Chevy small-block | 9 | AFR 180–245 (A, 4.060/4.155 in bore, radius plate, curved pipe) | gm-sbc-classic |
| Chevy big-block | 5 | 3873858 L72 (B); AFR 265 oval, 305/325 rectangle (A) | gm-sbc-classic (big-block group) |
| Ford Windsor / 5.0 HO | 22 | Ford Racing Z304 sheet (A); E7TE stock and Twisted Wedge (B); AFR 165/185/205 (A); 18 single points at 0.500 in (Weiss compilation, C) | ford-50-ho-roller, ford-302-nonHO |
| Ford 385-series | 2 | AFR 295 Bullitt, 315 (A) | ford-fe-385 |
| Ford Modular / Coyote | 4 | 3V CNC (maker, single point, B); 2V PI/NPI (C); Livernois ported Coyote (B) | ford-351-modular, ford-coyote-gen2 |
| Mopar Gen III Hemi | 4 | 5.7 2003–08 and 5.7 Eagle (Car Craft via RamForum: SuperFlow 1020, 28 in, 4.060 in bore, no pipe; B) | mopar-57-hemi, mopar-64-392 |
| Toyota JZ / M | 10 | 2JZ-GTE stock ×4 and ported, 2JZ-GE, 1JZ-GTE, 7M, 5M (all C; depression mostly not stated) | toy-2jz-gte, toy-2jz-ge, toy-1jz-gte |
| Honda, Nissan, Subaru | 4 | B18C (single point), F20C1 intake (C), SR20DE (C), FA20 NA peak (C) | hon-b18c1, hon-f20c, nis-sr20de, sub-fa20-brz |
| Porsche, motorcycles | 3 | 911 Carrera 3.2 at 25 in (C, no valves); GSX-R1100 at 10 in (C); M8 Zipper's reworked (C, no lift) | hd-m8-107 |

Valve sizes recorded for presets without flow data (from sources opened): Coyote Gen 1 37.0/31.0 mm, Gen 2 37.3/31.8 mm,
both 12.0/13.0 mm lift (Ford Gen 2 Coyote Technical Reference); Gen 3 37.7/32.0 mm (EngineLabs MPR test); 5.2 Voodoo /
Predator 38.3/32.5 mm, 14 mm lift (EngineLabs p=283905); Gen III Hemi: 5.7 2.00/1.55 in, Eagle 2.05/1.55 in, 6.1
2.08/1.65 in, 6.4 2.14/1.65 in (ChallengerForum); S54 35 mm intake (EngineLabs, a built head); FA20 NA 2 × 35 mm intake,
WRX FA20F 34 mm (DSPORT).

## 3. Patterns for heads without data (Q3)

From `patterns.csv`, made by `analysis/port_flow_analysis.py`. "A/B" means quality A or B with the depression stated.
Seat coefficient Cf is at each head's best lift; curtain Cd is the median over L/D 0.04–0.105.

| Quantity | 2-valve wedge, stock (A/B, n = 7) | 2-valve wedge, aftermarket (A/B, n = 35) | 2-valve hemi, stock (A/B, n = 2) | 4-valve car (all C/B, n = 6–13) | Page today |
|---|---|---|---|---|---|
| Exhaust/intake ratio of peak flows | 0.70 (0.67–0.75) | 0.73 (0.69–0.79) | 0.56–0.65 | 0.66 (0.60–0.74) | n/a |
| E/I at lift ≤ 0.100 in (2.5 mm) | 0.85 | 0.84 | 0.54 | 0.79 | n/a |
| Intake Cf (seat) at best lift | 0.61 (0.55–0.64) | 0.67 (0.62–0.72) | 0.65–0.71 | 0.62 (0.56–0.64) | 0.595 max |
| Exhaust Cf (seat) at best lift | 0.80 (0.64–0.80), modern LS/LT 0.78–0.82, early iron 0.47–0.51 | 0.83 (0.69–0.89) | 0.70 | 0.51 stock 2JZ/1JZ (C); 0.68–0.75 ported Coyote and 3V CNC | 0.595 max |
| Intake Cd (curtain), low lift | 0.75 (0.70–0.79) | 0.78 (0.71–0.86) | 0.88–0.94 | 0.81 (0.69–0.86) | 0.70 |
| Exhaust Cd (curtain), low lift | 0.84 (0.64–0.90) | 0.78 (0.75–0.84) | 0.56–0.66 | 0.74 (0.73–0.78) | 0.70 |
| L/D where intake reaches 95 % of peak | 0.26 (0.23–0.28) | 0.27 (0.25–0.29) | 0.24–0.25 | 0.30 (0.27–0.30) | n/a |
| L/D where exhaust reaches 95 % of peak | 0.38 (0.29–0.38) | 0.32 (0.31–0.38) | 0.26 | 0.31 (0.26–0.35) | n/a |

Notes:
* The hemi stock exhaust has the lowest E/I (0.56 on the Eagle) because its intake is so strong. The figures match
  Hot Bike's V-twin guidance: stock 60–70 %, moderate 70–75 %, serious 75–85 %. Rule-of-thumb posts quote 70–80 %.
* Early iron heads (E7TE, GT-40 iron, Y303) have both coefficients at 0.46–0.51. Those are port-limited, not
  valve-limited.
* Low-lift exhaust Cd above 0.9 (858 at 0.050 in, L92 at 0.100 in) is bench leakage or seat geometry. Points below
  L/D 0.04 are excluded from the medians.
* Exhaust stub pipe: +0–5 % to L/D 0.19 and +8–13 % above L/D 0.22 (one head, section 1.4).

## 4. Check against the tool (Q4) — report only

`tool_comparison.csv` lists every lift for eight heads. Tool cfm uses the page's law at the source's depression.
"Proposed" uses the exhaust cap 1.10 (2-valve wedge), 1.00 (hemi) or 0.85 (4-valve, unchanged). Selected lifts:

| Head (valves) | Valve | 0.100 in / 2.54 mm | 0.200 / 5.08 | 0.300 / 7.62 | 0.400 / 10.16 | 0.500 / 12.70 | 0.600 / 15.24 |
|---|---|---|---|---|---|---|---|
| LS3 stock, 2.165/1.590 in (55.0/40.4 mm) | intake bench / tool | 67 / 66.9 (1.00) | 147 / 133.8 (0.91) | 211 / 200.7 (0.95) | 259 / 267.6 (1.03) | 297 / 307.8 (1.04) | 312 / 307.8 (0.99) |
| | exhaust bench / tool | 59 / 49.1 (0.83) | 116 / 98.3 (0.85) | 157 / 147.4 (0.94) | 188 / 166.0 (0.88) | 207 / 166.0 (0.80) | 216 / 166.0 (0.77); proposed 0.99 |
| LT1 Gen V stock, 2.120/1.590 in (53.8/40.4 mm) | intake | 64 / 65.5 (1.02) | 134 / 131.0 (0.98) | 207 / 196.5 (0.95) | 258 / 262.1 (1.02) | 295 / 295.1 (1.00) | 290 / 295.1 (1.02) |
| | exhaust | 45 / 49.1 (1.09) | 120 / 98.3 (0.82) | 151 / 147.4 (0.98) | 184 / 166.0 (0.90) | 210 / 166.0 (0.79) | 223 / 166.0 (0.74); proposed 0.96 |
| 5.7 Hemi Eagle, 2.05/1.55 in (52.1/39.4 mm), no pipe | intake | 82 / 63.4 (0.77) | 175 / 126.7 (0.72) | 243 / 190.1 (0.78) | 300 / 253.4 (0.85) | 323 / 276.0 (0.85) | 331 / 276.0 (0.83) |
| | exhaust | 45 / 47.9 (1.06) | 110 / 95.8 (0.87) | 160 / 143.7 (0.90) | 180 / 157.8 (0.88) | 181 / 157.8 (0.87) | 183 / 157.8 (0.86); proposed 1.01 |
| 427 L72 858, 2.19/1.72 in (55.6/43.7 mm) | intake | 78 / 67.7 (0.87) | 152 / 135.4 (0.89) | 221 / 203.0 (0.92) | 279 / 270.7 (0.97) | 323 / 315.0 (0.98) | – |
| | exhaust | 67 / 53.2 (0.79) | 115 / 106.3 (0.92) | 163 / 159.5 (0.98) | 190 / 194.3 (1.02) | 209 / 194.3 (0.93) | – |
| Ford Z304, 2.02/1.60 in (51.3/40.6 mm) | intake | 64.6 / 62.4 (0.97) | 135.3 / 124.8 (0.92) | 199.0 / 187.3 (0.94) | 245.2 / 249.7 (1.02) | 271.9 / 268.0 (0.99) | 0.550: 277.3 / 268.0 (0.97) |
| | exhaust | 55.8 / 49.4 (0.89) | 113.3 / 98.9 (0.87) | 171.6 / 148.3 (0.86) | 200.4 / 168.1 (0.84) | 212.8 / 168.1 (0.79) | 0.550: 218.1 / 168.1 (0.77); proposed 1.00 |
| 2JZ-GTE stock (C), 2 × 33.6/29 mm (1.323/1.142 in) | intake | 92 / 81.8 (0.89) | 168 / 163.5 (0.97) | 205 / 229.8 (1.12) | 225 / 229.8 (1.02) | 231 / 229.8 (0.99) | – |
| | exhaust | 82 / 70.6 (0.86) | 120 / 141.1 (1.18) | 136 / 171.2 (1.26) | 138 / 171.2 (1.24) | 139 / 171.2 (1.23) | – |

Smallest change per head type (cd 0.7 kept, `analysis/fitted_caps.csv`):
* **2-valve wedge, exhaust:** cap 0.85 → **1.10** (median of all 62 heads gives 1.10; good-quality stock gives 1.14).
  This was the audit's figure; the 42 good-quality heads give 1.15, against the audit's two. Leave early iron heads to their own
  flow tables. A type default for them would need about 0.70.
* **2-valve wedge, intake:** keep 0.85 for stock heads (needs 0.87). Aftermarket heads need about 0.95.
* **2-valve hemi:** exhaust cap 1.00. The intake needs a curtain cd of about 0.80–0.85 rather than a larger cap: the
  tool is low from the lowest lift up (two heads only, B).
* **4-valve:** keep 0.85. The data are too poor (C, depression unstated) to support a change, and they point both
  ways.

What stays uncertain: hot gas and pressure ratio (section 1.4, up to about 20 % at small lift); dynamic effects from a
moving valve (Winroth: dynamic coefficients lower than steady); whether unstated-depression data were taken at 28 in
(at 25 in the derived coefficients are 5.4 % high); pipe or no pipe on most exhaust data (about 10 % at high lift);
and bench-to-bench spread. The two L92 bores flowed on one bench differ by up to 6 % at 0.700 in (17.8 mm), and the
two 2003–08 5.7 Hemi intake figures (259 against 285 cfm at 0.600 in) differ by 10 %.

## 5. What to build (ranked; labels for the page)

1. **Exhaust cap 1.10 for 2-valve heads without a table.** Label: *estimated, fitted to 42 two-valve bench curves
   (A/B)*. S.
2. **Per-preset `flow` tables (sourced):**
   * LS1 241: sm79, B
   * L92/LS3 with stub: WCCH, B. Keep hr11 for the LS3 and offer this as the with-pipe exhaust.
   * LT1: already in the page
   * 5.7 Hemi 2003–08 and Eagle: Car Craft / Weber, B
   * 427 L72: NCRS 858, B
   * 5.0 HO E7TE: Street Muscle, B, with valves from the Weiss compilation (derived pairing)
   * LS7: Mast as-cast, B, depression not printed (not a GM casting)
   * 2JZ-GTE: Supramania, C, labelled *forum data, depression not stated*

   S–M.
3. **Head-class defaults** from section 3 for everything else, labelled *estimated (n heads)*. Classes without data
   (motorcycle, VW/Audi, BMW, Porsche) stay on the current law, labelled *no bench data found*. M.
4. **Useful-lift and E/I checks** (summary items 4 and 5). S.
5. **Card text**: bench data are cold, steady flow at pressure ratio 1.07; exhaust ±10 % sensitivity option. S.

## 6. How to validate

* Re-run the LS3, LS7 and LT1 dyno checks (WAVE_VALIDATION) with the 1.10 exhaust cap. Expect higher peak power and
  a little less pumping loss. The earlier 4–16 % torque over-read should not get worse by more than the exhaust share.
* For each new per-preset table, check that `benchCdA` on the stored cfm gives the Cf and Cd in `port_flow.csv`
  (same law).
* `python3 -I validation/port-flow/analysis/port_flow_analysis.py` rebuilds every derived column. The worked example
  in 1.2 is the LS3 0.600 in exhaust row.

## Sources (opened in this pass; 75)

Theory and method: Mohr, Clarke, Garner et al., "On the measurement and modelling of high pressure flows in poppet
valves", J. Fluids Eng. 139(7), 2017 (core.ac.uk/download/288369582.pdf); Winroth, Ford, Alfredsson, "On discharge
from poppet valves: effects of pressure and system dynamics", Exp. Fluids 59:24, 2018
(link.springer.com/article/10.1007/s00348-017-2478-8); Holmberg, Cronhjort, Stenlaas, SAE 2017-01-0530 (abstract);
Blair, Callender, Mackey, SAE 2001-01-1798 (abstract); Xu, SAE 2001-01-1308 (abstract); Fukutani, Watanabe, SAE 820154
(abstract); Soriano, Rech, Zancanaro, Vielmo, ENCIT 2012 paper 158 (abcm.org.br); Balakrishnan, Lund University thesis
2024 (lup.lub.lu.se); Kirkpatrick, CSU "Intake flow" (engr.colostate.edu/~allan/fluids/page4/page4.html); FSU/FAMU
propulsion notes "Valve flows" (web1.eng.famu.fsu.edu); NACA Report 24, 1919 (ntrs.nasa.gov 19930091052); MIT 2.61
lecture 8, 2017 (mitocw.ups.edu.ec); Simpson, Iowa State thesis 2001, record only (dr.lib.iastate.edu); Zahidi et al.,
IOP Conf. Ser. 257 012023, 2017 (core.ac.uk/download/159194531.pdf); Century Performance airflow conversion chart;
Sicht, "Going with the flow", EngineLabs 2019; Kinnan, "Understanding and working with SuperFlow flowbenches",
EngineLabs (?p=67694); Acosta, "Quick tech: clay intake radius", EngineLabs 2021; Burns, "CFM demand and the minimum
cross-sectional area", For A-Bodies Only 2024; Wallace Racing head flow ratio page; Austin CC "Types of cylinder head
port/seat design"; Hot Bike "Cylinder-head science" (?p=2806); Rider Magazine "Motorhead memo: head stroking".

Data (each entry's URL is in `heads.json`): Speedmaster79 LS cathedral test 2016; LS1Tech 483486 (WCCH L92); LS1Tech
280923 (LS7); EngineLabs ?p=249650 (LT1), ?p=7144 (LS3/LS9), LPE 799 2023, MPR Gen 3 Coyote, ?p=5736, ?p=283905,
?p=80392, ?p=6637 (Livernois), ?p=204050 (Edelbrock Hemi), ?p=6397 (S54); Hot Rod Feb 2011 via the page (`hr11`, not
re-opened); Ford Racing M-6049-Z304 sheet; Ford Gen 2 Coyote Technical Reference; Ford Performance M-6050-463VP3;
Street Muscle ?p=6725; AFR 190 page (udel.edu mirror); AFR 2019 catalogue; Chevy Hardcore ?p=8780; NCRS 62883 (858);
For A-Bodies Only 449882; ChallengerForum "Hemi heads"; RamForum 41664 (Car Craft / Weber); StangNet 691235 (Weiss),
535300, 618438; SN95Forums 72326; Rennlist 345404; Supramania 99476; Toymods 41865; JE Pistons K20C article; Honda-Tech
249576 and 96960; S2Ki 373003 and 97218; DSPORT FA20, KA24DE and GT-R part 11; DSMtuners 170275; NICOclub t170213;
my350z 466792; SAU 245266; Viperclub FAQ; XAT Racing (tables are images); Mast LS7 as-cast sheet; Zipper's M8
Thundersport page; FLO Headworks Twin Cam tech tip (Scribd preview); Draft Cycleworks CB750 (Branch 1971); OldSkoolSuzuki
10800; KZRider 316403; H-D service document 1874968468974796161; S&S "4 steps"; ford-trucks 798651; Corvette Forum
464522.

## Could not find or verify

* **Not retrieved:**
  * Stan Weiss "Cylinder head flow data at 28 inches" (users.erols.com): the tool forces https and the host does not
    resolve. Only a forum repost of the SBF rows was used.
  * mustang6g Coyote thread and k20a.org K20A2 thread: site errors.
  * Trick Flow product pages: not on the allowlist.
  * The XAT Racing, Toymods 1JZ, SAU RB26, DSPORT FA20/KA24/RB26 and EngineLabs Coyote tables: images only.
* **No B-quality public data found** for: Coyote Gen 1–4 stock, Modular 4V, FE, Godzilla 7.3, LA/Magnum stock, 6.4 and
  Hellcat stock, Honda K20/B18/F20C (with valves and depression), Toyota 3S/4A-GE/G16E, Nissan RB/VQ/VR, Subaru EJ,
  Mitsubishi 4G63, Mazda BP/MZR, BMW M50/S54/N54/B58/S65, VW/Audi 1.8T/EA888/2.5 TFSI, Porsche water-cooled flat-six,
  and every motorcycle (sport fours, Ducati, Harley Twin Cam/M8 stock, 270° twins, CBX).
* **Not opened:** Heywood's text and figures; Blair's *Design and simulation of four-stroke engines* (lift-regime area
  formulas, outflow maps); Kastner, Williams & White (1963); Blair & Drouin SAE 962527 full text; Holmberg et al. full
  text, so there is no usable pressure-ratio correction number for exhaust valves.
* "Port energy density" as a defined term.
* For records where the source did not state the depression (WCCH L92, Supramania 2JZ, Mast LS7, Livernois, FA20),
  28 in was assumed only for the derived coefficients.
* The two published stock 5.7 Hemi (2003–08) intake figures differ by 10 % (259 against 285 cfm at 0.600 in). The
  cause is not known.
