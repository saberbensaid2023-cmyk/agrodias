const fs = require('fs');
const assert = require('assert');
const sitemap = fs.readFileSync('public/sitemap.xml','utf8');
const robots = fs.readFileSync('public/robots.txt','utf8');
const llms = fs.readFileSync('public/llms.txt','utf8');
const key = fs.readFileSync('public/indexnow-key.txt','utf8').trim();
const workflow = fs.readFileSync('.github/workflows/indexnow.yml','utf8');
const html = fs.readFileSync('index.html','utf8');
const dismissalPage = fs.readFileSync('public/que-hacer-si-me-despiden-en-espana/index.html','utf8');
const dismissalArabic = fs.readFileSync('public/ar/que-hacer-si-me-despiden-en-espana/index.html','utf8');
const dismissalFrench = fs.readFileSync('public/fr/que-faire-apres-un-licenciement-en-espagne/index.html','utf8');

const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
assert.ok(!sitemap.includes('\\n'),'Sitemap must not contain literal escaped newline sequences that invalidate XML');
assert.ok(sitemap.trim().startsWith('<?xml') && sitemap.includes('<urlset') && sitemap.includes('</urlset>'),'Sitemap must have a complete XML urlset document');
assert.ok(/^[a-f0-9]{32}$/.test(key),'IndexNow key must be 32 hexadecimal characters');
assert.ok(urls.length >= 10,'Sitemap should contain the SEO landing pages');
assert.ok(urls.includes('https://agrodias.es/que-hacer-si-me-despiden-en-espana/'),'Dismissal guide must be discoverable in sitemap');
for(const url of ['https://agrodias.es/ar/que-hacer-si-me-despiden-en-espana/','https://agrodias.es/fr/que-faire-apres-un-licenciement-en-espagne/']) assert.ok(urls.includes(url),'Localized dismissal guide must be discoverable in sitemap: '+url);
for(const page of [dismissalPage,dismissalArabic,dismissalFrench]) for(const lang of ['es-ES','ar','fr','x-default']) assert.ok(page.includes('hreflang="'+lang+'"'),'Dismissal language versions must have reciprocal '+lang+' alternates');
assert.ok(dismissalPage.includes('<link rel="canonical" href="https://agrodias.es/que-hacer-si-me-despiden-en-espana/">') && dismissalPage.includes('20 días hábiles'),'Dismissal guide must expose its canonical URL and key worker deadline');
assert.ok(dismissalArabic.includes('<html lang="ar" dir="rtl">')&&dismissalArabic.includes('20 يوم عمل')&&dismissalArabic.includes('FAQPage'),'Arabic dismissal guide must be complete, RTL and structured');
assert.ok(dismissalFrench.includes('<html lang="fr">')&&dismissalFrench.includes('20 jours ouvrables')&&dismissalFrench.includes('FAQPage'),'French dismissal guide must be complete and structured');

assert.strictEqual(new Set(urls).size,urls.length,'Sitemap URLs must be unique');
for (const url of urls) {
  assert.ok(llms.includes(url), `Every canonical sitemap page must be discoverable in llms.txt: ${url}`);
}

// Every sitemap entry must resolve to a real, indexable page with its own
// title, description, H1 and self-referencing canonical URL.
const sitemapTitles = [];
const sitemapDescriptions = [];
for (const url of urls) {
  const pathname = new URL(url).pathname;
  const file = pathname === '/' ? 'index.html' : `public${pathname}index.html`;
  assert.ok(fs.existsSync(file), `Sitemap URL must resolve to a local HTML file: ${url}`);
  const page = fs.readFileSync(file, 'utf8');
  const title = page.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const description = page.match(/<meta name="description" content="([^"]*)"/i)?.[1]?.trim();
  const canonical = page.match(/<link rel="canonical" href="([^"]*)"/i)?.[1]?.trim();
  const h1Matches = [...page.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi)];
  const h1 = h1Matches[0]?.[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.ok(title, `Sitemap page must have a title: ${url}`);
  sitemapTitles.push(title.replace(/\s+/g, ' ').trim().toLowerCase());
  assert.ok(description, `Sitemap page must have a meta description: ${url}`);
  sitemapDescriptions.push(description.replace(/\s+/g, ' ').trim().toLowerCase());
  assert.strictEqual(canonical, url, `Sitemap page must use its own canonical URL: ${url}`);
  assert.ok(h1, `Sitemap page must have a visible H1: ${url}`);
  if (pathname === '/') {
    // The homepage is also the multi-view PWA shell; its hidden app views
    // have their own H1. Standalone editorial pages must have exactly one.
    assert.ok(h1Matches.length >= 1, 'Homepage shell must retain its primary H1');
  } else {
    assert.strictEqual(h1Matches.length, 1, `Standalone sitemap page must have exactly one H1: ${url}`);
  }
  assert.ok(!/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(page),
    `Sitemap must not include a noindex page: ${url}`);
}


