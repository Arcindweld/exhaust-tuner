# Valved and switchable exhausts: loud when you want it, quiet with no drone when you don't (research, 2026-11-23)

Data: `validation/valved-exhaust/` (README there). Tags used throughout: **verified** (read in the source named),
**maker's claim**, **derived** (arithmetic shown), **unverified**. Every dimension is given in inches and mm. Nothing
here is legal advice.

## One-page summary for the fabricator

**The short answer.** A valve is the only part that gets round the pick-two problem (loud, clean, no drone): you pick a
different two in each valve state. Closed, the gas goes through the muffling path, so cruise is quiet and the drone
band is damped. Open, the gas goes through a short or straight path, so wide open throttle (WOT) is loud and free-flowing. Factory systems that
publish numbers show the size of the swing. On Honda's NSX the main engine order differs by **about 25 dB(A)** between
valve states, and the system flows 134 against 444 L/s (284 against 941 cfm) at the same pressure (verified). Faurecia
found that a valve lets a **13 L silencer do the work of an 18 L one**, and a 10 L in-muffler valve do the work of a
14 L can: about 28 % less volume (verified, derived). A 600 cc race muffler with a butterfly lost **15–20 dB** of
transmission loss open, and its back pressure fell **about 40 %** at 11,000 RPM (verified, abstract). What is **not**
proven anywhere I could open: a cabin drone number (dB) open against closed for a car with a stated layout, or an engine
dyno of a valve open against closed with the method stated. Those still need an owner measurement.

**Ranked changes to the tool**

| # | Change | Tag | Why / benefit | Effort |
|---|---|---|---|---|
| 1 | **Valve/bypass element** in the Sound and Mufflers builders: two paths between two junctions (transfer matrices added as admittances, which the tool already does for the tube bundle), one path holding a valve whose impedance is set by its position. **A/B button** to hear and plot open and closed with the same engine. | new feature | The most-asked custom-exhaust request has no model today (valves are listed with `tab:null`). | M |
| 2 | **Closed-valve leak model**: leak area = (1 − coverage) × bore, default 10 % (patents give 80–97 % coverage, preferred 87.5–92.5 %). Leak impedance = jet resistance ρQ/(C_d A)² plus a small mass. Shows why a closed bypass still lets low-frequency sound round the muffler when little gas flows through the leak. | new data + rule | Without it, "closed" is modelled as perfect and the closed state will look 10–20 dB too quiet at drone frequencies (derived). | S |
| 3 | **Position map**: loss coefficient against angle from the round-damper data already found (C₀ 0.19 open … 113 at 60°), to give part-open states and a control-map editor (rpm × pedal or throttle × gear, with a hysteresis band as Honda does). | new data + feature | Electric valves can sit at in-between angles (Faurecia). | S |
| 4 | **Checks**: (a) closed-state back pressure at cruise and at the RPM where the map opens; (b) the closed bypass's dead leg as a quarter-wave stub, f = c/4L, warn when it lands on a strong order; (c) actuator temperature: automotive electronics are rated to 140–160 °C (284–320 °F), so flag an actuator near the header or converter; (d) whistle and flow-noise risk when nearly shut at high flow; (e) passive valve: opening pressure against cruise flow, and flutter (flap frequency against firing frequency); (f) the stationary-test state (an rpm-only map opens at the test RPM). | new check | Catches the common failures: a back-pressure penalty, rattle, burned actuators, a failed noise test. | M |
| 5 | **Legal card** in the valve element: California VC 27150(a) bans "a cutout, bypass, or similar device" (verified, code mirror); UN R41 (bikes) tests every manually adjustable mode and reports the loudest; UN R51.03 (cars) applies ASEP to all modes and tests pass-by in the mode nearest the reference acceleration. | rule change | Customers ask whether it's legal. The tool should state the rule and not guess an answer. | S |
| 6 | **Valve presets**: common cutout and valve sizes 2.25, 2.5, 3, 3.5, 4 in (57, 64, 76, 89, 102 mm); actuator types (vacuum-to-close, which rests open; electric with any angle), passive valve. Fill the empty "Exhaust valves and cut-outs" parts category. | new data | Makes the element usable without study. | S |
| 7 | **Validation cases**: NSX (differences only), Faurecia (relative volumes), ARAI 600 cc (ΔTL, Δback pressure), Tata bus (dB at tip, cab, pass-by). None has full geometry. **Owner measurement**: one valved car, open and closed, at the tip and at the head rest, plus back pressure ahead of the valve (protocol in § 7.4). | new data + needs an owner measurement | The only way to get a validation case with dimensions. | S (data) / M (owner) |
| 8 | **Passive-valve dynamics** (flapper mass-spring with stop and preload) in the 1-D solver. | new feature | Only if customers fit passive valves; the parameters aren't published, so it would run on assumed numbers. | L |

## 1. Architectures: what each does

All are **verified** from the patents or papers named, unless tagged otherwise. "Path" means the route between two junctions.

