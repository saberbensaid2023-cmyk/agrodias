const fs=require('fs');
const html=fs.readFileSync('index.html','utf8');
const radar=fs.readFileSync('public/job-radar-alerts.js','utf8');
const sw=fs.readFileSync('public/sw.js','utf8');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
for(const key of ['id="publishedJobsPanel"','id="publishedJobsSector"','id="publishedJobsProvince"','id="publishedJobsMunicipality"','id="publishedJobsQuery"','agro:job-radar-results','id="salaryEarned"','id="salaryReceived"','id="salaryDifference"']) {
  if(!html.includes(key)) throw new Error('Missing existing jobs or pay comparison integration: '+key);
}
if(!html.includes('<script src="/job-radar-alerts.js"></script>')) throw new Error('Saved radar script is not loaded');
for(const key of ['agrodias_job_radar_v1','seenIds','Notification.requestPermission','new Notification','localStorage','sameFilters','publishedJobsRadius','radiusRequired']) {
  if(!radar.includes(key)) throw new Error('Missing saved radar behavior: '+key);
}
for(const lang of ['es','ar','en','fr']) if(!radar.includes(lang+': {')) throw new Error('Missing '+lang+' radar localization');
if(!radar.includes('notificaciones push')||!radar.includes('push notifications')||!radar.includes('notifications push')) throw new Error('Must disclose that closed-app push alerts are not enabled');
if(!sw.includes("agrodias-shell-v69")||!sw.includes("'/job-radar-alerts.js'")) throw new Error('PWA shell does not cache the radar script');
if(!pkg.scripts.test.includes('test_job_radar_alerts.js')) throw new Error('Radar test is not part of npm test');
console.log('PASS saved job radar, local new-offer detection, four languages and existing pay comparison reuse');
