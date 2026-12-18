'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function extract(name){
 const start=html.indexOf('function '+name+'(');if(start<0)throw Error('Missing '+name);
 const open=html.indexOf('{',start);let depth=0,quote=null,escape=false;
 for(let i=open;i<html.length;i++){const c=html[i];if(quote){if(escape){escape=false;continue}if(c==='\\\\'){escape=true;continue}if(c===quote)quote=null;continue}if(c==="'"||c==='"'||c='`'){quote=c;continue}if(c==='{')depth++;if(c==='}'&&--depth===0)return html.slice(start,i+1)}
 throw Error('Unclosed '+name);
}
const monthIndex=Function(extract('monthIndex')+';return monthIndex')();
const build=Function(extract('buildMonthlyReview')+';return buildMonthlyReview')();
const sample=[{id:'a',company:'Finca A',month:'2026-09',worked:18,official:17,payroll:'',workDates:['2026-09-01','2026-09-02'],sourceMeta:{worked:{reference:'calendario'},official:{reference:'Importass p.2'}}}];
const result=build(sample)[0];
if(result.completed!==2||!result.missingValues.includes('payroll')||!result.missingReferences.includes('payroll')||!result.datesMismatch||result.ready)throw Error('Monthly review did not flag incomplete evidence correctly');
const complete=build([{...sample[0],payroll:18,workDates:Array.from({length:18},(_,i)=>'2026-09-'+String(i+1).padStart(2,'0')),sourceMeta:{worked:{reference:'calendario'},official:{reference:'Importass p.2'},payroll:{reference:'nomina p.1'}}}])[0];
if(!complete.ready||complete.completed!==3)throw Error('Complete evidence was not recognized');
console.log('PASS monthly review flags missing values, missing references and date-count mismatch');
console.log('PASS monthly review recognizes a complete three-source record');
