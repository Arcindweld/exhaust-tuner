// The build step of the Cone Builder tab (round three): writes the Cone Builder into web/index.html from web/cone/, the
// source of truth (the standalone page web/cone/cone_builder.html loads the same files). web/index.html stays one
// self-contained file: no script or stylesheet is fetched at run time.
//   - one style block, after the page's own stylesheet: web/cone/cone_builder.css as it is;
//   - one script block per file, after the page's own scripts, in the order below: the modules, the bend list, the page
//     script (cone_page.js) and the tab's glue (cone_tab.js, which only the main page loads).
// Each part sits between its two marker comments; the text between them is the files' text exactly, so the check
// (web/tests/cone_inline.js, or node tools/cone/inline.js --check) can say whether index.html's copy is the files'.
// Edit web/cone/, then run this. The tab's markup, its button and the bridge lines in the main script are written by
// hand (web/cone/INTEGRATION.md) and are not touched here.
//   node tools/cone/inline.js            write web/index.html
//   node tools/cone/inline.js --check    exit 1 when web/index.html's copy differs from web/cone/ (writes nothing)
const fs = require('fs'), path = require('path');

const FILES = ['cone_core.js', 'cone_flat.js', 'cone_font.js', 'cone_export.js', 'cone_doc.js', 'cone_calc.js', 'cone_view3d.js', 'cone_scan.js', 'cone_path.js',
  'cone_bends.js', 'cone_save.js', 'cone_sound.js', 'bends_data.js', 'cone_page.js', 'cone_tab.js'];
const CSS_FILE = 'cone_builder.css';
const CSS_BEGIN = '<!-- cone-builder style: begin. Written by tools/cone/inline.js from web/cone/cone_builder.css: edit that file, then run node tools/cone/inline.js -->';
const CSS_END = '<!-- cone-builder style: end -->';
const JS_BEGIN = '<!-- cone-builder scripts: begin. Written by tools/cone/inline.js from web/cone/*.js: edit those files, then run node tools/cone/inline.js -->';
const JS_END = '<!-- cone-builder scripts: end -->';

function inlRead(root, f) {
  const t = fs.readFileSync(path.join(root, 'web', 'cone', f), 'utf8');
  /* text that would end or confuse the block it sits in (the HTML parser reads a script's text only up to </script) */
  if (/<\/script|<!--|<script/i.test(t) && /\.js$/.test(f)) throw new Error(f + ' holds </script, <script or <!--, which cannot sit in an inline script block.');
  if (/<\/style/i.test(t) && /\.css$/.test(f)) throw new Error(f + ' holds </style, which cannot sit in a style block.');
  return t.endsWith('\n') ? t : t + '\n';
}
/* the two blocks of text that go into the page, markers included */
function inlBlocks(root) {
  const css = CSS_BEGIN + '\n<style id="cone-builder-style">\n' + inlRead(root, CSS_FILE) + '</style>\n' + CSS_END;
  const js = JS_BEGIN + '\n' + FILES.map(f => '<script data-cone="' + f + '">\n' + inlRead(root, f) + '</script>\n').join('') + JS_END;
  return { css, js };
}
/* the part of html between a begin and an end marker, markers included: {at, end, text} or null */
function inlFind(html, begin, end) {
  const a = html.indexOf(begin);
  if (a < 0) return null;
  if (html.indexOf(begin, a + 1) >= 0) throw new Error('The marker is in web/index.html twice: ' + begin.slice(0, 40));
  const b = html.indexOf(end, a);
  if (b < 0) throw new Error('web/index.html has a begin marker with no end marker: ' + begin.slice(0, 40));
  return { at: a, end: b + end.length, text: html.slice(a, b + end.length) };
}
/* html with the blocks put in: replaced between their markers, or (the first time) the style block after the page's
   own stylesheet and the scripts after the page's last script */
