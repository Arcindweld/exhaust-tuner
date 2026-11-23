# Motorcycle exhaust design and sound — research brief, 2026-11-23

Scope: custom motorcycle systems, with the two current job types in mind: a 660 cc 270° parallel twin sport bike
(RS 660 class) and an air-cooled 1,047 cc inline six from about 1980 with a stock 6-into-2 (CBX class). Data files:
`validation/motorcycle/` (README there). Tags: **verified** (read in the source), **maker's claim**, **derived**
(arithmetic shown), **secondary** (forum, dealer, press quoting someone else), **unverified**. Not legal advice.
Commit trailers in this branch follow the session's attribution reminder.

---

## One-page summary for the fabricator

What the tool already does for bikes (checked by grep): about 395 bike presets (346 modern, 49 classic, including the
CBX and both RS 660 engines), firing-gap keys for 180°, 270° and 360° parallel twins, V-twins, triples, a crossplane
four (270-180-90-180) and the CBX six (1-5-3-6-2-4); a "2-1 motorcycle" collector area-growth band of 50–75 %;
Jennings' 8° megaphone; a motorcycle silencer type with dB-killer wording; an RS 660 OpenWAM model with the owner's
recording. It has **no** header-level link (balance) pipe between primaries (only a car-style H-pipe between outlet
lines), **no** exhaust valve (EXUP-type), **no** J2825 or CA 27202.1 bike rules, **no** lean-angle or ground-clearance
check, **no** airbox/intake share for bikes, and no bike silencer-volume rule.

Ranked changes:

