import assert from 'node:assert/strict';
import { fetchEuresRegion, mergeEuresResults } from './scripts/merge-eures-direct.mjs';

const now = new Date('2026-12-23T12:00:00.000Z');
const region = { code:'es61', name:'Andalucía', sector:'EURES Andalucía' };
const calls = [];
const fetchMock = async (url, options) => {
  calls.push({url,options});
  return {
    ok:true,
    url:'https://europa.eu/eures/api/jv-searchengine/public/jv-search/search',
    text:async()=>JSON.stringify({jvs:[{
      id:'ES-EURES-123',title:'Peón agrícola',description:'<p>Centro ubicado en Moguer.</p>',
      creationDate:Date.parse('2026-12-22T10:00:00Z'),
      locationMap:{province:['ES615']}
    }]})
  };
};
const jobs = await fetchEuresRegion(region, now, fetchMock);
assert.equal(calls.length,1);
assert.equal(calls[0].options.method,'POST');
assert.equal(calls[0].options.redirect,'follow');
assert.equal(jobs.length,1);
assert.equal(jobs[0].title,'Peón agrícola');
assert.equal(jobs[0].province_hits[0],'Huelva');
assert.equal(jobs[0].source,'EURES / Autoridad Laboral Europea');
assert.ok(jobs[0].url.includes('/ES-EURES-123?lang=es'));

const source = {
  source_count:45,successful_sources:0,
  source_errors:[
    {sector:'EURES Andalucía',error:'HTTPError',detail:'HTTP 307'},
    {sector:'EURES Aragón',error:'HTTPError',detail:'HTTP 307'},
    {sector:'Agricultura y alimentación',error:'URLError',detail:'timed out'}
  ],
  jobs:[{url:'https://example.test/old',title:'Old job'}],
  supplemental_sources:[]
};
const merged = mergeEuresResults(source,[
  {region,jobs},
  {region:{code:'es24',name:'Aragón',sector:'EURES Aragón'},error:new Error('timeout')}
],now);
assert.equal(merged.source_count,45,'EURES fallback replaces failed regions; it does not invent extra sources');
assert.equal(merged.successful_sources,1);
assert.equal(merged.jobs.length,2);
assert.ok(!merged.source_errors.some(error=>error.sector==='EURES Andalucía'));
assert.ok(merged.source_errors.some(error=>error.sector==='EURES Aragón'));
assert.ok(merged.source_errors.some(error=>error.sector==='Agricultura y alimentación'));
assert.equal(merged.supplemental_sources[0].recent_records_accepted,1);

console.log('PASS EURES direct fallback preserves POST requests, maps NUTS3 provinces and replaces only recovered source errors');
