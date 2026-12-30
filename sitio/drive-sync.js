/* TRAMA: Google Picker, permiso por archivo. Sin tokens ni catálogos persistidos. */
(function(root){
 'use strict';
 const FILE='TRAMA_catalogo_privado.json', SCOPE='https://www.googleapis.com/auth/drive.file', MAX=12*1024*1024, STORAGE='trama.drive.config.v1';
 const APPROVED_HASH='51aef8c50269755a9a60fd22a002717df3b4e5e818e4f6e4d9bf6be7268700f8';
 async function approved(id){if(!/^[-\w]{10,200}$/.test(id)||!root.crypto?.subtle)return false;const bytes=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')===APPROVED_HASH;}
 function validateConfig(c){
   if(!c||!/^[-\w]+\.apps\.googleusercontent\.com$/.test(c.clientId)||!/^\d{5,25}$/.test(c.projectNumber)||!/^AIza[-\w]{25,100}$/.test(c.apiKey))throw Error('Revisa el ID de cliente web, el número de proyecto y la clave de API restringida.');
   return {clientId:c.clientId,projectNumber:c.projectNumber,apiKey:c.apiKey};
 }
 function parseBundle(text,catalog,today=catalog.todayBogota()){
   if(typeof text!=='string'||text.length>MAX)throw Error('Archivo de sincronización demasiado grande.');
   const b=JSON.parse(text);if(!b||b.format!=='trama-sync-v1')throw Error('Formato de sincronización TRAMA incompatible.');
   function cut(x){if(!x||typeof x.csv!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||x.date>today)throw Error('Corte inválido o futuro.');catalog.parse(x.csv,x.date);return {date:x.date,csv:x.csv};}
   const current=cut(b.current),previous=b.previous===null?null:cut(b.previous);
   if(previous&&previous.date>=current.date)throw Error('Los cortes no conservan el orden cronológico.');
   return {current,previous};
 }
 function connect({catalog,apply,status,clear,onActive}){
   let token=null,expires=0,timer=null,expiryTimer=null,busy=false,generation=0,signature='',lastCut='',ready=false,tokenClient=null,selectedId=null;
   const el=id=>document.getElementById(id);
   
   function readSettings(){try{return JSON.parse(root.localStorage.getItem(STORAGE)||'null');}catch{return null;}}
   function storeSettings(c,fileId){try{root.localStorage.setItem(STORAGE,JSON.stringify({...c,fileId:fileId||null}));}catch{}}
   const saved=readSettings();if(saved){el('drive-key').value=saved.apiKey||'';selectedId=typeof saved.fileId==='string'?saved.fileId:null;}
   function config(){return validateConfig({clientId:el('drive-client').value.trim(),projectNumber:el('drive-project').value.trim(),apiKey:el('drive-key').value.trim()});}
   function stop({forget=false,clean=true}={}){
     generation++;if(timer!==null){clearInterval(timer);timer=null;}if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}token=null;expires=0;busy=false;signature='';lastCut='';el('drive-connect').textContent=ready?'Continuar con Google':'Conectar Google Drive';el('drive-disconnect').hidden=true;el('drive-pick').hidden=true;onActive(false);
     if(forget){try{root.localStorage.removeItem(STORAGE);}catch{}selectedId=null;el('drive-key').value='';}
     if(clean)clear();
   }
   function script(src){return new Promise((resolve,reject)=>{const node=document.createElement('script');node.src=src;node.async=true;node.onload=resolve;node.onerror=()=>reject(Error('No se pudo cargar el servicio de Google.'));document.head.appendChild(node);});}
   async function prepare(){
     if(ready)return;
     await Promise.all([root.google?.accounts?.oauth2?Promise.resolve():script('https://accounts.google.com/gsi/client'),root.gapi?Promise.resolve():script('https://apis.google.com/js/api.js')]);
     await new Promise((resolve,reject)=>root.gapi.load('picker',{callback:resolve,onerror:reject,timeout:15000,ontimeout:reject}));ready=true;
   }
   async function refresh(){
     if(!token||!selectedId||busy)return;
     if(Date.now()>=expires){stop();status('La sesión de Google ha vencido. Vuelve a conectar Drive para renovar los precios.');return;}
     const gen=generation;busy=true;
     try{
       const url='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(selectedId)+'?alt=media';
       const result=await root.fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error'});
       if(gen!==generation)return;
       if(result.status===401){stop();status('Sesión de Google vencida; vuelve a conectar Drive.');return;}
       if(!result.ok){if([403,404].includes(result.status)){selectedId=null;storeSettings(config(),null);}throw Error('Drive no permite consultar el archivo ('+result.status+').');}
       const size=Number(result.headers.get('content-length'));if(size>MAX)throw Error('Archivo demasiado grande.');
       const text=await result.text();if(gen!==generation)return;
       const bundle=parseBundle(text,catalog);if(lastCut&&bundle.current.date<lastCut)throw Error('Drive devolvió un corte anterior. No se reemplaza el actual.');
       const sig=text+'|'+catalog.todayBogota();if(signature!==sig){apply(bundle);signature=sig;lastCut=bundle.current.date;}
       el('drive-disconnect').hidden=false;onActive(true);
       status('Drive privado conectado · corte '+bundle.current.date+' · revisión automática cada cinco minutos en esta pestaña.');
     }catch(e){if(gen===generation){stop();status(e.message+' El acceso privado se cerró. Vuelve a conectar Google.',true);}}
     finally{if(gen===generation)busy=false;}
   }
   async function activate(c,id){
     const gen=generation;
     if(!await approved(id))throw Error('Este no es el archivo privado autorizado de TRAMA.');
     if(gen!==generation||!token)return;
     selectedId=id;storeSettings(c,id);if(timer!==null)clearInterval(timer);timer=setInterval(refresh,300000);await refresh();
   }
   function picker(c){
     const p=root.google.picker;
     const v=new p.DocsView().setMimeTypes('application/json');
     const gen=generation;
     new p.PickerBuilder().addView(v).setOAuthToken(token).setDeveloperKey(c.apiKey).setAppId(c.projectNumber).setOrigin(root.location.origin).setCallback(data=>{
       if(gen!==generation)return;
       if(data.action!==p.Action.PICKED){if(data.action===p.Action.CANCEL)status('No se seleccionó ningún catálogo.');return;}
       const f=data.docs?.[0];if(!f||f.name!==FILE){status('Selecciona únicamente '+FILE+' dentro de tu carpeta privada TRAMA.',true);return;}
       activate(c,f.id).catch(e=>status(e.message,true));
     }).build().setVisible(true);
   }
   el('drive-connect').onclick=async()=>{
     try{
       const c=config();storeSettings(c,selectedId);
       if(!ready){el('drive-connect').disabled=true;status('Preparando la conexión segura con Google…');await prepare();el('drive-connect').textContent='Continuar con Google';status('Pulsa Continuar con Google para autorizar el archivo.');return;}
       stop();const gen=++generation;tokenClient=root.google.accounts.oauth2.initTokenClient({client_id:c.clientId,scope:SCOPE,include_granted_scopes:false,callback:r=>{
         if(gen!==generation)return;
         if(r.error||!r.access_token||!root.google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){status('Google no autorizó el acceso al archivo.',true);return;}
         token=r.access_token;expires=Date.now()+Number(r.expires_in||3600)*1000-30000;
         expiryTimer=setTimeout(()=>{if(gen===generation){stop();status('La sesión venció. Vuelve a entrar con Google.');}},Math.max(0,expires-Date.now()));
         el('drive-pick').hidden=false;el('drive-disconnect').hidden=false;
         if(selectedId)activate(c,selectedId).catch(e=>{selectedId=null;status(e.message+' Selecciona el archivo autorizado.',true);picker(c);});else picker(c);
       },error_callback:()=>{if(gen===generation)status('No se completó el inicio de sesión de Google.',true);}});
       tokenClient.requestAccessToken({prompt:''});
     }catch(e){stop();el('drive-config').open=true;status(e.message,true);}
     finally{el('drive-connect').disabled=false;}
   };
   el('drive-pick').onclick=()=>{try{if(!token){status('Conecta Google primero.');return;}picker(config());}catch(e){status(e.message,true);}};
   el('drive-disconnect').onclick=()=>{stop({clean:true});status('Drive desconectado. Se retiró el catálogo de la pestaña.');};
   el('drive-forget').onclick=()=>{stop({forget:true,clean:true});status('Se olvidó la configuración local. Puedes revocar el permiso en tu cuenta de Google.');};
   return {stop,refresh};
 }
 const api={parseBundle,validateConfig,connect,approved};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TramaDriveSync=api;
})(typeof globalThis!=='undefined'?globalThis:this);
