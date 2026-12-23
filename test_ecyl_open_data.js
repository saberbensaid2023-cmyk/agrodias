'use strict';
const assert = require('node:assert/strict');
(async () => {
  const { mapEcylRecords, mergeEcylData } = await import('./scripts/merge-ecyl-open-data.mjs');
  const now = new Date('2026-12-21T12:00:00Z');
  const records = [
    { titulo: 'Operario de almacén', provincia: 'Valladolid', localidad: 'Medina del Campo', fecha_publicacion: '2026-12-20', descripcion: '<p>Turno de mañana</p>', identificador: '1', enlace_al_contenido: 'https://datosabiertos.jcyl.es/web/jcyl/Empleo/oferta/1' },
    { titulo: 'Peón agrícola', provincia: 'Zamora', fecha_publicacion: '2026-12-01', descripcion: 'Campaña', identificador: '2', enlace_al_contenido: 'https://empleo.jcyl.es/oferta/2' },
    { titulo: 'Sin provincia', provincia: 'Otra', fecha_publicacion: '2026-12-20', identificador: '3', enlace_al_contenido: 'https://datosabiertos.jcyl.es/oferta/3' },
    { titulo: 'Antigua', provincia: 'León', fecha_publicacion: '2026-10-01', identificador: '4', enlace_al_contenido: 'https://datosabiertos.jcyl.es/oferta/4' },
    { titulo: 'Fecha no válida', provincia: 'Burgos', fecha_publicacion: '2026-02-31', identificador: '5', enlace_al_contenido: 'https://datosabiertos.jcyl.es/oferta/5' },
    { titulo: 'Dominio externo', provincia: 'Segovia', fecha_publicacion: '2026-12-20', identificador: '6', enlace_al_contenido: 'https://example.com/job/6' },
    { titulo: 'No segura', provincia: 'Soria', fecha_publicacion: '2026-12-20', identificador: '7', enlace_al_contenido: 'http://datosabiertos.jcyl.es/job/7' }
  ];
  const jobs = mapEcylRecords(records, now, 30);
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs.map(j => j.province_hits[0]).sort(), ['Valladolid', 'Zamora']);
  assert.equal(jobs[0].city, 'Medina del Campo');
  assert.equal(jobs[0].municipality, 'Medina del Campo');
  assert.equal(jobs[0].source, 'ECYL / Datos Abiertos de Castilla y León');
  assert.equal(jobs[0].description, 'Turno de mañana');
  const source = { source_count: 45, successful_sources: 20, jobs: [{ title: 'EURES' }] };
  const merged = mergeEcylData(source, { results: records }, now);
  assert.equal(merged.source_count, 46);
  assert.equal(merged.successful_sources, 21);
  assert.equal(merged.jobs.length, 3);
  assert.equal(merged.supplemental_sources[0].geographic_scope, 'Castilla y León');
  assert.equal(merged.jobs[1].province_hits[0], 'Valladolid');
  console.log('PASS ECYL open-data mapping, validation, and source accounting');
})().catch(error => { console.error(error); process.exitCode = 1; });
