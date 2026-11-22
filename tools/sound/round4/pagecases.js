// pagecases.js (round 4) - injected into the page by the round's scripts: turns runcache.js's raw runs back into the
// page's run entries (wsndEntry) the way each case's own script makes them (tools/sound/rs660_stock.js for the RS 660,
// validation/outback-2004/wave_noload.js for the Outback, the Sound tab's own wsndSpec for the Mustang).
window.__r4 = {
  entries(C) {
    const X = window.__wsnd;
    if (C.kase === 'rs660') {
      const Db = Math.sqrt(4 * 0.010 / 0.33 / Math.PI), dO = 0.040 * Math.sqrt(2), Sb = Math.PI / 4 * Db * Db;
      const FLOW = [{ what: 'catalyst into the box', Ac: Math.PI / 4 * 0.085 * 0.085, S: Sb, D: Db, tr: Math.pow(0.058 / Db, 2) * Math.pow(dO / Db, 2) }, { what: 'hole into the second chamber', Ac: Math.PI / 4 * 0.058 * 0.058, S: Sb, D: Db, tr: Math.pow(dO / Db, 2) }];
      return C.runs.map(m => X.wsndEntry(m, { cyl: 2 }, { nIn: 2, whole: true, pack: null, spec: { opt: { phases: [0, 270] } }, flow: FLOW }, 'RS 660 stock (est.)'));
    }
    if (C.kase === 'outback') return C.runs.map(m => X.wsndEntry(m, { cyl: 4 }, { nIn: 4, whole: true, pack: null, spec: { opt: { phases: C.phases } } }, 'Outback (OpenWAM spec)'));
    if (C.kase === 'mustang') { const q = X.simInp(), S = X.wsndSpec(q, { sys: C.sys, whole: true }); return C.runs.map(m => X.wsndEntry(m, q, S, 'Mustang GT')); }
    if (C.kase === 'v8muf') { const q = X.simInp(); return C.sets.map(z => ({ key: z.key, sys: z.sys, runs: z.runs.map(m => X.wsndEntry(m, q, X.wsndSpec(q, { sys: z.sys, whole: true }), z.key)) })); }
    return [];
  },
  b64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; },
};
