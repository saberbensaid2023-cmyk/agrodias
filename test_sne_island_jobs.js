import assert from 'node:assert/strict';
import { parseSNEOfferHtml, mergeSNEIslandData, stripSNEHtml, REGIONS, makeSkippedSNEResults, mapWithConcurrency } from './scripts/merge-sne-islands.mjs';

const now = new Date('2026-12-21T12:00:00.000Z');
const balearics = REGIONS.find(region => region.code === '04');
const canaries = REGIONS.find(region => region.code === '05');
assert.equal(REGIONS.length, 19);
const skippedResults = makeSkippedSNEResults();
assert.equal(skippedResults.length, 19);
assert.ok(skippedResults.every(item => item.skipped && item.skipStatus === 'unavailable' && item.recordsReceived === 0 && item.jobs.length === 0));
const maintenanceResults = makeSkippedSNEResults('Official SNE portal reports scheduled maintenance', 'maintenance');
const maintenanceMerge = mergeSNEIslandData(
  { source_count: 46, successful_sources: 21, jobs: [], source_errors: [], supplemental_sources: [] },
  maintenanceResults,
  now
);
assert.equal(maintenanceMerge.source_errors.length, 0, 'planned SNE maintenance must not be reported as 19 source failures');
assert.ok(maintenanceMerge.supplemental_sources.every(item => item.status === 'maintenance'));
assert.ok(maintenanceMerge.supplemental_sources.every(item => /scheduled maintenance/i.test(item.detail)));
assert.deepEqual(REGIONS.map(region => region.code), Array.from({ length: 19 }, (_, index) => String(index + 1).padStart(2, '0')));
const expectedProvinces = ['A Coruña','Albacete','Alicante','Almería','Asturias','Ávila','Badajoz','Barcelona','Bizkaia','Burgos','Cáceres','Cádiz','Cantabria','Castellón','Ceuta','Ciudad Real','Córdoba','Cuenca','Girona','Granada','Guadalajara','Gipuzkoa','Huelva','Huesca','Illes Balears','Jaén','La Rioja','Las Palmas','León','Lleida','Lugo','Madrid','Málaga','Melilla','Murcia','Navarra','Ourense','Palencia','Pontevedra','Salamanca','Santa Cruz de Tenerife','Segovia','Sevilla','Soria','Tarragona','Teruel','Toledo','Valencia','Valladolid','Zamora','Zaragoza','Álava'];
const mappedProvinces = new Set(REGIONS.flatMap(region => [...region.provinceMap.values()]));
assert.equal(mappedProvinces.size, 52);
for (const province of expectedProvinces) assert.ok(mappedProvinces.has(province), 'Missing SNE province mapping: ' + province);
const balearicHtml = `<html><body>Descripción de la oferta. Enviar a amigo. Oferta de empleo: datos de la oferta.
Datos de la oferta número: 042026004754
Fecha de inicio: 21/12/2026
Fecha de fin: 25/12/2026
Provincia: BALEARS (ILLES)
Descripción OFICIAL 1A DE LA CONSTRUCCIÓN (REF: 04 2026 004754)
Datos Localidad de Ubicación del Puesto: MAHON(BALEARS (ILLES))
Datos adicionales FUNCIONES: Trabajos de obra, alicatado y pintura. CONDICIONES: Contrato indefinido a jornada completa.
Datos de contacto Información e inscripción en www.soib.es.
Requerimientos Nivel Profesional buscado OFICIALES DE PRIMERA
</body></html>`;
const canaryHtml = `<html><body>
Datos de la oferta número: 052026008967
Fecha de inicio: 21/12/2026
Fecha de fin: 31/12/2026
Provincia: PALMAS (LAS)
Descripción OPERADORES DE MÁQUINAS LAVADORAS Y/O SECADORAS DE PRENDAS (LAVANDERÍA)
Datos Localidad de Ubicación del Puesto: TELDE(PALMAS (LAS))
Datos adicionales OFERTA EXCLUSIVA. OPERARIO/A DE LAVANDERIA. JORNADA COMPLETA.
Datos de contacto www.gobiernodecanarias.org/empleo
</body></html>`;

