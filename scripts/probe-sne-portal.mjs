const urls = [
  'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/busquedaOfertas.do?CA=04&modo=inicio',
  'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/busquedaOfertas.do?CA=05&modo=inicio'
];
for (const url of urls) {
  const response = await fetch(url, { headers: { 'User-Agent': 'AgroDiasPublicJobsResearch/1.0 (+https://agrodias.onrender.com)', 'Accept': 'text/html,application/xhtml+xml' }, signal: AbortSignal.timeout(25000) });
  const html = await response.text();
  const forms = [...html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)].map(match => ({
    attrs: match[1].slice(0, 500),
    fields: [...match[2].matchAll(/<(?:input|select|textarea)\b([^>]*)>/gi)].slice(0, 80).map(field => field[1].match(/\bname\s*=\s*["']([^"']+)/i)?.[1] || '(unnamed)')
  }));
  const detailLinks = [...html.matchAll(/href\s*=\s*["']([^"']*detalleOferta\.do[^"']*)["']/gi)].slice(0, 12).map(m => m[1].replace(/&amp;/g, '&'));
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim() || '';
  console.log(JSON.stringify({ url, status: response.status, finalUrl: response.url, contentType: response.headers.get('content-type'), bytes: Buffer.byteLength(html), title, forms, detailLinks, hasOfferCount: /Número Total Ofertas/i.test(html), bodySample: html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 900) }));
}
