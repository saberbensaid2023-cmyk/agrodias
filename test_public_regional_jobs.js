import assert from 'node:assert/strict';
import {mapPublicEmploymentOffers,mapMurciaSefOffers,mapAragonBoeOffers,parseGaliciaAjaxCommands,mapGaliciaOffers,mapLanbideOffers,parseCantabriaOffersHtml,mapCantabriaOffers,mergePublicRegionalJobs} from './scripts/merge-public-regional-jobs.mjs';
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
const galiciaCommands=[
{command:'update_build_id',old:'form-old',new:'form-new'},
{command:'insert',data:`<div id="resultados-wrapper"><table><tbody>
<tr class="tr-parent" data-id="1" tabindex="0"><td>12/2026/11104</td><td>PROFESORES/AS DE IDIOMAS</td><td>CORUÑA, A</td><td>20/12/2026</td></tr>
<tr class="tr-son" data-id="1"><td colspan="4"><dl class="details"><dt>Detalles:</dt><dd>Contrato temporal &amp; jornada parcial de 24 horas semanales. Requisito: inglés C1.</dd></dl><a class="btn-link" href="https://emprego.xunta.gal/openampro/UI/Login?goto=https://emprego.xunta.gal/ofivir/group/speg_demandantes/ofertas-empleo?idOferta=12%2F2026%2F11104" target="_blank">SOLICITAR</a></td></tr>
</tbody></table></div>`}
];
const galiciaParsed=parseGaliciaAjaxCommands(galiciaCommands,'CORU');
assert.equal(galiciaParsed.length,1);
assert.equal(galiciaParsed[0].id,'12/2026/11104');
assert.equal(galiciaParsed[0].province,'A Coruña');
assert.equal(galiciaParsed[0].published,'2026-12-20');
assert.match(galiciaParsed[0].details,/jornada parcial/);
assert.match(galiciaParsed[0].applyUrl,/emprego\.xunta\.gal\/openampro\/UI\/Login/);
const galiciaJobs=mapGaliciaOffers(galiciaParsed,now);
assert.equal(galiciaJobs.length,1);
assert.deepEqual(galiciaJobs[0].province_hits,['A Coruña']);
assert.equal(galiciaJobs[0].city,'CORUÑA, A');
assert.equal(galiciaJobs[0].source,'Emprego Galicia / Xunta de Galicia');
assert.match(galiciaJobs[0].description,/Código de oferta: 12\/2026\/11104/);
assert.match(galiciaJobs[0].url,/openampro\/UI\/Login/);
const fallbackGalicia=mapGaliciaOffers([{id:'12/2026/12000',title:'Operario',city:'LUGO',province:'Lugo',published:'2026-12-20',applyUrl:'https://evil.example/login'}],now);
assert.equal(fallbackGalicia[0].url,'https://emprego.xunta.gal/es/demandantes/busca-empleo/busca-trabajo-en-galicia#oferta-12-2026-12000');
assert.throws(()=>parseGaliciaAjaxCommands({},'CORU'),/command array/);
assert.throws(()=>parseGaliciaAjaxCommands(galiciaCommands,'MADRID'),/Unknown Galicia province code/);
const cantabriaHtml=`
<table><tbody>
<tr><td><a href="/ofertas-cantabria/-/oferta/062026004058">062026004058</a></td><td>1 COCINERO/A</td><td>SANTILLANA DEL MAR</td><td>20/12/2026</td></tr>
<tr><td><a href="/ofertas-cantabria/-/oferta/062026004056">062026004056</a></td><td>DEPENDIENTE/A DE FLORISTERÍA</td><td>TORRELAVEGA</td><td>19/12/2026</td></tr>
<tr><td><a href="/ofertas-cantabria/-/oferta/062026003465">062026003465</a></td><td>CONDUCTOR/A</td><td>VAL DE SAN VICENTE</td><td>02/11/2026</td></tr>
<tr><td><a href="https://evil.example/ofertas-cantabria/-/oferta/062026004057">062026004057</a></td><td>Bad host</td><td>SANTANDER</td><td>20/12/2026</td></tr>
</tbody></table>`;
const cantabriaParsed=parseCantabriaOffersHtml(cantabriaHtml);
assert.equal(cantabriaParsed.length,3);
assert.equal(cantabriaParsed[0].id,'062026004058');
assert.equal(cantabriaParsed[0].city,'SANTILLANA DEL MAR');
assert.equal(cantabriaParsed[0].url,'https://empleacantabria.es/ofertas-cantabria/-/oferta/062026004058');
const cantabriaJobs=mapCantabriaOffers(cantabriaParsed,now);
assert.equal(cantabriaJobs.length,2);
assert.deepEqual(cantabriaJobs[0].province_hits,['Cantabria']);
assert.equal(cantabriaJobs[0].city,'SANTILLANA DEL MAR');
assert.equal(cantabriaJobs[0].source,'Servicio Cántabro de Empleo — Emplea Cantabria');
assert.equal(cantabriaJobs[0].published,'2026-12-20T12:00:00.000Z');
assert.throws(()=>parseCantabriaOffersHtml({}),/HTML text/);
assert.throws(()=>mapCantabriaOffers({},now),/not an array/);
const lanbideRows=[
{codigo:'162026011236',desEmpleo:'TÉCNICO ADMINISTRATIVO - CALL CENTER',desPuesto:'Atención de llamadas y gestión de talleres',tipo:'Ordinaria',provincia:'GIPUZKOA',municipio:'BEASAIN',fecPub:'21/12/2026',fecMod:'24/12/2026',url:'http://apps.lanbide.euskadi.net/apps/OF_DETALLE?codigo=162026011236'},
{codigo:'162026011237',desEmpleo:'Operario de almacén',desPuesto:'Preparación de pedidos',provincia:'BIZKAIA',municipio:'BILBAO',fecPub:'2026-12-19',url:'https://lanbide.euskadi.eus/oferta/162026011237'},
{codigo:'162026011238',desEmpleo:'Old offer',provincia:'ÁLAVA',municipio:'VITORIA',fecPub:'01/11/2026',url:'https://lanbide.euskadi.eus/oferta/old'},
{codigo:'162026011239',desEmpleo:'Bad host',provincia:'BIZKAIA',municipio:'BILBAO',fecPub:'20/12/2026',url:'https://evil.example/oferta'}
];
const lanbideJobs=mapLanbideOffers(lanbideRows,now);
assert.equal(lanbideJobs.length,2);
assert.deepEqual(lanbideJobs[0].province_hits,['Gipuzkoa']);
assert.equal(lanbideJobs[0].city,'BEASAIN');
assert.equal(lanbideJobs[0].published,'2026-12-21T12:00:00.000Z');
assert.match(lanbideJobs[0].url,/^https:\/\//);
assert.equal(lanbideJobs[0].source,'Lanbide / Servicio Vasco de Empleo · CC BY 4.0');
assert.deepEqual(lanbideJobs[1].province_hits,['Bizkaia']);
assert.throws(()=>mapLanbideOffers({},now),/offer array/);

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
const mergedWithCantabria=mergePublicRegionalJobs(source,{cantabriaPayload:cantabriaParsed},now);
assert.equal(mergedWithCantabria.source_count,14);
assert.equal(mergedWithCantabria.successful_sources,9);
assert.equal(mergedWithCantabria.jobs.length,2);
const cantabriaSource=mergedWithCantabria.supplemental_sources.find(item=>item.name==='Emplea Cantabria — ofertas en difusión');
assert.equal(cantabriaSource.status,'success');
assert.equal(cantabriaSource.recent_records_accepted,2);
const mergedWithLanbide=mergePublicRegionalJobs(source,{publicPayload,murciaPayload:murciaRows,aragonPayload:aragonRows,galiciaPayload:galiciaParsed,lanbidePayload:lanbideRows},now);
assert.equal(mergedWithLanbide.source_count,15);
assert.equal(mergedWithLanbide.successful_sources,13);
assert.equal(mergedWithLanbide.jobs.length,7);
assert.equal(mergedWithLanbide.supplemental_sources.length,5);
assert.equal(mergedWithLanbide.supplemental_sources[4].recent_records_accepted,2);
const mergedWithGalicia=mergePublicRegionalJobs(source,{publicPayload,murciaPayload:murciaRows,aragonPayload:aragonRows,galiciaPayload:galiciaParsed},now);
assert.equal(mergedWithGalicia.source_count,14);
assert.equal(mergedWithGalicia.successful_sources,12);
assert.equal(mergedWithGalicia.jobs.length,5);
assert.equal(mergedWithGalicia.supplemental_sources.length,4);
assert.equal(mergedWithGalicia.supplemental_sources[3].recent_records_accepted,1);
const staleLanbide=mergePublicRegionalJobs(source,{lanbideError:'temporary timeout'},now,{jobs:[{t:'Old Lanbide offer',d:'Old detail',u:'https://lanbide.euskadi.eus/oferta/old',s:'Lanbide — País Vasco',p:['Bizkaia'],city:'Bilbao',municipality:'Bilbao',location:'Bilbao',date:'2026-12-19',src:'Lanbide / Servicio Vasco de Empleo · CC BY 4.0'}]});
const staleLanbideSource=staleLanbide.supplemental_sources.find(item=>item.name==='Lanbide — ofertas de empleo');
assert.equal(staleLanbideSource.status,'stale_fallback');
assert.equal(staleLanbideSource.stale_records_reused,1);
assert.equal(staleLanbide.jobs.length,1);
const staleGalicia=mergePublicRegionalJobs(source,{galiciaError:'temporary timeout'},now,{jobs:[{t:'Old Galicia offer',d:'Old detail',u:'https://emprego.xunta.gal/openampro/UI/Login?goto=old',s:'Emprego Galicia — ofertas privadas',p:['Lugo'],city:'LUGO',municipality:'LUGO',location:'LUGO',date:'2026-12-19',src:'Emprego Galicia / Xunta de Galicia'}]});
const staleGaliciaSource=staleGalicia.supplemental_sources.find(item=>item.name==='Emprego Galicia — ofertas privadas');
assert.equal(staleGaliciaSource.status,'stale_fallback');
assert.equal(staleGaliciaSource.stale_records_reused,1);
assert.equal(staleGaliciaSource.job_source_label,'Emprego Galicia / Xunta de Galicia');
assert.equal(staleGalicia.jobs.length,1);

const fallback=mergePublicRegionalJobs(source,{publicError:'timeout',murciaPayload:murciaRows,aragonError:'timeout'},now,{jobs:[{t:'Old public offer',d:'Old',u:'https://alertapublica.es/ofertas/sepi-old/',s:'Public',p:['Huelva'],city:'Lepe',municipality:'Lepe',location:'Lepe',date:'2026-12-19',end:'2026-12-30',src:'Empleo Público Abierto · CC BY 4.0'}]});
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').status,'stale_fallback');
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').stale_records_reused,1);
assert.equal(fallback.supplemental_sources.find(x=>x.name==='Empleo Público Abierto (España)').job_source_label,'Empleo Público Abierto · CC BY 4.0');
assert.equal(fallback.jobs[0].city,'Lepe');
assert.equal(fallback.jobs[0].municipality,'Lepe');
assert.equal(fallback.jobs.length,2);
assert.throws(()=>mapPublicEmploymentOffers({},now),/ofertas array/);
assert.throws(()=>mapMurciaSefOffers({},now),/not an array/);
console.log('Public employment, Murcia SEF, BOE, Galicia and Lanbide employment integration tests passed.');
