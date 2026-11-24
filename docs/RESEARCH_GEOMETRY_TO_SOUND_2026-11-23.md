# Which geometry change makes which change in sound: measured before/after cases (research, 2026-11-23)

Scope: cases where one stated change was made on one real engine and the sound was measured before and after,
to check the model's direction and size of effect and to write honest plain-language advice. Reading and writing
only: no solver, sound or test runs. Data: `validation/geometry-to-sound/` (`cases.json`, `leads.csv`, README).

Quality marks: **A** measured, method stated; **B** measured, method partly stated; **B-** measured but secondary
or thin on method; **C** lead only (no usable number). Evidence tags: **verified** (read in a source opened this
session), **derived** (arithmetic shown), **unverified** (background knowledge, not in a source opened).
Δ = after minus before, in dB as published (weighting as stated; "dB" alone means the source did not say).

## Cases that already existed in the repo before this note (cited, not repeated)

| Change | Case | Where in repo | Quality |
|---|---|---|---|
| Crossover Y / X / H | Kang & Yang 2019, V6 sports sedan | validation/target-sounds/measured/exhaust_only_character_changes.json (`kang_yang2019_v6_yxh`) | A- (this note adds geometry, test rpm, mic standards) |
| Y-pipe leg difference | Selamet et al. 2004, GM 4.3 L V6, 540 mm (21.25 in) removed | validation/gaspath/junction_y_pipe_equalizer_selamet2004.json | A |
| Header grouping on a V8 | owner's LS3: cross-bank paired vs long tubes + X | validation/v8-video-2026/signatures.json | B |
| Per-cylinder pipe area | Honda Gold Wing flat-6, 2018 | exhaust_only_character_changes.json (`honda2018_goldwing`) | B |
| 4-1 vs 4-2-1 | Honda R&D TR 17-2, 2005: 4-1 about 8 dB louder above 4 kHz | same file | B |
| Muffler path matching (V6) | US 11,391,195 | same file | C (patent) |
| Muffler shell | Biswas SAE 2020-28-0478: 0.6 dB(A) best to worst | same file | B |
| Cat-back and overrun map, Focus ST | AJJV for UK DfT 2023: +8 dB, map +20 | validation/loudness/measured_levels.csv | B |
| Motorcycle slip-on, dB-killer | AJJV 2023 (+5 dB); makers (−2 to −4 dB insert) | measured_levels.csv; validation/motorcycle/maker_static_noise_claims.csv | B / maker's claim |
| Muffler and tailpipe on an engine | NACA TN-1688 flat six | validation/open-cases/naca-tn1688-flat-six-muffler.json | A |
| Pipe length / tuned chamber, radiated Pa | Jones & Brown TS125 | validation/open-cases/jones-brown-ts125-2stroke.json | A |
| Valve open / closed | Honda NSX, ARAI 600 cc, Tata bus, UBA Arteon R | docs/RESEARCH_VALVED_EXHAUST_2026-11-23.md | B |
| Lab mufflers, Helmholtz, packing, perforates | Selamet, Kirby, Lee (no engine) | validation/muffler-cases/ C01-C16 | A (lab) |
| DPF transmission loss | Torregrosa 2017 (lab) | docs/RESEARCH_GASPATH_PARTS_2026-11-23.md § F2 | A (lab) |
| Crinkle vs mandrel bends; straight pipe after the cat | The Drive / The Fabrication shop | docs/RESEARCH_EXHAUST_DESIGN_2026-11-23.md (~line 792) | B |

---

## Summary for the fabricator (one page)

