import fs from 'node:fs';
const PUBLIC_NAME='Empleo Público Abierto (España)',PUBLIC_LABEL='Empleo Público Abierto · CC BY 4.0';
const MURCIA_NAME='SEF Región de Murcia',MURCIA_LABEL='SEF / Servicio Regional de Empleo y Formación de Murcia';
const ARAGON_NAME='Aragón Open Data — BOE ofertas abiertas',ARAGON_LABEL='Aragón Open Data / BOE · CC BY 4.0';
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
function previousSourceJobs(previousCache,label,now){if(!previousCache||!Array.isArray(previousCache.jobs))return [];return previousCache.jobs.filter(j=>j&&j.src===label&&typeof j.u==='string').map(j=>({title:String(j.t||'').slice(0,240),description:String(j.d||'').slice(0,1200),city:String(j.city||''),municipality:String(j.municipality||''),location:String(j.location||''),url:j.u,sector:String(j.s||''),published:String(j.date||''),deadline:String(j.end||''),province_hits:Array.isArray(j.p)?j.p.slice(0,4):[],checked_at:String(previousCache.updated_at||now.toISOString()),availability:'stale_fallback',source:label}));}
function mergeOne(source,{name,label,payload,mapper,now,previousCache,fetchError,scope,license,attribution,updateFrequency}){
 const merged={...source,jobs:[...(Array.isArray(source.jobs)?source.jobs:[])]};merged.source_count=(Number(source.source_count)||0)+1;
 merged.source_errors=(Array.isArray(source.source_errors)?source.source_errors:[]).filter(item=>item.sector!==name);
 merged.supplemental_sources=(Array.isArray(source.supplemental_sources)?source.supplemental_sources:[]).filter(item=>item.name!==name);
 try{
  if(fetchError)throw new Error(fetchError);
  const added=mapper(payload,now),existing=new Set(merged.jobs.map(j=>j?.url).filter(Boolean)),unique=added.filter(j=>!existing.has(j.url)&&!merged.jobs.some(oldJob=>String(oldJob?.description||'').includes(j.url)));
  merged.jobs.push(...unique);merged.successful_sources=(Number(source.successful_sources)||0)+1;
  merged.supplemental_sources.push({name,status:'success',records_received:Array.isArray(payload?.ofertas)?payload.ofertas.length:Array.isArray(payload)?payload.length:0,recent_records_accepted:added.length,duplicates_skipped:added.length-unique.length,job_source_label:label,checked_at:now.toISOString(),update_frequency:updateFrequency,geographic_scope:scope,...(license?{license}:{}),...(attribution?{attribution}:{})});
 }catch(error){
  const fallback=previousSourceJobs(previousCache,label,now),existing=new Set(merged.jobs.map(j=>j?.url).filter(Boolean)),reused=fallback.filter(j=>!existing.has(j.url));merged.jobs.push(...reused);
  merged.source_errors.push({sector:name,error:fetchError?'FetchError':(error.name||'Error'),detail:String(error.message||error).slice(0,180)});
  merged.supplemental_sources.push({name,status:reused.length?'stale_fallback':'error',checked_at:now.toISOString(),geographic_scope:scope,stale_records_reused:reused.length,...(license?{license}:{}),...(attribution?{attribution}:{})});
 }
 return merged;
}
export function mergePublicRegionalJobs(source,payloads,now=new Date(),previousCache=null){
 if(!source||!Array.isArray(source.jobs))throw new TypeError('Input cache has no jobs array');
 let merged=mergeOne(source,{name:PUBLIC_NAME,label:PUBLIC_LABEL,payload:payloads?.publicPayload,mapper:mapPublicEmploymentOffers,now,previousCache,fetchError:payloads?.publicError,scope:'España (empleo público; ubicación según cada convocatoria)',license:'CC BY 4.0',attribution:'Empleo Público Abierto',updateFrequency:'varias actualizaciones al día según el portal'});
 merged=mergeOne(merged,{name:MURCIA_NAME,label:MURCIA_LABEL,payload:payloads?.murciaPayload,mapper:mapMurciaSefOffers,now,previousCache,fetchError:payloads?.murciaError,scope:'Región de Murcia',updateFrequency:'consulta periódica; frecuencia oficial no confirmada'});
 merged=mergeOne(merged,{name:ARAGON_NAME,label:ARAGON_LABEL,payload:payloads?.aragonPayload,mapper:mapAragonBoeOffers,now,previousCache,fetchError:payloads?.aragonError,scope:'Convocatorias BOE en España identificadas por el conjunto de datos de Aragón Open Data; no es un registro nacional exhaustivo',license:'CC BY 4.0',attribution:'Gobierno de Aragón Open Data',updateFrequency:'daily ETL'});
 return merged;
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
 const [pub,murcia,aragon]=await Promise.allSettled([fetchJson('https://alertapublica.es/api/ofertas.json'),fetchJson('https://sefapps.carm.es/sefApps/rest/ofertas/ofertas'),fetchJson('https://opendata.aragon.es/GA_OD_Core/download?resource_id=308&formato=json')]);
 const merged=mergePublicRegionalJobs(source,{publicPayload:pub.status==='fulfilled'?pub.value:null,publicError:pub.status==='rejected'?String(pub.reason?.message||pub.reason):'',murciaPayload:murcia.status==='fulfilled'?murcia.value:null,murciaError:murcia.status==='rejected'?String(murcia.reason?.message||murcia.reason):'',aragonPayload:aragon.status==='fulfilled'?aragon.value:null,aragonError:aragon.status==='rejected'?String(aragon.reason?.message||aragon.reason):''},new Date(),previousCache);
 fs.writeFileSync(output,JSON.stringify(merged),'utf8');
 for(const item of merged.supplemental_sources.filter(x=>[PUBLIC_NAME,MURCIA_NAME,ARAGON_NAME].includes(x.name)))console.log(item.name+': '+item.status+'; accepted '+(item.recent_records_accepted??0)+'; reused '+(item.stale_records_reused??0));
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])await main();
