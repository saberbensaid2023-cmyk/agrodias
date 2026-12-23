import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

const ENDPOINT = 'https://europa.eu/eures/api/jv-searchengine/public/jv-search/search';
const SOURCE_LABEL = 'EURES / Autoridad Laboral Europea';
const MAX_PAGES = 4;
const PAGE_SIZE = 50;
const REGIONS = [
  ['es','España (búsqueda nacional)'],['es11','Galicia'],['es12','Asturias'],['es13','Cantabria'],
  ['es21','País Vasco'],['es22','Navarra'],['es23','La Rioja'],['es24','Aragón'],['es30','Madrid'],
  ['es41','Castilla y León'],['es42','Castilla-La Mancha'],['es43','Extremadura'],['es51','Cataluña'],
  ['es52','Comunidad Valenciana'],['es53','Illes Balears'],['es61','Andalucía'],['es62','Murcia'],
  ['es63','Ceuta'],['es64','Melilla'],['es70','Canarias']
].map(([code,name])=>({code,name,sector:'EURES '+name}));
const NUTS3_PROVINCES = {
  ES111:'A Coruña',ES112:'Lugo',ES113:'Ourense',ES114:'Pontevedra',ES120:'Asturias',ES130:'Cantabria',
  ES211:'Álava',ES212:'Gipuzkoa',ES213:'Bizkaia',ES220:'Navarra',ES230:'La Rioja',
  ES241:'Huesca',ES242:'Teruel',ES243:'Zaragoza',ES300:'Madrid',
  ES411:'Ávila',ES412:'Burgos',ES413:'León',ES414:'Palencia',ES415:'Salamanca',ES416:'Segovia',
  ES417:'Soria',ES418:'Valladolid',ES419:'Zamora',ES421:'Albacete',ES422:'Ciudad Real',
  ES423:'Cuenca',ES424:'Guadalajara',ES425:'Toledo',ES431:'Badajoz',ES432:'Cáceres',
  ES511:'Barcelona',ES512:'Girona',ES513:'Lleida',ES514:'Tarragona',ES521:'Alicante',
  ES522:'Castellón',ES523:'Valencia',ES531:'Illes Balears',ES611:'Almería',ES612:'Cádiz',
  ES613:'Córdoba',ES614:'Granada',ES615:'Huelva',ES616:'Jaén',ES617:'Málaga',ES618:'Sevilla',
  ES620:'Murcia',ES630:'Ceuta',ES640:'Melilla',ES705:'Las Palmas',ES706:'Santa Cruz de Tenerife'
};
const stripHtml=value=>String(value??'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ')
  .replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"')
  .replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>')
  .replace(/\s+/g,' ').trim();
