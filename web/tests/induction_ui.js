// Intake tab: the supercharger section (induction/blower.js) and the fuel-system section (induction/fuel.js).
// Usage: node tests/induction_ui.js index.html (from web/)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = []; const fail = m => out.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1280, height: 1000 } });
  pg.on('pageerror', e => out.push('PAGEERROR ' + e.message));
  await pg.goto('file://' + process.cwd() + '/' + (process.argv[2] || 'index.html') + '#intake');
  await pg.click('#m-expert');
  const setv = (id, v) => pg.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  const sc = () => pg.evaluate(() => { const h = [...document.querySelectorAll('#i-details h3')].find(x => /Supercharger across/.test(x.textContent)); return h ? h.parentElement.innerText : ''; });
  const fu = () => pg.evaluate(() => { const x = document.querySelector('#i-details .sec[data-sec="fuel-system-for-this-airflow"]'); return x ? x.innerText : ''; });
  // naturally aspirated: no supercharger section, a fuel section
  if (await sc()) fail('supercharger section shown without a blower');
  let t = await fu(); out.push('NA fuel: ' + (t.match(/Air at peak power[^\n]*/) || [''])[0].slice(0, 140));
  if (!/E85/.test(t) || !/cc\/min/.test(t)) fail('fuel section');
  // Roots/screw: a curve, a solved pulley
  await setv('i-ind', 'pd'); await setv('i-sc-model', 'whipple29'); await pg.waitForTimeout(200);
  t = await sc(); out.push('screw: ' + (t.match(/on a [0-9.]+:1 pulley ratio[^.]*/) || ['none'])[0]);
  if (!/solved so it makes the Boost/.test(t) || (t.match(/ psi/g) || []).length < 8) fail('screw curve');
  // the solved pulley makes the Boost field's 8 psi at peak power (5600 rpm): the 5700 row reads about 8
  const row = (t.match(/5,700\t[0-9,]+\t([0-9.]+) psi/) || [])[1]; out.push('5700 rpm row: ' + row + ' psi');
  if (!(Math.abs(+row - 8) < 0.6)) fail('solved pulley does not land on the boost target');
  // a fixed pulley overrides
  await setv('i-sc-ratio', '1.6'); await pg.waitForTimeout(200); t = await sc();
  if (!/on a 1\.60:1 pulley ratio/.test(t)) fail('fixed pulley not used');
  // centrifugal: low boost down low
  await setv('i-sc-ratio', ''); await setv('i-ind', 'centri'); await pg.waitForTimeout(200); t = await sc();
  if (!/ProCharger/.test(t) || !/square of engine speed/.test(t)) fail('centrifugal section');
  // flex fuel and a fixed regulator under boost
  await setv('i-ind', 'turbo'); await setv('i-fu-fuel', 'flex'); await setv('i-fu-ref', '0'); await pg.waitForTimeout(200); t = await fu();
  if (!/E30 \(flex blend/.test(t) || !/fixed regulator/.test(t)) fail('flex fuel or regulator note');
  if (/NaN|undefined|Infinity/.test(await sc() + t)) fail('bad number in the output');
  await b.close(); console.log(out.join('\n'));
})();
