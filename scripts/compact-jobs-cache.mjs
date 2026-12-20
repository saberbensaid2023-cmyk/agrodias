import fs from 'node:fs';
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node compact-jobs-cache.mjs input.json output.json');
const source = JSON.parse(fs.readFileSync(input, 'utf8'));
if (!source || !Array.isArray(source.jobs)) throw new Error('Source cache has no jobs array');
const maxAgeDays = Number(source.max_age_days) > 0 ? Math.min(Number(source.max_age_days), 30) : 30;
const cutoff = Date.now() - maxAgeDays * 86400000;
const seen = new Set();
const jobs = source.jobs
  .filter(j => j && typeof j.title === 'string' && typeof j.url === 'string')
  .filter(j => {
    try {
      const u = new URL(j.url);
      return u.protocol === 'https:' && (u.hostname === 'europa.eu' || u.hostname.endsWith('.europa.eu') || u.hostname === 'sistemanacionalempleo.es' || u.hostname.endsWith('.sistemanacionalempleo.es'));
    } catch { return false; }
  })
  .filter(j => {
    if (!j.published) return true;
    const date = Date.parse(j.published);
    return Number.isFinite(date) && date >= cutoff;
  })
  .sort((a,b) => Date.parse(b.published || 0) - Date.parse(a.published || 0))
  .filter(j => {
    if (seen.has(j.url)) return false;
    seen.add(j.url);
    return true;
  })
  .slice(0, 1200)
  .map(j => ({
    t: j.title.slice(0, 180),
    d: String(j.description || '').replace(/\\s+/g, ' ').slice(0, 420),
    u: j.url,
    s: String(j.sector || '').slice(0, 100),
    p: Array.isArray(j.province_hits) ? j.province_hits.slice(0, 4) : [],
    date: j.published || '',
    src: String(j.source || '').slice(0, 100)
  }));
const result = {
  updated_at: source.updated_at || new Date().toISOString(),
  source_count: Number(source.source_count) || 0,
  successful_sources: Number(source.successful_sources) || 0,
  max_age_days: maxAgeDays,
  job_count: jobs.length,
  jobs
};
fs.writeFileSync(output, JSON.stringify(result), 'utf8');
if (!jobs.length) throw new Error('Compacted cache is empty; refusing to publish it');
console.log('Prepared ' + jobs.length + ' recent job listings from ' + result.successful_sources + '/' + result.source_count + ' sources');
