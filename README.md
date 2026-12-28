# AgroDías 2.22 — interfaz en cuatro idiomas\n\n## Comunidad AgroDías (MVP en preparación)
- Cuenta opcional para trabajadores y empresas con autenticación por correo y contraseña mediante Supabase Auth.
- Perfil profesional mínimo y privado por defecto; la visibilidad requiere consentimiento explícito. Los perfiles de empresa y trabajador no están verificados.
- Anuncios de búsqueda de empleo, ofertas, vivienda, transporte y servicios; conversaciones por temas laborales con respuestas públicas moderadas.
- Los anuncios y temas se guardan como pendientes y no se publican sin revisión moderadora. Los usuarios pueden denunciar contenido ya publicado. Las denuncias solo aceptan contenido publicado de otra cuenta y cada usuario solo puede denunciar una vez cada elemento.
- No se solicitan ni publican teléfonos, documentos de identidad, TIE, pasaportes, nóminas ni datos bancarios. La mensajería privada y la carga de documentos no forman parte de esta primera fase.
- Cada usuario puede eliminar su propia cuenta; la operación revoca las sesiones activas y elimina en cascada su perfil, anuncios, temas, respuestas y denuncias.
- Antes de probar el registro real, configurar en Supabase Authentication → URL Configuration: Site URL `https://agrodias.onrender.com` y Redirect URL `https://agrodias.onrender.com/**`. Para abrir el sitio con un dominio propio, actualizar también esa lista. El correo integrado de Supabase tiene límites reducidos; configurar SMTP propio antes de abrir el registro al público.
- La interfaz usa Supabase JS fijado a una versión concreta y solo una clave publishable; la clave privilegiada permanece en la función del servidor.
- La moderación requiere asignar el claim de confianza `app_metadata.community_moderator=true` desde un canal administrativo seguro. No usar `user_metadata` para conceder permisos.
- Esta función comunitaria está en preparación y no debe anunciarse como servicio público completo hasta completar pruebas reales de registro, correo, publicación, moderación y eliminación de cuenta.



## Privacidad y almacenamiento de documentos

AgroDías tiene dos espacios distintos para guardar documentos; no deben confundirse:

- **Caja fuerte local:** cifra los archivos en el navegador y los guarda en IndexedDB de ese dispositivo. La contraseña no se envía ni se guarda en AgroDías. Si se pierde, no hay recuperación de los documentos; se puede exportar una copia cifrada para trasladarla a otro dispositivo.
- **Mis documentos (cuenta):** es una función diferente y opcional. Al subir un archivo, este se transmite y almacena en un bucket privado de Supabase Storage asociado a la cuenta. El límite actual es de 10 MB por archivo y 20 documentos por cuenta. Por tanto, este espacio sí utiliza almacenamiento en la nube y no debe describirse como almacenamiento exclusivamente local.
- **Lectura y comparación:** el procesamiento PDF/OCR y los cálculos se realizan en el navegador; los archivos seleccionados para analizar no se suben por ese proceso.
- **Traducción:** solo si la persona la autoriza, el texto extraído se envía a un servicio externo de traducción; no se envía el archivo original para esa operación.

