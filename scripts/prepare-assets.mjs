import { createRequire } from 'node:module';
import { mkdir, copyFile, cp, access, readFile, writeFile, stat } from 'node:fs/promises';
import { dirname, join, resolve, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const vendor = join(root, 'vendor');
const pdfOut = join(vendor, 'pdfjs');
const tessOut = join(vendor, 'tesseract');
const coreOut = join(tessOut, 'core');
const langOut = join(tessOut, 'lang');
const EXPECTED = { 'pdfjs-dist': '4.2.67', 'tesseract.js': '5.1.1', 'tesseract.js-core': '5.1.1' };

// Resolve the package entry point first, then walk upward. This avoids relying
// on package.json being exported (some npm packages intentionally block it).
async function findPackageRoot(packageName) {
  let entry;
  try { entry = require.resolve(packageName); }
  catch (error) { throw new Error(`Dependency ${packageName} is missing. Run npm install first. (${error.message})`); }
  let dir = dirname(entry);
  while (true) {
    const manifest = join(dir, 'package.json');
    try {
      const data = JSON.parse(await readFile(manifest, 'utf8'));
      if (data.name === packageName) {
        if (data.version !== EXPECTED[packageName]) {
          throw new Error(`${packageName} version ${data.version} found; expected exactly ${EXPECTED[packageName]}.`);
        }
        return dir;
      }
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
    const parent = dirname(dir);
    if (parent === dir || dir === parse(dir).root) break;
    dir = parent;
  }
  throw new Error(`Could not locate package root for ${packageName} from ${entry}.`);
}

async function copyRequired(source, destination) {
  try { await access(source); }
  catch { throw new Error(`Required package asset not found: ${source}`); }
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
  const info = await stat(destination);
  if (info.size < 1000) throw new Error(`Copied asset appears incomplete: ${destination} (${info.size} bytes)`);
  return { path: destination.slice(root.length + 1).replaceAll('\\', '/'), bytes: info.size };
}

async function fetchWithRetry(url, attempts = 3) {
  const mirror = url.replace(
    'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/',
    'https://cdn.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@main/'
  );
  const urls = [...new Set([url, mirror])];
  const failures = [];
  for (const candidate of urls) {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45_000);
      try {
        const response = await fetch(candidate, {
          signal: controller.signal,
          headers: { 'User-Agent': 'AgroDias-asset-preparer/2.14' }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        // GitHub/CDN serves traineddata as raw binary. Reject HTML error pages and tiny/truncated responses.
        if (bytes.length < 100_000 || (bytes[0] === 0x3c && bytes[1] === 0x21)) {
          throw new Error(`Downloaded data is not a valid traineddata binary (${bytes.length} bytes)`);
        }
        console.log(`OCR_LANGUAGE_DOWNLOAD_OK ${candidate} bytes=${bytes.length}`);
        return bytes;
      } catch (error) {
        failures.push(`${candidate} attempt ${attempt}: ${error?.message || error}`);
        if (attempt < attempts) await new Promise(resolve => setTimeout(resolve, attempt * 1200));
      } finally {
        clearTimeout(timeout);
      }
    }
  }
  throw new Error(`Failed to download OCR language data from all mirrors: ${failures.join(' | ').slice(-900)}`);
}

await mkdir(pdfOut, { recursive: true });
await mkdir(tessOut, { recursive: true });
await mkdir(coreOut, { recursive: true });
await mkdir(langOut, { recursive: true });

const pdfRoot = await findPackageRoot('pdfjs-dist');
const tessRoot = await findPackageRoot('tesseract.js');
const coreRoot = await findPackageRoot('tesseract.js-core');
const copied = [];
copied.push(await copyRequired(join(pdfRoot, 'build', 'pdf.min.mjs'), join(pdfOut, 'pdf.min.mjs')));
copied.push(await copyRequired(join(pdfRoot, 'build', 'pdf.worker.min.mjs'), join(pdfOut, 'pdf.worker.min.mjs')));
copied.push(await copyRequired(join(tessRoot, 'dist', 'tesseract.min.js'), join(tessOut, 'tesseract.min.js')));
copied.push(await copyRequired(join(tessRoot, 'dist', 'worker.min.js'), join(tessOut, 'worker.min.js')));

const coreSource = coreRoot;
const requiredCoreFiles = ['tesseract-core.wasm.js', 'tesseract-core-simd.wasm.js', 'tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'];
for (const name of requiredCoreFiles) {
  try { await access(join(coreSource, name)); }
  catch { throw new Error(`Required Tesseract core file is missing: ${join(coreSource, name)}`); }
}
await cp(coreSource, coreOut, { recursive: true, force: true });

for (const lang of ['spa', 'ara', 'eng', 'fra']) {
  const url = `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/${lang}.traineddata`;
  const rawBytes = await fetchWithRetry(url);
  // Tesseract.js loads compressed language files; compress the official raw model at build time.
  const bytes = gzipSync(rawBytes, { level: 9 });
  const destination = join(langOut, `${lang}.traineddata.gz`);
  await writeFile(destination, bytes);
  copied.push({ path: destination.slice(root.length + 1).replaceAll('\\', '/'), bytes: bytes.length });
}

// Record exact local asset sizes and SHA-256 hashes for reproducible checks.
const manifest = [];
for (const item of copied) {
  const bytes = await readFile(join(root, item.path));
  manifest.push({ ...item, sha256: createHash('sha256').update(bytes).digest('hex') });
}
const { readdir } = await import('node:fs/promises');
for (const name of await readdir(coreOut)) {
  const path = join(coreOut, name);
  const info = await stat(path);
  if (info.isFile()) {
    const bytes = await readFile(path);
    manifest.push({ path: path.slice(root.length + 1).replaceAll('\\', '/'), bytes: info.size, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
}
await writeFile(join(vendor, 'asset-manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), versions: EXPECTED, assets: manifest }, null, 2) + '\n');
console.log(`Prepared ${manifest.length} local assets. PDF.js, OCR worker, WASM and Spanish, Arabic, English and French language data are packaged.`);
console.log('Runtime network access is not required for PDF reading or OCR when served from this folder.');
