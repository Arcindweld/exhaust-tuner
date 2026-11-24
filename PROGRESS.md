# PROGRESS agent104/p33 — muffler internals library (follow-up)
- [x] Q1 patents: internal geometry by family
- [x] Q2 teardowns
- [x] Q3 packing materials
- [x] Q4 (no measured mass-loss data found) packing aging
- [x] Q5 perforate details
- [x] brief section + JSON/CSV + README
Searches used: about 52 / 60; pages opened about 60

## Notes so far (searches used ~24)
- US 5,444,197 Flugger 1995: V partition + cupped intermediate partition spacing 2.25 in preferred (2,1.5,1 tested; 1 in -> resonance); 2nd partition ~2x spacing; 14-20 ga; 350 V8 test FIG1 0.2->0.9 psi 1500->5500 rpm, FIG2 0.2->0.6 psi; 109-128 vs 106-127 dBA at 4 ft.
- US 6,089,347 Flugger/Flowmaster 2000: height ~4-5 in, length ~13 in (FIG1) / ~17 in (FIG3), width ~9.5/~10 in; exp chamber 128 3 in; ch 328 ~4 in (also ~3 in, inconsistent); Helmholtz 337 ~5 in; X 1/2 in, Y 1-9/16 in, Z 1-1/4 in; centerline to divider end 1-1/8, 1st int 1-15/16, 2nd int 2-11/16 in; W 2 in; angle ~90 deg (<=100); 16 ga aluminized; >7 dB at 205.35 Hz 1500 rpm; 3-6 dBA above 3500 rpm.
- US 5,892,186 Flugger/Flowmaster (now B&M): conical dispersing shell, retaining shell 1/16 in holes, >=40% open, 18 ga, staggered; fiberglass ~3/4 in long-strand woven mat; ceramic layer 1/4-3/4 (pref 1/2) in, 2300-3000 F; fiberglass ~800 F; A3,A4,A5 >= A1 inlet.
- US 5,365,025 Tenneco 1994 (Ultra Flo-like): straight-through, sleeve dissipative / resonating chamber volume ratio 10-90% (pinch can 10-50, inner shell 50-90); louvres; fiberglass/wire mesh/steel wool/basalt; prior art 3-7 psi at max power.
- US 6,158,546 Tenneco 2000: tuning chamber length 3-4 D (inlet D), expansion 3-4 D, funnel junction to cap 2-3 D, gap 2-3 D; tuning chamber 20-40 Hz; outlet chamber fiberglass.
- US 4,846,302 Tenneco 1989: tri-flow, 5 chambers, 3 louver tubes through cartridge, cartridge ~3.9 x 10.3 in oval, case 0.5 in; glass fibre ~7 um avg; tuning tubes in end chambers.
- US 4,111,279 Tenneco 1978 louver flow: louver open area 100-110% of tube area; Helmholtz 40-700 Hz, louvre 700-4000 Hz.
- US 5,012,891 Tenneco 1991 stamped tri-flow, no Helmholtz, no dims.
- US 4,673,058 G Enterprises (osti record): elliptical, 2 baffles low-f tuning chamber, perforated transfer + outlet, elliptic tube HF chamber. no dims.
- US 4,234,054 1978 multi-duct glasspack: 2 louvered tubes (louvres protrude inward), each wrapped in glass/ceramic mat + common wrap; 3 tested.
- US 12,163,450 2022 spiral slit resonator core, no dims.
- US 6,571,910 Quiet Storm 2003: fiber metal liner Technetics FM109 0.125 in; normalized flow resistance 0.2-2.0 (~1.0); IPA-100 625 holes/in2 mention.
- US 8,256,569 Huff&Huff 2012: dissipative layer 0.15 g/cm3 (150 g/L) example, <0.30 limit, pref <0.15; thickness 0.5-6 in; 2.5 in pipe; effective above 400 Hz; 500-1000 F.
- AU2001276892 (WO2002006643) OC/Futaba 2000: two-layer fill each 80-200 g/L, max ~300 g/L; fibre 10-30 um; housing ID 5 in (120 mm)[sic], partition 3.3/3.2 in (83/80 mm), inner housing OD 2 in (50 mm), perforations 0.25 in (6 mm), min layer 10 mm; gas 650-900 C; gradient 10-15 C/mm; higher density -> more absorption <400 Hz.
- US 2001/0011780 OC Sweden: preform, phenolic binder 3-30 wt%, powder 5-500 um.
- OC Silentex guide p14: ST2000 24 um 4800 tex; ST2070 24 um 7000 tex; Advantex use <740 C, annealing >=720 C, sintering (25% fusion) 800 C; simulated exhaust pH2 96C 100h <2% (wt loss).
- 3B R25H: 17-24 um, 600-4800 tex, softening 916 C, 2.62 g/cm3.
- Bies & Hansen 1980 App Acoust 13: K=3.18e-9 confirmed; rockwool table 73.3 kg/m3 8690; 68.0 6890; 69.0 5600; 36.5 3380/3560; 40.1 3860; ACI fibreglass diameters 6.5-9.4 um.
- OSU news 2003: Volvo mufflers 100,000 mi with continuous glass performed as new; 40 dB at 1500 Hz.
- dB killer listing (Walmart, C): 51 mm pipe, OD 37/51 mm, length 150 mm (5.91 in), stainless. AliExpress wiki: bores 20/25/30/35 mm.
- Dynomax guide (USAutoForce PDF): Ultra Flo welded 17218/17219 4.5x9.75 body, 19 OAL, 14 shell, 2.5 in; 17230 6 round 21/16; 21172 9 round 22/15 4 in; 17557 8.25x11.5 30/25 4 in; CRF packing, continuous perforated tube. Super Turbo 17730/17733 4.25x9.75 18.5/14 2 & 2.5 in; 17673 5.5x11 20/16 3 in; 17739 dual. Race Bullet 24215 4 rd 16.5/12 2.5; 24219 4 rd 23.5/16 3; 24233 6 rd 21/16 5; 24250 4 rd 9/6.5 3; CRF "up to 4 dBA". Thrush 17931/17631 4.25x9.75 18.5/14 2.25; tri-flow; VT 4.5x9.75 valve.
- US 4,735,283 Tenneco (Super Turbo flow director): 3 chambers, 3 tubes louvred in middle chamber, optional glass pack; flow director plate height ~1/2 end-chamber length; example tube 2-1/4 in OD, plate 2-1/2 in wide.
- US 4,192,401 Tenneco: inlet louvre patch area ~110% of tube area (>=100%); resonator orifice 5-15% of flow; shell ~6 in; tubes 1.75 in OD example; targets 40-700/700-2000/2000-4000 Hz.
- Dickey 2001 J46: louvre = 4 rows x 4 pairs (8 openings) butterfly, stamped projecting into branch duct; eq21 slope 9.57 confirmed (validity ut/(w dp)>0.05); eq20 leq/leq0 = 0.58+0.42exp(-23.6(x-0.03)) x>0.03; 200-1000 Hz; 0-36.6 m/s; orifice spacing ~5 d.
- Aalco: pattern 6011 3 mm holes 5.66 mm triangular pitch 25% open; 409/304; OD 32-76.2; wall 1.2 mm. WPS: walls 0.55/0.70/1.20, 35-76.2 OD, 6011 main pattern, 304/409/316L.
- Accurate Perforating booklet: round patterns (e.g. 3/32 on 5/32 32%, 1/8 on 3/16 41%, 3/32 on 3/16 22%, 1/8 on 1/4 23%, 5/32 on 1/4 35%, 3/16 on 5/16 33%).
- Speedway Granatelli 91001322: 13 x 9.5 x 6 in oval, 3 in, 304, fiberglass + stainless packing.
- Car Craft muffler shootout (forum relay, bangshift, C): flow cfm @28 inH2O, idle/WOT dB, avg hp 355 SBC. table saved below.
  Race Magnum 528.64/94/133/298.8; Thrush Magnum glasspack 507.40/92/128/297.7; Summit welded 343.38/92/125/295.6; Flowtech Afterburner 342.20/92/124/294.8; Dynomax Super Turbo 333.94/89/123/292.6; Summit Turbo 331.16/89/124/291.5; Hooker Super Comp 320.96/90/125/292.8; Thrush Boss Turbo 297.36/90/123/292.1; Hooker Competition 232.46/92/122/286.8
- Ceramic: Morgan Cerablanket 1260 C class / 1180 C cont; Cerachem 1430/1315; Kaowool 1260/1093; densities 64/96/128/160 kg/m3; Superwool Plus 1200/1050, melt 1325; Alkegen Bulk 1100T AES mean fibre 4.0 um cont 1100 C. Sudaglass basalt felt 13 um, max 982 C, cont >816 C. Merlin basalt 750 C max surface, wire wool reduces loss.
- Two Brothers: road repack 5,000 mi (also 3,000 in same doc), off-road 10 h; keep stainless wool wrap. GGB: packing compresses/breaks down -> louder/raspier.
