'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const home=fs.readFileSync('index.html','utf8');
const salary=fs.readFileSync('public/calcular-salario-dia-hora-caja-kilo/index.html','utf8');
const docs=fs.readFileSync('public/entender-documentos-laborales/index.html','utf8');
const guide=fs.readFileSync('public/buscar-trabajo-sin-experiencia-espana/index.html','utf8');
const sitemap=fs.readFileSync('public/sitemap.xml','utf8');
const robots=fs.readFileSync('public/robots.txt','utf8');
const offers=fs.readFileSync('public/ofertas-empleo-espana/index.html','utf8');
const agriculture=fs.readFileSync('public/trabajo-agricola-espana/index.html','utf8');
const hub=fs.readFileSync('public/herramientas-trabajadores-espana/index.html','utf8');
const llms=fs.readFileSync('public/llms.txt','utf8');
const seasonalContract=fs.readFileSync('public/contrato-fijo-discontinuo-campanas-agricolas/index.html','utf8');
const unpaidWages=fs.readFileSync('public/reclamar-salarios-impagados-espana/index.html','utf8');
const trainingGuide=fs.readFileSync('public/formacion-profesional-espana/index.html','utf8');
const importassGuide=fs.readFileSync('public/comparar-dias-importass/index.html','utf8');
assert.ok(robots.includes('User-agent: OAI-SearchBot\nAllow: /'),'ChatGPT search crawler must be explicitly allowed in robots.txt');
assert.ok(robots.includes('Sitemap: https://agrodias.es/sitemap.xml'),'robots.txt must advertise the XML sitemap');
assert.equal(guide.split('<h1').length-1,1,'SEO guide must have one H1');
assert.ok(guide.includes('name="description"'),'SEO guide must have a meta description');
assert.ok(guide.includes('rel="canonical"'),'SEO guide must declare a canonical URL');
assert.ok(guide.includes('BreadcrumbList'),'SEO guide must include breadcrumb structured data');
assert.ok(guide.includes('https://www.empleate.gob.es/empleo'),'SEO guide must link to the public employment portal');
assert.ok(guide.includes('https://eures.europa.eu/jobseekers_es'),'SEO guide must link to EURES');
assert.ok(sitemap.includes('/buscar-trabajo-sin-experiencia-espana/'),'SEO guide must be in the sitemap');
assert.ok(offers.includes('/buscar-trabajo-sin-experiencia-espana/'),'SEO guide must have an internal contextual link');
assert.ok(sitemap.includes('/trabajo-agricola-espana/'),'Agricultural employment guide must be in the sitemap');
assert.ok(sitemap.includes('/herramientas-trabajadores-espana/'),'Workers tools hub must be in the sitemap');
assert.ok(robots.includes('/llms.txt'),'robots.txt should advertise the machine-readable content overview');
assert.ok(llms.includes('## Páginas principales') && llms.includes('/herramientas-trabajadores-espana/'),'llms.txt must describe the site and its main content');
assert.equal(hub.split('<h1').length-1,1,'Workers tools hub must have exactly one H1');
assert.ok(hub.includes('name="description"') && hub.includes('rel="canonical"'),'Workers tools hub must define description and canonical');
assert.ok(hub.includes('FAQPage') && hub.includes('BreadcrumbList'),'Workers tools hub must include FAQ and breadcrumb structured data');
for(const href of ['/registro-jornadas-trabajo/','/comparar-dias-importass/','/entender-documentos-laborales/','/calcular-salario-dia-hora-caja-kilo/','/formacion-profesional-espana/']) assert.ok(hub.includes('href="'+href+'"'),'Workers tools hub must link to '+href);
assert.ok(agriculture.includes('/herramientas-trabajadores-espana/'),'Agricultural guide must link to the workers tools hub');
assert.ok(guide.includes('/herramientas-trabajadores-espana/') || fs.readFileSync('public/buscar-trabajo-sin-experiencia-espana/index.html','utf8').includes('/herramientas-trabajadores-espana/'),'No-experience guide must link to the workers tools hub');
assert.equal(agriculture.split('<h1').length-1,1,'Agricultural employment guide must have one H1');
assert.ok(agriculture.includes('name="description"'),'Agricultural employment guide must have a meta description');
assert.ok(agriculture.includes('rel="canonical"'),'Agricultural employment guide must declare a canonical URL');
assert.ok(agriculture.includes('BreadcrumbList'),'Agricultural employment guide must include breadcrumb structured data');
assert.ok(agriculture.includes('https://empleate.gob.es/empleo/'),'Agricultural employment guide must link to the public employment portal');
assert.ok(offers.includes('/trabajo-agricola-espana/'),'Job listings must link to the agricultural employment guide');
const landingPages=[
 ['workday guide','public/registro-jornadas-trabajo/index.html'],
 ['agricultural workday guide','public/registro-jornadas-trabajo-agricola/index.html'],
 ['Importass comparison guide','public/comparar-dias-importass/index.html'],
 ['document guide','public/entender-documentos-laborales/index.html'],
 ['training guide','public/formacion-profesional-espana/index.html'],
];
for(const [name,path] of landingPages){
 const page=fs.readFileSync(path,'utf8');
 assert.ok(page.includes('name="twitter:title"'),' '+name+' must define an explicit Twitter/X title');
 assert.ok(page.includes('name="twitter:description"'),' '+name+' must define an explicit Twitter/X description');
 assert.ok(page.includes('name="twitter:card" content="summary_large_image"'),' '+name+' must use a large social preview card');
 assert.ok(page.includes('property="og:image"'),' '+name+' must define a social preview image');
 assert.ok(page.includes('name="twitter:image"'),' '+name+' must define a Twitter/X preview image');
 assert.ok(page.includes('name="twitter:image:alt"'),' '+name+' must define descriptive Twitter/X image text');
}
for(const [name,page] of [['homepage',home],['job guide',guide],['salary guide',salary],['job listings',offers]]) {
 assert.ok(page.includes('property="og:image"'),' '+name+' must define a social preview image');
 assert.ok(page.includes('name="twitter:image"'),' '+name+' must define a Twitter/X preview image');
 assert.ok(page.includes('name="twitter:card" content="summary_large_image"'),' '+name+' must use a large social preview card');
}
const importass=fs.readFileSync('public/comparar-dias-importass/index.html','utf8');
assert.ok(importass.includes('Cómo consultar y descargar tu vida laboral desde el móvil'),'Importass guide must explain mobile access');
assert.ok(importass.includes('https://run.gob.es/imptn'),'Importass guide must link to the official portal');
assert.ok(importass.includes('Con SMS:') && importass.includes('Cl@ve o certificado digital'),'Importass guide must explain supported digital identification routes');
assert.ok(importass.includes('solicitar determinados informes por correo postal'),'Importass guide must mention the no-digital-ID postal option carefully');
assert.ok(importass.includes('No entregues claves, códigos SMS ni datos bancarios'),'Importass guide must include credential-safety guidance');
assert.ok(importass.includes('¿Puedo consultar mi vida laboral desde el móvil?'),'Importass guide must answer the mobile-access FAQ');
assert.equal(seasonalContract.split('<h1').length-1,1,'Seasonal contract guide must have exactly one H1');
assert.ok(seasonalContract.includes('name="description"') && seasonalContract.includes('rel="canonical"'),'Seasonal contract guide must define description and canonical');
assert.ok(seasonalContract.includes('FAQPage') && seasonalContract.includes('BreadcrumbList'),'Seasonal contract guide must include FAQ and breadcrumb structured data');
assert.ok(seasonalContract.includes('https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430'),'Seasonal contract guide must cite the official Workers Statute');
assert.ok(seasonalContract.includes('llamamiento') && seasonalContract.includes('periodos de inactividad'),'Seasonal contract guide must cover key search intent and practical worker questions');
assert.ok(sitemap.includes('/contrato-fijo-discontinuo-campanas-agricolas/'),'Seasonal contract guide must be in the sitemap');
assert.ok(llms.includes('/contrato-fijo-discontinuo-campanas-agricolas/'),'AI-readable overview must list the seasonal contract guide');
assert.ok(agriculture.includes('/contrato-fijo-discontinuo-campanas-agricolas/'),'Agricultural guide must contextually link to the seasonal contract guide');
assert.ok(hub.includes('/contrato-fijo-discontinuo-campanas-agricolas/'),'Workers hub must link to the seasonal contract guide');
assert.equal(unpaidWages.split('<h1').length-1,1,'Unpaid wages guide must have exactly one H1');
assert.ok(unpaidWages.includes('name="description"') && unpaidWages.includes('rel="canonical"'),'Unpaid wages guide must define description and canonical');
assert.ok(unpaidWages.includes('FAQPage') && unpaidWages.includes('BreadcrumbList'),'Unpaid wages guide must include FAQ and breadcrumb structured data');
assert.ok(unpaidWages.includes('https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430'),'Unpaid wages guide must link to the official Workers Statute');
for(const phrase of ['artículo 29','artículo 50','artículo 59','un año','10 %','por escrito']) assert.ok(unpaidWages.includes(phrase),'Unpaid wages guide must cover '+phrase);
assert.ok(sitemap.includes('/reclamar-salarios-impagados-espana/'),'Unpaid wages guide must be in the sitemap');
assert.ok(llms.includes('/reclamar-salarios-impagados-espana/'),'AI-readable overview must list the unpaid wages guide');
assert.ok(salary.includes('/reclamar-salarios-impagados-espana/') && docs.includes('/reclamar-salarios-impagados-espana/') && hub.includes('/reclamar-salarios-impagados-espana/'),'Wage recovery guide must be linked from related content');
console.log('PASS SEO guides, wage recovery content cluster, official legal sources, structured data, sitemap and internal linking');