**The honest picture.** Measured one-change-at-a-time cases are scarce in anything that can be read for free.
What exists falls in two groups: a few engineering papers with a stated method (one V6 crossover test, one Y-pipe
test, Honda's motorcycle work), and magazine or maker tests that state a meter, a position and an rpm. This pass
found nine new usable cases (B or B-) and no new A case. **For an X-pipe against an H-pipe against no crossover on
a V8, no measured number was found anywhere.** The tool should say so instead of quoting lore.

**What the numbers say, in shop terms.**

| Change | Typical measured effect (spread) | Cases |
|---|---|---|
| No muffler vs a muffler (V8) | +4 to +11 dB idle, +5 to +13 dB at 2,000 rpm cruise | 5.0 Mustang (B-) |
| Straight drag pipes vs stock (V-twin) | +18 dB at 20 in (0.5 m) | Road King (B) |
| Middle resonator out (3 in, turbo 5-cyl) | +4 to +6 dB idle, +7 to +14 dB at ¾ revs, +5 to +7 dB drive-by | Focus RS (B) |
| Straight-through resonator added (3 in) | −10 to −12 dB(A) at 3 ft, 3,000 rpm | 944 Turbo (B-) |
| Catalyst out (acoustic effect only) | +3 to +10 dB stationary; +2 to +6 dB warm idle, +6 to +12 dB cold idle | Focus RS (B), C5 (B-) |
| Long tubes in place of manifolds, cats kept | about 0 dB at idle | C5 (B-) |
| Muffler brand within one type | 7-8 dB spread at idle and cruise, as wide as between types | 5.0 Mustang (B-) |
| Absorptive can 17 → 22 in (432 → 559 mm) | −1.3 dB(A) at 50 ft (15 m), +1 % power | Civic (B) |
| Turndown on the tip | −2 to −3 dB(A) at a 50 ft roadside meter | Civic (B) |
| H-pipe vs Y-merge (V6) | +3.3 dB(A) idle outside, +1.0 at 3,750 rpm; spectrum peak 630 Hz vs 2 kHz | Kang & Yang (A-) |
| Straight pipe 0.4 → 1.3 m (16 → 51 in) on a single | +5.3 dB peak at 5 m; a tuned chamber −11 dB | TS125 (A, existing) |
| 24 h on packed dirt-bike silencers | −2 to +1.3 dB | Dirt Rider (B) |

**Changes to the tool, ranked.**

| # | Change | Type | Why | Benefit | Effort |
|---|---|---|---|---|---|
| 1 | **Put the measured ranges above on the Parts list entries** (`loud` −2..2 today) as "measured: +x to +y dB, n cases, quality", and "no measured case" where none exists (X vs H vs none on a V8, pipe diameter, tips, cam, GPF on a car). | new data | The entries now give a direction with no size; most have no source (`src:[]`). | Honest advice in one line | S |
| 2 | **Stop calling straight-through packed mufflers "Loud".** On one 370 rwhp V8, three straight-through packed brands were among the quietest at idle and cruise (80-83 / 90-94 dB) and two chambered among the loudest (87 / 94-98). Say "type alone does not set loudness: brands of one type spread 7-8 dB". | rule change | 5.0 Mustang test (B-); type labels in this note are background knowledge, see § 2. | Removes a lore claim | S |
| 3 | **Validation runs, in order:** G01/G02 (Focus RS resonator and cat, four test points each), G03 (H vs Y, V6, geometry now known), G10 (TS125 pipe length, absolute Pa), G06 (can length), G05 (Porsche straight-through). Pass mark: right direction always; size within ±3 dB for a Δ, ±5 dB absolute. | new check | Only these have the inputs to run. | First direction-and-size test of the whole chain | M |
| 4 | **Turndown entry: change "Louder beside the car" to "about 2-3 dB quieter at a roadside meter in one test"**; keep "moves drone" as a model claim. | rule change | GRM Civic (B). | Fixes a sign | S |
| 5 | **Catalyst element must stay in the model with its measured size**: a sports cat in a 3 in line was worth 3-10 dB stationary. A design that keeps the cat must not sound like a test pipe. | new check | Focus RS (B); C5 (B-). | Street builds sound right | S |
| 6 | **Error bars on muffler-type predictions: ±4 dB** unless the internals are entered. | rule change | 7-8 dB spread within one type (B-). | Honest | S |
| 7 | **Owner measurement (needed, not available anywhere): swap none / H / X on one V8**, same everything, stationary 20 in (0.5 m) 45° at idle, 2,000 and 3,750 rpm, phone in measurement mode, plus an order spectrum. Protocol in docs/RESEARCH_LOUDNESS_AND_DRONE § 6. | needs an owner measurement | No published case. | Would be the only one | owner |
| 8 | **Owner measurement: J-pipe before/after in the cabin** at the drone speed (dB(C) or unweighted, and the drone line in Hz). | needs an owner measurement | No measured cabin case with dimensions found. | Proves the drone fix | owner |

---

## 1. Crossovers on V8 true duals: none / H / X

**Cases.**

| Case | Engine | Change | Measured | Quality |
|---|---|---|---|---|
| Kang & Yang 2019 + 2022 | V6 3,696 cc, 95.5 × 86.0 mm, 330 hp (Nissan VQ37VHR by its spec: unverified) | Y vs X vs H | outside idle Y 52.0 / H 55.3 dB(A); inside idle Y 41.0 / H 39.2; outside 3,750 rpm Y 76.4 / H 77.4; inside 66.2 / 66.9; dominant ⅓-octave outside at 3,750: Y and X 2 kHz, H 630 Hz; inside 160 Hz all | A- (X levels only in a figure) |
| Owner LS3 (existing) | LS3 | paired header vs long tubes + X | firing dominance 11-19 dB vs −3..+3 dB | B |
| Mishimoto S550, Steeda S650 | Coyote V8 | stock / H / X | no power difference (< 3 hp Steeda); sound only in a chart image or a video | C |

New in this note (verified): Kang & Yang 2022 (same authors, same engine spec) gives the junction geometry: Y on a
63.5 mm (2.5 in) OD pipe 600 mm (23.6 in) from the origin; X and H on 50.8 mm (2.0 in) OD pipes 800 mm (31.5 in)
from the origin; the H bridge centre about 117 mm (4.6 in) from point 4. At idle (650 rpm) the X had the lowest
back pressure at all three taps (0.144-0.256 kPa against 0.245-0.362 for Y and H). The 2019 "maximum output" sound
test is at 75 % of 5,000 rpm, i.e. **3,750 rpm stationary** (derived), with the exterior microphone to ISO 5130 and the
interior at the driver's ear (ISO 5128). Same car is assumed, not stated.

**Typical effect.** Joining the banks moves overall level by about 1-3 dB(A); the bigger change is spectral (H:
energy around 630 Hz; X and Y: around 2 kHz, on one V6). **No measured V8 case of none vs H vs X, of H position or
diameter, or of X type was found.** Owners' word "raspier/higher" for the X matches the V6 direction (more energy
at 2 kHz) but that is one car.

