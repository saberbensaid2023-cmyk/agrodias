import fs from 'node:fs';

const SOURCE_NAME='Tecnoempleo — ofertas RSS';
const SOURCE_LABEL='Tecnoempleo · RSS (fuente original)';
const DIRECTORY_URL='https://www.tecnoempleo.com/ofertas-empleo-rss.php?lang=es';
const BASE_URL='https://www.tecnoempleo.com';
const MAX_AGE_DAYS=60;
const PROVINCES=['A Coruña','Álava','Albacete','Alicante','Almería','Asturias','Ávila','Badajoz','Illes Balears','Barcelona','Bizkaia','Burgos','Cáceres','Cádiz','Cantabria','Castellón','Ceuta','Ciudad Real','Córdoba','Cuenca','Gipuzkoa','Girona','Granada','Guadalajara','Huelva','Huesca','Jaén','La Rioja','Las Palmas','León','Lleida','Lugo','Madrid','Málaga','Melilla','Murcia','Navarra','Ourense','Palencia','Pontevedra','Salamanca','Segovia','Sevilla','Soria','Santa Cruz de Tenerife','Tarragona','Teruel','Toledo','Valencia','Valladolid','Zamora','Zaragoza'];
const ALIASES=new Map(PROVINCES.map(name=>[normalize(name),name]));
for(const [alias,name] of [['baleares','Illes Balears'],['sta. cruz de tenerife','Santa Cruz de Tenerife'],['sta cruz de tenerife','Santa Cruz de Tenerife'],['a coruna','A Coruña'],['la coruna','A Coruña']])ALIASES.set(normalize(alias),name);
function normalize(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();}
function decodeXml(value){
 return String(value??'').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/,'$1').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,entity)=>{
  const key=entity.toLowerCase();
  if(key==='amp')return '&';if(key==='lt')return '<';if(key==='gt')return '>';if(key==='quot')return '"';if(key==='apos')return "'";
  const number=key.startsWith('#x')?parseInt(key.slice(2),16):Number(key.slice(1));
  try{return Number.isFinite(number)?String.fromCodePoint(number):'';}catch{return '';}
 }).trim();
}
function textTag(xml,name){
 const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const match=xml.match(new RegExp('<(?:[\\w.-]+:)?'+escaped+'\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?'+escaped+'\\s*>','i'));
 return match?decodeXml(match[1]):'';
}
function cleanText(value){
 return String(value??'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<br\s*\/?>/gi,' ').replace(/<\/(p|div|li|h\d)>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/\s+/g,' ').trim();
}
function safeFeedUrl(raw){
 try{const url=new URL(raw,BASE_URL);return url.protocol==='https:'&&url.hostname==='www.tecnoempleo.com'&&url.pathname==='/alertas-empleo-rss.php'&&/^\d{1,4}$/.test(url.searchParams.get('pr')||'')?url.href:'';}catch{return '';}
}
export function parseTecnoempleoRssDirectory(html){
 if(typeof html!=='string')throw new TypeError('Tecnoempleo RSS directory must be HTML');
 const feeds=[],seen=new Set();
 for(const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)){
  const href=match[1].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1]||'';
  const label=cleanText(match[2]).replace(/^Empleo en\s+/i,'').trim();
  const province=ALIASES.get(normalize(label)),url=safeFeedUrl(href);
  if(!province||!url)continue;
  const id=new URL(url).searchParams.get('pr');
  if(seen.has(id))continue;seen.add(id);feeds.push({province,url});
 }
 return feeds;
}
function itemLink(item){
 const raw=textTag(item,'link')||textTag(item,'guid');
 try{const url=new URL(raw,BASE_URL);return url.protocol==='https:'&&['www.tecnoempleo.com','tecnoempleo.com'].includes(url.hostname)&&(/^\/(ofertas-trabajo|oferta|ofertas-empleo)(\/|$)/i.test(url.pathname)||/\/rf-[a-z0-9]+$/i.test(url.pathname))?url.href:'';}catch{return '';}
}
function parseDate(value,now){
 const timestamp=Date.parse(value);if(!Number.isFinite(timestamp))return '';
 const date=new Date(timestamp);
 if(date.getTime()>now.getTime()+86400000||date.getTime()<now.getTime()-MAX_AGE_DAYS*86400000)return '';
 return date.toISOString();
}
export function parseTecnoempleoFeed(xml,province,now=new Date()){
 if(typeof xml!=='string'||!/<(?:rss\b|feed\b|rdf:RDF\b)/i.test(xml))throw new Error('Tecnoempleo response is not a valid RSS/Atom feed');
 const entries=[...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)],jobs=[],seen=new Set();
 for(const entry of entries){
  const block=entry[2],title=cleanText(textTag(block,'title')),description=cleanText(textTag(block,'description')||textTag(block,'summary')||textTag(block,'content:encoded'));
  let url=itemLink(block);
  if(!url){
   const atom=block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i);
   if(atom)url=itemLink('<link>'+decodeXml(atom[1])+'</link>');
  }
  const rawDate=textTag(block,'pubDate')||textTag(block,'published')||textTag(block,'updated')||textTag(block,'dc:date'),published=parseDate(rawDate,now);
  if(!title||!url||seen.has(url)||(rawDate&&!published))continue;
  seen.add(url);
  const cityMatch=description.match(/(?:localidad|ubicaci[oó]n|municipio|lugar de trabajo)\s*:\s*([^.;|]{2,70})/i);
  const city=cityMatch?cityMatch[1].trim():'';
  jobs.push({title:title.slice(0,240),description:(description||'Oferta publicada en Tecnoempleo. Consulta la ficha original para conocer los requisitos y disponibilidad.').slice(0,1600),city,municipality:city,location:city||province,url,sector:'Empleo — Informática y telecomunicaciones',...(published?{published}:{}),province_hits:[province],checked_at:now.toISOString(),availability:'source_listed_not_confirmed',source:SOURCE_LABEL});
 }
 return jobs;
}
export function isRetryableTecnoempleoError(error){
 const message=String(error?.message||error||'');
 const status=Number(message.match(/HTTP (\\d{3})/)?.[1]||0);
 return [408,425,429,500,502,503,504].includes(status)||/timeout|timed out|abort|ECONNRESET|ECONNREFUSED|EAI_AGAIN|fetch failed|network/i.test(message);
}
async function fetchWithTimeout(url,timeout=15000,retries=0){
 let lastError;
 for(let attempt=0;attempt<=retries;attempt++){
  try{
   const response=await fetch(url,{headers:{'User-Agent':'AgroDias-EmploymentData/1.0 (+https://agrodias.onrender.com)','Accept':'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8'},signal:AbortSignal.timeout(timeout)});
   if(!response.ok)throw new Error('HTTP '+response.status);
   return await response.text();
  }catch(error){
   lastError=error;
   if(attempt>=retries||!isRetryableTecnoempleoError(error))throw error;
   await new Promise(resolve=>setTimeout(resolve,700*(attempt+1)));
  }
 }
 throw lastError||new Error('Tecnoempleo request failed');
}
async function fetchTecnoempleo(){
 const directory=await fetchWithTimeout(DIRECTORY_URL,20000),feeds=parseTecnoempleoRssDirectory(directory);
 if(!feeds.length)throw new Error('No province RSS links found on Tecnoempleo official directory');
 const results=new Array(feeds.length);let cursor=0;
 const workers=Array.from({length:4},async()=>{
  while(cursor<feeds.length){
   const index=cursor++,feed=feeds[index];
   try{const xml=await fetchWithTimeout(feed.url,15000,2);results[index]={feed,jobs:parseTecnoempleoFeed(xml,feed.province),ok:true};}
   catch(error){results[index]={feed,error:String(error.message||error).slice(0,180),ok:false};}
  }
 });
 await Promise.all(workers);
 const successful=results.filter(item=>item?.ok),failed=results.filter(item=>!item?.ok),jobs=successful.flatMap(item=>item.jobs);
 if(!successful.length)throw new Error('All '+feeds.length+' Tecnoempleo RSS feeds failed: '+failed.slice(0,3).map(item=>item.feed.province+' '+item.error).join('; '));
 const failureGroups=failed.reduce((groups,item)=>{const key=String(item.error||'unknown').match(/HTTP \\d{3}/)?.[0]||String(item.error||'unknown').slice(0,55);groups[key]=(groups[key]||0)+1;return groups;},{}); console.log('TECNOEMPLEO_RSS_FETCH','feeds='+feeds.length,'successful='+successful.length,'failed='+failed.length,'offers='+jobs.length,'failure_groups='+JSON.stringify(failureGroups));
 return{feeds,successful,failed,jobs};
}
function previousSourceJobs(cache){
 if(!cache||!Array.isArray(cache.jobs))return [];
 return cache.jobs.filter(job=>job&&job.src===SOURCE_LABEL&&typeof job.u==='string').map(job=>({title:String(job.t||'').slice(0,240),description:String(job.d||'').slice(0,1600),city:String(job.city||''),municipality:String(job.municipality||''),location:String(job.location||''),url:job.u,sector:String(job.s||''),published:String(job.date||''),deadline:String(job.end||''),province_hits:Array.isArray(job.p)?job.p.slice(0,4):[],checked_at:String(cache.updated_at||new Date().toISOString()),availability:'stale_fallback',source:SOURCE_LABEL}));
}
export function mergeTecnoempleoRss(source,result,now=new Date(),previousCache=null){
 if(!source||!Array.isArray(source.jobs))throw new TypeError('Input cache has no jobs array');
 const merged={...source,jobs:[...source.jobs],source_errors:[...(source.source_errors||[])],supplemental_sources:[...(source.supplemental_sources||[])]};
 merged.source_count=(Number(source.source_count)||0)+1;
 merged.source_errors=merged.source_errors.filter(item=>item.sector!==SOURCE_NAME);
 merged.supplemental_sources=merged.supplemental_sources.filter(item=>item.name!==SOURCE_NAME);
 const existingByUrl=new Map(merged.jobs.filter(job=>job?.url).map(job=>[job.url,job]));
 const existing=new Set(existingByUrl.keys());
 if(!result||!Array.isArray(result.jobs)||!result.successful?.length){
  const fallback=previousSourceJobs(previousCache),reused=fallback.filter(job=>!existing.has(job.url));merged.jobs.push(...reused);
  const detail=String(result?.error||'No successful Tecnoempleo RSS feed').slice(0,180);
  merged.source_errors.push({sector:SOURCE_NAME,error:'FetchError',detail});
  merged.supplemental_sources.push({name:SOURCE_NAME,status:reused.length?'stale_fallback':'error',job_source_label:SOURCE_LABEL,checked_at:now.toISOString(),geographic_scope:'España — RSS provincial de ofertas de informática y telecomunicaciones',stale_records_reused:reused.length,license:'Publisher page explicitly permits adding RSS content to another website',attribution:'Tecnoempleo',source_url:DIRECTORY_URL});
  return merged;
 }
 const freshByUrl=new Map();let duplicateUrls=0;
 for(const job of result.jobs){
  if(!job?.url)continue;
  const prior=existingByUrl.get(job.url)||freshByUrl.get(job.url);
  if(prior){
   prior.province_hits=[...new Set([...(prior.province_hits||[]),...(job.province_hits||[])])];
   if(String(job.description||'').length>String(prior.description||'').length)prior.description=job.description;
   if(!prior.published&&job.published)prior.published=job.published;
   if(!prior.city&&job.city){prior.city=job.city;prior.municipality=job.municipality||job.city;prior.location=job.location||job.city;}
   duplicateUrls++;continue;
  }
  freshByUrl.set(job.url,{...job,province_hits:[...new Set(job.province_hits||[])]});
 }
 const fresh=[...freshByUrl.values()];merged.jobs.push(...fresh);
 const freshUrls=new Set(fresh.map(job=>job.url));
 const fallback=result.failed?.length?previousSourceJobs(previousCache).filter(job=>!existing.has(job.url)&&!freshUrls.has(job.url)):[],reused=fallback.length;
 merged.jobs.push(...fallback);
 const partial=Boolean(result.failed?.length);
 merged.successful_sources=(Number(source.successful_sources)||0)+1;
 if(partial)merged.source_errors.push({sector:SOURCE_NAME,error:'PartialFeedError',detail:result.failed.slice(0,12).map(item=>item.feed.province+': '+item.error).join('; ').slice(0,180)});
 merged.supplemental_sources.push({name:SOURCE_NAME,status:partial?'partial_success':'success',records_received:result.jobs.length,recent_records_accepted:fresh.length,published_date_records:fresh.filter(job=>Boolean(job.published)).length,undated_active_records:fresh.filter(job=>!job.published).length,duplicates_skipped:duplicateUrls,job_source_label:SOURCE_LABEL,checked_at:now.toISOString(),update_frequency:'consulta automática cada seis horas',geographic_scope:'España — RSS provincial de ofertas de informática y telecomunicaciones',license:'Publisher page explicitly permits adding RSS content to another website',attribution:'Tecnoempleo',source_url:DIRECTORY_URL,feeds_discovered:result.feeds.length,feeds_successful:result.successful.length,feeds_failed:result.failed.length,stale_records_reused:reused});
 return merged;
}
async function main(){
 const [input,output,previousPath]=process.argv.slice(2);
 if(!input||!output)throw new Error('Usage: node scripts/merge-tecnoempleo-rss.mjs input.json output.json [previous-cache.json]');
 const source=JSON.parse(fs.readFileSync(input,'utf8'));let previousCache=null;
 if(previousPath&&fs.existsSync(previousPath)){try{previousCache=JSON.parse(fs.readFileSync(previousPath,'utf8'));}catch{}}
 let result;
 try{result=await fetchTecnoempleo();}catch(error){result={jobs:[],successful:[],failed:[],error:String(error.message||error)};console.log('TECNOEMPLEO_RSS_ERROR',result.error.slice(0,220));}
 const merged=mergeTecnoempleoRss(source,result,new Date(),previousCache);
 fs.writeFileSync(output,JSON.stringify(merged),'utf8');
 const status=merged.supplemental_sources.find(item=>item.name===SOURCE_NAME);
 console.log('TECNOEMPLEO_RSS_RESULT',status.status,'accepted='+ (status.recent_records_accepted||0),'stale_reused='+(status.stale_records_reused||0),'feeds='+(status.feeds_successful||0)+'/'+(status.feeds_discovered||0));
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])await main();
