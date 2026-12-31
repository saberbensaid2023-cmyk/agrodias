'use strict';
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
function extractFunction(name) {
  const marker = `function ${name}(`;
  const start = html.indexOf(marker);
  if (start < 0) throw new Error(`Function not found: ${name}`);
  const open = html.indexOf('{', start);
  let depth = 0, quote = null, escape = false, lineComment = false, blockComment = false;
  for (let i = open; i < html.length; i++) {
    const c = html[i], n = html[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) {
      if (escape) { escape = false; continue; }
      if (c === '\\') { escape = true; continue; }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error(`Unclosed function: ${name}`);
}
const helpers = new Function(`${extractFunction('isValidISODate')}\n${extractFunction('normPdf')}\n${extractFunction('numericValue')}\n${extractFunction('classifyDocument')}\n${extractFunction('importassAnalysisGate')}\n${extractFunction('parseImportassLines')}\n${extractFunction('parseMonthlyImportassRows')}\n${extractFunction('auditMonthlyImportassRows')}\n${extractFunction('summarizeMonthlyImportassRows')}\n${extractFunction('auditMonthlyImportassPageTotals')}\n${extractFunction('crossCompanyDateAudit')}\n${extractFunction('diagnoseSources')}\n${extractFunction('buildMonthlyReview')}\n${extractFunction('csvCell')}\nreturn {isValidISODate,numericValue,classifyDocument,importassAnalysisGate,parseImportassLines,parseMonthlyImportassRows,auditMonthlyImportassRows,summarizeMonthlyImportassRows,auditMonthlyImportassPageTotals,crossCompanyDateAudit,diagnoseSources,buildMonthlyReview,csvCell};`)();
const {isValidISODate,numericValue,classifyDocument,importassAnalysisGate,parseImportassLines,parseMonthlyImportassRows,auditMonthlyImportassRows,summarizeMonthlyImportassRows,auditMonthlyImportassPageTotals,crossCompanyDateAudit,diagnoseSources,buildMonthlyReview,csvCell}=helpers;
const restoreHarness=(storage)=>new Function('localStorage','STORE','DAILY_STORE','records','auditTrail','dailyEntries',`${extractFunction('persistBackupRestore')}\nreturn {run:persistBackupRestore,state:()=>({records,auditTrail,dailyEntries})};`)(storage,'records-key','daily-key',[{id:'old'}],[{id:'old-audit'}],[{id:'old-daily'}]);
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log(`PASS ${name}`); } catch (e) { console.error(`FAIL ${name}: ${e.message}`); process.exitCode = 1; } }
function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)}
function rows(lines){return parseMonthlyImportassRows([lines]);}

const dailyWorkAssistant = fs.readFileSync(__dirname + '/public/daily-work-assistant.js', 'utf8');
test('weather bar starts with a clear location prompt in all four languages', () => {
  const weatherLabel = html.match(/<span[^>]*id="weatherCondition"[^>]*>/)?.[0] || '';
  if (!/data-i18n="weatherChooseLocation"/.test(weatherLabel)) throw new Error('Weather bar still presents a loading state before a location is selected');
  for (const language of ['es', 'ar', 'en', 'fr']) {
    const start = html.indexOf(`Object.assign(words.${language},{`);
    const end = html.indexOf('});', start);
    const block = start >= 0 && end > start ? html.slice(start, end) : '';
    const match = block.match(/weatherChooseLocation\\s*:\\s*["']([^"']+)["']/);
    if (!match || !match[1] || match[1] === 'weatherChooseLocation') throw new Error(`Missing weather location prompt translation: ${language}`);
  }
});
test('daily work pay-cycle placeholder is translated in all four languages', () => {
  const patterns = {
    es: /es:\\s*\\{([\\s\\S]*?)\\n\\s*\\},\\s*ar:/,
    ar: /ar:\\s*\\{([\\s\\S]*?)\\n\\s*\\},\\s*en:/,
    en: /en:\\s*\\{([\\s\\S]*?)\\n\\s*\\},\\s*fr:/,
    fr: /fr:\\s*\\{([\\s\\S]*?)\\n\\s*\\}\\s*\\n\\s*\\};/
  };
  for (const [language, pattern] of Object.entries(patterns)) {
    const block = dailyWorkAssistant.match(pattern)?.[1] || '';
    if (!/chooseCycle\\s*:/.test(block)) throw new Error(`Missing chooseCycle translation: ${language}`);
  }
});

