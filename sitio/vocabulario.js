/* Vocabulario editorial: no modifica los datos declarados por las marcas. */
(function(root){
  const normalize = value => String(value??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const terms = [
    {group:'Siluetas',term:'Straight fit',plain:'Silueta recta',definition:'La pierna conserva una línea relativamente recta. El ajuste en cadera y muslo puede variar por marca.',aliases:['straight','recto','recta','rectos','rectas','bota recta','corte recto','pierna recta']},
    {group:'Siluetas',term:'Regular fit',plain:'Silueta clásica',definition:'Ajuste convencional, sin implicar una forma específica de la pierna. Consulta las medidas de cada marca.',aliases:['regular','clasico','clasica','ajuste clasico','corte clasico']},
    {group:'Siluetas',term:'Slim fit',plain:'Silueta ajustada',definition:'Silueta próxima al cuerpo, habitualmente más estrecha que un ajuste regular.',aliases:['slim','ajustado','ajustada','ajustados']},
    {group:'Siluetas',term:'Skinny fit',plain:'Silueta muy ceñida',definition:'Silueta de ajuste muy estrecho; no equivale por defecto a slim.',aliases:['skinny','cenido','cenida','muy estrecho']},
    {group:'Siluetas',term:'Super slim fit',plain:'Silueta extra ajustada',definition:'Denominación comercial para un ajuste más estrecho que el slim de la misma marca.',aliases:['super slim','extra ajustado']},
    {group:'Siluetas',term:'Relaxed fit',plain:'Silueta holgada',definition:'Mayor amplitud en zonas como la cadera o el muslo, según la marca.',aliases:['relaxed','holgado','holgada','amplio']},
    {group:'Siluetas',term:'Wide leg',plain:'Pierna amplia',definition:'Pierna de amplitud marcada, cuya medida depende de la marca.',aliases:['wide leg','pierna amplia','bota ancha','pierna ancha']},
    {group:'Siluetas',term:'Baggy fit',plain:'Silueta voluminosa',definition:'Ajuste de apariencia holgada y voluminosa; no equivale a todas las siluetas amplias.',aliases:['baggy','voluminosa','voluminoso']},
    {group:'Siluetas',term:'Loose fit',plain:'Silueta amplia',definition:'Ajuste amplio; la distribución del volumen depende del diseño.',aliases:['loose','suelta','suelto']},
    {group:'Siluetas',term:'Tapered',plain:'Pierna estrechada al tobillo',definition:'La pierna tiende a estrecharse hacia el tobillo.',aliases:['tapered','estrechada','estrechado','estrecho al tobillo']},
    {group:'Siluetas',term:'Flare',plain:'Bota acampanada',definition:'La pierna se amplía hacia el bajo, típicamente desde la rodilla.',aliases:['flare','acampanada','acampanado','campana']},
    {group:'Siluetas',term:'Bootcut',plain:'Bota ligeramente abierta',definition:'La abertura inferior suele ser mayor para acomodar el calzado, con proporciones propias de cada marca.',aliases:['bootcut','bota ligeramente abierta']},
    {group:'Siluetas',term:'Mom fit',plain:'Silueta mom',definition:'Familia de diseños inspirada en jeans clásicos, con proporciones variables de cintura, cadera y pierna.',aliases:['mom','mom fit']},
    {group:'Siluetas',term:'Boyfriend fit',plain:'Silueta boyfriend',definition:'Familia de jeans de estética relajada; sus medidas dependen del modelo.',aliases:['boyfriend','boyfriend fit']},
    {group:'Siluetas',term:'Jegging',plain:'Silueta ceñida y elástica',definition:'Diseño con apariencia de jean y ajuste próximo al cuerpo; la composición debe verificarse.',aliases:['jegging','jeggings']},
    {group:'Prendas y tejidos',term:'Denim',plain:'Mezclilla o tela de jean',definition:'Tejido de sarga característico de los jeans; su composición puede variar.',aliases:['denim','mezclilla']},
    {group:'Prendas y tejidos',term:'Jean',plain:'Pantalón vaquero',definition:'Tipo de pantalón asociado al denim; no todos los productos de denim son jeans.',aliases:['jean','jeans','vaquero','vaqueros','pantalon vaquero','pantalon de mezclilla','pantalon de jean']},
    {group:'Prendas y tejidos',term:'Elastano',plain:'Fibra elástica',definition:'Fibra que aporta capacidad de estiramiento. Su porcentaje no determina por sí solo la elasticidad de la prenda.',aliases:['elastano','elastane','spandex','fibra elastica']},
    {group:'Prendas y tejidos',term:'Algodón',plain:'Fibra de algodón',definition:'Fibra de origen vegetal. El porcentaje identifica composición, no calidad ni durabilidad.',aliases:['algodon','cotton']},
    {group:'Prendas y tejidos',term:'Poliéster',plain:'Fibra sintética de poliéster',definition:'Fibra empleada sola o en mezclas. Su presencia no define por sí sola el desempeño del producto.',aliases:['poliester','polyester']},
    {group:'Construcción y acabado',term:'Rise / tiro',plain:'Altura de la cintura',definition:'Distancia de la entrepierna a la parte superior de la cintura; puede ser bajo, medio o alto.',aliases:[]},
    {group:'Construcción y acabado',term:'Wash / lavado',plain:'Acabado del denim',definition:'Tratamientos que modifican color, aspecto o tacto; no se identifica un proceso concreto solo por una foto.',aliases:[]},
    {group:'Construcción y acabado',term:'Stretch',plain:'Capacidad de estiramiento',definition:'Propiedad de un material o prenda. No se equipara automáticamente con un porcentaje de elastano.',aliases:[]},
    {group:'Retail',term:'SKU',plain:'Código de unidad de inventario',definition:'Identificador interno de una variante comercial; puede diferir de la referencia de un modelo.',aliases:[]},
    {group:'Retail',term:'Full price',plain:'Precio sin descuento',definition:'Precio de venta sin una rebaja aplicada según la fuente y fecha consultadas.',aliases:[]},
    {group:'Retail',term:'Markdown',plain:'Rebaja del precio',definition:'Reducción respecto de un precio de referencia documentado. No representa el margen del vendedor.',aliases:[]},
    {group:'Retail',term:'Sell-through',plain:'Proporción vendida del inventario',definition:'Indicador que requiere datos de unidades vendidas e inventario de un periodo; no puede deducirse de un catálogo web público.',aliases:[]}
  ];
  const fits=terms.filter(t=>t.group==='Siluetas');
  const fitTerm = value => fits.find(t=>[t.term,...t.aliases].some(a=>normalize(a)===normalize(value)));
  const fitLabel = value => { const t=fitTerm(value);return t? t.plain : ''; };
  const fitKey = value => {const t=fitTerm(value);return t? t.term : String(value??'').trim();};
  const contains=(haystack,needle)=>(' '+haystack+' ').includes(' '+needle+' ');
  const categoryAliases=[
    ['camiseta','camisetas','t shirt','playera'],['camisa','camisas'],['polo','polos'],['chaqueta','chaquetas','jacket'],['zapato','zapatos','calzado']
  ];
  const productIndex=p=>{
    const names=normalize([p.name,p.category,p.description,p.concept,p.collection].filter(Boolean).join(' '));
    const fit=fitTerm(p.fit);
    const materials=Object.entries(p.materials||{}).filter(([,v])=>Number(v)>0).map(([k])=>k);
    const keys=[p.name,p.brand,p.ref,p.fit,p.rise,p.category,p.description,p.concept,p.collection,p.variant,p.color,p.gender,...materials];
    if(fit)keys.push('silueta ajuste',fit.term,fit.plain,...fit.aliases);
    if(['jean','jeans','vaquero','vaqueros'].some(a=>contains(names,a)))keys.push('jean jeans vaquero vaqueros pantalon pantalones mezclilla denim');
    if(contains(names,'denim')||contains(names,'mezclilla'))keys.push('denim mezclilla');
    for(const group of categoryAliases)if(group.some(a=>contains(names,a)))keys.push(...group);
    for(const m of materials){const t=terms.find(t=>normalize(t.term)===normalize(m));if(t)keys.push(t.term,t.plain,...t.aliases);}
    if(p.rise)keys.push('tiro '+p.rise,'rise '+p.rise);
    return normalize(keys.filter(Boolean).join(' '));
  };
  const matches=(p,query)=>{
    const q=normalize(query);
    if(!q)return true;
    // Si el usuario escribe el nombre de un ajuste técnico completo, no lo confundimos con otro.
    for(const t of [...fits].sort((a,b)=>b.term.length-a.term.length)){
      if(contains(q,normalize(t.term)) || (q===normalize(t.aliases[0]))){
        if(fitTerm(p.fit)!==t)return false;
        break;
      }
    }
    const index=productIndex(p);
    const words=q.split(' ').filter(w=>!['de','del','para','un','una','el','la','los','las','con'].includes(w));
    return words.every(w=>contains(index,w)) || (normalize(p.ref).includes(q)&&q.length>=3);
  };
  const api={terms,normalize,fitLabel,fitKey,productIndex,matches};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TramaVocabulario=api;
})(typeof globalThis!=='undefined'?globalThis:this);
