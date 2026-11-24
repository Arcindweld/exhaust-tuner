#!/usr/bin/env python3
"""Build the cam library tables (cams.csv, seat_vs_050_offsets.csv, idle_vacuum.csv, conventions.csv) from the
numbers entered below. Every row names the source it was read from (SOURCES). Derived columns are computed here,
with the arithmetic in derive(). Run: python3 -I build_tables.py  (writes into ../).

Sign convention for events (as on a cam card): IVO in degrees BTDC, IVC degrees ABDC, EVO degrees BBDC, EVC degrees
ATDC; a negative number is on the other side (IVO -19 = opens 19 deg ATDC).
"""
import csv, os, statistics

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
IN2MM = 25.4

SOURCES = {
 'gm_ls3': ('GM technical briefing, reproduced by Corvette Action Center', 'Ruthless pursuit of power: the 2008 Corvette LS3, page 6', 2007, 'https://corvetteactioncenter.com/specs/c6/2008/ls3_page6.html'),
 'psi': ('PSI Conversion', 'LS / LT engine guides (LS1, LS2, LS3, LS6, LT4 pages)', None, 'https://psiconversion.com/tech/ls_guide/ls2.html'),
 'pv': ('this repo (earlier brief)', 'validation/preset-data/presets_verified.json (sources listed there)', 2026, 'validation/preset-data/presets_verified.json'),
 'gmpm_ls7': ('GM Performance Motor / Hawks Motorsports (GM parts dealers)', 'Chevrolet LS7 camshaft 12638426', None, 'https://gmperformancemotor.com/parts/12638426.html'),
 'page_ls9': ('Lingenfelter, GM 12638427 LS9 cam card (as entered in the page CAM_LIB; not re-opened this pass)', 'GM 12638427 cam card', None, 'https://www.lingenfelter.com/PDFdownloads/12638427.pdf'),
 'gm_sbc': ('Chevrolet Performance catalogue page (hosted by Crate Engine Depot)', 'Small-block camshafts and components, catalogue p.169', None, 'https://www.crateenginedepot.com/pdfs/SmallBlockCamshaftChart.pdf'),
 'fr_cams': ('Ford Racing', 'Ford Racing camshaft specification chart (small-block V8 hydraulic roller)', None, 'https://www-performanceparts.app.ford.com/download/pdfs/FordRacingCamshaftSpecs.pdf'),
 'ford_coy': ('Ford Performance', 'Coyote Technical Reference (Gen 1/2/3) and Gen 2 Coyote Technical Reference', None, 'https://www.performanceparts.ford.com/download/PDFS/Coyote Technical Reference2.pdf'),
 'f8020_57': ('Z. Mayock, 8020 Automotive', '5.7 HEMI camshaft upgrade guide', 2022, 'https://8020automotive.com/5-7-hemi-camshaft-upgrade-guide/'),
 'f8020_64': ('Z. Mayock, 8020 Automotive', '6.4 HEMI camshaft upgrade guide', 2022, 'https://8020automotive.com/6-4-hemi-camshaft-upgrade-guide/'),
 'kel20': ('Kelford Cams', 'Catalogue 2020 global (hosted by epartrade)', 2020, 'https://www.epartrade.com/uploads/contents/82d37f0f-640b-11e8-be4b-560001755c9c/2021/06/Catalogue_2020_global.pdf'),
 'crane19': ('Crane Cams', '2019 catalogue (hosted by TruckID)', 2019, 'https://www.truckid.com/images/crane-cams/info/pdf/2019-catalog.pdf'),
 'crane_m': ('Crane Cams', 'Master catalogue, "Commonly asked valve train questions" (hosted by CARiD)', None, 'https://images.carid.com/crane-cams/items/pdf/crane-cams-master-catalog.pdf'),
 'comp_lsr235': ('COMP Cams', 'LSR Cathedral Port 235/243 hydraulic roller cam (product page)', None, 'https://www.compcams.com/lsr-cathedral-port-235-243-hydraulic-roller-cam-for-gm-ls-gen-iii-iv.html'),
 'comp_lsr219': ('COMP Cams', 'LSR Cathedral Port 219/227 hydraulic roller cam (product page)', None, 'https://www.compcams.com/lsr-cathedral-port-219-227-hydraulic-roller-cam-for-gm-ls-gen-iii-iv.html'),
 'comp_14645611': ('COMP Cams cam card 146-456-11 (forum attachment)', 'Cam card 146-456-11, grind 269LrR HR13', None, 'https://www.corvetteforum.com/forums/attachments/northeast/48298950d1542318118-northern-ct-posse-and-others-sunday-ride-146-456-11-lsr-broad-power-band_excellent-torque.pdf'),
 'comp_xr282': ('COMP Cams', 'Xtreme Energy 236/242 (XR282HR-10, 12-432-8) product page', None, 'https://www.compcams.com/xtreme-energy-236-242-hydraulic-roller-cam-and-lifter-kit-chevrolet-small-block.html'),
 'comp_hemi': ('COMP Cams spec sheet (hosted by CARiD)', '201-428-17 specifications', None, 'https://images.carid.com/comp-cams/automotive-accessories/pdf/201-428-17-specifications.pdf'),
 'audit2': ('this repo, source audit pass 2', 'validation/source-audit/pass2_evo_by_class.csv (Comp product page / Mancini / Summit listings)', 2026, 'validation/source-audit/pass2_evo_by_class.csv'),
 'etech': ('Enginetech (reprinting COMP Cams XFI tables, and its own cams)', 'GM LS high performance catalogue 2015', 2015, 'https://www.enginetechcatalog.com/Images/Downloadfile/LS-Catalog-2015-Lo-Res.pdf'),
 'el_lst': ('EngineLabs', 'Less shock, more awe pt. 3: LST lobes for big and small-block Chevy', None, 'https://www.enginelabs.com/?p=6271'),
 'lpe_gt9': ('Lingenfelter Performance Engineering', 'Cam card L210150309 (GT9)', None, 'https://www.lingenfelter.com/PDFdownloads/L210150309.pdf'),
 'lpe_gt19': ('Lingenfelter Performance Engineering', 'Cam card L210116006 (GT19)', None, 'https://www.lingenfelter.com/PDFdownloads/L210116006.pdf'),
 'lpe_065297': ('Lingenfelter Performance Engineering', 'Cam card L210065297', None, 'https://www.lingenfelter.com/PDFdownloads/L210065297.pdf'),
 'isky_ls': ('Isky Racing Cams', 'LS and small-block cam sheet (SEMA)', None, 'https://iskycams.com/downloads/LSSemaFinal.pdf'),
 'edl_2215': ('Edelbrock', 'Performer RPM hydraulic roller cams 2215 / 2216 for LS1 (brochure 63-0300 / sheet 63-0294, via Speedway Motors)', None, 'https://static.speedwaymotors.com/pdf/325-2215.pdf'),
 'edl_7102': ('Edelbrock', 'Catalog #7102 Performer RPM camshaft kit instructions', None, 'https://cdn.shopify.com/s/files/1/0829/0477/6985/files/EDL_7102Instructions.pdf'),
 'edl_2162': ('Edelbrock', 'Catalog #2162 Performer-Plus camshaft instructions (via CJ Pony Parts)', None, 'https://www.cjponyparts.com/media/images/install-pdf/install_edl2162-2.pdf'),
 'summit8708': ('Summit Racing', 'SUM-8708R1 Pro LS camshaft listing', None, 'https://www.summitracing.com/parts/sum-8708r1/make/chevrolet/year/2013'),
 'melling22423': ('Melling', 'Performance camshaft 22423 sheet', 2023, 'https://www.melling.com/wp-content/uploads/2023/05/22423-Melling-Performance-Camshaft-web.pdf'),
 'clay_h264': ('Clay Smith Cams', 'H-264-0-B small-block Chevrolet hydraulic flat tappet (product page)', None, 'https://claysmithcams.com/h-264-0-b-small-block-chevrolet-hydraulic-flat-tappet-camshaft'),
 'feuling': ('Feuling Parts', 'Cam specs (Milwaukee-Eight, Twin Cam, Evo, XL)', None, 'https://feulingparts.com/tech/camspecs'),
 'ss_specs': ('S&S Cycle', 'Cam specs and overview', None, 'https://sscycle.com/tech-info/cam-specs-overview'),
 'redshift': ("Zipper's Performance", 'Red Shift Twin Cam matrix', 2019, 'https://www.zippersperformance.com/wp-content/uploads/2019/10/product_page_twin_cam_matrix.pdf'),
 'duc999rs': ('Ducati (workshop manual page via ManualsLib)', '999RS 2004 workshop manual, timing data', 2004, 'https://www.manualslib.com/manual/837484/Ducati-999rs04.html?page=15'),
 'mcol_dvt': ('Motorcyclist', '2015 Ducati Multistrada 1200 DVT desmodromic variable valve timing (Hard Parts)', 2015, 'https://www.motorcyclistonline.com/2015-ducati-multistrada-1200-dvt-desmodromic-variable-valve-timing-motorcyclist-magazine-hard-parts/'),
 'el_erson': ('J. Smith, EngineLabs', 'Back to basics: understanding a cam card with Erson Cams', 2020, 'https://www.enginelabs.com/?p=6309'),
 'cf_vac': ('Corvette Forum C3 Tech (owner reports)', 'List your cam and vacuum specs here (thread 694232)', None, 'https://www.corvetteforum.com/forums/c3-tech-performance/694232-list-your-cam-and-vacuum-specs-here.html'),
 'ls1t_vac': ('LS1Tech (owner reports)', 'Idle vacuum big cam (thread 1934002)', None, 'https://ls1tech.com/forums/generation-iii-internal-engine/1934002-idle-vacuum-big-cam.html'),
 'olsen14': ('H. P. Olsen, Performance Technician (via automotivetechinfo.com)', 'Vacuum readings for tuning and diagnostics', 2014, 'https://automotivetechinfo.com/wp-content/uploads/2014/10/Vacuum-Readings-For-Tuning-and-Diagnostics.pdf'),
}

