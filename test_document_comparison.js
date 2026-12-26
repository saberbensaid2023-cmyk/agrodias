const fs=require('fs'),vm=require('vm');const html=fs.readFileSync('index.html','utf8');const required=['id="compareVidaFile"','id="compareJornadasFile"','id="compareNominaFile"','id="runDocumentComparison"','id="comparisonResults"','if(!selected.length)','docs.length<2','parseMonthlyImportassRows','parseVidaLaboralRows','sameCompany','Los importes no se convierten en jornadas','saveJornadasToHistory','Guardar días en mi historial','document-import','sourceMeta.official','id="professionalPassport"','renderProfessionalPassport','passportCompanies','passportReviews','passportGaps','diagnoseSources','printProfessionalPassport','id="trainingFinder"','id="trainingCity"','id="trainingRadius"','id="trainingSupport"','buscador-de-cursos','No modifica ni guarda tu historial','No predice contratos'];for(const x of required){if(!html.includes(x))throw new Error('Missing comparison requirement: '+x);}if(!html.includes('id="benefitPrecheck"'))throw new Error('Missing requirement: id="benefitPrecheck"');if(!html.includes('id="benefitFiveYears"'))throw new Error('Missing requirement: id="benefitFiveYears"');if(!html.includes('cotizado como eventual agrario en SEASS y cobrado el subsidio agrario ininterrumpidamente durante los últimos 5 años'))throw new Error('52+ exception must require both SEASS eventual-worker contributions and continuous subsidy receipt');if(!html.includes('id="benefitPensionYears"'))throw new Error('Missing requirement: id="benefitPensionYears"');if(!html.includes('id="benefitRentaContinuous"'))throw new Error('Missing requirement: id="benefitRentaContinuous"');if(!html.includes('id="benefitRentaWait"'))throw new Error('Missing requirement: 12-month wait after previous renta agraria entitlement');if(!html.includes('12 meses anteriores a la solicitud?'))throw new Error('Renta agraria initial 12-month continuity must be measured before application');if(!html.includes('Años inscrito en SEASS o en situación asimilada'))throw new Error('Renta agraria age-based periods must describe registration/assimilated status, not just contributions');if(!html.includes("rentaContinuous==='yes'"))throw new Error('Missing requirement: first-time renta agraria continuity check');if(!html.includes('id="benefitAndalusia"'))throw new Error('Missing requirement: id="benefitAndalusia"');if(!html.includes('id="benefitDays"'))throw new Error('Missing requirement: id="benefitDays"');if(!html.includes('id="runBenefitPrecheck"'))throw new Error('Missing requirement: id="runBenefitPrecheck"');if(!html.includes('function runBenefitPrecheck'))throw new Error('Missing requirement: function runBenefitPrecheck');if(!html.includes('id="jobRadar"'))throw new Error('Missing requirement: id="jobRadar"');if(!html.includes('lista-ofertas-publicas/lista'))throw new Error('Missing requirement: lista-ofertas-publicas/lista');if(!html.includes('geawrk/welcome.do'))throw new Error('Missing requirement: geawrk/welcome.do');if(html.includes('id="emailAlerts"'))throw new Error('Inactive email alerts placeholder must remain hidden until secure email delivery is configured');if(!html.includes('No se guarda esta comprobación'))throw new Error('Missing requirement: no se guarda esta comprobación');if(!html.includes('no ofrece alertas automáticas'))throw new Error('Missing requirement: no ofrece alertas automáticas');if(!html.includes('subsidyDaysCondition'))throw new Error('Missing requirement: subsidyDaysCondition');if(!html.includes('id="benefitWorkerType"'))throw new Error('Missing requirement: id="benefitWorkerType"');if(!html.includes('value="review"'))throw new Error('Missing requirement: fixed-discontinuous status requires manual review');if(!html.includes('fijo discontinuo tras fin/interrupción de campaña y cese'))throw new Error('Missing requirement: fixed-discontinuous cessation rule explained');if(!html.includes("rdlEventual==='yes'&&seassFeb==='yes'&&affectedTown==='yes'"))throw new Error('Missing requirement: five-day exception limited to confirmed eventual workers at entry into force');if(!html.includes("2026-12-31T23:59:59"))throw new Error('Missing requirement: temporary five-day exception expires after 2026');if(!html.includes('id="benefitSeassFeb"'))throw new Error('Missing requirement: id="benefitSeassFeb"');if(!html.includes('id="benefitRdlEventual"'))throw new Error('Missing requirement: separate RDL eventual-worker status');if(!html.includes("rdlEventual==='yes'&&seassFeb==='yes'&&affectedTown==='yes'"))throw new Error('Missing requirement: RDL exception requires status at entry into force');if(!html.includes('id="benefitAffectedTown"'))throw new Error('Missing requirement: id="benefitAffectedTown"');if(!html.includes('rdl2026'))throw new Error('Missing requirement: rdl2026');if(!html.includes('RDL 5/2026'))throw new Error('Missing requirement: RDL 5/2026');if(!html.includes('31/12/2026'))throw new Error('Missing requirement: 31/12/2026');if(!html.includes("seassFeb=val(") )throw new Error('Missing requirement: seassFeb declaration');if(!html.includes('id="benefitPensionAlready"'))throw new Error('Missing requirement: id="benefitPensionAlready"');const actionCenterRequired=['id="actionCenter"','id="actionCenterCount"','id="actionCenterSummary"','id="actionCenterList"','function renderActionCenter','buildMonthlyReview(records)','data-action-target','Revisa los meses sin registro','Haz tu revisión de ','renderActionCenter()'];for(const x of actionCenterRequired){if(!html.includes(x))throw new Error('Missing action-center requirement: '+x);}if(!html.includes('no demuestra que falte un día de trabajo'))throw new Error('Missing action-center non-legal-conclusion warning');console.log('Optional multi-document comparison static checks passed.');
for(const x of ["pageShort:{es:'pág.'","lines:{es:'líneas'","pageShort:{es:'pág.',ar:'صفحة',en:'p.',fr:'p.'}","lines:{es:'líneas',ar:'أسطر',en:'lines',fr:'lignes'}"])if(!html.includes(x))throw new Error('Missing Importass reference localization: '+x);
if(!html.includes("pdfText('pageShort')+' '+row.page+', '+pdfText('lines')"))throw new Error('Monthly Importass reference must use localized page and plural line labels');
if(!html.includes("pdfText('pageShort')+' '+jornada.page+', '+pdfText('line')"))throw new Error('Candidate Importass reference must use localized page and singular line labels');
if(html.includes("'Importass · pág. '+row.page")||html.includes("'Importass · pág. '+jornada.page"))throw new Error('Hard-coded Spanish Importass page references remain');
console.log('Importass form reference localization checks passed.');
for(const x of ['data-i18n="sourceReport"','data-i18n="sourceManual"','data-i18n="sourcePayslip"','data-i18n-placeholder="sourceOfficialPlaceholder"','data-i18n-placeholder="sourcePayrollPlaceholder"','sourceOfficialPlaceholder=','sourcePayrollPlaceholder='])if(!html.includes(x))throw new Error('Missing localized evidence source control: '+x);
console.log('Evidence source selectors and placeholders localization checks passed.');

