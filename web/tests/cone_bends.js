// Cone Builder bend library: web/cone/bends.json is what tools/cone/extract_bends.js makes from web/index.html's own
// Parts data (re-made here and compared, and bends_data.js holds the same), every entry has its sizes in both units;
// filtering by diameter (within 10 %), angle, material and words; own bends; a library bend used in a design keeps its
// library id and is flagged when its angle is changed; own bends are kept with the project. Then the page's tab in
// Chromium: filter, use a bend for a picked part, put the angle back, add an own bend.   node web/tests/cone_bends.js
const path = require('path'), fs = require('fs'), cp = require('child_process');
const C = require(path.join(__dirname, '..', 'cone', 'cone_core.js'));
const B = require(path.join(__dirname, '..', 'cone', 'cone_bends.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const dir = path.join(__dirname, '..', 'cone'), json = fs.readFileSync(path.join(dir, 'bends.json'), 'utf8'), lib = JSON.parse(json);
{
  const out = cp.execFileSync(process.execPath, [path.join(__dirname, '..', '..', 'tools', 'cone', 'extract_bends.js')]).toString();
  const again = fs.readFileSync(path.join(dir, 'bends.json'), 'utf8');
  ok(again === json, 'bends.json is exactly what the extraction makes from web/index.html now (' + out.trim() + ')');
  const js = fs.readFileSync(path.join(dir, 'bends_data.js'), 'utf8');
  ok(JSON.stringify(JSON.parse(js.slice(js.indexOf('= ') + 2, js.lastIndexOf(';')))) === JSON.stringify(lib), 'bends_data.js holds the same data for the page opened from disk');
  ok(lib.count === lib.bends.length && lib.bends.length > 1000 && lib.bends.every(b => b.id && b.od_mm > 0 && b.clr_mm > 0 && b.angle > 0 && Math.abs(b.od_mm - b.od_in * 25.4) < 1e-3 && b.matClass), lib.bends.length + ' bends, each with an id, OD and CLR in both units, an angle and a material class');
  const jmd = lib.bends.find(b => b.pn === 'MB-SS-30030090');
  ok(jmd && jmd.brand === 'JMD Tubes' && jmd.od_in === 3 && jmd.clr_in === 3 && jmd.angle === 90 && jmd.wall_in === 0.065 && jmd.matClass === 'stainless', 'a Parts-tab bend comes through as listed there (JMD MB-SS-30030090: 3 in on 3 in CLR, 90 deg, 0.065 in wall, 304)');
  ok(['stainless', 'titanium', 'aluminium'].every(m => lib.bends.some(b => b.matClass === m)), 'stainless, titanium and aluminium bends are all in it');
}
{
  const r = B.filter(lib.bends, { od: 76.2, angle: 90, mat: 'stainless' });
  ok(r.length > 10 && r.every(b => Math.abs(b.od_mm - 76.2) <= 7.62 + 1e-9 && b.angle === 90 && b.matClass === 'stainless'), 'filter: 90 deg stainless bends within 10 % of 76.2 mm: ' + r.length);
  ok(r.every((b, i) => i === 0 || Math.abs(b.od_mm - 76.2) >= Math.abs(r[i - 1].od_mm - 76.2) - 1e-9), 'filter: nearest size first');
  const t = B.filter(lib.bends, { text: 'jmd 180' });
  ok(t.length > 0 && t.every(b => /jmd/i.test(b.brand) && b.angle === 180), 'filter: words must all appear ("jmd 180": ' + t.length + ')');
  ok(B.filter(lib.bends, { od: 76.2, near: 0 }).length === lib.bends.length, 'filter: with the 10 % rule off every size is listed');
  const own = B.own({ name: 'My 2.5 in 45', od_mm: 63.5, wall_mm: 1.65, clr_mm: 95.25, angle: 45, matClass: 'mild steel' }, 1);
  const r2 = B.filter(lib.bends, { od: 63.5, own: [own] });
  ok(r2[0].own && r2[0].id === 'own1', 'own bends are listed first');
  let msg = ''; try { B.own({ od_mm: 50, clr_mm: 0, angle: 90 }); } catch (e) { msg = e.message; }
  ok(/centreline radius/.test(msg), 'an own bend without a radius is refused plainly');
  // used in a design: keeps its id, flags an angle change, and the project keeps own bends
  let d = C.newDesign({ sizes: 'outside', t: 1.65 });
  d.parts = [C.makePart({ id: 1, d1: 76.2, d2: 76.2, len: 100, tube: true }), C.makePart({ id: 2, d1: 76.2, d2: 76.2, len: 100, tube: true, a1: 10, a2: 10 })];
  const jmd = lib.bends.find(b => b.pn === 'MB-SS-30030090');
  d = C.ops.useBend(d, 1, B.lib(jmd));
  const p = d.parts[1];
  ok(p.kind === 'bend' && p.libId === jmd.id && p.angle === 90 && Math.abs(p.od - 76.2) < 1e-9 && Math.abs(p.clr - 76.2) < 1e-9 && !C.bendModified(p), 'used in a design: part 2 becomes the 90 deg bend, keeping the library id ' + jmd.id);
  d = C.ops.set(d, [1], 'angle', 60);
  ok(C.bendModified(d.parts[1]) && d.parts[1].libAngle === 90, 'its angle cut to 60 deg: flagged as changed from the library\'s 90');
  const pj = C.newProject({ ownBends: [own], designs: [d] }), back = JSON.parse(JSON.stringify(pj));
  ok(back.ownBends[0].pn === 'My 2.5 in 45' && back.designs[0].parts[1].libId === jmd.id, 'own bends and library ids are kept in the saved project');
}
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch(), errs = [];
  const pg = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + path.join(dir, 'cone_builder.html')); await pg.waitForTimeout(600);
  await pg.click('button[data-tab="tpl"]'); await pg.selectOption('select[data-sel="tpl"]', 'mandrel'); await pg.click('button[data-act="tplApply"]'); await pg.waitForTimeout(150);
  await pg.click('td[data-pick="1"]'); await pg.click('button[data-tab="bends"]'); await pg.waitForTimeout(150);
  const cnt = await pg.evaluate(() => document.getElementById('cb-bendcount').textContent);
  ok(/^\d+ of 1\d\d\d bends/.test(cnt) && await pg.evaluate(() => document.querySelectorAll('button[data-usebend]').length > 3), 'page: the tab lists the bends within 10 % of the picked 50.8 mm bend (' + cnt.slice(0, 22) + ')');
  await pg.selectOption('select[data-sel="bnd.angle"]', '45'); await pg.waitForTimeout(100);
  const id = await pg.evaluate(() => document.querySelector('button[data-usebend]').dataset.usebend);
  await pg.click('button[data-usebend="' + id + '"]'); await pg.waitForTimeout(150);
  const part = await pg.evaluate(() => window.ConeBuilderPage.design().parts[1]);
  ok(part.libId === id && part.angle === 45, 'page: Use puts library bend ' + id + ' (45 deg) in part 2');
  await pg.fill('input[data-p="1"][data-pk="angle"]', '40'); await pg.press('input[data-p="1"][data-pk="angle"]', 'Enter'); await pg.waitForTimeout(150);
  await pg.click('button[data-tab="bends"]'); await pg.waitForTimeout(100);
  ok(await pg.evaluate(() => /angle changed/.test(document.querySelector('#cb-ptable').textContent)) && await pg.evaluate(() => !!document.querySelector('button[data-act="bendLibAngle"]')), 'page: cut to 40 deg it is marked "angle changed", with a button back to 45');
  await pg.click('button[data-act="bendLibAngle"]'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => window.ConeBuilderPage.design().parts[1].angle) === 45, 'page: back to the library angle');
  await pg.click('button[data-act="ownAdd"]'); await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => window.ConeBuilderPage.state.project.ownBends.length === 1 && /Own bend 1: 50\.8 mm/.test(document.querySelector('#cb-tabbody').textContent)), 'page: an own bend added, kept with the project and listed');
  ok(errs.length === 0, 'page: no errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the test stopped: ' + e.message); process.exit(1); });