F = ['id', 'family', 'engine', 'cam', 'part_no', 'maker', 'kind', 'cam_type', 'adv_basis', 'adv_in', 'adv_ex', 'dur_basis', 'dur_in', 'dur_ex',
     'ev_basis', 'ivo', 'ivc', 'evo', 'evc', 'ev_tag', 'seat_ivo', 'seat_ivc', 'seat_evo', 'seat_evc', 'seat_tag',
     'lift_in_in', 'lift_ex_in', 'lift_in_mm', 'lift_ex_mm', 'lift_kind', 'rocker', 'lsa', 'icl', 'vvt', 'rpm_range',
     'overlap_dur_basis', 'overlap_seat', 'source', 'quality', 'tag', 'note']

ROWS = []


def cam(**k):
    ROWS.append(k)


T050 = '0.050 in tappet'
# ---------------- GM LS / LT stock ----------------
cam(id='gm-ls3', family='GM LS', engine='LS3 6.2 L (2008 on)', cam='production', part_no='', maker='GM', kind='stock', cam_type='hydraulic roller',
    adv_basis='0.004 in tappet (GM)', adv_in=267, adv_ex=275, dur_basis=T050, dur_in=204, dur_ex=211, ev_basis=T050, ivo=-19, ivc=43, evo=38, evc=-7, ev_tag='given',
    seat_ivo=7, seat_ivc=80, seat_evo=66, seat_evc=29, seat_tag='given (0.004 in)', lift_in_in=0.551, lift_ex_in=0.525, lift_kind='valve', rocker=1.7, lsa=117, icl=120,
    source='gm_ls3', quality='A', tag='verified', note='GM centrelines 120 / 115 are not the 0.050 in midpoints (121 / 112.5): lobes asymmetric')
for yrs, di, de, li, le, lsa in (('1997-99 Corvette', 199, 207, .472, .479, 117), ('2000 Corvette', 198, 209, .500, .500, 115.5),
                                 ('2001-04 Corvette', 196, 208, .467, .479, 116), ('1998-2000 Camaro/Firebird', 198, 209, .498, .497, 119.5)):
    cam(id='gm-ls1-' + yrs.split()[0], family='GM LS', engine='LS1 5.7 L ' + yrs, cam='production', maker='GM', kind='stock', cam_type='hydraulic roller',
        dur_basis=T050, dur_in=di, dur_ex=de, lift_in_in=li, lift_ex_in=le, lift_kind='valve', rocker=1.7, lsa=lsa, source='pv', quality='B', tag='verified (PSI table)',
        note='install ICL not published; overlap from LSA only')
for eng, yrs, di, de, li, le, lsa in (('LS6 5.7 L', '2001 Z06', 204, 211, .525, .525, 116), ('LS6 5.7 L', '2002-04 Z06', 204, 218, .555, .551, 117.5),
                                     ('LS2 6.0 L', '2005-06', 204, 213, .520, .521, 116), ('LS2 6.0 L', '2007 Corvette/CTS-V', 204, 211, .524, .524, 117)):
    cam(id='gm-' + eng.split()[0].lower() + '-' + yrs.split()[0], family='GM LS', engine=eng + ' ' + yrs, cam='production', maker='GM', kind='stock', cam_type='hydraulic roller',
        part_no='12574519' if yrs == '2005-06' else ('12593206' if yrs.startswith('2007') else ''),
        dur_basis=T050, dur_in=di, dur_ex=de, lift_in_in=li, lift_ex_in=le, lift_kind='valve', rocker=1.7, lsa=lsa, source='psi' if 'LS2' in eng else 'pv', quality='B',
        tag='verified (PSI table)')
cam(id='gm-ls7', family='GM LS', engine='LS7 7.0 L (Z06 2006-13)', cam='production / service cam', part_no='12638426', maker='GM', kind='stock', cam_type='hydraulic roller',
    dur_basis=T050, dur_in=211, dur_ex=230, lift_in_in=.593, lift_ex_in=.588, lift_kind='valve', rocker=1.8, lsa=121, source='gmpm_ls7', quality='B', tag='verified (two GM dealers; PSI 210/230 at 120.5)')
cam(id='gm-ls9', family='GM LS', engine='LS9 6.2 L supercharged (ZR1)', cam='production', part_no='12638427', maker='GM', kind='stock', cam_type='hydraulic roller',
    dur_basis=T050, dur_in=211, dur_ex=230, ev_basis=T050, ivo=-17, ivc=48, evo=57.5, evc=-7.5, ev_tag='given (page CAM_LIB from GM card)', lift_in_in=.558, lift_ex_in=.553,
    lift_kind='valve', rocker=1.7, lsa=122.5, icl=122.5, source='page_ls9', quality='B', tag="maker card via the page; not re-opened (URL not reachable this pass)")
cam(id='gm-lt4', family='GM LT', engine='LT4 6.2 L supercharged (Gen V)', cam='production', maker='GM', kind='stock', cam_type='hydraulic roller (direct injection, phaser)',
    dur_basis=T050, dur_in=189, dur_ex=223, lift_in_in=.492, lift_ex_in=.551, lift_kind='valve', rocker=1.7, lsa=120, vvt='single cam phaser; range not found', source='pv', quality='B', tag='verified (PSI table)')
cam(id='gm-lt1-g5', family='GM LT', engine='LT1 6.2 L Gen V (2014 on)', cam='production', maker='GM', kind='stock', cam_type='hydraulic roller (direct injection, phaser)',
    dur_basis=T050, dur_in=200, dur_ex=207, lift_in_in=.551, lift_ex_in=.524, lift_kind='valve', rocker=1.8, lsa=116.5, vvt='single cam phaser moves both lobes; range not found', source='pv', quality='A', tag='verified (GM preliminary specs)')
# ---------------- GM small-block (Chevrolet Performance catalogue) ----------------
for pn, desc, typ, di, de, li, le, lsa, note in (
        ('3896962', '350/290 HP crate engine cam', 'hydraulic flat tappet', 222, 222, .450, .460, 114, 'used in 350/290 HP crate engine'),
        ('24502476', '350 HO / CT350 cam', 'hydraulic flat tappet', 212, 222, .435, .460, 112.5, 'used in 350 HO and CT350'),
        ('14097395', 'HT383 truck cam', 'hydraulic roller', 196, 206, .431, .451, 109, ''),
        ('10185071', 'ZZ3 / ZZ4 / 350 HO roller / Fast Burn 385 cam', 'hydraulic roller', 208, 221, .474, .510, 112, ''),
        ('24502586', 'LT4 Hot Cam (1.5 rockers; .525/.525 with 1.6)', 'hydraulic roller', 218, 228, .492, .492, 112, 'service cam for roller-cam small blocks'),
        ('19210723', 'off-highway hydraulic roller', 'hydraulic roller', 222, 230, .509, .528, 112, ''),
        ('19244485', 'off-highway hydraulic roller', 'hydraulic roller', 234, 242, .539, .558, 112, '')):
    cam(id='gm-sbc-' + pn, family='GM small-block V8', engine='small-block Chevrolet 350/383', cam=desc, part_no=pn, maker='Chevrolet Performance', kind='factory performance',
        cam_type=typ, dur_basis=T050, dur_in=di, dur_ex=de, lift_in_in=li, lift_ex_in=le, lift_kind='valve (1.5 rocker)', rocker=1.5, lsa=lsa, source='gm_sbc', quality='A', tag='verified', note=note)
# ---------------- Ford ----------------
cam(id='ford-50ho', family='Ford small-block', engine='5.0 HO 302 (1985-95)', cam='production roller', maker='Ford', kind='stock', cam_type='hydraulic roller',
    adv_basis='SAE (Ford Racing chart)', adv_in=266, adv_ex=266, lift_in_in=.444, lift_ex_in=.444, lift_kind='valve', rocker=1.6, lsa=115.5, icl=116,
    source='fr_cams', quality='A', tag='verified', note='F50 sheet gives 276/266 adv for the 1995 cam; ICL 116 / ECL 115 from the F50 sheet (presets_verified)')
for pn, ivo, ivc, evo, evc, ai, di, ll, vl, icl, ecl in (('M-6250-B303', 5, 39, 49, 5, 284, 224, .300, .480, 107, 117), ('M-6250-E303', 0, 40, 40, 0, 282, 220, .311, .498, 110, 110),
                                                        ('M-6250-F303', 4, 42, 52, 6, 288, 226, .320, .512, 109, 119), ('M-6250-X303', 5, 39, 49, 5, 286, 224, .339, .542, 107, 117),
                                                        ('M-6250-Z303', 7, 41, 51, -3, 290, 228, .345, .552, 107, 117)):
    cam(id='fr-' + pn[-4:].lower(), family='Ford small-block', engine='5.0 HO 302 roller (1985 on)', cam=pn[-4:], part_no=pn, maker='Ford Racing', kind='aftermarket', cam_type='hydraulic roller',
        adv_basis='SAE (Ford Racing chart)', adv_in=ai, adv_ex=ai, dur_basis=T050, dur_in=di, dur_ex=di, ev_basis=T050, ivo=ivo, ivc=ivc, evo=evo, evc=evc, ev_tag='given',
        lift_in_in=vl, lift_ex_in=vl, lift_kind='valve (1.6)', rocker=1.6, lsa=(icl + ecl) / 2, icl=icl, source='fr_cams', quality='A', tag='verified',
        note='Ford lobe centres %d / %d; Z303 EVC printed 3 deg BTC' % (icl, ecl) if pn.endswith('Z303') else 'Ford lobe centres %d / %d' % (icl, ecl))
cam(id='ford-coyote-g1', family='Ford Coyote', engine='Coyote 5.0 Gen 1 (2011-14)', cam='production', maker='Ford', kind='stock', cam_type='OHC roller finger follower (DOHC, Ti-VCT)',
    adv_basis="'total duration' (lift point not stated)", adv_in=260, adv_ex=263, lift_in_mm=12.0, lift_ex_mm=12.0, lift_kind='valve', rocker=2.0, vvt='Ti-VCT intake and exhaust; degree range not published',
    source='pv', quality='B', tag='verified (A50NA crate sheet)')
cam(id='ford-coyote-g2', family='Ford Coyote', engine='Coyote 5.0 Gen 2 (2015-17)', cam='production', maker='Ford', kind='stock', cam_type='OHC roller finger follower (DOHC, Ti-VCT)',
    lift_in_mm=13.0, lift_ex_mm=13.0, lift_kind='valve', vvt='mid-lock intake phasers (new for Gen 2); range not published', source='ford_coy', quality='A', tag='verified')