const evidenceDictionaryChecks=[
 "words.es.sourceOfficialPlaceholder='Ej. Informe, pág. 2'",
 "words.es.sourcePayrollPlaceholder='Ej. Nómina, pág. 1'",
 "words.es.sourceReport='Informe Importass'",
 "words.es.sourceManual='Introducido manualmente'",
 "words.es.sourcePayslip='Nómina'",
 "words.ar.sourceOfficialPlaceholder='مثال: تقرير Importass، الصفحة 2'",
 "words.ar.sourcePayrollPlaceholder='مثال: كشف الراتب، الصفحة 1'",
 "words.ar.sourceReport='تقرير Importass'",
 "words.ar.sourceManual='إدخال يدوي'",
 "words.ar.sourcePayslip='كشف الراتب'",
 "sourceOfficialPlaceholder:lang==='en'?'e.g. Importass report, page 2':'ex. rapport Importass, page 2'",
 "sourcePayrollPlaceholder:lang==='en'?'e.g. payslip, page 1':'ex. fiche de paie, page 1'",
 "sourceReport:lang==='en'?'Importass report':'Rapport Importass'",
 "sourceManual:lang==='en'?'Entered manually':'Saisie manuelle'",
 "sourcePayslip:lang==='en'?'Payslip':'Fiche de paie'"
];
for(const x of evidenceDictionaryChecks)if(!html.includes(x))throw new Error('Missing or incomplete evidence-source translation: '+x);
if(!html.includes("const keys=[['sourceSelf','sourcePersonal'],['sourceReport','sourceManual'],['sourcePayslip','sourceManual']]"))throw new Error('Evidence-source select options must be refreshed when the language changes');
if(!html.includes("document.querySelectorAll('[data-i18n-placeholder]')"))throw new Error('Localized evidence placeholders must refresh when the language changes');
console.log('Evidence-source labels, option text and placeholders are defined for all four languages and refresh on language changes.');


