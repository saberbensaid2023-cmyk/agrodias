import assert from 'node:assert/strict';
import { mapFeinaActivaXml, mergeFeinaActivaData } from './scripts/merge-feina-activa.mjs';
const now = new Date('2026-12-21T12:00:00.000Z');
const xml = `<?xml version="1.0"?><ofertes><feinaactiva>
<ad><id>FA92328318</id><url>https://feinaactiva.gencat.cat/search/offers/detail/FA92328318</url><title>PEÓ D´ESTRUCTURES METÀL·LIQUES</title><content>Treballs d&apos;estructures &amp; muntatge</content><company>Urucolzinc, SL</company><experience>Experiència</experience><requirements>Permís B</requirements><contract>Contracte laboral indefinit</contract><workingHours>Jornada completa</workingHours><date>16/12/2026</date><salaryMin>1500</salaryMin><salaryMax>1600</salaryMax><city>SANT QUIRZE DEL VALLÈS</city><region>BARCELONA</region><status>PUBLISHED</status></ad>
<ad><id>FA92328319</id><url>https://feinaactiva.gencat.cat/search/offers/detail/FA92328319</url><title>Auxiliar administratiu</title><content>Feina d&apos;oficina</content><company>Empresa SL</company><contract>Temporal</contract><workingHours>Parcial</workingHours><date>17/12/2026</date><city>Girona</city><region>GIRONA</region><status>PUBLISHED</status></ad>
<ad><id>FA92328320</id><url>https://feinaactiva.gencat.cat/search/offers/detail/FA92328320</url><title>Old listing</title><date>01/10/2026</date><region>TARRAGONA</region><status>PUBLISHED</status></ad>
<ad><id>FA92328321</id><url>https://example.com/jobs/FA92328321</url><title>External URL</title><date>17/12/2026</date><region>LLEIDA</region><status>PUBLISHED</status></ad>
<ad><id>FA92328322</id><url>https://feinaactiva.gencat.cat/search/offers/detail/FA92328322</url><title>Draft listing</title><date>17/12/2026</date><region>LLEIDA</region><status>DRAFT</status></ad>
<ad><id>FA92328323</id><url>https://feinaactiva.gencat.cat/search/offers/detail/FA92328323</url><title>Unknown province</title><date>17/12/2026</date><region>CATALUNYA</region><status>PUBLISHED</status></ad>
</feinaactiva></ofertes>`;
const jobs = mapFeinaActivaXml(xml, now);
assert.equal(jobs.length, 2);
assert.equal(jobs[0].title, 'PEÓ D´ESTRUCTURES METÀL·LIQUES');
assert.deepEqual(jobs[0].province_hits, ['Barcelona']);
assert.equal(jobs[0].city, 'SANT QUIRZE DEL VALLÈS');
assert.equal(jobs[0].municipality, 'SANT QUIRZE DEL VALLÈS');
assert.match(jobs[0].description, /estructures & muntatge/);
assert.match(jobs[0].description, /Empresa: Urucolzinc/);
assert.equal(jobs[0].availability, 'source_listed_not_confirmed');
assert.deepEqual(jobs[1].province_hits, ['Girona']);
const merged = mergeFeinaActivaData({ source_count: 10, successful_sources: 8, jobs: [], source_errors: [], supplemental_sources: [] }, xml, now);
assert.equal(merged.jobs.length, 2);
assert.equal(merged.source_count, 11);
assert.equal(merged.successful_sources, 9);
assert.equal(merged.supplemental_sources[0].records_received, 6);
assert.equal(merged.supplemental_sources[0].recent_records_accepted, 2);
assert.throws(() => mapFeinaActivaXml('<html>bad response</html>', now), /unexpected root/);
console.log('SOC Feina Activa tests passed');