const wageEs=fs.readFileSync('public/reclamar-salarios-impagados-espana/index.html','utf8');
const wageFr=fs.readFileSync('public/fr/reclamer-salaires-impayes-espagne/index.html','utf8');
const wageAr=fs.readFileSync('public/ar/al-mataliba-bil-ujur-ghayr-al-madfua/index.html','utf8');
for(const [name,page,lang,canonical] of [
 ['Spanish wage guide',wageEs,'es','https://agrodias.es/reclamar-salarios-impagados-espana/'],
 ['French wage guide',wageFr,'fr','https://agrodias.es/fr/reclamer-salaires-impayes-espagne/'],
 ['Arabic wage guide',wageAr,'ar','https://agrodias.es/ar/al-mataliba-bil-ujur-ghayr-al-madfua/']
]){
 assert.ok(page.includes('<html lang="'+lang+'"'),' '+name+' must declare its language');
 assert.ok(page.includes('rel="canonical" href="'+canonical+'"'),' '+name+' must have a self-referencing canonical');
 assert.ok(page.includes('hreflang="fr"') && page.includes('hreflang="ar"') && page.includes('hreflang="es-ES"'),' '+name+' must have reciprocal language alternates');
 assert.equal(page.split('<h1').length-1,1,' '+name+' must have one H1');
 assert.ok(page.includes('name="description"') && page.includes('FAQPage') && page.includes('BreadcrumbList'),' '+name+' must have metadata and structured data');
 assert.ok(page.includes('https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430'),' '+name+' must cite the official Spanish Workers Statute');
 assert.ok(/<a\b(?=[^>]*\btarget="_blank")(?=[^>]*\brel="noopener noreferrer")[^>]*>/.test(page),' '+name+' must open official external sources safely regardless of attribute order');
}
assert.ok(wageAr.includes('dir="rtl"') && wageAr.includes('lang="ar"'),'Arabic guide must use RTL layout and Arabic language metadata');
for(const p of ['/reclamar-salarios-impagados-espana/','/fr/reclamer-salaires-impayes-espagne/','/ar/al-mataliba-bil-ujur-ghayr-al-madfua/']) assert.ok(sitemap.includes(p),'All language versions must be in sitemap');
assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"') && (sitemap.match(/hreflang="fr"/g)||[]).length>=3,'Sitemap must expose reciprocal hreflang alternates');
assert.ok(llms.includes('/fr/reclamer-salaires-impayes-espagne/') && llms.includes('/ar/al-mataliba-bil-ujur-ghayr-al-madfua/'),'AI overview must list French and Arabic editorial versions');
console.log('PASS multilingual SEO: Spanish, French and Arabic pages, reciprocal hreflang, RTL, canonical URLs, sitemap and official sources');

