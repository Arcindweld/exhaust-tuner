# Target sounds (DRAFT)

`targets_draft.json` is the machine-readable form of section D of docs/RESEARCH_TARGET_SOUNDS_2026-11-23.md: 20 named
targets for "Design to a target sound". It is a draft. The tool does not read it yet, nobody has listened against it, and
every number carries its source and a confidence tag. It holds numbers only: no audio, no figures.

## Top level

- `status`: draft marker. `date`, `source_doc`.
- `conventions`: definitions of the quantities (below).
- `unsourced_metrics_left_null`: metrics that no source gives for any named character, so no target uses them.
- `targets`: the list (24 after pass 2).
- `followup`: pass-2 marker and the meaning of each `number_basis` value.
- `scoring_rules`: (pass 2, draft) dead bands, boom flag, the power trade, lag, sharpness as penalty, sporty vs refined, order decay ratio, each with source and basis.

## A target

| Field | Meaning |
|---|---|
| `name` | stable id (snake case) |
| `description` | one line, plain words, no brand's sound claimed |
| `engine` | what the target applies to: `cylinders`, `kf` (firing order), `crank`, `header`, `intervals_deg`, `rpm_top`, `turbo`, `rotors`. A target scored on an engine that does not match should say so, not fail silently |
| `reference_only` | true = an engine an exhaust cannot turn a road car into (the F1 eras); show the numbers for comparison, do not search toward them as if reachable |
| `constraint` | true = a limit to keep under (street level, drone), not a character |
| `goals` | the numbers (below) |
| `basis` | where each number comes from: owner measurement file, a source in the doc's list, or "derived" / "reasoned guess" |
| `confidence` | high = measured on that engine type (owner's recordings); medium = an OEM statement or one clip; low = derived only |
| `notes` | optional |
| `number_basis` | (pass 2) per goal key: `measured`, `derived`, `jury-preference`, `statement`, `law`, `tool preset`, `reasoned guess` or `unsupported` |

## Goal quantities

- `firing_dominance_dB`: L(order kf) - max L(orders 0.5 ... kf - 0.5), dB, at each anchor speed. Positive means the firing
  tone leads. This is the owner's "muscle to exotic" measure.
- `burble_dB`: as the tool defines it (docs/SOUND_TARGET_2026-11-22.md, section 1): 10 log10 of the summed power of all
  orders below kf over the power of kf.
- `order_balance_dB_re_firing`: keys are engine orders (multiples of RPM / 60); values are the level re the firing order,
  either a number or a band.
- `loudest_order`: the engine order of the strongest line.
- `firing_Hz_top`: the firing frequency at the top speed (cylinders x RPM_top / 120), for the reference targets.
- `dominant_band_Hz`: where most of the energy sits, if a source says so.
- `level_dBA`, `max_dBA_at_0p5m_45deg`, `equivalent_max_dBA_at_7p6m_*`: levels with their position. The 7.6 m (25 ft)
  values are point-source conversions (-23.7 dB from 0.5 m, +6 dB hard ground) and are rough near the tip.
- `max_line_below_200Hz_dB_at_7p6m`: the tool's drone measure (the strongest line under 200 Hz at the cruise RPM, 25 ft,
  unweighted).
- `slider`: for `muscle_to_exotic`, the values at the two ends; in between is linear.
- `direction`: qualitative "higher / lower" only, when a source gives a direction without dB.
- `anchor`: the speed or condition the measured numbers were read at.

Bands are `{"min": a, "max": b}` inclusive; a lone `min` or `max` is one-sided. No band and no number means no target.

## Measured inputs

The owner's measurements behind the high-confidence targets are numbers only. They are kept in
`validation/outback-2004/recording_orders.json`, `validation/rs660-2026/recording_orders.json` and
`validation/f100-302/recording_orders.json`, and in the owner's video notes, which the doc quotes as numbers.

## Pass 2 (2026-11-23)

New targets: `v6_even_equal_y` (measured), `flat6_pulse_added` (OEM measured), `v6_sporty_half_order` (jury),
`lope_window` (check). The published inputs behind pass 2 are in `measured/` (see its README). Targets still resting on
derived order balance: `f1_v8_2400` (balance), `f1_v10_3000`, `f1_v12_1995`, `v10_even_72_lfa` (dominance),
`v10_odd_90`, `inline5_warble`, `inline6_smooth`, `vtwin_45_potato`, `rotary_clean`.
