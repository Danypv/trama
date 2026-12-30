# Trama · DE+ Lab

Observatorio de inteligencia de moda y retail.
Dirección pública oficial prevista: https://somosdemas.com/lab/trama/

## Estado 0.1
Comparador y observatorio responsive; identidad oficial de DE+Lab (isotipo y fuentes
de Ciencia en la ciudad, amarillo #ffb600), imagen de denim original, tres fichas
manuales enlazadas a su fuente. No son datos actuales ni representativos.
Se incluye un adaptador inicial a la TRM pública y un generador de informe con enlaces.
La recolección de catálogos, noticias y precios frecuentes requiere revisar cada fuente;
no está activada. Las fuentes candidatas están en config/fuentes.json.

## Independencia y publicación
main contiene el código y los datos iniciales; datos conserva las observaciones y reportes.
Para integrar, el repositorio principal copia sitio/ y superpone sitio/datos/ e informe.html
de la rama datos en /lab/trama/. No definir CNAME propio ni modificar DNS.
Los datos faltantes no se inventan. Las relaciones entre productos y ofertas por canal
deben verificarse por referencia, mercado, variante y fuente. No se publican datos privados.

## Validación
python -m unittest discover -s pruebas
node --check sitio/app.js

## Actualización local (sin consultar red)
python -m colector.actualizar --sin-red --informe

## Actualización automática
El flujo programado realiza dos intentos diarios para la TRM, conserva la última
observación válida ante fallos y genera informe el domingo al segundo intento.
La rama datos es necesaria antes de la primera ejecución. El flujo no cosecha tiendas aún.

### Lenguaje y experiencia de consulta

`sitio/vocabulario.js` mantiene el vocabulario editorial de Trama separado de las fuentes. La búsqueda admite términos técnicos y expresiones cotidianas, pero no altera los nombres de producto, referencias ni composiciones originales. Las definiciones son orientativas; los conceptos y colecciones publicados por cada marca necesitan registros con fuente y fecha. Las siluetas no se consideran equivalentes por defecto. No se deducen procesos, calidad o indicadores internos a partir de las fichas.

Validación local: `node --test pruebas/vocabulario.test.js` y `python -m unittest discover -s pruebas`.

### Perfil de conceptos por marca

`sitio/conceptos.js` conserva ejemplos observados por marca, tipo, alcance, URL y fecha. La selección manual no es una medición de tendencias ni un catálogo cosechado. Fruta Fresca se representa como canal multimarca. El vocabulario común se mantiene separado. No se convierte una afirmación comercial en una certificación.

La búsqueda y el selector de siluetas usan los nombres observados en los datos y equivalencias editoriales específicas. No se presume equivalencia entre siluetas de marcas diferentes.


### Política de gratuidad y trazabilidad

Trama utiliza exclusivamente fuentes gratuitas con condiciones de acceso y reutilización compatibles con el proyecto. No contrata suscripciones ni APIs de pago. No elude controles ni publica información privada. Si no existe un dato gratuito verificable, se marca como sin dato y se registra la causa.

Pulso digital está planificado en `config/fuentes.json`, pero no hay un colector de tráfico activo. Google Trends mide interés de búsqueda relativo, no sesiones; las herramientas de tráfico externo ofrecen estimaciones si hay cobertura. No se publicarán cifras sin URL de evidencia, metodología, fecha, periodo, geografía, alcance y naturaleza de la medida. Los indicadores se compararán solo bajo condiciones homogéneas y no se mezclarán datos de diferentes proveedores, mercados o escalas incompatibles. Los datos de terceros solo se redistribuyen cuando lo permitan sus condiciones. El coste planeado de fuentes es COP 0.


### Retención de observaciones

Ventana móvil de 15 días calendario en America/Bogota: día de ejecución más 14 días previos. Cada ejecución recorta la serie TRM, aun con fallos de consulta; se conserva separada la última observación válida, identificando si su vigencia terminó. Un único informe semanal reemplaza el anterior. El catálogo manual inicial y las fuentes/metodología no se purgan, pues no son series históricas. Cuando se incorporen colectores comerciales, conservar el catálogo vigente y purgar sus observaciones fechadas fuera de la ventana; sin guardar capturas brutas indefinidamente. La depuración afecta los datos activos que lee la interfaz, no elimina el historial de commits de Git; no se reescribe la rama.


### Primera cosecha piloto: importación autorizada

Chevignon y Vélez son las primeras fuentes candidatas. Sus condiciones restringen la reproducción de contenido; el registro incluye enlaces a esos términos. No se habilita un rastreador de catálogos sin aclarar automatización y reutilización. Los permisos se registran por marca, fuente y alcance antes de activar la importación. No se solicitan datos internos o privados de la empresa.

El validador `python -m colector.importar_catalogo lote.json` verifica un lote JSON autorizado, mercado CO, moneda COP, dominio, referencia, variante, fecha, precios y composición. Acepta datos faltantes sin inventarlos, rechaza duplicados y observa la ventana de 15 días. Solo valida; no descarga ni publica. Se requiere una fuente autorizada registrada (`importacion_autorizada: true`) y una decisión separada para incorporar el lote al sitio. Ejemplo de contrato vacío en `config/lote_catalogo.json`. No subir lotes de origen interno ni documentación confidencial al repositorio público.

### Piloto de catálogos estructurados

Ver [auditoría de diciembre de 2026](docs/auditoria-catalogos.md). El módulo
`colector.catalogo_vtex` convierte respuestas compatibles con VTEX en lotes
validados sin publicar. Permite lectura de archivos autorizados y modo de red
solo con origen, páginas y permisos explícitos registrados. Ejemplo de uso
tras registrar autorización, con la fecha efectiva de la observación:

```bash
python -m colector.catalogo_vtex Chevignon --archivo /tmp/exportacion-autorizada.json --fecha AAAA-MM-DD --salida /tmp/lote-revisable.json
```

No activar automáticamente ni guardar lotes privados en Git. Las pruebas
sintéticas no equivalen a comprobar el acceso real ni a una cosecha.

### Descubrimiento por mapas XML

Auditoría directa del 21 de diciembre: ocho mapas, 6.531 entradas de enlaces
en Chevignon, Americanino y Vélez; no equivalen a referencias únicas ni oferta
vigente. Ver [auditoría](docs/auditoria-catalogos.md).
El módulo `python -m colector.mapas_catalogo MARCA archivo.xml` permite analizar XML
obtenido con autorización registrada sin consultar fichas individuales ni publicar.

### Ingesta alternativa de feeds autorizados (29-dic-2026)

Ver [inventario de 16 marcas](docs/auditoria-catalogos.md) y [plantilla CSV](config/plantilla_feed.csv).
Después de confirmar permiso, formato, mercado CO/COP y alcance autorizado en la configuración:

```bash
python -m colector.feeds_catalogo Chevignon /tmp/catalogo.csv --formato csv --fecha AAAA-MM-DD
python -m colector.feeds_catalogo Chevignon /tmp/catalogo.xml --formato rss --fecha AAAA-MM-DD --salida /tmp/lote-revisable.json
```

Sin salida solo presenta cobertura. Los precios de CSV son enteros COP sin separadores; los materiales son JSON de porcentajes. La fecha debe corresponder a la observación real. RSS admite el formato Merchant RSS 2.0; se omiten fotos, descripciones y campos ajenos al contrato. El lote no se publica y debe permanecer fuera del repositorio. Los datos reales requieren permiso explícito; no guardar credenciales ni exportaciones privadas.

### Piloto concentrado

[Protocolo del piloto](docs/piloto-comercial.md): Chevignon, Levi's y Americanino; meta orientativa de 900 referencias. Vélez y el resto permanecen en espera; los importadores respetan este límite sin alterar las autorizaciones existentes. No hay nuevos productos publicados.


## Seguimiento de cortes privados y sincronización de carpeta

El buscador admite dos archivos CSV fechados: la base
`TRAMA_cosecha_155_referencias_2026-12-29.csv` y los siguientes
`TRAMA_seguimiento_semanal_AAAA-MM-DD.csv`. Los nombres son el corte,
no la fecha de la observación de cada ficha. El Observatorio muestra
días entre cortes, cambios en COP y %, y variantes sin renovación,
no comparables, nuevas, ausentes o vencidas. Ausencia no equivale a
retiro de inventario. La comparación exige la misma marca, referencia,
variante y URL, y un intervalo de evidencia inequívocamente posterior.
No calcula una variación si el precio no fue verificado con evidencia nueva.

En navegadores compatibles con File System Access, «Vincular carpeta
privada» solicita permiso de lectura para una carpeta dedicada a TRAMA.
Revisa cada minuto los dos CSV fechados más recientes mientras la
pestaña permanece abierta; no transmite archivos, no escribe en el
dispositivo y no conserva permisos ni datos al recargar la página.
Sin esta API (incluidos navegadores móviles no compatibles), seleccionar
dos CSV manualmente da la misma comparación. La automatización semanal
debe depositar los archivos en esa carpeta mediante un canal privado:
la Library de ChatGPT no se conecta al navegador por sí sola.
No se cambia la rama datos, no se habilitan importaciones de las marcas
y no se publican los registros privados.

Pruebas: `node --test pruebas/*.test.js` (datos sintéticos);
`TRAMA_CSV_PRIVADO=/ruta/privada.csv node --test pruebas/*.test.js`
para verificar también la cosecha inicial.

## Sincronización privada de Google Drive (piloto)

La opción «Conectar Google Drive» usa Google Identity Services y el
Selector de Google con el alcance por archivo `drive.file`. El selector
solo admite archivos JSON y el código solo lee el archivo elegido llamado
`TRAMA_catalogo_privado.json`. No solicita acceso a toda la unidad ni
publica registros; no guarda tokens ni precios. El identificador del archivo y la configuración OAuth pública se incluyen en la aplicación; no son credenciales. Google Drive verifica los permisos de cada lectura. La clave de navegador solo se requiere si Google pide vincular el archivo por primera vez; no se necesita almacenamiento local para ingresar de nuevo. Una vez autorizada, la pestaña consulta Drive cada cinco minutos;
al vencer la sesión, se debe volver a conectar. La primera conexión requiere
un proyecto de Google Cloud sin facturación, APIs Drive y Picker habilitadas,
cliente OAuth web con origen `https://somosdemas.com`, número del proyecto y
clave de API restringida a Picker/Drive y a `https://somosdemas.com/*` y
`https://docs.google.com/*`. La clave de API del navegador no es un secreto
OAuth. No utilizar contraseñas, tokens ni secretos de cliente.

El JSON privado contiene `format: trama-sync-v1`, `current: {date,csv}` y
`previous: null | {date,csv}`. Para preparar un nuevo corte:
`node colector/preparar_sync_drive.js anterior.json nuevo.csv AAAA-MM-DD salida.json`.
Escribe solo un archivo nuevo fuera del repositorio. La tarea semanal
actualiza el mismo ID de Drive después de validar el paquete, verificando
la identidad, privacidad y checksum de los bytes. Las cifras del índice
no son precios en vivo; las fichas sin evidencia reciente vencen a los 15 días.

### Acceso privado a TRAMA

La portada y la metodología son públicas. El buscador, la comparación y el
observatorio esperan una autorización OAuth y una lectura válida del archivo
privado de Google Drive. La aplicación no publica la cosecha ni sus precios.
Los permisos de Drive, no la visibilidad de los botones, son la barrera real:
el administrador debe agregar cada usuario de prueba en Google Auth Platform
y compartir únicamente el archivo privado con permiso de lector. No activar
«cualquier persona con el enlace». La clave de navegador restringida solo se usa en la vinculación inicial de Google Picker, si el permiso por archivo todavía no existe; no introducir un secreto de cliente.
Cerrar sesión, vencer el token o perder acceso elimina los datos de la pestaña.
El colector semanal mantiene el mismo archivo y conserva los dos últimos cortes.

### Ampliación del catálogo privado

El validador admite los dominios oficiales de las 16 marcas contempladas
en el proyecto, con rutas de ficha compatibles con sus plataformas y género
declarado o desconocido. Esto no habilita automáticamente APIs de comercios
ni concede autorización para una extracción comercial masiva. Se conservan
solo precios y datos factuales con su evidencia, sin estimar inventario ni
descuentos no confirmados. Se valida la ampliación en un paquete privado
independiente antes de reemplazar el archivo activo de Drive, conservando
el mismo identificador de archivo para no perder las autorizaciones.
La ampliación del mismo día no representa un segundo corte semanal.
