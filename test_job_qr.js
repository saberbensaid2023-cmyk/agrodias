const assert=require('node:assert/strict');
const qrcode=require('./public/qr-generator.js');
const fs=require('node:fs');
const source=fs.readFileSync('public/qr-generator.js','utf8');
const html=fs.readFileSync('index.html','utf8');
assert.equal(typeof qrcode,'function');
for(const url of ['https://agrodias.es/ofertas-empleo-espana/','https://empleo.example.es/oferta?id=123&province=Huelva']){
 const qr=qrcode(0,'M');qr.addData(url,'Byte');qr.make();assert.ok(qr.getModuleCount()>=21);assert.equal(typeof qr.isDark(0,0),'boolean');
}
assert.match(source,/Copyright \(c\) 2009 Kazuhiko Arase/);assert.match(source,/Licensed under the MIT license/);
for(const key of ['qrButton:','qrTitle:','qrHint:','qrCopy:','qrCopied:','qrDownload:','qrClose:','qrError:'])assert.equal((html.match(new RegExp(key.replace(':','\\:'),'g'))||[]).length,4,key+' must be translated into four languages');
assert.match(html,/script\.src = '\/qr-generator\.js'/);assert.match(html,/qr\.addData\(parsed\.href, 'Byte'\)/);assert.match(html,/canvas\.toDataURL\('image\/png'\)/);assert.match(html,/aria-labelledby', 'jobQrDialogTitle'/);assert.match(html,/jobQrDialog\?\.words \|\| words/);
console.log('PASS job QR: local MIT generator, valid QR matrices, four-language dialog, copy and PNG download');
