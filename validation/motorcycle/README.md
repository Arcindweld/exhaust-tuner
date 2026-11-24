# validation/motorcycle — data behind docs/RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md

Numbers and citations only. Every row says where it came from; "derived" rows show how they were worked out.
Read 2026-11-23.

| File | What it holds | Fields |
|---|---|---|
| `firing_pulse_orders.csv` | Derived. Level of each engine order (0.5 to 6 per crank turn) for a train of equal pulses at the firing angles of each layout, in dB relative to all pulses in phase. `null` = exact cancellation. It is the pattern of nulls and strong orders only, not a sound level: pulse shape, pipes and silencer set the real roll-off. | layout, firing_angles_deg, o0.5 … o6 |
| `rs660_orders_vs_pulse_model.csv` | Derived. The owner's RS 660 recording (`../rs660-2026/recording_orders.json`, phone-class mic, orders below 60 Hz unreliable) against the 270° pulse pattern. | segment, rpm, order, freq_Hz, recorded_dB_rel_loudest, pulse_model_dB_re_in_phase |
| `six_cylinder_pairings.csv` | Derived. Gaps between pulses reaching each collector for inline-six groupings, firing order 1-5-3-6-2-4 at 120° (and one row for 1-4-2-6-3-5). The CBX firing order is not verified in a primary source. | layout, groups, gaps_deg_per_group |
| `cbx_dyno_ware2000.csv` | Measured rear-wheel hp (corrected) from T. Ware, "The Dyno Doesn't Lie, Part II", CBX magazine, summer 2000, https://cbxpress.com/protect/xcerpts/dynolie.pdf — selected rpm points of configurations A and D, the peaks, and the Kerker 6:2 result. Torque is derived: lb-ft = hp × 5252 ÷ rpm; N·m = lb-ft × 1.3558. | config, description, rpm, rear_wheel_hp_corrected, derived_torque_lbft, derived_torque_Nm, source |
| `maker_static_noise_claims.csv` | Makers' static noise figures with and without dB killer, test rpm, weights, power claims. Microphone geometry not stated on the pages (assumed 0.5 m / 45°, not verified). | bike, system, with_dB_killer_dB, without_dB_killer_dB, stock_dB, test_rpm, weight_system_kg, weight_stock_kg, power_claim, tag, source_url |
| `noise_rules_bikes.csv` | Federal, California, SAE J2825, UN R41.04/.05, R92, ACU and UK track-day rules for motorcycles. Not legal advice. | rule, applies_to, method, limit, notes, tag, source_url, date_read |
| `volumes_bikes.csv` | Airbox, silencer and catalyst volumes and their ratio to displacement. Shape factors for hexagonal and octagonal cans are assumptions (stated per row). | item, bike_or_case, displacement_L, volume_L, ratio_L_per_L, how, tag, source_url |
| `harley_lean_angles_2020.csv` | Lean angle right/left from the Harley-Davidson 2020 US specification sheet (https://www.h-dmediakit.com/assets/documents/motorcycles/specs/2020%20US%20Specs.pdf), with the exhaust layout listed for each model. Only the LiveWire row names SAE J1168 as the method. | model, lean_right_deg, lean_left_deg, exhaust_as_listed |
| `repack_intervals.csv` | Makers' repack intervals. | maker, product_class, interval, notes, tag, source_url |
| `noise_source_ranking_astrup.csv` | Sound power by source, 125 cc motocross bike, T. Astrup (IOA, 1980/1982), https://www.ioa.org.uk/system/files/publications/T%20ASTRUP%20REDUCTION%20OF%20NOISE%20FROM%20A%20125%20CC%20MOTO-CROSS%20MOTORCYCLE.pdf | source, sound_power_LWA_dB, notes |

### Added 2026-11-23, follow-up pass 2 (inline sixes and 270° twins)

| File | What it holds | Fields |
|---|---|---|
| `inline_six_data.json` | Engine and exhaust data for the Kawasaki KZ1300 (maker service manual: firing order, numbering, valve timing, idle), Honda CBX (lift by year, cam and exhaust changes 1979-82, period dyno, crossover), BMW K1600, Benelli 750/900 Sei, Honda RC165/166/174. | per field: value, unit, source, page, tag, confidence, note; `sources` table |
| `twin270_data.json` | Honda CB750 Hornet, Africa Twin idle, Suzuki 776, Triumph 900, Aprilia Tuareg 660, Yamaha CP2 (owner's manual, Akrapovič approval sizes, an independent dyno), plus a not-found list. | as above |
| `six_split_vs_single_orders.csv` | Derived. Order levels (dB re all pulses in phase; empty = exact null) for a six with firing order 1-5-3-6-2-4: one side of a 1-2-3 / 4-5-6 split, both sides summed, a 6-1, unequal side amplitudes, a 6-1 with one group's pulses delayed by longer primaries, and the bad 1-3-5 / 2-4-6 split. Equal pulses only. | case, o0.5 … o9, note |
| `six_header_rule_check.csv` | Derived. The tool's length rule L = 850 × (180 + EVO) ÷ rpm − 3 (in) and the 88,200 area rule applied to the CBX, KZ1300 and K1600 at their torque and power speeds. EVO basis differs per row (see `evo_tag`). | engine, cc, EVO_deg_BBDC, rpm, L_in_850rule, L_mm, cuin_per_cyl, area_in2_88200rule, ID_in, ID_mm, evo_tag |
