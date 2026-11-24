# Cam timing library: bases, stock and aftermarket cams, overlap and idle vacuum (2026-11-24)

Branch `agent110/p40`. Documentation and data only. `web/index.html`, the tests and `presets_verified.json` were not
edited. The data is in `validation/cam-library/` (see its README): 145 cams, the seat-to-0.050 in offsets by cam type,
the idle vacuum reports, each maker's timing convention, and the proposed corrections to the page's cam library.
29 web searches. About 51 pages and documents were opened, including 8 catalogues and technical PDFs.

## Summary for the shop (one page)

**The problem.** The header-length rule wants the exhaust opening point on a seat basis. Most cam cards print it at
0.050 in (1.27 mm) tappet lift. Most of the new library also has only 0.050 in events. The page's fallback adds 27°.
That figure is not wrong on average, but it hides two things:

1. **"Seat" is not one thing.** COMP Cams and Lingenfelter take advertised timing at 0.006 in (0.15 mm) tappet lift.
   GM's own LS3 seat events are at 0.004 in (0.10 mm). Crane says outright that its advertised durations are not taken
   at any consistent lift. On similar hydraulic roller lobes, the 0.004 in exhaust opening sits about 4–5° earlier
   than the 0.006 in one.
2. **The gap depends on the lifter type.**

| Cam type and the card's seat basis | EVO(seat) − EVO(0.050 in) | Range seen | n | Change from +27°, at 6,500 rpm |
|---|---|---|---|---|
| Hydraulic roller, 0.006 in (COMP, Lingenfelter) | **+24°** | 23.5–26.5 | 16 | −3°: primary −0.4 in (−10 mm) |
| Hydraulic roller, 0.004 in / "SAE" (GM LS3, Ford Racing, Crane) | **+28°** | 27–31 | 247 | +1°: +0.1 in (+3 mm) |
| Hydraulic flat tappet, 0.006 in | **+25°** | 19–27 | 76 | −2°: −0.3 in (−7 mm) |
| Hydraulic flat tappet, Crane-style advertised | **+28°** | 28–35 | 211 | ±0 |
| Solid flat tappet (advertised near the lash point) | **+18°** | 16–31 | 121 | −9°: −1.2 in (−30 mm) |
| Solid roller | **+17°** | 15–25 | 168 | −10°: −1.3 in (−33 mm) |
| OHC card on 1 mm valve lift → 0.1 mm "advertised" | **+20°** | 17.5–23 | 301 | −7°: −0.9 in (−23 mm) |
| Honda K20/K24 (VTEC high lobe), 1 mm → 0.1 mm | **+26.5°** | 21–28 | 12 | ±0 |
| Harley (0.050 / 0.053 in cards) | no seat data found | — | 0 | keep +27, labelled |

Each 10° of EVO moves the 850 rule's primary by about 1.3 in (33 mm) at 6,500 rpm. Solid-lifter and OHC cams are where
the single +27° is worst.

**Ranked changes to the tool**

| # | Change | Tag | Benefit | Effort |
|---|---|---|---|---|
| 1 | Replace the single +27° with the per-type table above. The key is the cam type plus the card's seat basis (0.006 in / 0.004 in or SAE / solid / 1 mm OHC). Show "estimate from N cams" with the range. | rule change | solid and OHC primaries no longer 0.9–1.3 in (23–33 mm) too long | S |
| 2 | Give each library cam its own seat check lift. LS3 seat events are at 0.004 in (0.1016 mm), not the page's fixed 0.006 in. Load the LS3's GM seat events (EVO 66° BBDC), so it needs no estimate. | new data | the stock LS3 length is from GM's own number | S |
| 3 | Add about 40 cams to `CAM_LIB` from `cams.csv`. Use the quality-A rows with events on a stated basis: GM LT4 Hot Cam and ZZ4, Ford Racing B/E/F/X/Z303, COMP LSR ×3, Lingenfelter ×3, Edelbrock ×4, Feuling M8 ×9 and Twin Cam ×3, S&S Twin Cam ×7, Kelford 4G63 and Zetec. The durations-only rows (Crane, Isky, COMP XFI) can come in as "events assume straight-up install". | new data | the cam a customer names is usually in the list | M |
| 4 | Add `0.053 in (Harley aftermarket)` to "Cam events measured at". Relabel the 1 mm option "1 mm valve lift (most OHC cards)". | label | Harley and OHC cards entered on the right basis | S |
| 5 | Show overlap on both bases with each cam: stock LS −21 to −35° at 0.050 in, street LS −17 to +17°, drag solid roller +50°, Harley +6 to +66°. Use it for the idle-lope cue (item 4 of the sound model). | new feature | the "lope" a customer asks about has a number | S |
| 6 | Idle vacuum: show "expect about X inHg (kPa)" from `idle_vacuum.csv` against overlap. Label it "maker claims and owner reports, low confidence". | new data | power-brake and idle warnings for big cams | S |
| 7 | Phaser engines (LT1/LT4/LT2, Coyote, Gen III Hemi): EVO is a range. No maker range was found for these. Label "one phaser position, range not published". Use the published ranges where they exist (BMW VANOS, Mitsubishi 4B11 MIVEC: EVO 9–44° BBDC, Ducati DVT). | label | no false precision | S |
| 8 | Owner measurement: degree the customer's cam at 0.006 in and 0.050 in (or 1 mm) once per job. It costs about 20 minutes with a degree wheel and a dial indicator. It removes the estimate altogether. | needs an owner measurement | exact EVO | S |

