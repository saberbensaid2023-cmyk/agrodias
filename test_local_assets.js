const fs=require('fs');const html=fs.readFileSync('index.html','utf8');
const checks=[
 ['PDF.js loads from local module path',/import\(['"]\.\/vendor\/pdfjs\/pdf\.min\.mjs['"]\)/.test(html)],
 ['PDF worker uses local module path',/\.\/vendor\/pdfjs\/pdf\.worker\.min\.mjs/.test(html)],
 ['Tesseract loads from local path',/script\.src\s*=\s*['"]\.\/vendor\/tesseract\/tesseract\.min\.js['"]/.test(html)],
 ['OCR worker and core are local',/workerPath:'\.\/vendor\/tesseract\/worker\.min\.js'/.test(html)&&html.includes("corePath:'./vendor/tesseract/core/'")],
 ['document OCR supports Spanish, Arabic, English and French selection',/option value="spa"/.test(html)&&/option value="ara"/.test(html)&&/option value="eng"/.test(html)&&/option value="fra"/.test(html)&&/createWorker\(ocrLanguage\.value/.test(html)],
 ['No runtime CDN dependency remains',!/https:\/\/(cdnjs|cdn\.jsdelivr\.net|unpkg\.com|tessdata\.projectnaptha\.com)/.test(html)],
 ['Asset preparation script exists',fs.existsSync('scripts/prepare-assets.mjs')],
];let failed=0;for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)failed++;}console.log(`${checks.length-failed}/${checks.length} local asset checks passed`);process.exitCode=failed?1:0;