| # | Change | Type | Benefit | Effort |
|---|---|---|---|---|
| 1 | **Firing-pattern order check for every bike layout** (table in §8, `firing_pulse_orders.csv`): show which orders a layout cancels or keeps (270° twin: order 2 cancels, 1.5 / 2.5 strong; 180°: order 1 cancels; crossplane four: orders 1, 2, 3 cancel, 4 strong, half-orders 1.5/2.5 at −3.7 dB). The RS 660 recording at 5,460 rpm follows this pattern for orders 0.5–2.5 (order 2 is 12 dB down). | new check | Explains the "character" in numbers; a quick sanity test on any synthesized bike sound | S |
| 2 | **Inline-six grouping check**: with firing 1-5-3-6-2-4, the 1-2-3 / 4-5-6 split gives each collector even 240° pulses; alternate-cylinder 1-3-5 / 2-4-6 gives 120-120-480 (bad); a 6-1 gives 120°. Add as a warning in the Headers tab grouping. Confirm the CBX firing order from the cams before building. | new check | Avoids a wrong 6-2 or 6-2-1 grouping on the CBX job | S |
| 3 | **CBX dyno trend as a validation case** (`cbx_dyno_ware2000.csv`): stock-ish engine on 1-1/4 in (31.75 mm) 6:6 pipes has a torque hole at about 5,500 rpm (43.4 lb-ft / 58.8 N·m against 48.7 / 66.0 at 4,500); Kerker 6:2 at 1-3/8 in (35 mm) gave +6.2 hp (+5.9 %) on the modified engine. | new data | First measured six-cylinder bike case for the solver | S |
| 4 | **Header link pipe between primaries** (2-2 twins, 1-4 / 2-3 on fours, the V-twin connecting pipe in Suzuki's patent): new element with position from the port and diameter; no measured rule found, so keep it as a solver-only feature with a "no published rule" note. | new feature | Lets the solver test the classic twin/four "torque hole" fix | M |
| 5 | **Exhaust valve element** (EXUP-type butterfly at the 2-1 or 4-2 merge): Yamaha's patent closes to about one quarter of the passage area at low speed; model it as an rpm-scheduled area. | new feature | Needed to model stock systems on most modern sport bikes | M |
| 6 | **Bike noise rules**: J2825 (idle 92; 96 for <3 or >4 cylinders; 100 for 3–4 cylinders, at 20 in / 0.5 m), California VC 27202.1 EPA-label rule for 2013+ bikes, R41.04 Lurban 73/74/77 dB(A) and the ASEP formula, ACU and UK track-day rpm tables. | new data | Answers the most common customer question | S |
| 7 | **Silencer volume rule for bikes**: about 10 × displacement for a noise-legal high-performance bike (industry acousticians, secondary); derived Euro 5 Akrapovič cans: RS 660 ≈ 10 ×, Hayabusa ≈ 11 ×, Ténéré 700 ≈ 6 ×. Warn below 6 ×. | rule change + new check | Sizing a quiet can before building | S |
| 8 | **dB-killer estimate**: makers' static figures show −2 to −4 dB with the insert (four systems). No measured power loss found; Motorcyclist found no power change on a 2015 R1 even with no muffler. Say so. | new data | Honest answer to "how much does the insert cost me" | S |
| 9 | **Intake share warning for bikes**: on a 125 cc motocross bike the intake dominated below 500 Hz and the exhaust 500 Hz–3 kHz (Astrup); on a 400 cc single the intake led up to about 125 Hz (Lu and Jen). The sound tab should say a bike's low orders at the rider are partly airbox. | rule change | Avoids promising a deep note from the pipe alone | S |
| 10 | **Lean-angle / clearance check**: a line from the tyre contact patch at the bike's lean angle must clear the system. Data: Harley 2020 sheet 27–34° (cruisers/tourers), 45° on the LiveWire; MotoGP about 65°. No sport-bike OEM table found. | new check + needs an owner measurement | Prevents a scraped or ground-through header | M |
| 11 | **Repack intervals** (Yoshimura road 7,000–10,000 mi / 11,300–16,100 km; FMF 10–30 h off-road; Pro Circuit 10–15 h) shown with the packed-can type. | new data | Customer handover sheet | S |
| 12 | **Sensor bung rules**: LSU 4.9 gas < 930 °C (1,706 °F) operating, hex < 600 °C (1,112 °F), at least 10° above horizontal (condensate), M18×1.5, 40–60 N·m. Euro 5+ bikes need a post-cat sensor too (RS 660 2025+ has three). | new check | Stops failed sensors and check-engine lights on Euro 5+ bikes | S |
| 13 | **Gold Wing six "pulse" trick as a sound option**: Honda gave a smooth six a 0.5-order beat by cutting the inner-pipe area of two cylinders by 20 %. Offer "unequal restriction per cylinder" as a character control for the CBX job, with a warning that it is uneven on purpose. | new feature | A sourced way to add throb to a six | M |
| 14 | **Owner measurements**: RS 660 stock pipe lengths/diameters (list already in `validation/rs660-2026/stock_exhaust_research.md` §6); CBX stock head-pipe ID and lengths per cylinder, and which cylinders feed which muffler; the CBX cam order. | needs an owner measurement | Turns estimates into validated cases | S each |

---

## 1. Layout by engine type: torque curve and sound

### Findings

**Pulse pattern by layout (derived, `firing_pulse_orders.csv`).** For equal pulses at the firing angles, order *k*
(per crank turn) keeps a level of |Σ e^{i k θ}| / n. Results (dB relative to all pulses in phase):

| Layout | Firing gaps | Cancelled orders (0.5–6) | Strong orders |
|---|---|---|---|
| Single | 720 | none | all (half-orders are the firing tone) |
| Twin 360° | 360-360 | all half-orders | 1, 2, 3 … (sounds like a single at twice the rate) |
| Twin 180° | 180-540 | 1, 3, 5 | 2, 4, 6; half-orders at −3 dB |
| Twin 270° = 90° V-twin | 270-450 | 2, 6 | 1.5, 2.5, 5.5 (−0.7), 4 (0), 1 and 3 (−3), 0.5 and 3.5 (−8.3) |
| 45° V-twin | 405-315 | 4 | 1, 3.5, 4.5, 2.5; 0.5 at −14 |
| 60° V-twin | 420-300 | 3 | 2.5, 3.5, 1 |
| Triple 240° | 240 | all but 1.5, 3, 4.5, 6 | 1.5 and its multiples |
| Four flat-plane | 180 | all but 2, 4, 6 | 2 (firing order) |
| Four crossplane | 270-180-90-180 | 1, 2, 3, 5, 6 | 4 (0 dB), 1.5 / 2.5 / 5.5 (−3.7), 0.5 / 3.5 / 4.5 (−11.4) |
| Six 120° (one collector) | 120 | all but 3, 6 | 3 |
| Six, one 3-cylinder bank | 240 | as a triple | 1.5, 3, 4.5, 6 |

The pattern is fixed by geometry; real levels fall with order as the pulse widens and the pipes filter it (see the
RS 660 check in §8).

**Parallel twins.** The tool already carries 180°, 270° and 360° keys. Measured 2-1 versus 2-2 or balance-pipe results:
none in a primary source. Secondary only: a Norton forum post quoting an unnamed 1971 publication says a megaphone
system made 2–3 hp more at 7,000 rpm than the crossover system, and the crossover nearly 6 hp more at 5,500 rpm; another
post says Gordon Blair's 1960s work for Dunstall found about 4–5 bhp mid-range from a balance pipe; the Dunstall pipe
stepped from 1-5/8 in (41.3 mm) to 1-3/8 in (34.9 mm) just after the balance pipe on a 30 in (762 mm) system
(**secondary**, accessnorton). Position: "up close to the cylinders" (same thread). Diameter rule: **not found**.

**V-twins.** Suzuki patent US 9,322,317 B2 (2016, **verified**): 90° V-twin, the two head pipes meet in a Y under the
gearbox, the catalyst sits right after the Y, and a separate connecting pipe joins the front pipe to the rear pipe ahead
of the Y; claimed effect: cancels pulse interference and avoids a torque valley; an optional exhaust throttle valve is
closed at low speed. No dimensions. Blair, Cahoon and Yohpe (SAE 942514, 1994, 1,340 cm³ 45° V-twin; abstract only,
**verified**): redesigned pipes and silencers gave more mid-range torque without losing the ends, and the engine made
more power with the silencers than with open straight pipes. No numbers in the abstract.

**Inline fours.** Honda's 2004 CBR1000RR used a 4-2-1 with a servo butterfly just downstream of the collector (Honda
press release, **verified**). Yamaha EP 1 508 678 A2 (2005, **verified**): a 4-2-1 collector (four passages → two →
one) with a rotary valve in the two-passage section that closes to about one quarter of the total area at low speed,
claimed to cut the low and mid-range torque drop. Wikipedia (EXUP): valve nearly shut at idle, opening with rpm, to
raise pressure at the junction and strengthen the returning negative wave (**secondary**). Measured 4-1 versus 4-2-1 on a
bike: **not found**. Link pipes 1-4 / 2-3: no patent with dimensions found; Yamaha US 4,359,865 (1982, V4) groups pipes
2+4 and 3+5 into a flat under-engine chamber with two silencers (**verified**, no numbers).

