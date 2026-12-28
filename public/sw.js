'use strict';
const CACHE_NAME = 'agrodias-shell-v70';
const SHELL_URLS = [
  '/',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/manifest.webmanifest',
  '/worker-money.js',
  '/salary-math.js',
  '/daily-work-assistant.js',
  '/job-radar-alerts.js',
  '/worker-guide-assistant.js',
  '/worker-guide-assistant.css',
  '/registro-jornadas-trabajo/',
  '/registro-jornadas-trabajo-agricola/',
  '/comparar-dias-importass/',
  '/entender-documentos-laborales/',
  '/ofertas-empleo-espana/',
  '/formacion-profesional-espana/',
  '/buscar-trabajo-sin-experiencia-espana/',
  '/calcular-salario-dia-hora-caja-kilo/',
  '/calcular-horas-extra-no-pagadas-espana/',
  '/reclamar-horas-extra-no-pagadas-paso-a-paso/',
  '/revisar-nomina-y-convenio-espana/',
  '/centro-ayuda-trabajadores-espana/',
  '/preguntas-vida-laboral-seguridad-social/',
  '/preguntas-jornada-horas-extra-espana/',
  '/preguntas-nomina-salarios-espana/',
  '/preguntas-contratos-vacaciones-espana/',
  '/preguntas-trabajo-agricola-jornadas-reales/'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('agrodias-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Only document navigations are cached. Personal records, uploaded documents,
// job feeds, translations and API responses are deliberately never cached.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      return (await caches.match('/')) || Response.error();
    })
  );
});

self.addEventListener('notificationclick', event => {
  if (event.notification.tag !== 'agrodias-daily-work') return;
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
    for (const client of clients) {
      if ('focus' in client) {
        client.postMessage({ type: 'AGRO_DAILY_WORK_REMINDER' });
        return client.focus();
      }
    }
    return self.clients.openWindow(event.notification.data?.url || '/?dailyWorkCheck=1#agroPageWorker');
  }));
});
