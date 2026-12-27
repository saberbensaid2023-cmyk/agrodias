'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const page=fs.readFileSync('public/contacto/index.html','utf8');
const fn=fs.readFileSync('supabase/functions/support-submit/index.ts','utf8');
const migration=fs.readFileSync('supabase/migrations/202612270002_private_support_inbox.sql','utf8');
for(const lang of ['es','ar','en','fr']) assert.ok(page.includes(lang+':{'), 'Contact page must provide '+lang+' copy');
assert.ok(page.includes('name="robots" content="noindex,follow"'),'Contact setup page must stay out of search until legal information is complete');
assert.ok(page.includes('Formulario en preparación') && page.includes('No introduzcas ni envíes datos personales'),'Do not collect personal data before the controller notice is ready');
assert.ok(page.includes('data-lang="ar"') && page.includes('document.documentElement.dir=lang==="ar"?"rtl"'),'Arabic contact page must switch to RTL');
for(const path of ['public/quienes-somos/index.html','public/transparencia-y-seguridad/index.html','public/herramientas-trabajadores-espana/index.html']){
  assert.ok(fs.readFileSync(path,'utf8').includes('/contacto/'),'Contact page must be discoverable from '+path);
}
assert.ok(fn.includes('cf-connecting-ip') && !/request\.headers\.get\(['"]x-forwarded-for['"]\)/.test(fn) && !/request\.headers\.get\(['"]x-real-ip['"]\)/.test(fn),'Support endpoint must use the trusted Cloudflare client-IP header and reject spoofable forwarding-header fallbacks');
assert.ok(fn.includes('request.body.getReader()') && fn.includes('totalBytes > 9000') && fn.includes('await reader.cancel()') && !fn.includes('await request.text()'),'Support endpoint must stop streaming and cancel as soon as the actual request body exceeds 9 KB');
assert.ok(fn.includes('body.website') && fn.includes('rate_limit'),'Support endpoint must include a honeypot and server-side rate limiting');
assert.ok(fn.includes('message.length > 4000') && fn.includes('email.length > 254'),'Support endpoint must validate field lengths');
assert.ok(migration.includes('enable row level security') && migration.includes('revoke all on function'),'Support storage and submission RPC must be private');
assert.ok(migration.includes('interval \'90 days\'') && migration.includes('interval \'24 hours\''),'Support data retention and rate-limit cleanup must be bounded');
console.log('PASS contact page safety, four-language copy, discoverability, anti-spam and private storage');
