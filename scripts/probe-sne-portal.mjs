const urls = [
  'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/busquedaOfertas.do?CA=04&modo=inicio',
  'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/busquedaOfertas.do?CA=05&modo=inicio'
];
function decodeHtml(buffer) { return new TextDecoder('iso-8859-1').decode(buffer); }
function stripHtml(value) { return value.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&aacute;/gi, 'á').replace(/&eacute;/gi, 'é').replace(/&iacute;/gi, 'í').replace(/&oacute;/gi, 'ó').replace(/&uacute;/gi, 'ú').replace(/&ntilde;/gi, 'ñ').replace(/&uuml;/gi, 'ü').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+/g, ' ').trim(); }
for (const url of urls) {
  const response = await fetch(url, { headers: { 'User-Agent': 'AgroDiasPublicJobsResearch/1.0 (+https://agrodias.onrender.com)', 'Accept': 'text/html,application/xhtml+xml' }, signal: AbortSignal.timeout(25000) });
  const html = decodeHtml(await response.arrayBuffer());
  const formMatch = html.match(/<form\b([^>]*)>([\s\S]*?)<\/form>/i);
  const formFields = formMatch ? [...formMatch[2].matchAll(/<(?:input|select|textarea)\b([^>]*)>/gi)].slice(0, 80).map(field => ({ name: field[1].match(/\bname\s*=\s*["']([^"']+)/i)?.[1] || '', value: field[1].match(/\bvalue\s*=\s*["']([^"']*)/i)?.[1] || '', type: field[1].match(/\btype\s*=\s*["']([^"']*)/i)?.[1] || '' })) : [];
  const detailLinks = [...html.matchAll(/href\s*=\s*["']([^"']*detalleOferta\.do[^"']*)["']/gi)].slice(0, 12).map(m => m[1].replace(/&amp;/g, '&'));
  const cookie = (response.headers.get('set-cookie') || '').split(';')[0];
  let detail = null;
  if (detailLinks[0]) {
    const detailUrl = new URL(detailLinks[0], url).href;
    const d = await fetch(detailUrl, { headers: { 'User-Agent': 'AgroDiasPublicJobsResearch/1.0 (+https://agrodias.onrender.com)', 'Accept': 'text/html,application/xhtml+xml', ...(cookie ? { Cookie: cookie } : {}), Referer: response.url }, signal: AbortSignal.timeout(25000) });
    const detailHtml = stripHtml(decodeHtml(await d.arrayBuffer()));
    detail = { status: d.status, finalUrl: d.url, bytes: detailHtml.length, sample: detailHtml.slice(0, 2200), hasOfferId: /Datos de la oferta número/i.test(detailHtml), hasProvince: /Provincia:/i.test(detailHtml) };
  }
  console.log(JSON.stringify({ url, status: response.status, finalUrl: response.url, contentType: response.headers.get('content-type'), bytes: Buffer.byteLength(html), formAttrs: formMatch?.[1] || '', formFields, formSnippet: formMatch?.[0].slice(0, 3200) || '', detailLinks, detail, hasOfferCount: /Número Total Ofertas/i.test(html), pageText: stripHtml(html).slice(-1800) }));
}
