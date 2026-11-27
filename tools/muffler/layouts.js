'use strict';
/* tools/muffler/layouts.js (muffler round one, item 3; docs/MUFFLER_1_2026-11-27.md section 3)

   A representative inside for each muffler type of the page's catalogue, scaled from the case size and the pipe, for when
   the maker does not publish the inside (no maker does). Every number says where it comes from: "patent" (the maker's own
   claim in a patent, quality B), "lab" (a measured lab copy of production hardware, A), "maker" (catalogue words or a
   stockist datasheet), "assumed" (not published; chosen and said). It is a REPRESENTATIVE LAYOUT, not the maker's.

   standIn(type, cs, d, o) -> { el (the transfer-matrix chain), parts [{what, L mm, ...}], src [[item, value, basis]], note,
   lim (Hz: the plane-wave limit), packLim (Hz, packed only) }
   cs: { shape 'round' | 'oval' | 'box', W, H (outside, m), L (body, m), D (the equivalent bore, m: round W; else from
   the cross-section area, as the page's wsndAutoSys: oval and box area W x H) }; d: the pipe bore (m); o: { M (pipe Mach),
   g (gas, for the tuning), pack (kg/m3), packModel, tune (Hz), helm (true) } */
const X = require('./model.js');
const IN = 0.0254, mm = x => Math.round(x * 1000 * 10) / 10, inch = x => Math.round(x / IN * 100) / 100;

/* the hole (passage) velocity amplitude for the orifice's level loss, from o.levelDb, the sound pressure level in the pipe
   at the muffler's inlet (dB re 20 uPa, rms): u = p / (rho c) in the pipe, times the pipe-to-case area ratio, over the passage's
   open fraction of the case (plane waves; ASSUMED uniform across the case) */
function holeV(o, d, D, Apass) { if (!(o.levelDb > 0)) return 0; const g = o.g, p = 20e-6 * Math.pow(10, o.levelDb / 20) * Math.SQRT2; return p / (g.rho * g.c) * X.area(d) / Apass; }
function caseOf(cs) { const D = cs.D || (cs.shape === 'round' ? cs.W : Math.sqrt(4 * cs.W * cs.H / Math.PI)); return Object.assign({}, cs, { D }); }

/* chambered / deflector (Flowmaster-type), flow order:
   1. inlet expansion chamber, 0.20 L: US 6,089,347 FIG. 3 has a 3 in (76 mm) expansion chamber in a 13-17 in (330-432 mm)
      case, 0.18-0.23 of the length (patent; the 0.20 is the middle).
   2. the deflector array ("power chamber"): partitions 1-9/16 in (39.7 mm) apart, the last 1-1/4 in (31.8 mm) before the
      collector (US 6,089,347 FIG. 4, patent); 3 gaps for a case of 300 mm (11.8 in) or more, 2 from 200 mm, else 1
      (assumed). Each partition is run as its passage (the nearest plane-wave equivalent of an angled divider stopping short
      of the walls): passage area 1.25 x the inlet pipe's (ASSUMED: no patent gives an opening; Flowmaster's packed patent
      US 5,892,186 keeps its passages at least the inlet's area), passage length the divider lip, 5/8 in (16 mm) (the middle of
      the 1/2-3/4 in, 13-19 mm, lips of US 4,574,914, patent), 16 gauge (1.52 mm) sheet (the catalogue's 16ga).
   3. the "resonant tuning chamber" (maker's words for the Delta Flow; US 6,089,347 has Helmholtz chambers about 5 in (127 mm)
      long, neck not given): a Helmholtz volume of 0.20 L of the case's section off the outlet chamber, neck a tube of half the
      pipe's bore tuned to o.tune (default 205 Hz, the band US 6,089,347 claims "more than 7 dB quieter" at; ASSUMED tuning).
   4. the outlet ("low-pressure") chamber: the rest. */
