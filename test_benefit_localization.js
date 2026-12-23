'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const labels=[
'Condición de eventual agrario o fijo discontinuo al cesar la campaña / صفة عامل زراعي موسمي أو ثابت متقطع عند توقف الموسم',
'Residencia en Andalucía / الإقامة في الأندلس',
'Edad para comprobar la vía especial y la edad de jubilación / العمر للتحقق من المسار الخاص وسن التقاعد',
'Vía especial de mayores de 52 años: 5 años de subsidio continuado y cotización para jubilación / مسار 52+: خمس سنوات إعانة متواصلة واشتراكات التقاعد',
'35 jornadas en 12 meses (o 5 por excepción territorial 2026; salvo vía especial 52+) / 35 يوماً خلال 12 شهراً (أو 5 ضمن استثناء 2026؛ إلا مسار 52+)',
'35 jornadas reales en 12 meses (o 5 jornadas si se aplica la excepción territorial de 2026) / 35 يوماً أو 5 أيام ضمن استثناء 2026',
'10 años de residencia y empadronamiento en Andalucía / 10 سنوات إقامة وتسجيل بلدي بالأندلس',
'Situación legal de desempleo / وضع البطالة القانوني',
'Inscripción como demandante de empleo / التسجيل كباحث عن عمل',
'Alta o situación asimilada en SEASS / التسجيل أو الوضع المماثل في النظام الزراعي',
'No haber cobrado subsidio agrario en los 3 años naturales anteriores / عدم قبض الإعانة الزراعية في السنوات الثلاث السابقة',
'12 meses continuos de inscripción en SEASS o situación asimilada antes de la solicitud inicial / 12 شهراً متواصلاً من التسجيل أو الوضع المماثل في النظام الزراعي قبل أول طلب',
'Han transcurrido al menos 12 meses desde el nacimiento del derecho anterior / مرور 12 شهراً على الأقل منذ بدء الحق السابق',
'Confirmar si has cobrado renta agraria anteriormente / تأكيد ما إذا كنت قد حصلت على الدخل الزراعي سابقاً',
'Edad para comprobar los periodos adicionales / العمر للتحقق من مدد الاشتراك الإضافية',
'Límite de rentas individual y familiar / حد الدخل الفردي والعائلي',
'No tener ya derecho a pensión contributiva de jubilación / عدم استحقاق معاش تقاعدي اشتراكي حالياً'
];
let lang='es';
const fakeDollar=selector=>({value:lang});
const localizerStart=html.indexOf('const benefitLabelTranslations=');
const localizerEnd=html.indexOf('function runBenefitPrecheck()',localizerStart);
if(localizerStart<0||localizerEnd<0)throw Error('Missing benefit translation dictionary or localizer');
const localize=Function('$',html.slice(localizerStart,localizerEnd)+';return localizeBenefitLabel')(fakeDollar);
for(const label of labels){
 const spanish=label.split(' / ')[0];
 lang='es';if(localize(label)!==spanish)throw Error('Spanish label changed: '+spanish);
 lang='ar';const ar=localize(label);if(ar===spanish||!ar)throw Error('Arabic fallback/missing translation: '+spanish);
 lang='en';const en=localize(label);if(en===spanish||!en)throw Error('English fallback/missing translation: '+spanish);
 lang='fr';const fr=localize(label);if(fr===spanish||!fr)throw Error('French fallback/missing translation: '+spanish);
}
lang='en';if(localize('7 años de inscripción/cotización agraria según edad / 7 سنوات حسب العمر')!=='7 years of agricultural registration/contributions according to age')throw Error('Dynamic English age label failed');
lang='fr';if(localize('7 años de inscripción/cotización agraria según edad / 7 سنوات حسب العمر')!=='7 ans d’inscription/cotisations agricoles selon l’âge')throw Error('Dynamic French age label failed');
console.log('PASS all agricultural benefit labels resolve in Spanish, Arabic, English and French ('+labels.length+' labels)');

const daysField=html.slice(html.indexOf('<label for="benefitDays">'),html.indexOf('<label for="benefitAge">'));
if(!daysField.includes('data-i18n="benefitDaysCalc"'))throw Error('SEASS monthly day-calculation hint missing beside the day input');
for(const [language,phrase] of [['es','23 jornadas reales'],['ar','23 يوم عمل فعلياً'],['en','23 actual workdays'],['fr','23 journées réelles']]){
 const re=new RegExp('Object\\.assign\\(words\\.'+language+',\\{benefitDaysCalc:"([^"]+)"\\}\\)');
 const match=html.match(re);
 if(!match||!match[1].includes(phrase))throw Error('SEASS day-calculation hint missing or incorrect in '+language);
}
console.log('PASS SEASS monthly contribution day calculation is explained in all four languages');