const documentGuide=fs.readFileSync('public/entender-documentos-laborales/index.html','utf8');
for(const phrase of ['Analizar una Vida Laboral aunque no tengas todos los documentos','analizar una Vida Laboral en PDF por separado','Solo Vida Laboral','Solo Jornadas Reales','Solo nómina','La ausencia de un documento no se considera una irregularidad','/comparar-dias-importass/','/#agroPageDocuments','FAQPage','¿Puedo analizar solo mi Vida Laboral sin subir una nómina?','¿Tengo que subir Vida Laboral, Jornadas Reales y nóminas juntas?','¿Los días de Vida Laboral son lo mismo que las Jornadas Reales agrícolas?']) assert.ok(documentGuide.includes(phrase),'Document guide must explain optional one-document analysis and SEO topic: '+phrase);
assert.equal(documentGuide.split('<h1').length-1,1,'Document guide must retain one H1');
console.log('PASS SEO document guide: single-document Vida Laboral, optional sources, agricultural workday distinction, FAQ schema and internal links');

function assertFaqSchemaMatchesVisibleQuestions(name,page){
 const scripts=[...page.matchAll(/<script type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/g)];
 const schema=scripts.map(m=>JSON.parse(m[1])).find(x=>x['@type']==='FAQPage');
 assert.ok(schema,name+' must include FAQPage JSON-LD');
 const visible=[...page.matchAll(/<details>\\s*<summary>([\\s\\S]*?)<\\/summary>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').trim());
 assert.equal(schema.mainEntity.length,visible.length,name+' FAQ schema count must match visible FAQs');
 for(const q of visible) assert.ok(schema.mainEntity.some(item=>item.name===q),name+' schema must match visible question: '+q);
}
for(const [name,page] of [
 ['job listings',offers],
 ['training',trainingGuide],
 ['agricultural employment',agriculture],
 ['no-experience employment',guide],
 ['Importass comparison',importassGuide]
]) assertFaqSchemaMatchesVisibleQuestions(name,page);
for(const slug of ['ofertas-empleo-espana','formacion-profesional-espana','trabajo-agricola-espana','buscar-trabajo-sin-experiencia-espana','comparar-dias-importass']) assert.ok(sitemap.includes('<loc>https://agrodias.es/'+slug+'/</loc><lastmod>2026-12-28</lastmod>'),'Sitemap lastmod must match the updated guide: '+slug);
console.log('PASS FAQ structured data: five worker guides have schema questions matching the visible FAQs');

