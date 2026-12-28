'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const versions=[
 {url:'https://agrodias.es/que-hacer-si-me-despiden-en-espana/',path:'public/que-hacer-si-me-despiden-en-espana/index.html',lang:'es',dir:'',deadline:'20 días hábiles',privacy:'no se envían ni se guardan'},
 {url:'https://agrodias.es/ar/que-hacer-si-me-despiden-en-espana/',path:'public/ar/que-hacer-si-me-despiden-en-espana/index.html',lang:'ar',dir:' dir="rtl"',deadline:'20 يوم عمل',privacy:'لا تُرسل ولا تُحفظ'},
 {url:'https://agrodias.es/fr/que-faire-apres-un-licenciement-en-espagne/',path:'public/fr/que-faire-apres-un-licenciement-en-espagne/index.html',lang:'fr',dir:'',deadline:'20 jours ouvrables',privacy:'ne sont ni envoyées ni enregistrées'}
];
const sitemap=fs.readFileSync('public/sitemap.xml','utf8'),llms=fs.readFileSync('public/llms.txt','utf8');
for(const v of versions){
 const html=fs.readFileSync(v.path,'utf8');
 assert.ok(html.includes('<html lang="'+v.lang+'"'+v.dir+'>'),v.lang+' language/direction missing');
 assert.ok(html.includes('<title>')&&html.includes('name="description"'),v.lang+' SEO title/description missing');
 assert.ok(html.includes('<link rel="canonical" href="'+v.url+'">'),v.lang+' canonical mismatch');
 assert.ok(html.includes(v.deadline),v.lang+' deadline missing');
 assert.equal((html.match(/<h1/g)||[]).length,1,v.lang+' must have exactly one H1');
 assert.ok(html.includes('FAQPage')&&(html.match(/<details>/g)||[]).length===4,v.lang+' FAQ schema and visible FAQ count must match');
 for(const alt of versions){const code=alt.lang==='es'?'es-ES':alt.lang;assert.ok(html.includes('hreflang="'+code+'"')&&html.includes('href="'+alt.url+'"'),v.lang+' reciprocal hreflang missing '+code);}
 assert.ok(sitemap.includes('<loc>'+v.url+'</loc>'),v.lang+' sitemap entry missing');
 assert.ok(llms.includes(v.url),v.lang+' llms discovery entry missing');
 assert.ok(html.includes('BOE-A-2011-15936')&&html.includes('BOE-A-2015-11430')&&html.includes('https://www.sepe.es/'),v.lang+' official sources missing');
 assert.ok(html.includes(v.privacy),v.lang+' private checklist disclosure missing');
 assert.ok(!html.includes('BOE-A-2011-18411'),v.lang+' incorrect LRJS BOE identifier');
}
for(const v of versions)for(const alt of versions){const start=sitemap.indexOf('<url><loc>'+v.url+'</loc>');const block=sitemap.slice(start,sitemap.indexOf('</url>',start));const code=alt.lang==='es'?'es-ES':alt.lang;assert.ok(block.includes('hreflang="'+code+'"')&&block.includes('href="'+alt.url+'"'),v.lang+' sitemap alternate missing '+code);}
console.log('PASS dismissal translations: Spanish/Arabic/French canonical alternates, RTL, FAQs, official law links, private checklist and sitemap discovery');
