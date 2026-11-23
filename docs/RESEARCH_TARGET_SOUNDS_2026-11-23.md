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
  rotary, two-stroke or F1 engines. Every order balance for those rows is derived from the firing pattern (D), not
  measured.
- Harley 45 / Aprilia 60 / Ducati 90 V-twin intervals as published numbers: the 360 +- V-angle rule is derived; Motorcycle
  Mojo confirms only the 90 degree = 270 parallel equivalence.
- The flat-plane Voodoo's redline (EngineLabs: unconfirmed 8,000-8,200); the F1 V10s' 90-degree firing pattern; the
  2.4 L F1 V8's crank (inferred flat-plane); whether the 18,000 RPM cap began in 2009 or 2010 (sources differ).
- Catalytic-converter and turbine transmission-loss numbers (abstracts without figures).
- Any measured titanium-against-steel exhaust sound comparison; megaphone / reverse-cone "honk"; X against H pitch.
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