**Physics (1-2 sentences).** A cross-plane V8 bank fires unevenly, so each bank pipe carries half-order lines; a
crossover lets each pulse see the other pipe, which cancels part of the half orders at the tips and leaves the
firing order and its multiples; an H passes pressure only, an X mixes flow too, so the X cancels more.

**Confidence:** low for size, medium for direction. **Plain-language line:** "Joining the banks changes the
character more than the loudness: on the one car measured, the H was 1-3 dB louder than a Y and darker (peak near
630 Hz against 2 kHz). No one has published a measured X-against-H test on a V8."

**What the tool does today (checked):** Parts list: true duals "deepest, lumpy", H "deeper, traditional", X
"smoother, higher-pitched, raspier", all `loud:0`, sources Holley/Pypes (claims). SOUND_VIDEO_CHECK: the model
removes every half order at the tips with an X. Consistent in direction; no size given. Proposed: add the V6 line
above and "no V8 measurement".

## 2. Muffler type with everything else fixed

**Cases.**

| Case | Engine | Change | Measured | Quality |
|---|---|---|---|---|
| G04 5.0 Mustang & Super Fords, Dec 2002 (secondary transcription) | 306 cu in (5.0 L) EFI V8, about 370 rwhp, dyno, 4 pulls averaged | 15 mufflers and none | none: 91 idle / 103 cruise (2,000 rpm light load) / off scale WOT; mufflers 80-87 / 90-98 / 110 to off scale | B- (mic position and weighting not given) |
| G05 AutoSpeed "Porsche Power!" | air-cooled twin-turbo flat-6 | factory perforated + bypass mufflers rebuilt as 2.5 in (63.5 mm) straight-through, steel-wool packing | outside dB(A): idle 63 → 70, 3,000 no load 76 → 78, 5,000 93 → 95, 6,500 96 → 96, drive-by 100 km/h 88 → 92; inside: +0 to +2 | B |
| G06 GRM Dec 2010 | Civic Si | SuperTrapp (2.25 in inlet) vs Burns single-stage 4.5 in OD (114 mm) | Burns 17 in −9 dB(A) vs uncorked SuperTrapp at 50 ft, same peak power; Burns 22 in a further −1.3 dB and +1 % power; Burns two-stage 17 in = 22 in single, −1 % power | B |
| G07 Hot Bike | 2007 Road King, V-twin | stock vs 3 in (76 mm) straight true duals | 98 → 116 dB at 0.5 m, 45°, half max rpm | B |
| G08 Ao et al. 2025 | KTM 690 single test engine | straight pipe vs 550 × 188 mm (21.7 × 7.4 in) split-stream + three-chamber | straight pipe peak about 110 dB at 381 Hz, 5,000 rpm, 1 m 45°; insertion loss 39.7 dB peak, 19.1 dB mean 300-1,000 Hz | B (weighting not stated) |
| X03 Dirt Rider | 11 stock dirt bikes | 24 h of riding on stock packing | J1287 20 in: −2.0 to +1.3 dB | B |
| Car Craft (repost) | 355 SBC | Thrush glasspack vs turbo-style | glasspack 92 / 128 vs turbos 89-90 / 123-125 (idle / WOT) | C (method missing) |