function chambered(cs, d, o) {
  const c = caseOf(cs), L = c.L, D = c.D, Ap = X.area(d), M = o.M || 0, Mc = M * Ap / X.area(D), t = 0.00152, lip = 0.016;
  // fit: the gap count by the case length, then fewer gaps, then a smaller (0.10 L) tuning chamber, then none, until the outlet
  // chamber keeps at least 30 mm (1.2 in) (ASSUMED order of giving way)
  const lA = 0.20 * L, all = [0.0397, 0.0397, 0.0318]; let nG = L >= 0.300 ? 3 : L >= 0.200 ? 2 : 1, fT = o.helm === false ? 0 : 0.20, gaps, arr, lC;
  const fit = () => { gaps = all.slice(3 - nG); arr = gaps.reduce((a, b) => a + b, 0) + (gaps.length + 1) * lip; lC = L - lA - arr - fT * L; return lC >= 0.03; };
  while (!fit()) { if (nG > 1 && nG > (L >= 0.200 ? 2 : 1)) nG--; else if (fT > 0.1) fT = 0.1; else if (fT > 0) fT = 0; else if (nG > 1) nG--; else return null; }
  const helm = fT > 0, lT = fT * L;
  const Apass = 1.25 * Ap, els = [X.step(d, D, { M }), X.duct(lA, D, { M: Mc })], parts = [{ what: 'inlet expansion chamber', L: lA }], vh = holeV(o, d, D, Apass);
  for (let i = 0; i <= gaps.length; i++) { els.push(X.orifice(D, Apass, t, { M: Mc, lPath: lip, vh })); parts.push({ what: 'partition passage ' + (i + 1), L: lip, area: Apass });
    if (i < gaps.length) { els.push(X.duct(gaps[i], D, { M: Mc })); parts.push({ what: 'between partitions', L: gaps[i] }); } }
  let helmTxt = null;
  if (helm) { const g = o.g, V = X.area(D) * lT, dn = d / 2, f0 = o.tune || 205, Sn = X.area(dn), le = g.c * g.c * Sn / ((2 * Math.PI * f0) ** 2 * V), ln = Math.max(0.005, le - 0.85 * dn);
    els.push(X.duct(lC / 2, D, { M: Mc }), X.shunt(X.helmholtzY(V, dn, ln)), X.duct(lC / 2, D, { M: Mc }));
    parts.push({ what: 'outlet chamber, first half', L: lC / 2 }, { what: 'tuning chamber (Helmholtz, off the outlet chamber)', L: lT, neck_d: dn, neck_L: ln, f0 }, { what: 'outlet chamber, second half', L: lC / 2 });
    helmTxt = 'tuning chamber ' + mm(V * 1e6 / 1000) / 1 + ' cm3 on a ' + mm(dn) + ' mm (' + inch(dn) + ' in) x ' + mm(ln) + ' mm (' + inch(ln) + ' in) neck, ' + f0 + ' Hz at ' + Math.round(g.tC) + ' C'; }
  else { els.push(X.duct(lC, D, { M: Mc })); parts.push({ what: 'outlet chamber', L: lC }); }
  els.push(X.step(D, d, { M }));
  return { el: X.chain(els), parts, kind: 'chambered', helmTxt,
    src: [['inlet chamber 0.20 of the case', 'US 6,089,347 FIG. 3: 3 in in 13-17 in', 'patent'], ['partition spacing 39.7 / 31.8 mm (1-9/16 / 1-1/4 in)', 'US 6,089,347 FIG. 4', 'patent'],
      ['passage area 1.25 x the pipe', 'no opening published; at least the inlet area as US 5,892,186', 'assumed'], ['passage length 16 mm (5/8 in)', 'divider lips 1/2-3/4 in, US 4,574,914', 'patent'],
      ['tuning chamber 0.20 of the case, tuned to ' + (o.tune || 205) + ' Hz', 'Helmholtz chambers about 5 in (US 6,089,347); "resonant tuning chamber" (maker); the tuning is assumed', 'assumed'],
      ['16 gauge (1.52 mm) partitions', 'catalogue: 16ga aluminized', 'maker']] };
}
/* turbo-style three-pass with the proportions of C05 (Selamet et al. 1999, a lab copy of a production three-pass), as the
   page's sndMuf3: left end chamber 0.168 L, right 0.247 L, two 12.7 mm (0.5 in) baffles, the centre cavity the rest; tubes the
   pipe's bore (at most half the shell area for three), 0.8 mm wall, 4.5 % open, 2.34 mm holes, 8.5 % of the cavity unperforated
   at each end (lab); that a catalogue turbo has these proportions is assumed */
