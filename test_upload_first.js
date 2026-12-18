'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const checks=[
 ['multi-file PDF input is enabled',/<input id="pdfFile" type="file" accept="application\/pdf,\.pdf" multiple/.test(html)],
 ['maximum five PDFs per batch is enforced',/selected\.length>5/.test(html)],
 ['aggregate upload size is capped at 50 MB',/total>50\*1024\*1024/.test(html)],
 ['each PDF is capped at 20 MB',/file\.size>20\*1024\*1024/.test(html)],
 ['PDFs are extracted sequentially and separately',/for\(let i=0;i<selected\.length;i\+\+\)/.test(html)&&/textExports\.map\(item=>'===== '\+item\.name/.test(html)],
 ['multiple-file detailed OCR is not falsely enabled',/const single=selected\.length===1&&history\.length===1/.test(html)&&/runOcr\.disabled=!single/.test(html)],
 ['document review history stores metadata only',/agrodias_document_history_v1/.test(html)&&/history\.push\(\{name:file\.name,type:classification\.type,pages:pageCount,date:new Date\(\)\.toISOString\(\)\}\)/.test(html)],
 ['document history can be cleared',/clearDocumentHistory/.test(html)&&/removeItem\('agrodias_document_history_v1'\)/.test(html)],
 ['ad inventory slots remain available',/data-ad-slot="top"/.test(html)&&/data-ad-slot="bottom"/.test(html)],
 ['manual data entry remains optional',/details\.className='manual-details'/.test(html)]
];
let failed=0;for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)failed++}
console.log(`\n${checks.length-failed}/${checks.length} upload-first checks passed`);
if(failed)process.exit(1);
