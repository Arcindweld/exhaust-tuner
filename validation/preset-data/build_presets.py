"""Builds presets_verified.json from the records below (all sources read 2026-11-23).

    python3 -I validation/preset-data/build_presets.py validation/preset-data/presets_verified.json
"""
import json, math, sys

OUT = sys.argv[1]
READ = "2026-11-23"

SRC = {
 "ford18eu":   ("Ford of Europe", "2018 Ford Mustang technical specifications (EU)", 2018, "https://media.ford.com/content/dam/fordmedia/Europe/documents/productReleases/Mustang/2018Ford_Mustang_Tech_Spec_EU.pdf", "maker data"),
 "wards18":    ("WardsAuto", "'18 Ford Mustang (test drive, spec box)", 2018, "https://wardsauto.com/test-drives-new-vehicles/-18-ford-mustang", "magazine"),
 "fordcoyref": ("Ford Performance", "Coyote Technical Reference (Gen 1 / Gen 2 / Gen 3 comparison)", None, "https://www.performanceparts.ford.com/download/PDFS/Coyote Technical Reference2.pdf", "maker data"),
 "ford16us":   ("Ford Motor Co.", "2016 Ford Mustang tech specs", 2015, "https://media.ford.com/content/dam/lincolnmedia/lna/us/product/2016/2016-Ford-Mustang-Tech-Specs.pdf", "maker data"),
 "ford26us":   ("Ford Motor Co.", "2026 Mustang technical specs", 2025, "https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2026/specs/2026_Mustang_Technical_Specs.pdf", "maker data"),
 "fordA50NA":  ("Ford Racing", "Instruction sheet M-6007-A50NA 5.0L 4V TiVCT crate (2011 Mustang based)", None, "https://www.performanceparts.ford.com/download/instructionsheets/FordInstShtM-6007-A50NA.pdf", "maker data"),
 "fordA50NAB": ("Ford Performance", "Instruction sheet M-6007-A50NAB 5.0L Gen 3 Aluminator NA (2018-22)", 2021, "https://performanceparts.ford.com/download/instructionsheets/IS_M-6007-A50NAB_100121.PDF", "maker data"),
 "fordM50C":   ("Ford Performance", "M-6006-M50C 2018-21 Mustang 5.0 Coyote 460 hp long block", None, "https://performanceparts.ford.com/part/M-6006-M50C", "maker data"),
 "jegsM50C":   ("JEGS", "Ford Performance M-6007-M50C Coyote 5.0L Gen III crate engine", None, "https://www.jegs.com/i/Ford+Performance/397/M-6007-M50C/10002/-1", "reputable vendor"),
 "fordF50":    ("Ford Racing", "M-6007-F50 5.0L H.O. engine instructions, page 2 (manual site copy)", None, "https://www.manualsdir.com/manuals/103250/ford-m-6007-f50.html?page=2", "maker manual (hosted by manual site)"),
 "fordB50":    ("Ford Racing", "Instruction sheet M-6007-B50/B51/XE3/XB3 5.0L H.O. long block", None, "https://performanceparts.ford.com/download/instructionsheets/FordInstShtM-6007-B50.pdf", "maker data"),
 "fordcams":   ("Ford Racing", "Ford Racing camshaft specifications (catalogue table)", None, "https://www-performanceparts.app.ford.com/download/pdfs/FordRacingCamshaftSpecs.pdf", "maker data"),
 "fordtips":   ("Ford Racing", "Engine building tips and specs", None, "https://PerformanceParts.Ford.com/download/pdfs/EngineBuildingTipsSpecs.pdf", "maker data"),
 "elgin302":   ("Elgin Industries", "Engine details: Ford 302 CID (5.0L) gas 1968-01, camshaft high performance", None, "https://catalog.elginind.com/engine/ford/camshaft-high-performance/d4527cfd-fc44-4fbc-9d6d-30e55468595d", "reputable vendor (cam maker catalogue)"),
 "msd8455":    ("MSD Ignition", "Installation instructions 8455 (Ford 5.0 distributor)", None, "https://images.carid.com/msd/items/pdf/8455-frm28626-installation-instructions.pdf", "reputable vendor"),
 "msd99":      ("MSD Ignition (via CJ Pony Parts)", "Distributor installation instructions", None, "https://www.cjponyparts.com/media/images/install-pdf/install_dist99.pdf", "reputable vendor"),
 "speedwayfo": ("Speedway Motors", "Engine firing order 1-8-4-3-6-5-7-2: GM, Ford, Mopar and more", None, "https://www.speedwaymotors.com/the-toolbox/engine-firing-order-1-8-4-3-6-5-7-2-gm-ford-mopar-and-more/145781", "reputable vendor"),
 "aa1car":     ("AA1Car", "Ford firing orders", None, "https://aa1car.com/library/ford_firing_orders.htm", "secondary"),
 "rerev49":    ("ReRev", "Ford 4.9L firing order", None, "https://rerev.com/firing-orders/ford/4-9l/", "secondary (internally inconsistent)"),
 "am_exh":     ("AmericanMuscle", "Understanding Mustang exhaust systems", None, "https://www.americanmuscle.com/Customer-Service-Pages/understanding-mustang-exhaust-systems.html", "reputable vendor"),
 "gm_c8pre":   ("GM (press release reproduced by Corvette Action Center)", "2020 Corvette preliminary specifications", 2019, "https://corvetteactioncenter.com/specs/c8-corvette/2020-corvette/press-release-2020-corvette-preliminary-specifications.html", "maker data (reproduced)"),
 "el_lt2":     ("EngineLabs", "The new 2020 Corvette LT2 engine", 2019, "https://www.enginelabs.com/?p=250281", "magazine"),
 "sae_lt2":    ("SAE Mobility Engineering (Automotive Engineering)", "More sting for the Stingray", 2019, "https://www.mobilityengineeringtech.com/component/content/article/49025-more-sting-for-the-stingray", "engineering magazine"),
 "hag_lt2":    ("Hagerty", "How the mid-engine Corvette's LT2 V-8 improves on the LT1", 2019, "https://www.hagerty.com/media/?p=6332", "magazine"),
 "corvsport":  ("CorvSport", "2020 Corvette specifications", None, "https://www.corvsport.com/2020-corvette-specifications/", "secondary (enthusiast site)"),
 "psi_ls1":    ("PSI Conversion", "LS guide: LS1", None, "https://psiconversion.com/tech/ls_guide/ls1", "reputable vendor"),
 "psi_ls6":    ("PSI Conversion", "LS guide: LS6", None, "https://psiconversion.com/tech/ls_guide/ls6.html", "reputable vendor"),
 "psi_ls2":    ("PSI Conversion", "LS guide: LS2", None, "https://psiconversion.com/tech/ls_guide/ls2.html", "reputable vendor"),
 "psi_ls3":    ("PSI Conversion", "LS guide: LS3", None, "https://psiconversion.com/tech/ls_guide/ls3.html", "reputable vendor"),
 "psi_ls7":    ("PSI Conversion", "LS guide: LS7", None, "https://psiconversion.com/tech/ls_guide/ls7.html", "reputable vendor"),
 "psi_lt4":    ("PSI Conversion", "LT guide: LT4", None, "https://www.psiconversion.com/tech/lt_guide/lt4.html", "reputable vendor"),
 "holley_ls":  ("Holley", "Gen III / Gen IV LS engine specs, dimensions and engine history", None, "https://www.holley.com/blog/post/gen_iii_gen_iv_ls_engine_specs_dimensions_and_engine_history/", "reputable vendor (table has typos)"),
 "gm_ls3tech": ("GM (technical feature reproduced by Corvette Action Center)", "Ruthless pursuit of power: in-depth look at the 2008 Corvette LS3, page 6", 2007, "https://corvetteactioncenter.com/specs/c6/2008/ls3_page6.html", "maker data (reproduced)"),
 "el_ls3x3":   ("EngineLabs", "LS3 x 3: comparing three performance cams on the engine dyno", None, "https://www.enginelabs.com/?p=59556", "magazine"),
 "gm_ls7":     ("GM (Corvette Action Center reproduction)", "2006 Corvette Z06 LS7 engine", 2005, "https://corvetteactioncenter.com/specs/c6/2006/z06/ls7.html", "maker data (reproduced, preliminary ratings)"),
 "autospeed7": ("AutoSpeed", "GM's LS7 7-litre V8", 2005, "https://autospeed.com.au/cms/A_111318/printArticle.html", "magazine"),
 "gmpm_ls7c":  ("GM Performance Motor", "Chevrolet LS7 camshaft 12638426", None, "https://gmperformancemotor.com/parts/12638426.html", "reputable vendor (GM parts dealer)"),
 "hawks_ls7c": ("Hawks Motorsports", "GM Performance 7.0L factory LS7 camshaft 211/230 .593/.588 121 LSA", None, "https://www.hawksmotorsports.com/gm-performance-7-0l-factory-ls7-camshaft-211-230-593-588-121-lsa/", "reputable vendor"),
 "chev_lsx":   ("Chevrolet Performance", "Compare LSX engines", None, "https://www.chevrolet.com/performance/crate-engines/compare-lsx-engines", "maker data"),
 "stla20":     ("FCA US (Stellantis)", "2020 Dodge Challenger and Challenger SRT specifications", 2020, "https://a3.myautoworld.com/wp-content/uploads/2020/08/2020_DG_Challenger_ChallengerSRT_Specs.pdf", "maker data (hosted copy)"),
 "stla13":     ("Chrysler Group", "2013 SRT Challenger specifications", 2012, "https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/specs/2013_SRT_DodgeChallenger_SP.pdf", "maker data"),
 "mct392":     ("MuscleCarsAndTrucks", "Apache HEMI 392 6.4 L V8 information", None, "https://www.musclecarsandtrucks.com/engines/apache-hemi-392-6-4-liter-v8-information-specs-details-applications-facts/", "magazine (enthusiast)"),
 "holley392":  ("Holley", "Mopar Performance 392 / 6.4L 485 HP HEMI crate engine 68303090AA", None, "https://www.holley.com/products/discontinued_product/parts/68303090AA", "reputable vendor"),
 "por_carT":   ("Porsche Cars North America", "911 Carrera T technical specifications (PCNA18_0997)", 2018, "https://newsroom.porsche.com:443/dam/jcr:5f199493-a856-4873-86c9-25fe706fdc6d/PCNA18_0997_us.pdf.PDF", "maker data"),
 "por_17car":  ("Porsche Cars North America", "2017 911 Carrera and Carrera S (PCNA18_0115)", 2016, "https://download.newsroom.porsche.com/dam/jcr:29e27626-6871-4885-93cc-cb48d10b76b9/PCNA18_0115_us.pdf", "maker data"),
 "por_c4":     ("Porsche AG newsroom", "New all-wheel-drive sports cars (991.2 Carrera 4 / Targa 4)", 2016, "https://newsroom.porsche.com/en/products/porsche-new-all-wheel-sports-cars-11469.html", "maker data"),
 "por_992cab": ("Porsche AG newsroom", "911 Carrera Cabriolet data sheet (992)", None, "https://newsroom.porsche.com/dam/jcr:412f84c4-3a17-4aba-8758-987d495f473f/911%20Carrera%20_Carrera%20Cabv2.pdf", "maker data (labels misaligned in the PDF text)"),
 "cw78cbx":    ("Cycle World", "Honda CBX (April 1978)", 1978, "https://magazine.cycleworld.com/article/1978/4/1/honda-cbx", "magazine"),
 "cw79cbx":    ("Cycle World", "Cycle World Test: Honda CBX (January 1979)", 1979, "https://magazine.cycleworld.com/article/1979/1/1/honda-cbx", "magazine"),
 "mcs_cbx":    ("MotorcycleSpecs (reprinting a period magazine test)", "Honda CBX 1000 1978", None, "https://www.motorcyclespecs.co.za/model/Honda/honda_cbx1000-78.htm", "secondary"),
 "cbxclub7":   ("CBX Club (excerpt of a period technical article)", "Dave's page: CBX part 7", None, "https://www.cbxclub.com/davespage/cbx-7.html", "secondary (club)"),
 "cbxvalve":   ("CBX Club", "Valve adjustment notes (valve.pdf)", None, "https://www.cbxclub.com/protect/valve.pdf", "secondary (club)"),
 "repo_rs660": ("this repository", "validation/rs660-2026/stock_exhaust_research.md (2026-10-30; cites Aprilia owner's manual, 2021 service manual excerpt, EPA certification data)", 2026, "validation/rs660-2026/stock_exhaust_research.md", "prior repo research, sources not re-opened this round"),
 "repo_outback": ("this repository", "web/index.html preset note for the 2004 Outback 2.5i (Edmunds 2004 spec sheet; 2005 Outback owner's manual specifications page)", 2026, "web/index.html", "prior repo research, sources not re-opened this round"),
}

def S(*ids):
    for i in ids: assert i in SRC, i
    return list(ids)

def F(v, src, tag="verified", conf="high", note=None, unit=None):
    d = {"v": v}
    if unit: d["unit"] = unit
    d["src"] = src; d["tag"] = tag; d["conf"] = conf
    if note: d["note"] = note
    return d

def geo(b, s, n):
    cc = math.pi / 4 * (b / 10) ** 2 * (s / 10) * n
    return round(cc, 1)

def disp(b, s, n, src, stated=None, tag="verified"):
    cc = geo(b, s, n)
    d = {"bore_mm": F(b, src, tag), "stroke_mm": F(s, src, tag),
         "bore_in": F(round(b / 25.4, 3), [], "derived", note="bore_mm / 25.4"),
         "stroke_in": F(round(s / 25.4, 3), [], "derived", note="stroke_mm / 25.4"),
         "cc_geometric": F(cc, [], "derived", note="pi/4 x B^2 x S x %d = %.1f cc" % (n, cc)),
         "cuin_geometric": F(round(cc / 16.387064, 1), [], "derived", note="cc / 16.387")}
    if stated: d["cc_stated"] = F(stated, src)
    return d

E = []

# ---------------- Ford Coyote ----------------
E.append({"id": "ford-coyote-gen1", "engine": "Ford 5.0 Coyote Gen 1 (2011-14 Mustang GT; 2011-14 F-150)",
 "match": r"(2011.14 Ford Mustang GT|2013.14 Ford Mustang GT|Gen 1 Coyote|2011.14 Ford F-150) .*Coyote|Gen 1 Coyote",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": F(90, S("ford26us"), "verified", "medium", "Ford calls the Coyote a '90-degree V8' (2026 sheet); same block family"), "crank": F("cross-plane", S("jegsM50C"), "verified", "medium", "stated for Gen 3; Gen 1 assumed same family")},
 "firing_order": F("1-5-4-8-6-3-7-2", S("fordcoyref", "fordA50NA")),
 "firing_intervals_deg": F([90]*8, [], "derived", note="even-firing cross-plane V8: 720/8"),
 "geometry": disp(92.2, 92.7, 8, S("fordcoyref", "fordA50NA"), stated=4951),
 "cr": F(11.0, S("fordcoyref", "fordA50NA")),
 "valves_per_cyl": F(4, S("fordA50NA")),
 "valve_head_mm": {"in": F(37.0, S("fordcoyref", "fordA50NA")), "ex": F(31.0, S("fordcoyref", "fordA50NA"))},
 "cam": {"duration_total_deg": F({"in": 260, "ex": 263}, S("fordA50NA"), note="'Total Duration' (lift point not stated); crate engine built from 2011 Mustang parts"),
         "valve_lift_mm": F({"in": 12.0, "ex": 12.0}, S("fordcoyref"), conf="medium", note="A50NA crate sheet says 12 / 11 mm; sources disagree on the exhaust, use 12.0 / 12.0 (Ford's production comparison) and flag"),
         "valve_lift_mm_alt": F({"in": 12.0, "ex": 11.0}, S("fordA50NA")),
         "rocker_ratio": F(2.0, S("fordA50NA"), note="roller finger follower ratio as written"),
         "vct": F("Ti-VCT, mid-lock intake phaser; range in degrees not published", S("fordcoyref"))},
 "rev_limit_rpm": F(7000, S("fordcoyref"), conf="medium", note="crate sheet A50NA gives 'max rated speed 6800 rpm' for the crate engine"),
 "intake": {"throttle_mm": F(80, S("fordcoyref")), "manifold": F("composite, no charge-motion valves (Gen 1)", S("fordcoyref"))},
 "rated": [F({"hp": 420, "hp_rpm": 6500, "lbft": 390, "lbft_rpm": 4250}, S("fordcoyref"), note="Ford Performance comparison table (2013-14 rating)")],
 "rod_mm": None})

