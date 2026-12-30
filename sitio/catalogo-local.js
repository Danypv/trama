/* Importa la cosecha documental solo en memoria del navegador. Sin red. */
(function(root){
  'use strict';
  const MAX=5*1024*1024, MAX_ROWS=10000;
  const FIELDS=['marca','referencia','codigo_variante_observado','categoria','silueta','precio_observado_COP','precio_base_mostrado_COP','color_declarado','composicion_declarada','antiguedad_indice_reportada','url_oficial','fecha_consulta','mercado','genero','estado_precio','publicado_en_trama','nota_control_calidad'];
  const HOSTS={"Chevignon":"www.chevignon.com.co","Americanino":"www.americanino.com","Mango":"shop.mango.com","Naf Naf":"www.nafnaf.com.co","Esprit":"www.esprit.com.co","G-Star RAW":"www.g-star.com.co","American Eagle":"www.ae.com.co","Rifle":"www.rifle.com.co","Vélez":"www.velez.com.co","Levi's":"www.levi.com.co","Diesel":"co.diesel.com","Zara":"www.zara.com","Tennis":"www.tennis.com.co","Studio F":"www.studiof.com.co","Superdry":"www.superdry.com.co","Whitman":"whitmanstore.com.co"};
  const GENDERS=new Set(["Hombre","Mujer","Unisex","No declarado"]);
  function productPath(brand,path){
    if(brand==="Mango")return /^\/co\/es\/p\/[^/]+\/.+\/\d{8}\/\d{2}\/\d{2}$/.test(path);
    if(brand==="Zara")return /^\/co\/es\/[^/]+-p\d{8}\.html$/.test(path);
    if(["Esprit","G-Star RAW","Whitman"].includes(brand))return /^\/products\/[^/]+$/.test(path);
    return /^\/[^/]+\/p$/.test(path);
  }
  const CATEGORIES=new Set(['Jeans','Camisas','Camisas manga larga','Polos','Camisetas','Chaquetas','Pantalones']);
  const safe=(s,max=150)=>typeof s==='string'&&s.length<=max&&!/[\u0000-\u001f\u007f<>]/u.test(s);
  const norm=s=>s.toLowerCase().normalize('NFC');
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function csv(text){
    if(typeof text!=='string'||text.length>MAX)throw Error('Archivo vacío o demasiado grande (máximo 5 MB).');
    text=text.replace(/^\uFEFF/,'');
    const out=[];let row=[],cell='',quoted=false,closed=false;
    const finish=()=>{row.push(cell);cell='';closed=false;};
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(quoted){
        if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}
        else if(ch==='"'){quoted=false;closed=true;}else cell+=ch;
      }else if(ch===','){finish();}
      else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;finish();if(row.some(v=>v!==''))out.push(row);row=[];if(out.length>MAX_ROWS+1)throw Error('Demasiadas filas.');}
      else if(ch==='"'&&!cell&&!closed){quoted=true;}
      else if(ch==='"'||closed){throw Error('CSV mal formado.');}
      else cell+=ch;
    }
    if(quoted)throw Error('CSV con comillas sin cerrar.');
    if(row.length||cell||closed){finish();out.push(row);}
    if(out.length<1)throw Error('No se encontraron encabezados.');
    const headers=out.shift();
    if(headers.length!==FIELDS.length||new Set(headers).size!==headers.length||!FIELDS.every(k=>headers.includes(k)))throw Error('El archivo no tiene el formato de cosecha TRAMA.');
    return out.map((r,i)=>{if(r.length!==headers.length)throw Error('Fila '+(i+2)+': número de columnas incorrecto.');return Object.fromEntries(headers.map((k,j)=>[k,r[j]]));});
  }
  function day(s){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Fecha no válida.');
    const n=Date.parse(s+'T00:00:00Z');
    if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==s)throw Error('Fecha no válida.');
    return n/86400000;
  }
  function todayBogota(now=new Date()){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
    const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;
  }
  function age(s){
    if(s==='hoy')return 0;if(s==='ayer')return 1;if(s==='última semana')return 7;
    const m=/^hace ([2-7]) días$/.exec(s);if(m)return +m[1];throw Error('Antigüedad del índice desconocida.');
  }
  function material(s){
    const result={};if(!s)return result;
    for(const item of s.split('; ')){
      const m=/^(\d{1,3}(?:\.\d{1,2})?)% ([\p{L}][\p{L}\s-]{0,49})$/u.exec(item);
      if(!m||!safe(m[2],50))throw Error('Composición inválida.');
      const n=+m[1],label=norm(m[2]),key=label.charAt(0).toUpperCase()+label.slice(1);if(n<0||n>100||Object.hasOwn(result,key))throw Error('Composición inválida.');
      result[key]=n;
    }
    if(Math.abs(Object.values(result).reduce((a,v)=>a+v,0)-100)>.011)throw Error('La composición no suma 100 %.');return result;
  }
  function price(s,optional=false){
    if(optional&&s==='')return null;
    if(!/^[1-9]\d{0,8}$/.test(s))throw Error('Precio COP inválido.');return +s;
  }
  const unique=products=>new Set(products.map(p=>JSON.stringify([p.brand,p.ref]))).size;
  const cotton=p=>Object.entries(p.materials||{}).filter(([k])=>norm(k).startsWith('algodón')).reduce((a,[,v])=>a+v,0);
  function parse(text,today=todayBogota()){
    const input=csv(text), products=[], seen=new Set();let expired=0;
    const now=day(today);
    for(let i=0;i<input.length;i++){
      const r=input[i];
      try{
        if(!FIELDS.every(k=>safe(r[k],k==='url_oficial'?1500:500)))throw Error('Campo no válido.');
        const brand=r.marca.replace('’',"'"),host=HOSTS[brand];
        if(!host||!Object.hasOwn(HOSTS,brand)||r.mercado!=='CO'||!GENDERS.has(r.genero)||r.estado_precio!=='indexado_no_confirmado_en_vivo'||r.publicado_en_trama!=='no')throw Error('Registro ajeno al catálogo documental CO.');
        if(!/^[\p{L}\p{N}-]{1,50}$/u.test(r.referencia)||!/[\p{L}\p{N}]/u.test(r.codigo_variante_observado)||!/^[-\p{L}\p{N}]{1,60}$/u.test(r.codigo_variante_observado))throw Error('Referencia o variante inválida.');
        const url=new URL(r.url_oficial);
        if(url.protocol!=='https:'||url.host!==host||url.username||url.password||url.search||url.hash||!productPath(brand,url.pathname))throw Error('URL fuera de la fuente oficial.');
        if(!CATEGORIES.has(r.categoria))throw Error('Categoría fuera del piloto.');
        const d=day(r.fecha_consulta),a=age(r.antiguedad_indice_reportada);
        if(d>now)throw Error('Fecha de consulta futura.');
        const amount=price(r.precio_observado_COP),original=price(r.precio_base_mostrado_COP,true);
        if(original!==null&&original<amount)throw Error('Precio base inferior al observado.');
        const materials=material(r.composicion_declarada);
        const key=JSON.stringify([brand,r.referencia,r.codigo_variante_observado]);
        if(seen.has(key))throw Error('Variante duplicada.');seen.add(key);
        if(now-(d-a)>14){expired++;continue;}
        const fit=['No declarada','No confirmada'].includes(r.silueta)?'':r.silueta;
        products.push({brand,ref:r.referencia,variant:r.codigo_variante_observado,category:r.categoria,fit,
          name:[r.categoria,fit,r.genero==='No declarado'?'':r.genero.toLowerCase()].filter(Boolean).join(' · '),color:r.color_declarado,gender:r.genero,rise:null,
          price:amount,original,materials,url:url.href,date:r.fecha_consulta,
          indexAge:r.antiguedad_indice_reportada,priceStatus:'Indexado · no confirmado en vivo',note:r.nota_control_calidad,raw:r});
      }catch(e){throw Error('Fila '+(i+2)+': '+(e instanceof Error?e.message:'registro inválido'));}
    }
    return {products,expired,variants:products.length,references:unique(products),brands:new Set(products.map(p=>p.brand)).size};
  }
  function encode(rows){
    const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
    // Evita interpretación de fórmulas de celdas en aplicaciones de hojas de cálculo.
    const plain=x=>/^[=+@\-]/.test(String(x??''))?"'"+x:x;
    return [FIELDS,...rows.map(p=>FIELDS.map(k=>plain(p.raw[k])))].map(r=>r.map(quote).join(',')).join('\r\n');
  }
  const api={parse,unique,cotton,encode,todayBogota,escapeHtml:esc,MAX};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TramaCatalogoLocal=api;
})(typeof globalThis!=='undefined'?globalThis:this);

