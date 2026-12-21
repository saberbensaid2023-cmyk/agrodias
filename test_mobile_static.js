'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const checks=[
 ['mobile viewport is declared',/<meta name="viewport" content="width=device-width,initial-scale=1">/.test(html)],
 ['PDF picker accepts multiple PDF files',/<input id="pdfFile" type="file" accept="application\/pdf,\.pdf" multiple/.test(html)],
 ['mobile layout breakpoint exists',/@media\(max-width:560px\)/.test(html)],
 ['CSS rule separators are real line breaks',!/\\n\.(?:timeline-list|document-compare-card|language-switch|main-nav)\b/.test(html)],
 ['PDF size is capped at 20 MB',/file\.size>20\*1024\*1024/.test(html)],
 ['PDF.js is loaded as a local ES module',/import\(['"]\.\/vendor\/pdfjs\/pdf\.min\.mjs['"]\)/.test(html)],
  ['every PDF.js document load disables eval for untrusted PDFs',(()=>{const calls=html.split('pdfjsLib.getDocument({').slice(1);return calls.length>=2&&calls.every(call=>call.slice(0,call.indexOf('})')).includes('isEvalSupported:false'));})()],
 ['user can clear extracted text',/id="clearPdfText"/.test(html)&&/addEventListener\('click',clearPdf\)/.test(html)],
 ['reader processes file bytes in browser via PDF.js',/file\.arrayBuffer\(\)/.test(html)&&/pdfjsLib\.getDocument\(\{data:bytes\.slice\(0\),isEvalSupported:false\}\)/.test(html)],
 ['OCR is explicitly user-triggered',/id="runOcr"/.test(html)&&/runOcr\.addEventListener\('click'/.test(html)],
 ['services page supports direct links on refresh',/agroPage\(Home\|News\|Worker\|Benefits\|Jobs\|Training\|Services\)/.test(html)],
 ['browser back and forward update the active page',/window\.addEventListener\('hashchange'/.test(html)&&/location\.hash='#agroPage'/.test(html)],
 ['main navigation has translations for all four languages',/data-page-i18n="homeNav"/.test(html)&&/homeNav:'Inicio'/.test(html)&&/homeNav:'الرئيسية'/.test(html)&&/homeNav:'Home'/.test(html)&&/homeNav:'Accueil'/.test(html)],
 ['language indicator names all four languages in every locale',/trust3:'◎ Cuatro idiomas'/.test(html)&&/trust3:'◎ أربع لغات'/.test(html)&&/trust3:"◎ Four languages"/.test(html)&&/trust3:"◎ Quatre langues"/.test(html)]
,
 ['language button changes also refresh page navigation and services text',/if\(typeof applyAgroPageLanguage==='function'\)applyAgroPageLanguage\(\)/.test(html)&&/document\.querySelectorAll\('\[data-lang\]'\)/.test(html)],
 ['every visible page translation key exists in all four locales',(()=>{const keys=[...new Set([...html.matchAll(/data-page-i18n="([^"]+)"/g)].map(m=>m[1]))];const pageStart=html.indexOf('const agroPageWords={'),servicesStart=html.indexOf('const agroServicesWords={'),servicesEnd=html.indexOf('function applyAgroPageLanguage',servicesStart);if(pageStart<0||servicesStart<0||servicesEnd<0)return false;const sections=[html.slice(pageStart,servicesStart),html.slice(servicesStart,servicesEnd)];const dictionaries=['es','ar','en','fr'].map(lang=>sections.map(section=>{const match=section.match(new RegExp('(?:^|[,\\n])\\s*'+lang+':\\{([^}]*)\\}'));return match?match[1]:'';}).join(' '));return dictionaries.every(dict=>keys.every(key=>new RegExp('\\b'+key+':').test(dict)));})()]
 ,
 ['canonical URL and indexable robots metadata exist',/<link rel="canonical" href="https:\/\/agrodias\.onrender\.com\/">/.test(html)&&/<meta name="robots" content="index,follow,max-image-preview:large">/.test(html)],
 ['Open Graph and social preview metadata exist',/property="og:title"/.test(html)&&/property="og:description"/.test(html)&&/name="twitter:card"/.test(html)],
 ['SoftwareApplication structured data is valid JSON-LD',(()=>{const m=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);if(!m)return false;try{const data=JSON.parse(m[1]);return data['@type']==='SoftwareApplication'&&data.name==='AgroDías'&&data.url==='https://agrodias.onrender.com/';}catch{return false;}})()],
 ['robots.txt allows crawling and advertises the sitemap',(()=>{try{const robots=fs.readFileSync(__dirname+'/public/robots.txt','utf8');return /User-agent:\s*\*/.test(robots)&&/Allow:\s*\//.test(robots)&&/Sitemap:\s*https:\/\/agrodias\.onrender\.com\/sitemap\.xml/.test(robots);}catch{return false;}})()],
 ,
 ['custom AgroDías SVG favicon exists and has a square viewBox',(()=>{try{const icon=fs.readFileSync(__dirname+'/public/favicon.svg','utf8');return /<svg\b/.test(icon)&&/viewBox="0 0 64 64"/.test(icon)&&/fill="#173e32"/.test(icon);}catch{return false;}})()]
 ['XML sitemap includes the canonical home URL',(()=>{try{const sitemap=fs.readFileSync(__dirname+'/public/sitemap.xml','utf8');return /<urlset/.test(sitemap)&&/<loc>https:\/\/agrodias\.onrender\.com\/<\/loc>/.test(sitemap);}catch{return false;}})()]
 ,
 ['five useful Spanish SEO landing pages are present and linked in the sitemap',(()=>{try{const slugs=['registro-jornadas-trabajo-agricola','comparar-dias-importass','entender-documentos-laborales','ofertas-empleo-espana','formacion-profesional-espana'];const sitemap=fs.readFileSync(__dirname+'/public/sitemap.xml','utf8');return slugs.every(slug=>{const page=fs.readFileSync(__dirname+'/public/'+slug+'/index.html','utf8');return page.includes('<h1>')&&page.includes('rel="canonical"')&&page.includes('name="description"')&&page.includes('href="/#agroPage')&&sitemap.includes('https://agrodias.onrender.com/'+slug+'/');});}catch{return false;}})()]
 ,
 ['regional employment portals are linked and localized in four languages',(()=>{const links=['https://emprego.xunta.gal/es/demandantes/busca-empleo/busca-trabajo-en-galicia','https://apps.lanbide.euskadi.net/apps/OF_BUSQUEDA_OFERTAS','https://www.sefcarm.es/ciudadania/busco-empleo/ofertas-de-empleo','https://www.juntadeandalucia.es/organismos/trade/estructura/transparencia/empleo-publico/ofertas-empleo.html'];const keys=['xuntaJobsButton','lanbideJobsButton','murciaSefButton','andaluciaPublicJobsButton'];return links.every(url=>html.includes(url.replace(/&/g,'&amp;')))&&keys.every(key=>(html.match(new RegExp(key+':','g'))||[]).length>=4)&&['words.es','words.ar','words.en','words.fr'].every(locale=>html.includes('Object.assign('+locale));})()]
 ,
 ['homepage links to all five practical SEO guides and translates the guide menu in four languages',(()=>{const slugs=['registro-jornadas-trabajo-agricola','comparar-dias-importass','entender-documentos-laborales','ofertas-empleo-espana','formacion-profesional-espana'];const keys=['guideTitle','guideRegistration','guideImportass','guideDocuments','guideJobs','guideTraining'];return slugs.every(slug=>html.includes('href="/'+slug+'/"'))&&keys.every(key=>(html.match(new RegExp(key+':','g'))||[]).length>=4)&&html.includes('HERRAMIENTAS GRATUITAS PARA TRABAJADORES EN ESPAÑA')&&html.includes('FREE TOOLS FOR WORKERS IN SPAIN');})()]
];
let failed=0; for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)failed++;}
console.log(`\n${checks.length-failed}/${checks.length} static mobile checks passed`);
if(failed)process.exit(1);
