# AgroDías 2.17 — revisión mensual de evidencias y carga múltiple

## Novedad 2.17: revisión mensual

- Nuevo panel que revisa cada registro mensual y muestra qué fuentes (días propios, Importass y nómina) tienen un valor y una referencia anotada.
- Señala referencias ausentes, datos todavía no introducidos y diferencias entre el número de fechas diarias anotadas y los días recordados.
- Las fechas diarias siguen siendo opcionales y la ausencia de un mes no se interpreta como ausencia de trabajo.
- No emite conclusiones legales, no modifica registros y funciona localmente en el navegador.
- El panel se actualiza al guardar, editar o borrar registros.


## Novedades de la versión 2.16

- La pantalla principal prioriza el análisis de documentos; el registro manual queda como opción secundaria.
- Se pueden seleccionar hasta 5 PDF por tanda, con límite de 20 MB por archivo y 50 MB en total.
- Los PDF se leen secuencialmente en el navegador y cada uno se clasifica por separado para evitar mezclar páginas entre documentos.
- El usuario puede copiar el texto extraído con el nombre de cada archivo como separador.
- Se conserva localmente un historial breve de nombre de archivo, tipo detectado, páginas y fecha. No se guarda el PDF ni el texto extraído.
- El OCR y el análisis detallado de Importass siguen siendo de un solo documento por vez; para usarlos con varios PDF, hay que seleccionar cada archivo por separado.
- Hay espacios reservados arriba y abajo para publicidad, pero no se ha conectado una red publicitaria ni se cargan anuncios todavía.

## Límites importantes de esta versión

La carga de varios PDF **no equivale todavía a una vinculación inteligente entre documentos**. AgroDías clasifica y muestra los resultados de cada archivo por separado. Todavía no consolida automáticamente una misma empresa entre nóminas, Vida Laboral e informes de jornadas reales, ni compara sus periodos de forma semántica. Esa será una fase posterior, con referencias a página y línea y controles para evitar comparar magnitudes distintas.

El historial de documentos revisados solo se conserva en el mismo navegador y dispositivo. Si se borran los datos del navegador o se cambia de dispositivo, ese historial no estará disponible. No se envían los PDF al servidor.

---

## Qué se corrigió en esta versión

### 1. Preparación de dependencias locales
- El instalador ya no intenta resolver `package.json` como subruta exportada; localiza la raíz desde el punto de entrada real del paquete.
- Comprueba que las versiones instaladas coinciden exactamente con las fijadas.
- Copia PDF.js, su worker, Tesseract.js, el worker OCR y los archivos WASM.
- Descarga los datos `spa` y `ara` con reintentos, tiempo límite y validación de cabecera gzip/tamaño para evitar guardar páginas HTML como si fueran modelos OCR.
- Genera `vendor/asset-manifest.json` con tamaños y SHA-256 para comprobar la integridad del paquete.

### 2. Pruebas de lectura y trazabilidad
- Se mantiene el conjunto de 31 pruebas del parser y 7 pruebas estáticas móviles.
- Se añadió un fixture sintético independiente del PDF real, con 3 empresas y 6 periodos mensuales.
- La prueba verifica el total, los subtotales por empresa y que cada fila conserve página y línea de origen.
- Se volvió a ejecutar contra el PDF Importass original de 5 páginas: 14 filas, 231 días y subtotales por empresa 1 / 56 / 101 / 73; coincidencia exacta con los totales del documento.
- Se añadió una prueba Chromium de la interfaz alimentada con el texto extraído del PDF real: aparecen las 14 filas, y seleccionar una fila rellena empresa/mes/valor oficial sin inventar ni guardar los días del trabajador. PDF.js sigue simulado en esa prueba.
- También se volvió a probar la Vida Laboral real: el clasificador la reconoce, extrae seis situaciones que suman 279 días de situación y bloquea correctamente su lectura como jornadas reales mensuales. El test antiguo esperaba 281; se corrigió porque el desglose de seis cifras da 279 (46 + 52 + 101 + 23 + 56 + 1).

### 3. Prueba con trabajadores
- Se añadió `PILOTO_10_TRABAJADORES.md`: tareas, consentimiento, anonimización, medidas y umbrales de aprobación.
- El piloto todavía no se ha realizado. No se inventan participantes ni resultados.

## Verificaciones añadidas en 2.16

La suite `npm test` incorpora `test_upload_first.js` y `test_monthly_review.js`, con comprobaciones estáticas del selector múltiple, límites de tamaño, separación de cada archivo, control de OCR individual, historial local, espacios publicitarios y registro manual opcional. El workflow de GitHub Actions ejecuta la preparación de recursos y la suite al actualizar `main`.

## Preparar el paquete local completo

Requiere Node.js 18+ y acceso a npm/GitHub solo durante la preparación:

```bash
npm install
npm run prepare:assets
npm test
```

La carpeta `vendor/` generada debe incluirse en la distribución. Después, PDF.js y OCR cargan desde archivos locales; algunos navegadores requieren servir la carpeta por HTTP local en vez de abrir `index.html` con `file://`.

## Resultados verificados en el entorno de construcción
- 31/31 pruebas funcionales existentes.
- 7/7 pruebas estáticas móviles.
- 7/7 comprobaciones de rutas locales y ausencia de CDN en tiempo de uso.
- 8/8 comprobaciones del instalador y validación de recursos.
- 6 filas sintéticas, 28 días, 3 empresas; trazabilidad de página/línea verificada.
- PDF Importass real: 14 filas / 231 días / 4 empresas; todos los totales esperados coinciden.
- Vida Laboral real: 6 situaciones / 279 días sumados; clasificación correcta y bloqueo de interpretación como jornadas reales.
- Chromium 390×844 con contenido del PDF real: 14 filas visibles, pre-relleno correcto, días del trabajador en blanco, sin errores JS ni desbordamiento horizontal.
- Chromium 390×844: cambio a árabe/RTL, selección de PDF y renderizado de texto con PDF.js simulado; sin errores JS ni desbordamiento horizontal. Esta prueba simula PDF.js y no certifica el binario real.
- Sintaxis del instalador JavaScript verificada.

## Límites que siguen abiertos
- La instalación de npm no terminó en este entorno por timeout de red. Por tanto, los binarios `vendor/`, el OCR real sin conexión y el PDF.js real sin conexión **no están incluidos ni certificados** en este ZIP.
- La lectura y el parser se probaron con el PDF Importass original y la Vida Laboral original. En las pruebas de interfaz se simula la frontera de PDF.js usando el texto extraído de esos PDF; todavía no se ha probado el binario PDF.js local real.
- No se ha realizado el piloto con 10 trabajadores. El protocolo está listo, pero la participación y las observaciones reales son necesarias.
- El test de 7 elementos móviles es estático; no equivale a una prueba física en teléfonos Android de participantes.

## Principio de seguridad
AgroDías organiza y compara documentos personales. No es un certificado oficial, no sustituye Importass ni determina por sí solo incumplimientos legales. Las cifras extraídas deben poder rastrearse a la página de origen y confirmarse por la persona.
