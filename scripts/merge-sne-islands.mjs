import fs from 'node:fs';

const BASE = 'https://www.sistemanacionalempleo.es';
const SOURCE_LABEL = 'Sistema Nacional de Empleo (SNE)';
function makeProvinceMap(entries) {
  return new Map(entries.flatMap(([canonical, aliases = []]) => [canonical, ...aliases].map(name => [normalize(name), canonical])));
}
export const REGIONS = [
  { code: '01', name: 'Andalucía', provinces: [['Almería',['Almeria']],['Cádiz',['Cadiz']],['Córdoba',['Cordoba']],['Granada',[]],['Huelva',[]],['Jaén',['Jaen']],['Málaga',['Malaga']],['Sevilla',[]]] },
  { code: '02', name: 'Aragón', provinces: [['Huesca',[]],['Teruel',[]],['Zaragoza',[]]] },
  { code: '03', name: 'Asturias', provinces: [['Asturias',['Principado de Asturias']]] },
  { code: '04', name: 'Illes Balears', provinces: [['Illes Balears',['Balears (Illes)','Balears Illes']]] },
  { code: '05', name: 'Canarias', provinces: [['Las Palmas',['Palmas (Las)','Palmas Las']],['Santa Cruz de Tenerife',[]]] },
  { code: '06', name: 'Cantabria', provinces: [['Cantabria',[]]] },
  { code: '07', name: 'Castilla-La Mancha', provinces: [['Albacete',[]],['Ciudad Real',[]],['Cuenca',[]],['Guadalajara',[]],['Toledo',[]]] },
  { code: '08', name: 'Castilla y León', provinces: [['Ávila',['Avila']],['Burgos',[]],['León',['Leon']],['Palencia',[]],['Salamanca',[]],['Segovia',[]],['Soria',[]],['Valladolid',[]],['Zamora',[]]] },
  { code: '09', name: 'Cataluña', provinces: [['Barcelona',[]],['Girona',['Gerona']],['Lleida',['Lerida']],['Tarragona',[]]] },
  { code: '10', name: 'Comunidad Valenciana', provinces: [['Alicante',['Alacant']],['Castellón',['Castello']],['Valencia',['València']]] },
  { code: '11', name: 'Extremadura', provinces: [['Badajoz',[]],['Cáceres',['Caceres']]] },
  { code: '12', name: 'Galicia', provinces: [['A Coruña',['Coruña (A)','Coruna A']],['Lugo',[]],['Ourense',['Orense']],['Pontevedra',[]]] },
  { code: '13', name: 'Comunidad de Madrid', provinces: [['Madrid',[]]] },
  { code: '14', name: 'Región de Murcia', provinces: [['Murcia',[]]] },
  { code: '15', name: 'Comunidad Foral de Navarra', provinces: [['Navarra',['Nafarroa']]] },
  { code: '16', name: 'País Vasco', provinces: [['Álava',['Araba','Araba/Álava']],['Bizkaia',['Vizcaya']],['Gipuzkoa',['Guipúzcoa','Guipuzcoa']]] },
  { code: '17', name: 'La Rioja', provinces: [['La Rioja',['Rioja (La)','Rioja La']]] },
  { code: '18', name: 'Ceuta', provinces: [['Ceuta',[]]] },
  { code: '19', name: 'Melilla', provinces: [['Melilla',[]]] }
].map(region => ({ ...region, provinceMap: makeProvinceMap(region.provinces), sector: 'SNE — ' + region.name }));
const MAX_PER_REGION = 20;
const MAX_AGE_DAYS = 30;