**Inline sixes (CBX).** Grouping by firing order (derived, `six_cylinder_pairings.csv`), with 1-5-3-6-2-4 at 120°:
1-2-3 / 4-5-6 gives 240-240-240 in each bank (even); 1-3-5 / 2-4-6 gives 120-120-480 (uneven); pairs 1-6, 2-5, 3-4
give 360-360 (the usual car "6-3-1" first stage); neighbour pairs 1-2 / 3-4 / 5-6 give 480-240, 360-360, 240-480. The
alternative order 1-4-2-6-3-5 also gives 240° in the 1-2-3 bank. The CBX order 1-5-3-6-2-4 is only a forum statement
whose poster could not confirm it (**unverified**); the tool's key cites a generic firing-order page.

Measured: T. Ware, CBX magazine 2000 (**verified**, `cbx_dyno_ware2000.csv`). With 1-1/4 in (31.75 mm) OD 6:6 pipes the
near-stock engine made 90.1 hp at 9,500 rpm and dips between 4,500 and 5,500 rpm: derived torque 48.7 lb-ft (66.0 N·m)
at 4,500, 43.4 (58.8) at 5,500, back to 54.7 (74.2) at 7,500. The modified engine on the same pipes peaked at 109.2 hp
at 9,100 rpm with a flatter curve (60.0–67.8 lb-ft, 81.3–91.9 N·m, 4,500–7,500). A Kerker 6:2 with 1-3/8 in (35 mm)
heads gave 110.5 hp on engine B against 104.3 on the 6:6 (+5.9 %). The author says stock pipes feel strong low down and
aftermarket headers pull ahead from about 5,000–6,000 rpm. Forum (**secondary**): one owner's 6-1 shows a dip centred
near 5,000 rpm; a Bassani 6-2-1 "showed only a small midrange dip" against other 6-1s; 1981–82 Pro-Link CBXs are said
to have a crossover tube with 2.5° advanced intake cam timing (cbxclub threads).

**Crossplane four.** Tool key m4x 270-180-90-180. Sound pattern in the table above; no measured exhaust layout data.

**Triples (3-1, 3-2-1):** no measured bike source found.

### What the tool does today
Collector groups for any cylinder count; "Tri-Y 4-2-1, 6-2-1 on a six" option; 2-1 motorcycle collector growth band;
car-style H-pipe balance tube between outlet lines (`'h'` junctions). Not checked: whether the grouping scorer warns
on 1-3-5 / 2-4-6 for a six.

### Proposed change
Grouping warning for sixes (S). Header-level link pipe element and exhaust valve element in the 1-D solver (M each).
CBX trend as a validation case: the model should show the ≈5,500 rpm dip with 31.75 mm 6:6 pipes and a gain with
35 mm 6:2 above 7,000 rpm. Use the RS 660 case for the twin.

### How to validate
Run the CBX 6:6 and 6:2 cases with engine B data; pass if the 6:2 gain is 3–9 % at peak and the 6:6 shows a local
torque minimum between 5,000 and 6,000 rpm. Owner: dyno the CBX before and after.

---

## 2. Megaphones and reverse cones

### Findings
- Jennings' 8° included angle is already in the tool (Cycle World, 1964).
- Christophe, "Exhaust Tuning", Cycle World Oct 1979 (**verified**): a 25.2 in (640 mm) straight pipe works over a narrow
  band; adding a 27.5 in (699 mm) megaphone spreads the help from about 3,450 to 9,000 rpm in his example, each
  expanding section acting like a series of steps with its own negative wave. Sound speed used: 18,500 in/s (470 m/s).
