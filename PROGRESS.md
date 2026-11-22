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

## Step 1 results (tools/sound/irregular/perturb.js, scratch irr/p_rs_*.json; RS 660 stock estimate, 20 mm grid)
- Idle no load 1442 rpm, MAP 30.4 kPa: pEVO 0.88 bar (below atmosphere!), T_EVO 1311 K, residual 0.339. A weaker cycle
  RAISES the tip pulse energy (70 %: +42 %, misfire +149 %; trapped air +10 %: -21.5 %): no blowdown, the pulse is the
  backflow into a sub-atmospheric cylinder plus displacement. Lag-1 coupling present: next cycle IMEP +17.9 / +37 / +50 %
  after 70 / 30 / 0 % combustion (ratio about -0.25 to -0.31), from the unburned charge (xEx +0.12..0.31) and less residual.
- Part load 3000 rpm, 55.7 kPa: pEVO 3.0 bar; combustion 30 % -> tip -67 %, misfire -61 %, 70 % -16 %; air +-10 % -> +5/-6.5 %;
  burn duration +-30 % -> +6 / -7 %; residual +-30 % -> -1.5 / +1.2 %. Next cycle after misfire +12 % IMEP.
- Core also has cycDraw (variation model from the cylinder's own dilution) and cycNinv.
