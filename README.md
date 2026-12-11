# EYR Refrigeración · Gestión local

Aplicación web progresiva (PWA) para gestionar **clientes, visitas y presupuestos**, con identidad visual EYR y generación directa de PDF sin librerías ni servidores externos.

## Funciones de la versión 1.2 — Fuego & Hielo

- Agenda de visitas con fecha, hora, cliente, domicilio, descripción y estado.
- Fichero de clientes con CUIT/DNI, teléfono, domicilio y notas.
- Presupuestos numerados con tareas independientes y tres modalidades de importes: **precio global**, **por rubros** y **detalle por ítem**.
- Opciones de validez, anticipo porcentual, condiciones, exclusiones y observaciones.
- Vista previa del documento y **descarga de PDF** con logo EYR, datos comerciales, totales y paginación automática.
- Estados de seguimiento, duplicación de presupuestos e historial.
- Almacenamiento local en `localStorage`, con **exportación/importación de respaldo `.json`**.
- Uso sin conexión después de la primera visita mediante `service worker` (al instalar desde una URL HTTPS).
- App para PC y celular, sin Firebase, APIs, cuentas ni suscripciones.

## Diseño Fuego & Hielo y APK Android

- Interfaz oscura de alto contraste, con fuego y agua decorativos, banner de los dos técnicos y navegación luminosa. Las tarjetas y botones son funcionales: la imagen del mockup no reemplaza a la app.
- Ícono azul EYR para instalar en el celular; logo blanco EYR exclusivo para PDF.
- Se incluye proyecto Android nativo ligero (WebView con archivos locales bajo HTTPS virtual). El APK funciona sin servidor y mantiene datos localmente.
- **Compilación en GitHub Actions**: workflow `.github/workflows/android-apk.yml` produce el APK debug. En GitHub → **Actions** → **EYR · Compilar APK Android**, descargar el artefacto `EYR-Refrigeracion-APK` y extraer `app-debug.apk` para instalar.
- En Android 10+ el botón PDF guarda en **Descargas / EYR Refrigeracion**. Importación JSON habilitada con selector de archivos nativo.
- No hay sincronización: cada instalación usa un almacén distinto. Antes de cambiar de la PWA al APK, exportá el respaldo JSON e importalo en la APK.
- La versión debug es para pruebas personales; para distribuirla ampliamente conviene generar una versión release firmada.

## Ejecutar

### GitHub Pages

1. Abrir **Settings → Pages** del repositorio.
2. En **Build and deployment**, seleccionar **Deploy from a branch**.
3. Elegir `main` y `/ (root)`; guardar.
4. La URL esperada será `https://y0t3.github.io/EYR-Refrigeracion/` cuando GitHub confirme la publicación.
5. Abrir desde el celular y usar **Agregar a pantalla de inicio / Instalar**.

### En una computadora, de forma local

Se puede abrir `index.html` directamente para gestionar los datos y descargar PDF, siempre que el navegador permita `localStorage` en archivos locales. Para probar el modo instalable y el almacenamiento offline con un origen estable, iniciar un servidor local desde la carpeta:

```bash
python -m http.server 8000
```

Y abrir `http://localhost:8000/`.

## Almacenamiento y privacidad

**GitHub solo almacena el código y los recursos gráficos.** Los datos de clientes, visitas y presupuestos permanecen en el almacenamiento local del navegador y **no se sincronizan automáticamente** entre dispositivos. No usar modo incógnito. Borrar datos del navegador puede destruir los registros; exportar respaldos frecuentemente desde **Configuración → Exportar copia**. Para cambiar de equipo, exportar en el anterior e importar en el nuevo.

Los PDF se crean íntegramente en el dispositivo. La aplicación no realiza facturación electrónica ni verifica certificaciones normativas; las condiciones comerciales deben revisarse para cada trabajo.

## Estructura

- `index.html`: estructura y navegación.
- `styles.css`: diseño adaptable PC/celular.
- `app.js`: gestión de agenda, clientes, presupuestos y respaldos.
- `pdf.js`: motor PDF autónomo con saltos de página automáticos.
- `logo-data.js`: copia codificada del logo para insertarlo en PDF sin conexión.
- `assets/`: logos EYR proporcionados por el propietario y variantes recortadas para interfaces.
- `manifest.webmanifest` y `sw.js`: instalación y funcionamiento sin conexión.
- `eyr-theme.css`: diseño Fuego & Hielo sobre la base existente.
- `android/`: proyecto para APK de Android; `.github/workflows/android-apk.yml`: compilación automatizada.

## Mejoras posteriores posibles

Plantillas de tareas frecuentes, recordatorios, filtro mensual avanzado, numeración configurable, importación CSV y distintos estilos de cabecera del PDF.


## Remitos (v1.3)

- Nuevo módulo local de remitos, independiente de presupuestos, con numeración propia.
- Cliente, CUIT/DNI, domicilio, condición frente al IVA y conceptos (cantidad, descripción, precio unitario).
- Total automático. PDF A4 formal de **Original y Duplicado** con casilleros de firmas.
- El generador se ejecuta en el dispositivo sin servicios externos; los remitos se incluyen en los respaldos JSON.
- En Android 15 o superior se respetan las áreas de barra de estado y navegación.

## v1.4 - Corrección Android y formularios

- Barra de estado y navegación Android con fondo azul oscuro e indicadores blancos, respetando insets.
- Corregida la delegación de clicks dentro de modales, que cancelaba el envío de los formularios de clientes y visitas.
- La validación ya no crea registros incompletos.

