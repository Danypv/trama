# TRAMA · Auditoría de catálogos (21 de diciembre de 2026)

## Hallazgo

La rama datos conserva tres referencias manuales. La automatización vigente consulta TRM, no catálogos. No se ha autorizado ningún rastreo comercial. Se verificaron resultados indexados y documentación técnica, no disponibilidad real de endpoints ni existencias.

| Fuente | Evidencia pública | Condiciones | Estado |
|---|---|---|---|
| Chevignon | [Ficha 619G008](https://www.chevignon.com.co/camisa-manga-larga-para-hombre-619g008-bla110601/p) | [Términos](https://www.chevignon.com.co/terminos-condiciones) | Plataforma por verificar; acceso y reutilización pendientes |
| Americanino | [Ficha 819H506](https://www.americanino.com/camisa-hombre-regular-fit-manga-larga-cuello-camisero-819h506-caf191121/p) | [Términos](https://www.americanino.com/terminos-condiciones) | Plataforma por verificar; acceso y reutilización pendientes |
| Levi's | [Ficha A7226-2576](https://www.levi.com.co/camisa-manga-larga-classic-battery-housemark-levis-para-hombre-slim-236390-1/p) | [Términos](https://www.levi.com.co/acerca-de/terminos-condiciones) | Plataforma por verificar; acceso y reutilización pendientes |
| Vélez | [Categoría de accesorios](https://www.velez.com.co/regalos-esenciales) · [Caso VTEX histórico](https://www.apps.ccxcompany.co/es/blog/customer-stories/cueros-velez-duplica-sus-ventas-digitales-con-la-omnicanalidad) | [Términos](https://www.velez.com.co/legal) | VTEX documentado históricamente, implementación actual por verificar |

Las rutas /p no prueban por sí solas que la API VTEX esté disponible. La documentación [Intelligent Search](https://developers.vtex.com/docs/guides/consult-product-search-information) ofrece un esquema candidato con productos y SKU. No se han ejecutado consultas de catálogo contra las tiendas. Las cuatro fuentes tienen condiciones de uso que ameritan aclaración de automatización, uso comercial y redistribución de los campos propuestos.

## Piloto técnico

El adaptador admite una exportación autorizada (lista de productos o objeto con products), o páginas JSON explícitas cuando su acceso se confirme. Utiliza la referencia del fabricante y el ID SKU como variante; conserva categoría, enlace oficial, fecha y oferta del vendedor predeterminado. No deduce tallas, silueta, composición ni disponibilidad física. No publica ni altera los datos de TRAMA. Los precios ausentes se guardan como nulos. Distingue referencias de variantes, cuenta duplicados y descarta discrepancias.

Antes de operar: registrar referencia no confidencial de permiso de importación y publicar los campos autorizados en config/fuentes.json, confirmar CO/COP, especificar páginas HTTPS del origen sin credenciales y autorización separada para automatizar. Si no hay permiso de acceso web, priorizar feed de datos públicos facilitado por la marca con permiso expreso de reutilización. No admitir exportaciones de inventario, ventas, costos u otros datos privados en el repositorio.

El piloto limita la prueba de red a diez páginas previamente aprobadas, consulta robots.txt, espera entre peticiones y detiene la ejecución ante restricciones o errores de red. No tiene paginación automática ni pretende medir cobertura total. Probar con fixtures sintéticos; después, una muestra real bajo los permisos y comparar total por categoría con el catálogo visible. La meta inicial de 500 referencias por marca es orientativa, no un dato observado.

Los lotes se escriben fuera del repositorio para revisión. No hay cambios en GitHub Actions, publicación, imagen de marca ni historial.

## Comprobación directa de mapas XML (21 de diciembre de 2026)

Conteo de elementos loc en los mapas XML de productos declarados por los índices; no se descargaron fichas individuales ni se almacenó la lista de URLs.

| Marca | Índice | Conteos por mapa | Total |
|---|---|---|---:|
| Chevignon | [XML](https://www.chevignon.com.co/sitemap.xml) | 1000 + 1000 + 615 | 2615 |
| Americanino | [XML](https://www.americanino.com/sitemap.xml) | 1000 + 699 | 1699 |
| Vélez | [XML](https://www.velez.com.co/sitemap.xml) | 1000 + 1000 + 217 | 2217 |
| Levi's | [robots.txt](https://www.levi.com.co/robots.txt) | Declara sitemap con doble www, no se verificó índice válido | sin dato |
| Total | 8 mapas | | 6531 |

Son entradas de enlaces; no representan referencias únicas, disponibilidad, ventas ni cobertura total. Las tres primeras tiendas presentan señales técnicas de VTEX en sus reglas e índices; sus API de productos no se han probado. Los robots.txt contienen restricciones de parámetros y otras rutas; una regla de rastreo no concede permiso comercial.

El módulo colector.mapas_catalogo procesa XML autorizado local, separa índices y fichas de producto del resto, verifica origen, deduplica y cuenta enlaces. No consulta fichas ni publica. Se reforzó la evaluación de robots.txt del piloto para grupos repetidos, comodines, anclas y regla más específica; no es una implementación exhaustiva de RFC 9309. Autorizaciones, automatizaciones y sitio público permanecen sin cambios.