const languageChecks=['data-lang="es"','data-lang="ar"','data-lang="en"','data-lang="fr"','value="en"','value="fr"','agrodias_language_v1','function applyLanguage()','document.documentElement.dir=l===\'ar\'?\'rtl\':\'ltr\'','words.en','words.fr','fr-FR','en-US','data-i18n="passport"','data-i18n="compare"'];for(const x of languageChecks){if(!html.includes(x))throw new Error('Missing four-language requirement: '+x);}if(!html.includes('localStorage.setItem(\'agrodias_language_v1\',l)'))throw new Error('Selected language must persist');console.log('Four-language selector and persistence checks passed.');

const fourLanguageCoverage1=['data-i18n="nextStep"','data-training="title"','data-i18n="benefitTitle"','data-i18n="benefitIntroFull"','data-i18n="qFiveYears"','data-i18n="workerSeasonal"','data-i18n="saeInfoFull"','data-i18n="advancedPdf"','data-i18n="pdfPrivacy"','function localizeBenefitLabel','function timelineSummaryText','function renderProfessionalPassport','function renderActionCenter','Find vocational training across Spain','Trouvez une formation professionnelle dans toute l’Espagne'];for(const x of fourLanguageCoverage1){if(!html.includes(x))throw new Error('Missing four-language coverage: '+x);}console.log('Four-language main tools and dynamic summaries checks passed.');

const finalLanguageChecks=['data-i18n="passportDisclaimer"','data-i18n="monthlyPrivacy"','data-i18n="calendarIntro"','data-i18n="docHistoryPrivacy"','data-i18n="qRentaContinuous"','function localizeMonthlyTask','function localizeDiagnosis','function renderWorkerTimeline','function renderAudit','function renderActionCenter','agrodias_language_v1','value="fr"','value="en"'];for(const x of finalLanguageChecks){if(!html.includes(x))throw new Error('Missing final language feature: '+x);}console.log('AgroDias four-language regression checks passed.');

const localizedComparisonChecks=['const current=()=>text[$(\'#language\').value]||text.es','Reading documents locally','Lecture locale des documents','اختر ملف PDF واحداً على الأقل','Recognized documents','const typeLabel=','const monthName='];for(const x of localizedComparisonChecks){if(!html.includes(x))throw new Error('Missing localized comparison requirement: '+x);}console.log('Localized document comparison checks passed.');

const fourLanguageCoverage2=['benefitIntroFull','benefitWarningFull','saeInfoFull','geaInfoFull','jobNoteFull','emailInfoFull','manualSummary','pdfPlaceholder','checkText','adLabel','adSub'];for(const key of fourLanguageCoverage2){for(const lang of ['es','ar','en','fr']){if(!html.includes(key+':'))throw new Error('Missing language dictionary key '+key);}}if(/data-i18n="[^"]+"[^>]*data-i18n=/.test(html))throw new Error('Duplicate data-i18n attributes remain');console.log('Four-language static copy coverage checks passed.');

const dailyLogRequirements=['id="dailyWorkLog"','id="dailyLogForm"','id="dailyDate"','id="dailyCompany"','id="dailyWorked"','id="dailyLogList"','agrodias_daily_log_v1','function renderDailyLog','dailyWords={','This is your personal note','هذا تسجيل شخصي منك','Cette note est personnelle','No se pudo guardar'];for(const x of dailyLogRequirements){if(!html.includes(x))throw new Error('Missing daily work-log requirement: '+x);}if(!html.includes("$('#language').addEventListener('change',renderDailyLog)" )||!html.includes('renderDailyLog();'))throw new Error('Daily log must initialize and follow language changes');console.log('Private daily work-log checks passed.');

for(const x of ['id="exportDailyLog"','Export my log','Exporter mon journal','صدّر سجلي',"$('#exportDailyLog').addEventListener",'text/csv;charset=utf-8'])if(!html.includes(x))throw new Error('Missing daily log export requirement: '+x);console.log('Daily work-log export checks passed.');