cam(id='ford-coyote-g3', family='Ford Coyote', engine='Coyote 5.0 Gen 3 (2018-23)', cam='production', maker='Ford', kind='stock', cam_type='OHC roller finger follower (DOHC, Ti-VCT)',
    adv_basis="'total duration' (Aluminator NA sheet, its own cams may differ)", adv_in=260, adv_ex=263, lift_in_mm=14.0, lift_ex_mm=14.0, lift_kind='valve',
    vvt='mid-lock intake phasers; exhaust phaser via in-head oil control valve; range not published', source='ford_coy', quality='B', tag='verified')
for k, eng, ai, ae, di, de, li, le, icl, ecl, note in (
        ('ford-barra-ba', 'Barra 4.0 I6 BA', 255, 247, 209, 202, 11.0, 11.0, None, None, 'variable intake timing (Vari)'),
        ('ford-barra-fg', 'Barra 4.0 I6 FG', 258, 258, 213, 213, 11.0, 11.0, None, None, 'variable timing (Vari)'),
        ('ford-ecoboost35-g1', 'EcoBoost 3.5 V6 Gen 1', 246, 246, 210, 205, 9.15, 9.0, None, None, 'dual variable cam timing (Vari)'),
        ('ford-ecoboost35-g2', 'EcoBoost 3.5 V6 Gen 2', 243, 248, 200, 206, 10.1, 10.1, None, None, 'dual variable cam timing (Vari)'),
        ('maz-mzr20', 'Mazda MZR 2.0 LF-VE', 256, 238, 207, 190, 9.15, 7.80, None, 110, 'variable intake timing'),
        ('maz-l3vdt', 'Mazda MZR 2.3 L3-VDT (DISI turbo)', 246, 230, 205, 189, 9.10, 8.00, None, 108, 'intake centreline 124 retarded / 88 advanced'),
        ('nis-rb30', 'Nissan RB30 SOHC', 242, 242, 208, 208, 10.0, 10.0, 110, 111, 'hydraulic'),
        ('nis-vk56de', 'Nissan VK56DE', 232, 230, 195, 195, 8.80, 8.80, 113, 113, ''),
        ('bmw-b58', 'BMW B58 (Toyota Supra Mk 5)', 256, 264, 206, 210, 9.17, 9.80, None, None, 'VANOS both cams (Vari)')):
    cam(id=k, family=eng.split()[0], engine=eng, cam='OEM (Kelford reference row)', maker=('Kelford (OEM figures)'), kind='stock', cam_type='OHC',
        adv_basis='advertised (Kelford OHC convention 0.1 mm valve; header does not state it)', adv_in=ai, adv_ex=ae, dur_basis='1 mm valve', dur_in=di, dur_ex=de,
        lift_in_mm=li, lift_ex_mm=le, lift_kind='valve', icl=icl, lsa=(icl + ecl) / 2 if icl and ecl else None, vvt=note, source='kel20', quality='B', tag="maker's claim (cam grinder's reference)",
        note=('ECL %s' % ecl) if ecl and not icl else '')
# ---------------- Mopar ----------------
cam(id='mopar-57-eagle', family='Mopar Gen III Hemi', engine='5.7 Hemi Eagle VVT (auto)', cam='production', maker='Chrysler', kind='stock', cam_type='hydraulic roller (cam phaser)',
    dur_basis=T050, dur_in=186, dur_ex=208, lift_in_in=.499, lift_ex_in=.493, lift_kind='valve', lsa=115, vvt='cam phaser (range not stated)', source='f8020_57', quality='C', tag="secondary (vendor article)")
cam(id='mopar-64-nonmds', family='Mopar Gen III Hemi', engine='6.4 Hemi 392 (non-MDS)', cam='production', maker='Chrysler', kind='stock', cam_type='hydraulic roller (cam phaser)',
    dur_basis=T050, dur_in=215, dur_ex=221, lift_in_in=.574, lift_ex_in=.541, lift_kind='valve', lsa=121, vvt='cam phaser (range not stated)', source='f8020_64', quality='C', tag='secondary (vendor article)')
# ---------------- other stock from the presets record ----------------
cam(id='mit-4g63-e8', family='Mitsubishi 4G63', engine='4G63 Evolution VIII', cam='production', maker='Mitsubishi', kind='stock', cam_type='OHC',
    ev_basis='workshop manual (lift point not stated)', ivo=17, ivc=59, evo=57, evc=15, ev_tag='given', source='pv', quality='B', tag='verified (workshop manual)')
cam(id='mit-4b11', family='Mitsubishi 4B11', engine='4B11T Evolution X', cam='production (MIVEC both cams)', maker='Mitsubishi', kind='stock', cam_type='OHC (MIVEC intake and exhaust)',
    ev_basis='workshop manual (lift point not stated)', ev_tag='given as ranges', vvt='IVO 10-35 BTDC, IVC 62-37 ABDC, EVO 44-9 BBDC, EVC 0-35 ATDC', source='pv', quality='B', tag='verified (workshop manual)',
    note='EVO range 9-44 deg BBDC: the length rule needs the full-load value, not published')
cam(id='por-9a1-36', family='Porsche flat-six', engine='Porsche 9A1 3.6 (997.2 Carrera)', cam='production, large intake lift', maker='Porsche', kind='stock', cam_type='OHC (VarioCam Plus)',
    ev_basis='Porsche data sheet (lift point not stated)', ivo=-19, ivc=62, evo=40, evc=-3, ev_tag='given', lift_in_mm=10.5, lift_ex_mm=10.35, lift_kind='valve',
    vvt='VarioCam Plus intake, 40 deg adjustment', source='pv', quality='B', tag='verified')
cam(id='datsun-l24', family='Nissan L', engine='Datsun L24 (240Z)', cam='production', maker='Nissan', kind='stock', cam_type='OHC rocker',
    ev_basis='FIA homologation form (lift point not stated; +/-7 deg tolerance)', ivo=16, ivc=52, evo=54, evc=14, ev_tag='given', lift_in_mm=10.5, lift_ex_mm=10.5, lift_kind='valve',
    source='pv', quality='B', tag='verified')
for k, eng, op_in, op_ex, li, le, vin, vex in (('bmw-n54', 'BMW N54', 245, 261, 9.7, 9.7, '125-70', '130-85'), ('bmw-n55', 'BMW N55', 255, 261, 9.9, 9.7, '120-50', '115-60'),
                                              ('bmw-s55', 'BMW S55', 255, 261, 9.9, 9.7, '120-50', '115-60'), ('bmw-s58', 'BMW S58', 273.5, 262.3, 9.9, 9.7, '129.5-59.5', '120-60')):
    cam(id=k, family='BMW', engine=eng, cam='production', maker='BMW', kind='stock', cam_type='OHC roller finger follower (double VANOS)', adv_basis='opening period (BMW; lift point not stated)',
        adv_in=op_in, adv_ex=op_ex, lift_in_mm=li, lift_ex_mm=le, lift_kind='valve', vvt='VANOS spread intake %s, exhaust %s crank deg' % (vin, vex), source='pv', quality='A', tag='verified (BMW training manual)')
for k, eng, v in (('bmw-s54', 'BMW S54', 'VANOS spread intake 70-130, exhaust 83-128 (default intake retarded 130, exhaust advanced 83)'),
                  ('bmw-s65', 'BMW S65', 'VANOS spread intake 72-130, exhaust 81-129'), ('bmw-s85', 'BMW S85', 'VANOS range intake 60, exhaust 37 crank deg')):
    cam(id=k, family='BMW', engine=eng, cam='production', maker='BMW', kind='stock', cam_type='OHC bucket (double VANOS)', vvt=v, lift_in_mm=12.0 if k == 'bmw-s54' else None,
        lift_ex_mm=12.0 if k == 'bmw-s54' else None, lift_kind='valve' if k == 'bmw-s54' else '', source='pv', quality='A', tag='verified (BMW training manual)')
cam(id='audi-42fsi-rs4', family='Audi', engine='Audi 4.2 FSI (RS4)', cam='production', maker='Audi', kind='stock', cam_type='OHC roller finger follower', adv_basis='duration (Audi; lift point not stated)',
    adv_in=230, adv_ex=220, lift_in_mm=11, lift_ex_mm=11, lift_kind='valve', vvt='42 deg crank per head', source='pv', quality='A', tag='verified (Audi SSP)', note='Q7 version 200 / 210')
cam(id='maz-nd15', family='Mazda', engine='Mazda SKYACTIV-G 1.5 (ND MX-5)', cam='production', maker='Mazda', kind='stock', cam_type='OHC', adv_basis='valve event angle (Mazda; lift point not stated)',
    adv_in=254, adv_ex=249, source='pv', quality='A', tag='verified (Mazda technical document)')
cam(id='hon-k20z3', family='Honda K', engine='Honda K20Z3 (Civic Si 2006)', cam='production i-VTEC', maker='Honda', kind='stock', cam_type='OHC roller rocker (i-VTEC)',
    vvt='VTC 50 deg crank (intake); VTEC at 5,800 rpm', source='pv', quality='A', tag='verified (Honda press data)')
cam(id='hon-b18c5', family='Honda B', engine='Honda B18C5 (Integra Type R 2001)', cam='production VTEC', maker='Honda', kind='stock', cam_type='OHC rocker (VTEC)',
    vvt='VTEC 5,700 rpm; high cam +10 deg intake / +8 deg exhaust duration and +0.9 / +1.1 mm lift over the GS-R', source='pv', quality='A', tag='verified (Honda press data)')
cam(id='duc-999rs', family='Ducati', engine='Ducati 999RS (2004 race)', cam='production race', maker='Ducati', kind='stock', cam_type='desmodromic OHC',
    ev_basis='5 mm valve lift, 0 clearance (as the manual page states)', ivo=-20, ivc=29, evo=31, evc=-24, ev_tag='given', lift_in_mm=15.25, lift_ex_mm=14.0, lift_kind='valve',
    source='duc999rs', quality='B', tag='verified (manual page via ManualsLib; values matched to labels by order)')