## v1.5 - Presupuestos, envío y navegación

- Encabezado de presupuestos más compacto: logo más grande y datos comerciales a su lado.
- **Ver PDF** y **Enviar** en listados y vistas previas de presupuestos y remitos.
- Android guarda el documento en Descargas/EYR Refrigeracion y abre el visor PDF o el selector de compartir (WhatsApp disponible según la instalación).
- El botón Atrás cierra ventanas, vuelve a la pantalla anterior y evita salir por accidente; en Inicio se requiere pulsarlo dos veces para salir.
- Se mantiene la misma base local y los respaldos JSON.


## Calendario v1.6

En Agenda > Ver calendario ahora hay tres vistas: **Mes**, **Semana** (tira de siete días desplazable horizontalmente) y **Día** (franjas horarias con detalles de visitas). Las visitas se pueden abrir desde cualquiera de las vistas; los filtros por estado y búsqueda se mantienen. El botón Hoy vuelve a la fecha actual y las flechas recorren meses, semanas o días según la vista. Desde la vista diaria se puede agendar directamente una visita para ese día. Todo sigue guardado localmente.

## Versión 1.7: clientes, trabajos frecuentes y Android local
- Se eliminó la barra superior redundante y los accesos duplicados "Historial" y "Ubicación". Menú principal: Inicio, Agenda, Presupuestos, Remitos, Clientes, Trabajos frecuentes y Ajustes.
- **Historial técnico de clientes** con visitas, presupuestos y remitos vinculados. Los registros antiguos sin identificador solo se relacionan por nombre cuando la coincidencia es única.
- Visitas enlazadas con presupuestos y accesos directos para consultar el presupuesto desde la visita. Un presupuesto **aceptado** se convierte en remito (reutiliza cliente, descripción, cantidades, precios y total). La conversión consulta remitos existentes para evitar duplicados involuntarios.
- Catálogo local de trabajos frecuentes con descripciones y precios sugeridos (opcionales/editables), disponible desde formularios de visitas, presupuestos y remitos.
- Recordatorios locales **Android**, 1 o 24 horas antes, configurados por visita. Requieren permiso de notificaciones; Android puede retrasar las alarmas por ahorro de batería. En la PWA la agenda funciona, pero no se programan avisos nativos.
- Respaldo local automático Android al guardar cambios en **Descargas/EYR Refrigeracion/EYR-Respaldo-Automatico.json**, con opción de desactivarlo desde Ajustes. El JSON es texto legible; protejé el teléfono. Se recomienda exportar una copia a otro lugar ante pérdida/rotura del equipo.
- Mantenimiento de base de datos local anterior, sin borrar clientes ni documentación.

## v1.8: ícono de notificaciones

- Icono monocromático EYR, blanco sobre fondo transparente, creado en resoluciones Android mdpi–xxxhdpi para el símbolo de notificaciones y barra de estado.
- Notificación desplegada con logo azul de la app a color (`largeIcon`) y acento celeste. Se mantiene intacto el ícono del lanzador y el contenido de los recordatorios.
- Recordatorios existentes siguen programados; los avisos nuevos mostrarán los íconos correctos. No se modifican los datos locales.

## v1.9 · Portada de inicio y firma de actualizaciones

La portada aprobada Fuego & Hielo se presenta sobre la WebView en Android hasta que termina de dibujarse la app (con un límite de seguridad). Se conserva íntegra usando ajuste de aspecto. En Android 12+ el sistema puede mostrar inicialmente su icono estándar durante una fracción de segundo, antes de esta portada nativa.

Las APK previas se firmaban con claves de depuración temporales. Para actualizar futuras instalaciones conservando los datos es obligatorio reutilizar una clave de firma privada estable en todas las versiones. No se debe publicar la clave privada en este repositorio público. El proyecto de Android admite firma con las credenciales GitHub Secrets `EYR_KEYSTORE_B64`, `EYR_KEYSTORE_PASSWORD`, `EYR_KEY_ALIAS`, `EYR_KEY_PASSWORD`. Antes de instalar una versión con nueva firma, exportá JSON e importalo después de esa única migración.


## Catálogo técnico v2.0 (primer lanzamiento)

- Nueva sección Catálogo técnico: búsqueda por marca, modelo, serie y refrigerante, filtros de marca y fichas con especificaciones y enlaces a documentación oficial.
- Modelos iniciales con fuente verificada de Samsung y LG en `catalogo-modelos.json`. El conjunto inicial está también embebido en `catalogo-data.js` para consulta sin red.
- Botón Buscar actualizaciones desde GitHub Pages: carga opcional de un JSON de catálogo más reciente sin recompilar Android. Valida fuentes oficiales y guarda resultados localmente. Sin automatismos ni servicio remoto obligatorio.
- Asociación de equipos a clientes: ubicación, serie, fecha de instalación, observaciones; se conservan fichas en una instantánea para consultas posteriores. Un modelo no incluido puede registrarse manualmente y queda marcado sin especificaciones verificadas.
- Equipos visibles desde Clientes y su historial, y relacionables con visitas. Se mantiene el almacenamiento local y el respaldo JSON.
- **Seguridad técnica:** la app nunca deduce refrigerante ni conexiones de modelos similares. Siempre confirmar placa, modelo exacto y manual antes de trabajar.

## v2.1: foto principal por modelo

