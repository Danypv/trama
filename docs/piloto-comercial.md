# Piloto comercial TRAMA · 29 de diciembre de 2026

## Alcance

Profundidad antes de amplitud: Chevignon, Levi's, Americanino. Vélez queda para una segunda etapa. Las trece marcas restantes en el inventario incluido Vélez se mantienen registradas, no activas para importación en esta fase.

Meta orientativa: 300 referencias de catálogo por marca, 900 total. Categorías prioritarias: jeans, camisas, polos, camisetas, pantalones y chaquetas. No confundir referencias con variantes ni generar cifras de cobertura sin verificación.

## Protocolo de comparación

- Empezar por jeans slim para hombre y después repetir en las demás categorías.
- Comparar mercado CO, moneda COP, canal, categoría y silueta. Identificar variantes cuando la ficha las distingue.
- Registrar el precio de venta y precio de referencia solo cuando están publicados y verificables; distinguir oferta de precio normal.
- No asumir que una talla listada tiene disponibilidad real ni que la muestra es representativa.
- Los resultados de buscadores pueden corresponder a páginas rastreadas días atrás; no presentar esa fecha como observación vigente ni usar el día de consulta como fecha del precio.
- Guardar únicamente datos factuales compatibles con las condiciones de acceso y reutilización; sin imágenes, descripciones promocionales, costos internos ni ventas.
- Mantener autorizaciones actuales. No activar rastreo masivo sin verificar condiciones y mecanismos de acceso; los importadores deben rechazar marcas fuera del piloto.

## Estado de muestra

Se identificaron mediante una consulta documental fichas reales comparables de jeans slim para hombre en las tres tiendas. La información indexada permite localizar referencias, composición y precios publicados, pero no confirma vigencia actual ni autorización de recolección masiva. Los precios de esa muestra no se han publicado en el sitio ni agregado a la rama datos.