**Muffler types in G04 (unverified: from background knowledge of these products, not from the source):**
straight-through packed: Borla XS 80/90/110, Magnaflow 82/91/114, Dynomax Ultra Flo 83/94/113, Borla XR1 83/96/118;
chambered: Flowmaster 50 82/93/115, Hooker Aerochamber 87/94/114, MAC Flowpath 87/98/119; turbo-style: Hooker
Maxflow 80/90/120. Power: no muffler made the **least** power (365.2 rwhp) against 366.3-373.7 with mufflers.

**Typical effect.** A muffler is worth about 4-13 dB at idle and cruise on a V8 and 18 dB on a V-twin with straight
pipes; on a turbo car a straight-through rebuild added 7 dB at idle and 0-2 dB when revving (the turbo already
mutes). **Type alone does not predict level**: brands of one type spread 7-8 dB, as wide as between types. Can
length: 17 → 22 in (432 → 559 mm) bought 1.3 dB. Packing wear over 24 h: within ±2 dB. **Not found:** packing type
or density on an engine, case diameter, louvred vs perforated core on an engine (lab data in muffler-cases C08).

**Physics.** Insertion loss comes from area changes and path length (reactive) and from absorption (packing);
which wins in a given product depends on internals that makers do not publish, so the label "chambered" or
"straight-through" is a poor predictor. **Confidence:** medium for "muffler vs none", low for type-against-type.

**Plain-language lines.** "Taking the muffler off adds about 5-13 dB at cruise." "Two mufflers of the same kind
can differ by 7-8 dB; the kind of muffler is a weak guide to how loud it is." "A longer straight-through can is
a little quieter: about 1 dB for 5 in (127 mm) more."

