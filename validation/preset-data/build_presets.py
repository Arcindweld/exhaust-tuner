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
 "cbxclub_27546": ("CBX Club forum (a member quoting the shop manual p. 287)", "CBX firing order thread 27546", None, "https://www.cbxclub.com/", "secondary (manual cited)"),
 "kz1300_sm":  ("Kawasaki", "KZ1300 service manual", None, "https://www.amervoyassoc.org/Documents/manuals/KZ1300%20Kawasaki%20Service%20Manual%2063.2%20meg%20366%20pages.pdf", "maker manual"),
 "hon_hornet_pk": ("Honda (dealer reprint of the press kit)", "23YM Honda CB750 Hornet", 2023, "https://www.pupkewitz-motors.com/honda/news/23ym-honda-cb750-hornet/", "maker data"),
 "gm_l5p":     ("GM Powered Solutions", "L5P diesel engine", None, "https://poweredsolutions.gm.com/products/engines/l5p-diesel-engine", "maker data"),
 "bs_lo206":   ("Briggs & Stratton", "LO206 info and parts sheet", None, "https://cdn.shopify.com/s/files/1/0051/3282/files/BS_LO206_Info_and_Parts.pdf", "maker data"),
 "bs206_rules": ("Briggs & Stratton", "Briggs 206 US rule set 2025", 2025, "https://roadamerica.com/sites/main/files/file-attachments/briggs_206_us_rule_set_2025.pdf", "maker data"),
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
 "firing_order": F("1-5-3-6-2-4", S("cbxclub_27546", "kz1300_sm"), "secondary", "medium",
                   "(advice round 2026-11-24) A club member quotes the Honda shop manual p. 287 as 1-5-3-6-2-4 (secondary, manual cited); the same order and left-to-right numbering are printed in the Kawasaki KZ1300 maker manual for the same layout. Coil pairs 1-6, 3-4, 2-5 (cbxclub7, mcs_cbx)"),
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

# (advice round 2026-11-24, item 6: docs/RESEARCH_MOTORCYCLE_EXHAUST_2026-11-23.md pass 2, P2.6; validation/other-engines/preset_candidates.csv)
E.append({"id": "kaw-kz1300", "engine": "Kawasaki KZ1300 / Z1300 inline six (1979-81)", "match": r"Kawasaki KZ1300",
 "layout": {"cyl": 6, "arrangement": "inline, transverse"},
 "firing_order": F("1-5-3-6-2-4", S("kz1300_sm"), note="cylinders numbered left to right (manual p. 6)"),
 "geometry": disp(62.0, 71.0, 6, S("kz1300_sm"), stated=1286), "cr": F(9.9, S("kz1300_sm")),
 "cam": F({"events_deg": "IVO 20 BTDC, IVC 70 ABDC, EVO 70 BBDC, EVC 30 ATDC"}, S("kz1300_sm"), note="lift point not stated in the manual"),
 "idle_rpm": F("800-900", S("kz1300_sm")),
 "rated": [F({"hp": 120, "hp_rpm": 8000, "lbft": 85.3, "lbft_rpm": 6500}, S("kz1300_sm"), note="11.8 kg-m = 115.7 N m")]})
E.append({"id": "honda-cb750-hornet", "engine": "Honda CB750 Hornet 755 cc 270 deg twin (2023+)", "match": r"CB750 Hornet",
 "layout": {"cyl": 2, "arrangement": "parallel twin, 270 deg crank"},
 "geometry": disp(87.0, 63.5, 2, S("hon_hornet_pk"), stated=755), "cr": F(11.0, S("hon_hornet_pk")),
 "rated": [F({"kw": 67.5, "hp_rpm": 9500, "nm": 75, "nm_rpm": 7250}, S("hon_hornet_pk"))]})
E.append({"id": "gm-duramax-l5p", "engine": "GM Duramax L5P 6.6 diesel V8 (2024+)", "match": r"Duramax L5P",
 "layout": {"cyl": 8, "arrangement": "90 deg V"},
 "firing_order": F("1-2-7-8-4-5-6-3", S("gm_l5p")),
 "geometry": disp(103.0, 99.0, 8, S("gm_l5p"), stated=6604), "cr": F(16.0, S("gm_l5p")),
 "rev_limit_rpm": F(3450, S("gm_l5p"), note="maximum powered speed; braking 4,800"),
 "rated": [F({"hp": 470, "hp_rpm": 2800, "lbft": 975, "lbft_rpm": 1600}, S("gm_l5p"))]})
E.append({"id": "briggs-lo206", "engine": "Briggs & Stratton LO206 kart engine", "match": r"Briggs LO206",
 "layout": {"cyl": 1},
 "geometry": disp(68.27, 55.9, 1, S("bs_lo206"), stated=205), "cr": F(8.5, S("bs_lo206")),
 "rev_limit_rpm": F(6150, S("bs206_rules"), note="green ignition; 6,100 on the parts sheet"),
 "exhaust": {"layout": F("header RLV EXF5520 17.50 in (444.5 mm) or EXF5507/5511 18.75 in (476.3 mm) short side +/-0.25 in; silencer RLV B91XL (4104) with all four baffles", S("bs206_rules"))}})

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