E.append({"id": "ford-coyote-gen2", "engine": "Ford 5.0 Coyote Gen 2 (2015-17 Mustang GT)",
 "match": r"2015.17 Ford Mustang GT \(Coyote|Gen 2 Coyote",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": F(90, S("ford26us"), conf="medium"), "crank": F("cross-plane", S("jegsM50C"), conf="medium")},
 "firing_order": F("1-5-4-8-6-3-7-2", S("fordcoyref")),
 "geometry": disp(92.2, 92.7, 8, S("ford16us", "fordcoyref"), stated=4951),
 "cr": F(11.0, S("ford16us", "fordcoyref")),
 "valves_per_cyl": F(4, S("ford16us")),
 "valve_head_mm": {"in": F(37.3, S("fordcoyref")), "ex": F(31.8, S("fordcoyref"))},
 "cam": {"valve_lift_mm": F({"in": 13.0, "ex": 13.0}, S("fordcoyref"))},
 "rev_limit_rpm": F(7000, S("fordcoyref")),
 "intake": {"throttle_mm": F(80, S("fordcoyref")), "manifold": F("composite shell-welded with runner pack and charge motion control valves", S("ford16us"))},
 "exhaust": {"manifold": F("stainless steel tubular headers", S("ford16us")), "pipe_in": F(2.25, S("am_exh"), conf="low", note="vendor text gives 2.25 in for 2015-18; not a Ford figure"), "crossover": F("H-style mid-pipe with resonator", S("am_exh"), conf="low")},
 "rated": [F({"hp": 435, "hp_rpm": 6500, "lbft": 400, "lbft_rpm": 4250}, S("ford16us"))]})

E.append({"id": "ford-coyote-gen3", "engine": "Ford 5.0 Coyote Gen 3 (2018-23 Mustang GT, Bullitt, Mach 1; M-6007-M50C)",
 "match": r"(2018.20 Ford Mustang GT|2022.23 Ford Mustang GT|2019.20 Ford Mustang Bullitt|2021 Ford Mustang Mach 1) \(Coyote|Gen 3 Coyote 5\.0 V8 \(2018.23",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": F(90, S("ford26us"), conf="medium"), "crank": F("cross-plane (forged steel)", S("jegsM50C"))},
 "firing_order": F("1-5-4-8-6-3-7-2", S("fordcoyref", "fordA50NAB")),
 "geometry": disp(93.0, 92.7, 8, S("ford18eu", "fordcoyref", "wards18", "fordA50NAB"), stated=5038),
 "cr": F(12.0, S("ford18eu", "wards18", "fordA50NAB")),
 "valves_per_cyl": F(4, S("ford18eu")),
 "valve_head_mm": {"in": F(37.7, S("fordcoyref", "fordA50NAB", "jegsM50C")), "ex": F(32.0, S("fordcoyref", "fordA50NAB", "jegsM50C"))},
 "cam": {"duration_total_deg": F({"in": 260, "ex": 263}, S("fordA50NAB"), conf="medium", note="Aluminator NA crate sheet; lift point not stated"),
         "valve_lift_mm": F({"in": 14.0, "ex": 14.0}, S("fordcoyref", "jegsM50C"), conf="medium", note="Aluminator NA sheet gives 13 / 13 mm (its own cams may differ); use 14.0 for the production Gen 3"),
         "vct": F("intake and exhaust phasers (Ti-VCT), exhaust phaser via in-head oil control valve", S("fordcoyref"))},
 "rod_mm": F(150.7, S("jegsM50C"), note="sintered steel rods, 618 g"),
 "rev_limit_rpm": F(7500, S("fordcoyref", "wards18", "jegsM50C")),
 "intake": {"throttle_mm": F(80, S("fordcoyref", "jegsM50C"), note="single 80 mm electronic"), "manifold": F("composite shell-welded with runner pack and charge motion control valves", S("ford18eu"))},
 "exhaust": {"manifold": F("stainless steel tubular manifold", S("ford18eu")), "valve": F("optional active-valve performance exhaust; quad tips standard", S("ford18eu"), conf="medium")},
 "fuel": F("port + direct injection", S("ford18eu", "wards18")),
 "rated": [F({"hp": 460, "hp_rpm": 7000, "lbft": 420, "lbft_rpm": 4600}, S("wards18", "fordM50C"), note="US 2018 Mustang GT; EU: 450 PS @ 7000, 529 Nm @ 4600 (ford18eu); Ford Performance comparison table lists 460 @ 6500 / 420 @ 4250, use the press figures")]})

E.append({"id": "ford-coyote-gen4", "engine": "Ford 5.0 Coyote Gen 4 (2024+ Mustang GT, Dark Horse)",
 "match": r"2024\+ Ford Mustang (GT|Dark Horse)|Gen 4 Coyote",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": F(90, S("ford26us")), "crank": F("cross-plane (GT); Dark Horse not stated", [], "unverified")},
 "firing_order": F("1-5-4-8-6-3-7-2", S("fordcoyref"), conf="medium", note="Ford's reference covers Gen 1-3; Gen 4 not stated"),
 "geometry": {"bore_in": F(3.66, S("ford26us")), "stroke_in": F(3.65, S("ford26us")), "note": "inch figures rounded on the sheet; research.json carries 93.0 x 92.7 mm from the Gen 4 crate page"},
 "cr": F(12.0, S("ford26us")),
 "intake": {"throttle_mm": F("2 x 80", S("ford26us"), note="dual 80 mm throttle bodies with dual air boxes")},
 "exhaust": {"manifold": F("stainless steel tubular headers", S("ford26us")), "valve": F("Active Valve Performance Exhaust option 19X raises the rating", S("ford26us"))},
 "rated": [F({"hp": 480, "hp_rpm": 7150, "lbft": 415, "lbft_rpm": 4900}, S("ford26us"), note="GT; with 19X 486 @ 7250 / 418 @ 4900"),
           F({"hp": 500, "hp_rpm": 7250, "lbft": 418, "lbft_rpm": 4900}, S("ford26us"), note="Dark Horse")]})

E.append({"id": "ford-37-cyclone", "engine": "Ford 3.7 Cyclone V6 (2015-17 Mustang V6)",
 "match": r"3\.7 Cyclone",
 "layout": {"cyl": 6, "arrangement": "V", "bank_angle_deg": None},
 "geometry": disp(95.5, 86.7, 6, S("ford16us"), stated=3727),
 "cr": F(10.5, S("ford16us")), "valves_per_cyl": F(4, S("ford16us")),
 "exhaust": {"manifold": F("cast iron", S("ford16us"))},
 "rated": [F({"hp": 300, "hp_rpm": 6500, "lbft": 280, "lbft_rpm": 4000}, S("ford16us"), note="2016 Mustang V6")]})

E.append({"id": "ford-23-ecoboost-s550", "engine": "Ford 2.3 EcoBoost (2015-23 Mustang)",
 "match": r"(2015.17|2018.23) Ford Mustang EcoBoost",
 "layout": {"cyl": 4, "arrangement": "inline"},
 "firing_order": F("1-3-4-2", [], "unverified", "medium", "tool's inline-4 default; no Ford source opened"),
 "geometry": disp(87.55, 94.0, 4, S("ford16us", "ford18eu"), stated=2261),
 "cr": F(9.5, S("ford16us", "ford18eu")), "valves_per_cyl": F(4, S("ford18eu")),
 "exhaust": {"manifold": F("three-port manifold integrated into the aluminium head (feeds a twin-scroll turbo)", S("ford16us", "ford18eu"))},
 "rated": [F({"hp": 310, "hp_rpm": 5500, "lbft": 320, "lbft_rpm": 2500}, S("ford16us"), note="2016; torque flat 2,500-4,500"),
           F({"ps": 290, "ps_rpm": 5400, "nm": 440, "nm_rpm": 3000}, S("ford18eu"), note="2018 EU rating")]})

E.append({"id": "ford-23-ecoboost-s650", "engine": "Ford 2.3 EcoBoost (2024+ Mustang)",
 "match": r"2024\+ Ford Mustang EcoBoost",
 "geometry": {"bore_in": F(3.30, S("ford26us")), "stroke_in": F(4.00, S("ford26us")), "cuin_stated": F(137.5, S("ford26us"))},
 "cr": F(10.6, S("ford26us")),
 "intake": {"turbo": F("single twin-scroll turbocharger", S("ford26us"))},
 "exhaust": {"manifold": F("3-port, integrated in the head", S("ford26us"))},
 "rated": [F({"hp": 315, "hp_rpm": 5500, "lbft": 350, "lbft_rpm": 3000}, S("ford26us"))]})

# ---------------- Ford pushrod V8 ----------------
E.append({"id": "ford-50-ho-roller", "engine": "Ford 5.0 HO 302 with hydraulic roller cam (1985-95 Mustang GT, 1993-95 Cobra)",
 "match": r"(1985|1986|1993|1994.95) Ford Mustang (GT|SVT Cobra).*5\.0|5\.0 HO 302 V8",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": F(90, [], "unverified", "high", "Windsor family; not restated in a source opened here")},
 "firing_order": F("1-3-7-2-6-5-4-8", S("fordF50", "fordB50", "msd8455", "msd99", "elgin302", "speedwayfo"),
                   note="MSD: applies 'only' to HO 5.0 engines with a hydraulic roller cam; Elgin: roller cams for 1985-89 HO use the 351W order"),
 "cyl_numbering": F("1-4 passenger bank front to rear, 5-8 driver bank", S("speedwayfo")),
 "geometry": disp(101.6, 76.2, 8, S("fordF50", "fordB50"), tag="verified"),
 "cr": F(9.0, S("fordF50", "fordB50"), note="nominal, Ford Racing crate long blocks built to production spec"),
 "valve_head_in": {"in": F(1.74, S("fordF50"), conf="medium", note="'production sizes' on the F50 sheet"), "ex": F(1.45, S("fordF50"), conf="medium")},
 "cam": {"type": F("hydraulic roller (first used in the 1985 5.0 HO)", S("fordtips")),
         "advertised_deg": F({"in": 276, "ex": 266}, S("fordF50"), conf="medium", note="1995 Mustang production cam, as written on the F50 sheet; Ford Racing's cam table lists the '5.0L HO' cam as 266 / 266 advertised"),
         "advertised_deg_alt": F({"in": 266, "ex": 266}, S("fordcams")),
         "lift_in": F(0.444, S("fordF50", "fordcams")),
         "centerline_deg": F({"in": 116, "ex": 115}, S("fordF50")),
         "lsa_deg": F(115.5, [], "derived", note="(116 + 115) / 2")},
 "chamber_cc": F(64.0, S("fordF50", "fordB50")),
 "exhaust": {"pipe_in": F(2.25, S("am_exh"), conf="low", note="vendor: 1979-2004 Mustangs 2.25 in"),
             "crossover": F("H-pipe with catalysts, mufflers ahead of the rear axle (1987-93)", S("am_exh"), conf="low")}})

E.append({"id": "ford-302-nonHO", "engine": "Ford 289 / 302 Windsor, standard (non-HO) cam (1968-81 cars, F-100 302)",
 "match": r"289 Hi-Po|1969.70 Ford Mustang Boss 302",
 "firing_order": F("1-5-4-2-6-3-7-8", S("elgin302", "speedwayfo", "aa1car", "rerev49")),
 "note": "Elgin: an HO cam in a standard 302 needs the distributor rewired to 1-5-4-2-6-3-7-8 and vice versa, so the order follows the cam. 1982-84 5.0 HO (flat tappet): rerev says the HO order starts in 1982 but the page contradicts itself; not settled. Stock 302 manifold dimensions for the F-100: not found."})

E.append({"id": "ford-fe-385", "engine": "Ford FE (390/427/428) and 385-series (429/460) big blocks",
 "match": r"428|Boss 429",
 "firing_order": F("1-5-4-2-6-3-7-8", S("speedwayfo", "aa1car"), note="FE and 429/460 both; the tool's 'sbf' key gives this order, so these presets are right")})

E.append({"id": "ford-351-modular", "engine": "Ford 351W / 351C / 351M-400 / Modular 4.6-5.4",
 "match": r"4\.6 [234]V|5\.4 (SC|3V|4V)|5\.8 Trinity",
 "firing_order": F("1-3-7-2-6-5-4-8", S("speedwayfo", "aa1car"))})

E.append({"id": "ford-voodoo-52", "engine": "Ford 5.2 Voodoo flat-plane V8 (GT350)",
 "match": r"Voodoo",
 "firing_order": F("1-5-4-8-3-7-2-6", S("aa1car")), "layout": {"crank": F("flat-plane", S("aa1car"))}})

# ---------------- GM LS / LT ----------------
E.append({"id": "gm-ls1", "engine": "GM LS1 5.7 (1997-2004 Corvette, 1998-2002 F-body, 2004 GTO)",
 "match": r"\(LS1\)|LS1 5\.7",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": F(90, [], "unverified", "high")},
 "firing_order": F("1-8-7-2-6-5-4-3", S("speedwayfo")),
 "geometry": dict(disp(99.01, 92.0, 8, S("psi_ls1"), tag="derived"), **{"bore_in_stated": F(3.898, S("psi_ls1")), "stroke_in_stated": F(3.622, S("psi_ls1"))}),
 "cr": F(10.2, S("psi_ls1", "holley_ls")),
 "valve_head_in": {"in": F(2.000, S("psi_ls1", "holley_ls")), "ex": F(1.550, S("psi_ls1", "holley_ls"))},
 "cam_by_year": [
   F({"years": "1997-99 Corvette", "dur050": [199, 207], "lift_in": [0.472, 0.479], "lsa": 117}, S("psi_ls1")),
   F({"years": "2000 Corvette", "dur050": [198, 209], "lift_in": [0.500, 0.500], "lsa": 115.5}, S("psi_ls1")),
   F({"years": "2001-04 Corvette", "dur050": [196, 208], "lift_in": [0.467, 0.479], "lsa": 116}, S("psi_ls1")),
   F({"years": "1998-2000 Camaro/Firebird", "dur050": [198, 209], "lift_in": [0.498, 0.497], "lsa": 119.5}, S("psi_ls1")),
   F({"years": "2001-02 Camaro/Firebird", "dur050": [196, 208], "lift_in": [0.467, 0.479], "lsa": 116}, S("psi_ls1"))],
 "chamber_cc": F(67, S("psi_ls1", "holley_ls")),
 "ports": F({"intake": "cathedral, 200 cc", "exhaust": "oval, 70 cc"}, S("psi_ls1")),
 "intake": {"throttle_mm": F(78, S("psi_ls1"), note="3-bolt; drive-by-wire on Corvette, cable on F-body and GTO")},
 "rated": [F({"hp": 350, "hp_rpm": 5600, "lbft": 365, "lbft_rpm": 4400}, S("holley_ls"), conf="medium", note="2001-04 Corvette rating")]})

