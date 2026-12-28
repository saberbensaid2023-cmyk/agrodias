import fs from 'node:fs';
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node compact-jobs-cache.mjs input.json output.json');
const source = JSON.parse(fs.readFileSync(input, 'utf8'));
if (!source || !Array.isArray(source.jobs)) throw new Error('Source cache has no jobs array');
const maxAgeDays = Number(source.max_age_days) > 0 ? Math.min(Number(source.max_age_days), 30) : 30;
const cutoff = Date.now() - maxAgeDays * 86400000;
const seen = new Set();
function selectCoverageBalancedJobs(candidates, limit) {
  const ordered = [...candidates].sort((a, b) => Date.parse(b.published || 0) - Date.parse(a.published || 0));
  const selected = [];
  const seen = new Set();
  const provinceCounts = new Map();
  const sourceCounts = new Map();
  const keyOf = job => job.url || (job.title + '|' + job.sector);
  const jobSource = job => String(job.source || 'Unknown source').trim() || 'Unknown source';
  const jobProvinces = job => [...new Set((Array.isArray(job.province_hits) ? job.province_hits : [])
    .filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()))];
  const add = job => {
    const key = keyOf(job);
    if (seen.has(key) || selected.length >= limit) return;
    seen.add(key);
    selected.push(job);
    for (const province of jobProvinces(job)) {
      provinceCounts.set(province, (provinceCounts.get(province) || 0) + 1);
    }
    const source = jobSource(job);
    sourceCounts.set(source, (sourceCounts.get(source) || 0) + 1);
  };
  const provinces = [...new Set(ordered.flatMap(job => jobProvinces(job)))]
    .sort((a, b) => a.localeCompare(b, 'es'));
  // Reserve recent listings per province and per source before filling by national recency.
  // Caps prevent one high-volume province or feed from dominating the national list.
  const minimumPerProvince = 10;
  const maximumPerProvince = 50;
  const minimumPerSource = 10;
  const maximumPerSource = 500;
  const addIfBalanced = job => {
    const jobAreas = jobProvinces(job);
    if ((sourceCounts.get(jobSource(job)) || 0) >= maximumPerSource) return;
    if (jobAreas.some(province => (provinceCounts.get(province) || 0) >= maximumPerProvince)) return;
    add(job);
  };
  for (let round = 0; round < minimumPerProvince && selected.length < limit; round++) {
    for (const province of provinces) {
      if ((provinceCounts.get(province) || 0) > round) continue;
      const candidate = ordered.find(job =>
        !seen.has(keyOf(job)) && jobProvinces(job).includes(province) &&
        (sourceCounts.get(jobSource(job)) || 0) < maximumPerSource &&
        !jobProvinces(job).some(area => (provinceCounts.get(area) || 0) >= maximumPerProvince)
      );
      if (candidate) addIfBalanced(candidate);
      if (selected.length >= limit) break;
    }
  }
  const sources = [...new Set(ordered.map(jobSource))].sort((a, b) => a.localeCompare(b, 'es'));
  for (let round = 0; round < minimumPerSource && selected.length < limit; round++) {
    for (const source of sources) {
      if ((sourceCounts.get(source) || 0) > round) continue;
      const candidate = ordered.find(job =>
        !seen.has(keyOf(job)) && jobSource(job) === source &&
        (sourceCounts.get(source) || 0) < maximumPerSource &&
        !jobProvinces(job).some(area => (provinceCounts.get(area) || 0) >= maximumPerProvince)
      );
      if (candidate) addIfBalanced(candidate);
      if (selected.length >= limit) break;
    }
  }
  for (const job of ordered) addIfBalanced(job);
  return selected;
}