# =====================================================================
# Follow-up pass 3 (2026-11-23): families not reached in passes 1-2
# =====================================================================
SRC.update({
 "nis_gtr23":    ("Nissan North America", "2023 Nissan GT-R press kit (specifications)", 2022, "https://usa.nissannews.com/releases/2023-nissan-gt-r-press-kit", "maker data"),
 "nis_350z_06":  ("Nissan North America", "2006 Nissan 350Z coupe and roadster press kit", 2005, "https://usa.nissannews.com/en-US/releases/2006-nissan-350z-coupe-and-roadster-press-kit", "maker data"),
 "hon_si17":     ("American Honda", "2017 Civic Si specifications and features", 2017, "https://hondanews.com/releases/2017-civic-si-specifications-features", "maker data"),
 "hon_si17pt":   ("American Honda", "Honda Civic Si powertrain (2017 press kit)", 2017, "https://hondanews.com/releases/honda-civic-si-powertrain", "maker data"),
 "hon_tl07":     ("American Honda", "2007 Acura TL specifications", 2006, "https://hondanews.com/en-US/releases/release-fcd6cae6654dbda82eaafc004c34bf5d-2007-acura-tl-specifications", "maker data"),
 "hon_tl03":     ("American Honda", "2003 Acura 3.2 TL and Type-S specifications", 2002, "https://hondanews.com/en-US/releases/release-d7651cf2110d016c94547c004c34c75c-2003-acura-3-2-tl-and-type-s-specifications", "maker data"),
 "toy_mr2_89":   ("Toyota Motor Corporation", "Oct. 17, 1989: fully redesigned MR2 (release)", 1989, "https://global.toyota/en/detail/7838423", "maker data"),
 "toy_supra_90": ("Toyota Motor Corporation", "Aug. 09, 1990: Supra 2.5GT Twin Turbo (release)", 1990, "https://global.toyota/en/detail/7875528", "maker data"),
 "toy_gry_uk":   ("Toyota (GB)", "GR Yaris technical specifications (240704)", 2024, "https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/240704-GR-Yaris-Tech-Specs.pdf", "maker data"),
 "toy_grc_us":   ("Toyota Motor North America", "Heat for the streets! Toyota debuts first-ever GR Corolla", 2022, "https://pressroom.toyota.com/heat-for-the-streets-toyota-debuts-first-ever-gr-corolla/", "maker data"),
 "nico_ka24e":   ("NICOclub", "1990 240SX capacities and specifications", None, "https://www.nicoclub.com/archives/1990-240sx-capacities-and-specifications.html/amp", "secondary (factory-style table, not attributed)"),
 "haltech_ka24": ("Haltech", "KA24DE engine", None, "https://support.haltech.com/portal/en/kb/articles/ka24de", "reputable vendor"),
 "haltech_sr20": ("Haltech", "SR20 engine", None, "https://support.haltech.com/portal/en/kb/articles/sr20-engine", "reputable vendor"),
 "as_sr20det":   ("AutoSpeed", "The Nissan SR20DET 2-litre turbo engine (buyer's guide)", None, "https://autospeed.com/cms/a_2712/article", "magazine"),
 "rx7nz_jdm":    ("rx7.net.nz", "Original 1992 Mazda RX-7 specifications (Japanese domestic version)", None, "https://www.rx7.net.nz/jpnspc.htm", "secondary (enthusiast reproduction of Mazda data)"),
 "mazda_mx5_19": ("Mazda North American Operations", "2019 Mazda MX-5 Miata features and specifications", 2018, "https://www.mazdausa.com/siteassets/pdf/owners-optimized/2019/mx-5-miata-st/2019_mazda_mx5_features_specs.pdf", "maker data"),
 "sub_imp08":    ("Subaru Canada", "2008 Impreza brochure", 2007, "https://www.subaru.ca/content/7907/media/en-ca/download/Impreza2008_Brochure.pdf", "maker data"),
 "audi_ttrs_eng": ("AUDI AG", "The Audi TT RS: engine (media information)", 2009, "https://www.audi-mediacenter.com/en/the-audi-tt-rs-2924/engine-2938", "maker data"),
 "audi_rs3_21":  ("AUDI AG", "The engine: legendary five-cylinder (RS 3, 2021)", 2021, "https://www.audi.com/en/high-performance-redefined-audi-rs-3-sportback-and-rs-3-sedan-2021-14310/the-engine-legendary-five-cylinder-14313", "maker data"),
 "audi_ssp920273": ("Audi of America (hosted by NHTSA)", "The Audi 2.5l TFSI engine EA855 EVO series, eSelf-Study Program 920273", 2017, "https://static.nhtsa.gov/odi/tsbs/2017/MC-10127901-9999.pdf", "maker manual"),
 "vw_ssp436":    ("Volkswagen of America (hosted copy)", "SSP 436: modifications to the chain-driven 4-cylinder TFSI engine (EA888)", None, "https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_436_2.0L_TFSI.pdf", "maker manual (hosted copy)"),
 "audi_ssp920243": ("Audi of America (hosted by NHTSA)", "The Audi 1.8L and 2.0L third generation EA888 engines, eSelf-Study Program 920243 rev. 2", 2013, "https://static.nhtsa.gov/odi/tsbs/2014/MC-10122162-9999.pdf", "maker manual"),
 "vw_ssp823603": ("Volkswagen of America (hosted copy)", "SSP 823603: 3.2L and 3.6L VR6 FSI engine", None, "https://www.vaglinks.com/Docs/SSP/VWUSA.COM_SSP_823603_3.2L-3.6L_VR6_FSI_Engine.pdf", "maker manual (hosted copy)"),
 "audi_42fsi":   ("Audi of America (hosted by ManualMachine)", "4.2-liter V8 FSI service training", None, "https://manualmachine.com/audi/42literv8fsi/27151621-service-training", "maker manual (hosted copy)"),
 "por_10gt3":    ("Porsche Cars North America", "911 GT3 and GT3 RS specifications (2010-11, 3.8)", 2010, "https://newsroom.porsche.com:443/dam/jcr:c9661b20-b215-4248-b0f7-e61da94ee250/2011_911_GT3_RS_Specifications.pdf.PDF", "maker data (table scrambled in the text layer)"),
 "por_19gt3rs":  ("Porsche Cars North America", "2019 911 GT3 RS technical specifications", 2018, "https://newsroom.porsche.com:443/dam/jcr:e00c2789-42c7-4dab-a818-a732003194b0/2019_911_GT3_RS_Technical_Specifications.pdf.PDF", "maker data"),
 "por_992gt3":   ("Porsche AG", "Der neue 911 GT3 (992) press kit, German", 2021, "https://newsroom.porsche.com/dam/jcr:243c26f0-5e29-46a1-9f33-f0264a76c776/PAG_992_GT3_DE.pdf", "maker data"),
 "excel_997s":   ("Excellence magazine", "Specs: 2005 911 Carrera S Cabriolet (997)", None, "https://www.excellence-mag.com/resources/specs/111", "magazine"),
 "bmw_m3_21pr":  ("BMW of North America", "The new 2021 BMW M3 Sedan and M4 Coupe (press release)", 2020, "https://www.press.bmwgroup.com/usa/article/detail/T0317577EN_US/the-new-2021-bmw-m3-sedan-and-m4-coupe", "maker data"),
 "bmw_st2108":   ("BMW Group", "Technical training ST2108: G80/G82 complete vehicle", None, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST2108%20G80-G82%20Complete%20Vehicle%20_V2.pdf", "maker manual"),
 "bmw_m2c_ca":   ("BMW Group Canada", "The first-ever BMW M2 Competition (press release)", 2018, "https://www.press.bmwgroup.com/canada/article/detail/T0280358EN/the-first-ever-bmw-m2-competition", "maker data"),
 "fp_dhr":       ("Ford Performance", "2024 Mustang Dark Horse R manual (6-5-24)", 2024, "https://www.fordracing.com/content/dam/fordracing/series/mustang-challenge/Files/_2024%20Dark%20Horse%20R%20Manual%206-5-24.pdf", "maker data"),
 "ford_gen4pm":  ("Ford Performance", "Gen 4 5.0L Coyote power module with 6-speed manual", None, "https://www.ford.com/product/gen-4-50l-coyote-power-module-w6-speed-manual-tr-p4000216954", "maker data"),
 "lotus_e400":   ("Lotus Cars (dealer-hosted sheet)", "Evora 400 technical specification", 2015, "https://pictures.dealer.com/parkavenuelotus/6a8887d50a0e0acb50d0c372ef74691e.pdf", "maker data (hosted copy)"),
 "mo_m8":        ("Motorcycle.com (Harley-Davidson tech brief)", "2017 Harley-Davidson Milwaukee-Eight engines tech brief", 2016, "https://www.motorcycle.com/manufacturer/harley-davidson/2017-harley-davidson-milwaukee-eight-engines-tech-brief.html", "magazine (reprints the maker's brief)"),
 "cw_xl1200_87": ("Cycle World", "1988 Harley-Davidson Sportster 1200 (November 1987)", 1987, "https://issues.cycleworld.com/article/1987/11/1/1988-harley-davidson-sportster-1200", "magazine"),
 "kaw_n650_21":  ("Kawasaki Motors Corp. U.S.A.", "2021 Ninja 650 ABS spec sheet", 2020, "https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2021-ninja-650-abs", "maker data"),
 "kaw_n650_25":  ("Kawasaki Motors Corp. U.S.A.", "2025 Ninja 650 spec sheet", 2024, "https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2025-ninja-650", "maker data"),
 "kaw_n400_22":  ("Kawasaki Motors Corp. U.S.A.", "2022 Ninja 400 spec sheet", 2021, "https://www.kawasaki.com/en-us/products/ProductSpecSheetPDF/2022-ninja-400", "maker data"),
 "yam_mt09_24":  ("Yamaha Motor Corp. U.S.A.", "2024 MT-09 specs", 2023, "https://yamahamotorsports.com/models/24-mt-09/specs", "maker data"),
 "yam_mt07_22":  ("Yamaha Motor Europe", "2022 MT-07 factsheet", 2021, "https://cdn2.yamaha-motor.eu/prod/product-assets/2022/MT07/Factsheets/2022-MT07_en.pdf", "maker data"),
 "yam_r7_25":    ("Yamaha Motor Corp. U.S.A.", "2025 YZF-R7 specs", 2024, "https://yamahamotorsports.com/models/25-yzf-r7/specs", "maker data"),
 "cn_790":       ("Cycle News", "2019 KTM 790 Duke full test", 2018, "https://cyclenews.com/2018/04/article/2019-ktm-790-duke-full-test", "magazine"),
 "ktm_790adv":   ("KTM AG press", "790 Adventure / R / R Rally technical data", 2019, "https://press.ktm.com/Content/320203/aa8b5ba2-5ce6-410d-913e-51dd15d41d29/0/0/attachment", "maker data"),
 "mo_690_16":    ("Motorcycle.com", "2016 KTM Duke 690 specifications", None, "https://www.motorcycle.com/specs/ktm/sport/2016/duke/690/detail.html", "secondary (spec database)"),
 "vd_690_16":    ("Visordown", "KTM announces new 690 Duke and 690 Duke R", 2015, "https://www.visordown.com/news/new-bikes/ktm-announces-new-690-duke-and-690-duke-r", "magazine"),
 "bmw_r1250r":   ("BMW Motorrad USA", "R 1250 R technical data", None, "https://www.bmwmotorcycles.com/en/models/roadster/r1250r/technicaldata.html", "maker data"),
 "bmw_s1krr_uk": ("BMW Motorrad UK", "S 1000 RR technical data (current model)", None, "https://www.bmw-motorrad.co.uk/en/models/sport/s1000rr/technicaldata.html", "maker data"),
 "tri_t120":     ("Triumph Motorcycles", "Bonneville T120 specification", None, "https://www.triumphmotorcycles.com/motorcycles/classic/bonneville-t120/specification", "maker data"),
 "tri_bobber":   ("Triumph Motorcycles", "Bonneville Bobber specification", None, "https://www.triumphmotorcycles.com/bikes/classic/bonneville-bobber/specification", "maker data"),
 "re_int650":    ("Royal Enfield", "Interceptor 650 technical specifications (English)", None, "https://royalenfield.com/content/dam/open-pdf/royal-enfield-interceptor-650-technical-specifications-english.pdf", "maker data"),
 "hon_600rr_08": ("American Honda", "2008 Honda CBR600RR specifications", 2007, "https://hondanews.com:443/en-US/powersports/releases/release-1d98d41b34c2bafc2ddf18004c34be34-2008-honda-cbr600rr-specifications", "maker data"),
 "hon_600rr_24": ("American Honda", "2024 Honda CBR600RR specifications", 2023, "https://hondanews.com/en-US/powersports/releases/2024-honda-cbr600rr-specifications", "maker data"),
 "hon_1krr_09":  ("American Honda", "2009 Honda CBR1000RR / CBR1000RR ABS specifications", 2008, "https://hondanews.com/en-US/powersports/releases/release-96d14c720f07ad120f8032004c34bc35-2009-honda-cbr1000rr-cbr1000rr-abs-specifications", "maker data"),
 "hon_1krr_08f": ("American Honda", "2008 Honda CBR1000RR features", 2007, "https://hondanews.com/en-US/powersports/releases/release-34647f92b93c7a44e94769004c34bdec-2008-honda-cbr1000rr-features", "maker data"),
 "hon_tr_at":    ("Honda R&D", "Honda R&D Technical Review 32-2: engine of the 2020 CRF1100L Africa Twin", 2020, "https://global.honda/en/technical-review/PDF/032-2/32-2_17e.pdf", "maker data (engineering paper)"),
 "suz_600_23":   ("Suzuki Motor USA", "2023 GSX-R600", 2022, "https://suzukicycles.com/sportbike/2023/gsx-r600", "maker data"),
 "suz_750_24g":  ("Suzuki Motor Corporation", "2024 GSX-R750 (global site)", 2023, "https://www.globalsuzuki.com/motorcycle/smgs/products/2024gsx-r750", "maker data"),
 "suz_1kr_22g":  ("Suzuki Motor Corporation", "2022 GSX-R1000R (global site)", 2021, "https://www.globalsuzuki.com/motorcycle/smgs/products/2022gsx-r1000r/", "maker data"),
 "suz_sv650_24": ("Suzuki Motor USA", "2024 SV650 ABS", 2023, "https://suzukicycles.com/street/2024/sv650-abs", "maker data"),
 "ati_vw1600":   ("Ralph Birnbaum, Automotive Tech Info", "The little engine that could", None, "https://automotivetechinfo.com/wp-content/uploads/1991/12/The-Little-Engine-That-Could.pdf", "magazine"),
})

P3 = []

# ---------- conflicts settled ----------
P3.append({"id": "bmw-s58-p3", "engine": "BMW S58B30: rated speed settled", "match": r"S58",
 "rev_limit_rpm": V(7200, S("bmw_m3_21pr", "bmw_st2108"), note="press release: core and Competition 'rev to a redline of 7,200 rpm'; G80/G82 training manual table 'Maximum engine speed 7200'. The '7,500' in ST1926 is a piston-design rated speed, not the limit. Presets (7,200) are right"),
 "exhaust": {"cats": V("per bank: one near-engine catalyst (two ceramic monoliths) plus one underbody catalyst (metal monolith); GPF not fitted on US cars", S("bmw_st2108")),
             "muffler": V("centre silencer; rear silencer with bypass pipe and absorption section; four round tailpipes, 100 mm (3.94 in) trims", S("bmw_st2108", "bmw_m3_21pr")),
             "valve": V("electric flaps in the outer tailpipes, PWM 10 % = open, 90 % = closed, intermediate positions possible", S("bmw_st2108"))},
 "rated": [rated({"hp": 473, "hp_rpm": 6250, "lbft": 406, "lbft_rpm": "2650-6130"}, S("bmw_m3_21pr", "bmw_st2108"), "S58B30O0 (M3/M4)"),
           rated({"hp": 503, "hp_rpm": 6250, "lbft": 479, "lbft_rpm": "2750-5500"}, S("bmw_m3_21pr", "bmw_st2108"), "S58B30T0 (Competition)")]})

P3.append({"id": "bmw-s55-m2c-p3", "engine": "BMW S55 in the M2 Competition (F87): redline settled", "match": r"M2 Competition",
 "rev_limit_rpm": V(7600, S("bmw_m2c_ca"), note="'a redline of 7,600 rpm' (forged crankshaft). The vehicle preset carries 7,000; the S55 engine preset already carries 7,600"),
 "exhaust": {"valve": V("dual-branch system with a new muffler, two electrically controlled flaps, four tailpipes", S("bmw_m2c_ca"))},
 "rated": [rated({"hp": 405, "hp_rpm": "5230-7000", "lbft": 406, "lbft_rpm": "2350-5230"}, S("bmw_m2c_ca"), "Canadian release; the US rating announced later is 410 hp")]})

P3.append({"id": "nis-vq35de-p3", "engine": "Nissan VQ35DE: redline settled (2006 press kit)", "match": r"VQ35DE(?! Rev)",
 "rev_limit_rpm": V(6600, S("nis_350z_06"), "medium", "Nissan: 'redline is 7,000 rpm for manual transmission models' (Rev-up) and 6,600 for the automatic (non-Rev-up DE). The presets' 6,600 for the plain DE is Nissan's own figure; Haltech's 6,500 is a limiter setting. Keep 6,600"),
 "rated": [rated({"hp": 287, "lbft": 274}, S("nis_350z_06"), "5AT (DE), SAE J1349; MT Rev-up 300 hp / 260 lb-ft")]})

P3.append({"id": "ford-coyote-gen4-p3", "engine": "Ford 5.0 Coyote Gen 4 (2024+ Mustang): firing order from a Ford document", "match": r"Gen 4 Coyote|2024\+ Ford Mustang (GT|Dark Horse)",
 "firing_order": V("1-5-4-8-6-3-7-2", S("fp_dhr"), note="Ford Performance Dark Horse R manual, sections 2.0 and 7.1 (race car on the production Gen 4 engine, 93.0 x 92.7 mm, 12:1). Matches key coy; closes the pass-2 gap"),
 "geometry": disp(93.0, 92.7, 8, S("fp_dhr", "ford_gen4pm")), "cr": V(12.0, S("fp_dhr", "ford_gen4pm")),
 "rated": [rated({"hp": 480, "hp_rpm": 7150, "lbft": 415, "lbft_rpm": 4900}, S("ford_gen4pm"), "Gen 4 power module (crate)")]})

# ---------- Nissan ----------
P3.append({"id": "nis-vr38dett", "engine": "Nissan VR38DETT 3.8 twin-turbo V6 (R35 GT-R)", "match": r"VR38DETT",
 "layout": {"cyl": 6, "arrangement": "V"},
 "geometry": disp(95.5, 88.4, 6, S("nis_gtr23")), "cr": V(9.0, S("nis_gtr23")),
 "valves_per_cyl": V(4, S("nis_gtr23")),
 "cam": {"vvt": V("CVTCS (continuously variable valve timing)", S("nis_gtr23"))},
 "rev_note": V("'max engine speed 7,100 rpm' (2023 kit). The 2017+ presets carry 7,100; the 2007-11 presets carry 7,000, not checked against a period sheet", S("nis_gtr23")),
 "exhaust": {"layout": V("dual titanium system, four outlets (two per side), Exhaust Sound Control", S("nis_gtr23")), "cats": V("three-way catalysts with secondary air injection (NISMO)", S("nis_gtr23"), "medium")},
 "intake": {"turbo": V("twin IHI turbos (Premium); NISMO uses GT3-derived twin turbos", S("nis_gtr23"))},
 "rated": [rated({"hp": 565, "hp_rpm": 6800, "lbft": 467, "lbft_rpm": "3300-5800"}, S("nis_gtr23"), "2023 Premium"),
           rated({"hp": 600, "hp_rpm": 6800, "lbft": 481, "lbft_rpm": "3600-5600"}, S("nis_gtr23"), "2023 NISMO")]})

P3.append({"id": "nis-ka24e", "engine": "Nissan KA24E 2.4 SOHC I4 (1989-90 240SX)", "match": r"KA24E\)",
 "firing_order": V("1-3-4-2", S("nico_ka24e"), "medium"),
 "idle_rpm": V("750 +/- 50 (MT and AT)", S("nico_ka24e"), "medium", "factory-style spec table, not attributed to the service manual"),
 "ignition": V("15 +/- 2 deg BTDC at idle; compression 192 psi standard, 142 psi minimum at 300 rpm", S("nico_ka24e"), "medium")})

P3.append({"id": "nis-ka24de", "engine": "Nissan KA24DE 2.4 DOHC I4 (1991-98 240SX, Frontier)", "match": r"KA24DE",
 "firing_order": V("1-3-4-2", S("haltech_ka24"), note="cylinder 1 at the front"),
 "geometry": {"cc_stated": V(2389, S("haltech_ka24"))},
 "note": "No bore/stroke, compression or idle in the opened sources; the presets still lack bore and stroke."})

P3.append({"id": "nis-sr20de", "engine": "Nissan SR20DE 2.0 I4 (Sentra SE-R B13, NX2000)", "match": r"SR20DE(?!T)",
 "firing_order": V("1-3-4-2", S("haltech_sr20"), note="cylinder 1 at the front"), "geometry": {"cc_stated": V(1998, S("haltech_sr20"))}})

P3.append({"id": "nis-sr20det", "engine": "Nissan SR20DET 2.0 turbo I4 (S13-S15 Silvia, 180SX)", "match": r"SR20DET",
 "firing_order": V("1-3-4-2", S("haltech_sr20")),
 "cr": V({"S13 (1991)": 8.5, "GTi-R": 8.3}, S("as_sr20det"), "medium", "S14/S15 not stated"),
 "cam": {"vvt": V("S13: none; S14 and S15: variable inlet cam timing", S("as_sr20det"), "medium")},
 "intake": {"turbo": V({"S13": "Garrett T25G, small top-mount intercooler, 370 cc injectors", "S14": "T28-type (author's reading), new manifold with plenum above the runners", "S15": "480 cc injectors"}, S("as_sr20det"), "medium")},
 "rated": [rated({"kw": 150, "kw_rpm": 6000, "nm": 275, "nm_rpm": 4000}, S("as_sr20det"), "S13 Silvia/180SX (JDM)", "medium"),
           rated({"kw": 162, "nm": 275, "nm_rpm": 4000}, S("as_sr20det"), "S14 (JDM)", "medium"),
           rated({"kw": 184, "kw_rpm": 6000, "nm": 275}, S("as_sr20det"), "S15 Spec-R 6-speed (JDM)", "medium")]})

# ---------- Honda / Acura ----------
P3.append({"id": "hon-l15b7", "engine": "Honda L15B7 1.5 turbo I4 (2017-20 Civic Si)", "match": r"L15B7",
 "geometry": disp(73.0, 89.5, 4, S("hon_si17", "hon_si17pt"), stated=1498), "cr": V(10.3, S("hon_si17", "hon_si17pt")),
 "rev_limit_rpm": V(6500, S("hon_si17"), note="'Redline 6500 rpm'; preset matches"),
 "cam": {"vtc": V("dual VTC, intake and exhaust phased independently (range not stated)", S("hon_si17pt"))},
 "intake": {"turbo": V("single-scroll MHI TD03, electronic (internal) wastegate, 20.3 psi maximum; front-mounted intercooler", S("hon_si17", "hon_si17pt"))},
 "exhaust": {"manifold": V("exhaust ports cast into the cylinder head; no separate manifold", S("hon_si17pt")), "layout": V("centre exhaust finisher", S("hon_si17"), "medium")},
 "rated": [rated({"hp": 205, "hp_rpm": 5700, "lbft": 192, "lbft_rpm": "2100-5000"}, S("hon_si17"), "SAE net")]})

P3.append({"id": "hon-j32-j35-07", "engine": "Honda J32 / J35 SOHC VTEC V6 (2007-08 Acura TL / TL Type-S): data for a new preset", "match": r"Acura TL|\bJ3[25]",
 "layout": {"cyl": 6, "arrangement": "V"},
 "geometry": disp(89.0, 86.0, 6, S("hon_tl07"), stated=3210), "geometry_alt": disp(89.0, 93.0, 6, S("hon_tl07"), stated=3471),
 "cr": V(11.0, S("hon_tl07")), "rev_limit_rpm": V(6800, S("hon_tl07"), note="redline, both engines"),
 "rated": [rated({"hp": 258, "hp_rpm": 6200, "lbft": 233, "lbft_rpm": 5000}, S("hon_tl07"), "TL 3.2 (geometry)"),
           rated({"hp": 286, "hp_rpm": 6200, "lbft": 256, "lbft_rpm": 5000}, S("hon_tl07"), "TL Type-S 3.5 (geometry_alt)")],
 "note": "Honda's sheet does not name the engine codes. Belt-driven SOHC, 4 valves per cylinder, PGM-FI."})

P3.append({"id": "hon-j32-03", "engine": "Honda J32 SOHC VTEC V6 (2003 Acura 3.2 TL / Type-S): data for a new preset", "match": r"3\.2 TL",
 "geometry": disp(89.0, 86.0, 6, S("hon_tl03"), stated=3210),
 "cr": V({"TL": 9.8, "Type-S": 10.5}, S("hon_tl03")),
 "rev_limit_rpm": V({"TL": 6300, "Type-S": 6900}, S("hon_tl03"), note="redlines"),
 "rated": [rated({"hp": 225, "hp_rpm": 5600, "lbft": 216, "lbft_rpm": 4700}, S("hon_tl03"), "TL, SAE net"),
           rated({"hp": 260, "hp_rpm": 6100, "lbft": 232, "lbft_rpm": "3500-5500"}, S("hon_tl03"), "Type-S, SAE net")]})

# ---------- Toyota / Lotus ----------
P3.append({"id": "toy-3s-sw20", "engine": "Toyota 3S-GTE and 3S-GE in the 1989 SW20 MR2 (Toyota release)", "match": r"MR2 Turbo SW20",
 "intake": {"turbo": V("twin-entry ceramic turbo, air-cooled intercooler (3S-GTE)", S("toy_mr2_89"))},
 "exhaust": {"manifold": V("3S-GTE: two separate routes from the manifold to the turbine housing; 3S-GE: stainless steel tube manifold", S("toy_mr2_89")),
             "cats": V("metal, manifold-type catalyst (3S-GTE)", S("toy_mr2_89")), "muffler": V("mufflers tuned for a stronger note", S("toy_mr2_89"), "medium")},
 "rated": [rated({"ps_net": 225, "kgm_net": 31}, S("toy_mr2_89"), "3S-GTE JDM, rpm not stated"), rated({"ps_net": 165}, S("toy_mr2_89"), "3S-GE JDM, 10:1, variable intake with a control valve")],
 "note": "No bore/stroke or rpm figures in the release; the SW20 preset still lacks bore and stroke."})

P3.append({"id": "toy-1jz-gte", "engine": "Toyota 1JZ-GTE 2.5 twin-turbo I6 (1990 Supra 2.5GT): data for a new preset", "match": r"1JZ",
 "layout": {"cyl": 6, "arrangement": "inline"},
 "intake": {"turbo": V("twin turbos with ceramic turbine wheels, large intercooler", S("toy_supra_90"))},
 "exhaust": {"manifold": V("twin exhaust ports per cylinder into a compact duct to the manifold", S("toy_supra_90"), "medium")},
 "valve_angle_deg": V(45, S("toy_supra_90"), note="included valve angle"),
 "note": "Bore/stroke and ratings are only in an image table on Toyota's page (not read)."})

P3.append({"id": "toy-g16e-gts", "engine": "Toyota G16E-GTS 1.6 turbo I3 (GR Yaris, GR Corolla): data for a new preset", "match": r"G16E|GR Yaris|GR Corolla",
 "layout": {"cyl": 3, "arrangement": "inline"},
 "geometry": disp(87.5, 89.7, 3, S("toy_gry_uk"), stated=1618), "cr": V(10.5, S("toy_gry_uk")),
 "cam": {"vvt": V("DOHC 12-valve, Dual VVT-i", S("toy_gry_uk"))},
 "intake": {"turbo": V("single-scroll ball-bearing turbo, integrated into the exhaust manifold", S("toy_gry_uk", "toy_grc_us")), "injection": V("direct and port (D-4ST / D-4S)", S("toy_gry_uk", "toy_grc_us"))},
 "exhaust": {"layout": V("GR Corolla: triple outlet, three-piece muffler with a valve", S("toy_grc_us")), "cats": V("wastegate bypass used for catalyst warm-up (count and size not stated)", S("toy_grc_us"), "medium")},
 "rated": [rated({"ps": 280, "hp_rpm": 6500, "nm": 390, "nm_rpm": "3250-4600"}, S("toy_gry_uk"), "GR Yaris (2024, UK)"),
           rated({"hp": 300, "hp_rpm": 6500, "lbft": 273, "lbft_rpm": "3000-5500"}, S("toy_grc_us"), "GR Corolla (US 2023)")]})

P3.append({"id": "lotus-evora-400", "engine": "Lotus Evora 400 (2GR-FE, supercharged)", "match": r"Lotus Evora 400",
 "intake": {"supercharger": V("Edelbrock supercharger", S("lotus_e400"))},
 "exhaust": {"valve": V("active exhaust valve control, oval finisher", S("lotus_e400"))},
 "rated": [rated({"hp": 400, "ps": 406, "hp_rpm": 7000, "lbft": 302, "nm": 410, "nm_rpm": 3500}, S("lotus_e400"))],
 "note": "No bore/stroke from a Toyota or Lotus document was found; the Lotus presets still lack them."})

# ---------- Mazda / Subaru ----------
P3.append({"id": "mazda-13b-rew", "engine": "Mazda 13B-REW twin-rotor, sequential twin turbo (FD RX-7)", "match": r"13B-REW",
 "geometry": {"cc_stated": V("654 x 2 = 1308", S("rx7nz_jdm"), "medium")}, "cr": V(9.0, S("rx7nz_jdm"), "medium"),
 "port_timing_deg": V({"primary_in": "45 ATDC / 50 ABDC", "secondary_in": "32 ATDC / 50 ABDC", "exhaust": "75 BBDC / 48 ATDC"}, S("rx7nz_jdm"), "medium", "page writes the exhaust close as '48 STDC'; read as ATDC. JDM 1992 data reproduced on an enthusiast site"),
 "intake": {"ports": V("two side ports per chamber (4-port), dynamic-effect induction", S("rx7nz_jdm"), "medium"),
            "turbo": V("sequential twin Hitachi HT12, turbine 51 mm (2.0 in), compressor 57 mm (2.2 in), max boost 570 mm Hg (22.4 inHg); front air-to-air intercooler", S("rx7nz_jdm"), "medium")},
 "exhaust": {"ports": V("one peripheral port per chamber in the rotor housing", S("rx7nz_jdm"), "medium")},
 "rated": [rated({"bhp": 255, "hp_rpm": 6500, "lbft": 217, "lbft_rpm": 5000}, S("rx7nz_jdm"), "SAE net as on the page", "medium")]})

P3.append({"id": "mazda-skyg20-nd2", "engine": "Mazda SKYACTIV-G 2.0 (2019+ MX-5 ND2)", "match": r"ND2 \(2\.0 Skyactiv",
 "geometry": disp(83.5, 91.2, 4, S("mazda_mx5_19"), stated=1998), "cr": V(13.0, S("mazda_mx5_19")),
 "rev_limit_rpm": V(7500, S("mazda_mx5_19"), note="redline; preset matches"),
 "cam": {"vvt": V("variable intake valve timing", S("mazda_mx5_19"), note="the sheet lists intake VVT only")},
 "rated": [rated({"hp": 181, "hp_rpm": 7000, "lbft": 151, "lbft_rpm": 4000}, S("mazda_mx5_19"))]})

P3.append({"id": "sub-ej255-08", "engine": "Subaru EJ255 2.5 turbo boxer (2008 WRX): data for a new preset", "match": r"EJ255",
 "cam": {"vvt": V("DOHC with Active Valve Control System (2.5i SOHC uses i-AVLS)", S("sub_imp08"))},
 "rated": [rated({"hp": 224, "hp_rpm": 5200, "lbft": 226, "lbft_rpm": 2800}, S("sub_imp08"), "SAE J1349 (2008 WRX, Canada)")],
 "note": "Brochure gives no bore/stroke or compression."})

# ---------- VW / Audi ----------
P3.append({"id": "audi-25tfsi-8j", "engine": "Audi 2.5 TFSI five (first version: TT RS 8J, RS 3 8P)", "match": r"TT RS 8J|TT RS plus 8J|RS 3 8P",
 "layout": {"cyl": 5, "arrangement": "inline"},
 "firing_order": V("1-2-4-5-3", S("audi_ttrs_eng"), note="matches key i5"),
 "firing_intervals_deg": V([144] * 5, S("audi_ttrs_eng")),
 "geometry": disp(82.5, 92.8, 5, S("audi_ttrs_eng"), stated=2480), "cr": V(10.0, S("audi_ttrs_eng")),
 "bore_spacing_mm": V(88, S("audi_ttrs_eng")),
 "cam": {"vct": V("hydraulic intake cam phasing up to 42 deg crank", S("audi_ttrs_eng")), "exhaust_valves": V("sodium-cooled", S("audi_ttrs_eng"))},
 "intake": {"turbo": V("compressor wheel outlet 64 mm (2.52 in), max relative boost 1.2 bar (17.4 psi)", S("audi_ttrs_eng")), "tumble": V("pneumatic tumble flaps", S("audi_ttrs_eng"))},
 "exhaust": {"valve": V("dual system; sound flap in the left tailpipe; closed, gas goes through the rear muffler to the right tailpipe", S("audi_ttrs_eng"))},
 "rated": [rated({"kw": 250, "ps": 340, "kw_rpm": "5400-6500", "nm": 450, "nm_rpm": "1600-5300"}, S("audi_ttrs_eng"), "TT RS 8J")]})

P3.append({"id": "audi-25tfsi-evo", "engine": "Audi 2.5 TFSI EA855 EVO (DAZA; 2017+ TT RS, RS 3 8V.2)", "match": r"2017\+ Audi RS 3 / TT RS|2\.5 TFSI inline-five turbo",
 "firing_order": V("1-2-4-5-3", S("audi_ssp920273", "audi_rs3_21")), "firing_intervals_deg": V([144] * 5, S("audi_rs3_21")),
 "geometry": disp(82.5, 92.8, 5, S("audi_ssp920273"), stated=2480), "cr": V(10.0, S("audi_ssp920273")),
 "bore_spacing_mm": V(88.0, S("audi_ssp920273")),
 "cam": {"vct": V({"in": 50, "ex": 42}, S("audi_ssp920273"), note="crank degrees of adjustment"),
         "avs": V("Audi valvelift on the exhaust: 200 deg crank opening (part load) or 270 deg (power)", S("audi_ssp920273"))},
 "intake": {"turbo": V("single turbo, max boost 1.35 bar (19.6 psi); RS 3 8Y (2021): 1.5 bar", S("audi_ssp920273", "audi_rs3_21"))},
 "exhaust": {"cats": V("close-coupled pre-catalyst (wideband O2 before, heated O2 after); RS 3 8Y adds two large gasoline particulate filters and fully variable flaps", S("audi_ssp920273", "audi_rs3_21"))},
 "rev_note": V("the 7,200 rpm in SSP 920273 is the oil pump's maximum speed, not a rev limit; the presets' 7,100 is not confirmed here", S("audi_ssp920273"), "medium"),
 "rated": [rated({"hp": 400, "hp_rpm": "5850-7000", "nm": 480, "nm_rpm": "1700-5850"}, S("audi_ssp920273"), "DAZA (TT RS)"),
           rated({"ps": 400, "kw_rpm": "5600-7000", "nm": 500, "nm_rpm": "2250-5600"}, S("audi_rs3_21"), "RS 3 8Y (2021+), no preset")]})

P3.append({"id": "vw-ea888-g2-us", "engine": "VW/Audi EA888 generation 1-2 2.0 TSI (CCTA/CBFA, 147 kW: Mk6 GTI US)", "match": r"Mk6 GTI \(2\.0 TSI, US\)",
 "firing_order": V("1-3-4-2", S("vw_ssp436")),
 "geometry": disp(82.5, 92.8, 4, S("vw_ssp436"), stated=1984), "cr": V(9.6, S("vw_ssp436"), note="all EA888 engines in SSP 436"),
 "cam": {"vvt": V("intake cam adjustment on all listed engines; intake manifold flaps on all", S("vw_ssp436")),
         "avs": V("2.0 with exhaust AVS (Audi 155 kW versions): small cam 6.35 mm (0.250 in) lift, 180 deg; large cam 10 mm (0.394 in), 215 deg", S("vw_ssp436"), "medium", "not fitted to the 147 kW VW engines")},
 "exhaust": {"cats": V("SULEV version: integral manifold-turbo module with a close-coupled ceramic catalyst, then an underbody catalyst; 147 kW version has a cast-iron manifold", S("vw_ssp436"), "medium")},
 "rated": [rated({"kw": 147, "kw_rpm": "5100-6000", "nm": 280, "nm_rpm": "1700-5000"}, S("vw_ssp436"), "CAWB/CBFA/CCTA/CCZA")]})

P3.append({"id": "vw-ea888-g3-std", "engine": "VW/Audi EA888 generation 3 2.0 TSI, standard output (Mk7 GTI)", "match": r"Mk7 GTI \(2\.0 TSI, 220|Mk7 GTI Performance",
 "firing_order": V("1-3-4-2", S("audi_ssp920243")),
 "geometry": disp(82.5, 92.8, 4, S("audi_ssp920243"), stated=1983), "cr": V(9.6, S("audi_ssp920243"), "medium", "stated for CNTA (220 hp); the Mk7 GTI codes are not in the SSP"),
 "cam": {"vvt": V("intake and exhaust cam adjustment (2.0); exhaust AVS, 10 mm (0.394 in) exhaust lift", S("audi_ssp920243"))},
 "exhaust": {"manifold": V("cooled exhaust manifold integrated in the cylinder head, cylinder-sequence separation; mono-scroll turbo with twin-scroll inlet", S("audi_ssp920243")),
             "cats": V("catalyst downstream of the turbo", S("audi_ssp920243"))},
 "intake": {"flaps": V("drumble flaps (2.0)", S("audi_ssp920243"))},
 "rated": [rated({"hp": 220, "kw": 162, "kw_rpm": "4500-6250", "lbft": 258, "nm": 350, "nm_rpm": "1500-4500"}, S("audi_ssp920243"), "CNTA (longitudinal)")]})

P3.append({"id": "vw-ea888-g3-hi", "engine": "VW/Audi EA888 generation 3 2.0 TFSI, high output (Golf R Mk7, S3 8V)", "match": r"Mk7 R \(|S3 8V|EA888 Gen 3",
 "firing_order": V("1-3-4-2", S("audi_ssp920243")),
 "geometry": disp(82.5, 92.8, 4, S("audi_ssp920243"), stated=1983), "cr": V(9.3, S("audi_ssp920243"), "medium", "stated for CYFB (transverse high output); European R/S3 codes not in the SSP"),
 "exhaust": {"manifold": V("cooled exhaust manifold integrated in the cylinder head", S("audi_ssp920243"))},
 "rated": [rated({"lbft": 280, "nm": 380, "nm_rpm": "1800-5500"}, S("audi_ssp920243"), "CYFB; the extracted power line (206 kW / 285 hp) is internally inconsistent, so not used", "medium")]})

P3.append({"id": "vw-vr6-fsi", "engine": "VW VR6 FSI 3.2 / 3.6 (10.6 deg): data for new presets (Passat, Touareg, CC)", "match": r"VR6 FSI|3\.6 VR6",
 "layout": {"cyl": 6, "arrangement": "VR", "bank_angle_deg": V(10.6, S("vw_ssp823603"), note="changed from 15 deg; cylinder offset 22 mm (0.87 in) from 12.5 mm")},
 "geometry": disp(89.0, 96.4, 6, S("vw_ssp823603"), stated=3597), "geometry_alt": disp(86.0, 90.9, 6, S("vw_ssp823603"), stated=3168, tag="verified"),
 "cr": V(12.0, S("vw_ssp823603")),
 "cam": {"vct": V({"in": 52, "ex": 42}, S("vw_ssp823603"), note="crank degrees; max overlap given as 42 and 47 deg in two sections")},
 "intake": {"manifold": V("variable length, two resonance pipes per cylinder; switch range given as about 1,200-4,000 and 900-4,100 rpm", S("vw_ssp823603"))},
 "exhaust": {"cats": V("3.2: one primary ceramic catalyst per bank; 3.6: two pre-catalysts and two main catalysts", S("vw_ssp823603")),
             "banks": V("SSP names bank 1 = cylinders 1, 3, 5 and bank 2 = 2, 4, 6", S("vw_ssp823603"), "low", "conflicts with the tool's vr6 manifold split 1-3 / 4-6; may be the lambda-bank naming only. Check before changing")},
 "rated": [rated({"hp": 280, "kw": 206, "hp_rpm": 6200, "nm": 360, "nm_rpm": "2500-5000"}, S("vw_ssp823603"), "3.6 (geometry)"),
           rated({"hp": 250, "kw": 184, "hp_rpm": 6250, "nm": 330, "nm_rpm": "2750-3750"}, S("vw_ssp823603"), "3.2 FSI (geometry_alt; not the 15 deg R32 engine)", "medium")]})

P3.append({"id": "audi-42-fsi", "engine": "Audi 4.2 V8 FSI (RS 4 B7 BNS; Q7 BAR): data for a new preset", "match": r"RS ?4 B7|4\.2 V8 FSI|4\.2 FSI",
 "layout": {"cyl": 8, "arrangement": "V", "bank_angle_deg": V(90, S("audi_42fsi"))},
 "firing_order": V("1-5-4-8-6-3-7-2", S("audi_42fsi")),
 "geometry": disp(84.5, 92.8, 8, S("audi_42fsi"), stated=4163), "cr": V(12.5, S("audi_42fsi"), note="12.5 -0.4"),
 "bore_spacing_mm": V(90, S("audi_42fsi"), note="bank offset 18.5 mm"),
 "cam": {"valve_lift_mm": V({"in": 11, "ex": 11}, S("audi_42fsi")), "duration_crank_deg": V({"RS4": {"in": 230, "ex": 220}, "Q7": {"in": 200, "ex": 210}}, S("audi_42fsi")),
         "vct": V("42 deg crank, per cylinder head", S("audi_42fsi"))},
 "rev_note": V("RS 4 control units are specified for 8,250 rpm (not stated as the limiter)", S("audi_42fsi"), "medium"),
 "intake": {"throttle_mm": V({"RS4": 90, "Q7": 82}, S("audi_42fsi")), "manifold": V("RS 4: sand-cast aluminium, fixed length, vacuum-operated flaps; Q7: two-stage magnesium variable manifold", S("audi_42fsi"))},
 "exhaust": {"manifold": V("RS 4: 4-into-2-into-1 fan-type manifolds; Q7: air-gap insulated", S("audi_42fsi")),
             "cats": V("RS 4: metal primary and main catalysts; Q7: ceramic primary per bank plus underbody", S("audi_42fsi")),
             "valve": V("RS 4: one flap after each rear silencer", S("audi_42fsi"))},
 "rated": [rated({"bhp": 420, "hp_rpm": 7800, "lbft": 317, "lbft_rpm": 5500}, S("audi_42fsi"), "RS 4"), rated({"bhp": 350, "hp_rpm": 6800, "lbft": 325, "lbft_rpm": 3500}, S("audi_42fsi"), "Q7")]})

P3.append({"id": "vw-1600-t1", "engine": "VW air-cooled 1600 (Type 1, 1584 cc): data for a new preset", "match": r"Type 1 1600|Beetle 1600",
 "layout": {"cyl": 4, "arrangement": "flat"},
 "geometry": disp(85.5, 69.0, 4, S("ati_vw1600"), stated=1584, tag="verified"),
 "intake": {"carbs": V("single Solex 34 PICT-3 on a dual-port manifold (1971-74); earlier single-port", S("ati_vw1600"), "medium")},
 "exhaust": {"layout": V("heater boxes on the heads; a cross tube under the intake manifold to the muffler warms the intake", S("ati_vw1600"), "medium")},
 "note": "Stroke: the article says the 69 mm stroke carried over from the 1285 cc engine. Compression, idle and timing were not in the opened source (the VW shop manual OCR from pass 2 is still unusable)."})

# ---------- Porsche ----------
P3.append({"id": "por-997-2-gt3", "engine": "Porsche 997.2 GT3 / GT3 RS 3.8 (Mezger)", "match": r"997\.2, 3\.8 Mezger|M97\.76",
 "geometry": {"cc_stated": V(3797, S("por_10gt3")), "bore_in": V(4.04, S("por_10gt3")), "stroke_in": V(3.01, S("por_10gt3")),
              "note": D("4.04 x 25.4 = 102.6 mm, 3.01 x 25.4 = 76.5 mm: consistent with the presets' 102.7 x 76.4 to the rounding of the sheet", "high")},
 "cr": V({"GT3": 12.0, "GT3 RS": 12.2}, S("por_10gt3"), "medium", "table scrambled; matched by order"),
 "rev_note": V("table reads 'maximum engine speed 8400' for the GT3; presets carry 8,500. Scrambled text, so not used as a limit", S("por_10gt3"), "low"),
 "lubrication": V("dry sump", S("por_10gt3")),
 "rated": [rated({"hp": 435, "hp_rpm": 7600, "lbft": 317, "lbft_rpm": 6250}, S("por_10gt3"), "GT3", "medium"), rated({"hp": 450, "hp_rpm": 7900, "lbft": 317, "lbft_rpm": 6750}, S("por_10gt3"), "GT3 RS", "medium")]})

P3.append({"id": "por-991-2-gt3-40", "engine": "Porsche 991.2 GT3 / GT3 RS 4.0 (MA1.76 family)", "match": r"991\.2, 4\.0|MDG 4\.0",
 "geometry": disp(102.0, 81.5, 6, S("por_19gt3rs"), stated=3996), "cr": V(13.3, S("por_19gt3rs"), "high", "GT3 RS; applied to the 991.2 GT3 at medium"),
 "rev_limit_rpm": V(9000, S("por_19gt3rs")),
 "cam": {"valvetrain": V("VarioCam on intake and exhaust, rigid rocker arms (DLC), shim clearance adjustment", S("por_19gt3rs"))},
 "intake": {"manifold": V("plastic resonance intake with two tuning flaps", S("por_19gt3rs"))},
 "exhaust": {"layout": V("two catalysts, two front mufflers, titanium rear silencer, two central titanium tailpipes", S("por_19gt3rs"))},
 "rated": [rated({"hp": 520, "hp_rpm": 8250, "lbft": 346, "lbft_rpm": 6000}, S("por_19gt3rs"), "2019 GT3 RS (US)")]})

P3.append({"id": "por-992-gt3", "engine": "Porsche 992.1 GT3 4.0", "match": r"2022\+ Porsche 911 GT3 \(992",
 "rev_limit_rpm": V(9000, S("por_992gt3"), note="electronic limit; tachometer to 10,000"),
 "intake": {"throttles": V("individual throttle body per cylinder close to the intake valves; central throttle kept as a backup, open in normal running; variable resonance intake", S("por_992gt3"))},
 "lubrication": V("dry sump, separate tank, seven scavenge stages", S("por_992gt3")),
 "exhaust": {"layout": V("stainless sport exhaust, two gasoline particulate filters, stereo lambda control for both catalysts, electric flaps", S("por_992gt3"))},
 "rated": [rated({"kw": 375, "ps": 510, "kw_rpm": 8400, "nm": 470}, S("por_992gt3"), "EU")]})

P3.append({"id": "por-997-1-cs", "engine": "Porsche 997.1 Carrera S 3.8 (M97.01): data for a new preset", "match": r"997\.1.*3\.8|Carrera S \(997\.1",
 "geometry": disp(99.0, 82.8, 6, S("excel_997s"), stated=3824), "cr": V(11.8, S("excel_997s")),
 "rev_limit_rpm": V(7300, S("excel_997s"), "medium", "magazine figure, not traced to a Porsche sheet"),
 "firing_order": V("1-6-2-4-3-5", S("por_9a1sheet"), "medium", "Porsche flat-six order, family assumption"),
 "rated": [rated({"hp": 355, "hp_rpm": 6600, "lbft": 295, "lbft_rpm": 4600}, S("excel_997s"), conf="medium")]})

# ---------- Harley-Davidson ----------
P3.append({"id": "hd-m8-107", "engine": "Harley-Davidson Milwaukee-Eight 107 (and 114 data)", "match": r"Milwaukee-Eight 107",
 "layout": {"cyl": 2, "arrangement": "V", "bank_angle_deg": V(45, S("mo_m8")), "crank": V("single crankpin, counterbalanced", S("mo_m8"), "medium", "counterbalancer stated; common pin is the H-D big twin layout")},
 "firing_intervals_deg": D([315, 405], "45 deg V, shared crankpin: 360 - 45 = 315 and 360 + 45 = 405. Matches key mv45"),
 "geometry": disp(100.0, 111.125, 2, S("mo_m8")),
 "valves_per_cyl": V(4, S("mo_m8")), "cam": {"layout": V("single cam (pushrod)", S("mo_m8"))},
 "idle_rpm": V(850, S("mo_m8"), note="'down from 1,050' (Twin Cam); the bike class default is 1,200"),
 "intake": {"throttle_mm": V(55, S("mo_m8"), note="Mikuni, 5 mm larger than before")},
 "exhaust": {"cats": V("catalyst relocated away from the rider (size not stated)", S("mo_m8"))},
 "note": "114: 4.0 x 4.5 in (101.6 x 114.3 mm). Bore 3.937 in = 100.0 mm, stroke 4.375 in = 111.125 mm."})

P3.append({"id": "hd-xl1200-evo", "engine": "Harley-Davidson Sportster 1200 Evolution (1988+): data for a new preset", "match": r"Sportster 1200|XL ?1200",
 "layout": {"cyl": 2, "arrangement": "V", "bank_angle_deg": V(45, S("cw_xl1200_87"))},
 "firing_intervals_deg": D([315, 405], "45 deg V, shared crankpin (as mv45)"),
 "geometry": disp(88.9, 96.82, 2, S("cw_xl1200_87"), stated=1200),
 "cam": {"layout": V("four cams on the right side, pushrods", S("cw_xl1200_87"))},
 "intake": {"carbs": V("40 mm Keihin constant-velocity", S("cw_xl1200_87"))},
 "note": "Source gives 3.5 x 3.812 in; mm derived. Compression, cam timing, idle and exhaust not in the article; the H-D service site denied access again."})

# ---------- Japanese motorcycles ----------
P3.append({"id": "kaw-650-twin", "engine": "Kawasaki 649 cc parallel twin (2017+ Ninja 650 / Z650)", "match": r"2018.22 Kawasaki Ninja 650|2017.22 Kawasaki Z650",
 "geometry": disp(83.0, 60.0, 2, S("kaw_n650_21", "kaw_n650_25"), stated=649), "cr": V(10.8, S("kaw_n650_21", "kaw_n650_25")),
 "intake": {"throttle_mm": V("2 x 36 (Keihin)", S("kaw_n650_21"))},
 "rated": [rated({"hp": 67.0, "hp_rpm": 8000, "lbft": 48.5, "lbft_rpm": 6700}, S("kaw_n650_25"), "ISO 4106, 2025 model")],
 "note": "Crank phase not stated in the spec sheet; the preset's 180 deg key is from Wikipedia."})

P3.append({"id": "kaw-400-twin", "engine": "Kawasaki 399 cc parallel twin (Ninja 400 / Z400)", "match": r"Ninja 400",
 "geometry": disp(70.0, 51.8, 2, S("kaw_n400_22"), stated=399), "cr": V(11.5, S("kaw_n400_22")),
 "intake": {"throttle_mm": V("2 x 32", S("kaw_n400_22"))}})

P3.append({"id": "yam-cp3-890", "engine": "Yamaha CP3 890 (2021+ MT-09, XSR900)", "match": r"890 cc CP3",
 "geometry": disp(78.0, 62.1, 3, S("yam_mt09_24"), stated=890), "cr": V(11.5, S("yam_mt09_24")),
 "intake": {"throttle": V("YCC-T ride-by-wire (bore not stated)", S("yam_mt09_24"))}})

P3.append({"id": "yam-cp2-689", "engine": "Yamaha CP2 689 (MT-07, XSR700, YZF-R7)", "match": r"MT-07|XSR700|YZF-R7",
 "geometry": disp(80.0, 68.6, 2, S("yam_mt07_22", "yam_r7_25"), stated=689), "cr": V(11.5, S("yam_mt07_22", "yam_r7_25")),
 "rated": [rated({"kw": 54.0, "ps": 73.4, "kw_rpm": 8750, "nm": 67.0, "nm_rpm": 6500}, S("yam_mt07_22"), "EU MT-07 2022")],
 "note": "Crank phase (270 deg) not stated in these sheets; the key p2_270 rests on other sources."})

P3.append({"id": "suz-gsxr600-l1", "engine": "Suzuki GSX-R600 (2011+ generation)", "match": r"2023 Suzuki GSX-R600",
 "geometry": disp(67.0, 42.5, 4, S("suz_600_23"), stated=599), "cr": V(12.9, S("suz_600_23")),
 "intake": {"throttle": V("SDTV dual throttle valves, eight injectors", S("suz_600_23"))},
 "exhaust": {"layout": V("4-into-1 stainless, titanium muffler, SET valve", S("suz_600_23"))}})

P3.append({"id": "suz-gsxr750-k8", "engine": "Suzuki GSX-R750 (2008+ generation)", "match": r"2008.10 Suzuki GSX-R750|2022 Suzuki GSX-R750",
 "geometry": disp(70.0, 48.7, 4, S("suz_750_24g"), stated=750), "cr": V(12.5, S("suz_750_24g")),
 "intake": {"throttle": V("SDTV, eight injectors", S("suz_750_24g"))},
 "exhaust": {"layout": V("4-into-1 stainless, titanium muffler, SET valve", S("suz_750_24g"))}})

P3.append({"id": "suz-gsxr1000r-l7", "engine": "Suzuki GSX-R1000R (2017+)", "match": r"2017\+ Suzuki GSX-R1000R",
 "geometry": disp(76.0, 55.1, 4, S("suz_1kr_22g"), stated=999.8), "cr": V(13.2, S("suz_1kr_22g")),
 "valve_head_mm": {"in": V(31.5, S("suz_1kr_22g")), "ex": V(24.0, S("suz_1kr_22g"))},
 "cam": {"vvt": V("SR-VVT, centrifugal intake cam phaser", S("suz_1kr_22g"))},
 "rev_limit_rpm": V(14500, S("suz_1kr_22g"), "medium", "redline as written on the global page; preset has none"),
 "exhaust": {"valve": V("SET valve in the mid-pipe; SET-A butterflies in the balance tubes between outer and inner head pipes, opening at high rpm", S("suz_1kr_22g"))}})

P3.append({"id": "suz-sv650-l7", "engine": "Suzuki SV650 (2017+ fuel injected)", "match": r"2017\+ Suzuki SV650",
 "layout": {"cyl": 2, "arrangement": "V", "bank_angle_deg": V(90, S("suz_sv650_24"))},
 "firing_intervals_deg": D([270, 450], "90 deg V, shared crankpin: 360 - 90 and 360 + 90. Matches key mv90"),
 "geometry": disp(81.0, 62.6, 2, S("suz_sv650_24"), stated=645), "cr": V(11.2, S("suz_sv650_24")),
 "intake": {"throttle_mm": V(39, S("suz_sv650_24"), note="SDTV")},
 "exhaust": {"layout": V("2-into-1 with catalyser", S("suz_sv650_24"))}})

P3.append({"id": "hon-cbr600rr-07", "engine": "Honda CBR600RR (2007+ generation)", "match": r"2007.24 Honda CBR600RR",
 "geometry": disp(67.0, 42.5, 4, S("hon_600rr_08", "hon_600rr_24"), stated=599), "cr": V(12.2, S("hon_600rr_08", "hon_600rr_24")),
 "intake": {"throttle_mm": V(40, S("hon_600rr_08", "hon_600rr_24"), note="DSFI, 12-hole injectors")}})

P3.append({"id": "hon-cbr1000rr-08", "engine": "Honda CBR1000RR (2008-11)", "match": r"2008.11 Honda CBR1000RR",
 "geometry": disp(76.0, 55.1, 4, S("hon_1krr_09", "hon_1krr_08f"), stated=999), "cr": V(12.3, S("hon_1krr_09", "hon_1krr_08f")),
 "valve_head_mm": {"in": V(30.5, S("hon_1krr_08f")), "ex": V(24.0, S("hon_1krr_08f"))},
 "intake": {"throttle_mm": V(46, S("hon_1krr_08f")), "airbox": V("twin ram-air, 9.7 L airbox, butterflies in the ducts", S("hon_1krr_08f"))},
 "exhaust": {"layout": V("low-mount system with catalyst and control valve", S("hon_1krr_08f"))}})

P3.append({"id": "hon-crf1100l", "engine": "Honda CRF1100L Africa Twin (2020+): data for a new preset", "match": r"Africa Twin|CRF1100",
 "layout": {"cyl": 2, "arrangement": "parallel", "crank": V("270 deg phased crankshaft, biaxial primary balancer", S("hon_tr_at"))},
 "firing_intervals_deg": D([270, 450], "270 deg crank parallel twin: 270 and 720 - 270 = 450. Matches key p2_270"),
 "geometry": disp(92.0, 81.5, 2, S("hon_tr_at"), stated=1083),
 "ignition": V("two plugs per cylinder, phased firing", S("hon_tr_at")),
 "exhaust": {"cats": V("catalyst moved forward, close to the exhaust port; muffler 85 mm (3.35 in) closer to the centre of gravity; exhaust control valve", S("hon_tr_at"))},
 "lubrication": V("dry sump with built-in oil tank", S("hon_tr_at")),
 "rated": [rated({"kw": 75, "kw_rpm": 7500, "nm": 105, "nm_rpm": 6250}, S("hon_tr_at"))],
 "note": "Previous 998 cc CRF1000L: 92.0 x 75.1 mm, 70 kW at 7,500, 98 Nm at 6,000."})

# ---------- European motorcycles ----------
P3.append({"id": "ktm-790-duke", "engine": "KTM 790 Duke LC8c parallel twin (2018-20)", "match": r"KTM 790 Duke",
 "layout": {"cyl": 2, "arrangement": "parallel", "crank": V("crankpins offset 75 deg; two balancer shafts (one in the head)", S("cn_790"))},
 "firing_intervals_deg": V([435, 285], S("cn_790"), note="Cycle News gives 435 deg; 720 - 435 = 285 derived. Same rhythm as key p2_435 [285, 435]"),
 "geometry": disp(88.0, 65.7, 2, S("cn_790", "ktm_790adv"), stated=799), "cr": V(12.7, S("cn_790", "ktm_790adv")),
 "rev_limit_rpm": V(9500, S("cn_790"), "medium", "redline per the magazine"),
 "intake": {"throttle_mm": V(42, S("cn_790"), note="DKK Dell'Orto, ride-by-wire; 790 Adventure uses 46 mm (ktm_790adv)")},
 "exhaust": {"layout": V("stainless primary and secondary silencer", S("cn_790", "ktm_790adv"))},
 "rated": [rated({"hp": 105, "hp_rpm": 9000, "nm": 87, "nm_rpm": 8000}, S("cn_790"), "magazine spec table"),
           rated({"kw": 70, "kw_rpm": 8000, "nm": 89, "nm_rpm": 6600}, S("ktm_790adv"), "790 Adventure (no preset)")]})

P3.append({"id": "ktm-690-duke-16", "engine": "KTM 690 Duke LC4 single (2016-19)", "match": r"2016.19 KTM 690 Duke",
 "geometry": disp(105.0, 80.0, 1, S("mo_690_16"), stated=690), "cr": V(12.6, S("mo_690_16"), "medium"),
 "cam": {"balancer": V("intake camshaft also works as an extra balancer", S("vd_690_16"))},
 "rev_note": V("revs 1,000 rpm higher than the previous 690 (no figure given)", S("vd_690_16"), "medium"),
 "rated": [rated({"hp": 73, "lbft": 55}, S("vd_690_16"), "KTM claim; Duke R 75 hp with Akrapovic"), rated({"bhp": 73, "nm": 74}, S("mo_690_16"), "spec database", "medium")]})

P3.append({"id": "bmw-r1250-boxer", "engine": "BMW R 1250 ShiftCam boxer (R 1250 GS / R / RT)", "match": r"R1250GS",
 "geometry": disp(102.5, 76.0, 2, S("bmw_r1250r"), stated=1254), "cr": V(12.5, S("bmw_r1250r")),
 "cam": {"vvt": V("BMW ShiftCam variable intake cam (two-stage lift and timing); two overhead cams per head, one counterbalance shaft", S("bmw_r1250r"))},
 "exhaust": {"cats": V("closed-loop three-way catalyst", S("bmw_r1250r"))},
 "rated": [rated({"hp": 136, "hp_rpm": 7750, "lbft": 105, "lbft_rpm": 6250}, S("bmw_r1250r"), "R 1250 R (same engine)")]})

P3.append({"id": "bmw-s1000rr-k67", "engine": "BMW S 1000 RR (2019+ ShiftCam)", "match": r"2019\+ BMW S1000RR|2023\+ BMW S1000RR",
 "geometry": disp(80.0, 49.7, 4, S("bmw_s1krr_uk"), stated=999), "cr": V(13.3, S("bmw_s1krr_uk"), "medium", "current-model page; the 2023+ preset carries 13.5 (check)"),
 "cam": {"vvt": V("BMW ShiftCam variable intake cam", S("bmw_s1krr_uk"))},
 "rated": [rated({"kw": 154, "hp": 210, "kw_rpm": 13750, "nm": 113, "nm_rpm": 11000}, S("bmw_s1krr_uk"), "current model (EU5+)")]})

P3.append({"id": "tri-1200-hc", "engine": "Triumph Bonneville 1200 high-torque 270 deg twin (T120, Bobber)", "match": r"Bonneville T120|Bonneville Bobber",
 "layout": {"cyl": 2, "arrangement": "parallel", "crank": V("270 deg crank angle", S("tri_t120", "tri_bobber"))},
 "firing_intervals_deg": D([270, 450], "270 deg crank: 270 and 450. Matches key p2_270"),
 "geometry": disp(97.6, 80.0, 2, S("tri_t120", "tri_bobber"), stated=1200), "cr": V(10.0, S("tri_t120", "tri_bobber")),
 "exhaust": {"layout": V("2-into-2, twin silencers (Bobber: twin-skin brushed stainless)", S("tri_t120", "tri_bobber"))},
 "rated": [rated({"hp": 79, "hp_rpm": 6550, "lbft": 77.4, "lbft_rpm": 3500}, S("tri_t120"), "T120, EC"), rated({"hp": 76.9, "hp_rpm": 6100, "lbft": 78.2, "lbft_rpm": 4000}, S("tri_bobber"), "Bobber, EC")]})

P3.append({"id": "re-650-twin", "engine": "Royal Enfield 650 twin (Interceptor 650, Continental GT 650)", "match": r"Interceptor 650",
 "geometry": disp(78.0, 67.8, 2, S("re_int650"), stated=647.95), "cr": V(9.5, S("re_int650")),
 "valves_per_cyl": V(4, S("re_int650"), note="SOHC, air/oil cooled"),
 "idle_rpm": V("1200 +/- 100", S("re_int650")),
 "rated": [rated({"kw": 34.9, "kw_rpm": 7250, "nm": 52.3, "nm_rpm": 5150}, S("re_int650"))],
 "note": "Crank phase not stated in the sheet (the key p2_270 rests on Wikipedia)."})

E.extend(P3)

# =====================================================================
# Follow-up pass 4 (2026-11-23): pass-3 gaps, stock exhaust/intake geometry, more widely modified vehicles
# =====================================================================
SRC.update({
 "sub_sti07jp":  ("Fuji Heavy Industries", "FHI introduces all-new Subaru Impreza WRX STI (release, 24 Oct 2007)", 2007, "https://www.subaru.co.jp/en/news/archives/press/2007/07_10_24e.html", "maker data"),
 "oakos_wrx02":  ("OAKOS Automotive", "2002-2003 Subaru WRX specifications", None, "https://www.oakos.com/wrx/specs.htm", "reputable vendor (reproduces Subaru data, unattributed)"),
 "gm_lt1_14":    ("GM (preliminary specifications reproduced by Corvette Action Center)", "2014 Corvette powertrain: preliminary specifications", 2013, "https://www.corvetteactioncenter.com/specs/c7-corvette/2014-c7-corvette/2014-c7-corvette-powertrain.html", "maker data (reproduced)"),
 "gm_silv14":    ("Chevrolet (hosted by ForConstructionPros)", "2014 Chevrolet Silverado 1500 specifications", 2013, "https://img.forconstructionpros.com/files/base/acbm/fcp/document/2013/05/2014-chevrolet-silverado-1500-_10941862.pdf", "maker data (hosted copy)"),
 "gm_zl1_pr":    ("Chevrolet (PR Newswire)", "ZL1: Chevrolet Camaro enters the realm of advanced performance technology", 2011, "https://prnewswire.com/news-releases/zl1-chevrolet-camaro-enters-the-realm-of-advanced-performance-technology-115638209.html", "maker data (preliminary)"),
 "gm_l8t":       ("GM Powered Solutions", "6.6L V-8 L8T", None, "https://poweredsolutions.gm.com/products/l8t-engine/", "maker data"),
 "mishi_camss":  ("Mishimoto engineering blog", "It's still OEM to me: Camaro SS exhaust R&D, part 1: stock system review", 2016, "https://www.mishimoto.com/engineering/2016/03/its-still-oem-to-me-camaro-ss-exhaust-rd-part-1-stock-system-review", "reputable vendor (teardown of the stock part)"),
 "mishi_s550gt": ("Mishimoto engineering blog", "Let your ponies be heard: Mustang GT exhaust components R&D, part 1: stock evaluation", 2016, "https://www.mishimoto.com/engineering/2016/01/mustang-gt-exhaust-components-rd-part-1-stock-evaluation", "reputable vendor (teardown of the stock part)"),
 "mishi_s550eb_cb": ("Mishimoto engineering blog", "Enhance your EcoBoost exhaust! Cat-back development, part 1: stock exhaust", 2015, "https://www.mishimoto.com/engineering/2015/06/enhance-your-ecoboost-exhaust-cat-back-development-part-1-stock-exhaust-and-initial-fabrication", "reputable vendor (teardown of the stock part)"),
 "mishi_s550eb_dp": ("Mishimoto engineering blog", "Unleashing the EcoBoost: downpipe development, part 1: stock component", 2015, "https://www.mishimoto.com/engineering/2015/03/unleashing-the-ecoboost-downpipe-development-part-1-stock-component", "reputable vendor (teardown of the stock part)"),
 "mishi_wrx15":  ("Mishimoto engineering blog", "The Mishimoto 2015 WRX cat-back exhaust, part 1: initial fabrication", 2014, "https://www.mishimoto.com/engineering/2014/12/make-your-presence-known-the-mishimoto-2015-wrx-cat-back-exhaust-part-1-initial-fabrication", "reputable vendor (teardown of the stock part)"),
 "ford_f150_24": ("Ford Motor Co.", "2024 Ford F-150 technical specifications", 2023, "https://fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2024/specs/2024-Ford-F-150-Technical-Specs.pdf", "maker data"),
 "ford_raptor21": ("Ford Motor Co.", "2021 Ford F-150 Raptor technical specifications", 2021, "https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2021/specs/2021-Ford-F-150-Raptor-Technical-Specifications.pdf", "maker data"),
 "ford_om_f150_11": ("Ford Motor Co. (hosted by ManualsDir)", "2011 F-150 owner's guide, engine data (p. 419)", 2010, "https://www.manualsdir.com/manuals/602143/ford-2011-f-150-v3.html?page=419", "maker manual (hosted copy)"),
 "ford_om_f150_13a": ("Ford Motor Co. (hosted by ManualsDir)", "2013 F-150 owner's guide v1, engine data (p. 384)", 2012, "https://www.manualsdir.com/manuals/602058/ford-2013-f-150-v1.html?page=384", "maker manual (hosted copy)"),
 "ford_om_f150_13c": ("Ford Motor Co. (hosted by ManualsDir)", "2013 F-150 owner's guide v3, engine specifications (p. 398)", 2012, "https://www.manualsdir.com/manuals/602060/ford-2013-f-150-v3.html?page=398", "maker manual (hosted copy)"),
 "ford_om_f550_12": ("Ford Motor Co. (hosted by ManualsDir)", "2012 F-550 owner's guide v3, engine data (p. 414)", 2011, "https://www.manualsdir.com/manuals/602100/ford-2012-f-550-v3.html?page=414", "maker manual (hosted copy)"),
 "ford_frs_eu":  ("Ford of Europe", "Ford Focus RS technical specifications (EU)", 2015, "https://wwwqa.media.ford.com/content/dam/fordmedia/Europe/documents/productReleases/Focus%20RS/FocusRS_TechnicalSpecifications_EU.doc", "maker data"),
 "ford_fiestast_au": ("Ford Australia (hosted by australiancar.reviews)", "Fiesta ST WZ technical specifications (2013-09)", 2013, "https://australiancar.reviews/_pdfs/Ford_FiestaST_Mk6-WZ_TechnicalSpecifications_201309.pdf", "maker data (hosted copy)"),
 "hon_si06spec": ("American Honda", "2006 Honda Civic Coupe and Civic Si specifications", 2005, "https://hondanews.com/en-US/releases/release-e9dd7ff209cc71cc83947a004c34c1b2-2006-honda-civic-coupe-and-civic-si-specifications", "maker data"),
 "hon_si06pt":   ("American Honda", "2006 Honda Civic powertrains", 2005, "https://hondanews.com/en-US/honda-automobiles/releases/release-56b0418fdb34027710fdde004c34c1ad-2006-honda-civic-powertrains", "maker data"),
 "hon_ctr17pt":  ("American Honda", "Honda Civic Type R powertrain (2017 press kit)", 2017, "https://hondanews.com/releases/honda-civic-type-r-powertrain", "maker data"),
 "hon_ctr23":    ("American Honda", "2023 Civic Type R press kit", 2022, "https://hondanews.com/en-US/releases/release-907c81858bdfe231c1cc3d0f70179fdc-2023-honda-civic-type-r-press-kit", "maker data"),
 "hon_itr01pt":  ("American Honda", "2001 Acura Integra Type R powertrain", 2001, "https://hondanews.com/en-US/releases/release-7676f9f45bf46cc47fdf2a004c34c87e-2001-acura-integra-type-r-powertrain", "maker data"),
 "nis_370z09":   ("Nissan North America", "2009 Nissan 370Z coupe press kit", 2008, "https://usa.nissannews.com:443/en-US/releases/us-2009-nissan-370z-coupe-press-kit", "maker data"),
 "nis_r35om09":  ("Nissan (hosted by ManualsDir)", "2009 GT-R owner's manual, specifications: engine (p. 289)", 2008, "https://www.manualsdir.com/manuals/192484/nissan-r35-d-2009-gt-r.html?page=289", "maker manual (hosted copy, text partly garbled)"),
 "corrado_ssp402": ("Volkswagen of America (SSP 402, reproduced by THE Corrado Forum)", "VR6 engine technical info (from Self-Study Program 402)", None, "https://the-corrado.net/wiki/vr6_engine_technical_info.html", "maker manual (reproduced)"),
 "acr_r32":      ("australiancar.reviews", "Volkswagen Mk4 Golf R32 (2003) review and specifications", None, "https://www.australiancar.reviews/?p=54496", "secondary (review site quoting maker data)"),
 "wards_gti06":  ("WardsAuto", "Teutonic pocket rocket (2006 VW GTI, spec box)", 2006, "https://wardsauto.com/volkswagen/teutonic-pocket-rocket", "magazine"),
 "bmw_st505":    ("BMW Group", "Technical training ST505: E60 M5 complete vehicle", None, "https://bmwtechinfo.bmwgroup.com/tech_training_manual/ST505%20E60%20M5%20Complete%20Vehicle.pdf", "maker manual"),
 "stutt_9972gt3": ("Stuttcars", "Porsche 911 GT3 (997.2) 2010-2012 (includes press-release text)", None, "https://stuttcars.com/porsche-911-gt3-997-2010-2012/", "secondary (reproduces Porsche press wording, not attributed)"),
 "tfl_tacoma16": ("Toyota (hosted by TFLtruck)", "2016 Toyota Tacoma technical specifications", 2015, "https://www.tfltruck.com/wp-content/uploads/2015/08/2016-toyota-Tacoma-Technical-specs.pdf", "maker data (hosted copy)"),
 "toyclub_gr":   ("Toyota-Club.net", "Toyota GR series engines (FAQ, reproduces Toyota training data)", 2013, "https://toyota-club.net/files/faq/13-11-10_faq_gr-engine_eng.htm", "secondary (enthusiast reproduction of Toyota data)"),
 "goo_mr2gt":    ("Goo-net Exchange", "Toyota MR2 GT (E-SW20) catalogue data", None, "https://www.goo-net-exchange.com/catalog/TOYOTA__MR2/1002251/", "secondary (Japanese catalogue database)"),
 "stla_jl26":    ("Stellantis (FCA US)", "2026 Jeep Wrangler specifications", 2025, "https://s3.amazonaws.com/chryslermedia.iconicweb.com/mediasite/specs/2026_JP_Wrangler_SPl4u58u77eeicb0t51n2lc8s5fg.pdf", "maker data"),
 "mazda_nd15_tech": ("Mazda Motor Corporation", "New Roadster (ND) technical document: SKYACTIV-G 1.5 for the roadster", 2015, "https://www.mazda.com/contentassets/c8bdee142bcb4b3b8da1a0f9b4a46785/files/2015_no021.pdf", "maker data (engineering document)"),
 "mazda_nd2_19": ("Mazda North American Operations", "2019 Mazda MX-5 Miata packs more punch (release)", 2018, "https://news.mazdausa.com/2018-06-20-2019-mazda-mx-5-miata-packs-more-punch-features", "maker data"),
 "mazda_cx30_om24": ("Mazda Canada", "2024 CX-30 digital owner's manual: vehicle specification (engine)", 2023, "https://mazda.ca/en/digital-owners-manual/2024/cx-30/contents/70070100.html", "maker manual"),
 "mazda_cx5_om19": ("Mazda North American Operations", "2019 CX-5 digital owner's manual: engine specifications", 2018, "https://www.mazdausa.com/static/manuals/2019/cx5/contents/10020101.html", "maker manual"),
 "kaw_z900_21":  ("Kawasaki Motors Corp. U.S.A.", "2021 Z900 ABS spec sheet", 2020, "https://kawasaki.com/en-us/products/ProductSpecSheetPDF/2021-Z900-ABS", "maker data"),
 "kaw_zx10r_om15": ("Kawasaki (hosted by ManualOwl)", "2015 Ninja ZX-10R ABS owner's manual, idle speed (p. 154)", 2014, "https://manualowl.com/am/Kawasaki/2015-NINJA%20ZX10R%20ABS/Manual/10144?page=154", "maker manual (hosted copy)"),
 "suz_busa_25":  ("Suzuki Motor USA", "2025 Hayabusa", 2024, "https://suzukicycles.com/sportbike/2025/hayabusa", "maker data"),
 "yam_mt09_20":  ("Yamaha Motor Europe", "2020 MT-09 factsheet", 2019, "https://cdn2.yamaha-motor.eu/prod/product-assets/2020/MT09/Factsheets/2020-MT09_en-GB.pdf", "maker data"),
 "yam_tracer_om15": ("Yamaha Motor Co.", "MT09TRA (Tracer 900) owner's manual, 1st edition May 2015", 2015, "https://cdn2.yamaha-motor.eu/prod/owner-manuals/Motorcycles/P2PP28199E2E.PDF", "maker manual"),
 "kia_stinger20": ("Kia America", "2020 Kia Stinger specifications", 2019, "https://kiamedia.com/us/es/models/stinger/2020/specifications", "maker data"),
 "wards_vn19":   ("WardsAuto", "2019 Hyundai Veloster N: track star, highway runner", 2018, "https://wardsauto.com/test-drives/2019-hyundai-veloster-n-track-star-highway-runner", "magazine"),
 "cw_tc88":      ("Cycle World", "Cycle World exclusive: Twin Cam 88 (August 1998)", 1998, "https://issues.cycleworld.com/article/1998/8/1/twin-cam-88", "magazine"),
})

P4 = []

# ---------- pass-3 gaps settled or narrowed ----------
P4.append({"id": "bmw-s85-p4", "engine": "BMW S85B50 V10 (E60 M5, E63 M6): compression settled", "match": r"S85",
 "cr": V(12.0, S("bmw_st505"), note="ST505 engine statistics table: 12:1. Settles the 12 vs 11 question from pass 2; the presets' 12 is right"),
 "rev_limit_rpm": V(8250, S("bmw_st505"), note="governed"),
 "intake": {"throttle_mm": V("10 individual throttles, two actuators (one per bank); bore not stated", S("bmw_st505")),
            "plenum_L": V("one plenum per bank (volume not stated)", S("bmw_st505"))},
 "exhaust": {"manifold": V("stainless hydroformed equal-length 5-into-1 per bank, 0.8 mm (0.031 in) wall", S("bmw_st505")),
             "cats": V("one near-engine catalyst per bank (size not stated)", S("bmw_st505"))}})

P4.append({"id": "por-997-2-gt3-p4", "engine": "Porsche 997.2 GT3 3.8: redline recheck", "match": r"997\.2, 3\.8 Mezger|M97\.76",
 "rev_limit_rpm": V(8500, S("stutt_9972gt3"), "medium", "8,500 (previous model 8,400) in press-release wording on a secondary site; the scrambled PCNA table of pass 3 is not used"),
 "cr": V(12.0, S("stutt_9972gt3"), "medium"),
 "intake": {"active_runners": V("variable intake with two resonance flaps; ram-air scoops under the wing", S("stutt_9972gt3"), "medium")},
 "exhaust": {"layout": V("two fan-type manifolds, two catalysts, two pre-silencers with map-controlled flaps (closed at start, open with load), main silencer", S("stutt_9972gt3"), "medium")},
 "rated": [rated({"kw": 320, "kw_rpm": 7600, "nm": 430, "nm_rpm": 6250}, S("stutt_9972gt3"), conf="medium")]})

P4.append({"id": "nis-vr38dett-p4", "engine": "Nissan VR38DETT: firing order from Nissan", "match": r"VR38DETT",
 "firing_order": V("1-2-3-4-5-6", S("nis_r35om09"), note="Nissan numbering; matches the page's v6a order"),
 "idle_note": V("idle: 'No adjustment is necessary' (no rpm given)", S("nis_r35om09"))})

P4.append({"id": "ford-62-boss-p4", "engine": "Ford 6.2 2V SOHC (Boss) V8: Ford owner's guides disagree on firing order", "match": r"6\.2 Boss",
 "firing_order_conflict": V({"1-3-7-2-6-5-4-8": ["ford_om_f150_11", "ford_om_f150_13a", "ford_om_f150_13c"], "1-5-4-8-6-3-7-2": ["ford_om_f550_12"]}, S("ford_om_f150_11", "ford_om_f150_13a", "ford_om_f150_13c", "ford_om_f550_12"), "low",
     "Three F-150 owner's guides (2011; 2013 two versions) list 1-3-7-2-6-5-4-8 for the 6.2 while listing 1-5-4-8-6-3-7-2 for the 5.0 on the same page; the 2012 F-550 guide lists 1-5-4-8-6-3-7-2. The page uses 1-5-4-8-6-3-7-2 (key coy, from pass 2 secondary sources). Not settled: needs the workshop manual or the coil connector order on an engine"),
 "cr": V(9.8, S("ford_om_f150_11", "ford_om_f150_13a", "ford_om_f550_12"), note="all four guides agree")})

P4.append({"id": "vw-vr6-12v", "engine": "VW VR6 2.8 12v (AAA; Corrado SLC, Mk3 GTI/Jetta VR6): data for proposed presets", "match": r"VR6 2\.8|Corrado",
 "layout": {"cyl": 6, "arrangement": "VR, single head", "bank_angle_deg": V(15, S("corrado_ssp402"))},
 "firing_order": V("1-5-3-6-2-4", S("corrado_ssp402")),
 "firing_intervals_deg": V([120]*6, S("corrado_ssp402"), note="'120 deg firing interval'"),
 "geometry": disp(81.0, 90.0, 6, S("corrado_ssp402"), stated=2792), "cr": V(10.0, S("corrado_ssp402")),
 "valve_head_mm": V({"in": 39.0, "ex": 34.3}, S("corrado_ssp402")),
 "intake": {"runner_mm": V("420 mm (16.5 in) length, all six equal", S("corrado_ssp402"))},
 "exhaust": {"manifold": V("two 3-branch cast-iron manifolds into a sheathed Y-pipe, then one three-way catalyst (single stream)", S("corrado_ssp402")),
             "banks": F("which cylinders feed which manifold: not stated in SSP 402 as reproduced; the tool's 1-3 / 4-6 grouping stays unverified", [], "unverified", "low")}})

P4.append({"id": "vw-vr6-24v-bml", "engine": "VW VR6 3.2 24v (Mk4 Golf R32, BML / BFH family)", "match": r"Mk4 R32|VR6 3\.2 24V",
 "geometry": disp(84.0, 95.9, 6, S("acr_r32"), stated=3189), "cr": V(11.3, S("acr_r32"), "medium"),
 "layout": {"cyl": 6, "arrangement": "VR", "bank_angle_deg": V(15, S("acr_r32"), "medium")},
 "cam": {"vct": V({"in": 52, "ex": 22}, S("acr_r32"), "medium", "continuous cam adjustment ranges (degrees as quoted)")},
 "rated": [rated({"kw": 177, "kw_rpm": 6250, "nm": 320, "nm_rpm": "2800-3200"}, S("acr_r32"), "Australian-market R32", "medium")]})

P4.append({"id": "sub-ej207-gr", "engine": "Subaru EJ207 2.0 turbo (2007 JDM WRX STI GR/GV): data", "match": r"$^",
 "geometry": disp(92.0, 75.0, 4, S("sub_sti07jp"), stated=1994),
 "cam": {"vvt": V("Dual AVCS (intake and exhaust)", S("sub_sti07jp"))},
 "intake": {"flaps": V("tumble generator valves in the intake manifold", S("sub_sti07jp"))},
 "exhaust": {"layout": V("horizontally mounted muffler, twin dual tailpipes; secondary air injection into the exhaust ports", S("sub_sti07jp")),
             "manifold": F("equal vs unequal length: not stated by FHI", [], "unverified", "low")},
 "rated": [rated({"kw": 227, "ps": 308, "kw_rpm": 6400, "nm": 422, "nm_rpm": 4400}, S("sub_sti07jp"))]})

P4.append({"id": "sub-ej205-us02", "engine": "Subaru EJ205 2.0 turbo (2002-03 US WRX)", "match": r"EJ205",
 "geometry": disp(92.0, 75.0, 4, S("oakos_wrx02"), stated=1994, tag="verified"), "cr": V(8.0, S("oakos_wrx02"), "medium"),
 "rev_limit_rpm": V(7000, S("oakos_wrx02"), "medium", "redline as listed"),
 "intake": {"turbo": V("Mitsubishi turbocharger, 13.5 psi maximum boost", S("oakos_wrx02"), "medium")},
 "rated": [rated({"hp": 227, "hp_rpm": 6000, "lbft": 217, "lbft_rpm": 4000}, S("oakos_wrx02"), conf="medium")]})

P4.append({"id": "maz-skyg25", "engine": "Mazda SKYACTIV-G 2.5 (Mazda3, CX-5, CX-30; 2.5T)", "match": r"SKYACTIV-G 2\.5|Skyactiv-G 2\.5",
 "geometry": disp(89.0, 100.0, 4, S("mazda_cx30_om24", "mazda_cx5_om19"), stated=2488.5),
 "cr": F(13.0, S("mazda_cx5_om19"), "unverified", "low", "the 2.5 column is blank; 13.0 sits in the 2.0 column and may span both. 2.5T: 10.5 (mazda_cx30_om24)")})

P4.append({"id": "maz-skyg15-nd", "engine": "Mazda SKYACTIV-G 1.5 in the ND roadster (JDM/EU MX-5 1.5): data with intake and exhaust geometry", "match": r"MX-5.*1\.5|ND.*1\.5",
 "geometry": disp(74.5, 85.8, 4, S("mazda_nd15_tech"), stated=1496), "cr": V(13.0, S("mazda_nd15_tech")),
 "rev_limit_rpm": V(7500, S("mazda_nd15_tech"), note="maximum engine speed"),
 "cam": {"opening_period_deg": V({"in": 254, "ex": 249}, S("mazda_nd15_tech"), note="valve event angles (Axela 1.5: 254 / 244)")},
 "intake": {"runner_mm": V("365 mm (14.4 in) intake manifold runner length (Axela 1.5: 395 mm)", S("mazda_nd15_tech")),
            "throttle_mm": V(55, S("mazda_nd15_tech"), note="2.17 in (Axela 1.5: 50 mm)")},
 "exhaust": {"manifold": V("4-2-1; runner length to the collector 450 mm (17.7 in) (Axela 1.5: 600 mm), shortened to tune resonance to 4,500 and 6,000 rpm", S("mazda_nd15_tech")),
             "muffler": V("pre-silencer and main silencer; 100 Hz Helmholtz resonator in the main silencer against cabin boom; back pressure 25 % lower than Axela", S("mazda_nd15_tech"))},
 "rated": [rated({"kw": 96, "kw_rpm": 7000, "nm": 150, "nm_rpm": 4800}, S("mazda_nd15_tech"), "JIS net")]})

P4.append({"id": "maz-skyg20-nd2-p4", "engine": "Mazda SKYACTIV-G 2.0, 2019+ MX-5 (ND2): exhaust note", "match": r"Miata ND2",
 "exhaust": {"manifold": V("exhaust manifold inner diameter increased for 2019 (value not given); pumping loss -30 %", S("mazda_nd2_19"))},
 "rev_note": V("redline raised from 6,800 to 7,500 rpm", S("mazda_nd2_19")),
 "rated": [rated({"hp": 181, "hp_rpm": 7000, "lbft": 151, "lbft_rpm": 4000}, S("mazda_nd2_19"))]})

P4.append({"id": "toy-2gr", "engine": "Toyota 2GR 3.5 V6 (2GR-FE in the Lotus Evora/Exige; 2GR-FKS in the 2016-23 Tacoma)", "match": r"2GR-FE",
 "geometry": disp(94.0, 83.0, 6, S("toyclub_gr"), stated=3456, tag="verified"),
 "cr": V(10.8, S("toyclub_gr"), "medium", "2GR-FE; 2GR-FKS and 2GR-FSE 11.8"),
 "exhaust": {"manifold": V("2GR-FKS: exhaust manifolds integrated into the cylinder heads", S("toyclub_gr"), "medium")},
 "rated": [rated({"hp": 278, "hp_rpm": 6000, "lbft": 265, "lbft_rpm": 4600}, S("tfl_tacoma16"), "2016 Tacoma 2GR-FKS: D-4S, VVT-iW, Otto/Atkinson; 'improved muffler volume'")],
 "note": "Bore and stroke rest on an enthusiast reproduction of Toyota data (medium); no Toyota or Lotus page with the numbers was opened."})

P4.append({"id": "toy-3s-gte-p4", "engine": "Toyota 3S-GTE in the SW20 MR2 Turbo", "match": r"MR2 Turbo SW20",
 "geometry": disp(86.0, 86.0, 4, S("goo_mr2gt"), stated=1998), "cr": V(8.8, S("goo_mr2gt"), "medium"),
 "rated": [rated({"ps": 225, "ps_rpm": 6000, "kgm": 31.0, "kgm_rpm": 3200}, S("goo_mr2gt"), "JDM MR2 GT (E-SW20), net/gross not stated", "medium")]})

P4.append({"id": "kaw-zx10r-2011-p4", "engine": "Kawasaki ZX-10R (2011-15): idle from the owner's manual", "match": r"2011.15 Kawasaki Ninja ZX-10R",
 "idle_rpm": V("1050-1150", S("kaw_zx10r_om15"))})

# ---------- GM ----------
P4.append({"id": "gm-lt1-gen5", "engine": "GM LT1 6.2 Gen V (C7 Corvette 2014-19, Camaro SS 2016+)", "match": r"C7 Stingray|2016\+ Chevrolet Camaro SS \(LT1\)|LT1 6\.2 V8",
 "geometry": disp(103.25, 92.0, 8, S("gm_lt1_14"), stated=6162), "cr": V(11.5, S("gm_lt1_14")),
 "rev_limit_rpm": V(6600, S("gm_lt1_14"), note="max engine speed, fuel cut-off"),
 "valve_head_in": V({"in": 2.13, "ex": 1.59}, S("gm_lt1_14"), note="54 / 40.4 mm; exhaust sodium-filled"),
 "chamber_cc": V(59.02, S("gm_lt1_14")), "rod_mm": V(155.6, S("gm_lt1_14"), note="6.125 in"),
 "cam": {"dur050": V([200, 207], S("gm_lt1_14")), "lift_in": V([0.551, 0.524], S("gm_lt1_14")), "lsa_deg": V(116.5, S("gm_lt1_14"))},
 "intake": {"throttle_mm": V(87, S("gm_lt1_14"), note="3.43 in"), "manifold": V("composite 'runners in a box'", S("gm_lt1_14"))},
 "exhaust": {"pipe_in": V(2.75, S("mishi_camss"), note="2016 Camaro SS, measured: two parallel 2.75 in (69.9 mm) runs, one per bank"),
             "cats": V("four: two per side; the first per side between two O2 sensors, the second unmonitored", S("mishi_camss")),
             "crossover": V("single X-pipe, the only joint between banks", S("mishi_camss")),
             "valve": V("NPP dual-mode: stepper-driven butterfly in the muffler, closed at low rpm; automatic cars add two upstream valves for AFM", S("mishi_camss"))},
 "rated": [rated({"hp": 450, "lbft": 450}, S("gm_lt1_14"), "preliminary estimate, C7 without NPP")],
 "note": "Exhaust facts are a vendor's teardown of the stock 2016 Camaro SS system (maker's claim); the C7 system differs."})

P4.append({"id": "gm-l83", "engine": "GM EcoTec3 5.3 L83 (2014-19 Silverado / Sierra 1500)", "match": r"L83",
 "geometry": disp(96.0, 92.0, 8, S("gm_silv14"), stated=5328), "cr": V(11.0, S("gm_silv14")),
 "rev_limit_rpm": V(5800, S("gm_silv14"), note="max engine speed"),
 "exhaust": {"cats": V("close-coupled catalytic converter (count not given)", S("gm_silv14"))},
 "rated": [rated({"hp": 355, "hp_rpm": 5600, "lbft": 383, "lbft_rpm": 4100}, S("gm_silv14"), "gasoline; E85 380 / 416")]})

P4.append({"id": "gm-l86", "engine": "GM EcoTec3 6.2 L86 (2014+ Silverado / Sierra 1500)", "match": r"L86",
 "geometry": disp(103.25, 92.0, 8, S("gm_silv14"), stated=6162), "cr": V(11.5, S("gm_silv14")),
 "rev_limit_rpm": V(6000, S("gm_silv14"), note="max engine speed (2014 sheet; ratings TBD there)"),
 "exhaust": {"cats": V("close-coupled catalytic converter (count not given)", S("gm_silv14"))},
 "note": "The L87 (2019+, same line on the page) was not checked against its own sheet."})

P4.append({"id": "gm-lsa", "engine": "GM LSA 6.2 supercharged (2012-15 Camaro ZL1, 2009-15 CTS-V)", "match": r"\(LSA\)|LSA 6\.2",
 "geometry": disp(103.25, 92.0, 8, S("gm_zl1_pr"), stated=6162), "cr": V(9.1, S("gm_zl1_pr")),
 "rev_limit_rpm": V(6200, S("gm_zl1_pr"), note="maximum engine speed (ZL1)"),
 "intake": {"supercharger": V("sixth-generation Eaton four-lobe, 1.9 L, intercooled", S("gm_zl1_pr"))},
 "exhaust": {"valve": V("dual-mode exhaust (sound varies with rpm)", S("gm_zl1_pr"))},
 "rated": [rated({"hp": 550, "hp_rpm": 6100, "lbft": 550, "lbft_rpm": 3800}, S("gm_zl1_pr"), "preliminary estimate (ZL1; final rating was higher, not opened)", "medium")]})

P4.append({"id": "gm-l8t", "engine": "GM L8T 6.6 iron-block V8 (2020+ Silverado / Sierra HD)", "match": r"L8T 6\.6|\(6\.6 L8T\)",
 "firing_order": V("1-8-7-2-6-5-4-3", S("gm_l8t")),
 "geometry": disp(103.25, 98.0, 8, S("gm_l8t"), stated=6564), "cr": V(10.8, S("gm_l8t")),
 "rev_limit_rpm": V(5600, S("gm_l8t"), note="max engine speed"),
 "exhaust": {"manifold": V("stainless steel", S("gm_l8t"))},
 "rated": [rated({"hp": 401, "hp_rpm": 5200, "lbft": 464, "lbft_rpm": 4000}, S("gm_l8t"), "tested in a Silverado HD")]})

# ---------- Ford ----------
P4.append({"id": "ford-35eb", "engine": "Ford 3.5 EcoBoost V6 (F-150 2011+)", "match": r"F-150 \(3\.5 EcoBoost\)|3\.5 EcoBoost twin-turbo V6 Gen 2",
 "firing_order": V("1-4-2-5-3-6", S("ford_om_f150_11", "ford_om_f150_13a")),
 "geometry": disp(92.46, 86.61, 6, S("ford_f150_24", "ford_raptor21"), stated=3496),
 "cr": V({"2011-13": 10.0, "2024": 10.5}, S("ford_om_f150_13a", "ford_f150_24")),
 "rated": [rated({"hp": 400, "hp_rpm": 6000, "lbft": 500, "lbft_rpm": 3100}, S("ford_f150_24"), "2024 F-150 3.5 EcoBoost; PowerBoost 430 / 570")],
 "note": "Ford gives 3.64 x 3.41 in; the mm figures are the conversion (92.46 x 86.61), the same as the page's Gen 2 lines."})

P4.append({"id": "ford-35eb-ho", "engine": "Ford 3.5 EcoBoost High Output (F-150 Raptor)", "match": r"Raptor \(3\.5 EcoBoost HO\)|3\.5 EcoBoost High Output",
 "geometry": disp(92.46, 86.61, 6, S("ford_raptor21"), stated=3496),
 "cr": V(10.5, S("ford_raptor21"), note="2021 Raptor; the 2017-20 preset carries 10 (not checked against a 2017 Ford sheet)")})

P4.append({"id": "ford-27eb", "engine": "Ford 2.7 EcoBoost V6 (F-150, Bronco, Edge ST)", "match": r"2\.7 EcoBoost",
 "geometry": disp(82.98, 82.98, 6, S("ford_f150_24"), stated=2694), "cr": V(10.0, S("ford_f150_24")),
 "rated": [rated({"hp": 325, "hp_rpm": 5000, "lbft": 400, "lbft_rpm": 3000}, S("ford_f150_24"), "2024 F-150")],
 "note": "Ford: 3.267 x 3.267 in, converted."})

P4.append({"id": "ford-coyote-f150", "engine": "Ford 5.0 Coyote in the 2018+ F-150", "match": r"(2018.20|2021\+) Ford F-150 \(Coyote 5\.0\)|2018.20 F-150\)",
 "firing_order": V("1-5-4-8-6-3-7-2", S("ford_om_f150_11", "ford_om_f150_13a", "ford_om_f150_13c")),
 "geometry": disp(92.96, 92.71, 8, S("ford_f150_24"), stated=5035), "cr": V(12.0, S("ford_f150_24"), note="2024; the 2021+ preset has none"),
 "rated": [rated({"hp": 400, "hp_rpm": 6000, "lbft": 410, "lbft_rpm": 4250}, S("ford_f150_24"), "2024 F-150")]})

P4.append({"id": "ford-coyote-gen2-p4", "engine": "Ford Coyote, 2015-17 Mustang GT: stock exhaust measured", "match": r"2015.17 Ford Mustang GT \(Coyote",
 "exhaust": {"pipe_in": V(2.25, S("mishi_s550gt"), note="2.25 in (57.2 mm) from the manifolds through the resonator, then 2.5 in (63.5 mm) to the two mufflers"),
             "cats": V("two; one integrated in the exhaust manifold", S("mishi_s550gt"), "medium", "wording ambiguous on whether each side has one in the manifold"),
             "crossover": V("large centre resonator where the banks meet (no X or H pipe)", S("mishi_s550gt")),
             "muffler": V("two rear mufflers, one tip each", S("mishi_s550gt"))}})

P4.append({"id": "ford-23eb-s550-p4", "engine": "Ford 2.3 EcoBoost, 2015+ Mustang: stock exhaust measured", "match": r"(2015.17|2018.23) Ford Mustang EcoBoost",
 "exhaust": {"dimensions": V({"downpipe_id_in": "2.75 at the turbo flange to the catalyst, 2.5 catalyst to flex joint, tapering to 2.25 at the rear slip joint",
                              "catback_in": 2.25}, S("mishi_s550eb_dp", "mishi_s550eb_cb"), note="inside diameters: 69.9 / 63.5 / 57.2 mm"),
             "cats": V("catalyst in the downpipe, second O2 sensor inside the catalyst assembly", S("mishi_s550eb_dp")),
             "muffler": V("single-in dual-out centre resonator just after the downpipe, then two single-in single-out rear mufflers", S("mishi_s550eb_cb"))}})

P4.append({"id": "ford-23eb-rs", "engine": "Ford 2.3 EcoBoost (2016-18 Focus RS)", "match": r"Focus RS",
 "geometry": disp(87.6, 94.0, 4, S("ford_frs_eu"), stated=2261), "cr": V(9.4, S("ford_frs_eu")),
 "intake": {"turbo": V("Honeywell twin-scroll fixed geometry", S("ford_frs_eu"))},
 "exhaust": {"cats": V("three-way catalyst (Euro 6)", S("ford_frs_eu"))},
 "rated": [rated({"ps": 350, "kw": 257, "kw_rpm": 6000, "nm": "440 (470 overboost)", "nm_rpm": "2000-4500"}, S("ford_frs_eu"), "EU")]})

P4.append({"id": "ford-16eb-fiesta", "engine": "Ford 1.6 EcoBoost (2014-19 Fiesta ST)", "match": r"Fiesta ST",
 "geometry": disp(79.0, 81.4, 4, S("ford_fiestast_au"), stated=1596), "cr": V(10.1, S("ford_fiestast_au")),
 "intake": {"turbo": V("single fixed-geometry turbocharger; overboost up to 20 s", S("ford_fiestast_au"))},
 "rated": [rated({"kw": "134 (147 overboost)", "kw_rpm": 5700, "nm": "240 (290 overboost)", "nm_rpm": "1600-5000"}, S("ford_fiestast_au"), "Australian market")]})

# ---------- Honda / Acura ----------
P4.append({"id": "hon-k20z3", "engine": "Honda K20Z3 2.0 i-VTEC (2006-11 Civic Si)", "match": r"K20Z3",
 "geometry": disp(86.0, 86.0, 4, S("hon_si06spec"), stated=1998), "cr": V(11.0, S("hon_si06spec", "hon_si06pt")),
 "rev_limit_rpm": V(8000, S("hon_si06spec"), note="redline"),
 "cam": {"vtec_rpm": V(5800, S("hon_si06pt")), "vtc_range_deg": V(50, S("hon_si06pt"))},
 "intake": {"manifold": V("short single-stage cast aluminium with a tuned resonance chamber; 70 mm (2.76 in) intake duct", S("hon_si06pt"))},
 "exhaust": {"manifold": V("stainless, on the rear of the engine (short path to the catalyst)", S("hon_si06spec", "hon_si06pt")),
             "cats": V("high-density catalyst, low heat-mass stainless system", S("hon_si06pt")),
             "pipe_mm": V(60.5, S("hon_si06pt"), note="tailpipe 60.5 mm (2.38 in); 'e-shaped' dual-path pipe; rated flow 105 L/s")},
 "rated": [rated({"hp": 197, "hp_rpm": 7800, "lbft": 139, "lbft_rpm": 6200}, S("hon_si06spec"), "SAE net")]})

P4.append({"id": "hon-k20c1", "engine": "Honda K20C1 2.0 VTEC Turbo (Civic Type R FK8 2017-21, FL5 2023+)", "match": r"K20C1",
 "geometry": disp(86.0, 85.9, 4, S("hon_ctr17pt", "hon_ctr23"), stated=1996), "cr": V(9.8, S("hon_ctr17pt", "hon_ctr23")),
 "rev_limit_rpm": V(7000, S("hon_ctr17pt", "hon_ctr23"), note="redline, FK8 and FL5"),
 "intake": {"turbo": V("mono-scroll, electric wastegate; boost 22.8 psi FK8 (23.2 elsewhere on the page), 25.2 psi FL5", S("hon_ctr17pt", "hon_ctr23"))},
 "exhaust": {"manifold": V("integrated in the liquid-cooled head", S("hon_ctr17pt")),
             "layout": V("three outlets centred at the rear, the larger centre outlet shapes the cabin note; FL5: straight-through, +13 % flow, active exhaust valve", S("hon_ctr17pt", "hon_ctr23"))},
 "rated": [rated({"hp": 306, "hp_rpm": 6500, "lbft": 295, "lbft_rpm": "2500-4500"}, S("hon_ctr17pt"), "FK8 SAE net"),
           rated({"hp": 315, "hp_rpm": 6500, "lbft": 310, "lbft_rpm": "2600-4000"}, S("hon_ctr23"), "FL5 SAE net")],
 "note": "The FK2 (2015-17, Europe) line has no bore/stroke; same engine family, not checked against an FK2 source."})

P4.append({"id": "hon-b18c5", "engine": "Honda B18C5 1.8 VTEC (1997-2001 Integra Type R, US)", "match": r"B18C5|Integra Type R \(B18C\)",
 "cr": V(10.6, S("hon_itr01pt")),
 "cam": {"vtec_rpm": V(5700, S("hon_itr01pt"), note="GS-R 4,400"), "note": V("high cam: intake lift +0.9 mm, exhaust +1.1 mm, intake +10 deg and exhaust +8 deg duration over the GS-R", S("hon_itr01pt"))},
 "intake": {"runner_mm": V(42, S("hon_itr01pt"), note="runner diameter 42 mm (1.65 in), GS-R 35 mm; single-port manifold"), "throttle_mm": V(62, S("hon_itr01pt"), note="2.44 in, GS-R 60")},
 "exhaust": {"manifold": V("'Tri-Y' header (4-2-1), larger pipe diameters (no figures)", S("hon_itr01pt")), "muffler": V("performance muffler, large NSX-style tip", S("hon_itr01pt"))},
 "rated": [rated({"hp": 195, "hp_rpm": 8000, "lbft": 130, "lbft_rpm": 7300}, S("hon_itr01pt"))]})

# ---------- Nissan ----------
P4.append({"id": "nis-vq37vhr", "engine": "Nissan VQ37VHR 3.7 V6 (2009-20 370Z)", "match": r"VQ37VHR",
 "rev_limit_rpm": V(7500, S("nis_370z09"), note="redline, 370Z and NISMO"),
 "cam": {"vvt": V("VVEL variable intake valve event and lift", S("nis_370z09"))},
 "exhaust": {"layout": V("370Z: dual outlets, reduced back pressure; NISMO: H-pipe, larger-diameter tubes, retuned mufflers", S("nis_370z09"))},
 "rated": [rated({"hp": 332, "hp_rpm": 7000, "lbft": 270, "lbft_rpm": 5200}, S("nis_370z09"), "370Z"), rated({"hp": 350, "hp_rpm": 7400, "lbft": 276, "lbft_rpm": 5200}, S("nis_370z09"), "NISMO 370Z")],
 "note": "Bore and stroke are not in the press kit (the preset's 95.5 x 86.0 stays as it is)."})

# ---------- VW ----------
P4.append({"id": "vw-ea113-gti", "engine": "VW EA113 2.0 TFSI (2006-08 Mk5 GTI)", "match": r"Mk5 GTI|EA113",
 "geometry": disp(82.5, 92.8, 4, S("wards_gti06"), stated=1984), "cr": V(10.3, S("wards_gti06")),
 "rated": [rated({"hp": 200, "hp_rpm": "5100-6000", "lbft": 201, "lbft_rpm": "1800-5000"}, S("wards_gti06"), "spec box; text gives 207 lb-ft", "medium")]})

# ---------- Mazda / Subaru (exhaust measured) ----------
P4.append({"id": "sub-fa20dit-p4", "engine": "Subaru 2015 WRX (FA20DIT) and 2015 WRX STI (EJ257): stock cat-back measured", "match": r"2015.21 Subaru WRX \(FA20F\)",
 "exhaust": {"dimensions": V({"wrx_in": "single 2 3/8 in (60.3 mm) to the axle, Y into two 1 7/8 in (47.6 mm)", "sti_in": "2 1/2 in (63.5 mm) to the Y, two 2 in (50.8 mm) after"}, S("mishi_wrx15")),
             "muffler": V("WRX: two single-in dual-out mufflers, four tips, no mid-pipe resonator; STI: two dual-in dual-out mufflers", S("mishi_wrx15"))}})

# ---------- Kia / Hyundai ----------
P4.append({"id": "kia-lambda2-33tt", "engine": "Hyundai-Kia Lambda II 3.3 twin-turbo V6 (Stinger GT, G70 3.3T)", "match": r"Stinger GT 3\.3T|Lambda II 3\.3",
 "geometry": disp(92.0, 83.8, 6, S("kia_stinger20"), stated=3342), "cr": V(10.0, S("kia_stinger20")),
 "rated": [rated({"hp": 365, "hp_rpm": 6000, "lbft": 376, "lbft_rpm": "1300-4500"}, S("kia_stinger20"), "2020 Stinger")]})

P4.append({"id": "kia-theta2-20t", "engine": "Hyundai-Kia Theta II 2.0 T-GDi (Stinger 2.0T); Veloster N notes", "match": r"Stinger 2\.0T|Theta II 2\.0",
 "geometry": disp(86.0, 86.0, 4, S("kia_stinger20"), stated=1998), "cr": V(10.0, S("kia_stinger20"), note="Stinger 2.0T"),
 "intake": {"turbo": V("twin-scroll (Stinger); Veloster N: twin-scroll turbo integrated with the exhaust manifold, electronic wastegate, flap-type charge-motion valves", S("kia_stinger20", "wards_vn19"))},
 "exhaust": {"valve": V("Veloster N: active exhaust valve, opened in Sport; cowl-mounted sound generator", S("wards_vn19"))},
 "rated": [rated({"hp": 255, "hp_rpm": 6200, "lbft": 260, "lbft_rpm": "1400-4000"}, S("kia_stinger20"), "Stinger 2.0T")],
 "note": "The Veloster N lines are not matched: no opened source gives their bore and stroke."})

# ---------- Jeep ----------
P4.append({"id": "jeep-jl-26", "engine": "Jeep Wrangler JL engines (3.6 Pentastar, 2.0 turbo, 6.4 392): data for proposed presets", "match": r"$^",
 "geometry": disp(96.0, 83.0, 6, S("stla_jl26"), stated=3604), "cr": V(11.3, S("stla_jl26"), note="Pentastar in the Wrangler"),
 "rev_note": V({"3.6": 6600, "2.0T": 5800, "6.4": 6400}, S("stla_jl26"), note="max engine speed, electronically limited. The Pentastar engine preset has 6,400 (Challenger); the Wrangler calibration is 6,600"),
 "geometry_alt": {"2.0T": disp(84.0, 90.0, 4, S("stla_jl26"), stated=1995), "6.4": disp(103.9, 94.6, 8, S("stla_jl26"), stated=6417)},
 "exhaust": {"cats": V("3.6: dual three-way catalysts; 2.0T: close-coupled catalyst; 6.4: dual close-coupled catalysts", S("stla_jl26"))},
 "rated": [rated({"hp": 285, "hp_rpm": 6400, "lbft": 260, "lbft_rpm": 4800}, S("stla_jl26"), "3.6"),
           rated({"hp": 270, "hp_rpm": 5250, "lbft": 295, "lbft_rpm": 3000}, S("stla_jl26"), "2.0T, cr 10.0"),
           rated({"hp": 470, "hp_rpm": 6000, "lbft": 470, "lbft_rpm": 4300}, S("stla_jl26"), "6.4, cr 10.9")]})

# ---------- Motorcycles ----------
P4.append({"id": "kaw-z900", "engine": "Kawasaki Z900 948 cc inline-four (2017+)", "match": r"Kawasaki Z900 \(",
 "geometry": disp(73.4, 56.0, 4, S("kaw_z900_21"), stated=948), "cr": V(11.8, S("kaw_z900_21")),
 "intake": {"throttle_mm": V("4 x 36 (Keihin)", S("kaw_z900_21"), note="1.42 in")}})

P4.append({"id": "suz-busa-g3", "engine": "Suzuki Hayabusa 1340 (2021+)", "match": r"2021\+ Suzuki Hayabusa",
 "geometry": disp(81.0, 65.0, 4, S("suz_busa_25"), stated=1340), "cr": V(12.5, S("suz_busa_25")),
 "intake": {"throttle_mm": V("4 x 43, ride-by-wire", S("suz_busa_25"), note="1.69 in")}})

P4.append({"id": "yam-cp3-847", "engine": "Yamaha CP3 847 cc inline-three (2014-20 MT-09 / FZ-09, Tracer 900 / FJ-09)", "match": r"847 cc CP3",
 "geometry": disp(78.0, 59.1, 3, S("yam_mt09_20", "yam_tracer_om15"), stated=847), "cr": V(11.5, S("yam_mt09_20", "yam_tracer_om15")),
 "idle_rpm": V("1100-1300", S("yam_tracer_om15")),
 "rated": [rated({"kw": 84.6, "ps": 115, "kw_rpm": 10000, "nm": 87.5, "nm_rpm": 8500}, S("yam_mt09_20"), "EU MT-09")]})

P4.append({"id": "hd-tc88", "engine": "Harley-Davidson Twin Cam 88 (1999+): data for a proposed preset", "match": r"Twin Cam 88",
 "layout": {"cyl": 2, "arrangement": "45 deg V, single crankpin", "bank_angle_deg": V(45, S("cw_tc88"))},
 "firing_intervals_deg": D([315, 405], "45 deg V-twin on one crankpin: 360 - 45 = 315 and 360 + 45 = 405 (key mv45)"),
 "geometry": {"bore_in": V(3.75, S("cw_tc88")), "stroke_in": V(4.00, S("cw_tc88")), "bore_mm": D(95.25, "3.75 x 25.4"), "stroke_mm": D(101.6, "4.00 x 25.4"),
              "cc_stated": V(1450, S("cw_tc88")), "cc_geometric": D(1448.0, "pi/4 x 9.525^2 x 10.16 x 2 = 1448.0 cc")},
 "cr": V(9.0, S("cw_tc88")), "chamber_cc": V(85, S("cw_tc88")),
 "rev_limit_rpm": V(5500, S("cw_tc88"), "medium", "redline per the magazine; revs a few hundred rpm beyond"),
 "intake": {"carbs": V("Keihin CV carburettor on Dyna models; EFI on some touring models", S("cw_tc88"))}})

E.extend(P4)

# ---------------- write ----------------
doc = {"about": {"made": READ, "fields": "see README.md", "tags": ["verified", "derived", "unverified"], "conf": ["high", "medium", "low"]},
       "sources": {k: {"by": a, "title": t, "year": y, "url": u, "quality": q, "read": READ} for k, (a, t, y, u, q) in SRC.items()},
       "engines": E}
json.dump(doc, open(OUT, "w"), indent=1, ensure_ascii=False)
print(len(E), "engine records,", len(SRC), "sources")
