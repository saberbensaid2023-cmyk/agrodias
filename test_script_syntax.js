const fs=require('fs');
const vm=require('vm');
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(match=>match[1]).filter(code=>code.trim());
if(!scripts.length)throw new Error('No inline scripts found');
scripts.forEach((code,index)=>{try{new vm.Script(code,{filename:'index.html:inline-script-'+(index+1)})}catch(error){throw new Error('Inline script '+(index+1)+' has invalid JavaScript: '+error.stack)}});
console.log(scripts.length+' inline scripts passed JavaScript syntax checks.');

const accessibilityLabels={
 es:{chooseLanguage:'Elegir idioma',languageLabel:'Idioma',ocrLanguageLabel:'Idioma del documento',adLabel:'Espacio publicitario'},
 ar:{chooseLanguage:'اختيار اللغة',languageLabel:'اللغة',ocrLanguageLabel:'لغة المستند',adLabel:'مساحة إعلانية'},
 en:{chooseLanguage:'Choose language',languageLabel:'Language',ocrLanguageLabel:'Document language',adLabel:'Advertisement space'},
 fr:{chooseLanguage:'Choisir la langue',languageLabel:'Langue',ocrLanguageLabel:'Langue du document',adLabel:'Espace publicitaire'}
};
for(const [locale,labels] of Object.entries(accessibilityLabels)){
 for(const [key,value] of Object.entries(labels)){
  const marker=key+':'+JSON.stringify(value);
  if(!html.includes(marker))throw new Error('Missing '+locale+' accessibility label: '+key);
 }
}
for(const marker of ['data-page-i18n-aria="chooseLanguage"','data-page-i18n-aria="languageLabel"','data-page-i18n-aria="ocrLanguageLabel"','data-page-i18n-aria="adLabel"',"document.querySelectorAll('[data-page-i18n-aria]')"]){
 if(!html.includes(marker))throw new Error('Missing localized accessibility wiring: '+marker);
}
console.log('PASS: language controls, OCR selector and ad-region accessible labels are localized in all four languages.');