- Fotos de los cinco modelos iniciales: cuatro imágenes oficiales Samsung y una publicación comercial del modelo LG exacto (con fuente identificada).
- Imagen única en tarjeta, ficha grande y equipo asociado al cliente. Si falla la carga o no hay conexión, aparece «Foto no disponible», nunca una imagen inventada de un equipo distinto.
- Las imágenes se cargan bajo demanda por HTTPS; para verlas por primera vez se necesita Internet. La ficha técnica de texto sigue disponible sin conexión.
- Catálogo actualizable: el archivo JSON admite `photo` y `photoCredit` para modelos nuevos, con validación de dominios conocidos y sin permitir inyección de HTML.


## v2.2 — Catálogo híbrido: 5 por marca + nube temporal

- La pantalla principal muestra secciones plegables por marca, con **cinco fichas de ejemplo disponibles sin Internet** por cada una. La versión inicial incluye cinco Samsung y cinco LG.
- Con al menos dos caracteres en el buscador, EYR consulta bajo demanda `catalogo-indice.json` de GitHub Pages (índice de nombres/modelos, no ficha completa). El índice solo vive en memoria mientras se consulta, sin guardarse en localStorage.
- Al abrir un resultado en línea, se descarga **solo** `catalogo/fichas/<id>.json`; se comprueba modelo e identidad de la fuente oficial y se muestra la ficha temporalmente. No se guarda si solo se consulta.
- **Asociar a cliente** sí guarda una copia técnica en `equipment[].specSnapshot` y conserva la serie, ubicación, notas y visitas vinculadas. La ficha puede consultarse después sin Internet.
- **Renovar ejemplos** descarga únicamente `catalogo-destacados.json`, con máximo cinco fichas por marca. No descarga toda la biblioteca, y no requiere APK nueva para cambiar destacados.
- Migración de EYR v2.1: la colección antigua `catalogOnline` pasa a cinco destacados por marca, se elimina del almacenamiento persistente y **no se borran los equipos de clientes**. Los respaldos JSON de versiones anteriores siguen admitidos.
- El Service Worker no cachea el índice, destacados remotos ni las fichas individuales en línea; el navegador puede aplicar caché de imágenes/HTTP temporal según sus propias reglas.
- Fichas en GitHub Pages: `catalogo-modelos.json` se mantiene como archivo maestro de edición, `catalogo-indice.json` índice, `catalogo-destacados.json` destacados y `catalogo/fichas/` fichas individuales. Para ampliar, se publican esos archivos coordinadamente.


## v2.3 · Cinco nuevas marcas en Catálogo técnico

- Se suman **Surrey, BGH, Hitachi, Philco y Carrier**. Hay cinco ejemplos offline por marca, 35 en total. La biblioteca remota arrancó con **44 modelos**.
- Se publican las 25 fichas nuevas como archivos individuales bajo `catalogo/fichas/`; consulta sin descargarlas todas.
- Se amplía la lista de dominios de fabricantes y servicios oficiales permitidos y las fotos HTTPS verificadas para series y modelos puntuales.
- En la migración desde v2.2 se añaden nuevas marcas sin reemplazar las selecciones previas ni modificar clientes, visitas, presupuestos, remitos o equipos guardados.
- Los datos técnicos no confirmados permanecen vacíos («No verificado»), jamás se infieren por semejanza.

## Ampliación de biblioteca online · 12/11/2026 (sin nueva APK)

- Se añadieron **11 fichas bajo demanda**: Surrey 553NIQ09GN81F y 553NIQ12KN81F; BGH BSI35WCGT y BSI53WCGT; Hitachi HSPE2700FCINV y HSPE6400FCINV; Philco 96PHIN39HC2AWFPI y 96PHIN90HC3AWFPI; Carrier 53TCA1006, 53TCA1306 y 53HQV035.
- Total: **55 modelos** en `catalogo-modelos.json` e `catalogo-indice.json`; se añadieron 11 archivos en `catalogo/fichas/`.
- No cambian `catalogo-destacados.json` ni `catalogo-data.js`: siguen siendo **35 ejemplos offline, cinco por marca**. No requiere recompilar APK, instalar ni migrar datos.
- Los campos sin evidencia técnica oficial se dejaron vacíos. Antes de instalar, cargar refrigerante o intervenir, verificar manual y placa de la unidad exacta.


## v2.4 · WhatsApp directo para clientes

- En Clientes y en Historial técnico, el número conserva su presentación y además permite abrir WhatsApp con un botón verde.
- Android intenta abrir WhatsApp o WhatsApp Business en el número correspondiente; si no está instalado, usa el enlace oficial. La PWA usa `wa.me`.
- Se admiten formatos argentinos habituales (+54 9, 011 15 y códigos de área). Los números incompletos se muestran sin botón para evitar abrir un destinatario erróneo.
- No se edita el número original, no se agendan contactos y no cambian clientes, equipos, presupuestos, remitos, visitas ni respaldos.


## v2.4.1 · Recuperación de Clientes / Visitas y distribución con firma estable

- Se restauran `equipmentForClient` y `equipmentName`, perdidas en la reorganización del catálogo técnico. Su ausencia impedía abrir Clientes, Nueva visita, Historial técnico y Equipos.
- Se conserva el botón WhatsApp de la v2.4 sin alterar los datos locales.
- El proceso de compilación ejecuta pruebas automáticas de inicio, Clientes, Nueva visita, Historial y Equipos.
- GitHub Actions publica exclusivamente una APK con firma permanente si están configurados los cuatro secretos de la misma clave de firma original. No se distribuyen APK temporales ni sin firma.
- Android exige que una actualización tenga la misma firma que la instalación existente. Si no se conserva esa clave, hace falta respaldo y migración de instalación; no se puede actualizar directamente con otra firma.


