'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function extract(name){
 const start=html.indexOf('function '+name+'(');if(start<0)throw Error('Missing '+name);
 const open=html.indexOf('{',start);let depth=0,quote=null,escape=false;
 for(let i=open;i<html.length;i++){const c=html[i];if(quote){if(escape){escape=false;continue}if(c==='\\\\'){escape=true;continue}if(c===quote)quote=null;continue}if(c==="'"||c==='"'||c==='`'){quote=c;continue}if(c==='{')depth++;if(c==='}'&&--depth===0)return html.slice(start,i+1)}
 throw Error('Unclosed '+name);
}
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
const localize=Function('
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
console.log('PASS dynamic age-based registration label resolves in English and French');
,html.slice(localizerStart,localizerEnd)+';return localizeBenefitLabel')(fakeDollar);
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
console.log('PASS dynamic age-based registration label resolves in English and French');