- Burns Stainless (**maker's claim**): open megaphones can draw air back in and make the engine peaky; a short reverse
  cone gives a positive reflection, limits reverse flow and can broaden the band. No numbers. Their stock reverse-cone
  megaphones: inlet 2.0 / 2.5 / 3.0 / 3.5 in, outlet 4.0–5.0 in, reverse cone 3.5–4.5 in, overall 14–20 in (51–89 mm
  in, 102–127 mm out, 356–508 mm long).
- Patriot universal megaphone 1-5/8 → 3-1/2 in over 30 in, 18 ga mild steel: derived included angle
  2 × atan((3.47 − 1.625) / 2 / 30) = **3.5°** (Speedway listing).
- Blair's four-stroke megaphone results, Honda 1960s six megaphone dimensions, GP-style can geometry: **not found**
  (Honda six power only: RC165 52 hp at 14,500 rpm; RC166 56.8 hp at 17,500; RC174 65 hp at 17,000, Falloon, **secondary**).

### Tool today
Megaphone length from angle; 8° Jennings; warning above 14°; reverse cone flag on cone parts.

### Proposed change
None to the rule. Add the 3.5° and Burns sizes as reference rows; say no measured reverse-cone result exists.

---

## 3. Collectors, under-engine boxes and catalysts on modern bikes

### Findings
- **Layout:** RS 660: two headers into one underbelly box with a single-bed three-way catalyst and the silencer, three
  oxygen sensors on 2025+ (repo brief, **verified** there). Suzuki V-twin: catalyst right after the Y (patent). AECC:
  two-wheeler cats are usually metal substrate, small, "built into a short exhaust pipe" (**verified**, no numbers).
- **Euro 5+ (2025):** an upstream and a downstream lambda sensor for OBD; 35,000 km durability proof (heise,
  **press**).
- **Volumes** (`volumes_bikes.csv`): Akrapovič Euro 5 cat for the RS 660 ø82 × 120 mm = 0.63 L = 0.96 × displacement
  (**derived**). Silencers: RS 660 Akrapovič resonator + can ≈ 6.6 L ≈ 10 × (derived, hexagon taken as 0.80 of its box);
  Hayabusa two cans ≈ 14.4 L ≈ 11 ×; Ténéré 700 can ≈ 4.3 L ≈ 6 × (inlet 48.2 mm, two ø25 mm outlets); a 125 cc MX can
  went from 0.62 L to 1.85 L (5 × → 15 ×) for −4 to −5 dB with no power loss (Astrup, **verified**). Industry
  acousticians: noise-legal high-performance bikes may need at least 10:1 exhaust-to-engine volume, cruisers much less
  (Bub and Jaeger 2022, **secondary**). Honda small bikes 3-pass mufflers 2.2–4.7 L for 110–150 cc (≈ 20–31 ×).
- **Airboxes:** 2004 CBR1000RR 8.35 L (8.4 ×); 2018 Gold Wing 6.6 L (3.6 ×, displacement not in the text read);
  Honda small bikes 2.3–3.7 L (17–30 ×).
- **Lambda placement** (Bosch LSU 4.9 data sheet, **verified**): operating gas < 930 °C (1,706 °F), short-term
  < 1,030 °C (1,886 °F), hexagon < 600 °C (1,112 °F), wire < 250 °C (482 °F), connector < 140 °C (284 °F), M18 × 1.5,
  40–60 N·m, mount wire-up, protect from condensate. 14point7 (WBO2, **maker's claim**): at least 10° above horizontal,
  at least 15° off vertical in tight spaces, about 1 m (40 in) from the nearest exhaust valve if possible (rarely
  possible on a bike; that is a wideband-tuning guide, not an OEM rule).

### Tool today
Catalyst parts and boxes exist (not checked for bike volume rules); no OBD sensor count per bike.

### Proposed change
Silencer-volume check: warn below 6 × displacement for a road bike, note "about 10 × for Euro-5-quiet". Sensor bung
check with the Bosch limits. Note on Euro 5+ bikes: removing or moving the post-cat sensor sets a fault (RS 660 brief).

---

## 4. Silencers for bikes

### Findings
- **dB killer** (`maker_static_noise_claims.csv`, **maker's claims**): MT-07 SC-Project 106 with / 109 without at 4,400 rpm
  (−3); RS 660 SC-Project 101 / 105 at 5,250 (−4); Panigale V2 Spark 103 / 105 at 5,375 (−2), stock 102; Panigale V4
  Spark < 100 / 102 at 5,500 (≥ −2). Insert hole size against dB: **not found**. Power loss with the insert: **not found**.
  Motorcyclist (Courts, 2016, **verified**): 2015 R1, stock can vs Yoshimura slip-on vs no muffler at all: no power
  difference (cat upstream). Pro Circuit: a smaller-diameter insert lowers sound (no numbers).
- **Repack** (`repack_intervals.csv`): Yoshimura road 7,000–10,000 mi (11,300–16,100 km); LeoVince about 15,000 mi
  singles/twins, 20,000+ mi fours (dealer quoting maker); FMF 20–30 h (slip-on) or 10–30 h; Pro Circuit 10–15 h, desert
  as little as 1 h. Signs: louder, discoloured shell, hollow knock. Over-tight packing raises sound (FMF).
- **Gold Wing 2018 muffler** (Honda R&D Tech. Review 30-2, **verified**): moving the Helmholtz resonance from about 150 to
  350 Hz by adding 3 mm holes at 5 mm pitch to the first/second chamber pipe; resonance chamber 2.57 L; link pipe
  changed from ø40.7 × 171 mm to ø26 × 100 mm; high-frequency loss good enough to remove the shell glass wool
  (−2.1 kg both sides). Derived open area of 3 mm holes on a 5 mm square pitch: π/4 × 3² / 5² = **28 %** (pitch pattern
  assumed square).
- **Materials:** titanium below 650 °C (1,202 °F) guideline and Inconel to 1,000 °C are in the existing exhaust-design
  brief (Kobe Steel; Akrapovič). Carbon sleeve resin limit: **not found** in a maker document.

### Proposed change
dB-killer row: "−2 to −4 dB static (makers, 4 systems); power effect not published". Repack table. Note that removing
the packing is possible when the chambers handle the highs (Gold Wing).

---

## 5. Noise rules for bikes (official sources; not legal advice)

Full rows in `noise_rules_bikes.csv`; car rules and track tables are in `RESEARCH_LOUDNESS_AND_DRONE_2026-11-23.md`.

- **US federal:** 40 CFR 205.166 — 80 dBA for street motorcycles (1986+) on the 15 m (49.2 ft) acceleration test;
  205.169 label (earlier brief, **verified**).
- **California VC 27202.1 (verified, Justia 2021):** bikes made from 1 Jan 2013, and aftermarket exhaust made from that
  date, must carry the EPA label; secondary infraction, $50–100 first, $100–250 later; no competition exemption in the
  section text.
- **SAE J2825 (2009, verified via press release):** 20 in (0.5 m), 45°; idle 92 dBA; set or swept rpm 100 dBA for 3–4
  cylinders, 96 dBA for fewer than 3 or more than 4. So a twin or the CBX six is judged at 96 dBA, a four at 100.
- **UN R41.04 (verified, MLIT copy):** Lurban 73 / 74 / 77 dB(A) for PMR ≤ 25 / ≤ 50 / > 50; stationary reference at
  0.5 m, 45° ± 5°, 75 % of S (S ≤ 5,000) or 50 % of S (S > 5,000); ASEP = Lwot + slope × (n − n_wot)/1000 + 3 dB with
  slope 0 (later 1) below n_wot and 5 above, inside 20–80 km/h and stated rpm bounds. R41.05 from 2025: same limits,
  ASEP to 80 % of max rpm, 10–100 km/h, all gears (heise, press).
- **Replacement silencers (R92.02):** stationary ≤ plate + 3 dB(A), power within ± 5 % (earlier brief).
- **Track and competition:** ACU off-road static 94 dB(A) four-stroke at 4,000 rpm above 500 cc (table by capacity) and
  FIM 2 m max 112 dB(A) solo (verified). UK track days: 0.5 m, 45°, rpm from an ACU table, e.g. 600 cc four-cylinder at
  7,000 rpm; twin outlets from the midpoint (verified). Limits per circuit in the loudness brief.
- Static figures depend on the test rpm: makers quote the RS 660 at 5,250 rpm (stock 99 dB), while J2825 tests a twin
  at 2,000 rpm (or 75 % of max), so a maker's number cannot be compared with a J2825 limit directly.

### Tool today
No J2825, CA 27202.1, R41 or track bike rpm rules (grep: 0 real hits). Proposed: add the bike column to the stationary
mode (loudness brief item 1) with J2825 and R41 speeds.

---

## 6. Header sizing for bikes

### Findings
- Tool rule (Stainless Headers): area = rpm ÷ 88,200 × cubic inches per cylinder. **Derived checks:** RS 660 (20.11 ci
  per cylinder, peak torque 8,400 rpm) → 1.92 in², ID 1.56 in (39.7 mm), against a 42 mm OD aftermarket primary (QD;
  ≈ 40 mm ID at 1 mm wall) and a 36 mm port gasket ID — a close match. CBX (10.65 ci, 8,000 rpm) → 0.97 in², ID 1.11 in
  (28.2 mm), against 31.75 mm OD 6:6 pipes (≈ 29 mm ID) and the 35 mm Kerker that gained power at peak — the rule sizes
  for torque, the gain came at top end.
- A. G. Bell's formulas as quoted on a forum (**unverified**, book not opened): L = 850 × (180 + EVO) ÷ rpm − 3 (in);
  D = 2.1 × √(cc ÷ (25 × (L + 3))). For the RS 660 with L = 24 in: D = 2.1 × √(329.5 ÷ 675) = 1.47 in (37.3 mm).
- CBX club: stock head pipes are double-wall with a "really small" ID (not measured) (**secondary**).
- **Lean angle** (Harley 2020 spec sheet, **verified**): cruisers and tourers 27–34°, XG750A 37–40°, LiveWire 45° (method
  SAE J1168 named only there); MotoGP about 65° (MotoAmerica, **secondary**). Sport-bike OEM lean angles: **not found**.
- **Springs:** stock lengths 38, 52, 57, 63, 67, 70, 75, 80, 83 mm (Dime City); 57, 75, 83, 90, 99 mm measured over the
  hooks (Louis) (**maker's/retailer's claim**). Slip-joint overlap, tab and hook dimensions: **not found**.
- Heat wrap on bikes, rider leg clearance, rubber mounts and engine vibration: **not found** in sources opened.

### Proposed change
Show the 88,200 result next to "bike race practice usually 1–3 mm larger" only after more measured cases; for now
print the RS 660 and CBX comparisons as examples. Lean-angle check (item 10): input lean angle per side (default 45°
sport, 30° cruiser, both labelled "assumed — measure"), tyre section, and test the scanned system against the line.

---

## 7. Fabrication notes

The fabrication brief already covers bend availability (titanium 38–102 mm in 15/30/45/90° in Europe; CP2 titanium
0.050 in / 1.27 mm wall from 1.5 in at 2.25 in CLR), welding, purge and colour. Bike-specific additions found here:
metric header sizes seen on bike systems 36 (gasket ID), 38–42 (primaries), 48.2, 51–55, 59–63 mm (link and can inlet
sizes; RS 660 brief, Ténéré approval); megaphone cones are sold as rolled or spun parts in 18 ga (Patriot) and 304
(Burns). Cone layout is geometry: for a frustum of diameters d1, d2 and length L, the slant length
s = √(L² + ((d2 − d1)/2)²) and the flat-pattern radii are R1 = s × d1/(d2 − d1), R2 = R1 + s (derived; the tool's
cone flat-pattern code was not checked). Spun megaphone dimensions from a maker, thin-wall (0.8–1.0 mm) titanium bike
practice and tight-radius (1D) small-diameter bends: **not found** this pass.

---

## 8. Sound

### Findings
- **270° twin, measured (derived from the repo recording, `rs660_orders_vs_pulse_model.csv`):** at the 5,460 rpm hold
  the recording's strongest orders are 1.5 (0 dB) and 2.5 (−2.8), then 1 (−4.9), with order 2 at −12.4 and 0.5 at
  −12.0 — the 270° pulse pattern (1.5/2.5 at −0.7, 1 at −3, 0.5 at −8.3, 2 cancelled). Above order 3 levels fall
  steeply (pulse width and silencer), so only the nulls carry over. At idle the pattern fails: order 6 (144 Hz, a
  predicted null) is loudest; something else (box mode, intake or mechanical) dominates there. Phone-class mic;
  orders below 60 Hz unreliable.
- **Why a 270° twin sounds like a 90° V-twin:** identical firing gaps (270-450), so identical order pattern (table §1).
  A 180° twin cancels order 1 and keeps 2; a 360° twin has no half-orders.
- **Inline six smoothness:** a six on one collector cancels everything but orders 3 and 6; Honda says a six fluctuates at
  third order and feels steady above about 600 rpm, and gave the 2018 Gold Wing a 0.5-order pulse by reducing the
  inner pipe area of cylinders 2 and 3 by 20 %: at 2,000 rpm a pulse every 0.06 s (16 Hz) instead of 0.01 s (100 Hz),
  kept under 30 Hz up to about 3,600 rpm; subjective "pulse feel" +2.5 points, "deepness" +1.2 (**verified**).
- **Crossplane four:** pattern in §1: no orders 1–3, a strong 4, half-orders at −3.7 — the "V4-like" uneven sound.
- **Intake share on bikes (measured):** 125 cc MX bike sound power: silencer 123 dB, cylinder 115, intake filter 111,
  residual 110, pipe shell 106; intake dominant below 500 Hz, exhaust 500 Hz–3 kHz, cylinder 1–2 kHz (Astrup,
  **verified**). 400 cc single at 5,000 rpm run-up: intake the main contributor up to about 125 Hz, the exhaust orifice
  second below 250 Hz, engine radiation above 125 Hz; intake and exhaust together carry orders 0.5–2 (Lu and Jen,
  Inter-noise 2014, **verified**, no dB shares in the text). Kawasaki tuned the airbox of an inline-four sport bike for
  the rider's sound and found the exhaust layout changes intake pulsation during overlap (SAE 2013-32-9164 abstract,
  **verified**). Honda's 1-D model predicted intake and exhaust noise within about 0.5 dB and power within 0.3 kW on
  small bikes, 0–500 Hz band (Horikawa et al. 2010, **verified**).
- A measured exhaust-versus-intake percentage for a big modern bike: **not found**.

### Proposed change
Bike sound: label low orders "pipe plus airbox"; add an optional airbox source in the sound model (not specified here).
Use the 270° pattern check as a regression test on synthesized RS 660 sound at the hold.

---

## 9. What the tool needs for bikes (ranked)

1. Firing-pattern order check and RS 660 hold regression (S).
2. Six-cylinder grouping warning; CBX order to be confirmed by the owner (S).
3. CBX 6:6 / 6:2 validation case from Ware 2000 (S).
4. Bike noise rules in the stationary mode: J2825 speeds and limits, CA 27202.1 label note, R41 / ASEP, ACU / UK track
   rpm (S).
5. Silencer-volume check (≥ 6 ×, about 10 × for Euro-5-quiet) (S).
6. Sensor bung check (Bosch limits; post-cat sensor on Euro 5+) (S).
7. Header link-pipe element (M).
8. Exhaust valve element (M).
9. Lean-angle clearance check against the scan (M; needs owner lean angle).
10. Per-cylinder restriction option for a deliberate beat on sixes (M).
11. Presets: dB-killer and repack tables; Akrapovič can sizes; Burns megaphones (S).
12. Airbox source for bike sound (L).

---

## Sources (opened this pass)

1. T. Ware, "The Dyno Doesn't Lie, Part II", CBX magazine, summer 2000. https://cbxpress.com/protect/xcerpts/dynolie.pdf
2. T. Astrup, "Reduction of noise from a 125 cc moto-cross motorcycle", IOA, 1980/1982. https://www.ioa.org.uk/system/files/publications/T%20ASTRUP%20REDUCTION%20OF%20NOISE%20FROM%20A%20125%20CC%20MOTO-CROSS%20MOTORCYCLE.pdf
3. H. Horikawa et al., "Prediction Technology of Output Power and Intake-Exhaust Noise Using 1D-Simulation for Small-Displacement Motorcycles", Honda R&D Technical Review, 2010. https://global.honda/en/technical-review/PDF/022-2/22-2_158e.pdf
4. H. Yokota et al., "Development of Horizontally-opposed Six-cylinder Engine for 2018 Gold Wing", Honda R&D Technical Review 30-2, 2018. https://global.honda/jp/technical-review/PDF/030-2/30-2_15.pdf
5. G. P. Blair, W. L. Cahoon, C. T. Yohpe, SAE 942514, 1994 (abstract). https://saemobilus.sae.org/downloads/papers/942514/Full%20Text%20PDF
6. B. Graf, A. Mair, F. Brandl (AVL), SAE 2006-32-0084 (abstract, no numbers). https://saemobilus.sae.org/papers/sound-design-motorcycles-influence-different-parameters-sound-2006-32-0084
7. K. Matsubara et al. (Kawasaki), SAE 2013-32-9164 (abstract). https://saemobilus.sae.org/papers/development-intake-sound-control-technique-sports-type-motorcycles-2013-32-9164
8. M.-H. Lu, M. U. Jen, "Target setting and source contribution for sound quality of a motorcycle", Inter-noise 2014. https://www.acoustics.asn.au/conference_proceedings/INTERNOISE2014/papers/p70.pdf
9. A. Bub, D. Jaeger, "The Sound of a Motorcycle…Three Points of View", Canadian Audiologist, 2022. https://canadianaudiologist.ca/the-sound-of-a-motorcyclethree-points-of-view/?output=pdf
10. Suzuki, US 9,322,317 B2, "Exhaust device of motorcycle", 2016. https://patents.google.com/patent/US9322317
11. Yamaha, US 4,359,865, 1982. https://patents.google.com/patent/US4359865
12. Yamaha, EP 1 508 678 A2, 2005. https://data.epo.org/publication-server/rest/v1.2/patents/EP1508678NWA2/document.pdf
13. Wikipedia, "Four-stroke power valve system". https://en.wikipedia.org/wiki/Four-stroke_power_valve_system
14. Honda, "CBR1000RR engine technology", 2004 press release. https://hondanews.com/en-US/powersports/releases/release-7b33749331c74557224517004c34c456-cbr1000rr-engine-technology
15. Honda R&D Tech. Review 20-1 (2008, CBR1000RRW; no exhaust data). https://global.honda/en/technical-review/PDF/020-1/20-1_74e.pdf
16. Ch. Christophe, "Exhaust Tuning", Cycle World, Oct 1979. https://issues.cycleworld.com/article/1979/10/1/exhaust-tuning
17. K. Cameron, "Exhausting Design", Cycle World, Aug 2018. https://issues.cycleworld.com/article/2018/8/1/exhausting-design
18. Burns Stainless, reverse-cone megaphones (product and history pages). https://burnsstainless.com/products/megaphone-mufflers ; https://burnsstainless.com/blogs/articles-1/reverse-cone-megaphone-muffler-history
19. Speedway Motors, Patriot H7329 megaphone. https://www.speedwaymotors.com/Patriot-Exhaust-H7329-Megaphone-Pipe-1-5-8-X-3-1-2-X-30-Inch,39896.html
20. California VC 27202.1 (Justia, 2021). https://law.justia.com/codes/california/2021/code-veh/division-12/chapter-5/article-2-5/section-27202-1/
21. Roadracing World, "SAE Produces New Motorcycle Exhaust Sound Level Test Standard", 2009. https://roadracingworld.com/news/sae-produces-new-motorcycle-exhaust-sound-level-test-standard
22. UN Regulation No. 41, 04 series (MLIT copy). https://www.mlit.go.jp/jidosha/un/UN_R041.pdf
23. heise, "New exhaust & noise regulations for motorcycles from 2025". https://heise.de/-9963655
24. ACU, Sound level control, 2019. https://www.acu.org.uk/Uploaded/1/Documents/Off Road Technical/Sound-level-control.pdf
25. trackdays.co.uk, static noise testing for bikes. https://help.trackdays.co.uk/hc/en-gb/articles/360023625511-How-does-static-noise-testing-for-bikes-work
26. Bosch Motorsport, LSU 4.9 data sheet. https://www.bosch-motorsport.com/content/downloads/Raceparts/Resources/pdf/Data Sheet_69034379_Lambda_Sensor_LSU_4.9.pdf
27. 14point7, oxygen sensor positioning. https://www.wbo2.com/lsu/position.htm
28. AECC, two- and three-wheelers. https://www.aecc.eu/?p=6902
29. Akrapovič type-approval sheets: Ténéré 700 https://alphatechnik.de/media/fb/0e/60/1679063410/AK-S-Y7SO5-HGJT_EC_258317.pdf and https://off-the-road.de/media/pdf/f1/51/d0/homolgation_ec_akrapovic_yamaha_tenere_700_2025.pdf ; Hayabusa https://motorrad.suzuki.de/cms/api/delivery/file/portal_1/page_203/widget_3497/de/Akrapovic-99190-10L00-000.original.pdf
30. Akrapovič, technology page. https://www.akrapovic.com/en/technology
31. SC-Project product pages (MT-07, RS 660 ×2) and Spark pages (Panigale V2, V4); Graves R1 (Fortnine) — URLs in `maker_static_noise_claims.csv`.
32. Z. Courts, "Long-Term Yamaha R1: Exhaust Dyno Test", Motorcyclist, 2016. https://motorcyclistonline.com/long-term-yamaha-r1-exhaust-dyno-test
33. Yoshimura, FMF (two documents), Pro Circuit FAQ, LeoVince via dealer blog — URLs in `repack_intervals.csv`.
34. Harley-Davidson 2020 US specifications. https://www.h-dmediakit.com/assets/documents/motorcycles/specs/2020%20US%20Specs.pdf
35. MotoAmerica, "Lean angle: winning is a matter of degrees". https://www.motoamerica.com/lean-angle-winning-is-a-matter-of-degrees/comment-page-3
36. Dime City Cycles and Louis, exhaust springs. https://www.dimecitycycles.com/spring-exhaust-stainless-sizes-38mm-to-83mm.html ; https://louis.ie/en/universal-exhaust-springs-in-lengths-10055950
37. Forums (secondary): accessnorton "Balance pipe and Dyno Hill"; cbxclub threads p=108229, 104052, 10775; physicsforums header-design thread (Bell formulas); Ian Falloon on the Honda RC174; kiwibiker reverse-cone thread (no numbers); Norton Owners Club node 4461 (no numbers).
38. Opened, no usable data: Jalopnik Harley 2-into-1; B&K Akrapovič case study (only "94 dB off-road / 105 dB superbikes" targets); COMSOL Mahindra story; CARB 2024 appendix E1; Brock's baffle article; MoreBikes Pipe Werx; Cycle World "Ask Kevin" pages (body not rendered).

## What could not be found or verified

- Any measured 2-1 vs 2-2, link-pipe, or balance-pipe dyno result on a twin from a primary source; link-pipe position
  and diameter rules.
- Measured 4-1 vs 4-2-1 on a bike; triples 3-1 vs 3-2-1; EXUP opening schedule in rpm.
- Blair's four-stroke megaphone results; Honda 1960s six megaphone dimensions; GP-can geometry; any measured
  reverse-cone result.
- CBX firing order and stock 6-into-2 cylinder grouping in a primary source (service manual not found); stock CBX head
  pipe ID/lengths; published dimensions of Kerker, Bassani, D&D or Schüle CBX systems.
- OEM catalyst volumes and cell densities (EPA/CARB do not publish them); under-engine box internal layouts with
  dimensions.
- dB-killer hole size against dB, and power loss with the insert; carbon sleeve resin temperature limit; packing
  temperature limits from a maker.
- Sport-bike OEM lean angles; slip-joint overlap, tab and hook dimensions; heat-wrap or rider-leg temperature data;
  rubber-mount practice.
- Measured exhaust-vs-intake share on a large modern bike; the US track-day bike rpm rules; Laguna Seca's own policy.
- Not retrieved: Cycle World "Ask Kevin" bodies (page rendered without text); ResearchGate airbox paper (site error);
  two SC-Project/WRS URLs first tried without a search (allowlist).

Left for the next pass: Blair's *Design and Simulation of Four-Stroke Engines* megaphone chapter; Honda/Kawasaki
service manuals for exhaust dimensions; Akrapovič type-approval sheets for more bikes (each gives can sizes);
sport-bike lean-angle data from road tests.
