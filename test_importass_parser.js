const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const a=html.indexOf('function parseMonthlyImportassRows('),b=html.indexOf('function auditMonthlyImportassRows(',a);
assert(a>=0&&b>a,'Importass parser must exist');
const ctx={};vm.createContext(ctx);vm.runInContext(html.slice(a,b)+';globalThis.parseMonthlyImportassRows=parseMonthlyImportassRows;',ctx);
const fixture=process.argv[2]||path.join(__dirname,'fixtures/importass_synthetic.json');
const pages=JSON.parse(fs.readFileSync(fixture,'utf8'));
const rows=ctx.parseMonthlyImportassRows(pages);
const total=rows.reduce((n,r)=>n+r.value,0);
const totals=Object.fromEntries([...new Set(rows.map(r=>r.company))].map(c=>[c,rows.filter(r=>r.company===c).reduce((n,r)=>n+r.value,0)]));
if(!process.argv[2]){
  assert.equal(rows.length,6,'synthetic fixture should produce six monthly rows');
  assert.equal(total,28,'synthetic fixture total should be 28 days');
  assert.deepEqual(totals,{'TEMPRA BERRIES SL':12,'GOROFRES S.A.T.':15,'IMAN TEMPORING E.T.T. S.L.':1});
  assert(rows.every(r=>r.page>=1&&r.line>=1&&r.days.length===r.value),'each row must preserve page, line and day evidence');
}
console.log(JSON.stringify({fixture:path.basename(fixture),pages:pages.length,monthlyRows:rows.length,totalJornadas:total,companyTotals:totals,rows:rows.map(r=>({company:r.company,period:`${r.year}-${String(r.month).padStart(2,'0')}`,count:r.value,days:r.days,sourcePage:r.page,sourceLine:r.line}))},null,2));
console.log('PASS: Importass parser fixture and evidence checks');
