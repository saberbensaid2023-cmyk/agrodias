'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const hub=fs.readFileSync('public/centro-ayuda-trabajadores-espana/index.html','utf8');
const vida=fs.readFileSync('public/preguntas-vida-laboral-seguridad-social/index.html','utf8');
const jornada=fs.readFileSync('public/preguntas-jornada-horas-extra-espana/index.html','utf8');
const salario=fs.readFileSync('public/preguntas-nomina-salarios-espana/index.html','utf8');
const contratos=fs.readFileSync('public/preguntas-contratos-vacaciones-espana/index.html','utf8');
const agricola=fs.readFileSync('public/preguntas-trabajo-agricola-jornadas-reales/index.html','utf8');
const sitemap=fs.readFileSync('public/sitemap.xml','utf8');
const llms=fs.readFileSync('public/llms.txt','utf8');
const sw=fs.readFileSync('public/sw.js','utf8');
const home=fs.readFileSync('index.html','utf8');
const despido=fs.readFileSync('public/que-hacer-si-me-despiden-en-espana/index.html','utf8');
const despidoAr=fs.readFileSync('public/ar/que-hacer-si-me-despiden-en-espana/index.html','utf8');
const despidoFr=fs.readFileSync('public/fr/que-faire-apres-un-licenciement-en-espagne/index.html','utf8');
const workdayTools=fs.readFileSync('public/registro-jornadas-trabajo/index.html','utf8');
const agriculturalTools=fs.readFileSync('public/registro-jornadas-trabajo-agricola/index.html','utf8');
const payGuide=fs.readFileSync('public/calcular-salario-dia-hora-caja-kilo/index.html','utf8');
const payrollReview=fs.readFileSync('public/revisar-nomina-y-convenio-espana/index.html','utf8');
assert.ok(hub.includes('"@type":"BreadcrumbList"') && (hub.match(/\"@type\":\"ListItem\"/g)||[]).length===2,'Help centre breadcrumb schema must contain only its two real navigation levels');
for(const [name,page] of [['hub',hub],['vida laboral',vida],['jornada',jornada],['salarios',salario],['contratos',contratos],['agrícola',agricola],['despido',despido],['despido árabe',despidoAr],['despido francés',despidoFr]]){
 assert.equal((page.match(/<h1/g)||[]).length,1,name+' must have exactly one H1');
 assert.ok(page.includes('name="description"')&&page.includes('rel="canonical"'),name+' must have unique SEO metadata');
 assert.ok(page.includes('BreadcrumbList'),name+' must include breadcrumbs');
 assert.ok(page.includes('AgroDías'),name+' must identify the publisher');
}
for(const [url,page] of [['/centro-ayuda-trabajadores-espana/',hub],['/preguntas-vida-laboral-seguridad-social/',vida],['/preguntas-jornada-horas-extra-espana/',jornada],['/preguntas-nomina-salarios-espana/',salario],['/preguntas-contratos-vacaciones-espana/',contratos],['/preguntas-trabajo-agricola-jornadas-reales/',agricola],['/que-hacer-si-me-despiden-en-espana/',despido]]){
 assert.ok(sitemap.includes('https://agrodias.es'+url),'Sitemap missing '+url);
 assert.ok(llms.includes('https://agrodias.es'+url),'llms.txt missing '+url);
 if(page!==despido) assert.ok(sw.includes("'"+url+"'"),'PWA shell missing '+url);
}
assert.ok(home.includes('data-page-i18n="guideHelpCenter"'),'Home must link to the help centre');
assert.ok(hub.includes('/que-hacer-si-me-despiden-en-espana/')&&hub.includes('20 días hábiles'),'Help centre must expose the dismissal guide and urgent deadline');
assert.ok(hub.includes('/ar/que-hacer-si-me-despiden-en-espana/')&&hub.includes('/fr/que-faire-apres-un-licenciement-en-espagne/'),'Help centre must expose the Arabic and French dismissal guides');
for(const [name,page,min] of [['vida',vida,5],['jornada',jornada,6],['salarios',salario,6],['contratos',contratos,8],['agrícola',agricola,8]]){
 assert.ok(page.includes('"@type":"FAQPage"'),name+' must include FAQ structured data');
 assert.ok((page.match(/<details>/g)||[]).length>=min,name+' must expose the same FAQs to readers');
}
assert.ok(jornada.includes('40 horas semanales')&&jornada.includes('cuatro meses')&&jornada.includes('80 horas'),'Jornada guide must explain annual average, rest compensation and annual cap');
assert.ok(vida.includes('no acredita por sí mismo el pago'),'Vida Laboral guide must not overstate what the document proves');
assert.ok(salario.includes('al año desde que pudo ejercitarse'),'Salary guide must explain the general one-year limitation');
assert.ok(contratos.includes('artículo 12')&&contratos.includes('30 días naturales'),'Contract guide must distinguish part-time rules and paid holidays');
assert.ok(agricola.includes('60 días naturales')&&agricola.includes('jornadas reales'),'Agricultural guide must explain official registration and real-workday evidence');
assert.ok(workdayTools.includes('/calcular-salario-dia-hora-caja-kilo/')&&workdayTools.includes('/revisar-nomina-y-convenio-espana/'),'General workday guide must connect daily records with pay and payslip tools');
assert.ok(agriculturalTools.includes('/revisar-nomina-y-convenio-espana/'),'Agricultural guide must connect production pay with payslip review');
assert.ok(payrollReview.includes('/registro-jornadas-trabajo/')&&payrollReview.includes('/calcular-salario-dia-hora-caja-kilo/'),'Payslip review must connect back to workday and pay records');
const training=fs.readFileSync('public/formacion-profesional-espana/index.html','utf8');
assert.ok(training.includes('/buscar-trabajo-sin-experiencia-espana/')&&training.includes('/ofertas-empleo-espana/')&&training.includes('/trabajo-agricola-espana/'),'Training guide must connect learning to first-job, current offers and agricultural career paths');
assert.ok(workdayTools.includes('"@type":"FAQPage"')&&(workdayTools.match(/<details>/g)||[]).length===3,'General workday guide FAQ schema must match its three visible questions');
assert.ok(agriculturalTools.includes('"@type":"FAQPage"')&&(agriculturalTools.match(/<details>/g)||[]).length===4,'Agricultural guide FAQ schema must match its four visible questions');
for(const slug of ['registro-jornadas-trabajo','registro-jornadas-trabajo-agricola','revisar-nomina-y-convenio-espana','calcular-salario-dia-hora-caja-kilo']) assert.ok(sitemap.includes('<loc>https://agrodias.es/'+slug+'/</loc><lastmod>2026-12-28</lastmod>'),'Updated page must have a fresh sitemap lastmod: '+slug);
assert.ok(despidoAr.includes('يوقف مهلة السقوط')&&despidoFr.includes('suspend le délai de caducité'),'Localized guides must explain conciliation suspension accurately');
console.log('PASS worker help centre: seven topic pages, multilingual dismissal guides, SEO metadata, FAQ schema, sitemap, llms.txt and legal guardrails');
