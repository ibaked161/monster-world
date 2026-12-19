// Prüft, dass die Tausch-Liste in Supabase (supabase/arten.sql) alle Arten des Spiels kennt.
const fs=require('fs'),path=require('path');
const M=require('../src/monsters.js');
const sql=fs.readFileSync(path.join(__dirname,'../supabase/arten.sql'),'utf8');
const named=new Set((sql.match(/array\[([^\]]*)\]/)[1].match(/'([^']+)'/g)||[]).map(x=>x.slice(1,-1)));
const ranges=[...sql.matchAll(/'(m[wx])' \|\| (lpad\(g::text, 4, '0'\)|g) from generate_series\((\d+), (\d+)\)/g)].map(m=>({p:m[1],pad:m[2]!=='g',a:+m[3],b:+m[4]}));
const ok=id=>named.has(id)||ranges.some(r=>{const m=id.match(new RegExp('^'+r.p+'(\\d+)$'));return m&&(!r.pad||m[1].length===4)&&+m[1]>=r.a&&+m[1]<=r.b;});
const missing=Object.keys(M.SPECIES).filter(id=>!M.SPECIES[id].boss&&!ok(id));
if(missing.length)throw new Error('Diese Arten fehlen in supabase/arten.sql (Tausch geht sonst nicht): '+missing.slice(0,10).join(', '));
console.log('Tausch-Liste kennt alle '+Object.keys(M.SPECIES).filter(id=>!M.SPECIES[id].boss).length+' Arten');