cam(id='duc-dvt-1200', family='Ducati', engine='Ducati Testastretta DVT 1200 (Multistrada 2015)', cam='production DVT', maker='Ducati', kind='stock', cam_type='desmodromic OHC (phasers both cams)',
    vvt='overlap at 1 mm valve lift -37 to +53 crank deg (Testastretta 11 deg: 11; Testastretta EVO 1198: 41, basis not stated)', source='mcol_dvt', quality='B', tag='verified (magazine, Ducati data)')
# ---------------- COMP Cams and others: LS ----------------
cam(id='comp-lsr-235', family='GM LS', engine='LS cathedral port', cam='LSR 235/243', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in tappet',
    adv_in=285, adv_ex=293, dur_basis=T050, dur_in=235, dur_ex=243, seat_ivo=32, seat_ivc=72, seat_evo=82, seat_evc=30, seat_tag='given (0.006 in)', lift_in_in=.621, lift_ex_in=.624,
    lift_kind='valve', lsa=113, icl=109, rpm_range='2200-7200', source='comp_lsr235', quality='A', tag='verified')
cam(id='comp-lsr-219', family='GM LS', engine='LS cathedral port', cam='LSR 219/227', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in tappet',
    adv_in=269, adv_ex=277, dur_basis=T050, dur_in=219, dur_ex=227, seat_ivo=26, seat_ivc=62, seat_evo=74, seat_evc=22, seat_tag='given (0.006 in)', lift_in_in=.607, lift_ex_in=.614,
    lift_kind='valve', lsa=112, icl=107, rpm_range='1500-6700', source='comp_lsr219', quality='A', tag='verified')
cam(id='comp-146-456-11', family='GM LS', engine='LS1/LS2/LS6 (single-bolt)', cam='LSR 269LrR HR13', part_no='146-456-11', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller',
    adv_basis='0.006 in tappet', adv_in=269, adv_ex=285, dur_basis=T050, dur_in=219, dur_ex=235, seat_ivo=24, seat_ivc=64, seat_evo=78, seat_evc=26, seat_tag='given (0.006 in)',
    lift_in_in=.607, lift_ex_in=.621, lift_kind='valve', lsa=113, icl=109, rpm_range='1500-6700', source='comp_14645611', quality='A', tag='verified')
for pn, g, ai, ae, di, de, li, le, lsa, rpm in (('54-408-11', 'XR259HR', 259, 265, 206, 212, .515, .522, 112, '800-5800'), ('54-412-11', 'XR265HR', 265, 271, 212, 218, .522, .529, 114, '1200-6000'),
                                               ('54-414-11', 'XR269HR', 269, 273, 216, 220, .525, .532, 114, '1300-6300'), ('54-416-11', 'XR273HR', 273, 277, 220, 224, .530, .534, 112, '1600-6600'),
                                               ('54-418-11', 'XR277HR', 277, 281, 224, 228, .534, .537, 112, '2000-6800'), ('54-424-11', 'XR265HR hi-lift', 265, 271, 212, 218, .558, .563, 115, '1400-6700'),
                                               ('54-426-11', 'XR275HR hi-lift', 275, 277, 222, 224, .566, .568, 112, '1800-6800'), ('54-428-11', 'XR281HR hi-lift', 281, 283, 228, 230, .571, .573, 112, '2200-7200'),
                                               ('54-444-11', 'XE-R273HR', 273, 279, 224, 230, .581, .588, 114, '2000-7000'), ('54-446-11', 'XE-R281HR', 281, 283, 232, 234, .595, .598, 112, '2400-7200')):
    cam(id='comp-' + pn, family='GM LS', engine='LS Gen III (three-bolt)', cam='XFI ' + g, part_no=pn, maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in tappet (COMP convention)',
        adv_in=ai, adv_ex=ae, dur_basis=T050, dur_in=di, dur_ex=de, lift_in_in=li, lift_ex_in=le, lift_kind='valve (1.7)', rocker=1.7, lsa=lsa, rpm_range=rpm, source='etech', quality='B',
        tag="maker's table reprinted by a distributor")
cam(id='lpe-gt9', family='GM LS', engine='LS Gen III/IV', cam='GT9', part_no='L210150309', maker='Lingenfelter', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in tappet', adv_in=265, adv_ex=297,
    dur_basis=T050, dur_in=215, dur_ex=247, ev_basis=T050, ivo=13.5, ivc=48.5, evo=64.5, evc=2.5, ev_tag='given', lift_in_in=.629, lift_ex_in=.656, lift_kind='valve (1.7)', rocker=1.7, lsa=121, icl=121,
    source='lpe_gt9', quality='A', tag='verified', note='card prints overlap -11 deg; 13.5 + 2.5 = +16 by the signs as read, so the card signs are uncertain')
cam(id='lpe-gt19', family='GM LS', engine='LS Gen III/IV', cam='GT19', part_no='L210116006', maker='Lingenfelter', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in tappet', adv_in=277, adv_ex=289,
    dur_basis=T050, dur_in=227, dur_ex=239, ev_basis=T050, ivo=-0.5, ivc=47.5, evo=53.5, evc=5.5, ev_tag='given', lift_in_in=.639, lift_ex_in=.649, lift_kind='valve (1.7)', rocker=1.7, lsa=114, icl=114,
    source='lpe_gt19', quality='A', tag='verified', note='durations 227 = -0.5 + 47.5 + 180 checks; card overlap 5.0')
cam(id='lpe-065297', family='GM LS', engine='LS Gen III/IV', cam='GT11 (as noted on card)', part_no='L210065297', maker='Lingenfelter', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in tappet',
    adv_in=265, adv_ex=281, dur_basis=T050, dur_in=215, dur_ex=231, ev_basis=T050, ivo=10.5, ivc=45.5, evo=53.5, evc=2.5, ev_tag='given', lift_in_in=.629, lift_ex_in=.643, lift_kind='valve (1.7)', rocker=1.7,
    lsa=118, icl=118, source='lpe_065297', quality='A', tag='verified', note='card overlap 13.0')
for pn, ai, ae, di, de, li, le, lsa, rpm in (('271252/257', 252, 257, 206, 212, .495, .510, 113, '1200-5000'), ('271265/275', 265, 275, 220, 230, .530, .550, 113, '2000-6000'),
                                            ('271269/276', 269, 276, 221, 227, .575, .585, 114, '1800-6700'), ('271274/280', 274, 280, 224, 230, .608, .612, 114, '2000-7000'),
                                            ('271280/286', 280, 286, 230, 236, .612, .615, 114, '2000-7000'), ('271282/294', 282, 294, 239, 251, .632, .632, 114, '2400-7400')):
    cam(id='isky-' + pn.replace('/', '-'), family='GM LS', engine='LS1 family', cam=pn, part_no=pn, maker='Isky', kind='aftermarket', cam_type='hydraulic roller', adv_basis='advertised (Isky; lift point not stated)',
        adv_in=ai, adv_ex=ae, dur_basis=T050, dur_in=di, dur_ex=de, lift_in_in=li, lift_ex_in=le, lift_kind='valve', lsa=lsa, rpm_range=rpm, source='isky_ls', quality='A', tag='verified', note="Isky lists 'lobe center'")
cam(id='edl-2215', family='GM LS', engine='LS1 (carburetted swaps)', cam='Performer RPM / Rollin Thunder', part_no='2215', maker='Edelbrock', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in lift (Edelbrock)',
    adv_in=300, adv_ex=300, dur_basis=T050, dur_in=220, dur_ex=220, ev_basis=T050, ivo=2, ivc=38, evo=44, evc=-4, ev_tag='given', lift_in_in=.510, lift_ex_in=.510, lift_kind='valve', lsa=111, icl=108, rpm_range='1500-6500',
    source='edl_2215', quality='A', tag='verified', note='12 inHg at 1,000 rpm (maker); 0.006 durations 80 deg longer than 0.050 - Edelbrock ramp figures are not comparable with COMP 0.006')
cam(id='edl-2216', family='GM LS', engine='LS1 (carburetted swaps)', cam='Performer RPM', part_no='2216', maker='Edelbrock', kind='aftermarket', cam_type='hydraulic roller', adv_basis='0.006 in lift (Edelbrock)',
    adv_in=314, adv_ex=322, dur_basis=T050, dur_in=230, dur_ex=237, ev_basis=T050, ivo=9, ivc=41, evo=52, evc=5, ev_tag='given', lift_in_in=.540, lift_ex_in=.540, lift_kind='valve', lsa=110, icl=106, rpm_range='1500-6500',
    source='edl_2215', quality='A', tag='verified', note='10 inHg at 1,000 rpm (maker)')
cam(id='summit-8708', family='GM LS', engine='LS (non-VVT, non-AFM)', cam='Pro LS 8708', part_no='SUM-8708R1', maker='Summit Racing', kind='aftermarket', cam_type='hydraulic roller', adv_basis='advertised (lift point not stated)',
    adv_in=281, adv_ex=291, dur_basis=T050, dur_in=232, dur_ex=242, lift_in_in=.600, lift_ex_in=.600, lift_kind='valve', lsa=113, rpm_range='3500-7000', source='summit8708', quality='A', tag='verified',
    note='owner report: ground 113+3 (ICL 110); 5.3 L warm idle 65-70 kPa absolute at 800 rpm')
cam(id='melling-22423', family='GM LS', engine='LS 4.8-6.2 (3-bolt, non-VVT)', cam='Class 4', part_no='22423', maker='Melling', kind='aftermarket', cam_type='hydraulic roller', dur_basis=T050, dur_in=232, dur_ex=240,
    lift_in_in=.625, lift_ex_in=.625, lift_kind='valve', lsa=112, rpm_range='2000-6000', source='melling22423', quality='A', tag='verified', note="'Rough idle. Vacuum may be too low to operate power brakes'")
