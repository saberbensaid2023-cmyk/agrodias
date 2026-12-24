'use strict';
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const guide=html.match(/<section id="lifeReportGuide"[\s\S]*?<\/section>/)?.[0]||'';
const script=html.match(/\(function initLifeReportGuide\(\)[\s\S]*?\}\)\(\);/)?.[0]||'';
const checks=[
 ['life-report help is optional and opens from one clear action',html.includes('id="lifeGuideOpen"')&&html.includes('aria-controls="lifeReportGuide"')&&html.includes('id="lifeReportGuide" class="life-report-guide" hidden')],
 ['the first screen asks one useful question with three practical access routes',guide.includes('data-life-route="certificate"')&&guide.includes('data-life-route="clave"')&&guide.includes('data-life-route="none"')],
 ['certificate route gives short steps and a direct official report link',script.includes('certSteps:')&&script.includes('Consultar vida laboral')&&script.includes('Certificado electrónico')&&guide.includes('target="_blank" rel="noopener noreferrer"')],
 ['Cl@ve and SMS route explains the registered-phone requirement',script.includes('claveSteps:')&&script.includes('your phone number must be registered')&&script.includes('يكون رقم هاتفك مسجلاً')],
 ['no-electronic-ID route explains official identity verification without collecting data in AgroDías',script.includes('noneSteps:')&&script.includes('selfie')&&script.includes('صورة وثيقة الهوية')&&script.includes('AgroDías nunca te pedirá')],
 ['the helper supports all four site languages and follows language changes',script.includes('es:{')&&script.includes('ar:{')&&script.includes('en:{')&&script.includes('fr:{')&&script.includes("addEventListener('change',render)")],
 ['the helper does not request passwords, SMS codes or identity documents itself',script.includes('never ask for your password')&&script.includes('لن يطلب منك AgroDías كلمة المرور')&&!guide.includes('type="password"')&&!guide.includes('type="file"')]
];
let failed=0;
for(const [name,fn] of checks){let ok=false;try{ok=!!fn()}catch{}console.log((ok?'PASS: ':'FAIL: ')+name);if(!ok)failed++}
if(failed)process.exit(1);
