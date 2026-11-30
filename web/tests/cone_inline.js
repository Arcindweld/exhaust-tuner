// The Cone Builder tab's copy of web/cone/ in web/index.html (round three): tools/cone/inline.js writes it, and this
// check fails when the copy differs from the files (someone edited one and not the other, or forgot to run the step).
// Also: the step finds a changed copy and puts it right, it changes nothing when run twice, every script block of both
// pages parses, no function is declared twice at the top level of web/index.html, the standalone page loads the same
// files, the main page fetches nothing at run time, and the hand-written bridge lines keep comments on their own lines.
//   node web/tests/cone_inline.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const INL = require(path.join(ROOT, 'tools', 'cone', 'inline.js'));
const NAMES = require(path.join(ROOT, 'tools', 'cone', 'check_names.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const page = fs.readFileSync(path.join(ROOT, 'web', 'cone', 'cone_builder.html'), 'utf8');

// 1. the copy is the files
const bad = INL.check(html, ROOT);
ok(bad.length === 0, 'web/index.html carries web/cone/ exactly: ' + INL.FILES.length + ' scripts and ' + INL.CSS_FILE + (bad.length ? ' (' + bad.join(' ') + ')' : ''));
ok(INL.apply(html, ROOT) === html, 'running the step again changes nothing');

// 2. a changed copy is found, named and put right
const js = INL.find(html, INL.JS_BEGIN, INL.JS_END);
const at = html.indexOf('function coneCircle3', js.at);
const edited = html.slice(0, at) + 'function coneCircle3 ' + html.slice(at + 'function coneCircle3'.length);
const b2 = INL.check(edited, ROOT);
ok(b2.length === 1 && /cone_core\.js in web\/index\.html differs/.test(b2[0]), 'one space added in the copy of cone_core.js is found and named (' + b2.join(' ') + ')');
ok(INL.apply(edited, ROOT) === html, 'and the step puts the copy back as the file is');
const cs = INL.find(html, INL.CSS_BEGIN, INL.CSS_END);
const editedCss = html.slice(0, cs.at) + html.slice(cs.at, cs.end).replace('.cb-root .cb-btn{', '.cb-root .cb-btn{color:red;') + html.slice(cs.end);
ok(INL.check(editedCss, ROOT).some(x => /style block/.test(x)), 'a rule changed in the copy of the stylesheet is found');
const dropped = html.replace(/<script data-cone="cone_sound\.js">\n[\s\S]*?<\/script>\n/, '');
ok(INL.check(dropped, ROOT).some(x => /cone_sound\.js is not in web\/index\.html/.test(x)), 'a file missing from the copy is named');
const bare = INL.strip(html);
ok(!/cone-builder (style|scripts): begin/.test(bare) && INL.check(bare, ROOT).length === 2 && INL.check(INL.apply(bare, ROOT), ROOT).length === 0, 'with no copy the check fails, and the step writes one where it belongs');

// 3. both pages' scripts parse
const blocks = h => { const out = [], re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m; while ((m = re.exec(h))) out.push({ attrs: m[1] || '', code: m[2] }); return out; };
const parse = (list, name) => { const errs = []; list.forEach((b, i) => { if (/\ssrc=/.test(b.attrs)) return; try { new vm.Script(b.code, { filename: name + '#' + i }); } catch (e) { errs.push(name + ' block ' + i + ': ' + e.message); } }); return errs; };
const mainBlocks = blocks(html), pe = parse(mainBlocks, 'index.html');
ok(pe.length === 0, 'every script block of web/index.html parses (' + mainBlocks.length + ' blocks)' + (pe.length ? ': ' + pe.join('; ') : ''));
const sbl = blocks(page), pe2 = parse(sbl, 'cone_builder.html');
ok(pe2.length === 0, 'the standalone page\'s inline script parses' + (pe2.length ? ': ' + pe2.join('; ') : ''));
const fe = [];
INL.FILES.forEach(f => { try { new vm.Script(fs.readFileSync(path.join(ROOT, 'web', 'cone', f), 'utf8'), { filename: f }); } catch (e) { fe.push(f + ': ' + e.message); } });
ok(fe.length === 0, 'every web/cone file parses on its own' + (fe.length ? ': ' + fe.join('; ') : ''));
ok(mainBlocks.filter(b => /data-cone=/.test(b.attrs)).length === INL.FILES.length && /data-cone="cone_tab\.js"/.test(mainBlocks[mainBlocks.length - 1].attrs), 'the Cone Builder blocks come after the page\'s own scripts, the tab\'s glue last');

// 4. names
const r = NAMES.check(ROOT);
ok(r.topDups.length === 0, 'no function is declared twice at the top level of web/index.html' + (r.topDups.length ? ' (' + r.topDups.join('; ') + ')' : ''));
ok(r.dups.length === 0 && r.clashes.length === 0, 'no Cone Builder function name twice, none the same as one of the main page\'s (' + r.names.length + ' names)');
ok(r.trailing.length === 0, 'every // comment in web/cone is alone on its line');
const hand = html.split('\n').filter(l => /TABS\.cone=|ConeHostBridge|id="tab-cone"|id="panel-cone"|id="two-cone"/.test(l)).join('\n');
ok(hand.length > 0 && NAMES.trailingCode(hand, 'bridge').length === 0 && !/\/\/[^\n]*\S/.test(hand.replace(/https?:\/\/\S+/g, '').replace(/'[^']*'/g, '')), 'the hand-written lines in web/index.html (tab, panel, bridge, 2-Stroke button) have no code after a // comment');

// 5. one self-contained page; the standalone page loads the same files
ok(!/<script[^>]+\ssrc=/i.test(html) && !/<link[^>]+rel=["']?stylesheet/i.test(html), 'web/index.html loads no script or stylesheet from a file or the web');
const srcs = (page.match(/<script src="([^"]+)"/g) || []).map(x => x.slice(13, -1));
const want = INL.FILES.filter(f => f !== 'cone_tab.js');
ok(want.every(f => srcs.includes(f)) && srcs.every(f => INL.FILES.includes(f)) && /<link rel="stylesheet" href="cone_builder\.css">/.test(page), 'the standalone page loads the same files (all but the tab\'s glue) and the same stylesheet');
ok(srcs.join(',') === want.join(','), 'and in the same order');

console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
