// Checks the Cone Builder files for the merge into web/index.html:
//  1. no function name in web/cone/*.js is declared twice across those files;
//  2. no function name or global in web/cone/*.js is also declared in web/index.html (round three: the page less the
//     blocks tools/cone/inline.js wrote from these files, which hold the same names);
//  3. no code follows a // comment on the same line (comments sit on their own lines), outside strings and regexes;
//  4. (round three) no function declared at the start of a line (a script's own top level, or the main script's closed
//     function) is declared there twice in web/index.html, the Cone Builder's blocks included.
// Usable as a module (check(root) returns {dups, clashes, trailing, names, topDups}) or run: node tools/cone/check_names.js
const fs = require('fs'), path = require('path');
const { strip } = require('./inline.js');

function declaredNames(src) {
  const out = new Set();
  const re = /\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(|\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g;
  let m;
  while ((m = re.exec(src))) out.add(m[1] || m[2]);
  return out;
}
function functionNames(src) {
  const out = [];
  const re = /\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g;
  let m;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}
/* the lines where a // comment (outside strings and template literals) has code before it on the same line. With every
   // comment alone on its line no code can sit after one either, which is the rule the merge needs. */
function trailingCode(src, file) {
  const bad = [];
  src.split('\n').forEach((ln, i) => {
    let q = null, esc = false;
    for (let k = 0; k < ln.length; k++) {
      const ch = ln[k];
      if (esc) { esc = false; continue; }
      if (q) { if (ch === '\\') esc = true; else if (ch === q) q = null; continue; }
      if (ch === '\'' || ch === '"' || ch === '`') { q = ch; continue; }
      if (ch === '/' && ln[k + 1] === '*') { const e = ln.indexOf('*/', k + 2); if (e < 0) break; k = e + 1; continue; }
      if (ch === '/' && ln[k + 1] === '/') {
        if (ln.slice(0, k).trim().length) bad.push(file + ':' + (i + 1));
        break;
      }
    }
  });
  return bad;
}
function check(root) {
  const coneDir = path.join(root, 'web', 'cone');
  const files = fs.readdirSync(coneDir).filter(f => /\.js$/.test(f)).sort();
  const full = fs.readFileSync(path.join(root, 'web', 'index.html'), 'utf8'), page = strip(full);
  const pageNames = declaredNames(page);
  const seen = new Map(), dups = [], clashes = [], trailing = [], names = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(coneDir, f), 'utf8');
    for (const n of functionNames(src)) {
      names.push(n);
      if (seen.has(n) && seen.get(n) !== f) dups.push(n + ' in ' + seen.get(n) + ' and ' + f);
      else if (seen.has(n)) dups.push(n + ' twice in ' + f);
      seen.set(n, f);
      if (pageNames.has(n)) clashes.push(n + ' (' + f + ') is also declared in web/index.html');
    }
    const g = /root\.([A-Za-z_$][\w$]*)\s*=/.exec(src);
    if (g && pageNames.has(g[1])) clashes.push('global ' + g[1] + ' (' + f + ') is also declared in web/index.html');
    if (g && /\bwindow\.([A-Za-z_$][\w$]*)/.test(page) && new RegExp('window\\.' + g[1] + '\\b').test(page)) clashes.push('global ' + g[1] + ' is used as window.' + g[1] + ' in web/index.html');
    trailing.push(...trailingCode(src, 'web/cone/' + f));
  }
  const html = path.join(coneDir, 'cone_builder.html');
  if (fs.existsSync(html)) {
    const src = fs.readFileSync(html, 'utf8');
    for (const n of functionNames(src)) {
      if (seen.has(n)) dups.push(n + ' in ' + seen.get(n) + ' and cone_builder.html');
      if (pageNames.has(n)) clashes.push(n + ' (cone_builder.html) is also declared in web/index.html');
    }
    trailing.push(...trailingCode(src, 'web/cone/cone_builder.html'));
  }
  return { files, dups, clashes, trailing, names, topDups: topDups(full) };
}
/* names declared as a function at the very start of a line more than once in the page (each with its line numbers) */
function topDups(html) {
  const seen = new Map(), re = /(^|\n)(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g;
  let m;
  while ((m = re.exec(html))) { const ln = html.slice(0, m.index + m[1].length).split('\n').length; (seen.get(m[2]) || seen.set(m[2], []).get(m[2])).push(ln); }
  return [...seen].filter(([, v]) => v.length > 1).map(([k, v]) => k + ' (lines ' + v.join(', ') + ')');
}
module.exports = { check, declaredNames, functionNames, trailingCode, topDups };
if (require.main === module) {
  const r = check(path.join(__dirname, '..', '..'));
  console.log(r.files.length + ' files, ' + r.names.length + ' function names');
  r.dups.forEach(x => console.log('DUPLICATE ' + x));
  r.clashes.forEach(x => console.log('CLASH ' + x));
  r.trailing.forEach(x => console.log('TRAILING ' + x));
  r.topDups.forEach(x => console.log('TOP-LEVEL TWICE in web/index.html: ' + x));
  process.exit(r.dups.length || r.clashes.length || r.trailing.length || r.topDups.length ? 1 : 0);
}
