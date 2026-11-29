// Loads named top-level declarations out of web/index.html into a Node sandbox, so the Cone Builder's checks can call
// the page's own functions (coneFlat, calcTwo, calcTwoBlair, ...) without a browser. Only pure helpers work this way:
// the declarations are found by their text, cut at their closing bracket and run in one vm context in the order given.
//   const P = require('./page_fn.js').load(['MM', 'sos', 'coneFlat']);  P.coneFlat(...)
const fs = require('fs'), path = require('path'), vm = require('vm');

/* the text of one declaration from its start: a function to its closing brace; a const to the ; or line end at
   bracket depth 0 (strings and comments skipped) */
function cut(src, at) {
  const isFn = src.startsWith('function', at);
  let depth = 0, q = null, esc = false, k = isFn ? src.indexOf('{', at) : src.indexOf('=', at) + 1;
  for (; k < src.length; k++) {
    const ch = src[k];
    if (esc) { esc = false; continue; }
    if (q) { if (ch === '\\') esc = true; else if (ch === q) q = null; continue; }
    if (ch === '\'' || ch === '"' || ch === '`') { q = ch; continue; }
    if (ch === '/' && src[k + 1] === '/') { if (!isFn && depth === 0) break; k = src.indexOf('\n', k) - 1; continue; }
    if (ch === '/' && src[k + 1] === '*') { k = src.indexOf('*/', k) + 1; continue; }
    if (ch === '{' || ch === '[' || ch === '(') depth++;
    else if (ch === '}' || ch === ']' || ch === ')') { depth--; if (isFn && depth === 0) { k++; break; } }
    else if (!isFn && depth === 0 && (ch === ';' || ch === '\n')) break;
  }
  return src.slice(at, k) + ';';
}
function source(names, file) {
  const src = fs.readFileSync(file || path.join(__dirname, '..', '..', 'web', 'index.html'), 'utf8');
  return names.map(n => {
    const re = new RegExp('(^|\\n)((?:function\\s+' + n + '\\s*\\()|(?:const\\s+' + n + '\\s*=))');
    const m = re.exec(src);
    if (!m) throw new Error('not found in the page: ' + n);
    return cut(src, m.index + m[1].length);
  }).join('\n');
}
function load(names, file) {
  const code = source(names, file);
  const ctx = vm.createContext({ Math, Number, Object, Array, String, JSON, isFinite, parseFloat });
  vm.runInContext(code + '\n;this.__out={' + names.join(',') + '};', ctx);
  return ctx.__out;
}
module.exports = { load, source };
