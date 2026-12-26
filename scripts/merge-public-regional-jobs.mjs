import fs from 'node:fs';
const PUBLIC_NAME='Empleo Público Abierto (España)',PUBLIC_LABEL='Empleo Público Abierto · CC BY 4.0';
const MURCIA_NAME='SEF Región de Murcia',MURCIA_LABEL='SEF / Servicio Regional de Empleo y Formación de Murcia';
const ARAGON_NAME='Aragón Open Data — BOE ofertas abiertas',ARAGON_LABEL='Aragón Open Data / BOE · CC BY 4.0';
const GALICIA_NAME='Emprego Galicia — ofertas privadas',GALICIA_LABEL='Emprego Galicia / Xunta de Galicia',GALICIA_SEARCH_URL='https://emprego.xunta.gal/es/demandantes/busca-empleo/busca-trabajo-en-galicia';
const GALICIA_PROVINCES=[['CORU','A Coruña'],['LUGO','Lugo'],['OURENSE','Ourense'],['PONTEVEDRA','Pontevedra']];
const CANTABRIA_NAME='Emplea Cantabria — ofertas en difusión',CANTABRIA_LABEL='Servicio Cántabro de Empleo — Emplea Cantabria';
const CANTABRIA_SEARCH_URL='https://empleacantabria.es/ofertas-cantabria';
const CANTABRIA_PORTLET='es_gobcantabria_liferay_empleacan_buscador_ofertas_EmpleacanBuscadorOfertasPortlet';
const SOIB_NAME='SOIB — ofertas privadas (Illes Balears)',SOIB_LABEL='SOIB / Servicio de Ocupación de las Illes Balears';
const SOIB_SEARCH_URL='https://intranet.caib.es/esoibfront/principal.xhtml?seleccion=aplicacions06&tipOf=TPOFE-PRIVADA';
const SOIB_DETAIL_URL='https://intranet.caib.es/esoibfront/principal.xhtml';
const MADRID_NAME='Ofertas de empleo — Comunidad de Madrid',MADRID_LABEL='Oficina Virtual de Empleo / Comunidad de Madrid';
const MADRID_SEARCH_URL='https://oficinavirtualempleo.comunidad.madrid/AreaPublica/Ofertas/';
const CLM_NAME='Empleo CLM — ofertas de empleo',CLM_LABEL='Empleo CLM / Junta de Comunidades de Castilla-La Mancha';
const CLM_API_URL='https://empleabilidad-public.jccm.es/api/mostrar-ofertas-publicas';
const CLM_DETAIL_URL='https://empleo.castillalamancha.es/public/oferta-publica/detalle;id=';
const SAE_NAME='SAE — ofertas publicadas',SAE_LABEL='Servicio Andaluz de Empleo — SAE',SAE_API_URL='https://saempleo.es/ags/api/MS-HERMES/hermes/ofertas/ofertaspublicadas',SAE_DETAIL_URL='https://saempleo.es/ags/candidaturas/lista-ofertas-publicas/detalle-oferta';
const SEXPE_NAME='SEXPE — ofertas de empleo en Extremadura',SEXPE_LABEL='SEXPE — Servicio Extremeño Público de Empleo',SEXPE_SEARCH_URL='https://sexpeemplea.juntaex.es/empleo_ofertas_empleo/CF1353IWYU/pag/1';
const SCE_NAME='SCE Canarias — ofertas de empleo',SCE_LABEL='Servicio Canario de Empleo — SCE';
const SCE_PAGE_URL='https://www.gobiernodecanarias.org/empleo/sce/principal/componentes/buscadores_angular/index_ofertas_empleo.jsp';
const SCE_API_URL='https://www3.gobiernodecanarias.org/empleo/SERELE-Inter/api/v2.0/ofertas/difusion?plataformaCliente=LGOPTIMUSL5::APPMOVIL::ANDROID-2.1::V2.0';
const SCE_DETAIL_URL='https://www.gobiernodecanarias.org/empleo/sce/principal/areas_tematicas/empleo/demanda_y_ofertas_de_empleo/buscador_ofertas_empleo.html';
const LANBIDE_NAME='Lanbide — ofertas de empleo';
const LANBIDE_LABEL='Lanbide / Servicio Vasco de Empleo · CC BY 4.0';
const LANBIDE_PROVINCES=new Map([['alava','Álava'],['araba','Álava'],['alava/araba','Álava'],['araba/alava','Álava'],['bizkaia','Bizkaia'],['vizcaya','Bizkaia'],['gipuzkoa','Gipuzkoa'],['guipuzcoa','Gipuzkoa']]);
const PROVINCE_BY_INE=new Map([['01','Álava'],['02','Albacete'],['03','Alicante'],['04','Almería'],['05','Ávila'],['06','Badajoz'],['07','Illes Balears'],['08','Barcelona'],['09','Burgos'],['10','Cáceres'],['11','Cádiz'],['12','Castellón'],['13','Ciudad Real'],['14','Córdoba'],['15','A Coruña'],['16','Cuenca'],['17','Girona'],['18','Granada'],['19','Guadalajara'],['20','Gipuzkoa'],['21','Huelva'],['22','Huesca'],['23','Jaén'],['24','León'],['25','Lleida'],['26','La Rioja'],['27','Lugo'],['28','Madrid'],['29','Málaga'],['30','Murcia'],['31','Navarra'],['32','Ourense'],['33','Asturias'],['34','Palencia'],['35','Las Palmas'],['36','Pontevedra'],['37','Salamanca'],['38','Santa Cruz de Tenerife'],['39','Cantabria'],['40','Segovia'],['41','Sevilla'],['42','Soria'],['43','Tarragona'],['44','Teruel'],['45','Toledo'],['46','Valencia'],['47','Valladolid'],['48','Bizkaia'],['49','Zamora'],['50','Zaragoza'],['51','Ceuta'],['52','Melilla']]);
function normalizeProvince(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');}
const BROAD_PUBLIC_LOCATIONS=new Set(['andalucia','aragon','asturias','canarias','castilla y leon','castilla-la mancha','comunitat valenciana','comunidad valenciana','comunidad de murcia','region de murcia','comunidad de navarra','comunidad foral de navarra','comunidad de madrid','galicia','illes balears','islas baleares','la rioja','pais vasco','principado de asturias','extremadura','nacional','espana','sierra nevada','varios municipios','varias localidades','varias provincias']);
function isBroadPublicLocation(value,province){
 const normalized=normalizeProvince(value);
 return !normalized||normalized===normalizeProvince(province)||BROAD_PUBLIC_LOCATIONS.has(normalized)||/^(comunidad|comunitat|region|principado|ciudad autonoma) de /.test(normalized)||/\b(nacional|varios municipios|varias localidades|varias provincias|todo el territorio|toda espana)\b/.test(normalized);
}
function resolvePublicLocality(row,province){
 const municipalityCode=String(row.municipio??'').trim();
 const explicit=String(row.localidad||(!/^\d{5}$/.test(municipalityCode)?municipalityCode:'')||'').trim();
 let location=String(row.ubicacion||explicit||'').trim().replace(/^[A-Z]{1,3}\s*[-–]\s*/i,'').trim();
 const suffix=location.match(/\s*\(([^()]*)\)\s*$/);
 if(suffix&&normalizeProvince(suffix[1])===normalizeProvince(province))location=location.slice(0,suffix.index).trim();
 const city=explicit||(!isBroadPublicLocation(location,province)?location:'');
 return{city,location:location||explicit};
}
const PROVINCE_ALIASES=new Map([...PROVINCE_BY_INE.values()].map(name=>[normalizeProvince(name),name]));
for(const [alias,name] of [['alicante/alacant','Alicante'],['alacant','Alicante'],['a coruna','A Coruña'],['la coruna','A Coruña'],['araba/alava','Álava'],['alava/araba','Álava'],['bizkaia/vizcaya','Bizkaia'],['gipuzkoa/guipuzcoa','Gipuzkoa'],['castellon/castello','Castellón'],['illes balears/islas baleares','Illes Balears'],['islas baleares','Illes Balears'],['valencia/valencia','Valencia']])PROVINCE_ALIASES.set(normalizeProvince(alias),name);
function provinceFromBoeTitle(title){for(const match of String(title??'').matchAll(/\(([^()]*)\)/g)){const province=PROVINCE_ALIASES.get(normalizeProvince(match[1]));if(province)return province;}return '';}
function parseIsoDate(value){const raw=String(value??'').trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return '';const d=new Date(raw+'T12:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===raw?raw:'';}
function parseDmy(value){const m=String(value??'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?parseIsoDate(m[3]+'-'+m[2]+'-'+m[1]):'';}
function parseSaeDateTime(value){
 const raw=String(value??'').trim(),match=raw.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
 if(!match)return '';
 const day=Number(match[1]),month=Number(match[2]),year=Number(match[3]),hour=match[4]===undefined?12:Number(match[4]),minute=match[5]===undefined?0:Number(match[5]);
 const date=parseIsoDate(year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'));
 if(!date||hour>23||minute>59)return '';
 if(match[4]===undefined)return date+'T12:00:00.000Z';
 const naive=Date.UTC(year,month-1,day,hour,minute);
 const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const parts=Object.fromEntries(format.formatToParts(new Date(naive)).map(part=>[part.type,part.value]));
 const represented=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute));
 const result=new Date(naive-(represented-naive));
 const check=Object.fromEntries(format.formatToParts(result).map(part=>[part.type,part.value]));
 if(Number(check.year)!==year||Number(check.month)!==month||Number(check.day)!==day||Number(check.hour)!==hour||Number(check.minute)!==minute)return '';
 return result.toISOString();
}
function cleanText(value){return String(value??'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<br\s*\/?>/gi,' ').replace(/<\/(p|div|li|h\d)>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)||32)).replace(/\s+/g,' ').trim();}
function safeHttps(raw,hostname,pathPattern){try{const u=new URL(String(raw??''));return u.protocol==='https:'&&u.hostname===hostname&&pathPattern.test(u.pathname)?u.href:'';}catch{return '';}}
export function mapPublicEmploymentOffers(payload,now=new Date(),maxAgeDays=30){
 if(!payload||!Array.isArray(payload.ofertas))throw new TypeError('Public employment feed has no ofertas array');
 const today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of payload.ofertas){
  if(!row||row.estado!=='abierta'||row.extranjero===true)continue;
  if(row.pais&&row.pais!=='ES')continue;
  if(!row.pais&&!row.ccaa)continue;
  const title=String(row.titulo_original||row.titulo||'').trim(),deadline=parseIsoDate(row.plazo_fin),published=row.publicada?parseIsoDate(row.publicada):'';
  const portalUrl=safeHttps(row.url_portal,'alertapublica.es',/^\/ofertas\/[^/]+\/?$/);
  if(!title||!deadline||deadline<today||!portalUrl)continue;
  if(row.publicada&&!published)continue;
  if(published&&published<cutoff)continue;
  let official='',apply='';
  try{const u=new URL(String(row.url||''));if(u.protocol==='https:')official=u.href;}catch{}
  try{const u=new URL(String(row.url_inscripcion||''));if(u.protocol==='https:')apply=u.href;}catch{}
  let code=String(row.provincia??'').trim();if(!/^\d{2}$/.test(code))code='';
  if(!code&&/^\d{5}$/.test(String(row.municipio??'')))code=String(row.municipio).slice(0,2);
  const province=PROVINCE_BY_INE.get(code),resolvedLocation=resolvePublicLocality(row,province),locality=resolvedLocation.city,location=resolvedLocation.location,company=String(row.empresa||'').trim(),plazas=row.plazas!=null?String(row.plazas):'',contract=String(row.contrato||row.tipo_contrato||'').trim();
  const description=[company?'Entidad: '+company:'',location?'Ubicación: '+location:'',plazas?'Plazas: '+plazas:'',contract?'Contrato: '+contract:'','Plazo de inscripción: '+deadline,official?'Fuente original: '+official:'',apply?'Inscripción oficial: '+apply:''].filter(Boolean).join(' · ').slice(0,1200);
  const key=String(row.id||portalUrl);if(seen.has(key))continue;seen.add(key);
  jobs.push({title:title.slice(0,240),description,city:locality,municipality:locality,location,url:portalUrl,sector:'Empleo público — fuentes oficiales agregadas',published:published?published+'T12:00:00.000Z':'',deadline:deadline+'T23:59:00.000Z',province_hits:province?[province]:[],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:PUBLIC_LABEL});
 }
 return jobs;
}
export function mapMurciaSefOffers(rows,now=new Date()){
 if(!Array.isArray(rows))throw new TypeError('Murcia SEF response is not an array');
 const today=now.toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.numeroOferta??'').trim(),title=String(row.descripcion??'').trim(),start=parseDmy(row.fechaDeInicio),deadline=parseDmy(row.fechaDeFin),provinceCode=String(row.municipio?.provincia?.codigo??'').trim(),provinceName=String(row.municipio?.provincia?.provincia??'').trim().toLowerCase(),url=safeHttps(row.urlDetalles,'sefoficinavirtual.carm.es',/^\/sefoficinavirtual\/public\/oferta\/detalle-oferta\.xhtml$/);
  if(!/^\d{12}$/.test(id)||!title||!start||start>today||!deadline||deadline<today||provinceCode!=='30'||provinceName!=='murcia'||!url)continue;
  if(seen.has(id))continue;seen.add(id);
  const city=String(row.municipio?.municipio??'').trim(),sector=String(row.sectorProfesional?.denominacion??'').trim(),level=String(row.descNivelProfesional??'').trim(),extra=cleanText(row.adicionales);
  const description=[city?'Municipio: '+city:'',sector?'Área profesional: '+sector:'',level?'Nivel: '+level:'',extra].filter(Boolean).join(' · ').slice(0,1600);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city,url,sector:'SEF — Región de Murcia',published:start+'T12:00:00.000Z',deadline:deadline+'T23:59:00.000Z',province_hits:['Murcia'],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:MURCIA_LABEL});
 }
 return jobs;
}
export function mapAragonBoeOffers(rows,now=new Date(),maxAgeDays=30){
 if(!Array.isArray(rows))throw new TypeError('Aragón Open Data BOE response is not an array');
 const today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||row.fuente!=='BOE'||row.estado!=='Abierta')continue;
  const title=cleanText(row.denominacion||row.titulo||''),noticeTitle=String(row.titulo||''),published=parseDmy(row.fecha_publicacion),deadline=parseDmy(row.fecha_fin_presentacion),start=row.fecha_inicio_presentacion?parseDmy(row.fecha_inicio_presentacion):'';
  if(!title||!published||published<cutoff||published>today||!deadline||deadline<today||(row.fecha_inicio_presentacion&&!start)||(start&&start>today))continue;
  const url=safeHttps(row.enlace,'www.boe.es',/^\/diario_boe\/txt\.php$/);
  if(!url)continue;
  let noticeId='';try{noticeId=new URL(url).searchParams.get('id')||'';}catch{}
  if(!/^BOE-A-\d{4}-\d+$/.test(noticeId))continue;
  const province=provinceFromBoeTitle(noticeTitle),organism=cleanText(row.organo_convocante),places=row.num_plazas_detectado!=null?String(row.num_plazas_detectado):'',group=cleanText(row.grupo),scale=cleanText(row.escala),type=cleanText(row.tipo),term=cleanText(row.plazo);
  const description=[organism?'Organismo: '+organism:'',places?'Plazas detectadas: '+places:'',group?'Grupo: '+group:'',scale?'Escala: '+scale:'',type?'Sistema: '+type:'',term?'Plazo: '+term:'','Convocatoria extraída automáticamente; comprueba el texto oficial en el BOE.','Publicación original: '+url].filter(Boolean).join(' · ').slice(0,1500);
  if(seen.has(noticeId))continue;seen.add(noticeId);
  jobs.push({title:title.slice(0,240),description,url,sector:'Empleo público — convocatorias BOE',published:published+'T12:00:00.000Z',deadline:deadline+'T23:59:00.000Z',province_hits:province?[province]:[],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:ARAGON_LABEL});
 }
 return jobs;
}
export function parseCantabriaOffersHtml(html){
 if(typeof html!=='string')throw new TypeError('Cantabria offers page is not HTML text');
 const rows=[],seen=new Set();
 for(const match of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const row=match[1],cells=[...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell=>cleanText(cell[1]));
  const link=row.match(/href=["']([^"'<>]*\/ofertas-cantabria\/-\/oferta\/\d{12}[^"'<>]*)["']/i);
  if(!link||cells.length<4)continue;
  const id=(cells[0].match(/\d{12}/)||[])[0]||'';
  const title=cells[1]||'',city=cells[2]||'',published=parseDmy(cells[3]);
  if(!id||!title||!city||!published||seen.has(id))continue;
  seen.add(id);
  let url='';try{const candidate=new URL(link[1].replace(/&amp;/g,'&'),CANTABRIA_SEARCH_URL);if(candidate.protocol==='https:'&&candidate.hostname==='empleacantabria.es'&&candidate.pathname==='/ofertas-cantabria/-/oferta/'+id)url=candidate.href;}catch{}
  if(url)rows.push({id,title,city,published,url});
 }
 return rows;
}
export function mapCantabriaOffers(rows,now=new Date(),maxAgeDays=30){
 if(!Array.isArray(rows))throw new TypeError('Cantabria offers are not an array');
 const today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.id||'').trim(),title=cleanText(row.title||''),city=cleanText(row.city||''),published=parseIsoDate(row.published),url=safeHttps(row.url,'empleacantabria.es',/^\/ofertas-cantabria\/-\/oferta\/\d{12}$/);
  if(!/^\d{12}$/.test(id)||!title||!city||!published||published<cutoff||published>today||!url||seen.has(id))continue;
  seen.add(id);
  const description=['Código de oferta: '+id,'Municipio: '+city,'Publicada: '+published,'Oferta en difusión publicada por el Servicio Cántabro de Empleo. Consulta requisitos y contacto en la ficha oficial.'].join(' · ');
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city,url,sector:'Empleo privado — Cantabria',published:published+'T12:00:00.000Z',province_hits:['Cantabria'],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:CANTABRIA_LABEL});
 }
 return jobs;
}
async function fetchCantabriaOffers(){
 const url=new URL(CANTABRIA_SEARCH_URL);
 for(const [key,value] of Object.entries({
  [CANTABRIA_PORTLET+'_cur']:'1',[CANTABRIA_PORTLET+'_delta']:'200',[CANTABRIA_PORTLET+'_provincia']:'39',[CANTABRIA_PORTLET+'_resetCur']:'false',
  p_p_id:CANTABRIA_PORTLET,p_p_lifecycle:'0',p_p_mode:'view',p_p_state:'normal'
 }))url.searchParams.set(key,value);
 const response=await fetch(url,{headers:{'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'text/html,application/xhtml+xml'},signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new Error('Cantabria employment portal HTTP '+response.status);
 const html=await response.text(),rows=parseCantabriaOffersHtml(html);
 if(!rows.length)throw new Error('Cantabria portal returned no parseable active offers');
 console.log('CANTABRIA_OFFERS_FETCH','offers='+rows.length);
 return rows;
}
export function parseSoibPrivateOffersHtml(html){
 if(typeof html!=='string')throw new TypeError('SOIB offers page is not HTML text');
 const table=html.match(/<tbody\b[^>]*id=["']ofertaTreballFormList:llistat_data["'][^>]*>([\s\S]*?)<\/tbody>/i)?.[1]||'';
 if(!table)throw new Error('SOIB private offers table was not found');
 const rows=[],seen=new Set();
 for(const match of table.matchAll(/<tr\b[^>]*data-ri=["']\d+["'][^>]*>([\s\S]*?)<\/tr>/gi)){
  const cells=[...match[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell=>cleanText(cell[1]));
  if(cells.length<7)continue;
  const id=(cells[0].match(/04\d{10}/)||[])[0]||'',start=parseDmy(cells[1]),deadline=parseDmy(cells[2]),entity=cells[3]||'',title=cells[4]||'',city=cells[5]||'',island=cells[6]||'';
  if(!/^04\d{10}$/.test(id)||!start||!deadline||!title||!city||!island||seen.has(id))continue;
  seen.add(id);
  const url=SOIB_DETAIL_URL+'?oferta='+encodeURIComponent(id)+'&seleccion=aplicacions06&tipOf=TPOFE-PRIVADA';
  rows.push({id,start,deadline,entity,title,city,island,url});
 }
 return rows;
}
export function mapSoibPrivateOffers(rows,now=new Date()){
 if(!Array.isArray(rows))throw new TypeError('SOIB offers are not an array');
 const today=now.toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.id||'').trim(),start=parseIsoDate(row.start),deadline=parseIsoDate(row.deadline),title=cleanText(row.title||''),entity=cleanText(row.entity||''),city=cleanText(row.city||''),island=cleanText(row.island||''),url=safeHttps(row.url,'intranet.caib.es',/^\/esoibfront\/principal\.xhtml$/);
  if(!/^04\d{10}$/.test(id)||!start||start>today||!deadline||deadline<today||!title||!city||!island||!url||seen.has(id))continue;
  seen.add(id);
  const description=[entity?'Empresa: '+entity:'','Isla: '+island,'Solicitudes: '+start+' a '+deadline,'Oferta privada gestionada por SOIB. Consulta requisitos y condiciones en la ficha oficial.'].join(' · ');
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city,url,sector:'Empleo privado — Illes Balears',published:start+'T12:00:00.000Z',deadline:deadline+'T23:59:00.000Z',province_hits:['Illes Balears'],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:SOIB_LABEL});
 }
 return jobs;
}
async function fetchSoibPrivateOffers(){
 const response=await fetch(SOIB_SEARCH_URL,{headers:{'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'text/html,application/xhtml+xml'},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('SOIB private offers HTTP '+response.status);
 const html=await response.text(),rows=parseSoibPrivateOffersHtml(html),active=mapSoibPrivateOffers(rows);
 if(!active.length)throw new Error('SOIB portal returned no currently open private offers');
 console.log('SOIB_PRIVATE_OFFERS_FETCH','received='+rows.length,'active='+active.length);
 return rows;
}
export function parseMadridOffersHtml(html){
 if(typeof html!=='string')throw new TypeError('Madrid offers page is not HTML text');
 const table=html.match(/<table\b[^>]*id=["']tablaTodasOfertas["'][^>]*>([\s\S]*?)<\/table>/i)?.[1]||'';
 if(!table)throw new Error('Madrid offers table was not found');
 const body=table.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1]||table;
 const rows=[],seen=new Set();
 for(const match of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const row=match[1],cells=[...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell=>cleanText(cell[1]));
  if(cells.length<8)continue;
  const id=(cells[0].match(/13\d{10}/)||[])[0]||'',title=cells[2]||'',published=parseDmy(cells[3]),education=cells[4]||'',city=cells[5]||'',office=cells[6]||'',disability=cells[7]||'';
  const link=row.match(/<a\b[^>]*href=["']([^"'<>]*AreaPublica\/Ofertas\/DetalleOferta\/[^"'<>]*)["']/i);
  if(!/^13\d{10}$/.test(id)||!title||!published||!city||!link||seen.has(id))continue;
  let url='';try{const candidate=new URL(link[1].replace(/&amp;/g,'&'),MADRID_SEARCH_URL);if(candidate.protocol==='https:'&&candidate.hostname==='oficinavirtualempleo.comunidad.madrid'&&candidate.pathname==='/AreaPublica/Ofertas/DetalleOferta/'&&candidate.searchParams.has('id'))url=candidate.href;}catch{}
  if(!url)continue;
  seen.add(id);
  rows.push({id,title,published,education,city,office,disability,url});
 }
 return rows;
}
export function mapMadridOffers(rows,now=new Date(),maxAgeDays=30){
 if(!Array.isArray(rows))throw new TypeError('Madrid offers are not an array');
 const today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.id||'').trim(),title=cleanText(row.title||''),published=parseIsoDate(row.published),city=cleanText(row.city||''),education=cleanText(row.education||''),office=cleanText(row.office||''),disability=cleanText(row.disability||''),url=safeHttps(row.url,'oficinavirtualempleo.comunidad.madrid',/^\/AreaPublica\/Ofertas\/DetalleOferta\/$/);
  if(!/^13\d{10}$/.test(id)||!title||!published||published<cutoff||published>today||!city||!url||seen.has(id))continue;
  seen.add(id);
  const description=['Código de oferta: '+id,'Localidad: '+city,office?'Oficina de empleo: '+office:'',education?'Formación requerida: '+education:'',disability?'Oferta con indicación para personas con discapacidad: '+disability:'','Oferta gestionada por las Oficinas de Empleo de la Comunidad de Madrid. Consulta el detalle y el contacto en la ficha oficial.'].filter(Boolean).join(' · ').slice(0,1500);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city,url,sector:'Empleo — Comunidad de Madrid',published:published+'T12:00:00.000Z',province_hits:['Madrid'],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:MADRID_LABEL});
 }
 return jobs;
}
async function fetchMadridOffers(){
 const response=await fetch(MADRID_SEARCH_URL,{headers:{'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'text/html,application/xhtml+xml'},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('Madrid employment portal HTTP '+response.status);
 const html=await response.text(),rows=parseMadridOffersHtml(html),jobs=mapMadridOffers(rows);
 if(!jobs.length)throw new Error('Madrid portal returned no recent parseable offers');
 console.log('MADRID_OFFERS_FETCH','received='+rows.length,'recent='+jobs.length);
 return rows;
}
export function parseSexpePaginationLinks(html,baseUrl=SEXPE_SEARCH_URL){
 if(typeof html!=='string')throw new TypeError('SEXPE pagination page is not HTML text');
 const pages=new Map();
 for(const match of html.matchAll(/<a\b[^>]*href=["']([^"'<>]*\/pag\/\d+[^"'<>]*)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  let url;try{url=new URL(match[1].replace(/&amp;/g,'&'),baseUrl);}catch{continue;}
  const page=Number(url.pathname.match(/\/pag\/(\d+)$/)?.[1]||0);
  if(url.protocol==='https:'&&url.hostname==='sexpeemplea.juntaex.es'&&/^\/empleo_ofertas_empleo\/[^/]+\/pag\/\d+$/.test(url.pathname)&&page>1&&page<=20&&!pages.has(page))pages.set(page,url.href);
 }
 return [...pages.entries()].sort((a,b)=>a[0]-b[0]).map(([page,url])=>({page,url}));
}
export function parseSexpeOffersHtml(html){
 if(typeof html!=='string')throw new TypeError('SEXPE offers page is not HTML text');
 const rows=[],seen=new Set();
 const links=[...html.matchAll(/<a\b[^>]*href=["']([^"'<>]*codigo_oferta=\d+[^"'<>]*)["'][^>]*>([\s\S]*?)<\/a>/gi)];
 for(const link of links){
  let candidate;try{candidate=new URL(link[1].replace(/&amp;/g,'&'),'https://sexpeemplea.juntaex.es/empleo_ofertas_empleo/CF1353IWYU/pag/1');}catch{continue;}
  const id=candidate.searchParams.get('codigo_oferta')||'';
  if(!/^\d{10,14}$/.test(id)||candidate.protocol!=='https:'||candidate.hostname!=='sexpeemplea.juntaex.es'||candidate.pathname!=='/index.php'||seen.has(id))continue;
  const before=html.slice(Math.max(0,link.index-3500),link.index);
  const headings=[...before.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
  const title=cleanText(headings.at(-1)?.[1]||'');
  const dateMatches=[...before.matchAll(/Fecha\s*(?:de\s*)?Publicaci[oó]n\s*:\s*(\d{2}\/\d{2}\/\d{4})/gi)];
  const cityMatches=[...before.matchAll(/Localidad\s*:\s*([^<\r\n]+)/gi)];
  const requirementMatches=[...before.matchAll(/Requisito\s*:\s*([^<\r\n]+)/gi)];
  const provinceMatches=[...before.matchAll(/Provincia\s*:\s*([^<\r\n]+)/gi)];
  const published=parseDmy(dateMatches.at(-1)?.[1]||''),city=cleanText(cityMatches.at(-1)?.[1]||''),requirement=cleanText(requirementMatches.at(-1)?.[1]||''),province=cleanText(provinceMatches.at(-1)?.[1]||'');
  if(!title||!published||!city)continue;
  seen.add(id);
  rows.push({id,title,published,city,requirement,province,url:candidate.href});
 }
 return rows;
}
export function mapSexpeOffers(rows,now=new Date(),maxAgeDays=30){
 if(!Array.isArray(rows))throw new TypeError('SEXPE offers are not an array');
 const today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.id||'').trim(),title=cleanText(row.title||''),published=parseIsoDate(row.published),city=cleanText(row.city||''),requirement=cleanText(row.requirement||''),provinceRaw=normalizeProvince(row.province||''),province=PROVINCE_ALIASES.get(provinceRaw)||'';
  const url=safeHttps(row.url,'sexpeemplea.juntaex.es',/^\/index\.php$/);
  if(!/^\d{10,14}$/.test(id)||!title||!published||published<cutoff||published>today||!city||!url||seen.has(id))continue;
  seen.add(id);
  const description=['Código de oferta: '+id,'Localidad: '+city,province?'Provincia: '+province:'',requirement?'Requisito indicado: '+requirement:'','Oferta publicada por SEXPE. Comprueba condiciones, contacto y disponibilidad en la ficha oficial.'].filter(Boolean).join(' · ').slice(0,1500);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:province?city+' ('+province+')':city,url,sector:'Empleo — Extremadura',published:published+'T12:00:00.000Z',...(province?{province_hits:[province]}:{}),checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:SEXPE_LABEL});
 }
 return jobs;
}
export function mapSaeOffers(rows,now=new Date(),maxAgeDays=30){
 if(!Array.isArray(rows))throw new TypeError('SAE offers are not an array');
 const cutoff=now.getTime()-maxAgeDays*86400000,nowMs=now.getTime(),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.idOferta??'').trim(),title=cleanText(row.denominacionPuesto||''),published=parseSaeDateTime(row.fechaInicio),deadline=parseSaeDateTime(row.fechaFin);
  const countryId=String(row.pais?.id??'').trim(),countryName=normalizeProvince(row.pais?.nombre||'');
  if((countryId&&countryId!=='724')||(!countryId&&countryName&&!['espana','spain'].includes(countryName))||(!countryId&&!countryName))continue;
  const provinceId=String(row.provincia?.id??'').trim().padStart(2,'0');
  const province=PROVINCE_BY_INE.get(provinceId)||PROVINCE_ALIASES.get(normalizeProvince(row.provincia?.nombre||row.provincia||''))||'';
  const city=cleanText(row.municipio?.nombre||row.municipio||''),url=SAE_DETAIL_URL+'?ofertaId='+encodeURIComponent(id)+'&origin=portal-candidatura';
  if(!/^\d{2}-\d{4}-\d{3,8}$/.test(id)||!title||!published||!deadline||Date.parse(published)<cutoff||Date.parse(published)>nowMs||Date.parse(deadline)<nowMs||!province||seen.has(id))continue;
  seen.add(id);
  const contract=cleanText(row.tipoContrato?.nombre||''),schedule=cleanText(row.jornadaLaboral?.nombre||''),category=cleanText(row.categoria?.nombre||''),details=cleanText(row.textoLibreDifusion||'');
  const salary=Number(row.salarioMensualBrutoMinimo),vacancies=Number(row.puestosOfertados);
  const description=[details,'Código SAE: '+id,contract?'Contrato: '+contract:'',schedule?'Jornada: '+schedule:'',Number.isFinite(salary)&&salary>0?'Salario bruto mensual mínimo: '+salary+' €':'',Number.isFinite(vacancies)&&vacancies>0?'Vacantes: '+vacancies:''].filter(Boolean).join(' · ').slice(0,2600);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city?city+' ('+province+')':province,url,sector:category?'Empleo — '+category:'Empleo — SAE',published,deadline,province_hits:[province],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:SAE_LABEL});
 }
 return jobs;
}
async function fetchSexpeOffers(){
 const headers={'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'text/html,application/xhtml+xml'};
 const pending=[{page:1,url:SEXPE_SEARCH_URL}],visited=new Set(),rows=[];
 while(pending.length&&visited.size<20){
  const batch=pending.splice(0,4).filter(item=>!visited.has(item.page));
  if(!batch.length)continue;
  const pages=await Promise.all(batch.map(async item=>{
   const response=await fetch(item.url,{headers,signal:AbortSignal.timeout(25000)});
   if(!response.ok)throw new Error('SEXPE employment portal HTTP '+response.status+' page '+item.page);
   return{...item,html:await response.text()};
  }));
  for(const item of pages){
   visited.add(item.page);
   rows.push(...parseSexpeOffersHtml(item.html));
   for(const next of parseSexpePaginationLinks(item.html,item.url)){
    if(!visited.has(next.page)&&!pending.some(queued=>queued.page===next.page))pending.push(next);
   }
  }
 }
 const unique=[...new Map(rows.map(row=>[row.id,row])).values()],jobs=mapSexpeOffers(unique);
 if(!jobs.length)throw new Error('SEXPE portal returned no recent parseable offers');
 console.log('SEXPE_OFFERS_FETCH','pages='+visited.size,'received='+unique.length,'recent='+jobs.length);
 return unique;
}
function parseClmDate(value){
 const text=String(value||'').trim();
 const dmyTime=text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 if(dmyTime)return parseDmy(dmyTime[1].padStart(2,'0')+'/'+dmyTime[2].padStart(2,'0')+'/'+dmyTime[3]);
 const direct=parseIsoDate(text)||parseDmy(text);
 if(direct)return direct;
 const timestamp=Date.parse(text);
 return Number.isFinite(timestamp)?new Date(timestamp).toISOString().slice(0,10):'';
}
function clmProvince(location){
 const value=cleanText(location||'');
 const match=value.match(/\(([^)]+)\)\s*$/);
 const raw=match?match[1].trim():value.trim();
 const provinces=['Albacete','Ciudad Real','Cuenca','Guadalajara','Toledo'];
 const province=provinces.find(name=>name.toLowerCase()===raw.toLowerCase());
 return province||'';
}
export function mapClmOffers(rows,now=new Date()){
 if(!Array.isArray(rows))throw new TypeError('Empleo CLM offers are not an array');
 const today=now.toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.idOferta??'').trim(),title=cleanText(row.oferta||''),company=cleanText(row.empresa||''),location=cleanText(row.ubicacion||''),city=location.replace(/\s*\([^)]*\)\s*$/,'').trim(),province=clmProvince(location),deadline=parseClmDate(row.fechaPostulacionHasta),published=parseClmDate(row.fechaPublicacion??row.fechaPublicacionOferta??row.fechaPublicacionAnuncio),salary=cleanText(row.salario||''),contract=cleanText(row.tipoContrato||''),schedule=cleanText(row.jornada||'');
  if(!/^\d{3,10}$/.test(id)||!title||!location||seen.has(id)||(deadline&&deadline<today))continue;
  seen.add(id);
  const isPublic=row.itPublica===true||row.itPublica===1||String(row.itPublica).toLowerCase()==='true';
  const url=CLM_DETAIL_URL+encodeURIComponent(id);
  const description=[company?'Empresa: '+company:'','Localidad: '+city,province?'Provincia: '+province:'',published?'Publicada: '+published:'',schedule?'Jornada: '+schedule:'',contract?'Contrato: '+contract:'',salary?'Salario: '+salary:'',deadline?'Plazo de solicitud hasta: '+deadline:'','Oferta publicada en el portal oficial Empleo CLM. Comprueba requisitos y disponibilidad en la ficha original.'].filter(Boolean).join(' · ').slice(0,1800);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location,url,sector:(isPublic?'Empleo público':'Empleo privado')+' — Castilla-La Mancha',...(published?{published:published+'T12:00:00.000Z'}:{}),...(deadline?{deadline:deadline+'T23:59:00.000Z'}:{}),...(province?{province_hits:[province]}:{}),checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:CLM_LABEL});
 }
 return jobs;
}
async function fetchClmOffers(){
 const fetchPage=async page=>{
  const response=await fetch(CLM_API_URL+'?page='+page+'&size=100',{headers:{'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'application/json','Referer':'https://empleo.castillalamancha.es/ofertas-publica'},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('Empleo CLM API HTTP '+response.status+' page '+page);
  const payload=await response.json(),data=payload?.data;
  if(!data||!Array.isArray(data.content))throw new Error('Empleo CLM API returned an unexpected page shape');
  return data;
 };
 const first=await fetchPage(0),totalPages=Math.max(1,Math.min(10,Number(first.totalPages)||1));
 const rest=await Promise.all(Array.from({length:totalPages-1},(_,index)=>fetchPage(index+1)));
 const rows=[...first.content,...rest.flatMap(page=>page.content)];
 if(!rows.length)throw new Error('Empleo CLM API returned no offers');
 const dateFields=[...new Set(rows.flatMap(row=>Object.keys(row||{}).filter(key=>/fecha|date|alta|public/i.test(key))))].sort();
 console.log('CLM_OFFERS_FETCH','pages='+totalPages,'received='+rows.length,'total='+first.totalElements,'date_fields='+dateFields.join(','));
 return rows;
}
function parseSceDate(value){
 const text=String(value||'').trim();
 const match=text.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
 if(match)return match[3]+'-'+match[2].padStart(2,'0')+'-'+match[1].padStart(2,'0');
 return parseIsoDate(text)||parseDmy(text);
}
function sceProvince(island){
 const value=cleanText(island||'').toUpperCase();
 if(['EL HIERRO','LA GOMERA','LA PALMA','TENERIFE'].includes(value))return 'Santa Cruz de Tenerife';
 if(['FUERTEVENTURA','GRAN CANARIA','LANZAROTE'].includes(value))return 'Las Palmas';
 return '';
}
function formatSceField(value){
 if(value==null)return '';
 if(Array.isArray(value))return value.map(formatSceField).filter(Boolean).join(', ');
 if(typeof value==='object')return Object.values(value).map(formatSceField).filter(Boolean).join(', ');
 return cleanText(value);
}
export function mapSceOffers(rows,now=new Date(),maxAgeDays=30){
 if(!Array.isArray(rows))throw new TypeError('SCE offers are not an array');
 const today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const code=String(row.codigoSecuenciaOferta??'').trim(),year=String(row.codigoAnioOferta??'').trim(),regionCode=String(row.codigoCAOferta??'').trim(),title=cleanText(row.ocupacionSolicitadaDefinicion||row.ocupacionSolicitada||''),city=cleanText(row.municipioUbicacionPuesto||''),island=cleanText(row.islaUbicacionPuesto||''),published=parseSceDate(row.fechaPublicacion),province=sceProvince(island);
  const id=[regionCode,year,code].join('-');
  if(!/^\d{4,8}$/.test(code)||!title||!city||!island||!published||published<cutoff||published>today||seen.has(id))continue;
  seen.add(id);
  const company=cleanText(row.razonSocialEmpresario||''),salaryMin=cleanText(row.salarioMinimo||'').replace(/^[-–—]$/,''),salaryMax=cleanText(row.salarioMaximo||'').replace(/^[-–—]$/,''),salary=salaryMin&&salaryMax?(salaryMin===salaryMax?salaryMin:salaryMin+'–'+salaryMax):(salaryMin||salaryMax),contract=cleanText(row.tipoRelacionContractual||''),schedule=cleanText(row.horarioTrabajo||''),positions=cleanText(row.numeroPuestosOfrecidos||''),experience=cleanText(row.experienciaMinimaSolicitada||''),education=cleanText(row.nivelAcademicoSolicitado||row.titulacionSolicitada||''),languages=formatSceField(row.idiomas),skills=formatSceField(row.conocimientosEspecificos),driving=formatSceField(row.permisosDeConducir);
  const description=[company?'Empresa: '+company:'','Municipio: '+city,'Isla: '+island,province?'Provincia: '+province:'',contract?'Contrato: '+contract:'',schedule?'Horario: '+schedule:'',salary?'Salario indicado: '+salary+' €':'',positions?'Puestos: '+positions:'',experience&&experience!=='-'?'Experiencia indicada: '+experience:'',education&&education!=='-'?'Formación: '+education:'',languages&&languages!=='-'?'Idiomas: '+languages:'',skills&&skills!=='-'?'Conocimientos: '+skills:'',driving&&driving!=='-'?'Permiso de conducir: '+driving:'','Oferta en difusión publicada por el Servicio Canario de Empleo. Comprueba disponibilidad y requisitos en la ficha oficial.'].filter(Boolean).join(' · ').slice(0,1800);
  const url=SCE_DETAIL_URL+'?cod_buscar='+encodeURIComponent(code)+'&is_open=true';
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city+' ('+island+')',url,sector:'Empleo — Canarias',published,...(province?{province_hits:[province]}:{}),checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:SCE_LABEL});
 }
 return jobs;
}
async function fetchSceOffers(){
 const pageResponse=await fetch(SCE_PAGE_URL,{headers:{'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'text/html'},signal:AbortSignal.timeout(20000)});
 if(!pageResponse.ok)throw new Error('SCE offers page HTTP '+pageResponse.status);
 const html=await pageResponse.text(),root=html.split('<app-root')[1]?.split('>')[0]||'',token=root.split('token="')[1]?.split('"')[0]||'';
 if(!token||token==='NO_TOKEN')throw new Error('SCE public offers page did not provide an API token');
 const response=await fetch(SCE_API_URL,{headers:{'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'application/json','Authorization':'Bearer '+token},signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new Error('SCE offers API HTTP '+response.status);
 const payload=await response.json(),rows=payload?.data?.ofertasDifusion;
 if(!Array.isArray(rows)||!rows.length)throw new Error('SCE offers API returned no valid offers');
 console.log('SCE_OFFERS_FETCH','received='+rows.length);
 return rows;
}
function parseLanbideDate(value){
 const raw=String(value??'').trim();
 if(/^\d{4}-\d{2}-\d{2}(?:$|[T\s])/.test(raw))return parseIsoDate(raw.slice(0,10));
 if(/^\d{2}\/\d{2}\/\d{4}$/.test(raw))return parseDmy(raw);
 if(/^\d{8}$/.test(raw))return parseIsoDate(raw.slice(0,4)+'-'+raw.slice(4,6)+'-'+raw.slice(6,8));
 const timestamp=Date.parse(raw);
 return Number.isFinite(timestamp)?new Date(timestamp).toISOString().slice(0,10):'';
}
function lanbideRows(payload){
 if(Array.isArray(payload))return payload;
 for(const key of ['lstOfertasEmpleo','ofertas','ofertasLanbide','resultados','offers','items'])if(Array.isArray(payload?.[key]))return payload[key];
 throw new TypeError('Lanbide response is not an offer array');
}
export function mapLanbideOffers(payload,now=new Date(),maxAgeDays=30){
 const rows=lanbideRows(payload),today=now.toISOString().slice(0,10),cutoff=new Date(now.getTime()-maxAgeDays*86400000).toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.codigo??row.id??'').trim();
  const title=cleanText(row.descEmpleo||row.desEmpleo||row.titulo||row.title||'');
  const details=cleanText(row.descPuesto||row.desPuesto||row.descripcion||row.description||'');
  const provinceRaw=normalizeProvince(row.descProvincia||row.provincia||'');
  const province=LANBIDE_PROVINCES.get(provinceRaw);
  const city=cleanText(row.descMunicipio||row.municipio||row.localidad||'');
  const published=parseLanbideDate(row.fechaPublicacion_ISO||row.fechaPublicacion||row.fecPub||row.published||'');
  const updated=parseLanbideDate(row.fechaModificacion_ISO||row.fechaModificacion||row.fecMod||'');
  if(!id||!title||!published||published<cutoff||published>today||!province)continue;
  if(seen.has(id))continue;
  seen.add(id);
  let url='';
  const rawUrl=String(row.urlAmigable||row.url||'').trim();
  if(rawUrl){
   try{
    const candidate=new URL(rawUrl,'https://www.lanbide.euskadi.eus');
    if((candidate.protocol==='http:'||candidate.protocol==='https:')&&(candidate.hostname==='www.lanbide.euskadi.eus'||candidate.hostname==='lanbide.euskadi.eus'||candidate.hostname.endsWith('.lanbide.euskadi.eus')||candidate.hostname==='apps.lanbide.euskadi.net'||candidate.hostname==='web.lanbide.eus')){candidate.protocol='https:';url=candidate.href;}
   }catch{}
  }
  if(!rawUrl&&!url&&/^\d{10,}$/.test(id))url='https://web.lanbide.eus/apps/OF_DETALLE_OFERTA_TRABAJO?LG=C&ML=OFEMEN1&CTRG=1&IDRG='+encodeURIComponent(id);
  if(!url)continue;
  const description=[details,updated?'Última actualización: '+updated:'',row.tipoOferta?'Tipo de oferta: '+cleanText(row.tipoOferta):''].filter(Boolean).join(' · ').slice(0,1600);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city,url,sector:'Lanbide — País Vasco',published:published+'T12:00:00.000Z',province_hits:[province],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:LANBIDE_LABEL});
 }
 return jobs;
}
export function parseGaliciaAjaxCommands(commands,provinceCode){
 if(!Array.isArray(commands))throw new TypeError('Galicia AJAX response is not a command array');
 const province=GALICIA_PROVINCES.find(([code])=>code===provinceCode)?.[1];
 if(!province)throw new TypeError('Unknown Galicia province code');
 const html=commands.filter(command=>command?.command==='insert').map(command=>String(command.data||'')).find(value=>value.includes('resultados-wrapper'))||'';
 if(!html)return [];
 const rows=[];
 const parents=[...html.matchAll(/<tr class="tr-parent"[^>]*data-id="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/gi)];
 for(const parent of parents){
  const rowId=parent[1],cells=[...parent[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(match=>cleanText(match[1]));
  const following=html.slice(parent.index+parent[0].length);
  const detailRow=following.match(/^\s*<tr class="tr-son"[^>]*>([\s\S]*?)<\/tr>/i);
  if(cells.length<4)continue;
  const offerId=cells[0],title=cells[1],city=cells[2],published=parseDmy(cells[3]);
  if(!/^\d{2}\/\d{4}\/\d+$/.test(offerId)||!title||!published)continue;
  const detailHtml=detailRow?.[1]||'';
  const detailsMatch=detailHtml.match(/<dt[^>]*>\s*Detalles:\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i);
  const details=cleanText(detailsMatch?.[1]||'');
  const applyMatch=detailHtml.match(/<a[^>]+href="([^"]+)"[^>]*>[\s\S]*?SOLICITAR/i);
  let applyUrl='';
  try{const candidate=new URL(String(applyMatch?.[1]||'').replace(/&amp;/g,'&'));if(candidate.protocol==='https:'&&candidate.hostname==='emprego.xunta.gal'&&candidate.pathname==='/openampro/UI/Login')applyUrl=candidate.href;}catch{}
  rows.push({id:offerId,title,city,province,published,details,applyUrl,rowId});
 }
 return rows;
}
export function mapGaliciaOffers(rows,now=new Date()){
 if(!Array.isArray(rows))throw new TypeError('Galicia offers are not an array');
 const today=now.toISOString().slice(0,10),seen=new Set(),jobs=[];
 for(const row of rows){
  if(!row||typeof row!=='object')continue;
  const id=String(row.id||'').trim(),title=String(row.title||'').trim(),province=String(row.province||'').trim(),city=String(row.city||'').trim(),published=parseIsoDate(row.published);
  if(!/^\d{2}\/\d{4}\/\d+$/.test(id)||!title||!GALICIA_PROVINCES.some(([,name])=>name===province)||!published||published>today)continue;
  if(seen.has(id))continue;seen.add(id);
  let url=GALICIA_SEARCH_URL+'#oferta-'+id.replace(/[^A-Za-z0-9-]/g,'-');
  try{const candidate=new URL(String(row.applyUrl||''));if(candidate.protocol==='https:'&&candidate.hostname==='emprego.xunta.gal'&&candidate.pathname==='/openampro/UI/Login')url=candidate.href;}catch{}
  const description=[ 'Código de oferta: '+id, row.details?'Detalles: '+String(row.details).slice(0,1300):'', 'Publicada: '+published, 'Oferta privada publicada por Emprego Galicia; comprueba requisitos y disponibilidad en la fuente oficial.' ].filter(Boolean).join(' · ').slice(0,1600);
  jobs.push({title:title.slice(0,240),description,city,municipality:city,location:city,url,sector:'Emprego Galicia — ofertas privadas',published:published+'T12:00:00.000Z',province_hits:[province],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:GALICIA_LABEL});
 }
 return jobs;
}
async function fetchGaliciaOffers(){
 const headers={'User-Agent':'AgroDias-EmploymentData/1.0','Accept':'text/html,application/json'};
 const first=await fetch(GALICIA_SEARCH_URL,{headers,signal:AbortSignal.timeout(20000)});
 if(!first.ok)throw new Error('Galicia search page HTTP '+first.status);
 const html=await first.text();
 const buildId=html.match(/name="form_build_id" value="([^"]+)"/i)?.[1]||'';
 const formId=html.match(/name="form_id" value="([^"]+)"/i)?.[1]||'';
 const settingsText=html.match(/<script type="application\/json" data-drupal-selector="drupal-settings-json">([\s\S]*?)<\/script>/i)?.[1]||'{}';
 let settings={};try{settings=JSON.parse(settingsText);}catch{}
 const ajaxState=settings.ajaxPageState||{},libraries=String(ajaxState.libraries||'');
 if(!buildId||!formId||!libraries)throw new Error('Galicia form metadata is incomplete');
 const cookies=new Map();
 const remember=response=>{for(const value of (response.headers.getSetCookie?.()||[response.headers.get('set-cookie')||''])){const pair=value.split(';')[0];if(pair.includes('='))cookies.set(pair.split('=')[0],pair);}};
 remember(first);
 let currentBuild=buildId;const rows=[],errors=[];
 for(const [code,province] of GALICIA_PROVINCES){
  try{
   const body=new URLSearchParams();
   body.set('selector_provincia',code);body.set('emprego','');body.set('selector_orden','4');
   body.set('form_build_id',currentBuild);body.set('form_id',formId);
   body.set('_triggering_element_name','op');body.set('_triggering_element_value','Buscar emprego');body.set('_drupal_ajax','1');
   body.set('ajax_page_state[theme]',String(ajaxState.theme||'base_theme'));body.set('ajax_page_state[theme_token]','');body.set('ajax_page_state[libraries]',libraries);
   const response=await fetch(GALICIA_SEARCH_URL+'?ajax_form=1&_wrapper_format=drupal_ajax',{method:'POST',headers:{...headers,'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded; charset=UTF-8','X-Requested-With':'XMLHttpRequest','Origin':'https://emprego.xunta.gal','Referer':GALICIA_SEARCH_URL,'Cookie':[...cookies.values()].join('; ')},body,signal:AbortSignal.timeout(25000)});
   remember(response);if(!response.ok)throw new Error('Galicia '+province+' HTTP '+response.status);
   const commands=await response.json();
   const updated=commands.find(command=>command?.command==='update_build_id')?.new;if(updated)currentBuild=updated;
   const parsed=parseGaliciaAjaxCommands(commands,code);rows.push(...parsed);
   console.log('GALICIA_PROVINCE_FETCH',province,'offers='+parsed.length);
  }catch(error){errors.push(province+': '+String(error.message||error).slice(0,140));console.log('GALICIA_PROVINCE_ERROR',province,String(error.message||error).slice(0,160));}
 }
 if(errors.length)throw new Error(errors.join('; '));
 if(!rows.length)throw new Error('Galicia source returned no offers');
 return rows;
}
function previousSourceJobs(previousCache,label,now){if(!previousCache||!Array.isArray(previousCache.jobs))return [];return previousCache.jobs.filter(j=>j&&j.src===label&&typeof j.u==='string').map(j=>({title:String(j.t||'').slice(0,240),description:String(j.d||'').slice(0,1200),city:String(j.city||''),municipality:String(j.municipality||''),location:String(j.location||''),url:j.u,sector:String(j.s||''),published:String(j.date||''),deadline:String(j.end||''),province_hits:Array.isArray(j.p)?j.p.slice(0,4):[],checked_at:String(previousCache.updated_at||now.toISOString()),availability:'stale_fallback',source:label}));}
function mergeOne(source,{name,label,payload,mapper,now,previousCache,fetchError,scope,license,attribution,updateFrequency}){
 const merged={...source,jobs:[...(Array.isArray(source.jobs)?source.jobs:[])]};merged.source_count=(Number(source.source_count)||0)+1;
 merged.source_errors=(Array.isArray(source.source_errors)?source.source_errors:[]).filter(item=>item.sector!==name);
 merged.supplemental_sources=(Array.isArray(source.supplemental_sources)?source.supplemental_sources:[]).filter(item=>item.name!==name);
 try{
  if(fetchError)throw new Error(fetchError);
  const added=mapper(payload,now),existing=new Set(merged.jobs.map(j=>j?.url).filter(Boolean)),unique=added.filter(j=>!existing.has(j.url)&&!merged.jobs.some(oldJob=>String(oldJob?.description||'').includes(j.url)));
  merged.jobs.push(...unique);merged.successful_sources=(Number(source.successful_sources)||0)+1;
  merged.supplemental_sources.push({name,status:'success',records_received:Array.isArray(payload?.ofertas)?payload.ofertas.length:Array.isArray(payload)?payload.length:0,recent_records_accepted:added.length,published_date_records:added.filter(job=>Boolean(job.published)).length,undated_active_records:added.filter(job=>!job.published).length,duplicates_skipped:added.length-unique.length,job_source_label:label,checked_at:now.toISOString(),update_frequency:updateFrequency,geographic_scope:scope,...(license?{license}:{}),...(attribution?{attribution}:{})});
 }catch(error){
  console.log('EMPLOYMENT_SOURCE_ERROR',name,String(error.message||error).slice(0,240));
  const fallback=previousSourceJobs(previousCache,label,now),existing=new Set(merged.jobs.map(j=>j?.url).filter(Boolean)),reused=fallback.filter(j=>!existing.has(j.url));merged.jobs.push(...reused);
  merged.source_errors.push({sector:name,error:fetchError?'FetchError':(error.name||'Error'),detail:String(error.message||error).slice(0,180)});
  merged.supplemental_sources.push({name,status:reused.length?'stale_fallback':'error',job_source_label:label,checked_at:now.toISOString(),geographic_scope:scope,stale_records_reused:reused.length,...(license?{license}:{}),...(attribution?{attribution}:{})});
 }
 return merged;
}
export function mergePublicRegionalJobs(source,payloads,now=new Date(),previousCache=null){
 if(!source||!Array.isArray(source.jobs))throw new TypeError('Input cache has no jobs array');
 let merged=mergeOne(source,{name:PUBLIC_NAME,label:PUBLIC_LABEL,payload:payloads?.publicPayload,mapper:mapPublicEmploymentOffers,now,previousCache,fetchError:payloads?.publicError,scope:'España (empleo público; ubicación según cada convocatoria)',license:'CC BY 4.0',attribution:'Empleo Público Abierto',updateFrequency:'varias actualizaciones al día según el portal'});
 merged=mergeOne(merged,{name:MURCIA_NAME,label:MURCIA_LABEL,payload:payloads?.murciaPayload,mapper:mapMurciaSefOffers,now,previousCache,fetchError:payloads?.murciaError,scope:'Región de Murcia',updateFrequency:'consulta periódica; frecuencia oficial no confirmada'});
 merged=mergeOne(merged,{name:ARAGON_NAME,label:ARAGON_LABEL,payload:payloads?.aragonPayload,mapper:mapAragonBoeOffers,now,previousCache,fetchError:payloads?.aragonError,scope:'Convocatorias BOE en España identificadas por el conjunto de datos de Aragón Open Data; no es un registro nacional exhaustivo',license:'CC BY 4.0',attribution:'Gobierno de Aragón Open Data',updateFrequency:'daily ETL'});
 if(payloads?.galiciaPayload||payloads?.galiciaError)merged=mergeOne(merged,{name:GALICIA_NAME,label:GALICIA_LABEL,payload:payloads?.galiciaPayload,mapper:mapGaliciaOffers,now,previousCache,fetchError:payloads?.galiciaError,scope:'Galicia — ofertas privadas de empleo en difusión en las cuatro provincias',attribution:'Xunta de Galicia — Emprego Galicia',updateFrequency:'consulta periódica; ofertas en difusión al consultar el portal'});
 if(payloads?.cantabriaPayload||payloads?.cantabriaError)merged=mergeOne(merged,{name:CANTABRIA_NAME,label:CANTABRIA_LABEL,payload:payloads?.cantabriaPayload,mapper:mapCantabriaOffers,now,previousCache,fetchError:payloads?.cantabriaError,scope:'Cantabria — ofertas privadas actualmente en difusión en el portal oficial',attribution:'Servicio Cántabro de Empleo — Emplea Cantabria',updateFrequency:'consulta periódica; ofertas en difusión al consultar el portal'});
 if(payloads?.soibPayload||payloads?.soibError)merged=mergeOne(merged,{name:SOIB_NAME,label:SOIB_LABEL,payload:payloads?.soibPayload,mapper:mapSoibPrivateOffers,now,previousCache,fetchError:payloads?.soibError,scope:'Illes Balears — ofertas privadas gestionadas por SOIB',attribution:'Servei d’Ocupació de les Illes Balears (SOIB)',updateFrequency:'consulta diaria; fechas de solicitud abiertas en el portal'});
 if(payloads?.madridPayload||payloads?.madridError)merged=mergeOne(merged,{name:MADRID_NAME,label:MADRID_LABEL,payload:payloads?.madridPayload,mapper:mapMadridOffers,now,previousCache,fetchError:payloads?.madridError,scope:'Comunidad de Madrid — ofertas gestionadas desde sus Oficinas de Empleo',attribution:'Comunidad de Madrid — Oficina Virtual de Empleo',updateFrequency:'consulta periódica; fecha de publicación visible en el portal'});
 if(payloads?.clmPayload||payloads?.clmError)merged=mergeOne(merged,{name:CLM_NAME,label:CLM_LABEL,payload:payloads?.clmPayload,mapper:mapClmOffers,now,previousCache,fetchError:payloads?.clmError,scope:'Castilla-La Mancha — ofertas privadas y públicas publicadas en Empleo CLM',attribution:'Junta de Comunidades de Castilla-La Mancha — Empleo CLM',updateFrequency:'consulta periódica; ofertas activas en el buscador oficial'});
 if(payloads?.sexpePayload||payloads?.sexpeError)merged=mergeOne(merged,{name:SEXPE_NAME,label:SEXPE_LABEL,payload:payloads?.sexpePayload,mapper:mapSexpeOffers,now,previousCache,fetchError:payloads?.sexpeError,scope:'Extremadura — ofertas gestionadas por SEXPE',attribution:'Servicio Extremeño Público de Empleo (SEXPE)',updateFrequency:'consulta periódica; fecha de publicación visible en el portal'});
 if(payloads?.saePayload||payloads?.saeError)merged=mergeOne(merged,{name:SAE_NAME,label:SAE_LABEL,payload:payloads?.saePayload,mapper:mapSaeOffers,now,previousCache,fetchError:payloads?.saeError,scope:'España — ofertas publicadas en el buscador oficial del Servicio Andaluz de Empleo, con provincia indicada en cada ficha',attribution:'Servicio Andaluz de Empleo (SAE)',updateFrequency:'consulta periódica; ofertas con plazo abierto en el buscador oficial'});
 if(payloads?.scePayload||payloads?.sceError)merged=mergeOne(merged,{name:SCE_NAME,label:SCE_LABEL,payload:payloads?.scePayload,mapper:mapSceOffers,now,previousCache,fetchError:payloads?.sceError,scope:'Canarias — ofertas en difusión del Servicio Canario de Empleo',attribution:'Servicio Canario de Empleo — Gobierno de Canarias',updateFrequency:'consulta periódica; ofertas en difusión del buscador oficial'});
 if(payloads?.lanbidePayload||payloads?.lanbideError)merged=mergeOne(merged,{name:LANBIDE_NAME,label:LANBIDE_LABEL,payload:payloads?.lanbidePayload,mapper:mapLanbideOffers,now,previousCache,fetchError:payloads?.lanbideError,scope:'País Vasco — ofertas gestionadas por Lanbide',license:'CC BY 4.0',attribution:'Lanbide — Servicio Vasco de Empleo',updateFrequency:'diaria según Open Data Euskadi'});
 return merged;
}
export function parseLanbidePayload(text){
 const raw=String(text??'').trim();
 try{return JSON.parse(raw);}catch{}
 const match=raw.match(/^[A-Za-z_$][\w$]*\(([\s\S]*)\)\s*;?$/);
 if(match){try{return JSON.parse(match[1]);}catch{}}
 throw new Error('Lanbide response is neither JSON nor valid JSONP');
}
async function fetchLanbideOffers(){
 const base='https://www.lanbide.euskadi.eus';
 const searchPage=base+'/weblan01-empleo/es/empleo/buscar-empleo';
 const scriptUrl=base+'/scripts/lanbide-custom/user/weblan01-personas.js';
 const scriptResponse=await fetch(scriptUrl,{headers:{'User-Agent':'Mozilla/5.0 (compatible; AgroDias/1.0; +https://agrodias.onrender.com)','Referer':searchPage,'Accept':'application/javascript,text/javascript,*/*'},signal:AbortSignal.timeout(15000)});
 if(!scriptResponse.ok)throw new Error('Lanbide public configuration HTTP '+scriptResponse.status);
 const scriptText=await scriptResponse.text();
 const keyMatch=scriptText.match(/\bvar\s+API_KEY\s*=\s*['"]([^'"]+)['"]/i);
 if(!keyMatch)throw new Error('Lanbide public API key was not found in its public website script');
 const apiKey=keyMatch[1],pageSize=100;
 async function fetchPage(start){
  const query=new URLSearchParams({codIdioma:'C',numRegistros:String(pageSize),registroInicial:String(start)});
  const url=base+'/lanbide-api/ofertasempleo/consultaOfertasEmpleo?'+query.toString();
  let lastError;
  for(let attempt=1;attempt<=2;attempt++){
   try{
    const response=await fetch(url,{method:'POST',headers:{'User-Agent':'Mozilla/5.0 (compatible; AgroDias/1.0; +https://agrodias.onrender.com)','Referer':searchPage,'Accept':'application/json','Accept-Language':'es','Content-Type':'application/json','API_KEY':apiKey,'X-Origin':'WEB'},body:JSON.stringify({tipoOferta:1,lstActividad:[]}),signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error('Lanbide API HTTP '+response.status);
    const payload=await response.json();
    if(!Array.isArray(payload?.lstOfertasEmpleo))throw new Error('Lanbide API response has no lstOfertasEmpleo array');
    return payload;
   }catch(error){lastError=error;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,700*attempt));}
  }
  throw lastError||new Error('Lanbide API request failed');
 }
 const first=await fetchPage(1);
 const total=Number(first.numOfertasLanbide);
 if(!Number.isFinite(total)||total<1)throw new Error('Lanbide API returned an invalid total offer count');
 const rows=[...first.lstOfertasEmpleo];
 const pages=Math.ceil(total/pageSize);
 if(pages>25)throw new Error('Lanbide API page count exceeds the safe collection limit: '+pages);
 for(let page=1;page<pages;page++){
  const payload=await fetchPage(page*pageSize+1);
  rows.push(...payload.lstOfertasEmpleo);
 }
 if(rows.length<total)throw new Error('Lanbide API pagination incomplete: received '+rows.length+' of '+total+' reported offers');
 const payload={lstOfertasEmpleo:rows,numOfertasLanbide:total};
 const jobs=mapLanbideOffers(payload);
 if(!jobs.length)throw new Error('Lanbide API returned no current parseable offers after validation');
 console.log('LANBIDE_OFFERS_FETCH','received='+rows.length,'reported_total='+total,'recent='+jobs.length,'pages='+pages,'page_size='+pageSize);
 return payload;
}
async function fetchSaeOffers(attempts=2){
 let lastError;
 for(let attempt=1;attempt<=attempts;attempt++){
  try{
   const response=await fetch(SAE_API_URL,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json','User-Agent':'Mozilla/5.0 (compatible; AgroDias/1.0; +https://agrodias.onrender.com)','Referer':'https://saempleo.es/ags/candidaturas/lista-ofertas-publicas/lista'},body:'{}',signal:AbortSignal.timeout(25000)});
   if(!response.ok)throw new Error('SAE public offers API HTTP '+response.status);
   const rows=await response.json();
   if(!Array.isArray(rows))throw new Error('SAE public offers API did not return an array');
   const jobs=mapSaeOffers(rows);
   if(!jobs.length)throw new Error('SAE API returned no current parseable Spanish offers');
   const provinces=[...new Set(jobs.flatMap(job=>job.province_hits||[]))].length;
   console.log('SAE_OFFERS_FETCH','received='+rows.length,'recent='+jobs.length,'provinces='+provinces);
   return rows;
  }catch(error){
   lastError=error;
   if(attempt===attempts)throw error;
   console.log('EMPLOYMENT_FEED_RETRY','saempleo.es','attempt='+attempt,'reason='+String(error.message||error).slice(0,120));
   await new Promise(resolve=>setTimeout(resolve,750*attempt));
  }
 }
 throw lastError||new Error('SAE employment feed failed');
}
async function fetchJson(url,attempts=2){
 let lastError;
 for(let attempt=1;attempt<=attempts;attempt++){
  try{
   const response=await fetch(url,{headers:{Accept:'application/json','User-Agent':'AgroDias-EmploymentData/1.0'},signal:AbortSignal.timeout(25000)});
   if(!response.ok){const error=new Error('HTTP '+response.status);if(response.status<500||attempt===attempts)throw error;lastError=error;}
   else return await response.json();
  }catch(error){lastError=error;if(attempt===attempts)throw error;}
  console.log('EMPLOYMENT_FEED_RETRY',new URL(url).hostname,'attempt='+attempt,'reason='+String(lastError?.message||lastError).slice(0,120));
  await new Promise(resolve=>setTimeout(resolve,750*attempt));
 }
 throw lastError||new Error('Employment feed failed');
}
async function main(){
 const [input,output,previousPath]=process.argv.slice(2);if(!input||!output)throw new Error('Usage: node merge-public-regional-jobs.mjs input.json output.json [previous-cache.json]');
 const source=JSON.parse(fs.readFileSync(input,'utf8'));let previousCache=null;if(previousPath&&fs.existsSync(previousPath)){try{previousCache=JSON.parse(fs.readFileSync(previousPath,'utf8'));}catch{}}



























 const [pub,murcia,aragon,galicia,cantabria,soib,madrid,clm,sce,sexpe,lanbide,sae]=await Promise.allSettled([fetchJson('https://alertapublica.es/api/ofertas.json'),fetchJson('https://sefapps.carm.es/sefApps/rest/ofertas/ofertas'),fetchJson('https://opendata.aragon.es/GA_OD_Core/download?resource_id=308&formato=json'),fetchGaliciaOffers(),fetchCantabriaOffers(),fetchSoibPrivateOffers(),fetchMadridOffers(),fetchClmOffers(),fetchSceOffers(),fetchSexpeOffers(),fetchLanbideOffers(),fetchSaeOffers()]);
 const merged=mergePublicRegionalJobs(source,{publicPayload:pub.status==='fulfilled'?pub.value:null,publicError:pub.status==='rejected'?String(pub.reason?.message||pub.reason):'',murciaPayload:murcia.status==='fulfilled'?murcia.value:null,murciaError:murcia.status==='rejected'?String(murcia.reason?.message||murcia.reason):'',aragonPayload:aragon.status==='fulfilled'?aragon.value:null,aragonError:aragon.status==='rejected'?String(aragon.reason?.message||aragon.reason):'',galiciaPayload:galicia.status==='fulfilled'?galicia.value:null,galiciaError:galicia.status==='rejected'?String(galicia.reason?.message||galicia.reason):'',cantabriaPayload:cantabria.status==='fulfilled'?cantabria.value:null,cantabriaError:cantabria.status==='rejected'?String(cantabria.reason?.message||cantabria.reason):'',soibPayload:soib.status==='fulfilled'?soib.value:null,soibError:soib.status==='rejected'?String(soib.reason?.message||soib.reason):'',madridPayload:madrid.status==='fulfilled'?madrid.value:null,madridError:madrid.status==='rejected'?String(madrid.reason?.message||madrid.reason):'',clmPayload:clm.status==='fulfilled'?clm.value:null,clmError:clm.status==='rejected'?String(clm.reason?.message||clm.reason):'',scePayload:sce.status==='fulfilled'?sce.value:null,sceError:sce.status==='rejected'?String(sce.reason?.message||sce.reason):'',sexpePayload:sexpe.status==='fulfilled'?sexpe.value:null,sexpeError:sexpe.status==='rejected'?String(sexpe.reason?.message||sexpe.reason):'',lanbidePayload:lanbide.status==='fulfilled'?lanbide.value:null,lanbideError:lanbide.status==='rejected'?String(lanbide.reason?.message||lanbide.reason):'',saePayload:sae.status==='fulfilled'?sae.value:null,saeError:sae.status==='rejected'?String(sae.reason?.message||sae.reason):''},new Date(),previousCache);
 fs.writeFileSync(output,JSON.stringify(merged),'utf8');
 for(const item of merged.supplemental_sources.filter(x=>[PUBLIC_NAME,MURCIA_NAME,ARAGON_NAME,GALICIA_NAME,CANTABRIA_NAME,SOIB_NAME,MADRID_NAME,CLM_NAME,SCE_NAME,SEXPE_NAME,LANBIDE_NAME,SAE_NAME].includes(x.name)))console.log(item.name+': '+item.status+'; accepted '+(item.recent_records_accepted??0)+'; reused '+(item.stale_records_reused??0));
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])await main();
