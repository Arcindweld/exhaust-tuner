/* Cone Builder page: everything on screen and the files it saves. The geometry, patterns and files come from the
   modules (cone_core.js and the rest, loaded before this one); this script only reads inputs and draws.
   One script for both places it runs (round three):
   - the standalone page, web/cone/cone_builder.html: ConeBuilderPage.start({}) there;
   - the Cone Builder tab of web/index.html (tools/cone/inline.js copies this file into the page): cone_tab.js calls
     ConeBuilderPage.start(host) the first time the tab opens, with the main page's units, saving, the Sound tab, the
     Fusion add-in and the 2-Stroke tab as the host's hooks (below), and ConeBuilderPage.leave() when another tab opens.
   The page's markup is written by cbuSkeleton() into the host's mount element, so both places have the same panels. */
(function () {
  'use strict';
  const C = window.ConeCore, FL = window.ConeFlat, X = window.ConeExport, DOC = window.ConeDoc, K = window.ConeCalc;
  const $ = id => document.getElementById(id);
  /* the host's hooks; the defaults are the standalone page's.
     mount       the element the page's markup goes in (default document.body)
     root        where the page listens for clicks and changes (default document)
     standalone  true: the page's own title, units and theme selects; false: the host has them
     units()     'mm' or 'in', read before each drawing (the main page's unit setting); null: the page's own setting
     setUnits(u) the Settings tab's units choice handed to the host ('mm' or 'in')
     active()    false while the host shows something else (the keyboard shortcuts wait)
     call        the host's save call (action, data) -> Promise; default window.cbHostCall
     dl()        a viewer's downloads capability, or null
     hear(d)     play a design on the host's sound model; returns {notes} (the "Hear this design" button)
     fusion(j)   send the parts JSON to the Fusion add-in; returns a Promise of {ok, msg}; null: save the file instead
     hasFusion() whether fusion() can be used now (default: whenever it is given)
     fromTwo()   the host's two-stroke chamber as a design, or null (the Templates tab's "From the 2-Stroke tab") */
  const H = { mount: null, root: null, standalone: true, units: null, setUnits: null, active: () => true, call: null, dl: null, hear: null, fusion: null, hasFusion: null, fromTwo: null, started: false };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const LS_PROJ = 'coneBuilder.project', LS_SET = 'coneBuilder.settings';
  const TABS = [['view3d', '3D view'], ['flat', 'Flat pattern'], ['side', 'Side view'], ['chart', 'Chart'], ['calc', 'Calculation'], ['tpl', 'Templates'],
    ['export', 'Export'], ['doc', 'Production document'], ['refs', 'Scans and collision'], ['paths', 'Paths and pipes'], ['bends', 'Bend library'], ['settings', 'Settings']];
  const DEFAULT_SET = { units: 'mm', theme: 'auto', codeTpl: '{code}-{nn}_{index}', fileTpl: '{code}-{nn}_{index}', prefix: '', postfix: '', thickLimit: 2, n: 720, maxSeg: 0,
    allowLen: 0, allowCirc: 0, side: 'outside', marks: true, textMode: 'strokes', textH: 6, textOffset: 0, cutColor: 1, markColor: 3, paper: 'A4', overlap: 15, black: false, pdfInfo: true,
    zipMany: true, openAfter: false, mouseRotate: 0, mousePan: 2 };
  const S = { project: null, editors: [], sel: [], anchor: null, tab: 'view3d', set: Object.assign({}, DEFAULT_SET), flatPart: 0, side: { plane: 'side', grid: 50, nums: true, hydro: false, textH: 8, scale: 1, cmp: true },
    chart: { def: true, parts: true, spline: true, cmp: true }, calc: { ed: 190, tC: 500, frac: 2 / 3, rear: -1, form: 'jennings', port: 0, portD: 0 }, doc: { pics: false, paper: 'A4' },
    tpl: 'single', tplP: {}, view: null };

  /* ---------------- units: every number on screen in both ---------------- */
  const U = () => S.set.units;
  function cbuL(mm, dp) { return DOC.len(mm, U(), dp); }
  function cbuIn(mm) { return U() === 'in' ? +(mm / 25.4).toFixed(4) : +(+mm).toFixed(3); }
  function cbuOut(v) { const x = parseFloat(v); return Number.isFinite(x) ? (U() === 'in' ? x * 25.4 : x) : NaN; }
  function cbuAlt(mm) { return U() === 'in' ? (+mm).toFixed(1) + ' mm' : (mm / 25.4).toFixed(3) + ' in'; }
  function cbuUnit() { return U() === 'in' ? 'in' : 'mm'; }
  function cbuLenField(label, key, mm, extra) {
    return '<label class="cb-f"><span>' + esc(label) + ' (' + cbuUnit() + ')</span><input type="number" step="any" data-len="' + key + '" value="' + cbuIn(mm) + '"' + (extra || '') + '><span class="cb-alt">' + cbuAlt(mm) + '</span></label>';
  }
  function cbuNumField(label, key, v, unit, extra) {
    return '<label class="cb-f"><span>' + esc(label) + (unit ? ' (' + unit + ')' : '') + '</span><input type="number" step="any" data-num="' + key + '" value="' + (+(+v).toFixed(4)) + '"' + (extra || '') + '></label>';
  }
  function cbuSelField(label, key, v, opts) {
    return '<label class="cb-f"><span>' + esc(label) + '</span><select data-sel="' + key + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
  }
  function cbuChk(label, key, on) { return '<label class="cb-f" style="flex-direction:row;align-items:center;gap:4px"><input type="checkbox" data-chk="' + key + '"' + (on ? ' checked' : '') + '><span style="font-size:13px">' + esc(label) + '</span></label>'; }
  function cbuTemp(c) { return (+c).toFixed(0) + ' °C (' + (c * 9 / 5 + 32).toFixed(0) + ' °F)'; }

  /* ---------------- state ---------------- */
  function cbuEd() { return S.editors[S.project.current]; }
  function cbuD() { return cbuEd().design; }
  function cbuSync() { S.project.designs[S.project.current] = cbuD(); }
  function cbuSetProject(p) {
    S.project = p;
    if (!p.designs.length) p.designs.push(C.newDesign());
    p.current = Math.min(Math.max(0, p.current || 0), p.designs.length - 1);
    S.editors = p.designs.map(d => C.editor(d));
    S.sel = []; S.flatPart = 0;
  }
  function cbuSay(msg, bad) {
    const el = $('cb-status'); el.textContent = msg; el.className = bad ? 'cb-bad' : ''; el.hidden = !msg;
    clearTimeout(cbuSay.t); cbuSay.t = setTimeout(() => { el.hidden = true; }, bad ? 7000 : 3500);
  }
  /* every change to the design goes through here: one undo step, then the screen is drawn again */
  function cbuDo(name, fn, keepSel) {
    try {
      const before = cbuD();
      const next = fn(C.clone(before));
      if (!next) return false;
      cbuEd().exec(name, () => next);
      cbuSync();
      if (!keepSel) S.sel = S.sel.filter(i => i < cbuD().parts.length);
      if (next.lastMove > 1e-6) cbuSay(name + ': the parts after it moved by up to ' + cbuL(next.lastMove, 2) + '.');
      cbuStore(); cbuRender();
      return true;
    } catch (e) { cbuSay(e.message || String(e), true); return false; }
  }
  function cbuStore() { try { localStorage.setItem(LS_PROJ, JSON.stringify(S.project)); } catch (e) { void e; } }
  /* in the tab the units and the theme are the main page's: the stored settings keep the standalone page's own */
  function cbuStoreSet() {
    try {
      let s = S.set;
      if (!H.standalone) { const old = JSON.parse(localStorage.getItem(LS_SET) || 'null') || {}; s = Object.assign({}, S.set, { units: old.units || DEFAULT_SET.units, theme: old.theme || DEFAULT_SET.theme }); }
      localStorage.setItem(LS_SET, JSON.stringify(s));
    } catch (e) { void e; }
  }
  function cbuHostCall() { const c = H.call || window.cbHostCall; return typeof c === 'function' ? c : null; }
  /* every export goes through ConeSave (cone_save.js): the host's save when the page has one (the main page's saveCall
     in the program or Fusion, window.cbHostCall), a viewer's downloads capability, else a download. window.cbHostSave,
     the round-one hook, still wins. Resolves to ConeSave's answer. */
  function cbuSave(name, data, type) {
    if (typeof window.cbHostSave === 'function') { window.cbHostSave(name, data, type); return Promise.resolve({ ok: true, how: 'hook', msg: 'Saved ' + name + '.' }); }
    const size = typeof data === 'string' ? data.length : data.byteLength;
    window.__cbLastSave = { name, size, type };
    const dl = typeof H.dl === 'function' ? H.dl() : (window.cbHostDl || null);
    return ConeSave.save(name, data, { type: type || 'application/octet-stream', call: cbuHostCall(), dl, openFolder: !!S.set.openAfter, title: 'Save ' + name })
      .then(r => { window.__cbLastSave = Object.assign({ name, size, type }, r); cbuSay(r.how === 'download' ? 'Saved ' + name + '.' : r.msg, !r.ok && r.msg !== 'Not saved.'); return r; });
  }
  function cbuSaveMany(files, zipName) {
    if (!files.length) { cbuSay('Nothing to save: no cone parts in the selection.', true); return; }
    if (files.length > 1 && S.set.zipMany) cbuSave(zipName, X.zip(files.map(f => ({ name: f.name, data: f.data }))), 'application/zip');
    else files.forEach(f => cbuSave(f.name, f.data, f.type));
  }

  /* ---------------- design panel ---------------- */
  function cbuRenderProj() {
    const d = cbuD(), p = S.project;
    let h = '<div class="cb-row">' +
      '<label class="cb-f"><span>Design name</span><input type="text" data-dtext="name" value="' + esc(d.name) + '"></label>' +
      '<label class="cb-f"><span>Project code</span><input type="text" data-dtext="code" value="' + esc(d.code) + '" size="8"></label>' +
      '<label class="cb-f"><span>Index</span><input type="text" data-dtext="index" value="' + esc(d.index) + '" size="4"></label></div>' +
      '<div class="cb-row">' + cbuSelField('Sizes entered are', 'sizes', d.sizes, [['outside', 'outside of the sheet'], ['inside', 'inside of the sheet']]) +
      cbuLenField('Sheet thickness', 'd.t', d.t) + cbuLenField('Shortest cone', 'd.minLen', d.minLen) +
      cbuSelField('Split lengths', 'splitMode', d.splitMode, [['within', 'within each section'], ['across', 'across sections']]) +
      cbuChk('Equal ends: cut from tube', 'd.tubeEqual', d.tubeEqual) + '</div>';
    if (d.t > S.set.thickLimit) h += '<div class="cb-note">The sheet is thicker than the ' + cbuL(S.set.thickLimit, 1) + ' limit set for rolling cones (Settings).</div>';
    if (p.designs.length > 1) h += '<div class="cb-small">Design ' + (p.current + 1) + ' of ' + p.designs.length + ' in this project (Paths and pipes tab).</div>';
    $('cb-proj-body').innerHTML = h;
  }

  /* ---------------- definition groups ---------------- */
  function cbuRenderGroups() {
    const d = cbuD();
    const gs = d.groups;
    /* (round two) each section on two lines, the split settings under its sizes, so the table fits its panel at desktop
       width with nothing cut at its edge (the Slope column's note was) */
    let h = '<div class="cb-tw"><table class="cb-gtable"><thead><tr><th>#</th><th>Section</th><th>Ø 1</th><th>Ø 2</th><th>Length</th><th>Slope</th></tr></thead><tbody>';
    gs.forEach((g, i) => {
      const n = d.parts.filter(p => p.group === g.id).length;
      const selr = S.gsel === i ? ' cb-selr' : '';
      h += '<tr class="cb-gmain' + selr + '"><td class="cb-pick" data-gpick="' + i + '" rowspan="2">' + (i + 1) + '</td>' +
        '<td><input type="text" list="cb-gnames" data-g="' + i + '" data-gk="name" value="' + esc(g.name) + '" size="14"></td>' +
        ['d1', 'd2', 'len'].map(k => '<td><input type="number" step="any" data-g="' + i + '" data-gk="' + k + '" value="' + cbuIn(g[k]) + '"><div class="cb-alt">' + cbuAlt(g[k]) + '</div></td>').join('') +
        '<td><input type="number" step="any" data-g="' + i + '" data-gk="slope" value="' + (+C.groupSlope(g).toFixed(3)) + '" title="Included angle of the section\'s cone; a new angle changes the length"><div class="cb-alt">° included</div></td></tr>' +
        '<tr class="cb-gsub' + selr + '"><td colspan="5"><div class="cb-gsplit"><label>Shape <select data-g="' + i + '" data-gk="shape"><option value="straight"' + (g.shape === 'straight' ? ' selected' : '') + '>straight</option><option value="spline"' + (g.shape === 'spline' ? ' selected' : '') + '>spline</option></select></label><label>Split by <select data-g="' + i + '" data-gk="split"><option value="number"' + (g.split === 'number' ? ' selected' : '') + '>number</option><option value="length"' + (g.split === 'length' ? ' selected' : '') + '>length</option></select></label>' +
        (g.split === 'number' ? '<label>into <input type="number" step="1" min="1" data-g="' + i + '" data-gk="n" value="' + g.n + '"></label>' : '<label>of about <input type="number" step="any" data-g="' + i + '" data-gk="target" value="' + cbuIn(g.target) + '"> <span class="cb-alt">' + cbuAlt(g.target) + '</span></label>') +
        '<span class="cb-gn">' + n + ' part' + (n === 1 ? '' : 's') + ' now</span></div></td></tr>';
    });
    if (!gs.length) h += '<tr><td colspan="6">No sections yet: add one, or pick a template.</td></tr>';
    h += '</tbody></table></div><datalist id="cb-gnames"><option value="Exhaust port"><option value="Header"><option value="Diffuser"><option value="Belly"><option value="Baffle cone"><option value="Stinger"><option value="Collector"><option value="Megaphone"></datalist>';
    h += '<div class="cb-row"><button class="cb-btn" data-gop="addAbove" type="button">Add above</button><button class="cb-btn" data-gop="addBelow" type="button">Add below</button>' +
      '<button class="cb-btn" data-gop="del" type="button">Delete section</button><button class="cb-btn" data-gop="splitG" type="button">Split section</button><button class="cb-btn" data-gop="joinG" type="button">Join with next</button>' +
      '<button class="cb-btn cb-pri" data-gop="make" type="button">Make parts</button><button class="cb-btn" data-gop="lengths" type="button" title="New lengths and diameters, angles kept where the count of parts holds">Update, keep angles</button></div>';
    const total = gs.reduce((a, g) => a + g.len, 0);
    h += '<div class="cb-info">Definition length ' + cbuL(total) + ' in ' + gs.length + ' sections.' + (S.gsel != null && gs[S.gsel] ? ' Picked: ' + esc(gs[S.gsel].name) + '.' : ' Click a section number to pick it.') + '</div>';
    $('cb-groups-body').innerHTML = h;
  }
  function cbuGroupOp(op) {
    const i = S.gsel;
    if (op === 'make' || op === 'lengths') {
      let skipped = [];
      const ok = cbuDo(op === 'make' ? 'Make parts' : 'Update parts', d => { const r = C.generate(d, { keepAngles: op === 'lengths' }); skipped = r.skipped; return r.design; });
      if (ok && skipped.length) cbuSay('Not remade because they hold locked or hand-changed parts: ' + skipped.join(', ') + '. Unlock or reset those parts first.', true);
      return;
    }
    cbuDo('Change sections', d => {
      const gs = d.groups;
      const nid = () => gs.reduce((a, g) => Math.max(a, g.id), 0) + 1;
      if (op === 'addAbove' || op === 'addBelow') {
        const at = i == null ? (op === 'addAbove' ? 0 : gs.length) : (op === 'addAbove' ? i : i + 1);
        const ref = gs[Math.min(at, gs.length - 1)] || { d1: 50, d2: 50 };
        const dd = op === 'addAbove' ? ref.d1 : (gs[at - 1] ? gs[at - 1].d2 : ref.d2);
        gs.splice(at, 0, C.makeGroup({ id: nid(), name: 'Section', d1: dd, d2: dd, len: 100, n: 2 }));
        S.gsel = at;
      } else if (i == null || !gs[i]) throw new Error('Pick a section first: click its number.');
      else if (op === 'del') { gs.splice(i, 1); d.parts.forEach(p => { if (!gs.some(g => g.id === p.group)) { p.group = null; p.linked = false; } }); S.gsel = null; }
      else if (op === 'splitG') { const g = gs[i], dm = (g.d1 + g.d2) / 2; gs.splice(i, 1, Object.assign({}, g, { d2: dm, len: g.len / 2 }), Object.assign({}, g, { id: nid(), d1: dm, len: g.len / 2, name: g.name + ' 2' })); }
      else if (op === 'joinG') { if (!gs[i + 1]) throw new Error('There is no section after this one to join.'); const a = gs[i], b = gs[i + 1]; gs.splice(i, 2, Object.assign({}, a, { d2: b.d2, len: a.len + b.len })); d.parts.forEach(p => { if (p.group === b.id) p.group = a.id; }); }
      return d;
    }, true);
  }

  /* ---------------- parts table ---------------- */
  const OPS = [['split', 'Split'], ['combine', 'Combine'], ['equalize', 'Equalize'], ['linearize', 'Even out Ø'], ['lock', 'Lock / unlock'], ['reset', 'Reset'],
    ['add', 'Add cone'], ['remove', 'Remove'], ['type', 'Cone / bend'], ['seams', 'Line up seams'], ['mirror', 'Mirror all'], ['all', 'Pick all']];
  function cbuRenderOps() {
    $('cb-ops').innerHTML = OPS.map(o => '<button class="cb-btn" type="button" data-op="' + o[0] + '">' + o[1] + '</button>').join('') +
      cbuChk('Equalize the end angles too', 'eqEnds', !!S.eqEnds);
  }
  function cbuRenderParts() {
    const d = cbuD(), sel = new Set(S.sel);
    const ja = C.jointAngles(d);
    let h = '<thead><tr><th>#</th><th>Code</th><th>Type</th><th>Ø 1</th><th>Ø 2</th><th>Length</th><th>Angle 1</th><th>Angle 2</th><th>Rotation</th><th>Seam</th><th>Kink after</th><th>Section</th></tr></thead><tbody>';
    d.parts.forEach((p, i) => {
      const code = X.codeFor(S.set.codeTpl, d, i, p), g = d.groups.find(x => x.id === p.group);
      const lenCell = (k, v, dis) => '<td><input type="number" step="any" data-p="' + i + '" data-pk="' + k + '" value="' + cbuIn(v) + '"' + (dis ? ' disabled' : '') + '><div class="cb-alt">' + cbuAlt(v) + '</div></td>';
      const degCell = (k, v, dis) => '<td><input type="number" step="any" data-p="' + i + '" data-pk="' + k + '" value="' + (+(+v).toFixed(3)) + '"' + (dis ? ' disabled' : '') + '><div class="cb-alt">°</div></td>';
      const bend = p.kind === 'bend';
      const type = bend ? 'Bend' + (C.bendModified(p) ? ' <span class="cb-tag cb-mod">angle changed</span>' : '') : p.tube ? (Math.abs(p.a1) + Math.abs(p.a2) > 1e-9 ? 'Pie cut' : 'Tube') : 'Cone';
      h += '<tr' + (sel.has(i) ? ' class="cb-selr"' : '') + ' data-row="' + i + '"><td class="cb-pick" data-pick="' + i + '" title="Pick (Ctrl or Shift for more)">' + (i + 1) + '</td><td>' + esc(code) + (p.locked ? ' <span class="cb-tag cb-lock">locked</span>' : '') + '</td><td>' + type + '</td>';
      if (bend) {
        h += lenCell('od', p.od) + '<td class="cb-small">wall ' + cbuL(p.wall, 2) + '</td>' + '<td class="cb-small">arc ' + cbuL(C.centreLen(p)) + '</td>' + degCell('angle', p.angle) + '<td><input type="number" step="any" data-p="' + i + '" data-pk="clr" value="' + cbuIn(p.clr) + '"><div class="cb-alt">CLR ' + cbuAlt(p.clr) + '</div></td>';
      } else h += lenCell('d1', p.d1, p.locked) + lenCell('d2', p.d2, p.locked) + lenCell('len', p.len, p.locked) + degCell('a1', p.a1, p.locked) + degCell('a2', p.a2, p.locked);
      h += degCell('rot', p.rot, p.locked) + degCell('seam', p.seam, p.locked) + '<td>' + (ja[i] != null ? ja[i].toFixed(1) + '°' : '') + '</td><td>' + esc(g ? g.name : (p.group == null ? 'own' : '')) + (p.linked ? '' : ' <span class="cb-tag">changed</span>') + '</td></tr>';
    });
    if (!d.parts.length) h += '<tr><td colspan="12">No parts yet: make them from the definition, or pick a template.</td></tr>';
    $('cb-ptable').innerHTML = h + '</tbody>';
    const inf = C.info(d, S.sel);
    $('cb-info').innerHTML = (S.sel.length ? 'Picked ' + inf.count + ' part' + (inf.count === 1 ? '' : 's') : 'All ' + inf.count + ' parts') + ': length ' + cbuL(inf.length) + ', volume ' + DOC.vol(inf.volume, U()) +
      (inf.count ? ', largest Ø ' + cbuL(inf.dmax) + ', smallest Ø ' + cbuL(inf.dmin) : '') + '. Undo ' + (cbuEd().canUndo() ? 'ready' : 'empty') + '.';
    $('cb-undo').disabled = !cbuEd().canUndo(); $('cb-redo').disabled = !cbuEd().canRedo();
  }
  function cbuPick(i, ev) {
    if (ev && ev.shiftKey && S.anchor != null) { const a = Math.min(S.anchor, i), b = Math.max(S.anchor, i); S.sel = []; for (let k = a; k <= b; k++) S.sel.push(k); }
    else if (ev && (ev.ctrlKey || ev.metaKey)) { const k = S.sel.indexOf(i); if (k >= 0) S.sel.splice(k, 1); else S.sel.push(i); S.anchor = i; }
    else { S.sel = S.sel.length === 1 && S.sel[0] === i ? [] : [i]; S.anchor = i; }
    S.sel.sort((a, b) => a - b);
    if (S.sel.length) S.flatPart = S.sel[0];
    cbuRender();
  }
  function cbuOp(op) {
    const s = S.sel.slice();
    const need = n => { if (s.length < n) throw new Error(n > 1 ? 'Pick at least ' + n + ' parts next to each other.' : 'Pick a part first: click its number.'); };
    try {
      if (op === 'all') { S.sel = cbuD().parts.map((_, i) => i); cbuRender(); return; }
      if (op === 'split') { need(1); cbuDo('Split', d => C.ops.split(d, s[0], 0.5)); return; }
      if (op === 'combine') { need(2); cbuDo('Combine', d => C.ops.combine(d, s)); S.sel = [s[0]]; cbuRender(); return; }
      if (op === 'equalize') { need(2); cbuDo('Equalize', d => C.ops.equalize(d, s, { ends: !!S.eqEnds }), true); return; }
      if (op === 'linearize') { need(1); cbuDo('Even out diameters', d => C.ops.linearize(d, s), true); return; }
      if (op === 'lock') { need(1); cbuDo('Lock', d => C.ops.lock(d, s), true); return; }
      if (op === 'reset') { need(1); cbuDo('Reset', d => C.ops.reset(d, s), true); return; }
      if (op === 'add') { cbuDo('Add cone', d => C.ops.add(d, s.length ? s[s.length - 1] : d.parts.length - 1)); return; }
      if (op === 'remove') { need(1); cbuDo('Remove', d => C.ops.remove(d, s)); S.sel = []; cbuRender(); return; }
      if (op === 'type') { need(1); const p = cbuD().parts[s[0]]; cbuDo(p.kind === 'bend' ? 'To cone' : 'To bend', d => p.kind === 'bend' ? C.ops.toCone(d, s[0]) : C.ops.toBend(d, s[0]), true); return; }
      if (op === 'seams') { cbuDo('Line up seams', d => C.ops.alignSeams(d, s), true); return; }
      if (op === 'mirror') { cbuDo('Mirror', d => C.ops.mirror(d), true); return; }
    } catch (e) { cbuSay(e.message, true); }
  }

  /* ---------------- tabs ---------------- */
  function cbuRenderTabs() {
    $('cb-tabs').innerHTML = TABS.map(t => '<button class="cb-tab" role="tab" type="button" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + '</button>').join('');
  }
  const TAB_LINE = {
    view3d: 'The design in 3D. Drag to turn it, the other button (or Shift) to move it, the wheel to zoom. Click a part to pick it; then hold A, R, L, C or D and turn the wheel to change its angles, rotation, length, seam or diameter.',
    flat: 'The cut shape of one part, unrolled exactly with its angled ends, on the mid-wall of the sheet. Pick a part in the table.',
    side: 'The centreline and outline seen from the side, from above or from the front, on a grid; another design can lie over it.',
    chart: 'Diameter against length along the centreline: the definition, the parts, the spline and a comparison design.',
    calc: 'Two-stroke resonance: the length from the port to the reflection point and the rpm it tunes, and the volume of the system.',
    tpl: 'Start a new design from a pattern. Applying one replaces the current design (Undo brings it back).',
    export: 'Flat patterns as DXF, SVG or PDF at full size, with each part\'s code marked on it.',
    doc: 'The parts lists and the tube-bending table for the shop, on screen, as PDF or as a spreadsheet.',
    refs: 'Load scans (STL) of the car or engine, line them up, measure on them, and see where parts touch or come too close.',
    paths: 'Save the centreline as points, lay cones along a path, and keep several pipes in one project.',
    bends: 'Bought mandrel bends: pick one for a bend part, or add your own sizes.',
    settings: 'Units, theme, file names and the defaults used for new exports. Kept in this browser.'
  };
  function cbuRenderTab() {
    const body = $('cb-tabbody');
    const line = '<p class="cb-what">' + esc(TAB_LINE[S.tab] || '') + '</p>';
    const f = { flat: cbuFlatTab, side: cbuSideTab, chart: cbuChartTab, calc: cbuCalcTab, tpl: cbuTplTab, export: cbuExportTab, doc: cbuDocTab, settings: cbuSettingsTab,
      view3d: cbuView3dTab, refs: cbuRefsTab, paths: cbuPathsTab, bends: cbuBendsTab }[S.tab];
    const has3d = S.tab === 'view3d' || S.tab === 'refs';
    if (has3d && S.view && S.viewTab === S.tab && body.querySelector('#cb-3dhost')) { if (S.tab === 'refs') cbuRefsCtl(); cbuView3dUpdate(); return; }
    if (S.view) { S.view.destroy(); S.view = null; }
    body.innerHTML = line + (f ? f() : '');
    if (has3d) { S.viewTab = S.tab; cbuView3dMount(); if (S.tab === 'refs') { cbuRefsCtl(); cbuRefsHooks(); } }
  }

  /* ---------------- 3D view tab (cone_view3d.js) ---------------- */
  function cbuView3dTab() {
    if (!window.ConeView3D) return '<div class="cb-note">The 3D view is not loaded on this page.</div>';
    return '<div class="cb-row" id="cb-3dbar"></div><div class="cb-3d" id="cb-3dhost"></div>';
  }
  function cbuView3dMount() { if (window.ConeView3D && $('cb-3dhost')) { S.view = window.ConeView3D.mount($('cb-3dhost'), cbuViewApi()); cbuView3dUpdate(); } }
  function cbuView3dUpdate() { if (S.view) S.view.update(); }
  function cbuViewApi() {
    return {
      design: () => cbuD(), project: () => S.project, sel: () => S.sel.slice(), units: () => U(), set: () => S.set,
      setSel: (a) => { S.sel = a.slice().sort((x, y) => x - y); if (S.sel.length) S.flatPart = S.sel[0]; cbuRenderParts(); },
      exec: (name, fn) => cbuDo(name, fn, true), say: cbuSay, fmt: cbuL, bar: () => $('cb-3dbar'), refreshAll: cbuRender,
      undo: () => { if (cbuEd().undo()) { cbuSync(); cbuStore(); cbuRender(); } }, redo: () => { if (cbuEd().redo()) { cbuSync(); cbuStore(); cbuRender(); } },
      addImage: (im) => { S.project.images.push(im); cbuStore(); cbuSay('Picture kept with the project (' + S.project.images.length + ').'); },
      save: cbuSave, extras: cbuRefExtras, paths: () => (PTH.loaded ? [PTH.loaded.points] : []).concat(RB.pts.length > 1 ? [RB.pts] : []), collision: () => (REF.collide && REF.result ? REF.result.states : null)
    };
  }
  /* ---------------- scans and collision (cone_scan.js) ---------------- */
  const REF = { cache: new WeakMap(), active: null, tool: null, pts: [], collide: false, clearance: 5, result: null, step: 5, rotStep: 5, mode: null, dim: 100, msg: '' };
  function cbuRefData(m) {
    const key = JSON.stringify(m.tf) + '|' + m.stl.length;
    let c = REF.cache.get(m);
    if (c && c.key === key) return c;
    const tris = c ? c.tris : window.ConeScan.modelTris(m);
    const world = window.ConeScan.world(tris, m.tf);
    c = { key, tris, world, grid: null, draw: window.ConeScan.drawable(world), lite: tris.length / 9 > 150000 ? window.ConeScan.drawable(window.ConeScan.simplify(world, 60000)) : null };
    REF.cache.set(m, c);
    return c;
  }
  function cbuRefExtras() {
    if (!window.ConeScan) return [];
    return (S.project.refModels || []).map((m, i) => { if (!m.visible) return null; const c = cbuRefData(m); return Object.assign({}, c.draw, { color: i === REF.active ? [0.85, 0.62, 0.3] : m.color, alpha: m.alpha, ref: i, lite: c.lite }); }).filter(Boolean);
  }
  function cbuRefCollide() {
    if (!REF.collide || !window.ConeScan) { REF.result = null; return; }
    const ms = (S.project.refModels || []).map(m => { if (!m.visible) return null; const c = cbuRefData(m); if (!c.grid) c.grid = window.ConeScan.grid(c.world); return { name: m.name, world: c.world, grid: c.grid }; }).filter(Boolean);
    const cmp = S.project.compare != null && S.project.compare !== S.project.current && S.project.designs[S.project.compare] ? [{ design: S.project.designs[S.project.compare] }] : [];
    REF.result = window.ConeScan.collide(cbuD(), ms, cmp, { clearance: REF.clearance });
  }
  function cbuRefsTab() {
    if (!window.ConeScan) return '<div class="cb-note">The scan tools are not loaded on this page.</div>';
    return '<div id="cb-refs-ctl"></div><div class="cb-row" id="cb-3dbar"></div><div class="cb-3d" id="cb-3dhost"></div><div id="cb-rb-ctl"></div>';
  }
  function cbuRefsCtl() {
    const el = $('cb-refs-ctl'); if (!el) return;
    const ms = S.project.refModels || [];
    let h = '<div class="cb-row"><label class="cb-btn" style="display:inline-flex;align-items:center">Load STL scans<input type="file" id="cb-stl" accept=".stl,model/stl" multiple hidden></label>' +
      cbuChk('Check collision', 'refs.collide', REF.collide) + cbuLenField('Clearance', 'refs.clearance', REF.clearance) + '</div>';
    if (REF.collide && REF.result) {
      const r = REF.result, top = r.pairs.slice().sort((a, b) => a.d - b.d).slice(0, 4).map(q => 'part ' + (q.part + 1) + ' with ' + q.with + ' (' + cbuL(q.d, 1) + ')').join('; ');
      h += '<div class="cb-note' + (r.touching ? ' cb-badn' : r.near ? '' : ' cb-good') + '" id="cb-coll">Touching: ' + r.touching + ' · closer than ' + cbuL(r.clearance, 1) + ': ' + r.near + (top ? '. ' + esc(top) : '. Nothing touches or comes closer.') + '</div>';
    }
    h += '<div class="cb-tw"><table><thead><tr><th>Active</th><th>Model</th><th>Triangles</th><th>Shown</th><th>Opacity</th><th>Move X</th><th>Move Y</th><th>Move Z</th><th>Turn X</th><th>Turn Y</th><th>Turn Z</th><th>Scale</th><th></th></tr></thead><tbody>';
    ms.forEach((m, i) => {
      const tf = m.tf;
      h += '<tr' + (i === REF.active ? ' class="cb-selr"' : '') + '><td><input type="radio" name="cb-refact" data-refact="' + i + '"' + (i === REF.active ? ' checked' : '') + ' aria-label="active model"></td>' +
        '<td><input type="text" data-ref="' + i + '" data-rk="name" value="' + esc(m.name) + '" size="10"></td><td>' + m.count.toLocaleString('en-US') + '</td>' +
        '<td><input type="checkbox" data-ref="' + i + '" data-rk="visible"' + (m.visible ? ' checked' : '') + '></td>' +
        '<td><select data-ref="' + i + '" data-rk="alpha">' + [1, 0.75, 0.5, 0.25].map(a => '<option value="' + a + '"' + (Math.abs(m.alpha - a) < 1e-9 ? ' selected' : '') + '>' + a * 100 + ' %</option>').join('') + '</select></td>' +
        [0, 1, 2].map(k => '<td><input type="number" step="any" data-ref="' + i + '" data-rk="p' + k + '" value="' + cbuIn(tf.pos[k]) + '"><div class="cb-alt">' + cbuAlt(tf.pos[k]) + '</div></td>').join('') +
        [0, 1, 2].map(k => '<td><input type="number" step="any" data-ref="' + i + '" data-rk="r' + k + '" value="' + (+tf.rot[k].toFixed(3)) + '"><div class="cb-alt">°</div></td>').join('') +
        '<td><input type="number" step="any" data-ref="' + i + '" data-rk="scale" value="' + (+tf.scale.toFixed(6)) + '"></td><td><button class="cb-btn" type="button" data-refdel="' + i + '">Remove</button></td></tr>';
    });
    if (!ms.length) h += '<tr><td colspan="13">No scans yet. Load STL files (binary or ASCII) of the car, the engine or the frame.</td></tr>';
    h += '</tbody></table></div>';
    h += '<div class="cb-row"><button class="cb-btn" type="button" data-act="refMeasure"' + (REF.tool === 'measure' ? ' style="border-color:var(--accent)"' : '') + '>Measure: click two points</button>' +
      '<button class="cb-btn" type="button" data-act="refScale"' + (REF.tool === 'scale' ? ' style="border-color:var(--accent)"' : '') + '>Scale to a dimension: click two points</button>' + cbuLenField('Dimension wanted', 'refs.dim', REF.dim) +
      cbuLenField('Move step', 'refs.step', REF.step) + cbuNumField('Turn step', 'refs.rotStep', REF.rotStep, '°') + '</div>';
    h += '<div class="cb-info" id="cb-refres">' + esc(REF.msg) + '</div>';
    h += '<p class="cb-small">Click a model in the view (or its Active button) to make it the one that moves. In the view: arrow keys move it in X and Y, Page Up and Page Down in Z, [ and ] turn it about Z; or press H (across), V (up) or T (turn) and turn the wheel; Shift gives fine steps. Big scans are drawn lighter while the view moves.</p>';
    el.innerHTML = h;
    const rb = $('cb-rb-ctl'); if (rb) rb.innerHTML = cbuRebuildCtl(ms);
  }
  function cbuRefChanged(rebuildOnly) {
    cbuStore(); cbuRefCollide(); if (!rebuildOnly) cbuRefsCtl(); if (S.view) S.view.update();
  }
  function cbuRefMove(dv, drot, dscale) {
    const m = (S.project.refModels || [])[REF.active]; if (!m) return false;
    if (dv) m.tf.pos = C.vec.add(m.tf.pos, dv);
    if (drot) m.tf.rot = m.tf.rot.map((a, k) => a + drot[k]);
    if (dscale) m.tf.scale *= dscale;
    cbuRefChanged(); return true;
  }
  function cbuRefsHooks() {
    if (!S.view) return;
    const st = S.view.state;
    st.extClick = (hit) => {
      if (REF.tool === 'rebuild') {
        if (!hit || !hit.point) { cbuSay('Click on the scan: that spot has nothing under it.', true); return true; }
        RB.pts.push(hit.point.slice()); if (RB.pts.length === 1 && hit.kind === 'extra') RB.model = hit.ref;
        st.marks = RB.pts.slice(); RB.res = null;
        REF.msg = RB.pts.length + (RB.pts.length === 1 ? ' point' : ' points') + ' along the pipe' + (RB.pts.length > 1 ? ', ' + cbuL(window.ConePath.cum(RB.pts).pop()) + ' of line. Add more, or press Fit the sections.' : '. Click the next one further along.');
        cbuRefsCtl(); return true;
      }
      if (REF.tool) {
        if (!hit || !hit.point) { cbuSay('Click on a surface: that spot has nothing under it.', true); return true; }
        REF.pts.push(hit.point); if (REF.pts.length === 1 && hit.kind === 'extra') REF.toolModel = hit.ref;
        st.marks = REF.pts.slice();
        if (REF.pts.length === 2) {
          const [a, b] = REF.pts, mm = window.ConeScan.measure(a, b);
          if (REF.tool === 'measure') REF.msg = 'Distance ' + cbuL(mm.d) + ': X ' + cbuL(mm.dx) + ', Y ' + cbuL(mm.dy) + ', Z ' + cbuL(mm.dz) + '.';
          else {
            const mi = REF.toolModel != null ? REF.toolModel : REF.active, m = (S.project.refModels || [])[mi];
            if (!m) REF.msg = 'Click the first point on a scan, so it is the one scaled.';
            else { try { m.tf = window.ConeScan.scaleTo(m.tf, a, b, REF.dim); REF.msg = m.name + ' scaled: the two points were ' + cbuL(mm.d) + ' apart, now ' + cbuL(REF.dim) + ' (scale ' + m.tf.scale.toFixed(5) + ').'; } catch (e) { REF.msg = e.message; } }
          }
          window.__cbMeasure = mm;
          REF.tool = null; REF.pts = []; REF.toolModel = null; st.marks = [];
          cbuRefChanged();
        } else cbuRefsCtl();
        return true;
      }
      if (hit && hit.kind === 'extra') { REF.active = hit.ref; cbuRefsCtl(); S.view.update(); return true; }
      return false;
    };
    st.extKey = (k, e) => {
      if (k === 'escape') { REF.mode = null; REF.tool = null; REF.pts = []; st.marks = []; cbuRefsCtl(); return false; }
      if (REF.active == null || !(S.project.refModels || [])[REF.active]) return false;
      const f = e.shiftKey ? 0.2 : 1, sp = REF.step * f, rs = REF.rotStep * f;
      const mv = { arrowright: [sp, 0, 0], arrowleft: [-sp, 0, 0], arrowup: [0, sp, 0], arrowdown: [0, -sp, 0], pageup: [0, 0, sp], pagedown: [0, 0, -sp] }[k];
      if (mv) return cbuRefMove(mv);
      if (k === '[' || k === ']') return cbuRefMove(null, [0, 0, k === ']' ? rs : -rs]);
      if (k === 'h' || k === 'v' || k === 't') { REF.mode = k; cbuSay(k === 'h' ? 'Wheel: move the scan across (X).' : k === 'v' ? 'Wheel: move the scan up and down (Z).' : 'Wheel: turn the scan about Z.'); return true; }
      return false;
    };
    st.extWheel = (dir, fine) => {
      if (!REF.mode || REF.active == null) return false;
      const sp = REF.step * fine * dir, rs = REF.rotStep * fine * dir;
      if (REF.mode === 'h') return cbuRefMove([sp, 0, 0]);
      if (REF.mode === 'v') return cbuRefMove([0, 0, sp]);
      return cbuRefMove(null, [0, 0, rs]);
    };
  }
  function cbuRefLoad(files) {
    const list = Array.from(files || []);
    Promise.all(list.map(f => f.arrayBuffer().then(ab => ({ f, ab })))).then(rs => {
      rs.forEach(({ f, ab }) => {
        try { const m = window.ConeScan.makeModel(f.name.replace(/\.stl$/i, ''), new Uint8Array(ab)); (S.project.refModels = S.project.refModels || []).push(m); REF.active = S.project.refModels.length - 1; cbuSay('Loaded ' + f.name + ': ' + m.count.toLocaleString('en-US') + ' triangles.'); }
        catch (e) { cbuSay(f.name + ': ' + e.message, true); }
      });
      cbuRefChanged(); if (S.view) S.view.fit();
    });
  }
  /* ---------------- rebuild from a scan (round three; ConeScan.stations, round two) ----------------
     A line along the pipe (clicked on the scan, or a loaded path), the scan sliced square to it every step and a circle
     fitted to each slice; the round slices are the stations of the Rebuild from measurements template. */
  const RB = { pts: [], model: null, src: 'clicks', res: null, step: 10, rmsAbs: 0.25, rmsPct: 1, minSpan: 270, sizes: 'outside' };
  function cbuRebuildModel() {
    const ms = S.project.refModels || [];
    if (RB.src === 'clicks' && RB.model != null && ms[RB.model]) return ms[RB.model];
    if (REF.active != null && ms[REF.active]) return ms[REF.active];
    return ms.find(m => m.visible) || ms[0] || null;
  }
  function cbuRebuildRun(src) {
    RB.src = src;
    const m = cbuRebuildModel();
    if (!m) { cbuSay('Load a scan (STL) first.', true); return; }
    const pts = src === 'path' ? (PTH.loaded ? PTH.loaded.points : null) : RB.pts;
    if (!pts || pts.length < 2) { cbuSay(src === 'path' ? 'Load a path on the Paths and pipes tab first.' : 'Pick at least two points along the pipe first.', true); return; }
    try {
      const c = cbuRefData(m);
      RB.res = window.ConeScan.stations(c.world, pts, { step: RB.step, rmsAbs: RB.rmsAbs, rmsRel: RB.rmsPct / 100, minSpan: RB.minSpan });
      RB.res.model = m.name; RB.res.src = src;
      if (REF.tool === 'rebuild') REF.tool = null;
      REF.msg = RB.res.rows.length + ' of ' + RB.res.stations.length + ' slices of ' + m.name + ' are round: ' + cbuL(RB.res.length) + ' from the first to the last.';
      window.__cbRebuild = RB.res;
    } catch (e) { RB.res = null; cbuSay(e.message, true); }
    cbuRefsCtl();
  }
  function cbuRebuildUse() {
    const r = RB.res;
    if (!r || r.rows.length < 2) { cbuSay('Fewer than two round slices: nothing to make a design from.', true); return; }
    try {
      const nd = K.template('reverse', { text: r.text, sizes: RB.sizes, spline: false });
      nd.name = 'Rebuilt from ' + (r.model || 'a scan');
      cbuDo('Rebuild from a scan', d => { nd.code = d.code; nd.index = d.index; nd.offset = d.offset; return nd; });
      S.sel = []; cbuRender();
      cbuSay('Design made from ' + r.rows.length + ' stations of ' + (r.model || 'the scan') + ' (' + cbuL(r.length) + '). Undo brings the last design back.');
    } catch (e) { cbuSay(e.message, true); }
  }
  /* a fit's RMS: small, so more places than a length (0.010 mm (0.0004 in)) */
  function cbuRms(mm) { const a = mm.toFixed(3) + ' mm', b = (mm / 25.4).toFixed(4) + ' in'; return U() === 'in' ? b + ' (' + a + ')' : a + ' (' + b + ')'; }
  function cbuRebuildCtl(ms) {
    let h = '<h3 class="cb-h3">Rebuild from this scan</h3><p class="cb-small">Slices the scan square to a line along the pipe, every step, and fits a circle to each slice. Round slices are kept as stations (distance along the line, diameter) for the Rebuild from measurements template; the others are refused and say why. Press Pick points, then click along the pipe in the view above, from one end to the other (on its surface is fine: a second pass slices square to the fitted centres); or use a loaded path as the line.</p>';
    h += '<div class="cb-row"><button class="cb-btn" type="button" data-act="rbPick"' + (REF.tool === 'rebuild' ? ' style="border-color:var(--accent)"' : '') + (ms.length ? '' : ' disabled') + '>Pick points along the pipe</button>' +
      '<button class="cb-btn" type="button" data-act="rbFit"' + (RB.pts.length >= 2 && ms.length ? '' : ' disabled') + '>Fit the sections</button>' +
      (PTH.loaded ? '<button class="cb-btn" type="button" data-act="rbPath"' + (ms.length ? '' : ' disabled') + '>Use the loaded path as the line</button>' : '') +
      (RB.pts.length || RB.res ? '<button class="cb-btn" type="button" data-act="rbClear">Clear</button>' : '') + '<span class="cb-small" id="cb-rbpts">' + RB.pts.length + ' points picked</span></div>';
    h += '<div class="cb-row">' + cbuLenField('Slice every', 'rb.step', RB.step) + cbuLenField('Round within (RMS)', 'rb.rmsAbs', RB.rmsAbs) + cbuNumField('or of the radius', 'rb.rmsPct', RB.rmsPct, '%') +
      cbuNumField('Circle seen at least', 'rb.minSpan', RB.minSpan, '°') + cbuSelField('The scan is the pipe\'s', 'rb.sizes', RB.sizes, [['outside', 'outside'], ['inside', 'inside']]) + '</div>';
    const r = RB.res;
    if (r) {
      h += '<div class="cb-note' + (r.rows.length >= 2 ? ' cb-good' : ' cb-badn') + '" id="cb-rbsum">' + r.rows.length + ' of ' + r.stations.length + ' slices round' + (r.rows.length ? ', ' + cbuL(r.length) + ' from the first to the last, diameters ' + cbuL(Math.min(...r.rows.map(q => q[1]))) + ' to ' + cbuL(Math.max(...r.rows.map(q => q[1]))) : '') + '.' +
        (r.rows.length >= 2 ? ' <button class="cb-btn" type="button" data-act="rbUse">Use: make the design from ' + r.rows.length + ' stations</button>' : '') + '</div>';
      h += '<div class="cb-tw" style="max-height:40vh"><table id="cb-rbtable"><thead><tr><th>#</th><th>Along the line</th><th>Ø</th><th>RMS of the fit</th><th>Circle seen</th><th>Result</th></tr></thead><tbody>';
      r.stations.forEach((s, i) => {
        h += '<tr' + (s.ok ? '' : ' class="cb-refused"') + '><td>' + (i + 1) + '</td><td>' + cbuL(s.x) + '</td><td>' + (s.d ? cbuL(s.d, 2) : '-') + '</td><td>' + (s.rms != null ? cbuRms(s.rms) : '-') + '</td><td>' + (s.span != null ? s.span.toFixed(0) + '°' : '-') + '</td><td style="white-space:normal;min-width:16em">' + (s.ok ? 'kept' : 'refused: ' + esc(s.why)) + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    return h;
  }
  /* ---------------- hand-offs to the host (round three) ---------------- */
  /* the Sound tab: the host puts the design into its sections and opens the Sound tab; the notes say what the
     one-dimensional model leaves out (kinks) and what it joined (the tab takes ten sections) */
  function cbuHear() {
    if (typeof H.hear !== 'function') return;
    let notes = [];
    try { const r = H.hear(cbuD()); notes = (r && r.notes) || []; } catch (e) { cbuSay(e.message || String(e), true); return; }
    const el = $('cb-hear-msg');
    if (el) el.innerHTML = '<div class="cb-note cb-good">Sent to the Sound tab: ' + esc(cbuD().name) + ', ' + cbuL(window.ConeSound.segments(cbuD()).length) + ' along the centreline. Press Hear my exhaust there.</div>' + notes.map(n => '<div class="cb-note">' + esc(n) + '</div>').join('');
  }
  /* the Fusion add-in: the parts file to its buildCones action, or, with no add-in, the file saved with how to load it */
  /* the add-in is there (in the tab: the page runs in Fusion's panel; the bridge can come after the page has loaded) */
  function cbuFxOn() { return typeof H.fusion === 'function' && (typeof H.hasFusion !== 'function' || !!H.hasFusion()); }
  function cbuFusionJson() {
    const d = cbuD();
    return C.fusionJson(d, { codes: d.parts.map((p, i) => X.codeFor(S.set.codeTpl, d, i, p)) });
  }
  function cbuFusion() {
    const d = cbuD(), el = $('cb-fx-msg'), say = (t, bad) => { if (el) el.innerHTML = '<div class="cb-note' + (bad ? ' cb-badn' : ' cb-good') + '">' + esc(t) + '</div>'; };
    if (!d.parts.length) { say('No parts to build yet: make them from the definition, or pick a template.', true); return Promise.resolve(null); }
    const json = cbuFusionJson();
    window.__cbFusionJson = json;
    if (cbuFxOn()) {
      if (el) el.innerHTML = '<div class="cb-note">Building ' + d.parts.length + ' parts in Fusion, one body each, in a new component…</div>';
      return Promise.resolve(H.fusion(json)).then(r => { say((r && r.msg) || (r && r.ok ? 'Built in Fusion.' : 'Fusion did not answer.'), !(r && r.ok)); return r; }, e => { say(String(e && e.message || e), true); return null; });
    }
    const name = X.fileName(null, d, null, 'cbparts.json');
    return cbuSave(name, JSON.stringify(json, null, 1), 'application/json').then(r => {
      if (r && r.ok) say('Saved ' + name + ' (' + d.parts.length + ' parts). To build it in Fusion: with the Exhaust Tuner add-in running, Solid > Create > Build cone chain, and pick this file. Each part becomes one body named by its code, in a new component.');
      else say((r && r.msg) || 'Not saved.', !(r && r.msg === 'Not saved.'));
      return r;
    });
  }
  /* the host's two-stroke chamber (the 2-Stroke tab) as the current design, through the undo stack */
  function cbuTplFromTwo() {
    if (typeof H.fromTwo !== 'function') return;
    let nd = null;
    try { nd = H.fromTwo(); } catch (e) { cbuSay(e.message || String(e), true); return; }
    if (!nd) { cbuSay('The 2-Stroke tab has no chamber yet: open it and fill it in first.', true); return; }
    cbuDo('From the 2-Stroke tab', d => { nd.code = d.code; nd.index = d.index; nd.start = d.start; nd.offset = d.offset; return nd; });
    S.calc.fromDesign = false; S.sel = []; cbuRender();
    cbuSay('The 2-Stroke tab\'s chamber is the design now (' + nd.parts.length + ' parts). Undo brings the last design back.');
  }
  /* a design from elsewhere (the 2-Stroke tab's "Open in Cone Builder"): kept as its own pipe in the project under key,
     so the pipe the builder was working on stays; the same key again replaces that pipe (Undo brings it back) */
  function cbuOpenDesign(nd, key) {
    if (!H.started) throw new Error('The Cone Builder has not started yet.');
    cbuSync();
    const ds = S.project.designs, i = key ? ds.findIndex(d => d.from === key) : -1;
    nd.from = key || null;
    if (i >= 0) {
      S.project.current = i; S.sel = [];
      cbuDo('From the 2-Stroke tab', d => { nd.code = d.code; nd.index = d.index; nd.offset = d.offset; nd.start = d.start; return nd; });
    } else {
      nd.code = nd.code || 'CB';
      ds.push(nd); S.editors.push(C.editor(nd)); S.project.current = ds.length - 1; S.sel = [];
      if (S.project.compare === S.project.current) S.project.compare = null;
    }
    S.calc.fromDesign = false; S.flatPart = 0;
    cbuStore(); cbuRender();
    return S.project.current;
  }

  /* ---------------- paths and several pipes (cone_path.js) ---------------- */
  const PTH = { loaded: null, msg: '', src: 'loaded' };
  function cbuPathsTab() {
    if (!window.ConePath) return '<div class="cb-note">The path tools are not loaded on this page.</div>';
    const pr = S.project, cur = pr.current;
    let h = '<h3 style="font-size:14px;margin:4px 0">Pipes in this project</h3><p class="cb-small">One design per pipe (for example one per cylinder), each with its own offset from the project origin. Work on one at a time; another can be shown beside it for comparison (dashed blue in the side view, the chart and the 3D view).</p>';
    h += '<div class="cb-tw"><table><thead><tr><th>#</th><th>Pipe</th><th>Parts</th><th>Centreline length</th><th>Offset X</th><th>Offset Y</th><th>Offset Z</th><th>Working on</th><th>Compare</th><th></th></tr></thead><tbody>';
    pr.designs.forEach((d, i) => {
      const L = d.parts.reduce((a, q) => a + C.centreLen(q), 0), off = d.offset || [0, 0, 0];
      h += '<tr' + (i === cur ? ' class="cb-selr"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(d.name) + '</td><td>' + d.parts.length + '</td><td>' + cbuL(L) + '</td>' +
        [0, 1, 2].map(k => '<td><input type="number" step="any" data-doff="' + i + '" data-k="' + k + '" value="' + cbuIn(off[k]) + '"><div class="cb-alt">' + cbuAlt(off[k]) + '</div></td>').join('') +
        '<td>' + (i === cur ? 'this one' : '<button class="cb-btn" type="button" data-dswitch="' + i + '">Work on it</button>') + '</td>' +
        '<td><input type="radio" name="cb-cmp" data-dcmp="' + i + '"' + (pr.compare === i ? ' checked' : '') + (i === cur ? ' disabled' : '') + ' aria-label="compare with this pipe"></td>' +
        '<td><button class="cb-btn" type="button" data-ddel="' + i + '"' + (pr.designs.length < 2 ? ' disabled' : '') + '>Remove</button></td></tr>';
    });
    h += '</tbody></table></div><div class="cb-row"><button class="cb-btn" type="button" data-act="pipeCopy">Copy this pipe</button><button class="cb-btn" type="button" data-act="pipeNew">New empty pipe</button><button class="cb-btn" type="button" data-act="pipeNoCmp">No comparison</button></div>';
    h += '<h3 style="font-size:14px;margin:14px 0 4px">Paths</h3><p class="cb-small">A path is the centreline as 3D points. Cones laid on a path keep their lengths; each ends on the line and its angles and rotation are worked out again (Undo brings the old ones back). A chain longer than the path carries on straight.</p>';
    h += '<div class="cb-row"><button class="cb-btn" type="button" data-act="pathSave">Save this pipe\'s path</button><label class="cb-btn" style="display:inline-flex;align-items:center">Load a path file<input type="file" id="cb-pathfile" accept=".json,application/json" hidden></label>' +
      (PTH.loaded ? '<span class="cb-small">Loaded: ' + esc(PTH.loaded.name) + ', ' + PTH.loaded.points.length + ' points, ' + cbuL(window.ConePath.cum(PTH.loaded.points).pop()) + ' long (drawn red in the 3D view).</span>' : '') + '</div>';
    const srcs = (PTH.loaded ? [['loaded', 'the loaded path']] : []).concat(pr.designs.map((d, i) => i === cur ? null : ['d' + i, 'the path of ' + d.name]).filter(Boolean));
    if (srcs.length) {
      if (!srcs.some(x => x[0] === PTH.src)) PTH.src = srcs[0][0];
      h += '<div class="cb-row">' + cbuSelField('Path to use', 'pth.src', PTH.src, srcs) + '<button class="cb-btn" type="button" data-act="pathAlign">Align all cones to it</button><button class="cb-btn" type="button" data-act="pathLay">Lay from the picked cone on</button></div>';
    } else h += '<p class="cb-small">Load a path, or add a second pipe, to lay cones along it.</p>';
    if (PTH.msg) h += '<div class="cb-note cb-good" id="cb-pathmsg">' + esc(PTH.msg) + '</div>';
    return h;
  }
  function cbuPathPts() {
    if (PTH.src === 'loaded') return PTH.loaded ? { pts: PTH.loaded.points, name: '' } : null;
    const i = +String(PTH.src).slice(1), d = S.project.designs[i];
    return d ? { pts: window.ConePath.path(d).points, name: d.name } : null;
  }
  function cbuPathRun(lay) {
    const src = cbuPathPts(); if (!src) { cbuSay('Load a path first.', true); return; }
    if (lay && !S.sel.length) { cbuSay('Pick the cone to start from: click its number in the parts table.', true); return; }
    let rep = null;
    const ok = cbuDo(lay ? 'Lay on a path' : 'Align to a path', d => { const r = window.ConePath.align(d, src.pts, { from: lay ? S.sel[0] : 0 }); rep = r; return r.design; }, true);
    if (ok && rep) { PTH.msg = window.ConePath.report(rep, src.name, v => cbuL(v, 2)); window.__cbPathReport = rep; cbuRenderTab(); cbuSay(PTH.msg); }
  }
  /* ---------------- bend library (cone_bends.js, bends_data.js) ---------------- */
  const BND = { near: true, angle: '', mat: '', text: '', own: { name: '', od: 50.8, wall: 1.65, clr: 76.2, angle: 90, matClass: 'stainless' } };
  function cbuPartOd(d, p) { return !p ? 0 : p.kind === 'bend' ? p.od : (d.sizes === 'outside' ? p.d1 : p.d1 + 2 * d.t); }
  function cbuBendsTab() {
    if (!window.ConeBends || !window.CONE_BENDS) return '<div class="cb-note">The bend library is not loaded on this page.</div>';
    const lib = window.CONE_BENDS.bends, d = cbuD(), i = S.sel[0], part = d.parts[i], od = cbuPartOd(d, part), own = S.project.ownBends || [];
    let h = part ? '<p class="cb-small">Picked part ' + (i + 1) + ' (' + (part.kind === 'bend' ? 'a bend' : 'a ' + (part.tube ? 'tube' : 'cone')) + '), outside Ø ' + cbuL(od) + '.' + (BND.near ? ' Showing bends from ' + cbuL(od * 0.9) + ' to ' + cbuL(od * 1.1) + '.' : '') + ' Use puts the bend in its place.</p>' : '<p class="cb-small">Pick a part in the table to use a bend for it; meanwhile every size is listed.</p>';
    if (part && C.bendModified(part)) h += '<div class="cb-note">This bend is cut to ' + part.angle.toFixed(1) + '°, not the library\'s ' + part.libAngle + '°. <button class="cb-btn" type="button" data-act="bendLibAngle">Back to ' + part.libAngle + '°</button></div>';
    h += '<div class="cb-row">' + cbuChk('Within 10 % of the part', 'bnd.near', BND.near) + cbuSelField('Angle', 'bnd.angle', BND.angle, [['', 'any']].concat(window.ConeBends.angles(lib.concat(own)).map(a => [a, a + '°']))) +
      cbuSelField('Material', 'bnd.mat', BND.mat, [['', 'any']].concat(window.ConeBends.MATS.map(m => [m, m]))) +
      '<label class="cb-f"><span>Search: maker, part number, size</span><input type="text" data-btext="1" value="' + esc(BND.text) + '" size="16"></label><button class="cb-btn" type="button" data-act="bendClear">Clear the filters</button></div>';
    const rows = window.ConeBends.filter(lib, { od: BND.near ? od : 0, angle: BND.angle === '' ? null : BND.angle, mat: BND.mat, text: BND.text, own });
    h += '<p class="cb-small" id="cb-bendcount">' + rows.length + ' of ' + (lib.length + own.length) + ' bends' + (own.length ? ' (' + own.length + ' own)' : '') + (rows.length > 150 ? ', the first 150 shown' : '') + '. Rows without a part number are sizes the named suppliers sell. ' + esc(window.CONE_BENDS.note.split('. ').slice(-1)[0]) + '</p>';
    h += '<div class="cb-tw" style="max-height:48vh"><table><thead><tr><th>Supplier</th><th>Part number</th><th>OD</th><th>Wall</th><th>CLR</th><th>Angle</th><th>Material</th><th>Legs</th><th></th></tr></thead><tbody>';
    rows.slice(0, 150).forEach(b => {
      h += '<tr><td>' + esc(b.own ? 'own' : b.brand) + '</td><td>' + esc(b.pn || '-') + '</td><td>' + cbuL(b.od_mm) + '</td><td>' + (b.wall_mm != null ? cbuL(b.wall_mm, 2) : '-') + '</td><td>' + cbuL(b.clr_mm) + ' <span class="cb-alt">' + (b.clr_mm / b.od_mm).toFixed(2) + 'D</span></td><td>' + b.angle + '°</td><td>' + esc(b.material || b.matClass) + '</td><td>' +
        (b.legs_in ? b.legs_in.map(x => x == null ? '?' : cbuL(x * 25.4, 0)).join(' / ') : '-') + '</td><td><button class="cb-btn" type="button" data-usebend="' + esc(b.id) + '"' + (part ? '' : ' disabled') + '>Use</button></td></tr>';
    });
    if (!rows.length) h += '<tr><td colspan="9">No bend matches. Switch off the 10 % filter or another filter, or add your own below.</td></tr>';
    h += '</tbody></table></div>';
    const o = BND.own;
    h += '<h3 style="font-size:14px;margin:14px 0 4px">Your own bends</h3><p class="cb-small">Sizes you can buy or bend yourself; kept with the project.</p><div class="cb-row">' +
      '<label class="cb-f"><span>Name</span><input type="text" data-owntext="1" value="' + esc(o.name) + '" size="12"></label>' + cbuLenField('Outside Ø', 'bnd.own.od', o.od) + cbuLenField('Wall', 'bnd.own.wall', o.wall) + cbuLenField('Centreline radius', 'bnd.own.clr', o.clr) +
      cbuNumField('Angle', 'bnd.own.angle', o.angle, '°') + cbuSelField('Material', 'bnd.own.matClass', o.matClass, window.ConeBends.MATS.map(m => [m, m])) + '<button class="cb-btn" type="button" data-act="ownAdd">Add</button></div>';
    if (own.length) h += '<div class="cb-row">' + own.map((b, k) => '<span class="cb-tag">' + esc(b.pn) + ': ' + esc(cbuL(b.od_mm)) + ', ' + b.angle + '° on ' + esc(cbuL(b.clr_mm)) + ' <button class="cb-btn" type="button" data-owndel="' + k + '" style="min-height:22px;padding:0 6px">Remove</button></span>').join(' ') + '</div>';
    return h;
  }
  function cbuUseBend(id) {
    const lib = window.CONE_BENDS.bends.concat(S.project.ownBends || []), b = lib.find(x => x.id === id), i = S.sel[0];
    if (!b) return; if (i == null) { cbuSay('Pick a part first.', true); return; }
    const before = C.place(cbuD());
    if (cbuDo('Use bend ' + (b.pn || b.brand), d => C.ops.useBend(d, i, window.ConeBends.lib(b)), true)) {
      const after = C.place(cbuD()), L = after.length - 1, mv = before.length === after.length && L >= 0 ? C.vec.dist(before[L].e, after[L].e) : 0;
      cbuSay('Part ' + (i + 1) + ' is now ' + (b.own ? 'your bend ' : (b.brand + ' ')) + (b.pn || '') + ' (' + b.angle + '° on ' + cbuL(b.clr_mm) + ')' + (b.wall_mm == null ? '; the wall is not listed, so the sheet thickness is used' : '') + (mv > 0.01 ? '. The end of the pipe moved ' + cbuL(mv) + '.' : '.'));
    }
  }
  function cbuPageApi() {
    return Object.assign(cbuViewApi(), {
      setProject: (p) => { cbuSetProject(p); cbuStore(); cbuRender(); },
      switchTo: (i) => { cbuSync(); S.project.current = i; S.sel = []; cbuRender(); cbuStore(); },
      editors: () => S.editors, addDesign: (d) => { S.project.designs.push(d); S.editors.push(C.editor(d)); cbuStore(); cbuRender(); },
      removeDesign: (i) => { if (S.project.designs.length < 2) throw new Error('A project keeps at least one design.'); S.project.designs.splice(i, 1); S.editors.splice(i, 1); if (S.project.compare === i) S.project.compare = null; S.project.current = Math.min(S.project.current, S.project.designs.length - 1); cbuStore(); cbuRender(); },
      store: cbuStore, render: cbuRender, in: cbuIn, out: cbuOut, alt: cbuAlt, unit: cbuUnit
    });
  }

  /* ---------------- flat pattern tab ---------------- */
  function cbuFlatOpt() { const s = S.set; return { n: s.n, maxSeg: s.maxSeg, allowLen: s.allowLen, allowCirc: s.allowCirc, side: s.side, marks: s.marks }; }
  function cbuFlatTab() {
    const d = cbuD();
    const cones = d.parts.map((p, i) => [i, p]).filter(x => x[1].kind !== 'bend');
    if (!cones.length) return '<div class="cb-note">No cone or tube parts to unroll yet.</div>';
    if (!d.parts[S.flatPart] || d.parts[S.flatPart].kind === 'bend') S.flatPart = cones[0][0];
    const p = d.parts[S.flatPart], s = S.set;
    let h = '<div class="cb-row">' + cbuSelField('Part', 'flatPart', S.flatPart, cones.map(([i, q]) => [i, (i + 1) + ' ' + X.codeFor(s.codeTpl, d, i, q)])) +
      cbuSelField('Face up when cut', 'set.side', s.side, [['outside', 'outside (marking side out)'], ['inside', 'inside']]) +
      cbuNumField('Points round', 'set.n', s.n, '', ' step="1" min="16"') + cbuLenField('Longest line piece (0: any)', 'set.maxSeg', s.maxSeg) +
      cbuLenField('Allowance at each end', 'set.allowLen', s.allowLen) + cbuLenField('Allowance round (in all)', 'set.allowCirc', s.allowCirc) + cbuChk('Quarter ticks', 'set.marks', s.marks) + '</div>';
    const pat = FL.pattern(p, d, cbuFlatOpt());
    if (!pat || pat.error) return h + '<div class="cb-note cb-badn">' + esc(pat ? pat.error : 'No pattern.') + '</div>';
    const I = pat.info;
    h += '<div class="cb-figs">' +
      '<div class="cb-fig"><b>' + cbuL(I.width) + '</b><span>blank width</span></div><div class="cb-fig"><b>' + cbuL(I.height) + '</b><span>blank height</span></div>' +
      (I.kind === 'cone' ? '<div class="cb-fig"><b>' + cbuL(I.rhoSmall) + '</b><span>small arc radius (about the apex)</span></div><div class="cb-fig"><b>' + cbuL(I.rhoLarge) + '</b><span>large arc radius</span></div><div class="cb-fig"><b>' + I.sweepDeg.toFixed(2) + '°</b><span>sweep of the blank</span></div>' : '') +
      '<div class="cb-fig"><b>' + cbuL(I.seamLen) + '</b><span>seam length</span></div><div class="cb-fig"><b>' + cbuL(I.startLen) + '</b><span>start edge, along the cut</span></div>' +
      '<div class="cb-fig"><b>' + cbuL(I.endLen) + '</b><span>end edge, along the cut</span></div>' +
      '<div class="cb-fig"><b>' + cbuL(I.thickness, 2) + '</b><span>' + (I.surface === 'outside' ? 'tube wall: a wrap template for the outside' : 'sheet, developed on the mid-wall') + '</span></div></div>';
    h += '<div class="cb-view" id="cb-flatview">' + cbuFlatSvg(pat, X.codeFor(s.codeTpl, d, S.flatPart, p)) + '</div>';
    const w = FL.warnings(d, { thickLimit: s.thickLimit }).filter(x => x.k !== 'seam' || true);
    if (w.length) h += w.slice(0, 6).map(x => '<div class="cb-note">' + esc(x.t) + '</div>').join('');
    return h;
  }
  function cbuFlatSvg(pat, code) {
    const I = pat.info, pad = Math.max(I.width, I.height) * 0.08 + 10, fs = (Math.max(I.width, I.height) + 2 * pad) / 45;
    const W = I.width + 2 * pad + fs * 11, H = I.height + 2 * pad;
    const sx = x => (x + pad).toFixed(2), sy = y => (I.height - y + pad).toFixed(2);
    let s = '<svg xmlns="http' + '://www.w3.org/2000/svg" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '" width="100%" style="max-height:60vh" role="img" aria-label="flat pattern of part ' + esc(code) + '">';
    s += '<path d="M' + pat.outline.map(q => sx(q[0]) + ' ' + sy(q[1])).join(' L') + ' Z" fill="color-mix(in srgb, var(--accent) 12%, transparent)" stroke="var(--bad)" stroke-width="' + (fs / 8).toFixed(2) + '"/>';
    pat.marks.forEach(m => { s += '<path d="M' + m.pts.map(q => sx(q[0]) + ' ' + sy(q[1])).join(' L') + '" stroke="var(--ok)" stroke-width="' + (fs / 8).toFixed(2) + '" fill="none"/>'; });
    X.partEntities(pat, code, 0, 0, { textMode: 'strokes', textH: S.set.textH, textOffset: S.set.textOffset }).slice(1 + pat.marks.length).forEach(e => { s += '<path d="M' + e.pts.map(q => sx(q[0]) + ' ' + sy(q[1])).join(' L') + '" stroke="var(--ok)" stroke-width="' + (fs / 10).toFixed(2) + '" fill="none"/>'; });
    const dim = (x1, y1, x2, y2, t, off, vert) => {
      const a = vert ? [x1 + off, y1] : [x1, y1 - off], b = vert ? [x2 + off, y2] : [x2, y2 - off];
      return '<path d="M' + sx(a[0]) + ' ' + sy(a[1]) + ' L' + sx(b[0]) + ' ' + sy(b[1]) + '" stroke="var(--muted)" stroke-width="' + (fs / 14).toFixed(2) + '" marker-start="url(#cbar)" marker-end="url(#cbar)"/>' +
        '<text x="' + sx((a[0] + b[0]) / 2 + (vert ? fs * 0.6 : 0)) + '" y="' + sy((a[1] + b[1]) / 2 - (vert ? 0 : fs * 1.2)) + '" font-size="' + fs.toFixed(2) + '" fill="var(--ink)" text-anchor="' + (vert ? 'start' : 'middle') + '">' + esc(t) + '</text>';
    };
    s += '<defs><marker id="cbar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--muted)"/></marker></defs>';
    s += dim(0, 0, I.width, 0, cbuL(I.width), pad * 0.5, false);
    s += dim(I.width, 0, I.width, I.height, cbuL(I.height), pad * 0.3, true);
    s += '<text x="' + sx(I.width / 2) + '" y="' + (pad * 0.55).toFixed(2) + '" font-size="' + fs.toFixed(2) + '" fill="var(--muted)" text-anchor="middle">Part ' + esc(code) + ', ' + (I.side === 'inside' ? 'inside' : 'outside') + ' face up, seam at the two side edges</text>';
    return s + '</svg>';
  }

  /* ---------------- side view (2D) ---------------- */
  const PLANES = { side: [[1, 0, 0], [0, 0, 1], 'side (X across, Z up)'], top: [[1, 0, 0], [0, 1, 0], 'top (X across, Y up)'], front: [[0, 1, 0], [0, 0, 1], 'front (Y across, Z up)'] };
  /* the drawing of one design in the chosen plane: outlines, face lines, centreline, part numbers (mm) */
  function cbuSideGeom(d, plane, hydro) {
    const P = PLANES[plane], h = P[0], v = P[1], vd = C.vec.cross(h, v), pr = q => [C.vec.dot(q, h), C.vec.dot(q, v)];
    const pl = C.place(d), out = { polys: [], centre: [], nums: [], left: [], right: [] };
    out.centre = C.centreline(d).map(pr);
    pl.forEach((f, i) => {
      const p = f.part, R = C.radii(p, d, 'outside');
      if (p.kind === 'bend') {
        const n = Math.max(6, Math.ceil(p.angle / 6)), A = p.angle * Math.PI / 180, L = [], Rr = [];
        for (let k = 0; k <= n; k++) {
          const th = A * k / n, c = C.vec.add(f.o, C.vec.add(C.vec.scale(f.start.n, p.clr * Math.sin(th)), C.vec.scale(f.t, p.clr * (1 - Math.cos(th)))));
          const tg = C.vec.add(C.vec.scale(f.start.n, Math.cos(th)), C.vec.scale(f.t, Math.sin(th)));
          let sd = C.vec.cross(tg, vd); if (C.vec.len(sd) < 1e-9) sd = C.vec.cross(tg, h); sd = C.vec.norm(sd);
          L.push(pr(C.vec.add(c, C.vec.scale(sd, R.r1)))); Rr.push(pr(C.vec.sub(c, C.vec.scale(sd, R.r1))));
        }
        out.polys.push({ pts: L.concat(Rr.slice().reverse()), closed: true, i, bend: true });
        out.left.push(...L); out.right.push(...Rr);
      } else {
        let sd = C.vec.cross(f.z, vd); if (C.vec.len(sd) < 1e-9) sd = f.ex; sd = C.vec.norm(sd);
        const phs = [Math.atan2(C.vec.dot(sd, f.ey), C.vec.dot(sd, f.ex))]; phs.push(phs[0] + Math.PI);
        const k = (R.r2 - R.r1) / p.len, T1 = Math.tan(p.a1 * Math.PI / 180), T2 = Math.tan(p.a2 * Math.PI / 180);
        const at = (ph, z) => { const r = R.r1 + k * z; return pr(C.vec.add(f.o, C.vec.add(C.vec.scale(f.z, z), C.vec.add(C.vec.scale(f.ex, r * Math.cos(ph)), C.vec.scale(f.ey, r * Math.sin(ph)))))); };
        const z0 = ph => R.r1 * Math.cos(ph) * T1 / (1 - k * Math.cos(ph) * T1), z1 = ph => (p.len - R.r1 * Math.cos(ph) * T2) / (1 + k * Math.cos(ph) * T2);
        const a = phs[0], b = phs[1];
        out.polys.push({ pts: [at(a, z0(a)), at(a, z1(a)), at(b, z1(b)), at(b, z0(b))], closed: true, i });
        for (const which of [0, 1]) { const ring = []; for (let j = 0; j <= 36; j++) { const ph = 2 * Math.PI * j / 36; ring.push(at(ph, which ? z1(ph) : z0(ph))); } out.polys.push({ pts: ring, closed: false, i, face: true }); }
        out.left.push(at(a, z0(a)), at(a, z1(a))); out.right.push(at(b, z0(b)), at(b, z1(b)));
      }
      out.nums.push({ at: pr(C.vec.lerp(f.o, f.e, 0.5)), t: String(i + 1) });
    });
    if (hydro) out.smooth = [cbuSmooth(out.left), cbuSmooth(out.right)];
    return out;
  }
  /* a smooth curve through points (Catmull-Rom, 8 steps between each pair) */
  function cbuSmooth(pts) {
    const q = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-6), out = [];
    for (let i = 0; i + 1 < q.length; i++) {
      const p0 = q[Math.max(0, i - 1)], p1 = q[i], p2 = q[i + 1], p3 = q[Math.min(q.length - 1, i + 2)];
      for (let s = 0; s < 8; s++) { const t = s / 8, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); }
    }
    if (q.length) out.push(q[q.length - 1]);
    return out;
  }
  function cbuSideTab() {
    const o = S.side, inch = U() === 'in';
    const grids = inch ? [[12.7, '1/2 in'], [50.8, '2 in'], [101.6, '4 in']] : [[10, '10 mm'], [50, '50 mm'], [100, '100 mm']];
    if (!grids.some(g => Math.abs(g[0] - o.grid) < 1e-9)) o.grid = grids[1][0];
    let h = '<div class="cb-row">' + cbuSelField('Seen from', 'side.plane', o.plane, Object.keys(PLANES).map(k => [k, PLANES[k][2]])) +
      cbuSelField('Grid', 'side.grid', o.grid, grids.map(g => [g[0], g[1] + ' (' + (inch ? (g[0]).toFixed(1) + ' mm' : (g[0] / 25.4).toFixed(2) + ' in') + ')'])) +
      cbuChk('Part numbers', 'side.nums', o.nums) + cbuChk('Smooth outline (hydroformed)', 'side.hydro', o.hydro) + cbuChk('Comparison over it', 'side.cmp', o.cmp) +
      cbuLenField('Text height', 'side.textH', o.textH) + cbuNumField('Scale', 'side.scale', o.scale, '× fit', ' step="0.25" min="0.25"') + '</div>';
    h += '<div class="cb-view" id="cb-sideview">' + cbuSideSvg() + '</div>';
    h += '<div class="cb-row"><button class="cb-btn" type="button" data-act="sideDxf">Save as DXF</button><button class="cb-btn" type="button" data-act="sideSvg">Save as SVG</button><button class="cb-btn" type="button" data-act="sidePng">Save as PNG</button></div>';
    return h;
  }
  function cbuSideSvg() {
    const o = S.side, d = cbuD(), g = cbuSideGeom(d, o.plane, o.hydro);
    const cmpD = o.cmp && S.project.compare != null && S.project.designs[S.project.compare] && S.project.compare !== S.project.current ? S.project.designs[S.project.compare] : null;
    const gc = cmpD ? cbuSideGeom(cmpD, o.plane, o.hydro) : null;
    const all = [].concat(...g.polys.map(p => p.pts), g.centre, gc ? [].concat(...gc.polys.map(p => p.pts)) : []);
    if (!all.length) return '<div class="cb-note">Nothing to draw yet.</div>';
    let x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1])), y1 = Math.max(...all.map(p => p[1]));
    const gs = o.grid, pad = gs; x0 = Math.floor((x0 - pad) / gs) * gs; x1 = Math.ceil((x1 + pad) / gs) * gs; y0 = Math.floor((y0 - pad) / gs) * gs; y1 = Math.ceil((y1 + pad) / gs) * gs;
    const W = x1 - x0, H = y1 - y0, X0 = q => (q[0] - x0).toFixed(2), Y0 = q => (y1 - q[1]).toFixed(2), sw = Math.max(W, H) / 900;
    const path = (pts, cl) => 'M' + pts.map(q => X0(q) + ' ' + Y0(q)).join(' L') + (cl ? ' Z' : '');
    let s = '<svg xmlns="http' + '://www.w3.org/2000/svg" id="cb-sidesvg" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '" width="' + (100 * o.scale) + '%" role="img" aria-label="side view">';
    s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="var(--well)"/>';
    for (let x = x0; x <= x1 + 1e-9; x += gs) s += '<line x1="' + (x - x0).toFixed(2) + '" y1="0" x2="' + (x - x0).toFixed(2) + '" y2="' + H.toFixed(2) + '" stroke="var(--grid)" stroke-width="' + sw.toFixed(3) + '"/>';
    for (let y = y0; y <= y1 + 1e-9; y += gs) s += '<line x1="0" y1="' + (y1 - y).toFixed(2) + '" x2="' + W.toFixed(2) + '" y2="' + (y1 - y).toFixed(2) + '" stroke="var(--grid)" stroke-width="' + sw.toFixed(3) + '"/>';
    const draw = (G, col, dash) => {
      let t = '';
      if (o.hydro && G.smooth) G.smooth.forEach(c => { t += '<path d="' + path(c) + '" fill="none" stroke="' + col + '" stroke-width="' + (sw * 2).toFixed(3) + '"' + dash + '/>'; });
      else G.polys.forEach(p => { const selp = !dash && S.sel.indexOf(p.i) >= 0; t += '<path d="' + path(p.pts, p.closed) + '" fill="' + (p.closed && !dash ? (selp ? 'color-mix(in srgb, var(--sel) 30%, transparent)' : 'color-mix(in srgb, var(--accent) 10%, transparent)') : 'none') + '" stroke="' + (selp ? 'var(--sel)' : col) + '" stroke-width="' + (sw * (p.face ? 1 : 1.6)).toFixed(3) + '"' + dash + '/>'; });
      t += '<path d="' + path(G.centre) + '" fill="none" stroke="' + col + '" stroke-width="' + sw.toFixed(3) + '" stroke-dasharray="' + (sw * 8).toFixed(2) + ' ' + (sw * 4).toFixed(2) + '"/>';
      return t;
    };
    if (gc) s += draw(gc, 'var(--cmp)', ' stroke-dasharray="' + (sw * 6).toFixed(2) + ' ' + (sw * 3).toFixed(2) + '"');
    s += draw(g, 'var(--ink)', '');
    const th = Math.max(o.textH, Math.max(W, H) / 70);
    if (o.nums) g.nums.forEach(n => { s += '<text x="' + X0(n.at) + '" y="' + Y0(n.at) + '" font-size="' + th.toFixed(2) + '" fill="var(--accent)" text-anchor="middle" dominant-baseline="middle" font-weight="700">' + n.t + '</text>'; });
    const sb = gs * 2;
    s += '<g><rect x="' + (gs * 0.5).toFixed(2) + '" y="' + (H - gs * 0.7).toFixed(2) + '" width="' + sb.toFixed(2) + '" height="' + (gs * 0.12).toFixed(2) + '" fill="var(--ink)"/><text x="' + (gs * 0.5).toFixed(2) + '" y="' + (H - gs * 0.85).toFixed(2) + '" font-size="' + Math.max(th * 0.8, gs * 0.18).toFixed(2) + '" fill="var(--ink)">' + esc(cbuL(sb)) + ', grid ' + esc(cbuL(gs)) + '</text></g>';
    if (gc) s += '<text x="' + (W - gs * 0.5).toFixed(2) + '" y="' + (gs * 0.6).toFixed(2) + '" font-size="' + Math.max(th * 0.8, gs * 0.18).toFixed(2) + '" text-anchor="end" fill="var(--cmp)">Dashed blue: ' + esc(cmpD.name) + '</text>';
    return s + '</svg>';
  }
  function cbuSideFiles(kind) {
    const d = cbuD(), g = cbuSideGeom(d, S.side.plane, S.side.hydro);
    const base = X.fileName(null, d, null, kind, { postfix: ' ' + S.side.plane + ' view' });
    if (kind === 'dxf') {
      const ents = [];
      (S.side.hydro && g.smooth ? g.smooth.map(c => ({ pts: c, closed: false })) : g.polys).forEach(p => ents.push({ type: 'poly', layer: 'OUTLINE', color: 7, pts: p.pts, closed: !!p.closed }));
      ents.push({ type: 'poly', layer: 'CENTRE', color: 1, pts: g.centre, closed: false });
      if (S.side.nums) g.nums.forEach(n => ents.push({ type: 'text', layer: 'TEXT', color: 3, x: n.at[0], y: n.at[1], h: S.side.textH, rot: 0, text: n.t }));
      cbuSave(base, X.dxf(ents, { units: U(), layers: [{ name: 'OUTLINE', color: 7 }, { name: 'CENTRE', color: 1 }, { name: 'TEXT', color: 3 }] }), 'application/dxf');
      return;
    }
    const svgEl = $('cb-sidesvg'); if (!svgEl) return;
    const cs = getComputedStyle(document.documentElement);
    let txt = new XMLSerializer().serializeToString(svgEl).replace(/var\(--([a-z0-9-]+)\)/g, (m, n) => cs.getPropertyValue('--' + n).trim() || '#888').replace(/color-mix\([^)]*\)\)?/g, 'none');
    if (kind === 'svg') { cbuSave(base, txt, 'image/svg+xml'); return; }
    const vb = svgEl.viewBox.baseVal, scale = Math.min(4, 2400 / Math.max(vb.width, vb.height));
    const img = new Image();
    img.onload = () => { const cv = document.createElement('canvas'); cv.width = Math.round(vb.width * scale); cv.height = Math.round(vb.height * scale); const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, cv.width, cv.height); cv.toBlob(b => { b.arrayBuffer().then(ab => cbuSave(base, new Uint8Array(ab), 'image/png')); }, 'image/png'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(txt.replace('width="' + (100 * S.side.scale) + '%"', 'width="' + vb.width + '" height="' + vb.height + '"'));
  }

  /* ---------------- chart ---------------- */
  function cbuChartTab() {
    const o = S.chart;
    return '<div class="cb-row">' + cbuChk('Definition', 'chart.def', o.def) + cbuChk('Parts', 'chart.parts', o.parts) + cbuChk('Spline', 'chart.spline', o.spline) + cbuChk('Comparison', 'chart.cmp', o.cmp) + '</div><div class="cb-view">' + cbuChartSvg() + '</div>';
  }
  function cbuSeriesParts(d) { const pts = []; let x = 0; d.parts.forEach(p => { const L = C.centreLen(p); pts.push([[x, p.d1], [x + L, p.d2]]); x += L; }); return pts; }
  function cbuChartSvg() {
    const o = S.chart, d = cbuD(), series = [];
    if (o.def && d.groups.length) { let x = 0; series.push({ name: 'Definition', col: 'var(--t4)', segs: d.groups.map(g => { const s = [[x, g.d1], [x + g.len, g.d2]]; x += g.len; return s; }), w: 2.2 }); }
    if (o.spline && d.groups.some(g => g.shape === 'spline')) { const pr = C.profile(d.groups), pts = []; for (let k = 0; k <= 200; k++) { const x = pr.total * k / 200; pts.push([x, pr.at(x)]); } series.push({ name: 'Spline', col: 'var(--t6)', segs: [pts], w: 1.6 }); }
    if (o.parts && d.parts.length) series.push({ name: 'Parts', col: 'var(--accent)', segs: cbuSeriesParts(d), w: 2.6, dots: true });
    const cmp = S.project.compare != null && S.project.compare !== S.project.current ? S.project.designs[S.project.compare] : null;
    if (o.cmp && cmp) series.push({ name: 'Comparison: ' + cmp.name, col: 'var(--cmp)', segs: cbuSeriesParts(cmp), w: 1.6, dash: true });
    const pts = [].concat(...series.map(s => [].concat(...s.segs)));
    if (!pts.length) return '<div class="cb-note">Nothing to chart yet.</div>';
    const W = 760, H = 360, ml = 64, mr = 64, mt = 34, mb = 44;
    const xm = Math.max(...pts.map(p => p[0])) || 1, ym = Math.max(...pts.map(p => p[1])) * 1.08 || 1;
    const inch = U() === 'in', f = inch ? 25.4 : 1;
    const nice = (m) => { const r = m / 6, p = Math.pow(10, Math.floor(Math.log10(r))), n = r / p; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p; };
    const sx = x => ml + (W - ml - mr) * x / xm, sy = y => H - mb - (H - mt - mb) * y / ym;
    let s = '<svg xmlns="http' + '://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="diameter along the length">';
    const dx = nice(xm / f) * f, dy = nice(ym / f) * f, dx2 = nice(xm / (inch ? 1 : 25.4)) * (inch ? 1 : 25.4), dy2 = nice(ym / (inch ? 1 : 25.4)) * (inch ? 1 : 25.4);
    for (let x = 0; x <= xm + 1e-9; x += dx) s += '<line x1="' + sx(x) + '" y1="' + mt + '" x2="' + sx(x) + '" y2="' + (H - mb) + '" stroke="var(--grid)"/><text x="' + sx(x) + '" y="' + (H - mb + 14) + '" font-size="11" text-anchor="middle" fill="var(--muted)">' + +(x / f).toFixed(2) + '</text>';
    for (let x = 0; x <= xm + 1e-9; x += dx2) s += '<text x="' + sx(x) + '" y="' + (mt - 6) + '" font-size="10" text-anchor="middle" fill="var(--faint)">' + +(x / (inch ? 1 : 25.4)).toFixed(2) + '</text>';
    for (let y = 0; y <= ym + 1e-9; y += dy) s += '<line x1="' + ml + '" y1="' + sy(y) + '" x2="' + (W - mr) + '" y2="' + sy(y) + '" stroke="var(--grid)"/><text x="' + (ml - 6) + '" y="' + (sy(y) + 4) + '" font-size="11" text-anchor="end" fill="var(--muted)">' + +(y / f).toFixed(2) + '</text>';
    for (let y = 0; y <= ym + 1e-9; y += dy2) s += '<text x="' + (W - mr + 6) + '" y="' + (sy(y) + 4) + '" font-size="10" fill="var(--faint)">' + +(y / (inch ? 1 : 25.4)).toFixed(2) + '</text>';
    const u1 = inch ? 'in' : 'mm', u2 = inch ? 'mm' : 'in';
    s += '<text x="' + ((ml + W - mr) / 2) + '" y="' + (H - 8) + '" font-size="12" text-anchor="middle" fill="var(--ink)">Length along the centreline, ' + u1 + ' (top: ' + u2 + ')</text>';
    s += '<text x="14" y="' + ((mt + H - mb) / 2) + '" font-size="12" text-anchor="middle" fill="var(--ink)" transform="rotate(-90 14 ' + ((mt + H - mb) / 2) + ')">Diameter, ' + u1 + ' (right: ' + u2 + ')</text>';
    series.forEach((se, k) => {
      se.segs.forEach(sg => { s += '<path d="M' + sg.map(p => sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1)).join(' L') + '" fill="none" stroke="' + se.col + '" stroke-width="' + se.w + '"' + (se.dash ? ' stroke-dasharray="6 4"' : '') + '/>'; if (se.dots) sg.forEach(p => { s += '<circle cx="' + sx(p[0]).toFixed(1) + '" cy="' + sy(p[1]).toFixed(1) + '" r="2.2" fill="' + se.col + '"/>'; }); });
      s += '<rect x="' + (ml + 8 + k * 150) + '" y="' + (mt + 6) + '" width="12" height="4" fill="' + se.col + '"/><text x="' + (ml + 24 + k * 150) + '" y="' + (mt + 11) + '" font-size="11" fill="var(--ink)">' + esc(se.name) + '</text>';
    });
    return s + '</svg>';
  }

  /* ---------------- calculation ---------------- */
  function cbuCalcTab() {
    const d = cbuD(), c = S.calc;
    if (d.calc && !c.fromDesign) { Object.assign(c, d.calc); c.fromDesign = true; }
    const r = K.resonance(d, c);
    let h = '<div class="cb-row">' + cbuNumField('Exhaust port open', 'calc.ed', c.ed, '° crank') + cbuNumField('Mean gas temperature', 'calc.tC', c.tC, '°C') + '<span class="cb-alt">' + cbuTemp(c.tC) + '</span>' +
      cbuNumField('Reflection point', 'calc.frac', c.frac * 100, '% of the rear cone') +
      cbuSelField('Rear cone', 'calc.rear', c.rear, [[-1, 'found by its name or shape']].concat(d.groups.map((g, i) => [i, g.name]))) +
      cbuSelField('Rule', 'calc.form', c.form, [['jennings', 'duration × c ÷ (12 × rpm)'], ['blair', 'Blair, 83.3 × c × duration ÷ rpm']]) +
      cbuLenField('Port inside the cylinder', 'calc.port', c.port) + cbuLenField('Port diameter (0: first part)', 'calc.portD', c.portD) + '</div>';
    h += '<div class="cb-figs">' +
      '<div class="cb-fig"><b>' + (r.Ltuned != null ? cbuL(r.Ltuned) : '-') + '</b><span>tuned length, port face to ' + Math.round(r.frac * 100) + ' % of the rear cone (' + esc(r.rear || 'none found') + ')</span></div>' +
      '<div class="cb-fig"><b>' + (r.rpm ? Math.round(r.rpm).toLocaleString('en-US') + ' rpm' : '-') + '</b><span>the rpm it tunes, at ' + cbuTemp(c.tC) + ' (wave speed ' + K.sos(c.tC).toFixed(0) + ' m/s, ' + (K.sos(c.tC) * 3.28084).toFixed(0) + ' ft/s)</span></div>' +
      '<div class="cb-fig"><b>' + DOC.vol(r.volumeWithPort, U()) + '</b><span>volume with the port</span></div><div class="cb-fig"><b>' + DOC.vol(r.volume, U()) + '</b><span>volume without the port</span></div></div>';
    if (r.Ltuned == null) h += '<div class="cb-note">No rear cone found: name a section "Baffle cone" or pick it above.</div>';
    h += '<p class="cb-small">The wave leaves the port when it opens and must be back before it closes: open time = duration ÷ (6 × rpm), so the out-and-back distance gives the tuned length. Blair measures to the start of the stinger (100 %); the half or two-thirds point of the rear cone is the usual reflection point for the other rule. The same formulas as the 2-Stroke tab.</p>';
    return h;
  }

  /* ---------------- templates ---------------- */
  const TPL_FIELDS = {
    single: [['rpm', 'Peak rpm', 8000, ''], ['ed', 'Exhaust port open', 190, '°'], ['egt', 'Mean gas temperature', 396.111, '°C'], ['dh', 'Header inside Ø', 41.275, 'len'], ['br', 'Belly ÷ header Ø', 2.6, ''], ['da', 'Diffuser included angle', 8, '°'], ['bl', 'Belly length ÷ belly Ø', 0.5, ''], ['ba', 'Baffle included angle', 20, '°'], ['sr', 'Stinger ÷ header Ø', 0.61, ''], ['rp', 'Reflection point in the baffle', 50, '%'], ['port', 'Port inside the cylinder', 0, 'len']],
    two: [['rpm', 'Peak rpm', 8000, ''], ['ed', 'Exhaust port open', 190, '°'], ['exd', 'Port equivalent Ø', 41.275, 'len'], ['type', 'Engine', 'mx', 'sel'], ['port', 'Port inside the cylinder', 0, 'len']],
    four: [['dp', 'Header inside Ø', 44.45, 'len'], ['lh', 'Header length', 800, 'len'], ['dc', 'Collector inside Ø', 79.5, 'len'], ['lc', 'Collector length', 150, 'len'], ['ang', 'Megaphone included angle', 8, '°'], ['er', 'Megaphone exit ÷ inlet area', 2, '']],
    pie: [['od', 'Tube outside Ø', 50.8, 'len'], ['wall', 'Wall', 1.65, 'len'], ['clr', 'Centreline radius', 101.6, 'len'], ['angle', 'Bend angle', 90, '°'], ['n', 'Pieces', 6, ''], ['lead', 'Straight each end', 100, 'len']],
    mandrel: [['od', 'Tube outside Ø', 50.8, 'len'], ['wall', 'Wall', 1.65, 'len'], ['list', 'Straights and bends (angle@radius r rotation)', '200; 90@100; 150; 90@100 r90; 100; 45@150 r-90; 120', 'text']],
    free: [['d', 'Diameter', 50, 'len'], ['len', 'Length', 300, 'len'], ['n', 'Parts', 4, '']],
    reverse: [['text', 'Stations: distance from the start and diameter, one per line (mm)', '0 40\n120 42\n420 110\n540 110\n760 26\n1000 26', 'area'], ['sizes', 'Measured on the', 'outside', 'sizes'], ['spline', 'Smooth between stations', false, 'chk']]
  };
  function cbuTplTab() {
    const t = K.TEMPLATES.find(x => x.id === S.tpl) || K.TEMPLATES[0];
    const P = S.tplP[t.id] = S.tplP[t.id] || {};
    let h = '<div class="cb-row">' + cbuSelField('Template', 'tpl', t.id, K.TEMPLATES.map(x => [x.id, x.name])) + '</div><p class="cb-small">' + esc(t.what) + '</p><div class="cb-row">';
    TPL_FIELDS[t.id].forEach(([k, lab, def, kind]) => {
      const v = P[k] != null ? P[k] : def;
      if (kind === 'len') h += cbuLenField(lab, 'tplP.' + k, v);
      else if (kind === 'sel') h += cbuSelField(lab, 'tplP.' + k, v, Object.keys(K.BLAIR).map(q => [q, K.BLAIR[q].name]));
      else if (kind === 'sizes') h += cbuSelField(lab, 'tplP.' + k, v, [['outside', 'outside'], ['inside', 'inside']]);
      else if (kind === 'chk') h += cbuChk(lab, 'tplP.' + k, v);
      else if (kind === 'text') h += '<label class="cb-f" style="flex:1 1 100%"><span>' + esc(lab) + '</span><input type="text" data-tpltext="' + k + '" value="' + esc(v) + '"></label>';
      else if (kind === 'area') h += '<label class="cb-f" style="flex:1 1 100%"><span>' + esc(lab) + '</span><textarea data-tpltext="' + k + '">' + esc(v) + '</textarea></label>';
      else h += cbuNumField(lab, 'tplP.' + k, v, kind === '°' ? '°' : kind === '°C' ? '°C' : kind === '%' ? '%' : '');
    });
    h += '</div><div class="cb-row"><button class="cb-btn cb-pri" type="button" data-act="tplApply">Apply: replace the current design</button>' +
      '<label class="cb-btn" style="display:inline-flex;align-items:center">Read another program\'s file<input type="file" id="cb-foreign" hidden></label>' +
      (typeof H.fromTwo === 'function' ? '<button class="cb-btn" type="button" data-act="tplTwo" title="The expansion chamber the 2-Stroke tab shows, section for section">From the 2-Stroke tab</button>' : '') + '</div>';
    return h;
  }
  function cbuTplApply() {
    const t = S.tpl, P = Object.assign({}, S.tplP[t] || {});
    TPL_FIELDS[t].forEach(([k, , def]) => { if (P[k] == null) P[k] = def; });
    try {
      const nd = K.template(t, P);
      cbuDo('Template: ' + (K.TEMPLATES.find(x => x.id === t) || {}).name, d => { nd.code = d.code; nd.index = d.index; nd.start = d.start; nd.offset = d.offset; return nd; });
      S.calc.fromDesign = false; S.sel = [];
      cbuSay('Template applied. Undo brings the last design back.');
      cbuRender();
    } catch (e) { cbuSay(e.message, true); }
  }

  /* ---------------- export ---------------- */
  function cbuExportOpt(fmt, per) {
    const s = S.set;
    return { format: fmt, per, units: U(), codeTpl: s.codeTpl, fileTpl: s.fileTpl, prefix: s.prefix, postfix: s.postfix, textMode: s.textMode, textH: s.textH, textOffset: s.textOffset,
      cutColor: +s.cutColor, markColor: +s.markColor, flat: cbuFlatOpt(), paper: s.paper, overlap: s.overlap, black: s.black, info: s.pdfInfo ? null : [] };
  }
  function cbuExportTab() {
    const s = S.set, d = cbuD();
    const aci = Object.keys(X.ACI).map(k => [k, k + ' ' + X.ACI[k][0]]);
    let h = '<div class="cb-row">' + cbuSelField('Code template', 'set.codeTpl', s.codeTpl, X.CODE_TEMPLATES.map(t => [t, t + '  (' + X.codeFor(t, d, 0) + ')']).concat([['manual', 'each part\'s own code']])) +
      cbuSelField('File name', 'set.fileTpl', s.fileTpl, X.CODE_TEMPLATES.map(t => [t, X.fileName(t, d, 0, 'dxf', { prefix: s.prefix, postfix: s.postfix })])) +
      '<label class="cb-f"><span>Before the name</span><input type="text" data-stext="prefix" value="' + esc(s.prefix) + '" size="8"></label><label class="cb-f"><span>After the name</span><input type="text" data-stext="postfix" value="' + esc(s.postfix) + '" size="8"></label></div>';
    h += '<div class="cb-row">' + cbuSelField('Code drawn as', 'set.textMode', s.textMode, [['strokes', 'single-stroke lines (engrave, mark)'], ['text', 'text entities']]) + cbuLenField('Code height', 'set.textH', s.textH) + cbuLenField('Code moved along the part', 'set.textOffset', s.textOffset) +
      cbuSelField('Cut colour', 'set.cutColor', s.cutColor, aci) + cbuSelField('Marking colour', 'set.markColor', s.markColor, aci) + '</div>';
    h += '<div class="cb-row">' + cbuSelField('PDF paper', 'set.paper', s.paper, Object.keys(X.PAPER).map(k => [k, k + ' (' + X.PAPER[k][0] + ' × ' + X.PAPER[k][1] + ' mm, ' + (X.PAPER[k][0] / 25.4).toFixed(1) + ' × ' + (X.PAPER[k][1] / 25.4).toFixed(1) + ' in)'])) +
      cbuLenField('Page overlap', 'set.overlap', s.overlap) + cbuChk('Black lines', 'set.black', s.black) + cbuChk('Info line on pages', 'set.pdfInfo', s.pdfInfo) + cbuChk('Several files in one .zip', 'set.zipMany', s.zipMany) +
      cbuChk('Open the folder after saving (in the program or Fusion)', 'set.openAfter', s.openAfter) + '</div>';
    h += '<p class="cb-small">Allowances, the face up, points round and the longest line piece are set on the Flat pattern tab. Units in the files: ' + (U() === 'in' ? 'inches' : 'millimetres') + ' (the Units choice at the top). PDF pages print at actual size; each carries a ' + (U() === 'in' ? '4 in' : '100 mm') + ' square to check.</p>';
    const w = FL.warnings(d, { thickLimit: s.thickLimit });
    w.forEach(x => { h += '<div class="cb-note">' + esc(x.t) + '</div>'; });
    h += '<div class="cb-row">' + ['dxf', 'svg', 'pdf'].map(f => '<button class="cb-btn" type="button" data-exp="' + f + '" data-per="part">' + f.toUpperCase() + ', a file per part</button><button class="cb-btn" type="button" data-exp="' + f + '" data-per="all">' + f.toUpperCase() + ', all on one sheet</button>').join('') + '</div>';
    h += '<p class="cb-small">With parts picked in the table only those are written; otherwise every cone and tube. Bends are bought and have no pattern.</p>';
    h += '<h3 class="cb-h3">Build it in Fusion</h3><p class="cb-small">' + (cbuFxOn() ? 'Sends every part to the Exhaust Tuner add-in, which builds each as a solid of its wall, one body per part named by its code, in a new component (a Hybrid or Part design).' :
      'Not connected to Fusion here: the button saves the parts file (.cbparts.json), which the add-in\'s Build cone chain button (Solid > Create) reads.') + '</p>' +
      '<div class="cb-row"><button class="cb-btn' + (cbuFxOn() ? ' cb-pri' : '') + '" type="button" data-act="fusion" id="cb-fusion">' + (cbuFxOn() ? 'Build in Fusion' : 'Build in Fusion: save the parts file') + '</button></div><div class="cb-send" id="cb-fx-msg" aria-live="polite"></div>';
    return h;
  }
  function cbuExport(fmt, per) {
    const d = cbuD(), r = X.exportPatterns(d, S.sel, cbuExportOpt(fmt, per));
    r.skipped.forEach(sk => cbuSay('Part ' + sk.code + ' left out: ' + sk.error, true));
    cbuSaveMany(r.files, X.fileName(null, d, null, 'zip', { postfix: ' ' + fmt }));
    window.__cbLastExport = r.files.map(f => ({ name: f.name, size: f.data.length }));
  }

  /* ---------------- production document ---------------- */
  function cbuDocTab() {
    const d = cbuD(), o = S.doc;
    let h = '<div class="cb-row">' + cbuSelField('Paper', 'doc.paper', o.paper, [['A4', 'A4 landscape'], ['Letter', 'Letter landscape'], ['A3', 'A3 landscape'], ['Tabloid', 'Tabloid landscape']]) + cbuChk('Flat-pattern pictures', 'doc.pics', o.pics) +
      '<button class="cb-btn" type="button" data-act="docPdf">PDF</button><button class="cb-btn" type="button" data-act="docXlsx">Spreadsheet (.xlsx)</button><button class="cb-btn" type="button" data-act="docCsv">CSV</button></div>';
    h += '<p class="cb-small">Project pictures: ' + S.project.images.length + ' (take them with Picture on the 3D view; they go at the end of the PDF).' + (S.project.images.length ? ' <button class="cb-btn" type="button" data-act="clearPics">Clear pictures</button>' : '') + '</p>';
    h += DOC.html(d, { units: U(), flatPictures: o.pics, codeTpl: S.set.codeTpl });
    h += '<p class="cb-small">Bought parts: check every size against the supplier before ordering. The data is for planning a build, not a guarantee.</p>';
    return h;
  }
  function cbuDocFile(kind) {
    const d = cbuD(), opt = { units: U(), flatPictures: S.doc.pics, codeTpl: S.set.codeTpl, paper: S.doc.paper };
    const name = X.fileName(null, d, null, kind, { postfix: ' production document' });
    if (kind === 'pdf') {
      const imgs = S.project.images.map(im => ({ jpeg: cbuB64(im.jpeg), w: im.w, h: im.h, caption: im.caption }));
      cbuSave(name, DOC.pdf(d, Object.assign(opt, { images: imgs })).bytes, 'application/pdf');
    } else if (kind === 'xlsx') cbuSave(name, DOC.xlsx(d, opt), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    else cbuSave(name, DOC.csv(d, opt), 'text/csv');
  }
  function cbuB64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

  /* ---------------- settings ---------------- */
  function cbuSettingsTab() {
    const s = S.set;
    return '<div class="cb-row">' + cbuSelField('Units shown first', 'set.units', s.units, [['mm', 'millimetres'], ['in', 'inches']]) +
      (H.standalone ? cbuSelField('Theme', 'set.theme', s.theme, [['auto', 'as the system'], ['light', 'light'], ['dark', 'dark']]) : '') +
      cbuLenField('Warn when the sheet is over', 'set.thickLimit', s.thickLimit) + '</div>' +
      (H.standalone ? '' : '<p class="cb-small">The units are the page\'s own (the inch and mm buttons at the top): changing them here changes them for every tab. The theme follows the page\'s Settings.</p>') +
      '<div class="cb-row">' + cbuSelField('Mouse button that turns the 3D view', 'set.mouseRotate', s.mouseRotate, [[0, 'left'], [1, 'middle'], [2, 'right']]) + cbuSelField('Mouse button that moves it', 'set.mousePan', s.mousePan, [[0, 'left'], [1, 'middle'], [2, 'right']]) + '</div>' +
      (+s.mouseRotate === +s.mousePan ? '<div class="cb-note">Turning and moving need different buttons.</div>' : '') +
      '<p class="cb-small">Export and pattern defaults (code and file templates, colours, paper, allowances) are kept as you set them on their tabs. A click still picks parts whichever buttons drag.</p>' +
      '<div class="cb-row"><button class="cb-btn" type="button" data-act="setReset">Back to the defaults</button></div>';
  }

  /* ---------------- drawing everything ---------------- */
  function cbuTheme() {
    if (typeof H.units === 'function') { const u = H.units(); if (u === 'mm' || u === 'in') S.set.units = u; }
    if (!H.standalone) return;
    const t = S.set.theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
    if ($('cb-theme')) $('cb-theme').value = t;
    if ($('cb-units')) $('cb-units').value = S.set.units;
  }
  function cbuRender() { if (!H.started) return; cbuTheme(); if (REF.collide) cbuRefCollide(); cbuRenderProj(); cbuRenderGroups(); cbuRenderParts(); cbuRenderTabs(); cbuRenderTab(); }

  /* ---------------- events ---------------- */
  function cbuSetPath(path, v) {
    const [a, b] = path.split('.');
    if (a === 'set' && b === 'units' && typeof H.setUnits === 'function') { S.set.units = v; H.setUnits(v); return 'host'; }
    if (a === 'set') { S.set[b] = v; cbuStoreSet(); return 'set'; }
    if (a === 'side' || a === 'chart' || a === 'calc' || a === 'doc') { S[a][b] = v; return a; }
    if (a === 'pth') { PTH[b] = v; return a; }
    if (a === 'rb') { RB[b] = v; return a; }
    if (a === 'bnd') { const c = path.split('.')[2]; if (b === 'own') BND.own[c] = v; else BND[b] = v; return a; }
    if (a === 'refs') { REF[b] = v; if (b === 'collide' || b === 'clearance') cbuRefCollide(); return a; }
    if (a === 'tplP') { (S.tplP[S.tpl] = S.tplP[S.tpl] || {})[b] = v; return a; }
    if (a === 'd') { cbuDo('Design setting', d => { d[b] = v; return d; }, true); return 'd'; }
    if (a === 'flatPart') { S.flatPart = +v; return a; }
    if (a === 'tpl') { S.tpl = v; return a; }
    if (a === 'sizes' || a === 'splitMode') { cbuDo('Design setting', d => { d[a] = v; return d; }, true); return 'd'; }
    return null;
  }
  function cbuOnChange(e) {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.dtext) { cbuDo('Rename', d => { d[t.dataset.dtext] = t.value; return d; }, true); return; }
    if (t.dataset.stext) { S.set[t.dataset.stext] = t.value; cbuStoreSet(); cbuRenderTab(); return; }
    if (t.dataset.tpltext) { (S.tplP[S.tpl] = S.tplP[S.tpl] || {})[t.dataset.tpltext] = t.value; return; }
    if (t.dataset.g != null && t.dataset.gk) {
      const i = +t.dataset.g, k = t.dataset.gk;
      cbuDo('Change section', d => {
        const g = d.groups[i];
        if (k === 'name' || k === 'shape' || k === 'split') g[k] = t.value;
        else if (k === 'slope') { const v = parseFloat(t.value); if (!(v > 0 && v < 180)) throw new Error('Give an included angle between 0 and 180 degrees.'); g.len = C.lenForSlope(g, v); }
        else if (k === 'n') g.n = Math.max(1, Math.round(+t.value));
        else { const v = cbuOut(t.value); if (!(v > 0)) throw new Error('Give a size above 0.'); g[k] = v; }
        return d;
      }, true);
      return;
    }
    if (t.dataset.p != null && t.dataset.pk) {
      const i = +t.dataset.p, k = t.dataset.pk, isLen = ['d1', 'd2', 'len', 'od', 'clr', 'wall'].indexOf(k) >= 0;
      const v = isLen ? cbuOut(t.value) : parseFloat(t.value);
      if (!Number.isFinite(v)) { cbuSay('Please enter a number.', true); cbuRenderParts(); return; }
      const sel = S.sel.indexOf(i) >= 0 && S.sel.length > 1 ? S.sel : [i];
      cbuDo('Change ' + k, d => C.ops.set(d, sel, k, v, { each: k !== 'len' }), true);
      return;
    }
    if (t.dataset.len) { const v = cbuOut(t.value); if (!Number.isFinite(v) || v < 0) { cbuSay('Please enter a size of 0 or more.', true); return; } const w = cbuSetPath(t.dataset.len, v); if (w !== 'd') cbuRender(); return; }
    if (t.dataset.num) { let v = parseFloat(t.value); if (!Number.isFinite(v)) { cbuSay('Please enter a number.', true); return; } if (t.dataset.num === 'calc.frac') v /= 100; const w = cbuSetPath(t.dataset.num, v); if (w !== 'd') cbuRender(); return; }
    if (t.dataset.sel) { const raw = t.value, v = /^-?\d+(\.\d+)?$/.test(raw) && !/^(codeTpl|fileTpl|paper)$/.test(t.dataset.sel.split('.')[1] || '') ? +raw : raw; const w = cbuSetPath(t.dataset.sel, v); if (w !== 'd' && w !== 'host') cbuRender(); return; }
    if (t.dataset.chk) { if (t.dataset.chk === 'eqEnds') { S.eqEnds = t.checked; return; } const w = cbuSetPath(t.dataset.chk, t.checked); if (w !== 'd') cbuRender(); return; }
    if (t.id === 'cb-units') { S.set.units = t.value; cbuStoreSet(); cbuRender(); return; }
    if (t.id === 'cb-theme') { S.set.theme = t.value; cbuStoreSet(); cbuRender(); return; }
    if (t.id === 'cb-file' && t.files[0]) { const f = t.files[0]; f.text().then(txt => { try { const p = JSON.parse(txt); if (p.format !== 'cone-builder-project') throw new Error('This is not a Cone Builder project file.'); cbuSetProject(p); cbuStore(); cbuRender(); cbuSay('Opened ' + f.name + '.'); } catch (er) { cbuSay(er.message, true); } }); t.value = ''; return; }
    if (t.dataset.ref != null && t.dataset.rk) {
      const m = S.project.refModels[+t.dataset.ref], k = t.dataset.rk;
      if (k === 'name') m.name = t.value; else if (k === 'visible') m.visible = t.checked; else if (k === 'alpha') m.alpha = +t.value;
      else if (k === 'scale') { const v = parseFloat(t.value); if (v > 0) m.tf.scale = v; }
      else if (k[0] === 'p') { const v = cbuOut(t.value); if (Number.isFinite(v)) m.tf.pos[+k[1]] = v; }
      else if (k[0] === 'r') { const v = parseFloat(t.value); if (Number.isFinite(v)) m.tf.rot[+k[1]] = v; }
      cbuRefChanged(); return;
    }
    if (t.dataset.refact != null) { REF.active = +t.dataset.refact; cbuRefsCtl(); if (S.view) S.view.update(); return; }
    if (t.dataset.doff != null) { const i = +t.dataset.doff, v = cbuOut(t.value); if (!Number.isFinite(v)) return; if (i === S.project.current) cbuDo('Pipe offset', d => { d.offset = (d.offset || [0, 0, 0]).slice(); d.offset[+t.dataset.k] = v; return d; }, true); else { const d = S.project.designs[i]; d.offset = (d.offset || [0, 0, 0]).slice(); d.offset[+t.dataset.k] = v; S.editors[i].replace(d); cbuStore(); cbuRender(); } return; }
    if (t.dataset.dcmp != null) { S.project.compare = +t.dataset.dcmp; cbuStore(); cbuRender(); return; }
    if (t.id === 'cb-pathfile' && t.files[0]) { const f = t.files[0]; f.text().then(txt => { try { PTH.loaded = window.ConePath.read(txt); PTH.src = 'loaded'; PTH.msg = ''; cbuRender(); } catch (er) { cbuSay(er.message, true); } }); t.value = ''; return; }
    if (t.dataset.btext) { BND.text = t.value; cbuRenderTab(); return; }
    if (t.dataset.owntext) { BND.own.name = t.value; return; }
    if (t.id === 'cb-stl' && t.files.length) { cbuRefLoad(t.files); t.value = ''; return; }
    if (t.id === 'cb-foreign' && t.files[0]) { const f = t.files[0]; f.text().then(txt => { try { K.importForeign(txt, f.name); } catch (er) { cbuSay(er.message, true); } }); t.value = ''; }
  }
  function cbuOnClick(e) {
    const b = e.target && e.target.closest && e.target.closest('button,[data-pick],[data-gpick]'); if (!b) return;
    if (H.root && H.root !== document && !H.root.contains(b)) return;
    if (b.dataset.pick != null) { cbuPick(+b.dataset.pick, e); return; }
    if (b.dataset.gpick != null) { S.gsel = S.gsel === +b.dataset.gpick ? null : +b.dataset.gpick; cbuRenderGroups(); return; }
    if (b.dataset.tab) { S.tab = b.dataset.tab; cbuRenderTabs(); cbuRenderTab(); return; }
    if (b.dataset.op) { cbuOp(b.dataset.op); return; }
    if (b.dataset.gop) { cbuGroupOp(b.dataset.gop); return; }
    if (b.dataset.exp) { cbuExport(b.dataset.exp, b.dataset.per); return; }
    const act = b.dataset.act;
    if (act === 'tplApply') cbuTplApply();
    else if (act === 'docPdf') cbuDocFile('pdf'); else if (act === 'docXlsx') cbuDocFile('xlsx'); else if (act === 'docCsv') cbuDocFile('csv');
    else if (act === 'sideDxf') cbuSideFiles('dxf'); else if (act === 'sideSvg') cbuSideFiles('svg'); else if (act === 'sidePng') cbuSideFiles('png');
    else if (act === 'refMeasure' || act === 'refScale') { REF.tool = act === 'refMeasure' ? 'measure' : 'scale'; REF.pts = []; REF.msg = 'Click the first point in the view.'; cbuRefsCtl(); }
    else if (b.dataset.refdel != null) { S.project.refModels.splice(+b.dataset.refdel, 1); REF.active = null; cbuRefChanged(); }
    else if (b.dataset.dswitch != null) cbuPageApi().switchTo(+b.dataset.dswitch);
    else if (b.dataset.ddel != null) { try { cbuPageApi().removeDesign(+b.dataset.ddel); } catch (er) { cbuSay(er.message, true); } }
    else if (act === 'pipeCopy' || act === 'pipeNew') { cbuSync(); const src = cbuD(), nd = act === 'pipeCopy' ? C.clone(src) : C.newDesign(); nd.name = (act === 'pipeCopy' ? src.name + ' copy' : 'Pipe ' + (S.project.designs.length + 1)); if (act === 'pipeCopy') nd.offset = C.vec.add(src.offset || [0, 0, 0], [0, 100, 0]); cbuPageApi().addDesign(nd); cbuSay('Added ' + nd.name + '. Work on it with its button.'); }
    else if (act === 'pipeNoCmp') { S.project.compare = null; cbuStore(); cbuRender(); }
    else if (act === 'pathSave') { const pth = window.ConePath.path(cbuD()); cbuSave(X.fileName(null, cbuD(), null, 'cbpath.json'), JSON.stringify(pth, null, 1), 'application/json'); }
    else if (act === 'pathAlign') cbuPathRun(false);
    else if (act === 'pathLay') cbuPathRun(true);
    else if (b.dataset.usebend) cbuUseBend(b.dataset.usebend);
    else if (act === 'bendClear') { BND.near = false; BND.angle = ''; BND.mat = ''; BND.text = ''; cbuRenderTab(); }
    else if (act === 'ownAdd') { try { const o = BND.own, own = S.project.ownBends = S.project.ownBends || []; own.push(window.ConeBends.own({ name: o.name || 'Own bend ' + (own.length + 1), od_mm: o.od, wall_mm: o.wall, clr_mm: o.clr, angle: o.angle, matClass: o.matClass, material: o.matClass }, own.reduce((m, x) => Math.max(m, +String(x.id).slice(3) || 0), 0) + 1)); cbuStore(); cbuRenderTab(); cbuSay('Own bend added.'); } catch (er) { cbuSay(er.message, true); } }
    else if (b.dataset.owndel != null) { S.project.ownBends.splice(+b.dataset.owndel, 1); cbuStore(); cbuRenderTab(); }
    else if (act === 'bendLibAngle') { const i = S.sel[0]; cbuDo('Back to the library angle', d => C.ops.set(d, [i], 'angle', d.parts[i].libAngle), true); }
    else if (act === 'clearPics') { S.project.images = []; cbuStore(); cbuRenderTab(); }
    else if (act === 'setReset') { S.set = Object.assign({}, DEFAULT_SET); cbuStoreSet(); cbuRender(); }
    else if (b.id === 'cb-undo') { const n = cbuEd().undo(); if (n) { cbuSync(); cbuStore(); cbuRender(); cbuSay('Undone: ' + n + '.'); } }
    else if (b.id === 'cb-redo') { const n = cbuEd().redo(); if (n) { cbuSync(); cbuStore(); cbuRender(); cbuSay('Done again: ' + n + '.'); } }
    else if (b.id === 'cb-new') { cbuSetProject(C.newProject()); cbuStore(); cbuRender(); cbuSay('A new, empty project. Pick a template or add sections.'); }
    else if (b.id === 'cb-open') $('cb-file').click();
    else if (b.id === 'cb-save') { cbuSync(); cbuSave(X.fileName(null, { code: S.project.name || cbuD().name }, null, 'cbproj.json'), JSON.stringify(S.project, null, 1), 'application/json'); }
    else if (act === 'hear') cbuHear();
    else if (act === 'fusion') cbuFusion();
    else if (act === 'tplTwo') cbuTplFromTwo();
    else if (act === 'rbPick') { REF.tool = 'rebuild'; REF.pts = []; RB.pts = []; RB.src = 'clicks'; RB.res = null; REF.msg = 'Click points along the pipe in the view, from its start to its end (two or more), then press Fit the sections.'; cbuRefsCtl(); if (S.view) { S.view.state.marks = []; S.view.update(); } }
    else if (act === 'rbPath') cbuRebuildRun('path');
    else if (act === 'rbFit') cbuRebuildRun('clicks');
    else if (act === 'rbUse') cbuRebuildUse();
    else if (act === 'rbClear') { RB.pts = []; RB.res = null; if (REF.tool === 'rebuild') REF.tool = null; REF.pts = []; if (S.view) { S.view.state.marks = []; S.view.update(); } cbuRefsCtl(); }
  }
  function cbuOnKey(e) {
    if (!H.started || !H.active()) return;
    if (e.target.matches && e.target.matches('input,select,textarea')) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const map = { z: () => $('cb-undo').click(), y: () => $('cb-redo').click(), e: () => cbuOp('equalize'), l: () => cbuOp('linearize'), m: () => cbuOp('mirror'), '0': () => cbuOp('reset'), s: () => $('cb-save').click() };
    if (map[k]) { e.preventDefault(); map[k](); }
  }

  /* ---------------- the page's markup (both places) ---------------- */
  function cbuSkeleton(at) {
    const own = H.standalone;
    at.innerHTML = '<header class="cb-bar">' + (own ? '<h1>Cone Builder</h1>' : '') +
      '<button class="cb-btn" id="cb-new" type="button">New</button><button class="cb-btn" id="cb-open" type="button">Open</button><button class="cb-btn" id="cb-save" type="button">Save</button>' +
      '<input type="file" id="cb-file" accept=".json,application/json" hidden aria-label="Cone Builder project file">' +
      '<button class="cb-btn" id="cb-undo" type="button" title="Undo (Ctrl+Z)">Undo</button><button class="cb-btn" id="cb-redo" type="button" title="Redo (Ctrl+Y)">Redo</button>' +
      (H.hear ? '<button class="cb-btn" id="cb-hear" type="button" data-act="hear" title="Put this design into the Sound tab\'s sections and open the Sound tab">Hear this design</button>' : '') +
      '<span class="cb-sp"></span>' +
      (own ? '<label class="cb-f"><span>Units</span><select id="cb-units"><option value="mm">mm first</option><option value="in">inches first</option></select></label>' +
        '<label class="cb-f"><span>Theme</span><select id="cb-theme"><option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select></label>' : '') +
      '</header>' +
      (H.hear ? '<div class="cb-send" id="cb-hear-msg" aria-live="polite"></div>' : '') +
      '<div class="cb-cq"><div class="cb-main"><section class="cb-col">' +
      '<div class="cb-panel" id="cb-proj"><h2>Design</h2><p class="cb-what">The name and code that go on every part, and how sizes are read: inside or outside of the sheet, its thickness.</p><div id="cb-proj-body"></div></div>' +
      '<div class="cb-panel" id="cb-groups"><h2>Definition</h2><p class="cb-what">Describe the pipe as a few sections; each is split into cone parts. Change a section, then press Make parts.</p><div id="cb-groups-body"></div></div>' +
      '<div class="cb-panel" id="cb-parts"><h2>Parts</h2><p class="cb-what">Every cone, tube and bend in order from the start. Click a number to pick it (Ctrl or Shift for more), then use a button.</p>' +
      '<div class="cb-row" id="cb-ops"></div><div class="cb-tw"><table id="cb-ptable"></table></div><div class="cb-info" id="cb-info"></div></div>' +
      '</section><section class="cb-col"><div class="cb-panel"><div class="cb-tabs" role="tablist" id="cb-tabs" aria-label="Cone Builder views"></div><div id="cb-tabbody"></div></div></section></div></div>' +
      '<div class="cb-status" aria-live="polite"><div id="cb-status" hidden></div></div>';
  }

  /* ---------------- start ---------------- */
  function cbuStart(host) {
    if (H.started) { cbuRender(); return; }
    Object.assign(H, host || {});
    H.mount = H.mount || document.body; H.root = H.root || document;
    if (!$('cb-ptable')) cbuSkeleton(H.mount);
    H.root.addEventListener('change', cbuOnChange);
    H.root.addEventListener('click', cbuOnClick);
    document.addEventListener('keydown', cbuOnKey);
    try { const s = JSON.parse(localStorage.getItem(LS_SET) || 'null'); if (s) Object.assign(S.set, s); } catch (e) { void e; }
    let p = null;
    try { p = JSON.parse(localStorage.getItem(LS_PROJ) || 'null'); } catch (e) { p = null; }
    if (!p || p.format !== 'cone-builder-project') { p = C.newProject({ name: 'Project' }); p.designs = [K.template('two', {})]; p.designs[0].code = 'CB'; }
    cbuSetProject(p);
    H.started = true;
    cbuRenderOps(); cbuRender();
  }
  /* the host shows something else: the 3D view lets its WebGL context go (it is made again when the tab comes back) */
  function cbuLeave() { if (S.view) { S.view.destroy(); S.view = null; } }
  window.ConeBuilderPage = { bends: BND, paths: PTH, refs: REF, rebuild: RB, state: S, host: H, start: cbuStart, leave: cbuLeave, render: cbuRender, design: () => cbuD(), doOp: cbuOp, pick: cbuPick,
    setProject: (p) => { cbuSetProject(p); cbuRender(); }, open: cbuOpenDesign, api: cbuPageApi, sideSvg: cbuSideSvg, chartSvg: cbuChartSvg, save: cbuSave, say: cbuSay };
}());