## v2.5 · Identificación de modelos desde fotos de etiquetas

- Acceso **Sacar foto** (cámara) o **Cargar foto** (imagen de WhatsApp/galería) desde **Catálogo técnico**, **Clientes → Equipos** y **Nuevo presupuesto**.
- El OCR local usa Google ML Kit Text Recognition v2 con modelo latino **integrado en APK**. No se sube la imagen a servidores y no se guarda automáticamente en el registro del cliente; la foto temporal de cámara se elimina al finalizar.
- Se detectan códigos exactos entre los cinco ejemplos por marca sin conexión y el índice completo de GitHub cuando hay internet. Solo se muestra una ficha oficial si el código **coincide exactamente** con la entrada del catálogo.
- Si la foto es borrosa o el código no está en catálogo, el usuario puede corregir marca, modelo y número de serie y guardarlos como datos sin especificaciones técnicas inventadas.
- En Clientes, la coincidencia abre **Asociar equipo** con modelo y serie precompletados. En Presupuestos se asocia una referencia estructurada al borrador, con ficha técnica verificable, sin modificar automáticamente el PDF. En Catálogo permite consultar la ficha.
- En la versión web la selección de foto funciona, pero la lectura OCR automática es exclusiva de la APK Android.
- Permanece el `applicationId` y certificado de firma estable; versión Android `2.5` (`versionCode=16`).


## v2.6 · Informes fotográficos, QR, voz y errores del display

- **Visitas → Informe y fotos:** hasta seis fotos por visita, clasificadas como Antes, Después y Detalle. Se toman con la cámara o se cargan desde WhatsApp o galería, comprimidas y guardadas solo localmente en IndexedDB. Se pueden agregar descripciones a las imágenes.
- **Informe PDF:** cliente, trabajo, horario, equipo vinculado, observaciones, código del display y páginas con fotografías. El PDF puede verse o compartirse mediante Android.
- **Dictado de observaciones:** integración con el servicio de reconocimiento de voz de Android, preferentemente sin conexión cuando esté disponible en el dispositivo. El motor de voz del sistema puede necesitar internet o procesar audio con su proveedor. El texto se revisa antes de guardarlo.
- **QR del equipo:** la ficha ofrece QR imprimible en PDF con el identificador `EYR:EQ:1:<id>`. El lector EYR abre el equipo registrado en el teléfono; en otro teléfono hay que importar los datos primero.
- **Registro del error del display:** foto en cámara o desde galería, OCR local, selección y confirmación del código. Se guarda como evidencia dentro del informe de la visita. EYR no asigna significados ni diagnósticos sin documentación oficial del fabricante y modelo exactos.
- **Ajustes → Copia completa ZIP con fotos:** respalda registros JSON y todos los JPG guardados en informes, y permite restaurarlos en otro dispositivo. El respaldo JSON tradicional **no incluye** fotografías. Se recomienda conservar el ZIP fuera del teléfono.
- No se agrega Firebase ni servidor. Se mantienen el `applicationId`, las pantallas anteriores y la misma firma permanente Android.
- APK Android v2.6 (`versionCode=17`).

### Señalar desperfectos en fotos (v2.6)

- Desde el informe técnico podés tocar **Marcar con flechas** sobre una foto y deslizar el dedo para señalar el problema.
- Las flechas se guardan como coordenadas editables separadas de la fotografía; se pueden deshacer y se muestran al volver al informe y al generar el PDF.
- Límite de cinco flechas por foto; la fotografía original se conserva sin editar en el almacenamiento local.


## v2.7 · Biblioteca offline de códigos de error en display

- Se incorporan 16 referencias técnicas verificadas en soporte oficial argentino de LG y Samsung. Cada registro conserva marca, código, tipo de aviso (función/alarma), posible significado, comprobación orientativa y vínculo a la fuente original.
- Fuentes oficiales:
  - LG Argentina: https://www.lg.com/ar/soporte/ayuda-producto/CT32005513-20155047720009 y https://www.lg.com/ar/soporte/ayuda-producto/CT20084080-20155402835359
  - Samsung Argentina: https://www.samsung.com/ar/support/home-appliances/check-out-the-displayed-error-codes-on-the-indoor-unit-air-conditioner/ y https://www.samsung.com/ar/support/home-appliances/error-codes-on-your-samsung-indoor-air-conditioner/
- Desde Inicio → Leer error del display o desde una visita → Informe y fotos → Leer display se puede sacar una foto o cargar una imagen y confirmar los códigos OCR sugeridos. El resultado muestra posible problema y documentación original.
- Se elige la marca antes de consultar; desde informes de visitas con equipo asociado se propone la marca/modelo. Si no existe una referencia, se conserva el código sin inventar una explicación.
- Las fichas son guías GENERALES del fabricante: NO garantizan compatibilidad con el modelo exacto. Para diagnóstico, reparación o intervención se debe consultar el manual específico.
- Se mantiene el registro asociado a la visita, se agrega una descripción breve en el informe PDF si existe referencia oficial y no se envían imágenes ni datos a servidores.
- Marcas con documentación pendiente de incorporar para equipos específicos: Surrey, BGH, Hitachi, Philco y Carrier. No utilizar significados de LG o Samsung para estas marcas.
- Identificador y firma estable conservados. APK v2.7 (versionCode=18).


## v2.8 · Biblioteca ampliada y protegida por modelo (12/11/2026)

