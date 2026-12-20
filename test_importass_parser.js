const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const a=html.indexOf('function parseMonthlyImportassRows('),b=html.indexOf('function auditMonthlyImportassRows(',a);
assert(a>=0&&b>a,'Importass parser must exist');
const ctx={};vm.createContext(ctx);vm.runInContext(html.slice(a,b)+';globalThis.parseMonthlyImportassRows=parseMonthlyImportassRows;',ctx);
const fixture=process.argv[2]||path.join(__dirname,'fixtures/importass_synthetic.json');
const pages=JSON.parse(fs.readFileSync(fixture,'utf8'));
const rows=ctx.parseMonthlyImportassRows(pages);
const total=rows.reduce((n,r)=>n+r.value,0);
const totals=Object.fromEntries([...new Set(rows.map(r=>r.company))].map(c=>[c,rows.filter(r=>r.company===c).reduce((n,r)=>n+r.value,0)]));
if(!process.argv[2]){
  assert.equal(rows.length,6,'synthetic fixture should produce six monthly rows');
  assert.equal(total,28,'synthetic fixture total should be 28 days');
  assert.deepEqual(totals,{'TEMPRA BERRIES SL':12,'GOROFRES S.A.T.':15,'IMAN TEMPORING E.T.T. S.L.':1});
  assert(rows.every(r=>r.page>=1&&r.line>=1&&r.days.length===r.value),'each row must preserve page, line and day evidence');
}
console.log(JSON.stringify({fixture:path.basename(fixture),pages:pages.length,monthlyRows:rows.length,totalJornadas:total,companyTotals:totals,rows:rows.map(r=>({company:r.company,period:`${r.year}-${String(r.month).padStart(2,'0')}`,count:r.value,days:r.days,sourcePage:r.page,sourceLine:r.line}))},null,2));
const numericCompanyRows=ctx.parseMonthlyImportassRows([['Razón social','2026','enero','1 2']]);
assert.equal(numericCompanyRows[0].company,null,'a year immediately after the company label must not become an employer name');
const explicitNumericNameRows=ctx.parseMonthlyImportassRows([['Razón social: FINCA 2026 SL','2026','enero','1 2']]);
assert.equal(explicitNumericNameRows[0].company,'FINCA 2026 SL','explicit employer names containing digits must remain intact');
const anomalyRows=ctx.parseMonthlyImportassRows([['Razón social','FINCA PRUEBA','2024','febrero','1 2 2 29 30 0 32']]);
assert.equal(anomalyRows.length,1,'anomalous month must remain visible');
assert.equal(anomalyRows[0].value,3,'count distinct valid calendar days only');
assert.deepEqual(anomalyRows[0].days,[1,2,29],'valid leap-year days must be preserved');
assert.deepEqual(anomalyRows[0].invalidDays.map(x=>x.day),[30,0,32],'invalid calendar tokens must remain as evidence');
assert.deepEqual(anomalyRows[0].duplicateDays.map(x=>x.day),[2],'repeated day tokens must be recorded rather than silently discarded');
assert.equal(anomalyRows[0].duplicateDays[0].firstLine,5,'duplicate evidence must retain the first source line');
assert.equal(anomalyRows[0].duplicateDays[0].line,5,'duplicate evidence must retain the repeated source line');
assert.deepEqual(anomalyRows[0].invalidDays.map(x=>x.reason),['outside-month','below-range','above-range'],'invalid tokens must retain the reason they failed calendar validation');
console.log('PASS: invalid and repeated day tokens remain visible with source-line evidence');
const layoutFixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/importass_layout_synthetic.json'),'utf8'));
const layoutRows=ctx.parseMonthlyImportassRows(layoutFixture);
const layoutTotals=Object.fromEntries([...new Set(layoutRows.map(x=>x.company))].map(c=>[c,layoutRows.filter(x=>x.company===c).reduce((n,x)=>n+x.value,0)]));
assert.equal(layoutRows.length,14,'multi-page layout fixture must produce 14 monthly rows');
assert.equal(layoutRows.reduce((n,x)=>n+x.value,0),85,'multi-page layout fixture total must be 85');
assert.deepEqual(layoutTotals,{'EMPRESA A':1,'EMPRESA B':17,'EMPRESA C':42,'EMPRESA D':25});
assert(layoutRows.every(x=>x.page>=2&&x.page<=5&&x.line>=1&&x.dayLines.length>0&&x.days.length===x.value),'multi-page rows must preserve employer, page, line and day evidence');
console.log('PASS: anonymized five-page Importass layout, 14 month rows and four employers');
console.log('PASS: Importass parser fixture and evidence checks');

