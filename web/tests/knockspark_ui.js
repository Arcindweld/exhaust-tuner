// Intake tab: knock and spark from the closed cycle (induction/cycle.js); Sound tab: Listen takes its exhaust-opening pressure from it.
// Usage: node tests/knockspark_ui.js index.html (from web/)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = []; const fail = m => out.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1280, height: 1000 } });
  pg.on('pageerror', e => out.push('PAGEERROR ' + e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/fonts|net::/.test(m.text())) out.push('console ' + m.text()); });
  await pg.goto('file://' + process.cwd() + '/' + (process.argv[2] || 'index.html') + '#intake');
  await pg.click('#m-expert');
  const setv = (id, v) => pg.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  const kn = () => pg.evaluate(() => { const x = document.querySelector('#i-details .sec[data-sec="knock-and-spark-on-this-fuel"]'); return x ? x.innerText : ''; });
  let t = await kn(); out.push('NA 93: ' + (t.match(/On [^\n]*/) || ['none'])[0].slice(0, 160));
  if (!/Best-torque spark/i.test(t) || !/bar/.test(t)) fail('knock section missing');
  const rowsOf = t => (t.match(/\n[0-9],[0-9]{3}\t[^\n]*/g) || []).length;
  if (rowsOf(t) < 4) fail('fewer than 4 speeds: ' + rowsOf(t));
  // 91 at 11.5:1 is knock-limited somewhere; E85 at the same is less so
  await setv('i-cr', '11.5'); await setv('i-fu-fuel', 'g91'); await pg.waitForTimeout(200); const g = await kn();
  await setv('i-fu-fuel', 'e85'); await pg.waitForTimeout(200); const e = await kn();
  const lost = s => (s.match(/(\d+\.\d)%/g) || []).reduce((a, x) => a + parseFloat(x), 0);
  out.push('work lost summed over the speeds, 11.5:1: 91 ' + lost(g).toFixed(1) + '%, E85 ' + lost(e).toFixed(1) + '%');
  if (!/Knock-limited at/.test(g)) fail('11.5:1 on 91 not knock-limited anywhere');
  if (!(lost(e) < lost(g))) fail('E85 not better than 91');
  // turbo at 10 psi: a boost column
  await setv('i-cr', '9.5'); await setv('i-fu-fuel', 'g93'); await setv('i-ind', 'turbo'); await pg.waitForTimeout(200); t = await kn();
  if (!/BOOST|Boost/.test(t) || !/1\.2 × boost/.test(t)) fail('turbo knock table');
  if (/NaN|undefined|Infinity/.test(t + g + e)) fail('bad number');
  // Listen: the exhaust-opening pressure now comes from the cycle
  await pg.goto('file://' + process.cwd() + '/' + (process.argv[2] || 'index.html') + '#sound');
  await pg.selectOption('#s-ln-plan', 'red'); await pg.click('#s-ln-go');
  await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs.length === 1, null, { timeout: 90000 });
  t = await pg.evaluate(() => document.getElementById('s-ln-out').innerText);
  out.push('listen: ' + (t.match(/Cylinder at exhaust opening[^\n]*/) || ['none'])[0]);
  if (!/closed cycle on 93/.test(t)) fail('Listen not using the closed cycle');
  await b.close(); console.log(out.join('\n'));
})();
