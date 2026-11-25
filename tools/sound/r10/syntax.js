// syntax-check every inline script of the page (new Function on each); prints the count and any error
const fs=require('fs'); const s=fs.readFileSync(process.argv[2]||'web/index.html','utf8');
const re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g; let m,n=0,bad=0;
while((m=re.exec(s))){ n++; const t=/<script[^>]*type="([^"]+)"/.exec(m[0]); if(t&&!/javascript|module/.test(t[1])) continue; try{ new Function(m[1]); }catch(e){ bad++; console.log('script',n,e.message); } }
console.log('inline scripts',n,'errors',bad);