- 99 referencias: 10 LG, 6 Samsung, 23 Surrey, 35 BGH, 14 Carrier y 11 del controlador central Hitachi PSC-A128EX. Philco todavía no tiene una tabla de códigos alfanuméricos verificables en los manuales consultados; el registro manual y la consulta de soporte siguen disponibles.
- El significado de BGH E1 varía: portátil BP30CN (sensor de ambiente), split BS (EEPROM), inverter BSI35WCCR (comunicación). Carrier E3 varía entre compacto CWC (memoria E2RAM) y conducto 53NQHE (ventilador interior). No se asigna un diagnóstico cuando no coincide el modelo.
- Los códigos por serie solo se confirman cuando marca, código y modelo coinciden con la lista del manual. En otros modelos se muestran las alternativas junto con la familia y el manual del fabricante.
- Fuentes oficiales:
  - Surrey: https://www.surrey.com.ar/productos/manuales/551JPH09-01U.pdf ; https://www.surrey.com.ar/productos/manuales/Uno_551IDQ1201F-01IURM.pdf ; https://www.surrey.com.ar/productos/manuales/Manual_Portatil_551PXQ12N81F.pdf ; https://www.surrey.com.ar/productos/manuales/Manual_Split_Inverter_R-32_MIAGSU01.pdf
  - BGH: https://bgh.com.ar/wp-content/uploads/2020/01/68b005234-man-uso-portatil-comp-bgh-bp30cn-merged-2-manuales-en-1-M4Q.pdf ; https://bgh.com.ar/wp-content/uploads/2020/07/Manual-AA-portatil-Modelo-BP35WCAR.pdf ; https://bgh.com.ar/wp-content/uploads/2020/07/Manual-AA-Modelos-BS26WFCRBS26WCCRBS35WFCRBS35WCCRBS53WFCRBS45CPBS55CP.pdf ; https://bgh.com.ar/wp-content/uploads/2020/10/manual-68B007053A-BGH-AB-ROS-INV.pdf
  - Carrier: https://www.carrier.com.ar/wp-content/uploads/2018/06/53NQHE018-072-00MU-1.pdf ; https://www.carrier.com.ar/wp-content/uploads/2012/10/CWC-RA-00-MUI.pdf
  - Hitachi: https://documentation.hitachiaircon.com/fr/fr/controles/psc-a128ex/download/R0000026321_JCH
  - Philco: https://philco.com.ar/media/iurco/managementproductmanuals/167/Manual_de_usuario_91PHP32HA2AN.pdf (síntomas sin tabla numérica verificada).
- OCR ampliado a EH60, EC52, EH0B, ELOC, EA, FL y formatos confirmados. Las alarmas numéricas Hitachi 60–65 solo se reconocen automáticamente con el controlador PSC-A128EX identificado.
- Ver biblioteca permite recorrer códigos por familia y modelo sin foto. El cuadro de modelo sugiere los modelos incluidos en los manuales.
- No se modifican los datos ni la firma: APK v2.8, versionCode 19, actualizable encima de v2.7.


## v2.9 · Diagnóstico guiado con dos fotos (12/11/2026)

- Nuevo acceso en **Inicio → Diagnóstico con dos fotos**, y desde el lector de códigos de error.
- **Paso 1:** sacar foto de la etiqueta o importar foto recibida por WhatsApp. OCR local de Android, reconocimiento de marca/modelo contra los ejemplos locales, catálogo en GitHub si hay conectividad y la biblioteca de modelos documentados. Permite corregir los datos antes de continuar; nunca asume un modelo ambiguo.
- **Paso 2:** sacar foto del display o importar foto de WhatsApp. El lector usa automáticamente marca/modelo del primer paso, propone los códigos observados y muestra la explicación técnica contextualizada de la biblioteca v2.8. Si hay códigos ambiguos se exige confirmar cuál aparece; nunca diagnostica sin modelo verificable.
- **Guardar en visita:** al seleccionar una visita, se guardan marca, modelo, código, OCR textual y referencia bibliográfica; se respeta el informe existente (notas y fotografías). Las dos fotos utilizadas para leer **no se almacenan ni se envían**. Para guardar evidencias fotográficas debe utilizarse el registro de fotos de la visita.
- El recorrido es **local-first**; las referencias incorporadas en APK se consultan sin conexión. El catálogo remoto es opcional. El resultado puede registrarse aunque no exista ficha técnica coincidente.
- Se mantiene cámara/galería/OCR anterior, todas las pantallas, aplicación y clave de firma permanente. Android v2.9 (versionCode=20).

## v3.0 · Sincronización cercana de teléfonos y precios legibles (13/11/2026)

### Sincronización Android
- Botón **Sincronizar** en Inicio y Configuración: un teléfono toca Compartir datos y otro Buscar teléfono. Con Bluetooth y Wi-Fi activados, ambos comparan el mismo código de seguridad para aceptar el enlace.
- Google Nearby Connections en modo P2P_POINT_TO_POINT: datos cifrados entre teléfonos cercanos, sin Firebase ni servidor propio. Requiere Servicios de Google Play. No actualiza teléfonos que estén lejos ni funciona automáticamente sin abrir la app.
- Intercambia y combina en ambos teléfonos clientes, agenda, equipos, presupuestos, remitos, trabajos frecuentes y texto de informes, sin reemplazar toda la base del otro.
- Las fechas de modificación y las marcas de eliminación permiten distinguir nuevos, actualizados y borrados. Si dos personas editan el mismo registro, EYR conserva la modificación más reciente y avisa del conflicto.
- Los posibles números de presupuesto o remito repetidos al trabajar ambos offline **se avisan**, sin renumerar automáticamente documentos anteriores.
- Las **fotos JPG de informes permanecen en el celular de origen**, no se transfieren en esta sincronización. Se conserva la copia ZIP completa para trasladar las imágenes. Los informes recibidos no crean referencias a fotografías ausentes.
- El intercambio usa archivos temporales privados transferidos mediante Nearby, validados antes de aplicar cambios. Se recomienda mantener copias ZIP/JSON adicionales.
- Permisos de dispositivos cercanos solo cuando se utiliza esta función. Los equipos deben estar próximos con la app abierta. Sin Servicios de Google Play el método de respaldo sigue disponible.

