const fs=require('fs');
const html=fs.readFileSync('index.html','utf8');
const pages=[['agroPageNews','agroNewsPageTitle'],['agroPageBenefits','benefitsPageTitle'],['agroPageJobs','publishedJobsTitle'],['agroPageTraining','trainingPageTitle'],['agroPageServices','servicesPageTitle']];
for(const [pageId,titleId] of pages){
 const pageStart=html.indexOf('id="'+pageId+'"');
 if(pageStart<0)throw new Error('Missing page shell: '+pageId);
 const shell=html.slice(pageStart,html.indexOf('>',pageStart)+1);
 if(!shell.includes('aria-labelledby="'+titleId+'"'))throw new Error(pageId+' does not label its page with '+titleId);
 const titleStart=html.indexOf('id="'+titleId+'"');
 if(titleStart<0)throw new Error('Missing page title: '+titleId);
 const before=html.slice(Math.max(0,titleStart-30),titleStart);
 if(!new RegExp('<h1\\b[^>]*$').test(before))throw new Error(titleId+' is not an H1');
 const end=html.indexOf('</h1>',titleStart);
 if(end<0||['</h2>','</h3>','</h4>'].some(tag=>{const i=html.indexOf(tag,titleStart);return i>=0&&i<end;}))throw new Error(titleId+' has a mismatched heading closing tag');
}
for(const marker of ['id="benefitsPageTitle" class="agro-page-title"><span data-i18n="benefitTitle"','id="trainingPageTitle" class="agro-page-title" data-training="title"','id="servicesPageTitle" class="agro-page-title" data-page-i18n="servicesTitle"','id="publishedJobsTitle" class="agro-page-title"',"page?.querySelector('h1,h2,h3')"]){if(!html.includes(marker))throw new Error('Heading translation or focus wiring missing: '+marker);}
console.log('PASS: internal page headings have matching H1 tags, page-level ARIA labels, and preserved translation/focus hooks.');
