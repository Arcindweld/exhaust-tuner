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

# ---------------- write ----------------
doc = {"about": {"made": READ, "fields": "see README.md", "tags": ["verified", "derived", "unverified"], "conf": ["high", "medium", "low"]},
       "sources": {k: {"by": a, "title": t, "year": y, "url": u, "quality": q, "read": READ} for k, (a, t, y, u, q) in SRC.items()},
       "engines": E}
json.dump(doc, open(OUT, "w"), indent=1, ensure_ascii=False)
print(len(E), "engine records,", len(SRC), "sources")
