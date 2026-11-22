# PROGRESS: uneven combustion simulated cycle by cycle (branch agent47/irregular)

Base commit: a023a74 (round four merged).

## Done
- Core: `e.cyc` (JS only, refused by rustSpec like e.dead; specparity allow-list + refusal check updated): per-cylinder,
  per-cycle ce (burning share; unburned stays as fresh charge), q (heat multiple), dur, ign; air/res for experiments only.
  Read-only extras in history.perCyl when e.cyc is set.

## Next
1. Prove bit identity against a023a74 (tools/sound/irregular/bitsame.js).
2. Step-1 experiments (tools/sound/irregular/perturb.js).
3. Literature: COV vs dilution, partial burn / misfire limits, maldistribution, idle speed control bandwidth.
4. Sequence run in the sound worker; synthesis of the sequence; switch; caption; blip idle splice.
5. Validation, WAVs, tests, doc.