for pn, eng, typ, rpm, ai, ae, di, de, li, le, lsa in (
        ('1449541', 'LS cathedral port 4.8-6.2', 'hydraulic roller', '800-5200', 262, 270, 200, 208, .502, .502, 115), ('1449041', 'LS cathedral port 4.8-6.2', 'hydraulic roller', '1600-6000', 272, 280, 210, 218, .551, .551, 114),
        ('1449081', 'LS cathedral port 4.8-6.2', 'hydraulic roller', '2000-6400', 277, 285, 216, 224, .585, .585, 114), ('1449121', 'LS cathedral port 4.8-6.2', 'hydraulic roller', '2400-6500', 280, 287, 224, 232, .590, .590, 115),
        ('1449401', 'LS cathedral port 4.8-6.2', 'hydraulic roller', '2500-6800', 284, 292, 230, 238, .627, .631, 113), ('1449221', 'LS cathedral port 4.8-6.2', 'hydraulic roller', '2800-6800', 291, 299, 236, 244, .590, .590, 115),
        ('2019371', 'LS rectangular port', 'hydraulic roller', '2000-6500', 272, 289, 216, 232, .590, .624, 113), ('2016121', 'LS rectangular port', 'hydraulic roller', '2500-7000', 288, 304, 234, 250, .631, .631, 114),
        ('2039291', 'LS7 7.0', 'hydraulic roller', '2300-6800', 280, 299, 224, 244, .625, .625, 115), ('2039361', 'LS7 7.0', 'hydraulic roller', '3400-7400', 292, 308, 238, 254, .667, .667, 115),
        ('1448011', 'LS cathedral port 4.8-6.2', 'solid roller (lash .020)', '3300-7500', 273, 279, 242, 248, .600, .600, 114),
        ('1989491', '5.7 / 6.1 Hemi (non-VCT)', 'hydraulic roller', '1000-5000', 268, 274, 208, 214, .505, .505, 116), ('1989511', '5.7 / 6.1 Hemi (non-VCT)', 'hydraulic roller', '1800-5800', 274, 280, 216, 222, .550, .550, 112),
        ('1989521', '5.7 / 6.1 Hemi (non-VCT)', 'hydraulic roller', '2200-6200', 280, 286, 222, 228, .550, .550, 114),
        ('444211', '5.0 HO 302 roller', 'hydraulic roller', '1000-5000', 262, 270, 208, 216, .530, .530, 112), ('444231', '5.0 HO 302 roller', 'hydraulic roller', '1800-5800', 282, 282, 220, 220, .498, .498, 110),
        ('449761', '5.0 HO 302 roller', 'hydraulic roller', '2800-6800', 294, 306, 232, 244, .563, .595, 112),
        ('113941', 'small-block Chevrolet 262-400', 'hydraulic flat tappet', '1400-5200', 272, 284, 216, 228, .454, .480, 112), ('113521', 'small-block Chevrolet 262-400', 'hydraulic flat tappet', '1800-5800', 268, 280, 218, 230, .459, .486, 112),
        ('100132', 'small-block Chevrolet 262-400', 'hydraulic flat tappet', '2000-5800', 278, 278, 222, 222, .467, .467, 110), ('110911', 'small-block Chevrolet 262-400', 'solid flat tappet (lash .022)', '2400-6000', 290, 300, 228, 238, .460, .480, 106),
        ('11854132', 'small-block Chevrolet 262-400', 'solid roller (lash .020)', '2200-6200', 278, 286, 228, 236, .507, .525, 112)):
    fam = 'GM LS' if 'LS' in eng else 'Mopar Gen III Hemi' if 'Hemi' in eng else 'Ford small-block' if '5.0' in eng else 'GM small-block V8'
    cam(id='crane-' + pn, family=fam, engine=eng, cam='Crane ' + pn, part_no=pn, maker='Crane Cams', kind='aftermarket', cam_type=typ, adv_basis='advertised (Crane: "not taken at any consistent point")',
        adv_in=ai, adv_ex=ae, dur_basis=T050, dur_in=di, dur_ex=de, lift_in_in=li, lift_ex_in=le, lift_kind='valve', lsa=lsa, rpm_range=rpm, source='crane19', quality='B',
        tag="maker's catalogue (part number read from the layout; check before ordering)")
# ---------------- SBC / BBC / Hemi COMP etc ----------------
cam(id='comp-xr282hr', family='GM small-block V8', engine='small-block Chevrolet (roller block)', cam='Xtreme Energy XR282HR-10', part_no='12-432-8', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller',
    adv_basis='0.006 in tappet', adv_in=282, adv_ex=288, dur_basis=T050, dur_in=230, dur_ex=236, lift_in_in=.510, lift_ex_in=.520, lift_kind='valve (1.5)', rocker=1.5, lsa=110, icl=106,
    rpm_range='peak torque 3,900, power 6,100', source='comp_xr282', quality='A', tag='verified', note='9 inHg at 800, 11.5 at 1,000 rpm, no load (maker)')
cam(id='comp-xe274h', family='GM small-block V8', engine='small-block Chevrolet', cam='Xtreme Energy XE274H', part_no='12-246-3', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic flat tappet',
    adv_basis='advertised (COMP 0.006 in)', adv_in=274, adv_ex=286, dur_basis=T050, dur_in=230, dur_ex=236, lift_in_in=.490, lift_ex_in=.490, lift_kind='valve', lsa=110, rpm_range='1800-6000',
    source='audit2', quality='B', tag="maker's figures via retailer")
cam(id='comp-nhp218', family='GM small-block V8', engine='small-block Chevrolet', cam='Nitrous HP 218/230', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic flat tappet',
    adv_basis='0.006 in tappet', adv_in=262, adv_ex=280, dur_basis=T050, dur_in=218, dur_ex=230, seat_evo=78, seat_tag='given (EVO only, 0.006 in)', lsa=113, icl=108, source='audit2', quality='A', tag='verified')
cam(id='comp-288br6', family='GM small-block V8', engine='small-block Chevrolet', cam='288BR-6 drag', part_no='12-920-9', maker='COMP Cams', kind='aftermarket', cam_type='solid roller',
    adv_basis='advertised (COMP solid)', adv_in=288, adv_ex=300, dur_basis=T050, dur_in=260, dur_ex=264, lsa=106, source='audit2', quality='B', tag="maker's figures via retailer")
cam(id='comp-294rx8', family='GM big-block V8', engine='big-block Chevrolet 496', cam='294RX-8 circle track', part_no='11-851-9', maker='COMP Cams', kind='aftermarket', cam_type='solid roller',
    adv_basis='advertised (COMP solid)', adv_in=294, adv_ex=303, dur_basis=T050, dur_in=261, dur_ex=270, lift_in_in=.734, lift_ex_in=.737, lift_kind='valve', lsa=108, source='el_lst', quality='B', tag='verified (article)',
    note='lash .020/.022; 707 hp at 6,400 rpm on a 496')
cam(id='edl-7102', family='GM small-block V8', engine='small-block Chevrolet 262-400', cam='Performer RPM', part_no='7102', maker='Edelbrock', kind='aftermarket', cam_type='hydraulic flat tappet', adv_basis='0.006 in lift (Edelbrock)',
    adv_in=308, adv_ex=318, dur_basis=T050, dur_in=234, dur_ex=244, ev_basis=T050, ivo=10, ivc=44, evo=59, evc=5, ev_tag='given', lift_in_in=.488, lift_ex_in=.510, lift_kind='valve', rocker=1.5, lsa=112, icl=107,
    rpm_range='1500-6500', source='edl_7102', quality='A', tag='verified')
cam(id='edl-2162', family='GM big-block V8', engine='big-block Chevrolet 396-454', cam='Performer-Plus', part_no='2162', maker='Edelbrock', kind='aftermarket', cam_type='hydraulic flat tappet', adv_basis='0.006 in lift (Edelbrock)',
    adv_in=292, adv_ex=302, dur_basis=T050, dur_in=218, dur_ex=228, ev_basis=T050, ivo=0, ivc=38, evo=53, evc=-5, ev_tag='given', lift_in_in=.500, lift_ex_in=.500, lift_kind='valve', lsa=114, icl=109,
    rpm_range='idle-5500', source='edl_2162', quality='A', tag='verified')
cam(id='clay-h264', family='GM small-block V8', engine='small-block Chevrolet (rams horn manifolds)', cam='H-264-0-B', part_no='H-264-0-B', maker='Clay Smith', kind='aftermarket', cam_type='hydraulic flat tappet',
    dur_basis=T050, dur_in=214, dur_ex=214, lift_in_in=.427, lift_ex_in=.427, lift_kind='valve', lsa=110, source='clay_h264', quality='A', tag='verified', note="'15-16 in of vacuum' (rpm not stated); 110 printed as lobe center")
cam(id='comp-274wi16', family='Mopar Gen III Hemi', engine='5.7 / 6.4 Hemi with VVT (2010 on)', cam='XFI 274WI16', part_no='201-428-17', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller (phaser, limiter kit)',
    adv_basis='0.006 in tappet', adv_in=274, adv_ex=287, dur_basis=T050, dur_in=226, dur_ex=234, seat_ivo=21, seat_ivc=73, seat_evo=80, seat_evc=26, seat_tag='given (0.006 in)', lift_in_in=.619, lift_ex_in=.612,
    lift_kind='valve', lsa=116, icl=119, vvt='phaser limiter kit 5760/5761', rpm_range='2400-7400', source='comp_hemi', quality='A', tag='verified',
    note='seat events give ICL (73-21+180)/2 = 116 at seat; card ICL 119 is the installed position with phaser parked')
cam(id='tsp-hemi-s3', family='Mopar Gen III Hemi', engine='5.7 Hemi', cam='Texas Speed stage 3 NA', maker='Texas Speed & Performance', kind='aftermarket', cam_type='hydraulic roller',
    dur_basis=T050, dur_in=223, dur_ex=232, lift_in_in=.582, lift_ex_in=.582, lift_kind='valve', lsa=113, icl=110, source='f8020_57', quality='C', tag='secondary (vendor article)', note='ground 113+3')
cam(id='comp-hemi-s2', family='Mopar Gen III Hemi', engine='6.4 Hemi', cam='COMP Stage 2 master kit', maker='COMP Cams', kind='aftermarket', cam_type='hydraulic roller',
    adv_basis='0.006 in tappet (as article example)', adv_in=272, adv_ex=280, dur_basis=T050, dur_in=222, dur_ex=230, lift_in_in=.599, lift_ex_in=.604, lift_kind='valve', lsa=115, source='f8020_64', quality='C', tag='secondary (vendor article)')
