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
