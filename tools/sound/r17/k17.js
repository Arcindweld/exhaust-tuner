// k17.js (round seventeen): load the page's wave kernel (wsFactory) into Node from a page file, for the round's scripts.
//   const { kernel } = require('./k17.js'); const WS = kernel('web/index.html');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
function kernel(page, repl) {
  const html = fs.readFileSync(path.isAbsolute(page) ? page : path.join(ROOT, page), 'utf8');
  let src = html.slice(html.indexOf('function wsFactory(){'), html.indexOf('\nconst WS=wsFactory();'));
  for (const [a, b] of repl || []) { if (src.split(a).length !== 2) throw new Error('replacement not found once: ' + a.slice(0, 60)); src = src.replace(a, b); }
  return new Function(src + '\nreturn wsFactory();')();
}
function pageFn(page, names, consts) {   // top-level page functions (and const lines) by name, evaluated together in Node
  const html = fs.readFileSync(path.isAbsolute(page) ? page : path.join(ROOT, page), 'utf8'); let src = '';
  for (const c of consts || []) { const i = html.indexOf('\nconst ' + c + '='); if (i < 0) throw new Error('no const ' + c); src += html.slice(i + 1, html.indexOf('\n', i + 1)) + '\n'; }
  for (const n of names) { const i = html.indexOf('\nfunction ' + n + '('); if (i < 0) throw new Error('no function ' + n);
    let j = i + 1, d = 0, k = html.indexOf('{', i); for (j = k; j < html.length; j++) { const ch = html[j]; if (ch === '{') d++; else if (ch === '}') { d--; if (!d) break; } } src += html.slice(i + 1, j + 1) + '\n'; }
  return new Function(src + '\nreturn {' + names.concat(consts || []).join(',') + '};')();
}
module.exports = { kernel, pageFn, ROOT };