### Miles y centavos en pesos argentinos
- Los campos monetarios de Presupuestos, Remitos y trabajos frecuentes ahora incorporan miles al escribir, por ejemplo: 850000 -> 850.000 y 2200000 -> 2.200.000.
- Para centavos se usa coma: 1.250,50. Los valores se conservan numéricos en cálculos y PDF; cantidades y porcentajes no se modifican.
- Android **v3.0** (versionCode 21), mismo identificador y firma estable, instalable encima de v2.9.


## v3.0.1 · Corrección de detalle económico en presupuestos y remitos (13/11/2026)

- **Corrección del error informado en vista previa:** al escribir `250.000` en el precio unitario, ahora el detalle económico, el subtotal y el total general muestran todos **$250.000**. Antes algunos componentes usaban `Number('250.000')` y mostraban incorrectamente $250 mientras el total calculado era correcto.
- Actualizados cálculos para **vista previa detallada**, **por rubros**, **PDF de presupuestos**, **PDF de remitos** (original y duplicado) y **remito generado desde un presupuesto**. Se usa un convertidor de importes compatible con puntos de miles, coma decimal y números ya almacenados.
- El valor guardado continúa siendo numérico; los formularios mantienen separador de miles y teclado decimal. No se alteran registros, fotografías, firma de APK ni sincronización cercana v3.0.
- Pruebas de regresión de vista previa y PDFs con una línea de instalación por `250.000`, tanto antes como después de guardar.
- Android **v3.0.1**, `versionCode=22`, actualizable sin desinstalar.


## v3.1 · Informe técnico formal asistido, local y revisable

- Integra el formato de los informes **EYR Surrey 619AEQ1208** y **EYR LG LS-H186G3L0** elaborados el 16/11/2026: franja superior azul petróleo/turquesa, encabezado Informe técnico, datos de EYR, cliente, tabla del equipo, observaciones, diagnóstico, reparabilidad, conclusión en recuadro celeste, recomendaciones, declaración de finalidad, firmas y páginas numeradas. El anexo fotográfico se genera opcionalmente a partir del archivo local de fotos del informe de visita.

- Accesos en **Inicio → Informe técnico formal**, **Agenda → visita → Informe técnico formal** y **Visita → Informe y fotos → Crear informe formal**.

- **Asistente en tres pasos**: 1. Datos de equipo, síntomas, componentes y estado; 2. Repuestos, adaptaciones, causa evaluada, recomendación y destinatario; 3. revisión y edición de cinco secciones en lenguaje técnico profesional, PDF y envío.

- El técnico puede escribir en lenguaje cotidiano («motor forzador quemado y plaqueta dañada») y tocar **Detectar componentes en mis notas**. El analizador local propone componentes/estados para revisión, sin dar por verificada ninguna conclusión, causalidad ni falta de repuestos.

- **Control de afirmaciones**: no se afirma baja tensión, inexistencia de repuestos, falta de viabilidad de una adaptación o irreparabilidad si el técnico no lo selecciona expresamente. La relación causal, cuando se declara, se describe como compatible u orientativa. El lenguaje nunca constituye una certificación autónoma de EYR.

- Los datos del cliente/equipo se toman de la visita y se pueden corregir; el informe formal se guarda dentro del registro `reports[].formal`, sin reemplazar observaciones ni fotos de la herramienta anterior. La revisión final es editable y los informes se generan íntegramente sin servidor ni servicios de IA externos.

- **PDF** con anexos fotográficos y flechas de señalización opcionales, directamente desde el teléfono. Si las fotos están solo en el otro celular y no se importaron, se omiten sin alterar el informe. 

- Android v3.1, `versionCode=23`; misma firma permanente, instalaciones sobre v3.0.1 sin pérdida de datos.

## v3.2 · Firma electrónica opcional al entregar un remito (10/12/2026)

