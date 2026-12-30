const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../sitio/catalogo-local.js');
const fields=['marca','referencia','codigo_variante_observado','categoria','silueta','precio_observado_COP','precio_base_mostrado_COP','color_declarado','composicion_declarada','antiguedad_indice_reportada','url_oficial','fecha_consulta','mercado','genero','estado_precio','publicado_en_trama','nota_control_calidad'];
const example=['Chevignon','339G004','AZU154020','Jeans','Slim','174950','349900','Azul','98% algodón; 2% elastano','hoy','https://www.chevignon.com.co/jean-slim-fit-para-hombre-339g004-azu154020/p','2026-12-29','CO','Hombre','indexado_no_confirmado_en_vivo','no',''];
const asCSV=rows=>'\uFEFF'+[fields,...rows].map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n');
const modify=(index,value)=>example.map((v,i)=>i===index?value:v);
test('referencias y variantes distintas, fecha y precio indexado',()=>{
 const r=api.parse(asCSV([example,modify(2,'NEG194004')]),'2026-12-29');assert.equal(r.references,1);assert.equal(r.variants,2);assert.equal(r.products[0].price,174950);assert.equal(r.products[0].priceStatus,'Indexado · no confirmado en vivo');assert.equal(api.cotton(r.products[0]),98);
});
test('no cuenta las fichas vencidas',()=>{const r=api.parse(asCSV([example]),'2027-01-13');assert.equal(r.expired,1);assert.equal(r.references,0);});
test('fecha futura y fechas inválidas',()=>{assert.throws(()=>api.parse(asCSV([example]),'2026-12-28'));assert.throws(()=>api.parse(asCSV([modify(11,'2026-02-30')]),'2026-12-29'));});
test('rechaza dominios desconocidos, importes inconsistentes, HTML y variantes repetidas',()=>{for(const r of [modify(10,'https://evil.example/p'),modify(10,'https://www.chevignon.com.co.evil.example/p'),modify(6,'100'),modify(4,'<img>'),modify(8,'99% algodón')])assert.throws(()=>api.parse(asCSV([r]),'2026-12-29'));assert.throws(()=>api.parse(asCSV([example,example]),'2026-12-29'));});
test('exportación documental preserva contrato y se puede cargar otra vez',()=>{const r=api.parse(asCSV([example]),'2026-12-29');const restored=api.parse(api.encode(r.products),'2026-12-29');assert.equal(restored.products[0].ref,example[1]);});
test('escape de texto y material reciclado',()=>{assert.equal(api.escapeHtml('<img> & "'), '&lt;img&gt; &amp; &quot;');const r=api.parse(asCSV([modify(8,'60% algodón; 38% algodón reciclado; 2% elastano')]),'2026-12-29');assert.equal(api.cotton(r.products[0]),98);});
test('edad relativa usa el extremo conservador',()=>{const r=api.parse(asCSV([modify(9,'última semana')]),'2027-01-06');assert.equal(r.expired,1);});


test('catálogo ampliado admite dominios oficiales y géneros sin aceptar páginas de categorías',()=>{
 const r=example.slice();
 r[0]='Mango';r[1]='37031400';r[2]='37031400-01';r[3]='Camisas manga larga';r[10]='https://shop.mango.com/co/es/p/hombre/camisas/lino/camisa-regular-fit-100-lino/37031400/01/00';r[13]='Hombre';
 assert.equal(api.parse(asCSV([r]),'2026-12-29').products[0].brand,'Mango');
 r[10]='https://shop.mango.com/co/es/hombre';assert.throws(()=>api.parse(asCSV([r]),'2026-12-29'),/fuera de la fuente/);
 r[10]='https://www.zara.com/co/es/jeans-slim-fit-basico-p00774333.html';assert.throws(()=>api.parse(asCSV([r]),'2026-12-29'),/fuera de la fuente/);
 const f=example.slice();f[0]='Naf Naf';f[1]='790G006';f[2]='790G006-AZU183928';f[10]='https://www.nafnaf.com.co/jean-flare-tiro-alto-790g006-azu183928/p';f[13]='Mujer';
 const product=api.parse(asCSV([f]),'2026-12-29').products[0];assert.equal(product.brand,'Naf Naf');assert.equal(product.gender,'Mujer');assert.match(product.name,/mujer/);
});
test('cosecha de ampliación privada conserva 13 marcas nuevas',{skip:!process.env.TRAMA_CSV_AMPLIADO},()=>{
 const data=require('node:fs').readFileSync(process.env.TRAMA_CSV_AMPLIADO,'utf8');
 const r=api.parse(data,'2026-12-29');assert.equal(r.brands,13);assert.equal(r.references,62);assert.equal(r.variants,63);assert.equal(r.expired,0);
});
