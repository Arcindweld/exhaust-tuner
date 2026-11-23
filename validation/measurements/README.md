# validation/measurements — numbers behind the owner's measurement protocol (2026-11-23)

Brief: docs/RESEARCH_MEASUREMENTS_2026-11-23.md. One-page protocol: docs/MEASUREMENT_PROTOCOL_2026-11-23.md.
Numbers and citations only. Tags: verified (read in an opened source), maker's claim, derived (arithmetic in the
brief or below), unverified, assumption.

## thermocouple_radiation_error.csv (derived)
How far a probe in the gas stream reads below the true mean gas temperature because it radiates to the cooler pipe
wall. Steady energy balance on the probe tip, conduction along the probe and pulsation ignored:
h (T_gas − T_probe) = ε σ (T_probe⁴ − T_wall⁴), solved for T_probe.
- h from the Churchill–Bernstein cylinder-in-crossflow correlation (as listed by alinbobolea.github.io/docs/htcie,
  citing Incropera 7th ed.), air properties at 1 atm from Çengel's Table A-9 (PSU copy), film temperature.
- ε = 0.8 for an oxidised sheath (assumption; NACA TN 3766 used 0.7–0.8 for its bare-wire theory).
- Fields: gas_C, wall_C (assumed inner wall temperature), velocity_m_s (mean gas speed past the tip), probe_d_mm
  (0.5 exposed fine wire, 1.6 = 1/16 in, 3.2 = 1/8 in, 4.8 = 3/16 in sheath), h_W_m2K, probe_reads_C, error_K
  (gas − probe), tau_lumped_s (lumped time constant ρ c d / 4h with ρ c = 8400 × 450 J/m³K, an *assumption* for a
  nickel-alloy sheath; a mineral-insulated probe is slower, a maker's exposed-junction 3/16 in probe claims 250 ms
  in an unstated medium, so treat tau only as a ranking).
- Mean exhaust speed at idle in a 2.5 in (60 mm bore) V8 bank pipe is about 4 m/s (derived in the brief), so the
  3 m/s rows are the idle rows, 10 m/s about 2,500 RPM no load.
- Not included: the pulsating-flow error (up to about 80 K between thermocouple sizes, Papaioannou, Leach, Davy,
  SAE 2018-01-1765, abstract) and conduction along the sheath.

## vacuum_conversion.csv (derived)
Gauge vacuum (inHg) to absolute manifold pressure. abs = (barometer − vacuum) × 3.38639 kPa/inHg; barometer
29.92 inHg at sea level, 1 inHg less per 1,000 ft (Motor magazine rule; real weather moves it ±1 inHg, so use the
day's station pressure or OBD PID 0x33 when you have it). p_EVO_bar_range = 2.5–3.6 × absolute MAP, the
cylinder-pressure-at-exhaust-opening ratio derived in RESEARCH_SOUND_ACCURACY pass 2 for idle only;
idle_pulse compares it with an exhaust-side pressure of 1.03 bar (same brief). "not possible" = reading cannot occur
at that altitude.

## normal_ranges.csv
measurement, condition, low, high, unit, tag, source. Expected readings so a wrong one is obvious.

## emissivity.csv
surface, temperature_C, emissivity, tag, source. For infrared thermometers. Derived consequence (grey-body,
Stefan–Boltzmann approximation, reflection ignored): reading T_read ≈ T_true × (ε_true / ε_set)^¼ in kelvin. Polished
stainless (0.14) read at the default 0.95 at a true 400 °C (673 K): 673 × 0.62 = 416 K = 143 °C, i.e. 257 K low.
