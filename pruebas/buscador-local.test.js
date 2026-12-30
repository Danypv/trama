const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'../sitio');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const api=require('../sitio/catalogo-local.js');
const vocab=require('../sitio/vocabulario.js');
const follow=require('../sitio/seguimiento.js');
const realFixture=process.env.TRAMA_CSV_PRIVADO;
const fields=['marca','referencia','codigo_variante_observado','categoria','silueta','precio_observado_COP','precio_base_mostrado_COP','color_declarado','composicion_declarada','antiguedad_indice_reportada','url_oficial','fecha_consulta','mercado','genero','estado_precio','publicado_en_trama','nota_control_calidad'];
const row=['Americanino','530F500','530F500-AZU174429','Jeans','Slim','202930','289900','Azul','98% algodón; 2% elastano','hoy','https://www.americanino.com/jean-hombre-slim-fit-tiro-bajo-azul-oscuro-530f500-azu174429/p','2026-12-29','CO','Hombre','indexado_no_confirmado_en_vivo','no',''];
const fixture=[fields,row].map(r=>r.join(',')).join('\n');
function app(extras={}){
 const nodes=new Map();
 const node=()=>({value:'',innerHTML:'',textContent:'',hidden:false,disabled:false,dataset:{},children:[],listeners:{},appendChild(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(t,fn){this.listeners[t]=fn},scrollIntoView(){},focus(){},click(){},setAttribute(){},classList:{toggle(){}}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},querySelectorAll(){return[]},querySelector(){return node()},createElement(){return node()}};
 const publicData={brand:'Chevignon',ref:'PUBLIC',name:'Jean muestra pública',url:'https://www.chevignon.com.co/public/p',materials:{Algodón:100},date:'Muestra'};
 let connection;
 const context={document,TRAMA:{productos:[publicData]},TramaCatalogoLocal:{...api,parse:(t,d='2026-12-29')=>api.parse(t,d),todayBogota:()=> '2026-12-29'},TramaVocabulario:vocab,TramaSeguimiento:{...follow,compare:(a,b,c,d)=>follow.compare(a,b,c,d,'2026-12-29')},TramaDriveSync:{connect:c=>{connection=c;return {stop:()=>{c.onActive(false);c.clear()}}}},URL,Blob,setTimeout,...extras};
 vm.createContext(context);vm.runInContext(source,context);
 return {get:id=>document.getElementById(id),load(t,previous=null){connection.apply({current:{date:'2026-12-29',csv:t},previous});connection.onActive(true);},deny(){connection.onActive(false);connection.clear();},tab:t=>vm.runInContext('tab('+JSON.stringify(t)+')',context),render:()=>vm.runInContext('render()',context),select:(...i)=>vm.runInContext('selected=new Set('+JSON.stringify(i)+'); compare()',context)};
}
test('portada bloqueada, acceso por conexión y limpieza al salir',()=>{
 const a=app();assert.equal(a.get('metric-references').textContent,0);
 assert.equal(a.get('private-nav').hidden,true);assert.equal(a.get('explorar').hidden,true);
 assert.equal(a.get('cards').innerHTML,'');a.tab('observatorio');assert.equal(a.get('observatorio').hidden,true);
 a.load(fixture);assert.equal(a.get('private-nav').hidden,false);assert.equal(a.get('explorar').hidden,false);
 assert.match(a.get('cards').innerHTML,/530F500/);assert.match(a.get('cards').innerHTML,/Indexado · no confirmado en vivo/);
 a.get('session-close').onclick();assert.equal(a.get('cards').innerHTML,'');assert.equal(a.get('private-nav').hidden,true);assert.equal(a.get('metric-references').textContent,0);
});
test('integración con CSV privado real, filtros y comparador',{skip:!realFixture},()=>{
 const a=app();a.load(fs.readFileSync(realFixture,'utf8'));
 assert.equal(a.get('metric-references').textContent,155);assert.equal(a.get('metric-variants').textContent,161);assert.equal(a.get('metric-brands').textContent,3);
 assert.match(a.get('count').textContent,/155 de 155 referencias · 161 fichas/);
 a.get('brand').value='Americanino';a.render();assert.match(a.get('count').textContent,/50 de 155 referencias · 51 fichas/);
 a.get('q').value='530F500';a.render();assert.match(a.get('count').textContent,/1 de 155 referencias · 1 fichas/);assert.match(a.get('cards').innerHTML,/530F500/);
 a.get('reset').onclick();a.select(0,1);assert.equal(a.get('compare').hidden,false);assert.match(a.get('table').innerHTML,/Indexado · no confirmado en vivo/);
 a.deny();assert.equal(a.get('cards').innerHTML,'');assert.equal(a.get('table').innerHTML,'');assert.equal(a.get('explorar').hidden,true);
});
test('dos cortes privados muestran variación y salen al perder acceso',()=>{
 const old=row.slice();old[5]='220000';old[11]='2026-12-22';
 const oldCSV=[fields,old].map(r=>r.join(',')).join('\n');
 const a=app();a.load(fixture,{date:'2026-12-22',csv:oldCSV});
 a.tab('observatorio');assert.equal(a.get('observatorio').hidden,false);assert.equal(a.get('weekly-panel').hidden,false);
 assert.match(a.get('weekly-rows').innerHTML,/Bajó/);assert.match(a.get('weekly-period').textContent,/7 días entre cortes/);
 a.deny();assert.equal(a.get('weekly-panel').hidden,true);assert.equal(a.get('weekly-rows').innerHTML,'');assert.equal(a.get('observatorio').hidden,true);
});

test('género declarado, combinación de filtros, restablecimiento y privacidad',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/<label for="gender">Género<\/label><select id="gender"><option value="">Todos los géneros<\/option><option value="Hombre">Masculino<\/option><option value="Mujer">Femenino<\/option><option value="Unisex">Unisex<\/option><\/select>/);
 const rows=['Hombre','Mujer','Unisex','No declarado'].map((gender,i)=>{
   const r=row.slice();r[1]='TEST-'+i;r[2]='TEST-'+i+'-A';r[13]=gender;
   if(i===2){r[0]='Chevignon';r[10]='https://www.chevignon.com.co/test-unisex/p';}
   return r;
 });
 const a=app();a.load([fields,...rows].map(r=>r.join(',')).join('\n'));
 assert.equal(a.get('count').textContent,'4 de 4 referencias · 4 fichas');
 for(const [i,gender] of ['Hombre','Mujer','Unisex'].entries()){
   a.get('gender').value=gender;a.get('gender').listeners.input();
   assert.equal(a.get('count').textContent,'1 de 4 referencias · 1 fichas');
   assert.match(a.get('cards').innerHTML,new RegExp('TEST-'+i+'-A'));
   assert.doesNotMatch(a.get('cards').innerHTML,/TEST-3-A/);
 }
 a.get('brand').value='Americanino';a.get('brand').listeners.input();
 assert.equal(a.get('count').textContent,'0 de 4 referencias · 0 fichas');
 a.get('brand').value='Chevignon';a.get('brand').listeners.input();
 assert.equal(a.get('count').textContent,'1 de 4 referencias · 1 fichas');
 a.get('q').value='TEST-0';a.get('q').listeners.input();
 assert.equal(a.get('count').textContent,'0 de 4 referencias · 0 fichas');
 a.get('reset').onclick();assert.equal(a.get('gender').value,'');
 assert.equal(a.get('count').textContent,'4 de 4 referencias · 4 fichas');
 a.select(0,1,2,3);assert.match(a.get('table').innerHTML,/<td>Género<\/td><td>Masculino<\/td><td>Femenino<\/td><td>Unisex<\/td><td>No declarado<\/td>/);
 a.get('gender').value='Mujer';a.deny();assert.equal(a.get('gender').value,'');assert.equal(a.get('cards').innerHTML,'');
});
