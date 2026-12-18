const fs=require('fs'),vm=require('vm'),assert=require('assert');
const payload=process.argv[2]||'/mnt/data/agrodias_browser/testdata/importass_pages.json';
const htmlPath=process.argv[3]||__dirname+'/index.html';
const html=fs.readFileSync(htmlPath,'utf8');
const start=html.indexOf('function parseMonthlyImportassRows('),end=html.indexOf('function auditMonthlyImportassRows(',start);
assert(start>=0&&end>start,'Importass parser must exist');
const ctx={};vm.createContext(ctx);vm.runInContext(html.slice(start,end)+';globalThis.parseMonthlyImportassRows=parseMonthlyImportassRows;',ctx);
const pages=JSON.parse(fs.readFileSync(payload,'utf8'));
const rows=ctx.parseMonthlyImportassRows(pages);
const sum=rows.reduce((n,r)=>n+r.value,0);
const totals=Object.fromEntries([...new Set(rows.map(r=>r.company))].map(c=>[c,rows.filter(r=>r.company===c).reduce((n,r)=>n+r.value,0)]));
console.log(JSON.stringify({pages:pages.length,monthlyRows:rows.length,totalJornadas:sum,companyTotals:totals,rows:rows.map(r=>({company:r.company,period:`${r.year}-${String(r.month).padStart(2,'0')}`,count:r.value,days:r.days}))},null,2));
if(process.env.EXPECT_REAL_IMPORTASS==='1'){
 assert.equal(rows.length,14,'expected 14 month rows'); assert.equal(sum,231,'expected 231 jornadas');
 assert.equal(totals['IMAN TEMPORING E.T.T. S.L.'],1);
 assert.equal(totals['GOROFRES S.A.T.'],56);
 assert.equal(totals['TEMPRA BERRIES SL'],101);
 assert.equal(totals['SATA AGROMEDINA,S.L.'],73);
 console.log('PASS: real Importass expected totals match');
}