console.log('PASS dynamic age-based registration label resolves in English and French');

const monthlyStart=html.indexOf('function localizeMonthlyTask(');
const monthlyEnd=html.indexOf('function renderMonthlyReview()',monthlyStart);
if(monthlyStart<0||monthlyEnd<0)throw Error('Missing monthly task localizer');
const localizeMonthly=Function(html.slice(monthlyStart,monthlyEnd)+';return localizeMonthlyTask')();
const monthlyTasks=[
 ['Añade los días que recuerdas','أضف الأيام التي تتذكرها','Add the days you remember','Ajoutez les jours dont vous vous souvenez'],
 ['Añade Importass si ya tienes el informe','أضف بيانات Importass إذا كان التقرير متوفراً','Add Importass details if you have the report','Ajoutez les données Importass si vous avez le rapport'],
 ['Añade los días de nómina si aparecen','أضف أيام كشف الراتب إن كانت مذكورة','Add the days shown on your payslip, if available','Ajoutez les jours indiqués sur votre fiche de paie, si disponibles'],
 ['Anota la referencia o página de: Importass','أضف مرجع المصدر أو رقم الصفحة: Importass','Add the source reference or page for: Importass','Ajoutez la référence ou la page de : Importass'],
 ['Fechas diarias aún no anotadas (opcional)','تواريخ الأيام غير مسجلة بعد (اختياري)','Daily dates have not been added yet (optional)','Les dates quotidiennes ne sont pas encore saisies (facultatif)'],
 ['Comprueba las fechas: no coinciden con el total recordado','راجع التواريخ: لا تطابق العدد الذي تتذكره','Check the dates: they do not match the number of days remembered','Vérifiez les dates : elles ne correspondent pas au total mémorisé']
];
for(const [es,ar,en,fr] of monthlyTasks){
 if(localizeMonthly(es,'es')!==es)throw Error('Spanish monthly task changed: '+es);
 if(localizeMonthly(es,'ar')!==ar)throw Error('Arabic monthly task missing or incorrect: '+es);
 if(localizeMonthly(es,'en')!==en)throw Error('English monthly task missing or incorrect: '+es);
 if(localizeMonthly(es,'fr')!==fr)throw Error('French monthly task missing or incorrect: '+es);
}
console.log('PASS monthly review action tasks resolve in all four languages ('+monthlyTasks.length+' tasks)');

const pdfTypeStart=html.indexOf('function pdfTypeName(');
const pdfTypeEnd=html.indexOf('function pdfFieldName(',pdfTypeStart);
if(pdfTypeStart<0||pdfTypeEnd<0)throw Error('Missing PDF type localizer');
const pdfType=Function('$',html.slice(pdfTypeStart,pdfTypeEnd)+';return pdfTypeName')(fakeDollar);
const pdfTypes=[
 ['Vida laboral','الحياة المهنية','Employment history','Historique professionnel'],
 ['Jornadas reales','أيام العمل الفعلية','Actual workdays','Journées réelles'],
 ['Nómina','كشف الراتب','Payslip','Fiche de paie'],
 ['Contrato','عقد العمل','Employment contract','Contrat de travail'],
 ['No identificado','غير محدد','Unidentified','Non identifié']
];
for(const [es,ar,en,fr] of pdfTypes){
 for(const [language,expected] of [['es',es],['ar',ar],['en',en],['fr',fr]]){
  lang=language;
  if(pdfType(es)!==expected)throw Error('PDF type localization failed for '+language+': '+es);
  if(pdfType(ar)!==expected)throw Error('Previously saved translated PDF type failed for '+language+': '+ar);
  if(pdfType(en)!==expected)throw Error('Previously saved translated PDF type failed for '+language+': '+en);
  if(pdfType(fr)!==expected)throw Error('Previously saved translated PDF type failed for '+language+': '+fr);
 }
}
console.log('PASS PDF document-history type labels re-localize across all four languages, including previously translated history entries');

const pdfTextStart=html.indexOf('function pdfText(key)');
const pdfTextEnd=html.indexOf('function pdfTypeName(',pdfTextStart);
if(pdfTextStart<0||pdfTextEnd<0)throw Error('Missing PDF text dictionary');
const getPdfText=Function('$',html.slice(pdfTextStart,pdfTextEnd)+';return pdfText')(fakeDollar);
for(const [language,expected] of [['es','páginas'],['ar','صفحات'],['en','pages'],['fr','pages']]){
 lang=language;
 if(getPdfText('pages')!==expected)throw Error('PDF history page-count label failed for '+language);
}
console.log('PASS PDF history page-count labels resolve in all four languages');
