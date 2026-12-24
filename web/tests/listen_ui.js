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
  // the main player: on top of the tab, set to the built exhaust and a test run
  const top = await pg.evaluate(() => { const q = ETListen.listenSpec(), b = ETListen.listenBuild(), y = e => e.getBoundingClientRect().top; return { err: q.err, none: b.none, plan: q.plan.mode, src: document.getElementById('s-ln-src').value, now: document.getElementById('s-ln-now').textContent,
    first: y(document.getElementById('s-ln-go')) < y(document.getElementById('sound-key')), prim: q.sys.header && q.sys.header.prim.map(p => +p.L.toFixed(3)), box: q.sys.trunk.filter(t => t.kind === 'box').length, len: q.sys.trunk.reduce((a, t) => a + t.L, 0), cc: q.ccTotal, other: q.other && q.other.angles }; });
  out.push('main player: ' + JSON.stringify(top));
  if (top.err || top.none || top.plan !== 'drive' || top.src !== 'build' || !top.first || !/muffler/.test(top.now)) fail('the main player is not the build on a test run');
  if (!(top.prim && top.prim.length === 4 && top.box === 2 && top.len > 1 && top.other && top.other.length === 4)) fail('the build does not reach the player');
  await pg.click('#s-ln-go');
  await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs.length === 1, null, { timeout: 200000 });
  let s = await state();
  out.push('test run: ' + JSON.stringify(s.runs[0]));
  if (!(s.runs[0].ok && s.runs[0].stereo && s.runs[0].n > 12 * 44100)) fail('test run render');
  // a build with an X-pipe runs all eight cylinders in one system, its packed mufflers in place; one with a single pipe merges the banks
  const quick = async (id, v) => { await pg.evaluate(([id, v]) => { location.hash = '#quick'; const e = document.getElementById(id); e.value = v; ['input', 'change'].forEach(n => e.dispatchEvent(new Event(n, { bubbles: true }))); }, [id, v]); await pg.waitForTimeout(300);
    await pg.evaluate(() => { location.hash = '#sound'; }); await pg.waitForTimeout(600);
    return pg.evaluate(() => { const q = ETListen.listenSpec(), x = q.sys.xo; return { now: document.getElementById('s-ln-now').textContent, n: q.angles.length, other: !!q.other, x: x && x.isX, packs: (x ? x.post[0].concat(x.post[1]) : q.sys.trunk).filter(t => t.kind === 'pack').length, groups: (x ? x.groups : (q.sys.header.stages[0] || {}).groups || []).map(g => g.length) }; }); };
  await quick('q-tone', 'high'); const xb = await quick('q-loud', '4'); out.push('X build: ' + JSON.stringify(xb));
  if (!(xb.x === true && xb.n === 8 && !xb.other && xb.packs === 2 && /X-pipe/.test(xb.now) && !/Not in it/.test(xb.now))) fail('the X-pipe build does not reach the player');
  const yb = await quick('q-pipes', '1'); out.push('one-pipe build: ' + JSON.stringify(yb));
  if (!(yb.n === 8 && yb.groups.join() === '4,4' && yb.packs === 1 && !/Not in it/.test(yb.now))) fail('the one-pipe build does not reach the player');
  await quick('q-pipes', 'auto'); await quick('q-loud', '3'); await quick('q-tone', 'deep');
  // the pipe typed on the tab, one size, swept
  await pg.selectOption('#s-ln-src', 'pipe'); await pg.selectOption('#s-ln-plan', 'sweep');
  await pg.click('#s-ln-go');
  await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs[0].q.plan.mode === 'sweep', null, { timeout: 60000 });
  s = await state();
  out.push('sweep: ' + JSON.stringify(s.runs[0]));
  if (!(s.runs[0].ok && s.runs[0].n === 6 * 44100 && s.runs[0].ev > 50)) fail('sweep render');
  // the default car is a V8 on true duals: both pipes play, and one can be heard alone
  if (!(s.runs[0].stereo && s.runs[0].ev > 1200)) fail('true duals: the other bank is not heard');
  const both = await pg.evaluate(() => { const w = document.getElementById('s-ln-both-wrap'), e = document.getElementById('s-ln-both'), on = ETListen.listenSpec().other; e.value = 'off'; const off = ETListen.listenSpec().other; e.value = 'on'; return { shown: !w.hidden, on: on && on.angles.length, off: off && 1 }; });
  out.push('both pipes: ' + JSON.stringify(both));
  if (!(both.shown && both.on === 4 && !both.off)) fail('the both-pipes choice');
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
  // a Subaru flat-4 with unequal primaries in pairs (4-2-1)
  await pg.selectOption('#s-eng', 'f4');
  await pg.selectOption('#s-feed', 'all');   // the Quick build sets true duals (one bank per pipe); this car's four cylinders share one
  if (await pg.evaluate(() => ETListen.listenSpec().other || !document.getElementById('s-ln-both-wrap').hidden)) fail('one pipe for all cylinders still offers a second');
  await pg.selectOption('#s-ln-hdr', 'pairs');
  await pg.fill('#s-ln-pl', '17, 23.6'); await pg.dispatchEvent('#s-ln-pl', 'input');
  const bad = await pg.evaluate(() => ETListen.listenSpec().err || '');
  if (!/one for each of the 4 cylinders/.test(bad)) fail('wrong primary count not caught: ' + bad);
  await pg.fill('#s-ln-pl', '17, 23.6, 17, 23.6'); await pg.dispatchEvent('#s-ln-pl', 'input');
  await pg.fill('#s-ln-sl', '13.8, 25.6'); await pg.dispatchEvent('#s-ln-sl', 'input');
  const spec = await pg.evaluate(() => { const q = ETListen.listenSpec(); return q.err || JSON.stringify({ n: q.sys.header.prim.length, g: q.sys.header.stages[0].groups, a: q.angles }); });
  out.push('flat-4 header: ' + spec);
  if (!/"n":4/.test(spec) || !/\[\[0,2\],\[1,3\]\]/.test(spec)) fail('header spec');
  await pg.selectOption('#s-ln-plan', 'idle');
  await pg.click('#s-ln-go');
  await pg.waitForFunction(() => !ETListen.LISTEN.busy && ETListen.LISTEN.runs[0].q.sys.header, null, { timeout: 60000 });
  const hr = await pg.evaluate(() => { const r = ETListen.LISTEN.runs[0].res; return { leq: r.leq, ok: r.left.every(Number.isFinite), ev: r.events }; });
  out.push('flat-4 UEL idle: ' + JSON.stringify(hr));
  if (!hr.ok || !(hr.ev > 10)) fail('header render');
  // "Hear the model" plays the same flow roughness as Listen: the same level against the tone for the same gas speed at the tip
  const rg = await pg.evaluate(() => { const X = window.__wsnd, K = ETListen.PSND.K, d = 0.05, A = Math.PI / 4 * d * d, T = 500, W = u => ({ rpm: 2000, jet: { u: Array(720).fill(u), T: Array(720).fill(T), d } });
    const q = X.sndRough(W(20)), dm = Math.sqrt(4 * Math.PI * 1.2 * 343 * q.W), pa = dm * K.GROUND * (T / K.T_AMB) / (4 * Math.PI), sum = X.sndFlowSum(null, q);
    let t = 0; sum.psd.forEach((v, i) => { t += v * sum.fs[i] * Math.log(2) / 6; });
    return { pa, want: K.ROUGH * Math.sqrt(A) * Math.pow(20, K.ROUGH_EXP), up: X.sndRough(W(40)).W / q.W, spec: t / q.W, mouth: X.sndRough(Object.assign(W(20), { isIntake: true })) }; });
  out.push('roughness in Hear the model: ' + rg.pa.toExponential(3) + ' Pa at 1 m, Listen ' + rg.want.toExponential(3));
  if (!(Math.abs(rg.pa / rg.want - 1) < 0.01 && Math.abs(rg.up - 8) < 0.05 && Math.abs(rg.spec - 1) < 0.05 && rg.mouth === null)) fail('the roughness law differs between the two players: ' + JSON.stringify(rg));
  // play does not throw (headless has an audio context with no device; errors are reported in the panel)
  await pg.click('#s-ln-out button[data-ln-play="1"]'); await pg.waitForTimeout(300); await pg.click('#s-ln-stop');
  // rotary is refused plainly
  await pg.screenshot({ path: 'listen-desk.png', fullPage: false });
  await b.close();
  console.log(out.join('\n'));
})();