const decoded = stripSNEHtml('<p>Formaci&oacute;n y atenci&oacute;n</p>');
assert.match(decoded, /Formación y atención/);

const balearic = parseSNEOfferHtml(balearicHtml, balearics, now);
assert.ok(balearic);
assert.equal(balearic.id, '042026004754');
assert.equal(balearic.title, 'OFICIAL 1A DE LA CONSTRUCCIÓN (REF: 04 2026 004754)');
assert.deepEqual(balearic.province_hits, ['Illes Balears']);
assert.equal(balearic.city, 'MAHON');
assert.equal(balearic.municipality, 'MAHON');
assert.equal(balearic.source, balearics.sector);
assert.equal(balearic.url, 'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/detalleOferta.do?modo=inicio&id=042026004754&CA=04');
assert.match(balearic.description, /MAHON/);
assert.match(balearic.description, /alicatado y pintura/);
assert.equal(balearic.deadline, '2026-12-25T23:59:59.000Z');

const andalucia = REGIONS.find(region => region.code === '01');
const aragon = REGIONS.find(region => region.code === '02');
const laRioja = REGIONS.find(region => region.code === '17');
const andaluciaHtml = balearicHtml.replace('042026004754','012026053570').replace('BALEARS (ILLES)','HUELVA').replace('MAHON(HUELVA)','LEPE(HUELVA)');
const aragonHtml = balearicHtml.replace('042026004754','022026000123').replace('BALEARS (ILLES)','ZARAGOZA').replace('MAHON(BALEARS (ILLES))','ZARAGOZA(ZARAGOZA)');
assert.deepEqual(parseSNEOfferHtml(andaluciaHtml, andalucia, now)?.province_hits, ['Huelva']);
assert.deepEqual(parseSNEOfferHtml(aragonHtml, aragon, now)?.province_hits, ['Zaragoza']);
const riojaHtml = balearicHtml.replace('042026004754','172026000799').replace('BALEARS (ILLES)','RIOJA (LA)');
assert.deepEqual(parseSNEOfferHtml(riojaHtml, laRioja, now)?.province_hits, ['La Rioja']);

const canary = parseSNEOfferHtml(canaryHtml, canaries, now);
assert.ok(canary);
assert.deepEqual(canary.province_hits, ['Las Palmas']);
assert.equal(canary.source, canaries.sector);
assert.match(canary.title, /LAVANDERÍA/);
assert.equal(parseSNEOfferHtml(canaryHtml, balearics, now), null);

const expired = balearicHtml.replace('25/12/2026', '20/12/2026');
assert.equal(parseSNEOfferHtml(expired, balearics, now), null);
const stale = balearicHtml.replace('21/12/2026', '01/10/2026');
assert.equal(parseSNEOfferHtml(stale, balearics, now), null);
const malformed = balearicHtml.replace('21/12/2026', '31/02/2026');
assert.equal(parseSNEOfferHtml(malformed, balearics, now), null);
const wrongProvince = canaryHtml.replace('PALMAS (LAS)', 'PROVINCIA DESCONOCIDA');
assert.equal(parseSNEOfferHtml(wrongProvince, canaries, now), null);

const merged = mergeSNEIslandData(
  { source_count: 46, successful_sources: 21, jobs: [], source_errors: [], supplemental_sources: [] },
  [
    { region: balearics, jobs: [balearic], recordsReceived: 1, detailFailures: 0 },
    { region: canaries, jobs: [canary], recordsReceived: 1, detailFailures: 0 }
  ],
  now
);
assert.equal(merged.jobs.length, 2);
assert.equal(merged.source_count, 48);
assert.equal(merged.successful_sources, 23);
assert.equal(merged.supplemental_sources.length, 2);
assert.equal(merged.supplemental_sources[0].geographic_scope, 'Illes Balears');
assert.equal(merged.supplemental_sources[1].geographic_scope, 'Canarias');

