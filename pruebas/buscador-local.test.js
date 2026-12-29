const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'../sitio');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const api=require('../sitio/catalogo-local.js');
const vocab=require('../sitio/vocabulario.js');
const realFixture=process.env.TRAMA_CSV_PRIVADO;
const fields=['marca','referencia','codigo_variante_observado','categoria','silueta','precio_observado_COP','precio_base_mostrado_COP','color_declarado','composicion_declarada','antiguedad_indice_reportada','url_oficial','fecha_consulta','mercado','genero','estado_precio','publicado_en_trama','nota_control_calidad'];
const row=['Americanino','530F500','530F500-AZU174429','Jeans','Slim','202930','289900','Azul','98% algodón; 2% elastano','hoy','https://www.americanino.com/jean-hombre-slim-fit-tiro-bajo-azul-oscuro-530f500-azu174429/p','2026-12-29','CO','Hombre','indexado_no_confirmado_en_vivo','no',''];
const fixture=[fields,row].map(r=>r.join(',')).join('\n');
function app(){
 const nodes=new Map();
 const node=()=>({value:'',innerHTML:'',textContent:'',hidden:false,disabled:false,dataset:{},children:[],listeners:{},appendChild(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(t,fn){this.listeners[t]=fn},scrollIntoView(){},focus(){},click(){},setAttribute(){},classList:{toggle(){}}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},querySelectorAll(){return[]},querySelector(){return node()},createElement(){return node()}};
 const publicData={brand:'Chevignon',ref:'PUBLIC',name:'Jean muestra pública',url:'https://www.chevignon.com.co/public/p',materials:{Algodón:100},date:'Muestra'};
 const context={document,TRAMA:{productos:[publicData]},TramaCatalogoLocal:{...api,parse:t=>api.parse(t,'2026-12-29')},TramaVocabulario:vocab,URL,Blob,setTimeout};
 vm.createContext(context);vm.runInContext(source,context);
 return {get:id=>document.getElementById(id),async load(t){const input=document.getElementById('local-file');input.files=[{size:t.length,text:async()=>t}];await input.listeners.change({target:input});},render:()=>vm.runInContext('render()',context),select:(...i)=>vm.runInContext('selected=new Set('+JSON.stringify(i)+'); compare()',context)};
}
test('interfaz restaura muestra pública y conserva estado ante archivo inválido',async()=>{
 const a=app(); assert.equal(a.get('metric-references').textContent,1);
 await a.load(fixture);assert.equal(a.get('metric-references').textContent,1);assert.match(a.get('cards').innerHTML,/530F500/);
 assert.match(a.get('cards').innerHTML,/Indexado · no confirmado en vivo/);
 await a.load('archivo malo');assert.match(a.get('local-status').textContent,/No se cargó/);assert.match(a.get('cards').innerHTML,/530F500/);
 a.get('local-clear').onclick();assert.match(a.get('cards').innerHTML,/PUBLIC/);
});
test('integración con CSV privado real, filtros y comparador',{skip:!realFixture},async()=>{
 const a=app();await a.load(fs.readFileSync(realFixture,'utf8'));
 assert.equal(a.get('metric-references').textContent,155);
 assert.equal(a.get('metric-variants').textContent,161);
 assert.equal(a.get('metric-brands').textContent,3);
 assert.match(a.get('count').textContent,/155 de 155 referencias · 161 fichas/);
 a.get('brand').value='Americanino';a.render();assert.match(a.get('count').textContent,/50 de 155 referencias · 51 fichas/);
 a.get('q').value='530F500';a.render();assert.match(a.get('count').textContent,/1 de 155 referencias · 1 fichas/);assert.match(a.get('cards').innerHTML,/530F500/);
 a.get('reset').onclick();a.select(0,1);assert.equal(a.get('compare').hidden,false);assert.match(a.get('table').innerHTML,/Indexado · no confirmado en vivo/);
 a.get('local-clear').onclick();assert.match(a.get('cards').innerHTML,/PUBLIC/);
});