assert.strictEqual(new Set(sitemapTitles).size, sitemapTitles.length, 'Every indexable sitemap page must have a distinct SEO title');
assert.strictEqual(new Set(sitemapDescriptions).size, sitemapDescriptions.length, 'Every indexable sitemap page must have a distinct meta description');

// Prevent newly published landing pages from becoming orphaned outside the sitemap.
function collectIndexPages(directory) {
  const found = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = require('path').join(directory, entry.name);
    if (entry.isDirectory()) found.push(...collectIndexPages(fullPath));
    else if (entry.isFile() && entry.name === 'index.html') found.push(fullPath);
  }
  return found;
}
for (const file of ['index.html', ...collectIndexPages('public')]) {
  const page = fs.readFileSync(file, 'utf8');
  const robotsMeta = page.match(/<meta\s+name=["']robots["']\s+content=["']([^"']*)["']/i)?.[1] || '';
  if (/\bnoindex\b/i.test(robotsMeta)) continue;
  const canonical = page.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i)?.[1];
  assert.ok(canonical, `Indexable HTML page must declare a canonical URL: ${file}`);
  assert.ok(urls.includes(canonical), `Every indexable public HTML page must be discoverable in sitemap: ${canonical}`);
}


assert.ok(urls.every(url=>url.startsWith('https://agrodias.es/')),'Sitemap must use the canonical custom domain only');
assert.ok(robots.includes('User-agent: OAI-SearchBot') && robots.includes('Allow: /'),'robots.txt must allow OpenAI search crawling');
assert.ok(robots.includes('Sitemap: https://agrodias.es/sitemap.xml'),'robots.txt must point to the canonical sitemap');
assert.ok(llms.includes('https://agrodias.es/sitemap.xml') && llms.includes('https://agrodias.es/transparencia-y-seguridad/'),'AI-readable overview must link to discovery and trust resources');
assert.ok(!llms.includes('\\n'),'AI-readable overview must use real line breaks, not escaped newline text');
assert.ok(llms.includes('https://agrodias.es/fuentes-oficiales-y-metodologia/'),'AI-readable overview must expose the editorial methodology page');
assert.ok(llms.includes('La mayoría del contenido editorial está en español.') && llms.includes('versiones completas en árabe y francés') && llms.includes('español, árabe, inglés y francés'),'AI-readable overview must accurately disclose editorial language coverage and available translated guides');
assert.ok(workflow.includes('api.indexnow.org/indexnow') && workflow.includes('https://agrodias.es/indexnow-key.txt'),'IndexNow workflow must notify search engines using the published key');
assert.ok(workflow.includes('public/sitemap.xml') && workflow.includes('main'),'IndexNow workflow must submit the current main-branch sitemap');
assert.ok(html.includes('function makeTickerSequence(l)') && html.includes('function renderTicker(l)') && html.includes('viewport.dir=direction') && html.includes("viewport.style.justifyContent='flex-start'") && html.includes('const from=rtl?0:-distance,to=rtl?-distance:0') && html.includes('track.animate(') && html.includes('iterations:Infinity,easing:\'linear\'') && html.includes("track.addEventListener('mouseenter'"),'News ticker must measure one exact sequence and animate right in LTR / left in RTL');
assert.ok(html.includes("localStorage.setItem('agroNewsFeedCache_'+category,JSON.stringify(raw))") && html.includes("localStorage.getItem('agroNewsFeedCache_'+category)||'[]'") && html.includes("translate(x.title,l).catch(()=>x.originalTitle||x.title)" ) && html.includes('cached:'),'News ticker must retain its last successful feed and survive translation-provider failures');
assert.ok(html.includes('<title>AgroDías: herramientas de trabajo, jornadas y empleo en España</title>'),'Homepage title must target the main worker-intent topics');
assert.ok(html.includes('Controla jornadas, calcula tu salario') || html.includes('registra días trabajados, controla jornadas, calcula tu salario'),'Homepage description must include clear workday and salary search intent');
assert.ok(html.includes('id="workerTabDays"') && html.includes('id="workerTabPay"') && html.includes('id="workerTabCompanies"') && html.includes('id="workerTabBenefits"'),'Worker tools must be consolidated into four task-based tabs');
assert.ok(html.includes("daily:['dailyWorkLog','workJourney','workRecordsDetails','auditHistory']") === false && html.includes("worker:['dailyWorkLog','workJourney','workRecordsDetails','auditHistory','salaryTracker'"),'Existing workday, salary and employer tools must be mounted inside the unified worker hub');
assert.ok(html.includes("requested==='daily'||requested==='benefits'?'worker':requested"),'Legacy daily and benefits entry points must open the corresponding worker hub tabs');
assert.ok(html.includes('registra días trabajados, controla jornadas, calcula tu salario, revisa nóminas y consulta ayudas y empleo'),'Homepage meta description must target workday, salary, payslip and benefits intent');

const sitemapEntries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => {
  const block = match[1];
  const loc = block.match(/<loc>(.*?)<\/loc>/)?.[1];
  const alternates = [...block.matchAll(/<xhtml:link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*\/>/g)]
    .map(item => ({ lang: item[1], href: item[2] }));
  return { loc, alternates };
});
const sitemapByUrl = new Map(sitemapEntries.map(entry => [entry.loc, entry]));
for (const entry of sitemapEntries) {
  if (!entry.alternates.length) continue;
  const languages = entry.alternates.map(item => item.lang);
  assert.strictEqual(new Set(languages).size, languages.length, `hreflang values must be unique for ${entry.loc}`);
  assert.ok(entry.alternates.some(item => item.href === entry.loc), `Localized sitemap entry must reference itself: ${entry.loc}`);
  for (const alternate of entry.alternates) {
    const target = sitemapByUrl.get(alternate.href);
    assert.ok(target, `hreflang target must also exist in sitemap: ${alternate.href}`);
    assert.deepStrictEqual(
      target.alternates.map(item => [item.lang, item.href]).sort(),
      entry.alternates.map(item => [item.lang, item.href]).sort(),
      `hreflang cluster must be reciprocal and identical between ${entry.loc} and ${alternate.href}`
    );
  }
}
assert.ok(sitemapEntries.every(entry => /^https:\/\/agrodias\.es\//.test(entry.loc) || entry.loc === 'https://agrodias.es/'), 'Every sitemap entry must use the canonical host');

for (const entry of sitemapEntries) {
  if (!entry.alternates.length) continue;
  const pathname = new URL(entry.loc).pathname;
  const file = pathname === '/' ? 'index.html' : `public${pathname}index.html`;
  const page = fs.readFileSync(file, 'utf8');
  const htmlLang = page.match(/<html[^>]*lang=["']([^"']+)["']/i)?.[1];
  for (const alternate of entry.alternates) {
    assert.ok(page.includes(`hreflang="${alternate.lang}"`) && page.includes(`href="${alternate.href}"`),
      `HTML page must publish its sitemap hreflang alternate ${alternate.lang}: ${entry.loc}`);
  }
  const selfLanguage = entry.alternates.find(item => item.href === entry.loc)?.lang;
  if (selfLanguage) {
    const expectedHtmlLang = selfLanguage === 'es-ES' ? 'es' : selfLanguage;
    assert.ok(htmlLang === expectedHtmlLang || htmlLang?.startsWith(expectedHtmlLang + '-'),
      `HTML lang must match the page's self hreflang (${selfLanguage}): ${entry.loc}`);
  }
}


console.log('PASS discovery SEO: canonical sitemap, OAI-SearchBot, AI-readable overview, IndexNow notification and reciprocal multilingual sitemap, RTL news ticker');