# ---------------- Harley ----------------
for pn, g, ivo, ivc, evo, evc, di, de, li, le, icl, ecl, ov, rpm in (
        ('1340', '405 Gen1', 4, 24, 36, 11, 200, 205, .395, .405, 103, 108, 7, '1750-5250'), ('1343', '465 Gen1', 4, 23, 50, 6, 207, 236, .445, .465, 99.5, 112, 10, '1850-5700'),
        ('1350', '472 Gen1', 8, 25, 50.7, 7.75, 213, 238, .468, .472, 98.5, 111.5, 16, '2050-5900'), ('1354', '487 Gen1', 20.5, 37, 44, 17.5, 237, 241.5, .478, .487, 98.5, 103.25, 38, '2350-6100'),
        ('1349', '508 Gen2', 20.5, 37, 44, 17.5, 237, 241.5, .508, .511, 98.5, 103.25, 38, '2350-6100'), ('1346', '521 Gen2', 17, 34, 51.5, 11.5, 231, 243, .518, .521, 98.5, 110, 28.5, '2150-6000'),
        ('1351', '538 Gen2', 20.5, 38.5, 48, 18, 239, 246, .538, .542, 99, 105, 38, '2350-6250'), ('1348', '592 Big Nasty', 20, 34, 68, 16, 234, 264, .578, .592, 97, 116, 36, '2750-6350'),
        ('1352', '618 Race', 20, 42, 70, 19, 244, 268, .608, .618, 102, 118, 39, '3100-6800')):
    cam(id='feuling-' + pn, family='Harley M8', engine='Milwaukee-Eight (2017 on)', cam='Feuling ' + g, part_no=pn, maker='Feuling', kind='aftermarket', cam_type='hydraulic roller (pushrod, single cam)',
        dur_basis='0.050 in (Feuling)', dur_in=di, dur_ex=de, ev_basis='0.050 in (Feuling)', ivo=ivo, ivc=ivc, evo=evo, evc=evc, ev_tag='given', lift_in_in=li, lift_ex_in=le, lift_kind='valve',
        icl=icl, lsa=(icl + ecl) / 2, rpm_range=rpm, source='feuling', quality='A', tag='verified',
        note='Feuling overlap %s; lobe CL %s / %s' % (ov, icl, ecl) + ('; printed events give overlap 15 and exhaust 227 deg, not the printed 7 and 205: one printed figure is wrong' if pn == '1340' else ''))
for g, ivo, ivc, evo, evc, di, de, li, le, icl, ecl, rpm in (('525', 4, 42, 51, 5, 226, 236, .525, .535, 109, 113, '1750-5500'), ('574', 15, 45, 61, 14, 240, 255, .574, .574, 105, 113.5, '2100-6150'),
                                                             ('594', 19, 56, 64, 16, 255, 260, .594, .604, 108.5, 114, '2200-6250')):
    cam(id='feuling-tc-' + g, family='Harley Twin Cam', engine='Twin Cam (1999-2017)', cam='Feuling ' + g, maker='Feuling', kind='aftermarket', cam_type='hydraulic roller (pushrod)',
        dur_basis='0.050 in (Feuling)', dur_in=di, dur_ex=de, ev_basis='0.050 in (Feuling)', ivo=ivo, ivc=ivc, evo=evo, evc=evc, ev_tag='given', lift_in_in=li, lift_ex_in=le, lift_kind='valve',
        icl=icl, lsa=(icl + ecl) / 2, rpm_range=rpm, source='feuling', quality='A', tag='verified')
for g, ivo, ivc, evo, evc, di, de, li, icl, ecl, note in (('475', 2, 34, 36, 4, 216, 220, .475, 106, 106, 'bolt-in stock replacement for Twin Cam; timing like 1999-2003 EFI'),
                                                          ('509', 18, 18, 46, 11, 216, 237, .509, 90, 107.5, 'idle-4500'), ('551', 17, 19, 41, 17, 216, 238, .550, 91, 102, 'strongest idle-4000'),
                                                          ('570', 20, 40, 55, 20, 240, 255, .570, 100, 107.5, '3200-5700'), ('585', 20, 45, 60, 20, 245, 260, .585, 102.5, 110, ''),
                                                          ('625', 20, 55, 60, 20, 255, 260, .625, 107.5, 110, '3000-6000'), ('640', 25, 60, 65, 25, 265, 270, .640, 107.5, 110, '3000-6000')):
    cam(id='ss-tc-' + g, family='Harley Twin Cam', engine='Big Twin 1999 on (Twin Cam)', cam='S&S ' + g, maker='S&S Cycle', kind='aftermarket', cam_type='hydraulic roller (pushrod)',
        dur_basis='not stated (H-D aftermarket convention 0.053 in)', dur_in=di, dur_ex=de, ev_basis='not stated (H-D aftermarket convention 0.053 in)', ivo=ivo, ivc=ivc, evo=evo, evc=evc, ev_tag='given',
        lift_in_in=li, lift_ex_in=li, lift_kind='valve', icl=icl, lsa=(icl + ecl) / 2, source='ss_specs', quality='A', tag='verified', note=note)
for pn, g, ivo, ivc, evo, evc, di, de, li, le, icl, ecl in (('413-905', 'RS 525', 12, 36, 18, 13, 210, 229, .475, .525, 92, 104), ('413-933', 'RS 587', 19, 43, 35, 11, 234, 234, .590, .590, 98, 106),
                                                            ('413-907', 'RS 527', 18, 42, 36, 12, 234, 234, .525, .525, 100, 106), ('413-928', 'RS 627', 30, 61, 50, 27, 260, 268, .625, .600, 100, 107),
                                                            ('413-945', 'RS 687', 35, 67, 63, 31, 278, 278, .689, .689, 102, 110)):
    cam(id='redshift-' + pn, family='Harley Twin Cam', engine='Twin Cam 2007 on', cam='Red Shift ' + g, part_no=pn, maker='Red Shift (Zippers)', kind='aftermarket', cam_type='hydraulic roller (pushrod)',
        dur_basis='0.053 in', dur_in=di, dur_ex=de, ev_basis='0.053 in (event labels inferred from order)', ivo=ivo, ivc=ivc, evo=evo, evc=evc, ev_tag='given (order inferred)', lift_in_in=li, lift_ex_in=le,
        lift_kind='valve', icl=icl, lsa=(icl + ecl) / 2, source='redshift', quality='B', tag='verified (labels inferred)',
        note='RS 525 events give 228 / 211, not the printed 210 / 229: the order of the four printed figures is uncertain' if g == 'RS 525' else '')
# ---------------- Kelford OHC aftermarket (Japanese family, 0.1 mm / 1 mm) ----------------
for k, eng, g, ai, ae, di, de, li, le, icl, ecl in (('kel-1-tx272', 'Mitsubishi 4G63 Evo 1-3', '1-TX272-L', 272, 272, 226, 226, 10.0, 10.0, 107, 115),
                                                    ('kel-1-tx258', 'Mitsubishi 4G63 Evo 1-3', '1-TX258', 258, 264, 208, 220, 10.5, 10.5, 107, 111),
                                                    ('kel-179a', 'Honda K20A / K24A i-VTEC', '179-A (VTEC high lobe)', 296, 292, 258, 248, 12.5, 11.15, None, 105),
                                                    ('kel-179b', 'Honda K20A / K24A i-VTEC', '179-B (VTEC high lobe)', 306, 302, 260, 244, 13.5, 12.2, None, 104),
                                                    ('kel-254a', 'Ford Zetec', '254-A', 262, 262, 224, 224, 9.9, 9.9, 106, 110)):
    cam(id=k, family=eng.split()[0] + ' ' + eng.split()[1], engine=eng, cam='Kelford ' + g, part_no=g.split()[0], maker='Kelford', kind='aftermarket', cam_type='OHC',
        adv_basis='0.1 mm valve' if k in ('kel-179a', 'kel-179b', 'kel-254a') else 'advertised (Kelford OHC convention 0.1 mm)', adv_in=ai, adv_ex=ae, dur_basis='1 mm valve', dur_in=di, dur_ex=de,
        lift_in_mm=li, lift_ex_mm=le, lift_kind='valve', icl=icl, lsa=(icl + ecl) / 2 if icl else None, source='kel20', quality='A', tag='verified',
        note='intake centreline variable (VTC); exhaust centreline %s' % ecl if not icl else '')


