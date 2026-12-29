const {test}=require('node:test');
const assert=require('node:assert/strict');
const follow=require('../sitio/seguimiento.js');
const fields=['marca','referencia','codigo_variante_observado','categoria','silueta','precio_observado_COP','precio_base_mostrado_COP','color_declarado','composicion_declarada','antiguedad_indice_reportada','url_oficial','fecha_consulta','mercado','genero','estado_precio','publicado_en_trama','nota_control_calidad'];
function row(ref,price,date,age='hoy',suffix=ref){return ['Americanino',ref,ref+'-AZU','Jeans','Slim',price,300000,'Azul','100% algodón',age,'https://www.americanino.com/'+suffix+'/p',date,'CO','Hombre','indexado_no_confirmado_en_vivo','no',''];}
const csv=(...r)=>[fields,...r].map(x=>x.join(',')).join('\n');
const prev='2026-12-29',now='2027-01-04';
test('variaciones sólo si se renueva evidencia de la misma variante y URL',()=>{
 const a=csv(row('A',200000,prev),row('B',100000,prev),row('C',150000,prev),row('D',120000,prev),row('E',90000,prev),row('F',80000,prev),row('G',70000,prev));
 const b=csv(row('A',180000,now),row('B',110000,now),row('C',150000,now),row('D',120000,prev),row('E',100000,now,'última semana'),row('F',85000,now,'hoy','new-url'),row('H',60000,now));
 const r=follow.compare(a,b,prev,now,now);
 assert.deepEqual(r.counts,{bajo:1,subio:1,igual:1,no_renovado:1,no_comparable:2,nuevo:1,vencido:0,ausente:1});
 assert.equal(r.comparable,3);assert.equal(r.rows.find(x=>x.ref==='A').delta,-20000);assert.equal(r.rows.find(x=>x.ref==='A').pct,-10);
 assert.equal(r.rows.find(x=>x.ref==='E').delta,null);
});
test('un precio de copia vencida no se cuenta como baja ni retiro',()=>{
 const r=follow.compare(csv(row('A',200000,prev)),csv(row('A',180000,now)),prev,now,'2027-01-20');
 assert.equal(r.counts.vencido,1);assert.equal(r.comparable,0);
});
test('ausencia con evidencia vieja se clasifica vencida',()=>{
 const r=follow.compare(csv(row('A',200000,prev)),csv(),prev,now,'2027-01-13');
 assert.equal(r.counts.vencido,1);assert.equal(r.counts.ausente,0);
});
test('rechaza fecha de corte inválida o separación mayor a 14 días',()=>{
 assert.throws(()=>follow.compare(csv(),csv(),prev,prev,now),/máximo/);
 assert.throws(()=>follow.compare(csv(),csv(),prev,'2027-01-20','2027-01-20'),/máximo/);
});
test('elige los dos cortes más recientes y nunca un archivo ajeno',()=>{
 const files=['TRAMA_cosecha_155_referencias_2026-12-29.csv','TRAMA_seguimiento_semanal_2027-01-04.csv','TRAMA_seguimiento_semanal_2026-12-22.csv','otro.csv'].map(name=>({name}));
 assert.deepEqual(follow.choose(files,now).map(c=>c.date),[now,prev]);
 assert.throws(()=>follow.choose([...files,{name:files[0].name}],now),/dos archivos/);
 assert.throws(()=>follow.choose([{name:'TRAMA_seguimiento_semanal_2027-01-05.csv'}],now),/futuro/);
});
test('no confunde antigüedad de última semana con fecha exacta',()=>{
 const r=follow.compare(csv(row('A',200000,prev)),csv(row('A',200000,now,'última semana')),prev,now,now);
 assert.equal(r.counts.no_renovado,1);assert.equal(r.comparable,0);
});