const dailyPaymentRequirements=['id="dailyHours"','id="dailyAmount"','id="dailyPaid"','id="dailyPaymentSummary"','id="dailyPendingAmount"','pendingTotal:','Importe pendiente según tus anotaciones','Amount pending according to your notes','Montant en attente selon vos notes','hours','agreed_amount_eur','payment_status','does not prove a debt','no demuestra una deuda','ne prouve pas une dette'];for(const x of dailyPaymentRequirements){if(!html.includes(x))throw new Error('Missing daily payment tracker requirement: '+x);}console.log('Private daily hours and payment tracker checks passed.');

const navigationRequired=["id=\"mainNavigation\"","id=\"homeHero\"","data-nav=\"home\"","data-nav=\"daily\"","data-nav=\"worker\"","data-nav=\"benefits\"","data-nav=\"jobs\"","data-nav=\"training\"","function renderAgroNavigation","agroNavWords","ar:{home:"];
for(const x of navigationRequired){if(!html.includes(x))throw new Error('Missing navigation requirement: '+x);}


const pageNavigationChecks=['id="agroPages"','id="agroPageHome"','id="agroPageDaily"','id="agroPageWorker"','id="agroPageDocuments"','id="agroPageBenefits"','id="agroPageJobs"','id="agroPageTraining"','const agroPageGroups=','function showAgroPage','function initAgroPages','data-open-page="worker"','data-page-i18n="welcome"','aria-current="page"','function applyAgroPageLanguage'];for(const x of pageNavigationChecks){if(!html.includes(x))throw new Error('Missing multi-page navigation requirement: '+x);}for(const id of ['dailyWorkLog','workJourney','workRecordsDetails','auditHistory','productionPayCalculator','workerRightsGuide','professionalPassport','actionCenter','documentVault','cvBuilder','primaryUploadMount','documentCompare','pdfReaderDetails','benefitPrecheck','jobRadar','emailAlerts','futurePlan','trainingFinder'])if(!html.includes("'"+id+"'"))throw new Error('Missing page grouping for '+id);console.log('Separate AgroDías page navigation checks passed.');

const citizenServicesChecks=['agroPageServices','data-nav="services"','const agroServicesWords=','servicesTitle:'];for(const x of citizenServicesChecks){if(html.includes(x))throw new Error('Out-of-scope public services directory remains: '+x);}for(const x of ['id="lifeReportGuide"','id="lifeGuideOfficial"','data-life-route="certificate"','data-life-route="clave"'])if(!html.includes(x))throw new Error('Focused life-report guide is missing: '+x);console.log('Project B services separation and focused life-report guide checks passed.');

const dynamicComparisonChecks=[
 "let comparisonHasResult=false,comparisonBusy=false;",
 "window.__agroComparisonRefresh=()=>{if(comparisonHasResult&&!comparisonBusy&&slots.some(x=>byId(x.id).files?.[0]))run.click()};",
 "if(window.__agroComparisonRefresh)window.__agroComparisonRefresh()",
 "comparisonHasResult=true;comparisonBusy=true;",
 "comparisonHasResult=false;comparisonBusy=false;",
 "if(comparisonHasResult&&$('#language').value!==l)run.click();"
];
for(const x of dynamicComparisonChecks)if(!html.includes(x))throw new Error('Document comparison results must refresh in the selected language: '+x);
console.log('Document comparison result localization refresh checks passed.');


for(const marker of [
 "safe(x.file)+' · '+w.page+' '+x.page",
 "const reference='Importass · '+w.page+' '+j.page;",
 "}catch(err){status.textContent=w.error;}"
])if(!html.includes(marker))throw new Error('Missing localized comparison result behavior: '+marker);
if(html.includes("safe(x.file)+' · pág. '+x.page"))throw new Error('Hard-coded Spanish payroll page label remains');
if(html.includes("Justificante Jornadas Reales · pág. '"))throw new Error('Hard-coded Spanish generated evidence reference remains');
if(html.includes("status.textContent=w.error+': '+String(err.message||err)"))throw new Error('Raw browser exception still leaks into localized comparison UI');
console.log('Localized payroll page references and comparison failure messages checks passed.');

const dateStart=html.indexOf('function parseComparisonDate(');
if(dateStart<0)throw new Error('Strict employment-period date parser is missing');
const dateEnd=html.indexOf('\n',dateStart);
const dateContext={};vm.createContext(dateContext);vm.runInContext(html.slice(dateStart,dateEnd)+';globalThis.parseComparisonDate=parseComparisonDate;',dateContext);
const strictDate=dateContext.parseComparisonDate;
if(!strictDate('31-01-2026')||strictDate('31-01-2026').getFullYear()!==2026)throw new Error('Valid employment date should be accepted');
if(strictDate('31-02-2026')!==null)throw new Error('Impossible calendar date must be rejected');
if(!strictDate('29-02-2024')||strictDate('29-02-2025')!==null)throw new Error('Leap-day validation is incorrect');
if(!html.includes('invalidPeriod:'))throw new Error('Invalid employment dates must produce an explicit review warning');
console.log('Strict employment-period date validation checks passed.');


