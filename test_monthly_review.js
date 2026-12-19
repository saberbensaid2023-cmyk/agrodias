'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function extract(name){
 const start=html.indexOf('function '+name+'(');if(start<0)throw Error('Missing '+name);
 const open=html.indexOf('{',start);let depth=0,quote=null,escape=false;
 for(let i=open;i<html.length;i++){const c=html[i];if(quote){if(escape){escape=false;continue}if(c==='\\\\'){escape=true;continue}if(c===quote)quote=null;continue}if(c==="'"||c==='"'||c==='`'){quote=c;continue}if(c==='{')depth++;if(c==='}'&&--depth===0)return html.slice(start,i+1)}
 throw Error('Unclosed '+name);
}
const numeric=extract('numericValue');
const build=Function(numeric+';'+extract('buildMonthlyReview')+';return buildMonthlyReview')();
const sample=[{id:'a',company:'Finca A',month:'2026-09',worked:18,official:17,payroll:'',workDates:['2026-09-01','2026-09-02'],sourceMeta:{worked:{reference:'calendario'},official:{reference:'Importass p.2'}}}];
const result=build(sample)[0];
if(result.completed!==2||!result.missingValues.includes('payroll')||result.missingReferences.length!==0||!result.datesMismatch||result.ready)throw Error('Monthly review did not flag incomplete evidence correctly');
const complete=build([{...sample[0],payroll:18,workDates:Array.from({length:18},(_,i)=>'2026-09-'+String(i+1).padStart(2,'0')),sourceMeta:{worked:{reference:'calendario'},official:{reference:'Importass p.2'},payroll:{reference:'nomina p.1'}}}])[0];
if(!complete.ready||complete.completed!==3)throw Error('Complete evidence was not recognized');
console.log('PASS monthly review flags missing values, missing references and date-count mismatch');
console.log('PASS monthly review recognizes a complete three-source record');
const blankWorked=build([{id:'b',month:'2026-10',worked:'',official:5,payroll:5,workDates:['2026-10-01']}])[0];
if(blankWorked.datesMismatch||!blankWorked.missingValues.includes('worked'))throw Error('Missing remembered total was incorrectly treated as zero for the optional date check');
const realMismatch=build([{id:'c',month:'2026-10',worked:2,official:5,payroll:5,workDates:['2026-10-01']}])[0];
if(!realMismatch.datesMismatch)throw Error('A real date-count mismatch was not detected');
console.log('PASS blank remembered total is not treated as zero in the optional date check');
console.log('PASS numeric date-count mismatches are still detected');

const whitespaceWorked=build([{id:'d',month:'2026-10',worked:'   ',official:'  ',payroll:5,workDates:['2026-10-01']}])[0];
if(!whitespaceWorked.missingValues.includes('worked')||!whitespaceWorked.missingValues.includes('official')||whitespaceWorked.completed!==0)throw Error('Whitespace-only numeric fields were incorrectly counted as supplied values');
console.log('PASS whitespace-only numeric fields are treated as missing evidence');
