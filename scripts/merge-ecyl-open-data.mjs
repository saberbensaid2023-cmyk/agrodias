import fs from 'node:fs';

const ENDPOINT = 'https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/ofertas-de-empleo/records';
const SOURCE_NAME = 'ECYL Castilla y León (datos abiertos)';
const PROVINCES = new Map([
  ['avila','Ávila'],['burgos','Burgos'],['leon','León'],['palencia','Palencia'],
  ['salamanca','Salamanca'],['segovia','Segovia'],['soria','Soria'],
  ['valladolid','Valladolid'],['zamora','Zamora']
]);
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const stripHtml = value => String(value ?? '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/\s+/g, ' ').trim();

export function mapEcylRecords(records, now = new Date(), maxAgeDays = 30) {
  if (!Array.isArray(records)) throw new TypeError('ECYL API response has no results array');
  const cutoff = now.getTime() - maxAgeDays * 86400000;
  const seen = new Set();
  const jobs = [];
  for (const item of records) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.titulo ?? '').trim();
    const province = PROVINCES.get(normalize(item.provincia));
    const localityRaw = String(item.localidad ?? item.municipio ?? '').trim();
    const locality = /^\d+$/.test(localityRaw) ? '' : localityRaw;
    const rawDate = String(item.fecha_publicacion ?? '').trim();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? new Date(rawDate + 'T12:00:00Z') : new Date(NaN);
    const url = String(item.enlace_al_contenido ?? '').trim();
    if (!title || !province || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== rawDate || date.getTime() < cutoff || date.getTime() > now.getTime() + 86400000) continue;
    let parsed;
    try { parsed = new URL(url); } catch { continue; }
    if (parsed.protocol !== 'https:' || !['datosabiertos.jcyl.es','empleo.jcyl.es'].includes(parsed.hostname)) continue;
    const key = String(item.identificador || parsed.href);
    if (seen.has(key)) continue;
    seen.add(key);
    jobs.push({
      title: title.slice(0, 240),
      description: stripHtml(item.descripcion).slice(0, 1200),
      city: locality,
      municipality: locality,
      location: locality,
      url: parsed.href,
      sector: 'ECYL — Castilla y León',
      published: date.toISOString(),
      deadline: '',
      province_hits: [province],
      checked_at: now.toISOString(),
      availability: 'source_listed_not_confirmed',
      source: 'ECYL / Datos Abiertos de Castilla y León'
    });
  }
  return jobs;
}

export function mergeEcylData(source, apiPayload, now = new Date()) {
  if (!source || !Array.isArray(source.jobs)) throw new TypeError('Primary cache has no jobs array');
  if (!apiPayload || !Array.isArray(apiPayload.results)) throw new TypeError('ECYL response has no results array');
  const ecylJobs = mapEcylRecords(apiPayload.results, now);
  const merged = { ...source, jobs: [...source.jobs, ...ecylJobs] };
  merged.source_count = (Number(source.source_count) || 0) + 1;
  merged.successful_sources = (Number(source.successful_sources) || 0) + 1;
  merged.source_errors = (Array.isArray(source.source_errors) ? source.source_errors : []).filter(error => error.sector !== SOURCE_NAME);
  merged.supplemental_sources = [...(Array.isArray(source.supplemental_sources) ? source.supplemental_sources.filter(s => s.name !== SOURCE_NAME) : []), {
    name: SOURCE_NAME,
    status: 'success',
    records_received: apiPayload.results.length,
    recent_records_accepted: ecylJobs.length,
    job_source_label: 'ECYL / Datos Abiertos de Castilla y León',
    checked_at: now.toISOString(),
    update_frequency: 'monthly',
    geographic_scope: 'Castilla y León'
  }];
  return merged;
}

async function fetchEcylRecords(now) {
  const all = [];
  const limit = 100;
  const cutoff = now.getTime() - 30 * 86400000;
  for (let offset = 0; offset < 2000; offset += limit) {
    const url = new URL(ENDPOINT);
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('offset', String(offset));
    url.searchParams.set('order_by', 'fecha_publicacion desc');
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const payload = await response.json();
    if (!Array.isArray(payload.results)) throw new Error('ECYL response schema changed: missing results');
    all.push(...payload.results);
    if (payload.results.length < limit) break;
    const lastDate = Date.parse(String(payload.results.at(-1)?.fecha_publicacion || '') + 'T12:00:00Z');
    if (Number.isFinite(lastDate) && lastDate < cutoff) break;
  }
  return { results: all };
}

async function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error('Usage: node merge-ecyl-open-data.mjs input.json output.json');
  const source = JSON.parse(fs.readFileSync(input, 'utf8'));
  const now = new Date();
  try {
    const payload = await fetchEcylRecords(now);
    const merged = mergeEcylData(source, payload, now);
    fs.writeFileSync(output, JSON.stringify(merged), 'utf8');
    console.log('ECYL source OK: ' + merged.supplemental_sources.at(-1).recent_records_accepted + ' recent listings from Castilla y León');
  } catch (error) {
    const failed = { ...source };
    failed.source_count = (Number(source.source_count) || 0) + 1;
    failed.source_errors = [...(Array.isArray(source.source_errors) ? source.source_errors : []).filter(item => item.sector !== SOURCE_NAME), {
      sector: SOURCE_NAME,
      error: error.name || 'Error',
      detail: String(error.message || error).slice(0, 180)
    }];
    failed.supplemental_sources = [...(Array.isArray(source.supplemental_sources) ? source.supplemental_sources.filter(s => s.name !== SOURCE_NAME) : []), {
      name: SOURCE_NAME, status: 'error', checked_at: now.toISOString(), geographic_scope: 'Castilla y León'
    }];
    fs.writeFileSync(output, JSON.stringify(failed), 'utf8');
    console.error('ECYL source failed; primary cache preserved: ' + String(error.message || error));
  }
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) await main();