| Architecture | Closed | Open | Back pressure | Examples |
|---|---|---|---|---|
| **Muffler bypass** (straight pipe in parallel with a muffler) | all flow through the muffler; the bypass is a dead leg (side branch) from the junction to the valve | most flow takes the straight path; the muffler path becomes a parallel branch (Herschel–Quincke-like notches, derived) | closed = muffler alone; open ≈ straight pipe | US 6,755,279 (V engine, two centre pipes, one valved): closed, the valved pipe "acts as a side branch" and the rear muffler's expansion ratio doubles; open, lower resistance |
| **In-muffler path switch** (long multi-pass vs short path) | long or pass-through route | short or side-branch route | NSX: flow at 5.88 kPa (23.6 inH₂O) rises ×3.3, so back pressure at the same flow falls ×11 (derived) | Honda NSX 18 L silencer; Faurecia in-muffler passive valve; Futaba US 5,801,343; Nissan EP 1 978 216 |
| **Valve in one tailpipe of a dual-outlet muffler** | all gas leaves by the other tailpipe (long, small in Faurecia's case) | both outlets | Faurecia: same pre-catalyst back pressure at rated speed as an 18 L can with no valve; higher at low RPM closed | Faurecia 4- and 2-cylinder; US 11,319,848 adds a third state recirculating gas back into the muffler |
| **Valve on a resonator branch** (switchable Helmholtz or quarter-wave) | branch out of the system | branch active, notching its tuned band | none (no throughflow) | Lab rig only: Šteblaj et al. 2015 switch one housing between chamber, Helmholtz + λ/4 and Herschel–Quincke with four valves, up to 50 dB TL over 10–1,200 Hz (no flow); KTH rod valve shifts a flow-reversal resonator's peak 15–25 Hz |
| **X/H crossover valve** | banks separate | banks joined | not found | US 10,605,133 (valved X; open lets orders 1.5 and 2 through); US 10,161,287 (valved Y on a V6); see docs/RESEARCH_TARGET_SOUNDS |
| **Cutout before the muffler** | normal system | gas dumps before the muffler | open ≈ header + short pipe | aftermarket electric cutouts; tool lists one (`tab:null`) |
| **Passive spring-loaded valve** | closed by spring at low flow; 80–97 % of bore covered | pushed open by flow; over-centre springs make the open torque tend to zero | rises at low flow, small at rated (Faurecia) | Tenneco/Emcon/Faurecia patents; Faurecia "Adaptive Valve"; Tenneco SAE 2009-01-2039 and 2020-01-0410 |
| **Bike EXUP-type valve at the collector** | partly shuts the pipe ends (examples: 50 % and 90 % of area) from idle to low speed | open by about half engine speed | intended to cut port pressure during overlap at low speed (torque) | Yamaha EP 0 278 032 (filed 1987), SAE 880269; Honda 2004 CBR1000RR servo butterfly after the collector (motorcycle brief) |

**How a passive valve tames low-RPM boom** (verified mechanism, patents and Faurecia):
1. At low flow the closed flap forces the gas through a small gap. Its jet resistance damps the standing waves. That works at any frequency, so it still works at drone frequencies, where chambers are weak.
2. Placed near a velocity antinode (within the first 25 % of the pipe from a muffler inlet or outlet per US 7,628,250; about 15 % per Faurecia), it damps the pipe's own resonance.
3. As flow rises it opens, so the back pressure penalty is limited.

Its known problems are flutter, rattle, closing noise and wear (all patents). The fixes found were:
- a rest position 3–10° past shut against a stop (US 8,201,401);
- mesh pads on the stop and the flap, at 25–30 % density;
- mass dampers of 250–400 g·mm² (US 10,180,092), and up to 150–180 g and over 300,000 g·mm² (US 11,060,428);
- the spring outside the pipe to keep it cool (US 8,453,672).

**Spring rate, preload and opening pressure: not published anywhere I opened.**

## 2. Measured effects

| Case | Open vs closed | Source / tag |
|---|---|---|
| Honda NSX, 18 L, WOT at the tailpipe | main order ≈ 25 dB(A) apart; attenuation at 100 Hz 48 dB closed against 34 dB open; 134 against 444 L/s at 600 mmH₂O | Honda TR 29-1, verified. Interior: only in figures, not used |
| Faurecia electric tailpipe valve, 4-cyl | 13 L + valve (open) = 18 L without valve, overall tailpipe level; same back pressure at rated speed | verified (no absolute dB) |
| Faurecia electric valve, 2-cyl, closed | first order "significantly reduced" above 2,500 RPM; 13 L + valve ≤ 18 L | verified |
| Faurecia in-muffler passive valve | 10 L + valve = 14 L passive overall; 2nd order at low RPM unchanged | verified |
| Faurecia in-line passive valve | TL highest at low flow, falls as it opens; ~1.5 dB more at 1 kHz than at 100 Hz | verified |
| ARAI 600 cc four, butterfly in muffler | STL 15–20 dB higher closed; back pressure ~40 % lower open at 11,000 RPM | SAE 2016-28-0193, verified (abstract) |
| Tata CNG bus I6, acoustic valve vs none | tailpipe −4 to −5 dB; cab at driver's ear −2 dB (except 1,200–1,400 RPM); pass-by −1 dB (3rd), −3 dB (4th) | SAE 2024-26-0220, verified (abstract) |
| Tool's existing text (Bönnen et al. 2016, Springer) | a valve the gas passes through: 5–10 dB across the band, up to 20 dB at a pipe resonance at the pipe's end; mufflers 25–35 % smaller; a pure bypass valve saves 15–25 % | as quoted at web/index.html ≈ line 21145 (not re-opened) |
| Chassis-dyno cutouts (forums) | +3 to +9 rwhp typical, larger claims disputed; baselines on other days | **unverified**, not used |
| Corvette C8 with/without performance exhaust | 495 against 490 hp, 470 against 465 lb·ft | press via EngineLabs; system change, not valve state |

**Cross-check (derived).** Faurecia's ~28 % volume saving sits inside the 25–35 % range the tool already quotes from
Bönnen 2016.

**Not found:**
- a published cabin dB or drone-band change between valve states with a stated layout;
- a dyno of one engine with a valve open and closed, method stated;
- a back pressure figure in kPa for an aftermarket valve.

## 3. Modelling

### 3.1 Two paths in parallel (frequency domain)
For each path i between junction 1 and junction 2, with [p₁; q₁] = Tᵢ [p₂; q₂] and AD − BC = 1:

  [q₁; q₂] = (1/B) [[D, −1], [1, −A]] [p₁; p₂] (derived, standard four-pole algebra).

Add the two admittance matrices, then convert back: B = 1/Y₂₁, A = −Y₂₂/Y₂₁, D = Y₁₁/Y₂₁, C = (AD − 1)/B. **The tool
already does this** for the Borla tube bundle (web/index.html ≈ line 2790), so the valve element reuses that code with
one path holding a valve matrix **T_v = [[1, Z_v], [0, 1]]**.

### 3.2 Valve impedance from position and flow
- Resistance (quasi-steady, low Strouhal). The specific form is R_s(0) = ρU/C_d² (Su et al. 2015, verified, with
  measured C_d of 0.65–0.80 for L/D 0.5–10). As an acoustic impedance, **R_v = ρQ/(C_d A_v)²**, or ρ U_pipe K / A_pipe
  with the valve's loss coefficient K.
- Position map: round damper C₀ (on the duct velocity head) is 0.19 / 0.67 / 1.8 / 4.4 / 11 / 32 / 113 at 0–60° from
  open. A near-shut 85° disc 10 % under size has C₀ ≈ 50 (ASHRAE fitting 6-1, already in `validation/gaspath`). Rough
  effective area ratio 1/√(1 + C₀) = 0.92 / 0.77 / 0.60 / 0.43 / 0.29 / 0.17 / 0.094 (derived).
- Mass: M_v = ρ l_eff / A_v, where l_eff is the plate thickness plus end corrections. For a round hole Bellucci's total
  end correction is 8D/(3π) (via Su et al.). **For an annular gap round a shut disc: not found** (assume 5 mm, 0.2 in,
  and flag it).
- Exhaust-specific butterfly data (shaft, stops, bypass hole): **not found**. The damper data are HVAC.

### 3.3 Why a closed valve still passes low frequencies (derived)
- Leak area at 87.5–92.5 % coverage on a 2.5 in (63.5 mm) bore is 238–396 mm² (0.37–0.61 in²). As an annulus that is
  a 1.2–2.0 mm (0.047–0.078 in) gap.
- A worked case: 10 % leak, c = 500 m/s (1,640 ft/s), C_d 0.65. With TL = 20 log|1 + z/2| and
  z = (U_L / (c C_d²))(A/A_L) + j k l_eff (A/A_L), the closed valve gives:
  - 0.0 dB with no flow through the leak;
  - 3.4 dB at 20 m/s (66 ft/s) through it;
  - 6.8 dB at 50 m/s (164 ft/s),

  all flat from 50 Hz to 1 kHz. The mass term only matters above about 1 kHz.
- So a closed in-line valve is a **resistive, broadband** element. Its strength depends on the flow through the leak.
  That agrees with "5–10 dB across the band" (Bönnen, as quoted in the tool).
- In a **bypass**, the closed leak sits in parallel with the muffler path and carries only its share of the flow. For
  a 10 % leak (C_dA 206 mm², 0.32 in²) beside a muffler path of C_dA 1,353 mm² (2.10 in²), that share is about 13 %
  (derived). With little flow its resistance is small, so **low-frequency sound leaks round the muffler**. A
  well-sealed bypass valve matters more than a sealed in-line one.
- With a perfect seal, the bypass from the junction to the valve is a **closed side branch**. It notches
  f = (2n − 1)c/4L (US 6,755,279 says so qualitatively):
  - a 0.3 m (11.8 in) dead leg gives 417 Hz hot (333 Hz at c = 400 m/s);
  - reaching a 64 Hz V8 drone would need 1.95 m (77 in) (derived).

  So keep the dead leg short, or the notch lands on a growl harmonic.

### 3.4 Time domain (1-D solver)
- The bypass is the existing two-pipe junction. The valve is an internal quasi-steady orifice boundary of area
  C_d·A(θ), the same treatment the tool gives the throttle body (a step at bore area × flow coefficient).
- θ(t) comes from the control map. A passive valve follows § 3.6 instead.
- This is a proposal only; I have not checked whether the solver accepts an interior area step mid-pipe.

### 3.5 Flow noise and whistle of a part-open valve (HVAC data, verified via AIVC CR02)
- Throttled-damper sound power scales as 40 log U below the duct cut-on and 60 log U above it (Nelson & Morfey).
- With angle it changes by ΔL_W = k log₁₀(Δp_θ/Δp_open), with k depending on shape (AICVF).
- A wide-open damper sheds vortices at St = f d/U ≈ 0.3, with d the wake thickness.
- An orifice with L/D 0.5 showed negative resistance (sound gain, the whistle condition) at ωD/U ≈ 2.8 (Su et al.).

Rule for the tool: flag "nearly shut (within ~20° of closed) at high flow". Faurecia put a rear muffler after its
in-line passive valve "to clean up flow noise". No exhaust-specific whistle data found.

### 3.6 Passive valve dynamics
Flapper equation: **I θ″ + c θ′ + k(θ + θ₀) = Δp A r_cp(θ) − M_stop** (derived, standard). It opens when
Δp A r_cp > k θ₀.

Illustration (derived; coil count and preload are assumed):
- Inputs: 2.5 in disc pivoted at its edge, the patent spring (1.8 mm / 0.071 in wire, 17 mm / 0.67 in OD), 6 coils,
  90° wind-up.
- Spring: k = E d⁴/(64 D_m n) = 0.36 N·m/rad (6.3 N·mm/deg); T₀ = 0.57 N·m.
- **Opening Δp ≈ 5.6 kPa (0.82 psi, 22.6 inH₂O).**
- Bare flap frequency 15.5 Hz; with a 300,000 g·mm² damper, 5.5 Hz. Both are below a four's idle firing frequency
  (26.7 Hz at 800 RPM) but near a twin's (20 Hz at 1,200 RPM).

That is why the dampers exist: with the flap well below the firing frequency it follows the mean flow, not each pulse.
Treat these numbers as an illustration, not data.

## 4. Hardware a fabricator can buy and fit

- **Sizes.** Electric cutouts are listed in 2.25, 2.50, 3.00, 3.50, 4.00 and 5.00 in (57–127 mm) (maker's claim).
  Vacuum valves come at 63.5 mm (2.5 in) and 76 mm (3 in) (maker's claim). OEM replacement valves fit with 2.5 in
  V-bands at 40–45 ft·lb (54–61 N·m) (MagnaFlow instructions).
- **Vacuum or electric.**
  - GM's NPP valves are **vacuum to close**: the test pulls 16–20 inHg and the valve must stay shut, so with no vacuum
    the valve rests open (GM PI1349, verified). That is quiet only while vacuum is available.
  - Some aftermarket vacuum valves are the reverse: open on vacuum, closed at atmosphere or boost, with a check valve
    and reservoir kit to hold them open (maker's claim).
  - Electric actuators allow in-between angles (Faurecia).
  - Automotive actuator electronics are rated about −40 to +140–160 °C (−40 to 284–320 °F), with 0.5–3.3 N·m torque
    (Bosch, HELLA; maker's claim). Mount the motor away from the header and converter, use a heat shield (OEM
    replacement valves ship with one), or drive the valve by cable as Yamaha did on the EXUP.
- **Passive valves.** These need no controller. Parts: SS409/439 flap; Inconel 718 or Alloy 41 spring; SS316 mesh pads
  and bushings; 6 mm (0.236 in) shaft. They run at about 600 °C (1,112 °F) in cars and over 750 °C (1,382 °F) in
  trucks (patents).
- **Controllers.** Inputs used by OEMs: rpm, pedal or throttle, gear, mode switch, boost (Yamaha patent), time-of-day
  quiet start (Ford). Use a **hysteresis band** so the valve does not hunt at steady cruise (Honda).
- **Placement and fit.**
  - Put the valve near the start of the pipe it is meant to damp (first 15–25 %).
  - For a bypass, keep the dead leg short (§ 3.3).
  - Cutout outlets face rearward and slightly down, away from anything that melts (Pypes).
  - Use a 3/8 in (9.5 mm) flange against warping, a 10 A fuse, and switch off the motor at the end of travel.
  - Use anti-seize on the hardware.
  - Open cutouts only while moving: there is a CO risk when parked (Pypes).
  - Weld-in valves need a smooth, edge-free bore. One maker specifies 1.5 mm (0.059 in) wall.
- **Failure modes.**
  - Actuator rattle: GM bulletin 18-NA-172 cuts off an actuator leg.
  - Part-open rattle at a cold-start fast idle of 1,000–1,200 RPM: the fix was a recalibration that adds a 25 s
    "rumble start" (GM PI1349).
  - Flutter, closing noise and wear (patents).
  - Seized shafts or carbon: makers say remove and clean regularly. **No failure statistics found.**
- **Cost classes** (from the listings opened, not ranked): a single 3 in vacuum valve about US$175; an electric
  remote kit about US$240–300 per valve set. Prices change, so the tool should not store them.

## 5. Legal (official or code text; not legal advice)

- **California.**
  - VC 27150(a): a muffler "in constant operation", and no "cutout, bypass, or similar device". (b) applies the same to
    off-highway passenger vehicles; (c) exempts (b) for sanctioned racing.
  - VC 27151: no modification that amplifies noise beyond 27150 or Article 2.5. Vehicles under 6,000 lb GVWR, except
    motorcycles, comply at ≤ 95 dBA under the current SAE test (J1492, per docs/RESEARCH_LOUDNESS).
  - Read from a code mirror; the official leginfo page was not fetchable.
  - **How BAR or courts treat OEM-style valved systems under 27150(a): not found.**
- **US stationary test with a valve.** The J1492-type test runs at no load at a set RPM (3,750 RPM for rated speeds
  5,000–7,500). A valve map on rpm alone opens at that RPM. A load-based map (pedal, gear) may stay shut at no load, but
  UN R51.03 6.2.3.1 (cars) forbids devices that work only for the test, and no US rule on this was found. The tool
  should assume the test sees the louder state.
- **UN R51.03 (cars, verified MLIT copy).**
  - Pass-by: vehicles with modes are tested in the mode whose acceleration is closest to a_wot,ref (Annex 3
    3.1.2.1.4).
  - ASEP: all modes affecting sound must meet Annex 7 (Annex 7 2.1).
  - On-road sound must not deviate significantly from the type-approval result, and no test-only devices (6.2.3,
    6.2.3.1).
  - "Must be tested in the loudest mode" is **not** R51 wording; it is R41's (below).
- **UN R41 (motorcycles, verified MLIT copy).**
  - Multi-mode manually adjustable systems must meet all requirements in every mode, and the loudest mode is reported
    (6.5.2).
  - The stationary test is run in all modes, reporting the mode with the highest average (Annex 3 2.4.3, 2.5.5).
  - User-selectable software modes must meet ASEP on the worst case (6.3.2).
  - Baffles must not be easily removable (6.5.1).
- **US motorcycles.** 40 CFR 205: 80 dB(A) from model year 1986 (Appendix I test). The tampering list includes
  removing or puncturing the muffler, baffles or "any other component which conducts exhaust gases". Valves are not
  named. California's VC 27202 label rule: not retrieved.
- **Track days.** UK practice is 0.5 m (19.7 in), 45°, ¾ of max RPM, twin outlets measured from the midpoint
  (verified). **No published track rule on valve modes found.** Advice: arrive in the mode you will run and expect to
  be tested loud.

## 6. Design recipes

Each recipe says what the evidence supports and what is unproven.

**(a) V8 true dual: quiet cruise, loud at WOT.**
- Layout: on each bank, a chambered or packed muffler with a straight bypass in parallel. Put the valve at the upstream
  junction so the dead leg is short; the alternative is an in-muffler path-switch can. Add an X (or a valved X: US
  10,605,133 open lets orders 1.5 and 2 through).
- Map: closed below about 3,000–3,500 RPM or about 50 % pedal, open above, with hysteresis. Honda uses pedal × rpm ×
  gear; Faurecia opened at about 3,000 RPM.
- Closed must carry cruise flow. A 6.2 L at 1,900 RPM and 30 % load passes about 0.039 m³/s (83 cfm) per bank hot;
  WOT at 6,000 RPM about 0.42 m³/s (880 cfm) per bank (derived). Size the closed path for the highest RPM the map
  keeps it shut.
- Order 4 at 1,900 RPM is 63 Hz (derived): the closed state must damp that band.
- **Supported:** a ~25 dB(A) main-order swing (NSX, V6); 15–20 dB STL swing; ~40 % lower back pressure open (600 cc).
- **Unproven:** the cabin drone change; power lost closed on a V8. Measure both (§ 7.4).

**(b) Four-cylinder straight-through: no highway drone.**
- Drone is order 2: 83 Hz at 2,500 RPM (derived).
- Options, best supported first:
  1. An electric valve in one of two tailpipes, closed to ~3,000 RPM (Faurecia 4-cyl: 13 L + valve = 18 L passive).
  2. A passive in-line valve in the first 15–25 % of the inter-pipe or tailpipe (Faurecia, US 7,628,250). It adds
     back pressure at low flow only.
  3. A quarter-wave J-pipe at the cruise drone. At c = 500 m/s that is 1.5 m (59 in) long, and it also notches 3×, 5×
     the frequency (docs/RESEARCH_TARGET_SOUNDS).
- **Supported:** relative volume savings; first order cut above 2,500 RPM (2-cyl).
- **Unproven:** the dB in the cabin. Show drone as a risk flag until measured (docs/RESEARCH_LOUDNESS item 4).

**(c) A bike that passes a static test and opens up on track.**
- An EXUP-type valve at the collector, closed at low RPM, helps low-speed torque (Yamaha) but is a torque device, not
  a silencer.
- **Under R41 every manually adjustable mode must pass**, so a road-registered bike in an R41 market cannot rely on a
  quiet mode. In the US, 40 CFR 205's tampering list and the label rules apply.
- The honest recipe: a compliant road system, plus a removable or valved track can that is only fitted or opened at
  the track. Be ready to be tested in the loud state.
- Stationary-test RPM for 3–4 cylinders is 5,000 ± 200 or 75 % of max (SGI/J2825; loudness brief). The tool should
  show which valve state the map gives there.
- **Unproven:** dB numbers for any bike valve state.

## 7. What the tool should add

### 7.1 Element (system builder and sound model)
- Inputs:
  - **architecture** (bypass, path switch, one tailpipe, resonator branch, crossover, cutout, passive);
  - **valve bore** (presets 2.25 / 2.5 / 3 / 3.5 / 4 in = 57 / 64 / 76 / 89 / 102 mm);
  - **closed coverage** (default 90 %; range 80–97 %);
  - **actuator** (electric with any angle; vacuum-to-close; passive);
  - **map** (rpm × load with a hysteresis band; a manual mode switch);
  - **dead-leg length**.
- Outputs, for each state (open, closed, part-open at a set angle):
  - back pressure;
  - TL and insertion loss;
  - order levels at the tip;
  - drone risk flag;
  - **A/B playback** of the same rev or cruise segment in each state.
- Model: § 3.1–3.3 in the frequency domain; § 3.4 in the 1-D solver.

### 7.2 Checks
Items 4(a)–(f) of the summary, plus the legal card (§ 5).

### 7.3 Presets
Fill the empty parts category "Exhaust valves and cut-outs". Store sizes and actuator types only, with the maker's page
for specs. No ranking and no prices.

### 7.4 Validation
- **Use now (differences only):**
  - NSX: Δ main order ≈ 25 dB(A); flow ratio 3.3.
  - ARAI: ΔSTL 15–20 dB; Δback pressure ≈ 40 %.
  - Tata: −4 to −5 dB at the tip, −2 dB in the cab.
  - Faurecia: equal-noise volumes.
  - KTH: measured pressure drop against Mach for two short-circuit ducts (Table 1–2). This is the only case with full
    pipe dimensions, good for the orifice-loss part.
- **Owner case (needs an owner measurement).** One valved car, engine warm, logged by OBD. For each state:
  1. a phone (calibrated per docs/RECORDING_PROTOCOL) at 0.5 m (19.7 in) and 45° from the tip;
  2. a second phone at the driver's head rest;
  3. 3rd/4th-gear cruise at 1,800–2,500 RPM and a WOT pull;
  4. a stationary run at the J1492 test RPM;
  5. a gauge tee'd ahead of the valve, for back pressure at cruise and at WOT.

  Record valve bore, coverage (measure the gap), dead-leg length and every pipe length. Store it as a JSON case in
  this folder.

## What the tool does today (checked)
- Ideas list (web/index.html ≈ lines 21145–21149): "Active exhaust valves", "Valved two-stage silencer (LFA)",
  "Passive (spring-loaded) bypass valve" and "Electric cutout". All are descriptive, mostly `tab:null`, citing Bönnen
  et al. 2016 and a QTP listing.
- A parts category "Exhaust valves and cut-outs" exists with **no entries** (`kind:'valve'` appears only in filter
  code).
- No valve, bypass or cutout element in any acoustic or 1-D model (searched "valve", "cutout", "bypass", "dual mode").
- The admittance-sum parallel-path code exists for the tube bundle (≈ line 2790).
- The throttle body in the 1-D solver is a step at bore × flow coefficient (≈ line 2771). Whether that step can be
  placed mid-exhaust: not checked.

## Sources (opened)
1. S. Eich, J. Cox, H. Yanagase, Development of Sports Car Sound for Hybrid Super Sports Cars, Honda R&D Technical Review 29-1, 2017. https://global.honda/jp/technical-review/PDF/029-1/29-1_74.pdf
2. D. Boennen, O. Poullard, J. Egan, B. Yuan, Acoustic Valve Integration in Exhaust Line Systems, J. Mechanics Engineering and Automation 8 (2018) 132–139. https://www.davidpublisher.com/Public/uploads/Contribute/5b6d4b2068dbc.pdf
3. S. Talegaonkar, M. R. B. Agrewale, K. C. Vora, Design and Development of Tunable Exhaust Muffler for Race Car, SAE 2016-28-0193 (abstract). https://saemobilus.sae.org/papers/design-development-tunable-exhaust-muffler-race-car-2016-28-0193
4. H. G. Singh et al., A Study on the Effect of an Acoustic Valve in the Exhaust Silencer…, SAE 2024-26-0220 (abstract). https://saemobilus.sae.org/papers/a-study-effect-acoustic-valve-exhaust-silencer-noise-reduction-automotive-application-2024-26-0220
5. A. Kotrba et al. (Tenneco), Innovative Passive Exhaust Valve…, SAE 2020-01-0410 (abstract, no numbers). https://saemobilus.sae.org/papers/innovative-passive-exhaust-valve-improves-sound-quality-reduces-muffler-volume-without-backpressure-penalty-2020-01-0410
6. W. E. Hill (Tenneco), A High Performance Passive Muffler Valve, SAE 2009-01-2039 (abstract). https://saemobilus.sae.org/papers/a-high-performance-passive-muffler-valve-2009-01-2039
7. P. Svanberg, Analysis and design of a semi-active muffler, MSc thesis, KTH, 2011. https://kth.diva-portal.org/smash/get/diva2:509618/FULLTEXT01
8. P. Šteblaj, M. Čudina, P. Lipar, J. Prezelj, A Muffler with Adaptive Acoustic Properties, Strojniški vestnik 61(10), 2015. https://www.dlib.si/stream/URN:NBN:SI:doc-FH9PNCMY/9250a773-c013-4294-9119-5a3f01813a2a/PDF
9. J. Su, J. Rupp, A. Garmory, J. F. Carrotte, Measurements and CFD predictions of the acoustic impedance of orifices, JSV 352 (2015). https://core.ac.uk/download/288376044.pdf
10. AIVC / CETIAT, Flow-generated noise in ventilation systems (CR02). https://www.aivc.org/sites/default/files/members_area/medias/pdf/CR/CR02_Flow_generated_noise.pdf
11. US 8,201,401 / 8,776,508 Passive valve assembly with negative start angle. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8201401
12. US 9,982,793 Passive exhaust valve with dual torsion spring. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9982793
13. US 9,982,794 Passive exhaust valve with external torsion spring. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9982794
14. US 9,121,315 Passive valve with stop pad. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/9121315
15. US 10,598,059 Slotted snap-action valve assembly. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10598059
16. US 10,180,092 Flutter dampened exhaust valve. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10180092
17. US 11,060,428 Exhaust valve damper. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11060428
18. US 8,453,672 Passive valve for attenuation of low frequency noise. https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8453672
19. US 7,628,250 B2 Passive valve assembly for vehicle exhaust system (Emcon). https://patents.google.com/patent/US7628250B2/zh
20. US 5,801,343 (Futaba) muffler with bypass valve. https://patentimages.storage.googleapis.com/87/2b/d4/03377e6e57bf26/US5801343.pdf
21. EP 1 978 216 A2 (Nissan) muffler valve. https://data.epo.org/publication-server/rest/v1.2/patents/EP1978216NWA2/document.pdf
22. US 6,755,279 Controllable muffler system (JP priority 2000). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6755279
23. US 11,319,848 Variable valve for muffler and dual muffler (KR priority 2018). https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11319848
24. EP 0 278 032 A1 (Yamaha, 1987), High performance exhaust system. https://data.epo.org/publication-server/rest/v1.2/patents/EP0278032NWA1/document.pdf
25. K. Yamabe, H. Ueda, Exhaust Control System for Motorcycle 4-Stroke Engines, SAE 880269 (abstract). https://saemobilus.sae.org/papers/exhaust-control-system-motorcycle-4-stroke-engines-880269
26. GM bulletin 18-NA-172 (Nov 2019). https://static.nhtsa.gov/odi/tsbs/2019/MC-10169311-9999.pdf
27. GM PI1349 (Nov 2014). https://static.nhtsa.gov/odi/tsbs/2014/MC-10114326-9999.pdf
28. HELLA, pressure boost valve actuator. https://www.hella.com/microsite-electronics/en/Pressure-boost-valve-actuator-135.html
29. Bosch Mobility, actuators for powertrain. https://www.bosch-mobility.com/en/solutions/actuators/actuators-for-powertrain/
30. Pypes, electric cutout installation instructions. https://images.carid.com/pypes-performance-exhaust/pdf/hve13k-installation-instructions.pdf
31. MagnaFlow 10805 valve assembly instructions. https://sdda.semadata.org/Standard/MagnaFlow Exhaust Products/10805.pdf
32. LMPerformance, QTEC60 listing; Mancini Racing cutout listing; Vivid Racing 76 mm vacuum valve listing; turbozentrum 64 mm vacuum valve; Valvetronic Designs control kit (specs only). https://www.lmperformance.com/1041617/qtec60-qtp-qtec-3in-electric-cutout-valves-kit-pair.html ; https://www.manciniracing.com/stelexcu.html ; https://www.vividracing.com/steso-performance-76mm-exhaust-valve-with-vacuum-actuator-normally-open-304-stainless-steel-p-156660810.html ; https://www.turbozentrum.de/64mm-Exhaust-Cutout-Valve-Vacuum-controlled-CLOSING ; https://valvetronic.com/products/electronic-exhaust-valve-harness
33. Ford, Mustang active valve performance exhaust (owner site). https://www.me.ford.com/en/jor/ownersite/discover-your-ford/mustang/active-valve-performance-exhaust/
34. California VC 27150 and 27151 (code mirror). https://california.public.law/codes/vehicle_code_section_27150 ; https://california.public.law/codes/vehicle_code_section_27151
35. UN R51 (MLIT copy). https://www.mlit.go.jp/jidosha/un/UN_R051.pdf ; R51.03 documentation copy https://regulations-e71dd.firebaseapp.com/R51.03/R051.03.01.html
36. UN R41 (MLIT copy). https://www.mlit.go.jp/jidosha/un/UN_R041.pdf
37. eCFR 40 CFR 205 subpart E. https://www.ecfr.gov/current/title-40/chapter-I/subchapter-G/part-205/subpart-E
38. trackdays.co.uk static noise help; evo, Track day tips: noise limits explained. https://help.trackdays.co.uk/hc/en-gb/articles/360023632251-How-does-static-noise-testing-for-cars-work ; https://www.evo.co.uk/advice/19807/track-day-tips-noise-limits-explained
39. EngineLabs, The new 2020 Corvette LT2 engine. https://www.enginelabs.com/engine-tech/the-new-2020-corvette-lt2-engine-more-of-the-same-but-different/
40. motorcyclespecs.co.za, EXUP (secondary). https://motorcyclespecs.co.za/Techinicale/EXUP.htm
41. Forum dyno threads (unverified, not used for numbers): ls1tech 1120477; corvetteforum 3792282; turbobuick 330921.
42. Corsa C8 guide (maker's claims, no method). https://www.corsaperformance.com/blogs/news/corsa-c8-corvette-exhaust-systems-the-complete-guide

Opened but not useful: Kim & Soedel 1992 (compressor mufflers); Selamet et al. 1994 (Helmholtz shape); arXiv
2001.04904 (orifice without flow); The Autopian article on R51 gear selection (secondary, nothing on valves).

## What I could not find or verify (left for the next pass)
- A cabin (head-rest) dB or drone-band change between valve states for a car with a stated layout. The NSX interior is
  only in figures. *(Pass 2: still open for the cabin. Exterior open/closed with the method stated is now closed: Arteon R, TT RS, GLC 63 S, see P2-1.)*
- An engine-dyno power and back-pressure (kPa) comparison, open against closed, with the method stated.
  Forum chassis-dyno claims only. *(Pass 2: one secondary example, 80 mbar and 2–3 % at 6,000 RPM via UBA citing DAGA 2005. Primary still not found.)*
- ~~Spring rate~~ (pass 2: 8.5 N·mm/deg, production EVV, P2-3), preload, opening pressure or opening RPM of any production passive valve. The SAE 2009-01-2039 and
  2020-01-0410 full texts are paywalled.
- Closed-valve leakage of a real exhaust butterfly (only HVAC damper data and patent coverage ranges); the end
  correction for an annular gap.
- Exhaust-specific whistle or flow-noise data for part-open valves. *(Pass 2: a duct-flap rig gives a c/(2D) scaling, P2-4. Exhaust-specific data still not found.)*
- Measured cutout flow or sound. Valved X/H measured spectra.
- How California authorities treat OEM-style valved systems under VC 27150(a) *(pass 2: the official test texts 13 CCR 1036, VC 27150.2 and 27151 are silent on valves, P2-5; no official interpretation found)*; VC 27202 (bike label) text; any
  published track-day rule on valve modes; Laguna Seca's own policy.
- Not retrieved (fetch refused or failed): Venghaus, "Valves in Exhaust Systems", DAGA (Eberspächer), host did not
  resolve; ScienceDirect semi-active muffler paper (S0003682X16302766); SAE 2021-26-0289 (compression-spring variable
  valve), page empty; US 11,401,848 and US 10,837,333 (no text layer); the Le Mans orifice-whistling paper (robots);
  ResearchGate pages.
- Search budget: about 33 searches used of 60.

---

## Follow-up 2026-11-23 pass 2

Data: `validation/valved-exhaust/valve_pass2.json` (new) and three new cases plus one unverified entry appended to
`valve_cases.json`. Tags as above. Nothing here is legal advice.

### Summary for the fabricator (pass 2)

**What was found.** Two German government test reports (TÜV/DEKRA for the Federal Environment Agency, and an acoustic
consultancy for the Environment Ministry) measured factory valved cars **open against closed with the method stated**.
That closes the biggest gap from pass 1. A VW Arteon R gave **78 dB(A) closed and 84 dB(A) open (+6 dB(A))** on the
stationary test at 3,750 RPM. An Audi TT RS gave **71.4 dB(A) closed and 80.3 dB(A) open (+8.9 dB(A))** at full throttle in
4th gear past a microphone 7.5 m (24.6 ft) away. At a steady 50 km/h (31 mph) it measured **69.2 dB(A) in both states**.
A Mercedes-AMG GLC 63 S changed only **+1.5 dB(A)** at the same test point, because its map keeps the test point
quiet. A diesel back-pressure butterfly comes with an engine-measured flow law against angle. An HVAC butterfly data sheet gives
flow capacity at every 10°. A production passive-valve torsion spring is now documented: about **8.5 N·mm per degree**.
A duct experiment puts part-open-flap whistle near **c/(2D)**. That works out to about 3.7 kHz for a 3 in (76 mm) pipe with hot gas. California's
official test texts say **nothing** about valves.

**Ranked changes to the tool (pass 2)**

| # | Change | Type | Evidence | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **Validate the valve element against the three measured swings.** Use +6 dB(A) stationary (Arteon R, tailpipe flaps), +8.9 dB(A) full load at 7.5 m (TT RS), 0 dB at cruise (TT RS), and +1.5 dB(A) (GLC 63 S). Compare differences only, because no geometry was published. | new data | UBA 2022, Möhler+Partner 2019 (verified tables) | High: the first real open/closed numbers with a stated method | S |
| 2 | **Part-open loss map: use (1 − sin θ)^1.51 for a thin exhaust butterfly.** θ is measured from fully open, valid to 50°. Flow at the same Δp is 1.00 / 0.75 / 0.53 / 0.35 / 0.21 / 0.11 at 0/10/20/30/40/50°, so K/K₀ = 1 / 1.8 / 3.5 / 8.1 / 22 / 80. Keep the round-damper table from pass 1 for angles beyond 50°, and use the HVAC Kv table as a second shape. | rule change + new data | Energies 2023 (engine-measured), Honeywell data sheet | Medium: part-open states become usable | S |
| 3 | **Whistle check for a part-open valve**: warn when the valve is 15–75° open and the flow speed is high. The tone band starts near f ≈ c/(2D) and falls to about 0.7 × that as the valve opens. With hot gas (c ≈ 557 m/s at 500 °C / 932 °F) that is 4.9 / 4.4 / 3.7 / 3.1 / 2.7 kHz for 2.25 / 2.5 / 3 / 3.5 / 4 in (57 / 64 / 76 / 89 / 102 mm) pipe. In the rig the tones stood **about 20 dB above** the broadband. | new check | Ville et al. ICSV24 2017 (rig), derived scaling | Medium | S |
| 4 | **Passive-valve default spring**: 8.5 N·mm/deg (wire 2.4 mm, coil Ø 12.5 mm, 15.8 coils). Range 4.1–15.8 N·mm/deg for wire 2.0–2.8 mm. Flap travel about 15 mm (0.59 in). Still missing: opening pressure and flap area, so the opening RPM remains an assumption. | new data | Park et al. 2005 (production EVV, verified inputs; rate derived) | Medium for the passive-valve model | S |
| 5 | **Back-pressure caption**: open against closed, about 80 mbar (8 kPa, 1.16 psi) at 6,000 RPM, measured ahead of the centre silencer, with power up to 2–3 %. Secondary: a DAGA 2005 paper cited by UBA. Label it "one example". | caption | secondary | Low to medium | S |
| 6 | **Legal card wording (California)**: 13 CCR 1036 / VC 27150.2 / VC 27151 test at 20 in (508 mm), 45°, ¾ of max RPM in neutral, limit 95 dB(A) by SAE J1169. None of them mentions valves or modes. The Referee requires aftermarket baffle inserts to be welded or riveted. Card text: "the law doesn't say which state counts. Plan for the loudest state, valve open, to be the one tested". | rule change | official texts (verified) | Medium (customer questions) | S |
| 7 | **Map caption**: the swing a listener hears depends on the map more than on the hardware. GLC 63 S +1.5 dB(A) against TT RS +8.9 dB(A) at the same test. Germany counts the loudest mode on the stationary test, and there is no stationary limit. | caption | Möhler+Partner, UBA | Low | S |

### P2-1. Measured open/closed results with the method stated (verified)

**VW Arteon R, UBA TEXTE 116/2022 (TÜV SÜD measurement).** 2.0 L turbo four, 235 kW. There is one acoustic flap at the tailpipe of each
rear silencer. Stationary test to UN R51.03 at the prescribed 3,750 RPM, three runs per tailpipe:

| Mode | Flaps | Left tailpipe dB(A) | Right tailpipe dB(A) | Result |
|---|---|---|---|---|
| Komfort | closed | 77.4 / 77.6 / 77.8 | 77.6 / 78.0 / 77.9 | 78 |
| Sport | closed | 77.8 / 77.7 / 78.1 | 78.1 / 78.0 / 78.0 | 78 |
| Race | open | 83.9 / 83.6 / 83.6 | 83.2 / 83.5 / 83.7 | 84 |

The swing is +6 dB(A). The type-approval stationary value is 83 dB(A), which is the loudest mode. The same report prints a "possible" flap map
(Sport: open above 3,700 / 3,300 RPM and above 50 % load; Race: open above 3,000 / 1,900 RPM). The authors say plainly that
the driving map was **not** measured, so this is illustrative only.

**Audi TT RS and Mercedes-AMG GLC 63 S, Möhler+Partner for UBA/BMU (tests June 2018, report 2019).** Pass-by at 7.5 m (24.6 ft)
on an ISO test track, each with an in-cabin flap button:

| Car | Test | Closed dB(A) | Open dB(A) | Open − closed |
|---|---|---|---|---|
| TT RS (2.5 L I5 turbo, 294 kW) | R51.03 4th gear, full-load L_wot | 71.4 | 80.3 | +8.9 (derived) |
| TT RS | R51.03 4th gear, constant 50 km/h L_crs | 69.2 | 69.2 | 0 |
| TT RS | R51.03 result L_urban | 71 | 78 | +7 |
| TT RS | R51.02, drive range D, 50 km/h WOT | 75 | 97 | +22 (mode change also changes shift and engine calibration) |
| GLC 63 S (4.0 L V8 biturbo, 375 kW) | R51.03 4th gear L_wot | 71.1 | 72.6 | +1.5 |
| GLC 63 S | R51.03 constant L_crs | 67.5 | 67.8 | +0.3 |
| GLC 63 S | R51.02 | 82 | 84 | +2 |

Driven deliberately for maximum noise (full load with an upshift in the measuring zone, sport mode), the TT RS reached
**103 dB(A)**. That is 31 dB(A) above its standard-mode regulation pass. For the GLC the same figure was 27 dB(A) above its closed-flap regulation pass.

What this means for the model (derived reading, medium confidence): at steady cruise the flap state makes no
measurable difference at 7.5 m. Either tyre noise dominates or the map keeps the flap shut. At full load the swing is anywhere
from 1.5 to 9 dB(A), depending on the map and on how much the closed path muffles. Pass 1's NSX figure (about 25 dB(A) on the main
order at the tailpipe) is an order level close to the pipe. The 7.5 m overall levels here include tyre, intake and engine
noise, which is why the swings are smaller. **The tool's A/B button should report both: the order level at the tip and an
overall level at 7.5 m including a non-exhaust floor.**

A weaker data point (unverified, `not_validation_grade`): a student test bolted a butterfly at a BMW 328i tip, which blocks the
outlet completely, not a bypass. With a phone app about 1 in (25 mm) away it measured 18–37 dB less closed. That is an upper bound
for a fully blocked outlet measured right at the tip.

### P2-2. Part-open loss maps

- **Exhaust back-pressure butterfly (engine-measured, verified).** Energies 16(10) 4112 (2023) fitted
  ṁ[g/s] = 181.8 · (1 − sin θ)^1.51 · T[°C]^−0.28 · Δp[mbar]^0.5 on a 1.6 L diesel. θ is the rotation from fully open,
  0–50°, 200–500 °C (392–932 °F), 20–100 g/s, R² = 0.984. The bore is not given, so use the **shape** only:
  relative flow at equal Δp = (1 − sin θ)^1.51, and loss coefficient ratio K/K₀ = (1 − sin θ)^−3.02 (derived).
- **HVAC butterfly Kv table (maker's data, lined valve).** Angle is from **closed** (90° = open). DN80 (about 3 in), Kv/Kvs =
  0.3 / 4.2 / 11.8 / 22.4 / 38.2 / 62.7 / 97.9 / 100 % at 20 / 30 / 40 / 50 / 60 / 70 / 80 / 90°. As a loss coefficient on
  pipe velocity: ζ ≈ 325 / 41 / 11.5 / 4.0 / 1.5 / 0.60 / 0.58 from 30° to 90° (derived, `valve_pass2.json`).
  The thick lined disc makes the fully-open ζ (0.58) higher than a thin exhaust flap (pass 1 damper data 0.19).
- **Proposed in the tool:** interpolate log K against angle. Use the engine-measured exhaust law up to 50° from open, and from 50° towards closed
  blend into the pass-1 damper table, which reaches 113 at 60°. The leak model from pass 1 takes over at the last few degrees.
  Validate by checking that the two shapes agree within a factor of 2 at 30–50° from open. Derived check: at 40° from open the exhaust law
  gives K/K₀ = 22. The HVAC table at 50° from closed (= 40° from open) gives ζ/ζ₀ = 11.5/0.58 = 20. They agree.

### P2-3. Passive valve spring (production part)

Park et al. (2005) give the torsion spring of a Korean production semi-active muffler valve: wire 2.4 ± 0.4 mm, mean
coil diameter 12.5 mm, 15.8 coils, E = 19,000 kgf/mm², free angle 30–110°, and valve travel about 15 mm (0.59 in). The
rate is k = E·d⁴/(64·D·N) = **489 N·mm/rad = 8.5 N·mm/deg** (derived). Wire 2.0 mm gives 4.1 and 2.8 mm gives 15.8 N·mm/deg.
Stiffness is most sensitive to free angle (preload), then air gap, wire diameter (0.4 mm ≈ 20 %) and coil count (1 coil ≈ 4 %).
The paper gives no opening pressure or flap area. In the 1-D solver, use 8.5 N·mm/deg as the default with an assumed preload and
flap area, and show "assumed" on the opening RPM until the owner measures one. The scanned companion paper (KSAE 2006) shows back
pressure against RPM for 30–90° free angles, but only in plots, so no values were taken.

### P2-4. Whistle of a part-open valve

Ville et al. (ICSV24 2017) used a rectangular duct 100 × 200 mm with a square-edged flap 100 mm × 4 mm, U = 1.7–7 m/s. At 45° they
measured two tones about **20 dB above** the broadband (about 1,500 and 3,040 Hz). The flap's trapped-mode
frequency fell from 1,650 Hz (15°) to 1,150 Hz (75°). Derived scaling: c/(2H) = 343/0.2 = 1,715 Hz, close to the 1,650 Hz
measured at 15°. For a round exhaust valve use f_start ≈ c/(2D), falling to about 0.7 × that as the valve opens. The plane-wave limit is
1.84c/(πD), about 4.3 kHz for 76 mm with hot gas. **Check:** warn "possible whistle near X kHz" when the map holds the valve part-open (15–75°)
at high flow. Confidence is low to medium, because the rig was rectangular, cold and at low speed. A circular-duct study with hot flow was not found.

### P2-5. California official texts (verified; not legal advice)

- **13 CCR 1036** (exhaust test, under 6,000 lb GVWR): mic 20 in (508 mm) from the outlet edge at 45° ± 10° and at outlet
  height. Engine at three-quarters of maximum RPM in neutral, or 3,000 RPM for pre-1972 vehicles when the maximum is unknown. The
  highest reading from the loudest outlet counts. Limit **95 dB(A)**, or no louder than the factory system on post-1967 vehicles. No mention
  of valves, cutouts, bypasses or modes.
- **VC 27150.2**: referee stations test only cited vehicles, by SAE J1169 (May 1998). 95 dBA or less earns a certificate.
  Nothing on valves.
- **VC 27151**: no modification that amplifies or increases engine noise. 95 dBA by J1169 is deemed compliant for
  under-6,000-lb vehicles other than motorcycles. Non-original equipment is included.
- **Referee public page**: aftermarket baffle inserts must be **permanently welded or riveted** before the appointment. No
  motorcycle inspections.
- **Reading for the tool (derived, not legal advice):** the texts don't say which valve state is tested. The Referee does treat
  a removable sound part as non-compliant. The legal card should say so and show the predicted level in the **loudest**
  state at 20 in / 45° / ¾ max RPM.
- Germany, for comparison (UBA 2022): KBA type approval requires the maker to describe flap behaviour on fault and on tampering.
  The stationary value of the loudest mode is entered, and there is no stationary limit.

### What the tool does today (pass 2)
`web/index.html` mentions "valve" 663 times. All the hits checked were engine valves, blow-off/bypass valve parts text, or the
pass-1 parts list. No valve/bypass element was found. A build round is adding it now, so its state was not checked further.

### Sources opened in pass 2
1. F. Schneider, M. Ebert, F. Rinske, M. Mieth, C.-P. Gürses, G. Mlinski, M. Schmitt, E. Wagner, R. Glowa, Analyse der Auswirkungen von Klappenauspuffanlagen (Teil 1), UBA TEXTE 116/2022. https://www.umweltbundesamt.de/system/files/medien/479/publikationen/texte_116-2022_analyse_der_auswirkungen_von_klappenauspuffanlagen.pdf
2. C. Huth, G. Eberlei, M. Liepert (Möhler + Partner), Überprüfung der Geräuschemissionen von Motorrädern im realen Verkehr, UBA/BMU FKZ 3717 54 103 0, 2019. https://www.bmu.de/fileadmin/Daten_BMU/Pools/Forschungsdatenbank/fkz_3717_54_1030_gerauschemissionen_motorraeder_bf.pdf
3. A CFD modelling approach for the operation analysis of an exhaust backpressure valve used in a Euro 6 diesel engine, Energies 16(10) 4112, 2023. https://mdpi.com/1996-1073/16/10/4112
4. Honeywell, V5421B butterfly valves data sheet. https://prod-edam.honeywell.com/content/dam/honeywell-edam/hbt/en-us/documents/literature-and-specs/datasheets/bms-from-hco-030923/hbt-bms-en0b0254-ge51r0119.pdf
5. D.U. Park, K.S. Park, S.J. Park, S.M. Son, A study on the exhaust variable valve for automobile muffler, 2005. https://koreascience.kr/article/CFKO200522219633730.pdf
6. Semi-active muffler back pressure and engine performance (KSAE 2006, Korean, scanned; plots only). https://koreascience.kr/article/JAKO200631036986068.pdf ; spring-count study abstract https://koreascience.kr/article/JAKO200624717971356.page
7. J.-M. Ville, N. Papaxanthos, E. Perrey-Debain, S. Moreau, S. Bennouna, Experimental observations of low acoustic feedback phenomena in ducts, ICSV24, 2017. https://www.ioa.org.uk/system/files/publications/J-M%20VILLE%20N%20PAPAXANTHOS%20E%20PERREY-DEBAIN%20S%20MOREAU%20S%20BENNOUNA%20EXPERIMENTAL%20OBSERVATIONS%20OF%20LOW-ACOUSTIC%20FEEDBACK%20PHENOMENA%20IN%20DUCTS.pdf
8. S. Tebib, LES of a butterfly valve in transonic cabin-pressurisation flow, thesis, Sherbrooke, 2020 (Strouhal review only; aircraft conditions, not used). https://core.ac.uk/download/344753884.pdf
9. California Code of Regulations, title 13, § 1036. https://law.cornell.edu/regulations/california/13-CCR-1036
10. California Vehicle Code § 27150.2 and § 27151 (Justia, 2018). https://law.justia.com/codes/california/2018/code-veh/division-12/chapter-5/article-2/section-27150.2/ ; https://law.justia.com/codes/california/2018/code-veh/division-12/chapter-5/article-2/section-27151/
11. Referee program, Citations and noise violations. https://asktheref.org/quicklinks/citations/
12. P. Klötzer, S. Guhde (ERAS / Weihe), Aktive Klappe als neuartiger Schalldämpfer … an großvolumigen Dieselmotoren, DBU final report AZ 27309, 2011. An oscillating flap used as an active silencer on a 620 kW, 1,500 RPM genset diesel: about 25 dB order reduction, flap back pressure 10–20 mbar. Not a street valve; noted only. https://opac.dbu.de/ab/DBU-Abschlussbericht-AZ-27309.pdf
13. Future Science Leaders blog, tip-butterfly student test (unverified). https://futurescienceleaders.com/blog/2022/06/electronically-controlled-exhaust-valve-system-can-it-reduce-exhaust-noise-in-decibels/
14. Rennlist GT4 thread "another exhaust sound data point" (vendor drive-by numbers, no valve state; not used). https://rennlist.com/forums/718-gt4-spyder/1178469-another-exhaust-sound-data-point-14.html
15. UBA TEXTE 08/2025, Fortsetzung der UBA-Zeitreihe zum Geräuschverhalten der deutschen Kfz-Flotte (opened; fleet pass-by, nothing on valves). https://www.umweltbundesamt.de/system/files/medien/11850/publikationen/08_2025_texte_geraeuschverhalten_kfz.pdf

Not retrieved in pass 2: Krüger/Castor/Jebasinski DAGA 2005 (no copy found); patents US 6,527,006 (no text layer);
SAE 2009-01-2039 and 2020-01-0410 full texts (paywalled); the UBA "Teil 2" measurement programme (none found).