# ---------------- seat-to-0.050 offsets: per-maker statistics ----------------
# Rows with method 'catalogue half-difference' were computed by catalogue_offsets.py / kelford_offsets.py on the catalogue
# text (catalogues not in the repo); the Isky / Ford Racing / Enginetech rows from the tables named; 'card flank' rows
# from flank_offsets.csv. offset = degrees between the seat-basis event and the 0.050 in (or 1 mm) event, crank degrees.
OFFSET_STATS = [
 # maker, cam_type, adv_basis, to_basis, side, n, median, p10, p90, min, max, method, source
 ('Crane', 'hydraulic flat tappet', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 211, 28.0, 28.0, 35.0, 23.0, 41.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'hydraulic roller', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 241, 31.0, 27.0, 31.0, 21.0, 35.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'solid flat tappet', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 121, 18.0, 18.0, 31.0, 11.0, 37.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'solid roller', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 168, 18.0, 16.0, 25.0, 11.0, 27.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'OHC hydraulic roller follower', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 25, 20.0, 18.0, 24.0, 18.0, 24.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'OHC hydraulic follower', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 4, 23.5, 22.0, 26.0, 22.0, 26.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'OHC solid follower', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 6, 18.0, 18.0, 18.0, 18.0, 20.0, 'catalogue half-difference', 'crane19'),
 ('Crane', 'OHC solid roller follower', 'Crane advertised (point not stated)', '0.050 in tappet', 'ex', 4, 16.0, 16.0, 16.0, 16.0, 16.0, 'catalogue half-difference', 'crane19'),
 ('Kelford', 'pushrod, hydraulic (mostly flat tappet)', '0.006 in cam lift', '0.050 in cam lift', 'ex', 76, 25.0, 19.0, 27.0, 15.0, 32.0, 'catalogue half-difference', 'kel20'),
 ('Kelford', 'pushrod, hydraulic (AU Falcon)', '0.004 in cam lift', '0.050 in cam lift', 'ex', 4, 29.5, 29.5, 30.0, 29.5, 30.0, 'catalogue half-difference', 'kel20'),
 ('Kelford', 'pushrod (Ford Essex / other)', '0.010 in cam lift', '0.050 in cam lift', 'ex', 13, 28.0, 24.5, 33.5, 24.0, 34.0, 'catalogue half-difference', 'kel20'),
 ('Kelford', 'OHC (all Japanese, Ford, Mazda, BMW families; bucket, rocker and finger follower)', '0.1 mm valve', '1 mm valve', 'ex', 301, 20.0, 17.5, 23.0, 14.0, 29.0, 'catalogue half-difference', 'kel20'),
 ('Kelford', 'OHC Honda K20/K24 (roller rocker, VTEC)', '0.1 mm valve', '1 mm valve', 'ex', 12, 26.5, 21.0, 28.0, 20.0, 29.0, 'catalogue half-difference', 'kel20'),
 ('Kelford', 'OHC Honda B16/B18C (rocker, VTEC)', '0.1 mm valve', '1 mm valve', 'ex', 18, 21.0, 16.0, 22.0, 14.0, 25.0, 'catalogue half-difference', 'kel20'),
 ('Kelford', 'OHC Toyota 2JZ / 1JZ (bucket)', '0.1 mm valve', '1 mm valve', 'ex', 21, 19.0, None, None, None, None, 'catalogue half-difference (medians 19.0 and 19.0)', 'kel20'),
 ('Kelford', 'OHC Mitsubishi 4G63 (roller rocker, Evo 4-9)', '0.1 mm valve', '1 mm valve', 'ex', 42, 22.0, None, None, None, None, 'catalogue half-difference (each of the four Evo sections median 22.0)', 'kel20'),
 ('Kelford', 'OHC Nissan RB26DETT (bucket)', '0.1 mm valve', '1 mm valve', 'ex', 7, 19.0, None, None, None, None, 'catalogue half-difference', 'kel20'),
 ('Enginetech (own LS cams)', 'hydraulic roller (LS)', 'advertised (point not stated)', '0.050 in tappet', 'ex', 34, 25.0, None, None, 23.5, 28.0, 'catalogue half-difference', 'etech'),
 ('COMP Cams XFI (table reprinted by Enginetech)', 'hydraulic roller (LS)', '0.006 in tappet (COMP convention)', '0.050 in tappet', 'ex', 10, 26.5, None, None, 24.5, 26.5, 'table half-difference', 'etech'),
 ('Isky', 'hydraulic roller (LS) and SBC', 'Isky advertised (point not stated)', '0.050 in', 'ex', 21, 24.0, 21.5, 25.0, 21.5, 25.0, 'table half-difference', 'isky_ls'),
 ('Ford Racing', 'hydraulic roller (5.0 HO)', 'SAE (as printed)', '0.050 in tappet', 'ex', 5, 31.0, 30.0, 31.0, 30.0, 31.0, 'table half-difference', 'fr_cams'),
 ('Lingenfelter', 'hydraulic roller (LS)', '0.006 in tappet', '0.050 in tappet', 'ex', 3, 25.0, 25.0, 25.0, 25.0, 25.0, 'card half-difference', 'lpe_gt9'),
 ('Edelbrock', 'hydraulic roller and flat tappet (Performer RPM / Plus)', '0.006 in lift (as printed)', '0.050 in', 'ex', 4, 38.5, None, None, 37.0, 42.5, 'card half-difference (outlier: ramp-inclusive figures)', 'edl_7102'),
 ('Erson', 'card A (intake only, lifter type not stated)', '0.006 in tappet', '0.050 in tappet', 'in', 1, 31.0, None, None, 31.0, 31.0, 'card flank, given events (IVO 39 vs 8, IVC 73 vs 42)', 'el_erson'),
 ('GM', 'hydraulic roller LS3', '0.004 in tappet', '0.050 in tappet', 'ex', 1, 28.0, None, None, 28.0, 28.0, 'card flank, given events: EVO 66 vs 38 (half-difference 32; EVC flank 36)', 'gm_ls3'),
 ('COMP Cams', 'hydraulic roller LSR (3 cards)', '0.006 in tappet', '0.050 in tappet', 'ex', 3, 23.5, None, None, 23.5, 23.5, 'card flank: seat EVO given, 0.050 EVO from card ICL (half-difference 25; EVC flank 25.5)', 'comp_lsr235'),
]
# Recommended per-type conversion EVO_seat = EVO_0.050 + offset, by the basis the length rule is given in.
RECOMMEND = [
 ('hydraulic roller, pushrod (LS, LT, SBC/SBF roller, Hemi)', '0.006 in tappet (COMP / Lingenfelter / most modern cards)', 24, '23.5-26.5', 'COMP LSR card flanks 23.5 (3 cards); half-differences: COMP LSR and Lingenfelter 25, COMP XFI 26.5 (n = 16)'),
 ('hydraulic roller, pushrod', '0.004 in tappet (GM LS3 card) or Ford/Crane advertised', 28, '27-31', 'GM LS3 flank 28 (half-difference 32); Crane median 31 (p10 27); Ford Racing 31'),
 ('hydraulic flat tappet', '0.006 in tappet', 25, '19-27', 'Kelford median 25 (n = 76); COMP XE274H / Nitrous HP 22-25'),
 ('hydraulic flat tappet', 'Crane advertised / 0.004 in', 28, '28-35', 'Crane median 28 (n = 211); Kelford 0.004 in 29.5'),
 ('solid flat tappet', 'maker advertised (near the lash point)', 18, '16-31', 'Crane median 18 (n = 121); depends on lash; card value preferred'),
 ('solid roller', 'maker advertised (near the lash point)', 17, '15-25', 'Crane median 18 ex / 17 in (n = 168); COMP 294RX 16.5, 288BR 18'),
 ('OHC, events on 1 mm valve lift', '0.1 mm valve (Kelford advertised)', 20, '17.5-23', 'Kelford median 20 (n = 301); K20/K24 26.5'),
 ('OHC, events on 0.050 in', 'maker advertised', 20, '18-24', 'Crane OHC followers 16-23.5 (n = 39)'),
 ('Harley pushrod (0.053 in cards)', 'seat', None, '', 'no source gave Harley seat timing: keep the +27 estimate labelled, or ask for the card'),
]


