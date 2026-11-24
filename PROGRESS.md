# Sound round seven progress (agent116/snd7)

Order: 1 crossovers, 2 perforates, 3 engine breathing, 4 listener/levels, 5 driving, 6 valve, 7 if time.

- [~] 1 crossovers: junctionM, junctionW, jnode, X rewired (point/window/momentum, default momentum), H end corrections 0.3 d, primary lengths as built (SND_Q.primDL, Sound tab), tests/junction7_ui.js all PASS + 1 documented MISS (32 s). NEXT: levels tool for default V8 none/H/X idle/cruise/WOT; ls3sig_ui, wsndxo_ui
  - xmodes.js (default V8, Headers unequal, line on, xo none/x; point and mom): X mom re one bank (half orders) idle -48.5/-51.4, cruise -35.6/-36.9, WOT -24.2/-24.2 dB; X point -45.8 / -45.3 / -65.9. Output scratchpad/snd7/xm1.json. Note: X mom tips' order 4 differ 1.6 dB idle, 5.5 dB cruise (look into).
- [~] 2 perforates: perfOf/perfStep in solver + freshState wiring (collector.perfs, merge.perfs), jsOnly refuses perfs. NEXT: harness tl.js perfs, C04 case, wsndExt packed -> perfs, 3-pass network C05/C06, packing sink
