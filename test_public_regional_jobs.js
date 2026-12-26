import assert from 'node:assert/strict';
import {mapPublicEmploymentOffers,mapMurciaSefOffers,mapAragonBoeOffers,parseGaliciaAjaxCommands,mapGaliciaOffers,mapLanbideOffers,parseLanbidePayload,parseCantabriaOffersHtml,mapCantabriaOffers,parseSoibPrivateOffersHtml,mapSoibPrivateOffers,parseMadridOffersHtml,mapMadridOffers,mapClmOffers,mapSceOffers,parseSexpePaginationLinks,parseSexpeOffersHtml,mapSexpeOffers,mapSaeOffers,mergePublicRegionalJobs} from './scripts/merge-public-regional-jobs.mjs';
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
const soibHtml=`
<table><tbody id="ofertaTreballFormList:llistat_data">
<tr data-ri="0" data-rk="115606"><td><span title="042026003807">042026003807</span></td><td>20/12/2026</td><td>28/12/2026</td><td>Centre de jardineria / Centro de jardinería</td><td><span title="conductor_a de camió">conductor_a de camió</span></td><td><span title="Calvià">Calvià</span></td><td><span title="Mallorca">Mallorca</span></td></tr>
<tr data-ri="1" data-rk="115760"><td>042026003875</td><td>15/10/2026</td><td>27/12/2026</td><td>Empresa de ascensores</td><td>Técnico/a de ascensores</td><td>Maó</td><td>Menorca</td></tr>
<tr data-ri="2" data-rk="113275"><td>042026002793</td><td>15/12/2026</td><td>20/12/2026</td><td>Empresa construcción</td><td>Oficial de pintura</td><td>Calvià</td><td>Mallorca</td></tr>
<tr data-ri="3" data-rk="113276"><td>042026002794</td><td>22/12/2026</td><td>30/12/2026</td><td>Empresa construcción</td><td>Future offer</td><td>Palma</td><td>Mallorca</td></tr>
</tbody></table>`;
const soibParsed=parseSoibPrivateOffersHtml(soibHtml);
assert.equal(soibParsed.length,4);
assert.equal(soibParsed[0].id,'042026003807');
assert.equal(soibParsed[0].title,'conductor_a de camió');
assert.equal(soibParsed[0].city,'Calvià');
assert.equal(soibParsed[0].island,'Mallorca');
assert.equal(soibParsed[0].url,'https://intranet.caib.es/esoibfront/principal.xhtml?oferta=042026003807&seleccion=aplicacions06&tipOf=TPOFE-PRIVADA');
const soibJobs=mapSoibPrivateOffers(soibParsed,now);
assert.equal(soibJobs.length,2);
assert.deepEqual(soibJobs[0].province_hits,['Illes Balears']);
assert.equal(soibJobs[0].city,'Calvià');
assert.equal(soibJobs[0].deadline,'2026-12-28T23:59:00.000Z');
assert.equal(soibJobs[0].source,'SOIB / Servicio de Ocupación de las Illes Balears');
assert.throws(()=>parseSoibPrivateOffersHtml({}),/HTML text/);
assert.throws(()=>mapSoibPrivateOffers({},now),/not an array/);
const madridHtml=`
<table id="tablaTodasOfertas"><tbody>
<tr><td>132026010156</td><td></td><td>EMPLEADOS ADMINISTRATIVOS CON TAREAS DE ATENCIÓN AL PÚBLICO</td><td><span class="fechaFormato">21/12/2026</span></td><td>ESTUDIOS PRIMARIOS COMPLETOS</td><td>TRES CANTOS</td><td>MADRID-BARRIO DE LA CONCEPCION</td><td></td><td><a href="/AreaPublica/Ofertas/DetalleOferta/?id=c7592484-53f0-4c24-929e-369046a6aef0&amp;uag=134cc861-64ef-e811-a2cc-005056b54806">Detalle</a></td></tr>
<tr><td>132026010162</td><td></td><td>AGENTES DE SEGUROS</td><td>20/12/2026</td><td></td><td>GETAFE</td><td>GETAFE-CEGAT</td><td></td><td><a href="/AreaPublica/Ofertas/DetalleOferta/?id=7f2e5ad1-bd40-4f00-a77d-7fbe1edc3c0e&amp;uag=134cc861-64ef-e811-a2cc-005056b54806">Detalle</a></td></tr>
<tr><td>132026009999</td><td></td><td>Old listing</td><td>01/10/2026</td><td></td><td>MADRID</td><td>OFICINA REGIONAL</td><td></td><td><a href="/AreaPublica/Ofertas/DetalleOferta/?id=6d4bb9b1-bd40-4f00-a77d-7fbe1edc3c0e&amp;uag=134cc861-64ef-e811-a2cc-005056b54806">Detalle</a></td></tr>
<tr><td>132026010163</td><td></td><td>Future listing</td><td>22/12/2026</td><td></td><td>MADRID</td><td>OFICINA REGIONAL</td><td></td><td><a href="/AreaPublica/Ofertas/DetalleOferta/?id=8e4bb9b1-bd40-4f00-a77d-7fbe1edc3c0e&amp;uag=134cc861-64ef-e811-a2cc-005056b54806">Detalle</a></td></tr>
<tr><td>132026010164</td><td></td><td>Bad host</td><td>21/12/2026</td><td></td><td>MADRID</td><td>OFICINA REGIONAL</td><td></td><td><a href="https://evil.example/AreaPublica/Ofertas/DetalleOferta/?id=9e4bb9b1-bd40-4f00-a77d-7fbe1edc3c0e&amp;uag=134cc861-64ef-e811-a2cc-005056b54806">Detalle</a></td></tr>
</tbody></table>`;
const madridParsed=parseMadridOffersHtml(madridHtml);
assert.equal(madridParsed.length,4);
assert.equal(madridParsed[0].id,'132026010156');
assert.equal(madridParsed[0].title,'EMPLEADOS ADMINISTRATIVOS CON TAREAS DE ATENCIÓN AL PÚBLICO');
assert.equal(madridParsed[0].city,'TRES CANTOS');
assert.equal(madridParsed[0].url,'https://oficinavirtualempleo.comunidad.madrid/AreaPublica/Ofertas/DetalleOferta/?id=c7592484-53f0-4c24-929e-369046a6aef0&uag=134cc861-64ef-e811-a2cc-005056b54806');
const madridJobs=mapMadridOffers(madridParsed,now);
assert.equal(madridJobs.length,2);
assert.deepEqual(madridJobs[0].province_hits,['Madrid']);
assert.equal(madridJobs[0].city,'TRES CANTOS');
assert.equal(madridJobs[0].source,'Oficina Virtual de Empleo / Comunidad de Madrid');
assert.throws(()=>parseMadridOffersHtml({}),/HTML text/);
assert.throws(()=>mapMadridOffers({},now),/not an array/);
const clmRows=[
 {idOferta:17982,oferta:'ESTETICISTA',empresa:'CENTRO DE ESTETICA VICTORIA',ubicacion:'Quintanar de la Orden (Toledo)',jornada:'PARCIAL',salario:'1.150 € / Mensual prorrata pagas extra Bruto',fechaPostulacionHasta:null,tipoContrato:'TEMPORAL',itPublica:false,itInscripcionOfertaPublica:true},
 {idOferta:18664,oferta:'auxiliar de jardineria',empresa:'AYUNTAMIENTO DE ALBARREAL DE TAJO',ubicacion:'Albarreal de Tajo (Toledo)',jornada:'COMPLETA',salario:'1.424,5 € / Mensual prorrata pagas extra Bruto',fechaPostulacionHasta:'2026-12-27',tipoContrato:'OTRO',itPublica:true,itInscripcionOfertaPublica:false},
 {idOferta:18572,oferta:'Old expired',empresa:'Example',ubicacion:'Ciudad Real (Ciudad Real)',fechaPostulacionHasta:'2026-12-20',itPublica:false},
 {idOferta:18601,oferta:'Técnico/a de Prevención de Riesgos Laborales',empresa:'JUNTA DE COMUNIDADES DE CASTILLA LA MANCHA',ubicacion:'Toledo (Toledo)',jornada:'COMPLETA',salario:'3.109,24 € / Mensual sin prorrata Bruto',fechaPostulacionHasta:null,tipoContrato:'OTRO',itPublica:true}
];
const clmJobs=mapClmOffers(clmRows,now);
assert.equal(clmJobs.length,3);
assert.equal(clmJobs[0].title,'ESTETICISTA');
assert.equal(clmJobs[0].city,'Quintanar de la Orden');
assert.deepEqual(clmJobs[0].province_hits,['Toledo']);
assert.equal(clmJobs[0].sector,'Empleo privado — Castilla-La Mancha');
assert.equal(clmJobs[0].url,'https://empleo.castillalamancha.es/public/oferta-publica/detalle;id=17982');
assert.ok(clmJobs[1].description.includes('Salario: 1.424,5 €'));
assert.equal(clmJobs[1].sector,'Empleo público — Castilla-La Mancha');
assert.equal(clmJobs[1].deadline,'2026-12-27T23:59:00.000Z');
const clmWithPublishedDate=mapClmOffers([
 {idOferta:19001,oferta:'Oferta con fecha ISO',empresa:'Empresa de prueba',ubicacion:'Toledo (Toledo)',fechaPublicacion:'2026-12-23',fechaPostulacionHasta:'2026-12-31'},
 {idOferta:19002,oferta:'Oferta con fecha española',empresa:'Empresa de prueba',ubicacion:'Cuenca (Cuenca)',fechaPublicacion:'22/12/2026 09:30'},
 {idOferta:19003,oferta:'Oferta con fecha y hora',empresa:'Empresa de prueba',ubicacion:'Albacete (Albacete)',fechaPublicacion:'2026-12-21T10:00:00Z'},
 {idOferta:19004,oferta:'Sin fecha de publicación',empresa:'Empresa de prueba',ubicacion:'Ciudad Real (Ciudad Real)',fechaAlta:'2026-12-20',fechaCreacion:'2026-12-19'}
],now);
const clmIsoPublished=clmWithPublishedDate.find(job=>job.title==='Oferta con fecha ISO');
const clmSpanishPublished=clmWithPublishedDate.find(job=>job.title==='Oferta con fecha española');
const clmTimestampPublished=clmWithPublishedDate.find(job=>job.title==='Oferta con fecha y hora');
const clmUndated=clmWithPublishedDate.find(job=>job.title==='Sin fecha de publicación');
assert.equal(clmIsoPublished.published,'2026-12-23T12:00:00.000Z');
assert.equal(clmSpanishPublished.published,'2026-12-22T12:00:00.000Z');
assert.equal(clmTimestampPublished.published,'2026-12-21T12:00:00.000Z');
assert.equal(clmUndated.published,undefined,'do not mislabel creation or registration dates as publication dates');
assert.ok(clmIsoPublished.description.includes('Publicada: 2026-12-23'));
assert.throws(()=>mapClmOffers({},now),/not an array/);
const sceRows=[
 {codigoCAOferta:'05',codigoAnioOferta:'2026',codigoSecuenciaOferta:'008296',ocupacionSolicitadaDefinicion:'DEPENDIENTES DE CARNICERÍA Y/O CHARCUTERÍA',municipioUbicacionPuesto:'TEGUISE',islaUbicacionPuesto:'LANZAROTE',salarioMinimo:'1424',salarioMaximo:'1424',tipoRelacionContractual:'LABORAL INDEFINIDO',horarioTrabajo:'De L a D turnos rotativos',fechaPublicacion:'15-12-2026 08:49',razonSocialEmpresario:'SUPERMERCADOS MARCIAL SL',numeroPuestosOfrecidos:1,experienciaMinimaSolicitada:'6',nivelAcademicoSolicitado:'ESO'},
 {codigoCAOferta:'05',codigoAnioOferta:'2026',codigoSecuenciaOferta:'008375',ocupacionSolicitadaDefinicion:'COCINEROS, EN GENERAL',municipioUbicacionPuesto:'FUENCALIENTE DE LA PALMA',islaUbicacionPuesto:'LA PALMA',salarioMinimo:'-',salarioMaximo:'-',tipoRelacionContractual:'LABORAL INDEFINIDO',horarioTrabajo:'FLEXIBLE',fechaPublicacion:'15-12-2026 08:51',razonSocialEmpresario:'PEREZ LORENZO ANTONIO MANUEL',numeroPuestosOfrecidos:1},
 {codigoCAOferta:'05',codigoAnioOferta:'2026',codigoSecuenciaOferta:'000001',ocupacionSolicitadaDefinicion:'Oferta antigua',municipioUbicacionPuesto:'ARRECIFE',islaUbicacionPuesto:'LANZAROTE',fechaPublicacion:'01-11-2026 08:00'}
];
const sceJobs=mapSceOffers(sceRows,now);
assert.equal(sceJobs.length,2);
assert.equal(sceJobs[0].title,'DEPENDIENTES DE CARNICERÍA Y/O CHARCUTERÍA');
assert.equal(sceJobs[0].published,'2026-12-15');
assert.deepEqual(sceJobs[0].province_hits,['Las Palmas']);
assert.deepEqual(sceJobs[1].province_hits,['Santa Cruz de Tenerife']);
assert.equal(sceJobs[0].url,'https://www.gobiernodecanarias.org/empleo/sce/principal/areas_tematicas/empleo/demanda_y_ofertas_de_empleo/buscador_ofertas_empleo.html?cod_buscar=008296&is_open=true');
assert.ok(sceJobs[0].description.includes('Salario indicado: 1424 €'));
assert.ok(!sceJobs.some(job=>job.description.includes('[object Object]')));
assert.throws(()=>mapSceOffers({},now),/not an array/);
const lanbideRows=[
{codigo:'162026011236',desEmpleo:'TÉCNICO ADMINISTRATIVO - CALL CENTER',desPuesto:'Atención de llamadas y gestión de talleres',tipo:'Ordinaria',provincia:'GIPUZKOA',municipio:'BEASAIN',fecPub:'21/12/2026',fecMod:'24/12/2026',url:'http://apps.lanbide.euskadi.net/apps/OF_DETALLE?codigo=162026011236'},
{codigo:'162026011237',desEmpleo:'Operario de almacén',desPuesto:'Preparación de pedidos',provincia:'BIZKAIA',municipio:'BILBAO',fecPub:'2026-12-19',url:'https://lanbide.euskadi.eus/oferta/162026011237'},
{codigo:'162026011238',desEmpleo:'Old offer',provincia:'ÁLAVA',municipio:'VITORIA',fecPub:'01/11/2026',url:'https://lanbide.euskadi.eus/oferta/old'},
{codigo:'162026011239',desEmpleo:'Bad host',provincia:'BIZKAIA',municipio:'BILBAO',fecPub:'20/12/2026',url:'https://evil.example/oferta'}
];
const lanbideJson=parseLanbidePayload(JSON.stringify(lanbideRows));
const lanbideJsonp=parseLanbidePayload('ofertasLanbide('+JSON.stringify(lanbideRows)+');');
assert.deepEqual(lanbideJson,lanbideRows);
assert.deepEqual(lanbideJsonp,lanbideRows);
assert.throws(()=>parseLanbidePayload('not JSON'),/neither JSON nor valid JSONP/);
const lanbideJobs=mapLanbideOffers(lanbideRows,now);
assert.equal(lanbideJobs.length,2);
assert.deepEqual(lanbideJobs[0].province_hits,['Gipuzkoa']);
assert.equal(lanbideJobs[0].city,'BEASAIN');
assert.equal(lanbideJobs[0].published,'2026-12-21T12:00:00.000Z');
assert.match(lanbideJobs[0].url,/^https:\/\//);
assert.equal(lanbideJobs[0].source,'Lanbide / Servicio Vasco de Empleo · CC BY 4.0');
assert.deepEqual(lanbideJobs[1].province_hits,['Bizkaia']);

const lanbidePublicApiPayload={numOfertasLanbide:4,lstOfertasEmpleo:[
 {codigo:162026014147,descEmpleo:'TÉCNICO EN SEGURIDAD Y SALUD',descPuesto:'Coordinación de prevención en obra',descProvincia:'Gipuzkoa',descMunicipio:'Pasaia',fechaPublicacion:'21/12/2026',fechaPublicacion_ISO:'2026-12-21T00:00:00',fechaModificacion_ISO:'2026-12-24T00:00:00',urlAmigable:'/weblan01-empleo/es/empleo/oferta/162026014147',tipoOferta:'Ordinaria'},
 {codigo:162026014146,descEmpleo:'AUXILIAR ADMINISTRATIVO',descPuesto:'Apoyo de oficina',descProvincia:'Bizkaia',descMunicipio:'Bilbao',fechaPublicacion_ISO:'2026-12-20T00:00:00+01:00',urlAmigable:'https://www.lanbide.euskadi.eus/weblan01-empleo/es/empleo/oferta/162026014146',tipoOferta:'Ordinaria'}
, {codigo:162026014145,descEmpleo:'OPERARIO',descPuesto:'Trabajo industrial',descProvincia:'Araba/Álava',descMunicipio:'Vitoria-Gasteiz',fechaPublicacion_ISO:'2026-12-19T00:00:00',urlAmigable:'/weblan01-empleo/es/empleo/oferta/162026014145'}
, {codigo:162026014144,descEmpleo:'LIMPIADOR/A',descPuesto:'Limpieza de instalaciones',descProvincia:'Araba/Álava',descMunicipio:'Vitoria-Gasteiz',fechaPublicacion_ISO:'2026-12-18T00:00:00',urlAmigable:null}
]};
const lanbideApiJobs=mapLanbideOffers(lanbidePublicApiPayload,now);
assert.equal(lanbideApiJobs.length,4,'accept the current Lanbide public API response envelope');
assert.equal(lanbideApiJobs[0].title,'TÉCNICO EN SEGURIDAD Y SALUD');
assert.equal(lanbideApiJobs[0].description.includes('Coordinación de prevención en obra'),true);
assert.deepEqual(lanbideApiJobs[0].province_hits,['Gipuzkoa']);
assert.equal(lanbideApiJobs[0].city,'Pasaia');
assert.equal(lanbideApiJobs[0].published,'2026-12-21T12:00:00.000Z');
assert.equal(lanbideApiJobs[0].url,'https://www.lanbide.euskadi.eus/weblan01-empleo/es/empleo/oferta/162026014147');
assert.equal(lanbideApiJobs[1].province_hits[0],'Bizkaia');
assert.equal(lanbideApiJobs[1].published,'2026-12-20T12:00:00.000Z','preserve the publication calendar date despite an ISO timezone offset');
assert.equal(lanbideApiJobs[1].url.startsWith('https://www.lanbide.euskadi.eus/'),true);
assert.equal(lanbideApiJobs[2].province_hits[0],'Álava','accept Araba/Álava province labels');
assert.equal(lanbideApiJobs[3].url,'https://web.lanbide.eus/apps/OF_DETALLE_OFERTA_TRABAJO?LG=C&ML=OFEMEN1&CTRG=1&IDRG=162026014144','construct the official detail URL when urlAmigable is absent');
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
const mergedWithSce=mergePublicRegionalJobs(source,{scePayload:sceRows},now);
assert.equal(mergedWithSce.source_count,14);
assert.equal(mergedWithSce.successful_sources,9);
assert.equal(mergedWithSce.jobs.length,2);
const sceSource=mergedWithSce.supplemental_sources.find(item=>item.name==='SCE Canarias — ofertas de empleo');
assert.equal(sceSource.status,'success');
assert.equal(sceSource.recent_records_accepted,2);
const mergedWithClm=mergePublicRegionalJobs(source,{clmPayload:clmRows},now);
assert.equal(mergedWithClm.source_count,14);
assert.equal(mergedWithClm.successful_sources,9);
assert.equal(mergedWithClm.jobs.length,3);
const clmSource=mergedWithClm.supplemental_sources.find(item=>item.name==='Empleo CLM — ofertas de empleo');
assert.equal(clmSource.status,'success');
assert.equal(clmSource.recent_records_accepted,3);
assert.equal(clmSource.published_date_records,0,'report how many active CLM listings carry a source publication date');
assert.equal(clmSource.undated_active_records,3,'do not invent publication dates for active CLM listings without source dates');
const mergedWithMadrid=mergePublicRegionalJobs(source,{madridPayload:madridParsed},now);
assert.equal(mergedWithMadrid.source_count,14);
assert.equal(mergedWithMadrid.successful_sources,9);
assert.equal(mergedWithMadrid.jobs.length,2);
const madridSource=mergedWithMadrid.supplemental_sources.find(item=>item.name==='Ofertas de empleo — Comunidad de Madrid');
assert.equal(madridSource.status,'success');
assert.equal(madridSource.recent_records_accepted,2);
const mergedWithSoib=mergePublicRegionalJobs(source,{soibPayload:soibParsed},now);
assert.equal(mergedWithSoib.source_count,14);
assert.equal(mergedWithSoib.successful_sources,9);
assert.equal(mergedWithSoib.jobs.length,2);
const soibSource=mergedWithSoib.supplemental_sources.find(item=>item.name==='SOIB — ofertas privadas (Illes Balears)');
assert.equal(soibSource.status,'success');
assert.equal(soibSource.recent_records_accepted,2);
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


const sexpePages=parseSexpePaginationLinks(`<a href="/empleo_ofertas_empleo/ABC123/pag/2">2</a><a href="/empleo_ofertas_empleo/ABC123/pag/7">Último</a><a href="https://evil.example/empleo_ofertas_empleo/ABC123/pag/8">8</a>`);
assert.deepEqual(sexpePages,[{page:2,url:'https://sexpeemplea.juntaex.es/empleo_ofertas_empleo/ABC123/pag/2'},{page:7,url:'https://sexpeemplea.juntaex.es/empleo_ofertas_empleo/ABC123/pag/7'}]);

const sexpeHtml=`
<div class="offer-card"><h4>CONDUCTOR/A DE CAMIÓN</h4><p>Fecha Publicación: 20/12/2026</p><p>Localidad: ALBUERA, LA</p><p>Requisito: TÉCNICOS Y SIN CATEGORÍA LABORAL DETERMINADA</p><a href="/index.php?accion_buscar=1&codigo_oferta=112026025267&limite=&modulo=ofertas&pagina=datos.php">Acceder</a></div>
<div class="offer-card"><h4>Oferta antigua</h4><p>Fecha Publicación: 01/10/2026</p><p>Localidad: BADAJOZ</p><a href="/index.php?accion_buscar=1&codigo_oferta=112026020000">Acceder</a></div>
<div class="offer-card"><h4>Bad host</h4><p>Fecha Publicación: 23/12/2026</p><p>Localidad: CÁCERES</p><a href="https://evil.example/index.php?codigo_oferta=112026025268">Acceder</a></div>`;
const sexpeParsed=parseSexpeOffersHtml(sexpeHtml);
assert.equal(sexpeParsed.length,2);
assert.equal(sexpeParsed[0].id,'112026025267');
assert.equal(sexpeParsed[0].title,'CONDUCTOR/A DE CAMIÓN');
assert.equal(sexpeParsed[0].city,'ALBUERA, LA');
assert.equal(sexpeParsed[0].requirement,'TÉCNICOS Y SIN CATEGORÍA LABORAL DETERMINADA');
assert.ok(sexpeParsed[0].url.includes('sexpeemplea.juntaex.es/index.php'));
const sexpeJobs=mapSexpeOffers(sexpeParsed,now);
assert.equal(sexpeJobs.length,1);
assert.equal(sexpeJobs[0].city,'ALBUERA, LA');
assert.equal(sexpeJobs[0].province_hits,undefined);
assert.equal(sexpeJobs[0].source,'SEXPE — Servicio Extremeño Público de Empleo');
assert.match(sexpeJobs[0].description,/Código de oferta: 112026025267/);
assert.throws(()=>parseSexpeOffersHtml({}),/HTML text/);
assert.throws(()=>mapSexpeOffers({},now),/not an array/);
const mergedWithSexpe=mergePublicRegionalJobs(source,{sexpePayload:sexpeParsed},now);
assert.equal(mergedWithSexpe.source_count,14);
assert.equal(mergedWithSexpe.successful_sources,9);
assert.equal(mergedWithSexpe.jobs.length,1);
const sexpeSource=mergedWithSexpe.supplemental_sources.find(item=>item.name==='SEXPE — ofertas de empleo en Extremadura');
assert.equal(sexpeSource.status,'success');
assert.equal(sexpeSource.recent_records_accepted,1);



const saeRows=[
 {idOferta:'01-2026-55782',fechaInicio:'15-12-2026 13:17',fechaFin:'25-12-2026 23:59',denominacionPuesto:'RESPONSABLE DE ADMINISTRACION',pais:{id:'724',nombre:'ESPAÑA'},comunidadAutonoma:{id:'01',nombre:'ANDALUCÍA'},provincia:{id:'41',nombre:'SEVILLA'},municipio:{id:'41021',nombre:'CAMAS'},ofertaPublica:'N',textoLibreDifusion:'Se oferta puesto de trabajo para Responsable de administración. Contrato indefinido, jornada parcial y salario de 1718 euros/mes.',categoria:{id:'1',nombre:'ADMINISTRACIÓN'},tipoContrato:{id:'1',nombre:'LABORAL INDEFINIDO'},puestosOfertados:1,salarioMensualBrutoMinimo:1718,jornadaLaboral:{id:'2',nombre:'PARCIAL'}},
 {idOferta:'01-2026-00002',fechaInicio:'15-12-2026 13:17',fechaFin:'20-12-2026 23:59',denominacionPuesto:'Oferta caducada',pais:{id:'724',nombre:'ESPAÑA'},provincia:{id:'41',nombre:'SEVILLA'},municipio:{nombre:'SEVILLA'}},
 {idOferta:'01-2026-00003',fechaInicio:'15-12-2026 13:17',fechaFin:'25-12-2026 23:59',denominacionPuesto:'Oferta extranjera',pais:{id:'250',nombre:'FRANCIA'},provincia:{id:'41',nombre:'SEVILLA'},municipio:{nombre:'SEVILLA'}},
 {idOferta:'bad-id',fechaInicio:'15-12-2026 13:17',fechaFin:'25-12-2026 23:59',denominacionPuesto:'Código incorrecto',pais:{id:'724',nombre:'ESPAÑA'},provincia:{id:'41',nombre:'SEVILLA'},municipio:{nombre:'SEVILLA'}},
 {idOferta:'01-2026-00004',fechaInicio:'01-10-2026 09:00',fechaFin:'25-12-2026 23:59',denominacionPuesto:'Oferta antigua',pais:{id:'724',nombre:'ESPAÑA'},provincia:{id:'41',nombre:'SEVILLA'},municipio:{nombre:'SEVILLA'}}
];
const saeJobs=mapSaeOffers(saeRows,now);
assert.equal(saeJobs.length,1);
assert.equal(saeJobs[0].title,'RESPONSABLE DE ADMINISTRACION');
assert.equal(saeJobs[0].city,'CAMAS');
assert.deepEqual(saeJobs[0].province_hits,['Sevilla']);
assert.equal(saeJobs[0].published,'2026-12-15T12:17:00.000Z');
assert.equal(saeJobs[0].deadline,'2026-12-25T22:59:00.000Z');
assert.equal(saeJobs[0].source,'Servicio Andaluz de Empleo — SAE');
assert.match(saeJobs[0].description,/Salario bruto mensual mínimo: 1718 €/);
assert.match(saeJobs[0].url,/saempleo\.es\/ags\/candidaturas\/lista-ofertas-publicas\/detalle-oferta\?ofertaId=01-2026-55782/);
const mergedWithSae=mergePublicRegionalJobs(source,{saePayload:saeRows},now);
const saeSource=mergedWithSae.supplemental_sources.find(item=>item.name==='SAE — ofertas publicadas');
assert.equal(saeSource.status,'success');
assert.equal(saeSource.recent_records_accepted,1);
assert.equal(saeSource.job_source_label,'Servicio Andaluz de Empleo — SAE');
assert.throws(()=>mapSaeOffers({},now),/not an array/);

console.log('Public employment, Murcia SEF, BOE, Galicia, Cantabria, SOIB, Madrid, Empleo CLM SEXPE Lanbide and SAE employment integration tests passed.');
