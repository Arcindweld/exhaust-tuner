# V8 order signatures from three public videos (2026-11-23)

Numbers only: no audio and no frames from the videos are kept here. `signatures.json` holds the measured lines, the
readings, the caveats and the signatures the sound model is checked against; `web/tests/ls3sig_ui.js` asserts the
qualitative contrast; `docs/SOUND_VIDEO_CHECK_2026-11-23.md` is the report (model against measured, what changed).

## The clips

- **A** (YouTube `nuwCZkAaJBY`): a shop video on packed straight-through mufflers and drone on a C5 Corvette (LS1).
  Only its claims are used (checked in the report, Task B); no order data.
- **B** (YouTube `yKvi0-UiZ6Y`): a C6 Corvette (LS3) with two exhausts back to back, rev sweeps in a garage and a start-up:
  1. a titanium cross-bank header, four-into-two-into-one ("8 to 1 sound"), one 4 in section split into two 3 in, no
     mufflers;
  2. 1-7/8 in equal-length long tubes, a 3 in X-pipe a couple of feet after the collectors, a round-muffler cat-back.
- **C** (YouTube `Zm-rGAuopSM`): a 7.0 L LS7 in a rear-engined car on 180-degree headers, a 37 s drive-by, no speech.

## How the lines were read

Strongest lines in 0.25 s frames (B, C), in dB relative to the strongest; for B also two idle windows of 2.5-9 s read again
on 2026-11-23 for this check (the same clip, the same method: Hann window, the peak within 1.2 % of each order).

No tachometer is visible in any clip, so the engine speed comes from the line spacing, and the order numbers can be off by
a factor of two:

- B, paired header: the strongest line is the firing order (order 4) in every reading; the idle at 69 Hz is order 4 at
  about 1,030 rpm (order 8 would be 520 rpm, order 2 over 2,000 rpm at idle).
- B, long tubes + X: the lines in the rev frames sit at 2, 3, 4, 5, 6 and 8 times a 45-49 Hz spacing. If the top line
  (364-389 Hz) is order 4 the spacing is order 0.5 and orders 1 and 1.5 are within 0-6 dB of the firing order
  ("reading A", the first reading); if the spacing is order 1 they are orders 2, 3, 4, 5, 6, 8 at 2,700-2,900 rpm
  ("reading B"). The idle of the same system (63.7 Hz top, 956 rpm if it is order 4, the same idle as the paired header's
  1,034 rpm) shows whole orders 4-8 and no half-order line above the floor, which favours reading B. Both readings agree
  on what is checked: the sub-orders are as loud as the firing order.
- C: the lowest strong line is order 4 at about 2,600-4,600 rpm, or order 2 at twice that; the slow drive-away
  (200 -> 182 Hz) reads more naturally as order 4 at about 3,000 -> 2,700 rpm. Either way there is no order 1 or 1.5
  line, which is the only thing asserted.

## Caveats

Phone or camera audio with automatic level control; music under parts of B; the microphone is in a different place in
each take and nowhere stated; a phone microphone loses level below about 60 Hz, so the lowest orders at idle are the
floor, not a measurement. The engine's own mechanical and intake noise is in every clip and not in the model. The
signatures are therefore read as contrasts (which line leads, by roughly how much), not as levels.
