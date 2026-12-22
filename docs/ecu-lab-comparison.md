# ECU Lab against Exhaust Tuner

Compared on 2026-12-11 against [DNiev/ecu-lab](https://github.com/DNiev/ecu-lab) at commit `6afba19` (MIT licence,
Copyright © CaribouTuning and Turtle.GTI). ECU Lab is an engine-management and tuning simulator: design an engine, edit
the VE, spark and mixture tables, run a dyno pull, then a quarter mile. Its rule is that nothing adds horsepower;
every part changes airflow, pressure, temperature or fuel, and power falls out of the physics.

## What ECU Lab has that we did not

| # | Feature | Where in ECU Lab | Status here |
|---|---|---|---|
| 1 | Hearing the engine in the app: blowdown source, pulse steepening, tube-by-tube waveguide exhaust, cycle-to-cycle scatter, a space | `src/sim/acoustics.js`, `src/ui/audio/pulseExhaust.js` | **Added** (Sound tab, Listen). Runs on *our* pipe sections, not lengths guessed from displacement. See below. |
| 2 | Brake torque: component rubbing friction (Sandoval & Heywood) and pumping | `src/sim/friction.js` | **Added** to the 4-Stroke wave simulation (brake column). Our simulated work already includes pumping. |
| 3 | Mean piston speed check on the bottom end | `src/sim/bottomEnd.js` | **Added** under the wave simulation. |
| 4 | Gate every change on the physics tests in CI | `.github/workflows/ci.yml` | **Added** (`.github/workflows/ci.yml`). |
| 5 | Closed-cycle combustion: Wiebe burn on a crank-angle grid, two-zone gas, knock as an autoignition integral with RON/MON (Kalghatgi octane index), MBT, peak cylinder pressure, EGT | `src/sim/cycle.js`, `knock.js`, `thermo.js` | **Added** (`induction/cycle.js`): Intake tab, Knock and spark on this fuel, across the range with the boost and charge temperature of the chosen induction; Listen takes its exhaust-opening pressure from it. Left out: dissociation, rich-flame chemistry, nitrous, the fuel's dew point. On an LS1 at peak power: 26° / 61 bar / 775 °C against ECU Lab's 29° / 59 bar / 757 °C. |
| 6 | Fuels: gasoline grades, E85 and blends (stoichiometry, LHV, density, charge cooling), injector duty cycle, BSFC | `src/sim/hardware.js`, `ecu/fuelBlend.js`, `point.js` | **Added** to the Intake tab: fuel flow, injector size at a duty cycle and rail pressure, pump flow, on 91/93/100/E85 or a flex blend (`induction/fuel.js`); charge cooling and port/direct injection go into the knock model. |
| 7 | Superchargers as machines: Roots and twin-screw (volume per turn, leakage), centrifugal (tip speed), drive power charged to the crank, pulley choice | `src/sim/blower.js`, `blowerPreview.js` | **Added** to the Intake tab: boost, charge temperature, airflow, drive power and whine across the range for the Eaton M90, TVS R1900, Whipple 2.9 L, ProCharger P-1SC-1 or your own Roots/screw figures, on a pulley ratio or the ratio solved for the boost target (`induction/blower.js`). |
| 8 | Turbo spool: turbine as a nozzle (back pressure by housing size, so A/R is a real trade), blowdown pulse energy at the turbine, parametric compressor maps with surge and choke | `src/sim/turbo.js`, `compressorMap.js` | Not ported: ECU Lab's turbos are generic small/medium/large with one fitted back-pressure constant, not real parts. A real turbo match (Precision 5862, A/R) needs the makers' compressor and turbine map data instead. |
| 9 | One-click desktop installer (Electron + NSIS, Windows/macOS/Linux) built by GitHub Actions on a tag | `electron/`, `electron-builder.yml`, `.github/workflows/desktop.yml` | Not yet. Our plan is C#/.NET + WebView2 (docs/STATUS.md); theirs is a working template for the same job. |
| 10 | Validation tables: each preset engine against its factory rating (±5% power), physics invariants on random operating points, an accuracy page kept honest by a test | `tests/presets.test.js`, `physics-invariants.test.js`, `docs/accuracy.md` | Partly: we validate CFD against Blair & Cahoon and OpenWAM against GM's LS3 figures; no preset sweep yet. |

Left out on purpose (not exhaust or intake design): the ECU calibration tables and live ECU, VE learning from logs, the
career mode, the Discord dyno bot, nitrous, the quarter mile and drivetrain.

## What we have that ECU Lab does not

A real 1-D gas-dynamics solver in the page (HLLC finite volume), OpenWAM case export and read-back, OpenFOAM CFD with
validation, header / collector / megaphone / muffler / cat / X-pipe and boom-tube design, unequal-length headers,
two-strokes and rotaries, the Fusion add-in that routes tubes through a scan, and sound checked against recordings.

## The Listen port, and where it differs from ECU Lab

`sound/pulse_sound.js` (tests: `sound/test_pulse_sound.js`; page: `web/patches/listen_patch.py`).

- **Our geometry.** ECU Lab sizes primaries, collector, muffler and tail from displacement. Here every section is the
  one entered on the Sound tab (length, area, gas temperature, type), including a split into two tips (stereo).
- **Firing angles from the engine.** ECU Lab covers I4/I6/V6/V8 and adds a fitted 0.28 bank offset to make a
  cross-plane V8 rumble. Here the pulses come from the firing order and gaps on the Sound tab, so a cross-plane bank's
  90/180/270/180 rhythm and any odd-fire engine come out as they are.
- **Real gain.** ECU Lab peak-normalises its response and matches loudness across engines. Here the response keeps its
  physical gain, so a muffler or a converter is heard as quieter, and two renders play at the same gain.
- **Pressure-wave junctions** by admittance (A·c), with a three-way junction at a split; each pass's filter lag is taken
  off the travel time so sections ring at their own length. Checked: quarter-wave modes within 1% of the page's
  pipe-mode formula; a 6:1, 0.4 m expansion chamber's transmission loss 9.7 / 7.2 / 0.4 dB against Munjal's formula
  9.8 / 7.2 / 0.0 dB.
- **The valve flows into the pipe's impedance** (port pressure = back pressure ± Z·ṁ, Z = c/A), and gas drawn back into
  the cylinder mixes in at the port temperature. Without this a closed throttle came out louder than wide-open.
- **Jet turbulence left out.** ECU Lab rides 15% turbulence on the flow; as a coherent plane-wave source that came out
  20–30 dB too loud, so it is off (listed as a limit).
- **Source from a fuel-air cycle**, since the Sound tab has no cycle model: pressure at exhaust opening 4.5–5.5 bar at
  wide-open throttle on 10:1 (inside the 3.5–6 × manifold pressure ECU Lab quotes), about 0.3 bar motored on a closed
  throttle.

Second pass (same day): the valves and the pipes now run coupled in time, so each cylinder empties into the pressure its
pipe holds at that instant (waves from neighbours' blowdowns and from mufflers included); headers with a primary per cylinder
and 4-2-1 pairs; renders in a Web Worker with a progress bar. Against the Outback recordings: validation/listen/README.md.

Open items: the absolute level reads high (use it to compare designs); overrun is only about 3–4 dB under wide-open at
the same speed, where real engines usually show more; check the order spectrum against the Outback and RS 660
recordings; per-cylinder primaries and collectors (today every cylinder enters through one pipe); muffler internals
(perforates, Helmholtz necks).