const duplicate = mergeSNEIslandData(
  { source_count: 46, successful_sources: 21, jobs: [{ url: balearic.url }], source_errors: [], supplemental_sources: [] },
  [{ region: balearics, jobs: [balearic], recordsReceived: 1, detailFailures: 0 }],
  now
);
assert.equal(duplicate.jobs.length, 1);
assert.equal(duplicate.supplemental_sources[0].recent_records_accepted, 0);

const previousCache = {
  jobs: [{
    t: 'Previous SNE island offer',
    d: 'Locality: Palma',
    city: 'Palma',
    municipality: 'Palma',
    location: 'Palma',
    u: 'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/detalleOferta.do?modo=inicio&id=042026004700&CA=04',
    s: 'SNE — Illes Balears',
    p: ['Illes Balears'],
    date: '2026-12-21T12:00:00.000Z',
    end: '2026-12-25T23:59:59.000Z',
    src: 'SNE — Illes Balears'
  }]
};
const outageMerge = mergeSNEIslandData(
  { source_count: 46, successful_sources: 21, jobs: [], source_errors: [], supplemental_sources: [] },
  [{ region: balearics, jobs: [], recordsReceived: 0, detailFailures: 0, error: 'GET search page timeout' }],
  now,
  previousCache
);
assert.equal(outageMerge.jobs.length, 1);
assert.equal(outageMerge.jobs[0].id, '042026004700');
assert.equal(outageMerge.jobs[0].city, 'Palma');
assert.equal(outageMerge.jobs[0].municipality, 'Palma');
assert.equal(outageMerge.supplemental_sources[0].status, 'stale_fallback');
assert.equal(outageMerge.supplemental_sources[0].stale_records_reused, 1);
assert.equal(outageMerge.source_errors.length, 1);

const expiredPrevious = { jobs: [{ ...previousCache.jobs[0], end: '2026-12-20T23:59:59.000Z' }] };
const expiredFallback = mergeSNEIslandData(
  { source_count: 46, successful_sources: 21, jobs: [], source_errors: [], supplemental_sources: [] },
  [{ region: balearics, jobs: [], recordsReceived: 0, detailFailures: 0, error: 'GET search page timeout' }],
  now,
  expiredPrevious
);
assert.equal(expiredFallback.jobs.length, 0);
assert.equal(expiredFallback.supplemental_sources[0].status, 'error');

const noRecentOffers = mergeSNEIslandData(
  { source_count: 46, successful_sources: 21, jobs: [], source_errors: [], supplemental_sources: [] },
  [{ region: laRioja, jobs: [], recordsReceived: 20, detailFailures: 0 }],
  now
);
assert.equal(noRecentOffers.supplemental_sources[0].status, 'no_recent_offers');
assert.equal(noRecentOffers.supplemental_sources[0].valid_recent_records, 0);
assert.equal(noRecentOffers.successful_sources, 22);

let activeWorkers = 0;
let peakWorkers = 0;
const orderedResults = await mapWithConcurrency(Array.from({ length: 19 }, (_, index) => index), 4, async value => {
  activeWorkers++;
  peakWorkers = Math.max(peakWorkers, activeWorkers);
  await new Promise(resolve => setTimeout(resolve, 3));
  activeWorkers--;
  return value * 2;
});
assert.ok(peakWorkers <= 4, 'regional source requests must never exceed four concurrent workers');
assert.deepEqual(orderedResults, Array.from({ length: 19 }, (_, index) => index * 2), 'bounded concurrency preserves region order');
assert.deepEqual(await mapWithConcurrency([], 4, async value => value), []);
await assert.rejects(mapWithConcurrency([], 0, async value => value), /positive integer limit/);

console.log('PASS bounded SNE regional concurrency and national SNE parser, 19 region codes, 52 exact province mappings, expiry filtering, stable links and merge metadata');