**Tool today (checked):** straight-through packed `loud:1` "Loud, smooth, deep"; chambered `loud:0`; turbo `loud:-1`
"often the most restrictive"; muffler delete `loud:2`. G04 contradicts the first and does not support the last
(the turbo-style Maxflow made 373.5 rwhp, near the top). Proposed: rule change # 2 and # 6.

## 3. Resonators: straight-through, Helmholtz, quarter-wave (J-pipe)

**Cases.**

| Case | Engine | Change | Measured | Quality |
|---|---|---|---|---|
| G01 Fast Ford Sept 2010 | Focus RS Mk2 2.5 L turbo 5-cyl, 367.5 bhp, all pipes 76 mm (3 in), Testo 815 | middle silencer in vs out | Δ idle 0.5 m 45° +4.4 / +5.6; ¾ revs (5,250 rpm) +13.8 / +7.3; drive-by 3,000 rpm 5 m +6.8 / +5.7; drive-by 6,000 rpm full throttle 5 m +5.6 / +4.5 (with sports cat / with de-cat) | B |
| X02 Rennlist 944 Turbo | 944 Turbo, 3 in, Borla, no cat | SFR resonator added | 108 (or 106) → 96 dB(A), 3 ft (0.9 m), 3,000 rpm | B- |
| BTB Exhausts note | not named | two adjustable quarter-wave tubes before the silencers, tuned to the 200 Hz band | vehicle brought below 101 dB(A) at 6,000 rpm; ⅓-octave 200 Hz band "significantly" lower; before values only in charts | C+ (lead) |

**Typical effect.** A straight-through resonator in a 3 in line is worth 4-6 dB at idle and up to 7-14 dB in
stationary high-rpm tests, 5-7 dB in drive-by. **No measured cabin drone reduction for a J-pipe or Helmholtz on a
car, with dimensions, was found in an open source.** The lab Helmholtz (muffler-cases C03: about 15-20 dB at
0.85-0.9 of tuning, 12 dB at 0.78) remains the best number for bandwidth.

**Physics.** A straight-through resonator adds a packed volume and length, so it absorbs over a broad upper band
(hence the large change at high rpm); a J-pipe or Helmholtz reflects one narrow band back up the pipe. A J-pipe of
length L notches f = c / 4L and its odd multiples: for an 80 Hz drone at c = 500 m/s, L = 1.56 m (61.5 in);
at c = 343 m/s, L = 1.07 m (42.2 in) (derived, already in RESEARCH_TARGET_SOUNDS).

**Confidence:** medium for straight-through resonators (two cases agree on 10-14 dB at high rpm), none for J-pipe
size. **Plain-language lines:** "Removing the middle resonator makes it about 5 dB louder at idle and up to about
14 dB louder at high revs." "A J-pipe takes out one narrow drone band; no one has published a measured cabin
number for one."

## 4. Pipe diameter, tailpipe length and exit position

**Cases.**

| Case | Change | Measured | Quality |
|---|---|---|---|
| G10 Jones & Brown TS125 (existing) | straight 40 mm (1.575 in) pipe 0.4 → 1.3 m (15.7 → 51.2 in); tuned chamber | peak at 5 m 12 → 22 Pa (+5.3 dB, derived 20 log₁₀ 22/12); chamber 6 Pa (−11.3 dB vs long) | A |
| X01 NACA TN-1688 (existing) | 10.5 ft (3.2 m) tailpipe added after the muffler | a further −5 dB at 1,650 and 2,790 rpm, 50 ft | A |
| G06 GRM Civic | turndown on a SuperTrapp | −2 to −3 dB(A) at 50 ft from the course edge | B |

**Pipe diameter (2.25 → 2.5 → 3 in / 57 → 63.5 → 76 mm): no measured case found.** Three forum threads were read;
all are impressions. Side exit vs rear, dump before the axle: none found.