export async function mapWithConcurrency(items, limit, worker) {
  if (!Array.isArray(items) || !Number.isInteger(limit) || limit < 1 || typeof worker !== 'function') {
    throw new TypeError('mapWithConcurrency expects an array, a positive integer limit and a worker function');
  }
  const results = new Array(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

export function makeSkippedSNEResults(reason = 'SNE portal preflight failed; regional requests skipped', status = 'unavailable') {
  return REGIONS.map(region => ({ region, jobs: [], recordsReceived: 0, detailFailures: 0, skipped: true, skipStatus: status, skipReason: reason }));
}
const USER_AGENT = 'AgroDiasPublicJobs/1.0 (+https://agrodias.onrender.com)';

function decodeEntities(value) {
  const named = { nbsp:' ', amp:'&', quot:'"', apos:"'", lt:'<', gt:'>', aacute:'á', eacute:'é', iacute:'í', oacute:'ó', uacute:'ú', ntilde:'ñ', uuml:'ü', Aacute:'Á', Eacute:'É', Iacute:'Í', Oacute:'Ó', Uacute:'Ú', Ntilde:'Ñ', Uuml:'Ü', iquest:'¿', iexcl:'¡', euro:'€', ordm:'º', ordf:'ª', copy:'©' };
  return String(value ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, entity) => {
    if (entity[0] === '#') {
      const hex = entity[1]?.toLowerCase() === 'x';
      const number = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(number) ? String.fromCodePoint(number) : whole;
    }
    return named[entity] ?? named[entity.toLowerCase()] ?? whole;
  });
}
export function stripSNEHtml(html) {
  return decodeEntities(String(html ?? '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/tr|\/li|\/h[1-6])\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
  ).replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}
function isoDate(raw) {
  const match = String(raw ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const [, dd, mm, yyyy] = match;
  const iso = yyyy + '-' + mm + '-' + dd;
  const date = new Date(iso + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : '';
}
function field(text, label, nextLabels) {
  const stop = nextLabels.join('|');
  const match = text.match(new RegExp(label + '\\s*([\\s\\S]*?)(?=\\s+(?:' + stop + ')|$)', 'i'));
  return match?.[1]?.trim() || '';
}
export function parseSNEOfferHtml(html, region, now = new Date()) {
  const text = stripSNEHtml(html);
  const id = text.match(/Datos de la oferta n[uú]mero:\s*(\d+)/i)?.[1] || '';
  const startRaw = text.match(/Fecha de inicio:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1] || '';
  const endRaw = text.match(/Fecha de fin:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1] || '';
  const provinceRaw = text.match(/Provincia:\s*(.*?)\s+Descripci[oó]n\b/i)?.[1] || '';
  const title = text.match(/Provincia:\s*.*?\s+Descripci[oó]n\s+(.*?)\s+Datos\s+Localidad de Ubicaci[oó]n del Puesto:/i)?.[1]?.trim() || '';
  const location = field(text, 'Localidad de Ubicación del Puesto:', ['Duración del contrato:', 'Datos adicionales', 'Datos de contacto', 'Requerimientos']);
  const locality = String(location || '').split('(')[0].trim();
  const details = field(text, 'Datos adicionales', ['Datos de contacto', 'Requerimientos']);
  const start = isoDate(startRaw);
  const end = isoDate(endRaw);
  const province = region.provinceMap.get(normalize(provinceRaw));
  if (!/^\d{12}$/.test(id) || !title || !start || !end || !province) return null;
  const today = now.toISOString().slice(0, 10);
  const cutoff = new Date(now.getTime() - MAX_AGE_DAYS * 86400000).toISOString().slice(0, 10);
  if (start < cutoff || start > today || end < today) return null;
  const ca = id.slice(0, 2);
  if (ca !== region.code) return null;
  const stableUrl = BASE + '/OfertaDifusionWEB/detalleOferta.do?modo=inicio&id=' + encodeURIComponent(id) + '&CA=' + region.code;
  const description = [location ? 'Localidad: ' + location : '', details].filter(Boolean).join(' — ').slice(0, 1400);
  return {
    id,
    title: title.slice(0, 240),
    description,
    city: locality,
    municipality: locality,
    location: locality,
    url: stableUrl,
    sector: region.sector,
    published: start + 'T12:00:00.000Z',
    deadline: end + 'T23:59:59.000Z',
    province_hits: [province],
    checked_at: now.toISOString(),
    availability: 'source_listed_not_confirmed',
    source: region.sector
  };
}
async function request(url, options = {}, timeout = 25000) {
  const response = await fetch(url, { ...options, headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html,application/xhtml+xml', ...(options.headers || {}) }, signal: AbortSignal.timeout(timeout) });
  const html = new TextDecoder('iso-8859-1').decode(await response.arrayBuffer());
  if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + new URL(url).pathname);
  return { response, html };
}
function getAttr(source, name) {
  return source.match(new RegExp("\\b" + name + "\\s*=\\s*(['\\x22])(.*?)\\1", "i"))?.[2] || '';
}
async function fetchRegion(region, now) {
  let stage = 'GET search page';
  try {
  const pageUrl = BASE + '/OfertaDifusionWEB/busquedaOfertas.do?CA=' + region.code + '&modo=inicio';
  const page = await request(pageUrl);
  const forms = [...page.html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)];
  const form = forms.find(match => /busquedaOfertasForm/i.test(match[1]));
  if (!form) throw new Error('SNE search form not found for CA=' + region.code);
  const inputs = [...form[2].matchAll(/<(?:input|select|textarea)\b([^>]*)>/gi)].map(match => {
    const attrs = match[1];
    return { name: getAttr(attrs, 'name'), value: getAttr(attrs, 'value') };
  }).filter(item => item.name);
  const value = name => inputs.find(item => item.name === name)?.value || '';
  const action = getAttr(form[1], 'action') || '/OfertaDifusionWEB/busquedaOfertas.do?modo=continuar';
  const actionUrl = new URL(action, pageUrl);
  const body = new URLSearchParams({ idFlujo: value('idFlujo'), CA: value('CA') || region.code, palabraBusqueda: '', sectorProfesional: '', botonNavegacion: 'Enviar' });
  const cookie = (page.response.headers.get('set-cookie') || '').split(';')[0];
  stage = 'POST all-offers form';
  const posted = await request(actionUrl.href, {
    method: 'POST',
    body,
    redirect: 'follow',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Referer: pageUrl, ...(cookie ? { Cookie: cookie } : {}) }
  }, 30000);
  const links = [...posted.html.matchAll(/href\s*=\s*["']([^"']*detalleOferta\.do[^"']*)["']/gi)].map(match => match[1].replace(/&amp;/g, '&'));
  const unique = [];
  const seen = new Set();
  for (const href of links) {
    let parsed;
    try { parsed = new URL(href, BASE); } catch { continue; }
    const id = parsed.searchParams.get('id') || '';
    if (!/^\d{12}$/.test(id) || id.slice(0, 2) !== region.code || seen.has(id)) continue;
    seen.add(id);
    unique.push(id);
    if (unique.length >= MAX_PER_REGION) break;
  }
  if (!unique.length) throw new Error('SNE search returned no valid offer detail links for CA=' + region.code);
  const jobs = [];
  let detailFailures = 0;
  for (let i = 0; i < unique.length; i += 4) {
    const batch = unique.slice(i, i + 4);
    const results = await Promise.all(batch.map(async id => {
      const detailUrl = BASE + '/OfertaDifusionWEB/detalleOferta.do?modo=inicio&id=' + encodeURIComponent(id) + '&CA=' + region.code;
      try {
        const detail = await request(detailUrl, { headers: { Referer: pageUrl } });
        const job = parseSNEOfferHtml(detail.html, region, now);
        return job;
      } catch (error) {
        detailFailures++;
        console.warn('SNE detail failed ' + id + ': ' + String(error.message || error).slice(0, 140));
        return null;
      }
    }));
    jobs.push(...results.filter(Boolean));
  }
  return { jobs, recordsReceived: unique.length, detailFailures };
  } catch (error) {
    const cause = error?.cause?.code ? ' (' + error.cause.code + ')' : '';
    throw new Error(stage + ': ' + String(error.message || error).slice(0, 140) + cause);
  }
}
function previousJobsForRegion(previousCache, region, now = new Date()) {
  const cutoff = new Date(now.getTime() - MAX_AGE_DAYS * 86400000).getTime();
  const today = now.toISOString().slice(0, 10);
  const fallbackWithoutDeadlineCutoff = new Date(now.getTime() - 2 * 86400000).getTime();
  return (Array.isArray(previousCache?.jobs) ? previousCache.jobs : []).flatMap(job => {
    if (job?.s !== region.sector || !Array.isArray(job.p) || !job.p.some(p => region.provinceMap.has(normalize(p)))) return [];
    const id = String(job.u || '').match(/[?&]id=(\d+)/)?.[1] || '';
    if (!id || id.slice(0, 2) !== region.code) return [];
    const published = Date.parse(job.date || '');
    if (!Number.isFinite(published) || published < cutoff || published > now.getTime() + 86400000) return [];
    const deadlineRaw = String(job.end || '').trim();
    if (deadlineRaw) {
      const deadline = Date.parse(deadlineRaw);
      if (!Number.isFinite(deadline) || new Date(deadline).toISOString().slice(0, 10) < today) return [];
    } else if (published < fallbackWithoutDeadlineCutoff) {
      return [];
    }
    const province = job.p.find(p => region.provinceMap.has(normalize(p)));
    return [{
      id,
      title: String(job.t || '').slice(0, 240),
      description: String(job.d || '').slice(0, 1400),
      city: String(job.city || ''),
      municipality: String(job.municipality || ''),
      location: String(job.location || ''),
      url: String(job.u),
      sector: region.sector,
      published: job.date,
      deadline: deadlineRaw,
      province_hits: [region.provinceMap.get(normalize(province))],
      checked_at: now.toISOString(),
      availability: 'source_listed_not_confirmed',
      source: region.sector
    }];
  }).filter(job => job.title && job.url);
}
export function mergeSNEIslandData(source, results, now = new Date(), previousCache = { jobs: [] }) {
  if (!source || !Array.isArray(source.jobs)) throw new TypeError('Primary cache has no jobs array');
  const jobs = [...source.jobs];
  const existing = new Set(jobs.map(job => String(job.url || '').match(/[?&]id=(\d+)/)?.[1]).filter(Boolean));
  const metas = [];
  const errors = [...(Array.isArray(source.source_errors) ? source.source_errors : []).filter(item => !String(item.sector || '').startsWith('SNE — '))];
  let successCount = 0;
  for (const item of results) {
    const region = item.region;
    const freshJobs = item.jobs || [];
    const fallbackJobs = (item.error || item.skipped || item.detailFailures) ? previousJobsForRegion(previousCache, region, now) : [];
    const combined = [...freshJobs, ...fallbackJobs];
    const accepted = combined.filter(job => {
      if (existing.has(job.id)) return false;
      existing.add(job.id);
      return true;
    });
    jobs.push(...accepted);
    if (!item.error && item.recordsReceived > 0) successCount++;
    if (item.error && !item.skipped) errors.push({ sector: 'SNE — ' + region.name, error: 'SourceError', detail: String(item.error).slice(0, 180) });
    metas.push({
      name: 'SNE — ' + region.name,
      status: item.skipped ? (item.skipStatus || 'unavailable') : item.error ? (accepted.length ? 'stale_fallback' : 'error') : item.detailFailures ? (fallbackJobs.length ? 'partial_with_fallback' : 'partial') : freshJobs.length ? 'success' : 'no_recent_offers',
      ...(item.skipped ? { detail: String(item.skipReason || 'Regional requests skipped').slice(0, 180) } : {}),
      records_received: Number(item.recordsReceived) || 0,
      valid_recent_records: freshJobs.length,
      recent_records_accepted: accepted.length,
      stale_records_reused: accepted.filter(job => fallbackJobs.some(old => old.id === job.id)).length,
      detail_failures: Number(item.detailFailures) || 0,
      job_source_label: region.sector,
      checked_at: now.toISOString(),
      update_frequency: '6-hourly',
      geographic_scope: region.name,
      listing_method: 'Official SNE search results and individual offer pages; newest ' + MAX_PER_REGION + ' unique offers'
    });
  }
  const oldMeta = Array.isArray(source.supplemental_sources) ? source.supplemental_sources.filter(meta => !String(meta.name || '').startsWith('SNE — ')) : [];
  return {
    ...source,
    jobs,
    source_count: (Number(source.source_count) || 0) + results.length,
    successful_sources: (Number(source.successful_sources) || 0) + successCount,
    source_errors: errors,
    supplemental_sources: [...oldMeta, ...metas]
  };
}
async function main() {
  const [input, output, previousPath] = process.argv.slice(2);
  if (!input || !output) throw new Error('Usage: node merge-sne-islands.mjs input.json output.json [previous-cache.json]');
  const source = JSON.parse(fs.readFileSync(input, 'utf8'));
  let previousCache = { jobs: [] };
  if (previousPath && fs.existsSync(previousPath)) { try { previousCache = JSON.parse(fs.readFileSync(previousPath, 'utf8')); } catch { previousCache = { jobs: [] }; } }
  const now = new Date();
  const results = [];
  if (process.env.SNE_SKIP_FETCH === 'true') {
    const reason = process.env.SNE_SKIP_REASON === 'maintenance'
      ? 'Official SNE portal reports scheduled maintenance; regional requests skipped'
      : 'SNE portal preflight unavailable; regional requests skipped';
    const status = process.env.SNE_SKIP_REASON === 'maintenance' ? 'maintenance' : 'unavailable';
    results.push(...makeSkippedSNEResults(reason, status));
    console.warn(reason + '; skipped 19 regional requests and will use only eligible previous-cache fallback records');
  } else {
    // Query four regions concurrently: one slow region must not delay every other region.
    const regionalResults = await mapWithConcurrency(REGIONS, 4, async region => {
      try { return { region, ...(await fetchRegion(region, now)) }; }
      catch (error) { return { region, jobs: [], recordsReceived: 0, detailFailures: 0, error: String(error.message || error).slice(0, 180) }; }
    });
    results.push(...regionalResults);
  }
  const merged = mergeSNEIslandData(source, results, now, previousCache);
  fs.writeFileSync(output, JSON.stringify(merged), 'utf8');
  for (const item of results) console.log('SNE ' + item.region.name + ': ' + (item.skipped ? 'SKIPPED ' + item.skipStatus + ' — ' + item.skipReason : item.error ? 'ERROR ' + item.error : item.jobs.length + '/' + item.recordsReceived + ' recent offers; detail failures ' + item.detailFailures));
  if (!results.some(item => item.jobs.length)) console.warn('SNE yielded no accepted offers; primary cache remains intact');
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) await main();
