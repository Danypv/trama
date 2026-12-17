/* Vocabulario editorial: no modifica los datos declarados por las marcas. */
(function(root){
  const normalize = value => String(value??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const terms = [
    {group:'Calce y silueta',term:'Straight fit',plain:'Pierna recta',definition:'La pierna conserva una línea relativamente recta. El ajuste en cadera y muslo puede variar por marca.',aliases:['straight','recto','recta','rectos','rectas','bota recta','corte recto','pierna recta']},
    {group:'Calce y silueta',term:'Regular fit',plain:'Calce clásico',definition:'Ajuste convencional, sin implicar una forma específica de la pierna. Consulta las medidas de cada marca.',aliases:['regular','clasico','clasica','calce clasico','corte clasico']},
    {group:'Calce y silueta',term:'Slim fit',plain:'Calce ajustado',definition:'Silueta próxima al cuerpo, habitualmente más estrecha que un calce regular.',aliases:['slim','ajustado','ajustada','ajustados']},
    {group:'Calce y silueta',term:'Skinny fit',plain:'Calce muy ceñido',definition:'Silueta de ajuste muy estrecho; no equivale por defecto a slim.',aliases:['skinny','cenido','cenida','muy estrecho']},
    {group:'Calce y silueta',term:'Super slim fit',plain:'Calce extra ajustado',definition:'Denominación comercial para un ajuste más estrecho que el slim de la misma marca.',aliases:['super slim','extra ajustado']},
    {group:'Calce y silueta',term:'Relaxed fit',plain:'Calce holgado',definition:'Mayor amplitud en zonas como la cadera o el muslo, según la marca.',aliases:['relaxed','holgado','holgada','amplio']},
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
  const fits=terms.filter(t=>t.group==='Calce y silueta');
  const fitTerm = value => fits.find(t=>[t.term,...t.aliases].some(a=>normalize(a)===normalize(value)));
  const fitLabel = value => { const t=fitTerm(value);return t? t.plain : ''; };
  const contains=(haystack,needle)=>(' '+haystack+' ').includes(' '+needle+' ');
  const categoryAliases=[
    ['camiseta','camisetas','t shirt','playera'],['chaqueta','chaquetas','jacket'],['zapato','zapatos','calzado']
  ];
  const productIndex=p=>{
    const names=normalize([p.name,p.category,p.description,p.concept,p.collection].filter(Boolean).join(' '));
    const fit=fitTerm(p.fit);
    const materials=Object.entries(p.materials||{}).filter(([,v])=>Number(v)>0).map(([k])=>k);
    const keys=[p.name,p.brand,p.ref,p.fit,p.rise,p.category,p.description,p.concept,p.collection,...materials];
    if(fit)keys.push(fit.term,fit.plain,...fit.aliases);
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
    // Si el usuario escribe el nombre de un calce técnico completo, no lo confundimos con otro.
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
  const api={terms,normalize,fitLabel,productIndex,matches};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TramaVocabulario=api;
})(typeof globalThis!=='undefined'?globalThis:this);
