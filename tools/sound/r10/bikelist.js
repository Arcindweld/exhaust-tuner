// r10: every motorcycle preset (VEH rows with g starting 'bike') with its engine code, displacement and rated power, read
// from the page's source text (VEH is not a global)
const fs = require('fs'); const s = fs.readFileSync(process.argv[2] || 'web/index.html', 'utf8');
const out = []; const re = /\{g:'(bike[a-z0-9]*)'([^\n]*?)\}(,|\])/g; let m;
const f = (t, k) => { const r = new RegExp('\\b' + k + ":('([^']*)'|[0-9.]+)").exec(t); return r ? (r[2] != null ? r[2] : +r[1]) : null; };
while ((m = re.exec(s))) { const t = m[2]; out.push([f(t, 'name'), f(t, 'eng'), f(t, 'cc'), f(t, 'hp'), f(t, 'hpRpm'), m[1]]); }
out.forEach(x => console.log(x.join(' | '))); console.log(out.length);