function turbo(cs, d, o) {
  const c = caseOf(cs), L = c.L, D = c.D, tb = 0.0127, lE = 0.168 * L, rE = 0.247 * L, Lc = L - lE - rE - 2 * tb; if (!(Lc > 0.06)) return null;
  const dt = Math.min(d, Math.sqrt(0.5 / 3) * D), dO = dt + 0.0016, pl = 0.085 * Lc;
  const el = X.threePass({ d: dt, dO, D, L: Lc - 2 * pl, l0: pl, l1: pl, tb, lE, rE, sigma: 0.045, dh: 0.00234, t: 0.0008, M: (o.M || 0) * X.area(d) / X.area(dt) });
  const els = [], wrap = Math.abs(dt - d) > 1e-6; if (wrap) els.push(X.step(d, dt, { M: o.M })); els.push(el); if (wrap) els.push(X.step(dt, d, { M: o.M }));
  return { el: X.chain(els), kind: 'turbo', parts: [{ what: 'left end chamber', L: lE }, { what: 'centre cavity', L: Lc }, { what: 'right end chamber', L: rE }],
    src: [['proportions and perforate', 'C05, Selamet, Easwaran and Falkowski 1999 (a lab copy of a production three-pass)', 'lab'], ['that the catalogue part has them', 'not published', 'assumed']] };
}
/* packed straight-through families (the page's MF_FAM cores): straight 25 % / 3 mm / 1.2 mm (stock exhaust tube, maker);
   glasspack 3 % / 2.97 mm / 1.0 mm (production louvre, lab); motorcycle 20 % / 3.2 mm / 1.0 mm (a race can core, lab);
   packing 100 kg/m3 (6.2 lb/ft3) texturized glass roving with the page's roving fit (ASSUMED density: no maker publishes
   its fill; lab cans use 100-200 kg/m3), resistivity hot by the 0.6 law; the core the pipe's bore, through the whole case */
const FAM = { straight: [0.25, 0.003, 0.0012, 'maker'], glasspack: [0.03, 0.00297, 0.001, 'lab'], moto: [0.20, 0.0032, 0.001, 'lab'] };
function packed(cs, d, o, fam) {
  const c = caseOf(cs), [sig, dh, tw, basis] = FAM[fam], rho = o.pack != null ? o.pack : 100, g = o.g;
  const pk = rho > 0 ? { sigma: X.resistivity('roving', rho, g.tC), model: o.packModel || 'roving' } : null, dO = d + 2 * tw;
  const spec = { d, dO, D: c.D, L: c.L, sigma: sig, dh, t: tw, M: o.M || 0, pack: pk };
  return { el: X.chain([X.perforated(spec)]), kind: fam, packLim: pk ? X.packedLimit(g, spec) : null, parts: [{ what: 'perforated core through a packed shell', L: c.L }],
    src: [['core ' + sig * 100 + ' % open, ' + dh * 1000 + ' mm holes, ' + tw * 1000 + ' mm wall', fam + ' family (the page\'s MF_FAM)', basis], ['packing ' + rho + ' kg/m3 roving', 'no maker publishes its fill', 'assumed']] };
}
/* Spintech-style spiral sound trap: no dimension is published. Nearest plane-wave equivalent (ASSUMED in every number): two
   traps in series, each a chamber of half the case entered and left through gaps whose total area is 1.1 x the inlet's (the
   gap rule of US 8,104,572, an individual inventor's spin-muffler patent, not shown to be Spintech's), gap length the 16 ga
   sheet plus the trap's lip 16 mm */
function spiral(cs, d, o) {
  const c = caseOf(cs), D = c.D, L = c.L, M = o.M || 0, Mc = M * X.area(d) / X.area(D), Ag = 1.1 * X.area(d), h = (L - 3 * 0.016) / 2, vh = holeV(o, d, D, Ag); if (!(h > 0.03)) return null;
  const gap = () => X.orifice(D, Ag, 0.0015, { M: Mc, lPath: 0.016, vh });
  return { el: X.chain([X.step(d, D, { M }), gap(), X.duct(h, D, { M: Mc }), gap(), X.duct(h, D, { M: Mc }), gap(), X.step(D, d, { M })]),
    kind: 'spiral', parts: [{ what: 'trap 1', L: h }, { what: 'trap 2', L: h }], src: [['two traps, gaps 1.1 x the inlet area', 'US 8,104,572 (gap area above the inlet\'s); not Spintech\'s published design', 'assumed']] };
}
function empty(cs, d, o) { const c = caseOf(cs); return { el: X.chamber(d, c.D, c.L, { M: o.M || 0 }), kind: 'empty', parts: [{ what: 'one empty chamber of the case', L: c.L }], src: [['one empty case', 'what the page plays today for a chambered part with no published case width', 'assumed']] }; }

function standIn(type, cs, d, o = {}) {
  const c = caseOf(cs), f = { chambered, turbo, spiral, empty }[type], r = f ? f(c, d, o) : FAM[type] ? packed(c, d, o, type) : null;
  if (!r) return null;
  const g = o.g, axisym = type === 'empty' && cs.centred;   // centre pipes and nothing inside: only axisymmetric modes driven
  r.lim = X.crossMode(g, { shape: c.shape === 'round' ? 'round' : 'oval', D: c.D, W: c.W, axisym });
  r.note = type === 'empty' ? 'one empty case' : 'a representative ' + type + ' layout scaled from the case: not the maker\'s inside, which is not published';
  r.D = c.D; r.L = c.L; return r;
}
module.exports = { standIn, caseOf, FAM };
