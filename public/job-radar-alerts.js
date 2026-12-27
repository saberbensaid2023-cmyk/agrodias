(() => {
  'use strict';
  const KEY = 'agrodias_job_radar_v1';
  const $ = id => document.getElementById(id);
  const fields = ['publishedJobsSector','publishedJobsProvince','publishedJobsMunicipality','publishedJobsQuery'];
  const language = () => $('language')?.value || 'es';
  const words = {
    es: {
      save:'Guardar mi radar', remove:'Quitar radar guardado',
      note:'Se revisa al abrir Empleo y cargar ofertas nuevas. Los avisos del navegador requieren permiso y AgroDías abierto; no son notificaciones push con la app cerrada.',
      saved:'Radar guardado en este dispositivo. Se compararán las próximas ofertas que coincidan.',
      restored:'Tu búsqueda guardada está aplicada.',
      newItems:n=>n===1?'Ha aparecido 1 oferta nueva que coincide con tu radar.':'Han aparecido '+n+' ofertas nuevas que coinciden con tu radar.',
      none:'No hay ofertas nuevas para tus filtros.',
      removed:'Radar guardado eliminado.',
      permission:'No se concedió permiso para avisos del navegador; la búsqueda sigue guardada y verás novedades al abrir Empleo.',
      loading:'Cargando ofertas para poder guardar el radar…',
      radius:'La distancia exacta no se guarda; sí se guardan ciudad, provincia, sector y palabra clave.',
      radiusRequired:'Quita el filtro de distancia antes de guardar el radar; así podremos comparar todas las ofertas de tu ciudad o provincia.'
    },
    ar: {
      save:'احفظ رادار فرصي', remove:'إزالة الرادار المحفوظ',
      note:'تتم المراجعة عند فتح قسم الوظائف وتحميل العروض. إشعارات المتصفح تحتاج إلى إذن وبقاء AgroDías مفتوحاً؛ لا تعمل كإشعارات Push عند إغلاق التطبيق.',
      saved:'حُفظ الرادار على هذا الجهاز. ستتم مقارنة العروض القادمة المطابقة.',
      restored:'تم تطبيق بحثك المحفوظ.',
      newItems:n=>n===1?'ظهر عرض عمل جديد يطابق بحثك.':'ظهرت '+n+' عروض عمل جديدة تطابق بحثك.',
      none:'لا توجد عروض جديدة تطابق فلاترك.',
      removed:'تمت إزالة الرادار المحفوظ.',
      permission:'لم يُسمح بإشعارات المتصفح؛ بقي البحث محفوظاً وسترى الجديد عند فتح الوظائف.',
      loading:'جارٍ تحميل العروض لحفظ الرادار…',
      radius:'لا نحفظ المسافة الدقيقة؛ نحفظ المدينة والمقاطعة والقطاع وكلمة البحث.',
      radiusRequired:'أزل فلتر المسافة قبل حفظ الرادار حتى نقارن كل العروض في مدينتك أو مقاطعتك.'
    },
    en: {
      save:'Save my job radar', remove:'Remove saved radar',
      note:'Checked when you open Jobs and offers load. Browser alerts require permission and AgroDías to be open; these are not push notifications when the app is closed.',
      saved:'Radar saved on this device. Matching future offers will be compared.',
      restored:'Your saved search has been applied.',
      newItems:n=>n===1?'1 new offer matches your radar.':n+' new offers match your radar.',
      none:'No new offers match your filters.',
      removed:'Saved radar removed.',
      permission:'Browser alerts were not permitted; your search is still saved and updates appear when you open Jobs.',
      loading:'Loading offers before saving your radar…',
      radius:'Exact distance is not saved; city, province, sector and keyword are saved.',
      radiusRequired:'Clear the distance filter before saving so we can compare all offers in your city or province.'
    },
    fr: {
      save:'Enregistrer mon radar emploi', remove:'Supprimer le radar enregistré',
      note:'Vérifié à l’ouverture de la rubrique Emploi et au chargement des offres. Les alertes du navigateur nécessitent une autorisation et AgroDías ouvert ; ce ne sont pas des notifications push lorsque l’application est fermée.',
      saved:'Radar enregistré sur cet appareil. Les prochaines offres correspondantes seront comparées.',
      restored:'Votre recherche enregistrée a été appliquée.',
      newItems:n=>n===1?'1 nouvelle offre correspond à votre radar.':n+' nouvelles offres correspondent à votre radar.',
      none:'Aucune nouvelle offre ne correspond à vos filtres.',
      removed:'Radar enregistré supprimé.',
      permission:'Les alertes du navigateur ne sont pas autorisées ; la recherche reste enregistrée et les nouveautés apparaîtront à l’ouverture d’Emploi.',
      loading:'Chargement des offres avant l’enregistrement du radar…',
      radius:'La distance exacte n’est pas enregistrée ; la ville, la province, le secteur et le mot-clé le sont.',
      radiusRequired:'Retirez le filtre de distance avant d’enregistrer le radar afin de comparer toutes les offres de votre ville ou province.'
    }
  };
  const t = () => words[language()] || words.es;
  const read = () => { try { const v=JSON.parse(localStorage.getItem(KEY)||'null'); return v&&typeof v==='object'?v:null; } catch { return null; } };
  const write = value => { try { localStorage.setItem(KEY,JSON.stringify(value)); return true; } catch { return false; } };
  const currentFilters = () => Object.fromEntries(fields.map(id=>[id,$(id)?.value || (id==='publishedJobsMunicipality'||id==='publishedJobsQuery'?'':'all')]));
  const sameFilters = (a,b) => fields.every(id=>String(a?.[id]??'')===String(b?.[id]??''));
  const root=$('publishedJobsPanel');
  if(!root || fields.some(id=>!$(id))) return;
  const actions=$('publishedJobsApply')?.parentElement;
  if(!actions) return;
  const wrap=document.createElement('section');
  wrap.id='jobRadarSavedControls';
  wrap.className='insight';
  wrap.style.cssText='margin:10px 0;padding:13px;border:1px solid var(--line);background:#f7faf7';
  const row=document.createElement('div');
  row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center';
  const save=document.createElement('button');
  save.type='button';save.className='btn primary';save.id='jobRadarSaveButton';save.textContent=t().save;save.disabled=true;
  const remove=document.createElement('button');
  remove.type='button';remove.className='btn outline';remove.id='jobRadarRemoveButton';remove.textContent=t().remove;remove.hidden=true;
  const status=document.createElement('p');
  status.id='jobRadarSavedStatus';status.className='hint';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.margin='9px 0 0';
  const note=document.createElement('small');
  note.id='jobRadarSavedNote';note.className='hint';note.textContent=t().note;
  row.append(save,remove);wrap.append(row,status,note);actions.insertAdjacentElement('afterend',wrap);
  let currentJobs=[],ready=false;
  let saved=read();
  if(saved&&saved.filters){
    fields.forEach(id=>{if($(id))$(id).value=saved.filters[id]??(id==='publishedJobsSector'||id==='publishedJobsProvince'?'all':'')});
    if($('publishedJobsRadius'))$('publishedJobsRadius').value='';
    if($('publishedJobsRadiusStatus'))$('publishedJobsRadiusStatus').textContent='';
    status.textContent=t().restored;
  }
  function updateLanguage(){
    save.textContent=t().save;remove.textContent=t().remove;note.textContent=t().note;
    if(saved)remove.hidden=false;
  }
  save.addEventListener('click',async()=>{
    if(!ready){status.textContent=t().loading;return;}
    if($('publishedJobsRadius')?.value){status.textContent=t().radiusRequired;return;}
    const filters=currentFilters();
    const seenIds=currentJobs.map(j=>j.id).filter(Boolean).slice(-1500);
    saved={version:1,filters,seenIds,updatedAt:new Date().toISOString()};
    if(!write(saved)){status.textContent='';return;}
    remove.hidden=false;
    status.textContent=t().saved+' '+t().radius;
    if('Notification'in window&&Notification.permission==='default'){
      try{
        const permission=await Notification.requestPermission();
        if(permission!=='granted')status.textContent=t().permission;
      }catch{status.textContent=t().permission}
    }else if(!('Notification'in window)||Notification.permission!=='granted'){
      status.textContent=t().permission;
    }
  });
  remove.addEventListener('click',()=>{
    try{localStorage.removeItem(KEY)}catch{}
    saved=null;remove.hidden=true;status.textContent=t().removed;
  });
  window.addEventListener('agro:job-radar-results',event=>{
    const incoming=Array.isArray(event.detail?.jobs)?event.detail.jobs:[];
    currentJobs=incoming.map(j=>({id:String(j.id||j.url||''),title:String(j.title||''),url:String(j.url||'')})).filter(j=>j.id);
    ready=true;save.disabled=false;
    if(!saved||!saved.filters)return;
    const active=currentFilters();
    if(!sameFilters(active,saved.filters))return;
    const seen=new Set(Array.isArray(saved.seenIds)?saved.seenIds:[]);
    const fresh=currentJobs.filter(j=>!seen.has(j.id));
    saved.seenIds=[...new Set([...seen,...currentJobs.map(j=>j.id)])].slice(-1500);
    saved.updatedAt=new Date().toISOString();
    write(saved);
    if(fresh.length){
      status.textContent=t().newItems(fresh.length);
      if('Notification'in window&&Notification.permission==='granted'){
        try{new Notification('AgroDías · '+t().newItems(fresh.length),{body:fresh.slice(0,3).map(j=>j.title).join(' · ')});}catch{}
      }
    }else if(!status.textContent||status.textContent===t().restored){
      status.textContent=t().none;
    }
  });
  $('language')?.addEventListener('change',updateLanguage);
  document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>setTimeout(updateLanguage,0)));
  updateLanguage();
})();