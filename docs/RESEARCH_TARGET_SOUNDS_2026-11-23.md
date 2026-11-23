# Target sounds: a library of engine/exhaust characters and the map of what an exhaust can move (2026-11-23)

Research note for the Sound tab's "Design to a target sound" (docs/SOUND_TARGET_2026-11-22.md). Reading and writing only;
no code changed. Companion data: `validation/target-sounds/targets_draft.json` (DRAFT) and its README. The general
sound-accuracy physics and the psychoacoustic metric definitions are in a separate note
(docs/RESEARCH_SOUND_ACCURACY_2026-11-23.md, another branch); this note only uses those metrics.

Conventions. Engine order k = a line at k x RPM / 60 Hz (order 1 = once per crank turn). A four-stroke with n cylinders
fires at order kf = n / 2, so the firing tone is fF = n x RPM / 120 Hz. "dB re firing" = level of a line minus the level
of the firing order. Evidence tags: **M** measured (published, or the owner's own measurements kept as numbers in this
repo), **S** an OEM / paper statement without numbers, **Mo** this repo's wave model only, **D** derived (arithmetic or
textbook physics shown), **L** builder lore. Rows are **verified** when a source opened for this note states the fact,
**derived** when it follows by arithmetic from verified facts, **unverified** otherwise.

---

## Summary (one page)

**What decides the character, in order of size.**

1. **The engine sets the pitch.** The firing tone is cylinders x RPM / 120. A 6.2 L cross-plane V8 at 6,500 RPM fires at
   433 Hz; a 2.4 L F1 V8 at 18,000 RPM fired at 1,200 Hz, 17.6 semitones (about 1.5 octaves) higher. No exhaust changes
   that number. Cylinder count, firing intervals (crank), rev limit, cam and intake are engine changes.
2. **The header's pulse pairing sets "muscle" against "exotic".** It decides whether the orders below the firing order
   (the "burble": orders 0.5 to 3.5 on a V8) are as loud as the firing tone or far below it. The owner's measurement of the
   same LS3 in one car: a cross-bank paired header put the firing order 11 to 19 dB above every lower order, and long tubes
   with an X-pipe left orders 1 and 1.5 within about 2 dB of it. That is the largest single lever an exhaust has, and it
   needs header work, not a cat-back.
3. **Crossovers and merges** (none / H / X / Y) move the same balance by less. The published claims (Holley: H deeper, X
   higher) have no numbers. The repo's model gives about 9 to 10 dB off the uneven orders when the banks are joined. The
   owner's two measurements with X-pipes disagree with each other (see B.2).
4. **Mufflers, resonators, pipe size and length set loudness, drone and brightness**, not which tone leads. A valve can
   swing the main order about 25 dB(A) (Honda NSX paper). A tuned resonator takes out a narrow drone band. Absorptive
   packing works on the upper band and barely touches an 80 Hz drone.
5. **A turbo mutes** (about 15 dB(A) in the combustion-noise range, Honda), and **crackle on overrun comes from the
   engine's fuelling and spark**, not from pipe shape.

**What a builder can honestly promise.** On a cross-plane V8 the nearest thing to an "exotic / F1" character is
**firing-order dominance**: sub-orders 12 dB or more below the firing tone, with a clean harmonic series above it, as a
180-degree or cross-bank paired header gives (measured on an LS3 and an LS7). Optionally the 2nd multiple (order 8, 867 Hz
at 6,500 RPM) can be brought up. The wave model says primary length can do that, but this is the model's weakest figure
and nobody has checked it on a car. The pitch stays an octave and a half below an F1 car. The ear tends to hear the
spacing of the harmonics as the pitch, so emphasising order 8 does not make the sound "an octave higher" while order 4
is still there.

**The five most useful named targets** (all in `targets_draft.json`):

| Name | One-line definition | Basis |
|---|---|---|
| `muscle_crossplane` | V8 sub-orders 1 / 1.5 within 0 to 3 dB of the firing order, burble +1 to +3.5 dB | M (owner, LS3, long tubes + X) |
| `exotic_crossplane_paired` | firing order leads every lower order by 11 to 19 dB, burble -11 to -19 dB | M (owner, same LS3, cross-bank paired) |
| `clean_180_v8` | harmonic series only (orders 4, 6, 8 at 0 / -6..-14 / -6..-13 dB), no burble lines | M (owner, LS7 180-degree) |
| `muscle_to_exotic` | one slider: firing dominance D from -3 dB (muscle) to +19 dB (exotic) | M, the two above |
| `street_cap_95` | at most 95 dB(A) at 0.5 m, 45 degrees (SAE J1169, California) = about 71 dB(A) free field at 25 ft | verified law + D |

---

## A. Catalogue of engine and exhaust sound characters

Firing frequencies are D: fF = n x RPM / 120 (four-stroke), n x RPM / 60 (two-stroke). The RPM is the one in the cited
source where one exists, otherwise an example (said so).

### A.1 Table

