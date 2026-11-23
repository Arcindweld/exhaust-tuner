# RS 660 idle throb: analysis scripts and outputs (2026-11-23)

Scripts read only `../recordings/idle_to_5500.wav` (48 kHz). numpy/scipy, each runs in seconds:
`python3 a1_speed_track.py` ... `python3 a8_alternation_by_stretch.py` (run from this folder). Shared code:
`throb_common.py` (loader, order-phase speed tracker, envelope, crank clock, waveform-matching cycle tracker).
Findings and their interpretation: `docs/RESEARCH_TWIN_IDLE_THROB_2026-11-23.md`.

Conventions: "order" = multiple of crank rotation rate. The 4-stroke cycle rate is order 0.5; half the cycle rate
(the throb) is order 0.25. "Envelope" = full-wave rectified signal, 4 ms moving average (round four A.8's measure).
"Depth" = 2|X|/mean, i.e. the modulation amplitude relative to the mean envelope. Times are seconds into the file.

| file | made by | fields |
|---|---|---|
| speed_track.csv | a1 | t_s; rpm_coarse_from_order2p5_peak; rpm from the phase of order 2.5, 4 and 5.5 (three independent lines) |
| speed_summary.json | a1 | per idle stretch: mean/sd/min/max rpm per line, correlations between lines, cycle and half-cycle rate, speed-spectrum peak (hunting); line_ratios_1s_windows (identifies the idle lines as orders 2.5/4/5.5) |
| envelope_spectrum_idle.csv | a2 | order; envelope depth on the crank-angle clock; Hz at the mean rpm; envelope depth on the time axis (0.5-11.5 s) |
| envelope_lock.json | a2 | per stretch: time-domain peak (Hz, depth, -3 dB width), crank-domain peak (order, depth, width), depth exactly at order 0.25 with phase held over the stretch, 1 s block phases and their concentration (1 = constant) on the crank clock and on a fixed-frequency clock |
| throb_phase_follow.csv / .json | a3 | t_s; half-cycle rate (Hz); the throb's instantaneous frequency (Hz); its amplitude. JSON: regression slope and correlation of throb frequency on half-cycle rate; the difference phase (throb minus crank) every 0.5 s in cycles (plateaus with ~0.5-cycle jumps = locked with sign slips) |
| per_cycle_idle.csv | a4 | per engine cycle (crank clock, 0.5-11.5 s): start time, cycle ms, timing shift (deg, unreliable: template jumps), mean-square envelope per band, energy in the two firing lobes |
| per_cycle_summary.json | a4 | per stretch: autocorrelation lag 1-6 of cycle energy per band, run lengths of the alternation's sign, cross-band correlations, cycle-duration autocorrelation, energy-duration correlations, per-lobe autocorrelations |
| fixed_tones.csv / .json | a5 | per 3 s window: prominence (dB over the local floor) of a 65.0 Hz tone and its harmonics 129.9 / 194.5 Hz found in the engine-off tail |
| order_spectrum_idle.csv / .json | a6 | order spectrum on the crank-angle clock (computed order tracking); levels of every half order and quarter order relative to the loudest; cycle period from the envelope autocorrelation (independent of order labels) |
| cycle_durations_direct.csv / .json | a7 | cycle durations from cycle-to-cycle waveform matching (no narrow-band clock): start, ms, match correlation; autocorrelations; alternation amplitude (ms) in 8-cycle blocks |
| alternation_by_stretch.json | a8 | per stretch (idle at two speeds, idle right after a blip, 2,290 and 5,400 rpm holds, idle after the rev): energy and duration autocorrelations, energy-duration correlation, signed-alternation correlation (energy vs duration through phase slips) |
| alternation_blocks_idle.csv | a8 | 8-cycle blocks in the 0.5-11.5 s idle: start, rpm, energy alternation % of mean, duration alternation ms |

Limits: one phone recording, one microphone position (on the ground about 3 ft / 0.9 m behind), no rpm log, no
temperature, no record of whether the cooling fan ran. Both speed trackers read the sound itself; they use different
features (order-line phase vs whole-waveform matching) and agree, but neither is a crank sensor.
