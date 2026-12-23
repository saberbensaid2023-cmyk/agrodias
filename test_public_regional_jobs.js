import assert from 'node:assert/strict';
import {mapPublicEmploymentOffers,mapMurciaSefOffers,mapAragonBoeOffers,mergePublicRegionalJobs} from './scripts/merge-public-regional-jobs.mjs';
const now=new Date('2026-12-21T12:00:00.000Z');
const publicPayload={ofertas:[
{id:'sepi:1',estado:'abierta',pais:'ES',ccaa:'01',provincia:'21',municipio:'21041',localidad:'Lepe',titulo:'Técnico agrícola',empresa:'SEPI',publicada:'2026-12-10',plazo_fin:'2026-12-30',url:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26597',url_inscripcion:'https://official.example/apply/1',url_portal:'https://alertapublica.es/ofertas/sepi-1/'},
{id:'sepi:2',estado:'cerrada',pais:'ES',ccaa:'01',provincia:'21',titulo:'Closed',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-2/'},
{id:'sepi:3',estado:'abierta',pais:'ES',ccaa:'01',provincia:'21',titulo:'Expired',publicada:'2026-12-10',plazo_fin:'2026-12-20',url_portal:'https://alertapublica.es/ofertas/sepi-3/'},
{id:'sepi:4',estado:'abierta',pais:'FR',ccaa:null,extranjero:true,titulo:'Foreign',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-4/'},
{id:'sepi:5',estado:'abierta',pais:'ES',ccaa:'01',provincia:'21',titulo:'Bad portal',plazo_fin:'2026-12-30',url_portal:'https://evil.example/ofertas/sepi-5/'},
{id:'sepi:6',estado:'abierta',pais:'ES',ccaa:'01',municipio:'30030',ubicacion:'Comunidad de Murcia',titulo:'Broad region location',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-6/'},{id:'sepi:7',estado:'abierta',pais:'ES',ccaa:'01',municipio:'11027',ubicacion:'PR - Puerto Real',titulo:'Puerto Real location',plazo_fin:'2026-12-30',url_portal:'https://alertapublica.es/ofertas/sepi-7/'}],generado:'2026-12-21T10:00:00Z',licencia:'CC BY 4.0'};
const publicJobs=mapPublicEmploymentOffers(publicPayload,now);
assert.equal(publicJobs.length,3);
assert.deepEqual(publicJobs[0].province_hits,['Huelva']);
assert.equal(publicJobs[0].city,'Lepe');
assert.equal(publicJobs[0].municipality,'Lepe');
assert.match(publicJobs[0].description,/Fuente original:/);
assert.equal(publicJobs[0].url,'https://alertapublica.es/ofertas/sepi-1/');
assert.deepEqual(publicJobs[1].province_hits,['Murcia']);
assert.equal(publicJobs[1].city,'');
assert.equal(publicJobs[1].location,'Comunidad de Murcia');
assert.deepEqual(publicJobs[2].province_hits,['Cádiz']);
assert.equal(publicJobs[2].city,'Puerto Real');
assert.equal(publicJobs[2].municipality,'Puerto Real');
assert.equal(publicJobs[0].source,'Empleo Público Abierto · CC BY 4.0');
const murciaRows=[
{numeroOferta:'142026007118',descripcion:'FORMADOR DE LIMPIEZA',fechaDeInicio:'21/12/2026',fechaDeFin:'10/01/2027',municipio:{municipio:'BULLAS',provincia:{codigo:'30',provincia:'MURCIA'}},sectorProfesional:{denominacion:'DOCENCIA'},adicionales:'Funciones <b>de formación</b>',urlDetalles:'https://sefoficinavirtual.carm.es/sefoficinavirtual/public/oferta/detalle-oferta.xhtml?id=58807'},
{numeroOferta:'142026007119',descripcion:'Caducada',fechaDeInicio:'01/12/2026',fechaDeFin:'20/12/2026',municipio:{municipio:'MURCIA',provincia:{codigo:'30',provincia:'MURCIA'}},urlDetalles:'https://sefoficinavirtual.carm.es/sefoficinavirtual/public/oferta/detalle-oferta.xhtml?id=58808'},
{numeroOferta:'142026007120',descripcion:'Otra provincia',fechaDeInicio:'21/12/2026',fechaDeFin:'28/12/2026',municipio:{municipio:'ALICANTE',provincia:{codigo:'03',provincia:'ALICANTE'}},urlDetalles:'https://sefoficinavirtual.carm.es/sefoficinavirtual/public/oferta/detalle-oferta.xhtml?id=58809'},
{numeroOferta:'142026007121',descripcion:'External',fechaDeInicio:'21/12/2026',fechaDeFin:'28/12/2026',municipio:{municipio:'MURCIA',provincia:{codigo:'30',provincia:'MURCIA'}},urlDetalles:'https://example.com/oferta'}];
const murciaJobs=mapMurciaSefOffers(murciaRows,now);
assert.equal(murciaJobs.length,1);
assert.deepEqual(murciaJobs[0].province_hits,['Murcia']);
assert.equal(murciaJobs[0].city,'BULLAS');
assert.equal(murciaJobs[0].municipality,'BULLAS');
assert.match(murciaJobs[0].description,/Funciones de formación/);
assert.equal(murciaJobs[0].deadline,'2027-01-10T23:59:00.000Z');
const aragonRows=[
{fuente:'BOE',estado:'Abierta',fecha_publicacion:'19/12/2026',fecha_inicio_presentacion:'20/12/2026',fecha_fin_presentacion:'20/01/2027',denominacion:'Agente de policía local',organo_convocante:'ADMINISTRACIÓN LOCAL',num_plazas_detectado:6,titulo:'Resolución del Ayuntamiento de Sant Vicent del Raspeig/San Vicente del Raspeig (Alicante/Alacant), referente a la convocatoria.',enlace:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26597',grupo:'C1',escala:'Administración especial',tipo:'Libre+Interna',plazo:'veinte días hábiles'},
{fuente:'BOE',estado:'Cerrada',fecha_publicacion:'19/12/2026',fecha_fin_presentacion:'20/01/2027',denominacion:'Closed',titulo:'(Madrid)',enlace:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26598'},
{fuente:'BOE',estado:'Abierta',fecha_publicacion:'01/11/2026',fecha_fin_presentacion:'20/01/2027',denominacion:'Stale',titulo:'(Madrid)',enlace:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26599'},
{fuente:'BOE',estado:'Abierta',fecha_publicacion:'19/12/2026',fecha_fin_presentacion:'20/12/2026',denominacion:'Expired',titulo:'(Madrid)',enlace:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26600'},
{fuente:'BOA',estado:'Abierta',fecha_publicacion:'19/12/2026',fecha_fin_presentacion:'20/01/2027',denominacion:'Regional BOA',titulo:'(Zaragoza)',enlace:'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26601'},
{fuente:'BOE',estado:'Abierta',fecha_publicacion:'19/12/2026',fecha_fin_presentacion:'20/01/2027',denominacion:'Bad URL',titulo:'(Madrid)',enlace:'https://evil.example/diario_boe/txt.php?id=BOE-A-2026-26602'}
];
const aragonJobs=mapAragonBoeOffers(aragonRows,now);
assert.equal(aragonJobs.length,1);
assert.deepEqual(aragonJobs[0].province_hits,['Alicante']);
assert.match(aragonJobs[0].description,/comprueba el texto oficial en el BOE/);
assert.equal(aragonJobs[0].source,'Aragón Open Data / BOE · CC BY 4.0');
const source={source_count:10,successful_sources:8,jobs:[],source_errors:[],supplemental_sources:[]};
const merged=mergePublicRegionalJobs(source,{publicPayload,murciaPayload:murciaRows,aragonPayload:aragonRows},now);
assert.equal(merged.source_count,13);
assert.equal(merged.successful_sources,11);
assert.equal(merged.jobs.length,4);
assert.equal(merged.supplemental_sources.length,3);
assert.equal(merged.supplemental_sources[0].recent_records_accepted,3);
assert.equal(merged.supplemental_sources[1].recent_records_accepted,1);
assert.equal(merged.supplemental_sources[2].recent_records_accepted,1);
assert.equal(merged.supplemental_sources[2].duplicates_skipped,1);
const fallback=mergePublicRegionalJobs(source,{publicError:'timeout',murciaPayload:murciaRows,aragonError:'timeout'},now,{jobs:[{t:'Old public offer',d:'Old',u:'https://alertapublica.es/ofertas/sepi-old/',s:'Public',p:['Huelva'],city:'Lepe',municipality:'Lepe',location:'Lepe',date:'2026-12-19',end:'2026-12-30',src:'Empleo Público Abierto · CC BY 4.0'}]});
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').status,'stale_fallback');
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').stale_records_reused,1);
assert.equal(fallback.jobs[0].city,'Lepe');
assert.equal(fallback.jobs[0].municipality,'Lepe');
assert.equal(fallback.jobs.length,2);
assert.throws(()=>mapPublicEmploymentOffers({},now),/ofertas array/);
assert.throws(()=>mapMurciaSefOffers({},now),/not an array/);
console.log('Public employment, Murcia SEF and BOE integration tests passed.');