const publishedDateOf = job => job.published || job.date || '';
const spainDateKey = value => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(value);
  const fields = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  return fields.year + '-' + fields.month + '-' + fields.day;
};
const todayInSpain = spainDateKey(new Date());
// Only accept an explicitly labelled locality from the source description.
// Never infer a municipality from a title, free-form sentence, or province name.
const normalizeLocality = value => String(value || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const explicitLocalityOf = (description, provinceHits = []) => {
  const text = String(description || '');
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const cleanCandidate = value => {
    let locality = String(value || '').replace(/\*{1,2}/g, '').replace(/['"“”]/g, '').replace(/\s+/g, ' ').replace(/[,. \t:;-]+$/g, '').trim();
    locality = locality
      .replace(/^(?:empresa|centro|residencia)\s+(?:situada|ubicada|localizada)\s+en\s+/i, '')
      .replace(/^(?:las\s+)?residencias\s+de\s+la\s+tercera\s+edad\s+de\s+/i, '')
      .replace(/^(?:centro\s+residencial|centro\s+de\s+salud|centro|residencia(?:\s+de\s+ancianos)?|empresa|planta\s+depuradora)\s+de\s+/i, '')
      .replace(/^(?:el municipio de|el municio de|la localidad de|la población de)\s+/i, '')
      .replace(/\s+capital$/i, '')
      .replace(/\s+(?:CONTRATO|JORNADA|HORARIO|FUNCIONES|REQUISITOS|DATOS DE CONTACTO|INCORPORACI[ÓO]N|INTERESADOS|PERSONAS INTERESADAS)\b[\s\S]*$/i, '')
      .trim();
    if (locality.length < 2 || /^(?:horario|m[aá]s informaci[oó]n|para m[aá]s informaci[oó]n|interesados|datos de contacto)\b/i.test(locality)) return '';
    if (/\b(?:proximidades|inmediaciones|entorno|varias localidades|varios municipios|varias provincias|alrededores|zona de|comarca de|pol[ií]gono(?: industrial)?|empresa|centro|residencias?|planta)\b|\s+y\s+|\s+o\s+/i.test(locality)) return '';
    if (/^(?:empresa|centro|residencia|planta)\s+de?$/i.test(locality)) return '';
    return locality.slice(0, 100);
  };
  const match = text.match(/(?:^|[\s.;])\*{0,2}(?:localidad|municipio|ubicaci[oó]n|localizaci[oó]n|lugar\s+de\s+trabajo)\*{0,2}\s*:\s*([\s\S]{2,140}?)(?=\s+\*{0,2}(?:REQUISITOS|SE OFRECE|FUNCIONES|CONDICIONES|PERFIL|CONTRATO|JORNADA|SALARIO|DATOS DE CONTACTO|HORARIO|TIPO DE CONTRATO|INCORPORACI[ÓO]N|EXPERIENCIA|TITULACI[ÓO]N|FORMACI[ÓO]N)\b|[.;\n\r—]|$)/i);
  if (match) {
    let locality = cleanCandidate(match[1]);
    const suffix = locality.match(/\s*\(([^()]*)\)\s*$/);
    if (suffix && provinceHits.some(province => normalize(province) === normalize(suffix[1]))) locality = locality.slice(0, suffix.index).trim();
    if (locality) return locality;
  }
  // Accept a source-stated municipality paired with its matching province.
  // "para" is allowed for job-location phrases, but multi-location offers are excluded.
  const provinceLocations = [...text.matchAll(/[\s\S]*\b(?:EN|PARA)\s+['"“]?([^.;()]{2,90}?)['"”]?\s*\(\s*([^()]{2,40})\s*\)/gi)]
    .filter(item => provinceHits.some(province => normalize(province) === normalize(item[2])));
  const provinceLocation = provinceLocations.at(-1);
  if (provinceLocation) {
    const tail = text.slice(provinceLocation.index + provinceLocation[0].length, provinceLocation.index + provinceLocation[0].length + 30);
    const locality = /^\s*(?:y|o)\s+/i.test(tail) ? '' : cleanCandidate(provinceLocation[1]);
    if (locality) return locality;
  }
  // Recognize explicit workplace statements, including a named municipality after
  // "el municipio de" / "la localidad de". Stop before the job duties or hiring verb.
  const stop = '(?:precisa|necesita|busca|requiere|para|con|incorporar|ofrece|solicita|dispone|cuenta|selecciona|seleccionan|contrata|contratar|incorporación|funciones|requisitos|horario|se ofrece|se requiere)';
  const located = text.match(new RegExp('\\b(?:ubicad[oa]s?|situad[oa]s?|localizad[oa]s?)\\s+en\\s+(?:(?:el|la)\\s+(?:municipio|municio|localidad|población)\\s+de\\s+)?([\\s\\S]{2,90}?)(?=\\s+' + stop + '\\b|[.;,\\n\\r]|$)', 'i'));
  if (located) {
    const locality = cleanCandidate(located[1]);
    if (locality) return locality;
  }
  // A direct "empresa/centro/residencia en [town]" construction is also explicit.
  const workplace = text.match(new RegExp('\\b(?:empresa|centro|residencia|establecimiento|oficina|almac[eé]n|f[aá]brica)\\s+(?:de\\s+[^.;,]{1,45}\\s+)?(?:ubicad[oa]s?\\s+)?en\\s+(?:(?:el|la)\\s+(?:municipio|municio|localidad)\\s+de\\s+)?([\\s\\S]{2,70}?)(?=\\s+' + stop + '\\b|[.;,\\n\\r]|$)', 'i'));
  if (workplace) {
    const locality = cleanCandidate(workplace[1]);
    if (locality) return locality;
  }
  return '';
};
const eligibleJobs = source.jobs
  .filter(j => j && typeof j.title === 'string' && typeof j.url === 'string')
  .filter(j => {
    try {
      const u = new URL(j.url);
      return u.protocol === 'https:' && (u.hostname === 'europa.eu' || u.hostname.endsWith('.europa.eu') || u.hostname === 'sistemanacionalempleo.es' || u.hostname.endsWith('.sistemanacionalempleo.es') || u.hostname === 'datosabiertos.jcyl.es' || u.hostname === 'empleo.jcyl.es' || u.hostname === 'feinaactiva.gencat.cat' || u.hostname === 'alertapublica.es' || u.hostname === 'sefoficinavirtual.carm.es' || u.hostname === 'www.boe.es' || u.hostname === 'emprego.xunta.gal' || u.hostname === 'empleacantabria.es' || u.hostname === 'intranet.caib.es' || u.hostname === 'oficinavirtualempleo.comunidad.madrid' || u.hostname === 'empleo.castillalamancha.es' || u.hostname === 'www.gobiernodecanarias.org' || u.hostname === 'sexpeemplea.juntaex.es' || u.hostname === 'saempleo.es' || u.hostname === 'lanbide.euskadi.eus' || u.hostname.endsWith('.lanbide.euskadi.eus') || u.hostname === 'apps.lanbide.euskadi.net' || u.hostname === 'web.lanbide.eus' || u.hostname === 'www.tecnoempleo.com' || u.hostname === 'tecnoempleo.com');
    } catch { return false; }
  })
  .filter(j => {
    const rawDeadline = String(j.deadline || j.end || '').trim();
    if (rawDeadline) {
      const deadlineDate = rawDeadline.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(deadlineDate)) return deadlineDate >= todayInSpain;
      const deadline = Date.parse(rawDeadline);
      if (Number.isFinite(deadline)) return deadline >= Date.now();
    }
    const rawDate = publishedDateOf(j);
    if (!rawDate) {
      // A listing without a publication date is eligible only when its source was checked recently.
      // This prevents stale fallback records from surviving indefinitely without inventing a date.
      const checkedAt = Date.parse(String(j.checked_at || '').trim());
      return Number.isFinite(checkedAt) && checkedAt >= cutoff;
    }
    const date = Date.parse(rawDate);
    return Number.isFinite(date) && date >= cutoff;
  })
  .filter(j => {
    if (seen.has(j.url)) return false;
    seen.add(j.url);
    return true;
  });
const offerCodeOf = job => {
  const match = String(job.description || '').match(/\bC[oó]digo\s+de\s+oferta\s*[:#-]?\s*([0-9][0-9\s./-]{7,20})/i);
  return match ? match[1].replace(/\D/g, '') : '';
};
const normalizeTitle = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const offerGroups = new Map();
const candidates = [];
for (const job of eligibleJobs) {
  const code = offerCodeOf(job);
  if (!code) {
    candidates.push(job);
    continue;
  }
  const key = code + '|' + normalizeTitle(job.title);
  const group = offerGroups.get(key) || [];
  group.push(job);
  offerGroups.set(key, group);
}
let duplicateOfferCodeRecordsRemoved = 0;
for (const group of offerGroups.values()) {
  const euresJobs = group.filter(job => /\bEURES\b/i.test(String(job.source || '')));
  const regionalJobs = group.filter(job => !/\bEURES\b/i.test(String(job.source || '')));
  if (!euresJobs.length || !regionalJobs.length) {
    candidates.push(...group);
    continue;
  }
  const bestEures = [...euresJobs].sort((a, b) => {
    const score = job => String(job.description || '').length + (job.deadline || job.end ? 200 : 0) + (Array.isArray(job.province_hits) ? job.province_hits.length * 50 : 0);
    return score(b) - score(a);
  })[0];
  for (const regional of regionalJobs) {
    const merged = { ...bestEures, ...regional };
    merged.province_hits = [...new Set([
      ...(Array.isArray(regional.province_hits) ? regional.province_hits : []),
      ...(Array.isArray(bestEures.province_hits) ? bestEures.province_hits : [])
    ])];
    merged.city = regional.city || regional.municipality || regional.location || bestEures.city || bestEures.municipality || bestEures.location || '';
    merged.municipality = regional.municipality || bestEures.municipality || bestEures.city || '';
    merged.location = regional.location || bestEures.location || regional.city || bestEures.city || '';
    merged.deadline = regional.deadline || regional.end || bestEures.deadline || bestEures.end || '';
    merged.published = regional.published || regional.date || bestEures.published || bestEures.date || '';
    merged.checked_at = regional.checked_at || bestEures.checked_at || '';
    merged.description = [bestEures.description, regional.description].filter(Boolean).join(' · ');
    candidates.push(merged);
  }
  duplicateOfferCodeRecordsRemoved += euresJobs.length;
}
candidates.sort((a, b) => Date.parse(publishedDateOf(b) || 0) - Date.parse(publishedDateOf(a) || 0));
const todayJobCount = candidates.filter(job => {
  const published = Date.parse(publishedDateOf(job));
  return Number.isFinite(published) && spainDateKey(new Date(published)) === todayInSpain;
}).length;
const jobs = selectCoverageBalancedJobs(candidates, 2500)
  .map(j => {
    const hasStructuredLocality = [j.city, j.town, j.municipality, j.location]
      .some(value => String(value || '').trim());
    const explicitLocality = hasStructuredLocality ? '' : explicitLocalityOf(j.description, j.province_hits);
    return {
      t: j.title.slice(0, 180),
      d: String(j.description || '').replace(/\s+/g, ' ').slice(0, 420),
      u: j.url,
      s: String(j.sector || '').slice(0, 100),
      p: Array.isArray(j.province_hits) ? j.province_hits.slice(0, 4) : [],
      city: String(j.city || j.town || explicitLocality || '').trim().slice(0, 100),
      municipality: String(j.municipality || explicitLocality || '').trim().slice(0, 100),
      location: String(j.location || explicitLocality || '').trim().slice(0, 120),
      date: publishedDateOf(j),
      checked_at: j.checked_at || '',
      end: j.deadline || '',
      src: String(j.source || '').slice(0, 100)
    };
  });
const sourceErrors = Array.isArray(source.source_errors) ? source.source_errors : [];
const timeoutErrors = sourceErrors.filter(item =>
  /timeout|timed out/i.test(String(item.error || '') + ' ' + String(item.detail || ''))
);
const jobSourceCounts = Object.fromEntries(
  [...jobs.reduce((counts, job) => {
    const sourceName = job.src || 'Unknown source';
    counts.set(sourceName, (counts.get(sourceName) || 0) + 1);
    return counts;
  }, new Map())].sort(([a], [b]) => a.localeCompare(b, 'es'))
);
const openDeadlineJobs = jobs.filter(job => {
  const deadline = Date.parse(String(job.end || '').trim());
  return Number.isFinite(deadline) && deadline >= Date.now();
});
const oldOpenDeadlineJobs = openDeadlineJobs.filter(job => {
  const published = Date.parse(String(job.date || '').trim());
  return Number.isFinite(published) && published < cutoff;
});
const supplementalSources = (Array.isArray(source.supplemental_sources) ? source.supplemental_sources : []).map(item => ({
  ...item,
  jobs_in_cache: jobs.filter(job => job.src === item.job_source_label).length
}));
const partialStatuses = new Set(['partial_success', 'partial_with_fallback']);
const skippedStatuses = new Set(['maintenance', 'unavailable', 'skipped']);
const partialSourceNames = [...new Set([
  ...supplementalSources.filter(item => partialStatuses.has(item.status)).map(item => String(item.name || 'Unknown source')),
  ...sourceErrors.filter(item => /PartialFeedError/i.test(String(item.error || ''))).map(item => String(item.sector || 'Unknown source'))
])];
const failedSourceErrors = sourceErrors.filter(item => !/PartialFeedError/i.test(String(item.error || '')));
const failedSourceNames = [...new Set(failedSourceErrors.map(item => String(item.sector || 'Unknown source')))];
const skippedSourceNames = [...new Set(supplementalSources.filter(item => skippedStatuses.has(item.status)).map(item => String(item.name || 'Unknown source')))];
const staleFallbackSourceNames = [...new Set(supplementalSources.filter(item => item.status === 'stale_fallback').map(item => String(item.name || 'Unknown source')))];
const noRecentOffersSourceNames = [...new Set(supplementalSources.filter(item => item.status === 'no_recent_offers').map(item => String(item.name || 'Unknown source')))];
// Partial feeds are counted separately from fully successful sources so one source
// cannot be counted as both successful and failed when only some of its feeds fail.
const partialSourcesCountedAsSuccessful = supplementalSources.filter(item =>
  item.status === 'partial_success' || (item.status === 'partial_with_fallback' && Number(item.records_received) > 0)
).length;
const successfulSourceCount = Math.max(0, (Number(source.successful_sources) || 0) - partialSourcesCountedAsSuccessful);
const successfulRefreshTimes = [
  source.updated_at,
  ...supplementalSources.filter(item => item.status === 'success').map(item => item.checked_at)
].map(value => Date.parse(value || '')).filter(Number.isFinite);
const latestSuccessfulRefresh = successfulRefreshTimes.length
  ? new Date(Math.max(...successfulRefreshTimes)).toISOString()
  : source.updated_at || null;
const result = {
  // Use the newest real successful source refresh, never the compaction time.
  updated_at: latestSuccessfulRefresh,
  last_attempt_at: source.last_attempt_at || null,
  source_count: Number(source.source_count) || 0,
  successful_sources: successfulSourceCount,
  partial_source_count: partialSourceNames.length,
  partial_source_names: partialSourceNames.slice(0, 45),
  failed_source_count: failedSourceNames.length,
  failed_source_names: failedSourceNames.map(name => name.slice(0, 100)).slice(0, 45),
  failed_source_timeout_count: timeoutErrors.length,
  skipped_source_count: skippedSourceNames.length,
  skipped_source_names: skippedSourceNames.map(name => name.slice(0, 100)).slice(0, 45),
  stale_fallback_source_count: staleFallbackSourceNames.length,
  stale_fallback_source_names: staleFallbackSourceNames.map(name => name.slice(0, 100)).slice(0, 45),
  no_recent_offers_source_count: noRecentOffersSourceNames.length,
  no_recent_offers_source_names: noRecentOffersSourceNames.map(name => name.slice(0, 100)).slice(0, 45),
  duplicate_offer_code_records_removed: duplicateOfferCodeRecordsRemoved,
  supplemental_sources: supplementalSources,
  max_age_days: maxAgeDays,
  job_count: jobs.length,
  today_job_count: todayJobCount,
  open_deadline_job_count: openDeadlineJobs.length,
  older_than_30_days_with_open_deadline_count: oldOpenDeadlineJobs.length,
  job_source_counts: jobSourceCounts,
  jobs
};
fs.writeFileSync(output, JSON.stringify(result), 'utf8');
if (!jobs.length) throw new Error('Compacted cache is empty; refusing to publish it');
console.log('Prepared ' + jobs.length + ' recent job listings from ' + result.successful_sources + '/' + result.source_count + ' sources');
