'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const page=fs.readFileSync('public/calcular-horas-extra-no-pagadas-espana/index.html','utf8');
const sitemap=fs.readFileSync('public/sitemap.xml','utf8');
const llms=fs.readFileSync('public/llms.txt','utf8');
const offline=fs.readFileSync('public/sw.js','utf8');
const hub=fs.readFileSync('public/herramientas-trabajadores-espana/index.html','utf8');
const salary=fs.readFileSync('public/calcular-salario-dia-hora-caja-kilo/index.html','utf8');
const unpaid=fs.readFileSync('public/reclamar-salarios-impagados-espana/index.html','utf8');
assert.equal((page.match(/<h1\b/g)||[]).length,1,'Calculator page must have exactly one H1');
assert.ok(page.includes('name="description"')&&page.includes('rel="canonical"'),'Calculator page must define SEO description and canonical');
assert.ok(page.includes('BreadcrumbList')&&page.includes('FAQPage'),'Calculator page must include breadcrumb and FAQ structured data');
assert.ok(page.includes('https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430'),'Calculator must cite the official Workers Statute');
for(const id of ['ot-salary','ot-annual-hours','ot-unpaid-hours','ot-multiplier']) assert.ok(page.includes('id="'+id+'"'),'Calculator must include '+id);
assert.ok(page.includes('id="ot-multiplier" type="number" min="1"'),'Calculator must accept the exact multiplier from the applicable agreement');
for(const phrase of ['cuatro meses','80 horas','distribución irregular','horas complementarias','artículo 59','no confirma una deuda legal']) assert.ok(page.toLowerCase().includes(phrase.toLowerCase()),'Guide must explain '+phrase);
assert.ok(page.includes('salary/annualHours')&&page.includes('extraHour*unpaidHours'),'Calculator must use annual salary and annual ordinary hours');
assert.ok(!page.includes('1,25 × — valor de una hora ordinaria (mínimo legal de pago)'),'Default multiplier must not imply a universal 25% premium');
assert.ok(sitemap.includes('https://agrodias.es/calcular-horas-extra-no-pagadas-espana/'),'Calculator must be in sitemap');
assert.ok(llms.includes('https://agrodias.es/calcular-horas-extra-no-pagadas-espana/'),'AI overview must describe calculator');
assert.ok(offline.includes("const CACHE_NAME = 'agrodias-shell-v44'")&&offline.includes("'/calcular-horas-extra-no-pagadas-espana/'"),'Calculator must be cached in updated PWA shell');
assert.ok(hub.includes('/calcular-horas-extra-no-pagadas-espana/'),'Workers tools hub must link to calculator');
assert.ok(salary.includes('/calcular-horas-extra-no-pagadas-espana/'),'Salary guide must link to calculator');
assert.ok(unpaid.includes('/calcular-horas-extra-no-pagadas-espana/'),'Unpaid wages guide must link to calculator');
assert.ok(page.includes('/reclamar-horas-extra-no-pagadas-paso-a-paso/'),'Calculator must link to the step-by-step claim guide');
assert.ok(offline.includes("'/reclamar-horas-extra-no-pagadas-paso-a-paso/'"),'Claim guide must be cached in the PWA shell');
const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length,'Calculator must have executable JavaScript');
const handlers={};
const fields={
 'ot-salary':{value:'22400'},
 'ot-annual-hours':{value:'1780'},
 'ot-unpaid-hours':{value:'12'},
 'ot-multiplier':{value:'1.25'}
};
const result={style:{display:'none'}};
const total={textContent:''};
const breakdown={textContent:''};
const form={addEventListener:(name,fn)=>{handlers[name]=fn;}};
const elements={'overtime-form':form,'ot-result':result,'ot-total':total,'ot-breakdown':breakdown,...fields};
const document={getElementById:id=>elements[id]};
vm.runInNewContext(scripts[scripts.length-1][1],{document,Intl,Number});
let prevented=false;
handlers.submit({preventDefault:()=>{prevented=true;}});
assert.ok(prevented,'Submit handler must prevent page navigation');
const expected=(22400/1780)*12*1.25;
assert.ok(Math.abs(Number(total.textContent.replace(/[^0-9,.-]/g,'').replace(/\./g,'').replace(',','.'))-expected)<0.02,'Calculator should return correct estimated amount');
assert.equal(result.style.display,'block','Result must become visible after calculation');
fields['ot-unpaid-hours'].value='-2';
handlers.submit({preventDefault:()=>{}});
assert.ok(breakdown.textContent.includes('Revisa los datos'),'Negative hours must be rejected');
handlers.reset();
assert.equal(result.style.display,'none','Reset must hide the result');
console.log('PASS overtime calculator: SEO, legal guardrails, internal links, PWA shell and calculation validation');
