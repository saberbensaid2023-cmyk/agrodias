const fs=require('fs');const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'package.json'),'utf8'));
const cache=JSON.parse(fs.readFileSync(path.join(__dirname,'jobs-cache.json'),'utf8'));
const script=fs.readFileSync(path.join(__dirname,'scripts/compact-jobs-cache.mjs'),'utf8');
const workflow=fs.readFileSync(path.join(__dirname,'.github/workflows/refresh-employment-cache.yml'),'utf8');
for(const id of ['publishedJobsPanel','publishedJobsSector','publishedJobsProvince','publishedJobsQuery','publishedJobsResults','publishedJobsStatus','publishedJobsMore'])if(!html.includes(id))throw new Error('Missing published jobs UI: '+id);
for(const label of ['Ofertas de empleo publicadas en España','عروض العمل المنشورة في إسبانيا','Published jobs in Spain','Offres d’emploi publiées en Espagne'])if(!html.includes(label))throw new Error('Missing translation: '+label);
if(!workflow.includes('tu-oportunidad-espana/jobs-cache/jobs_cache.json'))throw new Error('Missing original cache source');
if(!html.includes('jobs-live-cache/jobs-cache.json'))throw new Error('Missing compact cache branch');
if(!Array.isArray(cache.jobs)||cache.jobs.length===0||cache.jobs.length>1200)throw new Error('Invalid compact cache size');
for(const job of cache.jobs){if(!job.t||!job.u?.startsWith('https://'))throw new Error('Invalid listing record');}
for(const token of ['1200','successful_sources','published','province_hits','sistemanacionalempleo.es','europa.eu'])if(!script.includes(token))throw new Error('Missing cache compaction safeguard: '+token);
if(!workflow.includes('schedule:')||!workflow.includes('jobs-live-cache')||!workflow.includes('tu-oportunidad-espana/jobs-cache/jobs_cache.json'))throw new Error('Cache refresh workflow incomplete');
if(!pkg.scripts.test.includes('test_published_jobs.js'))throw new Error('Published jobs test not registered');
for(const phrase of ['Fuentes con error:','مصادر بها أخطاء:','Sources with errors:','Sources en erreur :'])if(!html.includes(phrase))throw new Error('Missing source diagnostics label: '+phrase);for(const phrase of ['Provincias con anuncios en esta captura','المقاطعات التي تظهر فيها إعلانات في هذه اللقطة','Provinces with listings in this snapshot','Provinces avec annonces dans cet instantané'])if(!html.includes(phrase))throw new Error('Missing transparent province coverage label: '+phrase);if(!html.includes('value="maintenance"')||!html.includes('value="commerce"')||!html.includes('value="health"'))throw new Error('Missing expanded employment sectors');for(const term of ['Comercio y ventas','Industria y producción','Administración y oficinas','Sanidad y servicios sociales','Educación y monitores','Seguridad y vigilancia','Mantenimiento y reparaciones','التجارة والمبيعات','الصناعة والإنتاج','الصحة والخدمات الاجتماعية'])if(!html.includes(term))throw new Error('Missing sector translation: '+term);console.log('Published jobs integration checks passed: '+cache.jobs.length+' cached listings and expanded sectors.');
