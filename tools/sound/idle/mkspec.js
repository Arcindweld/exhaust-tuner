// the page's default design (and optional cam events) as the sound's whole-engine spec, for the Node experiments
// OPEN=1: open headers (no system). node tools/sound/idle/mkspec.js OUT.json [ivo ivc evo evc [050|seat]]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const a = process.argv.slice(2), b = await chromium.launch(), pg = await b.newPage(); pg.on('pageerror', e => console.error('page error', e.message));
  await pg.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'web', 'index.html') + '#sound'); await pg.waitForTimeout(900); if (process.env.OPEN) await pg.evaluate(() => { window.__open = true; });
  const R = await pg.evaluate(cam => { const get = id => document.getElementById(id) && document.getElementById(id).value;
    const before = { ivo: get('f-ivo'), ivc: get('f-ivc'), evo: get('f-evo'), evc: get('f-evc'), at: get('f-camat'), idle: get('s-idle'), eng: get('s-eng') };
    if (cam) { const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
      ['f-ivo', 'f-ivc', 'f-evo', 'f-evc'].forEach((id, i) => set(id, cam[i])); if (cam[4]) set('f-camat', cam[4]); }
    const X = window.__wsnd, q = X.simInp(), A = X.wsndAutoSys(q), parts = A.W && !window.__open ? { sys: A.W, whole: true } : { line: false, whole: true }, S = X.wsndSpec(q, parts);
    return { before, spec: S.spec, idle: X.wsndListenRpms(q)[0], J: X.sndJDefault(), what: A.W ? 'auto system' : 'open headers', cyl: q.cyl }; }, a.length > 1 ? a.slice(1) : null);
  R.spec.idle = R.idle; fs.writeFileSync(a[0], JSON.stringify(R.spec)); console.log(JSON.stringify({ before: R.before, idle: R.idle, J: R.J, what: R.what, cyl: R.cyl, cam: R.spec.e.cam, burn: R.spec.e.burn, afr: R.spec.e.afr, phases: R.spec.opt.phases }));
  await b.close(); })();