- **Remito tradicional**: se conserva el flujo de Original y Duplicado sin firma electrónica para empresas, hoteles, talleres y clientes que solo piden remito y factura por correo.
- **Remito de visita a domicilio**: desde el listado se puede elegir **Solicitar firma** en un remito guardado; también se agregó **Guardar y pedir firma** en la creación. El cliente ve el trabajo detallado, indica su estado de recepción, añade observaciones, lee la constancia y puede firmar con el dedo o lápiz en la pantalla del teléfono.
- Estados posibles, siempre seleccionados expresamente por el firmante: **Recibido, sin verificar el funcionamiento técnico**, **Recibido conforme con lo detallado** o **Recibido con observaciones**. En este último caso la observación escrita es obligatoria.
- La constancia no implica renuncia a garantías ni derechos del consumidor, ni sustituye factura, ni establece automáticamente que el equipo funciona correctamente. Es **firma electrónica simple manuscrita**, no firma digital certificada.
- Se registran nombre del firmante, estado elegido, observaciones, fecha y hora del dispositivo, texto aceptado y los trazos de firma como coordenadas vectoriales compactas. No se sube una imagen a servidor. Estos datos se incluyen en el respaldo local y en la sincronización cercana ya existente.
- El PDF de **Original y Duplicado** lleva la firma dibujada en el campo Recibido por, nombre, fecha/hora y estado de recepción. También reproduce una copia de los conceptos del remito tal como se encontraban al momento de la firma.
- Después de firmar, la interfaz bloquea **Editar** y **Eliminar** el remito. Para corregir o modificar trabajos, se duplica como documento nuevo **sin copiar la firma**. Una firma electrónica sencilla no vuelve un archivo imposible de manipular fuera de la app; conservar PDF enviado y respaldos sigue siendo importante.
- La firma es absolutamente **opcional**. Si el cliente no quiere firmar o no está presente, el remito sin firma y sus casilleros imprimibles siguen funcionando como antes.
- Android v3.2, versionCode 24, instalación actualizable con firma permanente sobre v3.1.

- Al finalizar la firma aparecen los botones **Ver PDF** y **Enviar copia**, para entregar inmediatamente el remito firmado sin volver al listado. La visita ofrece también un acceso directo **Remito y firma**, que precarga cliente, domicilio y descripción del trabajo.

## v3.2.1 · Horario de firma en formato 24 horas (10/12/2026)

- El comprobante de firma en pantalla y el PDF de remito firmado (ORIGINAL y DUPLICADO) muestran hora en **formato de 24 horas**, sin AM/PM: por ejemplo **10/12/2026, 19:05** y no **07:05** por la tarde.
- Se conserva la zona horaria registrada junto con la firma para que la hora se vea igual incluso si el remito se abre en el otro teléfono tras sincronizar. No se alteran los instantes guardados ni las firmas existentes: los PDF históricos pueden regenerarse con el nuevo formato.
- Nuevas pruebas automáticas verifican 07:05 por la mañana, 19:05 por la tarde y el horario en ambas copias del PDF.
- Android **v3.2.1** (versionCode 25), actualizable sin desinstalar y con la misma firma permanente.

## v3.3 · Navegación simplificada, visita central y presupuestos sin repeticiones (10/12/2026)

- **Revisión completa de navegación móvil:** la barra inferior muestra cinco accesos sin desplazamiento horizontal ni botones cortados: **Inicio, Agenda, Presup., Remitos y Más**. **Más** agrupa Clientes, Catálogo, Trabajos frecuentes, herramientas de diagnóstico, informes, sincronización y Ajustes. La barra lateral en pantallas grandes mantiene sus accesos.
- **Inicio** ahora prioriza una acción Nueva visita, accesos compactos, próximas visitas pulsables y presupuestos recientes. Se retiraron las grandes tarjetas promocionales duplicadas. Las herramientas siguen disponibles en un panel desplegable.
- **Agenda:** cada visita tiene botón **Abrir visita**, que lleva a su **pantalla completa** con cliente, fecha, ubicación, contacto, equipo asociado, presupuesto, remito, firma, informe formal, fotos y documentos vinculados. El botón Marcar realizada actualiza el estado sin volver a navegar por formularios. Los accesos desde calendario también abren esta pantalla. Android Atrás vuelve a la pantalla anterior.
- **Presupuesto nuevo**: solo dos presentaciones: **Simple (predeterminado)** y **Formal (empresas / hoteles)**. El simple tiene una sola lista de trabajos con cantidades e importes, sin repetirla en detalle económico. El formal permite servicio y alcance como tareas sin precio y conceptos económicos bien descritos con total (por ejemplo materiales y mano de obra especializada). Datos adicionales y condiciones quedan desplegables para no alargar la pantalla.
- El diseño de PDF sigue el primer ejemplo de EYR enviado por el usuario para el formato simple (filas numeradas con trabajos e importes) y el segundo ejemplo de hotel para el formal (alcance más detalle económico). Ambos conservan logo, datos fiscales, condiciones, observaciones y cantidades con formato argentino.
- **Documentos anteriores:** los presupuestos guardados con modos global / rubros / detallado **se siguen abriendo con su mismo editor, vista previa y PDF anteriores**. La aplicación no migra ni reescribe silenciosamente presupuestos ya guardados; sus importes y datos se mantienen. Los nuevos son simple/formal. Cambiar entre los dos formatos nuevos guarda copias de cada desglose para poder volver y preservar los valores.
- La base local, IDs, clientes, visitas, equipos, remitos firmados, fotos, diagnósticos, informes técnicos, copias de seguridad, sincronización cercana y firma estable se conservan.
- Android **v3.3** (versionCode **26**), instalable encima de v3.2.1 sin desinstalar. Pruebas de humo, PDF, firmas, sincronización y recorridos nuevos en CI.


## v3.4 · Presupuesto global / por ítem / formal asistido (10/12/2026)

