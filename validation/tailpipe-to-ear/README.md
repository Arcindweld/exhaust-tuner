# validation/tailpipe-to-ear

Data for docs/RESEARCH_TAILPIPE_TO_EAR_2026-11-23.md. Numbers and citations only; no audio. Tags: verified (read in
an opened source), maker's claim, secondary, derived (method in the row).

| File | Fields | What |
|---|---|---|
| directivity.csv | case, mach, temperature, ka_or_freq, angle, result, tag, source | Measured directivity of an open pipe with hot flow (Masovic 2017), a hot stack in the field (Cazzolato et al. 2021), the 1/(x+delta) source position (Coyle et al. 2025); derived ka = 0.1 / 0.37 / 0.9 frequencies for 2-5 in (51-127 mm) tips; the low-Mach (1 + M cos theta) factor in dB. |
| ground_resistivity.csv | surface, effective_flow_resistivity_kPa_s_m2_(=cgs_rayl), range, source | Effective flow resistivity by surface (FHWA TNM pages, Embleton 1983 and others as compiled there). 1 cgs rayl/cm = 1 kPa s/m^2, the unit the tool's Delany-Bazley code uses. |
| ground_effect.csv | geometry, horiz_dist_m, tip_h_m, mic_h_m, ground, sigma, sigma_source, f_Hz, gain_re_free_field_dB, method | Derived: gain of direct + ground-reflected sound over free field at third-octave centre frequencies (pure tones at those frequencies) for the 0.5 m test point (tip 0.35 m and 0.20 m), the tool's 6 ft (1.83 m) behind listener (ear 1.6 m) and 7.5 m pass-by (mic 1.2 m), ten surfaces. Same formula as the tool's sndGroundQ (Delany-Bazley, spherical-wave Q, Faddeeva via scipy). |
| twin_tips.csv | position, tip_spacing_m/in, r_near_m, r_far_m, path_diff_m, far_gain_dB, f_Hz, inphase_re_one_tip_dB, antiphase_re_one_tip_dB, first_null_inphase_Hz, source | Derived: two coherent point sources (dual tips 1.0/1.2/1.5 m apart), 2-D plan geometry, free field, no ground or body shielding. "inphase" = an order both tips carry in phase (e.g. a V8's firing order); "antiphase" = one that cancels on the centre-line. Level relative to the near tip alone. |
| recording_chain.csv | item, finding, tag, source | MEMS microphone overload points and roll-offs (datasheets), Android source rules (CDD, AOSP), iOS modes and camera-app defaults, GoPro RAW audio, YouTube normalisation and codec bandwidth. Complements validation/loudness/recording_chain.csv (measured phones), not repeated here. |
| ir_datasets.csv | dataset, content, licence, url, tag | Openly licensed impulse-response sets found; none downloaded. |
| equal_loudness.csv | f_Hz, SPL at 40/60/80/90 phon, phon after turning a 90-phon tone down 20 / 30 dB, source | Derived from ISO 226:2003 Table 1 parameters (sample pages). |
