// mixpage14.js (round fourteen, item 1): writes a copy of web/index.html with patches14.js 'taylor' (Taylor's axial dispersion,
// K = TK x 10.1 a u*) in its solver kernel, switched on in the copy, for grid14.js (PAGE=<the copy>). The copy goes where OUT says
// (a scratch folder, never the repository).   OUT=<file> [TK=1] node tools/sound/r14/mixpage14.js
const fs = require('fs'), path = require('path');
let html = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'web', 'index.html'), 'utf8');
for (const [a, b] of require('./patches14.js').taylor) { if (html.split(a).length !== 2) throw new Error('patch text not found once'); html = html.replace(a, b.replace('if(globalThis.__TAYLOR){ const TT=globalThis.__TAYLOR,', '{ const TT=(globalThis.__TAYLOR=globalThis.__TAYLOR||{k:' + (+(process.env.TK || 1)) + '}),')); }
if (html.split('const TT=(globalThis.__TAYLOR=').length !== 2) throw new Error('switch not placed');
fs.writeFileSync(process.env.OUT, html); console.log('written, TK', +(process.env.TK || 1));