- **Banner de Inicio**: corregido el recorte de los personajes y la leyenda; la imagen se muestra completa conservando su proporción, sin altura forzada ni `object-fit: cover`.
- **Tres opciones claras de presupuestación**: **Simple · Global** (predeterminado; lista de tareas sin importes parciales + un total), **Simple · Por ítem** (trabajo y precio en una sola lista), y **Formal · Empresa** (nombre del servicio, alcance detallado y conceptos económicos). En los tres modos se conserva el encabezado, datos fiscales y condiciones del PDF EYR.
- **Asistente de redacción formal offline**: el técnico elige tipo de trabajo, equipo o sector, escribe brevemente qué va a hacer y marca únicamente las etapas previstas. EYR propone un nombre de servicio y alcance con lenguaje técnico formal, siempre editables. No inventa fallas verificadas, materiales, tareas ni precios. Los conceptos económicos se sugieren solo cuando no hay importes/conceptos ingresados, y los valores existentes no se modifican.
- **Cambio de modalidad sin borrar información**: el motor conserva copias de las líneas por ítem, las tareas del global y los conceptos formales. Al pasar de global a por ítem puede proponer una primera línea con el total anterior y las restantes a $0, para que el técnico distribuya los importes; nunca cambia el total sin que se vea. Los presupuestos históricos en los modos global/rubros/detallado continúan siendo compatibles.
- **PDF**: en Global los trabajos aparecen como lista sin precios individuales, con un único Total general; por ítem muestra una sola tabla numerada con importes; Formal conserva el alcance y desglose económico para hoteles y empresas.
- **Sin nube ni servicios de IA externos**. Android v3.4, versionCode=27, firma permanente conservada para actualizar encima de v3.3 sin desinstalar.


## v3.4.1 · Asistente de presupuestos sin tecnicismos (10/12/2026)

- Se simplifica **Formal · Empresa → Asistente** a **un único cuadro**: «¿Qué trabajo hay que hacer?». El técnico puede escribir «Instalar un aire acondicionado» o explicar el trabajo como lo contaría a otro compañero. Un único botón **Mejorar la redacción** propone un título formal y, solo si la descripción trae detalles diferentes, un alcance con esas tareas. Todo queda editable.
- Se eliminaron las preguntas técnicas (tipo de trabajo, equipo/sector y seis casilleros de etapas) que generaban dudas. Si el texto solo dice «Instalar un aire acondicionado», el borrador queda en «Instalación de aire acondicionado», **sin añadir un alcance que repita el título**.
- En trabajos con más detalles («Cambiar burletes de las cuatro puertas, sacar los viejos y revisar que cierren bien») se separan las tareas expresamente indicadas. No se presuponen materiales, diagnósticos confirmados, pruebas realizadas, precios, ni reemplazos que dependan de una inspección. Los condicionales (por ejemplo, «carga de gas si hace falta») conservan su carácter condicional.
- Redacción guiada y local con reglas de vocabulario habituales de refrigeración; **no es IA generativa ni consulta servicios en línea**. El técnico puede revisar y corregir todo antes de compartir el PDF. Si vuelve a generar después de editar manualmente el texto, se solicita confirmación para no pisar la corrección. Los importes existentes jamás se sobrescriben.
- Se conserva la compatibilidad con los presupuestos formales ya guardados (incluido el asistente anterior), los presupuestos simples Global/Por ítem, la firma de remitos, el formato del PDF, la agenda, las fotos, los informes y la sincronización.
- Android **v3.4.1**, versionCode **28**, misma clave de firma permanente: actualizable encima de v3.4 sin desinstalar y sin cambiar el almacenamiento.


## v3.5 · IA externa opcional para presupuestos e informes, PDF EYR conservado (10/12/2026)

- En **Formal · Empresa**, el técnico completa cliente, texto sencillo del trabajo y elige **precio global o detallado**; puede tocar **Generar presupuesto con IA**. El servicio devuelve solo título y alcance. EYR utiliza el PDF propio, conserva importes/cantidades y abre **Vista previa** para revisar antes de guardar o compartir. El cliente, CUIT, domicilio, precios y archivos jamás se envían.
- En **Informe técnico formal**, la etapa final ofrece **Preparar informe con IA**: envía exclusivamente el borrador técnico generado a partir de las observaciones y comprobaciones que el técnico marcó; **no envía nombres, domicilio, DNI/CUIT, serie ni imágenes**. La IA reformula las cinco secciones, editables antes de generar el PDF usual. No sustituye la verificación técnica.
- **Sin conexión o sin cuenta externa:** siguen disponibles los asistentes locales, la redacción editable y la generación de PDF; ninguna función existente depende de la nube. No se hicieron cambios a la base de clientes, agenda, presupuestos antiguos, remitos firmados ni sincronización cercana.
- **Configuración segura:** EYR → Más → Ajustes → Conectar IA. Se ingresa la dirección del intermediario privado en Cloudflare Workers y su código de acceso. El **código se guarda solo durante la sesión**; no viaja en la base, backups ni sincronizaciones. **Nunca poner la clave API de Gemini en la APK ni en GitHub.**
- El servidor Cloudflare Worker vive en `worker/eyr-ai/`; usa Gemini API con respuestas JSON estructuradas, secrets, validación, límite de tamaño y límite aproximado por IP. Su despliegue requiere la intervención del responsable: una cuenta Cloudflare y una clave Gemini. **La APK por sí sola no incluye una conexión IA operativa ni puede generar respuestas de IA hasta que se configure el intermediario.** Ver `worker/eyr-ai/README.md`.
- Las cuentas y proveedores externos pueden cobrar según consumo; consultar límites de cuota, políticas de datos y costos antes de activarlos. El Worker limita solicitudes, pero no garantiza un techo estricto de gasto.
- Android v3.5 (`versionCode=29`), firma permanente sin cambios, actualizable encima de v3.4.1. Nuevas pruebas automáticas no hacen llamadas pagas a Gemini.
