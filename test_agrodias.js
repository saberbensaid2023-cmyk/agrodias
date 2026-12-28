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
console.log(`\n${passed} tests passed`);

test('does not advertise email alerts before a secure sending service is configured',()=>{if(html.includes('id="emailAlerts"'))throw new Error('inactive email alerts placeholder must stay hidden');});
test('replaces the future-month simulator with vocational training search',()=>{for(const id of ['trainingFinder','trainingProvince','trainingCity','trainingRadius','trainingFamily','trainingSupport','officialCourses','officialCenters','downloadOfficialCenters'])if(!html.includes('id="'+id+'"'))throw new Error('missing '+id);if(html.includes('id="careerSimulator"')||html.includes('id="simMonths"')||html.includes('function runCareerSimulation'))throw new Error('old simulator remains');const trainingGroup=html.match(/training\s*:\s*\[([^\]]*)\]/);if(!trainingGroup||!trainingGroup[1].includes('futurePlan')||!trainingGroup[1].includes('trainingFinder'))throw new Error('training page route must include future plan and training finder; found '+(trainingGroup?.[0]||'no training group'));});
test('training finder distinguishes free courses, attendance grants, paid employment training and paid courses',()=>{for(const s of ['Curso gratuito','Curso gratuito con beca o ayuda','Becas y ayudas para asistir (no es salario)','Formación con contrato y salario','Curso de pago (tú pagas)','Autónomo/a','Joven (16–29 años)','Otra situación','التكوين المجاني لا يعني دائماً','la lista local muestra centros, no cursos filtrados','لا توجد مساعدة شهرية عامة','There is no general monthly payment','Il n’existe pas de paiement mensuel général'])if(!html.includes(s))throw new Error('missing '+s);if(html.includes('href="https://www.fundae.es/trabajadores/consulta-becas-y-ayudas"'))throw new Error('wrong grant destination');});
test('training finder covers all 52 Spanish province-level territories and national official registers',()=>{const start=html.indexOf('<select id="trainingProvince"'),end=html.indexOf('</select>',start),block=start>=0&&end>start?html.slice(start,end):'',territories=block.match(/<option value="[^"]+"/g)||[];if(!block||territories.length!==52||!block.includes('value="" selected data-training="chooseProvince"')||block.includes('<select id="trainingProvince" required'))throw new Error('province selector must include an optional neutral prompt plus 50 provinces, Ceuta and Melilla');const cityStart=html.indexOf('<input id="trainingCity"'),cityEnd=html.indexOf('</datalist>',cityStart),cityBlock=cityStart>=0&&cityEnd>cityStart?html.slice(cityStart,cityEnd):'';if(!cityBlock.includes('list="trainingCityOptions"')||cityBlock.includes('required'))throw new Error('city search must be optional and accept free-text municipalities across Spain');if(!html.includes('id="trainingCitySearch"')||!html.includes('async function resolveTrainingCity')||!html.includes("trainingOrigin.lat,trainingOrigin.lon"))throw new Error('nationwide municipality lookup and selected coordinates are required');if(!html.includes('const origin=hasLocalRadius?[trainingOrigin.lat,trainingOrigin.lon]:null')||!html.includes('!origin||x.km<=max'))throw new Error('distance results must use verified coordinates and remain optional');for(const name of ['Barcelona','Madrid','Huelva','Sevilla','Ceuta','Melilla'])if(!block.includes('value="'+name+'"'))throw new Error('missing territory '+name);if(!html.includes('sede.sepe.gob.es/especialidadesformativas/RXBuscadorEFRED/EntradaBuscadorCentros.do')||!html.includes('todofp.es/catalogos-registros-sistema-fp.html')||!html.includes('registrosfp.educacion.gob.es/registroestatalentidadesformacion/buscarPublico')||!html.includes('sede.sepe.gob.es/buscadorcursos/RXBusqInsCursosWebRED/busquedaFormacionAvanzada.do')||!html.includes('2100062359')||!html.includes('data-training="programLink"'))throw new Error('national official references missing');});

test('Huelva centre results link directly to the seven verified Junta centre records',()=>{const start=html.indexOf('const centres=['),end=html.indexOf('const tr=',start),block=start>=0&&end>start?html.slice(start,end):'';if((block.match(/buscador-de-centros-y-entidades\/210006/g)||[]).length!==7)throw new Error('expected seven official Huelva centre detail links');if(!html.includes('x.c[6]')||!html.includes('record:"Ficha oficial del centro"')||!html.includes('record:"السجل الرسمي للمركز"')||!html.includes('record:"Official centre record"')||!html.includes('record:"Fiche officielle du centre"'))throw new Error('official centre links or translations missing');});

test('training links distinguish national VET centres from SEPE employment-training providers',()=>{for(const key of ['register:"Registro General de Centros de FP (Ministerio)"','register:"السجل العام لمراكز التكوين المهني (الوزارة)"','register:"General Register of VET Centres (Ministry)"','register:"Registre général des centres de FP (Ministère)"'])if(!html.includes(key))throw new Error('missing translated national register label: '+key);if(!html.includes('id="nationalFpRegister"')||!html.includes('registrosfp.educacion.gob.es/registroestatalentidadesformacion/buscarPublico'))throw new Error('national register link missing');});
test('training finder includes copied official education resources without linking the separate bot',()=>{for(const url of ['https://www.todofp.es/','https://www.becaseducacion.gob.es/','https://www.juntadeandalucia.es/organismos/sae/areas/formacion.html','https://europa.eu/europass/es'])if(!html.includes(url))throw new Error('missing training resource '+url);for(const key of ['extraTitle','todoPortal','scholarshipPortal','saePortal','europassPortal'])if(!html.includes(key+':'))throw new Error('missing translated resource label '+key);if(html.includes('Tu Oportunidad España')||html.includes('tu-oportunidad-espana'))throw new Error('training finder must not couple the two projects');});

test('guided work journey connects records, document comparison, document understanding and report',()=>{for(const id of ['workJourney','workJourneyTitle','workJourneyLead','workJourneySteps','workJourneyCaveat'])if(!html.includes('id="'+id+'"'))throw new Error('missing guided journey element '+id);const journey=html.slice(html.indexOf('function renderWorkJourney()'),html.indexOf("document.querySelector('#workJourneySteps')"));for(const target of ['entryForm','documentCompare','understandDocument','report'])if(!journey.includes("'"+target+"'"))throw new Error('missing journey action '+target);for(const lang of ['Mi historia laboral, paso a paso','قصتي المهنية خطوة بخطوة','My work story, step by step','Mon parcours professionnel, étape par étape'])if(!html.includes(lang))throw new Error('missing journey translation '+lang);if(!html.includes('function renderWorkJourney()')||!html.includes('renderWorkJourney();'))throw new Error('guided journey must refresh with the work record');if(!html.includes("if(target==='report'){openProfessionalReport();return;}"))throw new Error('report action must open the existing report');});

test('future plan provides local savings goals and practical side-income ideas in four languages',()=>{for(const id of ['futurePlan','futureGoalAmount','futureGoalMonths','futureSavedAmount','futureMonthlySave','futureProjectBudget','futureTime','futureSkill','futureSavePlan','futureAddSavings','futureIdeas','futurePlanResult','futureViability','futureStartupCost','futureCharge','futureVariableCost','futureAsked','futureInterested','futureCheckViability','futureViabilityResult','futureMarketLocation','futureSearchLocal','futureSearchPrices','futureMarketLocationLabel','futureMarketPrivacy','futureMarketEvidence'])if(!html.includes('id="'+id+'"'))throw new Error('missing future planning element '+id);for(const phrase of ['agrodias_future_plan_v1','futurePlanText','persistFuturePlan','renderFuturePlan','futureSkill','skillAgri','skillClean','skillRepair','skillFood','skillSewing','skillDigital','skillResale','futureViabilityTitle','futureViabilityIntro','futureStartupLabel','futureChargeLabel','futureVariableLabel','futureAskedLabel','futureInterestedLabel','futureCheckViability','futureMarketLocationLabel','futureSearchLocal','futureSearchPrices','futureMarketPrivacy','marketEvidenceTitle','marketLocal:','marketPrice:','marketWarning:','marketRonda:','marketGarage:','marketZamora:','marketPriceSource:','marketPriceNote:','https://saboritcb.es/lavadero-ronda-norte/','https://cochealia.com/ficha/lavadero-de-coches-car-garage-detail/','https://zamoramotorisla.lawebdetutaller.com/page/app/services','https://www.detailinggarage.es/mini-detailing-mas-tapiceria.html','https://www.google.com/maps/search/','https://www.google.com/search?q=','marginLabel','breakEvenLabel','interestLabel','interestCaveat','idea0:','idea1:','idea2:','idea3:','idea4:','idea5:','idea6:','monthsLeft:','deadline:','startMonth:restart||!futurePlan.startMonth?currentMonth:futurePlan.startMonth','Tus objetivos y ahorros','تُحفظ أهدافك','Your goals and savings','Vos objectifs et votre épargne'])if(!html.includes(phrase))throw new Error('missing future planning logic or translation '+phrase);if(!html.includes('render();refreshFuturePlan();'))throw new Error('future plan must refresh with language changes');});


test('business viability calculator rejects incomplete estimates and hides an empty demand sample',()=>{
  const handler=html.slice(html.indexOf("$('#futureCheckViability').addEventListener('click'"),html.indexOf("$('#futureReset').addEventListener('click'"));
  for(const key of ['completeViability','completeTime','completeInterest'])if(!handler.includes(key))throw new Error('missing viability validation '+key);
  if(!handler.includes("if(!startRaw||!priceRaw||!costRaw)"))throw new Error('all three core cost inputs must be supplied');
  if(!handler.includes("Boolean(hoursRaw)!==Boolean(hourlyRaw)"))throw new Error('work time and hourly value must be paired');
  if(!handler.includes("Boolean(askedRaw)!==Boolean(interestedRaw)"))throw new Error('market interest counts must be paired');
  if(!html.includes("(asked>0?'<p class=\"compare-foot\">")||!html.includes("t.interestLabel+': '+interested+'/'+asked"))throw new Error('empty market sample must not display a misleading 0/0 ratio');
  for(const lang of ['Completa el coste inicial','أكمل تكلفة البداية','Enter the start-up cost','Saisissez le coût initial'])if(!html.includes(lang))throw new Error('missing localized viability validation '+lang);
});

test('published jobs UI reports supplemental source health in all four languages',()=>{
  const keys=['Fuentes adicionales:','المصادر الإضافية:','Additional sources:','Sources supplémentaires :'];
  for(const key of keys)if(!html.includes(key))throw new Error('missing localized supplemental source health '+key);
  if(!html.includes("x.status==='success'"))throw new Error('successful supplemental sources must be counted');
  if(!html.includes("['stale_fallback','partial_with_fallback'].includes(x.status)"))throw new Error('stale supplemental sources must be counted');
  if(!html.includes("['error','partial'].includes(x.status)"))throw new Error('failed supplemental sources must be counted');
  if(!html.includes("l.supplementalHealth(supplementalOk,supplementalStale,supplementalFailed,supplementalFallbackRecords)"))throw new Error('supplemental source health must include retained fallback listing counts');
  if(!html.includes('stale_records_reused'))throw new Error('fallback listing counts must come from source metadata');
  for(const key of ['Anuncios antiguos conservados:','إعلانات قديمة محفوظة:','Older listings retained:','Annonces anciennes conservées :'])if(!html.includes(key))throw new Error('missing localized retained fallback count '+key);
});


test('JSON backup preserves future planning and recent document history without exporting the encrypted vault',()=>{
  for(const key of ["futurePlan:future","documentHistory","version:7","FUTURE_PLAN_KEY","agrodias_document_history_v1"])if(!html.includes(key))throw new Error('backup missing '+key);
  if(!html.includes("JSON.stringify({app:'AgroDias',version:7"))throw new Error('backup format version must be 7');
  if(!html.includes("extras.push([FUTURE_PLAN_KEY,JSON.stringify(data.futurePlan)])"))throw new Error('restore must persist future planning');
  if(!html.includes("extras.push(['agrodias_document_history_v1',JSON.stringify(data.documentHistory)])"))throw new Error('restore must persist document history');
  if(!html.includes("persistBackupRestore(nextRecords,nextAudit,nextDaily,includeDaily,extras)"))throw new Error('restore must write extended backup data transactionally');
  if(!html.includes("data.futurePlan!==undefined&&data.futurePlan!==null&&(typeof data.futurePlan!=='object'||Array.isArray(data.futurePlan))"))throw new Error('future plan import must be validated');
  if(!html.includes("data.documentHistory!==undefined&&(!Array.isArray(data.documentHistory)||!data.documentHistory.every(x=>x&&typeof x.name==='string'))"))throw new Error('document history import must be validated');
  if(!html.includes("agrodias_encrypted_vault_v1"))throw new Error('encrypted vault storage identifier must remain separate from JSON backup');
});

test('encrypted vault exposes backup import and export controls in four languages',()=>{
   for(const lang of ['es','ar','en','fr'])if(!new RegExp('Object\\.assign\\(words\\.'+lang+',\\{[^}]*vaultTransferHint:').test(html))throw new Error('missing vault transfer guidance for '+lang);
  for(const id of ['vaultImportFile','vaultImport','vaultExport'])if(!html.includes(id))throw new Error('missing vault backup control '+id);
  for(const key of ['vaultImportLabel','vaultImportDone','vaultImportInvalid','vaultExportDone'])for(const lang of ['es','ar','en','fr'])if(!html.includes('Object.assign(words.'+lang+',{' )||!html.includes(key))throw new Error('missing translated vault message '+key);
});
test('encrypted vault password visibility toggle is accessible and translated in four languages',()=>{
   if(!html.includes('id="vaultTogglePassword" type="button" aria-controls="vaultPassword" aria-pressed="false"'))throw new Error('password visibility toggle must be a button linked to the password input');
   if(!html.includes("password.type=visible?'text':'password'" )||!html.includes("setAttribute('aria-pressed',String(visible))"))throw new Error('password visibility toggle must update input type and pressed state');
   for(const lang of ['es','ar','en','fr'])if(!new RegExp('Object\\.assign\\(words\\.'+lang+',\\{[^}]*vaultTogglePassword:').test(html))throw new Error('missing translated password toggle for '+lang);
});
test('encrypted vault backup exports ciphertext and never plaintext documents',()=>{
  for(const token of ["format:'agrodias-encrypted-vault'","version:1","toB64(x.cipher)","toB64(x.metaCipher)","agrodias-vault-backup.agrovault"])if(!html.includes(token))throw new Error('backup export missing '+token);
  if(!html.includes("if(!vaultKey)return;"))throw new Error('export must require unlocked vault');
});
test('encrypted vault import validates the archive and writes atomically only into an empty locked vault',()=>{
  for(const token of ["if(vaultKey){setStatus('vaultImportExists')","validByteArray(salt.value,16)","validByteArray(x.iv,12)","validByteArray(x.metaIv,12)","archive.docs.length>20","totalBytes>200*1024*1024","getAll('meta')).length||(await getAll('docs')).length","db.transaction(['meta','docs'],'readwrite')","tx.onabort=()=>reject"])if(!html.includes(token))throw new Error('missing import safety check '+token);
});


test('work calendar export is localized, date-safe, and includes optional hours and notes',()=>{
 const fn=html.slice(html.indexOf('function buildDailyCalendar('),html.indexOf("$('#exportDailyCalendar').addEventListener",html.indexOf('function buildDailyCalendar(')));
 if(!fn.includes("words.title+' · '+entry.company")||!fn.includes("words.hours+': '+entry.hours")||!fn.includes("words.note+': '+entry.note"))throw new Error('calendar event details missing');
 const build=new Function('isValidISODate',fn+';return buildDailyCalendar;')(isValidISODate);
 const entries=[{id:'one',date:'2026-12-23',company:'Finca, Sol',worked:true,hours:7.5,note:'Turno; mañana'},{id:'off',date:'2026-12-24',company:'Finca Sol',worked:false},{id:'bad',date:'2026-02-30',company:'Bad date',worked:true}];
 const fixed=new Date('2026-12-23T12:00:00.000Z');
 const es=build(entries,'es',fixed),ar=build(entries,'ar',fixed),en=build(entries,'en',fixed),fr=build(entries,'fr',fixed);
 for(const [output,language] of [[es,'es'],[ar,'ar'],[en,'en'],[fr,'fr']]){if(!output.includes('DTSTART;VALUE=DATE:20261223'))throw new Error(language+': missing DTSTART: '+JSON.stringify(output));if(!output.includes('DTEND;VALUE=DATE:20261224'))throw new Error(language+': missing DTEND: '+JSON.stringify(output));if(output.includes('Bad date')||((output.match(/BEGIN:VEVENT/g)||[]).length!==1))throw new Error(language+': invalid or non-workday entries included: '+JSON.stringify(output));if(!output.endsWith('END:VCALENDAR\r\n'))throw new Error(language+': calendar must end with CRLF: '+JSON.stringify(output));}
 for(const [output,title] of [[es,'Jornada laboral'],[ar,'يوم عمل'],[en,'Workday'],[fr,'Journée de travail']])if(!output.includes(title))throw new Error('calendar title not localized: '+title);
 if(!es.includes('Horas: 7.5')||!es.includes('Nota: Turno\\; mañana')||!es.includes('Finca\\, Sol'))throw new Error('calendar escaping or event details failed');
});


test('daily work log lets users reveal all records beyond the compact seven-entry preview in four languages',()=>{
 const list=html.slice(html.indexOf('function renderDailyLog()'),html.indexOf('function initDailyVoiceInput()'));
 if(!list.includes('dailyShowAll?sortedAll:sortedAll.slice(0,7)'))throw new Error('daily log does not reveal the full record list');
 if(!list.includes('sortedAll.length<=7'))throw new Error('show-more control visibility is not based on record count');
 if(!html.includes('id="dailyLogShowMore"'))throw new Error('show-more button is missing');
 for(const [lang,label] of [['es','Mostrar todos los registros'],['ar','عرض جميع التسجيلات'],['en','Show all entries'],['fr','Afficher toutes les entrées']])if(!html.includes("showAll:'"+label+"'"))throw new Error('show-all label missing for '+lang);
 if(!html.includes("dailyShowAll=!dailyShowAll;renderDailyLog()"))throw new Error('show-more button is not wired to refresh the full list');
});

test('daily work log search filters date, employer and note',()=>{
 const render=html.slice(html.indexOf('function renderDailyLog()'),html.indexOf('function initDailyVoiceInput()'));
 if(!render.includes("const search=String($('#dailyLogSearch')?.value||'').trim().toLocaleLowerCase()"))throw new Error('daily log search query is not read');
 if(!render.includes('[entry.date,entry.company,entry.note].some(value=>String(value||\'\').toLocaleLowerCase().includes(search))'))throw new Error('search does not cover date, employer and note');
 if(!html.includes('id="dailyLogSearch"'))throw new Error('daily log search input is missing');
 if(!html.includes("$('#dailyLogSearch').addEventListener('input'"))throw new Error('search input is not wired');
 for(const label of ['Buscar por fecha, empresa o nota','ابحث بالتاريخ أو الشركة أو الملاحظة','Search by date, employer or note','Rechercher par date, employeur ou note'])if(!html.includes(label))throw new Error('missing translated search placeholder: '+label);
});

test('viability results guide the user with constructive next steps in four languages',()=>{
 const required=[
  'Planifica tu idea con números claros','خطّط لفكرتك بأرقام واضحة','Plan your idea with clear figures','Préparez votre projet avec des chiffres clairs',
  'Siguiente paso','الخطوة التالية','Next step','Prochaine étape',
  'cashMarginPositive','nextStepGood','nextStepTime','nextStepCash'
 ];
 for(const value of required)if(!html.includes(value))throw new Error('missing constructive viability guidance: '+value);
 for(const value of ['perderías dinero en cada servicio','ستـخسر المال في كل خدمة','each service would lose money','chaque prestation ferait perdre de l’argent','before buying equipment','قبل شراء المعدات','avant d’acheter du matériel'])if(html.includes(value))throw new Error('discouraging or equipment-specific wording remains: '+value);
 const renderer=html.slice(html.indexOf('const viability=$(\'#futureViabilityResult\')'),html.indexOf('const result=$(\'#futurePlanResult\')'));
 if(!renderer.includes('economicMargin>0?t.nextStepGood:cashMargin>0?t.nextStepTime:t.nextStepCash'))throw new Error('next-step guidance is not based on the calculated result');
 if(!renderer.includes('cashMargin>0?t.cashMarginPositive:t.noMargin'))throw new Error('positive cash margin must have a constructive explanation');
});

test('economic margin and payback stay uncalculated until time is valued',()=>{
 const required=['Añade las horas y el valor de tu hora para calcular este dato.','أدخل ساعات العمل وقيمة الساعة لحساب هذا المؤشر.','Enter the hours and hourly value to calculate this figure.','Indiquez les heures et la valeur horaire pour calculer cet indicateur.'];
 for(const value of required)if(!html.includes(value))throw new Error('missing time valuation guidance: '+value);
 const renderer=html.slice(html.indexOf("const viability=$('#futureViabilityResult')"),html.indexOf("const result=$('#futurePlanResult')"));
 if(!renderer.includes("economicMargin===null?t.economicNotValuedResult:fmt(economicMargin)"))throw new Error('economic margin is displayed without valuing time');
 if(!renderer.includes("timeWasValued?fmt(timeCost):t.timeNotValued"))throw new Error('time cost is shown as zero when no time value was entered');
 if(!renderer.includes("economicBreakEven===null?(timeWasValued?'—':t.economicBreakEvenNeedsTime)"))throw new Error('economic payback is displayed without valuing time');
 if(!renderer.includes("economicMargin!==null&&economicMargin>0?t.nextStepGood"))throw new Error('recommendation does not account for missing time valuation');
});