**Physics.** Length sets the pipe's resonances and, on a single, how much of the blow-down pulse arrives at the
outlet in step; a longer tailpipe behind a muffler adds attenuation by moving resonances and adding wall loss. A
turndown points the outlet away from a side meter and toward the ground (two-ray reflection), so the measured
change depends on where the microphone is.

**Confidence:** low. **Plain-language lines:** "Tail pipe length moves where the drone lands; one old aircraft test
found 10 ft of tailpipe after the muffler took off another 5 dB." "Bigger pipe is often said to be louder; no
measured test was found."

## 5. Header type and pulse grouping

**Cases.** G09 Corvette C5 (B-): stock manifolds + pup cats → 1-3/4 in (44.5 mm) long tubes + 400-cell cats with
the same axle-back: warm idle 74-77 → 74-76 dB, cold idle 80-82 → 80-84, at exhaust height 5-6 ft (1.5-1.8 m),
Sper Scientific 850014 meter, weighting not stated. Existing: owner LS3 (pairing), Honda 4-1 vs 4-2-1 (+8 dB above
4 kHz), Honda Gold Wing (pipe area), Selamet Y. Leads only: Rennlist 991 equal-length headers (more energy 60-200 Hz,
from videos), Qiu et al. 2019 (isometric 4-cyl manifolds suppress half orders; levels paywalled).

