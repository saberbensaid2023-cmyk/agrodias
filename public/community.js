import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm';

const SUPABASE_URL = 'https://zsvphxqnsimebobpioem.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_yhJ5_dYjkncLt7-xVCoBIw_ntwqC3hY';
const root = document.getElementById('communityApp');
const entryRoot = document.getElementById('communityEntry');
if (root || entryRoot) bootCommunity();

function bootCommunity() {
  // Capture the recovery marker before Supabase consumes the URL fragment.
  let recoveryRequested = new URLSearchParams(window.location.search).get('auth') === 'recovery' || new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const provinces = [
    ['ES-A','Alicante'],['ES-AB','Albacete'],['ES-AL','Almería'],['ES-AV','Ávila'],['ES-B','Barcelona'],
    ['ES-BA','Badajoz'],['ES-BI','Bizkaia'],['ES-BU','Burgos'],['ES-C','A Coruña'],['ES-CA','Cádiz'],
    ['ES-CC','Cáceres'],['ES-CE','Ceuta'],['ES-CO','Córdoba'],['ES-CR','Ciudad Real'],['ES-CS','Castellón'],
    ['ES-CU','Cuenca'],['ES-GC','Las Palmas'],['ES-GI','Girona'],['ES-GR','Granada'],['ES-GU','Guadalajara'],
    ['ES-H','Huelva'],['ES-HU','Huesca'],['ES-J','Jaén'],['ES-L','Lleida'],['ES-LE','León'],
    ['ES-LO','La Rioja'],['ES-LU','Lugo'],['ES-M','Madrid'],['ES-MA','Málaga'],['ES-ML','Melilla'],
    ['ES-MU','Murcia'],['ES-NA','Navarra'],['ES-O','Asturias'],['ES-OR','Ourense'],['ES-P','Palencia'],
    ['ES-PM','Illes Balears'],['ES-PO','Pontevedra'],['ES-S','Cantabria'],['ES-SA','Salamanca'],['ES-SE','Sevilla'],
    ['ES-SG','Segovia'],['ES-SO','Soria'],['ES-SS','Gipuzkoa'],['ES-T','Tarragona'],['ES-TE','Teruel'],
    ['ES-TF','Santa Cruz de Tenerife'],['ES-TO','Toledo'],['ES-V','Valencia'],['ES-VA','Valladolid'],
    ['ES-VI','Araba/Álava'],['ES-Z','Zaragoza'],['ES-ZA','Zamora']
  ];
  const words = {
    es: {
      authTitle:'Inicia sesión o crea una cuenta',authLead:'Crea una cuenta para publicar anuncios y participar. Tu correo no se muestra en tu perfil.',welcomeTitle:'Bienvenido a AgroDías',welcomeLead:'Entra en tu comunidad de trabajadores y empresas en España.',forgotPassword:'¿Has olvidado tu contraseña?',back:'Volver',resetTitle:'Recuperar contraseña',resetSend:'Enviar enlace',resetSent:'Si el correo es válido, recibirás un enlace para crear una nueva contraseña.',newPassword:'Nueva contraseña',confirmPassword:'Repite la nueva contraseña',updatePassword:'Guardar nueva contraseña',passwordMismatch:'Las contraseñas no coinciden.',passwordUpdated:'Contraseña actualizada. Ya puedes entrar.',passwordHelp:'Usa al menos 8 caracteres para crear o cambiar tu contraseña.',passwordTooShort:'La contraseña nueva debe tener al menos 8 caracteres.',showPassword:'Mostrar',hidePassword:'Ocultar',
      email:'Correo electrónico',password:'Contraseña',signup:'Crear cuenta',signin:'Entrar',signout:'Cerrar sesión',deleteAccount:'Eliminar mi cuenta',markReviewed:'Marcar como revisado',removeReported:'Eliminar contenido denunciado',deleteAccountConfirm:'¿Eliminar tu cuenta y todos tus anuncios, temas y respuestas? Esta acción no se puede deshacer.',accountDeleted:'Tu cuenta y tus datos de comunidad se han eliminado.',
      verify:'Confirma tu correo y vuelve aquí. Después inicia sesión con la misma contraseña que elegiste; no necesitas un código nuevo.',
      profileTitle:'Crea tu perfil',profileLead:'Solo pedimos datos profesionales básicos. No publiques documentos, teléfono ni datos bancarios.',
      account:'Tipo de cuenta',worker:'Trabajador/a',employer:'Empresa o empleador',displayName:'Nombre visible',profession:'Profesión o sector',
      experience:'Años de experiencia',province:'Provincia',municipality:'Municipio',languages:'Idiomas (separados por comas)',bio:'Presentación breve',workerBioLabel:'Sobre mí',employerBioLabel:'Descripción de la empresa',
      available:'Estoy disponible para trabajar',publicProfile:'Permitir que otros usuarios registrados vean mi perfil',saveProfile:'Guardar perfil',
      profilePrivacy:'Tu perfil permanece privado hasta que actives la opción de visibilidad. Las cuentas de empresa y trabajador no están verificadas.',
      unverifiedAccounts:'Los perfiles y las empresas se identifican por lo que declaran sus usuarios; AgroDías todavía no verifica identidades ni ofertas.',
      hello:'Tu comunidad',editProfile:'Editar perfil',listingTitle:'Publicar un anuncio',listingType:'Tipo de anuncio',
      job_search:'Busco trabajo',job_offer:'Ofrezco empleo',housing:'Busco / ofrezco alojamiento',transport:'Transporte compartido',service:'Ofrezco un servicio',
      title:'Título',body:'Descripción',publishListing:'Enviar anuncio a revisión',postTitle:'Abrir una conversación',
      topic:'Tema',rights:'Derechos laborales',companies:'Empresas',housing_transport:'Vivienda y transporte',seasonal_work:'Trabajo de temporada',benefits:'Paro y ayudas',general:'General',
      publishPost:'Enviar tema a revisión',listings:'Anuncios recientes',discussions:'Conversaciones',pending:'Pendiente de revisión',published:'Publicado',
      emptyListings:'Todavía no hay anuncios publicados.',emptyPosts:'Todavía no hay conversaciones publicadas.',
      moderation:'Para proteger a la comunidad, los anuncios y mensajes nuevos quedan pendientes hasta que una persona moderadora los revise.',moderationTitle:'Revisión de publicaciones',publishAction:'Aprobar y publicar',removeAction:'Rechazar',queueEmpty:'No hay publicaciones pendientes.',
      noContact:'No compartas DNI, TIE, pasaporte, nóminas, cuentas bancarias ni teléfonos públicos. No hay chat privado todavía.',
      editOwn:'Editar',deleteOwn:'Eliminar',confirmDeleteOwn:'¿Eliminar este contenido? No se puede deshacer.',saveOwnerEdit:'Guardar',expiresOn:'Vence',expired:'Anuncio caducado',updatedOwn:'Cambios guardados. El contenido sigue pendiente de revisión.',deletedOwn:'Contenido eliminado.',editPromptTitle:'Nuevo título',reply:'Respuesta',comment:'Comentario',comments:'Respuestas',sendComment:'Enviar respuesta',report:'Denunciar',reportPrompt:'Indica brevemente el motivo de la denuncia:',jobReportPrompt:"¿Qué problema tiene este anuncio? Indica brevemente: caducado, sospechoso, datos incorrectos, duplicado u otro (mínimo 5 caracteres).",jobReportLogin:"Inicia sesión para enviar un aviso. Te llevaremos al acceso de tu cuenta.",jobReported:"Aviso enviado. Gracias por ayudar a revisar esta oferta.",jobReportDuplicate:"Ya has avisado sobre esta oferta.",jobReportRateLimit:"Has alcanzado el límite de avisos de ofertas por hoy. Inténtalo más tarde.",jobReportError:"No se pudo enviar el aviso. Inténtalo de nuevo.",jobReportCategory:"Aviso de oferta externa",dismissJobReport:"Descartar aviso",openOriginalJob:"Abrir oferta original",reported:'Denuncia enviada.',cancel:'Cancelar',
      saved:'Guardado correctamente.',sent:'Enviado. Quedará pendiente de revisión.',error:'No se pudo completar la operación. Comprueba los datos e inténtalo de nuevo.',
      accountExists:'Si el correo es válido, recibirás instrucciones para confirmar la cuenta.',statusPending:'Pendiente',member:'Miembro de AgroDías',edit:'Guardar cambios',grantModerator:'Activar mi cuenta de moderador',moderatorGranted:'Permiso de moderador concedido. Actualizando sesión…',vaultTitleAccount:'Mis documentos',vaultLeadAccount:'Guarda tus documentos en tu cuenta y accede desde cualquier dispositivo al iniciar sesión.',vaultPrivacyAccount:'Solo tu cuenta puede verlos. Se guardan en un espacio privado. No guardes aquí contraseñas ni códigos secretos de otros servicios.',vaultChoose:'Seleccionar documentos',vaultUpload:'Guardar documentos',vaultUploading:'Guardando documentos…',vaultSaved:'Documentos guardados en tu cuenta.',vaultPartialSaved:'Algunos documentos se guardaron. La lista se ha actualizado; revisa cuáles faltan e inténtalo de nuevo.',vaultEmpty:'Todavía no has guardado documentos.',vaultError:'No se pudo acceder a tus documentos. Comprueba tu conexión e inténtalo de nuevo.',vaultTooLarge:'Cada documento debe ocupar 10 MB o menos.',vaultLimit:'La caja admite hasta 20 documentos.',vaultType:'Solo se permiten PDF, JPG y PNG.',vaultDownload:'Descargar',vaultDelete:'Eliminar',vaultDeleteConfirm:'¿Eliminar este documento de tu cuenta?',vaultCount:'documentos guardados'
    },
    ar: {
      authTitle:'سجّل الدخول أو أنشئ حساباً',authLead:'أنشئ حساباً لنشر الإعلانات والمشاركة. بريدك الإلكتروني لا يظهر في ملفك.',welcomeTitle:'مرحباً بك في AgroDías',welcomeLead:'مجتمع العمال والشركات في إسبانيا.',forgotPassword:'نسيت كلمة المرور؟',back:'رجوع',resetTitle:'استعادة كلمة المرور',resetSend:'إرسال الرابط',resetSent:'إذا كان البريد صحيحاً، ستصلك رسالة برابط لإنشاء كلمة مرور جديدة.',newPassword:'كلمة المرور الجديدة',confirmPassword:'أعد كتابة كلمة المرور الجديدة',updatePassword:'حفظ كلمة المرور الجديدة',passwordMismatch:'كلمتا المرور غير متطابقتين.',passwordUpdated:'تم تغيير كلمة المرور. يمكنك الآن الدخول.',passwordHelp:'استخدم 8 أحرف على الأقل لإنشاء كلمة المرور أو تغييرها.',passwordTooShort:'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.',showPassword:'إظهار',hidePassword:'إخفاء',
      email:'البريد الإلكتروني',password:'كلمة المرور',signup:'إنشاء حساب',signin:'دخول',signout:'تسجيل الخروج',deleteAccount:'حذف حسابي',markReviewed:'وضع علامة تمت المراجعة',removeReported:'حذف المحتوى المُبلّغ عنه',deleteAccountConfirm:'هل تريد حذف حسابك وجميع إعلاناتك ومواضيعك وردودك؟ لا يمكن التراجع عن ذلك.',accountDeleted:'تم حذف حسابك وبيانات المجتمع.',
      verify:'أكّد حسابك من بريدك ثم ارجع إلى هنا. سجّل الدخول بكلمة المرور نفسها التي اخترتها؛ لا تحتاج إلى رمز جديد.',
      profileTitle:'أنشئ ملفك المهني',profileLead:'نطلب معلومات مهنية أساسية فقط. لا تنشر وثائقك أو هاتفك أو بياناتك البنكية.',
      account:'نوع الحساب',worker:'عامل/ة',employer:'شركة أو مشغّل',displayName:'الاسم الظاهر',profession:'المهنة أو القطاع',
      experience:'سنوات الخبرة',province:'المقاطعة',municipality:'البلدية',languages:'اللغات (افصل بينها بفواصل)',bio:'نبذة قصيرة',workerBioLabel:'نبذة عني',employerBioLabel:'وصف الشركة أو النشاط',
      available:'أنا متاح للعمل',publicProfile:'السماح للمستخدمين المسجلين برؤية ملفي',saveProfile:'حفظ الملف',
      profilePrivacy:'يبقى ملفك خاصاً حتى تفعيل خيار الظهور. حسابات العمال والشركات غير موثّقة.',
      unverifiedAccounts:'المعلومات والشركات يصرّح بها أصحاب الحسابات؛ AgroDías لا يتحقق حالياً من الهوية أو صحة عروض العمل.',
      hello:'مجتمعك',editProfile:'تعديل الملف',listingTitle:'نشر إعلان',listingType:'نوع الإعلان',
      job_search:'أبحث عن عمل',job_offer:'أعرض وظيفة',housing:'أبحث عن سكن / أعرض سكناً',transport:'النقل المشترك',service:'أعرض خدمة',
      title:'العنوان',body:'التفاصيل',publishListing:'إرسال الإعلان للمراجعة',postTitle:'فتح نقاش',
      topic:'الموضوع',rights:'حقوق العمل',companies:'الشركات',housing_transport:'السكن والنقل',seasonal_work:'العمل الموسمي',benefits:'البطالة والمساعدات',general:'عام',
      publishPost:'إرسال الموضوع للمراجعة',listings:'أحدث الإعلانات',discussions:'النقاشات',pending:'بانتظار المراجعة',published:'منشور',
      emptyListings:'لا توجد إعلانات منشورة بعد.',emptyPosts:'لا توجد نقاشات منشورة بعد.',
      moderation:'لحماية المجتمع، تبقى الإعلانات والمواضيع الجديدة معلّقة حتى يراجعها مشرف.',moderationTitle:'مراجعة المنشورات',publishAction:'الموافقة والنشر',removeAction:'رفض',queueEmpty:'لا توجد منشورات بانتظار المراجعة.',
      noContact:'لا تنشر رقم الهوية أو TIE أو جواز السفر أو كشوف الأجر أو الحساب البنكي أو رقم الهاتف علناً. لا توجد رسائل خاصة حالياً.',
      editOwn:'تعديل',deleteOwn:'حذف',confirmDeleteOwn:'هل تريد حذف هذا المحتوى؟ لا يمكن التراجع عن ذلك.',saveOwnerEdit:'حفظ',expiresOn:'ينتهي في',expired:'إعلان منتهي الصلاحية',updatedOwn:'تم حفظ التعديلات. سيبقى المحتوى قيد المراجعة.',deletedOwn:'تم حذف المحتوى.',editPromptTitle:'العنوان الجديد',reply:'رد',comment:'تعليق',comments:'الردود',sendComment:'إرسال الرد',report:'تبليغ',reportPrompt:'اكتب سبب التبليغ باختصار:',jobReportPrompt:"ما المشكلة في هذا الإعلان؟ اكتب باختصار: منتهي، مشبوه، معلومات خاطئة، مكرر، أو سبب آخر (5 أحرف على الأقل).",jobReportLogin:"سجّل الدخول لإرسال البلاغ. سنفتح لك صفحة الدخول إلى حسابك.",jobReported:"تم إرسال البلاغ. شكراً لمساعدتنا في مراجعة العرض.",jobReportDuplicate:"سبق أن أبلغت عن هذا العرض.",jobReportRateLimit:"وصلت إلى الحد اليومي للبلاغات. حاول لاحقاً.",jobReportError:"تعذر إرسال البلاغ. حاول مرة أخرى.",jobReportCategory:"بلاغ عن عرض خارجي",dismissJobReport:"تجاهل البلاغ",openOriginalJob:"فتح الإعلان الأصلي",reported:'تم إرسال التبليغ.',cancel:'إلغاء',
      saved:'تم الحفظ بنجاح.',sent:'تم الإرسال، وسيبقى قيد المراجعة.',error:'تعذّر إكمال العملية. تحقق من البيانات وحاول مجدداً.',
      accountExists:'إذا كان البريد صحيحاً، ستصلك تعليمات تأكيد الحساب.',statusPending:'قيد المراجعة',member:'عضو في AgroDías',edit:'حفظ التعديلات',grantModerator:'تفعيل صلاحية مشرف المجتمع',moderatorGranted:'تم منح صلاحية المشرف. جارٍ تحديث الجلسة…',vaultTitleAccount:'وثائقي',vaultLeadAccount:'احفظ وثائقك في حسابك وافتحها من أي جهاز بعد تسجيل الدخول.',vaultPrivacyAccount:'لا يطّلع عليها إلا حسابك. تُحفظ في مساحة خاصة. لا تحفظ هنا كلمات مرور أو رموزاً سرية لخدمات أخرى.',vaultChoose:'اختيار الوثائق',vaultUpload:'حفظ الوثائق',vaultUploading:'جارٍ حفظ الوثائق…',vaultSaved:'تم حفظ الوثائق في حسابك.',vaultPartialSaved:'حُفظت بعض الوثائق فقط. حدّثنا القائمة؛ راجع ما ينقص ثم أعد المحاولة.',vaultEmpty:'لم تحفظ أي وثائق بعد.',vaultError:'تعذّر الوصول إلى وثائقك. تحقق من الاتصال وحاول مجدداً.',vaultTooLarge:'يجب ألا يتجاوز حجم كل وثيقة 10 ميغابايت.',vaultLimit:'تستوعب الخزنة 20 وثيقة كحد أقصى.',vaultType:'يُسمح فقط بملفات PDF وJPG وPNG.',vaultDownload:'تنزيل',vaultDelete:'حذف',vaultDeleteConfirm:'هل تريد حذف هذه الوثيقة من حسابك؟',vaultCount:'وثائق محفوظة'
    },
    en: {
      authTitle:'Sign in or create an account',authLead:'Create an account to post listings and take part. Your email is never shown on your profile.',welcomeTitle:'Welcome to AgroDías',welcomeLead:'A community for workers and employers across Spain.',forgotPassword:'Forgot your password?',back:'Back',resetTitle:'Reset password',resetSend:'Send link',resetSent:'If the email is valid, you will receive a link to create a new password.',newPassword:'New password',confirmPassword:'Confirm new password',updatePassword:'Save new password',passwordMismatch:'The passwords do not match.',passwordUpdated:'Your password has been updated. You can now sign in.',passwordHelp:'Use at least 8 characters when creating or changing your password.',passwordTooShort:'Your new password must be at least 8 characters.',showPassword:'Show',hidePassword:'Hide',
      email:'Email address',password:'Password',signup:'Create account',signin:'Sign in',signout:'Sign out',deleteAccount:'Delete my account',markReviewed:'Mark reviewed',removeReported:'Remove reported content',deleteAccountConfirm:'Delete your account and all your listings, posts and replies? This cannot be undone.',accountDeleted:'Your account and community data have been deleted.',
      verify:'Confirm your account by email, then return here and sign in with the same password you chose; you do not need a new code.',
      profileTitle:'Create your profile',profileLead:'We only ask for basic work information. Do not post documents, phone numbers or bank details.',
      account:'Account type',worker:'Worker',employer:'Company or employer',displayName:'Display name',profession:'Profession or sector',
      experience:'Years of experience',province:'Province',municipality:'Town',languages:'Languages (comma-separated)',bio:'Short introduction',workerBioLabel:'About me',employerBioLabel:'Company description',
      available:'I am available for work',publicProfile:'Let other signed-in users view my profile',saveProfile:'Save profile',
      profilePrivacy:'Your profile stays private until you opt in to visibility. Worker and employer accounts are not verified.',
      unverifiedAccounts:'Profiles and employers are self-declared; AgroDías does not currently verify identities or job offers.',
      hello:'Your community',editProfile:'Edit profile',listingTitle:'Post a listing',listingType:'Listing type',
      job_search:'Looking for work',job_offer:'Offering a job',housing:'Housing',transport:'Shared transport',service:'Offering a service',
      title:'Title',body:'Description',publishListing:'Submit listing for review',postTitle:'Start a discussion',
      topic:'Topic',rights:'Workers’ rights',companies:'Employers',housing_transport:'Housing and transport',seasonal_work:'Seasonal work',benefits:'Unemployment and benefits',general:'General',
      publishPost:'Submit topic for review',listings:'Recent listings',discussions:'Discussions',pending:'Awaiting review',published:'Published',
      emptyListings:'No published listings yet.',emptyPosts:'No published discussions yet.',
      moderation:'To protect the community, new listings and posts stay pending until a moderator reviews them.',moderationTitle:'Moderation queue',publishAction:'Approve and publish',removeAction:'Reject',queueEmpty:'No content is waiting for review.',
      noContact:'Do not post ID, TIE, passport, payslips, bank details or public phone numbers. Private messaging is not available yet.',
      editOwn:'Edit',deleteOwn:'Delete',confirmDeleteOwn:'Delete this content? This cannot be undone.',saveOwnerEdit:'Save',expiresOn:'Expires',expired:'Expired listing',updatedOwn:'Changes saved. The content remains pending review.',deletedOwn:'Content deleted.',editPromptTitle:'New title',reply:'Reply',comment:'Comment',comments:'Replies',sendComment:'Send reply',report:'Report',reportPrompt:'Briefly explain why you are reporting this:',jobReportPrompt:"What is wrong with this listing? Briefly say: expired, suspicious, incorrect details, duplicate, or other (at least 5 characters).",jobReportLogin:"Sign in to submit a report. We will open your account sign-in.",jobReported:"Report sent. Thank you for helping us review this listing.",jobReportDuplicate:"You have already reported this listing.",jobReportRateLimit:"You have reached today's job-report limit. Please try later.",jobReportError:"The report could not be sent. Please try again.",jobReportCategory:"External job report",dismissJobReport:"Dismiss report",openOriginalJob:"Open original listing",reported:'Report submitted.',cancel:'Cancel',
      saved:'Saved successfully.',sent:'Submitted. It will remain pending review.',error:'The action could not be completed. Check your details and try again.',
      accountExists:'If the email is valid, you will receive instructions to confirm your account.',statusPending:'Pending review',member:'AgroDías member',edit:'Save changes',grantModerator:'Activate my moderator account',moderatorGranted:'Moderator permission granted. Refreshing session…',vaultTitleAccount:'My documents',vaultLeadAccount:'Save documents to your account and open them on any device after signing in.',vaultPrivacyAccount:'Only your account can access them. They are stored in private account storage. Do not store passwords or secret codes for other services here.',vaultChoose:'Choose documents',vaultUpload:'Save documents',vaultUploading:'Saving documents…',vaultSaved:'Documents saved to your account.',vaultPartialSaved:'Some documents were saved. The list has been refreshed; check which ones are missing and try again.',vaultEmpty:'You have not saved any documents yet.',vaultError:'Your documents could not be accessed. Check your connection and try again.',vaultTooLarge:'Each document must be 10 MB or smaller.',vaultLimit:'The vault supports up to 20 documents.',vaultType:'Only PDF, JPG and PNG files are allowed.',vaultDownload:'Download',vaultDelete:'Delete',vaultDeleteConfirm:'Delete this document from your account?',vaultCount:'documents saved'
    },
    fr: {
      authTitle:'Rejoindre la communauté',authLead:'Créez un compte pour publier des annonces et participer. Votre e-mail reste privé.',welcomeTitle:'Bienvenue sur AgroDías',welcomeLead:'Une communauté de travailleurs et d’employeurs dans toute l’Espagne.',forgotPassword:'Mot de passe oublié ?',back:'Retour',resetTitle:'Récupérer le mot de passe',resetSend:'Envoyer le lien',resetSent:'Si l’adresse est valide, vous recevrez un lien pour créer un nouveau mot de passe.',newPassword:'Nouveau mot de passe',confirmPassword:'Confirmer le nouveau mot de passe',updatePassword:'Enregistrer le nouveau mot de passe',passwordMismatch:'Les mots de passe ne correspondent pas.',passwordUpdated:'Votre mot de passe a été modifié. Vous pouvez vous connecter.',passwordHelp:'Utilisez au moins 8 caractères pour créer ou modifier votre mot de passe.',passwordTooShort:'Le nouveau mot de passe doit comporter au moins 8 caractères.',showPassword:'Afficher',hidePassword:'Masquer',
      email:'Adresse e-mail',password:'Mot de passe',signup:'Créer un compte',signin:'Se connecter',signout:'Se déconnecter',deleteAccount:'Supprimer mon compte',markReviewed:'Marquer comme vérifié',removeReported:'Supprimer le contenu signalé',deleteAccountConfirm:'Supprimer votre compte, vos annonces, vos sujets et vos réponses ? Cette action est irréversible.',accountDeleted:'Votre compte et vos données communautaires ont été supprimés.',
      verify:'Confirmez votre compte par e-mail, puis revenez ici et connectez-vous avec le même mot de passe ; aucun nouveau code n’est nécessaire.',
      profileTitle:'Créer votre profil',profileLead:'Nous demandons uniquement des informations professionnelles de base. Ne publiez aucun document, téléphone ou donnée bancaire.',
      account:'Type de compte',worker:'Travailleur/euse',employer:'Entreprise ou employeur',displayName:'Nom affiché',profession:'Métier ou secteur',
      experience:'Années d’expérience',province:'Province',municipality:'Commune',languages:'Langues (séparées par des virgules)',bio:'Courte présentation',workerBioLabel:'À propos de moi',employerBioLabel:'Description de l’entreprise',
      available:'Je suis disponible pour travailler',publicProfile:'Autoriser les utilisateurs connectés à voir mon profil',saveProfile:'Enregistrer le profil',
      profilePrivacy:'Votre profil reste privé jusqu’à l’activation de sa visibilité. Les comptes travailleurs et entreprises ne sont pas vérifiés.',
      unverifiedAccounts:'Les profils et les entreprises sont déclarés par leurs utilisateurs ; AgroDías ne vérifie pas encore les identités ni les offres.',
      hello:'Votre communauté',editProfile:'Modifier le profil',listingTitle:'Publier une annonce',listingType:'Type d’annonce',
      job_search:'Je cherche un emploi',job_offer:'Je propose un emploi',housing:'Logement',transport:'Transport partagé',service:'Je propose un service',
      title:'Titre',body:'Description',publishListing:'Envoyer l’annonce pour vérification',postTitle:'Lancer une discussion',
      topic:'Sujet',rights:'Droits du travail',companies:'Entreprises',housing_transport:'Logement et transport',seasonal_work:'Travail saisonnier',benefits:'Chômage et aides',general:'Général',
      publishPost:'Envoyer le sujet pour vérification',listings:'Annonces récentes',discussions:'Discussions',pending:'En attente de vérification',published:'Publié',
      emptyListings:'Aucune annonce publiée pour le moment.',emptyPosts:'Aucune discussion publiée pour le moment.',
      moderation:'Pour protéger la communauté, les nouvelles annonces et discussions restent en attente jusqu’à leur vérification.',moderationTitle:'File de modération',publishAction:'Approuver et publier',removeAction:'Rejeter',queueEmpty:'Aucun contenu en attente.',
      noContact:'Ne publiez pas de DNI, TIE, passeport, fiches de paie, coordonnées bancaires ni numéro de téléphone public. La messagerie privée n’est pas encore disponible.',
      editOwn:'Modifier',deleteOwn:'Supprimer',confirmDeleteOwn:'Supprimer ce contenu ? Cette action est irréversible.',saveOwnerEdit:'Enregistrer',expiresOn:'Expire le',expired:'Annonce expirée',updatedOwn:'Modifications enregistrées. Le contenu reste en attente de vérification.',deletedOwn:'Contenu supprimé.',editPromptTitle:'Nouveau titre',reply:'Réponse',comment:'Commentaire',comments:'Réponses',sendComment:'Envoyer la réponse',report:'Signaler',reportPrompt:'Expliquez brièvement le motif du signalement :',jobReportPrompt:"Quel est le problème avec cette offre ? Indiquez brièvement : expirée, suspecte, informations incorrectes, doublon ou autre (5 caractères minimum).",jobReportLogin:"Connectez-vous pour envoyer un signalement. Nous allons ouvrir la connexion à votre compte.",jobReported:"Signalement envoyé. Merci de nous aider à vérifier cette offre.",jobReportDuplicate:"Vous avez déjà signalé cette offre.",jobReportRateLimit:"Vous avez atteint la limite quotidienne de signalements. Réessayez plus tard.",jobReportError:"Le signalement n’a pas pu être envoyé. Réessayez.",jobReportCategory:"Signalement d’une offre externe",dismissJobReport:"Ignorer le signalement",openOriginalJob:"Ouvrir l’offre originale",reported:'Signalement envoyé.',cancel:'Annuler',
      saved:'Enregistré.',sent:'Envoyé. Le contenu reste en attente de vérification.',error:'Impossible de terminer l’opération. Vérifiez les informations et réessayez.',
      accountExists:'Si l’adresse est valide, vous recevrez les instructions de confirmation.',statusPending:'En attente',member:'Membre AgroDías',edit:'Enregistrer les modifications',grantModerator:'Activer mon compte de modérateur',moderatorGranted:'Autorisation de modérateur accordée. Actualisation de la session…',vaultTitleAccount:'Mes documents',vaultLeadAccount:'Enregistrez vos documents dans votre compte et retrouvez-les sur tout appareil après connexion.',vaultPrivacyAccount:'Seul votre compte peut y accéder. Ils sont stockés dans un espace privé. N’y enregistrez pas de mots de passe ni de codes secrets d’autres services.',vaultChoose:'Choisir des documents',vaultUpload:'Enregistrer les documents',vaultUploading:'Enregistrement des documents…',vaultSaved:'Documents enregistrés dans votre compte.',vaultPartialSaved:'Certains documents ont été enregistrés. La liste a été actualisée ; vérifiez ceux qui manquent puis réessayez.',vaultEmpty:'Vous n’avez encore enregistré aucun document.',vaultError:'Impossible d’accéder à vos documents. Vérifiez votre connexion et réessayez.',vaultTooLarge:'Chaque document doit faire 10 Mo ou moins.',vaultLimit:'Le coffre accepte jusqu’à 20 documents.',vaultType:'Seuls les fichiers PDF, JPG et PNG sont autorisés.',vaultDownload:'Télécharger',vaultDelete:'Supprimer',vaultDeleteConfirm:'Supprimer ce document de votre compte ?',vaultCount:'documents enregistrés'
    }
  };
  let user = null, profile = null, statusText = '', statusError = false, loading = false;
  const lang = () => document.getElementById('language')?.value || 'es';
  const t = key => (words[lang()] || words.es)[key] || words.es[key] || key;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const provinceOptions = selected => '<option value="">—</option>' + provinces.map(p => '<option value="'+p[0]+'" '+(selected===p[0]?'selected':'')+'>'+esc(p[1])+'</option>').join('');
  const setStatus = (message, error=false) => { statusText=message; statusError=error; const el=root.querySelector('.community-status'); if(el){el.textContent=message;el.classList.toggle('error',error);el.hidden=!message;} };
  const errorMessage = error => { console.error('AgroDias community:', error); return t('error'); };

  let authView = 'welcome';
  let entryView = 'login';
  let entryMessage = '';
  function syncHeaderAccount(){
    const login=document.getElementById('headerLogin');
    const signup=document.getElementById('headerSignup');
    const profile=document.getElementById('headerProfile');
    if(login)login.hidden=!!user;
    if(signup)signup.hidden=!!user;
    if(profile)profile.hidden=!user;
  }
  function showHeaderAccount(view){
    document.querySelector('[data-nav="home"]')?.click();
    setTimeout(()=>{renderEntry(view);entryRoot?.scrollIntoView({behavior:'smooth',block:'center'});},0);
  }
  document.getElementById('headerLogin')?.addEventListener('click',()=>showHeaderAccount('login'));
  document.getElementById('headerSignup')?.addEventListener('click',()=>showHeaderAccount('signup'));
  document.getElementById('headerProfile')?.addEventListener('click',()=>openCommunity('welcome'));

  function renderEntry(view=entryView) {
    if (!entryRoot) return;
    entryView = view;
    syncHeaderAccount();
    const copy = {
      es:{title:'Tu cuenta AgroDías',lead:'Entra para guardar tu información y acceder a tu espacio personal.',name:'Nombre visible',guest:'También puedes seguir navegando sin registrarte.',forgot:'¿Has olvidado tu contraseña?',signed:'Has iniciado sesión como',open:'Abrir mi cuenta',emailBlocked:'El servicio gratuito de correo de Supabase todavía no permite enviar confirmaciones a todas las direcciones. Para abrir el registro al público tendremos que conectar un remitente verificado.'},
      ar:{title:'حسابك في AgroDías',lead:'سجّل الدخول لحفظ معلوماتك والوصول إلى مساحتك الشخصية.',name:'الاسم الظاهر',guest:'يمكنك أيضاً مواصلة التصفح دون إنشاء حساب.',forgot:'هل نسيت كلمة المرور؟',signed:'لقد سجلت الدخول باسم',open:'افتح حسابي',emailBlocked:'خدمة البريد المجانية في Supabase لا تسمح حالياً بإرسال رسائل التأكيد إلى جميع العناوين. قبل فتح التسجيل للجميع، يجب ربط مرسل بريد موثّق.'},
      en:{title:'Your AgroDías account',lead:'Sign in to save your information and access your personal space.',name:'Display name',guest:'You can also keep browsing without an account.',forgot:'Forgot your password?',signed:'You are signed in as',open:'Open my account',emailBlocked:'Supabase’s free email service cannot yet send confirmations to every address. A verified sender must be connected before public registration opens.'},
      fr:{title:'Votre compte AgroDías',lead:'Connectez-vous pour enregistrer vos informations et accéder à votre espace personnel.',name:'Nom affiché',guest:'Vous pouvez aussi continuer à naviguer sans compte.',forgot:'Mot de passe oublié ?',signed:'Vous êtes connecté en tant que',open:'Ouvrir mon compte',emailBlocked:'Le service e-mail gratuit de Supabase ne peut pas encore envoyer de confirmations à toutes les adresses. Un expéditeur vérifié devra être connecté avant l’ouverture publique des inscriptions.'}
    };
    const c=copy[lang()]||copy.es;
    if (user) {
      entryRoot.innerHTML='<section class="community-entry community-entry-signed"><div><strong>'+esc(c.title)+'</strong><p>'+esc(c.signed)+' <b>'+esc(user.user_metadata?.display_name||user.email||'')+'</b></p></div><button class="btn primary" type="button" id="communityEntryOpen">'+esc(c.open)+'</button></section>';
      entryRoot.querySelector('#communityEntryOpen')?.addEventListener('click',()=>openCommunity('welcome'));
      return;
    }
    const signup=view==='signup';
    const name=signup?'<div class="community-field community-entry-name-field"><label for="communityEntryName">'+esc(c.name)+'</label><input id="communityEntryName" name="display_name" autocomplete="name" minlength="2" maxlength="60" required></div>':'';
    const passwordMin='8';
    entryRoot.innerHTML='<section class="community-entry"><div class="community-entry-intro"><span class="community-auth-mark" aria-hidden="true">A</span><div><h2>'+esc(c.title)+'</h2><p>'+esc(c.lead)+'</p><small>'+esc(c.guest)+'</small></div></div><div class="community-entry-main"><div class="community-entry-tabs"><button type="button" data-entry-view="login" class="'+(!signup?'active':'')+'">'+esc(t('signin'))+'</button><button type="button" data-entry-view="signup" class="'+(signup?'active':'')+'">'+esc(t('signup'))+'</button></div><form id="communityEntryForm" class="community-entry-form">'+name+'<div class="community-field"><label for="communityEntryEmail">'+esc(t('email'))+'</label><input id="communityEntryEmail" type="email" autocomplete="email" maxlength="254" required></div><div class="community-field"><label for="communityEntryPassword">'+esc(t('password'))+'</label><div class="community-password-row"><input id="communityEntryPassword" type="password" autocomplete="'+(signup?'new-password':'current-password')+'" minlength="'+passwordMin+'" maxlength="128" required><button class="community-password-toggle" type="button" data-password-toggle="communityEntryPassword" aria-pressed="false">'+esc(t('showPassword'))+'</button></div>'+(signup?'<p class="community-password-help">'+esc(t('passwordHelp'))+'</p>':'')+'</div><button class="btn primary" type="submit">'+esc(signup?t('signup'):t('signin'))+'</button></form><button class="community-auth-link" id="communityEntryForgot" type="button">'+esc(c.forgot)+'</button><div class="community-status" id="communityEntryStatus" role="status" aria-live="polite" '+(entryMessage?'':'hidden')+'>'+esc(entryMessage)+'</div></div></section>';
    entryRoot.querySelectorAll('[data-entry-view]').forEach(button=>button.addEventListener('click',()=>{entryMessage='';renderEntry(button.dataset.entryView);}));
    entryRoot.querySelectorAll('[data-password-toggle]').forEach(toggle=>toggle.addEventListener('click',()=>{const input=entryRoot.querySelector('#'+toggle.dataset.passwordToggle);if(!input)return;const reveal=input.type==='password';input.type=reveal?'text':'password';toggle.setAttribute('aria-pressed',String(reveal));toggle.textContent=reveal?t('hidePassword'):t('showPassword');}));
    entryRoot.querySelector('#communityEntryForgot')?.addEventListener('click',()=>openCommunity('reset'));
    entryRoot.querySelector('#communityEntryForm')?.addEventListener('submit',async event=>{
      event.preventDefault();
      const email=entryRoot.querySelector('#communityEntryEmail').value.trim();
      const password=entryRoot.querySelector('#communityEntryPassword').value;
      const displayName=entryRoot.querySelector('#communityEntryName')?.value.trim()||'';
      const submit=event.submitter||entryRoot.querySelector('button[type="submit"]');
      if(submit)submit.disabled=true;
      try{
        if(signup){
          if(displayName.length<2)throw new Error(t('error'));
          if(password.length<8)throw new Error(t('passwordTooShort'));
          const {data,error}=await supabase.auth.signUp({email,password,options:{data:{display_name:displayName,preferred_language:lang()},emailRedirectTo:window.location.origin+'/?auth=signup'}});
          if(error)throw error;
          if(data.session){user=data.user;await savePreferredLanguage();entryMessage='';renderEntry();openCommunity('welcome');await loadProfile();}
          else{entryMessage=t('verify');renderEntry('login');}
        }else{
          const {data,error}=await supabase.auth.signInWithPassword({email,password});
          if(error)throw error;
          user=data.user;entryMessage='';renderEntry();openCommunity('welcome');await loadProfile();
        }
      }catch(error){
        const message=String(error?.message||'').toLowerCase().includes('email address not authorized')?c.emailBlocked:
          error?.message===t('passwordTooShort')?t('passwordTooShort'):t('error');
        entryMessage=message;
        renderEntry(view);
      }finally{
        const active=entryRoot.querySelector('#communityEntryForm button[type="submit"]');
        if(active)active.disabled=false;
      }
    });
  }

  async function savePreferredLanguage() {
    if(!user?.id)return;
    const metadata={...(user.user_metadata||{}),preferred_language:lang()};
    const {data,error}=await supabase.auth.updateUser({data:metadata});
    if(error){console.warn('AgroDias: could not update preferred email language',error);return;}
    if(data?.user)user=data.user;
  }

  function openCommunity(view='welcome') {
    document.querySelector('[data-nav="community"]')?.click();
    setTimeout(()=>renderAuth(view),0);
  }

  function ensureAccountHomeButton(){
    if(!root)return;
    let button=root.querySelector('#communityAccountHome');
    if(!button){
      button=document.createElement('button');
      button.id='communityAccountHome';
      button.type='button';
      button.className='community-account-home';
      button.innerHTML='<span aria-hidden="true">⌂</span><span class="community-account-home-label"></span>';
      root.prepend(button);
      button.addEventListener('click',()=>{
        // Navigate to the public home page without touching the Supabase session.
        window.showAgroPage?.('home');
        window.scrollTo({top:0,behavior:'auto'});
      });
    }
    const labels={es:'Inicio',ar:'الرئيسية',en:'Home',fr:'Accueil'};
    button.querySelector('.community-account-home-label').textContent=labels[lang()]||labels.es;
    button.setAttribute('aria-label',labels[lang()]||labels.es);
    button.title=labels[lang()]||labels.es;
  }

  function renderAuth(view='welcome') {
    // Once recovery starts, no ordinary auth render may replace the password form.
    if(recoveryRequested && view!=='update-password') view='update-password';
    authView=view;
    const heading=view==='welcome'?t('welcomeTitle'):view==='login'?t('signin'):view==='signup'?t('signup'):view==='reset'?t('resetTitle'):t('updatePassword');
    const lead=view==='welcome'?t('welcomeLead'):view==='login'?t('authLead'):view==='signup'?t('profileLead'):view==='reset'?t('forgotPassword'):t('newPassword');
    const backButton='<button class="btn outline" type="button" id="communityAuthBack">'+t('back')+'</button>';
    if(view==='welcome'){
      root.innerHTML='<div class="community-shell community-auth-shell"><section class="community-card community-auth-card"><div class="community-auth-mark" aria-hidden="true">A</div><h2>'+heading+'</h2><p class="community-muted">'+lead+'</p><div class="community-auth-actions"><button class="btn primary" type="button" data-auth-view="login">'+t('signin')+'</button><button class="btn outline" type="button" data-auth-view="signup">'+t('signup')+'</button></div></section><div class="community-disclaimer">'+t('noContact')+'</div><div class="community-status" role="status" aria-live="polite" '+(statusText?'':'hidden')+'>'+esc(statusText)+'</div></div>';
      ensureAccountHomeButton();
      root.querySelectorAll('[data-auth-view]').forEach(button=>button.addEventListener('click',()=>{statusText='';renderAuth(button.dataset.authView);}));
      return;
    }
    const emailField='<div class="community-field full"><label for="communityEmail">'+t('email')+'</label><input id="communityEmail" name="email" type="email" autocomplete="email" required maxlength="254"></div>';
    const passwordField='<div class="community-field full"><label for="communityPassword">'+t('password')+'</label><div class="community-password-row"><input id="communityPassword" name="password" type="password" autocomplete="'+(view==='login'?'current-password':'new-password')+'" minlength="8" required maxlength="128"><button class="community-password-toggle" type="button" data-password-toggle="communityPassword" aria-pressed="false">'+t('showPassword')+'</button></div>'+(view==='signup'?'<p class="community-password-help">'+t('passwordHelp')+'</p>':'')+'</div>';
    let fields=emailField;
    if(view==='login'||view==='signup') fields+=passwordField;
    if(view==='update-password') fields='<div class="community-field full"><label for="communityNewPassword">'+t('newPassword')+'</label><div class="community-password-row"><input id="communityNewPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><button class="community-password-toggle" type="button" data-password-toggle="communityNewPassword" aria-pressed="false">'+t('showPassword')+'</button></div><p class="community-password-help">'+t('passwordHelp')+'</p></div><div class="community-field full"><label for="communityConfirmPassword">'+t('confirmPassword')+'</label><div class="community-password-row"><input id="communityConfirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><button class="community-password-toggle" type="button" data-password-toggle="communityConfirmPassword" aria-pressed="false">'+t('showPassword')+'</button></div></div>';
    const submitLabel=view==='login'?t('signin'):view==='signup'?t('signup'):view==='reset'?t('resetSend'):t('updatePassword');
    root.innerHTML='<div class="community-shell community-auth-shell"><section class="community-card community-auth-card"><h2>'+heading+'</h2><p class="community-muted">'+lead+'</p><form id="communityAuthForm" class="community-grid">'+fields+'<div class="community-actions full"><button class="btn primary" type="submit">'+submitLabel+'</button>'+((view==='update-password')?'':backButton)+'</div></form>'+(view==='login'?'<button class="community-auth-link" type="button" id="communityForgotPassword">'+t('forgotPassword')+'</button>':'')+'<div class="community-status" role="status" aria-live="polite" '+(statusText?'':'hidden')+'>'+esc(statusText)+'</div></section></div>';
    ensureAccountHomeButton();
    root.querySelector('#communityAuthForm').addEventListener('submit',async event=>{
      event.preventDefault();
      const email=root.querySelector('#communityEmail')?.value.trim();
      const password=root.querySelector('#communityPassword')?.value;
      const button=event.submitter||root.querySelector('button[type="submit"]');
      if(button)button.disabled=true;
      try{
        if(view==='login'||view==='signup'){
          if(!password||password.length<8)throw new Error(view==='signup'?t('passwordTooShort'):t('error'));
          if(view==='signup'){
            const {data,error}=await supabase.auth.signUp({email,password,options:{data:{preferred_language:lang()},emailRedirectTo:window.location.origin+'/?auth=signup'}});
            if(error)throw error;
            if(data.session){user=data.user;await savePreferredLanguage();authView='welcome';await loadProfile();}
            else{statusText=t('verify');renderAuth('login');setStatus(t('verify'));}
          }else{
            const {data,error}=await supabase.auth.signInWithPassword({email,password});
            if(error)throw error;
            user=data.user;authView='welcome';await loadProfile();
          }
        }else if(view==='reset'){
          const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:'https://agrodias.es/?auth=recovery'});
          if(error)throw error;
          setStatus(t('resetSent'));
        }else if(view==='update-password'){
          const next=root.querySelector('#communityNewPassword').value;
          const confirm=root.querySelector('#communityConfirmPassword').value;
          if(next.length<8)throw new Error(t('passwordTooShort'));
          if(next!==confirm)throw new Error(t('passwordMismatch'));
          const {error}=await supabase.auth.updateUser({password:next});
          if(error)throw error;
          recoveryRequested=false;
          const cleanUrl=new URL(window.location.href);
          cleanUrl.searchParams.delete('auth');
          window.history.replaceState(window.history.state,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
          authView='welcome';
          await loadProfile();
          setStatus(t('passwordUpdated'));
        }
      }catch(error){renderAuth(view);setStatus([t('passwordMismatch'),t('passwordTooShort')].includes(error.message)?error.message:errorMessage(error),true);}
      finally{const active=root.querySelector('#communityAuthForm button[type="submit"]');if(active)active.disabled=false;}
    });
    root.querySelectorAll('[data-password-toggle]').forEach(toggle=>toggle.addEventListener('click',()=>{const input=root.querySelector('#'+toggle.dataset.passwordToggle);if(!input)return;const reveal=input.type==='password';input.type=reveal?'text':'password';toggle.setAttribute('aria-pressed',String(reveal));toggle.textContent=reveal?t('hidePassword'):t('showPassword');}));
    const back=root.querySelector('#communityAuthBack');
    if(back)back.addEventListener('click',()=>{statusText='';renderAuth('welcome');});
    const forgot=root.querySelector('#communityForgotPassword');
    if(forgot)forgot.addEventListener('click',()=>{statusText='';renderAuth('reset');});
  }

  function renderProfileForm() {
    const p=profile||{};
    root.innerHTML = '<div class="community-shell"><section class="community-card"><h2>'+t('profileTitle')+'</h2><p class="community-muted">'+t('profileLead')+'</p><form id="communityProfileForm" class="community-grid"><div class="community-field"><label for="communityType">'+t('account')+'</label><select id="communityType" required><option value="worker" '+(p.account_type!=='employer'?'selected':'')+'>'+t('worker')+'</option><option value="employer" '+(p.account_type==='employer'?'selected':'')+'>'+t('employer')+'</option></select></div><div class="community-field"><label for="communityDisplay">'+t('displayName')+'</label><input id="communityDisplay" required minlength="2" maxlength="60" value="'+esc(p.display_name||user?.user_metadata?.display_name||'')+'"></div><div class="community-field"><label for="communityProfession">'+t('profession')+'</label><input id="communityProfession" maxlength="80" value="'+esc(p.profession||'')+'"></div><div class="community-field" id="communityExperienceField"><label for="communityExperience">'+t('experience')+'</label><input id="communityExperience" type="number" min="0" max="60" value="'+esc(p.experience_years??'')+'"></div><div class="community-field"><label for="communityProvince">'+t('province')+'</label><select id="communityProvince">'+provinceOptions(p.province_code)+'</select></div><div class="community-field"><label for="communityMunicipality">'+t('municipality')+'</label><input id="communityMunicipality" maxlength="80" value="'+esc(p.municipality||'')+'"></div><div class="community-field full"><label for="communityLanguages">'+t('languages')+'</label><input id="communityLanguages" maxlength="180" value="'+esc((p.languages||[]).join(', '))+'"></div><div class="community-field full"><label for="communityBio" id="communityBioLabel">'+t(p.account_type==='employer'?'employerBioLabel':'workerBioLabel')+'</label><textarea id="communityBio" maxlength="500">'+esc(p.bio||'')+'</textarea></div><div class="community-field full" id="communityAvailableField"><label class="community-check"><input id="communityAvailable" type="checkbox" '+(p.available_for_work?'checked':'')+'><span>'+t('available')+'</span></label><label class="community-check"><input id="communityPublic" type="checkbox" '+(p.is_public?'checked':'')+'><span>'+t('publicProfile')+'</span></label></div><div class="community-actions full"><button class="btn primary" type="submit">'+t('saveProfile')+'</button><button class="btn outline" type="button" id="communitySignout">'+t('signout')+'</button><button class="btn warn" type="button" id="communityDeleteAccount">'+t('deleteAccount')+'</button></div></form><div class="community-status" role="status" aria-live="polite" '+(statusText?'':'hidden')+'>'+esc(statusText)+'</div></section><div class="community-disclaimer">'+t('profilePrivacy')+'</div></div>';
    ensureAccountHomeButton();
    root.querySelector('#communityProfileForm').addEventListener('submit',saveProfile);
    const accountType=root.querySelector('#communityType');
    const updateAccountFields=()=>{
      const employer=accountType.value==='employer';
      root.querySelector('#communityExperienceField').hidden=employer;
      root.querySelector('#communityAvailableField').hidden=employer;
      root.querySelector('#communityBioLabel').textContent=t(employer?'employerBioLabel':'workerBioLabel');
    };
    accountType.addEventListener('change',updateAccountFields);
    updateAccountFields();
    root.querySelector('#communitySignout').addEventListener('click',signOut);
    root.querySelector('#communityDeleteAccount').addEventListener('click',deleteAccount);
  }

  async function saveProfile(event) {
    event.preventDefault();
    const experience=root.querySelector('#communityExperience').value;
    const payload={
      id:user.id,
      account_type:root.querySelector('#communityType').value,
      display_name:root.querySelector('#communityDisplay').value.trim(),
      profession:root.querySelector('#communityProfession').value.trim()||null,
      experience_years:root.querySelector('#communityType').value==='employer'||experience===''?null:Number(experience),
      province_code:root.querySelector('#communityProvince').value||null,
      municipality:root.querySelector('#communityMunicipality').value.trim()||null,
      languages:root.querySelector('#communityLanguages').value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,12),
      available_for_work:root.querySelector('#communityType').value==='worker'&&root.querySelector('#communityAvailable').checked,
      bio:root.querySelector('#communityBio').value.trim()||null,
      is_public:root.querySelector('#communityPublic').checked
    };
    try {
      const {data,error}=await supabase.from('community_profiles').upsert(payload,{onConflict:'id'}).select().single();
      if(error) throw error;
      profile=data;statusText=t('saved');statusError=false;await renderDashboard();
    } catch(error){setStatus(errorMessage(error),true);}
  }

  async function grantModerator() {
    if(user?.id!=='78d3a098-5666-4214-9a13-29ad8f25505b'||user.app_metadata?.community_moderator===true)return;
    const button=root.querySelector('#communityGrantModerator');if(button)button.disabled=true;
    try {
      const {data}=await supabase.auth.getSession();
      const token=data.session?.access_token;
      if(!token)throw new Error(t('error'));
      const response=await fetch(SUPABASE_URL+'/functions/v1/community-account',{
        method:'POST',
        headers:{'Authorization':'Bearer '+token,'apikey':SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({action:'bootstrap_moderator'})
      });
      const result=await response.json().catch(()=>({error:t('error')}));
      if(!response.ok||!result.success)throw new Error(result.error||t('error'));
      const {data:refreshed,error}=await supabase.auth.refreshSession();
      if(error)throw error;
      user=refreshed.user;
      if(user?.app_metadata?.community_moderator!==true)throw new Error('Permission was saved, but the refreshed session does not contain the moderator claim. Sign out and sign in again.');
      await renderDashboard();
      setStatus(t('moderatorGranted'));
    } catch(error){setStatus(errorMessage(error),true);if(button)button.disabled=false;}
  }

  async function deleteAccount() {
    if(!window.confirm(t('deleteAccountConfirm')))return;
    const button=root.querySelector('#communityDeleteAccount');if(button)button.disabled=true;
    try {
      const {data}=await supabase.auth.getSession();
      const token=data.session?.access_token;
      if(!token)throw new Error(t('error'));
      const response=await fetch(SUPABASE_URL+'/functions/v1/community-account',{
        method:'POST',
        headers:{'Authorization':'Bearer '+token,'apikey':SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({action:'delete_account',confirmation:'DELETE'})
      });
      const result=await response.json().catch(()=>({error:t('error')}));
      if(!response.ok)throw new Error(result.error||t('error'));
      await supabase.auth.signOut({scope:'local'});
      user=null;profile=null;statusText=t('accountDeleted');renderAuth();setStatus(t('accountDeleted'));
    } catch(error){setStatus(errorMessage(error),true);if(button)button.disabled=false;}
  }

  async function signOut() {
    const {error}=await supabase.auth.signOut();
    if(error){setStatus(errorMessage(error),true);return;}
    user=null;profile=null;statusText='';renderAuth();
  }

  async function loadProfile() {
    if(recoveryRequested || authView==='update-password'){renderAuth('update-password');return;}
    if(!user){renderAuth();return;}
    const {data,error}=await supabase.from('community_profiles').select('*').eq('id',user.id).maybeSingle();
    if(error){renderAuth();setStatus(errorMessage(error),true);return;}
    profile=data;
    if(profile) await renderDashboard(); else renderProfileForm();
  }

  const listingTypes=['job_search','job_offer','housing','transport','service'];
  const topics=['rights','companies','housing_transport','seasonal_work','benefits','general'];

  const ACCOUNT_VAULT_BUCKET='worker-documents',ACCOUNT_VAULT_MAX_FILE=10*1024*1024,ACCOUNT_VAULT_MAX_FILES=20;
  async function getAccountVaultFiles(){const {data,error}=await supabase.storage.from(ACCOUNT_VAULT_BUCKET).list(user.id,{limit:100,sortBy:{column:'created_at',order:'desc'}});if(error)throw error;return (data||[]).filter(item=>item.id&&item.name&&!item.name.startsWith('.'));}
  function accountVaultFileName(item){return item.name.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,'');}
  function accountVaultStatus(key){const node=root.querySelector('#communityVaultStatus');if(node)node.textContent=t(key);}
  async function loadAccountVault(){
    const list=root.querySelector('#communityVaultList'),count=root.querySelector('#communityVaultCount');if(!list||!user)return;list.replaceChildren();
    try{const items=await getAccountVaultFiles();if(count)count.textContent=items.length+' '+t('vaultCount');
      if(!items.length){const empty=document.createElement('p');empty.className='community-muted';empty.textContent=t('vaultEmpty');list.append(empty);return;}
      for(const item of items){const path=user.id+'/'+item.name,row=document.createElement('article');row.className='community-vault-file';
        const info=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small');name.textContent=accountVaultFileName(item);const size=Number(item.metadata?.size||0);meta.textContent=size?((size/1048576).toFixed(2)+' MB'):'';info.append(name,meta);
        const actions=document.createElement('div');actions.className='community-vault-actions';
        const download=document.createElement('button');download.type='button';download.className='btn outline';download.textContent=t('vaultDownload');
        download.addEventListener('click',async()=>{download.disabled=true;try{const {data,error}=await supabase.storage.from(ACCOUNT_VAULT_BUCKET).download(path);if(error)throw error;const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download=accountVaultFileName(item);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}catch{accountVaultStatus('vaultError');}finally{download.disabled=false;}});
        const remove=document.createElement('button');remove.type='button';remove.className='btn warn';remove.textContent=t('vaultDelete');
        remove.addEventListener('click',async()=>{if(!window.confirm(t('vaultDeleteConfirm')))return;remove.disabled=true;try{const {error}=await supabase.storage.from(ACCOUNT_VAULT_BUCKET).remove([path]);if(error)throw error;await loadAccountVault();accountVaultStatus('vaultSaved');}catch{accountVaultStatus('vaultError');}finally{remove.disabled=false;}});
        actions.append(download,remove);row.append(info,actions);list.append(row);}
    }catch{accountVaultStatus('vaultError');}
  }
  async function uploadAccountVaultFiles(){
    const input=root.querySelector('#communityVaultFiles'),button=root.querySelector('#communityVaultUpload'),selected=[...(input?.files||[])];if(!selected.length)return;button.disabled=true;accountVaultStatus('vaultUploading');let uploaded=0;
    try{
      const existing=await getAccountVaultFiles();if(existing.length+selected.length>ACCOUNT_VAULT_MAX_FILES){accountVaultStatus('vaultLimit');return;}
      const types={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png'},prepared=[];
      for(const file of selected){
        if(file.size>ACCOUNT_VAULT_MAX_FILE){accountVaultStatus('vaultTooLarge');return;}
        const ext=(file.name.split('.').pop()||'').toLowerCase(),contentType=file.type||types[ext];
        if(!types[ext]||!['application/pdf','image/jpeg','image/png'].includes(contentType)){accountVaultStatus('vaultType');return;}
        const safeName=file.name.normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu,'_').slice(-100)||('document.'+ext);
        prepared.push({file,ext,contentType,safeName});
      }
      for(const item of prepared){
        const path=user.id+'/'+crypto.randomUUID()+'-'+item.safeName;
        const {error}=await supabase.storage.from(ACCOUNT_VAULT_BUCKET).upload(path,item.file,{cacheControl:'3600',upsert:false,contentType:item.contentType});
        if(error)throw error;uploaded++;
      }
      input.value='';accountVaultStatus('vaultSaved');await loadAccountVault();
    }catch(error){
      const reason=String(error?.message||error?.error||error?.details||'').toLowerCase();
      if(uploaded>0&&input)input.value='';
      if(reason.includes('worker_document_limit_reached')){await loadAccountVault();accountVaultStatus('vaultLimit');}
      else if(uploaded>0){await loadAccountVault();accountVaultStatus('vaultPartialSaved');}
      else accountVaultStatus('vaultError');
    }finally{button.disabled=false;}
  }

  function renderDashboard() {
    root.innerHTML = '<div class="community-shell"><section class="community-card"><div class="community-profile-line"><div><h2>'+t('hello')+', '+esc(profile.display_name)+'</h2><p class="community-muted">'+t(profile.account_type==='employer'?'employer':'worker')+' · '+esc(profile.profession||'')+' · '+esc(provinces.find(p=>p[0]===profile.province_code)?.[1]||'España')+'</p></div><div class="community-actions">'+(user.id==='78d3a098-5666-4214-9a13-29ad8f25505b'&&user.app_metadata?.community_moderator!==true?'<button class="btn primary" type="button" id="communityGrantModerator">'+t('grantModerator')+'</button>':'')+'<button class="btn outline" type="button" id="communityEditProfile">'+t('editProfile')+'</button><button class="btn soft" type="button" id="communitySignout">'+t('signout')+'</button><button class="btn warn" type="button" id="communityDeleteAccount">'+t('deleteAccount')+'</button></div></div><div class="community-status" role="status" aria-live="polite" '+(statusText?'':'hidden')+'>'+esc(statusText)+'</div></section><section class="community-card community-vault" id="communityDocumentVault"><div class="community-vault-heading"><div><h2>'+t('vaultTitleAccount')+'</h2><p class="community-muted">'+t('vaultLeadAccount')+'</p></div><strong id="communityVaultCount"></strong></div><p class="community-vault-privacy">'+t('vaultPrivacyAccount')+'</p><div class="community-vault-upload"><input id="communityVaultFiles" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple aria-label="'+t('vaultChoose')+'"><button class="btn primary" type="button" id="communityVaultUpload">'+t('vaultUpload')+'</button></div><p id="communityVaultStatus" class="community-muted" role="status" aria-live="polite"></p><div id="communityVaultList" class="community-vault-list"></div></section><div class="community-disclaimer">'+t('moderation')+' '+t('noContact')+'</div><div class="community-disclaimer">'+t('unverifiedAccounts')+'</div><section class="community-card"><h2>'+t('listingTitle')+'</h2><form id="communityListingForm" class="community-grid"><div class="community-field"><label for="communityListingType">'+t('listingType')+'</label><select id="communityListingType">'+listingTypes.map(x=>'<option value="'+x+'">'+t(x)+'</option>').join('')+'</select></div><div class="community-field"><label for="communityListingProvince">'+t('province')+'</label><select id="communityListingProvince" required>'+provinceOptions(profile.province_code)+'</select></div><div class="community-field"><label for="communityListingTown">'+t('municipality')+'</label><input id="communityListingTown" maxlength="80" value="'+esc(profile.municipality||'')+'"></div><div class="community-field"><label for="communityListingProfession">'+t('profession')+'</label><input id="communityListingProfession" maxlength="80" value="'+esc(profile.profession||'')+'"></div><div class="community-field full"><label for="communityListingTitle">'+t('title')+'</label><input id="communityListingTitle" required minlength="8" maxlength="100"></div><div class="community-field full"><label for="communityListingBody">'+t('body')+'</label><textarea id="communityListingBody" required minlength="20" maxlength="2000"></textarea></div><div class="community-actions full"><button class="btn primary" type="submit">'+t('publishListing')+'</button></div></form></section><section class="community-card"><h2>'+t('postTitle')+'</h2><form id="communityPostForm" class="community-grid"><div class="community-field full"><label for="communityTopic">'+t('topic')+'</label><select id="communityTopic">'+topics.map(x=>'<option value="'+x+'">'+t(x)+'</option>').join('')+'</select></div><div class="community-field full"><label for="communityPostTitle">'+t('title')+'</label><input id="communityPostTitle" required minlength="8" maxlength="120"></div><div class="community-field full"><label for="communityPostBody">'+t('body')+'</label><textarea id="communityPostBody" required minlength="20" maxlength="3000"></textarea></div><div class="community-actions full"><button class="btn primary" type="submit">'+t('publishPost')+'</button></div></form></section><section class="community-card"><h2>'+t('listings')+'</h2><div id="communityListingsFeed" class="community-feed"><div class="community-empty">…</div></div></section><section class="community-card"><h2>'+t('discussions')+'</h2><div id="communityPostsFeed" class="community-feed"><div class="community-empty">…</div></div></section></div>';
    ensureAccountHomeButton();
    const grantButton=root.querySelector('#communityGrantModerator');
    if(grantButton) grantButton.addEventListener('click',grantModerator);
    root.querySelector('#communityEditProfile').addEventListener('click',renderProfileForm);
    root.querySelector('#communitySignout').addEventListener('click',signOut);
    root.querySelector('#communityDeleteAccount').addEventListener('click',deleteAccount);
    root.querySelector('#communityListingForm').addEventListener('submit',createListing);
    root.querySelector('#communityPostForm').addEventListener('submit',createPost);
    root.querySelector('#communityVaultUpload').addEventListener('click',uploadAccountVaultFiles);
    loadAccountVault();
    loadFeeds();
    if (user.app_metadata?.community_moderator === true) {
      const panel=document.createElement('section');
      panel.className='community-card';
      panel.innerHTML='<h2>'+t('moderationTitle')+'</h2><div id="communityModerationQueue" class="community-feed"><div class="community-empty">…</div></div>';
      root.querySelector('.community-shell').appendChild(panel);
      loadModerationQueue();
    }
  }

  async function createListing(event) {
    event.preventDefault();
    const payload={
      author_id:user.id,
      listing_type:root.querySelector('#communityListingType').value,
      title:root.querySelector('#communityListingTitle').value.trim(),
      body:root.querySelector('#communityListingBody').value.trim(),
      province_code:root.querySelector('#communityListingProvince').value,
      municipality:root.querySelector('#communityListingTown').value.trim()||null,
      profession:root.querySelector('#communityListingProfession').value.trim()||null,
      status:'pending'
    };
    const button=event.submitter;button.disabled=true;
    try {
      const {error}=await supabase.from('community_listings').insert(payload);
      if(error) throw error;
      event.target.reset();setStatus(t('sent'));await loadFeeds();
    } catch(error){setStatus(errorMessage(error),true);}
    finally{button.disabled=false;}
  }

  async function createPost(event) {
    event.preventDefault();
    const payload={author_id:user.id,topic:root.querySelector('#communityTopic').value,title:root.querySelector('#communityPostTitle').value.trim(),body:root.querySelector('#communityPostBody').value.trim(),status:'pending'};
    const button=event.submitter;button.disabled=true;
    try {
      const {error}=await supabase.from('community_posts').insert(payload);
      if(error) throw error;
      event.target.reset();setStatus(t('sent'));await loadFeeds();
    } catch(error){setStatus(errorMessage(error),true);}
    finally{button.disabled=false;}
  }

  function renderItems(targetId, rows, kind) {
    const target=root.querySelector('#'+targetId);if(!target)return;
    if(!rows.length){target.innerHTML='<div class="community-empty">'+t(kind==='listing'?'emptyListings':'emptyPosts')+'</div>';return;}
    target.innerHTML=rows.map(row=>{
      const pending=row.status!=='published';
      const expired=kind==='listing'&&row.expires_at&&new Date(row.expires_at)<=new Date();
      const own=row.author_id===user?.id;
      const type=kind==='listing'?t(row.listing_type):t(row.topic);
      const place=kind==='listing'?[provinces.find(p=>p[0]===row.province_code)?.[1],row.municipality].filter(Boolean).join(' · '):'';
      const author=row.author?.is_public?row.author.display_name:t('member');
      const ownerActions=(item,itemKind)=>item.author_id===user?.id
        ? '<div class="community-actions">'+(item.status==='pending'?'<button class="mini" type="button" data-owner-edit data-owner-kind="'+itemKind+'" data-owner-id="'+esc(item.id)+'">'+t('editOwn')+'</button>':'')+'<button class="mini delete" type="button" data-owner-delete data-owner-kind="'+itemKind+'" data-owner-id="'+esc(item.id)+'">'+t('deleteOwn')+'</button></div>'
        : '';
      const comments=(row.comments||[]).map(comment=>'<div class="community-comment"><div class="community-meta"><span class="community-tag">'+t('reply')+'</span><span>'+esc(comment.author?.is_public?comment.author.display_name:t('member'))+'</span><span>'+new Date(comment.created_at).toLocaleDateString(lang())+'</span>'+(comment.status!=='published'?'<span class="community-tag pending">'+t('pending')+'</span>':'')+'</div><p>'+esc(comment.body)+'</p>'+ownerActions(comment,'comment')+(comment.status==='published'&&comment.author_id!==user?.id?'<button class="mini" type="button" data-report-kind="comment" data-report-id="'+esc(comment.id)+'">'+t('report')+'</button>':'')+'</div>').join('');
      const replyForm=pending||expired?'':'<form class="community-comment-form" data-comment-kind="'+kind+'" data-comment-parent="'+esc(row.id)+'"><label class="community-comment-label" for="communityReply-'+esc(row.id)+'">'+t('comments')+'</label><textarea id="communityReply-'+esc(row.id)+'" name="body" minlength="10" maxlength="1200" required placeholder="'+t('body')+'"></textarea><button class="mini" type="submit">'+t('sendComment')+'</button></form>';
      const expiry=kind==='listing'&&row.expires_at?'<span>'+t('expiresOn')+': '+new Date(row.expires_at).toLocaleDateString(lang())+'</span>':'';
      return '<article class="community-item"><div class="community-meta"><span class="community-tag">'+esc(type)+'</span>'+(place?'<span>'+esc(place)+'</span>':'')+'<span>'+esc(author)+'</span><span>'+new Date(row.created_at).toLocaleDateString(lang())+'</span>'+expiry+(pending?'<span class="community-tag pending">'+t('pending')+'</span>':'')+(expired?'<span class="community-tag pending">'+t('expired')+'</span>':'')+'</div><h3>'+esc(row.title)+'</h3><p>'+esc(row.body)+'</p>'+ownerActions(row,kind)+(row.status==='published'&&!own&&!expired?'<div class="community-actions"><button class="mini" type="button" data-report-kind="'+kind+'" data-report-id="'+esc(row.id)+'">'+t('report')+'</button></div>':'')+comments+replyForm+'</article>';
    }).join('');
    const contentRows=rows.flatMap(row=>[row,...(row.comments||[])]);
    target.querySelectorAll('[data-owner-edit]').forEach(button=>{
      const item=contentRows.find(row=>row.id===button.dataset.ownerId);
      button.addEventListener('click',()=>editOwnContent(button.dataset.ownerKind,item,button));
    });
    target.querySelectorAll('[data-owner-delete]').forEach(button=>{
      button.addEventListener('click',()=>deleteOwnContent(button.dataset.ownerKind,button.dataset.ownerId,button));
    });
  }

  async function editOwnContent(kind,row,button) {
    if(!row||row.author_id!==user?.id||row.status!=='pending')return;
    const article=button.closest('.community-item,.community-comment');
    if(!article||article.querySelector('.community-owner-edit-form'))return;
    const form=document.createElement('form');
    form.className='community-comment-form community-owner-edit-form';
    const titleField=kind==='comment'?'':'<label class="community-comment-label">'+t('title')+'</label><input name="title" required minlength="8" maxlength="'+(kind==='listing'?'100':'120')+'" value="'+esc(row.title)+'">';
    form.innerHTML=titleField+'<label class="community-comment-label">'+t('body')+'</label><textarea name="body" required minlength="'+(kind==='comment'?'10':'20')+'" maxlength="'+(kind==='comment'?'1200':kind==='listing'?'2000':'3000')+'">'+esc(row.body)+'</textarea><div class="community-actions"><button class="mini" type="submit">'+t('saveOwnerEdit')+'</button><button class="mini" type="button" data-owner-cancel>'+t('cancel')+'</button></div>';
    article.appendChild(form);
    form.querySelector('[data-owner-cancel]').addEventListener('click',()=>form.remove());
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const submit=form.querySelector('button[type="submit"]');submit.disabled=true;
      const changes={body:form.elements.body.value.trim()};
      if(kind!=='comment')changes.title=form.elements.title.value.trim();
      try{
        const table=kind==='listing'?'community_listings':kind==='post'?'community_posts':'community_comments';
        const {data,error}=await supabase.from(table).update(changes).eq('id',row.id).eq('author_id',user.id).eq('status','pending').select('id');
        if(error)throw error;
        if(!data?.length)throw new Error(t('error'));
        setStatus(t('updatedOwn'));await loadFeeds();
      }catch(error){setStatus(errorMessage(error),true);submit.disabled=false;}
    });
  }

  async function deleteOwnContent(kind,id,button) {
    if(!window.confirm(t('confirmDeleteOwn')))return;
    button.disabled=true;
    try{
      const table=kind==='listing'?'community_listings':kind==='post'?'community_posts':'community_comments';
      const {data,error}=await supabase.from(table).delete().eq('id',id).eq('author_id',user.id).select('id');
      if(error)throw error;
      if(!data?.length)throw new Error(t('error'));
      setStatus(t('deletedOwn'));await loadFeeds();
    }catch(error){setStatus(errorMessage(error),true);button.disabled=false;}
  }

  async function loadFeeds() {
    const [listings,posts]=await Promise.all([
      supabase.from('community_listings').select('id,author_id,listing_type,title,body,province_code,municipality,status,expires_at,created_at,author:community_profiles!community_listings_author_id_fkey(display_name,is_public,account_type)').order('created_at',{ascending:false}).limit(30),
      supabase.from('community_posts').select('id,author_id,topic,title,body,status,created_at,author:community_profiles!community_posts_author_id_fkey(display_name,is_public,account_type)').order('created_at',{ascending:false}).limit(30)
    ]);
    if(listings.error||posts.error){setStatus(errorMessage(listings.error||posts.error),true);return;}
    const listingIds=(listings.data||[]).map(x=>x.id),postIds=(posts.data||[]).map(x=>x.id);
    const commentSelect='id,author_id,listing_id,post_id,body,status,created_at,author:community_profiles!community_comments_author_id_fkey(display_name,is_public,account_type)';
    const [listingComments,postComments]=await Promise.all([
      listingIds.length?supabase.from('community_comments').select(commentSelect).in('listing_id',listingIds).order('created_at',{ascending:true}):Promise.resolve({data:[],error:null}),
      postIds.length?supabase.from('community_comments').select(commentSelect).in('post_id',postIds).order('created_at',{ascending:true}):Promise.resolve({data:[],error:null})
    ]);
    if(listingComments.error||postComments.error){setStatus(errorMessage(listingComments.error||postComments.error),true);return;}
    const byListing=new Map(),byPost=new Map();
    (listingComments.data||[]).forEach(x=>{const a=byListing.get(x.listing_id)||[];a.push(x);byListing.set(x.listing_id,a);});
    (postComments.data||[]).forEach(x=>{const a=byPost.get(x.post_id)||[];a.push(x);byPost.set(x.post_id,a);});
    renderItems('communityListingsFeed',(listings.data||[]).map(x=>({...x,comments:byListing.get(x.id)||[]})),'listing');
    renderItems('communityPostsFeed',(posts.data||[]).map(x=>({...x,comments:byPost.get(x.id)||[]})),'post');
    root.querySelectorAll('[data-report-id]').forEach(button=>button.addEventListener('click',()=>reportContent(button.dataset.reportKind,button.dataset.reportId)));
    root.querySelectorAll('.community-comment-form').forEach(form=>form.addEventListener('submit',createComment));
  }

  async function moderatorRequest(method, payload) {
    const {data}=await supabase.auth.getSession();
    const token=data.session?.access_token;
    if(!token) throw new Error('No active session');
    const response=await fetch(SUPABASE_URL+'/functions/v1/community-moderate',{
      method,
      headers:{'Authorization':'Bearer '+token,'apikey':SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},
      body:payload?JSON.stringify(payload):undefined
    });
    const result=await response.json().catch(()=>({error:'Invalid server response'}));
    if(!response.ok) throw new Error(result.error||'Moderation request failed');
    return result;
  }

  async function loadModerationQueue() {
    const target=root.querySelector('#communityModerationQueue');
    if(!target)return;
    try {
      const data=await moderatorRequest('GET');
      const items=[...(data.listings||[]).map(x=>({...x,kind:'listing',category:t(x.listing_type)})),...(data.posts||[]).map(x=>({...x,kind:'post',category:t(x.topic)})),...(data.comments||[]).map(x=>({...x,kind:'comment',category:t('reply'),title:t('reply')})),...(data.reports||[]).map(x=>({...x,kind:'report',category:t('report'),title:t('report'),body:[x.reason,x.reported_content?.title,x.reported_content?.body].filter(Boolean).join('\n\n')})),...(data.job_reports||[]).map(x=>({...x,kind:'job_report',category:t('jobReportCategory'),title:x.job_title,body:[x.job_source,x.reason].filter(Boolean).join('\n\n')}))];
      if(!items.length){target.innerHTML='<div class="community-empty">'+t('queueEmpty')+'</div>';return;}
      target.innerHTML=items.map(x=>{
        const actions=x.kind==='report'
          ? '<button class="mini" type="button" data-moderate-kind="report" data-moderate-id="'+esc(x.id)+'" data-moderate-status="reviewed">'+t('markReviewed')+'</button><button class="mini delete" type="button" data-moderate-kind="report" data-moderate-id="'+esc(x.id)+'" data-moderate-status="remove_reported">'+t('removeReported')+'</button>'
          : x.kind==='job_report'
            ? '<button class="mini" type="button" data-moderate-kind="job_report" data-moderate-id="'+esc(x.id)+'" data-moderate-status="reviewed">'+t('markReviewed')+'</button><button class="mini delete" type="button" data-moderate-kind="job_report" data-moderate-id="'+esc(x.id)+'" data-moderate-status="dismissed">'+t('dismissJobReport')+'</button>'
            : '<button class="mini" type="button" data-moderate-kind="'+x.kind+'" data-moderate-id="'+esc(x.id)+'" data-moderate-status="published">'+t('publishAction')+'</button><button class="mini delete" type="button" data-moderate-kind="'+x.kind+'" data-moderate-id="'+esc(x.id)+'" data-moderate-status="removed">'+t('removeAction')+'</button>';
        const externalLink=x.kind==='job_report' && /^https:\/\//i.test(x.job_url||'') ? '<a href="'+esc(x.job_url)+'" target="_blank" rel="noopener noreferrer">'+t('openOriginalJob')+'</a>' : '';
        return '<article class="community-item"><div class="community-meta"><span class="community-tag">'+esc(x.category)+'</span><span>'+esc(x.kind)+'</span></div><h3>'+esc(x.title)+'</h3><p>'+esc(x.body)+'</p>'+externalLink+'<div class="community-actions">'+actions+'</div></article>';
      }).join('');
      target.querySelectorAll('[data-moderate-id]').forEach(button=>button.addEventListener('click',async()=>{
        button.disabled=true;
        try { await moderatorRequest('POST',{kind:button.dataset.moderateKind,id:button.dataset.moderateId,status:button.dataset.moderateStatus}); await loadModerationQueue(); await loadFeeds(); }
        catch(error){setStatus(errorMessage(error),true);button.disabled=false;}
      }));
    } catch(error) {
      target.innerHTML='<div class="community-empty">'+esc(error.message||t('error'))+'</div>';
    }
  }

  async function createComment(event) {
    event.preventDefault();
    const form=event.currentTarget,kind=form.dataset.commentKind,parent=form.dataset.commentParent;
    const body=form.elements.body.value.trim();
    const payload={author_id:user.id,body,status:'pending'};
    if(kind==='listing')payload.listing_id=parent;else payload.post_id=parent;
    const button=form.querySelector('button[type="submit"]');button.disabled=true;
    try {
      const {error}=await supabase.from('community_comments').insert(payload);
      if(error)throw error;
      form.reset();setStatus(t('sent'));await loadFeeds();
    } catch(error){setStatus(errorMessage(error),true);}
    finally{button.disabled=false;}
  }

  window.agroReportExternalJob = async job => {
    const title = String(job?.title || '').trim().slice(0, 240);
    let jobUrl = '';
    try { const parsed = new URL(String(job?.url || '')); if (parsed.protocol !== 'https:') throw new Error('Invalid URL'); jobUrl = parsed.href.slice(0, 2048); }
    catch { window.alert(t('jobReportError')); return; }
    if (!user) { window.alert(t('jobReportLogin')); showHeaderAccount('login'); return; }
    const reason = window.prompt(t('jobReportPrompt'));
    if (!reason || reason.trim().length < 5) return;
    try {
      const { error } = await supabase.from('external_job_reports').insert({
        reporter_id: user.id, job_url: jobUrl, job_title: title || jobUrl,
        job_source: String(job?.source || '').trim().slice(0, 160) || null,
        reason: reason.trim().slice(0, 500)
      });
      if (error) {
        if (error.code === '23505') window.alert(t('jobReportDuplicate'));
        else if (String(error.message || '').includes('external_job_report_rate_limit')) window.alert(t('jobReportRateLimit'));
        else { console.error('AgroDias job report:', error); window.alert(t('jobReportError')); }
        return;
      }
      window.alert(t('jobReported'));
    } catch (error) { console.error('AgroDias job report:', error); window.alert(t('jobReportError')); }
  };

  async function reportContent(kind,id) {
    const reason=window.prompt(t('reportPrompt'));
    if(!reason||reason.trim().length<5)return;
    const payload={reporter_id:user.id,reason:reason.trim().slice(0,500)};
    if(kind==='listing')payload.listing_id=id;else if(kind==='post')payload.post_id=id;else payload.comment_id=id;
    const {error}=await supabase.from('community_reports').insert(payload);
    if(error)setStatus(errorMessage(error),true);else setStatus(t('reported'));
  }

  async function render() {
    if(authView==='update-password' || (recoveryRequested && user)){authView='update-password';window.showAgroPage?.('community',false);renderAuth('update-password');return;}
    if(!user){renderAuth('welcome');return;}
    await loadProfile();
  }
  document.getElementById('language')?.addEventListener('change',()=>{statusText='';render();renderEntry(entryView);savePreferredLanguage();});
  document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>setTimeout(()=>{statusText='';render();renderEntry(entryView);savePreferredLanguage();},0)));
  supabase.auth.onAuthStateChange((event,session)=>{
    const nextUser=session?.user||null;
    if(event==='PASSWORD_RECOVERY' || (recoveryRequested && session)){
      user=nextUser;profile=null;authView='update-password';window.showAgroPage?.('community',false);renderAuth('update-password');return;
    }
    if(nextUser?.id!==user?.id){
      user=nextUser;profile=null;statusText='';authView='welcome';
      setTimeout(()=>{
        if(recoveryRequested || authView==='update-password'){window.showAgroPage?.('community',false);renderAuth('update-password');return;}
        renderEntry();if(user)loadProfile();else renderAuth('welcome');
      },0);
    }
  });
  supabase.auth.getSession().then(({data})=>{
    user=data.session?.user||null;
    if(recoveryRequested && data.session){authView='update-password';window.showAgroPage?.('community',false);renderAuth('update-password');return;}
    renderEntry();render();
  }).catch(error=>{renderAuth(recoveryRequested?'update-password':'welcome');setStatus(errorMessage(error),true);});
}