## 1. Bases and conversions

**What makers use** (`conventions.csv`; quality A unless marked):

* **COMP Cams.** Hydraulic cards give duration and seat events at 0.006 in tappet lift, and duration at 0.050 in. The
  146-456-11 card prints "@ 0.006" tappet lift". The LSR pages list the valve timing at 0.006 in.
* **Lingenfelter.** Durations at 0.006 and 0.050 in. The events are at 0.050 in tappet lift.
* **Crane.** Its catalogue FAQ says advertised durations "are not taken at any consistent point of lifter rise". Events
  for degreeing are at 0.050 in lifter rise. Valve lift is lobe lift times the maker's rocker ratio. The centreline
  is only a reference, because most lobes are asymmetric.
* **Ford Racing.** The chart prints "Duration (SAE)" and events at 0.050 in tappet lift. LSA is the average of the two
  printed lobe centres.
* **GM.** The LS3 briefing gives events at 0.004 in and at 0.050 in. Its centrelines (120 / 115) are not the midpoints
  of the 0.050 in events (121 / 112.5).
* **Kelford.**
  * Pushrod tables: advertised at 0.006 in cam lift (most), 0.004 in (AU Falcon) or 0.010 in (some), and duration
    at 0.050 in.
  * OHC tables: advertised at 0.1 mm valve lift and duration at 1 mm valve lift, including its OEM reference rows.
* **Edelbrock.** It prints "0.006 in lift" and "0.050 in lift". Its 0.006 in durations are 74–85° longer than the
  0.050 in ones, against about 50° for COMP, so the two are not comparable.
* **EngineLabs (Erson article, B).** "Most manufacturers use a lobe lift spec of 0.004 or 0.006 inch".
* **Harley.** Red Shift prints duration at 0.053 in. Feuling prints events and duration at 0.050 in. S&S prints no
  basis.
* **Ducati.** The 999RS manual page checks timing at 5 mm valve lift with zero clearance, as the page reads. The DVT's
  overlap is quoted at 1 mm valve lift.
* **BMW.** It quotes "opening period" (no lift point) and VANOS spread in crank degrees.
* **Honda.** VTC degrees are crank degrees (earlier brief, Hondata).
* **Not verified this pass:** SAE J604 itself, Lunati, Howards, Crower, Cam Motion, Texas Speed, BTR, Mopar factory,
  and the Japanese motorcycle manuals.

**Tappet lift and valve lift.** Valve lift is cam lift times the rocker ratio (Crane; Erson card: 0.320 in × 1.5 =
0.480 in, 12.2 mm). A 0.050 in tappet point is about 0.075–0.090 in (1.9–2.3 mm) at the valve with 1.5–1.8 rockers.
A "1 mm" OHC point is 0.039 in at the valve. The two checking heights are not interchangeable, which is why the OHC
offset is its own row.

**Offsets: method.**

* Catalogue half-differences come from `catalogue_offsets.py` on the Crane 2019 catalogue (780 cams) and
  `kelford_offsets.py` on the Kelford 2020 catalogue (301 OHC and 93 pushrod lobes). Each is
  (advertised − 0.050) ÷ 2 per lobe, which assumes a symmetric lobe.
* Card flanks (`analysis/flank_offsets.csv`) use cards that give the events on both bases. They show the asymmetry:
  * GM LS3 exhaust: opening flank 28° against a half-difference of 32°. The closing flank is 36°.
  * COMP LSR ×3: opening 23.5° against 25°. The closing flank is 25.5°.
* Modern hydraulic lobes have the short side on the opening flank, so EVO moves less than half the duration
  difference. That is why the table uses 24 and 28 and not the half-differences of 25 and 31–32.