const pdfTextStart=html.indexOf('function pdfText(key){');
const pdfTextEnd=html.indexOf('function pdfTypeName(',pdfTextStart);
assert(pdfTextStart>=0&&pdfTextEnd>pdfTextStart,'PDF translation dictionary must exist');
const pdfTextSource=html.slice(pdfTextStart,pdfTextEnd);
const pdfKeys=[...pdfTextSource.matchAll(/([A-Za-z_$][\w$]*):\{es:/g)].map(m=>m[1]);
assert(pdfKeys.length>=140,'PDF result dictionary should retain broad translation coverage');
for(const key of pdfKeys){
 const start=pdfTextSource.indexOf(key+':{es:');
 const end=pdfTextSource.indexOf('}',start);
 const entry=pdfTextSource.slice(start,end+1);
 for(const locale of ['ar:','en:','fr:'])assert(entry.includes(locale),'PDF dictionary key '+key+' is missing '+locale);
}
const languageStub={value:'es'};
const pdfContext={};pdfContext.$=()=>languageStub;const pdfText=vm.runInNewContext(pdfTextSource+';pdfText',pdfContext);
const expectedPdfText={
 es:{consistency:'Control de coherencia',monthlySummary:'Resumen extraído de Importass',noConflicts:'Sin contradicciones detectables'},
 ar:{consistency:'فحص الاتساق',monthlySummary:'ملخص مستخرج من Importass',noConflicts:'لم تُكتشف تناقضات'},
 en:{consistency:'Consistency check',monthlySummary:'Summary extracted from Importass',noConflicts:'No detectable contradictions'},
 fr:{consistency:'Contrôle de cohérence',monthlySummary:'Résumé extrait d’Importass',noConflicts:'Aucune contradiction détectée'}
};
for(const [locale,items] of Object.entries(expectedPdfText)){
 languageStub.value=locale;
 for(const [key,value] of Object.entries(items))assert.equal(pdfText(key),value,locale+' PDF result translation: '+key);
}
for(const marker of [
 "if(window.__agroPdfRefresh)window.__agroPdfRefresh()",
 "window.__agroPdfRefresh=()=>{if(lastPdfDocuments.length)renderPdfBatchResults();if(lastImportassAnalyzed)analyzeImportass.click();if(lastPdfReadState)pdfStatus.textContent=pdfReadStatusText(lastPdfReadState);}",
 "function renderImportassChecks(checks)",
 "function pdfFieldName(name)",
 "function pdfMonthName(name)",
 "function pdfEvidenceMethod(kind)"
])assert(html.includes(marker),'PDF results must refresh/localize after language changes: '+marker);
console.log('PASS: all '+pdfKeys.length+' PDF/Importass result labels have four-language translations and dynamic refresh wiring');

for(const key of ['invalidPdf','pdfFileTooLarge','pdfTooManyPages','pdfReadError','noPdfRead'])assert(pdfKeys.includes(key),'PDF failure message must be localized: '+key);
for(const marker of [
 "function makePdfError(key)",
 "function pdfErrorText(error)",
 "error.pdfTextKey=key",
 "lastPdfErrors.map(pdfErrorText).join('<br>')",
 "state.failures?.length",
 "failures:errors.slice()",
 "error.pdfErrors=errors"
])assert(html.includes(marker),'PDF read errors must be retained as language-independent keys: '+marker);
assert(!html.includes("lastPdfErrors.map(escPdf).join('<br>')"),'Stored PDF errors must not be rendered as frozen-language text');
console.log('PASS: PDF read and file-validation errors are re-rendered from translation keys after language changes');



for(const [locale,expected] of Object.entries({
 es:'El almacenamiento está lleno. Descarga una copia de seguridad y elimina registros antiguos.',
 ar:'مساحة التخزين ممتلئة. نزّل نسخة احتياطية واحذف السجلات القديمة.',
 en:'Storage is full. Download a backup and remove old records.',
 fr:'Le stockage est saturé. Téléchargez une sauvegarde et supprimez d’anciens relevés.'
}))assert(html.includes(locale+":'"+expected+"'")||html.includes(locale+":'"+expected.replaceAll("'","\\'")+"'"),'Storage-full message must be localized: '+locale);
assert(html.includes("toast(t('storageFull'))"),'Storage-full fallback must use the active language');
assert(html.includes("catch(err){pdfStatus.textContent=pdfText('ocrFailed')+' '+pdfText('ocrCheckAssets')}"),'OCR errors must not append untranslated browser exception text');
console.log('PASS: storage-full and OCR failure messages remain in the selected UI language');

assert(html.includes("importConfirm={es:'La importación sustituirá la lista actual. ¿Quieres continuar?',ar:'سيؤدي الاستيراد إلى استبدال القائمة الحالية. هل تريد المتابعة؟',en:'Import replaces the current list. Continue?',fr:'L’importation remplacera la liste actuelle. Voulez-vous continuer ?'}[lang]"),'Restore confirmation must follow the selected language');
console.log('PASS: restore confirmation is localized in all four languages');

const csvHeaderTranslations=[
 "es:['Empresa','Mes','Días recordados'",
 "ar:['الشركة','الشهر','الأيام التي تتذكرها'",
 "en:['Employer','Month','Remembered days'",
 "fr:['Employeur','Mois','Jours mémorisés'"
];
for(const marker of csvHeaderTranslations)assert(html.includes(marker),'CSV export headers must be translated: '+marker);
assert(html.includes("const lang=$('#language').value,header=({"),'CSV export must use the active interface language');
console.log('PASS: CSV export headers are localized in all four languages');
