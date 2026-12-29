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
