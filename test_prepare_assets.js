const fs=require('fs'),assert=require('assert'),path=require('path');
const script=fs.readFileSync(path.join(__dirname,'scripts/prepare-assets.mjs'),'utf8');
const pkg=JSON.parse(fs.readFileSync(path.join(__dirname,'package.json'),'utf8'));
const checks=[
 ['resolves package roots without package.json subpath exports',script.includes('require.resolve(packageName)')&&!script.includes("require.resolve('pdfjs-dist/package.json')")],
 ['pins dependency versions',Object.entries({'pdfjs-dist':'4.2.67','tesseract.js':'5.1.1','tesseract.js-core':'5.1.1'}).every(([k,v])=>pkg.devDependencies[k]===v)],
 ['checks exact installed versions',script.includes('data.version !== EXPECTED[packageName]')],
 ['compresses raw traineddata into gzip files',script.includes('gzipSync(rawBytes')&&script.includes('`${lang}.traineddata.gz`')],
 ['packages all four OCR languages',script.includes("['spa', 'ara', 'eng', 'fra']")],
 ['retries downloads with timeout',script.includes('attempts = 3')&&script.includes('AbortController')],
 ['falls back to jsDelivr when GitHub raw is unavailable',script.includes('cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@main/')&&script.includes('all mirrors')],
 ['copies local PDF.js worker',script.includes("'pdf.worker.min.mjs'")],
 ['copies Tesseract WASM core',script.includes("'tesseract-core.wasm.js'")],
 ['writes SHA-256 asset manifest',script.includes('createHash(\'sha256\')')&&script.includes('asset-manifest.json')]
];
for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);assert(ok,name)}
console.log(`${checks.length}/${checks.length} asset-preparation checks passed`);