const vidaLaboralFixture = [
  'INFORME DE VIDA LABORAL',
  'REGIMEN GENERAL EMPRESA SITUACION ASIMILADA A LA DE ALTA',
  'C. JORNADAS REALES EMPRESA AGRICOLA 01.09.2026 01.09.2026 30.09.2026'
];
const jornadasFixture = [
  'JUSTIFICANTE DE JORNADAS REALES',
  'SISTEMA ESPECIAL AGRARIO',
  'PERIODO DE ACTIVIDAD Y DETALLE DE JORNADAS REALES'
];
test('classifies a Vida Laboral report as Vida laboral with high confidence',()=>{const c=classifyDocument(vidaLaboralFixture.join(' '));eq([c.type,c.level],['Vida laboral','alta']);});
test('blocks Importass monthly analysis on a confidently identified Vida Laboral report',()=>{const g=importassAnalysisGate([vidaLaboralFixture]);eq([g.blocked,g.classification.type],[true,'Vida laboral']);});
test('allows a report identified as Jornadas reales',()=>{const g=importassAnalysisGate([jornadasFixture]);eq([g.blocked,g.classification.type],[false,'Jornadas reales']);});
test('does not block an unknown document by guessing its type',()=>{const g=importassAnalysisGate([['Documento sin etiquetas reconocibles']]);eq(g.blocked,false);});
test('Importass date candidates reject impossible calendar dates',()=>{eq(parseImportassLines([['Fecha de alta: 29/02/2024','Fecha de baja: 29/02/2023','Fecha de alta: 31/04/2026']]).map(x=>[x.field,x.value]),[['Fecha de alta','29/02/2024']]);});
test('Vida Laboral table lines are not misread as monthly jornadas rows',()=>{eq(parseMonthlyImportassRows([vidaLaboralFixture]).length,0);});
test('parses month-year-label-value in same line',()=>eq(rows(['enero 2026 12 jornadas reales'])[0]?.value,12));
test('parses value-label-month-year order',()=>eq(rows(['8 jornadas reales trabajadas febrero 2026'])[0]?.month,2));
test('parses pipe-separated row',()=>eq(rows(['marzo | 2026 | 17 | jornadas reales'])[0]?.value,17));
test('accepts setiembre spelling',()=>eq(rows(['setiembre 2025 4 jornadas reales'])[0]?.month,9));
test('accepts zero days',()=>eq(rows(['abril 2026 0 jornadas reales'])[0]?.value,0));
test('accepts 31 days in a 31-day month',()=>eq(rows(['mayo 2026 31 jornadas reales'])[0]?.value,31));
test('flags impossible calendar days in monthly calendar layout without counting them',()=>{const r=parseMonthlyImportassRows([['2026','febrero','1 2 3 31']])[0];eq([r.value,r.days,r.invalidDays],[3,[1,2,3],[{day:31,line:3,reason:'outside-month'}]]);});
test('parses numeric month/year slash format',()=>eq([rows(['03/2026 17 jornadas reales'])[0]?.month,rows(['03/2026 17 jornadas reales'])[0]?.year],[3,2026]));
test('parses numeric month/year dash format',()=>eq(rows(['11-2025 4 jornadas reales'])[0]?.value,4));
test('parses value before numeric month/year',()=>eq([rows(['9 jornadas reales 02/2026'])[0]?.value,rows(['9 jornadas reales 02/2026'])[0]?.month],[9,2]));
test('parses numeric pipe-separated period',()=>eq([rows(['04 | 2026 | 13 | jornadas reales'])[0]?.month,rows(['04 | 2026 | 13 | jornadas reales'])[0]?.value],[4,13]));
test('rejects numeric month 13',()=>eq(rows(['13/2026 12 jornadas reales']).length,0));
test('rejects value above 31',()=>eq(rows(['junio 2026 32 jornadas reales']).length,0));
test('rejects missing month',()=>eq(rows(['2026 12 jornadas reales']).length,0));
test('rejects missing year',()=>eq(rows(['julio 12 jornadas reales']).length,0));
test('rejects year outside supported range',()=>eq(rows(['agosto 1999 12 jornadas reales']).length,0));
test('does not infer from separate lines',()=>eq(rows(['septiembre 2026','14','jornadas reales']).length,0));
test('keeps evidence page and line',()=>{const r=parseMonthlyImportassRows([['octubre 2026 9 jornadas reales']])[0];eq([r.page,r.line],[1,1]);});
test('calendar parser does not carry employer attribution to a new page without page evidence',()=>{const r=parseMonthlyImportassRows([['Razón social','Finca A','2026','enero','1 2'],['2026','febrero','3 4']]);eq(r.map(x=>x.company),['Finca A',null]);});
test('monthly summary excludes repeated company-month rows without deleting their evidence',()=>{const s=summarizeMonthlyImportassRows([{company:'Finca A',year:2026,month:1,value:5},{company:'Finca A',year:2026,month:1,value:5},{company:'Finca A',year:2026,month:2,value:7}]);eq([s.total,s.excludedPeriods,s.companies[0].monthsIncluded,s.companies[0].excludedPeriods],[7,1,1,1]);});
test('monthly summary keeps the same month for different employers separate',()=>{const s=summarizeMonthlyImportassRows([{company:'Finca A',year:2026,month:1,value:5},{company:'Finca B',year:2026,month:1,value:6}]);eq([s.total,s.companies.map(x=>x.total),s.excludedPeriods],[11,[5,6],0]);});
test('monthly summary does not attribute or aggregate rows with unknown employers',()=>{const s=summarizeMonthlyImportassRows([{company:null,year:2026,month:1,value:9},{company:' ',year:2026,month:2,value:3}]);eq([s.total,s.companies.length,s.unassignedRows],[0,0,2]);});
test('page totals match monthly sums in the anonymized five-page Importass layout',()=>{const fixture=JSON.parse(fs.readFileSync(__dirname+'/fixtures/importass_layout_synthetic.json','utf8'));const parsed=parseMonthlyImportassRows(fixture);const checks=auditMonthlyImportassPageTotals(fixture,parsed);eq(checks.map(x=>[x.page,x.status,x.officialTotal,x.monthlyTotal]),[[2,'match',1,1],[3,'match',17,17],[4,'match',42,42],[5,'match',25,25]]);});
test('page total audit does not claim a match when the monthly sum differs',()=>{const c=auditMonthlyImportassPageTotals([['2026','enero','1 2','NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO : 3']],[{company:'Finca A',year:2026,month:1,value:2,page:1}]);eq(c[0].status,'mismatch');});
test('page total audit reads an official total printed on the following line',()=>{const c=auditMonthlyImportassPageTotals([['2026','enero','1 2','NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO :','2']],[{company:'Finca A',year:2026,month:1,value:2,page:1}]);eq([c[0].status,c[0].officialTotal,c[0].line],['match',2,4]);});
test('page total audit marks repeated months and invalid calendar days as incomplete',()=>{const pages=[['NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO : 5'],['NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO : 5']];const rows=[{company:'Finca A',year:2026,month:1,value:2,page:1},{company:'Finca A',year:2026,month:1,value:2,page:1},{company:'Finca B',year:2026,month:2,value:3,invalidDays:[{day:30}],page:2}];eq(auditMonthlyImportassPageTotals(pages,rows).map(x=>x.status),['incomplete','incomplete']);});
test('page total audit leaves unknown employer attribution unresolved',()=>{const c=auditMonthlyImportassPageTotals([['NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO : 5']],[{company:null,year:2026,month:1,value:5,page:1}]);eq(c[0].status,'unassigned');});
test('page total audit marks duplicate day tokens incomplete even when the unique-day sum matches',()=>{const c=auditMonthlyImportassPageTotals([['NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO : 2']],[{company:'Finca A',year:2026,month:1,value:2,duplicateDays:[{day:2,line:4,firstLine:3}],page:1}]);eq(c[0].status,'incomplete');});
test('OCR-assisted page total stays incomplete even when OCR sum matches official total',()=>{const c=auditMonthlyImportassPageTotals([['NUMERO TOTAL DE JORNADAS PRESTADAS AL EMPRESARIO : 2']],[{company:'Finca A',year:2026,month:1,value:2,page:1}], [1]);eq([c[0].status,c[0].ocrAssisted],['incomplete',true]);});
test('monthly summary excludes months with impossible calendar-day tokens',()=>{const s=summarizeMonthlyImportassRows([{company:'Finca A',year:2024,month:2,value:3,invalidDays:[{day:30,line:8}]}]);eq([s.total,s.excludedPeriods,s.companies[0].monthsIncluded],[0,1,0]);});
test('monthly summary excludes months with duplicated calendar-day tokens',()=>{const s=summarizeMonthlyImportassRows([{company:'Finca A',year:2024,month:2,value:3,duplicateDays:[{day:2,line:8,firstLine:7}]}]);eq([s.total,s.excludedPeriods,s.companies[0].monthsIncluded],[0,1,0]);});
test('monthly summary excludes OCR-assisted months from trusted totals',()=>{const s=summarizeMonthlyImportassRows([{company:'Finca A',year:2026,month:1,value:2,ocrAssisted:true}]);eq([s.total,s.excludedPeriods,s.companies[0].monthsIncluded],[0,1,0]);});
test('does not collapse different rows with different values',()=>eq(rows(['enero 2026 5 jornadas reales','enero 2026 6 jornadas reales']).length,2));
test('audit groups same month-year across rows',()=>{const a=auditMonthlyImportassRows([{year:2026,month:1,value:5,page:1,line:1,raw:'a'},{year:2026,month:1,value:6,page:2,line:3,raw:'b'}]);eq([a.length,a[0].period,a[0].count,a[0].kind],[1,'2026-01',2,'different-values']);});
test('audit marks repeated equal values without summing',()=>{const a=auditMonthlyImportassRows([{year:2026,month:2,value:8},{year:2026,month:2,value:8}]);eq([a[0].kind,a[0].values],[ 'same-value',[8] ]);});
test('repeated-period audit preserves company evidence',()=>{const a=auditMonthlyImportassRows([{year:2026,month:1,value:5,company:'Finca A',page:1,line:1,raw:'a'},{year:2026,month:1,value:6,company:'Finca B',page:2,line:3,raw:'b'}]);eq(a[0].evidence.map(x=>x.company),['Finca A','Finca B']);});
test('audit leaves single row alone',()=>eq(auditMonthlyImportassRows([{year:2026,month:3,value:2}]).length,0));
test('attaches an explicitly labelled company on the same page',()=>{const r=parseMonthlyImportassRows([['Empresa: Finca Sol','enero 2026 12 jornadas reales']])[0];eq(r.company,'Finca Sol');});
test('updates employer attribution when a second employer section starts on the same page',()=>{const r=parseMonthlyImportassRows([['Razón social','Finca A','2026','enero','1 2','Razón social','Finca B','2026','enero','3 4']]);eq(r.map(x=>x.company),['Finca A','Finca B']);});
test('does not carry company context across page breaks',()=>{const r=parseMonthlyImportassRows([['Empresa: Finca Sol'],['enero 2026 12 jornadas reales']])[0];eq(r.company,null);});
test('leaves company unknown when no explicit label exists',()=>{const r=parseMonthlyImportassRows([['enero 2026 12 jornadas reales']])[0];eq(r.company,null);});
test('treats whitespace-only numeric values as missing but preserves explicit zero',()=>{eq(numericValue('   '),null);eq(numericValue('0'),0);eq(numericValue(0),0);});
test('does not call an optional date list a mismatch when remembered workdays are blank',()=>{const r=buildMonthlyReview([{id:'x',month:'2026-01',worked:'',official:'5',payroll:'5',workDates:['2026-01-05']}])[0];eq(r.datesMismatch,false);eq(r.missingValues.includes('worked'),true);});
test('still flags a real mismatch when a numeric remembered total differs from entered dates',()=>{const r=buildMonthlyReview([{id:'x',month:'2026-01',worked:'2',official:'5',payroll:'5',workDates:['2026-01-05']}])[0];eq(r.datesMismatch,true);});
test('reports two matching available sources as a partial match, not a three-source match',()=>eq(diagnoseSources({worked:'5',official:'5',payroll:''}).code,'partial-match'));
test('reports two differing available sources without blaming either source',()=>eq(diagnoseSources({worked:'5',official:'6',payroll:''}).code,'partial-difference'));
test('does not use a payslip value to diagnose an Importass difference',()=>eq(diagnoseSources({worked:'5',official:'6',payroll:'5'}).code,'partial-difference'));
test('does not call matching worker and payslip values a match when Importass is missing',()=>eq(diagnoseSources({worked:'5',official:'',payroll:'5'}).code,'insufficient'));
test('keeps payroll value independent when worker and Importass match',()=>eq(diagnoseSources({worked:'5',official:'5',payroll:'99'}).code,'partial-match'));
test('flags duplicate dates entered twice for the same employer without removing them',()=>{const a=crossCompanyDateAudit([{id:'a',company:'Finca A',month:'2026-01',workDates:['2026-01-05']},{id:'b',company:'finca a',month:'2026-01',workDates:['2026-01-05']}]);eq([a.collisions.length,a.duplicates.length,a.duplicates[0].entries.length],[0,1,2]);});
test('keeps same-date entries for different employers as a separate cross-employer match',()=>{const a=crossCompanyDateAudit([{company:'Finca A',month:'2026-01',workDates:['2026-01-05']},{company:'Finca B',month:'2026-01',workDates:['2026-01-05']}]);eq([a.collisions.length,a.duplicates.length],[1,0]);});
test('ignores malformed calendar dates without throwing',()=>{const a=crossCompanyDateAudit([{company:'Finca A',month:'2026-01',workDates:['2026-99-99','2026-01-05']}]);eq([a.uniqueDates,a.entryDates],[1,1]);});
test('normalizes employer whitespace and does not treat an unknown employer as a second company',()=>{const a=crossCompanyDateAudit([{company:'Finca  A',month:'2026-01',workDates:['2026-01-05']},{company:'Finca A',month:'2026-01',workDates:['2026-01-05']},{company:'',month:'2026-01',workDates:['2026-01-05']}]);eq([a.collisions.length,a.duplicates.length,a.duplicates[0].entries.length],[0,1,2]);});
test('flags duplicate dates without an identified employer separately',()=>{const a=crossCompanyDateAudit([{company:'',month:'2026-01',workDates:['2026-01-05']},{company:'',month:'2026-01',workDates:['2026-01-05']}]);eq([a.collisions.length,a.duplicates.length],[0,1]);});
test('daily log dates reject impossible calendar dates',()=>{eq([isValidISODate('2024-02-29'),isValidISODate('2026-02-28'),isValidISODate('2026-02-31'),isValidISODate('2025-02-29'),isValidISODate('2026-13-01'),isValidISODate('2026-1-01')],[true,true,false,false,false,false]);});
test('easy-reading preference is restored and saved safely',()=>{if(!html.includes("localStorage.getItem(EASY_MODE_KEY)==='true'")||!html.includes('localStorage.setItem(EASY_MODE_KEY,String(active))'))throw new Error('persistence hooks missing');});
test('backup includes daily records and keeps older backups compatible',()=>{if(!html.includes("JSON.stringify({app:'AgroDias',version:7,exportedAt:new Date().toISOString(),records,auditTrail,dailyEntries,futurePlan:future,documentHistory},null,2)"))throw new Error('daily records missing from backup');if(!html.includes('if(data.dailyEntries!==undefined&&(!Array.isArray(data.dailyEntries)'))throw new Error('daily backup validation missing');if(!html.includes('isValidISODate(x.date)&&typeof x.company===\'string\''))throw new Error('strict daily backup date validation missing');if(!html.includes('if(!isValidISODate(date)||!company||'))throw new Error('daily form date validation missing');if(!html.includes("week:'registros esta semana',weekOne:'registro esta semana',weekHours:'horas anotadas'")||!html.includes("week:'تسجيلات هذا الأسبوع',weekOne:'تسجيل هذا الأسبوع',weekHours:'ساعات مسجلة'")||!html.includes("week:'entries this week',weekOne:'entry this week',weekHours:'hours recorded'")||!html.includes("week:'entrées cette semaine',weekOne:'entrée cette semaine',weekHours:'heures notées'")||!html.includes("(count===1?w.weekOne:w.week)")||!html.includes('weekEntries.reduce'))throw new Error('weekly counter must describe entries and total recorded hours in all four languages');if(!html.includes('function persistBackupRestore(nextRecords,nextAudit,nextDaily,includeDaily,extraValues=[])'))throw new Error('atomic restore helper missing');if(!html.includes('if(!persistBackupRestore(nextRecords,nextAudit,nextDaily,includeDaily,extras)){toast(t(\'storageFull\'));return}'))throw new Error('restore must abort when storage fails');});
test('backup restore rolls back all keys and keeps memory unchanged on storage failure',()=>{const data=new Map([['records-key','old-records'],['agrodias_audit_v1','old-audit'],['daily-key','old-daily']]);let fail=true;const storage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{if(k==='daily-key'&&fail){fail=false;throw Error('quota')}data.set(k,String(v))},removeItem:k=>data.delete(k)};const h=restoreHarness(storage);eq(h.run([{id:'new'}],[{id:'new-audit'}],[{id:'new-daily'}],true),false);eq([data.get('records-key'),data.get('agrodias_audit_v1'),data.get('daily-key')],['old-records','old-audit','old-daily']);eq(h.state(),{records:[{id:'old'}],auditTrail:[{id:'old-audit'}],dailyEntries:[{id:'old-daily'}]});});
test('legacy backup restore leaves the existing daily log untouched',()=>{const data=new Map([['records-key','old-records'],['agrodias_audit_v1','old-audit'],['daily-key','old-daily']]);const storage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};const h=restoreHarness(storage);eq(h.run([{id:'new'}],[{id:'new-audit'}],[],false),true);eq(data.get('daily-key'),'old-daily');eq(h.state(),{records:[{id:'new'}],auditTrail:[{id:'new-audit'}],dailyEntries:[{id:'old-daily'}]});});
test('CSV exports neutralize spreadsheet formulas in user-controlled cells',()=>{eq([csvCell('=1+1'),csvCell('+SUM(A1:A2)'),csvCell('-cmd'),csvCell('@SUM(1,2)'),csvCell('normal "text"')],["\"'=1+1\"","\"'+SUM(A1:A2)\"","\"'-cmd\"","\"'@SUM(1,2)\"","\"normal \"\"text\"\"\""]);if(!html.includes("if(['=','+','-','@','\\t','\\r'].includes(x.charAt(0)))x=\"'\"+x"))throw new Error('monthly CSV formula protection missing');});
test('daily log changes are committed only after local storage succeeds',()=>{if(!html.includes('function persistDailyEntries(nextEntries){try{localStorage.setItem(DAILY_STORE,JSON.stringify(nextEntries));dailyEntries=nextEntries;return true}catch{return false}}'))throw new Error('transactional daily persistence helper missing');if(!html.includes('if(!persistDailyEntries(nextEntries)){$(\'#dailyLogStatus\').textContent=w.saveFailed;return}renderDailyLog()'))throw new Error('daily delete must report storage failure');if(!html.includes('if(!persistDailyEntries(nextEntries)){$(\'#dailyLogStatus\').textContent=(dailyWords[$(\'#language\').value]||dailyWords.es).saveFailed;return}'))throw new Error('daily save must not mutate before storage success');});
test('OCR page-total warning explains manual review in all four languages',()=>{const p=html.indexOf('pageTotalIncomplete:');if(p<0)throw new Error('OCR page-total warning translations missing');const block=html.slice(p,html.indexOf('pageTotalUnassigned:',p));for(const phrase of ['datos leídos por OCR','التعرّف الضوئي','OCR-read data','données lues par OCR'])if(!block.includes(phrase))throw new Error(`OCR review warning translation missing: ${phrase}`);});
test('OCR refreshes only an active Importass analysis and preserves payslip or unselected modes',()=>{const p=html.indexOf("runOcr.addEventListener('click'");const q=html.indexOf("function renderDocumentHistory",p);const block=html.slice(p,q);const mode=block.indexOf('const analysisModeBeforeOcr=lastAnalysisMode');const finish=block.indexOf("pdfText('ocrFinished')");const refresh=block.indexOf("if(recognized>0&&analysisModeBeforeOcr==='importass')analyzeImportass.click();");if(p<0||q<0||mode<0||finish<0||refresh<finish)throw new Error('OCR completion must refresh active Importass results');if(block.includes("analysisModeBeforeOcr==='none'"))throw new Error('OCR must not auto-classify a document when no analysis mode was selected');if(!block.includes("analysisModeBeforeOcr==='importass'"))throw new Error('OCR must preserve payslip mode');});
test('OCR-derived Importass candidates remain visibly marked for manual review and in CSV',()=>{if(!html.includes("parseImportassLines(pdfPageLines).map(x=>({...x,ocrAssisted:pdfOcrPages[x.page-1]===true}))"))throw new Error('OCR provenance missing from Importass candidate fields');if(!html.includes("(x.ocrAssisted?' · '+pdfText('ocrReviewOriginal'):'')"))throw new Error('OCR candidate review marker missing');if(!html.includes("x.ocrAssisted?'OCR · '+pdfText('ocrReviewOriginal'):x.kind"))throw new Error('OCR provenance missing from CSV candidate method');if(!html.includes("x.ocrAssisted?'OCR · '+pdfText('ocrReviewOriginal'):pdfText('csvDetectionMethodValue')"))throw new Error('OCR provenance missing from CSV monthly method');});
test('Andalusia training link shows only courses currently open for applications and names the correct aid authority',()=>{const p=html.indexOf("function syncOfficialLink");const q=html.indexOf("function search(){syncOfficialLink()",p);const fn=html.slice(p,q);if(!fn.includes("u.searchParams.set('estado','15')"))throw new Error('Andalusia course search must filter to open application periods');if(html.includes('Consultar becas y ayudas (Fundae)'))throw new Error('Aid link must not misidentify the Junta as Fundae');if(!html.includes('Consultar becas y ayudas de la Junta de Andalucía'))throw new Error('Aid link must name the Junta de Andalucía');});
test('warns Isla Cristina users when the official course finder falls back to province-wide results',()=>{if(!html.includes("trainingNorm(town)==='isla cristina'?'<p class=\"hint\">'+d.municipalityFallback"))throw new Error('Isla Cristina municipality fallback notice missing');for(const s of ['La Junta no muestra ahora un filtro municipal confirmado para Isla Cristina','محرك التكوينات الرسمي لا يتيح حالياً مرشحاً بلدياً مؤكداً','The official course finder currently has no confirmed municipality filter for Isla Cristina','Le moteur officiel ne propose actuellement aucun filtre municipal confirmé pour Isla Cristina'])if(!html.includes(s))throw new Error('missing translated municipality fallback');});
test('weather and city lookup requests abort after bounded timeouts',()=>{const start=html.indexOf('async function load(lat,lon,label)');const end=html.indexOf("$('#weatherLocate')",start);const weather=html.slice(start,end);if(!weather.includes('window.setTimeout(()=>controller.abort(),10000)')||!weather.includes('signal:controller.signal')||!weather.includes('window.clearTimeout(timeout)'))throw new Error('Current weather request must have a 10-second abort timeout and cleanup');if(!weather.includes('window.setTimeout(()=>controller.abort(),8000)'))throw new Error('City lookup must have an 8-second abort timeout');});

console.log(`\n${passed} AgroDías tests passed.`);