Consulta también [Transparencia y seguridad](https://agrodias.es/transparencia-y-seguridad/) para conocer los límites y condiciones actuales.

## Novedades 2.22
- Caja fuerte de documentos cifrada en el dispositivo: los archivos se cifran antes de guardarse en IndexedDB; la contraseña no se almacena y no existe recuperación si se pierde.
- Creador de CV en cuatro idiomas: combina la experiencia del historial laboral con los datos que la persona introduce, permite revisar el resultado y descargar una página HTML imprimible. Los datos del formulario no se guardan automáticamente.
- Lector orientativo de nóminas: identifica importes cercanos a etiquetas habituales (bruto, deducciones, neto, IRPF y cotizaciones). Excluye porcentajes aislados para no presentarlos como euros; no valida la nómina ni calcula deudas.
- Asistente de búsqueda ampliado: enlaces a SAE, GEA, Empléate, el Sistema Nacional de Empleo y EURES; crea una búsqueda web con provincia, municipio, sector y contrato; guarda criterios solo en el dispositivo. Al abrir la búsqueda externa, los términos se envían a Google.
- Pruebas de navegador para los flujos de CV, bóveda local, lector de nóminas y búsqueda de empleo en cuatro idiomas.

## Novedades 2.21
- Selector de idioma visible en la parte superior: español, árabe, inglés y francés. La selección se conserva en el navegador; el árabe usa dirección RTL y los otros idiomas LTR.
- Traducción de los módulos principales: comparación de documentos, pasaporte laboral, tareas siguientes, simulador, orientador de ayudas, radar de empleo, revisión mensual, calendario, historial y controles principales del lector PDF.
- Los resultados del orientador, las alertas del pasaporte, la línea del tiempo y la revisión mensual se muestran según el idioma seleccionado. Las denominaciones oficiales de documentos y organismos se conservan cuando corresponde.

## Novedades 2.20
- Orientador preliminar de subsidio agrario y renta agraria: pregunta por tipo de trabajador, jornadas, residencia, alta SEASS, demanda de empleo, antecedentes, edad y rentas. Incluye la vía especial del subsidio para mayores de 52 años como comprobación separada. No concede ni confirma prestaciones; identifica datos pendientes y posibles obstáculos.
- Base normativa consultada: artículo 288 de la LGSS, RD 5/1997 y RD 426/2003. Se añadió el artículo 34 del RDL 5/2026: para trabajadores y municipios incluidos en su anexo, con alta SEASS y residencia o lugar de trabajo en el municipio a 20/02/2026, puede bastar un mínimo de 5 jornadas en los 12 meses anteriores; la medida se limita a solicitudes hasta 31/12/2026 y exige cumplir el resto de requisitos. En Huelva el anexo incluye Isla Cristina, Lepe, Ayamonte, Cartaya y Moguer, entre otros. El comprobador solo orienta y el SEPE debe confirmar la aplicación al caso concreto.
- Radar de empleo con enlaces directos a ofertas SAE y campañas agrícolas GEA. No replica ofertas antiguas ni afirma que sigan abiertas.
- Se documenta que las alertas por correo aún no están activas: requieren backend seguro, consentimiento y remitente verificado.

## Novedades 2.19
- Pasaporte laboral local: resumen de empresas, meses registrados, diferencias y meses sin registro.
- Alertas orientativas para revisar registros incompletos o valores diferentes; no declaran errores ni reconocen derechos.
- Importación voluntaria de jornadas mensuales detectadas en Justificante de Jornadas Reales al historial. Se guarda la cifra, empresa, mes y referencia de página; no se guarda el PDF.
- Simulador hipotético de meses y días futuros. Calcula escenarios sin alterar el historial y no predice contratos, cotizaciones ni prestaciones.

## Novedades 2.18
- Tres espacios independientes: Vida Laboral, Justificante de Jornadas Reales y Nómina.
- Ningún documento es obligatorio: se puede analizar uno o comparar dos o tres.
- Los PDF se leen localmente; no se envían ni se guardan.
- Si hay Vida Laboral y Jornadas Reales reconocibles, intenta comprobar si los meses de jornadas se solapan con periodos de alta de la misma empresa. Usa coincidencia exacta del nombre y conserva las páginas de origen.
- Los importes de nómina se muestran por separado. No se convierten euros en jornadas ni se mezclan días de alta con jornadas reales.
- Si no hay datos suficientes o no se pueden relacionar empresas, el sitio lo indica en vez de inventar una comparación.
- Esta versión todavía no determina derecho a paro o subsidios; esa fase requiere reglas legales verificadas y datos completos.

## Funciones anteriores
- Historial local por empresa y mes, revisión mensual, trazabilidad de fuentes, calendario, lectura PDF/OCR y exportación.
- La herramienta es orientativa, no es un certificado oficial ni sustituye SEPE o Seguridad Social.
