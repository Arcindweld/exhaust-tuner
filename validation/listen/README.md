# Listen against the recordings

`outback_listen.js [variant]` renders the owner's 2004 Outback 2.5i with the Sound tab's Listen model (`sound/pulse_sound.js`)
at the five no-load speeds of the fixed-gain recording (`validation/outback-2004/recordings/full_idle_revs.wav`), and
`compare_outback.sh [variant]` runs `sound/order_compare.py` on each render against the recording clip, with the same Welch
method on both sides. Only relative order levels are compared (the recording's gain is unknown).

Geometry: the OpenWAM model's (`validation/outback-2004/model/outback04.py`). Every stock manifold, front-pipe, cat and
mid-pipe length there is a placeholder until measured on the car. The Spintech 3331 is entered as a packed body of its case
section (4 × 8.5 in, 13 in long). Manifold pressure: the OpenWAM model's calibrated no-load value (zero brake torque).
Gas temperatures: estimates in the script.

## Result (2026-12-11, the coupled valve-and-pipe solver)

RMS of the order-level misses, orders 2 to 12 (4 to 12 at idle), dB, after removing the mean gain:

| Case | Listen, UEL header (`base`) | Listen, no header (`nohdr`) | OpenWAM, same geometry |
|---|---|---|---|
| idle 735 rpm | 9.7 | 7.1 | 9.7 |
| hold 1980 rpm | 8.0 | 6.5 | 10.3 |
| hold 2585 rpm | 11.1 | 10.2 | 10.2 |
| hold 2955 rpm | 11.7 | 10.9 | 12.9 |
| hold 3550 rpm | 9.3 | 8.2 | 9.8 |

Split by order type (Listen `base` / `nohdr`): integer orders 8.5–12.6 / 6.8–12.4 dB, half orders 6.6–10.6 / 4.3–11.3 dB.
OpenWAM's were 3.8–7.2 (integer) and 9.7–12.9 (half).

What it says:

- On the same estimated geometry Listen's spectrum shape is as close to the recording as OpenWAM's, closer on the half orders
  and further on the integer ones.
- With the placeholder unequal-length manifold the half orders come out too strong, as OpenWAM's did (its 1.5 order was
  13–26 dB over). Both point at the same thing: the stock primary and secondary lengths have to be measured on the car.
- Above about 400 Hz the model is too bright at 2955 rpm (orders 8–10 up to 30 dB over): the Spintech's internals and the
  converter brick are plain sections here.
- The absolute level reads high (no-load holds at 100 dB at 1 m); the recording is not calibrated, so this cannot be checked yet.

To measure on the car (the same list as `outback04.py`): primary lengths of cylinders 1/3 and 2/4 from the port face to the
first merge, the secondary lengths and bore, front pipe to the cat, the cat's length and shell size, the mid pipe, and the
2.5 in lengths either side of the muffler.