E.append({"id": "gm-ls6", "engine": "GM LS6 5.7 (2001-04 Corvette Z06, 2004-05 CTS-V)",
 "match": r"(Z06|CTS-V) \(LS6\)|LS6 5\.7",
 "firing_order": F("1-8-7-2-6-5-4-3", S("speedwayfo")),
 "geometry": {"bore_in_stated": F(3.898, S("psi_ls6")), "stroke_in_stated": F(3.622, S("psi_ls6"))},
 "cr": F(10.5, S("psi_ls6", "holley_ls")),
 "valve_head_in": {"in": F(2.000, S("psi_ls6")), "ex": F(1.550, S("psi_ls6"))},
 "cam_by_year": [F({"years": "2001 Z06", "dur050": [204, 211], "lift_in": [0.525, 0.525], "lsa": 116}, S("psi_ls6")),
                 F({"years": "2002-04 Z06", "dur050": [204, 218], "lift_in": [0.555, 0.551], "lsa": 117.5}, S("psi_ls6"), note="Holley gives 0.551 / 0.547; use PSI")],
 "chamber_cc": F(65, S("psi_ls6", "holley_ls")),
 "intake": {"throttle_mm": F(78, S("psi_ls6"))}})

E.append({"id": "gm-ls2", "engine": "GM LS2 6.0 (2005-07 Corvette, 2005-06 GTO, 2006-07 CTS-V)",
 "match": r"\(LS2\)|LS2 6\.0",
 "firing_order": F("1-8-7-2-6-5-4-3", S("speedwayfo")),
 "geometry": dict(disp(101.6, 92.0, 8, S("psi_ls2"), tag="derived"), **{"bore_in_stated": F(4.000, S("psi_ls2")), "stroke_in_stated": F(3.622, S("psi_ls2"))}),
 "cr": F(10.9, S("psi_ls2", "holley_ls")),
 "valve_head_in": {"in": F(2.000, S("psi_ls2")), "ex": F(1.575, S("psi_ls2"))},
 "cam_by_year": [F({"years": "2005-06", "dur050": [204, 213], "lift_in": [0.520, 0.521], "lsa": 116}, S("psi_ls2")),
                 F({"years": "2007 Corvette/CTS-V", "dur050": [204, 211], "lift_in": [0.524, 0.524], "lsa": 117}, S("psi_ls2"))],
 "intake": {"throttle_mm": F(90, S("psi_ls2"))},
 "rev_limit_rpm": F(6600, S("gm_ls3tech", "autospeed7"), note="GM: LS3 limit 'the same as the LS2'")})

E.append({"id": "gm-ls3", "engine": "GM LS3 6.2 (2008-13 Corvette, 2010-15 Camaro SS manual, G8 GXP, SS)",
 "match": r"\(LS3\)|LS3 6\.2",
 "firing_order": F("1-8-7-2-6-5-4-3", S("speedwayfo")),
 "geometry": dict(disp(103.25, 92.0, 8, S("psi_ls3"), tag="derived"), **{"bore_in_stated": F(4.065, S("psi_ls3")), "stroke_in_stated": F(3.622, S("psi_ls3"))}),
 "cr": F(10.7, S("psi_ls3", "holley_ls")),
 "valve_head_in": {"in": F(2.165, S("psi_ls3", "holley_ls")), "ex": F(1.590, S("psi_ls3", "holley_ls"))},
 "cam": {"dur050": F([204, 211], S("gm_ls3tech", "psi_ls3", "el_ls3x3")),
         "dur004": F([267, 275], S("gm_ls3tech")),
         "lift_in": F([0.551, 0.525], S("gm_ls3tech", "psi_ls3")),
         "events050_deg": F({"ivo_atdc": 19, "ivc_abdc": 43, "evo_bbdc": 38, "evc_btdc": 7}, S("gm_ls3tech"), note="GM's .050 in points; the tool's CAM_LIB ls3 entry equals these"),
         "events004_deg": F({"ivo_btdc": 7, "ivc_abdc": 80, "evo_bbdc": 66, "evc_atdc": 29}, S("gm_ls3tech")),
         "centerline_deg": F({"in_atdc": 120, "ex_btdc": 115}, S("gm_ls3tech"), note="midpoints of the .050 events are 121 / 112.5, so GM's centrelines are not plain midpoints"),
         "lsa_deg": F(117, S("psi_ls3", "el_ls3x3"), note="GM: 'one degree more than the LS2'; (120 + 115) / 2 = 117.5"),
         "rocker_ratio": F(1.7, S("gm_ls3tech"))},
 "chamber_cc": F(68, S("holley_ls"), conf="medium", note="PSI says 70 cc"),
 "rev_limit_rpm": F(6600, S("gm_ls3tech")),
 "intake": {"throttle_mm": F(90, S("psi_ls3")), "manifold": F("Nylon-6 one-piece lost-core; quarter-wave tuners in the induction for intake noise", S("gm_ls3tech"))},
 "exhaust": {"manifold": F("cast iron manifolds (high-Si-Mo), about 25 % thinner wall than LS2", S("gm_ls3tech"))},
 "rated": [F({"hp": 430, "hp_rpm": 5900, "lbft": 424, "lbft_rpm": 4600}, [], "unverified", "medium", "preset's figure; GM tech page gives none; Holley says 436 / 428")]})

E.append({"id": "gm-ls7", "engine": "GM LS7 7.0 (2006-13 Corvette Z06, 2014-15 Camaro Z/28)",
 "match": r"\(LS7\)|LS7 7\.0",
 "firing_order": F("1-8-7-2-6-5-4-3", S("speedwayfo")),
 "geometry": disp(104.8, 101.6, 8, S("gm_ls7", "psi_ls7")),
 "cr": F(11.0, S("gm_ls7", "psi_ls7")),
 "valve_head_mm": {"in": F(56, S("gm_ls7", "autospeed7"), note="titanium; 2.205 in per PSI"), "ex": F(41, S("gm_ls7", "autospeed7"), note="sodium-filled; 1.610 in per PSI")},
 "cam": {"dur050": F([211, 230], S("gmpm_ls7c", "hawks_ls7c"), conf="medium", note="GM service cam 12638426; PSI gives 210 / 230"),
         "lift_in": F([0.593, 0.588], S("gmpm_ls7c", "hawks_ls7c"), note="with 1.8 rockers; PSI 0.593 / 0.589"),
         "lsa_deg": F(121, S("hawks_ls7c", "gmpm_ls7c"), conf="medium", note="PSI gives 120.5; tool CAM_LIB uses 120"),
         "rocker_ratio": F(1.8, S("gm_ls7"))},
 "chamber_cc": F(70, S("gm_ls7", "psi_ls7")),
 "ports": F({"intake": "raised square/rectangular, 259 cc", "exhaust": "D-port, 86 cc"}, S("psi_ls7")),
 "rev_limit_rpm": F(7000, S("gm_ls7"), note="AutoSpeed: up to 7,100"),
 "intake": {"throttle_mm": F(90, S("gm_ls7", "psi_ls7"))},
 "exhaust": {"manifold": F("hydroformed 4-into-1 tubular headers with 'quad flow' collector flanges", S("gm_ls7", "autospeed7")),
             "cats": F("close-coupled ('wide-mouth') catalysts at the header outlets", S("gm_ls7", "autospeed7")),
             "muffler": F("bi-modal mufflers, vacuum-actuated outlet valve, closed at low load", S("autospeed7"))},
 "lubrication": F("dry sump, 8 qt reservoir", S("gm_ls7")),
 "rated": [F({"hp": 505, "hp_rpm": 6300, "lbft": 470, "lbft_rpm": 4800}, S("psi_ls7")),
           F({"hp": 500, "hp_rpm": 6200, "lbft": 475, "lbft_rpm": 4800}, S("gm_ls7"), note="preliminary 2005 figures, superseded")]})

E.append({"id": "gm-ls9", "engine": "GM LS9 6.2 supercharged (2009-13 Corvette ZR1)",
 "match": r"\(LS9\)|LS9 6\.2",
 "cam": {"dur050": F([211, 230], S("holley_ls"), conf="low"), "lift_in": F([0.562, 0.558], S("holley_ls"), conf="low"), "lsa_deg": F(122.5, S("holley_ls"), conf="low")},
 "cr": F(9.1, S("holley_ls")),
 "note": "Only Holley's table (which has typos elsewhere). The tool's CAM_LIB ls9 carries lift 0.558 / 0.553 from its own source; not reconciled here."})

E.append({"id": "gm-lt2", "engine": "GM LT2 6.2 (2020+ Corvette C8 Stingray)",
 "match": r"\(LT2\)|LT2 6\.2",
 "firing_order": F("1-8-7-2-6-5-4-3", S("speedwayfo"), conf="medium", note="LS/LT family order"),
 "geometry": disp(103.25, 92.0, 8, S("gm_c8pre", "sae_lt2", "hag_lt2", "corvsport")),
 "cr": F(11.5, S("gm_c8pre", "el_lt2", "sae_lt2")),
 "chamber_cc": F(59, S("gm_c8pre", "el_lt2", "hag_lt2")),
 "valves_per_cyl": F(2, S("gm_c8pre")),
 "valve_head_mm": {"in": F(54.0, S("sae_lt2", "hag_lt2"), note="2.126 in (EngineLabs)"), "ex": F(40.4, S("sae_lt2", "hag_lt2"), note="1.590 in, sodium-filled")},
 "cam": {"ex_lift_mm": F(14.0, S("sae_lt2"), note="up from 13.5 on the LT1"), "duration": F(None, S("el_lt2"), "unverified", note="not published ('we don't have specific cam timing figures')"),
         "vvt": F("dual-equal variable valve timing", S("gm_c8pre"))},
 "rev_limit_rpm": F(6600, S("sae_lt2", "el_lt2"), conf="medium", note="CorvSport gives 6,500"),
 "intake": {"throttle_mm": F(87, S("gm_c8pre", "sae_lt2", "hag_lt2")), "runner_mm": F(210, S("sae_lt2"), note="8.27 in, equal-length"), "plenum_L": F(16.0, S("sae_lt2"), note="LT1: 13.5 L")},
 "exhaust": {"manifold": F("stainless 4-into-1 tubular headers, equal-length runners, tapered collectors", S("sae_lt2", "hag_lt2"), conf="medium", note="EngineLabs says iron 4-2-1 standard and tubular with Z51; SAE and Hagerty say tubular on the car; use tubular"),
             "cats": F({"per_bank": 1, "dia_mm": 132.1, "len_mm": 140.0, "vol_L": 1.9, "position": "close-coupled"}, S("sae_lt2"))},
 "lubrication": F("dry sump, 7.5 qt", S("gm_c8pre", "el_lt2")),
 "rated": [F({"hp": 495, "hp_rpm": 6450, "lbft": 470, "lbft_rpm": 5150}, S("gm_c8pre", "corvsport"), note="with performance exhaust"),
           F({"hp": 490, "hp_rpm": 6450, "lbft": 465, "lbft_rpm": 5150}, S("el_lt2", "sae_lt2"), note="standard exhaust")]})

E.append({"id": "gm-lt4", "engine": "GM LT4 6.2 supercharged (2015-19 Z06, 2017-24 ZL1, 2016-19 CTS-V)",
 "match": r"(Z06|ZL1|CTS-V) \(LT4\)|LT4 6\.2",
 "geometry": {"bore_in_stated": F(4.065, S("psi_lt4")), "stroke_in_stated": F(3.622, S("psi_lt4"))},
 "cr": F(10.0, S("psi_lt4")),
 "valve_head_in": {"in": F(2.126, S("psi_lt4")), "ex": F(1.590, S("psi_lt4"))},
 "cam": {"dur050": F([189, 223], S("psi_lt4")), "lift_in": F([0.492, 0.551], S("psi_lt4")), "lsa_deg": F(120, S("psi_lt4"))},
 "chamber_cc": F(65.47, S("psi_lt4")),
 "intake": {"throttle_mm": F(87, S("psi_lt4"))},
 "rated": [F({"hp": 650, "hp_rpm": 6400, "lbft": 650, "lbft_rpm": 3600}, S("psi_lt4"), note="640 / 630 in the CTS-V")]})

E.append({"id": "gm-lsx-crate", "engine": "Chevrolet Performance LSX376-B15 and LSX454 crate engines",
 "match": r"LSX376|LSX454",
 "records": [F({"name": "LSX376-B15", "bore_in": 4.065, "stroke_in": 3.622, "cr": 9.0, "dur050": [210, 230], "lift_in": [0.560, 0.555], "valves_in": [2.160, 1.550], "max_rpm": 6600, "hp": 473, "hp_rpm": 6000, "lbft": 444, "lbft_rpm": 5000}, S("chev_lsx")),
             F({"name": "LSX454", "bore_in": 4.185, "stroke_in": 4.125, "cr": 11.0, "dur050": [236, 246], "lift_in": [0.648, 0.648], "valves_in": [2.200, 1.610], "max_rpm": 7100, "hp": 627, "hp_rpm": 6300, "lbft": 586, "lbft_rpm": 5100}, S("chev_lsx"))],
 "note": "Proposed new engine-only presets (swap list); the sheet lists 'Regular pump' and 'Premium pump' for the B15 in two places."})

E.append({"id": "gm-sbc-classic", "engine": "Chevrolet small-block and big-block Gen I/II, Olds, Pontiac V8",
 "match": r"\b(L48|L78|L72|LS5|LS6 454|302\)|L98|LT1\)|LT4\)|ZZ4)\b",
 "firing_order": F("1-8-4-3-6-5-7-2", S("speedwayfo"), note="odd cylinders on the driver's side"),
 "note": "Firing order only; the classic presets' cams, valves and exhaust were not reached."})

# ---------------- Mopar ----------------
mop_fo = F("1-8-4-3-6-5-7-2", S("speedwayfo", "mct392"), note="Gen III HEMI; Speedway also gives it for SBM, BBM and the 426 HEMI")
E.append({"id": "mopar-57-hemi", "engine": "Mopar 5.7 HEMI (Eagle) as in the 2020 Challenger R/T",
 "match": r"5\.7 Hemi",
 "firing_order": mop_fo,
 "geometry": disp(99.5, 90.9, 8, S("stla20"), stated=5654),
 "cr": F(10.5, S("stla20")), "valves_per_cyl": F(2, S("stla20")),
 "rev_limit_rpm": F(5800, S("stla20"), note="electronically limited"),
 "exhaust": {"cats": F("dual close-coupled three-way catalysts, four heated O2 sensors", S("stla20")), "pipe_in": F(2.75, S("stla20"), note="dual 2.75 in active exhaust")},
 "rated": [F({"hp": 375, "hp_rpm": 5150, "lbft": 410, "lbft_rpm": 4300}, S("stla20"), note="manual"),
           F({"hp": 372, "hp_rpm": 5200, "lbft": 400, "lbft_rpm": 4400}, S("stla20"), note="automatic (Fuel Saver)")]})

