# From tailpipe to ear: radiation, ground, two tips, cabin, the 1–5 kHz gap, the recording chain and playback — research brief, 2026-11-23

Reading and writing only: no solver, sound or test runs. Small arithmetic scripts (seconds) made the derived tables in
`validation/tailpipe-to-ear/` (README there). Tags: **verified** (read in a source opened for this brief), **maker's
claim**, **secondary**, **derived** (arithmetic or method shown), **unverified**. Statements about the tool come from
reading `web/index.html` on branch windows-app (commit eaa95b4); line numbers are approximate.

This brief extends, and does not repeat: RESEARCH_SOUND_ACCURACY (Levine–Schwinger end, Fricker–Roberts hot end),
RESEARCH_LOUDNESS_AND_DRONE (two-ray ground at hard R = 1, uncertainty budget, cabin modes, owner cabin-transfer test,
phone measurements, playback devices, BS.1770 vs ISO 532-1), RECORDING_PROTOCOL, RESEARCH_ENGINE_NOISE (engine layer),
SOUND_ROUND5 (radiating end, rasp check, inter-order floor table).

---

## Part 0. One-page summary for the fabricator

What the tool does today (checked): the tip's flow is played as a point source, 1/r, with the ground as a mirror image
with a real ground impedance (asphalt or grass, Delany–Bazley), air absorption, an optional room/street reverb, and a
default listener **6 ft (1.83 m) behind the car, ears 5.25 ft (1.6 m) up, exactly between the tips**. Two tips are
added as if equally far away. The street-test panel moves that summed level to 20 in (0.5 m).

