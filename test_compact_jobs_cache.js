'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agrodias-cache-test-'));
try {
  const input = path.join(dir, 'input.json');
  const output = path.join(dir, 'output.json');
  const now = Date.now();
  const spainParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const spainDate = Object.fromEntries(spainParts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  const todayNoonUtc = Date.parse(spainDate.year + '-' + spainDate.month + '-' + spainDate.day + 'T12:00:00Z');
  const job = (id, province, ageHours, location = {}) => ({
    ...location,
    title: 'Vacante ' + id,
    description: 'Prueba',
    url: 'https://europa.eu/eures/test/' + id,
    province_hits: province ? [province] : [],
    published: new Date(todayNoonUtc - ageHours * 3600000).toISOString(),
    source: 'Test',
    sector: 'Test'
  });
  const source = {
    updated_at: new Date(now - 36 * 3600000).toISOString(),
    last_attempt_at: new Date(now).toISOString(),
    source_count: 45,
    successful_sources: 20,
    source_errors: [
      { sector: 'Agricultura y alimentación', error: 'URLError', detail: '<urlopen error timed out>' },
      { sector: 'Administración', error: 'URLError', detail: '<urlopen error timed out>' }
    ],
    max_age_days: 30,
    supplemental_sources: [
      { name: 'ECYL', job_source_label: 'ECYL', recent_records_accepted: 3 },
      { name: 'SCE Canarias', job_source_label: 'SCE Canarias', status: 'success', checked_at: new Date(now - 2 * 3600000).toISOString() }
    ],
    jobs: [
      job('a-new', 'Ávila', 1, { city: 'Arévalo', municipality: 'Arévalo', location: 'Arévalo, Ávila' }),
      job('a-second', 'Ávila', 2),
      job('a-third', 'Ávila', 2.5),
      job('b', 'Illes Balears', 3),
      job('c', 'Las Palmas', 4),
      job('national', '', 5),
      { title: 'Oferta con localidad explícita', description: 'Localidad: Villadangos del Páramo. Para acceder al detalle.', url: 'https://europa.eu/eures/test/explicit-locality', province_hits: ['León'], published: new Date(todayNoonUtc - 7 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con localidad en formato markdown', description: '**LOCALIDAD:** CANET DEN BERENGUER (VALENCIA). **CONDICIONES LABORALES** - JORNADA COMPLETA.', url: 'https://europa.eu/eures/test/markdown-locality', province_hits: ['Valencia'], published: new Date(todayNoonUtc - 7.2 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con ubicación estructurada', description: 'UBICACIÓN: Arganda del Rey (La Poveda) Incorporación: INMEDIATA Funciones del puesto.', url: 'https://europa.eu/eures/test/location-field', province_hits: ['Madrid'], published: new Date(todayNoonUtc - 7.4 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con lugar de trabajo', description: 'LUGAR DE TRABAJO: EMPRESA SITUADA EN ARANJUEZ HORARIO: 07:00 A 15:00 TIPO DE CONTRATO: INDEFINIDO.', url: 'https://europa.eu/eures/test/workplace-field', province_hits: ['Madrid'], published: new Date(todayNoonUtc - 7.6 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con municipio y provincia', description: 'Funciones propias del puesto, EN VILLADANGOS DEL PÁRAMO (LEÓN). Se ofrece contrato indefinido.', url: 'https://europa.eu/eures/test/province-parenthetical', province_hits: ['León'], published: new Date(todayNoonUtc - 7.7 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con localidad que contiene coma', description: 'Funciones propias del FEA en medicina preventiva y salud pública, EN EJIDO, EL (ALMERÍA). Se ofrece contrato temporal.', url: 'https://europa.eu/eures/test/comma-locality', province_hits: ['Almería'], published: new Date(todayNoonUtc - 7.75 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con ubicación verbal explícita', description: 'Se necesita personal para centro ubicado en VILLADANGOS DEL PÁRAMO. Incorporación inmediata. CONTRATO indefinido.', url: 'https://europa.eu/eures/test/located-in', province_hits: ['León'], published: new Date(todayNoonUtc - 7.8 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con área geográfica ambigua', description: 'Centro ubicado en las proximidades de la localidad de Erla y Ejea de los Caballeros. Provincia de Zaragoza.', url: 'https://europa.eu/eures/test/ambiguous-area', province_hits: ['León'], published: new Date(todayNoonUtc - 7.9 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Trabajo en Huelva', description: 'Se busca personal para trabajar en Huelva.', url: 'https://europa.eu/eures/test/unlabelled-location', province_hits: [], published: new Date(todayNoonUtc - 8 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con municipio explícito', description: 'EMPRESA UBICADA EN EL MUNICIPIO DE SANTILLANA DEL MAR PRECISA INCORPORAR PERSONAL.', url: 'https://europa.eu/eures/test/municipality-phrase', province_hits: ['Cantabria'], published: new Date(todayNoonUtc - 7.85 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con empresa en localidad', description: 'Se necesita administrativo para empresa en Navalmoral de la Mata. Perfil del candidato y requisitos.', url: 'https://europa.eu/eures/test/business-in-town', province_hits: ['Cáceres'], published: new Date(todayNoonUtc - 7.86 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con para y provincia', description: 'Empresa selecciona personal para Olmedo (Valladolid). Funciones del puesto.', url: 'https://europa.eu/eures/test/town-and-province', province_hits: ['Valladolid'], published: new Date(todayNoonUtc - 7.87 * 3600000).toISOString(), source: 'ECYL', sector: 'Test' },
      { title: 'Oferta con varios lugares', description: 'Puesto para las residencias de la tercera edad de Villagonzalo (Burgos) y Burgos.', url: 'https://europa.eu/eures/test/multiple-towns', province_hits: ['Burgos'], published: new Date(todayNoonUtc - 7.88 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta en polígono industrial', description: 'Empresa ubicada en el Polígono Malpica. Requisitos del puesto.', url: 'https://europa.eu/eures/test/industrial-estate', province_hits: ['Zaragoza'], published: new Date(todayNoonUtc - 7.89 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con localidad al final de frase', description: 'Residencia de mayores, en Ayamonte (Huelva). Se ofrece contrato indefinido.', url: 'https://europa.eu/eures/test/last-locality-marker', province_hits: ['Huelva'], published: new Date(todayNoonUtc - 7.91 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con especialidad antes del municipio', description: 'Servicios de urgencias hospitalarias para guardias, en Puerto Real (Cádiz). Jornada completa.', url: 'https://europa.eu/eures/test/last-locality-marker-2', province_hits: ['Cádiz'], published: new Date(todayNoonUtc - 7.92 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta de peluquería con municipio', description: 'Se necesita personal de peluquería en El Burgo de Osma (Soria). Contrato temporal.', url: 'https://europa.eu/eures/test/burgo-osma', province_hits: ['Soria'], published: new Date(todayNoonUtc - 7.93 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con horario que no es localidad', description: 'Horario de 9:00 a 14:00 horas indicando oferta Nº 24812.', url: 'https://europa.eu/eures/test/not-a-location', province_hits: ['León'], published: new Date(todayNoonUtc - 7.94 * 3600000).toISOString(), source: 'EURES', sector: 'Test' },
      { title: 'Oferta con contrato después del municipio', description: 'Residencia de mayores en Cabezón de Pisuerga CONTRATO INDEFINIDO (Valladolid). Jornada completa.', url: 'https://europa.eu/eures/test/trailing-contract', province_hits: ['Valladolid'], published: new Date(todayNoonUtc - 7.95 * 3600000).toISOString(), source: 'ECYL', sector: 'Test' },
      { title: 'Texto de horario que parece una ubicación', description: 'Horario de 9:00 a 14:00 horas indicando oferta Nº 24812 (León).', url: 'https://europa.eu/eures/test/false-hour-location', province_hits: ['León'], published: new Date(todayNoonUtc - 7.96 * 3600000).toISOString(), source: 'ECYL', sector: 'Test' },
      job('yesterday', 'Huelva', 36),
      { title: 'Old but still open', description: 'Open application', url: 'https://europa.eu/eures/test/old-active', province_hits: ['Illes Balears'], published: new Date(todayNoonUtc - 45 * 24 * 3600000).toISOString(), deadline: new Date(todayNoonUtc + 24 * 3600000).toISOString(), source: 'Test', sector: 'Test' },
      { title: 'Old and expired', description: 'Closed application', url: 'https://europa.eu/eures/test/old-expired', province_hits: [], published: new Date(todayNoonUtc - 45 * 24 * 3600000).toISOString(), deadline: new Date(todayNoonUtc - 24 * 3600000).toISOString(), source: 'Test', sector: 'Test' },
      { title: 'ECYL Valladolid', description: 'Public feed', url: 'https://datosabiertos.jcyl.es/web/jcyl/Empleo/1', province_hits: ['Valladolid'], published: new Date(todayNoonUtc - 6 * 3600000).toISOString(), source: 'ECYL', sector: 'ECYL — Castilla y León' },
      { title: 'BOE public vacancy', description: 'Public call', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-1234', province_hits: ['Huelva'], date: new Date(todayNoonUtc - 6 * 3600000).toISOString(), source: 'BOE', sector: 'Empleo público — convocatorias BOE' },
      { title: 'Undated but recently checked', description: 'Publication date not supplied by the source', url: 'https://europa.eu/eures/test/undated-checked', province_hits: ['Huelva'], checked_at: new Date(now - 60 * 60000).toISOString(), source: 'CLM', sector: 'Empleo — Castilla-La Mancha' },
      { title: 'Undated and stale source check', description: 'Old fallback record', url: 'https://europa.eu/eures/test/undated-stale', province_hits: ['Huelva'], checked_at: new Date(now - 31 * 86400000).toISOString(), source: 'CLM', sector: 'Empleo — Castilla-La Mancha' },
      { title: 'Undated without source check', description: 'No reliable freshness timestamp', url: 'https://europa.eu/eures/test/undated-no-check', province_hits: ['Huelva'], source: 'CLM', sector: 'Empleo — Castilla-La Mancha' },
      { title: 'COCINERO DE KEBAB', description: 'Funciones: preparar kebab y atender al público. CÓDIGO DE OFERTA: 112026025301', url: 'https://europa.eu/eures/test/eures-shared-code', province_hits: ['Badajoz'], published: new Date(todayNoonUtc - 5 * 3600000).toISOString(), source: 'EURES / Autoridad Laboral Europea', sector: 'Hostelería' },
      { title: 'COCINERO DE KEBAB', description: 'Código de oferta: 112026025301 · Localidad: MÉRIDA', url: 'https://sexpeemplea.juntaex.es/index.php?codigo_oferta=112026025301', province_hits: [], city: 'MÉRIDA', municipality: 'Mérida', location: 'Mérida', published: new Date(todayNoonUtc - 5 * 3600000).toISOString(), checked_at: new Date(now - 30 * 60000).toISOString(), source: 'SEXPE — Servicio Extremeño Público de Empleo', sector: 'Hostelería' },
      { title: 'AUXILIAR ADMINISTRATIVO', description: 'Código de oferta: 112026025301 · Título distinto, no deduplicar', url: 'https://europa.eu/eures/test/shared-code-different-title', province_hits: ['Cáceres'], published: new Date(todayNoonUtc - 5 * 3600000).toISOString(), source: 'EURES / Autoridad Laboral Europea', sector: 'Administración' }
    ]
  };
  fs.writeFileSync(input, JSON.stringify(source));
  execFileSync(process.execPath, [
    path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), input, output
  ], { stdio: 'pipe' });
  const result = JSON.parse(fs.readFileSync(output, 'utf8'));
  const provinces = new Set(result.jobs.flatMap(item => item.p));
  assert.deepEqual([...provinces].sort(), ['Almería', 'Ávila', 'Badajoz', 'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Huelva', 'Illes Balears', 'Las Palmas', 'León', 'Madrid', 'Soria', 'Valencia', 'Valladolid', 'Zaragoza'].sort());
  assert.equal(result.job_count, 33);
  assert.equal(result.jobs.filter(item => item.p.includes('Ávila')).length, 3, 'reserve up to three recent listings for a province when available');
  assert.equal(result.today_job_count, 30, 'count all unique candidate listings published today in Spain before the 2,500-item display cap');
  assert.equal(result.updated_at, source.supplemental_sources[1].checked_at, 'cache updated_at must reflect the newest successful supplemental source refresh, not stale primary data or compaction time');
  assert.equal(result.last_attempt_at, source.last_attempt_at, 'cache should preserve the last source-attempt timestamp separately');
  assert.ok(Date.now() - Date.parse(result.updated_at) < 3 * 3600000, 'a newly refreshed supplemental source must prevent the whole cache from appearing stale');
  assert.ok(result.jobs.some(item => item.u.endsWith('/old-active')), 'retain an older listing while its application deadline is still open');
  assert.ok(!result.jobs.some(item => item.u.endsWith('/old-expired')), 'exclude an older listing after its application deadline has passed');
  assert.equal(result.open_deadline_job_count, 1, 'report listings whose application deadline is still open');
  assert.equal(result.older_than_30_days_with_open_deadline_count, 1, 'separate older listings retained because applications remain open');
  assert.equal(result.job_source_counts.Test, 8, 'report the final cache distribution by source');
  const staleInput = path.join(dir, 'stale-input.json');
  const staleOutput = path.join(dir, 'stale-output.json');
  const staleSource = { ...source, supplemental_sources: [{ name: 'ECYL', job_source_label: 'ECYL', status: 'stale_fallback', checked_at: new Date(now).toISOString() }] };
  fs.writeFileSync(staleInput, JSON.stringify(staleSource));
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), staleInput, staleOutput], { stdio: 'pipe' });
  const staleResult = JSON.parse(fs.readFileSync(staleOutput, 'utf8'));
  assert.equal(staleResult.updated_at, staleSource.updated_at, 'failed or stale-fallback checks must not make old job data look fresh');
  assert.equal(result.failed_source_count, 2);
  assert.equal(result.failed_source_timeout_count, 2);
  assert.deepEqual(result.failed_source_names, ['Agricultura y alimentación', 'Administración']);

  const sourceHealthInput = path.join(dir, 'source-health-input.json');
  const sourceHealthOutput = path.join(dir, 'source-health-output.json');
  fs.writeFileSync(sourceHealthInput, JSON.stringify({
    jobs: [job('source-health', 'Huelva', 0)],
    source_count: 5,
    successful_sources: 2,
    source_errors: [
      { sector: 'Partial RSS', error: 'PartialFeedError', detail: 'Some feeds timed out' },
      { sector: 'Stale API', error: 'FetchError', detail: 'HTTP 503' }
    ],
    supplemental_sources: [
      { name: 'Healthy API', status: 'success', job_source_label: 'Healthy API' },
      { name: 'Partial RSS', status: 'partial_success', job_source_label: 'Partial RSS', records_received: 12 },
      { name: 'Stale API', status: 'stale_fallback', job_source_label: 'Stale API' },
      { name: 'SNE region', status: 'maintenance', job_source_label: 'SNE region' },
      { name: 'Empty region', status: 'no_recent_offers', job_source_label: 'Empty region' }
    ]
  }));
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), sourceHealthInput, sourceHealthOutput], { stdio: 'pipe' });
  const sourceHealth = JSON.parse(fs.readFileSync(sourceHealthOutput, 'utf8'));
  assert.equal(sourceHealth.source_count, 5);
  assert.equal(sourceHealth.successful_sources, 1, 'a partial source must not also be counted as fully successful');
  assert.equal(sourceHealth.partial_source_count, 1);
  assert.deepEqual(sourceHealth.partial_source_names, ['Partial RSS']);
  assert.equal(sourceHealth.failed_source_count, 1, 'partial feed errors must not be double-counted as fully failed sources');
  assert.deepEqual(sourceHealth.failed_source_names, ['Stale API']);
  assert.equal(sourceHealth.skipped_source_count, 1);
  assert.deepEqual(sourceHealth.skipped_source_names, ['SNE region']);
  assert.equal(sourceHealth.stale_fallback_source_count, 1);
  assert.equal(sourceHealth.no_recent_offers_source_count, 1);
  assert.equal(
    sourceHealth.successful_sources + sourceHealth.partial_source_count + sourceHealth.failed_source_count + sourceHealth.skipped_source_count + sourceHealth.no_recent_offers_source_count,
    sourceHealth.source_count,
    'source health categories must reconcile without double-counting partial sources'
  );
  const mergedOffer = result.jobs.find(item => item.u.includes('sexpeemplea.juntaex.es') && item.u.includes('112026025301'));
  assert.ok(mergedOffer, 'keep the regional official listing as the application destination');
  assert.equal(mergedOffer.city, 'MÉRIDA', 'preserve the precise locality from the regional source');
  assert.ok(mergedOffer.p.includes('Badajoz'), 'merge the province supplied by the EURES copy');
  assert.ok(mergedOffer.d.includes('Funciones: preparar kebab'), 'preserve useful details from the EURES description');
  assert.equal(result.jobs.some(item => item.u.endsWith('/eures-shared-code')), false, 'remove the duplicate EURES copy when an exact regional offer code and title match');
  assert.equal(result.jobs.some(item => item.u.endsWith('/shared-code-different-title')), true, 'do not deduplicate when the title differs even if a code matches');
  assert.equal(result.duplicate_offer_code_records_removed, 1, 'report the number of EURES duplicates removed by exact offer code and title');
  const undatedChecked = result.jobs.find(item => item.u.endsWith('/undated-checked'));
  assert.ok(undatedChecked, 'keep an active listing when the source provides no publication date');
  assert.equal(undatedChecked.date, '', 'do not invent a publication date');
  assert.equal(undatedChecked.checked_at, source.jobs.find(item => item.url.endsWith('/undated-checked')).checked_at, 'preserve the actual source-check timestamp');
  assert.ok(!result.jobs.some(item => item.u.endsWith('/undated-stale')), 'exclude undated fallback listings whose last source check is older than the freshness window');
  assert.ok(!result.jobs.some(item => item.u.endsWith('/undated-no-check')), 'exclude undated listings without a verifiable source-check timestamp');
  const aNew = result.jobs.find(item => item.u.endsWith('/a-new'));
  assert.ok(aNew, 'retain the newest Ávila listing');
  assert.equal(aNew.t, 'Vacante a-new');
  assert.equal(aNew.city, 'Arévalo', 'preserve source city without guessing it from the title');
  assert.equal(aNew.municipality, 'Arévalo');
  assert.equal(aNew.location, 'Arévalo, Ávila');
  const explicit = result.jobs.find(item => item.u.endsWith('/explicit-locality'));
  assert.equal(explicit.city, 'Villadangos del Páramo', 'extract locality only from an explicitly labelled source field');
  assert.equal(explicit.municipality, 'Villadangos del Páramo');
  assert.equal(explicit.location, 'Villadangos del Páramo');
  const markdownLocality = result.jobs.find(item => item.u.endsWith('/markdown-locality'));
  assert.equal(markdownLocality.city, 'CANET DEN BERENGUER', 'support markdown-labelled locality and strip a province suffix already supplied structurally');
  const locationField = result.jobs.find(item => item.u.endsWith('/location-field'));
  assert.equal(locationField.city, 'Arganda del Rey (La Poveda)', 'support explicit location fields without truncating useful neighbourhood detail');
  const workplaceField = result.jobs.find(item => item.u.endsWith('/workplace-field'));
  assert.equal(workplaceField.city, 'ARANJUEZ', 'extract the town from an explicit workplace field');
  const provinceParenthetical = result.jobs.find(item => item.u.endsWith('/province-parenthetical'));
  assert.equal(provinceParenthetical.city, 'VILLADANGOS DEL PÁRAMO', 'accept a locality paired with its structured province');
  const commaLocality = result.jobs.find(item => item.u.endsWith('/comma-locality'));
  assert.equal(commaLocality.city, 'EJIDO, EL', 'preserve a comma inside the explicitly stated municipality without capturing the preceding specialty text');
  const municipalityPhrase = result.jobs.find(item => item.u.endsWith('/municipality-phrase'));
  assert.equal(municipalityPhrase.city, 'SANTILLANA DEL MAR', 'strip the explicit municipality wording from a source-stated workplace');
  const businessInTown = result.jobs.find(item => item.u.endsWith('/business-in-town'));
  assert.equal(businessInTown.city, 'Navalmoral de la Mata', 'recognize an employer explicitly stated to be in a named town');
  const townAndProvince = result.jobs.find(item => item.u.endsWith('/town-and-province'));
  assert.equal(townAndProvince.city, 'Olmedo', 'accept a job-location phrase paired with its matching province');
  const lastMarker = result.jobs.find(item => item.u.endsWith('/last-locality-marker'));
  assert.equal(lastMarker.city, 'Ayamonte', 'choose the final source-stated municipality before its province suffix');
  const lastMarkerTwo = result.jobs.find(item => item.u.endsWith('/last-locality-marker-2'));
  assert.equal(lastMarkerTwo.city, 'Puerto Real', 'ignore preceding job-specialty text when the location follows a comma');
  const burgoOsma = result.jobs.find(item => item.u.endsWith('/burgo-osma'));
  assert.equal(burgoOsma.city, 'El Burgo de Osma', 'extract a multiword municipality from a source location phrase');
  const trailingContract = result.jobs.find(item => item.u.endsWith('/trailing-contract'));
  assert.equal(trailingContract.city, 'Cabezón de Pisuerga', 'remove contract and working-condition text after a named town');
  const falseHourLocation = result.jobs.find(item => item.u.endsWith('/false-hour-location'));
  assert.equal(falseHourLocation.city, '', 'reject working-hours text even when it is followed by a province');
  const notALocation = result.jobs.find(item => item.u.endsWith('/not-a-location'));
  assert.equal(notALocation.city, '', 'do not mistake working hours or contact instructions for a municipality');
  const multipleTowns = result.jobs.find(item => item.u.endsWith('/multiple-towns'));
  assert.equal(multipleTowns.city, '', 'exclude a role that names more than one workplace');
  const industrialEstate = result.jobs.find(item => item.u.endsWith('/industrial-estate'));
  assert.equal(industrialEstate.city, '', 'do not mistake an industrial estate for a municipality');
  const locatedIn = result.jobs.find(item => item.u.endsWith('/located-in'));
  assert.equal(locatedIn.city, 'VILLADANGOS DEL PÁRAMO', 'accept an explicit located-in phrase');
  const ambiguousArea = result.jobs.find(item => item.u.endsWith('/ambiguous-area'));
  assert.equal(ambiguousArea.city, '', 'do not convert a multi-town surrounding area into one municipality');
  const unlabelled = result.jobs.find(item => item.u.endsWith('/unlabelled-location'));
  assert.equal(unlabelled.city, '', 'do not guess a city from ordinary description text');
  assert.equal(unlabelled.location, '');
  assert.ok(result.jobs.some(item => item.u.includes('datosabiertos.jcyl.es')));
  assert.ok(result.jobs.some(item => item.u.includes('www.boe.es')));
  assert.equal(result.supplemental_sources[0].jobs_in_cache, 4);

  const expandedInput = path.join(dir, 'expanded-input.json');
  const expandedOutput = path.join(dir, 'expanded-output.json');
  const expandedJobs = Array.from({ length: 2600 }, (_, index) => ({ ...job('expanded-' + index, '', index / 200), source: 'Expanded source ' + Math.floor(index / 250) }));
  fs.writeFileSync(expandedInput, JSON.stringify({ jobs: expandedJobs, source_count: 1, successful_sources: 1, source_errors: [], supplemental_sources: [] }));
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), expandedInput, expandedOutput], { stdio: 'pipe' });
  const expanded = JSON.parse(fs.readFileSync(expandedOutput, 'utf8'));
  assert.equal(expanded.job_count, 2500, 'retain up to 2,500 unique recent listings instead of truncating at 1,200');
  assert.equal(expanded.today_job_count, 2600, 'report the full eligible candidate count before the 2,500-listing display cap');

  const balancedInput = path.join(dir, 'balanced-input.json');
  const balancedOutput = path.join(dir, 'balanced-output.json');
  const balancedJobs = [];
  for (let i = 0; i < 80; i++) balancedJobs.push(job('barcelona-' + i, 'Barcelona', i / 10));
  for (let i = 0; i < 12; i++) balancedJobs.push(job('huelva-' + i, 'Huelva', 10 + i));
  for (let i = 0; i < 12; i++) balancedJobs.push(job('madrid-' + i, 'Madrid', 30 + i));
  for (let i = 0; i < 40; i++) balancedJobs.push({ ...job('dominant-madrid-' + i, 'Madrid', i / 10), source: 'Dominant Madrid feed' });
  for (let i = 0; i < 12; i++) balancedJobs.push({ ...job('new-madrid-' + i, 'Madrid', 20 + i), source: 'New official Madrid feed' });
  balancedJobs.push({ title: 'Oferta Galicia', description: 'Oferta privada en difusión', url: 'https://emprego.xunta.gal/openampro/UI/Login?goto=https%3A%2F%2Femprego.xunta.gal%2Fofivir%2Fgroup%2Fspeg_demandantes%2Fofertas-empleo%3FidOferta%3D12%252F2026%252F11104', source: 'Emprego Galicia / Xunta de Galicia', province_hits: ['A Coruña'], city: 'A Coruña', published: new Date(todayNoonUtc).toISOString(), sector: 'Emprego Galicia — ofertas privadas' });
  fs.writeFileSync(balancedInput, JSON.stringify({ jobs: balancedJobs, source_count: 1, successful_sources: 1, source_errors: [], supplemental_sources: [] }));
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), balancedInput, balancedOutput], { stdio: 'pipe' });
  const balanced = JSON.parse(fs.readFileSync(balancedOutput, 'utf8'));
  const countFor = province => balanced.jobs.filter(item => item.p.includes(province)).length;
  assert.ok(countFor('Huelva') >= 10, 'reserve at least ten recent listings for a lower-volume province when they exist');
  assert.ok(countFor('Madrid') >= 10, 'reserve at least ten recent listings for each province when available');
  assert.ok(countFor('Barcelona') <= 50, 'cap a high-volume province so it cannot dominate the nationwide cache');
  assert.ok(balanced.jobs.filter(item => item.src === 'New official Madrid feed').length >= 10, 'reserve ten recent listings for a new official source even when another feed is newer');
  assert.ok(balanced.jobs.some(item => item.src === 'Emprego Galicia / Xunta de Galicia' && item.u.includes('emprego.xunta.gal')), 'allow official Galicia private employment application links in the nationwide cache');
  const sourceCapInput = path.join(dir, 'source-cap-input.json');
  const sourceCapOutput = path.join(dir, 'source-cap-output.json');
  const sourceCapProvinces = ['Huelva','Sevilla','Córdoba','Almería','Badajoz','Cádiz','Granada','Jaén','Málaga','Madrid'];
  const sourceCapJobs = Array.from({ length: 500 }, (_, index) => ({
    ...job('source-cap-' + index, sourceCapProvinces[Math.floor(index / 50)], index / 20),
    source: 'Single verified official feed'
  }));
  fs.writeFileSync(sourceCapInput, JSON.stringify({ jobs: sourceCapJobs, source_count: 1, successful_sources: 1, source_errors: [], supplemental_sources: [] }));
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), sourceCapInput, sourceCapOutput], { stdio: 'pipe' });
  const sourceCap = JSON.parse(fs.readFileSync(sourceCapOutput, 'utf8'));
  assert.equal(sourceCap.job_count, 500, 'allow a verified high-volume official source up to 500 listings while preserving province caps');
  assert.ok(sourceCap.jobs.every(item => item.src === 'Single verified official feed'));
  assert.ok(sourceCapProvinces.every(province => sourceCap.jobs.filter(item => item.p.includes(province)).length <= 50));


  const tecnoInput = path.join(dir, 'tecno-input.json');
  const tecnoOutput = path.join(dir, 'tecno-output.json');
  const tecnoLabel = 'Tecnoempleo · RSS (fuente original)';
  fs.writeFileSync(tecnoInput, JSON.stringify({
    jobs: [{
      title: 'Backend Developer PHP / TypeScript',
      description: 'Oferta de prueba publicada por Tecnoempleo.',
      url: 'https://www.tecnoempleo.com/backend-developer-php-typescript-codery/javascript-api-rest/rf-e29c1f1d12be7341a542',
      sector: 'Empleo — Informática y telecomunicaciones',
      province_hits: ['Huelva'],
      published: new Date().toISOString(),
      source: tecnoLabel
    }],
    source_count: 1,
    successful_sources: 1,
    source_errors: [],
    supplemental_sources: [{ name: 'Tecnoempleo — ofertas RSS', job_source_label: tecnoLabel, status: 'success' }]
  }));
  execFileSync(process.execPath, [path.join(__dirname, 'scripts', 'compact-jobs-cache.mjs'), tecnoInput, tecnoOutput], { stdio: 'pipe' });
  const tecno = JSON.parse(fs.readFileSync(tecnoOutput, 'utf8'));
  assert.equal(tecno.job_count, 1, 'allow explicitly permitted Tecnoempleo RSS listings in the compact nationwide cache');
  assert.equal(tecno.jobs[0].src, tecnoLabel);
  assert.equal(tecno.supplemental_sources[0].jobs_in_cache, 1);

  console.log('PASS nationwide cache reserves ten recent listings per province and source, caps high-volume feeds, and retains permitted Tecnoempleo RSS listings');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
