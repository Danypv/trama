/* TRAMA: Google Picker, permiso por archivo. Sin tokens ni catálogos persistidos. */
(function(root){
 'use strict';
 const FILE='TRAMA_catalogo_privado.json', SCOPE='https://www.googleapis.com/auth/drive.file', MAX=12*1024*1024, STORAGE='trama.drive.config.v1';
 // Identificador de recurso, no credencial. Drive verifica los permisos en cada lectura.
 const FILE_ID='1E2oiyB0Ot5JsK7n07RKB0FmnSSG4zisy';
 async function approved(id){return id===FILE_ID;}
 function validateOAuth(c){
   if(!c||!/^[-\w]+\.apps\.googleusercontent\.com$/.test(c.clientId)||!/^\d{5,25}$/.test(c.projectNumber))throw Error('La configuración pública de Google de TRAMA no es válida.');
   return {clientId:c.clientId,projectNumber:c.projectNumber};
 }
 function validateConfig(c){
   if(!c||!/^[-\w]+\.apps\.googleusercontent\.com$/.test(c.clientId)||!/^\d{5,25}$/.test(c.projectNumber)||!/^AIza[-\w]{25,100}$/.test(c.apiKey))throw Error('Revisa la configuración pública y la clave API restringida para la primera vinculación.');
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
   let token=null,expires=0,timer=null,expiryTimer=null,busy=false,generation=0,signature='',lastCut='',oauthReady=false,pickerReady=false,active=false;
   const el=id=>document.getElementById(id);
   function readSettings(){try{return JSON.parse(root.localStorage.getItem(STORAGE)||'null');}catch{return null;}}
   function saveKey(apiKey){try{root.localStorage.setItem(STORAGE,JSON.stringify({apiKey}));}catch{}}
   const saved=readSettings();if(saved&&typeof saved.apiKey==='string')el('drive-key').value=saved.apiKey;
   function oauthConfig(){return validateOAuth({clientId:el('drive-client').value.trim(),projectNumber:el('drive-project').value.trim()});}
   function pickerConfig(){return validateConfig({...oauthConfig(),apiKey:el('drive-key').value.trim()});}
   function stop({forget=false,clean=true}={}){
     generation++;if(timer!==null){clearInterval(timer);timer=null;}if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}
     token=null;expires=0;busy=false;signature='';lastCut='';active=false;el('drive-connect').textContent='Continuar con Google';el('drive-disconnect').hidden=true;el('drive-pick').hidden=true;onActive(false);
     if(forget){try{root.localStorage.removeItem(STORAGE);}catch{}el('drive-key').value='';}
     if(clean)clear();
   }
   function script(src){return new Promise((resolve,reject)=>{const node=document.createElement('script');node.src=src;node.async=true;node.onload=resolve;node.onerror=()=>reject(Error('No se pudo cargar el servicio de Google.'));document.head.appendChild(node);});}
   async function prepareOAuth(){
     if(oauthReady)return;
     if(!root.google?.accounts?.oauth2)await script('https://accounts.google.com/gsi/client');
     oauthReady=true;
   }
   async function preparePicker(){
     if(pickerReady)return;
     if(!root.gapi)await script('https://apis.google.com/js/api.js');
     await new Promise((resolve,reject)=>root.gapi.load('picker',{callback:resolve,onerror:reject,timeout:15000,ontimeout:reject}));pickerReady=true;
   }
   function needPicker(){
     // Un primer permiso por archivo aún puede requerir Picker. Nunca se abre el buscador sin una lectura válida.
     active=false;onActive(false);clear();el('drive-disconnect').hidden=false;el('drive-pick').hidden=false;el('drive-config').open=true;
     status('Google todavía no concedió acceso a este catálogo. Si eres usuario autorizado, vincula el archivo privado una sola vez; introduce la clave API y pulsa Vincular catálogo. Si el propietario no lo ha compartido contigo, solicita permiso.',true);
   }
   async function refresh({allowPicker=false}={}){
     if(!token||busy)return;
     if(Date.now()>=expires){stop();status('La sesión de Google venció. Vuelve a entrar con Google.');return;}
     const gen=generation;busy=true;
     try{
       const url='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(FILE_ID)+'?alt=media';
       const result=await root.fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error'});
       if(gen!==generation)return;
       if(result.status===401){stop();status('Sesión de Google vencida; vuelve a entrar.');return;}
       if(!result.ok){
         if(allowPicker&&!active&&[403,404].includes(result.status)){needPicker();return;}
         throw Error('Drive no permite consultar el catálogo ('+result.status+').');
       }
       const size=Number(result.headers.get('content-length'));if(size>MAX)throw Error('Archivo demasiado grande.');
       const text=await result.text();if(gen!==generation)return;
       const bundle=parseBundle(text,catalog);if(lastCut&&bundle.current.date<lastCut)throw Error('Drive devolvió un corte anterior. No se reemplaza el actual.');
       const sig=text+'|'+catalog.todayBogota();if(signature!==sig){apply(bundle);signature=sig;lastCut=bundle.current.date;}
       active=true;el('drive-disconnect').hidden=false;el('drive-pick').hidden=true;el('drive-config').open=false;onActive(true);
       if(timer===null)timer=setInterval(()=>void refresh(),300000);
       status('Drive privado conectado · corte '+bundle.current.date+' · revisión automática cada cinco minutos en esta pestaña.');
     }catch(e){if(gen===generation){stop();status(e.message+' El acceso privado se cerró. Vuelve a entrar con Google.',true);}}
     finally{if(gen===generation)busy=false;}
   }
   function picker(c){
     const p=root.google.picker;
     const v=new p.DocsView().setMimeTypes('application/json');
     const gen=generation;
     new p.PickerBuilder().addView(v).setOAuthToken(token).setDeveloperKey(c.apiKey).setAppId(c.projectNumber).setOrigin(root.location.origin).setCallback(async data=>{
       if(gen!==generation)return;
       if(data.action!==p.Action.PICKED){if(data.action===p.Action.CANCEL)status('No se seleccionó ningún catálogo.');return;}
       const f=data.docs?.[0];if(!f||f.name!==FILE||!await approved(f.id)){if(gen===generation)status('Selecciona únicamente el archivo privado autorizado de TRAMA.',true);return;}
       if(gen!==generation)return;
       await refresh({allowPicker:true});
     }).build().setVisible(true);
   }
   el('drive-connect').onclick=async()=>{
     try{
       const c=oauthConfig();
       if(!oauthReady){el('drive-connect').disabled=true;status('Preparando la conexión segura con Google…');await prepareOAuth();el('drive-connect').textContent='Continuar con Google';status('Pulsa Continuar con Google para entrar.');return;}
       stop();const gen=++generation;status('Esperando autorización de Google…');
       const tokenClient=root.google.accounts.oauth2.initTokenClient({client_id:c.clientId,scope:SCOPE,include_granted_scopes:false,callback:r=>{
         if(gen!==generation)return;
         if(r.error||!r.access_token||!root.google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){status('Google no autorizó el acceso al archivo.',true);return;}
         token=r.access_token;expires=Date.now()+Number(r.expires_in||3600)*1000-30000;
         expiryTimer=setTimeout(()=>{if(gen===generation){stop();status('La sesión venció. Vuelve a entrar con Google.');}},Math.max(0,expires-Date.now()));
         el('drive-disconnect').hidden=false;
         status('Consultando el catálogo privado…');void refresh({allowPicker:true});
       },error_callback:()=>{if(gen===generation)status('No se completó el inicio de sesión de Google.',true);}});
       tokenClient.requestAccessToken({prompt:''});
     }catch(e){stop();status(e.message,true);}
     finally{el('drive-connect').disabled=false;}
   };
   el('drive-pick').onclick=async()=>{
     try{
       if(!token){status('Entra con Google primero.');return;}
       const c=pickerConfig(),gen=generation;saveKey(c.apiKey);
       el('drive-pick').disabled=true;status('Preparando el selector privado de Google…');await preparePicker();
       if(gen===generation&&token)picker(c);
     }catch(e){status(e.message,true);}
     finally{el('drive-pick').disabled=false;}
   };
   el('drive-disconnect').onclick=()=>{stop();status('Sesión cerrada. El catálogo se retiró de la pestaña.');};
   el('drive-forget').onclick=()=>{stop({forget:true});status('Se olvidó la clave de vinculación guardada en este navegador.');};
   return {stop,refresh};
 }
 const api={parseBundle,validateOAuth,validateConfig,connect,approved};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TramaDriveSync=api;
})(typeof globalThis!=='undefined'?globalThis:this);