| # | Change | Kind | Expected effect | Effort | Confidence |
|---|---|---|---|---|---|
| 1 | **Street-test panel: add each tip at its own distance, not the centre-line sum.** At 20 in (0.5 m), 45° outboard of one tip, the other tip (40–60 in / 1.0–1.5 m away) is 1.4–1.8 m from the microphone. The panel counts it as if it were as close as the near one. | rule change (bug-class) | For a dual exhaust: the firing order reads **4–8 dB too high** (+1.6 dB real against +6 dB counted at 50 Hz; −1.6 dB real at 200 Hz). Likely a large part of the suspect 106.5 dB(A). | S | high (geometry) |
| 2 | **Default listener off the centre-line** (e.g. 3 ft / 0.9 m to one side, 6 ft behind) or two ears each with its own path to each tip. On the centre-line a V8's half-orders from the two banks cancel exactly; 3 ft off, they come back at −1 to −7 dB of one tip's level. | rule change | The lope / burble of true duals that the centre-line hides: tens of dB on those orders. | S–M | high (derived) |
| 3 | **Tip directivity above ka ≈ 0.3** (a 3 in / 76 mm tip: above ~450–550 Hz): hot-jet refraction makes a "cone of silence" on the pipe axis (−3 dB at ka 0.37, more than −20 dB at ka 0.9) and a lobe +up to 5 dB at 35–50°. Below ka 0.1 it is omnidirectional within ~2 dB. | new feature | High-frequency balance at the listener: ±3–5 dB typical, >20 dB for a microphone right on the axis. | M | high (measured, 40 mm pipe, M ≤ 0.25, ≤ 300 °C) |
| 4 | **Grid choice drives the 1–5 kHz gap.** Nothing above ~2.3 kHz on the 20 mm grid is by design (8 cells a wavelength). Round two's 10 mm grid already raised the 4 kHz octave 40–50 dB, to within 1–5 dB of a recording. Offer "final listen on 10 mm" and say so beside the spectrum. | rule change | Fills 2.3–4.6 kHz with model content. | S | high (repo's own runs) |
| 5 | **Flow-noise scaling below the duct's cut-on.** In 2–3 in pipes the whole 1–5 kHz band is below the first cross mode (~5 kHz hot). Below cut-on in-duct flow noise power goes as ρ₀U⁴/c₀ (above it ρ₀U⁶/c₀³): the tool applies the above-cut-on factor. | rule change | Inter-order floor at 1–5 kHz: ~4 dB up from the temperature factor alone; level still ±10 dB. | S | medium |
| 6 | **Ground type matters little at the default spots.** At 0.5 m and at 6 ft behind, new asphalt, gravel and lawn differ by < 1.5 dB below 1 kHz; the geometry does all of it (test point null near 480 Hz; the 6 ft listener has a −11 dB dip near 400 Hz). At 7.5 m (25 ft) grass costs 2–6 dB at 400–1,000 Hz. Add "new asphalt 10,000", "concrete 65,000", "gravel 500", "lawn 300". | new data | Correct ground dips; honest labels. | S | high (formula = tool's) |
| 7 | **"Home garage, door shut" reverb space** (2-car, 20 × 20 × 9 ft / 6.1 × 6.1 × 2.7 m): Eyring with the tool's own material table gives 1.3 s at 125 Hz and 2.2–2.8 s at 250–1,000 Hz when empty. And a warning: a microphone within 3 ft (0.9 m) of a wall gets a low-frequency comb (first null 86 Hz at 3.3 ft / 1 m). | new feature | Lets the owner compare with shop recordings. | S | medium (no measured garage found) |
| 8 | **Recording trust card**: order frequencies and steady-hold order ratios 200 Hz–4 kHz yes; absolute level no (uncalibrated); below 100 Hz no on Android; between-order floor no on camera-app video (AGC on camcorder path, Audio Zoom on iPhone by default, GoPro "High"); YouTube Opus to ~20 kHz, AAC to ~16 kHz, loud videos turned down to −14 LUFS. | new check | Stops false conclusions from video. | S | high |
| 9 | **Playback card with the ISO 226 numbers**: a 40 Hz order that is as loud as a 1 kHz one at 90 phon loses 36 phon when the playback is turned down 20 dB, against 20 at 1 kHz. Optional "small-speaker preview" (high-pass at the device's cut-off) so the owner hears what a phone listener hears; pitch survives (3rd–5th harmonics carry it), weight does not. | new feature | Honest auditioning. | S | high |
| 10 | **Driver's seat**: still no generic cabin number (none published). Two honest options: the owner's speaker test (LOUDNESS § 4.6), and "roof down" for convertibles = the free-field level at the head position from the tips, minus unknown body shielding (~2 dB at 300–1,000 Hz near a car). | new feature | — | S | medium |

---

## 1. From outlet to microphone

**Formula.** For an outlet small against the wavelength the far-field pressure is that of a monopole, p(r,t) =
ρ₀/(4πr)·dQ/dt(t − r/c) (Q volume velocity). The tool uses (1/4πr)·dṁ/dt by default with ρ₀Q as an option (`SND_L.src`;
earlier briefs). The pressure outside an unflanged pipe falls as 1/(x + δ), δ the end correction (0.6133 a for
Levine–Schwinger), measured with R² ≥ 0.997 for 0.049 ≤ ka ≤ 0.377 (Coyle et al., Acta Acustica 2025, CC BY): the
point source sits ~0.6 a outside the lip — 0.9 in (23 mm) for a 3 in tip, negligible at 20 in. *verified.*

**Directivity, measured with hot flow** (Masovic, doctoral thesis, KU Graz 2017; 40 mm pipe, sharp straight cut, M 0–0.25,
up to 300 °C, anechoic, 18-mic arc; also SAE 2016-01-1822). *verified:*
- No flow: within ±0.6 dB of Levine–Schwinger (omnidirectional) at ka 0.1 and 0.5; −0.8/+1.2 dB at ka 0.9.
- Flow alone: pressure scales as (1 + M cos θ) (θ from the downstream axis) even at ka 0.1; near the axis up to 6 dB off
  the no-refraction model at ka 0.9.
- Temperature at M ≈ 0.1: no effect at ka 0.1 (±0.5 dB); at ka 0.5 the on-axis minimum is up to 7 dB below the model;
  at ka 0.9 more than 20 dB, the silent zone > 30 dB below the maximum near 55°.
- "Realistic exhaust" (M 0.1, 300 °C): below ka ≈ 0.1, +1.5 dB downstream, −2 dB upstream; at ka ≈ 0.37 (about 1 kHz
  for the 20 mm radius), −3 dB on axis re omnidirectional, silent zone ~20° wide, maximum at ~35°; higher, silent zone
  20–30° and > 20 dB, maximum ~+5 dB at 45–50°.
- Engineering model: (1 + M_ac cos θ) × monopole + lip dipole + refraction, valid for low M and ka < ~0.3.
- Munt's model fits the cold jet but under-predicts the hot on-axis drop (top-hat profile).

Scaled by ka (derived, `directivity.csv`): ka = 0.1 / 0.37 / 0.9 at 181 / 670 / 1,630 Hz for a 2.5 in (63.5 mm) tip, 150 /
553 / 1,346 Hz for 3 in (76 mm), 111 / 411 / 999 Hz for 4 in (102 mm). Low-Mach factor at M = 0.1: +0.8 dB on axis, +0.6 at
45°, 0 at 90°, −0.9 behind.

**Field, hot stack** (Cazzolato, Leav, Howard, Acoustics 2021; 100 mm stack, M 0.06–0.12, 400–560 °C): at ka ≈ 1, downwind
10–12 dB above spherical spreading, downwind minus upwind 7–9 dB at 1.6–2.5 kHz, above the outlet plane 3–8 dB louder
than below; the stack did not look like a monopole from the far field. *verified.* Wind refraction grows with distance;
at a few metres from a car it is not the main term (derived from their distances, 64–256 D).

**Where the tool's listeners sit (derived).** 6 ft behind, ears 1.6 m, tips 1.2 m apart and 0.35 m up: each tip is
seen ~35–40° off its axis — near the high-frequency lobe, not in the cone. The owner's recordings "on the ground, 3 ft
behind" sit ~20° below the axis: at the edge of the silent zone above ka ≈ 0.5, so their 0.5–2 kHz content near a big
tip can be several to > 10 dB below what a person standing would hear.

**Outlet shape.** Slash-cut, rolled, double-wall, turn-down: no measured directivity found. A JASA study of an
inclined flanged pipe (Su, Yang, Morgans 2022) computes end correction and reflection to ka 2.5 and 75° but the abstract
gives no numbers. By the measurements above, any tip shape can only matter where the tip is no longer omnidirectional:
above ka ≈ 0.1–0.3 (≈ 150–450 Hz for 3 in). A turn-down puts the source near the ground: the image source then adds
+6 dB up to a higher frequency (derived, same two-ray formula with a smaller height). *derived / unverified for real tips.*

**Hot jet at low frequency.** Radiation shape unchanged at ka 0.1 (above). The end's radiation resistance rises with ΔT
(Fricker–Roberts, earlier brief). Nothing new found on low-frequency radiation efficiency.

**Proposed change.** Apply (1 + M cos θ) and, above ka 0.3, a cone-of-silence/lobe correction per order from the
`directivity.csv` points (interpolate in ka and θ; label "measured on a 40 mm pipe ≤ 300 °C"). **Validate:** a 3 in tip
heard on axis must lose > 15 dB at 1.3 kHz; at 45° gain 3–5 dB.

## 2. Ground and surroundings

**Tool (checked, ≈ line 14500):** Delany–Bazley one-parameter impedance, spherical-wave reflection Q with a Faddeeva
function (Attenborough, Li, Horoshenkov 2007), classes G = 20,000 and D = 200 kPa s/m² (Nord2000). This is the accepted
simple model; nothing to change in the method.

**Flow resistivities** (FHWA TNM ground pages, compiling Embleton 1983, Attenborough 2007 and others; *verified*;
`ground_resistivity.csv`): new asphalt 5,000–15,000 (avg 10,000; FHWA suggests ~10,000 fits many pavements better than
20,000), old dust-sealed asphalt 25,000–30,000, concrete 30,000–100,000 (avg 65,000), painted concrete 200,000, hard soil
5,000, rain-packed dirt 4,000–8,000, gravel / loose soil 500, lawn 300, field grass 150, snow 10–40. (1 cgs rayl/cm = 1
kPa s/m², the tool's unit.)

**What it does at the listening spots** (derived with the tool's own formula, `ground_effect.csv`, pure tones):
- 0.5 m test point, tip and mic 0.35 m (13.8 in): +3.9 dB below 63 Hz, null −7 dB near 500 Hz, back to +3.9 at 1 kHz;
  asphalt, gravel and lawn within 1.5 dB of each other below 1 kHz. Tip 0.20 m (7.9 in): +5 dB, null near 1.25 kHz.
- 6 ft behind (ear 1.6 m): +5 dB at 31.5 Hz, +4.5 at 100 Hz, **−6.4 at 315 Hz and −11.7 dB at 400 Hz**, +4 to +5 at
  630–800 Hz. A V8 firing order at 6,000 RPM (400 Hz) sits in that dip at this spot only.
- 7.5 m (24.6 ft), mic 1.2 m: hard +6 dB to 400 Hz, null near 1.6 kHz; lawn already −1.6 dB at 630 Hz and −6 dB at 1
  kHz.
So the ground type is a 25 ft question; at 20 in and 6 ft the heights decide.

**The car itself** (derived, no measurement found): a tip tucked under a bumper or undertray has a second reflector
above it; for a listener behind, the reflection point is in front of the tip, so it matters mainly for recessed or
turn-down tips. Near-vehicle wheel shielding ~2 dB(A) at 300–1,000 Hz (Augusztinovicz and Bunat 1980, earlier brief).

**Walls.** A wall w behind the microphone adds a path 2w: first null c/(4w) = 86 Hz at 1 m (3.3 ft), 43 Hz at 2 m
(derived). The protocol's "nothing within 3 m (10 ft)" (13 CCR 1036 and R51) moves the first null to ~29 Hz, below the
orders.

**Reverberation.**
- Streets, measured: T30 ≈ 1.2–1.4 s at 1 kHz (H/W 2.3, 7.9 m wide; Picaut et al. 2005) and ≈ 1.5 s far field, < 1 s near
  field (H/W 0.7, 12 m; Picaut and Simon 2001), both as cited by Lee and Kang (UCL preprint, *secondary*); computed up to ~7
  s in deep 27 m canyons (Lee and Kang). Courtyards of apartment blocks > 4 s at 500 Hz, levels up to 8 dB over semi-free
  field (NCEJ 2013 abstract). The tool's "street" space (15 m wide, 15 m high brick) gives Eyring 1.49 s at 1 kHz (derived
  from its own table, no air loss): consistent with the measured 1.2–1.5 s. *validation passed.*
- Home garage: no measured RT found. Derived with the tool's material table, empty two-car garage (painted block, steel
  door, concrete floor, 6.1 × 6.1 × 2.7 m): 1.29 / 2.78 / 2.39 / 2.16 / 1.77 / 1.96 s at 125–4,000 Hz; shelves, cars and
  drywall would shorten it (assumption). The tool's shop space: 1.4–2.5 s; parking structure 3.1–3.7 s.
- Open impulse responses (`ir_datasets.csv`; none downloaded): MIT reverberation survey (Traer–McDermott), mirror lists CC
  BY 4.0, includes parking lot, streets, a car, forest, outside; OpenAIR (York), licence per item, mostly Creative
  Commons; UPV_RIR_DB 2026 (indoor only); Götz et al. 2024 (simulated, CC BY 4.0). The tool already loads a user IR.

**Proposed change.** Add the four ground rows (item 6) and the home-garage space (item 7); in the recording guide, warn
about a wall within 3 ft (0.9 m). **Validate:** the 0.5 m, 0.35 m null at 476–500 Hz; street RT within 0.3 s of 1.3 s.

## 3. Two outlets

**Tool (checked):** `wsndEntry` (≈ line 14246) adds the second exit with gain r1/r2 and delay (r2 − r1)/c from `WAM_MIC`
(default `layout:'centre'`, r = 1 m: equal distance, no delay; `'side'` takes r2 = r + sep, the collinear case). The Sound
tab's listener then hears that sum at 6 ft. `legalLevel` (≈ line 24445) takes the same summed 1 m levels (`spl24`), adds
+6.02 dB for 0.5 m and the two-ray gain: the far tip is treated as 0.5 m away too.

**Derived** (`twin_tips.csv`; coherent point sources, free field, plan geometry; "in-phase" = an order both tips carry
in phase, e.g. a cross-plane V8's order 4 on true duals; "anti-phase" = an order that cancels on the centre-line, e.g. its
half orders):

| Position (tips 1.2 m / 47 in apart) | path difference | in-phase at 50 / 200 Hz | anti-phase at 50 / 200 Hz | first in-phase null |
|---|---|---|---|---|
| Test point 0.5 m, 45° outboard | 1.09 m | **+1.6 / −1.6 dB** (tool counts +6) | −1.2 / +1.8 | 157 Hz |
| 6 ft behind, centre (tool default) | 0 | +6.0 / +6.0 | silent | none |
| 6 ft behind, 3 ft off centre | 0.52 m | +4.8 / +0.5 | −6.6 / +3.2 | 332 Hz |
| 3 m behind, 1.5 m off (bystander) | 0.53 m | +5.1 / +0.5 | −6.6 / +3.7 | 324 Hz |
| 3 m to the side | 1.2 m | +3.3 / +0.3 | −0.6 / +2.9 | 143 Hz |
| 7.5 m to the side (pass-by) | 1.2 m | +4.0 / +0.8 | −0.2 / +3.6 | 143 Hz |

(levels relative to the near tip alone; 1.0 and 1.5 m spacings in the file). Consequences: (a) at the test point the
summed panel over-reads in-phase orders by 4.4 dB at 50 Hz and 7.6 dB at 200 Hz; a V8 at a ¾-max test speed of ~4,500
RPM has its firing order at 300 Hz; (b) a bystander anywhere off the centre-line hears cancelled orders at near one
tip's level; (c) at the side, the body shields the far tip (not modelled; no figure found).

Published: Vaccarino and Borsa (Piaggio, SAE 2011-01-1735) used two in-phase tips' interference lobes, by moving the tip
spacing, to lower pass-by noise and confirmed it on the road (abstract; no numbers). *verified.* No car measurement with
H- or X-pipe by listener angle found. With an X-pipe the two tips carry more nearly equal signals (both banks mixed), so
fewer orders are "anti-phase" (qualitative, from the crossover briefs).

**Default listening position.** Standards: 0.5 m at 45° from the nearest outlet (J1492 / 13 CCR 1036 / R51); bystander
3–7.5 m to the side or behind. Proposal: "behind, 6 ft, 3 ft off centre" as the default, with each tip's own path; keep
"centre-line" as an option labelled "the exact middle cancels the two banks' in-between notes".

**Validate:** with true duals and the default V8, moving the listener 3 ft off centre must bring the half-orders up from
silence to within ~7 dB of one tip's order level; the panel's 20 in level must drop 4–8 dB against today on two exits.

## 4. Inside the car against outside

No generic airborne tailpipe-to-ear noise reduction was found again this pass: Van der Linden et al. (SAE 2017-01-1865)
and Gartz et al. (Ricardo, SAE 2016-01-1826) measure it per car with tailpipe simulators and panel transfer functions
(abstracts, no numbers). An ISVR paper on exterior-to-interior airborne transfer was behind a VPN; a substitution-source
paper on ResearchGate was not fetched. The earlier briefs stand: cabin modes from three dimensions, the boom as a risk flag,
the owner's 10-minute speaker test. Additions:
- **Convertible, roof down** (derived): there is no shell, so the driver hears the exterior field at the head position;
  the tool can compute it as a listener 2–3 m forward of the tips at ~1 m height, minus body shielding (~2 dB at 300–1,000
  Hz near a car, Augusztinovicz and Bunat; larger behind the seat back: unverified). Wind noise dominates at speed (a
  press report: about 90 dB roof down at 50–70 mph, about 82 with windows up; study not named, *secondary*).
- **Hatchbacks and wagons** boom because the tailgate panel and the open load space couple the rear to the cabin (Kim et
  al. 2023, earlier brief); side exits move the source nearer the doors (no figure found).
**What the tool should do:** offer "driver's seat" only as (a) the owner's measured transfer or (b) roof-down free field;
otherwise show the cabin flag without a dB number.

## 5. The 1–5 kHz gap

Measured in the repo (SOUND_ROUND5 § 3): between the orders the model's floor at 1–2 kHz is 14–16 dB under the
recordings' relative to the total; above the grid limit only jet noise plays. Ranking of causes (idle / cruise / full load):

| # | Cause | Idle | Cruise | Full load | Evidence |
|---|---|---|---|---|---|
| 1 | Grid band limit (8 cells/λ: ~2.3–3 kHz on 20 mm, ~4.6–6 kHz on 10 mm) — a model artefact, not physics | high | high | high | tool code; round two: 10 mm raised the 4 kHz octave 40–50 dB, within 1–5 dB of the recording |
| 2 | Engine mechanical / combustion / valvetrain near the car | high | medium | medium | RESEARCH_ENGINE_NOISE; floor rises as rpm^1.1 at 2–8 kHz in the recordings (round four) |
| 3 | Flow noise at perforates, baffle holes, bends, junctions | low | medium | high | in-duct element power ∝ V⁴ below cut-on, V⁶ above (Oldham 1987, building on Nelson and Morfey 1981; *verified*, exponent from an OCR-damaged scan); Mak et al. 2009 confirm Nelson–Morfey within 3 dB for spoilers |
| 4 | Intake roar (full throttle, close to the car) | low | low | medium–high | RESEARCH_INTAKE_SOUND |
| 5 | Nonlinear steepening ("rasp") | — | low | only long straight-through systems | SOUND_ROUND5 § 4; Sekine et al. SAE 880082: compression waves steepen into shocks (Mach 1.1 observed) in a 4-cylinder pipe at high speed; Bodon (BYU 2013): 1 kHz at 155 dB in a 51 mm pipe forms a shock in ~3 m, spectrum then falls ~10 dB/decade |
| 6 | Pipe and muffler shell radiation | negligible (round tube) | low | low | closely circular ducts have very high plane-wave TL falling ~9 dB/octave to the ring frequency, rarely a breakout problem; ovality couples to m = 2, 3 wall modes and can cut TL by up to 60 dB (Cummings, JSV 2001). Ring frequency c_L/(πD) with c_L ≈ 5,270 m/s (derived): 33 kHz for 2 in, 22 kHz for 3 in tube; flat-plate coincidence 7.5–10 kHz for 0.065–0.049 in (1.65–1.2 mm) wall (derived, f_c ≈ c²/(1.8 c_L h)). Flat oval muffler cases remain the exception (tool's shell stage, off by default) |
| 7 | Recording chain | lowers the floor (noise suppression) — the true gap may be larger, not smaller | | | § 6 |

**Flow-noise detail (derived, medium-low confidence).** The first cross mode of a 2.5 in (60 mm ID) pipe with 560 m/s hot
gas is 1.84 c/(πD) ≈ 5.5 kHz, so the whole 1–5 kHz band is below cut-on. The tool's `sndFlowPrep` applies Nelson and
Morfey's **above cut-on** temperature factor (ρ/ρ₀)(c₀/c)³; below cut-on the dipole radiates as a plane wave and the
factor is (ρ/ρ₀)(c₀/c): Nelson and Morfey's plane-wave equation has power ∝ (ρ₀/16c₀)·A·[U_c²(1 − σ)]²·C_D²·K²(St),
a fourth power of velocity, against ρ₀/(24c₀³) and a sixth power above cut-on (Oldham and Waddington, Proc. IOA 22(2),
2000, reproducing Nelson and Morfey 1981; *verified*, equations partly OCR-damaged, dependencies stated in the text).
With c/c₀ = 1.6 that is −6.1 dB against −2.0 dB (derived): the floor may be ~4 dB low from this alone, and the velocity
law should be U⁴ (with the element's drag), not the U⁵ fit. Its own ±10 dB extrapolation note stands.

**What the tool should do:** item 4 (10 mm grid for the final listen, with "above X kHz: not the model"), item 5, and keep
the engine layer as the main filler for the 1–2 kHz inter-order floor.

## 6. Recording chain

Earlier briefs measured phones (iPhone within ~1 dB to 100 dBA; two Android flagships 15–17 dB low at 100 dBA and 25–45 dB
low at 63 Hz) and Android's UNPROCESSED rules. New (`recording_chain.csv`):
- **MEMS capsules** (maker's claims): Infineon IM69D130 AOP 130 dB SPL at 10 % THD (1 % at 128), −3 dB at 28 Hz;
  IM70A135 / IM73A135 AOP 135 dB, −3 dB at 37 / 20 Hz. The capsule is rarely the limit: the phone's digital path is.
- **Android VOICE_RECOGNITION** (CDD 5.4.2): AGC and noise reduction MUST be off by default; flat ±3 dB 100–4,000 Hz
  (SHOULD); 90 dB SPL → RMS 2,500; linear 72–102 dB SPL. Derived: a sine clips at **109 dB SPL**, a peaky exhaust signal
  (crest factor ~10 dB) near 99 dB. The UNPROCESSED path clips near 127 dB (earlier brief).
- **Android camera app**: AOSP's example applies **AGC to the camcorder stream**; effects are per device.
- **iOS**: chat modes with voice processing add automatic gain correction; Apple's own measurement-mode text was not
  retrievable (allowlist). Camera app: **Audio Zoom on by default** (mutes "background" when zoomed; toggle in Settings ›
  Camera › Record Sound, iOS 26.4+), Spatial Audio default on iPhone 16 and later.
- **GoPro**: RAW audio track Off by default; Low = minimal processing; High = automatic gain and wind reduction.
- **YouTube**: reference −14 LUFS since Sept 2019, loud videos turned down only; Opus streams reach ~20 kHz, AAC ~16 kHz,
  legacy 3gp ~8 kHz (one author's spectrograms).

**Trust table for a recording (derived from the above):**

| Feature | Phone app in measurement / unprocessed mode | Camera-app video, social media |
|---|---|---|
| RPM, order frequencies | yes | yes |
| Order ratios 200 Hz–4 kHz in a steady hold | yes (±2–3 dB) | mostly (AGC is slow, but Audio Zoom / suppression can act) |
| Orders below 100 Hz | iPhone yes; Android no (−25 to −45 dB at 63 Hz) | no |
| Floor between orders | yes | no (suppression lowers it) |
| Level changes across a rev | yes if no clip (two-distance check) | no (AGC) |
| Absolute level | only calibrated | no (and YouTube turns loud clips down) |
| Content above 16 kHz | yes | Opus yes, AAC no |

Calibration against a known source: RECORDING_PROTOCOL (borrowed meter + pink noise, or a calibrator on an external mic).

## 7. Playback

- **ISO 226** (2003 Table 1 parameters read from the standard's sample pages; 2023 differs ≤ 0.6 dB) — derived,
  `equal_loudness.csv`: 90 phon needs 110.9 dB at 40 Hz, 104.5 at 63, 99.3 at 100, 90 at 1 kHz. A sound balanced at 90
  phon and turned down 20 dB: 1 kHz drops to 70 phon, 100 Hz to 61, 63 Hz to 58, **40 Hz to 54 phon**; down 30 dB: 40 Hz
  to 37 phon (near the threshold region) against 60 at 1 kHz. So a 100+ dB exhaust auditioned at 70–80 dB loses its
  bottom octave first: "depth" and drone disappear before anything else.
- **Missing fundamental**: listeners hear the pitch from the overtones (telephones cut below ~300 Hz yet a 150 Hz voice
  pitch is heard; Wikipedia, *secondary*); the 3rd–5th harmonics carry it best (Ritsma, via Houtsma, Arch. Acoust. 2007);
  quality decreases on small speakers while notes stay recognisable (Houtsma). Bass-enhancement processors synthesise
  harmonics for small speakers (MaxxBass, US 5,930,373, *secondary*). For a V8 idle at 600 RPM (40 Hz firing): on a phone
  speaker (resonance near 1 kHz, earlier brief) only the ~8th harmonic and up play; the lope survives as a modulation
  of those, the weight does not (derived).
- **Lab practice** (HEAD acoustics application note "Binaural recording, playback and evaluation", 2022): artificial-head
  recording with ID equalisation for vehicle interiors; playback equalisation matched to the recording and to the specific
  headphone (by serial number); time-gap evaluation for quality/annoyance, A/B for small differences; seat/steering
  vibration added in a real cabin when it matters. Headphones lack the body-felt low frequencies of a car (McKenzie and
  Flindell, Proc. IOA 1988).
- **What the tool should do:** (1) state "played at X dB below real: bass will seem weaker by about Y phon" with Y from
  `equal_loudness.csv` at the strongest order; (2) "small-speaker preview": a 4th-order high-pass at 300 Hz (phone), 150 Hz
  (laptop), 50 Hz (leaky earbuds) — cut-offs from the earlier brief's device data, filter order an assumption; (3) for
  judging, recommend sealed headphones at a set volume and a fixed comparison order.

---

## Sources opened this pass (47)

Masovic 2017 thesis (KUG); Masovic et al. SAE 2016-01-1822; Cazzolato, Leav, Howard, Acoustics 2021 (Adelaide); Coyle
et al. Acta Acustica 9:71 2025; Krebs Schefter et al. POMA 54 2024; Su, Yang, Morgans JASA 151(2) 2022 (Imperial page);
Peters and McCambridge, Proc. IOA (duct openings); FHWA ground and pavement effects; Attenborough, Proc. IOA ~1985;
Van der Linden et al. SAE 2017-01-1865; Gartz et al. SAE 2016-01-1826; Vaccarino and Borsa SAE 2011-01-1735; Sekine et al.
SAE 880082; Bodon, BYU thesis 2013; Rana et al. SAE 2013-01-0116; Mak et al. JASA 125(6) 2009 (PolyU page); Oldham, Proc.
IOA 9(1) 1987; Oldham and Waddington, Proc. IOA 22(2) 2000; Cummings, JSV 239(4) 2001; Infineon IM69D130, IM70A135, IM73A135 datasheets; OpenAIR about page; MIT IR
survey mirror (Hugging Face); UPV_RIR_DB arXiv 2603.25947; Götz et al. Zenodo 13338346; Li and Lai JASA 126(2) 2009; NCEJ
2013 apartment outdoor spaces (abstract); Lee and Kang (UCL preprint); Apple voiceChat mode page; Apple Audio Session
guide (modes table); Apple iPhone User Guide (video settings); MacRumors 2026 and Tom's Guide 2026 (Audio Zoom); Android
CDD 5.4 (12.1); AOSP audio pre-processing; GoPro manual (Protune); Production Advice (Stats for nerds); MeterPlugs 2019;
tyzoid YouTube low-pass test; GSMArena speaker test; HEAD acoustics application note 2022; McKenzie and Flindell, Proc. IOA
10(7) 1988; ISO 226:2003 sample pages; Wikipedia, Missing fundamental; Houtsma, Arch. Acoust. 32(3) 2007; What Car (convertibles).

Not retrieved: Chalmers exhaust thesis (client error), SWOV shell-noise report (bot wall), ISVR JSV paper (VPN),
Apple measurement-mode page and MIT McDermott page (allowlist), ResearchGate (not attempted, known blocked).

## Could not find or verify

- Measured directivity of real car tips (slash-cut, rolled, double-wall, turn-down) and of pipes hotter than 300 °C or
  larger than 40 mm; a car measurement of 45° against 90°.
- Measured reverberation time of a home garage.
- Any generic exterior-to-interior airborne noise reduction by body style (sedan, coupe, hatchback, pickup, convertible).
- Twin-tip measurements by listener angle on a car (only a motorcycle abstract); body shielding of the far tip.
- ~~Nelson–Morfey's below-cut-on scaling~~ (closed: Oldham and Waddington 2000, § 5); K(St) values for exhaust
  elements and Gordon's original papers remain open.
- Apple's own measurement-mode description; Android CAMCORDER defaults on real phones; Instagram/TikTok normalisation.
- Per-model phone speaker cut-offs; studio-headphone low-frequency data; whether a browser's "processing off" reaches
  the OS path.
- The rest of the 106.5 dB(A) excess after the twin-tip fix (model source amplitude at no load) — needs a run, not
  research.