E.append({"id": "mopar-64-392", "engine": "Mopar 6.4 HEMI 392 (Apache)",
 "match": r"6\.4 Hemi|392",
 "firing_order": mop_fo,
 "geometry": dict(disp(103.9, 94.6, 8, S("stla13"), stated=6417), **{"stroke_mm_alt": F(94.5, S("stla20"), note="2020 sheet; 94.6 (2013 sheet, crate engine) matches the stated 6,417 cc better: 94.5 gives 6,409.8")}),
 "cr": F(10.9, S("stla20", "stla13", "holley392")),
 "valve_head_mm": {"in": F(54.3, S("holley392", "mct392")), "ex": F(42.0, S("holley392", "mct392"))},
 "rev_limit_rpm": F(6400, S("stla20", "stla13", "holley392")),
 "intake": {"active_runners": F("long runners below 4,800 rpm, short above", S("mct392"), conf="low", note="enthusiast site; not in the maker sheets opened")},
 "exhaust": {"cats": F("dual close-coupled three-way catalysts", S("stla20", "stla13")), "pipe_in": F(2.75, S("stla20", "stla13"))},
 "rated": [F({"hp": 485, "hp_rpm": 6100, "lbft": 475, "lbft_rpm": 4100}, S("stla20"), note="2020 Scat Pack / SRT 392"),
           F({"hp": 470, "hp_rpm": 6000, "lbft": 470, "lbft_rpm": 4200}, S("stla13"), note="2013 SRT8 392")]})

E.append({"id": "mopar-62-sc", "engine": "Mopar 6.2 supercharged HEMI (Hellcat, Redeye)",
 "match": r"6\.2 SC Hemi|Hellcat|Trackhawk|TRX|Demon",
 "firing_order": mop_fo,
 "geometry": disp(103.9, 90.9, 8, S("stla20"), stated=6166),
 "cr": F(9.5, S("stla20")),
 "rev_limit_rpm": F({"Hellcat": 6200, "Redeye": 6500}, S("stla20")),
 "exhaust": {"pipe_in": F(2.75, S("stla20"), note="dual 2.75 in straight-through with twin electronic exhaust valves"), "cats": F("dual close-coupled three-way catalysts", S("stla20"))},
 "intake": {"airflow_cfm": F({"Hellcat": 1048, "Redeye": 1130}, S("stla20"), note="combined inlet airflow, three inlets")},
 "rated": [F({"hp": 717, "hp_rpm": 6000, "lbft": 656, "lbft_rpm": 4800}, S("stla20"), note="2020 Hellcat"),
           F({"hp": 797, "hp_rpm": 6300, "lbft": 707, "lbft_rpm": 4500}, S("stla20"), note="2020 Redeye")]})

E.append({"id": "mopar-36-pentastar", "engine": "Mopar 3.6 Pentastar V6 (2020 Challenger SXT/GT)",
 "match": r"Pentastar",
 "geometry": disp(96.0, 83.0, 6, S("stla20"), stated=3604),
 "cr": F(10.2, S("stla20")), "valves_per_cyl": F(4, S("stla20")),
 "rev_limit_rpm": F(6400, S("stla20")),
 "exhaust": {"cats": F("dual three-way catalysts", S("stla20"))},
 "rated": [F({"hp": 303, "hp_rpm": 6350, "lbft": 268, "lbft_rpm": 4800}, S("stla20"))]})

# ---------------- Porsche ----------------
E.append({"id": "porsche-9a2-30", "engine": "Porsche 9A2 3.0 twin-turbo flat-six (991.2 Carrera, Carrera S, Carrera T, GTS)",
 "match": r"991\.2, 3\.0 twin-turbo",
 "layout": {"cyl": 6, "arrangement": "flat (boxer)"},
 "geometry": disp(91.0, 76.4, 6, S("por_carT"), stated=2981),
 "cr": F(10.0, S("por_carT")), "valves_per_cyl": F(4, S("por_carT")),
 "rev_limit_rpm": F(7500, S("por_carT", "por_17car")),
 "turbo": F({"Carrera": "0.9 bar (13.1 psi)", "Carrera S": "1.1 bar (16 psi), larger compressor wheels"}, S("por_17car")),
 "exhaust": {"layout": F("Carrera: main muffler, two oval tailpipes; Carrera S: two exhaust flaps; Sport Exhaust: flaps open about 3,300 rpm, two central tailpipes", S("por_17car"))},
 "cam": {"varioCam": F("VarioCam Plus: phasing intake and exhaust, intake lift switching", S("por_carT"))},
 "rated": [F({"hp": 370, "hp_rpm": 6500, "lbft": 331, "lbft_rpm": "1700-5000"}, S("por_carT", "por_17car"), note="Carrera / Carrera T (US SAE hp); 370 PS = 272 kW in the EU"),
           F({"hp": 420, "hp_rpm": 6500, "lbft": 368, "lbft_rpm": "1700-5000"}, S("por_17car"), note="Carrera S")],
 "note": "The GTS (450 PS) uses the same 9A2 3.0; its own sheet was not opened, so its rev limit is carried over from the Carrera (derived). 91.0 x 76.0 on three PCNA 2017-18 sheets (round two) gives 2,966 cc, against Porsche's stated 2,981 cc; the Carrera T sheet states 91.0 x 76.4 and 2,981 cm3. 76.4 is right."})

# ---------------- Bikes ----------------
E.append({"id": "honda-cbx", "engine": "Honda CBX 1000 inline six (1978-82)",
 "match": r"Honda CBX",
 "layout": {"cyl": 6, "arrangement": "inline, transverse, 33 deg forward tilt", "crank": F("three pairs of throws at 120 deg, seven mains", S("cw78cbx"))},
 "firing_order": F("1-5-3-6-2-4", [], "unverified", "medium",
                   "Not stated in any source opened. Coil pairs 1-6, 3-4, 2-5 fire together (cbxclub7, mcs_cbx), which fixes the companion pairs but fits both 1-5-3-6-2-4 and 1-4-2-6-3-5; the shop manual page was not retrievable"),
 "coil_pairs": F(["1-6", "3-4", "2-5"], S("cbxclub7", "mcs_cbx")),
 "cyl_numbering": F("cylinder 1 on the left as seated", S("cbxvalve")),
 "firing_intervals_deg": F([120]*6, [], "derived", note="120 deg crank, even fire: 720/6"),
 "geometry": disp(64.5, 53.4, 6, S("cw78cbx", "mcs_cbx"), stated=1047),
 "cr": F(9.3, S("cw78cbx", "mcs_cbx")),
 "valves_per_cyl": F(4, S("cw78cbx")),
 "valve_head_mm": {"in": F(25, S("cw78cbx", "cbxclub7")), "ex": F(22, S("cw78cbx", "cbxclub7"))},
 "valve_angle_deg": F(31.3, S("cbxclub7"), note="each valve from the bore axis; included just under 63"),
 "valve_clearance_mm": F("0.06-0.13", S("cbxvalve")),
 "bore_spacing_mm": F(82, S("cbxclub7")),
 "cam": F(None, [], "unverified", note="cam timing and lift not found (shop manual pages 6 and 85 hold them; not retrievable)"),
 "redline_rpm": F(9500, S("cw79cbx", "mcs_cbx")),
 "idle_rpm": F(700, S("mcs_cbx"), "verified", "low", "warm idle from a reprinted period test, not the shop manual"),
 "ignition": F("10 deg BTDC at idle, electronic advance to 42 deg", S("cbxclub7", "mcs_cbx")),
 "intake": {"carbs": F("6 x 28 mm Keihin CV, accelerator pump on #3", S("cw78cbx", "cbxclub7")), "tracts": F("unequal-length intake tracts with unequal tubes inside the airbox to equalise atmosphere-to-valve distance", S("cw78cbx", "cbxclub7"))},
 "exhaust": {"layout": F("six head pipes into two 3-into-1 collectors, one per side (six-into-two), two mufflers angled up and in", S("cw78cbx", "mcs_cbx"), conf="medium", note="muffler count implied by 'mufflers' and 'three cylinders exhausting into one muffler'"),
             "dimensions": F(None, [], "unverified", note="head pipe diameters, lengths and any balance pipe: not found")},
 "rated": [F({"hp": 103, "note": "bhp at the crank (Honda)"}, S("cw78cbx")),
           F({"hp": 105, "hp_rpm": 9000, "nm": 71.8, "nm_rpm": 6500}, S("mcs_cbx"), conf="medium")]})

E.append({"id": "aprilia-660", "engine": "Aprilia 660 parallel twin, 270 deg crank (RS 660 2020-24 and 2025+)",
 "match": r"Aprilia RS 660",
 "layout": {"cyl": 2, "arrangement": "inline (parallel) twin, forward-canted", "crank": F("270 deg crankpin offset", S("repo_rs660"))},
 "firing_intervals_deg": F([270, 450], [], "derived", note="270 deg crank: cylinder 2 fires 270 deg after 1, then 450 to the next firing of 1 (720 - 270); matches ENGLIB p2_270"),
 "geometry": disp(81.0, 63.93, 2, S("repo_rs660"), stated=659),
 "cr": F(13.5, S("repo_rs660")),
 "idle_rpm": F("1400 +/- 100", S("repo_rs660"), note="2020-24 owner's and service manuals; no 2025 manual found; the tool's bike class default is 1,200"),
 "intake": {"throttle_mm": F({"2020-24": 48, "2025+": 52}, S("repo_rs660"))},
 "exhaust": {"layout": F("two separate stainless header pipes (one lambda probe each), stepped after the U-bend, merging in a short Y at the inlet of one underbelly box holding a single-bed three-way catalyst and the silencer; no exhaust valve; PAIR air injection; 2025+ adds a post-cat lambda probe", S("repo_rs660")),
             "dimensions": F(None, [], "unverified", note="no published pipe sizes, lengths or catalyst size; port gasket ID 36 mm; owner measurement list in the repo file")},
 "rated": [F({"ps": 105, "kw": 77.2, "hp_rpm": 10400, "nm": 70, "nm_rpm": 8400}, S("repo_rs660"), note="2025+ / US 2026"),
           F({"ps": 100, "kw": 73.5, "hp_rpm": 10500, "nm": 67, "nm_rpm": 8500}, S("repo_rs660"), note="2020-24")]})

E.append({"id": "subaru-ej251", "engine": "Subaru EJ251 2.5 SOHC (2004 Outback 2.5i)",
 "match": r"2004 Subaru Outback",
 "firing_order": F("1-3-2-4", [], "unverified", "high", "tool's ENGLIB f4 key (Haltech technical library); not re-opened"),
 "geometry": disp(99.5, 79.0, 4, S("repo_outback"), stated=2457),
 "cr": F(10.0, S("repo_outback")),
 "exhaust": {"layout": F("unequal-length 4-2-1 manifold, two catalysts", S("repo_outback"), conf="medium"),
             "dimensions": F(None, [], "unverified", note="not published for the NA SOHC car; aftermarket UEL/EL headers (Tomei, GrimmSpeed) are for the turbo EJ and publish no stock dimensions. Needs the owner's measurement or scan of his own (stock-to-diff) car")}})

