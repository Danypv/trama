const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cat=require('../sitio/catalogo-local.js');
const sync=require('../sitio/drive-sync.js');
const {prepare}=require('../colector/preparar_sync_drive.js');
const header='marca,referencia,codigo_variante_observado,categoria,silueta,precio_observado_COP,precio_base_mostrado_COP,color_declarado,composicion_declarada,antiguedad_indice_reportada,url_oficial,fecha_consulta,mercado,genero,estado_precio,publicado_en_trama,nota_control_calidad';
const csv=(price,date,age='hoy')=>header+'\n'+['Americanino','A','A-AZU','Jeans','Slim',price,300000,'Azul','100% algodón',age,'https://www.americanino.com/a/p',date,'CO','Hombre','indexado_no_confirmado_en_vivo','no',''].join(',');
const bundle=(price,date)=>JSON.stringify({format:'trama-sync-v1',current:{date,csv:csv(price,date)},previous:null});
test('paquete inicial y dos cortes activos se validan',()=>{
 const start=bundle(200000,'2026-12-29');
 const update=prepare(start,csv(180000,'2027-01-04'),'2027-01-04','2027-01-04');
 const p=sync.parseBundle(update,cat,'2027-01-04');
 assert.equal(p.previous.date,'2026-12-29');assert.equal(p.current.date,'2027-01-04');
 assert.equal(cat.parse(p.current.csv,'2027-01-04').products[0].price,180000);
});
test('rechaza repetición, retroceso, fecha futura y cambio ambiguo',()=>{
 const start=bundle(200000,'2026-12-29');
 assert.throws(()=>prepare(start,csv(180000,'2026-12-29'),'2026-12-29','2026-12-29'),/posterior/);
 assert.throws(()=>prepare(start,csv(180000,'2027-01-04','última semana'),'2027-01-04','2027-01-04'),/evidencia/);
 assert.throws(()=>sync.parseBundle(bundle(200000,'2027-01-05'),cat,'2027-01-04'),/futuro/);
});
test('valida configuración, niega dominios ajenos y secretos',()=>{
 assert.throws(()=>sync.validateConfig({clientId:'foo.com',projectNumber:'12345',apiKey:'secret'}),/Revisa/);
 assert.equal(sync.validateConfig({clientId:'123-example.apps.googleusercontent.com',projectNumber:'123456',apiKey:'AIza'+'a'.repeat(35)}).projectNumber,'123456');
});
test('paquete real conserva 155 referencias y 161 variantes',{skip:!process.env.TRAMA_CSV_PRIVADO},()=>{
 const s=fs.readFileSync(process.env.TRAMA_CSV_PRIVADO,'utf8');
 const b=sync.parseBundle(JSON.stringify({format:'trama-sync-v1',current:{date:'2026-12-29',csv:s},previous:null}),cat,'2026-12-29');
 const r=cat.parse(b.current.csv,'2026-12-29');assert.equal(r.references,155);assert.equal(r.variants,161);
});
test('el selector rechaza identificadores ajenos aunque el nombre coincida',async()=>{
 assert.equal(await sync.approved('archivo-distinto-123456'),false);
 assert.equal(await sync.approved(''),false);
});
