// Applies the preset corrections of docs/RESEARCH_PRESETS_2026-11-23.md (passes 1 and 2) to web/index.html, as listed in
// docs/CORRECTIONS_2026-11-23.md item 1. Deterministic, re-runnable and idempotent, in the style of apply.js: each preset
// is one source line found by its name. Every value is taken from validation/preset-data/presets_verified.json, and its
// sources are written to the line as fixSrc (URLs) beside a plain-words fix note, so the page's vehicle note can cite them.
// Rule (CORRECTIONS item 1): high-confidence values are applied; a medium-confidence value only when the brief shows two
// agreeing sources, and then its note says "medium confidence". Idle speeds are applied wherever a warm idle is sourced
// (owner's request: 33+ values), the medium ones labelled so; low-confidence values are not applied.
//   node tools/validation/presets/apply_corrections.js [--check]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..'), PAGE = path.join(ROOT, 'web', 'index.html');
const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'validation', 'preset-data', 'presets_verified.json'), 'utf8'));
const check = process.argv.includes('--check');
const lines = fs.readFileSync(PAGE, 'utf8').split('\n');
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const url = id => { const s = V.sources[id]; if (!s) throw new Error('no source ' + id); return /^https?:/.test(s.url) ? s.url.replace(/ /g, '%20') : ''; };   // a repo file (prior research) has no link
const byName = {};
lines.forEach((l, i) => { const m = l.match(/^\s*\{.*?name:'((?:[^'\\]|\\.)*)'/); if (m) (byName[m[1].replace(/\\'/g, "'")] = byName[m[1].replace(/\\'/g, "'")] || []).push(i); });

const HO = ['5.0 HO 302 V8 (1985 Mustang GT, carbureted roller-cam)', '1985 Ford Mustang GT 5.0 HO (4-bbl, roller cam)', '1986 Ford Mustang GT 5.0 HO (SEFI)',
  '1993 Ford Mustang SVT Cobra (5.0 GT-40)', '1994–95 Ford Mustang GT (5.0)', '1994–95 Ford Mustang SVT Cobra (5.0)'];
const C = [
  // ---- firing orders ----
  { names: HO, set: { eng: "'f351'" }, src: ['fordF50', 'fordB50', 'msd8455', 'elgin302'], fix: 'firing order 1-3-7-2-6-5-4-8, the 351W order the 5.0 HO hydraulic roller cam uses (was 1-5-4-2-6-3-7-8, the standard 302 order)' },
  { names: ['1UZ-FE 4.0 V8 VVT-i (LS 400, GS 400, SC 400)', '3UZ-FE 4.3 V8 (GS 430, LS 430, SC 430)', '1998–2000 Lexus GS 400 (1UZ-FE VVT-i)', '2001–05 Lexus GS 430 (3UZ-FE)'],
    set: { eng: "'toyuz'" }, src: ['haltech_1uz', 'toy_ncf2uz'], fix: 'firing order 1-8-4-3-6-5-7-2, the UZ order (was the UR order 1-8-7-3-6-5-4-2)' },
  // (workshop round 2026-11-24, pass 4) reverted: Ford's own owner's guides outweigh the two enthusiast sources
  { names: ['6.2 Boss SOHC V8 (Raptor, F-150, Super Duty)', '2010–14 Ford F-150 SVT Raptor (6.2 Boss)'], set: { eng: "'f351'", cr: 9.8 }, src: ['ford_om_f150_11', 'ford_om_f150_13a', 'ford_om_f550_12', 'f150hub62'], medium: true,
    fix: 'firing order 1-3-7-2-6-5-4-8: three Ford F-150 owner’s guides (2011 and two 2013 editions) give this order, one (the 2012 F-550 guide) gives 1-5-4-8-6-3-7-2, as do two enthusiast sources; confirm on the engine’s coil order before building. Compression 9.8:1 (all four guides)' },
  { names: ['2021+ Harley-Davidson Pan America 1250 (60° V-twin, Revolution Max)'], set: { eng: "'mv60o30'" }, src: ['mc_revmax'],
    fix: 'firing gaps 270-450° (was 300-420°): the 60° V with crankpins offset 30° fires like a 90° twin (derived: 360 − (60 + 30) = 270)' },
  // ---- displacement, bore and stroke ----
  { names: ['2018–20 Ford Mustang GT (Coyote 5.0)'], set: { cc: 5038, bore: 93.0, stroke: 92.7, red: 7500 }, bs: 'ford18eu', src: ['ford18eu', 'fordcoyref', 'wards18'],
    fix: '5,038 cc, 93.0 × 92.7 mm (3.661 × 3.650 in) and a 7,500 RPM limit for the Gen 3 Coyote (was 4,951 cc, the Gen 1/2 figure, and 7,400)' },
  { names: ['2021 Ford Mustang Mach 1 (Coyote 5.0)'], set: { bore: 93.0, stroke: 92.7 }, bs: 'ford18eu', src: ['ford18eu', 'fordcoyref'], fix: 'bore and stroke 93.0 × 92.7 mm (3.661 × 3.650 in) added' },
  { names: ['2011–14 Ford Mustang GT (Coyote 5.0)', '2013–14 Ford Mustang GT (Coyote 5.0)'], set: { bore: 92.2, stroke: 92.7 }, bs: 'fordcoyref', src: ['fordcoyref', 'fordA50NA'], fix: 'bore and stroke 92.2 × 92.7 mm (3.630 × 3.650 in) added' },
  { names: ['2020+ Chevrolet Corvette C8 Stingray (LT2)'], set: { cc: 6162, bore: 103.25, red: 6600 }, bs: 'gm_c8pre', src: ['gm_c8pre', 'sae_lt2', 'el_lt2'], medium: 'red',
    fix: '6,162 cc and a 103.25 mm (4.065 in) bore from GM (was 6,144 and 103.3); redline 6,600 (was 6,500): SAE and EngineLabs give 6,600, CorvSport 6,500, so the redline is medium confidence' },
  { names: ['LT2 6.2 V8 (Corvette C8 Stingray)'], set: { red: 6600 }, src: ['sae_lt2', 'el_lt2'], medium: true, fix: 'redline 6,600 (was 6,500): SAE and EngineLabs give 6,600, CorvSport 6,500' },
  { names: ['2016–19 Porsche 911 Carrera (991.2, 3.0 twin-turbo)'], set: { bore: 91.0, stroke: 76.4, cr: 10.0, red: 7500, hp: 370, tq: 331 }, bs: 'por_carT', src: ['por_carT', 'por_17car'],
    fix: 'bore and stroke 91.0 × 76.4 mm (3.583 × 3.008 in), 10.0:1, 7,500 RPM maximum, and the US rating 370 hp / 331 lb-ft (was 365 / 332, a PS figure converted)' },
  { names: ['2016–19 Porsche 911 Carrera S (991.2, 3.0 twin-turbo)'], set: { bore: 91.0, stroke: 76.4, red: 7500, hp: 420, tq: 368 }, bs: 'por_carT', src: ['por_carT', 'por_17car'],
    fix: 'bore and stroke 91.0 × 76.4 mm (3.583 × 3.008 in), 7,500 RPM maximum, and the US rating 420 hp / 368 lb-ft (was 414 / 369)' },
  { names: ['2017–19 Porsche 911 Carrera GTS (991.2, 3.0 twin-turbo)'], set: { bore: 91.0, stroke: 76.4, red: 7500 }, bs: 'por_carT', src: ['por_carT', 'por_17car'],
    fix: 'bore and stroke 91.0 × 76.4 mm (3.583 × 3.008 in); the 7,500 RPM maximum is carried over from the Carrera (same 9A2 engine; derived)' },
  { names: ['2010–15 Chevrolet Camaro SS manual (LS3)'], set: { bore: 103.25 }, src: ['psi_ls3', 'gm_c8pre'], fix: 'bore 103.25 mm (4.065 in) (was 103)' },
  { names: ['2012–21 Jeep Grand Cherokee SRT (6.4 Hemi)'], set: { bore: 103.9, stroke: 94.6, red: 6400 }, bs: 'stla13', src: ['stla13', 'stla20'], fix: 'bore and stroke 103.9 × 94.6 mm (4.091 × 3.724 in) and the 6,400 RPM limit added' },
  { names: ['2018–21 Jeep Grand Cherokee Trackhawk (6.2 SC Hemi)'], set: { bore: 103.9, stroke: 90.9 }, bs: 'stla20', src: ['stla20'], fix: 'bore and stroke 103.9 × 90.9 mm (4.091 × 3.579 in) added' },
  { names: ['2004 Subaru Outback 2.5i (EJ251 SOHC)'], set: { bore: 99.5, stroke: 79.0, cr: 10.0 }, bsUrl: 'https://www.manualsdir.com/manuals/151637/subaru-2005-outback.html?page=24', bsQ: 'maker data', src: [],
    fix: 'bore and stroke 99.5 × 79.0 mm (3.917 × 3.110 in) moved from this note into the engine fields (2005 owner’s manual, the second source)' },
  { names: ['1993–98 Toyota Supra (2JZ-GE, naturally aspirated)', '2JZ-GE 3.0 I6 (Supra NA, GS 300, IS 300)'], set: { bore: 86.0, stroke: 86.0 }, bs: 'toy_ncf97', src: ['toy_ncf97'], fix: 'bore and stroke 86 × 86 mm (3.386 × 3.386 in) added' },
  { names: ['4B11T 2.0 turbo I4 (Lancer Evolution X, Ralliart)', '2008–15 Mitsubishi Lancer Evolution X (4B11T, US)', '2009 Mitsubishi Lancer Evolution X FQ-400 (4B11T, UK)'], set: { bore: 86.0, stroke: 86.0, cr: 9.0 }, bs: 'mit_wsm_ex', src: ['mit_wsm_ex'],
    fix: 'bore and stroke 86 × 86 mm (3.386 × 3.386 in) and 9.0:1 added' },
  { names: ['1994–95 Mazda MX-5 Miata NA (1.8 BP-ZE)', '1996–97 Mazda MX-5 Miata NA (1.8 BP-ZE)'], set: { bore: 83.0, stroke: 85.0, cr: 9.0 }, bs: 'bofi_mx596', src: ['bofi_mx596'], fix: 'bore and stroke 83.0 × 85.0 mm (3.268 × 3.346 in) and 9.0:1 added' },
  // ---- redlines ----
  { names: ['Gen 2 Coyote 5.0 V8 (2015–17 Mustang GT)', '2015–17 Ford Mustang GT (Coyote 5.0)'], set: { red: 7000 }, src: ['fordcoyref'], fix: 'rev limit 7,000 RPM added (Ford Performance’s Coyote reference)' },
  { names: ['LS2 6.0 V8 (Corvette C6, GTO, TrailBlazer SS)', '2005–07 Chevrolet Corvette C6 (LS2)', '2005–06 Pontiac GTO (LS2)'], set: { red: 6600 }, src: ['gm_ls3tech', 'autospeed7'], fix: 'rev limit 6,600 RPM added (GM: the LS3’s limit is “the same as the LS2”)' },
  { names: ['5.7 Hemi V8 (Charger R/T, Challenger R/T)', '2011–23 Dodge Charger R/T (5.7 Hemi)'], set: { red: 5800 }, src: ['stla20'], fix: 'rev limit 5,800 RPM added (electronically limited)' },
  { names: ['6.4 Hemi 392 V8 (Scat Pack, SRT 392, Durango SRT, 392 crate)', '2018–24 Dodge Durango SRT 392 (6.4 Hemi)', '2023 Chrysler 300C (6.4 Hemi)'], set: { red: 6400 }, src: ['stla20', 'stla13'], fix: 'rev limit 6,400 RPM added' },
  { names: ['3.6 Pentastar V6 (Challenger, Charger, Wrangler, Ram)', '2011–23 Dodge Charger / Challenger SXT (3.6 Pentastar)'], set: { red: 6400 }, src: ['stla20'], fix: 'rev limit 6,400 RPM added' },
  { names: ['2001–02 BMW Z3 M Coupe / Roadster (S54, Europe)'], set: { red: 8000 }, src: ['bmw_st041'], fix: 'rev limit 8,000 RPM added (BMW training manual)' },
  { names: ['2009–11 Porsche 911 Carrera (997.2, 3.6 DFI)', '2009–12 Porsche 911 Carrera S / GTS (997.2, 3.8 DFI)'], set: { red: 7500 }, src: ['por_9a1sheet'], fix: 'fuel cut-off 7,500 RPM added (Porsche 9A1 data sheet)' },
];
// (workshop round 2026-11-24) passes 3 and 4: the fixed list make_p34.py wrote (values only where the preset had none)
const P34F = path.join(__dirname, 'p34_corrections.json');
const P34 = fs.existsSync(P34F) ? JSON.parse(fs.readFileSync(P34F, 'utf8')).fixes : [];
for (const f of P34) if (Object.keys(f.set).length) C.push({ names: [f.name], set: f.set, bs: f.bs || undefined, src: f.src.filter(id => V.sources[id]), fix: f.fix.join('; ') });
// warm idle, rpm: [names, value, source ids, confidence, plain range as the source gives it]
const IDLE = [
  [['2021–24 Aprilia RS 660 / Tuono 660 (270° parallel twin)', '2025+ Aprilia RS 660 (US 2026, Euro 5+, 270° parallel twin)'], 1400, ['repo_rs660'], 'high', '1,400 ± 100 (Aprilia 2020–24 owner’s and service manuals, as read in the 2026-10-30 RS 660 research; no 2025 manual found)'],
  [['B58 3.0 turbo I6 (GR Supra 3.0, 2021+)', 'B58B30M0 3.0 turbo I6 (340i, 440i, 540i, M240i, X3 M40i)', '2021+ Toyota GR Supra 3.0 (B58)', '2020 Toyota GR Supra 3.0 (B58, launch rating)',
    '2019+ BMW M340i G20 (B58B30O1)', '2016–19 BMW 340i / 440i F30/F32 (B58B30M0)', '2016–21 BMW M140i / M240i (B58B30M0, 340 PS)'], 660, ['bmw_st1853'], 'medium', '660 (stated for the B58TU; assumed for the other B58 versions)'],
  [['2JZ-GE 3.0 I6 (Supra NA, GS 300, IS 300)', '1993–98 Toyota Supra (2JZ-GE, naturally aspirated)'], 700, ['toy_rm97'], 'high', '700 ± 50'],
  [['2JZ-GTE 3.0 twin-turbo I6 (Supra Turbo, US)', '1993–98 Toyota Supra Turbo (2JZ-GTE)'], 650, ['toy_rm97'], 'high', '650 ± 50'],
  [['K20A2 2.0 i-VTEC (RSX Type-S, Euro Civic Type R)', '2002–04 Acura RSX Type-S (K20A2)', '2002–05 Honda Civic Si EP3 (K20A3)'], 700, ['arhq_rsx04'], 'medium', '700 ± 50 with no electrical load'],
  [['2006–07 Honda CBR1000RR Fireblade (inline-four)'], 1200, ['hon_om06cbr'], 'high', '1,200 ± 100 in neutral'],
  [['EJ257 2.5 turbo boxer (WRX STI, US)', '2004 Subaru Impreza WRX STI (EJ257)', '2015–21 Subaru WRX STI (EJ257)'], 700, ['wm_sti07'], 'medium', '700 ± 100, A/C off'],
  [['FA20 / 4U-GSE 2.0 boxer (86, BRZ, FR-S)', '2013–16 Toyota 86 / Subaru BRZ (FA20)', '2017–20 Toyota 86 / Subaru BRZ (FA20, 205 hp)'], 650, ['sub_brz12sm'], 'high', '650 ± 100 manual, 700 ± 100 automatic'],
  [['4G63T 2.0 turbo I4 (Lancer Evolution IX, Eclipse GSX)', '2006–07 Mitsubishi Lancer Evolution IX (4G63)', '1996–98 Mitsubishi Lancer Evolution IV (4G63T)', '1998–2001 Mitsubishi Lancer Evolution V / VI (4G63T)'], 850, ['mit_wsm_e8'], 'medium', '850 ± 100 (Evolution VIII manual)'],
  [['4B11T 2.0 turbo I4 (Lancer Evolution X, Ralliart)', '2008–15 Mitsubishi Lancer Evolution X (4B11T, US)', '2009 Mitsubishi Lancer Evolution X FQ-400 (4B11T, UK)'], 700, ['mit_wsm_ex'], 'high', '700 ± 100'],
  [['1994–95 Mazda MX-5 Miata NA (1.8 BP-ZE)', '1996–97 Mazda MX-5 Miata NA (1.8 BP-ZE)'], 850, ['wm_mx596', 'chrisar_mx594'], 'high', '850 ± 50 manual, 800 ± 50 automatic'],
  [['2009–11 Porsche 911 Carrera (997.2, 3.6 DFI)', '2009–12 Porsche 911 Carrera S / GTS (997.2, 3.8 DFI)'], 680, ['por_9a1sheet'], 'high', '680 ± 80 (3.6), 680 ± 40 (3.8)'],
  [['2002–04 Porsche 911 Carrera (996.2, 3.6)'], 700, ['wm_996_02'], 'medium', '700 ± 40'],
  [['M64/01 3.6 air-cooled flat-six (911 Carrera 964)', '1989–94 Porsche 911 Carrera 2/4 (964, 3.6 M64)'], 880, ['wm_964_90'], 'medium', '880 ± 40, warm'],
  [['2011–15 Kawasaki Ninja ZX-10R (inline-four)'], 1100, ['kaw_om13'], 'high', '1,050 to 1,150'],
  [['2015+ Yamaha YZF-R1 (crossplane inline-four)'], 1300, ['yam_om15r1m'], 'high', '1,200 to 1,400'],
];
// the page's quality labels (presetdata_ui's list): a maker's manual counts as maker data, an enthusiast site as an enthusiast reference
const STOCK = {}; for (const f of P34) if (f.stock) STOCK[f.name] = f;
for (const f of P34) if (f.idle) IDLE.push([[f.name], f.idle[0], [f.idle[1]], f.idle[2], f.idle[3]]);
const QUAL = id => { const q = V.sources[id].quality.replace(/ \(.*/, ''); return /^maker/.test(q) ? 'maker data' : /magazine/.test(q) ? 'magazine test' : q === 'reputable vendor' ? q : 'secondary: enthusiast reference'; };
const per = {};   // line index -> {set, fixes:[], src:Set, idle}
const at = n => { const a = byName[n]; if (!a || a.length !== 1) throw new Error('preset ' + n + (a ? ' on ' + a.length + ' lines' : ' not found')); return a[0]; };
for (const c of C) for (const n of c.names) { const i = at(n), p = per[i] = per[i] || { set: {}, fixes: [], src: new Set() };
  Object.assign(p.set, c.set); if (c.bs) { p.bsSrc = url(c.bs); p.bsQ = QUAL(c.bs); } if (c.bsUrl) { p.bsSrc = c.bsUrl; p.bsQ = c.bsQ; }
  p.fixes.push(c.fix + (c.medium === true ? ' (medium confidence)' : '')); c.src.forEach(s => url(s) && p.src.add(url(s))); }
for (const [names, v, src, conf, txt] of IDLE) for (const n of names) { const i = at(n), p = per[i] = per[i] || { set: {}, fixes: [], src: new Set() };
  p.idle = { v, src: url(src[0]), q: V.sources[src[0]].quality.replace(/ \(.*/, '') + (conf === 'medium' ? ', medium confidence' : ''), txt }; }
for (const n of Object.keys(STOCK)) { const i = at(n), p = per[i] = per[i] || { set: {}, fixes: [], src: new Set() }; p.stock = STOCK[n]; }
let changed = 0;
for (const i of Object.keys(per).map(Number).sort((a, b) => a - b)) {
  const p = per[i], old = lines[i]; let l = old;
  // drop what an earlier run wrote, then write it again (idempotent)
  l = l.replace(/,stockTxt:'(?:[^'\\]|\\.)*',stockSrc:\[[^\]]*\]/, '');
  l = l.replace(/,idle:\d+,idleSrc:'(?:[^'\\]|\\.)*',idleQ:'(?:[^'\\]|\\.)*',idleTxt:'(?:[^'\\]|\\.)*'/, '').replace(/,fix:'(?:[^'\\]|\\.)*',fixSrc:\[[^\]]*\]/, '');
  for (const [k, v] of Object.entries(p.set)) {
    const re = new RegExp('([{,]' + k + ':)[^,}]*');
    if (re.test(l)) l = l.replace(re, '$1' + v);
    else { const anchors = k === 'stroke' ? ['bore', 'cc'] : k === 'cr' ? ['stroke', 'bore', 'cc'] : ['cc'];
      let m = null; for (const a of anchors) { m = l.match(new RegExp('[{,]' + a + ':[^,}]*,')); if (m) break; }
      if (!m) throw new Error('no place for ' + k + ' on line ' + (i + 1)); l = l.replace(m[0], m[0] + k + ':' + v + ','); }
  }
  if (p.bsSrc) { const tag = "bsSrc:'" + esc(p.bsSrc) + "',bsQ:'" + esc(p.bsQ) + "'";
    if (/[{,]bsSrc:'/.test(l)) l = l.replace(/bsSrc:'(?:[^'\\]|\\.)*',bsQ:'(?:[^'\\]|\\.)*'/, tag); else l = l.replace(/([{,])src:/, '$1' + tag + ',src:'); }
  let add = '';
  if (p.idle) add += ",idle:" + p.idle.v + ",idleSrc:'" + esc(p.idle.src) + "',idleQ:'" + esc(p.idle.q) + "',idleTxt:'" + esc(p.idle.txt) + "'";
  if (p.stock) add += ",stockTxt:'" + esc(p.stock.stock.join('; ')) + "',stockSrc:[" + p.stock.src.filter(id => V.sources[id]).map(url).filter(Boolean).map(u => "'" + esc(u) + "'").join(',') + ']';
  if (p.fixes.length) add += ",fix:'" + esc(p.fixes.join('; ')) + "',fixSrc:[" + [...p.src].map(u => "'" + esc(u) + "'").join(',') + ']';
  if (/\}(,?)\s*$/.test(l)) l = l.replace(/\}(,?)\s*$/, add + '}$1');
  else l = l.replace(/([{,]ind:'[^']*')/, '$1' + add);   // an entry that goes on to a second source line
  if (l !== old) { changed++; if (check) console.log('WOULD CHANGE line ' + (i + 1)); lines[i] = l; }
}
if (!check && changed) fs.writeFileSync(PAGE, lines.join('\n'));
console.log((check ? '[check] ' : '') + changed + ' preset lines ' + (check ? 'would change' : 'changed') + ' of ' + Object.keys(per).length);
