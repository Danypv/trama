const publicData=TRAMA.productos;
let data=publicData, localMode=false, selected=new Set(data.length>=2?[0,1]:[]), loadToken=0;
let driveConnection=null,driveActive=false;
let weekly=null, directory=null, poll=null, loading=false, lastSignature='', lastCut='', currentText=null, previousText=null, currentCut='', previousCut='', lastDay='';
const colors={"Algodón":"#344c65","Poliéster":"#ffd629","Elastano":"#999","Algodón reciclado":"#6b8198","Algodón orgánico":"#486579","Poliéster reciclado":"#dbab31","Lino":"#a7997c","Lyocell":"#87a1ae","Viscosa":"#a0a7b5"};
const el=x=>document.getElementById(x), esc=TramaCatalogoLocal.escapeHtml;
const fmt=x=>x==null?"Sin dato":"$"+x.toLocaleString("es-CO");
const composition=p=>{
 const entries=Object.entries(p.materials||{}).filter(([,v])=>v>0);
 return entries.length?'<div class="composition">'+entries.map(([k,v])=>'<span title="'+esc(k)+' '+v+'%" style="width:'+v+'%;background:'+(colors[k]||'#a8a8a8')+'"></span>').join('')+'</div><div class="materials">'+entries.map(([k,v])=>v+' % '+esc(k.toLowerCase())).join(' · ')+'</div>':'<div class="materials">Composición no declarada</div>';
};
function fitInfo(p){const label=TramaVocabulario.fitLabel(p.fit);return p.fit?'<div class="fit-info">'+(label?'<strong>'+esc(label)+'</strong>':'')+'<span>'+esc(p.fit)+'</span></div>':'';}
function render(){
 let list=data.map((p,i)=>({...p,i})).filter(p=>TramaVocabulario.matches(p,el('q').value)&&(!el('brand').value||p.brand===el('brand').value)&&(!el('material').value||(p.materials[el('material').value]||0)>0)&&(!el('silhouette').value||TramaVocabulario.fitKey(p.fit)===el('silhouette').value));
 if(el('sort').value==='price')list.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity));
 if(el('sort').value==='cotton')list.sort((a,b)=>TramaCatalogoLocal.cotton(b)-TramaCatalogoLocal.cotton(a));
 el('count').textContent=localMode?TramaCatalogoLocal.unique(list)+' de '+TramaCatalogoLocal.unique(data)+' referencias · '+list.length+' fichas':list.length+' de '+data.length+' referencias de muestra';
 el('cards').innerHTML=list.map(p=>'<article class="product"><div class="brandline"><span>'+esc(p.brand)+'</span><span>'+esc(p.category||'Denim')+'</span></div><h3>'+esc(p.name)+'</h3>'+fitInfo(p)+'<div class="ref">'+esc(p.ref)+(p.variant&&p.variant!==p.ref?' · '+esc(p.variant):'')+'</div>'+(p.color?'<div class="ref">Color: '+esc(p.color)+'</div>':'')+'<div class="price">'+fmt(p.price)+'</div><div class="prev">'+(p.original!=null&&p.price!=null?'Precio base '+fmt(p.original)+(p.original>p.price?'<span class="badge">−'+Math.round((1-p.price/p.original)*100)+'%</span>':''):p.original!=null?'Precio base '+fmt(p.original):'Precio base no declarado')+'</div>'+(p.priceStatus?'<div class="price-state">'+esc(p.priceStatus)+'</div>':'')+composition(p)+'<div class="ref">'+esc(p.date)+(p.indexAge?' · Índice: '+esc(p.indexAge):'')+'</div>'+(p.note?'<div class="ref">'+esc(p.note)+'</div>':'')+'<div class="actions"><label class="check"><input type="checkbox" data-i="'+p.i+'" '+(selected.has(p.i)?'checked':'')+'> Comparar</label><a href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">Ficha oficial</a></div></article>').join('')||'<div class="empty">No encontramos referencias. Prueba otros filtros.</div>';
 document.querySelectorAll('[data-i]').forEach(x=>x.addEventListener('change',()=>{x.checked?selected.add(+x.dataset.i):selected.delete(+x.dataset.i);compare()}));compare();
}
function compare(){
 const items=[...selected].map(i=>data[i]).filter(Boolean);
 el('status').textContent=items.length+' fichas seleccionadas';el('compare').hidden=items.length<2;
 const materialKeys=[...new Set(items.flatMap(p=>Object.keys(p.materials||{})))];
 const rows=[['Referencia',p=>esc(p.ref)],['Variante',p=>esc(p.variant||'Sin dato')],['Categoría',p=>esc(p.category||'Sin dato')],['Color',p=>esc(p.color||'Sin dato')],['Precio observado',p=>fmt(p.price)],['Precio base',p=>fmt(p.original)],['Variación entre cortes',p=>{const row=weekly?.rows.find(r=>TramaSeguimiento.key(r)===TramaSeguimiento.key(p));return row&&row.delta!==null?esc(deltaLabel(row)):row?esc(TramaSeguimiento.statuses[row.status]):'Sin comparación';}],['Estado del precio',p=>esc(p.priceStatus||'Observación de muestra')],['Fecha de consulta',p=>esc(p.date)],['Antigüedad del índice',p=>esc(p.indexAge||'Sin dato')],['Silueta declarada',p=>esc(p.fit||'Sin dato')],['En palabras sencillas',p=>esc(TramaVocabulario.fitLabel(p.fit)||'Sin dato')],['Tiro',p=>esc(p.rise||'Sin dato')],...materialKeys.map(k=>[k,p=>p.materials[k]!==undefined?p.materials[k]+' %':'Sin dato']),['Fuente',p=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(p.url)+'">Ficha oficial</a>']];
 el('table').innerHTML='<table><thead><tr><th>Característica</th>'+items.map(p=>'<th>'+esc(p.brand)+'<br>'+esc(p.ref)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([name,fn])=>'<tr><td>'+esc(name)+'</td>'+items.map(p=>'<td>'+fn(p)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function setOptions(id,label,values,display=x=>x){
 const select=el(id); select.replaceChildren();
 for(const [value,text] of [['',label],...values.map(v=>[v,display(v)])]){
   const option=document.createElement('option');option.value=value;option.textContent=text;select.appendChild(option);
 }
}
function resetFilters(){['q','brand','material','silhouette'].forEach(id=>el(id).value='');el('sort').value='default';}
function refreshCatalog(){
 setOptions('brand','Todas las marcas',[...new Set(data.map(p=>p.brand))].sort());
 setOptions('material','Todos los materiales',[...new Set(data.flatMap(p=>Object.keys(p.materials||{})))].sort((a,b)=>a.localeCompare(b,'es')));
 setOptions('silhouette','Todas las siluetas',[...new Set(data.map(p=>TramaVocabulario.fitKey(p.fit)).filter(Boolean))].sort(),key=>(TramaVocabulario.fitLabel(key)?TramaVocabulario.fitLabel(key)+' · ':'')+key);
 resetFilters();
 el('metric-references').textContent=TramaCatalogoLocal.unique(data);
 el('metric-brands').textContent=new Set(data.map(p=>p.brand)).size;
 el('metric-variants').textContent=data.length;
 el('catalog-notice').textContent=localMode?'Cosecha privada en esta pestaña. Precios indexados, no confirmados en vivo; observaciones dentro de la ventana de 15 días.':'Muestra inicial de fichas públicas. Los precios reflejan la fecha de observación y no necesariamente el valor actual. No se ha activado la cosecha de catálogos.';
 el('observatorio-notice').textContent=localMode?'Cosecha privada, no representativa del mercado. La fecha de consulta y la antigüedad del índice se conservan por ficha.':'Muestra inicial, no representativa del mercado. El alcance y la actualización de cada fuente se indican por separado.';
 el('export').textContent=localMode?'Exportar cosecha activa CSV':'Exportar muestra CSV';
 el('obs').innerHTML=data.map(p=>'<strong>'+esc(p.brand)+' · '+esc(p.ref)+'</strong>'+composition(p)+'<a href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">Fuente original</a><hr style="border:0;border-top:1px solid #ddd;margin:18px 0">').join('');
 render();
}
function localStatus(msg,error=false){el('local-status').textContent=msg;el('local-status').dataset.error=String(error);}
function deltaLabel(r){return r.delta===null?'—':(r.delta>0?'+':r.delta<0?'−':'')+fmt(Math.abs(r.delta))+' ('+(r.pct>0?'+':'')+r.pct.toLocaleString('es-CO',{maximumFractionDigits:1})+' %)';}
function renderWeekly(){
 el('weekly-panel').hidden=!localMode||!weekly;
 if(!weekly){el('weekly-rows').innerHTML='';el('weekly-metrics').innerHTML='';return;}
 el('weekly-period').textContent=weekly.previousDate+' → '+weekly.currentDate+' · '+weekly.gap+' días entre cortes · '+weekly.comparable+' variantes con evidencia renovada comparable.';
 const labels=TramaSeguimiento.statuses;
 el('weekly-metrics').innerHTML=Object.entries(weekly.counts).map(([k,n])=>'<div class="metric"><strong>'+n+'</strong><p>'+esc(labels[k])+'</p></div>').join('');
 const rows=weekly.rows.filter(r=>(!el('weekly-brand').value||r.brand===el('weekly-brand').value)&&(!el('weekly-status').value||r.status===el('weekly-status').value));
 el('weekly-count').textContent=rows.length+' de '+weekly.rows.length+' variantes';
 el('weekly-rows').innerHTML=rows.map(r=>'<tr><td><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.ref)+'</a><small>'+esc(r.brand)+' · '+esc(r.variant)+'</small></td><td>'+fmt(r.previous)+'<small>'+esc(r.previousDate||'')+'</small></td><td>'+fmt(r.current)+'<small>'+esc(r.currentDate||'')+'</small></td><td class="'+(r.status==='bajo'?'weekly-down':r.status==='subio'?'weekly-up':'')+'">'+esc(deltaLabel(r))+'</td><td>'+esc(labels[r.status])+'</td></tr>').join('');
}
setOptions('weekly-status','Todas las variaciones',Object.keys(TramaSeguimiento.statuses),k=>TramaSeguimiento.statuses[k]);
['weekly-brand','weekly-status'].forEach(id=>el(id).addEventListener('input',renderWeekly));
function stopDirectory(){if(poll!==null){clearInterval(poll);poll=null;}directory=null;lastSignature='';lastCut='';loading=false;el('local-stop').hidden=true;el('local-directory').hidden=typeof globalThis.showDirectoryPicker!=='function';}
function applyCrops(text,cut,older,olderCut){
 const result=TramaCatalogoLocal.parse(text);
 if(cut)TramaCatalogoLocal.parse(text,cut);
 let comparison=null,warning='';
 if(older&&olderCut&&cut){
   // A bad baseline should not discard a validated current catalogue.
   try{comparison=TramaSeguimiento.compare(older,text,olderCut,cut);}catch(e){warning=' Sin comparación: '+e.message;}
 }
 currentText=text;currentCut=cut;previousText=older;previousCut=olderCut;lastDay=TramaCatalogoLocal.todayBogota();
 data=result.products;localMode=true;weekly=comparison;selected.clear();
 el('local-clear').disabled=false;refreshCatalog();renderWeekly();
 localStatus(result.references+' referencias únicas · '+result.variants+' fichas · '+result.brands+' marcas'+(result.expired?' · '+result.expired+' fichas vencidas excluidas':'')+(cut?' · Corte '+cut:'')+'. '+(directory?'Carpeta vinculada; comprobación cada minuto mientras esta pestaña siga abierta.':'Los datos no salen de esta pestaña.')+warning);
}
async function readFile(file){if(file.size>TramaCatalogoLocal.MAX)throw Error('El archivo supera 5 MB.');return file.text();}
async function loadFiles(files,{fromDirectory=false}={}){
 const token=++loadToken;
 try{
   const cuts=TramaSeguimiento.choose(files);
   if(files.length>1&&!fromDirectory&&cuts.length!==2)throw Error('Selecciona dos CSV con fechas de corte distintas y nombres TRAMA_seguimiento_semanal_AAAA-MM-DD.csv o el nombre de la cosecha inicial.');
   if(!cuts.length&&fromDirectory)throw Error('No hay archivos de seguimiento con nombres válidos en la carpeta.');
   const current=cuts[0]||{date:'',file:files[0]},prev=cuts[1];
   if(fromDirectory&&lastCut&&current.date<lastCut)throw Error('Falta el corte más reciente; no se sustituye por un corte anterior.');
   const nowText=await readFile(current.file),oldText=prev?await readFile(prev.file):null;
   if(token!==loadToken)return;
   const signature=JSON.stringify([current.date,nowText,prev?.date||'',oldText,TramaCatalogoLocal.todayBogota()]);
   if(fromDirectory&&signature===lastSignature)return;
   applyCrops(nowText,current.date,oldText,prev?.date||'');
   if(fromDirectory){lastSignature=signature;lastCut=current.date;}
 }catch(error){if(token===loadToken)localStatus('No se cargó el archivo. '+error.message+' Se conserva el catálogo anterior.',true);}
}
el('local-file').addEventListener('change',async event=>{
 const files=Array.from(event.target.files||[]);if(!files.length)return;
 driveConnection?.stop();stopDirectory();localStatus('Validando archivo…');
 // Inicia un nuevo corte si se eligieron dos archivos; un CSV individual sigue disponible.
 await loadFiles(files);event.target.value='';
});
async function scanDirectory(){
 if(!directory||loading)return;const handle=directory;loading=true;
 try{
   const entries=[];let n=0;
   for await(const [name,item] of handle.entries()){
     if(++n>1000)throw Error('La carpeta contiene más de 1000 elementos. Usa una carpeta dedicada a TRAMA.');
     if(item.kind==='file'&&TramaSeguimiento.dateOf(name))entries.push({name,item});
   }
   const cuts=TramaSeguimiento.choose(entries);
   const files=await Promise.all(cuts.map(c=>c.file.item.getFile()));
   if(handle!==directory)return;
   await loadFiles(files,{fromDirectory:true});
 }catch(e){if(handle===directory)localStatus('No se pudo revisar la carpeta. '+e.message+' Se conserva el catálogo anterior.',true);}
 finally{if(handle===directory)loading=false;}
}
el('local-directory').hidden=typeof globalThis.showDirectoryPicker!=='function';
el('sync-help').textContent=el('local-directory').hidden?'Este navegador no permite vincular carpetas. Selecciona dos CSV fechados para ver las variaciones.':'Vincula una carpeta de solo lectura con los CSV fechados. Se revisa cada minuto mientras mantienes TRAMA abierto.';
el('local-directory').onclick=async()=>{
 try{
   const handle=await globalThis.showDirectoryPicker({mode:'read'});
   ++loadToken;driveConnection?.stop();stopDirectory();directory=handle;el('local-stop').hidden=false;el('local-directory').hidden=true;
   await scanDirectory();if(directory===handle)poll=setInterval(scanDirectory,60000);
 }catch(e){if(e.name!=='AbortError')localStatus('No se vinculó la carpeta: '+e.message,true);}
};
el('local-stop').onclick=()=>{++loadToken;stopDirectory();localStatus('Carpeta desvinculada; los datos cargados siguen en esta pestaña.');};
el('local-clear').onclick=()=>{loadToken++;driveConnection?.stop();stopDirectory();currentText=null;previousText=null;currentCut='';previousCut='';weekly=null;data=publicData;localMode=false;selected=new Set(data.length>=2?[0,1]:[]);el('local-file').value='';el('local-clear').disabled=true;refreshCatalog();renderWeekly();localStatus('Se retiró la cosecha privada de esta pestaña.');};
if(typeof TramaDriveSync!=='undefined'){
 driveConnection=TramaDriveSync.connect({
   catalog:TramaCatalogoLocal,
   apply:bundle=>{++loadToken;stopDirectory();const p=bundle.previous;applyCrops(bundle.current.csv,bundle.current.date,p?.csv||null,p?.date||'');},
   clear:()=>el('local-clear').onclick(),
   onActive:active=>{driveActive=active;},
   status:(message,error=false)=>{el('drive-status').textContent=message;el('drive-status').dataset.error=String(error);}
 });
}
// Una pestaña abierta durante varios días tampoco conserva precios vencidos como activos.
if(typeof setInterval==='function')setInterval(()=>{if(localMode&&currentText&&lastDay!==TramaCatalogoLocal.todayBogota())try{applyCrops(currentText,currentCut,previousText,previousCut);}catch(e){localStatus('No se pudo renovar la ventana de antigüedad: '+e.message,true);}},60000);
['q','brand','material','silhouette','sort'].forEach(id=>el(id).addEventListener('input',render));el('reset').onclick=()=>{resetFilters();render()};
el('export').onclick=()=>{
 const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
 const csv=localMode?TramaCatalogoLocal.encode(data):[['marca','referencia','precio_observado_COP','precio_base_COP','algodon_pct','poliester_pct','elastano_pct','fecha_rastreo','fuente'],...data.map(p=>[p.brand,p.ref,p.price,p.original,p.materials.Algodón,p.materials.Poliéster,p.materials.Elastano,p.date,p.url])].map(r=>r.map(quote).join(',')).join('\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download=localMode?'trama_cosecha_activa.csv':'trama_muestra.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
function tab(t){['explorar','observatorio','vocabulario','metodo'].forEach(id=>el(id).hidden=id!==t);document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===t);b.setAttribute('aria-pressed',b.dataset.tab===t)})}document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab(b.dataset.tab);document.querySelector('main').scrollIntoView({behavior:'smooth'})});el('herocta').onclick=()=>{tab('explorar');el('q').focus();document.querySelector('main').scrollIntoView({behavior:'smooth'})};
const indicador=TRAMA.trm?.ultima_valida||TRAMA.trm?.registros?.[0];el('economia').innerHTML=indicador?'<h3>TRM · COP por dólar</h3><div class="price">'+Number(indicador.valor).toLocaleString('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:2})+'</div><p>Vigencia desde '+indicador.vigenciadesde.slice(0,10)+' hasta '+indicador.vigenciahasta.slice(0,10)+'</p>'+(TRAMA.trm.ultima_valida_vencida?'<p class="notice">Dato vencido, conservado como referencia.</p>':'')+'<p class="muted">Última consulta válida: '+TRAMA.trm.consultado+'</p><a href="https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3" target="_blank" rel="noopener">Fuente: Superintendencia Financiera</a>':'<h3>TRM</h3><p>Sin observación automática válida todavía.</p><a href="https://www.datos.gov.co/Econom-a-y-Finanzas/Tasa-de-Cambio-Representativa-del-Mercado-TRM/32sa-8pi3" target="_blank" rel="noopener">Consultar fuente oficial</a>';function renderGlossary(){const q=TramaVocabulario.normalize(el('term-q').value);const list=TramaVocabulario.terms.filter(t=>TramaVocabulario.normalize([t.term,t.plain,t.definition,...t.aliases].join(' ')).includes(q));const groups=[...new Set(list.map(t=>t.group))];el('glossary-cards').innerHTML=groups.map(g=>'<section class="glossary-group"><h3>'+g+'</h3><div class="glossary-grid">'+list.filter(t=>t.group===g).map(t=>'<article class="glossary-card"><h4>'+t.term+'</h4><strong>'+t.plain+'</strong><p>'+t.definition+'</p></article>').join('')+'</div></section>').join('')||'<p>No encontramos ese término.</p>';}el('term-q').addEventListener('input',renderGlossary);el('glossary-link').onclick=()=>{tab('vocabulario');document.querySelector('main').scrollIntoView({behavior:'smooth'});};renderGlossary();refreshCatalog();tab('explorar');


