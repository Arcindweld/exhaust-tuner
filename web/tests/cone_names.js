// The Cone Builder files are ready to merge into web/index.html: no function name twice across web/cone/*.js and the
// standalone page, none that web/index.html declares too (less the blocks tools/cone/inline.js copied from these files),
// no // comment with code before it on its line, and no function declared twice at the top level of web/index.html.
//   node web/tests/cone_names.js
const path = require('path');
const { check } = require(path.join(__dirname, '..', '..', 'tools', 'cone', 'check_names.js'));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const r = check(path.join(__dirname, '..', '..'));
ok(r.files.length >= 1 && r.names.length > 20, 'names: ' + r.files.length + ' module files, ' + r.names.length + ' function names read');
ok(r.dups.length === 0, 'names: no function name declared twice across the Cone Builder files' + (r.dups.length ? ' (' + r.dups.join('; ') + ')' : ''));
ok(r.clashes.length === 0, 'names: none clashes with a name in web/index.html' + (r.clashes.length ? ' (' + r.clashes.join('; ') + ')' : ''));
ok(r.trailing.length === 0, 'comments: every // comment is alone on its line' + (r.trailing.length ? ' (' + r.trailing.slice(0, 8).join('; ') + ')' : ''));
ok(r.topDups.length === 0, 'names: no function declared twice at the top level of web/index.html, the inlined Cone Builder included (round three)' + (r.topDups.length ? ' (' + r.topDups.join('; ') + ')' : ''));
console.log((fail ? 'FAILED ' : 'ALL PASSED ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
