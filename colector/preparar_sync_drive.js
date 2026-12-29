/* Prepara un paquete privado validado sin publicar ni conectar a Drive.
   node colector/preparar_sync_drive.js anterior.json nuevo.csv AAAA-MM-DD salida.json */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const catalog=require('../sitio/catalogo-local.js'),sync=require('../sitio/drive-sync.js'),follow=require('../sitio/seguimiento.js');
function prepare(priorText,newText,date,today=catalog.todayBogota()){
 const old=sync.parseBundle(priorText,catalog,today).current;
 if(date<=old.date)throw Error('El corte nuevo debe ser posterior al vigente.');
 const parsed=catalog.parse(newText,date);
 if(date>today||!parsed.variants||parsed.expired)throw Error('El corte nuevo debe contener observaciones activas y no ser futuro.');
 // Se rechazan cambios de precio sin evidencia inequívoca en variantes ya conocidas.
 const gap=(Date.parse(date)-Date.parse(old.date))/86400000;
 if(gap<=14){
   const cmp=follow.compare(old.csv,newText,old.date,date,date);
   if(cmp.rows.some(r=>r.status==='no_comparable'&&r.previous!==r.current))throw Error('Cambio de precio sin evidencia nueva comparable.');
 }
 const bundle={format:'trama-sync-v1',current:{date,csv:newText},previous:old};
 const output=JSON.stringify(bundle);
 sync.parseBundle(output,catalog,today);
 return output;
}
if(require.main===module){
 try{
   const [prior,csv,date,out]=process.argv.slice(2);
   if(!prior||!csv||!date||!out)throw Error('Uso: anterior.json nuevo.csv AAAA-MM-DD salida.json');
   const target=path.resolve(out),repo=fs.realpathSync(path.join(__dirname,'..')),parent=fs.realpathSync(path.dirname(target));
   if(parent===repo||parent.startsWith(repo+path.sep))throw Error('La salida privada debe quedar fuera del repositorio.');
   const bytes=prepare(fs.readFileSync(prior,'utf8'),fs.readFileSync(csv,'utf8'),date);
   fs.writeFileSync(target,bytes,{flag:'wx',mode:0o600});
   console.log('Paquete privado preparado y validado.');
 }catch(e){console.error('Detenido: '+e.message);process.exitCode=2;}
}
module.exports={prepare};
