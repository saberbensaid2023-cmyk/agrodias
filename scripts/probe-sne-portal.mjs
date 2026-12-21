const urls = [
  'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/busquedaOfertas.do?CA=04&modo=inicio',
  'https://www.sistemanacionalempleo.es/OfertaDifusionWEB/busquedaOfertas.do?CA=05&modo=inicio'
];
function decodeHtml(buffer) { return new TextDecoder('iso-8859-1').decode(buffer); }
function stripHtml(value) { return value.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&aacute;/gi, 'á').replace(/&eacute;/gi, 'é').replace(/&iacute;/gi, 'í').replace(/&oacute;/gi, 'ó').replace(/&uacute;/gi, 'ú').replace(/&ntilde;/gi, 'ñ').replace(/&uuml;/gi, 'ü').replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+/g, ' ').trim(); }
for (const url of urls) {
  const response = await fetch(url, { headers: { 'User-Agent': 'AgroDiasPublicJobsResearch/1.0 (+https://agrodias.onrender.com)', 'Accept': 'text/html,application/xhtml+xml' }, signal: AbortSignal.timeout(25000) });
  const html = decodeHtml(await response.arrayBuffer());
  const formMatches = [...html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)];
  const searchForm = formMatches.find(match => /busquedaOfertasForm/i.test(match[1]));
  const formFields = searchForm ? [...searchForm[2].matchAll(/<(?:input|select|textarea)\b([^>]*)>/gi)].slice(0, 80).map(field => ({ name: field[1].match(/\bname\s*=\s*["']([^"']+)/i)?.[1] || '', value: field[1].match(/\bvalue\s*=\s*["']([^"']*)/i)?.[1] || '', type: field[1].match(/\btype\s*=\s*["']([^"']*)/i)?.[1] || '' })) : [];
  const detailLinks = [...html.matchAll(/href\s*=\s*["']([^"']*detalleOferta\.do[^"']*)["']/gi)].map(m => m[1].replace(/&amp;/g, '&'));
  const cookie = (response.headers.get('set-cookie') || '').split(';')[0];
  const field = name => formFields.find(x => x.name === name)?.value || '';
  const formAction = new URL(searchForm?.[1].match(/action\s*=\s*["']([^"']+)/i)?.[1] || '/OfertaDifusionWEB/busquedaOfertas.do?modo=continuar', url);
  const postBody = new URLSearchParams({ idFlujo: field('idFlujo'), CA: field('CA'), palabraBusqueda: '', sectorProfesional: '', botonNavegacion: 'Enviar' });
  const postResponse = await fetch(formAction, { method: 'POST', body: postBody, headers: { 'User-Agent': 'AgroDiasPublicJobsResearch/1.0 (+https://agrodias.onrender.com)', 'Accept': 'text/html,application/xhtml+xml', 'Content-Type': 'application/x-www-form-urlencoded', Referer: response.url, ...(cookie ? { Cookie: cookie } : {}) }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  const postHtml = decodeHtml(await postResponse.arrayBuffer());
  const postLinks = [...postHtml.matchAll(/href\s*=\s*["']([^"']*detalleOferta\.do[^"']*)["']/gi)].map(m => m[1].replace(/&amp;/g, '&'));
  const detailUrl = detailLinks[0] ? new URL(detailLinks[0], url) : null;
  let stable = null;
  if (detailUrl) {
    const stableUrl = new URL('/OfertaDifusionWEB/detalleOferta.do', url);
    stableUrl.searchParams.set('modo', 'inicio'); stableUrl.searchParams.set('id', detailUrl.searchParams.get('id') || ''); stableUrl.searchParams.set('CA', detailUrl.searchParams.get('CA') || '');
    const d = await fetch(stableUrl, { headers: { 'User-Agent': 'AgroDiasPublicJobsResearch/1.0 (+https://agrodias.onrender.com)', Referer: response.url }, signal: AbortSignal.timeout(25000) });
    stable = { url: stableUrl.href, status: d.status, text: stripHtml(decodeHtml(await d.arrayBuffer())).slice(0, 1400) };
  }
  console.log(JSON.stringify({ url, status: response.status, formAction: formAction.href, formFields, latestDetailLinks: detailLinks.length, latestFirst: detailLinks.slice(0, 2), postStatus: postResponse.status, postFinalUrl: postResponse.url, postBytes: Buffer.byteLength(postHtml), postDetailLinks: postLinks.length, postSample: stripHtml(postHtml).slice(-1800), stable }));
}
