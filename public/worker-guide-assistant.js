(() => {
'use strict';
const LANGS = {
es: {
launch:'Ayuda laboral', title:'Orientador laboral AgroDías', intro:'Cuéntame qué necesitas. Te guío con información preparada y enlaces oficiales; no sustituye asesoramiento jurídico.', placeholder:'Ej.: no me han pagado las horas extra', send:'Consultar', close:'Cerrar', voice:'Hablar', voicePrivacy:'El reconocimiento de voz depende del navegador y puede enviar el audio a su proveedor. También puedes escribir.', listening:'Escuchando…', noVoice:'Este navegador no ofrece dictado por voz.', unclear:'Quiero orientarte bien. ¿Qué tema se acerca más a tu situación?', topics:['Vida laboral','Jornada y horas extra','Nómina y salario','Contrato y vacaciones','Paro y prestaciones','Trabajo agrícola','Despido'], fallback:'No encuentro una respuesta suficientemente segura con esas palabras. Prueba a elegir un tema o consulta el Centro de ayuda. No voy a inventar una respuesta.', sources:'Fuentes y guía', disclaimer:'Orientación general. Comprueba siempre tu caso, fechas, contrato y convenio.', reset:'Nueva consulta',openTool:'Abrir herramienta de AgroDías',
 answers:{
 vida:['La vida laboral muestra los periodos de alta y baja comunicados a la Seguridad Social. No demuestra por sí sola todas las horas que hiciste ni que la empresa te haya pagado. Si faltan periodos, revisa tus datos y solicita una rectificación a la Tesorería.','https://portal.seg-social.gob.es/','/preguntas-vida-laboral-seguridad-social/'],
 jornada:['La empresa debe registrar diariamente la jornada y conservar los registros durante cuatro años. Para reclamar horas, guarda tus propios horarios, mensajes, cuadrantes y nóminas. Las horas extraordinarias se compensan con descanso o se pagan según el Estatuto y el convenio; no presupongas un recargo fijo.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-jornada-horas-extra-espana/','/reclamar-horas-extra-no-pagadas-paso-a-paso/'],
 nomina:['Comprueba devengos, deducciones y líquido a percibir. Para saber si el salario es correcto necesitas además tu grupo profesional, jornada y convenio colectivo aplicable. Una diferencia aritmética no demuestra por sí sola una deuda legal.','https://www.mites.gob.es/es/sec_trabajo/ccncc/','/revisar-nomina-y-convenio-espana/','/revisar-nomina-y-convenio-espana/'],
 contrato:['La duración, jornada, periodo de prueba y condiciones deben constar conforme a la modalidad contractual. Las vacaciones anuales retribuidas no pueden ser inferiores a 30 días naturales, salvo mejora. Para valorar tu caso hay que revisar contrato y convenio.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-contratos-vacaciones-espana/'],
 paro:['El acceso al paro contributivo depende, entre otros requisitos, de cotizaciones suficientes y de estar en situación legal de desempleo. Los subsidios tienen requisitos distintos y pueden depender de rentas, cargas familiares y normativa vigente. Consulta tu situación directamente en SEPE antes de tomar decisiones.','https://www.sepe.es/','/tramites-documentos-trabajadores-espana/','/tramites-documentos-trabajadores-espana/'],
 agricola:['En el trabajo agrario conviene contrastar los días realmente trabajados con las jornadas declaradas y los datos de Seguridad Social. Conserva tus propios registros, recibos y mensajes; una diferencia debe revisarse con la TGSS y la empresa.','https://portal.seg-social.gob.es/','/preguntas-trabajo-agricola-jornadas-reales/','/registro-jornadas-trabajo/'],
 despido:['Si te han comunicado un despido, guarda la carta, la fecha de efectos, el contrato, las nóminas y los mensajes relacionados. El plazo general para impugnarlo es de 20 días hábiles desde que se produce; la solicitud de conciliación interrumpe el plazo conforme a la ley. Actúa pronto y pide orientación laboral.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/tramites-documentos-trabajadores-espana/']
 }},
ar: {
launch:'مساعدة العمل',title:'موجّه العامل – AgroDías',intro:'اشرح لي ما تحتاجه. أوجّهك بمعلومات وروابط رسمية؛ هذه المساعدة لا تعوّض الاستشارة القانونية.',placeholder:'مثال: لم يدفعوا لي الساعات الإضافية',send:'اسأل',close:'إغلاق',voice:'تحدث',voicePrivacy:'التعرّف على الصوت يعتمد على المتصفح وقد يرسل الصوت إلى مزوّده. يمكنك الكتابة بدلاً من ذلك.',listening:'أستمع إليك…',noVoice:'الإملاء الصوتي غير متاح في هذا المتصفح.',unclear:'حتى أوجّهك بشكل صحيح، ما الموضوع الأقرب لحالتك؟',topics:['الحياة المهنية','ساعات العمل والإضافية','كشف الراتب والأجر','العقد والإجازات','إعانة البطالة والمساعدات','العمل الزراعي','الفصل من العمل'],fallback:'لم أجد إجابة آمنة وواضحة بهذه الكلمات. اختر موضوعاً أو راجع مركز المساعدة. لن أخمّن إجابة.',sources:'المصادر والدليل',disclaimer:'معلومات عامة. راجع دائماً حالتك وتواريخك وعقدك والاتفاقية الجماعية.',reset:'استفسار جديد',openTool:'افتح أداة AgroDías',
 answers:{
 vida:['وثيقة الحياة المهنية (Vida Laboral) تعرض فترات التسجيل والخروج التي أُبلغت بها الضمان الاجتماعي. لكنها لا تثبت وحدها كل الساعات التي عملتها ولا أن الشركة دفعت أجرك. إذا كانت هناك فترات ناقصة، راجع بياناتك واطلب تصحيحها من الخزينة العامة للضمان الاجتماعي.','https://portal.seg-social.gob.es/','/preguntas-vida-laboral-seguridad-social/'],
 jornada:['يجب على الشركة تسجيل ساعات العمل يومياً والاحتفاظ بالسجلات أربع سنوات. احتفظ أنت أيضاً بمواعيدك والرسائل وجداول العمل وكشوف الراتب. تُعوّض الساعات الإضافية براحة أو تُدفع وفق قانون العمل والاتفاقية؛ لا تفترض زيادة ثابتة مثل 25٪.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-jornada-horas-extra-espana/','/reclamar-horas-extra-no-pagadas-paso-a-paso/'],
 nomina:['راجع مجموع المستحقات والاقتطاعات وصافي الأجر. لمعرفة هل الأجر صحيح، نحتاج أيضاً إلى الفئة المهنية وساعات العمل والاتفاقية الجماعية المطبقة. الفرق الحسابي وحده لا يثبت وجود دين قانوني على الشركة.','https://www.mites.gob.es/es/sec_trabajo/ccncc/','/revisar-nomina-y-convenio-espana/','/revisar-nomina-y-convenio-espana/'],
 contrato:['يجب أن تتوافق مدة العقد وساعات العمل وفترة التجربة والشروط مع نوع العقد والقانون. الإجازة السنوية المدفوعة لا تقل عن 30 يوماً تقويمياً، وقد تمنح الاتفاقية أكثر. لتقييم حالتك يجب مراجعة العقد والاتفاقية.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-contratos-vacaciones-espana/'],
 paro:['استحقاق إعانة البطالة contributiva يعتمد، من بين أمور أخرى، على مدة الاشتراكات ووجود وضع قانوني للبطالة. للمساعدات الأخرى شروط مختلفة وقد ترتبط بالدخل والأسرة والقواعد السارية. تحقق من حالتك مباشرة لدى SEPE قبل اتخاذ قرار.','https://www.sepe.es/','/tramites-documentos-trabajadores-espana/','/tramites-documentos-trabajadores-espana/'],
 agricola:['في العمل الزراعي، قارن الأيام التي عملتها فعلاً بالأيام المصرّح بها وبيانات الضمان الاجتماعي. احتفظ بسجلك وإيصالاتك ورسائلك؛ وأي اختلاف يحتاج إلى مراجعة مع الخزينة العامة والشركة.','https://portal.seg-social.gob.es/','/preguntas-trabajo-agricola-jornadas-reales/','/registro-jornadas-trabajo/'],
 despido:['إذا أبلغوك بالفصل من العمل، احتفظ برسالة الفصل وتاريخ سريانه والعقد وكشوف الراتب والرسائل المتعلقة به. المهلة العامة للطعن في الفصل هي 20 يوم عمل من وقوعه؛ وطلب المصالحة يوقف سريان المهلة وفق القانون. تحرّك بسرعة واطلب توجيهاً عمالياً.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/tramites-documentos-trabajadores-espana/']
 }},
en: {
launch:'Work help',title:'AgroDías worker guide',intro:'Tell me what you need. I’ll guide you using prepared information and official links; this is not legal advice.',placeholder:'E.g. my overtime has not been paid',send:'Ask',close:'Close',voice:'Speak',voicePrivacy:'Voice recognition depends on your browser and may send audio to its provider. You can type instead.',listening:'Listening…',noVoice:'Voice input is not available in this browser.',unclear:'To guide you accurately, which topic is closest to your situation?',topics:['Employment history','Working hours and overtime','Payslip and pay','Contract and holidays','Unemployment benefits','Agricultural work','Dismissal'],fallback:'I cannot find a sufficiently safe answer from those words. Choose a topic or visit the Help Centre. I will not guess.',sources:'Sources and guide',disclaimer:'General guidance. Always check your own case, dates, contract and collective agreement.',reset:'New question',openTool:'Open AgroDías tool',
 answers:{
 vida:['Your employment history report (Vida Laboral) shows periods of registration and deregistration reported to Social Security. It does not by itself prove every hour you worked or that you were paid. If periods are missing, check your record and request a correction from the Social Security Treasury.','https://portal.seg-social.gob.es/','/preguntas-vida-laboral-seguridad-social/'],
 jornada:['Employers must record daily working time and keep records for four years. Keep your own schedules, messages, rosters and payslips too. Overtime is compensated with paid rest or payment under the Workers’ Statute and applicable agreement; do not assume a universal premium.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-jornada-horas-extra-espana/','/reclamar-horas-extra-no-pagadas-paso-a-paso/'],
 nomina:['Check gross earnings, deductions and net pay. To assess whether the wage is correct, you also need your professional category, working time and applicable collective agreement. An arithmetic difference alone does not prove a legal debt.','https://www.mites.gob.es/es/sec_trabajo/ccncc/','/revisar-nomina-y-convenio-espana/','/revisar-nomina-y-convenio-espana/'],
 contrato:['Contract duration, working time, probation and conditions must comply with the contract type and law. Paid annual leave cannot be less than 30 calendar days, though an agreement may improve this. Your contract and agreement are needed to assess your case.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-contratos-vacaciones-espana/'],
 paro:['Contributory unemployment benefit depends, among other things, on sufficient contributions and a legally recognised unemployment situation. Other subsidies have different requirements and may depend on income, family circumstances and current rules. Check directly with SEPE before making decisions.','https://www.sepe.es/','/tramites-documentos-trabajadores-espana/','/tramites-documentos-trabajadores-espana/'],
 agricola:['For agricultural work, compare the days actually worked with the days reported to Social Security. Keep your own records, receipts and messages; discrepancies should be checked with the Social Security Treasury and the employer.','https://portal.seg-social.gob.es/','/preguntas-trabajo-agricola-jornadas-reales/','/registro-jornadas-trabajo/'],
 despido:['If you receive a dismissal notice, keep the letter, effective date, contract, payslips and related messages. The general deadline to challenge a dismissal is 20 working days from the dismissal; filing for conciliation interrupts the deadline under the law. Act promptly and seek employment guidance.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/tramites-documentos-trabajadores-espana/']
 }},
fr: {
launch:'Aide au travail',title:'Guide des travailleurs AgroDías',intro:'Expliquez votre besoin. Je vous guide avec des informations préparées et des liens officiels ; ceci ne remplace pas un conseil juridique.',placeholder:'Ex. : mes heures supplémentaires ne sont pas payées',send:'Demander',close:'Fermer',voice:'Parler',voicePrivacy:'La reconnaissance vocale dépend du navigateur et peut envoyer l’audio à son fournisseur. Vous pouvez écrire.',listening:'Écoute…',noVoice:'La saisie vocale n’est pas disponible dans ce navigateur.',unclear:'Pour vous orienter correctement, quel sujet correspond le mieux à votre situation ?',topics:['Vie professionnelle','Temps de travail et heures sup.','Fiche de paie et salaire','Contrat et congés','Chômage et prestations','Travail agricole','Licenciement'],fallback:'Je ne trouve pas de réponse suffisamment sûre avec ces mots. Choisissez un sujet ou consultez le centre d’aide. Je ne vais pas inventer.',sources:'Sources et guide',disclaimer:'Information générale. Vérifiez votre situation, les dates, le contrat et la convention collective.',reset:'Nouvelle question',openTool:'Ouvrir l’outil AgroDías',
 answers:{
 vida:['Le relevé Vida Laboral présente les périodes d’affiliation et de désaffiliation déclarées à la Sécurité sociale. Il ne prouve pas à lui seul toutes les heures travaillées ni le paiement du salaire. En cas de période manquante, vérifiez vos données et demandez une rectification à la Trésorerie.','https://portal.seg-social.gob.es/','/preguntas-vida-laboral-seguridad-social/'],
 jornada:['L’employeur doit enregistrer chaque jour le temps de travail et conserver les relevés pendant quatre ans. Gardez aussi vos horaires, messages, plannings et fiches de paie. Les heures supplémentaires sont compensées par du repos payé ou rémunérées selon le Statut des travailleurs et la convention applicable ; aucun taux majoré universel ne doit être présumé.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-jornada-horas-extra-espana/','/reclamar-horas-extra-no-pagadas-paso-a-paso/'],
 nomina:['Vérifiez le brut, les retenues et le net à payer. Pour savoir si le salaire est correct, il faut aussi connaître votre catégorie professionnelle, votre temps de travail et la convention collective applicable. Une différence de calcul ne prouve pas à elle seule une dette juridique.','https://www.mites.gob.es/es/sec_trabajo/ccncc/','/revisar-nomina-y-convenio-espana/','/revisar-nomina-y-convenio-espana/'],
 contrato:['La durée, le temps de travail, la période d’essai et les conditions doivent respecter le type de contrat et la loi. Les congés annuels payés ne peuvent être inférieurs à 30 jours calendaires, sauf amélioration. Il faut examiner le contrat et la convention pour évaluer votre situation.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/preguntas-contratos-vacaciones-espana/'],
 paro:['L’allocation contributive chômage dépend notamment de cotisations suffisantes et d’une situation légale de chômage. Les autres aides ont des conditions différentes et peuvent dépendre des revenus, de la famille et des règles en vigueur. Vérifiez directement auprès du SEPE avant toute décision.','https://www.sepe.es/','/tramites-documentos-trabajadores-espana/','/tramites-documentos-trabajadores-espana/'],
 agricola:['Dans le travail agricole, comparez les jours réellement travaillés avec les jours déclarés à la Sécurité sociale. Conservez vos relevés, reçus et messages ; toute différence doit être vérifiée auprès de la Trésorerie et de l’employeur.','https://portal.seg-social.gob.es/','/preguntas-trabajo-agricola-jornadas-reales/','/registro-jornadas-trabajo/'],
 despido:['Si vous recevez une notification de licenciement, conservez la lettre, la date d’effet, le contrat, les fiches de paie et les messages liés. Le délai général pour contester un licenciement est de 20 jours ouvrables à compter du licenciement ; la demande de conciliation interrompt le délai conformément à la loi. Agissez rapidement.','https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430','/tramites-documentos-trabajadores-espana/']
 }}
};
const normalize = s => String(s||'').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
const keywords = {
 vida:['vida laboral','vida','alta','baja','cotizacion','cotizaciones','seguridad social','historial','الحياة المهنية','vida laboral','affiliation','employment history'],
 jornada:['hora extra','horas extra','horas extraordinarias','jornada','horario','registro horario','no me pagan horas','ساعات اضافية','ساعات العمل','overtime','working hours','heures supplementaires','temps de travail'],
 nomina:['nomina','nómina','salario','sueldo','paga','salario impagado','no me han pagado','no me pagan','retraso en el pago','impago','descuento','deduccion','bruto','neto','كشف الراتب','الراتب','payslip','wage','salary','fiche de paie','salaire'],
 contrato:['contrato','vacaciones','vacacion','periodo de prueba','contrat','conge','contract','holidays','annual leave','العقد','الاجازة'],
 paro:['paro','desempleo','subsidio','prestacion','sepe','ayuda','البطالة','اعانة','unemployment','benefit','chomage','allocation'],
 agricola:['agricola','agricultura','campo','finca','campaña','campana','peon','jornadas reales','زراعي','الزراعة','agricultural','farm','agricole'],
 despido:['despido','me han despedido','carta de despido','despido improcedente','dismissal','fired','sacked','licenciement','licencié','فصل من العمل','طردوني']
};
const topicKeys=['vida','jornada','nomina','contrato','paro','agricola','despido'];
function start(){
 if(document.getElementById('agroWorkerGuide')) return;
 const lang=()=>['ar','es','en','fr'].includes(document.getElementById('language')?.value)?document.getElementById('language').value:(document.documentElement.lang==='ar'?'ar':'es');
 let currentLang=lang(), recognition=null;
 const root=document.createElement('div'); root.id='agroWorkerGuide'; root.innerHTML='<button type="button" class="awg-launch" aria-haspopup="dialog" aria-controls="awgDialog"></button><section class="awg-panel" id="awgDialog" role="dialog" aria-modal="false" aria-labelledby="awgTitle" hidden><header class="awg-head"><div><strong id="awgTitle"></strong><p class="awg-intro"></p></div><button type="button" class="awg-close" aria-label="Close">×</button></header><div class="awg-log" aria-live="polite"></div><form class="awg-form"><label class="awg-sr" for="awgInput">Question</label><textarea id="awgInput" rows="2" maxlength="500"></textarea><div class="awg-actions"><button type="button" class="awg-voice"></button><button type="submit" class="awg-send"></button></div></form><p class="awg-privacy"></p></section>';
 document.body.append(root);
 const $=s=>root.querySelector(s), launch=$('.awg-launch'),panel=$('.awg-panel'),log=$('.awg-log'),input=$('#awgInput');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function say(html){const p=document.createElement('div');p.className='awg-message';p.innerHTML=html;log.append(p);log.scrollTop=log.scrollHeight;}
 function question(){
 const w=LANGS[currentLang];say('<p>'+esc(w.unclear)+'</p><div class="awg-topics">'+w.topics.map((v,i)=>'<button type="button" data-topic="'+i+'">'+esc(v)+'</button>').join('')+'</div>');
 }
 function answer(key){
 const w=LANGS[currentLang],a=w.answers[key];
 const sourceNames={vida:'Seguridad Social',jornada:'BOE',nomina:'CCNCC',contrato:'BOE',paro:'SEPE',agricola:'Seguridad Social',despido:'BOE'};
 const toolLink=a[3]?'<p class="awg-tool"><a href="'+esc(a[3])+'">'+esc(w.openTool)+'</a></p>':'';
 say('<p>'+esc(a[0])+'</p><p class="awg-links"><a href="'+esc(a[1])+'" target="_blank" rel="noopener noreferrer">'+esc(w.sources)+' · '+esc(sourceNames[key])+'</a> <span>·</span> <a href="'+esc(a[2])+'">'+esc(w.sources)+' AgroDías</a></p>'+toolLink+'<small>'+esc(w.disclaimer)+'</small>');
 }
 function match(text){
 const q=normalize(text);let best=null,score=0;
 for(const key of topicKeys){let n=0;for(const term of keywords[key]){const k=normalize(term);if(k&&q.includes(k))n+=Math.max(1,k.split(' ').length);}if(n>score){best=key;score=n;}}
 return score?best:null;
 }
 function ask(text){
 const w=LANGS[currentLang],value=String(text||'').trim();if(!value)return;
 say('<p>'+esc(value)+'</p>');
 const key=match(value);
 if(key)answer(key);else{say('<p>'+esc(w.fallback)+'</p>');question();}
 input.value='';
 }
 function render(){
 currentLang=lang();const w=LANGS[currentLang];
 launch.textContent='✦ '+w.launch;launch.setAttribute('aria-label',w.launch);
 $('#awgTitle').textContent=w.title;$('.awg-intro').textContent=w.intro;input.placeholder=w.placeholder;$('.awg-send').textContent=w.send;$('.awg-close').setAttribute('aria-label',w.close);$('.awg-voice').textContent='🎙 '+w.voice;$('.awg-privacy').textContent=w.voicePrivacy;
 }
 launch.addEventListener('click',()=>{panel.hidden=false;launch.hidden=true;if(!log.childElementCount){say('<p>'+esc(LANGS[currentLang].intro)+'</p>');question();}input.focus();});
 $('.awg-close').addEventListener('click',()=>{panel.hidden=true;launch.hidden=false;launch.focus();});
 $('.awg-form').addEventListener('submit',e=>{e.preventDefault();ask(input.value);});
 log.addEventListener('click',e=>{const b=e.target.closest('[data-topic]');if(b){answer(topicKeys[Number(b.dataset.topic)]);}});
 $('.awg-voice').addEventListener('click',()=>{
 const w=LANGS[currentLang],SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){say('<p>'+esc(w.noVoice)+'</p>');return;}
 try{recognition?.abort();recognition=new SR();recognition.lang=({ar:'ar-SA',es:'es-ES',en:'en-GB',fr:'fr-FR'})[currentLang];recognition.interimResults=false;recognition.maxAlternatives=1;$('.awg-voice').textContent=w.listening;recognition.onresult=e=>{input.value=e.results[0][0].transcript;};recognition.onerror=()=>{};recognition.onend=()=>{$('.awg-voice').textContent=LANGS[lang()].voice;};recognition.start();}catch(_){$('.awg-voice').textContent=w.voice;}
 });
 document.getElementById('language')?.addEventListener('change',render);
 document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',render));
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();