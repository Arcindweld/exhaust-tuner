# Sound round seven progress (agent116/snd7)

Order: 1 crossovers, 2 perforates, 3 engine breathing, 4 listener/levels, 5 driving, 6 valve, 7 if time.

- [~] 1 crossovers: junctionM, junctionW, jnode, X rewired (point/window/momentum, default momentum), H end corrections 0.3 d, primary lengths as built (SND_Q.primDL, Sound tab), tests/junction7_ui.js all PASS + 1 documented MISS (32 s). NEXT: levels tool for default V8 none/H/X idle/cruise/WOT; ls3sig_ui, wsndxo_ui
  - xmodes.js (default V8, Headers unequal, line on, xo none/x; point and mom): X mom re one bank (half orders) idle -48.5/-51.4, cruise -35.6/-36.9, WOT -24.2/-24.2 dB; X point -45.8 / -45.3 / -65.9. Output scratchpad/snd7/xm1.json. Note: X mom tips' order 4 differ 1.6 dB idle, 5.5 dB cruise (look into).
- [~] 2 perforates: perfOf/perfStep in solver + freshState wiring (collector.perfs, merge.perfs), jsOnly refuses perfs. NEXT: harness tl.js perfs, C04 case, wsndExt packed -> perfs, 3-pass network C05/C06, packing sink
  - perfOf overlap-weighted pairs, shared annulus (c.Pa/xa) and dO; explicit hole update unless omega_h dt > 0.5 (implicit form put 1-3 dB on C04 at 10 mm)
  - C04 long (tl.js + snd7/perf_cases.js, c 343): 10 mm within ~1.3 dB to 2.3 kHz, 2.4-2.8 kHz bad; 5 mm converges at 2.7 kHz (15.2/14.7)
  - C06 three-pass (snd7/tl3.js, 5 mm): curve shape right, 450 Hz peak 36.6 (TMM 45.5); with Rlin 0 46.5: extra damping in the network (investigating; c06_fine0.json at 2.5 mm)
  - wsndExt packed -> ext.perfs (SND_Q.perf 'line' default, 'slices' old), wsndSpec passes perfs (merge too), Sound tab select wsnd-perf
  - render7.js (glass, xpipe) written
- [~] 3 breathing: solver e.capIn/e.capEx (default 0.85: unchanged when absent), e.burnN/burnRef (BDUR) in JS and Rust; wasm rebuilt with tools/build_wave_wasm.sh (base source rebuild reproduced the embedded module byte for byte first); HEAD_LAW in simSpec (2-valve capEx 1.10, 4-valve 0.85, burnN 0.2). Per-preset flow tables NOT attached (CAM_LIB is the advice agent's). breath.js running -> scratchpad/snd7/breath.json
  - NOTE: render7 glass slices WAV was overwritten by a levels.py misuse: re-render all listening files at the end