# =====================================================================
# Follow-up pass 2 (2026-11-23). New sources and records. Records whose id ends in "-p2" add only the fields
# this pass found for an engine that already has a record above; the earlier record is left as it was.
# =====================================================================
SRC.update({
 "pazon_cbx":  ("Pazon Ignition", "Honda CBX electronic ignition fitting instructions (HONDACBX.pdf)", None, "https://pazon.com/media/com_eshop/attachments/HONDACBX.pdf", "reputable vendor (ignition maker)"),
 "cbxpress":   ("CBXpress forum", "Firing order thread (viewtopic p=10775)", None, "https://cbxpress.com/forum/viewtopic.php?p=10775", "secondary (forum; no source given)"),
 "ml_cbx79":   ("ManualsLib", "Honda 1979 CBX shop manual (table of contents only rendered)", None, "https://www.manualslib.com/manual/1052059/Honda.html", "maker manual (pages not readable)"),
 "rerev62":    ("ReRev", "Ford 6.2L firing order", None, "https://rerev.com/firing-orders/ford/6-2l/", "secondary (same site gives a wrong Coyote order on its Mustang page)"),
 "rerevmust":  ("ReRev", "Ford Mustang firing orders", None, "https://www.rerev.com/firing-orders/ford/mustang/", "secondary (lists the Coyote as 1-3-7-2-6-5-4-8, which Ford's reference contradicts)"),
 "f150hub62":  ("F150 Hub", "Ford 6.2L V-8 specs and information", None, "https://www.f150hub.com/specs/ford-6.2.html", "secondary (enthusiast site)"),
 "haltech_coy":("Haltech", "Coyote V8 5.0L engine (knowledge base)", None, "https://support.haltech.com/portal/en/kb/articles/coyote-engine", "reputable vendor (ECU maker)"),
 "wm_fusion23":("workshop-manuals.com (ALLDATA-type data)", "2008 Ford Fusion AWD L4-2.3L firing order specification", None, "https://workshop-manuals.com/ford/fusion_awd/l4-2.3l/maintenance/tune-up_and_engine_performance_checks/firing_order/component_information/specifications/", "secondary (service-data copy; 2.3 Duratec, not EcoBoost)"),
 "fp_gen4":    ("Ford Performance", "Ford Performance Parts Gen 4 Coyote engines (media room, April 2024)", 2024, "https://www.fordracing.com/articles/enthusiasts/media-room/2024/4/ford-performance-parts-gen-4-coyote-engines", "maker data"),
 "sae_s650":   ("SAE Automotive Engineering", "Automotive Engineering, September 2023, p. 20 (2024 Mustang)", 2023, "https://nxtbook.com/smg/sae/23AE09/index.php?startid=20", "engineering magazine"),
 "audi_r8_09": ("Audi AG (media center)", "The Audi R8 5.2 FSI quattro: engine", 2009, "https://www.audi-mediacenter.com/en/the-audi-r8-5-dot-2-fsi-quattro-2559/engine-2602", "maker data"),
 "bmw_st709":  ("BMW of North America", "ST709 4th Generation M3 Complete Vehicle (technical training)", 2007, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST709%204th%20Generation%20M3%20Complete%20Vehicle.pdf", "maker manual"),
 "bmw_m3press":("BMW Group PressClub", "The new V8 power unit for the BMW M3", 2007, "https://www.press.bmwgroup.com/usa/article/detail/T0017778EN_US/the-new-v8-power-unit-for-the-bmw-m3", "maker data (EU figures)"),
 "bmw_st1926": ("BMW of North America", "ST1926 S58 Engine (reference manual)", 2019, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1926%20S58%20Engine.pdf", "maker manual"),
 "bmw_st1404": ("BMW of North America", "ST1404 S55 Engine", 2014, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1404%20S55%20Engine.pdf", "maker manual"),
 "bmw_st1853": ("BMW of North America", "ST1853 B58TU Engine", 2018, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST1853%20B58TU%20Engine.pdf", "maker manual"),
 "bmw_st916":  ("BMW of North America", "ST916 N55 Engine (with N54 comparison tables)", 2009, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST916%20N55%20Engine.pdf", "maker manual"),
 "bmw_st613":  ("BMW of North America", "ST613 2007 NG6 Engines (N54)", 2006, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST613%202007%20NG6%20Engines.pdf", "maker manual"),
 "bmw_st041":  ("BMW of North America", "ST041 E46 M Complete Vehicle (S54)", 2000, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST041%20E46%20M%20Complete%20Vehicle.pdf", "maker manual"),
 "bmw_st505":  ("BMW of North America", "ST505 E60 M5 Complete Vehicle (S85)", 2005, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST505%20E60%20M5%20Complete%20Vehicle.pdf", "maker manual"),
 "toy_ncf97":  ("Toyota Motor Corp. (hosted copy)", "1997 Supra New Car Features, appendix specification tables", 1996, "https://personal.tcu.edu/blucas/carstuff/supra/misc/Supra1997Manual/1997%20New%20Car%20Features.pdf", "maker manual (hosted copy)"),
 "toy_rm97":   ("Toyota Motor Corp. (hosted copy)", "1997 Supra repair manual: torque and service specifications", 1996, "https://personal.tcu.edu/blucas/carstuff/supra/misc/Supra1997Manual/Torque%20&%20Service%20Specifications.pdf", "maker manual (hosted copy)"),
 "toy_ml_gte": ("Toyota NCF page on ManualsLib", "Supra: Engine - 2JZ-GTE engine (page 78)", None, "https://www.manualslib.com/manual/788055/Toyota-Supra.html?page=78", "maker manual (hosted copy)"),
 "haltech_1uz":("Haltech", "1UZ-FE engine (knowledge base; 1UZ/2UZ/3UZ)", None, "https://support.haltech.com/portal/en/kb/articles/1uz-fe-engine", "reputable vendor (ECU maker)"),
 "toy_ncf2uz": ("Toyota Motor Corp. (hosted copy)", "Land Cruiser 100 New Car Features: 2UZ-FE engine proper, p. 66", None, "https://lc100e.github.io/pdf/ncf/ncf147e/m_eg_0066.pdf", "maker manual (hosted copy)"),
 "toy_1ur":    ("Toyota Motor Corp. (training material, forum attachment)", "1UR-FE technical info: engine general", None, "https://clublexus.com/forums/attachments/gx-2nd-gen-2010-2023/478116d1558982761-1ur-fe-technical-info-1ur-fe-engine-general.pdf", "maker manual (hosted on a forum)"),
 "nis_om03":   ("Nissan (via ManualOwl)", "2003 Nissan 350Z owner's manual, p. 203 (specifications)", 2002, "https://www.manualowl.com/am/Nissan/2003-350Z/Manual/861?page=203", "maker manual"),
 "nis_om08":   ("Nissan (via ManualOwl)", "2008 Nissan 350Z owner's manual, p. 282 (specifications)", 2007, "https://www.manualowl.com/am/Nissan/2008-350Z/Manual/912?page=282", "maker manual"),
 "haltech_vq": ("Haltech", "VQ35DE engine (knowledge base)", None, "https://support.haltech.com/portal/en/kb/articles/vq35de-engine", "reputable vendor (ECU maker)"),
 "haltech_rb": ("Haltech", "RB20/25/26 engine (knowledge base)", None, "https://support.haltech.com/portal/en/kb/articles/rb-engine", "reputable vendor (ECU maker)"),
 "hon_tr12":   ("Honda R&D", "Honda R&D Technical Review vol. 12 no. 2: K20A i-VTEC engine", 2000, "https://global.honda/en/technical-review/PDF/012-2/012-2_45e.pdf", "maker data (engineering paper)"),
 "hon_s2k00":  ("American Honda", "Honda S2000 powertrain (press release)", 1999, "https://hondanews.com/en-US/releases/release-5cf69ff7f30a01d81cc648004c34c870-honda-s2000-powertrain", "maker data"),
 "hon_s2k08":  ("American Honda", "2008 Honda S2000 powertrain (press release)", 2007, "https://hondanews.com/en-US/releases/release-07a7799dcde4e371e483d2004c34be71-2008-honda-s2000-powertrain", "maker data"),
 "acu_int98":  ("American Honda", "1998 Acura Integra powertrain (press release)", 1997, "https://hondanews.com/en-US/releases/release-438ef13b4299374e27316c004c34c98a-1998-acura-integra-powertrain", "maker data"),
 "acu_rsx06":  ("American Honda", "2006 Acura RSX powertrain (press release)", 2005, "https://hondanews.com/en-US/releases/release-156d5d1a7637acd0dcfdc2004c34c192-2006-acura-rsx-powertrain", "maker data"),
 "arhq_rsx04": ("autorepairshq (service-data copy)", "2004 Acura RSX L4-2.0L idle speed testing and inspection", None, "https://manuals.autorepairshq.com/Acura/2004/RSX%20L4-2.0L/Repair%20and%20Diagnosis/Maintenance/Tune-up%20and%20Engine%20Performance%20Checks/Idle%20Speed/Testing%20and%20Inspection", "secondary (service-data copy)"),
 "wm_nsx91":   ("workshop-manuals.com (service-data copy)", "1991 Acura NSX V6-3.0L DOHC firing order", None, "https://workshop-manuals.com/acura/nsx/v6-3.0l_dohc/powertrain_management/ignition_system/firing_order/component_information/specifications/", "secondary (service-data copy)"),
 "hon_om06cbr":("American Honda", "2006 CBR1000RR owner's manual", 2005, "https://owners.honda.com/assets/OWNERLINK/model/own_man/powersports/2006/2006_CBR1000RR.pdf", "maker manual"),
 "sub_wrx22":  ("Subaru of America", "2022 WRX specifications", 2021, "https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/attachments/2022_WRX_Specs-FINAL.pdf", "maker data"),
 "sub_brz25":  ("Subaru of America", "2025 BRZ specifications", 2024, "https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/specs/2025_BRZ_Specs_-_FINAL.pdf", "maker data"),
 "sub_wrx20tc":("Subaru of America", "2020 WRX trim comparison (subaru.com)", 2019, "https://www.subaru.com/services/vehicles/pdf/trimComparison/2020/WRX", "maker data"),
 "sub_wrx18":  ("Subaru of America", "2018 WRX specifications", 2017, "https://s3.amazonaws.com/subarumedia.iconicweb.com/mediasite/specs/2018_WRX_specs-FINAL15112017.pdf", "maker data"),
 "wm_sti07":   ("workshop-manuals.com (service-data copy)", "2007 Impreza WRX STI F4-2.5L DOHC turbo idle speed", None, "https://workshop-manuals.com/subaru/impreza_wrx_sti/f4-2.5l_dohc_turbo/maintenance/tune-up_and_engine_performance_checks/idle_speed/system_information/specifications/", "secondary (service-data copy)"),
 "sub_brz12sm":("Subaru (service manual overview, FT86CLUB copy)", "2012 BRZ service manual overview", 2012, "https://www.slideshare.net/slideshow/2012-brz-service-manual-overview/16751192", "maker manual (hosted copy)"),
 "mit_wsm_e8": ("Mitsubishi Motors (hosted by EvoScan)", "Workshop manual group 11A engine mechanical, 4G63 (Evolution VIII)", None, "https://evoscan.com/wp-content/uploads/simple-file-list/Manuals/Evo8/GR00003800-11A.pdf", "maker manual (hosted copy)"),
 "mit_wsm_ex": ("Mitsubishi Motors (hosted by EvoScan)", "Workshop manual group 11A engine mechanical, 4B11 (Evolution X)", None, "https://evoscan.com/manuals/EvoX/10_GS41EVO_MMNA_SM/GR00003000-11A.pdf", "maker manual (hosted copy)"),
 "maz_tr03":   ("Mazda Motor Corp.", "Mazda Technical Review 2003 no. 2: RENESIS", 2003, "https://origin.wwwmazdacom.mazda.com/globalassets/en/assets/innovation/technology/gihou/2003/files/2003_no002.pdf", "maker data (engineering paper)"),
 "maz_rx811":  ("Mazda North American Operations", "2011 RX-8 specifications", 2010, "https://insidemazda.mazdausa.com/wp-content/uploads/2017/02/2011-RX-8-Specifications.pdf", "maker data"),
 "bofi_mx596": ("Mazda (hosted by BOFI Racing)", "1996 MX-5 Miata engine workshop manual with tolerances, 1.8", 1995, "https://media.bofiracing.com/uploads/2020/04/MX5-Miata1996_engine_workshop-manual-including-tolerances-1.8.pdf", "maker manual (hosted copy)"),
 "wm_mx596":   ("workshop-manuals.com (service-data copy)", "1996 MX-5 Miata L4-1.8L DOHC idle speed", None, "https://workshop-manuals.com/mazda/mx-5_miata/l4-1.8l_dohc/powertrain_management/fuel_delivery_and_air_induction/idle_speed/system_information/specifications/", "secondary (service-data copy)"),
 "chrisar_mx594":("chrisar.neocities.org (service-data copy)", "1994 MX-5 Miata service adjustment specifications", None, "https://chrisar.neocities.org/Manuals/specs.pdf", "secondary (service-data copy)"),
 "wm_996_02":  ("workshop-manuals.com (service-data copy)", "2002 911 Carrera (996) F6-3.6L idle speed", None, "https://workshop-manuals.com/porsche/911_carrera_coupe_(996)/f6-3.6l/maintenance/tune-up_and_engine_performance_checks/idle_speed/system_information/specifications/", "secondary (service-data copy)"),
 "wm_964_90":  ("workshop-manuals.com (service-data copy)", "1990 911 Carrera 2 F6-3600cc idle speed", None, "https://workshop-manuals.com/porsche/911_carrera_2_coupe/f6-3600cc_3.6l_sohc/powertrain_management/tune-up_and_engine_performance_checks/idle_speed/system_information/specifications/", "secondary (service-data copy)"),
 "por_9a1sheet":("Porsche AG (technical data sheet, forum attachment)", "997 (MA1.02) and 997 S (MA1.01) engine technical data", None, "https://rennlist.com/forums/attachments/997-turbo-forum/542670d1307479630-i-give-up-need-an-expert-9a1-vs-9a1-turbo-997carrera-specs.pdf", "maker data (hosted on a forum)"),
 "stutt_32":   ("Stuttcars (N. Dellis)", "Porsche 911 Carrera 3.2 (1984-1989) specifications", 2021, "https://stuttcars.com/?p=447181", "secondary (enthusiast site)"),
 "duc_ds":     ("Ducati Motor Holding", "Desmosedici Stradale (engine page)", None, "https://www.ducati.com/us/en/company/product-innovation/engines/desmosedici-stradale", "maker data"),
 "duc_om1199r":("Ducati (via ManualOwl)", "2014 Superbike 1199 Panigale R owner's manual, technical data p. 283", 2013, "https://manualowl.com/am/Ducati/2014-Superbike%201199%20Panigale%20R/Manual/10293?page=283", "maker manual"),
 "mc_revmax":  ("Motorcycle.com", "More than you probably wanted to know about the Harley-Davidson 1250 Revolution Max engine", 2020, "https://www.motorcycle.com/features/more-than-you-probably-wanted-to-know-about-the-harley-davidson-1250-revolution-max-engine.html", "magazine"),
 "kaw_om13":   ("Kawasaki (hosted by CycleChaos)", "2013 Ninja ZX-10R ABS owner's manual", 2012, "https://www.cyclechaos.com/images/3/3d/2013_Kawasaki_Ninja_ZX-10R_ABS_owners_manual.pdf", "maker manual (hosted copy)"),
 "kaw_om15":   ("Kawasaki (via ManualOwl)", "2015 Ninja ZX-10R owner's manual, p. 11", 2014, "https://www.manualowl.com/am/Kawasaki/2015-NINJA%20ZX-10R/Manual/10142?page=11", "maker manual"),
 "yam_om15r1m":("Yamaha (via ManualMachine)", "2015 YZF-R1M owner's manual", 2014, "https://manualmachine.com/yamaha/yzfr1m2015/15771486-user-manual", "maker manual (hosted copy)"),
 "yam_r6eu17": ("Yamaha Motor Europe (hosted by ZA Bikers)", "2017 YZF-R6 technical specifications (EU)", 2017, "https://www.zabikers.co.za/wp-content/uploads/2017/07/2017_YAM_YZF600R6_EU_TECHNSPECS_final.pdf", "maker data (hosted copy)"),
 "tri_oh_st":  ("Triumph Motorcycles", "Street Triple owner's handbook 3855672-EN (12.2019)", 2019, "https://cdn.shopify.com/s/files/1/0345/2492/1988/files/Street_Triple_Owners_Handbook_3855672EN.pdf", "maker manual"),
 "ktm_1290_22":("KTM", "1290 Super Duke R 2022 technical specifications", 2022, "https://www.ktm.com/en-nz/models/naked-bike/ktm-1290-super-duker2022/technical-specifications.html", "maker data"),
 "fia_3023":   ("FIA (Nissan homologation)", "Recognition form no. 3023, group 3: Datsun Sports 240Z (L24)", 1970, "https://historicdb.fia.com/sites/default/files/car_attachment/1601076601/homologation_form_number_3023_group_3.pdf", "maker data (homologation form, OCR)"),
 "czc_l24":    ("Classic Z Car Club forum", "Need 240 (L24) tune up specs", None, "https://www.classiczcars.com/forums/topic/19613-need-240-l24-tune-up-specs-please", "secondary (forum, unattributed)"),
 "samba_t2":   ("Volkswagen (hosted by TheSamba)", "Type 2 1200/1600 shop manual (OCR)", None, "https://www.thesamba.com/vw/archives/manuals/type2_1200_1600_shop_manual/type2_1200_1600_shop_manual.pdf", "maker manual (OCR garbled)"),
})

def V(v, src, conf="high", note=None, unit=None):
    return F(v, src, "verified", conf, note, unit)

def D(v, note, conf="high"):
    return F(v, [], "derived", conf, note)

def rated(d, src, note=None, conf="high"):
    return F(d, src, "verified", conf, note)

P2 = []

# ---------- Ford: open firing orders ----------
P2.append({"id": "ford-62-boss", "engine": "Ford 6.2 Boss SOHC V8 (2010-14 SVT Raptor, 2011-14 F-150, Super Duty)",
 "match": r"6\.2 Boss",
 "layout": {"cyl": 8, "arrangement": "V", "valvetrain": V("SOHC per bank, 2 valves per cylinder, roller rocker shafts, VCT, two plugs per cylinder", S("f150hub62"), "medium")},
 "firing_order": V("1-5-4-8-6-3-7-2", S("rerev62", "f150hub62"), "medium",
                   "two secondary sources agree; no Ford document opened. The preset uses key f351 (1-3-7-2-6-5-4-8); change to coy. rerev's numbering text (odd cylinders driver side) is GM-style boilerplate and is not used"),
 "geometry": {"bore_in_stated": V(4.015, S("f150hub62"), note="site also says 102 mm"), "stroke_in_stated": V(3.74, S("f150hub62"), note="95 mm"), "note": "inch figures kept as written; Ford's 2014 sheet (research.json) gives 4.02 x 3.74 in, which the preset's 102.11 x 95 follows"},
 "cr": V(9.8, S("f150hub62")),
 "rated": [rated({"hp": 411, "hp_rpm": 5500, "lbft": 434, "lbft_rpm": 4500}, S("f150hub62"), "2010-14 SVT Raptor and 2011-14 F-150", "medium"),
           rated({"hp": 385, "hp_rpm": 5750, "lbft": 405, "lbft_rpm": 4500}, S("f150hub62"), "2011-16 Super Duty", "medium")],
 "note": "research.json carries 4.02 x 3.74 in from Ford's 2014 F-150 sheet; the preset's 102.11 x 95 agrees within 0.1 mm."})

P2.append({"id": "ford-23-ecoboost-p2", "engine": "Ford 2.3 EcoBoost (all Mustang presets): firing order",
 "match": r"Ford Mustang EcoBoost|2\.3 EcoBoost turbo I4",
 "firing_order": V("1-3-4-2", S("rerevmust", "wm_fusion23"), "medium",
                   "rerev (Mustang page, 2.3 EcoBoost) and the 2008 Fusion 2.3 Duratec service data both give 1-3-4-2; no EcoBoost workshop page opened. Same as the tool's i4 key, so no change")})

P2.append({"id": "ford-coyote-gen4-p2", "engine": "Ford 5.0 Coyote Gen 4 / Gen 4X crate (2024+)",
 "match": r"2024\+ Ford Mustang (GT|Dark Horse)|Gen 4 Coyote",
 "intake": {"throttle_mm": V({"Gen 4 (M50D)": "2 x 80", "Gen 4X (M50H)": "1 x 80"}, S("fp_gen4")), "manifold": V("dual throttle-body manifold on all 2024 Mustang Coyotes", S("sae_s650"))},
 "exhaust": {"flange": V("left-hand head exhaust flange changed to the 5.2 pattern; right-hand as Gen 3", S("fp_gen4")),
             "valve": V("active valve exhaust raises the GT to 486 hp at 7,250 and 418 lb-ft", S("sae_s650"))},
 "rod_mm": V("Dark Horse: forged connecting rods from the GT500 (length not stated)", S("sae_s650")),
 "rated": [rated({"hp": 460, "hp_rpm": 7000, "lbft": 420, "lbft_rpm": 4600}, S("fp_gen4"), "Gen 4X crate, single 80 mm throttle")],
 "note": "Firing order still not stated in any Ford source for Gen 4 (aa1car covers 2011-2022, Haltech Gen 1 only). Kept at 1-5-4-8-6-3-7-2, medium."})

# ---------- Honda CBX ----------
P2.append({"id": "honda-cbx-p2", "engine": "Honda CBX 1000 inline six: ignition and firing order follow-up",
 "match": r"Honda CBX",
 "ignition": V({"pickups": "three pulse generators: cylinders 1&6, 2&5, 3&4", "coils": "three coils 1&6, 3&4, 2&5", "timing": "10 deg BTDC idle, 41 deg full advance at 8,000 rpm (typical)"}, S("pazon_cbx")),
 "firing_order_candidates": D(["1-5-3-6-2-4", "1-4-2-6-3-5"],
     "The companion pairs 1&6, 2&5, 3&4 (pazon_cbx) fix the throws; the order then depends on which pair leads, which no opened source states. A forum post gives 1-5-3-6-2-4 'can't confirm how this was derived' (cbxpress); two owners say it is not in the service manual. For the stock exhaust (cylinders 1-2-3 into the left collector, 4-5-6 into the right) both candidates give each collector a pulse every 240 deg, so the sound model's collector timing does not change with the choice. Only cylinder labels in a 6-into-1 layout would differ.", "medium"),
 "note": "Shop manual (ManualsLib 1052059) has the specification pages at p. 6 and idle at p. 33; they did not render."})

# ---------- BMW ----------
P2.append({"id": "bmw-s54", "engine": "BMW S54B32 (E46 M3, Z3 M, Z4 M)", "match": r"S54",
 "layout": {"cyl": 6, "arrangement": "inline"},
 "geometry": disp(87.0, 91.0, 6, S("bmw_st041"), stated=3246),
 "cr": V(11.5, S("bmw_st041")),
 "valve_head_mm": {"in": V(35.0, S("bmw_st041")), "ex": V(30.5, S("bmw_st041"))},
 "cam": {"valve_lift_mm": V({"in": 12.0, "ex": 12.0}, S("bmw_st041")),
         "vanos_spread_deg": V({"in": "70-130", "ex": "83-128", "range_in": 60, "range_ex": 45}, S("bmw_st041"), note="crank degrees of cam spread; default intake retarded (130), exhaust advanced (83)")},
 "rev_limit_rpm": V(8000, S("bmw_st041")),
 "intake": {"throttles": V("six individual throttle housings, one actuator, common linkage", S("bmw_st041")), "plenum": V("one-piece plastic shell with internal funnels", S("bmw_st041"))},
 "exhaust": {"manifold": V("two stainless manifolds (cylinders 1-3, 4-6) with integral catalysts, pre and post O2 each (US car)", S("bmw_st041")),
             "layout": V("dual channel to the muffler; E46 M3 rear muffler 40 L, four outlets", S("bmw_st041"))},
 "rated": [rated({"bhp": 333, "hp_rpm": 7900, "nm": 355, "nm_rpm": 4900}, S("bmw_st041"), "E46 M3"), rated({"bhp": 315, "hp_rpm": 7900, "nm": 340, "nm_rpm": 4900}, S("bmw_st041"), "M roadster / coupe (US)")]})

P2.append({"id": "bmw-s65", "engine": "BMW S65B40 V8 (E90/E92/E93 M3)", "match": r"S65",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": V(90, S("bmw_st709"), note="'90 deg crank pin offset'; V angle per research.json press sheet"), "crank": V("cross-plane (90 deg crankpin offset), five main bearings", S("bmw_st709"))},
 "firing_order": V("1-5-4-8-7-2-6-3", S("bmw_st709"), note="matches the tool's bmw8 key"),
 "rev_limit_rpm": V(8400, S("bmw_st709"), note="down-controlled to 7,000 rpm at standstill; press kit (EU) says 8,300"),
 "cam": {"vanos_spread_deg": V({"in": "72-130", "ex": "81-129"}, S("bmw_st709"))},
 "bore_spacing_mm": V(98, S("bmw_st709")),
 "intake": {"throttles": V("eight individual throttle butterflies, one actuator per bank; no air-mass meter", S("bmw_st709", "bmw_m3press"))},
 "exhaust": {"manifold": V("4-into-1 per bank", S("bmw_st709")), "cats": V("one close-coupled metal catalyst per line about 20 cm (7.9 in) behind the manifold, then a main metal catalyst", S("bmw_st709")),
             "muffler": V("shared front silencer; final muffler 35 L", S("bmw_st709"))},
 "rated": [rated({"hp": 414, "hp_rpm": 8300, "nm": 400, "nm_rpm": 3900}, S("bmw_st709"), "US training manual table; body text says 400 hp"), rated({"hp": 420, "nm": 400, "nm_rpm": 3900}, S("bmw_m3press"), "EU press kit, 309 kW")]})

P2.append({"id": "bmw-s85", "engine": "BMW S85B50 V10 (E60 M5, E63 M6)", "match": r"S85",
 "layout": {"cyl": 10, "arrangement": "V", "bank_angle_deg": V(90, S("bmw_st505")), "crank": V("five crankpins, each offset 72 deg (common pins)", S("bmw_st505"))},
 "firing_intervals_deg": D([90, 54] * 5, "90 deg V with common pins at 72 deg spacing: the two cylinders on one pin fire 90 deg apart, and the gap to the next pin is 2 x 72 - 90 = 54 deg. Matches the tool's v10b key (90/54); firing order itself not stated in the training manual"),
 "geometry": disp(92.0, 75.2, 10, S("bmw_st505"), stated=4999),
 "cr": V(12.0, S("bmw_st505"), "medium", "M5 data table is garbled (could read 11:1)"),
 "rev_limit_rpm": V(8250, S("bmw_st505")),
 "cam": {"vanos_range_deg": V({"in": 60, "ex": 37}, S("bmw_st505"), note="crank degrees")},
 "intake": {"throttles": V("ten individual throttles, five per bank, one actuator per bank", S("bmw_st505"))},
 "exhaust": {"manifold": V("stainless hydroformed equal-length 5-into-1 per bank, 0.8 mm wall", S("bmw_st505")), "cats": V("one near-engine catalyst per bank", S("bmw_st505"))},
 "rated": [rated({"bhp": 500, "hp_rpm": 7750, "nm": 520, "nm_rpm": 6100}, S("bmw_st505"))]})

P2.append({"id": "bmw-n54", "engine": "BMW N54B30 twin-turbo I6 (E9x 335i, 135i, 1M)", "match": r"N54",
 "geometry": disp(84.0, 89.6, 6, S("bmw_st916"), stated=2979), "cr": V(10.2, S("bmw_st916", "bmw_st613")),
 "valve_head_mm": {"in": V(31.4, S("bmw_st916")), "ex": V(28.0, S("bmw_st916"))},
 "cam": {"valve_lift_mm": V({"in": 9.7, "ex": 9.7}, S("bmw_st916")), "vanos_spread_deg": V({"in": "125-70", "ex": "130-85", "range_in": 55, "range_ex": 45}, S("bmw_st916")),
         "opening_period_deg": V({"in": 245, "ex": 261}, S("bmw_st916"))},
 "intake": {"turbo": V("two small parallel turbochargers: cylinders 1-3 and 4-6; up to 0.8 bar", S("bmw_st613"))},
 "exhaust": {"cats": V("dual stainless system, primary catalysts near the turbos and underfloor catalysts", S("bmw_st613"))},
 "rated": [rated({"bhp": 306, "hp_rpm": "5800-6250", "nm": 400, "nm_rpm": "1300-5000"}, S("bmw_st916"), "ECE rating as in the BMW table")]})

P2.append({"id": "bmw-n55", "engine": "BMW N55B30 twin-scroll turbo I6 (F30 335i, 135i, M2 F87)", "match": r"N55",
 "geometry": disp(84.0, 89.6, 6, S("bmw_st916"), stated=2979), "cr": V(10.2, S("bmw_st916")),
 "valve_head_mm": {"in": V(32.0, S("bmw_st916")), "ex": V(28.0, S("bmw_st916"))},
 "cam": {"valve_lift_mm": V({"in": 9.9, "ex": 9.7}, S("bmw_st916")), "vanos_spread_deg": V({"in": "120-50", "ex": "115-60", "range_in": 70, "range_ex": 55}, S("bmw_st916")),
         "opening_period_deg": V({"in": 255, "ex": 261}, S("bmw_st916"))},
 "exhaust": {"manifold": V("air-gap insulated, six ports into two chambers: cylinders 1-3 to scroll 1, 4-6 to scroll 2; welded to the turbine housing", S("bmw_st916")),
             "cats": V({"count": 1, "bricks": "1.2 L + 1.5 L, both 125 mm (4.92 in) dia", "vol_L": 2.7, "position": "near engine, no underbody catalyst"}, S("bmw_st916"))},
 "rated": [rated({"bhp": 306, "hp_rpm": "5800-6400", "nm": 400, "nm_rpm": "1200-5000"}, S("bmw_st916"), "N55B30M0 (ECE)")]})

P2.append({"id": "bmw-s55", "engine": "BMW S55B30 twin-turbo I6 (F80 M3, F82 M4, M2 Competition)", "match": r"S55",
 "geometry": disp(84.0, 89.6, 6, S("bmw_st1404"), stated=2979), "cr": V(10.2, S("bmw_st1404")),
 "valve_head_mm": {"in": V(32.0, S("bmw_st1404")), "ex": V(28.0, S("bmw_st1404"))},
 "cam": {"valve_lift_mm": V({"in": 9.9, "ex": 9.7}, S("bmw_st1404")), "vanos_spread_deg": V({"in": "120-50", "ex": "115-60", "range_in": 70, "range_ex": 55}, S("bmw_st1404")),
         "opening_period_deg": V({"in": 255, "ex": 261}, S("bmw_st1404"))},
 "rev_limit_rpm": V(7600, S("bmw_st1404"), "medium", "'higher engine speeds of up to 7,600 rpm' (cam section)"),
 "intake": {"turbo": V("two mono-scroll turbos, cylinders 1-3 and 4-6, manifold cast with turbine housing, electric wastegates; indirect charge cooler", S("bmw_st1404"))},
 "exhaust": {"cats": V("one close-coupled catalyst per bank plus one underbody catalyst per bank", S("bmw_st1404")),
             "valve": V("electric PWM flaps, bypass always flowed", S("bmw_st1404")), "muffler": V("twin-pipe centre silencer, rear silencer, four tailpipes", S("bmw_st1404"))},
 "rated": [rated({"hp": 425, "hp_rpm": "5500-7300", "lbft": 406, "lbft_rpm": "1850-5500"}, S("bmw_st1404"))]})

P2.append({"id": "bmw-s58", "engine": "BMW S58B30 twin-turbo I6 (G80 M3, G82 M4, G87 M2, F97/F98 X3 M / X4 M)", "match": r"S58",
 "geometry": disp(84.0, 90.0, 6, S("bmw_st1926"), stated=2993), "cr": V(9.3, S("bmw_st1926")),
 "valve_head_mm": {"in": V(30.1, S("bmw_st1926")), "ex": V(28.5, S("bmw_st1926"))},
 "cam": {"valve_lift_mm": V({"in": 9.9, "ex": 9.7}, S("bmw_st1926")), "vanos_spread_deg": V({"in": "129.5-59.5", "ex": "120-60"}, S("bmw_st1926")),
         "opening_period_deg": V({"in": 273.5, "ex": 262.3}, S("bmw_st1926"))},
 "rev_note": V("'rated engine speed 7,500 rpm' in the piston section; the presets carry 7,200. Not resolved here, so not used as a rev limit", S("bmw_st1926"), "low"),
 "intake": {"turbo": V("two mono-scroll turbos, cylinders 1-3 and 4-6, each manifold cast with its turbine housing; separate clean-air ducts per bank", S("bmw_st1926"))},
 "exhaust": {"cats": V("one close-coupled ceramic catalyst per bank", S("bmw_st1926")), "valve": V("electric flaps in the outer tailpipes; M Sport exhaust allows intermediate positions", S("bmw_st1926"))},
 "rated": [rated({"hp": 473, "hp_rpm": 6250, "nm": 600, "nm_rpm": "2600-5600"}, S("bmw_st1926"), "X3 M / X4 M; Competition 503 hp, 600 Nm to 5,950")]})

P2.append({"id": "bmw-b58", "engine": "BMW B58 3.0 turbo I6 (B58B30M1 data; applied to the B58 family for idle only)", "match": r"B58",
 "idle_rpm": V(660, S("bmw_st1853"), "medium", "stated for B58B30M1 (TU); assumed for the other B58 variants"),
 "rev_note": V("B58B30M1: maximum 6,500 rpm, 7,000 for 15 s on overboost. Presets carry 7,000; other variants not checked", S("bmw_st1853"), "medium"),
 "exhaust": {"manifold": V("exhaust manifold integrated in the cylinder head", S("bmw_st1853"))},
 "rated": [rated({"hp": 335, "hp_rpm": "5500-6500", "lbft": 330, "lbft_rpm": "1500-5200"}, S("bmw_st1853"), "B58B30M1")]})

# ---------- Toyota / Lexus ----------
P2.append({"id": "toy-2jz-ge", "engine": "Toyota 2JZ-GE 3.0 I6 (1993-98 Supra NA, GS 300, IS 300)", "match": r"2JZ-GE",
 "geometry": disp(86.0, 86.0, 6, S("toy_ncf97"), stated=2997), "cr": V(10.0, S("toy_ncf97")),
 "idle_rpm": V("700 +/- 50", S("toy_rm97")),
 "cam": {"lobe_height_mm": V({"in": "44.570-44.670", "ex": "44.770-44.870"}, S("toy_rm97"))},
 "ignition": V("10 deg BTDC at idle (TE1-E1 jumped)", S("toy_rm97")),
 "rated": [rated({"hp": 220, "hp_rpm": 5800, "lbft": 210, "lbft_rpm": 4800}, S("toy_ncf97"), "1997 US Supra, SAE net")]})

P2.append({"id": "toy-2jz-gte", "engine": "Toyota 2JZ-GTE 3.0 twin-turbo I6 (1993-98 Supra Turbo, US)", "match": r"2JZ-GTE",
 "geometry": disp(86.0, 86.0, 6, S("toy_ncf97"), stated=2997), "cr": V(8.5, S("toy_ncf97")),
 "idle_rpm": V("650 +/- 50", S("toy_rm97")),
 "intake": {"turbo": V("Two-Way Twin Turbo system (two turbos), charge-air cooler, direct ignition", S("toy_ml_gte"))},
 "rated": [rated({"hp": 320, "hp_rpm": 5600, "lbft": 315, "lbft_rpm": 4000}, S("toy_ncf97"), "1997 US Supra, SAE net")]})

P2.append({"id": "toy-uz", "engine": "Toyota UZ V8: 1UZ-FE, 2UZ-FE, 3UZ-FE (LS/GS/SC 400 and 430)", "match": r"1UZ|3UZ|2UZ",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": V(90, S("toy_ncf2uz"), note="2UZ-FE; bank offset 21 mm, bore pitch 105.5 mm"),
            "cyl_numbering": V("odd cylinders 1-3-5-7 on one bank (left from the driver's seat)", S("haltech_1uz"))},
 "firing_order": V("1-8-4-3-6-5-7-2", S("haltech_1uz", "toy_ncf2uz"), note="The UZ presets use key toyv8 (1-8-7-3-6-5-4-2), which is the UR order. Add a key 'toyuz' with this order and the same banks [[1,3,5,7],[2,4,6,8]]"),
 "cr": V({"1UZ 1989-95": 10.0, "1UZ 1995-97": 10.4, "1UZ VVT-i 1998+": 10.5}, S("haltech_1uz"), "medium")})

P2.append({"id": "toy-ur-p2", "engine": "Toyota UR V8 family (1UR-FE data; 2UR-GSE presets)", "match": r"2UR",
 "firing_order": V("1-8-7-3-6-5-4-2", S("toy_1ur"), "medium", "stated for the 1UR-FE; the 2UR-GSE is the same family. Matches the tool's toyv8 key"),
 "note": "1UR-FE valve timing in the same document (IVO -18 to 22 BTDC, IVC 70-30 ABDC, EVO 62-30 BBDC, EVC -8 to 24 ATDC) is for the 4.6 truck/GX engine, not the 2UR-GSE, so it is not applied."})

# ---------- Nissan ----------
P2.append({"id": "nis-vq35de", "engine": "Nissan VQ35DE 3.5 V6 (2003-06 350Z, G35)", "match": r"VQ35DE(?! Rev)",
 "layout": {"cyl": 6, "arrangement": "V", "bank_angle_deg": V(60, S("nis_om03"))},
 "firing_order": V("1-2-3-4-5-6", S("nis_om03", "haltech_vq")),
 "geometry": disp(95.5, 81.4, 6, S("nis_om03"), stated=3498),
 "rev_limit_rpm": V(6500, S("haltech_vq"), "medium", "Haltech: VQ35DE 6,500 limit, Rev-up 7,000; the presets carry 6,600 (2003) and none (Rev-up)"),
 "idle_rpm": F(None, S("nis_om03"), "unverified", "low", "owner's manual: 'see the emission control label'; no number")})

P2.append({"id": "nis-vq35de-revup", "engine": "Nissan VQ35DE Rev-up (2005-06 350Z)", "match": r"VQ35DE Rev-up",
 "rev_limit_rpm": V(7000, S("haltech_vq"), "medium"),
 "cam": {"vvt": V("variable intake and exhaust cam timing (Rev-up)", S("haltech_vq"))}})

P2.append({"id": "nis-vq35hr", "engine": "Nissan VQ35HR 3.5 V6 (2007-08 350Z, G35)", "match": r"VQ35HR",
 "firing_order": V("1-2-3-4-5-6", S("nis_om08")), "geometry": disp(95.5, 81.4, 6, S("nis_om08"), stated=3498),
 "rev_limit_rpm": V(7500, S("haltech_vq"), "medium"),
 "intake": {"throttle_mm": V("two drive-by-wire throttles (size not stated)", S("haltech_vq"))}})

P2.append({"id": "nis-rb26", "engine": "Nissan RB26DETT 2.6 twin-turbo I6 (R32-R34 GT-R)", "match": r"RB26",
 "firing_order": V("1-5-3-6-2-4", S("haltech_rb")),
 "cr": V(8.5, S("haltech_rb"), "medium", "stated for the R34"),
 "intake": {"throttles": V("six individual throttles", S("haltech_rb")), "turbo": V("twin turbos, one O2 sensor per turbo down-pipe", S("haltech_rb"))}})

# ---------- Honda / Acura ----------
P2.append({"id": "hon-k20a-family", "engine": "Honda K20A i-VTEC (engineering paper: valves)", "match": r"K20A2|K20A3|K20A 2\.0|K20A, JDM|\(K20A\)",
 "valve_head_mm": {"in": V(35.0, S("hon_tr12")), "ex": V(30.0, S("hon_tr12"))},
 "note": "Honda's paper describes the economy K20A (9.8:1, 113 kW at 6,500, VTEC on one intake valve at about 2,000 rpm, 540 / 270 mm two-stage intake, stainless dual exhaust, close-coupled catalyst plus lean-NOx catalyst). Only the valve heads are applied to the performance K20s, medium confidence."})

P2.append({"id": "hon-k20a2", "engine": "Honda K20A2 (2002-04 RSX Type-S)", "match": r"K20A2",
 "idle_rpm": V("700 +/- 50", S("arhq_rsx04"), "medium", "no electrical load; 780 +/- 50 with heater fan HI and A/C on")})

P2.append({"id": "hon-k20a3", "engine": "Honda K20A3 (2002-05 Civic Si, RSX base)", "match": r"K20A3",
 "idle_rpm": V("700 +/- 50", S("arhq_rsx04"), "medium", "stated for the K20A3 in the 2004 RSX data; M/T, no electrical load")})

P2.append({"id": "hon-k20z1", "engine": "Honda K20Z1 (2005-06 RSX Type-S)", "match": r"K20Z1",
 "cam": {"vtec_rpm": V(5800, S("acu_rsx06")), "vtc_range_deg": V(50, S("acu_rsx06"), "medium", "stated for i-VTEC generally")},
 "intake": {"manifold": V("short single-stage manifold, 70 mm intake duct", S("acu_rsx06"))},
 "exhaust": {"pipe_mm": V(70, S("acu_rsx06"), note="tail pipe, 2.76 in"), "cats": V("high-capacity catalyst (count not stated)", S("acu_rsx06"))},
 "rated": [rated({"hp": 201, "hp_rpm": 7800, "lbft": 140, "lbft_rpm": 7000}, S("acu_rsx06"), "SAE net (rev 8/04)")]})

P2.append({"id": "hon-f20c", "engine": "Honda F20C (2000-03 S2000 AP1)", "match": r"F20C",
 "geometry": disp(87.0, 84.0, 4, S("hon_s2k00"), stated=1997), "cr": V(11.0, S("hon_s2k00")),
 "rev_limit_rpm": V(9000, S("hon_s2k00")),
 "cam": {"vtec_rpm": V("about 6,000 (5,850 in another section of the release)", S("hon_s2k00"))},
 "intake": {"plenum_L": V(5.5, S("hon_s2k00"), note="expansion chamber; four large-section tuned runners")},
 "exhaust": {"manifold": V("4-into-2-into-1, large-diameter stainless tubing", S("hon_s2k00")), "cats": V("one thin-wall metal-honeycomb catalyst", S("hon_s2k00")),
             "muffler": V("pre-chamber and two main silencers with a U-turn pipe", S("hon_s2k00"))},
 "rated": [rated({"hp": 240, "hp_rpm": 8300, "lbft": 153, "lbft_rpm": 7500}, S("hon_s2k00"))]})

P2.append({"id": "hon-f22c1", "engine": "Honda F22C1 (2004-09 S2000 AP2, US)", "match": r"F22C1",
 "geometry": disp(87.0, 90.7, 4, S("hon_s2k08"), stated=2157),
 "redline_rpm": V(8000, S("hon_s2k08"), note="rev limit 8,200"),
 "cam": {"vtec_rpm": V("about 6,000", S("hon_s2k08"))},
 "exhaust": {"manifold": V("4-into-2-into-1 stainless", S("hon_s2k08")), "cats": V("one metal-honeycomb catalyst", S("hon_s2k08")), "muffler": V("pre-chamber and two main silencers (CR: U-pipe removed)", S("hon_s2k08"))},
 "rated": [rated({"hp": 237, "hp_rpm": 7800, "lbft": 162, "lbft_rpm": 6800}, S("hon_s2k08"))]})

P2.append({"id": "hon-b18c1", "engine": "Honda B18C1 (1994-2001 Integra GS-R)", "match": r"B18C1",
 "cam": {"vtec_rpm": V(4400, S("acu_int98"))},
 "intake": {"manifold": V("dual-stage: short runners open above 5,800 rpm", S("acu_int98"))},
 "rated": [rated({"hp": 170, "hp_rpm": 7600, "lbft": 128, "lbft_rpm": 6200}, S("acu_int98"), "1998 GS-R")]})

P2.append({"id": "hon-c30a-c32b", "engine": "Honda C30A / C32B 90 deg V6 (NSX)", "match": r"NSX|C32B",
 "firing_order": V("1-4-2-5-3-6", S("wm_nsx91"), "medium", "stated for the 1991 NSX 3.0 (C30A); C32B assumed the same. The presets use v6b (1-6-5-4-3-2, Buick numbering). Both alternate banks every 120 deg, so the per-bank collector timing is unchanged; the change is to cylinder labels (Honda numbers 1-3 on one bank, 4-6 on the other). Add key 'hnsx' order [1,4,2,5,3,6], banks [[1,2,3],[4,5,6]]")})

P2.append({"id": "hon-cbr1000rr-sc57", "engine": "Honda CBR1000RR (2006-07)", "match": r"2006.07 Honda CBR1000RR",
 "idle_rpm": V("1200 +/- 100", S("hon_om06cbr"), note="in neutral")})

# ---------- Subaru ----------
P2.append({"id": "sub-fa24f", "engine": "Subaru FA24F 2.4 turbo boxer (2022+ WRX)", "match": r"2022\+ Subaru WRX|FA24DIT",
 "geometry": disp(94.0, 86.0, 4, S("sub_wrx22"), stated=2387), "cr": V(10.6, S("sub_wrx22")),
 "intake": {"turbo": V("twin-scroll turbo with intercooler, 12.0 psi max boost", S("sub_wrx22"))},
 "rated": [rated({"hp": 271, "hp_rpm": 5600, "lbft": 258, "lbft_rpm": "2000-5200"}, S("sub_wrx22"))]})

P2.append({"id": "sub-fa20dit", "engine": "Subaru FA20DIT 2.0 turbo boxer (2015-21 WRX)", "match": r"FA20F|FA20DIT",
 "geometry": disp(86.0, 86.0, 4, S("sub_wrx18"), stated=1998), "cr": V(10.6, S("sub_wrx18")),
 "intake": {"turbo": V("twin-scroll turbo with intercooler, 15.9 psi max boost", S("sub_wrx18", "sub_wrx20tc"))},
 "rated": [rated({"hp": 268, "hp_rpm": 5600, "lbft": 258, "lbft_rpm": "2000-5200"}, S("sub_wrx18", "sub_wrx20tc"))]})

P2.append({"id": "sub-ej257-p2", "engine": "Subaru EJ257 2.5 turbo (WRX STI, US)", "match": r"EJ257",
 "idle_rpm": V("700 +/- 100", S("wm_sti07"), "medium", "2007 STI data: 700 +/- 100 A/C off (listed for all trims), STI 800 +/- 100 A/C on"),
 "intake": {"turbo": V("16.2 psi max boost (2020 STI)", S("sub_wrx20tc"))},
 "exhaust": {"layout": V("quad stainless-steel outlets", S("sub_wrx20tc"), "medium")},
 "rated": [rated({"hp": 310, "hp_rpm": 6000, "lbft": 290, "lbft_rpm": "4000-5200"}, S("sub_wrx20tc"), "2020 STI")]})

P2.append({"id": "sub-fa20-brz", "engine": "Subaru FA20 2.0 NA boxer (2013-20 BRZ / 86 / FR-S)", "match": r"\(FA20\)|\(FA20, |FA20 / 4U",
 "firing_order": V("1-3-2-4", S("sub_brz12sm")),
 "geometry": disp(86.0, 86.0, 4, S("sub_brz12sm"), stated=1998), "cr": V(12.5, S("sub_brz12sm")),
 "idle_rpm": V({"MT": "650 +/- 100", "AT": "700 +/- 100"}, S("sub_brz12sm"), note="2012 BRZ service manual overview"),
 "rated": [rated({"hp": 200, "hp_rpm": 7000, "lbft": 151, "lbft_rpm": "6400-6600"}, S("sub_brz12sm"), "2013 launch rating")]})

P2.append({"id": "sub-fa24d", "engine": "Subaru FA24D 2.4 NA boxer (2022+ BRZ / GR86)", "match": r"FA24D",
 "geometry": disp(94.0, 86.0, 4, S("sub_brz25"), stated=2387), "cr": V(12.5, S("sub_brz25")),
 "fuel": V("direct and port injection", S("sub_brz25")),
 "rated": [rated({"hp": 228, "hp_rpm": 7000, "lbft": 184, "lbft_rpm": 3700}, S("sub_brz25"))]})

# ---------- Mitsubishi ----------
P2.append({"id": "mit-4g63-evo", "engine": "Mitsubishi 4G63 turbo (Lancer Evolution; workshop manual data for Evolution VIII)", "match": r"4G63",
 "firing_order": V("1-3-4-2", S("mit_wsm_e8")),
 "idle_rpm": V("850 +/- 100", S("mit_wsm_e8"), "medium", "Evolution VIII manual; applied to the IV-IX presets"),
 "cam": {"events_deg": V({"ivo_btdc": 17, "ivc_abdc": 59, "evo_bbdc": 57, "evc_atdc": 15}, S("mit_wsm_e8"), "medium", "Evolution VIII cam; the IX has MIVEC on the intake and different timing")},
 "ignition": V("5 deg BTDC basic", S("mit_wsm_e8"))})

P2.append({"id": "mit-4b11", "engine": "Mitsubishi 4B11T 2.0 turbo (Lancer Evolution X)", "match": r"4B11",
 "firing_order": V("1-3-4-2", S("mit_wsm_ex")),
 "geometry": disp(86.0, 86.0, 4, S("mit_wsm_ex"), stated=1998), "cr": V(9.0, S("mit_wsm_ex")),
 "idle_rpm": V("700 +/- 100", S("mit_wsm_ex")),
 "cam": {"events_deg": V({"ivo_btdc": "10-35", "ivc_abdc": "62-37", "evo_bbdc": "44-9", "evc_atdc": "0-35"}, S("mit_wsm_ex"), note="MIVEC on both cams: ranges")}})

# ---------- Mazda ----------
P2.append({"id": "maz-renesis-6p", "engine": "Mazda RENESIS 13B-MSP, 6-port high-power (RX-8 manual)", "match": r"6-port",
 "geometry": {"chamber_cc": V("654 x 2", S("maz_tr03"))}, "cr": V(10.0, S("maz_tr03", "maz_rx811")),
 "port_timing_deg": V({"primary_in": "open 3 ATDC, close 65 ABDC", "secondary_in": "open 45 ATDC, close 36 ABDC", "aux_in": "open 38 ATDC, close 50 ABDC", "exhaust": "open 50 BBDC, close 3 ATDC"}, S("maz_tr03"), "medium", "table garbled in the text extraction; columns matched by pattern"),
 "port_area_cm2": V({"primary": 10.11, "secondary": 7.81, "aux": 6.64}, S("maz_tr03"), "medium"),
 "redline_rpm": V(9000, S("maz_rx811")),
 "exhaust": {"manifold": V("side exhaust ports, dual-wall exhaust manifold", S("maz_tr03"))},
 "intake": {"manifold": V("6 side intake ports, 3-stage variable induction", S("maz_rx811"))},
 "rated": [rated({"hp": 232, "hp_rpm": 8500, "lbft": 159, "lbft_rpm": 5500}, S("maz_rx811"), "2011 US manual"), rated({"kw": 184, "kw_rpm": 8500, "nm": 216, "nm_rpm": 5500}, S("maz_tr03"), "JDM high power")]})

P2.append({"id": "maz-renesis-4p", "engine": "Mazda RENESIS 4-port standard power (RX-8 automatic)", "match": r"4-port",
 "port_timing_deg": V({"primary_in": "open 3 ATDC, close 60 ABDC", "secondary_in": "open 12 ATDC, close 45 ABDC", "exhaust": "open 40 BBDC, close 3 ATDC"}, S("maz_tr03"), "medium"),
 "redline_rpm": V(7500, S("maz_rx811")),
 "rated": [rated({"hp": 212, "hp_rpm": 7500, "lbft": 159, "lbft_rpm": 5500}, S("maz_rx811"), "2011 US automatic")]})

P2.append({"id": "maz-bp-18", "engine": "Mazda BP 1.8 DOHC (1994-97 MX-5 Miata NA)", "match": r"BP-ZE",
 "geometry": disp(83.0, 85.0, 4, S("bofi_mx596")), "cr": V(9.0, S("bofi_mx596", "chrisar_mx594")),
 "idle_rpm": V({"MT": "850 +/- 50", "AT": "800 +/- 50"}, S("wm_mx596", "chrisar_mx594")),
 "cam": {"lobe_height_mm": V({"in": 44.094, "ex": 44.600}, S("bofi_mx596"))},
 "ignition": V("10 deg BTDC at idle", S("chrisar_mx594"), "medium"),
 "rated": [rated({"hp": 128, "hp_rpm": 6500}, S("bofi_mx596"), "Miata")]})

# ---------- Porsche ----------
P2.append({"id": "por-9a1-9972", "engine": "Porsche 9A1 (MA1.02 3.6 / MA1.01 3.8) flat-six (997.2 Carrera, Carrera S)", "match": r"997\.2, 3\.[68] DFI",
 "firing_order": V("1-6-2-4-3-5", S("por_9a1sheet")),
 "rev_limit_rpm": V(7500, S("por_9a1sheet"), note="fuel cut-off and electronic accelerator"),
 "idle_rpm": V({"3.6": "680 +/- 80", "3.8": "680 +/- 40"}, S("por_9a1sheet")),
 "valve_head_mm": {"in": V({"3.6": 39.5, "3.8": 41.8}, S("por_9a1sheet")), "ex": V({"3.6": 34.2, "3.8": 36.1}, S("por_9a1sheet"))},
 "cam": {"valve_lift_mm": V({"3.6": {"in": "10.5 / 3.6 (large / small)", "ex": 10.35}, "3.8": {"in": "11.0 / 3.6", "ex": 11.0}}, S("por_9a1sheet")),
         "varioCam": V("VarioCam Plus, 40 deg adjustment", S("por_9a1sheet")),
         "events_deg": V({"ivo_atdc": 19, "ivc_abdc": 62, "evo_bbdc": 40, "evc_btdc": 3}, S("por_9a1sheet"), note="3.6, large lift")},
 "rated": [rated({"bhp": 345, "hp_rpm": 6500, "nm": 390, "nm_rpm": 4400}, S("por_9a1sheet"), "3.6 (EU)"), rated({"bhp": 385, "hp_rpm": 6500, "nm": 420, "nm_rpm": 4400}, S("por_9a1sheet"), "3.8 (EU)")],
 "note": "Data sheet hosted on a forum; the GTS (408 PS) shares the 3.8 but its own sheet was not opened."})

P2.append({"id": "por-m96-9962", "engine": "Porsche M96 3.6 (2002-04 996.2 Carrera)", "match": r"996\.2, 3\.6\)",
 "idle_rpm": V("700 +/- 40", S("wm_996_02"), "medium")})

P2.append({"id": "por-m64-964", "engine": "Porsche M64/01 3.6 air-cooled (964 Carrera 2/4)", "match": r"964, 3\.6 M64|M64/01",
 "idle_rpm": V("880 +/- 40", S("wm_964_90"), "medium", "1990 Carrera 2, engine warm")})

# ---------- Audi ----------
P2.append({"id": "audi-52fsi-v10-gen1", "engine": "Audi 5.2 FSI V10, first R8 (2009-12, 525 PS)", "match": r"R8 V10 5\.2 FSI \(525",
 "layout": {"cyl": 10, "arrangement": "V", "bank_angle_deg": V(90, S("audi_r8_09"), note="banks offset 18.5 mm"), "crank": V("common-pin crankshaft", S("audi_r8_09"))},
 "firing_intervals_deg": V("alternating 54 and 90 deg", S("audi_r8_09"), note="matches the tool's v10b key"),
 "geometry": disp(84.5, 92.8, 10, S("audi_r8_09"), stated=5204), "cr": V(12.5, S("audi_r8_09")),
 "rev_limit_rpm": V(8700, S("audi_r8_09"), note="26.9 m/s mean piston speed"),
 "cam": {"phasing": V("four adjustable camshafts, 42 deg crank each", S("audi_r8_09"))},
 "intake": {"manifold": V("plastic induction pipe, tumble flaps in the ports", S("audi_r8_09"))},
 "exhaust": {"valve": V("two vacuum-controlled sound flaps", S("audi_r8_09")), "manifold": V("individual elbow joints on the exhaust side", S("audi_r8_09"), "medium")},
 "lubrication": V("dry sump", S("audi_r8_09")),
 "rated": [rated({"ps": 525, "kw": 386, "hp_rpm": 8000, "nm": 530, "nm_rpm": 6500}, S("audi_r8_09"))]})

# ---------- Motorcycles ----------
P2.append({"id": "duc-v4-1103", "engine": "Ducati Desmosedici Stradale 1103 V4 (Panigale V4, Streetfighter V4)", "match": r"V4 \(1103\)|V4 / V4 S \(1,103|Streetfighter V4 \(1,103",
 "layout": {"cyl": 4, "arrangement": "V", "bank_angle_deg": V(90, S("duc_ds")), "crank": V("counter-rotating, crankpins offset 70 deg; engine rotated back 42 deg", S("duc_ds"))},
 "firing_intervals_deg": D([90, 200, 90, 340], "Twin Pulse: each pin carries one front and one rear cylinder, 90 deg apart (V angle); the second pin fires 360 - 70 = 290 deg after the first, so events at 0, 90, 290, 380 deg give 90-200-90-340. Matches mv4d"),
 "geometry": disp(81.0, 53.5, 4, S("duc_ds"), stated=1103), "cr": V(14.0, S("duc_ds")),
 "intake": {"throttles": V("elliptical ride-by-wire throttle bodies, two injectors per cylinder, variable-length intake", S("duc_ds"))},
 "exhaust": {"layout": V("4-2-1-2, two catalysts, four lambda probes (Panigale V4)", S("duc_ds"))},
 "rated": [rated({"hp": 209, "hp_rpm": 12750, "nm": 121.3, "nm_rpm": 11250}, S("duc_ds"), "current Panigale V4 (US); body text has a conflicting torque figure")]})

P2.append({"id": "duc-1199", "engine": "Ducati 1199 Superquadro (2012-14 1199 Panigale)", "match": r"1199 Panigale",
 "geometry": disp(112.0, 60.8, 2, S("duc_om1199r"), stated=1198), "cr": V("12.5 +/- 0.5", S("duc_om1199r")),
 "rev_limit_rpm": V(12000, S("duc_om1199r"), "medium", "'maximum rpm' in the 2014 1199 Panigale R manual; the base 1199 shares the engine"),
 "rated": [rated({"hp": 195, "hp_rpm": 10750, "nm": 132, "nm_rpm": 9000}, S("duc_om1199r"), "95/1/EC, crankshaft")]})

P2.append({"id": "hd-revmax-1250", "engine": "Harley-Davidson Revolution Max 1250 (Pan America)", "match": r"Pan America",
 "layout": {"cyl": 2, "arrangement": "V", "bank_angle_deg": V(60, S("mc_revmax")), "crank": V("two crankpins offset 30 deg", S("mc_revmax"))},
 "firing_intervals_deg": D([270, 450], "60 deg V + 30 deg pin offset = 90 deg: 360 - 90 = 270 and 360 + 90 = 450; the article calls it a '90-degree firing order'. The preset uses mv60 (300-420); change to the mv90 rhythm", "medium"),
 "geometry": {"bore_mm": V(105.0, S("mc_revmax")), "stroke_in_stated": V(2.83, S("mc_revmax"), note="article: 4.13 x 2.83 in (105 x 72 mm), rounded; the preset's 72.3 mm is not contradicted")}, "cr": V(13.0, S("mc_revmax")),
 "cam": {"vvt": V("intake and exhaust VVT, 40 deg crank range", S("mc_revmax"))},
 "rev_limit_rpm": V(9500, S("mc_revmax"), "medium", "'peak RPM 9,500'"),
 "intake": {"throttles": V("dual downdraft throttle bodies between the cylinders, 11 L airbox", S("mc_revmax"))},
 "rated": [rated({"hp": 150, "lbft": 94}, S("mc_revmax"), "crankshaft")]})

P2.append({"id": "kaw-zx10r-2011", "engine": "Kawasaki Ninja ZX-10R (2011-15)", "match": r"2011.15 Kawasaki Ninja ZX-10R",
 "firing_order_maker": V("1-2-4-3", S("kaw_om13", "kaw_om15"), note="Kawasaki numbering. On a flat-plane four this is the tool's 1-3-4-2 run in reverse (same 180 deg spacing, same pairs 1&4 and 2&3); no key change"),
 "geometry": disp(76.0, 55.0, 4, S("kaw_om13"), stated=998), "cr": V(13.0, S("kaw_om13")),
 "idle_rpm": V("1050-1150", S("kaw_om13"))})

P2.append({"id": "yam-r1-2015", "engine": "Yamaha YZF-R1 / R1M (2015+)", "match": r"2015\+ Yamaha YZF-R1",
 "idle_rpm": V("1200-1400", S("yam_om15r1m"), note="R1M owner's manual")})

P2.append({"id": "yam-r6-2017", "engine": "Yamaha YZF-R6 (2017+)", "match": r"2017\+ Yamaha YZF-R6",
 "geometry": disp(67.0, 42.5, 4, S("yam_r6eu17"), stated=599), "cr": V(13.1, S("yam_r6eu17"))})

P2.append({"id": "tri-765-660", "engine": "Triumph Street Triple 660 / 765 (2020 handbook)", "match": r"Daytona Moto2 765|Street Triple 765",
 "firing_order": V("1-2-3", S("tri_oh_st"), "medium", "cylinder 1 at the left; Daytona Moto2 765 assumed the same family"),
 "geometry": disp(77.99, 53.38, 3, S("tri_oh_st"), stated=765), "cr": V(12.54, S("tri_oh_st"), "medium"),
 "note": "Street Triple S (660): 76 x 48.48 mm, 12.47:1 (proposed new preset, no power figure in the handbook)."})

P2.append({"id": "ktm-1290-sdr-22", "engine": "KTM 1290 Super Duke R (2020+ third generation; no matching preset, data for a new one)", "match": r"2022 KTM 1290",
 "exhaust": {"layout": V("stainless primary and secondary silencer, two catalysts", S("ktm_1290_22"))},
 "rated": [rated({"nm": 140}, S("ktm_1290_22"))]})

# ---------- Classics (proposed new presets) ----------
P2.append({"id": "datsun-l24", "engine": "Datsun L24 2.4 SOHC I6 (240Z): proposed new preset", "match": r"Datsun 240Z|\bL24\b",
 "layout": {"cyl": 6, "arrangement": "inline"},
 "geometry": disp(83.0, 73.7, 6, S("fia_3023"), stated=2394), "cr": V(9.0, S("fia_3023")),
 "valve_head_mm": {"in": V(42.0, S("fia_3023")), "ex": V(33.0, S("fia_3023"))},
 "cam": {"valve_lift_mm": V({"in": 10.5, "ex": 10.5}, S("fia_3023")),
         "events_deg": V({"ivo_btdc": 16, "ivc_abdc": 52, "evo_bbdc": 54, "evc_atdc": 14}, S("fia_3023"), note="+/- 7 deg tolerance on the form")},
 "intake": {"carbs": V("two side-draught Hitachi carburettors, 42 mm flange; aluminium manifold", S("fia_3023"), "medium", "form is an OCR scan")},
 "exhaust": {"manifold": V("cast iron", S("fia_3023"))},
 "idle_rpm": F("750-800", S("czc_l24"), "verified", "low", "forum post gives timing 7 deg BTDC at 750-800 rpm (4-speed); not attributed to the factory manual"),
 "rated": [rated({"ps_jis": 150, "hp_rpm": 6500, "kgm": 20.5, "kgm_rpm": 4400}, S("fia_3023"))]})

P2.append({"id": "porsche-32-carrera", "engine": "Porsche 911 Carrera 3.2 (1984-89): proposed new preset", "match": r"Carrera 3\.2",
 "geometry": disp(95.0, 74.4, 6, S("stutt_32"), stated=3164), "cr": V(9.5, S("stutt_32"), "medium"),
 "firing_order": V("1-6-2-4-3-5", S("por_9a1sheet"), "medium", "Porsche flat-six order from the 997 sheet; family assumption"),
 "rev_limit_rpm": V(6560, S("stutt_32"), "low", "enthusiast site, figure not traced to Porsche"),
 "rated": [rated({"bhp": 207, "hp_rpm": 5900, "lbft": 192, "lbft_rpm": 4800}, S("stutt_32"), "US 1984-86", "medium"),
           rated({"bhp": 217, "hp_rpm": 5900, "lbft": 195, "lbft_rpm": 4800}, S("stutt_32"), "US 1987-89", "medium"),
           rated({"bhp": 231, "hp_rpm": 5900, "lbft": 209, "lbft_rpm": 4800}, S("stutt_32"), "RoW", "medium")]})

E.extend(P2)

# ---------------- write ----------------
doc = {"about": {"made": READ, "fields": "see README.md", "tags": ["verified", "derived", "unverified"], "conf": ["high", "medium", "low"]},
       "sources": {k: {"by": a, "title": t, "year": y, "url": u, "quality": q, "read": READ} for k, (a, t, y, u, q) in SRC.items()},
       "engines": E}
json.dump(doc, open(OUT, "w"), indent=1, ensure_ascii=False)
print(len(E), "engine records,", len(SRC), "sources")
