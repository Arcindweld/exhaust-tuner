// tvar15.js (round fifteen, item 5): the two pages that separate round thirteen's two changes on the twin's target ranking, made from
// the pages before (23cac1d) and after (4151b04) round thirteen (git show, written by the caller into DIR):
//   choke.html  the page after round thirteen with the bike's grid share put back to before it (+0.6 dB, 1.2): the junction choke only
//   grid.html   the page before round thirteen with the bike's grid share of after it (+1.5 dB, 2.3): the grid share only, the 9,900 RPM
//               top run failing as before
//   DIR=<folder with page_23cac1d.html and page_4151b04.html> node tools/sound/r15/tvar15.js
const fs = require('fs'), path = require('path'), D = process.env.DIR;
const OLD = "bike:{dx:0.005,add:0.6,unc:1.2,", NEW = "bike:{dx:0.005,add:1.5,unc:2.3,";
const sw = (src, a, b, out) => { const s = fs.readFileSync(path.join(D, src), 'utf8'); if (s.split(a).length !== 2) throw new Error('grid line not found once in ' + src); fs.writeFileSync(path.join(D, out), s.replace(a, b)); };
sw('page_4151b04.html', NEW, OLD, 'choke.html'); sw('page_23cac1d.html', OLD, NEW, 'grid.html'); console.log('written choke.html, grid.html');