**Not found with numbers:** cast vs shorty vs long tube under load; Tri-Y vs 4-1 on a V8; equal vs unequal boxer
(the "rumble"); 180° headers on a cross-plane V8 (only the owner's LS7); flat vs cross-plane on similar engines;
V-twin 2-1 vs 2-2 (Hot Bike's Rinehart test gives power only: 68 → 75 hp, heads also changed).

**Physics.** Grouping decides which pulses arrive in step at each merge; uneven arrival leaves half orders (boxer
rumble, cross-plane burble), even arrival leaves the firing order and its multiples. Long tubes change pulse
timing and scavenging more than idle level.

**Confidence:** order-pattern direction high (theory plus Selamet, Honda, owner); size of the boxer change none.
**Plain-language line:** "Headers change the character (which notes lead) more than idle loudness: on one Corvette
with cats kept, idle stayed within 1-2 dB."

## 6. Catalysts and particulate filters (acoustic effect only)

**Cases.** G02 Focus RS: sports cat → de-cat pipe Δ idle +4.1 / +5.3, ¾ revs +10.1 / +3.6, drive-by 3,000 +2.7 /
+1.6, 6,000 +5.0 / +3.9 dB (resonated / non-resonated). G09 C5 with long tubes: cat delete Δ warm idle +2 to +6,
cold idle +6 to +12 dB. Lab: Torregrosa DPF TL (existing). **GPF on a car before/after: none found.**

**Physics.** A monolith is a bank of narrow tubes with a sudden area change at each end; it damps by visco-thermal
loss and by reflection, more at higher frequency; on a cold engine the gas is denser and the pulses steeper, so the
gap is larger cold. **Confidence:** medium (two cars agree on direction and order of size).
**Plain-language line (for a design that keeps the cat):** "The catalyst you keep is worth roughly 3-10 dB of
quieting; the model counts it." The tool never advises removal (EPA tampering policy, see RESEARCH_GASPATH_PARTS).

**Tool today (checked):** factory converter `loud:-1`, high-flow `loud:1`, delete `loud:2`, GPF `loud:-1` with a
Car Throttle source. Consistent in direction.

## 7. Tips

Only the turndown (−2 to −3 dB(A) at 50 ft, G06). Resonated tips, tip diameter, double-wall, slash angle: **no
measured case**. Lead: Rennlist 997 Turbo "−15 dB" with OEM tips, method absent (C). Tool today: tips "mostly
looks", `loud:0`; keep, and add "no measured case except a turndown".

## 8. Cam and engine changes with the exhaust fixed

**No measured case found** for cam overlap / lope at idle, cylinder deactivation, or displacement with the exhaust
fixed. Leads with qualitative statements only: Audi 4.0 TFSI (four-cylinder mode gives 2nd-order drumming, cured by
active mounts and ANC), Eberspächer SAE 2005-01-2351 (passive V8/V4 system with "no perceptible" change). The
repo's lope work is in docs/RESEARCH_TWIN_IDLE_THROB_2026-11-23.md and RESEARCH_TARGET_SOUNDS (Honda: a beat is
heard as pulse up to 30 Hz).

---

## 9. Checks for the model

`validation/geometry-to-sound/cases.json` holds ten cases with inputs, both units, and the measured value to
compare, each with its source. Summary:

| ID | Inputs the tool needs | Measured to compare | Quality |
|---|---|---|---|
| G01 | turbo 2.5 L 5-cyl (firing order 1-2-4-5-3: unverified), 76 mm (3 in) cat-back, middle silencer in/out; idle 0.5 m 45°, 5,250 rpm stationary, drive-bys at 5 m | Δ +4.4, +13.8, +6.8, +5.6 dB (sports cat) | B |
| G02 | same, sports cat vs straight pipe | Δ +4.1, +10.1, +2.7, +5.0 dB | B |
| G03 | 3.7 L V6 95.5 × 86.0 mm; Y on 63.5 mm at 600 mm vs H on 50.8 mm at 800 mm; idle 660 rpm, 3,750 rpm stationary | H − Y: +3.3 dB(A) idle out, +1.0 at 3,750; peak band 630 Hz vs 2 kHz | A- |
| G04 | 5.0 L V8 (1-3-7-2-6-5-4-8: unverified), idle, 2,000 rpm light load | none vs mufflers: +4 to +11 idle, +5 to +13 cruise | B- |
| G05 | flat-6 twin-turbo, 2.5 in (63.5 mm) straight-through vs bypass muffler | Δ out +7 idle, +2 at 3,000/5,000, 0 at 6,500 | B |
| G06 | 4-cyl, 2.25 in (57 mm) inlet, 4.5 in (114 mm) can, 17 vs 22 in (432 vs 559 mm) | Δ −1.3 dB(A) at 50 ft | B |
| G07 | 45° V-twin, stock vs 3 in (76 mm) straight duals, 0.5 m 45°, half max rpm | Δ +18 dB | B |
| G08 | 0.69 L single, 5,000 rpm, 550 × 188 mm can vs straight pipe, 1 m 45° | IL 39.7 dB at 381 Hz; 19.1 dB mean 300-1,000 Hz | B |
| G09 | LS1 V8, 1-3/4 in (44.5 mm) long tubes, 400 cpsi cats vs none, idle, 1.5-1.8 m | Δ cat delete +2 to +6 warm, +6 to +12 cold | B- |
| G10 | TS125 two-stroke, 40 mm pipe 0.4 vs 1.3 m (15.7 vs 51.2 in), 4,000 rpm, 5 m | +5.3 dB (12 → 22 Pa) | A |

How to use: run before and after with everything else identical; compare the **difference** first (the absolute
level needs the calibration in RESEARCH_LOUDNESS_AND_DRONE). Pass: right sign on every case, |error| ≤ 3 dB on Δ for
A and B cases; B- cases only for sign.

## 10. Could not verify / not found

- Measured none vs H vs X on a V8; H-pipe position or diameter; X-pipe type (merge vs cross); perceived-pitch
  orders for X vs H. Kang & Yang's X levels (in their Fig. 12 only); Kang & Yang 2021 (IJAT) not retrieved.
- Packing type, density and length on an engine; case diameter; louvred vs perforated on an engine; glasspack
  with a stated method (only a repost).
- Any measured cabin reduction from a J-pipe or Helmholtz on a car with dimensions (Atlantis HEV paper and ClubLexus
  IS F thread not retrieved; BTB values only in charts).
- Pipe diameter 2.25 / 2.5 / 3 in on one car; dump before the axle; side exit.
- Header type under load; Tri-Y vs 4-1; equal vs unequal boxer; 180° V8; flat vs cross-plane; V-twin 2-1 vs 2-2;
  inline-four 4-2-1 vs 4-1 on a motorcycle with dB.
- GPF before/after on a car; high-flow cat vs OEM with dB.
- Tips (other than a turndown); cam overlap; cylinder deactivation; displacement.
- Muffler type labels in G04 (from background knowledge); weighting in G01, G04, G07, G08, G09; firing orders and
  engine identity for G01, G03, G04 (marked unverified in the JSON).
- Fast Ford tests 3 and 4 labels are slightly ambiguous in the article.

## Sources opened (author, title, year, URL)

1. R. White, Fast Ford "Supertest", Sept 2010. https://pumaspeed.co.uk/saved/files/Fast Ford Exhaust SuperTest on Milltek Sport resonated and non resonated system.pdf
2. J. Edgar, "Porsche Power!", AutoSpeed (n.d.). https://autospeed.com.au/cms/a_1296/article
3. A. Hollis, "How to build an inexpensive, quiet exhaust…", Grassroots Motorsports Dec 2010. https://grassrootsmotorsports.com/articles/how-build-inexpensive-quiet-exhaust-doesnt-cost-ho
4. 5.0 Mustang & Super Fords Dec 2002 muffler test, as transcribed: https://forums.corvetteactioncenter.com/threads/a-muffler-comparison.43513/ ; https://ls1tech.com/forums/ls1-domestic-forums/t-119518.html ; https://bangshift.com/forum/forum/bangshift/tech-section/3202-some-muffler-test-info
5. Hot Bike, "How To Measure Exhaust Sound". https://hotbike.com/?p=2276
6. Ao et al., Appl. Sci. 15(3) 1078, 2025. https://www.mdpi.com/2076-3417/15/3/1078
7. Corvette Forum thread 4531367 (C5 LG long tubes, dB readings). https://www.corvetteforum.com/forums/c5-general/4531367-lg-pro-lt-install-initial-thoughts-with-db-readings.html
8. I.-S. Kang, S.-M. Yang, J. KSMPE 18(6) 69-75, 2019. https://koreascience.kr/article/JAKO201924155913316.pdf
9. I.-S. Kang, S.-M. Yang, Appl. Sci. 12(4) 1855, 2022. https://www.mdpi.com/2076-3417/12/4/1855/htm
10. I.-S. Kang, S.-M. Yang, Sensors 22(11) 3985, 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC9182832/
11. Rennlist 944 Turbo "SFR Resonator Sound Test Results". https://rennlist.com/forums/944-turbo-and-turbo-s-forum/262254-sfr-resonator-sound-test-results.html
12. Dirt Rider, "Off Road Bike Exhaust Noise Test". https://dirtrider.com/features/141_0305_exhaust_noise_test
13. BTB Exhausts, "Exhaust System Noise Reduction Using Quarter Wave Tube (part 4 of 4)". https://www.btbexhausts.co.uk/news/Exhaust-System-Noise-Reduction-Using-Quarter-Wave-Tube-part-4-of-4/4352
14. Leads and pages opened without usable numbers: see `validation/geometry-to-sound/leads.csv` (26 rows), plus
    AutoSpeed a_0381, a_0710, A_111103, a_113076, a_112227; Mishimoto S550 part 1; evo aftermarket exhausts;
    Supersprint/European Car July and Sept 2008; MCNews Fireblade 2002; Grassroots Motorsports cat face-off and two
    forum threads; Honda R&D TR 22-2; Yamaha TR (outboard intake silencer); MCN GYTR; three pipe-diameter forum threads.