const comparisonStart=html.indexOf('function numericValue(');
const comparisonEnd=html.indexOf('function crossCompanyDateAudit(',comparisonStart);
if(comparisonStart<0||comparisonEnd<0)throw new Error('Comparison helpers not found for behavioral tests');
const comparisonContext={};vm.createContext(comparisonContext);
vm.runInContext(html.slice(comparisonStart,comparisonEnd)+';globalThis.statusOf=statusOf;globalThis.diagnoseSources=diagnoseSources;globalThis.comparisons=comparisons;',comparisonContext);
const {statusOf,diagnoseSources,comparisons}=comparisonContext;
const matchingDays={worked:'6',official:'6',payroll:'24'};
if(statusOf(matchingDays)!=='match')throw new Error('Payslip value must not change a worker/Importass match');
if(diagnoseSources(matchingDays).code!=='partial-match')throw new Error('Matching worker/Importass days must be identified independently of payroll');
if(comparisons(matchingDays).length!==1)throw new Error('Only the comparable worker/Importass pair should be compared');
const differingDays={worked:'6',official:'7',payroll:'6'};
if(statusOf(differingDays)!=='review')throw new Error('Different worker/Importass values must require review even when payroll matches worker');
if(diagnoseSources(differingDays).code!=='partial-difference')throw new Error('Worker/Importass difference must not be masked by a matching payroll value');
if(statusOf({worked:'6',official:'',payroll:'6'})!=='pending')throw new Error('Payroll alone must not substitute for missing Importass data');
if(statusOf({worked:'6',official:'6',payroll:'999'})!=='match')throw new Error('A different payslip figure must not create a false discrepancy in the comparable pair');
if(!html.includes('La nómina se muestra aparte porque su concepto puede no medir lo mismo'))throw new Error('Spanish guidance must explain why payroll is displayed separately');
if(!html.includes('نعرَض كشف الراتب منفصلاً')){} // Arabic guidance is checked through the translation dictionary below.
for(const phrase of ['The payslip is shown separately','La fiche de paie est affichée séparément','نعرض كشف الراتب منفصلاً'])if(!html.includes(phrase))throw new Error('Missing payroll separation guidance: '+phrase);
console.log('PASS: comparison status and diagnosis use remembered days vs Importass only; payslip remains separate context.');

const optionalEvidenceDisplay=['const extracted=[];','w.evidenceTitle','w.creditedDays','w.daysListed','w.calendarDays','w.lifeScopeNote','w.jornadaScopeNote','w.noExtractedRows','const extractedHtml=extracted.length?','+extractedHtml+'];
for(const x of optionalEvidenceDisplay)if(!html.includes(x))throw new Error('Missing optional single-document evidence display: '+x);
const optionalEvidenceLanguage=['evidenceTitle:', 'creditedDays:', 'daysListed:', 'calendarDays:', 'lifeScopeNote:', 'jornadaScopeNote:', 'noExtractedRows:'];
const textStart=html.indexOf('const text={',html.indexOf('Multi-document comparison v2'));
const textEnd=html.indexOf('\\n };',textStart);
if(textStart<0||textEnd<0)throw new Error('Document comparison language dictionary was not found');
const evidenceDictionary=html.slice(textStart,textEnd);
for(const key of optionalEvidenceLanguage){const matches=evidenceDictionary.match(new RegExp(key.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\const textStart=html.indexOf('const text={');
for(const lang of ['es','ar','en','fr']){
 const start=html.indexOf(lang+':{',textStart),end=html.indexOf('}',start);
 if(start<0||end<0)throw new Error('Missing document-comparison language dictionary: '+lang);
 const block=html.slice(start,end);
 for(const key of optionalEvidenceLanguage)if(!block.includes(key))throw new Error('Missing optional evidence translation in '+lang+': '+key);
}'),'g'))||[];if(matches.length!==4)throw new Error('Expected four translations for optional evidence key '+key+', found '+matches.length);}
console.log('PASS: single-document Vida Laboral and Jornadas Reales show extracted evidence, period/day context and PDF references in all four languages.');
