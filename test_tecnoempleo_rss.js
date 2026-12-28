import assert from 'node:assert/strict';
import {parseTecnoempleoRssDirectory,parseTecnoempleoFeed,mergeTecnoempleoRss,isRetryableTecnoempleoError} from './scripts/merge-tecnoempleo-rss.mjs';
const now=new Date('2026-12-26T12:00:00.000Z');
assert.equal(isRetryableTecnoempleoError(new Error('HTTP 503')),true,'retry transient service unavailable responses');
assert.equal(isRetryableTecnoempleoError(new Error('HTTP 429')),true,'retry rate-limited feeds');
assert.equal(isRetryableTecnoempleoError(new Error('The operation was aborted due to timeout')),true,'retry timed-out feeds');
assert.equal(isRetryableTecnoempleoError(new Error('HTTP 404')),false,'do not retry permanently missing feeds');
const directory='<a href="/alertas-empleo-rss.php?pr=255">Empleo en Huelva</a><a href="https://www.tecnoempleo.com/alertas-empleo-rss.php?pr=1">Empleo en Álava</a><a href="https://evil.example/alertas-empleo-rss.php?pr=2">Empleo en Madrid</a><a href="/alertas-empleo-rss.php?pr=255">Empleo en Huelva</a><a href="/ofertas-trabajo/Huelva">Empleo en Sevilla</a><a href="/alertas-empleo-rss.php?pr=88">Empleo en Lugo</a>';
const feeds=parseTecnoempleoRssDirectory(directory);
assert.deepEqual(feeds,[{province:'Huelva',url:'https://www.tecnoempleo.com/alertas-empleo-rss.php?pr=255'},{province:'Álava',url:'https://www.tecnoempleo.com/alertas-empleo-rss.php?pr=1'},{province:'Lugo',url:'https://www.tecnoempleo.com/alertas-empleo-rss.php?pr=88'}]);
const xml=`<?xml version="1.0"?><rss version="2.0"><channel>
<item><title><![CDATA[Desarrollador/a Java]]></title><link>https://www.tecnoempleo.com/backend-developer-php-typescript-codery/javascript-api-rest/rf-e29c1f1d12be7341a542</link><description><![CDATA[<p>Localidad: Huelva. Contrato indefinido &amp; jornada completa.</p>]]></description><pubDate>Fri, 26 Dec 2026 09:00:00 GMT</pubDate></item>
<item><title>Oferta antigua</title><link>https://www.tecnoempleo.com/ofertas-trabajo/empleo/old-456</link><description>Descripción antigua</description><pubDate>Fri, 01 Jan 2026 09:00:00 GMT</pubDate></item>
<item><title>External URL</title><link>https://evil.example/offer/rf-e29c1f1d12be7341a542</link><description>External</description><pubDate>Fri, 26 Dec 2026 09:00:00 GMT</pubDate></item>
<item><title>Duplicate title</title><link>https://www.tecnoempleo.com/backend-developer-php-typescript-codery/javascript-api-rest/rf-e29c1f1d12be7341a542</link><description>Duplicate</description></item>
</channel></rss>`;
const jobs=parseTecnoempleoFeed(xml,'Huelva',now);
assert.equal(jobs.length,1);
assert.equal(jobs[0].title,'Desarrollador/a Java');
assert.equal(jobs[0].city,'Huelva');
assert.deepEqual(jobs[0].province_hits,['Huelva']);
assert.equal(jobs[0].published,'2026-12-26T09:00:00.000Z');
assert.match(jobs[0].description,/Contrato indefinido/);
assert.equal(jobs[0].source,'Tecnoempleo · RSS (fuente original)');
assert.throws(()=>parseTecnoempleoFeed('<html>blocked</html>','Huelva',now),/valid RSS/);
const previous={jobs:[{t:'Old retained',d:'Old detail',u:'https://www.tecnoempleo.com/ofertas-trabajo/empleo/old-cache',src:'Tecnoempleo · RSS (fuente original)',p:['Huelva'],s:'Empleo — Informática'}],updated_at:'2026-12-25T10:00:00.000Z'};
const source={jobs:[],source_count:2,successful_sources:2,source_errors:[],supplemental_sources:[]};
const duplicateProvinceJob={...jobs[0],province_hits:['Sevilla']};
const partial=mergeTecnoempleoRss(source,{jobs:[...jobs,duplicateProvinceJob],feeds:[...feeds],successful:[{feed:feeds[0]}],failed:[{feed:feeds[1],error:'timeout'}]},now,previous);
assert.equal(partial.jobs.length,2,'keep current RSS jobs and cached jobs during a partial province outage');
assert.deepEqual(partial.jobs.find(job=>job.url===jobs[0].url).province_hits,['Huelva','Sevilla'],'merge repeated provincial RSS entries into one listing visible from every matching province');
assert.equal(partial.supplemental_sources[0].duplicates_skipped,1,'count duplicate RSS items across provincial feeds');
assert.equal(partial.supplemental_sources[0].recent_records_accepted,1);
assert.equal(partial.supplemental_sources[0].status,'partial_success');
assert.equal(partial.supplemental_sources[0].stale_records_reused,1);
assert.equal(partial.successful_sources,3);
const outage=mergeTecnoempleoRss(source,{jobs:[],successful:[],failed:[],error:'network down'},now,previous);
assert.equal(outage.jobs.length,1,'retain the previous Tecnoempleo cache if the source is unavailable');
assert.equal(outage.supplemental_sources[0].status,'stale_fallback');
console.log('Tecnoempleo RSS permission, parser, filtering, deduplication and fallback tests passed.');