# ---------------- idle vacuum ----------------
# cam, engine, displacement_ci, dur050_in, dur050_ex, lsa, overlap050 (given or derived), idle_rpm, vac_lo_inhg, vac_hi_inhg, conditions, source, quality, tag
VACUUM = [
 ('COMP XR282HR-10 (12-432-8)', 'small-block Chevrolet (displacement not stated)', None, 230, 236, 110, 13, 800, 9.0, 9.0, 'no load (maker)', 'comp_xr282', 'A', "maker's claim"),
 ('COMP XR282HR-10 (12-432-8)', 'small-block Chevrolet (displacement not stated)', None, 230, 236, 110, 13, 1000, 11.5, 11.5, 'no load (maker)', 'comp_xr282', 'A', "maker's claim"),
 ('Edelbrock 2215 Performer RPM', 'LS1 5.7 (346 ci), carburetted', 346, 220, 220, 111, -2, 1000, 12.0, 12.0, 'maker figure', 'edl_2215', 'A', "maker's claim"),
 ('Edelbrock 2216 Performer RPM', 'LS1 5.7 (346 ci), carburetted', 346, 230, 237, 110, 14, 1000, 10.0, 10.0, 'maker figure', 'edl_2215', 'A', "maker's claim"),
 ('Clay Smith H-264-0-B', 'small-block Chevrolet', None, 214, 214, 110, -6, None, 15.0, 16.0, 'rpm not stated (maker)', 'clay_h264', 'A', "maker's claim"),
 ('Summit 8708 (ground 113+3)', 'LS 5.3 (325 ci)', 325, 232, 242, 113, 11, 800, 8.0, 10.0, 'warm idle, 65-70 kPa absolute as logged; A/C on', 'ls1t_vac', 'C', 'owner report'),
 ('COMP Magnum 280H', 'small-block Chevrolet 355', 355, 230, 230, None, None, 600, 8.0, 8.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('COMP Xtreme Energy XE274H', 'small-block Chevrolet 331', 331, 230, 236, 110, 13, 850, 10.5, 13.0, '10.5 with standard rings, 13 with gapless rings', 'cf_vac', 'C', 'owner report'),
 ('COMP 294S solid', 'small-block Chevrolet', None, 248, None, None, None, 900, 9.0, 9.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('COMP 288R solid roller', 'small-block Chevrolet', None, 244, None, 110, None, 850, 14.0, 15.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('Crane solid roller 246/254', 'big-block Chevrolet 427', 427, 246, 254, 110, 30, 900, 9.0, 9.0, 'idle 800-1000', 'cf_vac', 'C', 'owner report'),
 ('Crane 138601 solid roller', 'big-block Chevrolet 427 (L88)', 427, 264, 270, 112, 43, 1200, 7.0, 7.5, "'slightly more than 7'", 'cf_vac', 'C', 'owner report'),
 ('COMP special grind (246 at 0.050, 298 adv)', 'small-block Chevrolet 406', 406, 246, None, None, None, 550, 16.0, 16.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('COMP Xtreme Energy 268', 'small-block Chevrolet', None, None, None, None, None, 800, 12.0, 12.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('COMP 268H', 'small-block Chevrolet 388', 388, None, None, 110, None, 700, 15.0, 17.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('Lunati 60112 roller', 'small-block Chevrolet 327', 327, None, None, None, None, 1300, 10.5, 10.5, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('Isky 270/280 Mega Cam (hydraulic)', 'small-block Chevrolet', None, None, None, 112, None, 650, 14.0, 16.0, 'owner report', 'cf_vac', 'C', 'owner report'),
 ('stock or mild cam, properly tuned', 'any', None, None, None, None, None, None, 15.0, 21.0, 'idle or faster, unloaded', 'olsen14', 'B', 'trade article'),
]

# ---------------- timing conventions by maker ----------------
CONVENTIONS = [
 ('COMP Cams', 'hydraulic: 0.006 in tappet lift (cards and product pages)', '0.050 in tappet', 'seat events on cards at 0.006 in; ICL from the card', 'comp_14645611', 'A'),
 ('Lingenfelter (LPE)', '0.006 in tappet', '0.050 in tappet (events)', 'cards give 0.050 in events and both durations', 'lpe_gt9', 'A'),
 ('Crane Cams', "advertised 'not taken at any consistent point of lifter rise'", '0.050 in lifter rise (events for degreeing)', 'valve lift = lobe lift x rocker ratio; centreline is a reference only (asymmetric lobes)', 'crane_m', 'A'),
 ('Ford Racing', "'SAE' advertised (lift point not printed)", '0.050 in tappet (events)', 'LSA = average of the printed lobe centres', 'fr_cams', 'A'),
 ('GM (LS3 briefing)', '0.004 in (seat events and duration)', '0.050 in (events)', 'GM centrelines are not the 0.050 in midpoints', 'gm_ls3', 'A'),
 ('Kelford Cams', 'pushrod: 0.006 in cam lift (most tables), 0.004 in (AU Falcon), 0.010 in (some); OHC: 0.1 mm valve lift', 'pushrod: 0.050 in cam lift; OHC: 1 mm valve lift', 'OEM reference rows given on the same bases', 'kel20', 'A'),
 ('Edelbrock', "'0.006 in lift' and '0.050 in lift'", '0.050 in (events)', 'its 0.006 in durations run 74-85 deg longer than 0.050 in, against about 50 for COMP: not comparable', 'edl_7102', 'A'),
 ('Erson / most makers (article)', "'most manufacturers use a lobe lift spec of 0.004 or 0.006 inch'", '0.050 in tappet', '', 'el_erson', 'B'),
 ('Isky', 'advertised (point not printed on the LS sheet)', '0.050 in', '', 'isky_ls', 'B'),
 ('Feuling (Harley)', 'not given', '0.050 in (events and duration)', '', 'feuling', 'A'),
 ("Red Shift / Zipper's (Harley)", 'not given', '0.053 in (duration)', 'TDC lift and total lift at the valve', 'redshift', 'A'),
 ('S&S Cycle (Harley)', 'not printed', 'not printed (events and durations agree with each other)', '', 'ss_specs', 'B'),
 ('Ducati (999RS manual page)', 'timing check at 5 mm valve lift with 0 clearance (as the page reads)', '', 'DVT overlap is quoted at 1 mm valve lift', 'duc999rs', 'B'),
 ('BMW (training manuals)', "'opening period' (lift point not stated)", '', 'VANOS ranges in crank degrees of spread', 'pv', 'A'),
 ('Mitsubishi / Porsche / FIA forms', 'events given, lift point not stated', '', '', 'pv', 'B'),
]


def num(x):
    return isinstance(x, (int, float))


def derive(r):
    """Fill derived columns; each derived value is marked in ev_tag / seat_tag."""
    for s in ('in', 'ex'):
        if num(r.get('lift_%s_in' % s)) and not num(r.get('lift_%s_mm' % s)):
            r['lift_%s_mm' % s] = round(r['lift_%s_in' % s] * IN2MM, 2)
        elif num(r.get('lift_%s_mm' % s)) and not num(r.get('lift_%s_in' % s)):
            r['lift_%s_in' % s] = round(r['lift_%s_mm' % s] / IN2MM, 3)
    di, de, lsa, icl = r.get('dur_in'), r.get('dur_ex'), r.get('lsa'), r.get('icl')
    if not num(r.get('evo')) and num(di) and num(de) and num(lsa) and num(icl):
        ecl = 2 * lsa - icl
        r.update(ivo=di / 2 - icl, ivc=icl + di / 2 - 180, evo=ecl + de / 2 - 180, evc=de / 2 - ecl, ev_basis=r.get('dur_basis'),
                 ev_tag='derived: symmetric lobes about ICL %s / ECL %s (= 2 x LSA - ICL)' % (icl, ecl))
    if num(r.get('ivo')) and num(r.get('evc')):
        r['overlap_dur_basis'] = r['ivo'] + r['evc']
    elif num(di) and num(de) and num(lsa):
        r['overlap_dur_basis'] = (di + de) / 2 - 2 * lsa       # independent of advance: (di+de)/2 - (ICL+ECL)
    ai, ae = r.get('adv_in'), r.get('adv_ex')
    comparable = 'opening period' not in r.get('adv_basis', '') and 'Edelbrock' not in r.get('adv_basis', '')   # Edelbrock 0.006 figures are ramp-inclusive
    if not num(r.get('seat_evo')) and num(ai) and num(ae) and num(lsa) and num(icl) and comparable:
        ecl = 2 * lsa - icl
        r.update(seat_ivo=ai / 2 - icl, seat_ivc=icl + ai / 2 - 180, seat_evo=ecl + ae / 2 - 180, seat_evc=ae / 2 - ecl, seat_tag='derived: symmetric lobes about the 0.050 in centrelines')
    if num(r.get('seat_ivo')) and num(r.get('seat_evc')):
        r['overlap_seat'] = r['seat_ivo'] + r['seat_evc']
    elif num(ai) and num(ae) and num(lsa) and comparable:
        r['overlap_seat'] = (ai + ae) / 2 - 2 * lsa
    for k in list(r):
        if isinstance(r[k], float):
            r[k] = round(r[k], 3)
    return r


def flank_offsets(rows):
    """Cards that give both seat and 0.050 in events (or seat events plus a 0.050 in centreline): opening and closing flank
    offsets, against the symmetric half-duration estimate."""
    out = []
    for r in rows:
        if not (num(r.get('seat_evo')) and num(r.get('evo')) and num(r.get('adv_ex')) and num(r.get('dur_ex'))):
            continue
        half = (r['adv_ex'] - r['dur_ex']) / 2
        if str(r.get('seat_tag', '')).startswith('derived'):
            continue
        check = 'events given on both bases'
        if str(r.get('ev_tag', '')).startswith('derived'):
            # 0.050 in events were rebuilt from the card's ICL; that is only valid if the seat events sit on the same centreline
            if num(r.get('seat_ivo')) and num(r.get('seat_ivc')):
                seat_icl = (r['seat_ivc'] + 180 - r['seat_ivo']) / 2
                check = 'seat-event centreline %.1f vs card ICL %s' % (seat_icl, r['icl'])
                if abs(seat_icl - r['icl']) > 2:
                    check += ': INCONSISTENT (card ICL is an installed/phaser position), excluded'
            else:
                check = '0.050 in events rebuilt from card ICL (seat ICL not checkable)'
        out.append(dict(cam=r['id'], adv_basis=r['adv_basis'], check=check, half_dur_diff_ex=half,
                        evo_offset=r['seat_evo'] - r['evo'], evc_offset=(r['seat_evc'] - r['evc']) if num(r.get('seat_evc')) else '',
                        ivo_offset=(r['seat_ivo'] - r['ivo']) if num(r.get('seat_ivo')) else '', ivc_offset=(r['seat_ivc'] - r['ivc']) if num(r.get('seat_ivc')) else ''))
    return out


def main():
    rows = [derive(dict(r)) for r in ROWS]
    ids = [r['id'] for r in rows]
    assert len(ids) == len(set(ids)), 'duplicate ids'
    with open(os.path.join(OUT, 'cams.csv'), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=F + ['source_title', 'source_url'], extrasaction='ignore', lineterminator='\n')
        w.writeheader()
        for r in rows:
            s = SOURCES[r['source']]
            r['source_title'] = '%s, %s%s' % (s[0], s[1], (', %s' % s[2]) if s[2] else '')
            r['source_url'] = s[3]
            w.writerow({k: ('' if r.get(k) is None else r.get(k, '')) for k in F + ['source_title', 'source_url']})
    fl = flank_offsets(rows)
    with open(os.path.join(HERE, 'flank_offsets.csv'), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(fl[0].keys()), lineterminator='\n'); w.writeheader(); w.writerows(fl)
    with open(os.path.join(OUT, 'seat_vs_050_offsets.csv'), 'w', newline='') as fh:
        w = csv.writer(fh, lineterminator='\n')
        w.writerow(['maker', 'cam_type', 'seat_basis', 'to_basis', 'side', 'n', 'median_deg', 'p10_deg', 'p90_deg', 'min_deg', 'max_deg', 'method', 'source_title', 'source_url'])
        for t in OFFSET_STATS:
            src = SOURCES[t[-1]]
            w.writerow(['' if v is None else v for v in t[:-1]] + ['%s, %s' % (src[0], src[1]), src[3]])
        w.writerow([])
        w.writerow(['RECOMMENDED', 'cam_type', 'seat_basis', '', '', '', 'offset_deg', '', '', 'range_deg', '', 'basis_of_recommendation', '', ''])
        for t in RECOMMEND:
            w.writerow(['recommended', t[0], t[1], '', 'ex', '', '' if t[2] is None else t[2], '', '', t[3], '', t[4], '', ''])
    with open(os.path.join(OUT, 'idle_vacuum.csv'), 'w', newline='') as fh:
        w = csv.writer(fh, lineterminator='\n')
        w.writerow(['cam', 'engine', 'displacement_ci', 'displacement_l', 'dur050_in', 'dur050_ex', 'lsa', 'overlap050_deg', 'idle_rpm', 'vac_lo_inhg', 'vac_hi_inhg',
                    'vac_lo_kpa', 'vac_hi_kpa', 'conditions', 'quality', 'tag', 'source_title', 'source_url'])
        for v in VACUUM:
            src = SOURCES[v[11]]
            ci = v[2]
            w.writerow([v[0], v[1], ci or '', round(ci * 0.016387, 2) if ci else '', *['' if x is None else x for x in v[3:10]],
                        round(v[8] * 3.38639, 1), round(v[9] * 3.38639, 1), v[10], v[12], v[13], '%s, %s' % (src[0], src[1]), src[3]])
    with open(os.path.join(OUT, 'conventions.csv'), 'w', newline='') as fh:
        w = csv.writer(fh, lineterminator='\n')
        w.writerow(['maker', 'seat_or_advertised_basis', 'event_basis', 'note', 'quality', 'source_title', 'source_url'])
        for c in CONVENTIONS:
            src = SOURCES[c[4]]
            w.writerow([c[0], c[1], c[2], c[3], c[5], '%s, %s' % (src[0], src[1]), src[3]])
    print('cams:', len(rows), ' stock/factory:', sum(r['kind'] != 'aftermarket' for r in rows), ' aftermarket:', sum(r['kind'] == 'aftermarket' for r in rows))
    print('cards with both event sets:', len(fl))
    for f in fl:
        print('  ', f)


if __name__ == '__main__':
    main()