* The COMP 201-428-17 Hemi card was left out. Its seat events sit on a 116° centreline while its card ICL is 119°
  (the phaser-parked position).
* **Confidence:** B for the hydraulic-roller values (three makers agree, with flank checks). B− for solid (one maker,
  and the advertised point moves with lash). B for OHC (one maker, 301 lobes).

## 2. Stock cams for the preset engines (`cams.csv`, kind = stock / factory performance)

**GM LS/LT.**

* **LS3.** Full card on both bases (A): 0.050 in IVO 19° ATDC, IVC 43° ABDC, EVO 38° BBDC, EVC 7° BTDC. At 0.004 in:
  7 / 80 / 66 / 29. Lift 0.551 / 0.525 in (14.0 / 13.3 mm), 1.7 rockers, LSA 117°.
* **LS1** (four model-year cams), **LS6** ×2, **LS2** ×2 (12574519, 12593206), **LS7** 12638426 (211/230, 121°),
  **LS9** (0.050 in events from the page's GM card), **LT1** (200/207, 116.5°) and **LT4** (189/223, 120°): durations
  and LSA. No install ICL is published, so the events are not filled. Their overlap comes from the LSA alone.
  * At 0.050 in, stock LS overlap is −21 to −35°.
* **L92, LQ4/LQ9, LSA, LT2: not found** (the LT2's timing is unpublished, per the earlier brief).

**GM small-block (Chevrolet Performance catalogue page, A).** All at 0.050 in, with valve lift on 1.5 rockers:

| Part no. | Cam | Type | Duration in / ex | Lift in / ex | LSA |
|---|---|---|---|---|---|
| 3896962 | 350/290 HP | flat tappet | 222 / 222 | 0.450 / 0.460 in | 114 |
| 24502476 | 350 HO | flat tappet | 212 / 222 | — | 112.5 |
| 14097395 | HT383 | roller | 196 / 206 | — | 109 |
| 10185071 | ZZ4 / Fast Burn | roller | 208 / 221 | 0.474 / 0.510 in | 112 |
| 24502586 | LT4 Hot Cam | roller | 218 / 228 | 0.492 in (0.525 on 1.6) | 112 |

Two off-highway roller cams are also in the file.

**Ford.**

* 5.0 HO: 266/266 advertised (SAE), 0.444 in (11.3 mm), ICL 116 / ECL 115.
* Coyote: Gen 1 "total duration" 260/263 (lift point not stated). Valve lift 12 / 13 / 14 mm for Gen 1 / 2 / 3. The
  Ti-VCT phaser range is **not published** in either Ford technical reference.
* Barra BA and FG, and EcoBoost 3.5 Gen 1 and Gen 2: OEM rows from Kelford (advertised and 1 mm).

**Mopar.**

* 5.7 Eagle VVT: 186/208 at 0.050 in, 0.499 / 0.493 in, 115°.
* 6.4 non-MDS: 215/221, 0.574 / 0.541 in, 121° (vendor article, C).
* Phaser range not found.

**Fours and sixes.**

* Mitsubishi:
  * 4G63 Evo VIII events: 17 / 59 / 57 / 15 (lift point not stated).
  * 4B11 MIVEC ranges: EVO 9–44° BBDC. The full-load value is not published.
* Porsche 9A1 3.6: 19° ATDC / 62 / 40 / 3° BTDC.
* Datsun L24: 16 / 52 / 54 / 14.
* Kelford OEM rows (advertised and 1 mm): Mazda MZR LF-VE and L3-VDT (intake centreline 124° retarded to 88° advanced),
  Nissan RB30 and VK56DE, BMW B58 (256/264 adv, 206/210 at 1 mm, 9.17 / 9.80 mm).
* BMW N54/N55/S55/S58 opening periods and VANOS spreads, and S54/S65/S85 VANOS ranges (training manuals, A).
* Audi 4.2 FSI RS4 durations 230/220 and Mazda ND 1.5 event angles 254/249 (lift points not stated).
* Honda K20Z3 VTC 50° crank and B18C5 high-cam increments (press data).
* **Honda VTEC low and high lobe events, 2JZ, 4A-GE, 3S-GE, SR20, RB26, EJ, Porsche air-cooled and the sport-bike
  fours: not found** this pass. Kelford publishes no OEM rows for them, and the forum and seller pages had no card.

**Motorcycles.**

* Ducati 999RS: −20 / 29 / 31 / −24 at 5 mm valve lift. Lifts 15.25 / 14.0 mm.
* Ducati DVT overlap at 1 mm: −37 to +53° (Testastretta 11°: 11°).
* **Harley stock Twin Cam and Milwaukee-Eight cams: not found** (Feuling and Fuel Moto hold them in images only).

## 3. Common aftermarket cams (`cams.csv`, kind = aftermarket; 93 cams)

* **LS:**
  * COMP LSR 219/227, 235/243 and 146-456-11, with seat events.
  * COMP XFI ×10 (54-408-11 to 54-446-11, from the table Enginetech reprints).
  * Lingenfelter GT9, GT19 and L210065297, with 0.050 in events.
  * Isky 271 series ×6; Edelbrock 2215 / 2216 (with vacuum); Summit 8708; Melling 22423.
  * Crane: 6 cathedral-port, 2 rectangular-port, 2 LS7 and 1 solid roller.
  * Maker rpm ranges are given, for example LSR 235/243: 2,200–7,200 rpm.
* **SBC:**
  * COMP XR282HR-10 (with vacuum), XE274H, Nitrous HP 218/230 and 288BR-6.
  * Edelbrock 7102; Clay Smith H-264; Crane ×5 (hydraulic and solid flat tappet, and solid roller).
  * BBC: COMP 294RX-8 and Edelbrock 2162.
* **SBF:** Ford Racing B303, E303, F303, X303 and Z303 (events on both bases), and Crane ×3.
* **Gen III Hemi:** COMP 201-428-17 (seat events), Crane ×3, Texas Speed stage 3 and the COMP Stage 2 kit (vendor
  article, C).
* **Harley:**
  * Feuling M8 ×9 and Twin Cam ×3, events at 0.050 in.
  * S&S Twin Cam ×7, Red Shift ×5 (0.053 in).
  * Harley cams have far more overlap at the checking lift (+6 to +66°) than V8 street cams.
* **Coyote: not covered.** No maker card was reached. Comp and Ford Racing Coyote cams came only through retailer
  pages that refused fetching.

## 4. What the cam does to idle, in numbers (`idle_vacuum.csv`)

Overlap at 0.050 in for each library cam is in `cams.csv` (`overlap_dur_basis`), with the seat value
(`overlap_seat`). Typical bands at 0.050 in (derived):

| Class | Overlap at 0.050 in | Overlap at seat |
|---|---|---|
| Stock LS / LT | −21 to −35° | LS3: +36° at 0.004 in |
| Stock 5.7 Hemi | −33° | — |
| GM Hot Cam / ZZ4 | −1 / −9.5° | — |
| Street LS (COMP XFI, LSR, Isky, Crane) | −17 to +17° | 28–70° |
| SBF Ford Racing | 0 to +10° | 60–66° |
| Drag solid roller | +50° | 82° |
| Harley street | +6 to +40° | — |
| Harley race | +50 to +66° | — |

**Idle vacuum reported.** Maker claims (A):

| Cam | Engine | Overlap at 0.050 in | Idle vacuum |
|---|---|---|---|
| COMP XR282HR-10 | SBC | 13° | 9 inHg (30 kPa) at 800 rpm; 11.5 inHg (39 kPa) at 1,000 rpm, no load |
| Edelbrock 2215 | LS1 346 ci (5.67 L) | −2° | 12 inHg (41 kPa) at 1,000 rpm |
| Edelbrock 2216 | LS1 346 ci (5.67 L) | 14° | 10 inHg (34 kPa) at 1,000 rpm |
| Clay Smith H-264 | — | −6° | 15–16 inHg (51–54 kPa) |

Stock or mild cams, properly tuned: 15–21 inHg (51–71 kPa) (Olsen 2014, B).

Owner reports (C), ten setups, for example:

* Summit 8708 on a 5.3 L (11°): 8–10 inHg at 800 rpm.
* Crane 246/254 solid roller on a 427 (30°): about 9 inHg.
* Crane 264/270 on an L88 (43°): about 7 inHg at 1,200 rpm.
* XE274H on a 331: 10.5 inHg, and 13 inHg with gapless rings. So ring seal alone moved idle vacuum by 2.5 inHg.

**Correlation.** No published overlap-to-vacuum or duration-per-litre correlation was found. From the three maker
points at 1,000 rpm (derived, low confidence), idle vacuum falls by about 0.1–0.15 inHg (0.3–0.5 kPa) per degree of
0.050 in overlap on a 5.7–6 L V8. It goes from 12 inHg at −2° to 10 inHg at +14°. Owner reports put +30 to +43° at
7–9 inHg even at 900–1,200 rpm. Use these only as a labelled range on the page.

## What the tool does today (checked by grep on `windows-app` at 253c951)

* `CAM_LIB` holds six GM cams (LS3, LS9, LS7, LS6, LS1, LT1) with 0.050 in events. LS3 and LS9 events are from GM
  data. The other four are `straightUp(...)` with `assumed: true`. The fields are bore, stroke, CR, cam, lift, valves,
  rated, src and an optional flow bench.
* `f-camat` offers seat, 0.050 in and 1 mm. `CAM_CHECK_SEAT` is fixed at 0.1524 mm (0.006 in), and `camLibFill` sets
  0.050.
* `calcFour` uses `ED = 180 + p.evo` as typed. **The +27° conversion the brief mentions was not found on this
  commit.** It is presumably on another branch, so check it there.
* The proposed edits are in `validation/cam-library/page_corrections.csv`.

## How to validate

* Length rule: run the LS3 with the GM seat EVO 66° against the +27 estimate (38 + 27 = 65°). They should agree within
  1°. A solid roller (COMP 294RX-8) should give a primary about 1.3 in (33 mm) shorter with +17 than with +27.
* Data integrity: `build_tables.py` asserts unique ids. Checks run by hand this pass:
  * Ford Racing durations equal IVO + IVC + 180.
  * The Lingenfelter GT19 card adds up (−0.5 + 47.5 + 180 = 227).
  * Two printed inconsistencies were found and noted, not fixed: Feuling #1340 and Red Shift RS 525.
* Owner check: degree one cam at 0.006 in and 0.050 in, and compare it with the table for its type.

## Sources (opened this pass)

* GM / Corvette Action Center, LS3 technical briefing p.6 (2007).
* Chevrolet Performance small-block cam chart (Crate Engine Depot PDF).
* Ford Racing camshaft specification chart; Ford Performance Coyote Technical Reference and Gen 2 reference.
* Crane Cams 2019 catalogue (TruckID PDF) and master catalogue (CARiD PDF).
* Kelford Cams Catalogue 2020 global (epartrade PDF).
* COMP Cams LSR 219/227 and 235/243 and XR282HR-10 product pages; COMP 146-456-11 card (forum attachment); COMP
  201-428-17 spec sheet (CARiD).
* Lingenfelter cards L210150309, L210116006 and L210065297.
* Isky LS sheet; Edelbrock 2215/2216 brochure (Speedway), 7102 and 2162 instructions; Melling 22423; Summit
  SUM-8708R1; Clay Smith H-264-0-B.
* Enginetech LS catalogue 2015; EngineLabs LST lobes pt. 3 and Erson cam-card article (J. Smith, 2020).
* Feuling cam specs; S&S cam specs; Zipper's Red Shift matrix (2019).
* Ducati 999RS manual page (ManualsLib); Motorcyclist DVT article (2015).
* 8020 Automotive 5.7 and 6.4 Hemi guides (Mayock, 2022).
* PSI Conversion LS2 guide.
* Corvette Forum and LS1Tech vacuum threads; Olsen, *Vacuum readings for tuning and diagnostics* (2014).
* URLs are in `validation/cam-library/analysis/build_tables.py` (SOURCES) and in every CSV row.

## Could not find or verify

* The text of SAE J604, and whether "SAE" on the Ford Racing chart means 0.006 in or 0.004 in.
* Lunati, Howards, Crower, Cam Motion, Texas Speed and BTR conventions and cards. Retailer pages (JEGS, Summit search,
  Thunderbike) and the forums refused fetching or loaded nothing.
* Comp's advertised point for solid lifters, and Crane's for each lifter type.
* Install ICLs for the LS1/LS2/LS6/LS7/LT1/LT4 production cams. GM cam cards for the LS7, LSA, L92 and LQ4/LQ9. The
  LS9 card was not re-opened.
* Phaser ranges and parked and full-load positions for the LT1/LT4/LT2, Coyote Gen 1–4, Gen III Hemi VVT and Voodoo/
  Predator/Godzilla cams.
* Honda VTEC low and high lobe events (B16, B18C, K20, K24, F20C), and Toyota 2JZ/4A-GE/3S-GE, Nissan SR20/RB26/VQ,
  Subaru EJ and Porsche air-cooled stock events.
* Japanese sport-bike fours and Harley stock Twin Cam and Milwaukee-Eight events.
* Seat timing of any Harley cam, so there is no Harley offset.
* Any published correlation between overlap (or duration per litre) and idle vacuum. The relation above is derived
  from three maker points.
* Whether the 850 rule's originators meant seat or 0.050 in timing (carried over from the source audit).