const provinceHitsOf=item=>{
  const map=item?.locationMap&&typeof item.locationMap==='object'?item.locationMap:{};
  const codes=Object.values(map).flatMap(values=>Array.isArray(values)?values:[]).map(x=>String(x).toUpperCase());
  return [...new Set(codes.map(code=>NUTS3_PROVINCES[code]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
};
function requestBody(code,page){
  return {
    resultsPerPage:PAGE_SIZE,page,sortSearch:'MOST_RECENT',keywords:[],specificSearchCode:'EVERYWHERE',
    publicationPeriod:null,occupationUris:[],skillUris:[],requiredExperienceCodes:[],positionScheduleCodes:[],
    sectorCodes:[],educationAndQualificationLevelCodes:[],positionOfferingCodes:[],locationCodes:[code],
    euresFlagCodes:[],otherBenefitsCodes:[],requiredLanguages:[],minNumberPost:null,
    sessionId:'agrodias-'+randomUUID(),userPreferredLanguage:'es',requestLanguage:'es'
  };
}
async function fetchPage(region,page,fetchImpl=fetch){
  const payload=requestBody(region.code,page);
  let lastError;
  for(let attempt=0;attempt<2;attempt++){
    try{
      // Fetch follows HTTP 307/308 redirects and replays the POST body.
      const response=await fetchImpl(ENDPOINT,{
        method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','Accept-Language':'es-ES,es;q=0.9,en;q=0.8','Origin':'https://eures.europa.eu','Referer':'https://eures.europa.eu/','User-Agent':'Mozilla/5.0 (compatible; AgroDiasPublicJobs/1.0)'},
        body:JSON.stringify(payload),redirect:'follow',signal:AbortSignal.timeout(12000)
      });
      const responseText=await response.text();
      if(!response.ok)throw new Error('HTTP '+response.status+' at '+(response.url||ENDPOINT)+': '+responseText.slice(0,180));
      const finalHost=new URL(response.url||ENDPOINT).hostname.toLowerCase();
      if(!(finalHost==='europa.eu'||finalHost.endsWith('.europa.eu')))throw new Error('Untrusted EURES redirect host: '+finalHost);
      const data=JSON.parse(responseText);
      if(!data||!Array.isArray(data.jvs))throw new Error('EURES response has no jvs array');
      return data.jvs;
    }catch(error){
      lastError=error;
      if(attempt<1)await new Promise(resolve=>setTimeout(resolve,500));
    }
  }
  throw lastError||new Error('EURES request failed');
}
export async function fetchEuresRegion(region,now=new Date(),fetchImpl=fetch){
  const jobs=[];
  for(let page=1;page<=MAX_PAGES;page++){
    const vacancies=await fetchPage(region,page,fetchImpl);
    if(!vacancies.length)break;
    for(const item of vacancies){
      const title=String(item?.title||'').replace(/\s+/g,' ').trim();
      const id=String(item?.id||'').trim();
      if(!title||!id)continue;
      const created=Number(item.creationDate);
      const published=Number.isFinite(created)&&created>0?new Date(created).toISOString():'';
      jobs.push({
        title:title.slice(0,240),description:stripHtml(item.description).slice(0,1200),
        url:'https://europa.eu/eures/portal/jv-se/jv-details/'+encodeURIComponent(id)+'?lang=es',
        sector:'EURES — '+region.name,published,deadline:'',province_hits:provinceHitsOf(item),
        checked_at:now.toISOString(),availability:'eures_current_listing',source:SOURCE_LABEL
      });
    }
    if(vacancies.length<PAGE_SIZE)break;
  }
  return jobs;
}
export function mergeEuresResults(source,results,now=new Date()){
  if(!source||!Array.isArray(source.jobs))throw new TypeError('Source cache has no jobs array');
  if(!Array.isArray(results))throw new TypeError('EURES results must be an array');
  const relevant=results.filter(item=>item&&REGIONS.some(region=>region.sector===item.region?.sector));
  const successful=new Set(relevant.filter(item=>!item.error).map(item=>item.region.sector));
  const errors=new Map(relevant.filter(item=>item.error).map(item=>[item.region.sector,{
    sector:item.region.sector,error:item.error.name||'Error',detail:String(item.error.message||item.error).slice(0,180)
  }]));
  const jobs=[...source.jobs];
  const seen=new Set(jobs.map(job=>job?.url).filter(Boolean));
  let accepted=0;
  for(const result of relevant){
    if(result.error)continue;
    for(const job of result.jobs||[]){
      if(!job?.url||seen.has(job.url))continue;
      seen.add(job.url);jobs.push(job);accepted++;
    }
  }
  const retainedErrors=(Array.isArray(source.source_errors)?source.source_errors:[])
    .filter(item=>!successful.has(String(item?.sector||'')));
  const mergedErrors=[...retainedErrors.filter(item=>!errors.has(String(item?.sector||''))),...errors.values()];
  const successfulCount=successful.size;
  const supplemental=(Array.isArray(source.supplemental_sources)?source.supplemental_sources:[])
    .filter(item=>item?.name!=='EURES regional and national direct fallback');
  supplemental.push({
    name:'EURES regional and national direct fallback',status:successfulCount?'success':'partial',
    records_received:relevant.filter(item=>!item.error).reduce((sum,item)=>sum+(item.jobs?.length||0),0),
    recent_records_accepted:accepted,job_source_label:SOURCE_LABEL,checked_at:now.toISOString(),
    geographic_scope:'España · 19 comunidades y ciudades autónomas + búsqueda nacional'
  });
  return {
    ...source,jobs,source_errors:mergedErrors,
    successful_sources:(Number(source.successful_sources)||0)+successfulCount,
    supplemental_sources:supplemental
  };
}
async function main(){
  const [input,output]=process.argv.slice(2);
  if(!input||!output)throw new Error('Usage: node merge-eures-direct.mjs input.json output.json');
  const source=JSON.parse(fs.readFileSync(input,'utf8'));
  const failed=new Set((Array.isArray(source.source_errors)?source.source_errors:[]).map(x=>x.sector));
  const regions=REGIONS.filter(region=>failed.has(region.sector));
  if(!regions.length){
    fs.writeFileSync(output,JSON.stringify(source),'utf8');
    console.log('EURES direct fallback skipped: no failed EURES regions in source cache');
    return;
  }
  const results=new Array(regions.length);let next=0;
  const workers=Array.from({length:5},async()=>{
    while(true){
      const index=next++;if(index>=regions.length)return;
      const region=regions[index];
      try{results[index]={region,jobs:await fetchEuresRegion(region,new Date())};}
      catch(error){results[index]={region,error};}
    }
  });
  await Promise.all(workers);
  const merged=mergeEuresResults(source,results,new Date());
  fs.writeFileSync(output,JSON.stringify(merged),'utf8');
  const ok=results.filter(item=>!item.error).length;
  console.log('EURES direct fallback: '+ok+'/'+regions.length+' regions, '+merged.jobs.length+' total cache candidates');
  for(const item of results.filter(x=>x.error))console.log('EURES FALLBACK ERROR '+item.region.name+': '+String(item.error.message||item.error).slice(0,180));
}
if(import.meta.url===new URL(process.argv[1],'file:').href)main().catch(error=>{console.error(error);process.exit(1);});
