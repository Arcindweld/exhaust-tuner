// Sound tab, Listen: render a sweep and a held speed from the page's own inputs, check the player and the WAV, and that a
// muffler section changes the level. Usage: node tests/listen_ui.js index.html (from web/)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => out.push('PAGEERROR ' + e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/fonts|net::|AudioContext/.test(m.text())) out.push('console ' + m.text()); });
  await pg.goto('file://' + process.cwd() + '/' + (process.argv[2] || 'index.html') + '#sound');
  await pg.click('#m-expert');
  const fail = m => out.push('FAIL ' + m);
  // the default engine and one-size pipe
  const state = async () => pg.evaluate(() => ({ runs: ETListen.LISTEN.runs.map(r => ({ leq: r.res.leq, n: r.res.left.length, ev: r.res.events, stereo: r.res.stereo, ok: r.res.left.every(Number.isFinite) })),
    busy: ETListen.LISTEN.busy, msg: document.getElementById('s-ln-out').innerText }));
  await pg.click('#s-ln-go');
  await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs.length === 1, null, { timeout: 60000 });
  let s = await state();
  out.push('sweep: ' + JSON.stringify(s.runs[0]));
  if (!(s.runs[0].ok && s.runs[0].n === 6 * 44100 && s.runs[0].ev > 50)) fail('sweep render');
  if (!/Latest render/.test(s.msg) || !/dB Leq/.test(s.msg)) fail('render summary not shown');
  // sections with a packed muffler, held at cruise
  await pg.selectOption('#s-lay', 'secs');
  await pg.selectOption('#s-ln-plan', 'cruise');
  await pg.click('#s-ln-go');
  await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs.length === 2 && ETListen.LISTEN.runs[0].q.plan.mode === 'hold', null, { timeout: 60000 });
  const box = await pg.evaluate(() => ETListen.LISTEN.runs[0].res.leq);
  // the same with section 4 (the body) switched to plain pipe of the same size as section 3
  const kinds = await pg.evaluate(() => [1, 2, 3, 4, 5].map(i => document.getElementById('s-k' + i).value));
  out.push('section types: ' + kinds.join(', '));
  const bi = kinds.indexOf('box') + 1;
  if (bi > 0) {
    await pg.selectOption('#s-k' + bi, 'pack');
    await pg.click('#s-ln-go');
    await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs[0].q.sys.trunk.some(x => x.kind === 'pack'), null, { timeout: 60000 });
    const pack = await pg.evaluate(() => ETListen.LISTEN.runs[0].res.leq);
    out.push('cruise with a chamber body ' + box.toFixed(1) + ' dB, with a packed body ' + pack.toFixed(1) + ' dB');
    if (!(Number.isFinite(box) && Number.isFinite(pack) && box !== pack)) fail('section type does not reach the sound');
  } else fail('no body section in the default sections');
  // stale note after an input changes
  await pg.fill('#s-ln-cr', '11.5'); await pg.dispatchEvent('#s-ln-cr', 'input');
  if (!/Inputs changed since this render/.test(await pg.evaluate(() => document.getElementById('s-ln-out').innerText))) fail('no stale note');
  // WAV download
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#s-ln-out button[data-ln-wav="0"]')]);
  const path = await dl.path(); const size = require('fs').statSync(path).size;
  out.push('wav ' + dl.suggestedFilename() + ' ' + size + ' bytes');
  if (size !== 44 + 6 * 44100 * 4) fail('wav size');
  // play does not throw (headless has an audio context with no device; errors are reported in the panel)
  await pg.click('#s-ln-out button[data-ln-play="1"]'); await pg.waitForTimeout(300); await pg.click('#s-ln-stop');
  // rotary is refused plainly
  await pg.screenshot({ path: 'listen-desk.png', fullPage: false });
  await b.close();
  console.log(out.join('\n'));
})();
