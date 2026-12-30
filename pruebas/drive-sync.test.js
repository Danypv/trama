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

const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../sitio/drive-sync.js'),'utf8');
function simulate({initial=200,body=bundle(200000,'2026-12-29')}={}){
 const nodes=new Map();
 const values={'drive-client':'123-example.apps.googleusercontent.com','drive-project':'123456','drive-key':''};
 const el=id=>{if(!nodes.has(id))nodes.set(id,{value:values[id]||'',hidden:true,open:false});return nodes.get(id)};
 let response=initial,tokenCallback,pickerCallback,active=false,applied=null,reads=0,shown=0,message='';
 class Builder{
   addView(){return this}setOAuthToken(){return this}setDeveloperKey(){return this}setAppId(){return this}setOrigin(){return this}
   setCallback(fn){pickerCallback=fn;return this}build(){return this}setVisible(){shown++}
 }
 class DocsView{setMimeTypes(){return this}}
 const root={module:{exports:{}},document:{getElementById:el},location:{origin:'https://somosdemas.com'},localStorage:{getItem(){throw Error('almacenamiento deshabilitado')},setItem(){throw Error('almacenamiento deshabilitado')}},
 google:{accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:o=>{tokenCallback=o.callback;return {requestAccessToken(){}}}}},picker:{PickerBuilder:Builder,DocsView,Action:{PICKED:'picked',CANCEL:'cancel'}}},
 gapi:{load:(_,options)=>options.callback()},setInterval:()=>1,clearInterval(){},setTimeout:()=>2,clearTimeout(){},
 fetch:async(url,opts)=>{reads++;assert.match(url,/^https:\/\/www\.googleapis\.com\/drive\/v3\/files\/.+\?alt=media$/);assert.equal(opts.headers.Authorization,'Bearer token-de-prueba');return {status:response,ok:response===200,headers:{get:()=>String(body.length)},text:async()=>body}}};
 vm.runInNewContext(source,root);
 const api=root.module.exports;const flow=api.connect({catalog:{...cat,todayBogota:()=> '2026-12-29'},apply:b=>applied=cat.parse(b.current.csv,'2026-12-29'),status:s=>message=s,clear:()=>applied=null,onActive:a=>active=a});
 return {el,flow,get active(){return active},get applied(){return applied},get reads(){return reads},get shown(){return shown},get message(){return message},setResponse:n=>response=n,
   async login(){await el('drive-connect').onclick();await el('drive-connect').onclick();tokenCallback({access_token:'token-de-prueba',expires_in:3600});await new Promise(setImmediate)},
   async pick(id){await pickerCallback({action:'picked',docs:[{name:'TRAMA_catalogo_privado.json',id}]});await new Promise(setImmediate)}};
}
test('usuario ya autorizado entra sin clave ni almacenamiento local',async()=>{
 const s=simulate();await s.login();
 assert.equal(s.el('drive-key').value,'');assert.equal(s.active,true);assert.equal(s.applied.references,1);assert.equal(s.reads,1);assert.equal(s.shown,0);
 s.setResponse(403);await s.flow.refresh();assert.equal(s.active,false);assert.equal(s.applied,null);
});
test('primera vinculación pide clave solo después de respuesta 403/404',async()=>{
 const s=simulate({initial:404});await s.login();assert.equal(s.active,false);assert.equal(s.el('drive-config').open,true);assert.equal(s.el('drive-pick').hidden,false);assert.equal(s.shown,0);
 await s.el('drive-pick').onclick();assert.match(s.message,/clave API/);assert.equal(s.active,false);
 s.el('drive-key').value='AIza'+'a'.repeat(35);await s.el('drive-pick').onclick();assert.equal(s.shown,1);
 s.setResponse(200);await s.pick('archivo-ajeno-123456');assert.equal(s.active,false);assert.equal(s.reads,1);
 // Identificador fijo del archivo oficial; el propio servicio Drive debe autorizar la lectura.
 const id=source.match(/const FILE_ID='([^']+)'/)[1];
 await s.pick(id);assert.equal(s.active,true);assert.equal(s.applied.references,1);assert.equal(s.reads,2);
});
test('retorno sin clave carga la cosecha real aun sin almacenamiento',{skip:!process.env.TRAMA_CSV_PRIVADO},async()=>{
 const s=simulate({body:JSON.stringify({format:'trama-sync-v1',current:{date:'2026-12-29',csv:fs.readFileSync(process.env.TRAMA_CSV_PRIVADO,'utf8')},previous:null})});
 await s.login();assert.equal(s.active,true);assert.equal(s.applied.references,155);assert.equal(s.applied.variants,161);assert.equal(s.el('drive-key').value,'');
});
