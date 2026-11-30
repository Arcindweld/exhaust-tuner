/* Cone Builder tab of web/index.html (round three): the glue between the main page and the Cone Builder (cone_page.js).
   It runs only inside web/index.html, where tools/cone/inline.js copies it after the modules; the standalone page does
   not load it. The main page's script is one closed function, so it hands this file what the tab uses through
   window.ConeHostBridge (a few lines beside its TABS, which also register the tab):
     U, cur, FUSION, HOST     the unit setting ('imp' or 'met'), the tab shown, the Fusion panel, the desktop program
     saveCall, fxJob          the hosts' save (saveText, saveBase64) and a Fusion build, as the other tabs use them
     FX, setBase, syncSecRows the Fusion payloads and the Sound tab's section fields
     val, two()               a field's value in the page's base units; the 2-Stroke tab drawn now and its chamber
     TAB_INTRO, showTab       the line under the tab strip; the page's own tab switch
     ES_DLP                   the artifact viewer's downloads capability (a promise), or null
   What the tab does with them (web/cone/INTEGRATION.md has the calls):
   - units: the main page's setting, read before every drawing; the tab's Settings choice clicks the page's own button;
   - saving: window.cbHostCall is the page's saveCall while the page runs in Fusion or the desktop program, else none
     (cone_save.js then downloads, or uses the viewer's capability, window.cbHostDl);
   - "Hear this design": coneToSound() below fills the Sound tab's sections and opens it;
   - "Build in Fusion": the parts JSON to the add-in's buildCones action (fxJob, as the other builds), or saved;
   - "Open in Cone Builder" on the 2-Stroke tab, and "From the 2-Stroke tab" among the templates: the chamber as a
     design (ConeCalc.fromSegs);
   - leaving the tab lets the 3D view's WebGL context go. */
(function () {
  'use strict';
  const B = window.ConeHostBridge, P = window.ConeBuilderPage;
  if (!B || !P) return;
  const $ = id => document.getElementById(id);
  let pending = null;

  /* the Sound tab's "Sections that change size" from a design (INTEGRATION.md, "Playing a design on the Sound tab") */
  function coneToSound(d) {
    d = d || P.design();
    if (!d.parts.length) throw new Error('No parts to hear yet: make them from the definition, or pick a template.');
    const h = window.ConeSound.segments(d, { byGroup: true }), r = window.ConeSound.soundRows(h.segs, { max: 10 });
    if (!r.rows.length) throw new Error('The design has no length to hear.');
    $('s-lay').value = 'secs';
    $('s-nsec').value = String(r.rows.length);
    r.rows.forEach((q, k) => {
      const i = k + 1;
      $('s-p' + i).value = 'main'; $('s-k' + i).value = 'pipe'; $('s-sh' + i).value = 'round';
      B.setBase('s-L' + i, q.L_mm); B.setBase('s-W' + i, q.d_mm);
    });
    B.syncSecRows();
    B.FX.two = window.ConeSound.fx(d);
    window.__coneSound = { rows: r.rows, segs: h.segs, kinks: h.kinks };
    location.hash = 'sound';
    return { notes: h.notes.concat(r.notes), rows: r.rows };
  }
  /* the 2-Stroke tab's chamber, drawn now, as a design with its Calculation inputs */
  function ctabFromTwo() {
    const fx = B.two();
    if (!fx || !fx.segs || !fx.segs.length) return null;
    const K = window.ConeCalc, mode = ($('t-shape') || {}).value, ed = B.val('t-ed'), port = B.val('t-port') || 0;
    let calc;
    if (mode === 'jen' || !mode) calc = { ed, tC: B.val('t-egt'), frac: (B.val('t-rp') || 50) / 100, form: 'jennings', port };
    else {
      let T = mode === 'spec' ? B.val('t-tgas') : null;
      if (!(T > 0)) { try { T = K.blair({ rpm: B.val('t-rpm'), ed, exd: B.val('t-dh'), type: ($('t-type') || {}).value || 'mx', port }).T; } catch (e) { T = 500; } }
      calc = { ed, tC: T > 0 ? T : 500, frac: 1, form: 'blair', port };
    }
    const d = K.fromSegs(fx, { calc });
    d.name = '2-Stroke tab: ' + (fx.title || 'expansion chamber');
    return d;
  }
  function ctabOpenFromTwo() {
    const msg = $('two-cone-msg');
    let d = null;
    try { d = ctabFromTwo(); } catch (e) { if (msg) msg.textContent = e.message || String(e); return; }
    if (!d) { if (msg) msg.textContent = 'The 2-Stroke tab has no chamber to open: its inputs give an error above.'; return; }
    if (msg) msg.textContent = '';
    pending = d;
    if (location.hash !== '#cone') location.hash = 'cone';
    else ctabRender();
  }
  function ctabHost() {
    return {
      mount: $('cb-app'), root: $('panel-cone'), standalone: false,
      units: () => (B.U === 'imp' ? 'in' : 'mm'),
      setUnits: u => { const b = $(u === 'in' ? 'u-imp' : 'u-met'); if (b) b.click(); },
      active: () => B.cur === 'cone',
      dl: () => window.cbHostDl || null,
      hear: coneToSound,
      fusion: json => B.fxJob('buildCones', json, null),
      hasFusion: () => !!B.FUSION,
      fromTwo: ctabFromTwo
    };
  }
  /* TABS.cone.render: the first time the tab opens the Cone Builder starts in its panel; later, it draws again */
  function ctabRender() {
    if (!P.host.started) P.start(ctabHost()); else P.render();
    if (pending) {
      const d = pending; pending = null;
      P.open(d, 'two-stroke');
      P.say('The 2-Stroke tab\'s chamber is open as its own pipe: ' + d.parts.length + ' parts in ' + d.groups.length + ' sections.');
    }
  }

  B.TAB_INTRO.cone = 'Cones, tubes, pie cuts and mandrel bends as one chain: exact flat patterns to cut, the parts list, a build in Fusion. Start from a template, a scan or the 2-Stroke tab.';
  Object.defineProperty(window, 'cbHostCall', { configurable: true, get: () => ((B.FUSION || B.HOST) ? B.saveCall : null) });
  if (B.ES_DLP && typeof B.ES_DLP.then === 'function') B.ES_DLP.then(dl => { window.cbHostDl = dl || null; }, () => { window.cbHostDl = null; });
  window.addEventListener('hashchange', () => { if (B.cur !== 'cone') P.leave(); });
  document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('#two-cone-open'); if (b) ctabOpenFromTwo(); });
  window.ConeTab = { render: ctabRender, toSound: coneToSound, fromTwo: ctabFromTwo, openFromTwo: ctabOpenFromTwo };
  window.coneToSound = coneToSound;
  if (B.cur === 'cone' || location.hash === '#cone') B.showTab();
}());