Ejemplos de enlaces para verificación manual:
- [Chevignon 330E005](https://www.chevignon.com.co/jean-slim-fit-para-hombre-330e005-azu193924/p)
- [Americanino 539H302-NEG194004](https://www.americanino.com/jean-hombre-slim-fit-539h302-neg194004/p)
- [Levi's 04511-5989](https://www.levi.com.co/511-slim-jeans-levis-para-hombre-slim-234204-1/p)

El dominio, la moneda y los datos de cada ficha deben volver a comprobarse en una observación efectiva. La muestra documental no aumenta el contador de productos de TRAMA.


## Primera meta operativa: 150 referencias

La meta intermedia se reparte en 50 referencias distintas por marca, con precio
positivo observado en una fuente autorizada. La meta de 900 permanece como
horizonte posterior. Variantes de color o talla no multiplican referencias; un
exceso de una marca no compensa el déficit de otra.

El coordinador `python -m colector.piloto_150` comprueba las tres marcas y
emite un informe de preparación sin acceso a red. Para diagnosticar la muestra
documental de uso privado (no incluir el CSV en Git):

```sh
python -m colector.piloto_150 --documental /ruta/privada/cosecha.csv
```

Un CSV de observaciones indexadas solo alimenta el contador documental, sujeto
a la ventana de 15 días (antigüedad conservadora de la copia y de la consulta).
No se transforma en observaciones operativas ni en un catálogo publicable.

### Ejecutar una cosecha

Con autorización documentada por marca, preparar un manifiesto privado JSON
con las claves exactas de las marcas y un feed reciente por marca, por ejemplo:

```json
{
  "Chevignon": {"formato":"csv","archivo":"/ruta/privada/chevignon.csv","fecha":"AAAA-MM-DD"}
}
```

La fecha es la de observación efectiva del feed. Usar el contrato del
importador de feeds, no el CSV documental. Las fuentes sin feed y con
automatización VTEX expresamente autorizada pueden consultarse con `--red`.
Las páginas VTEX deben estar aprobadas en la configuración; se consulta
robots.txt y se respetan sus reglas. La extracción no usa mecanismos de
evasión. No activar opciones en ausencia del soporte de autorización.

```sh
python -m colector.piloto_150 --manifiesto /ruta/privada/manifiesto.json --red --salida /ruta/privada/ejecucion-nueva
```

La salida debe ser un directorio nuevo, externo al repositorio. Incluye
lotes por marca e informe agregado. El informe muestra estados de bloqueo,
faltantes, fuentes autorizadas, referencias y variantes; no contiene precios
ni archivos de origen. Un fallo por marca no impide procesar las demás.
La ejecución no publica ni reemplaza datos activos. Una vez habilitadas las
fuentes, este comando se puede programar en un entorno privado con un
directorio nuevo por ejecución y los feeds actualizados. No almacenar lotes
privados en artefactos, logs ni commits de este repositorio público.

Estado 29-dic-2026: 49 referencias documentales (50 fichas de variantes)
en el CSV privado; ninguna de ellas se ha comprobado como referencia operativa
del nuevo colector. La verificación de fuente y autorizaciones es el paso
pendiente antes de activar la cosecha recurrente.

## Vía documental mediante índice web

El adaptador `colector.indice_web` procesa evidencias de fichas obtenidas por
un proveedor de búsqueda web (no realiza consultas a las tiendas ni elude
controles). El proveedor externo debe obtener las fichas con sus mecanismos
permitidos. Se limita a los tres dominios oficiales y excluye copias de edad
desconocida o superior a una semana, fichas sin referencia o precio principal,
género no confirmado y dominios no permitidos. Distingue polos, camisetas,
camisas, jeans y chaquetas. No convierte un precio indexado en vigente.

Entrada privada JSON: objetos con `url`, `age` (por ejemplo `today`,
`yesterday`, `last week`, `3 days ago`), `h` (título visible),
`p` (línea de precio principal), `ref` (referencia visible),
`mat` y `col` (opcionales). Las confirmaciones explícitas
`genero_confirmado`, `fit_confirmado` y `sleeve_confirmed` solo se
pueden aportar cuando la ficha las sustenta. No se guardan imágenes ni
descripciones promocionales. La evidencia se obtiene de un índice externo:
GitHub Actions no tiene acceso al proveedor de búsqueda utilizado durante
la sesión de investigación.

```sh
python -m colector.indice_web /privado/evidencia.json --base /privado/base.csv --salida /privado/nueva.csv
python -m colector.piloto_150 --documental /privado/nueva.csv
```

La primera cosecha por lotes del índice (29-dic-2026) evaluó 51 fichas
recuperadas de 54 URL candidatas nuevas, aceptó 38 variantes y rechazó 13
por antigüedad o incompletitud; la base privada acumuló 88 fichas de variantes,
85 referencias únicas (25 Chevignon, 35 Americanino, 25 Levi's).
El estado operativo directo permanece bloqueado: no se ha confirmado ningún
feed o endpoint autorizado, y no se han publicado estos datos.

## Seguimiento semanal de precios indexados

La cosecha documental del 29-dic-2026 alcanzó **155 referencias únicas**:
50 Chevignon, 50 Americanino y 55 Levi's (161 variantes). Los datos se
conservan en el espacio privado, no en el repositorio. Ninguna referencia
ha sido confirmada en tiempo real por un feed o endpoint autorizado.

Para renovar una base documental, usar `actualizar_indice` en lugar de
`indice_web` (el último conserva los duplicados anteriores por diseño):

```sh
python -m colector.actualizar_indice --base /privado/base.csv --evidencia /privado/evidencia.json --salida /privado/corriente.csv --informe /privado/cambios.json
```

El comparador identifica por marca, referencia y variante, exige misma URL y
solo renueva cuando los intervalos de fechas de indexación no se solapan.
No interpreta una copia antigua como una observación nueva; elimina del
conjunto activo las fichas cuya fecha conservadora de indexación supera 14
días de antigüedad. Si dos fichas nuevas son contradictorias, no sustituye
el registro previo. No confunde un cambio de precio indexado con un cambio
vigente confirmado en tienda. El proceso necesita evidencia reciente del
proveedor externo en cada ejecución; no crea acceso a las API de las marcas.

## Consulta privada en el comparador

El buscador incorpora un selector de archivos CSV de cosecha documental
en «Consultar una cosecha privada». Cada archivo se lee en memoria de la
pestaña con File API, sin envío al servidor, persistencia local ni
publicación. Los precios se rotulan como indexados, con la fecha de consulta
y antigüedad de la copia; se excluyen fichas fuera de la ventana de 15 días.
El importador valida esquema, mercado, dominios, referencias y variantes,
precios, composición y duplicados. Una carga incompatible conserva el
catálogo anterior. «Volver a la muestra pública» retira los registros de la
pestaña. Al cerrar/recargar, se debe seleccionar de nuevo el CSV. El archivo
de la tarea semanal se carga de la misma forma; la automatización privada
no publica datos ni alimenta directamente GitHub Pages.

Pruebas sintéticas: `node --test pruebas/catalogo-local.test.js pruebas/buscador-local.test.js`.
Para comprobar el archivo real sin incluirlo en Git, establecer
`TRAMA_CSV_PRIVADO` con la ruta externa de la cosecha inicial de 155
referencias. Esta prueba valida los datos y la lógica de interfaz con un DOM
simulado; la prueba de navegador responsive se realiza separadamente.