| Character | Firing intervals (crank degrees) | Firing order kf; per-collector structure | fF range | Dominant orders (with numbers where measured) | Typical exhaust | Status |
|---|---|---|---|---|---|---|
| **Cross-plane V8, per-bank 4-1 / true dual** | 90 even overall; per bank 90-180-270-180 (D from 1-8-4-3-6-5-7-2 and the LS 1-8-7-2-6-5-4-3; both give the same bank pattern) | kf 4; each bank's pattern repeats every 720 degrees, so every half order is in each bank pipe | 43 Hz (650 RPM) to 440 Hz (6,600) | orders 1, 1.5, 2 near the firing order. Owner LS3, long tubes + X: o1 0..-3, o1.5 +1..-6, o2 -4..-10 dB re firing (M) | 4-1 per bank, H or X, two mufflers | intervals D; levels M |
| Cross-plane V8, **cross-bank paired / "8-1"** | as above, but pipes paired 360 degrees apart | each pair pipe even, merged even | as above | firing order leads every lower order by 11-19 dB; o2 -11..-19, o1 / o1.5 / o3 at -17 or lower (owner LS3, M) | 4-2-1 across the banks into one or two pipes | M |
| Cross-plane V8, **180-degree headers** | each 4-1 collector takes 4 cylinders 180 degrees apart (D) | each collector order 2 and multiples; merged order 4 | as above | clean harmonic series; no burble lines; 1.5 x and 2 x the lowest strong line at -5 to -14 dB (owner LS7 drive-by, M; rpm inferred) | "bundle of snakes" across the engine | M (one clip) |
| **Flat-plane V8** | 180 per bank, banks alternate every 90 (EngineLabs: firing alternates bank to bank, pulses evenly spaced in each bank) | per bank order 2 and multiples (a 4-cylinder's), merged order 4 | 547 Hz at 8,200 RPM (example; Ford's redline not confirmed in the source) | firing order and multiples; no V8 burble (D) | per-bank 4-1, often joined | intervals S; levels D |
| **V10 even, 72 degree** (Lexus LFA) | 72 even | kf 5; per bank 144 even (order 2.5 per bank) | 750 Hz at 9,000 RPM (Jalopnik's redline) | Toyota's stated targets: strong 1st / 2nd / 3rd orders and clear octave harmonics in the exhaust, half orders added on the intake side at high RPM (S) | equal-length, three tailpipes, valve opening at 3,000 RPM | S |
| **V10 odd, 90 degree** (Audi R8 / Lamborghini 5.2, Viper) | alternating 54 / 90 (Audi press) | kf 5; the pattern repeats every 144 degrees, so order 2.5 stands out (D) | 725 Hz at 8,700 RPM (Audi) | firing order 5 plus a strong 2.5 ("5th-order with half-firing", D) | flaps, two exits | intervals verified; orders D |
| **V12** (60 degree road; Ferrari 812 is 65 degree) | 60 even | kf 6; each bank is a straight six (120 even, order 3 per bank) | 850 Hz at 8,500 RPM (812 peak power) | firing order 6 and multiples; per-bank order 3 when the banks stay separate (D) | two 6-1 manifolds | D |
| **Inline 6** | 120 even | kf 3; 6-2-1 with cylinders 1-2-3 and 4-5-6 gives each collector 240 even (order 1.5) for 1-5-3-6-2-4 (D) | e.g. 325 Hz at 6,500 RPM (example) | order 3; order 1.5 in each half (D) | 6-1 or 3-1 x 2 | D |
| **Flat 6** (Porsche GT3) | 120 even (1-6-2-4-3-5) | kf 3; each bank's three cylinders 240 even (order 1.5 per bank) (D) | 450 Hz at 9,000 RPM (Porsche) | order 3; bank order 1.5 (D) | per bank 3-1, joined; stainless, four cats, two particle filters (Porsche) | rpm verified; orders D |
| **Inline 5** (Audi 1-2-4-5-3) | 144 even (Audi) | kf 2.5: the firing tone is itself a half order | 292 Hz at 7,000 RPM (Audi RS 3 power band end) | order 2.5 and multiples (5, 7.5...); Audi credits the sequence and unequal manifold transit times to the turbine (S) | 5-1 into the turbine | intervals verified; orders D |
| **Inline 4, 4-1** | 180 even (1-3-4-2) | kf 2; all four pulses even at the collector | 240 Hz at 7,200 RPM (repo Civic case) | order 2 and multiples (D); owner model Civic: order 2 loudest at idle and top (Mo) | 4-1 | D / Mo |
| **Inline 4, 4-2-1** | as above | pairs 1-4 and 2-3 are 360 apart: each secondary even (order 1), merged order 2 (D) | as above | as 4-1 if paired 1-4 / 2-3. Paired 1-2 / 3-4 the gaps are 180 / 540 and the note goes "Harley-like" (The Drive, Sentra SE-R, described, no numbers) | 4-2-1 | D + S |
| **Boxer 4, unequal-length** (Subaru "rumble") | 180 even (1-3-2-4) at the crank | the left / right runners differ in length (Subaru CB18: about 100 mm against 350-400 mm), so pulses reach the merge unevenly (Toyota Times) | 200 Hz at 6,000 RPM (example) | owner's 2004 Outback recordings (unequal-length era), 1,900-3,550 RPM: o2 leads; o1.5 -11 to -24, o1 -24 to -35, o0.5 -36 to -45 dB re o2; burble about -11.5 dB at 2,600 RPM (M). At idle orders 4-10 lead and o2 sits at -24 to -29 (M) | UEL headers into one pipe or turbo | geometry S; levels M |
| Boxer 4, equal-length | 180 even | even at the merge | as above | rumble lost: Subaru went equal-length in 2003 and enthusiasts said the rumble went with it (Toyota Times, S) | EL headers | S |
| **VR6** | 120 even (1-5-3-6-2-4, 15 or 10.6 degree V) | kf 3 | e.g. 325 Hz at 6,500 (example) | order 3 (D) | one manifold or two 3-1 | intervals verified |
| **V6 60 degree** | 120 even | kf 3; per bank 240 even (order 1.5) (D) | e.g. 300 Hz at 6,000 | order 3; bank order 1.5 (D) | per bank 3-1 | D |
| **V6 90 degree odd-fire** (Buick 1961-77) | 150 / 90 alternating (Buick SAE 770821) | kf 3 plus order 1.5 from the 240-degree repeat (D) | as above | uneven: firing order plus strong 1.5 (D) | | intervals verified |
| V6 90 degree even (split pins) | 120 even (Buick 1977) | kf 3 | as above | order 3 (D) | | verified |
| **V-twin, 45 degree common pin** (Harley) | 405 / 315 (D: 360 +- V angle with a shared pin; Hagerty confirms shared pin and uneven firing) | kf 1; repeat every 720, so orders 0.5, 1, 1.5... | 16.7 Hz per 1,000 RPM | orders 0.5 and 1 strong, the "bang-bang-pause" (S, Hagerty; no numbers) | staggered duals or 2-1 | intervals D |
| V-twin, 60 degree | 420 / 300 (D, same rule) | as above | as above | between the 45 and the 90 degree twin (D) | | D |
| **V-twin 90 degree / parallel twin 270 degree** | 450 / 270 (Motorcycle Mojo: a 270 parallel twin has the 90 degree V-twin's spacing) | kf 1 | 163 Hz at 9,800 RPM (repo RS 660 model top) | owner RS 660 recording at 5,460 RPM: o1.5 leads, o2.5 -2.8, o1 (firing) -4.9, o0.5 -12, o2 -12.4 dB; burble (o0.5 against o1) -7.1 dB (M) | 2-1 under-engine box | intervals verified; levels M |
| Parallel twin 360 / 180 | 360 even / 180-540 | kf 1 | as above | 360: flat even note; 180: lumpy (Motorcycle Mojo, S) | | S |
| **Inline triple** | 240 even | kf 1.5: the firing tone is a half order | 175 Hz at 7,000 (example) | order 1.5 and multiples (D) | 3-1 | D |
| **Two-stroke + expansion chamber** | every turn per cylinder | kf = n (two-stroke) | 200 Hz at 12,000 RPM, single (example) | the chamber's cones send back a suction wave and then a plugging wave timed to one RPM band (Wikipedia, cone angles 7-9 and 16-25 degrees, stinger 0.59-0.63 x header diameter). The "ring" is a strong firing tone through a small stinger (L) | header, diffuser, belly, baffle cone, stinger, silencer | mechanism verified; sound L |
| **Rotary (Wankel), 2 rotor** | one exhaust event per rotor per eccentric-shaft turn (Toyota Times) | rotors 180 apart: order 2 re the shaft | 300 Hz at 9,000 RPM (Renesis smooth to 9,000, Mazda) | no half orders, so the tones are widely spaced and read as a clean high pitch (Toyota Times, S) | Renesis: side exhaust ports, large main silencer (Mazda) | S |
| **F1 V12, 3.0 L (1995)** | 60 even (Ferrari 044 was a 75 degree V12; Auto Motor und Sport) | kf 6 | 1,700 Hz at 17,000 RPM (race trim) | firing order; no published order levels found | per-bank 6-1, open | rpm verified |
| **F1 V10, 3.0 L (2000-05)** | V angle varied (Ferrari 75, 80, then 90 from 2000; Wikipedia); 72 even firing assumed, not verified | kf 5 | 1,450 Hz at 17,300 RPM (2000) to 1,583 Hz at 19,000 (2004-05, qualifying) | not found | per-bank 5-1 | rpm verified (Wikipedia); 90 degree firing not verified |
| **F1 V8, 2.4 L (2006-13)** | flat-plane (f1technical infers it from the text, not stated) | kf 4 | 1,333 Hz at 20,000 (2006, Cosworth), 1,267 at 19,000 (2007-08 cap), 1,200 at 18,000 (2009/2010-13 cap; sources differ on the year) | Mercedes: the V8s ran in the 500-2,500 Hz band (Vice) | per-bank 4-1 | verified |
| **F1 V6 turbo-hybrid, 1.6 L (2014-)** | 120 even (90 degree V6; firing not checked) | kf 3 | 750 Hz at the 15,000 cap; 525 Hz at 10,500, where the 100 kg/h fuel flow is reached | Mercedes: 124 dB(A) in 2015, 128 dB(A) on the dyno with the 2016 wastegate pipe, against 129.5 dB(A) simulated for the V8s (Vice). Symonds: about 6 dB more expected once the MGU-H goes in 2026; the single rear-facing tailpipe sends less to the side | turbine (+MGU-H to 2025), one central tailpipe, separate wastegate pipe | verified |

### A.2 Why F1 sounds high, in numbers (D)

fF = n x RPM / 120: V12 at 17,000 RPM = 1,700 Hz; V10 at 19,000 = 1,583 Hz; V8 at 18,000 = 1,200 Hz; V6 at 12,000 =
600 Hz. The same cylinder counts at road-car speeds: an LS V8 at 6,500 = 433 Hz, an LFA V10 at 9,000 = 750 Hz, an 812 V12
at 8,500 = 850 Hz, a GT3 flat-six at 9,000 = 450 Hz. The NA eras were high because cylinders x RPM was 140,000 to 200,000.
The turbo-hybrid is lower (90,000 at 15,000 RPM, about 63,000 at 10,500 RPM). It is also muted by the turbine and MGU-H
and pointed backwards.

### A.3 Modulation rate of the "lope / burble" (D, ties A to the roughness metrics)

Every uneven pattern in the table repeats once per cycle (720 degrees), so its envelope repeats at RPM / 120 Hz. That is
5.4 Hz at 650 RPM, 6.7 Hz at 800, 16.7 Hz at 2,000, 25 Hz at 3,000 and 50 Hz at 6,000. Zwicker and Fastl's fluctuation
strength peaks at 4 Hz modulation (below about 20 Hz) and roughness at 70 Hz (about 20-300 Hz) (Siemens summary). So a
cross-plane V8's burble is heard as **lope / fluctuation at idle and as roughness / "growl" in the upper revs**. A
twin's, a UEL boxer's and an odd-fire's work the same way. The size depends on the depth of the modulation, which is what
the burble figure measures. (The cam's idle cycle-to-cycle variation is another lope source, an engine effect; see
docs/SOUND_IDLE_PHYSICS_2026-11-22.md.)

---

## B. Design-lever map

Direction is given for the attribute named. "Size" is a number only where one was measured or computed; otherwise blank.

| # | Lever | Attribute it moves | Direction | Size | Evidence |
|---|---|---|---|---|---|
| 1 | **Pulse pairing at the collector** (per-bank 4-1 / 180-degree / cross-bank paired / 8-1; on a four 1-4+2-3 against 1-2+3-4 pairs) | firing-order dominance, burble, lope | pairing that gives each pipe even spacing takes the sub-orders down, toward "exotic"; uneven pairing brings them up, toward "muscle" | 11-19 dB on the same LS3 (owner, M); repo model: per-bank 4-1 half orders 1-14 dB below the strongest, 8-4-1s 28-55 dB below (Mo) | M + Mo; Sentra (S) |
| 2 | **Crossover type and place** (none / H / X / Y-merge) | burble, "pitch" impression | joining the banks lowers the uneven orders; X said to be higher-pitched than H; Holley puts the ideal spot 8-18 in from the collectors | model about 9-10 dB off the uneven orders, +5.5 dB on order 4 (Mo). Measured: the owner's LS3 with long tubes + X kept o1 / o1.5 within 0-3 dB (M), but the F-100 302 (long tubes, 2.5 in X, chambered) at WOT pass-by had order 4 leading the sub-orders by about 13-16 dB, floor-limited (M). The two disagree; the merge alone does not decide it | L (Holley, no numbers), Mo, M (conflicting) |
| 3 | **Primary-length equality** (equal / unequal) | burble on even-fire engines (boxer rumble) | unequal lengths make arrival at the merge uneven and add half orders | Outback (UEL): o1.5 at -11 to -24 dB re o2 (M); no EL recording to compare | S (Subaru / Toyota Times) + M one side |
| 4 | **Primary length** (tuned length) | which multiple leads; high-order emphasis | a primary's half-wave resonance can lift one high order (order 9 at 885 Hz on the LS3 with 12 % shorter primaries) | Mo only | Mo, unchecked |
| 5 | **Muffler type / volume / valve** | loudness, drone, brightness | more volume and reactive chambers: quieter, darker; valve open: louder | NSX: 18 L silencer, 48 dB at 100 Hz closed against 34 dB open, main order about 25 dB(A) apart between valve states (Honda, M). Packed straight-through: little at 80 Hz (owner video A, agrees with absorption theory, D) | M + D |
| 6 | **Resonator** (Helmholtz, quarter-wave / J-pipe) | drone in one band | takes out a narrow band at its tuning | quarter wave f = c / 4L; Helmholtz w = c sqrt(S / (L_eff V)) (UKy VAC). Model: Helmholtz at two thirds of the pipe took the average drone line from 93.8 to 85.2 dB (Mo) | D + Mo |
| 7 | **Pipe length (collector to tip)** | where the drone falls in the RPM range | the open-open half wave sets the boom frequency: 1,700 ft/s / (2 x 11 ft) = 77 Hz, the reported 2,300-2,700 RPM drone of a C5 (owner video A, D) | D, matches report | D |
| 8 | **Turbocharger** | loudness, pulse sharpness, burble | mutes: about 15 dB(A) in the combustion-noise range (Honda); MGU-H takes another share (Symonds expects +6 dB when it goes) | 15 dB(A), 6 dB | S with numbers |
| 9 | **Pipe diameter** | loudness, bass | lore: bigger = deeper and louder. Model: one smaller pipe radiated less at 133 Hz (Mo) | none published | L / Mo |
| 10 | **Catalytic converter** | loudness, high band | attenuates (substrate, mat, housing paths studied by Dickey, Selamet et al. 2004) | no figure in the abstract; not verified | S |
| 11 | **Wall thickness / material** (titanium "tinny") | shell-radiated noise, "metallic" ring | thinner, less stiff shells add shell-mode noise: in COMSOL's muffler study the 0.5 mm shell had about an 18 dB TL swing at its 180 Hz mode, while 2 mm behaved like a rigid wall | no measured titanium-versus-steel sound comparison found; titanium walls can be under 1 mm (kfz-tech on an Akrapovic part) | D (simulation) / L |
| 12 | **Tip, megaphone, reverse cone** | "honk", brightness | lore only | model: megaphones in half the top designs at every slider position, no clear effect on pitch (Mo) | L / Mo |
| 13 | **Crackle on overrun** | pops | engine calibration: fuel kept on with spark retarded near zero, so it burns in the pipe (The Drive). The exhaust's part: an open pipe lets it out; a cat burns some of it | none | S; not an exhaust geometry lever |

**Measured evidence against builder lore.** Measured with numbers: 1 (owner LS3), 2 (owner LS3 and F-100, conflicting), 3
(one side only), 5 (Honda), 7 (frequency check), 8 (Honda, Mercedes / Symonds). Model only: 4, 6 (size), 9, 12. Lore or
statement only: H against X pitch, bigger pipe deeper, titanium tinny, megaphone honk, the "no more than 5 ft without a
resonator" rule, and the one maker's claim that small packed cans only kill low frequencies (the opposite of absorption
physics).

---

## C. What the exhaust cannot change, and how close a V8 gets to "F1"

Fixed by the engine: firing tone (n x RPM / 120); firing intervals (crank, V angle, pin layout); rev limit; cam overlap
and the idle lope it causes; intake sound (the LFA and NSX both tune intake sound into the cabin separately); combustion
noise; turbo muting if the engine has one.

**LS3-class 6.2 L cross-plane V8 at 6,500 RPM against an F1 V8 at 18,000 RPM (D):**

- Firing tone 433 Hz against 1,200 Hz: 12 log2(1200/433) = 17.6 semitones, 1.47 octaves.
- If the exhaust made order 8 (2 x firing, 867 Hz) the loudest line, the gap to 1,200 Hz would be 5.6 semitones; order 12
  (1,300 Hz) would sit 1.4 semitones above. But the harmonics keep their 433 Hz spacing (and 54 Hz half-order spacing if
  any burble is left). The ear assigns a complex tone the pitch of its common period even when that line is weak (the
  missing fundamental; UConn notes). So the perceived pitch stays near 433 Hz and the change is brighter, not higher.
- To put the firing tone itself at 1,200 Hz the engine would need 18,000 RPM on 8 cylinders, or 22 cylinders at 6,500 RPM
  (D; the tool's panel already says this).
- **Nearest achievable character:** `exotic_crossplane_paired` / `clean_180_v8`. Sub-orders 12-19 dB down so the
  firing-order harmonic series dominates (the Aston Martin V8 Vantage paper describes exactly this firing-order-dominated
  sound as its sporty target, S), plus brightness and loudness. With more RPM (a flat-plane 5.2 at about 8,200) it reaches
  about 550 Hz; that is also an engine change.

Twins and fours toward a V8: the reverse problem. A V8 cannot reach a twin's 136 Hz top (repo 5.2), and a four cannot
reach a V8's burble pattern unless the pairing is made uneven on purpose (Sentra 1-2 / 3-4).

---

## D. Proposed named targets

Metrics as in the tool (docs/SOUND_TARGET_2026-11-22.md section 1) plus one new one:

- **firing dominance D** = L(firing order) - max L(orders 0.5 ... kf - 0.5), dB, read at each anchor speed (the owner's
  "muscle to exotic"). Positive = firing tone leads.
- **burble** as the tool defines it: 10 log10 (sum of the powers of the orders below kf / the firing order's power).
- **order balance**: L(order) re firing for the orders listed.

Derived arithmetic for the measured targets (lines as listed in the owner's notes; unlisted lines are below the weakest
one listed, so the sums are close but not exact):

- Muscle (LS3, long tubes + X): at 928 s the orders below 4 are 1 (-2), 1.5 (0), 2 (-11), 2.5 (-13), 3 (-16) dB re the
  top line, and the firing order is at -1, so burble = 10 log10(sum) - (-1) = +3.5 dB. At 931 s it is +2.9 dB and at
  915.5 s +1.0 dB. D = -1, 0, +2 dB.
- Exotic (same LS3, cross-bank paired): at 712 s the sub-orders are 2 (-15) and about three at -17 to -23, giving burble
  about -11.8 dB, D = 15. At 668 s o2 is -19, so burble about -19 and D = 19. At 719 s o2 is -11, so about -11 and D = 11.
- RS 660 at 5,460 RPM: o0.5 -12 and o1 -4.9, so burble = -12 - (-4.9) = -7.1 dB.
- Outback at 2,585 RPM: o0.5 -38.7, o1 -33.9 and o1.5 -11.5 re o2, so burble = -11.5 dB.

Targets (numbers in the JSON; confidence H = measured on the engine type, M = OEM statement or one clip, L = derived
only):

| # | Name | Engine | Goals (summary) | Basis | Conf. |
|---|---|---|---|---|---|
| 1 | `muscle_crossplane` | cross-plane V8 | D -3..+3 dB; burble 0..+4 dB; o1 0..-3, o1.5 +1..-6, o2 -4..-11 re firing | owner LS3 | H (one car, phone audio) |
| 2 | `exotic_crossplane_paired` | cross-plane V8 | D 11..19 dB; burble -11..-20 dB; o2 -11..-19, others <= -17 | owner LS3 | H (one car) |
| 3 | `clean_180_v8` | cross-plane V8 | D >= 12 (floor-limited); o6 -6..-14, o8 -6..-13 re firing | owner LS7 clip | M |
| 4 | `muscle_to_exotic` | V8 | slider: D from -3 to +19 dB, linear; burble from +3.5 to -19 | 1 + 2 | H endpoints |
| 5 | `f1_v8_2400` (reference) | 8 cyl | firing 1,200-1,333 Hz at the top; D >= 15 (L); energy in 500-2,500 Hz | Wikipedia, f1technical, Vice | rpm H, balance L |
| 6 | `f1_v10_3000` (reference) | 10 cyl | firing 1,450-1,583 Hz at the top | Wikipedia (Ferrari V10) | rpm H |
| 7 | `f1_v12_1995` (reference) | 12 cyl | firing 1,700 Hz at the top | AMS (044) | rpm H |
| 8 | `f1_v6_turbo_hybrid` (reference) | 6 cyl turbo | firing 525-750 Hz; level 124-128 dB(A) (Mercedes' own figure, distance not given) | Wikipedia, Vice | M |
| 9 | `v10_even_72_lfa` | 10 cyl | firing 750 Hz at 9,000; strong integer multiples, octave harmonics; D >= 12 (L) | Toyota Times, Jalopnik | M |
| 10 | `v10_odd_90` | 10 cyl | order 2.5 within -6..0 dB of firing (L), firing 725 Hz at 8,700 | Audi press + D | L |
| 11 | `inline5_warble` | 5 cyl | firing order 2.5 leads; fF 292 Hz at 7,000 | Audi + D | L |
| 12 | `inline6_smooth` (also flat 6) | 6 cyl | firing order 3 leads, D >= 12 (L); GT3 450 Hz at 9,000 | Porsche + D | L |
| 13 | `boxer_rumble_uel` | flat 4 | o1.5 -11..-24, o1 -24..-35 re o2 at 1,900-3,550 RPM; burble -11..-23 | owner Outback | H |
| 14 | `twin_270_staccato` | 2 cyl, 270 / 90 V | o1.5 leads; o2.5 -3, o1 -5, o0.5 -12 dB; burble about -7 | owner RS 660 | H |
| 15 | `vtwin_45_potato` | 2 cyl, 45 V | o0.5 and o1 strong (L); intervals 315 / 405 | Hagerty + D | L |
| 16 | `rotary_clean` | 2 rotor | no half orders: D >= 15 (L); firing 300 Hz at 9,000 | Toyota Times, Mazda | M |
| 17 | `street_cap_95` (constraint) | any car < 6,000 lb GVWR | <= 95 dB(A) at 0.5 m / 45 degrees (J1169); free field 7.6 m: 95 - 23.7 = 71.3 dB(A) (D) | California VC 27151 via SEMA; ISO 5130 geometry | law H, conversion L |
| 18 | `no_drone_cruise` (constraint) | any | strongest line < 200 Hz at the cruise RPM at most 70 / 75 / 80 dB at 25 ft (the tool's presets) | no published limit found; the tool's own numbers | L |
| 19 | `turbo_muted_note` | turbo engines | expect about -15 dB(A) against NA in the combustion range; do not promise burble | Honda | M |
| 20 | `sporty_four_cylinder` | inline 4 | order 2 lower, orders 4 and 6 higher (A-weighted), less energy under 100 Hz, more in 100-450 Hz; direction only | Yang et al. 2024 | M (direction) |

Brightness (slope, share above 1 kHz) and roughness targets: no source gives these for any named character, so they are
left `null` in the JSON. The tool's slider bands (docs/SOUND_TARGET section 2, set against the model's own spread) remain
the only numbers. Yang et al. 2024 (four-cylinder, acceleration) found sportier ratings with order 2 lower and orders 4
and 6 higher in A-weighted level, less energy below 100 Hz and more in 100-450 Hz. That direction is used for
`sporty_four_cylinder`, with no dB values given in their abstract.

---

## E. Listening and auralization: making the playback transfer to the car

1. **State what the file represents.** Every played file should carry its position and level, e.g. "25 ft (7.6 m)
   behind and to the side, over asphalt, 102 dB(A) at the top", and a playback-gain note. Point-source arithmetic: 0.5 m
   to 7.5 m is -23.5 dB, to 7.6 m -23.7 dB (20 log10 ratio, D), plus up to +6 dB over hard ground at low frequency
   (coherent reflection; the tool already uses +6). Use a near-field caveat: the 0.5 m J1169 / ISO 5130 point is close to
   the tip and the extrapolation is rough.
2. **Standard positions to offer.** Stationary: ISO 5130 (and SAE J1169 / J1492 for light vehicles), microphone 0.5 m +-
   0.01 m from the tip, 45 +- 5 degrees to the flow axis, at tip height and not under 0.2 m (ISO 5130 sample). The SAE
   J1492 page would not load here; its title confirms an engine-speed sweep method; its geometry is not verified in this
   note. Drive-by: ISO 362 / UN R51, microphones 7.5 m from the lane centreline, 1.2 m high (B&K summary). Pass-by
   rendering needs propagation delay, spherical spreading, ground reflection, air absorption and Doppler. Pieren et al.
   2016 build pass-bys with time-varying filters for exactly these, with sources 0.01 m and 0.3 m above ground. Doppler
   (D): f' = f c / (c - v cos theta); at 200 km/h that is x1.193 approaching (+3.1 semitones) and x0.861 going away
   (-2.6 semitones), which also makes an F1-style "eeee-oww" partly a speed effect, not engine pitch.
3. **Device bass loss: warn, do not silently boost.** Phone and tablet micro-speakers give little below a few hundred Hz.
   Chang and Wang (2019) extended a tablet's response from 630 Hz down to 300 Hz with a port, and the stock limit sat near
   630 Hz. A V8's firing tone is 43 Hz at idle and 133 Hz at 2,000 RPM, so a phone plays only orders from about 9 (300 /
   33.3 Hz per order at 2,000 RPM, D) upward, and the "burble" orders 1-3.5 not at all. Missing-fundamental hearing keeps
   the pitch impression but the balance judgement is lost. The page should show "your speaker probably cannot play below
   about 300 Hz: burble and drone cannot be judged on it; use headphones or a full-range speaker". It should also offer a
   preview band-limited to 300 Hz so A/B on a phone is at least fair (a suggestion, not a standard). Headphones reproduce
   the low band but without body feel; equal-loudness contours (ISO 226:2003) rise steeply below 1 kHz, so the same dB
   at 50 Hz sounds much quieter than at 1 kHz. Play at a stated, realistic level, not normalised to peak.
4. **Level-matched A/B.** ITU-R BS.1116-3 (double-blind triple stimulus with hidden reference, grades 1.0-5.0) and
   BS.1534-3 (MUSHRA, hidden reference plus a 3.5 kHz low-pass anchor and a 7 kHz mid anchor, 0-100 scale) both have
   experts loudness-align the items before the test and fix playback at Lref = 78 +- 0.25 dB(A) per channel for the
   alignment signal. Listeners may adjust within 4 dB in BS.1534, but never within an item. Mixing headphones and
   speakers in one session is not allowed. About 20 listeners are often enough. For the tool: match A and B by loudness,
   not peak (the existing "A against B level-matched, RMS ratio 1.000" is RMS; loudness matching would be closer to the
   standards' intent). Hide which is which, add the recording itself as a hidden reference, and keep clips about 10-25 s.
5. **Level differences that matter.** Mercedes cited studies saying listeners struggle to notice under about 5 dB(A) and
   hear "twice as loud" at about 10 (Vice, secondhand). Honda's "audible orders" are the orders within 7 dB(A) of the
   overall cabin level (NSX paper), a useful threshold for which orders to show.

---

## Could not verify

- SAE J1492 geometry (page did not load); SAE J2825 motorcycle limits; ISO 5130 target engine speeds (sample cut off).
- Any published order-level spectrum for flat-plane V8, V12, V10 (even or odd), inline-6, flat-6, inline-5, VR6, inline-3,
  rotary, two-stroke or F1 engines (still open after pass 2; OEM statements added for LFA V10, CX-90 I6, Gold Wing flat-6). Every order balance for those rows is derived from the firing pattern (D), not
  measured.
- Harley 45 / Aprilia 60 / Ducati 90 V-twin intervals as published numbers: the 360 +- V-angle rule is derived; Motorcycle
  Mojo confirms only the 90 degree = 270 parallel equivalence.
- The flat-plane Voodoo's redline (EngineLabs: unconfirmed 8,000-8,200); the F1 V10s' 90-degree firing pattern; the
  2.4 L F1 V8's crank (inferred flat-plane); ~~whether the 18,000 RPM cap began in 2009 or 2010 (sources differ)~~
  (closed pass 2: 2009 per Honda R&D, in the FIA texts from 2011; see P2-5).
- Catalytic-converter and turbine transmission-loss numbers (abstracts without figures).
- Any measured titanium-against-steel exhaust sound comparison; megaphone / reverse-cone "honk"; X against H pitch
  (X against H partly closed pass 2: one measured V6, P2-3).
- The drone-fix size claimed in the owner's video A (3-5 dB) and the "5 ft without a resonator" rule.
- Lexus LFA's tuning authorship (Jalopnik says the exhaust supplier, not Yamaha; secondhand).
- Phone speaker limits beyond one tablet paper; no published smartphone low-frequency cut-off in Hz was found.

## Sources (opened for this note: 49 pages, 47 with usable content, listed below; 6 more refused or failed)

Owner's measurements (numbers only, no audio in the repo): scratch notes "Two exhaust videos" 2026-11-23 (LS3 x2, LS7);
`validation/outback-2004/recording_orders.json`, `validation/rs660-2026/recording_orders.json`,
`validation/f100-302/recording_orders.json` and README. Repo: docs/SOUND_TARGET_2026-11-22.md,
docs/SOUND_REALISM_2026-11-21.md, docs/research/v8_header_comparisons.md.

1. Toyota Times, "Sound" series no. 2 (Subaru boxer / CB18), https://toyotatimes.jp/en/series/sound/002.html
2. Toyota Times, "Sound" series no. 4 (Lexus LFA), https://toyotatimes.jp/en/series/sound/004_1.html
3. Toyota Times, "Sound" series no. 3 (rotary), https://toyotatimes.jp/en/series/sound/003.html
4. Audi AG, "50 years of the Audi five-cylinder", press release, 2026, https://www.audi.com/en/press-releases/50-years-of-the-audi-five-cylinder-16921
5. Audi AG, R8 engine press text, https://www.audi-mediacenter.com/en/the-fastest-production-audi-ever-the-new-audi-r8-4421/engine-4426
6. Wikipedia, "Formula One engines", https://en.wikipedia.org/wiki/Formula_One_engines
7. Wikipedia, "Ferrari V10 engine", https://en.wikipedia.org/wiki/Ferrari_V10_engine
8. f1technical, "King of Speed: Cosworth's CA 2.4l V8", https://f1technical.net/features/18858
9. Auto Motor und Sport, Ferrari Tipo 044 V12, https://www.auto-motor-und-sport.de/formel-1/ferrari-tipo-044-letzter-v12-saugmotor/
10. Autosport, "Martinelli describes 055 engine", 2005, https://www.autosport.com/f1/news/martinelli-describes-055-engine-5067950/5067950/
11. Top Gear, "F1 2013 vs F1 2014 noise", 2014, https://www.topgear.com/car-news/motorsport/f1-2013-vs-f1-2014-noise
12. P. Symonds, Autosport / GP Racing, F1 noise and the 2026 rules, 2024, https://www.autosport.com/f1/news/why-fans-experience-of-f1-noise-is-unlikely-to-change-much-with-2026-rules/10644915/
13. Vice, "F1 struggles to make more noise, literally", 2016 (Mercedes figures), https://www.vice.com/en/article/f1-struggles-to-make-more-noiseliterally
14. Ferrari, 812 Superfast press release, https://corporate.ferrari.com/en/ferrari-812-superfast-new-extreme-performance-v12-berlinetta
15. Porsche, 911 GT3 press kit, powertrain, https://newsroom.porsche.com/en/press-kits/911-GT3/Powertrain-and-performance.html
16. H. Kinoshita et al., "New Rotary Engine RENESIS", Mazda Technical Review 21, 2003, https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2003/files/2003_no002.pdf
17. Jalopnik, "The physics that makes the Lexus LFA's exhaust note so special", https://www.jalopnik.com/2070065/lexus-lfa-exhaust-note-physics/
18. EngineLabs, "Ford offers just a little insight into the GT350's new 5.2L V8", 2014, https://www.enginelabs.com/news/ford-offers-just-a-little-insight-into-the-gt350s-new-5-2l-v8/
19. P. Hiscutt, S. Ishikawa, "Development of Exhaust Sound Quality on Aston Martin V8 Vantage", SAE 2008-01-0895, https://saemobilus.sae.org/articles/development-exhaust-sound-quality-aston-martin-v8-vantage-2008-01-0895
20. D. M. Manner, R. A. Miller, "Buick's New Even Firing 90 V-6 Engine", SAE 770821, 1977, https://saemobilus.sae.org/papers/buicks-new-even-firing-90-v-6-engine-770821
21. S. Eich, J. Cox, H. Yanagase, "Development of Sports Car Sound for Hybrid Super Sports Cars", Honda R&D Technical Review 29-1, 2017, https://global.honda/jp/technical-review/PDF/029-1/29-1_74.pdf
22. L. Yang et al., "Study on sporty exhaust sound of economical vehicle under acceleration", JLFNVAC 43, 2024, https://doaj.org/article/09cc153121194c9ba1235603dee81331
23. A. Ulz et al., "Investigations on the Sound Quality of Engines with Low Cylinder Numbers", SAE 2014-01-2041, https://saemobilus.sae.org/papers/investigations-sound-quality-engines-low-cylinder-numbers-2014-01-2041
24. H. Tiikoja et al., "Sound Transmission in Automotive Turbochargers", SAE 2011-01-1525, https://saemobilus.sae.org/papers/sound-transmission-automotive-turbochargers-2011-01-1525
25. N. S. Dickey, A. Selamet et al., "Acoustic Characteristics of Automotive Catalytic Converter Assemblies", SAE 2004-01-1002, https://saemobilus.sae.org/papers/acoustic-characteristics-automotive-catalytic-converter-assemblies-2004-01-1002
26. L. Fagerberg, COMSOL blog, "Evaluating the effect of shell thickness on muffler performance", 2017, https://www.comsol.com/blogs/evaluating-the-effect-of-shell-thickness-on-muffler-performance
27. kfz-tech.de, steel against titanium exhausts, https://www.kfz-tech.de/Engl/Buchprojekte/Abgas/StahlvsTitan.htm
28. Holley, "X-pipe vs H-pipe exhaust: which is better?", 2024, https://www.holley.com/blog/post/x-pipe_vs_h-pipe_exhaust_which_is_better_/
29. C. Jacobs, The Drive, five exhaust setups on a Sentra SE-R Spec V, 2024, https://www.thedrive.com/news/owner-fabs-five-different-exhaust-setups-for-his-car-so-you-can-hear-the-change
30. K. Menon, Low Offset, 4-1 against 4-2-1, 2021, https://low-offset.com/workshop/4-2-1-headers-vs-4-1-headers
31. Hagerty, "Why does a Harley V-twin sound like that?", https://www.hagerty.com/media/?p=158334
32. Motorcycle Mojo, "Crankshafts and firing orders", 2014, https://motorcyclemojo.com/2014/09/crankshafts-and-firing-orders/
33. Wikiwand (Wikipedia mirror), "Firing order", https://wikiwand.com/en/articles/Firing_order
34. Wikiwand (Wikipedia mirror), "VR6 engine", https://www.wikiwand.com/en/VR6_engine
35. Wikipedia, "Expansion chamber", https://en.wikipedia.org/wiki/Expansion_chamber
36. C. Rosales, The Drive, "Why your burble tune is bad", 2022, https://www.thedrive.com/guides-and-gear/why-your-burble-tune-is-bad
37. University of Kentucky Vibro-Acoustics Consortium, "Muffler and silencer design", 2020, https://vac.engr.uky.edu/sites/vac/files/Webinars/06_VAC_Muffler_Design.pdf
38. ISO 5130:2019 sample pages (stationary sound), https://cdn.standards.iteh.ai/samples/74081/c03986132a2745d3a9b8cd5b67b90b79/ISO-5130-2019.pdf
39. Bruel & Kjaer, pass-by noise regulations, https://www.bksv.com/knowledge/blog/sound/pass-by-noise-regulations
40. SEMA, "Fact vs fiction: California's new exhaust noise law", 2019, https://www.sema.org/news-media/enews/2019/02/fact-vs-fiction-explaining-californias-new-exhaust-noise-law
41. ITU-R BS.1534-3 (2015), https://www.itu.int/dms_pubrec/itu-r/rec/bs/R-REC-BS.1534-3-201510-I!!PDF-E.pdf
42. ITU-R BS.1116-3 (2015), https://www.itu.int/dms_pubrec/itu-r/rec/bs/R-REC-BS.1116-3-201502-I!!PDF-E.pdf
43. R. Pieren, T. Butler, K. Heutschi, "Auralization of accelerating passenger cars using spectral modeling synthesis", Applied Sciences 6(1) 5, 2016, https://www.mdpi.com/2076-3417/6/1/5
44. J. R. Chang, C. N. Wang, "Bass extension of microspeaker system on mobile device", Journal of Mechanics 35(4), 2019, https://www.cambridge.org/core/journals/journal-of-mechanics/article/bass-extension-of-microspeaker-system-on-mobile-device/2F765A1986D3D93F3D8A365ACC4C8A7A
45. Siemens, "Sound modulation metrics: fluctuation strength and roughness", https://community.sw.siemens.com/articles/en_US/Knowledge/sound-modulation-metrics-fluctuation-strength-and-roughness
46. UConn physics notes, "Complex tones, Fourier analysis and the missing fundamental", https://www.phys.uconn.edu/~gibson/Notes/Section7_4/Sec7_4.htm
47. SengpielAudio, ISO 226:2003 equal-loudness summary, https://www.SengpielAudio.com/Acoustics226-2003.pdf (no tabulated values given)

Opened with no usable content: SAE J1492 standard page (empty), GSMArena speaker test (no Hz figures). Refused or failed:
Wikipedia "Firing order" and "V10" (not on the allowlist), Burns Stainless 180-degree article (not on the allowlist),
f1-fansite (site error), BMW press (redirect), kfz-tech V6 (redirect). No video site was fetched.

---

## Follow-up 2026-11-23 pass 2

Reading and writing only; no solver or sound runs. About 45 web searches and 60 page fetches. Tags as in the first pass
(**M** measured, **S** statement without numbers, **D** derived with arithmetic shown, **L** lore) plus **J** = a
number from a listening (jury) study, and **P** = a patent or maker's claim. New data files:
`validation/target-sounds/measured/jury_metrics.json`, `.../measured/exhaust_only_character_changes.json`,
`.../measured/f1_regulations.json` (README in that folder); `targets_draft.json` updated (every goal now carries a
`number_basis` tag; 4 new targets; a `scoring_rules` block).

### Summary for the fabricator (this pass)

The short version: nobody has published order-level tables of exhaust sound for flat-plane V8, V10, V12, inline-5,
inline-6, flat-6, VR6, triples or rotaries in an open source I could reach. Those rows stay derived from the firing
pattern. What this pass did find is (a) listening-test numbers that tell the tool how big a change has to be before
anyone hears it or calls it "sporty", (b) four more measured or OEM-published cases of changing an engine's character
with the exhaust alone, and (c) the F1 rule texts that fix the rev caps.

| # | Change | Kind | Why (evidence) | Effort |
|---|---|---|---|---|
| T1 | **Score in steps people can hear.** Treat 2 dB as the smallest level change an expert notices, 5 dB as "most people hardly notice", 6-7 dB departure from the rpm trend as "boom". Ignore smaller differences in the target search. | rule change | Mazda 2020 (2 dB detectable by expert drivers, J); Cerrato 2009 (boom > 6-7 dB from the mean, S with number); first pass (Vice: 5 dB). | S |
| T2 | **"Power" score from three things that trade 1 : 1 : 1**: +4 dB overall, one more audible harmonic, or the energy centre 50 Hz lower each raise perceived force by the same one point. | new feature | Mazda Technical Review 37, 2020: regression, R² 0.835, 10 listeners (J). One study, synthetic sounds; use as a starting weight. | S |
| T3 | **Lope / pulse window**: a half-order beat is heard as "pulse" only while its rate is 30 Hz or less; one maker found 25 Hz the best feel for a single. Show the rpm range over which the beat (RPM / 120 Hz) stays under 30 Hz, i.e. up to 3,600 RPM. | new check | Honda Gold Wing 2018 (≤ 30 Hz, S with number); Honda CB350 2022 (25 Hz best of 12.5/25/50/100, 3 testers, J). Arithmetic D: 30 Hz × 120 = 3,600 RPM. | S |
| T4 | **Offer "sporty" and "refined" as separate targets, never one scale.** Listeners split by market: sporty preferred by 59 % (Japan), 43 % (US), 0 % (Germany, 86 % chose luxury). Drivers react 74 % more than passengers to level changes in sportiness. | rule change | Honda R&D 2002 (21 cars, J); Kim & Altinsoy 2021 (15 listeners, J). | S |
| T5 | **New validation case: an even-fire flat six made "lumpier" by exhaust alone.** Honda narrowed the inner pipes of cylinders 2 and 3 only, by 20 % in area: a 0.5-order beat appeared (16 Hz at 2,000 RPM), "pulse feeling" +2.5 and "deepness" +1.2 points on their scale. Helmholtz chamber retuned from about 150 to 350 Hz so the < 200 Hz band is not damped. | new data + new check | Honda R&D Technical Review 30-2, 2018 (M for the frequencies and the points; no dB in text). The reverse of the V8 "exotic" move, and proof that per-cylinder pipe area is a lever, not only length. | M |
| T6 | **Half-order control inside the muffler**: matching path lengths inside a V6 muffler cut order 1.5 by 15-25 dB(A) at part throttle and 10-15 dB(A) at full throttle (1,500-3,300 RPM) against a conventional muffler; sizing it the other way raises it for "sport". | new data | US patent 11,391,195 (P). Same physics as the Selamet Y-pipe (gaspath pass 2), at a place a cat-back can reach. | M |
| T7 | **H against X: one measured car.** On a 330 hp V6, the H-pipe put the exterior full-load 1/3-octave peak at 630 Hz where the X and Y gave 2 kHz, and was 1.0 dB(A) louder than the Y (77.4 against 76.4). At idle the H was 3.3 dB(A) louder outside (55.3 against 52.0). | new data | Kang & Yang 2019 (M; microphone position not stated, one car). Supports "H deeper" in direction only. | S |
| T8 | **Shell construction is a small lever on level**: four muffler shells on one truck, best to worst 0.6 dB(A) pass-by; the thin single shell added booming shell noise. No titanium-against-steel test found. | new data | Biswas SAE 2020-28-0478 (M, abstract). | – |
| T9 | **F1 caps fixed from the rule text**: 2007-08 19,000 RPM (FIA 2008 art. 5.1.3); 18,000 RPM in the 2011 and 2013 texts, from 2009 per Honda R&D. 2006 engines reached about 20,000. The rules set 90° V8, 2,400 cc, 106.5 mm (4.193 in) bore spacing, and no crank layout. | corrects data | FIA technical regulations (verified); Honda R&D F1 special 2009. | S |
| T10 | **4-1 against 4-2-1 high band**: a 4-1 collector was about 8 dB louder above 4 kHz than a 4-2-1 (flow noise at the merge); port shaping and a mesh cut 5-6 dB. | new data | Honda R&D Technical Review 17-2, 2005 (M). Use for the "brightness" score of 4-1 merges. | S |

**Targets that remain derived** (order balance from the firing pattern only): flat-plane V8, V10 even and odd, V12,
inline-5, inline-6 / flat-6 (dominance number), VR6, V6 60°, inline-3, V-twin 45° and 60°, rotary, all F1 references
for balance. Gained OEM statements (not levels): LFA V10, CX-90 inline-6, Gold Wing flat-6 (below).

### P2-1. Measured order content by engine type (gap 1): what was found

No open order-level table was found for the rows in A.1 marked D. What was found, by engine:

- **V10 even (Lexus LFA)** (S with numbers): Yamaha states the intake sound has a harmonic structure centred on 250 Hz
  at about 3,000 RPM and 500 Hz at about 6,000 RPM, calls it the primary combustion tone, and confirms the even firing
  interval. D: 10 × 3,000 / 120 = 250 Hz, so the centre is the firing order 5. A cabin side duct was tuned to a 500 Hz
  resonance. This is intake sound; Yamaha's release says nothing about the exhaust.
- **Inline-6 (Mazda CX-90, 2023)** (S): the sound pressure peaks near 100 Hz but the pitch people hear sits in
  300-400 Hz; order 3 is the base of the rising-pitch target with 6, 9 and 12; orders 6.5 and 7 are excited in the
  mid-torque range and their balance against the half orders is checked; targets set for orders 1 to 13. No dB values.
  So even a smooth six has half orders the OEM tunes; `inline6_smooth`'s "no lower orders" is idealised.
- **Flat-6 (Honda Gold Wing, 2018)** (M): order 3 at 100 Hz at 2,000 RPM; idle 730 RPM. See P2-4.
- **V6 / I6 with an equal Y** (S): Ford (Pang, Rebandt, Qatu 2003): an equal-length Y keeps the firing order and its
  harmonics and suppresses half orders; for a six the 3rd and 6th dominate; the half orders grow with the branch length
  difference. Selamet et al. 2004 (gaspath pass 2) gives the numbers: tailpipe order 1.5 at 0.5 m, 45°, WOT 95.5-101 dB
  unequal against 73.5-86.5 dB equalised, 2,000-4,500 RPM (read from figure ±2 dB).
- **V6 sedan, ISO 5130 position** (M, no levels in text): Jung et al. 2015 found orders 1.5 and 4.5 beside the main
  order 3 at 0.5 m / 45°, 2,000-4,000 RPM.
- **Inline-3 and inline-4, interior, 77 cars** (M, no levels in text): Ulz 2014: dominant orders 1.5, 3, 4.5, 6, 7.5
  (three) and 2, 4, 6, 8 (four); listeners' main discriminating word between them was "bass-heavy".
- **Single against twin motorcycle** (M): Lu & Jen 2014: a 400 cc single's main orders 0.5, 1, 1.5, 2 against the
  twin's 1, 2, 3; the single was "too low at the lower integer orders and too high at the half orders"; the target was
  +6 to +10 dB on orders 1 and 2. Exhaust microphone 0.5 m, 45°.
- **F1 V8**: FIA estimate about 145 dB for 2013 and about 134 dB for 2014 (RaceFans 2014), no distance or weighting
  given. Not comparable with Mercedes' 129.5 dB(A) simulated / 124-128 dB(A) measured (Vice, first pass). No spectrum.

### P2-2. Listening-test numbers for "sporty / powerful / refined / rumbly" (gap 2)

| Finding | Number | Engine / test | Source | Tag |
|---|---|---|---|---|
| Perceived force +1 point = | +4 dB, or +1 harmonic, or centre 50 Hz lower | synthetic engine sounds, 10 listeners, R² 0.835 (frequency count alone R 0.848) | Mazda TR 37, 2020 | J |
| Smallest change expert drivers detect | 2 dB | same | Mazda 2020 | J |
| Sound lag judged "not delayed" / "late" | 0.4 s / 0.8 s (over 1 s clearly delayed) | 5 expert drivers | Mazda 2020 | J |
| "Linearity index" target | ratio of pedal change to level change = 1 | design goal | Mazda 2020 | S |
| Boom | level departs > 6-7 dB from its mean / trend | review | Cerrato 2009 | S |
| Integer vs half orders 200-800 Hz | balance gives "sporty, aggressive"; the difference drives roughness | review | Cerrato 2009 | S |
| Louder at equal everything else | sportier, less comfortable; 122 sone sample beat 67 and 98 sone | 10 sounds (I4, V6, diesel), 101 listeners, art. head 2 m behind, levels equalised at 3,500 RPM | Krüger, Castor, Müller 2004 | J |
| Order 3 rising +5 dB per 1,000 RPM (from 102 dB at 1,000) | this variant (122 sone) was rated sportier than the 67 and 98 sone sounds; the comparison with its own original is not stated in the text read | V6 variant B1 | Krüger 2004 | J |
| Order 4.5 added to dominant 3 | sportier, less comfortable | V6 | Krüger 2004 | J |
| Orders 4 and 6 dominant (I4 variant, +10 dB) | more comfort, less sporty | I4 turbo | Krüger 2004 | J |
| Orders 2 lower, 4 and 6 higher | sportier (+0.63 points after a muffler change) | I4 economy car | Yang 2024 (abstract) | J |
| Sharpness | high sharpness lowered comfort, did not add sportiness; negative correlation with sportiness | I4 / V6; V6 sedan | Krüger 2004; Jung 2015 | J |
| Roughness range in real exhaust sounds | 0.12-0.16 asper, too narrow to rank | 10 sounds | Krüger 2004 | M |
| Harmonics "fused" with the tone | about 3-7 dB below the fundamental heard as one harmonious tone; louder (level 4 of 4) heard as a separate tone | V6 sedan, 30 listeners | Jung et al. 2015 | J (threshold wording ambiguous) |
| Orders that read as | 3.5, 4, 4.5, 5 consecutive: rough / sporty; 2, 3, 4: power; 4, 6, 8: sharp; 3, 6, 9, 12 on a four: "six-cylinder" | design practice, four-cylinder example | Orange & Boussard 2012 | S |
| Hyundai I4 sports sedan | main order emphasised below 2,500 RPM, half orders raised above; Preference = 4.601 + 1.101 × Powerfulness + 0.447 × Comfort (R² 0.96, 7 cars) | interior, ASD | Kim, Jo, Kim, Park (Hyundai) | J |
| Market split | sporty preferred: Japan 59 %, US 43 %, Germany 0 % (86 % luxury) | 21 cars, 3-8 cyl, interior | Noumura & Yoshida, Honda 2002 | J |
| Driver vs passenger | drivers 74 % more sensitive to level for sportiness; passengers more annoyed by 11-24 points (0-100) | 6-cyl 370 PS sedan, 74 dB(A) ±3 dB steps, 15 listeners | Kim & Altinsoy 2021 | J |
| Pulse perceived | amplitude fluctuation ≤ 30 Hz | flat-6 | Honda 2018 | S |
| Best 0.5-order feel | 25 Hz (of 12.5, 25, 50, 100 Hz) | single, 3 testers | Honda 2022 | J |
| In-car "sportiness" follows the car | road vs lab ratings R 0.82, R 0.97 after correcting for weight/power | 12 cars, 22 + 31 + 32 listeners | Ishii, Yamashita, Brandl et al., Honda/AVL 2001 | J |
| Motorcycle single to twin-like | +6 to +10 dB on orders 1 and 2 | 400 cc single | Lu & Jen 2014 | target |
| Order decay ratio (ODR) | fit a line through the target order and its next two multiples (I4: 2, 4, 6; V6: 3, 6, 9); ODR = |slope| × target order | definition | Lee & Lee, Inter-Noise 2019 | S |

**Conflict kept open.** Yang 2024 (orders 4 and 6 up = sportier on a four) and Krüger 2004 (orders 4 and 6 up = more
comfort, less sporty on a four) disagree. Different cars, positions and juries. `sporty_four_cylinder` stays
direction-only and its confidence is lowered to low.

**Proposed scoring rules** (in the JSON as `scoring_rules`): (1) dead band: ignore level differences under 2 dB above
1 kHz and under 5 dB below 200 Hz (with the first pass's Bavonese figures); (2) boom flag at a 6 dB departure from a
straight-line fit of level against RPM; (3) "power" = harmonic count within 7 dB of the firing order, level, and
spectral centre, equal weights per Mazda's trade; (4) lope window: report the RPM range where RPM / 120 ≤ 30 Hz; (5)
sharpness as a penalty only, never a reward; (6) never merge "sporty" and "refined" into one slider.

### P2-3. Character claims (gap 3)

- **Titanium against steel**: still no measured comparison. The only measured shell result (Biswas 2020): four shell
  designs on one truck muffler, 0.6 dB(A) pass-by between best and worst; the thinner single shell produced booming
  shell noise. So shell effects are real but small in level; the "tinny" claim stays L. (Vendor pages found in search
  were not used.)
- **H against X pitch**: Kang & Yang 2019 (V6, 95.5 × 86.0 mm = 3.76 × 3.39 in bore × stroke, 330 hp at 7,000 RPM):
  full-load exterior dominant 1/3-octave band 630 Hz with the H, 2 kHz with the X and the Y; interior 160 Hz for all;
  idle exterior 31.5 Hz (X, H) and 40 Hz (Y). Levels in the table of P2-4 below. One car, microphone position not
  stated, so the direction "H darker" is supported once, not proven. Backpressure rose least with the X at the second
  sensor (0.40 to 1.72 kPa, 0.058 to 0.249 psi).
- **Maker statements on crossovers** (P): Porsche (Cayenne GTS coupé V8) keeps the banks fully separate because each
  cross-talk point damps the sound. US 10,605,133 (EP priority 2015, V8 biturbo): a valved X-junction; open, it lets
  lower orders (1.5, 2) and the whole-engine firing order through; separate tracts sound higher-pitched; the patent's
  figure captions contradict each other, so only the direction is kept.
- **Tip, megaphone, tailpipe length, diameter**: no measured spectrum found. Idrees 2023 (1-D parametric study): pipe
  resonances fall with length; diameter and bends had no significant effect on the spectrum (Mo-type, not a car). The
  "honk" claim stays L.
- **Resonator (J-pipe) beyond the drone band** (D): a closed quarter-wave branch of length L stops f = (2n - 1) c / 4L,
  so a branch tuned to an 80 Hz drone at c = 500 m/s (L = 1.56 m, 61.5 in) also notches 240, 400 and 560 Hz. At
  2,000 RPM on a V8 those are orders 7.2, 12 and 16.8 (33.3 Hz per order): it trims the "growl" band too. With
  c = 343 m/s (cold) L = 1.07 m (42.2 in). Textbook arithmetic, no measured exhaust case found.

### P2-4. Changing character with the exhaust alone (gap 5)

All in `measured/exhaust_only_character_changes.json`.

| Case | Change | Effect | Tag |
|---|---|---|---|
| GM 4.3 L even-fire V6 (Selamet et al. 2004) | Y-pipe branches equalised (540 mm / 21.25 in difference removed) | tailpipe order 1.5 down 5-25 dB, fundamental unchanged, power unchanged | M (already in gaspath) |
| Honda Gold Wing 1,833 cc flat-6 (2018) | inner pipe area of cylinders 2 and 3 only cut 20 %; resonator 150 → 350 Hz (3 mm / 0.118 in holes at 5 mm / 0.197 in pitch, 2.57 L / 157 in³, neck 26 × 100 mm / 1.02 × 3.94 in, was 40.7 × 171 mm / 1.60 × 6.73 in); two tailpipes | a 0.5-order beat (16 Hz at 2,000 RPM, below 30 Hz up to 3,600 RPM); pulse feeling +2.5, deepness +1.2 points | M |
| V6 muffler, US 11,391,195 | path lengths matched inside the muffler, (LP1 - LP2) ≈ (L2 + L3) - L1 | order 1.5 down 15-25 dB(A) part throttle, 10-15 dB(A) WOT, 1,500-3,300 RPM; reversed sizing raises it | P |
| V6, valved Y (US 10,161,287, Korean priority 2016) | valve selects confluence point | "rough, 3-cylinder-like" at ≤ 750 RPM or ≥ 3,000 RPM with ≥ 75 % load; "quiet, 6-cylinder-like" at 750-3,000 RPM below 50 % load | P |
| 330 hp V6, Y / X / H (Kang & Yang 2019) | junction type | exterior idle 52.0 / - / 55.3 dB(A) (Y / X / H: X idle not in the summary), exterior full output 76.4 / - / 77.4 dB(A); dominant band 2 kHz / 2 kHz / 630 Hz | M |
| Flat-plane 4.0 L V8 (Mercedes WO2025168533, via CarBuzz 2025; patent not opened) | firing 1-5-4-8-3-7-2-6; pulses paired 1+3, 2+5, 6+8, 7+4 into two turbo groups (1, 2, 3, 5) and (4, 6, 7, 8) | D: each group fires at 90-270-180-180° (and 90-180-180-270°), uneven like a cross-plane bank but not the same pattern: an ideal equal-pulse train gives sub-orders 0.5-3.5 at -6 to -14 dB re order 4 including integer orders 1, 2, 3, where a cross-plane bank (90-180-270-180) gives only half orders, at -3.7 to -11.4 dB. Arithmetic in the JSON | P + D |
| 4-cylinder 4-1 vs 4-2-1 (Honda 2005) | collector type | 4-1 about 8 dB louder above 4 kHz | M |
| Owner LS3 (first pass) | cross-bank paired header vs long tubes + X | firing dominance 11-19 dB vs -3..+3 dB | M |

No published V8 measurement with numbers was found for 180° headers, 8-into-1 or flat-plane conversions; the owner's
LS3 / LS7 readings remain the only V8 numbers. No new file was added under `v8-video-2026` style signatures for that
reason; the cases above go in `measured/` instead.

**Note on `muscle_crossplane` (no number changed).** docs/SOUND_VIDEO_CHECK_2026-11-23.md re-read the same clip and
favours "reading B", under which the lines called orders 1, 1.5, 2 here are orders 2, 3, 4 at 2,700-2,900 RPM. The
firing dominance and burble figures (sub-orders about as loud as the firing order) hold under both readings; the order
keys in `order_balance_dB_re_firing` may be off by a factor of two. The JSON carries this as a note.

### P2-5. F1 facts (gap 4)

| Item | Value | Source | Tag |
|---|---|---|---|
| 2008 (and 2007) rev cap | 19,000 RPM, art. 5.1.3 | FIA 2008 F1 technical regulations (22 Feb 2008) | verified |
| 2009 rules as first published | 19,000 RPM (editions of 22 Dec 2006 and 11 Jul 2008) | FIA | verified |
| 18,000 RPM cap | in the 30 Jun 2011 and 25 Sep 2012 (2013) texts; "from 2009" per Honda | FIA; Tanaka, Honda R&D F1 special 2009 | verified; the 2009 start rests on Honda (the amending text was not opened) |
| 2006 peak | about 20,000 RPM (Honda); Cosworth 20,000 in testing, most over 19,000 (Autosport) | Honda 2009; Autosport 2006 | verified |
| 2.4 L V8 layout | 8 cylinders, 90° V, 2,400 cc, bore spacing 106.5 ± 0.2 mm (4.193 in) | FIA 2008 art. 5.1.5, 5.3.2 | verified |
| Crank | rules require iron-based alloy and no welding between the main journals; no plane is prescribed | FIA 2013 art. 5.17.4 | verified (flat-plane still unverified) |
| Exhaust | no variable geometry (2008-09); at most two exits (2011); two rearward-facing tailpipes (2013) | FIA | verified |
| 3.0 L era | 3,000 cc; rev limits only "significantly above" the power peak (2000 art. 5.10). Max cylinders: the 2000 text as read says 12, Honda says 10 from 2000 | FIA 2000; Honda 2009 | conflict, not resolved |
| F1 levels | about 145 dB (2013 V8) and 134 dB (2014 V6), FIA estimates, no distance | RaceFans 2014 | S, unusable for a target |

Corrections to A.1 (no earlier text rewritten): the F1 V8 row's "1,200 at 18,000 (2009/2010-13 cap; sources differ on
the year)" → 2009-13 per Honda, confirmed in the 2011 and 2013 rule texts. The 4-into-1 per-bank lengths and any
measured F1 spectrum were not found.

### P2-6. Section D after this pass

| # | Name | Change this pass | Basis now | Conf. |
|---|---|---|---|---|
| 1-4 | V8 muscle / exotic / 180 / slider | note on order keys (P2-4) | M (owner) | unchanged |
| 5 | `f1_v8_2400` | caps from FIA text; 2009 start per Honda | rpm verified; balance D | rpm high, balance low |
| 6 | `f1_v10_3000` | rev limits unregulated in 2000 text | rpm M (Wikipedia, first pass) | unchanged |
| 8 | `f1_v6_turbo_hybrid` | FIA 134 dB estimate added as context | S | unchanged |
| 9 | `v10_even_72_lfa` | even firing and 250 / 500 Hz centres verified (Yamaha, intake) | S with numbers; D for dominance | medium (was medium/low) |
| 12 | `inline6_smooth` | Mazda: half orders 6.5 / 7 are tuned even on a six; perceived pitch 300-400 Hz | D + S | low |
| 19 | `turbo_muted_note` | unchanged (pass-1 correction stands) | unsupported | - |
| 20 | `sporty_four_cylinder` | conflict with Krüger 2004 | J (conflicting) | low (was medium) |
| 21 | **`v6_even_equal_y`** (new) | tailpipe order 1.5 14-23 dB below the unequal case at 2,000-4,500 RPM (D from the figure readings); fundamental unchanged | M (Selamet) | high (one engine) |
| 22 | **`flat6_pulse_added`** (new) | add a 0.5-order beat ≤ 30 Hz by narrowing two cylinders' pipes | M (Honda) | medium |
| 23 | **`v6_sporty_half_order`** (new) | order 4.5 present beside dominant 3, sharpness not raised | J (Krüger) | medium (direction) |
| 24 | **`lope_window`** (new, check) | beat rate RPM / 120 ≤ 30 Hz for "pulse" | S (Honda) + D | medium |

Still derived (no measured levels): 6, 7, 10, 11, 12 (dominance), 15, 16, and the balance part of 5 and 9.

### P2-7. Could not find or verify (this pass)

- Any open measured order-level table for flat-plane V8, V10, V12, inline-5, inline-6, flat-6, VR6, inline-3, 45°/60°
  V-twin or rotary exhaust sound. SAE / ATZ / JSAE papers that likely hold them were abstract-only: Aston Martin V8
  Vantage 2008-01-0895, Tenneco three-cylinder ATZ 2010, Yan et al. 2019 (Proc. IMechE D, site error), Tata 2024-26-0207,
  Tanaka et al. 2014-32-0121, Hirakawa et al. 978459, Kwon et al. 2018, Park & Kang 2020, Lee et al. 2020.
- Yang 2024 full text (publisher not on the allowlist); Chalmers thesis on shell noise (fetch failed); Ulz 2014 per-group
  values (tables not in the extracted text).
- F1: crank plane of the 2.4 L V8s; 72° firing of the 3.0 L V10s; per-bank 4-1 / 5-1 / 6-1 lengths; any spectrum; any
  level with distance. The FIA amendment that moved 2009 to 18,000 RPM. The 2000 cylinder-count conflict.
- Titanium vs steel radiated sound; megaphone / tip "honk"; tip diameter; measured J-pipe effect above the drone band.
- Wikipedia "V10 engine" (refused in pass 1; not re-tried through mirrors).

### P2-8. Sources opened this pass (usable content)

1. Y. Hattori et al., "Development of engine sound with information that a person gets from sound...", Mazda Technical Review 37, 2020, https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2020/files/2020_no008.pdf
2. Y. Hattori et al., "Engine sound development for CX-90", Mazda Technical Review 40, 2023, https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2023/files/2023_no005.pdf
3. I. S. Jung et al., "A study on sound quality of exhaust tail-pipe noise of vehicle", Trans. KSNVE 25(2), 2015, https://koreascience.or.kr/article/JAKO201507158233997.pdf
4. J. Krüger, F. Castor, A. Müller, "Psychoacoustic investigation on sport sound of automotive tailpipe noise", CFA/DAGA 2004, https://pub.dega-akustik.de/DAGA_1999-2008/data/articles/001540.pdf
5. F. Orange, P. Boussard, "Vehicle engine sound design", KSNVE 2012, https://www.koreascience.or.kr/article/CFKO201230533382282.pdf
6. K. Noumura, J. Yoshida, "Quantification of luxury and sporty car interior sounds...", Honda R&D Technical Review 14-1, 2002, https://global.honda/jp/technical-review/PDF/014-1/014-1_237.pdf
7. N. Cerrato, "Automotive sound quality: powertrain, road and wind noise", Sound & Vibration, April 2009, http://www.sandv.com/downloads/0904cerr.pdf
8. S. M. Lee, S. K. Lee, "Active design of a target sound...", Inter-Noise 2019, https://www.sea-acustica.es/INTERNOISE_2019/Fchrs/Proceedings/1928.pdf
9. M.-H. Lu, M. U. Jen, "Target setting and source contribution for sound quality of a motorcycle", Inter-Noise 2014, https://www.acoustics.asn.au/conference_proceedings/INTERNOISE2014/papers/p70.pdf
10. H. Yokota et al., "Development of horizontally-opposed six-cylinder engine for 2018 Gold Wing", Honda R&D Technical Review 30-2, 2018, https://global.honda/jp/technical-review/PDF/030-2/30-2_15.pdf
11. K. Yamamoto et al., "Development of 2020 H'ness CB350", Honda R&D Technical Review 34-1, 2022, https://global.honda/en/technical-review/PDF/034-1/34-1_10e.pdf
12. H. Oouchi, M. Aguro, T. Hisanaga, "Research of low heat-mass 4 in 1 exhaust manifold noise reduction technology", Honda R&D Technical Review 17-2, 2005, https://global.honda/jp/technical-review/PDF/017-2/017-2_84.pdf
13. Y. Ishii, T. Yamashita, F. K. Brandl et al., "Development of a new software for objective evaluation of interior sound of sports cars", Honda R&D Technical Review 13-1, 2001, https://global.honda/jp/technical-review/PDF/013-1/013-1_131.pdf
14. S. Kim, M. E. Altinsoy, "Annoyance and sportiness perception of the acceleration sound by the driver and passengers", J. Acoust. Soc. Korea 40(6), 2021, https://koreascience.kr/article/JAKO202105360045766.pdf
15. S. Kim, E. Jo, J. Kim, D. C. Park (Hyundai), "Development of driving sound quality using active sound design based on emotional preference", KSNVE proceedings, https://koreascience.kr/article/CFKO201431749164573.pdf
16. I.-S. Kang, S.-M. Yang, "Influence of back pressure of an exhaust system on quietness at low-speed rotation", J. KSMPE 18(6), 2019, https://koreascience.kr/article/JAKO201924155913316.pdf
17. A. Ulz, "Untersuchung der Klangcharakteristik von Fahrzeugen mit Motoren kleiner Zylinderzahlen", MSc thesis, KUG / TU Graz, 2014, https://phaidra.kug.ac.at/api/object/o:61527/download
18. Yamaha Corporation, "Yamaha creates acoustic design for engine of the Lexus LFA", 2009, https://archive.yamaha.com/en/news_release/2009/20091021.html
19. Toyota Times, "Sound" series no. 5 (Lexus LC500), https://toyotatimes.jp/en/series/sound/005.html
20. Porsche Christophorus 396, "Getrennte Tonleitern", 2020, https://newsroom.porsche.com/christophorus/de/2020/396/technology.html
21. US 10,605,133, exhaust system for an internal combustion automotive engine (EP priority 2015), https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10605133
22. US 11,391,195, exhaust system and muffler, https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11391195
23. US 10,161,287, exhaust pipe structure having variable confluence portion (KR priority 2016), https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/10161287
24. E. Williams, CarBuzz, "Mercedes-Benz engine patent showcases flat-plane crank V8 that sounds like a cross-plane", 2025, https://carbuzz.com/mercedes-benz-flat-plane-v8-cross-plane-noise-patent/
25. S. Biswas, "Experimental investigation of effect of shell design on noise quality and performance of automotive exhaust muffler", SAE 2020-28-0478 (abstract), https://saemobilus.sae.org/papers/experimental-investigation-effect-shell-design-noise-quality-performance-automotive-exhaust-muffler-2020-28-0478
26. J. Pang, R. Rebandt, M. Qatu, "Influence of vehicle exhaust Y-pipe on tailpipe noise", SAE 2003-01-1657 (abstract), https://saemobilus.sae.org/content/2003-01-1657
27. M. D. Idrees, "Acoustic analysis of engine exhaust ducts", MSc thesis, University of Vaasa, 2023, https://osuva.uwasa.fi/bitstream/10024/16842/2/Uwasa_2023_Idrees_Muhammad-Danish.pdf
28. FIA, 2008 F1 technical regulations (22 Feb 2008), https://argent.fia.com/web/fia-public.nsf/115F0A1E47E0A282C12573FB0042CB0D/$FILE/1-2008%20F1%20TECHNICAL%20REGULATIONS%2022-02-2008.pdf
29. FIA, 2009 F1 technical regulations (22 Dec 2006), https://argent.fia.com/web/fia-public.nsf/C5F0793AC322A70CC125732900339466/$FILE/04F1_TECHNICAL_REGULATIONS.pdf
30. FIA, 2009 F1 technical regulations (11 Jul 2008), https://argent.fia.com/web/fia-public.nsf/90D889BE20961303C1257483004B8AC0/$FILE/1-2009%20F1%20TECHNICAL%20REGULATIONS%2011-07-2008.pdf
31. FIA, 2011 F1 technical regulations (30 Jun 2011), https://argent.fia.com/web/fia-public.nsf/2B2B158DE64879C7C12578C0004B1DF6/%24FILE/2011_F1__TECHNICAL_REGULATIONS_30-06-2011.pdf
32. FIA, 2013 F1 technical regulations (25 Sep 2012), https://argent.fia.com/web/fia-public.nsf/7EE7D5392A94A532C1257A850051A2C9/$FILE/2013%20TECHNICAL%20REGULATIONS.pdf
33. FIA, Formula One technical regulations 2000, https://historicdb.fia.com/sites/default/files/regulations/1728484300/formula_one_techical_regulations_2000.pdf
34. H. Tanaka, "Transition of regulation and technology in Formula One", Honda R&D Technical Review F1 special 2, 2009, https://global.honda/en/technical-review/PDF/F1-SP2/F1-SP_4e.pdf
35. Autosport, "The 2006 technical preview, part I", 2006, https://www.autosport.com/general/news/the-2006-technical-preview-part-i-5076815/5076815/
36. K. Collantine, RaceFans, "New engines are not much quieter than V8s - FIA", 2014, https://www.racefans.net/?p=251541
37. Umweltbundesamt, "Analyse der Auswirkungen von Klappenauspuffanlagen, Teil 1", Texte 116/2022 (flap +6 dB(A) in "Race" on one car; up to 10 dB(A)), https://www.umweltbundesamt.de/sites/default/files/medien/479/publikationen/texte_116-2022_analyse_der_auswirkungen_von_klappenauspuffanlagen.pdf

Opened with little or nothing usable (abstract or no numbers): Honda TR 33-1 (Shepard-tone ASC), Honda TR 22-2 (1-D
prediction, singles), Tata SAE 2024-26-0207, Tenneco ATZ 2010 three-cylinder, Lee et al. IJAT 2020, Park & Kang IJAT
2020, Hyundai KSNVE 2011 luxury index, Kang KSNVE 2017, Lee et al. IJAT 2005, Tanaka SAE 2014-32-0121, Hirakawa SAE
978459, Rana SAE 2013-01-0116, Fu et al. Appl. Sci. 2023, Alt et al. Inter-Noise 1996, Autopian 2025, carnoise substack,
HBK Ferrari brochure, Yamaha technical review index, RaceFans 2014 spectators, Autosport 2014 (Rencken), BYU resonator
abstract, UPB muffler paper, Canadian Audiologist 2022, US 10,837,333 (no text layer). Refused or failed: SAGE (Yan
2019, site error; Yang 2024, not on the allowlist), ResearchGate, Chalmers ODR, DiVA (robots), Hiroshima CU repository
(redirect to signed storage, not followed), Wikipedia V10 (redirect to the refused domain, not followed).
