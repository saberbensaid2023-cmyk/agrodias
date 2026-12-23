const fs=require('fs');
const vm=require('vm');
const html=fs.readFileSync('index.html','utf8');
const scriptBlocks=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const jsonLdBlocks=scriptBlocks.filter(match=>/type=["']application\/ld\+json["']/i.test(match[1]));
const scripts=scriptBlocks.filter(match=>!/type=["']application\/ld\+json["']/i.test(match[1])).map(match=>match[2]).filter(code=>code.trim());
if(!scripts.length)throw new Error('No inline scripts found');
scripts.forEach((code,index)=>{try{new vm.Script(code,{filename:'index.html:inline-script-'+(index+1)})}catch(error){throw new Error('Inline script '+(index+1)+' has invalid JavaScript: '+error.stack)}});
for(const [index,match] of jsonLdBlocks.entries()){
 try{const data=JSON.parse(match[2]);if(!data||typeof data!=='object')throw new Error('JSON-LD is not an object');const nodes=Array.isArray(data['@graph'])?data['@graph']:[data];if(!nodes.length||nodes.some(node=>!node||typeof node!=='object'||!node['@type']))throw new Error('JSON-LD node has no @type');}
 catch(error){throw new Error('JSON-LD block '+(index+1)+' is invalid: '+error.message);}
}
console.log(scripts.length+' inline scripts passed JavaScript syntax checks; '+jsonLdBlocks.length+' JSON-LD blocks passed JSON validation.');

const accessibilityLabels={
 es:{chooseLanguage:'Elegir idioma',languageLabel:'Idioma',ocrLanguageLabel:'Idioma del documento',adLabel:'Espacio publicitario'},
 ar:{chooseLanguage:'اختيار اللغة',languageLabel:'اللغة',ocrLanguageLabel:'لغة المستند',adLabel:'مساحة إعلانية'},
 en:{chooseLanguage:'Choose language',languageLabel:'Language',ocrLanguageLabel:'Document language',adLabel:'Advertisement space'},
 fr:{chooseLanguage:'Choisir la langue',languageLabel:'Langue',ocrLanguageLabel:'Langue du document',adLabel:'Espace publicitaire'}
};
for(const [locale,labels] of Object.entries(accessibilityLabels)){
 for(const [key,value] of Object.entries(labels)){
  const marker=key+":'"+value+"'";
  if(!html.includes(marker))throw new Error('Missing '+locale+' accessibility label: '+key);
 }
}
for(const marker of ['data-page-i18n-aria="chooseLanguage"','data-page-i18n-aria="languageLabel"','data-page-i18n-aria="ocrLanguageLabel"','data-page-i18n-aria="adLabel"',"document.querySelectorAll('[data-page-i18n-aria]')"]){
 if(!html.includes(marker))throw new Error('Missing localized accessibility wiring: '+marker);
}
console.log('PASS: language controls, OCR selector and ad-region accessible labels are localized in all four languages.');

const dailyCsvLabels={
 es:['Fecha','Empresa / finca','Trabajo realizado','Horas','Importe acordado (€)','Estado del pago','Nota'],
 ar:['التاريخ','الشركة / المزرعة','العمل المنجز','الساعات','المبلغ المتفق عليه (€)','حالة الدفع','ملاحظة'],
 en:['Date','Employer / farm','Work performed','Hours','Agreed amount (€)','Payment status','Note'],
 fr:['Date','Employeur / exploitation','Travail effectué','Heures','Montant convenu (€)','Statut du paiement','Note']
};
for(const [locale,labels] of Object.entries(dailyCsvLabels)){
 for(const label of labels){
  if(!html.includes("'"+label+"'"))throw new Error('Missing '+locale+' daily CSV label: '+label);
 }
}
for(const marker of [
 "const dailyCsvWords={",
 "const csv=dailyCsvWords[$('#language').value]||dailyCsvWords.es;",
 "const rows=[csv.headers",
 "x.worked?w.yes:w.no",
 "x.paid==='yes'?w.paidYes:x.paid==='no'?w.paidNo:w.paidUnknown"
]){
 if(!html.includes(marker))throw new Error('Daily CSV export is not fully localized: '+marker);
}
const dailyExportSection=html.split("$('#exportDailyLog').addEventListener('click',()=>{")[1]?.split("$('#language').addEventListener('change',renderDailyLog)")[0]||'';
if(!html.includes("const dailyCsvFields=['date','company','worked','hours','agreed_amount_eur','payment_status','note']"))throw new Error('Daily CSV stable field schema is missing');
if(dailyExportSection.includes("const rows=[['date','company','worked','hours','agreed_amount_eur','payment_status','note']")||dailyExportSection.includes("x.worked?'yes':'no'"))throw new Error('English-only daily CSV export values remain');
console.log('PASS daily work log CSV headers and status values follow the selected language.');

const remainingPlaceholders={
 es:['Ej. Pendiente revisar la última semana','Ej. 7,5','Ej. 55'],
 ar:['مثال: مراجعة الأسبوع الأخير','مثال: 7.5','مثال: 55'],
 en:['e.g. Check the last week','e.g. 7.5','e.g. 55'],
 fr:['Ex. Vérifier la dernière semaine','Ex. 7,5','Ex. 55']
};
for(const [locale,labels] of Object.entries(remainingPlaceholders)){
 for(const label of labels){
  if(!html.includes(label))throw new Error('Missing '+locale+' translated placeholder: '+label);
 }
}
for(const marker of [
 'data-i18n-placeholder="notesPlaceholder"',
 'data-i18n-placeholder="optionalPlaceholder"',
 'data-daily-placeholder="hoursExample"',
 'data-daily-placeholder="amountExample"'
]){
 if(!html.includes(marker))throw new Error('Missing localized form placeholder wiring: '+marker);
}
console.log('PASS private-note, reference, daily-hours and daily-amount placeholders are localized in all four languages.');

for(const marker of [
 '<option value="unknown" data-daily="paidUnknown">',
 '<option value="yes" data-daily="paidYes">',
 '<option value="no" data-daily="paidNo">'
]){
 if(!html.includes(marker))throw new Error('Daily payment option is not localized: '+marker);
}
for(const label of ['paidYes:', 'paidNo:', 'paidUnknown:']){
 if((html.match(new RegExp(label,'g'))||[]).length<4)throw new Error('Missing four-language daily payment translation: '+label);
}
console.log('PASS daily payment dropdown options use translated labels in all four languages.');

const translatedControlLabels={
 es:['Escuchar resumen','Borrar historial'],
 ar:['استمع إلى الملخص','مسح السجل'],
 en:['Listen to summary','Clear history'],
 fr:['Écouter le résumé','Effacer l’historique']
};
for(const [locale,labels] of Object.entries(translatedControlLabels)){
 for(const label of labels){
  if(!html.includes('"'+label+'"'))throw new Error('Missing '+locale+' translated control label: '+label);
 }
}
for(const marker of ['id="readTimeline" type="button" data-i18n="readTimelineLabel"','id="clearDocumentHistory" type="button" data-i18n="clearDocumentHistoryLabel"']){
 if(!html.includes(marker))throw new Error('Timeline or document-history control is not wired to translations: '+marker);
}
console.log('PASS timeline speech and document-history clear controls are localized in all four languages.');