function inlApply(html, root) {
  const bl = inlBlocks(root);
  let out = html;
  const cs = inlFind(out, CSS_BEGIN, CSS_END);
  if (cs) out = out.slice(0, cs.at) + bl.css + out.slice(cs.end);
  else {
    const k = out.indexOf('\n</style>\n');
    if (k < 0) throw new Error('web/index.html has no stylesheet to put the Cone Builder style after.');
    const at = k + '\n</style>\n'.length;
    out = out.slice(0, at) + bl.css + '\n' + out.slice(at);
  }
  const js = inlFind(out, JS_BEGIN, JS_END);
  if (js) out = out.slice(0, js.at) + bl.js + out.slice(js.end);
  else {
    const k = out.lastIndexOf('</script>');
    if (k < 0) throw new Error('web/index.html has no script to put the Cone Builder after.');
    const at = out.indexOf('\n', k) + 1 || out.length;
    out = out.slice(0, at) + bl.js + '\n' + out.slice(at);
  }
  return out;
}
/* what differs between html's copy and web/cone/: a list of plain sentences (empty when the same) */
function inlCheck(html, root) {
  const bl = inlBlocks(root), bad = [];
  const cs = inlFind(html, CSS_BEGIN, CSS_END), js = inlFind(html, JS_BEGIN, JS_END);
  if (!cs) bad.push('web/index.html has no Cone Builder style block (run node tools/cone/inline.js).');
  else if (cs.text !== bl.css) bad.push('the style block in web/index.html is not web/cone/' + CSS_FILE + ' as it is now (run node tools/cone/inline.js).');
  if (!js) bad.push('web/index.html has no Cone Builder script blocks (run node tools/cone/inline.js).');
  else if (js.text !== bl.js) {
    const have = {}, re = /<script data-cone="([^"]+)">\n([\s\S]*?)<\/script>\n/g;
    let m;
    while ((m = re.exec(js.text))) have[m[1]] = m[2];
    FILES.forEach(f => { if (!(f in have)) bad.push(f + ' is not in web/index.html.'); else if (have[f] !== inlRead(root, f)) bad.push(f + ' in web/index.html differs from web/cone/' + f + '.'); });
    Object.keys(have).forEach(f => { if (FILES.indexOf(f) < 0) bad.push(f + ' is in web/index.html but not in the list of files.'); });
    if (!bad.length) bad.push('the script blocks in web/index.html are not in the order of the files, or the text round them differs (run node tools/cone/inline.js).');
  }
  return bad;
}
/* the page with the Cone Builder's generated blocks cut out (for the name checks: tools/cone/check_names.js) */
function inlStrip(html) {
  let out = html;
  for (const [a, b] of [[CSS_BEGIN, CSS_END], [JS_BEGIN, JS_END]]) { const r = inlFind(out, a, b); if (r) out = out.slice(0, r.at) + out.slice(r.end); }
  return out;
}
module.exports = { FILES, CSS_FILE, CSS_BEGIN, CSS_END, JS_BEGIN, JS_END, blocks: inlBlocks, find: inlFind, apply: inlApply, check: inlCheck, strip: inlStrip };

if (require.main === module) {
  const root = path.join(__dirname, '..', '..'), file = path.join(root, 'web', 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  if (process.argv.includes('--check')) {
    const bad = inlCheck(html, root);
    bad.forEach(x => console.log('DIFFERS ' + x));
    if (!bad.length) console.log('web/index.html carries web/cone/ as it is: ' + FILES.length + ' scripts and ' + CSS_FILE + '.');
    process.exit(bad.length ? 1 : 0);
  }
  const out = inlApply(html, root);
  if (out === html) console.log('web/index.html already carries web/cone/ as it is.');
  else { fs.writeFileSync(file, out); console.log('web/index.html written: ' + FILES.length + ' scripts and ' + CSS_FILE + ' (' + (out.length - html.length) + ' characters more).'); }
}
