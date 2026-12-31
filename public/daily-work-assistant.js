(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
  ready(() => {
    const tracker = $('salaryTracker');
    if (!tracker || !$('salaryAddDay') || tracker.dataset.dailyAssistantReady) return;
    tracker.dataset.dailyAssistantReady = '1';
    const lang = () => $('language')?.value || 'es';
    const words = {
      es: {
        setup:'Configura tu trabajo una sola vez',intro:'Después solo tendrás que confirmar tu día o anotar tus cajas.',day:'Trabajo por día',dayHelp:'Cobro una cantidad fija por cada día trabajado.',box:'Trabajo por cajas',boxHelp:'Cobro según el número de cajas que lleno.',company:'Empresa o finca (opcional)',genericCompany:'Mi trabajo',dailyRate:'¿Cuánto cobras por día? (€)',hours:'¿Cuántas horas haces normalmente?',boxRate:'¿Cuánto cobras por caja? (€)',cycle:'¿Cada cuánto cobras?',chooseCycle:'Selecciona la frecuencia de cobro',week:'Cada 7 días',fortnight:'Cada 15 días',month:'Cada mes natural',remind:'Recuérdame cada día',time:'Hora del aviso',save:'Guardar y continuar',edit:'Cambiar condiciones',profile:'Tu forma de trabajo',saved:'Condiciones guardadas',daily:'Por día',perBox:'Por caja',profileRequired:'Indica una tarifa válida para continuar.',ask:'¿Has trabajado hoy?',yes:'Sí, he trabajado',no:'No he trabajado',full:'He hecho mi jornada habitual',different:'He hecho otro horario o horas extra',boxesQuestion:'¿Cuántas cajas has llenado hoy?',saveBoxes:'Guardar cajas',cancel:'Ahora no',recorded:'Día guardado en tu registro.',notWorked:'Día marcado como no trabajado. No se cuenta como día trabajado ni como salario.',already:'Ya existe un registro de trabajo para hoy. No hemos creado otro.',reminderDenied:'El navegador no ha permitido las notificaciones. Puedes cambiarlo en los ajustes del navegador.',reminderNote:'El aviso del navegador puede depender de que AgroDías esté abierto. Para avisos garantizados con la app cerrada se necesita activar un servicio de notificaciones push.',differentNote:'Se ha preparado el registro de hoy. Completa las horas reales y guarda.',attendance:'Estado del día',worked:'Trabajado',not:'No trabajado'
      },
      ar: {
        setup:'إعداد طريقة عملك مرة واحدة',intro:'بعد ذلك يكفي أن تؤكد يومك أو تسجل عدد الصناديق.',day:'أعمل باليوم',dayHelp:'أتقاضى مبلغاً ثابتاً عن كل يوم عمل.',box:'أعمل بالصندوق',boxHelp:'أتقاضى حسب عدد الصناديق التي أملؤها.',company:'الشركة أو المزرعة (اختياري)',genericCompany:'عملي',dailyRate:'كم تتقاضى عن اليوم؟ (€)',hours:'كم ساعة تعمل عادةً في اليوم؟',boxRate:'كم تتقاضى عن كل صندوق؟ (€)',cycle:'متى تقبض أجرك؟',chooseCycle:'اختر وتيرة قبض الأجر',week:'كل 7 أيام',fortnight:'كل 15 يوماً',month:'كل شهر تقويمي',remind:'ذكّرني كل يوم',time:'وقت التذكير',save:'حفظ ومتابعة',edit:'تغيير شروط العمل',profile:'طريقة عملك',saved:'تم حفظ شروط العمل',daily:'باليوم',perBox:'بالصندوق',profileRequired:'أدخل أجراً صحيحاً للمتابعة.',ask:'هل عملت اليوم؟',yes:'نعم، عملت',no:'لا، لم أعمل',full:'عملت يومي المعتاد كاملاً',different:'عملت ساعات مختلفة أو إضافية',boxesQuestion:'كم صندوقاً ملأت اليوم؟',saveBoxes:'حفظ عدد الصناديق',cancel:'ليس الآن',recorded:'تم تسجيل يوم العمل.',notWorked:'تم تسجيل أن اليوم لم يكن يوم عمل. لن يُحسب كيوم عمل أو أجر.',already:'يوجد تسجيل عمل لهذا اليوم. لم ننشئ تسجيلاً مكرراً.',reminderDenied:'المتصفح لم يسمح بالإشعارات. يمكنك تغيير ذلك من إعدادات المتصفح.',reminderNote:'قد يتطلب تذكير المتصفح بقاء AgroDías مفتوحاً. لكي يصلك التنبيه والتطبيق مغلق، نحتاج إلى تفعيل خدمة إشعارات Push.',differentNote:'جهزنا تسجيل اليوم. أدخل الساعات الفعلية ثم احفظ.',attendance:'حالة اليوم',worked:'عملت',not:'لم أعمل'
      },
      en: {
        setup:'Set up your work once',intro:'After that, just confirm your day or enter your boxes.',day:'Paid by the day',dayHelp:'I receive a fixed amount for each day worked.',box:'Paid by the box',boxHelp:'I am paid according to the number of boxes I fill.',company:'Company or farm (optional)',genericCompany:'My work',dailyRate:'How much do you earn per day? (€)',hours:'How many hours do you usually work?',boxRate:'How much do you earn per box? (€)',cycle:'How often are you paid?',chooseCycle:'Choose payment frequency',week:'Every 7 days',fortnight:'Every 15 days',month:'Every calendar month',remind:'Remind me every day',time:'Reminder time',save:'Save and continue',edit:'Change work details',profile:'Your work setup',saved:'Work details saved',daily:'Per day',perBox:'Per box',profileRequired:'Enter a valid rate to continue.',ask:'Did you work today?',yes:'Yes, I worked',no:'No, I did not work',full:'I worked my usual full day',different:'I worked different hours or overtime',boxesQuestion:'How many boxes did you fill today?',saveBoxes:'Save box count',cancel:'Not now',recorded:'Workday saved to your record.',notWorked:'Marked as a non-working day. It is not counted as a workday or wages.',already:'A work record already exists for today. No duplicate was created.',reminderDenied:'Your browser did not allow notifications. You can change this in browser settings.',reminderNote:'Browser reminders may depend on AgroDías being open. Reliable reminders while the app is closed require a push-notification service.',differentNote:'Today’s entry is ready. Enter the actual hours and save.',attendance:'Daily status',worked:'Worked',not:'Not worked'
      },
      fr: {
        setup:'Configurez votre travail une seule fois',intro:'Ensuite, confirmez simplement votre journée ou indiquez vos caisses.',day:'Payé à la journée',dayHelp:'Je reçois un montant fixe pour chaque journée travaillée.',box:'Payé à la caisse',boxHelp:'Je suis payé selon le nombre de caisses remplies.',company:'Entreprise ou exploitation (facultatif)',genericCompany:'Mon travail',dailyRate:'Combien gagnez-vous par jour ? (€)',hours:'Combien d’heures travaillez-vous habituellement ?',boxRate:'Combien gagnez-vous par caisse ? (€)',cycle:'À quelle fréquence êtes-vous payé ?',chooseCycle:'Choisissez la fréquence de paiement',week:'Tous les 7 jours',fortnight:'Tous les 15 jours',month:'Chaque mois calendaire',remind:'Me rappeler chaque jour',time:'Heure du rappel',save:'Enregistrer et continuer',edit:'Modifier les conditions',profile:'Votre mode de travail',saved:'Conditions enregistrées',daily:'À la journée',perBox:'À la caisse',profileRequired:'Saisissez un tarif valide pour continuer.',ask:'Avez-vous travaillé aujourd’hui ?',yes:'Oui, j’ai travaillé',no:'Non, je n’ai pas travaillé',full:'J’ai effectué ma journée habituelle',different:'J’ai fait d’autres horaires ou des heures supplémentaires',boxesQuestion:'Combien de caisses avez-vous remplies aujourd’hui ?',saveBoxes:'Enregistrer les caisses',cancel:'Pas maintenant',recorded:'Journée enregistrée.',notWorked:'Journée marquée comme non travaillée. Elle ne compte pas comme journée travaillée ni comme salaire.',already:'Un relevé existe déjà pour aujourd’hui. Aucun doublon n’a été créé.',reminderDenied:'Le navigateur n’a pas autorisé les notifications. Modifiez ce réglage dans le navigateur.',reminderNote:'Le rappel du navigateur peut nécessiter que AgroDías reste ouvert. Des rappels fiables lorsque l’application est fermée nécessitent un service push.',differentNote:'Le relevé du jour est prêt. Saisissez les heures réelles puis enregistrez.',attendance:'État du jour',worked:'Travaillé',not:'Non travaillé'
      }
    };
    const t = key => (words[lang()] || words.es)[key] || words.es[key] || key;
    const PROFILE_KEY = 'agrodias_work_profile_v1';
    const ATTENDANCE_KEY = 'agrodias_daily_attendance_v1';
    const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
    const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'); };
    const money = n => new Intl.NumberFormat(({es:'es-ES',ar:'ar',en:'en-US',fr:'fr-FR'})[lang()] || 'es-ES', {style:'currency',currency:'EUR'}).format(Number(n)||0);
    const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const oldState = read('agrodias_salary_tracker_v1') || {days:[],payments:[]};
    let profile = read(PROFILE_KEY);
    // Move the previous default reminder time (08:00) to the user-approved evening default.
    if (profile && profile.reminderTime === '08:00') { profile.reminderTime = '20:00'; write(PROFILE_KEY, profile); }
    if (!profile && Array.isArray(oldState.days) && oldState.days.length) {
      const latest = [...oldState.days].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0];
      profile = {method:latest.method==='box'?'box':'day',company:latest.company||'',dailyRate:latest.base||latest.total||'',standardHours:latest.standardHours||7.5,boxRate:latest.unitRate||'',cycle:'month',reminderEnabled:false,reminderTime:'20:00'};
      write(PROFILE_KEY, profile);
    }
    const card = document.createElement('section');
    card.className = 'card work-profile-card';
    card.id = 'dailyWorkProfile';
    card.innerHTML = '<div class="sectionhead"><div><h3 id="workProfileTitle"></h3><p class="lead" id="workProfileIntro"></p></div></div><div id="workProfileSummary" class="insight" hidden><strong id="workProfileSummaryText"></strong><p id="workProfileSummaryDetails" class="hint"></p><button type="button" class="btn outline" id="workProfileEdit"></button></div><div id="workProfileForm"><div class="work-mode-grid" role="radiogroup" aria-label="Work pay method"><label class="work-mode-choice"><input type="radio" name="workProfileMethod" value="day" checked><span><strong id="workModeDay"></strong><small id="workModeDayHelp"></small></span></label><label class="work-mode-choice"><input type="radio" name="workProfileMethod" value="box"><span><strong id="workModeBox"></strong><small id="workModeBoxHelp"></small></span></label></div><div class="formgrid"><div class="field"><label for="workProfileCompany" id="workProfileCompanyLabel"></label><input id="workProfileCompany" maxlength="100" autocomplete="organization"></div><div class="field" id="workProfileDayRateField"><label for="workProfileDailyRate" id="workProfileDailyRateLabel"></label><input id="workProfileDailyRate" type="number" min="0.01" step=".01" inputmode="decimal"></div><div class="field" id="workProfileHoursField"><label for="workProfileHours" id="workProfileHoursLabel"></label><input id="workProfileHours" type="number" min=".25" max="24" step=".25" value="7.5" inputmode="decimal"></div><div class="field" id="workProfileBoxRateField" hidden><label for="workProfileBoxRate" id="workProfileBoxRateLabel"></label><input id="workProfileBoxRate" type="number" min=".0001" step=".0001" inputmode="decimal"></div><div class="field"><label for="workProfileCycle" id="workProfileCycleLabel"></label><select id="workProfileCycle" required><option value="" selected disabled></option><option value="week"></option><option value="fortnight"></option><option value="month"></option></select></div><div class="field"><label for="workProfileReminderTime" id="workProfileTimeLabel"></label><input id="workProfileReminderTime" type="time" value="20:00"></div></div><label class="work-reminder-toggle"><input id="workProfileReminderEnabled" type="checkbox"><span id="workProfileReminderLabel"></span></label><p class="hint" id="workProfileReminderNote"></p><div class="actions"><button type="button" class="btn primary" id="workProfileSave"></button></div></div>';
    const heading = tracker.querySelector('.sectionhead');
    if (heading) heading.insertAdjacentElement('afterend', card); else tracker.prepend(card);
    const style = document.createElement('style');
    style.textContent = '.work-profile-card{margin:12px 0}.work-mode-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.work-mode-choice{display:flex;align-items:flex-start;gap:9px;padding:13px;border:1px solid var(--line,#d7e1da);border-radius:12px;cursor:pointer;background:var(--card,#fff)}.work-mode-choice input{width:auto;min-width:18px;margin-top:3px}.work-mode-choice span{display:grid;gap:4px}.work-mode-choice small{color:var(--muted,#66756b);line-height:1.4}.work-reminder-toggle{display:flex;gap:9px;align-items:center;margin:12px 0}.work-reminder-toggle input{width:auto}.work-profile-card .formgrid{margin-top:10px}@media(max-width:480px){.work-mode-grid{grid-template-columns:1fr}}';
    document.head.append(style);
    const setupFields = ['salaryCycle','salaryMethod','salaryCompany','salaryBase','salaryStandardHours','salaryRate'];
    setupFields.forEach(id => { const el=$(id); if(el){ const field=el.closest('.field'); if(field)field.hidden=true; } });
    const rateFields = $('salaryBase')?.closest('.formgrid');
    if (rateFields) rateFields.hidden = true;
    if ($('salaryReminderBox')) $('salaryReminderBox').hidden = true;
    const workEntryFields = $('salaryDate')?.closest('.formgrid');
    const addActions = $('salaryAddDay')?.closest('.actions');
    if (!profile) { if(workEntryFields)workEntryFields.hidden=true; if(addActions)addActions.hidden=true; }
    const showMethodFields = () => {
      const method = document.querySelector('input[name="workProfileMethod"]:checked')?.value || 'day';
      $('workProfileDayRateField').hidden = method !== 'day';
      $('workProfileHoursField').hidden = method !== 'day';
      $('workProfileBoxRateField').hidden = method !== 'box';
    };
    const renderLanguage = () => {
      $('workProfileTitle').textContent=t('setup');
      $('workProfileIntro').textContent=t('intro');
      $('workModeDay').textContent=t('day');$('workModeDayHelp').textContent=t('dayHelp');
      $('workModeBox').textContent=t('box');$('workModeBoxHelp').textContent=t('boxHelp');
      $('workProfileCompanyLabel').textContent=t('company');
      $('workProfileDailyRateLabel').textContent=t('dailyRate');
      $('workProfileHoursLabel').textContent=t('hours');
      $('workProfileBoxRateLabel').textContent=t('boxRate');
      $('workProfileCycleLabel').textContent=t('cycle');
      $('workProfileCycle').options[0].textContent=t('chooseCycle');$('workProfileCycle').options[1].textContent=t('week');$('workProfileCycle').options[2].textContent=t('fortnight');$('workProfileCycle').options[3].textContent=t('month');
      $('workProfileTimeLabel').textContent=t('time');$('workProfileReminderLabel').textContent=t('remind');
      $('workProfileReminderNote').textContent=t('reminderNote');
      $('workProfileSave').textContent=t('save');$('workProfileEdit').textContent=t('edit');
      renderSummary();
    };
    function renderSummary() {
      if (!profile) return;
      $('workProfileSummaryText').textContent=t('profile')+': '+(profile.method==='box'?t('box'):t('day'));
      $('workProfileSummaryDetails').textContent=(profile.company||t('genericCompany'))+' · '+(profile.method==='box'?money(profile.boxRate)+' / '+t('perBox'):money(profile.dailyRate)+' / '+t('daily'))+' · '+t(profile.cycle==='week'?'week':profile.cycle==='fortnight'?'fortnight':'month')+(profile.reminderEnabled?' · '+t('remind')+' '+(profile.reminderTime||'20:00'):'');
    }
    function applyProfile(p) {
      $('salaryMethod').value=p.method;
      $('salaryCycle').value=p.cycle||'week';
      $('salaryCompany').value=p.company||'Mi trabajo';
      $('salaryBase').value=p.dailyRate||'';
      $('salaryStandardHours').value=p.standardHours||7.5;
      $('salaryRate').value=p.boxRate||'';
      $('salaryDate').value=today();
      $('salaryHours').value=p.method==='day'?(p.standardHours||7.5):'';
      $('salaryOvertime').value='0';
      $('salaryQty').value='';
      $('salaryMethod').dispatchEvent(new Event('change',{bubbles:true}));
      const pieceRate=p.method==='box';
      $('salaryOvertimeRateWrap').hidden=true;
      $('salaryOvertimeWrap').hidden=pieceRate;
      $('salaryOvertimeFactorWrap').hidden=pieceRate;
      $('salaryCycle').dispatchEvent(new Event('change',{bubbles:true}));
      if(workEntryFields)workEntryFields.hidden=false;
      if(addActions)addActions.hidden=false;
      if(rateFields)rateFields.hidden=true;
    }
    function renderProfile() {
      $('workProfileForm').hidden=!!profile;
      $('workProfileSummary').hidden=!profile;
      if(profile) { applyProfile(profile); renderSummary(); }
    }
    document.querySelectorAll('input[name="workProfileMethod"]').forEach(el=>el.addEventListener('change',showMethodFields));
    $('workProfileEdit').addEventListener('click',()=>{ $('workProfileForm').hidden=false; $('workProfileSummary').hidden=true; const r=document.querySelector('input[name="workProfileMethod"][value="'+(profile?.method||'day')+'"]'); if(r)r.checked=true; $('workProfileCompany').value=profile?.company||''; $('workProfileDailyRate').value=profile?.dailyRate||''; $('workProfileHours').value=profile?.standardHours||7.5; $('workProfileBoxRate').value=profile?.boxRate||''; $('workProfileCycle').value=profile?.cycle||'week'; $('workProfileReminderEnabled').checked=!!profile?.reminderEnabled; $('workProfileReminderTime').value=profile?.reminderTime||'20:00'; showMethodFields(); });
    $('workProfileSave').addEventListener('click',async()=>{
      const method=document.querySelector('input[name="workProfileMethod"]:checked')?.value||'day';
      const dailyRate=Number($('workProfileDailyRate').value),boxRate=Number($('workProfileBoxRate').value),standardHours=Number($('workProfileHours').value);
      if(method==='day'&&(!Number.isFinite(dailyRate)||dailyRate<=0||!Number.isFinite(standardHours)||standardHours<=0||standardHours>24)){ $('workProfileDailyRate').focus(); $('workProfileDailyRate').setCustomValidity(t('profileRequired')); $('workProfileDailyRate').reportValidity(); $('workProfileDailyRate').setCustomValidity(''); return; }
      if(method==='box'&&(!Number.isFinite(boxRate)||boxRate<=0)){ $('workProfileBoxRate').focus(); $('workProfileBoxRate').setCustomValidity(t('profileRequired')); $('workProfileBoxRate').reportValidity(); $('workProfileBoxRate').setCustomValidity(''); return; }
      if(!$('workProfileCycle').value){$('workProfileCycle').setCustomValidity(t('chooseCycle'));$('workProfileCycle').reportValidity();$('workProfileCycle').setCustomValidity('');return;}
      const next={method,company:$('workProfileCompany').value.trim()||t('genericCompany'),dailyRate:method==='day'?dailyRate:null,standardHours:method==='day'?standardHours:7.5,boxRate:method==='box'?boxRate:null,cycle:$('workProfileCycle').value,reminderEnabled:$('workProfileReminderEnabled').checked,reminderTime:$('workProfileReminderTime').value||'20:00'};
      if(!write(PROFILE_KEY,next)){ $('workProfileIntro').textContent=t('profileRequired'); return; }
      profile=next;applyProfile(profile);renderProfile();
      const oldToggle=$('salaryReminderEnabled'),oldTime=$('salaryReminderTime');
      if(oldToggle&&oldTime){oldTime.value=profile.reminderTime;oldToggle.checked=profile.reminderEnabled;oldTime.dispatchEvent(new Event('change',{bubbles:true}));if(oldToggle.checked){if('Notification'in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}oldToggle.dispatchEvent(new Event('change',{bubbles:true}));}}
      if(profile.reminderEnabled&&'Notification'in window&&Notification.permission==='denied')$('workProfileReminderNote').textContent=t('reminderDenied');
      $('workProfileIntro').textContent=t('saved');
    });
    function hasWorkRecord(date) {
      const saved=read('agrodias_salary_tracker_v1')||{};
      return Array.isArray(saved.days)&&saved.days.some(x=>x.date===date);
    }
    function syncDailyLog(record, worked=true) {
      if(typeof window.agroUpsertDailyLog!=='function')return false;
      const note=record?.method==='box' ? (lang()==='ar' ? String(record.quantity)+' صندوقاً × '+String(record.unitRate)+' €' : lang()==='fr' ? String(record.quantity)+' caisses × '+String(record.unitRate)+' €' : lang()==='en' ? String(record.quantity)+' boxes × '+String(record.unitRate)+' €' : String(record.quantity)+' cajas × '+String(record.unitRate)+' €') : '';
      return window.agroUpsertDailyLog({date:record?.date||today(),company:record?.company||profile?.company||t('genericCompany'),worked,note,hours:record?.hours||'',amount:record?.total||'',paid:'unknown'});
    }
    $('salaryAddDay').addEventListener('click',()=>{
      const before=(read('agrodias_salary_tracker_v1')||{}).days||[];
      const count=before.length;
      queueMicrotask(()=>{
        const after=(read('agrodias_salary_tracker_v1')||{}).days||[];
        if(after.length>count)syncDailyLog(after[after.length-1],true);
      });
    },true);
    const overlay=document.createElement('div');
    overlay.id='dailyWorkPrompt';
    overlay.hidden=true;
    overlay.innerHTML='<div class="daily-work-dialog" role="dialog" aria-modal="true" aria-labelledby="dailyWorkPromptTitle"><button type="button" class="daily-work-close" id="dailyWorkPromptClose" aria-label="Close">×</button><h3 id="dailyWorkPromptTitle"></h3><div id="dailyWorkPromptBody"></div><p id="dailyWorkPromptStatus" role="status" aria-live="polite"></p></div>';
    const overlayStyle=document.createElement('style');
    overlayStyle.textContent='#dailyWorkPrompt{position:fixed;inset:0;z-index:10000;background:rgba(12,28,20,.62);display:grid;place-items:center;padding:16px}#dailyWorkPrompt[hidden]{display:none}.daily-work-dialog{position:relative;width:min(100%,420px);background:var(--card,#fff);color:var(--text,#173e32);border-radius:18px;padding:22px;box-shadow:0 18px 60px rgba(0,0,0,.24)}.daily-work-dialog h3{margin:0 28px 14px 0}.daily-work-dialog .actions{display:grid;grid-template-columns:1fr;gap:9px}.daily-work-dialog input{width:100%;margin:8px 0}.daily-work-close{position:absolute;inset-block-start:10px;inset-inline-end:12px;border:0;background:transparent;font-size:26px;cursor:pointer}';
    document.head.append(overlayStyle);document.body.append(overlay);
    const body=$('dailyWorkPromptBody');
    function closePrompt(){overlay.hidden=true;body.replaceChildren();$('dailyWorkPromptStatus').textContent='';}
    $('dailyWorkPromptClose').addEventListener('click',closePrompt);
    overlay.addEventListener('click',e=>{if(e.target===overlay)closePrompt()});
    function showStatus(message){$('dailyWorkPromptStatus').textContent=message;}
    function showYesOptions(){
      body.innerHTML='';
      if(profile.method==='box'){
        const label=document.createElement('label');label.textContent=t('boxesQuestion');
        const input=document.createElement('input');input.type='number';input.min='0.01';input.step='.01';input.inputMode='decimal';input.id='dailyWorkBoxes';
        const actions=document.createElement('div');actions.className='actions';
        const saveButton=document.createElement('button');saveButton.type='button';saveButton.className='btn primary';saveButton.textContent=t('saveBoxes');
        const cancel=document.createElement('button');cancel.type='button';cancel.className='btn outline';cancel.textContent=t('cancel');cancel.addEventListener('click',closePrompt);
        saveButton.addEventListener('click',()=>{
          const quantity=Number(input.value);if(!Number.isFinite(quantity)||quantity<=0){input.focus();return;}
          if(hasWorkRecord(today())){showStatus(t('already'));return;}
          applyProfile(profile);$('salaryDate').value=today();$('salaryQty').value=String(quantity);$('salaryAddDay').click();
          const saved=read('agrodias_salary_tracker_v1')||{};if((saved.days||[]).some(x=>x.date===today()&&x.method==='box')){write(ATTENDANCE_KEY,{...(read(ATTENDANCE_KEY)||{}),[today()]:{worked:true,source:'reminder'}});showStatus(t('recorded'));setTimeout(closePrompt,900);}
        });
        actions.append(saveButton,cancel);body.append(label,input,actions);input.focus();return;
      }
      const actions=document.createElement('div');actions.className='actions';
      const full=document.createElement('button');full.type='button';full.className='btn primary';full.textContent=t('full');
      const different=document.createElement('button');different.type='button';different.className='btn outline';different.textContent=t('different');
      const cancel=document.createElement('button');cancel.type='button';cancel.className='btn soft';cancel.textContent=t('cancel');cancel.addEventListener('click',closePrompt);
      full.addEventListener('click',()=>{
        if(hasWorkRecord(today())){showStatus(t('already'));return;}
        applyProfile(profile);$('salaryDate').value=today();$('salaryHours').value=String(profile.standardHours||7.5);$('salaryOvertime').value='0';$('salaryAddDay').click();
        const saved=read('agrodias_salary_tracker_v1')||{};if((saved.days||[]).some(x=>x.date===today()&&x.method==='day')){write(ATTENDANCE_KEY,{...(read(ATTENDANCE_KEY)||{}),[today()]:{worked:true,source:'reminder'}});showStatus(t('recorded'));setTimeout(closePrompt,900);}
      });
      different.addEventListener('click',()=>{
        applyProfile(profile);$('salaryDate').value=today();$('salaryHours').value='';$('salaryOvertime').value='0';closePrompt();
        if(workEntryFields)workEntryFields.hidden=false;
        $('salaryHours').focus();$('salaryHours').scrollIntoView({behavior:'smooth',block:'center'});
        $('salaryDayPreview').textContent=t('differentNote');
      });
      actions.append(full,different,cancel);body.append(actions);
    }
    function showPrompt(){
      try { if(typeof showAgroPage==='function') showAgroPage('worker'); if(typeof setWorkerTab==='function') setWorkerTab('pay'); } catch {}
      if(!profile){$('workProfileForm').scrollIntoView({behavior:'smooth',block:'center'});return;}
      if(hasWorkRecord(today()))return;
      $('dailyWorkPromptTitle').textContent=t('ask');body.replaceChildren();
      const actions=document.createElement('div');actions.className='actions';
      const yes=document.createElement('button');yes.type='button';yes.className='btn primary';yes.textContent=t('yes');yes.addEventListener('click',showYesOptions);
      const no=document.createElement('button');no.type='button';no.className='btn outline';no.textContent=t('no');no.addEventListener('click',()=>{
        const attendance=read(ATTENDANCE_KEY)||{};
        attendance[today()]={worked:false,source:'reminder'};
        write(ATTENDANCE_KEY,attendance);syncDailyLog({date:today(),company:profile.company},false);showStatus(t('notWorked'));setTimeout(closePrompt,1300);
      });
      const cancel=document.createElement('button');cancel.type='button';cancel.className='btn soft';cancel.textContent=t('cancel');cancel.addEventListener('click',closePrompt);
      actions.append(yes,no,cancel);body.append(actions);overlay.hidden=false;
    }
    window.addEventListener('agro:daily-reminder',showPrompt);
    window.addEventListener('agro:open-daily-check',showPrompt);
    navigator.serviceWorker?.addEventListener('message',event=>{if(event.data?.type==='AGRO_DAILY_WORK_REMINDER')showPrompt();});
    if(new URLSearchParams(location.search).get('dailyWorkCheck')==='1')setTimeout(showPrompt,500);
    function refreshLanguage(){renderLanguage();if(profile)renderSummary();}
    $('language')?.addEventListener('change',refreshLanguage);
    document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setTimeout(refreshLanguage,0)));
    if(profile){
      $('workProfileCompany').value=profile.company||'';
      $('workProfileDailyRate').value=profile.dailyRate||'';
      $('workProfileHours').value=profile.standardHours||7.5;
      $('workProfileBoxRate').value=profile.boxRate||'';
      $('workProfileCycle').value=profile.cycle||'week';
      $('workProfileReminderEnabled').checked=!!profile.reminderEnabled;
      $('workProfileReminderTime').value=profile.reminderTime||'20:00';
      const r=document.querySelector('input[name="workProfileMethod"][value="'+profile.method+'"]');if(r)r.checked=true;
    }
    showMethodFields();renderLanguage();renderProfile();
    if(profile&&profile.reminderEnabled&&'Notification'in window&&Notification.permission==='granted'){
      // The reminder scheduler in worker-money.js owns the timer and notification permission.
      const toggle=$('salaryReminderEnabled'),time=$('salaryReminderTime');
      if(toggle&&time){time.value=profile.reminderTime||'20:00';toggle.checked=true;toggle.dispatchEvent(new Event('change',{bubbles:true}));}
    }
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden){
        const attendance=read(ATTENDANCE_KEY)||{};
        if(profile?.reminderEnabled&&attendance[today()]===undefined&&new Date().toTimeString().slice(0,5)>=(profile.reminderTime||'20:00')) {
          if(!hasWorkRecord(today())) showPrompt();
        }
      }
    });
  });
})();