/* Comparación documental de dos cortes; no solicita datos a terceros. */
(function(root){
 'use strict';
 const catalog=typeof module!=='undefined'&&module.exports?require('./catalogo-local.js'):root.TramaCatalogoLocal;
 const filename=/^TRAMA_(?:cosecha_155_referencias|seguimiento_semanal)_(\d{4}-\d{2}-\d{2})\.csv$/i;
 const toDay=s=>{const d=Date.parse(s+'T00:00:00Z');if(!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==s)throw Error('Fecha de corte inválida.');return d/86400000;};
 function dateOf(name){const m=filename.exec(name);if(!m)return null;try{toDay(m[1]);return m[1];}catch{return null;}}
 function choose(files,today=catalog.todayBogota()){
   const byDate=new Map();
   for(const f of files){const date=dateOf(f.name);if(!date)continue;if(date>today)throw Error('Hay un archivo de corte futuro.');if(byDate.has(date))throw Error('Hay dos archivos para el mismo corte.');byDate.set(date,f);}
   return [...byDate].sort(([a],[b])=>b.localeCompare(a)).slice(0,2).map(([date,file])=>({date,file}));
 }
 const key=p=>JSON.stringify([p.brand,p.ref,p.variant]);
 function interval(p){const d=toDay(p.date),a=p.indexAge;return a==='última semana'?[d-7,d]:[d-(a==='hoy'?0:a==='ayer'?1:Number(a.match(/\d+/)[0])),d-(a==='hoy'?0:a==='ayer'?1:Number(a.match(/\d+/)[0]))];}
 const statuses={bajo:'Bajó',subio:'Subió',igual:'Sin cambio verificado',no_renovado:'No renovado',no_comparable:'No comparable',nuevo:'Nueva en el corte',vencido:'Vencida',ausente:'No observada en el corte'};
 function compare(previous,current,previousDate,currentDate,today=catalog.todayBogota()){
   const gap=toDay(currentDate)-toDay(previousDate);
   if(gap<1||gap>14)throw Error('Los cortes deben ser distintos y estar separados por un máximo de 14 días.');
   if(toDay(currentDate)>toDay(today))throw Error('Corte futuro.');
   const prev=catalog.parse(previous,previousDate).products;
   const curr=catalog.parse(current,currentDate).products;
   const visible=catalog.parse(current,today).products;
   const active=new Set(visible.map(key)), before=new Map(prev.map(p=>[key(p),p])), after=new Map(curr.map(p=>[key(p),p]));
   const rows=[], counts=Object.fromEntries(Object.keys(statuses).map(k=>[k,0]));
   function add(p,status,old=null,now=null){const comparable=['bajo','subio','igual'].includes(status);counts[status]++;rows.push({brand:p.brand,ref:p.ref,variant:p.variant,url:p.url,status,previous:old?.price??null,current:now?.price??null,previousDate:old?.date??null,currentDate:now?.date??null,delta:comparable?now.price-old.price:null,pct:comparable?(now.price-old.price)/old.price*100:null});}
   for(const [k,p] of after){
     const old=before.get(k);
     if(!active.has(k)){add(p,'vencido',old,p);continue;}
     if(!old){add(p,'nuevo',null,p);continue;}
     if(p.url!==old.url){add(p,'no_comparable',old,p);continue;}
     if(interval(p)[0]<=interval(old)[1]){add(p,p.price===old.price?'no_renovado':'no_comparable',old,p);continue;}
     add(p,p.price<old.price?'bajo':p.price>old.price?'subio':'igual',old,p);
   }
   for(const [k,p] of before)if(!after.has(k))add(p,toDay(today)-interval(p)[0]>14?'vencido':'ausente',p);
   return {previousDate,currentDate,gap,counts,rows,comparable:counts.bajo+counts.subio+counts.igual};
 }
 const api={dateOf,choose,compare,statuses,key};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TramaSeguimiento=api;
})(typeof globalThis!=='undefined'?globalThis:this);
