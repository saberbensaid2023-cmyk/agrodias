(function (root) {
  'use strict';
  function dayPay(base, standardHours, workedHours, overtimeSame, overtimeRate) {
    const b=Number(base), s=Number(standardHours), h=Number(workedHours);
    if(!Number.isFinite(b)||b<=0||!Number.isFinite(s)||s<=0||!Number.isFinite(h)||h<=0||h>24) return null;
    const rate=b/s, regularHours=Math.min(h,s), extraHours=Math.max(0,h-s);
    const extraRate=overtimeSame?rate:Number(overtimeRate);
    if(extraHours>0&&(!Number.isFinite(extraRate)||extraRate<=0)) return null;
    const regular=regularHours*rate, overtime=extraHours*extraRate;
    return {regularHours,extraHours,hourRate:rate,regular,overtime,total:regular+overtime};
  }
  function boxPay(quantity, rate) {
    const q=Number(quantity),r=Number(rate);
    if(!Number.isFinite(q)||q<=0||!Number.isFinite(r)||r<=0) return null;
    return {quantity:q,unitRate:r,total:Number((q*r).toFixed(2))};
  }
  const math={dayPay,boxPay};
  root.AgroMoneyMath=math;
  if(typeof module!=='undefined'&&module.exports) module.exports=math;
  if(typeof document==='undefined') return;

  const $=id=>document.getElementById(id);
  const lang=()=> $('language')?.value||'es';
  const dicts={
    es:{overtimeSame:'¿La hora extra cuesta lo mismo que la hora normal?',yes:'Sí, el mismo precio',no:'No, otro precio',hoursTotal:'Horas trabajadas en total',overtimeRate:'Precio de cada hora extra (€)',cycleSummary:'Resumen de tu periodo',continue:'Sí, continuar igual',restart:'No, empezar un trabajo nuevo',cycleQuestion:'¿Quieres seguir con las mismas condiciones?',dailyReminder:'Recordarme cada día que anote mi trabajo',reminderTime:'Hora del recordatorio',reminderNote:'El aviso funciona mientras AgroDías esté abierto. El navegador debe permitir las notificaciones.',reminderToday:'No olvides registrar las horas o cajas de hoy.',budgetTitle:'Mi dinero y mi presupuesto',budgetLead:'Organiza lo que has cobrado y tus gastos. Las cantidades son tuyas: AgroDías no fija una meta de ahorro.',budgetMonth:'Mes',budgetIncome:'Otros ingresos cobrados este mes (€)',rent:'Vivienda / alquiler',food:'Comida',transport:'Coche y transporte',bills:'Facturas',debts:'Deudas y pagos pendientes',family:'Ayuda a familiares (opcional)',emergency:'Dinero reservado para emergencias',budgetReceived:'Dinero cobrado y registrado',budgetTotal:'Gastos y reservas',budgetLeft:'Te queda después de todo',budgetNoIncome:'Registra lo que realmente has cobrado para calcular tu presupuesto.',budgetDeficit:'Tus gastos y reservas superan el dinero disponible. Revisa primero los gastos esenciales y evita contar dinero que aún no has cobrado.',budgetPositive:'Este es el dinero que queda después de tus gastos y reservas. Puedes guardar una parte en tu cuenta o en un lugar seguro. Si te alcanza, también puedes reservar algo para emergencias o ayudar a tus seres queridos; es opcional.',budgetSuggestion:'Idea opcional: podrías guardar aproximadamente el 10 % de lo que queda: {amount}.',budgetFamilyTip:'Si quieres y puedes, piensa en tus padres o en alguien cercano. Incluso una pequeña ayuda puede ser valiosa, pero nunca a costa de vivienda, comida o facturas esenciales.',budgetDisclaimer:'El cálculo usa los pagos que has marcado como recibidos, más otros ingresos que escribas. No mueve dinero ni accede a tu banco.',archive:'El historial anterior se conserva en tu dispositivo.',saveDay:'Guardar jornada',invalid:'Comprueba la fecha, la empresa y las horas o cajas.',saved:'Jornada guardada.',paid:'Pago registrado.',empty:'Todavía no hay registros en este periodo.',periodEnded:'Ha terminado el periodo de pago.',earned:'Ganado',boxes:'Cajas',hours:'Horas',payment:'Pago recibido',delete:'Eliminar',confirmDelete:'¿Eliminar este registro?',clearHistory:'Borrar todo el historial',confirmClear:'¿Quieres borrar todo el historial? Esta acción no se puede deshacer.',sameRate:'Mismo precio',differentRate:'Precio distinto',day:'Por día',box:'Por caja',week:'Cada 7 días',fortnight:'Cada 15 días',month:'Cada mes',salaryTitle:'Mi salario y mis pagos',setupTitle:'Condiciones de trabajo',setupEdit:'Editar condiciones',setupSave:'Guardar condiciones',setupSummary:'Condiciones guardadas',salaryLead:'Registra tu jornada y compara lo que te corresponde con lo que recibes.',company:'Empresa / finca',base:'Salario diario (€)',standard:'Horas normales del día',rate:'Precio por caja (€)',date:'Fecha de trabajo',quantity:'Número de cajas',paymentDate:'Fecha de cobro',paymentAmount:'Dinero recibido (€)',recordPayment:'Registrar dinero recibido',export:'Exportar cuenta',periodDate:'Inicio del periodo',cycle:'¿Cada cuánto te pagan?',method:'¿Cómo te pagan?',preview:'Introduce las horas o cajas para calcular el importe.'},
    ar:{overtimeSame:'هل الساعة الإضافية بنفس ثمن الساعة العادية؟',yes:'نعم، نفس الثمن',no:'لا، ثمن مختلف',hoursTotal:'مجموع ساعات العمل اليوم',overtimeRate:'ثمن كل ساعة إضافية (€)',cycleSummary:'ملخص فترة الدفع',continue:'نعم، أواصل بنفس الشروط',restart:'لا، أبدأ عملاً جديداً',cycleQuestion:'هل تريد الاستمرار بنفس شروط العمل؟',dailyReminder:'ذكّرني كل يوم بتسجيل عملي',reminderTime:'وقت التذكير',reminderNote:'يعمل التنبيه عندما يكون AgroDías مفتوحاً، ويجب السماح بإشعارات المتصفح.',reminderToday:'لا تنس تسجيل ساعاتك أو صناديق اليوم.',budgetTitle:'أموالي وميزانيتي',budgetLead:'نظّم ما قبضته ومصاريفك. أنت تختار ما يناسبك؛ لا نفرض عليك مبلغ ادخار.',budgetMonth:'الشهر',budgetIncome:'مداخيل أخرى قبضتها هذا الشهر (€)',rent:'السكن / الكراء',food:'الطعام',transport:'السيارة والنقل',bills:'الفواتير',debts:'الديون والدفعات المستحقة',family:'مساعدة العائلة (اختياري)',emergency:'مبلغ تحتفظ به للطوارئ',budgetReceived:'المال الذي قبضته وسجلته',budgetTotal:'المصاريف والمبالغ المحفوظة',budgetLeft:'المتبقي بعد كل ذلك',budgetNoIncome:'سجّل المبالغ التي قبضتها فعلاً حتى نحسب ميزانيتك.',budgetDeficit:'مصاريفك والمبالغ المحفوظة أكبر من المال المتاح. راجع الضروريات أولاً ولا تحسب أجراً لم تقبضه بعد.',budgetPositive:'هذا هو المبلغ المتبقي بعد المصاريف والمبالغ المحفوظة. يمكنك الاحتفاظ بجزء منه في حسابك البنكي أو مكان آمن. وإذا سمحت ميزانيتك، خصص شيئاً للطوارئ أو لمساعدة أحبابك؛ هذا اختياري.',budgetSuggestion:'اقتراح اختياري: يمكنك ادخار نحو 10% من المتبقي، أي {amount}.',budgetFamilyTip:'إذا رغبت واستطعت، تذكّر والديك أو شخصاً قريباً منك. حتى المساعدة الصغيرة قد تكون مهمة، لكن لا تجعلها على حساب السكن أو الطعام أو الفواتير الضرورية.',budgetDisclaimer:'الحساب يعتمد على الدفعات التي سجلتها كمقبوضة، إضافة إلى أي دخل آخر تدخله. لا يحوّل المال ولا يصل إلى حسابك البنكي.',archive:'سيبقى السجل السابق محفوظاً على جهازك.',saveDay:'احفظ يوم العمل',invalid:'تحقق من التاريخ والشركة والساعات أو عدد الصناديق.',saved:'تم حفظ يوم العمل.',paid:'تم تسجيل الدفعة.',empty:'لا توجد تسجيلات في هذه الفترة بعد.',periodEnded:'انتهت فترة الدفع.',earned:'المبلغ المكتسب',boxes:'الصناديق',hours:'الساعات',payment:'دفعة مستلمة',delete:'حذف',confirmDelete:'هل تريد حذف هذا التسجيل؟',clearHistory:'مسح كل السجل',confirmClear:'هل تريد مسح كل السجل؟ لا يمكن التراجع عن ذلك.',sameRate:'نفس الثمن',differentRate:'ثمن مختلف',day:'باليوم',box:'بالصندوق',week:'كل 7 أيام',fortnight:'كل 15 يوماً',month:'كل شهر',salaryTitle:'حساب أجري ومستحقاتي',setupTitle:'شروط العمل',setupEdit:'تعديل شروط العمل',setupSave:'حفظ شروط العمل',setupSummary:'شروط العمل المحفوظة',salaryLead:'سجّل يوم عملك وقارن مستحقاتك بالمبلغ الذي قبضته.',company:'الشركة / المزرعة',base:'الأجر اليومي (€)',standard:'ساعات اليوم العادي',rate:'السعر لكل صندوق (€)',date:'تاريخ العمل',quantity:'عدد الصناديق',paymentDate:'تاريخ القبض',paymentAmount:'المبلغ الذي قبضته (€)',recordPayment:'تسجيل المبلغ المقبوض',export:'تصدير الحساب',periodDate:'بداية الفترة',cycle:'متى تقبض أجرك؟',method:'كيف تتقاضى أجرك؟',preview:'أدخل ساعات العمل أو عدد الصناديق لحساب المبلغ.'},
    en:{overtimeSame:'Is overtime paid at the normal hourly rate?',yes:'Yes, same rate',no:'No, different rate',hoursTotal:'Total hours worked today',overtimeRate:'Price for each overtime hour (€)',cycleSummary:'Your pay-period summary',continue:'Yes, continue with the same terms',restart:'No, start a new job',cycleQuestion:'Do you want to continue with the same work terms?',dailyReminder:'Remind me every day to record my work',reminderTime:'Reminder time',reminderNote:'The reminder works while AgroDías is open. Browser notifications must be allowed.',reminderToday:'Remember to record today’s hours or boxes.',budgetTitle:'My money and budget',budgetLead:'Organize money received and your expenses. You choose what works for you; no savings amount is imposed.',budgetMonth:'Month',budgetIncome:'Other income received this month (€)',rent:'Housing / rent',food:'Food',transport:'Car and transport',bills:'Bills',debts:'Debts and payments due',family:'Help for family (optional)',emergency:'Money set aside for emergencies',budgetReceived:'Money received and recorded',budgetTotal:'Expenses and reserves',budgetLeft:'Left after everything',budgetNoIncome:'Record money you have actually received to calculate your budget.',budgetDeficit:'Your expenses and reserves exceed the available money. Review essentials first and do not count wages you have not received.',budgetPositive:'This is what remains after expenses and reserves. You can keep some in your bank account or another safe place. If your budget allows, you may also set some aside for emergencies or loved ones; it is optional.',budgetSuggestion:'Optional idea: you could save about 10% of what remains: {amount}.',budgetFamilyTip:'If you wish and can afford it, think of your parents or someone close to you. Even a small contribution can matter, but never at the expense of housing, food or essential bills.',budgetDisclaimer:'This uses payments marked as received plus any other income you enter. It does not move money or access your bank.',archive:'Your previous history stays saved on this device.',saveDay:'Save workday',invalid:'Check the date, employer and hours or box count.',saved:'Workday saved.',paid:'Payment recorded.',empty:'No entries in this period yet.',periodEnded:'Your pay period has ended.',earned:'Earned',boxes:'Boxes',hours:'Hours',payment:'Payment received',delete:'Delete',confirmDelete:'Delete this entry?',clearHistory:'Clear all history',confirmClear:'Clear all history? This cannot be undone.',sameRate:'Same rate',differentRate:'Different rate',day:'Per day',box:'Per box',week:'Every 7 days',fortnight:'Every 15 days',month:'Monthly',salaryTitle:'My pay and payments',setupTitle:'Work conditions',setupEdit:'Edit conditions',setupSave:'Save conditions',setupSummary:'Saved work conditions',salaryLead:'Record your workday and compare what you earned with what you received.',company:'Company / farm',base:'Daily pay (€)',standard:'Normal daily hours',rate:'Price per box (€)',date:'Work date',quantity:'Number of boxes',paymentDate:'Payment date',paymentAmount:'Money received (€)',recordPayment:'Record money received',export:'Export account',periodDate:'Period start',cycle:'How often are you paid?',method:'How are you paid?',preview:'Enter hours or box count to calculate the amount.'},
    fr:{overtimeSame:'L’heure supplémentaire est-elle payée au tarif normal ?',yes:'Oui, même tarif',no:'Non, tarif différent',hoursTotal:'Total des heures travaillées aujourd’hui',overtimeRate:'Prix de chaque heure supplémentaire (€)',cycleSummary:'Résumé de votre période de paie',continue:'Oui, continuer avec les mêmes conditions',restart:'Non, commencer un nouvel emploi',cycleQuestion:'Voulez-vous continuer avec les mêmes conditions ?',dailyReminder:'Me rappeler chaque jour de noter mon travail',reminderTime:'Heure du rappel',reminderNote:'Le rappel fonctionne lorsque AgroDías est ouvert. Les notifications du navigateur doivent être autorisées.',reminderToday:'N’oubliez pas de noter les heures ou les caisses d’aujourd’hui.',budgetTitle:'Mon argent et mon budget',budgetLead:'Organisez les sommes reçues et vos dépenses. Vous choisissez votre objectif ; aucune épargne n’est imposée.',budgetMonth:'Mois',budgetIncome:'Autres revenus reçus ce mois-ci (€)',rent:'Logement / loyer',food:'Alimentation',transport:'Voiture et transport',bills:'Factures',debts:'Dettes et paiements dus',family:'Aide à la famille (facultatif)',emergency:'Somme mise de côté pour les urgences',budgetReceived:'Argent reçu et enregistré',budgetTotal:'Dépenses et réserves',budgetLeft:'Reste après tout',budgetNoIncome:'Enregistrez l’argent réellement reçu pour calculer votre budget.',budgetDeficit:'Vos dépenses et réserves dépassent l’argent disponible. Vérifiez d’abord les dépenses essentielles et ne comptez pas les salaires non reçus.',budgetPositive:'Voici ce qu’il reste après les dépenses et réserves. Vous pouvez en garder une partie sur votre compte ou dans un endroit sûr. Si votre budget le permet, vous pouvez aussi réserver une somme pour les urgences ou vos proches ; c’est facultatif.',budgetSuggestion:'Suggestion facultative : vous pourriez épargner environ 10 % du reste : {amount}.',budgetFamilyTip:'Si vous le souhaitez et le pouvez, pensez à vos parents ou à une personne proche. Même une petite aide compte, mais jamais au détriment du logement, de la nourriture ou des factures essentielles.',budgetDisclaimer:'Le calcul utilise les paiements marqués comme reçus et les autres revenus saisis. Il ne transfère pas d’argent et n’accède pas à votre banque.',archive:'Votre historique précédent reste enregistré sur cet appareil.',saveDay:'Enregistrer la journée',invalid:'Vérifiez la date, l’employeur et les heures ou le nombre de caisses.',saved:'Journée enregistrée.',paid:'Paiement enregistré.',empty:'Aucun relevé pour cette période.',periodEnded:'Votre période de paie est terminée.',earned:'Gagné',boxes:'Caisses',hours:'Heures',payment:'Paiement reçu',delete:'Supprimer',confirmDelete:'Supprimer cette entrée ?',clearHistory:'Effacer tout l’historique',confirmClear:'Effacer tout l’historique ? Cette action est irréversible.',sameRate:'Même tarif',differentRate:'Tarif différent',day:'À la journée',box:'À la caisse',week:'Tous les 7 jours',fortnight:'Tous les 15 jours',month:'Chaque mois',salaryTitle:'Mon salaire et mes paiements',setupTitle:'Conditions de travail',setupEdit:'Modifier les conditions',setupSave:'Enregistrer les conditions',setupSummary:'Conditions enregistrées',salaryLead:'Enregistrez vos journées et comparez ce que vous avez gagné avec ce que vous avez reçu.',company:'Entreprise / exploitation',base:'Salaire journalier (€)',standard:'Heures normales par jour',rate:'Prix par caisse (€)',date:'Date de travail',quantity:'Nombre de caisses',paymentDate:'Date du paiement',paymentAmount:'Montant reçu (€)',recordPayment:'Enregistrer le montant reçu',export:'Exporter le compte',periodDate:'Début de période',cycle:'À quelle fréquence êtes-vous payé ?',method:'Comment êtes-vous payé ?',preview:'Saisissez les heures ou le nombre de caisses pour calculer.'}
  };
  const t=k=>(dicts[lang()]||dicts.es)[k]||dicts.es[k]||k;
  const money=n=>new Intl.NumberFormat(({es:'es-ES',ar:'ar',en:'en-US',fr:'fr-FR'})[lang()]||'es-ES',{style:'currency',currency:'EUR'}).format(Number(n)||0);
  const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const today=()=>iso(new Date());
  const safe=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY='agrodias_salary_tracker_v1',BUDGET_KEY='agrodias_budget_v1',REMINDER_KEY='agrodias_money_reminder_v1';
  let state={days:[],payments:[],settings:{},periodStart:today(),cycle:'week'};
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');if(saved&&Array.isArray(saved.days)&&Array.isArray(saved.payments))state={...state,...saved,settings:saved.settings&&typeof saved.settings==='object'?saved.settings:{}};}catch{}
  let budgetStore={};try{budgetStore=JSON.parse(localStorage.getItem(BUDGET_KEY)||'{}')||{}}catch{}
  let reminder={enabled:false,time:'20:00'};try{reminder={...reminder,...JSON.parse(localStorage.getItem(REMINDER_KEY)||'{}')};if(reminder.time==='08:00'){reminder.time='20:00';localStorage.setItem(REMINDER_KEY,JSON.stringify(reminder));}}catch{}

  if($('salaryMethod')?.options?.length===4){
    const section=$('salaryTracker');
    if(!section)return;
    const budget=document.createElement('section');
    budget.className='card';budget.id='workerBudget';budget.style.margin='14px 0';
    budget.innerHTML='<h2 id="budgetTitle"></h2><p class="lead" id="budgetLead"></p><div class="formgrid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="field"><label for="budgetMonth" id="budgetMonthLabel"></label><input id="budgetMonth" type="month"></div><div class="field"><label for="budgetOtherIncome" id="budgetIncomeLabel"></label><input id="budgetOtherIncome" type="number" min="0" step=".01" inputmode="decimal" value="0"></div><div class="field"><label for="budgetRent" id="budgetRentLabel"></label><input id="budgetRent" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetFood" id="budgetFoodLabel"></label><input id="budgetFood" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetTransport" id="budgetTransportLabel"></label><input id="budgetTransport" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetBills" id="budgetBillsLabel"></label><input id="budgetBills" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetDebts" id="budgetDebtsLabel"></label><input id="budgetDebts" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetFamily" id="budgetFamilyLabel"></label><input id="budgetFamily" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetEmergency" id="budgetEmergencyLabel"></label><input id="budgetEmergency" type="number" min="0" step=".01" value="0"></div></div><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="stat"><span id="budgetReceivedLabel"></span><b id="budgetReceived">0 €</b></div><div class="stat"><span id="budgetTotalLabel"></span><b id="budgetTotal">0 €</b></div><div class="stat accent"><span id="budgetLeftLabel"></span><b id="budgetLeft">0 €</b></div></div><div id="budgetAdvice" class="insight" role="status" aria-live="polite"></div><p id="budgetFamilyTip" class="hint"></p><p id="budgetDisclaimer" class="hint"></p>';
    section.insertAdjacentElement('afterend',budget);
    const reminderBox=document.createElement('div');
    reminderBox.className='insight';reminderBox.id='salaryReminderBox';
    reminderBox.innerHTML='<label style="display:flex;gap:9px;align-items:center"><input type="checkbox" id="salaryReminderEnabled" style="width:auto"><span id="salaryReminderLabel"></span></label><div class="field" style="margin-top:8px"><label for="salaryReminderTime" id="salaryReminderTimeLabel"></label><input id="salaryReminderTime" type="time" value="20:00"></div><small id="salaryReminderNote" class="hint"></small><p id="salaryReminderStatus" class="hint" role="status"></p>';
    budget.insertAdjacentElement('afterend',reminderBox);
    function renderBudgetLanguage(){
      const ids={budgetTitle:'budgetTitle',budgetLead:'budgetLead',budgetMonthLabel:'budgetMonth',budgetIncomeLabel:'budgetIncome',budgetRentLabel:'rent',budgetFoodLabel:'food',budgetTransportLabel:'transport',budgetBillsLabel:'bills',budgetDebtsLabel:'debts',budgetFamilyLabel:'family',budgetEmergencyLabel:'emergency',budgetReceivedLabel:'budgetReceived',budgetTotalLabel:'budgetTotal',budgetLeftLabel:'budgetLeft',budgetDisclaimer:'budgetDisclaimer'};
      Object.entries(ids).forEach(([id,key])=>{if($(id))$(id).textContent=t(key)});
      $('salaryReminderLabel').textContent=t('dailyReminder');
      $('salaryReminderTimeLabel').textContent=t('reminderTime');
      $('salaryReminderNote').textContent=t('reminderNote');
    }
    function budgetValues(){const month=$('budgetMonth').value||today().slice(0,7);return budgetStore[month]||{};}
    function saveBudget(){
      const month=$('budgetMonth').value||today().slice(0,7),values={};
      ['OtherIncome','Rent','Food','Transport','Bills','Debts','Family','Emergency'].forEach(k=>values[k]=Math.max(0,Number($('budget'+k).value)||0));
      budgetStore[month]=values;
      try{localStorage.setItem(BUDGET_KEY,JSON.stringify(budgetStore));}catch{}
      renderBudget();
    }
    function renderBudget(){
      const month=$('budgetMonth').value||today().slice(0,7),v=budgetValues();
      ['OtherIncome','Rent','Food','Transport','Bills','Debts','Family','Emergency'].forEach(k=>{const el=$('budget'+k);if(document.activeElement!==el)el.value=v[k]??0;});
      let salaryData={};try{salaryData=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
      const received=(salaryData.payments||[]).filter(x=>String(x.date||'').slice(0,7)===month).reduce((s,x)=>s+(Number(x.amount)||0),0)+(Number(v.OtherIncome)||0);
      const total=['Rent','Food','Transport','Bills','Debts','Family','Emergency'].reduce((s,k)=>s+(Number(v[k])||0),0),left=received-total;
      $('budgetReceived').textContent=money(received);$('budgetTotal').textContent=money(total);$('budgetLeft').textContent=money(left);
      $('budgetAdvice').textContent=received<=0?t('budgetNoIncome'):left<0?t('budgetDeficit'):t('budgetPositive')+' '+t('budgetSuggestion').replace('{amount}',money(Math.round(left*0.1*100)/100));
      $('budgetFamilyTip').textContent=received>0&&left>=0?t('budgetFamilyTip'):'';
    }
    $('budgetMonth').value=today().slice(0,7);
    $('budgetMonth').addEventListener('change',renderBudget);
    ['OtherIncome','Rent','Food','Transport','Bills','Debts','Family','Emergency'].forEach(k=>$('budget'+k).addEventListener('input',saveBudget));
    renderBudgetLanguage();renderBudget();
    if($('salaryReceived')){
      new MutationObserver(renderBudget).observe($('salaryReceived'),{childList:true,characterData:true,subtree:true});
    }
    const saveReminder=()=>{
      reminder.enabled=$('salaryReminderEnabled').checked;reminder.time=$('salaryReminderTime').value||'20:00';
      try{localStorage.setItem(REMINDER_KEY,JSON.stringify(reminder));}catch{}
      scheduleReminder();
    };
    $('salaryReminderEnabled').checked=!!reminder.enabled;
    $('salaryReminderTime').value=reminder.time||'20:00';
    $('salaryReminderEnabled').addEventListener('change',async()=>{
      if($('salaryReminderEnabled').checked&&'Notification'in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}
      saveReminder();
    });
    $('salaryReminderTime').addEventListener('change',saveReminder);
    let reminderTimer=null;
    function scheduleReminder(){
      if(reminderTimer)clearTimeout(reminderTimer);
      if(!reminder.enabled)return;
      const [h,min]=(reminder.time||'20:00').split(':').map(Number),now=new Date(),next=new Date(now);
      next.setHours(h,min,0,0);if(next<=now)next.setDate(next.getDate()+1);
      reminderTimer=setTimeout(()=>{
        const date=today();let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
        let attendance={};try{attendance=JSON.parse(localStorage.getItem('agrodias_daily_attendance_v1')||'{}')||{}}catch{}
        const already=(saved.days||[]).some(x=>x.date===date)||attendance[date]!==undefined;
        if(!already){
          $('salaryReminderStatus').textContent=t('reminderToday');
          window.dispatchEvent(new CustomEvent('agro:daily-reminder'));
          if('Notification'in window&&Notification.permission==='granted'){
            if('serviceWorker'in navigator){navigator.serviceWorker.ready.then(reg=>reg.showNotification('AgroDías',{body:t('reminderToday'),tag:'agrodias-daily-work',data:{url:'/?dailyWorkCheck=1#agroPageWorker'}})).catch(()=>{const notice=new Notification('AgroDías',{body:t('reminderToday'),tag:'agrodias-daily-work'});notice.onclick=()=>{window.focus();window.dispatchEvent(new CustomEvent('agro:open-daily-check'));notice.close();};});}
            else {const notice=new Notification('AgroDías',{body:t('reminderToday'),tag:'agrodias-daily-work'});notice.onclick=()=>{window.focus();window.dispatchEvent(new CustomEvent('agro:open-daily-check'));notice.close();};}
          }
        }
        scheduleReminder();
      },Math.min(next-now,2147480000));
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleReminder()});
    scheduleReminder();
    $('language')?.addEventListener('change',renderBudgetLanguage);
    document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>setTimeout(renderBudgetLanguage,0)));
    return;
  }
  const controls=['salaryMethod','salaryCycle','salaryPeriodDate','salaryAddDay','salaryClearAll','salaryAddPayment','salaryExport','salaryPaymentDate','salaryPaymentAmount','salaryCompany','salaryBase','salaryStandardHours','salaryRate','salaryDate','salaryHours','salaryQty','salaryOvertimeRate','salaryOvertimeFactor'];
  controls.forEach(id=>{const el=$(id);if(el){const copy=el.cloneNode(true);el.replaceWith(copy)}});
  const section=$('salaryTracker');
  if(!section)return;
  const overtime=$('salaryOvertime');if(overtime?.closest('.field'))overtime.closest('.field').hidden=true;
  const factor=$('salaryOvertimeFactor');if(factor?.closest('.field'))factor.closest('.field').hidden=true;
  const sameWrap=document.createElement('div');sameWrap.className='field';sameWrap.id='salaryOvertimeSameWrap';sameWrap.innerHTML='<label for="salaryOvertimeSame">'+safe(t('overtimeSame'))+'</label><select id="salaryOvertimeSame"><option value="yes">'+safe(t('yes'))+'</option><option value="no">'+safe(t('no'))+'</option></select>';
  $('salaryOvertimeRateWrap').insertAdjacentElement('afterend',sameWrap);
  const prompt=document.createElement('div');prompt.id='salaryCyclePrompt';prompt.className='insight';prompt.hidden=true;prompt.innerHTML='<strong id="salaryCyclePromptTitle"></strong><div id="salaryCyclePromptAmount" style="font-size:1.55rem;font-weight:900;margin:6px 0"></div><p id="salaryCyclePromptDetails" class="hint"></p><p id="salaryCycleQuestion">'+safe(t('cycleQuestion'))+'</p><div class="actions"><button type="button" class="btn primary" id="salaryContinue"></button><button type="button" class="btn outline" id="salaryRestart"></button></div><small class="hint">'+safe(t('archive'))+'</small>';
  $('salaryDayPreview').insertAdjacentElement('afterend',prompt);
  const reminderBox=document.createElement('div');reminderBox.className='insight';reminderBox.id='salaryReminderBox';reminderBox.innerHTML='<label style="display:flex;gap:9px;align-items:center"><input type="checkbox" id="salaryReminderEnabled" style="width:auto"><span id="salaryReminderLabel"></span></label><div class="field" style="margin-top:8px"><label for="salaryReminderTime" id="salaryReminderTimeLabel"></label><input id="salaryReminderTime" type="time" value="20:00"></div><small id="salaryReminderNote" class="hint"></small><p id="salaryReminderStatus" class="hint" role="status"></p>';
  prompt.insertAdjacentElement('afterend',reminderBox);
  const budget=document.createElement('section');budget.className='card';budget.id='workerBudget';budget.style.margin='14px 0';
  budget.innerHTML='<h2 id="budgetTitle"></h2><p class="lead" id="budgetLead"></p><div class="formgrid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="field"><label for="budgetMonth" id="budgetMonthLabel"></label><input id="budgetMonth" type="month"></div><div class="field"><label for="budgetOtherIncome" id="budgetIncomeLabel"></label><input id="budgetOtherIncome" type="number" min="0" step=".01" inputmode="decimal" value="0"></div><div class="field"><label for="budgetRent" id="budgetRentLabel"></label><input id="budgetRent" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetFood" id="budgetFoodLabel"></label><input id="budgetFood" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetTransport" id="budgetTransportLabel"></label><input id="budgetTransport" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetBills" id="budgetBillsLabel"></label><input id="budgetBills" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetDebts" id="budgetDebtsLabel"></label><input id="budgetDebts" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetFamily" id="budgetFamilyLabel"></label><input id="budgetFamily" type="number" min="0" step=".01" value="0"></div><div class="field"><label for="budgetEmergency" id="budgetEmergencyLabel"></label><input id="budgetEmergency" type="number" min="0" step=".01" value="0"></div></div><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="stat"><span id="budgetReceivedLabel"></span><b id="budgetReceived">0 €</b></div><div class="stat"><span id="budgetTotalLabel"></span><b id="budgetTotal">0 €</b></div><div class="stat accent"><span id="budgetLeftLabel"></span><b id="budgetLeft">0 €</b></div></div><div id="budgetAdvice" class="insight" role="status" aria-live="polite"></div><p id="budgetFamilyTip" class="hint"></p><p id="budgetDisclaimer" class="hint"></p>';
  section.insertAdjacentElement('afterend',budget);
  const setupPanel=document.createElement('div');setupPanel.className='card';setupPanel.id='salarySetupPanel';setupPanel.style.margin='12px 0';if(state.activeProfile&&state.activeProfile.company)setupPanel.dataset.saved='1';
  setupPanel.innerHTML='<h3 id="salarySetupTitle"></h3><div id="salarySetupFields" class="formgrid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"></div><button type="button" class="btn primary" id="salarySetupSave"></button>';
  const setupSummary=document.createElement('div');setupSummary.className='insight';setupSummary.id='salarySetupSummary';setupSummary.hidden=true;
  setupSummary.innerHTML='<strong id="salarySetupSummaryText"></strong><p id="salarySetupDetails" class="hint"></p><button type="button" class="btn outline" id="salarySetupEdit"></button>';
  const setupFields=setupPanel.querySelector('#salarySetupFields');
  ['salaryCycle','salaryMethod','salaryCompany','salaryBase','salaryStandardHours','salaryRate','salaryOvertimeSame','salaryOvertimeRate'].forEach(id=>{
    const el=$(id);if(!el)return;
    const field=el.closest('.field')||el.parentElement;
    if(field&&field.parentElement!==setupFields)setupFields.append(field);
  });
  const overtimeSame=$('salaryOvertimeSameWrap');if(overtimeSame&&overtimeSame.parentElement!==setupFields)setupFields.append(overtimeSame);
  const overtimeRate=$('salaryOvertimeRateWrap');if(overtimeRate&&overtimeRate.parentElement!==setupFields)setupFields.append(overtimeRate);
  section.querySelector('#salaryLead')?.insertAdjacentElement('afterend',setupSummary);
  setupSummary.insertAdjacentElement('afterend',setupPanel);
  function setupIsComplete(){
    const company=String($('salaryCompany').value||'').trim();
    return !!company && ($('salaryMethod').value==='box'
      ? Number($('salaryRate').value)>0
      : Number($('salaryBase').value)>0 && Number($('salaryStandardHours').value)>0);
  }
  function renderSetupPanel(){
    const complete=setupIsComplete();
    setupPanel.hidden=complete&&setupPanel.dataset.saved==='1'&&!setupPanel.dataset.editing;
    setupSummary.hidden=!complete||!setupPanel.hidden;
    $('salarySetupTitle').textContent=t('setupTitle');
    $('salarySetupEdit').textContent=t('setupEdit');
    $('salarySetupSave').textContent=t('setupSave');
    $('salarySetupSummaryText').textContent=t('setupSummary')+': '+String($('salaryCompany').value||'');
    const detail=$('salaryMethod').value==='box'
      ? t('box')+' · '+money($('salaryRate').value)+' / '+t('boxes')
      : t('day')+' · '+money($('salaryBase').value)+' / '+String($('salaryStandardHours').value||'7')+' '+t('hours')+' · '+t($('salaryOvertimeSame').value==='yes'?'sameRate':'differentRate');
    $('salarySetupDetails').textContent=detail+' · '+$('salaryCycle').selectedOptions[0].textContent;
  }
  $('salarySetupEdit').addEventListener('click',()=>{setupPanel.dataset.editing='1';setupPanel.hidden=false;setupSummary.hidden=true;});
  $('salarySetupSave').addEventListener('click',()=>{
    if(!setupIsComplete()){$('salaryDayPreview').textContent=t('invalid');return;}
    saveSettings();setupPanel.dataset.saved='1';delete setupPanel.dataset.editing;renderSetupPanel();updateMode();
  });
  const configKey=()=>String($('salaryCompany').value||'').trim().toLocaleLowerCase()+'|'+$('salaryMethod').value;
  const configSnapshot=()=>({company:String($('salaryCompany').value||'').trim(),method:$('salaryMethod').value,cycle:$('salaryCycle').value,base:$('salaryBase').value,standardHours:$('salaryStandardHours').value,rate:$('salaryRate').value,overtimeSame:$('salaryOvertimeSame').value,overtimeRate:$('salaryOvertimeRate').value});
  if(state.activeProfile&&state.activeProfile.company){$('salaryCompany').value=state.activeProfile.company;$('salaryMethod').value=state.activeProfile.method==='box'?'box':'day';}else if(state.days.length){const latest=[...state.days].sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];if(latest){$('salaryCompany').value=latest.company||'';$('salaryMethod').value=latest.method==='box'?'box':'day';}}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}};
  function saveSettings(){const c=configSnapshot();if(!c.company)return;state.settings=state.settings||{};state.settings[configKey()]=c;state.activeProfile={company:c.company,method:c.method};state.cycle=c.cycle;save();}
  function loadSettings(){
    const c=state.settings?.[configKey()];
    if(c){$('salaryCycle').value=c.cycle||state.cycle||'week';$('salaryBase').value=c.base??'';$('salaryStandardHours').value=c.standardHours||'7';$('salaryRate').value=c.rate??'';$('salaryOvertimeSame').value=c.overtimeSame||'yes';$('salaryOvertimeRate').value=c.overtimeRate??'';}else if($('salaryMethod').value==='day'){$('salaryStandardHours').value='7';$('salaryBase').value='';$('salaryOvertimeSame').value='yes';$('salaryOvertimeRate').value='';}else{$('salaryRate').value='';}
    updateMode();saveSettings();
  }
  function updateMode(){
    const day=$('salaryMethod').value==='day',box=!day;
    $('salaryBaseWrap').hidden=!day;$('salaryStandardWrap').hidden=!day;$('salaryRateWrap').hidden=day;
    $('salaryQtyWrap').hidden=!box;$('salaryHoursWrap').hidden=box;
    $('salaryOvertimeSameWrap').hidden=!day;$('salaryOvertimeRateWrap').hidden=!day||$('salaryOvertimeSame').value!=='no';
    const hourLabel=document.querySelector('label[for="salaryHours"]');if(hourLabel)hourLabel.textContent=t('hoursTotal');
    const rateLabel=document.querySelector('label[for="salaryRate"]');if(rateLabel)rateLabel.textContent=t('rate');
    const overtimeLabel=document.querySelector('label[for="salaryOvertimeRate"]');if(overtimeLabel)overtimeLabel.textContent=t('overtimeRate');
    $('salaryQty').previousElementSibling.textContent=t('quantity');
  }
  function endFor(start,cycle){
    let end=new Date(start);
    if(cycle==='week')end.setDate(end.getDate()+6);
    else if(cycle==='fortnight')end.setDate(end.getDate()+14);
    else {const next=new Date(start.getFullYear(),start.getMonth()+1,start.getDate());if(next.getDate()!==start.getDate())next.setDate(0);end.setTime(next.getTime());end.setDate(end.getDate()-1);}
    return end;
  }
  function period(){
    const start=new Date(($('salaryPeriodDate').value||state.periodStart||today())+'T12:00:00');
    return [start,endFor(start,$('salaryCycle').value)];
  }
  function render(){
    const [a,b]=period(),start=iso(a),end=iso(b),endISO=end,days=state.days.filter(x=>x.date>=start&&x.date<=end),payments=state.payments.filter(x=>x.date>=start&&x.date<=end);
    $('salaryPeriodBadge').textContent=start+' — '+end;
    const earned=days.reduce((s,x)=>s+(Number(x.total)||0),0),received=payments.reduce((s,x)=>s+(Number(x.amount)||0),0);
    $('salaryEarned').textContent=money(earned);$('salaryReceived').textContent=money(received);$('salaryDifference').textContent=money(earned-received);$('salaryDays').textContent=days.length;
    const boxes=days.filter(x=>x.method==='box').reduce((s,x)=>s+(Number(x.quantity)||0),0),hours=days.filter(x=>x.method==='day').reduce((s,x)=>s+(Number(x.hours)||0),0);
    $('salaryDayPreview').textContent=t('preview')+' '+t('earned')+': '+money(earned);
    const list=$('salaryHistory');list.replaceChildren();
    [...state.days.map(x=>({...x,type:'day'})),...state.payments.map(x=>({...x,type:'payment'}))].sort((x,y)=>y.date.localeCompare(x.date)).forEach(x=>{
      const row=document.createElement('div');row.className='insight';row.style.display='flex';row.style.alignItems='center';row.style.justifyContent='space-between';row.style.gap='9px';
      const label=document.createElement('span');label.textContent=x.type==='payment'?x.date+' · '+t('payment'):x.date+' · '+(x.company||'')+' · '+(x.method==='box'?(x.quantity||0)+' '+t('boxes'):(x.hours||0)+' '+t('hours'));
      const amount=document.createElement('strong');amount.textContent=money(x.type==='payment'?x.amount:x.total);
      const del=document.createElement('button');del.type='button';del.className='mini delete';del.textContent=t('delete');del.addEventListener('click',()=>{if(!confirm(t('confirmDelete')))return;if(x.type==='payment')state.payments=state.payments.filter(y=>y.id!==x.id);else state.days=state.days.filter(y=>y.id!==x.id);if(save()){render();renderBudget()}});
      row.append(label,amount,del);list.append(row);
    });
    if(!list.children.length){const empty=document.createElement('p');empty.className='empty';empty.textContent=t('empty');list.append(empty);}
    const ended=today()>endISO&&days.length>0;
    prompt.hidden=!ended;
    if(ended){$('salaryCyclePromptTitle').textContent=t('periodEnded');$('salaryCyclePromptAmount').textContent=money(earned);$('salaryCyclePromptDetails').textContent=days.length+' · '+t('earned')+' · '+boxes+' '+t('boxes')+' · '+hours+' '+t('hours')+'.';$('salaryContinue').textContent=t('continue');$('salaryRestart').textContent=t('restart');}
    renderBudget();
  }
  function resetProfile(){
    state.activeProfile=null;delete setupPanel.dataset.saved;delete setupPanel.dataset.editing;$('salaryCompany').value='';$('salaryBase').value='';$('salaryRate').value='';$('salaryStandardHours').value='7';$('salaryOvertimeRate').value='';$('salaryOvertimeSame').value='yes';$('salaryMethod').value='day';$('salaryDate').value=today();state.periodStart=today();$('salaryPeriodDate').value=today();updateMode();save();renderSetupPanel();
  }
  $('salaryContinue').addEventListener('click',()=>{const [,end]=period();let next=new Date(end);next.setDate(next.getDate()+1);let candidateEnd=endFor(next,$('salaryCycle').value);while(today()>iso(candidateEnd)){next=new Date(candidateEnd);next.setDate(next.getDate()+1);candidateEnd=endFor(next,$('salaryCycle').value);}state.periodStart=iso(next);$('salaryPeriodDate').value=state.periodStart;saveSettings();save();render();});
  $('salaryRestart').addEventListener('click',()=>{resetProfile();render();});
  $('salaryMethod').addEventListener('change',()=>{loadSettings();render();});
  $('salaryCycle').addEventListener('change',()=>{state.periodStart=$('salaryPeriodDate').value||today();saveSettings();save();render();});
  $('salaryPeriodDate').value=state.periodStart||today();
  $('salaryPeriodDate').addEventListener('change',()=>{state.periodStart=$('salaryPeriodDate').value||today();save();render();});
  let lastCompany=String($('salaryCompany').value||'').trim();
  $('salaryCompany').addEventListener('change',()=>{const current=String($('salaryCompany').value||'').trim(),key=current.toLocaleLowerCase()+'|'+$('salaryMethod').value,has=!!state.settings?.[key];if(has)loadSettings();else if(lastCompany&&current.toLocaleLowerCase()!==lastCompany.toLocaleLowerCase()){if($('salaryMethod').value==='day'){$('salaryBase').value='';$('salaryStandardHours').value='7';$('salaryOvertimeSame').value='yes';$('salaryOvertimeRate').value='';}else $('salaryRate').value='';saveSettings();}else saveSettings();lastCompany=current;updateMode();});
  ['salaryBase','salaryStandardHours','salaryRate','salaryOvertimeSame','salaryOvertimeRate','salaryCycle'].forEach(id=>$(id).addEventListener('change',()=>{saveSettings();updateMode();}));
  $('salaryOvertimeSame').addEventListener('change',updateMode);
  $('salaryAddDay').addEventListener('click',()=>{
    const date=$('salaryDate').value,company=$('salaryCompany').value.trim(),method=$('salaryMethod').value;
    let result=null,extraHours=0;
    if(method==='day'){
      const hours=Number($('salaryHours').value),standard=Number($('salaryStandardHours').value),base=Number($('salaryBase').value);
      result=dayPay(base,standard,hours,$('salaryOvertimeSame').value==='yes',$('salaryOvertimeRate').value);
      if(result)extraHours=result.extraHours;
    }else result=boxPay($('salaryQty').value,$('salaryRate').value);
    if(!date||!company||!result){$('salaryDayPreview').textContent=t('invalid');return;}
    saveSettings();setupPanel.dataset.saved='1';delete setupPanel.dataset.editing;renderSetupPanel();
    const record={id:(Date.now()+'-'+Math.random().toString(36).slice(2)),date,company,method,description:method,formula:method==='day'?String(result.regularHours)+' h × '+money(result.hourRate)+' + '+String(result.extraHours)+' h extra':String(result.quantity)+' × '+money(result.unitRate),hours:method==='day'?Number($('salaryHours').value):0,regularHours:result.regularHours||0,overtimeHours:result.extraHours||0,quantity:result.quantity||0,unitRate:result.unitRate||Number($('salaryRate').value)||0,base:Number($('salaryBase').value)||0,standardHours:Number($('salaryStandardHours').value)||0,overtimeRate:Number($('salaryOvertimeRate').value)||result.hourRate||0,overtime:Number(result.overtime)||0,regular:Number(result.regular)||0,total:Number(result.total.toFixed(2))};
    const old=state.days.findIndex(x=>x.date===date&&String(x.company||'').toLowerCase()===company.toLowerCase()&&x.method===method);
    if(old>=0)state.days[old]=record;else state.days.push(record);
    if(!save()){$('salaryDayPreview').textContent=t('invalid');return;}
    $('salaryDayPreview').textContent=t('saved')+' '+t('earned')+': '+money(result.total)+(extraHours?' · '+extraHours+' '+t('hours')+' extra':'');
    $('salaryHours').value='';$('salaryQty').value='';$('salaryDate').value=today();
    render();
  });
  $('salaryAddPayment').addEventListener('click',()=>{
    const date=$('salaryPaymentDate').value,amount=Number($('salaryPaymentAmount').value);
    if(!date||!Number.isFinite(amount)||amount<=0)return;
    state.payments.push({id:Date.now()+'-'+Math.random().toString(36).slice(2),date,amount:Number(amount.toFixed(2))});
    if(save()){$('salaryPaymentAmount').value='';render();renderBudget();}
  });
  $('salaryClearAll').addEventListener('click',()=>{if(!confirm(t('confirmClear')))return;state={...state,days:[],payments:[]};if(save())render();});
  $('salaryExport').addEventListener('click',()=>{
    const rows=[['type','date','company','method','hours','overtime_hours','quantity','unit_rate','amount'],...state.days.map(x=>['work',x.date,x.company,x.method,x.hours,x.overtimeHours,x.quantity,x.unitRate,x.total]),...state.payments.map(x=>['payment',x.date,'','', '', '', '', '',x.amount])];
    const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='agrodias-mi-cuenta.csv';a.click();URL.revokeObjectURL(url);
  });
  function renderBudgetLanguage(){
    const ids={budgetTitle:'budgetTitle',budgetLead:'budgetLead',budgetMonthLabel:'budgetMonth',budgetIncomeLabel:'budgetIncome',budgetRentLabel:'rent',budgetFoodLabel:'food',budgetTransportLabel:'transport',budgetBillsLabel:'bills',budgetDebtsLabel:'debts',budgetFamilyLabel:'family',budgetEmergencyLabel:'emergency',budgetReceivedLabel:'budgetReceived',budgetTotalLabel:'budgetTotal',budgetLeftLabel:'budgetLeft',budgetDisclaimer:'budgetDisclaimer'};
    Object.entries(ids).forEach(([id,key])=>{if($(id))$(id).textContent=t(key)});
    $('salaryReminderLabel').textContent=t('dailyReminder');$('salaryReminderTimeLabel').textContent=t('reminderTime');$('salaryReminderNote').textContent=t('reminderNote');
  }
  function budgetValues(){const month=$('budgetMonth').value||today().slice(0,7);return budgetStore[month]||{};}
  function saveBudget(){const month=$('budgetMonth').value||today().slice(0,7),values={};['OtherIncome','Rent','Food','Transport','Bills','Debts','Family','Emergency'].forEach(k=>values[k]=Math.max(0,Number($('budget'+k).value)||0));budgetStore[month]=values;try{localStorage.setItem(BUDGET_KEY,JSON.stringify(budgetStore));}catch{}renderBudget();}
  function renderBudget(){
    if(!$('budgetMonth'))return;
    const month=$('budgetMonth').value||today().slice(0,7),v=budgetValues();
    ['OtherIncome','Rent','Food','Transport','Bills','Debts','Family','Emergency'].forEach(k=>{const el=$('budget'+k);if(document.activeElement!==el)el.value=v[k]??0;});
    const received=state.payments.filter(x=>x.date.slice(0,7)===month).reduce((s,x)=>s+(Number(x.amount)||0),0)+(Number(v.OtherIncome)||0);
    const total=['Rent','Food','Transport','Bills','Debts','Family','Emergency'].reduce((s,k)=>s+(Number(v[k])||0),0),left=received-total;
    $('budgetReceived').textContent=money(received);$('budgetTotal').textContent=money(total);$('budgetLeft').textContent=money(left);
    $('budgetAdvice').textContent=received<=0?t('budgetNoIncome'):left<0?t('budgetDeficit'):t('budgetPositive')+' '+t('budgetSuggestion').replace('{amount}',money(Math.round(left*0.1*100)/100));
    $('budgetFamilyTip').textContent=received>0&&left>=0?t('budgetFamilyTip'):'';
  }
  $('budgetMonth').value=today().slice(0,7);
  $('budgetMonth').addEventListener('change',renderBudget);
  ['OtherIncome','Rent','Food','Transport','Bills','Debts','Family','Emergency'].forEach(k=>$('budget'+k).addEventListener('input',saveBudget));
  renderBudgetLanguage();renderBudget();
  function saveReminder(){reminder.enabled=$('salaryReminderEnabled').checked;reminder.time=$('salaryReminderTime').value||'20:00';try{localStorage.setItem(REMINDER_KEY,JSON.stringify(reminder));}catch{}scheduleReminder();}
  $('salaryReminderEnabled').checked=!!reminder.enabled;$('salaryReminderTime').value=reminder.time||'20:00';
  $('salaryReminderEnabled').addEventListener('change',async()=>{
    if($('salaryReminderEnabled').checked&&'Notification'in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch{}}
    saveReminder();
  });
  $('salaryReminderTime').addEventListener('change',saveReminder);
  let reminderTimer=null;
  function scheduleReminder(){
    if(reminderTimer)clearTimeout(reminderTimer);if(!reminder.enabled)return;
    const [h,m]=(reminder.time||'20:00').split(':').map(Number),now=new Date(),next=new Date(now);next.setHours(h,m,0,0);if(next<=now)next.setDate(next.getDate()+1);
    reminderTimer=setTimeout(()=>{
      const date=today(),already=state.days.some(x=>x.date===date);
      if(!already){$('salaryReminderStatus').textContent=t('reminderToday');if('Notification'in window&&Notification.permission==='granted')new Notification('AgroDías',{body:t('reminderToday')});}
      scheduleReminder();
    },Math.min(next-now,2147480000));
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleReminder();});
  scheduleReminder();
  function applyLanguage(){
    const title=section.querySelector('h2');if(title)title.textContent=t('salaryTitle');
    const lead=$('salaryLead');if(lead)lead.textContent=t('salaryLead');
    const labels={salaryPeriodDate:'periodDate',salaryCycle:'cycle',salaryMethod:'method',salaryCompany:'company',salaryBase:'base',salaryStandardHours:'standard',salaryRate:'rate',salaryDate:'date',salaryHours:'hoursTotal',salaryQty:'quantity',salaryPaymentDate:'paymentDate',salaryPaymentAmount:'paymentAmount'};
    Object.entries(labels).forEach(([id,key])=>{const label=document.querySelector('label[for="'+id+'"]');if(label)label.textContent=t(key)});
    $('salaryCycle').options[0].textContent=t('week');$('salaryCycle').options[1].textContent=t('fortnight');$('salaryCycle').options[2].textContent=t('month');
    $('salaryMethod').options[0].textContent=t('day');$('salaryMethod').options[1].textContent=t('box');
    $('salaryOvertimeSameWrap').querySelector('label').textContent=t('overtimeSame');$('salaryOvertimeSame').options[0].textContent=t('yes');$('salaryOvertimeSame').options[1].textContent=t('no');
    $('salaryOvertimeRate').previousElementSibling.textContent=t('overtimeRate');$('salaryCycleQuestion').textContent=t('cycleQuestion');
    $('salaryAddPayment').textContent=t('recordPayment');$('salaryExport').textContent=t('export');$('salaryAddDay').textContent=t('saveDay');
    $('salaryClearAll').textContent=t('clearHistory');
    renderBudgetLanguage();updateMode();renderSetupPanel();render();
  }
  $('language')?.addEventListener('change',applyLanguage);document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',applyLanguage));
  loadSettings();applyLanguage();renderSetupPanel();render();
})(typeof window!=='undefined'?window:globalThis);
