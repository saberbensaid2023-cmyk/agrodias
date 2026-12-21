import assert from 'node:assert/strict';
import {mapPublicEmploymentOffers,mapMurciaSefOffers,mergePublicRegionalJobs} from './scripts/merge-public-regional-jobs.mjs';
const now=new Date('2026-12-21T12:00:00.000Z');
const publicPayload={ofertas:[
{id:'sepi:1',estado:'abierta',pais:'ES',ccaa:'01',provincia:'21',municipio:'21041',titulo:'Técnico agrícola',empresa:'SEPI',publicada:'2026-12-10',plazo_fin:'2026-12-30',url:'https://official.example/job/1',url_inscripcion:'https://official.example/apply/1',url_portal:'https://alertapublica.es/ofertas/sepi-1/'},
{id:'sepi:2',estado:'cerrada',pais:'ES',ccaa:'01',provincia:'21',titulo:'Closed',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-2/'},
{id:'sepi:3',estado:'abierta',pais:'ES',ccaa:'01',provincia:'21',titulo:'Expired',publicada:'2026-12-10',plazo_fin:'2026-12-20',url_portal:'https://alertapublica.es/ofertas/sepi-3/'},
{id:'sepi:4',estado:'abierta',pais:'FR',ccaa:null,extranjero:true,titulo:'Foreign',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-4/'},
{id:'sepi:5',estado:'abierta',pais:'ES',ccaa:'01',provincia:'21',titulo:'Bad portal',plazo_fin:'2026-12-30',url_portal:'https://evil.example/ofertas/sepi-5/'},
{id:'sepi:6',estado:'abierta',pais:'ES',ccaa:'01',municipio:'21041',titulo:'Municipality-coded province',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-6/'}],generado:'2026-12-21T10:00:00Z',licencia:'CC BY 4.0'};
const publicJobs=mapPublicEmploymentOffers(publicPayload,now);
assert.equal(publicJobs.length,2);
assert.deepEqual(publicJobs[0].province_hits,['Huelva']);
assert.match(publicJobs[0].description,/Fuente original:/);
assert.equal(publicJobs[0].url,'https://alertapublica.es/ofertas/sepi-1/');
assert.deepEqual(publicJobs[1].province_hits,['Huelva']);
assert.equal(publicJobs[0].source,'Empleo Público Abierto · CC BY 4.0');
const murciaRows=[
{numeroOferta:'142026007118',descripcion:'FORMADOR DE LIMPIEZA',fechaDeInicio:'21/12/2026',fechaDeFin:'10/01/2027',municipio:{municipio:'BULLAS',provincia:{codigo:'30',provincia:'MURCIA'}},sectorProfesional:{denominacion:'DOCENCIA'},adicionales:'Funciones <b>de formación</b>',urlDetalles:'https://sefoficinavirtual.carm.es/sefoficinavirtual/public/oferta/detalle-oferta.xhtml?id=58807'},
{numeroOferta:'142026007119',descripcion:'Caducada',fechaDeInicio:'01/12/2026',fechaDeFin:'20/12/2026',municipio:{municipio:'MURCIA',provincia:{codigo:'30',provincia:'MURCIA'}},urlDetalles:'https://sefoficinavirtual.carm.es/sefoficinavirtual/public/oferta/detalle-oferta.xhtml?id=58808'},
{numeroOferta:'142026007120',descripcion:'Otra provincia',fechaDeInicio:'21/12/2026',fechaDeFin:'28/12/2026',municipio:{municipio:'ALICANTE',provincia:{codigo:'03',provincia:'ALICANTE'}},urlDetalles:'https://sefoficinavirtual.carm.es/sefoficinavirtual/public/oferta/detalle-oferta.xhtml?id=58809'},
{numeroOferta:'142026007121',descripcion:'External',fechaDeInicio:'21/12/2026',fechaDeFin:'28/12/2026',municipio:{municipio:'MURCIA',provincia:{codigo:'30',provincia:'MURCIA'}},urlDetalles:'https://example.com/oferta'}];
const murciaJobs=mapMurciaSefOffers(murciaRows,now);
assert.equal(murciaJobs.length,1);
assert.deepEqual(murciaJobs[0].province_hits,['Murcia']);
assert.match(murciaJobs[0].description,/Funciones de formación/);
assert.equal(murciaJobs[0].deadline,'2027-01-10T23:59:00.000Z');
const source={source_count:10,successful_sources:8,jobs:[],source_errors:[],supplemental_sources:[]};
const merged=mergePublicRegionalJobs(source,{publicPayload,murciaPayload:murciaRows},now);
assert.equal(merged.source_count,12);
assert.equal(merged.successful_sources,10);
assert.equal(merged.jobs.length,3);
assert.equal(merged.supplemental_sources.length,2);
assert.equal(merged.supplemental_sources[0].recent_records_accepted,2);
assert.equal(merged.supplemental_sources[1].recent_records_accepted,1);
const fallback=mergePublicRegionalJobs(source,{publicError:'timeout',murciaPayload:murciaRows},now,{jobs:[{t:'Old public offer',d:'Old',u:'https://alertapublica.es/ofertas/sepi-old/',s:'Public',p:['Huelva'],date:'2026-12-19',end:'2026-12-30',src:'Empleo Público Abierto · CC BY 4.0'}]});
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').status,'stale_fallback');
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').stale_records_reused,1);
assert.equal(fallback.jobs.length,2);
assert.throws(()=>mapPublicEmploymentOffers({},now),/ofertas array/);
assert.throws(()=>mapMurciaSefOffers({},now),/not an array/);
console.log('Public employment and Murcia SEF integration tests passed.');
