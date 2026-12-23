import fs from 'node:fs';

const ENDPOINT = 'https://feinaactiva.gencat.cat/api/offers/offers-xml';
const SOURCE_NAME = 'SOC Feina Activa (Cataluña)';
const SOURCE_LABEL = 'SOC / Feina Activa';
const PROVINCES = new Map([
  ['barcelona','Barcelona'],['girona','Girona'],['gerona','Girona'],
  ['lleida','Lleida'],['lerida','Lleida'],['tarragona','Tarragona']
]);
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
function decodeXml(value) {
  const named = { amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ' };
  return String(value ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, entity) => {
    if (entity[0] === '#') {
      const hex = entity[1]?.toLowerCase() === 'x';
      const n = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return named[entity.toLowerCase()] ?? whole;
  });
}
function tagValue(xml, tag) {
  const match = xml.match(new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)</' + tag + '>', 'i'));
  if (!match) return '';
  return decodeXml(match[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}
function parseDate(raw) {
  const match = String(raw ?? '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const iso = match[3] + '-' + match[2] + '-' + match[1];
  const date = new Date(iso + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === iso ? iso : '';
}
export function mapFeinaActivaXml(xml, now = new Date(), maxAgeDays = 30) {
  if (typeof xml !== 'string' || !/<ofertes\b/i.test(xml)) throw new TypeError('SOC XML feed has an unexpected root element');
  const cutoff = new Date(now.getTime() - maxAgeDays * 86400000).toISOString().slice(0,10);
  const today = now.toISOString().slice(0,10);
  const seen = new Set();
  const jobs = [];
  const ads = [...xml.matchAll(/<ad\b[^>]*>([\s\S]*?)<\/ad>/gi)];
  for (const match of ads) {
    const row = match[1];
    const id = tagValue(row, 'id');
    const title = tagValue(row, 'title');
    const rawDate = tagValue(row, 'date');
    const published = parseDate(rawDate);
    const province = PROVINCES.get(normalize(tagValue(row, 'region')));
    const url = tagValue(row, 'url');
    const status = tagValue(row, 'status').toUpperCase();
    if (!/^FA\d{6,}$/.test(id) || !title || !published || published < cutoff || published > today || !province || status !== 'PUBLISHED') continue;
    let parsed;
    try { parsed = new URL(url); } catch { continue; }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'feinaactiva.gencat.cat' || !/^\/search\/offers\/detail\/FA\d{6,}$/.test(parsed.pathname)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    const city = tagValue(row, 'city');
    const company = tagValue(row, 'company');
    const content = tagValue(row, 'content');
    const contract = tagValue(row, 'contract');
    const hours = tagValue(row, 'workingHours');
    const description = [city ? 'Localidad: ' + city : '', company ? 'Empresa: ' + company : '', content, contract ? 'Contrato: ' + contract : '', hours ? 'Jornada: ' + hours : ''].filter(Boolean).join(' — ').slice(0,1200);
    jobs.push({
      title: title.slice(0,240), description, city, municipality: city, location: city, url: parsed.href,
      sector: 'SOC — Cataluña', published: published + 'T12:00:00.000Z',
      deadline: '', province_hits: [province], checked_at: now.toISOString(),
      availability: 'source_listed_not_confirmed', source: SOURCE_LABEL
    });
  }
  return jobs;
}
export function mergeFeinaActivaData(source, xml, now = new Date()) {
  if (!source || !Array.isArray(source.jobs)) throw new TypeError('Input cache has no jobs array');
  const jobs = mapFeinaActivaXml(xml, now);
  const merged = { ...source, jobs: [...source.jobs, ...jobs] };
  merged.source_count = (Number(source.source_count) || 0) + 1;
  merged.successful_sources = (Number(source.successful_sources) || 0) + 1;
  merged.source_errors = (Array.isArray(source.source_errors) ? source.source_errors : []).filter(item => item.sector !== SOURCE_NAME);
  merged.supplemental_sources = [...(Array.isArray(source.supplemental_sources) ? source.supplemental_sources.filter(item => item.name !== SOURCE_NAME) : []), {
    name: SOURCE_NAME, status: 'success', records_received: [...xml.matchAll(/<ad\b/gi)].length,
    recent_records_accepted: jobs.length, job_source_label: SOURCE_LABEL,
    checked_at: now.toISOString(), update_frequency: 'daily',
    geographic_scope: 'Cataluña (Barcelona, Girona, Lleida, Tarragona)'
  }];
  return merged;
}
async function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error('Usage: node merge-feina-activa.mjs input.json output.json');
  const source = JSON.parse(fs.readFileSync(input, 'utf8'));
  const now = new Date();
  try {
    const response = await fetch(ENDPOINT, { headers: { Accept: 'application/xml,text/xml' }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const xml = await response.text();
    const merged = mergeFeinaActivaData(source, xml, now);
    fs.writeFileSync(output, JSON.stringify(merged), 'utf8');
    console.log('SOC Feina Activa source OK: ' + merged.supplemental_sources.at(-1).recent_records_accepted + ' recent listings from Cataluña');
  } catch (error) {
    const failed = { ...source };
    failed.source_count = (Number(source.source_count) || 0) + 1;
    failed.source_errors = [...(Array.isArray(source.source_errors) ? source.source_errors : []).filter(item => item.sector !== SOURCE_NAME), {
      sector: SOURCE_NAME, error: error.name || 'Error', detail: String(error.message || error).slice(0,180)
    }];
    failed.supplemental_sources = [...(Array.isArray(source.supplemental_sources) ? source.supplemental_sources.filter(item => item.name !== SOURCE_NAME) : []), {
      name: SOURCE_NAME, status: 'error', checked_at: now.toISOString(),
      geographic_scope: 'Cataluña (Barcelona, Girona, Lleida, Tarragona)'
    }];
    fs.writeFileSync(output, JSON.stringify(failed), 'utf8');
    console.error('SOC Feina Activa failed; previous cache preserved: ' + String(error.message || error));
  }
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) await main();
