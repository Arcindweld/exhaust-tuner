# Usability audit, round two (2026-11-24)

DRAFT IN PROGRESS. Walk-throughs A and B done, C started.

## Notes so far

- A: Camaro SS 350 (L48), phone 400 px. Pick to sound: 6 taps, preview 14 s. Preview is full throttle at 4,500 RPM, so it
  cannot answer "is there highway drone". The H-pipe is left out of the preview ("has to sit on the line pipe ... left out").
- Street test: the Quick default build (Moderate, chambered) reads "Likely over" 103 dB(A) against 95; "Stock quiet" reads 97.
- B: MT-07. "How loud" Moderate and Race give the same 79 dB(A) street reading. The limit shown is New Hampshire's.
- C: target search on the MT-07 with "270° twin staccato" stops after 15 s: "The search stopped: nx is not defined".
  Cause: web/index.html line 16970, the `const nx=tgtPolicyNext(...)` statement sits after a `//` comment on the same line.
