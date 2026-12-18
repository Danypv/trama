/* Selección editorial, no cosecha automática. Fuentes y alcance por concepto. */
(function(root){
const catalog = {
  "brands": [
    {
      "name": "Chevignon",
      "segment": "Denim, moda casual y tecnologías textiles",
      "url": "https://www.chevignon.com.co/",
      "concepts": [
        {
          "term": "Famous Skinny Fit",
          "type": "Silueta",
          "plain": "Nombre aplicado a un jean de ajuste ceñido en una ficha específica; no describe todos los skinny de la marca.",
          "source": "https://www.chevignon.com.co/jean-skinny-fit-para-hombre-339h047-azu194052/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        },
        {
          "term": "Tencel",
          "type": "Material",
          "plain": "La ficha identifica esta fibra dentro de la composición. Sus porcentajes deben leerse por referencia.",
          "source": "https://www.chevignon.com.co/jean-skinny-fit-para-hombre-339h047-azu194052/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        },
        {
          "term": "COOLMAX",
          "type": "Tecnología",
          "plain": "La marca atribuye a esta tecnología manejo de humedad; es una declaración comercial, no una prueba independiente.",
          "source": "https://www.chevignon.com.co/jean-skinny-fit-para-hombre-339h047-azu194052/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        },
        {
          "term": "Stretch",
          "type": "Tecnología",
          "plain": "La marca distingue rangos de elongación en sus fichas. El porcentaje de elongación no equivale al porcentaje de elastano.",
          "source": "https://www.chevignon.com.co/jean-slim-fit-para-mujer-439h003-azu194052/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        },
        {
          "term": "Lavado ultraoscuro",
          "type": "Acabado",
          "plain": "Denominación del acabado visual del jean en una ficha, sin inferir el tratamiento aplicado.",
          "source": "https://www.chevignon.com.co/jean-slim-fit-para-mujer-439h003-azu194052/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "Vélez",
      "segment": "Cuero, calzado y marroquinería",
      "url": "https://www.velez.com.co/",
      "concepts": [
        {
          "term": "Íconos",
          "type": "Colección",
          "plain": "Selección de diseños que la marca presenta como parte de su trayectoria.",
          "source": "https://www.velez.com.co/sobre-nosotros",
          "scope": "Historia de marca",
          "checked": "2026-12-17"
        },
        {
          "term": "Artesanalidad",
          "type": "Identidad",
          "plain": "La marca presenta el trabajo manual y el oficio del cuero como rasgos de su identidad.",
          "source": "https://www.velez.com.co/sobre-nosotros",
          "scope": "Historia de marca",
          "checked": "2026-12-17"
        },
        {
          "term": "Leather for Good",
          "type": "Identidad",
          "plain": "Nombre de una iniciativa enlazada por la marca en su portal; no certifica por sí solo un producto.",
          "source": "https://www.velez.com.co/",
          "scope": "Página de inicio",
          "checked": "2026-12-17"
        },
        {
          "term": "Ecoflex",
          "type": "Tecnología",
          "plain": "Nombre utilizado para una suela en un modelo de mocasines Botanic 2. No se infiere su material ni su desempeño.",
          "source": "https://www.velez.com.co/t/calzado-masculino",
          "scope": "Categoría de calzado",
          "checked": "2026-12-17"
        },
        {
          "term": "Cuero gamuzado",
          "type": "Acabado",
          "plain": "Descripción de textura que aparece en productos de calzado; debe distinguirse de la composición de otras partes.",
          "source": "https://www.velez.com.co/t/calzado-masculino",
          "scope": "Categoría de calzado",
          "checked": "2026-12-17"
        },
        {
          "term": "Brogue",
          "type": "Construcción",
          "plain": "Nombre usado en un modelo de calzado de cordones; el término suele aludir a detalles perforados, que deben verificarse en la ficha.",
          "source": "https://www.velez.com.co/t/zapatos-de-vestir-de-cuero",
          "scope": "Categoría de calzado",
          "checked": "2026-12-17"
        },
        {
          "term": "Manos libres Aromia",
          "type": "Línea o modelo",
          "plain": "Nombre de producto destacado en el portal; manos libres suele referirse a un bolso que se lleva con correa.",
          "source": "https://www.velez.com.co/",
          "scope": "Página de inicio",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "Americanino",
      "segment": "Denim y vestuario casual",
      "url": "https://www.americanino.com/",
      "concepts": [
        {
          "term": "Wide Leg",
          "type": "Silueta",
          "plain": "Pierna amplia; aparece en sus jeans de mujer.",
          "source": "https://www.americanino.com/coleccion/ropa-mujer/jeans",
          "scope": "Categoría de jeans",
          "checked": "2026-12-17"
        },
        {
          "term": "Baggy Fit",
          "type": "Silueta",
          "plain": "Ajuste de aspecto holgado; su amplitud exacta depende del modelo.",
          "source": "https://www.americanino.com/jeans",
          "scope": "Categoría de jeans",
          "checked": "2026-12-17"
        },
        {
          "term": "Jegging",
          "type": "Silueta",
          "plain": "Jean de ajuste ceñido y carácter elástico, según la descripción comercial.",
          "source": "https://www.americanino.com/coleccion/ropa-mujer/jeans",
          "scope": "Categoría de jeans",
          "checked": "2026-12-17"
        },
        {
          "term": "Slim and Straight fit",
          "type": "Silueta",
          "plain": "Denominación combinada descrita por la marca con bota recta; no se reduce a un único ajuste genérico.",
          "source": "https://www.americanino.com/somos-denim",
          "scope": "Selección de denim",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "Mango",
      "segment": "Moda, colecciones editoriales y vestuario",
      "url": "https://shop.mango.com/co/es",
      "concepts": [
        {
          "term": "Selection",
          "type": "Colección",
          "plain": "Línea que Mango presenta como premium; no constituye una certificación independiente de calidad.",
          "source": "https://shop.mango.com/co/es/e/mujer/selection/2d7d0c8b",
          "scope": "Editorial de colección",
          "checked": "2026-12-17"
        },
        {
          "term": "Layering",
          "type": "Estilismo",
          "plain": "Combinación de prendas por capas, usada en el editorial Selection.",
          "source": "https://shop.mango.com/co/es/e/mujer/selection/2d7d0c8b",
          "scope": "Editorial de colección",
          "checked": "2026-12-17"
        },
        {
          "term": "Oversized",
          "type": "Silueta",
          "plain": "Volumen amplio e intencional que aparece en una propuesta de Selection.",
          "source": "https://shop.mango.com/co/es/e/mujer/selection/94cbb9bf",
          "scope": "Editorial de colección",
          "checked": "2026-12-17"
        },
        {
          "term": "Palabra de honor",
          "type": "Construcción",
          "plain": "Escote sin tirantes que figura en una referencia de top de mezcla de lino.",
          "source": "https://shop.mango.com/co/es/p/mujer/tops/basicos/top-lino-palabra-de-honor/37091416/99/00",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "Naf Naf",
      "segment": "Moda femenina y colecciones",
      "url": "https://www.nafnaf.com.co/",
      "concepts": [
        {
          "term": "Element",
          "type": "Colección",
          "plain": "Nombre situado en el menú de básicos; no se le atribuye una estética específica sin una ficha editorial.",
          "source": "https://www.nafnaf.com.co/",
          "scope": "Menú de básicos",
          "checked": "2026-12-17"
        },
        {
          "term": "Le Marché",
          "type": "Colección",
          "plain": "Nombre de colección publicado en el menú del portal colombiano.",
          "source": "https://www.nafnaf.com.co/",
          "scope": "Menú de colecciones",
          "checked": "2026-12-17"
        },
        {
          "term": "La Soirée",
          "type": "Colección",
          "plain": "Nombre de colección publicado en el portal; el nombre por sí solo no define sus prendas.",
          "source": "https://www.nafnaf.com.co/",
          "scope": "Menú de colecciones",
          "checked": "2026-12-17"
        },
        {
          "term": "Le Jardin",
          "type": "Colección",
          "plain": "Nombre de colección visible en el menú; pendiente de documentar sus atributos de producto.",
          "source": "https://www.nafnaf.com.co/",
          "scope": "Menú de colecciones",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "Esprit",
      "segment": "Vestuario femenino",
      "url": "https://www.esprit.com.co/",
      "concepts": [
        {
          "term": "Suéter tejido",
          "type": "Construcción",
          "plain": "Descripción de prenda usada por el catálogo, sin indicar por sí sola su composición.",
          "source": "https://www.esprit.com.co/collections/ver-ropa",
          "scope": "Categoría de ropa",
          "checked": "2026-12-17"
        },
        {
          "term": "Cuello redondo",
          "type": "Construcción",
          "plain": "Forma de escote identificada en suéteres del catálogo.",
          "source": "https://www.esprit.com.co/collections/ver-ropa",
          "scope": "Categoría de ropa",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "G-Star RAW",
      "segment": "Denim y diseño de jeans",
      "url": "https://www.g-star.com.co/",
      "concepts": [
        {
          "term": "Arc 3D Boyfriend",
          "type": "Línea o modelo",
          "plain": "Nombre de jean visible en el catálogo colombiano; no se infieren las medidas de su patronaje.",
          "source": "https://www.g-star.com.co/",
          "scope": "Página de inicio",
          "checked": "2026-12-17"
        },
        {
          "term": "D-Staq Slim",
          "type": "Línea o modelo",
          "plain": "Nombre comercial de un modelo publicado en Colombia; el ajuste se verifica en su ficha.",
          "source": "https://www.g-star.com.co/",
          "scope": "Página de inicio",
          "checked": "2026-12-17"
        },
        {
          "term": "Tapered",
          "type": "Silueta",
          "plain": "Pierna que tiende a estrecharse hacia el tobillo; figura en la navegación por ajuste.",
          "source": "https://www.g-star.com.co/",
          "scope": "Menú de siluetas",
          "checked": "2026-12-17"
        },
        {
          "term": "NEO RAW",
          "type": "Tecnología",
          "plain": "Tratamiento que la marca presenta como una forma de mantener el aspecto del denim crudo. Ejemplo internacional, sin confirmar oferta colombiana.",
          "source": "https://www.g-star.com/en_us/shop/men/jeans/d25357-e644-j472",
          "scope": "Ficha internacional",
          "checked": "2026-12-17"
        }
      ]
    },
    {
      "name": "Levi's",
      "segment": "Denim y familias de jeans",
      "url": "https://www.levi.com.co/",
      "concepts": [
        {
          "term": "501 Original",
          "type": "Línea o modelo",
          "plain": "Modelo descrito con pierna recta y ajuste regular en cadera y muslos para la referencia consultada.",
          "source": "https://www.levi.com.co/jeans--501--original--levis--para--hombre--153803-1-613/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        },
        {
          "term": "505 Regular",
          "type": "Línea o modelo",
          "plain": "Modelo cuya ficha indica pierna recta y espacio extra en cadera y muslos; no implica equivalencia con otro regular.",
          "source": "https://www.levi.com.co/jean-505-regular-para-hombre-regular-234467/p",
          "scope": "Ficha de producto",
          "checked": "2026-12-17"
        }
      ]
    }
  ],
  "channels": [
    {
      "name": "Fruta Fresca",
      "segment": "Comercio multimarca",
      "url": "https://www.frutafresca.com.co/servicio-al-cliente/quienes-somos",
      "description": "Distribuidor de prendas, calzado y accesorios de varias marcas. Se registra como canal de venta, con la marca real de cada producto por separado.",
      "checked": "2026-12-17"
    }
  ]
};
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function filter(brand='',type='',query=''){
 const words=normalize(query).split(/\s+/).filter(Boolean);
 return catalog.brands.filter(b=>!brand||b.name===brand).map(b=>({...b,concepts:b.concepts.filter(c=>(!type||c.type===type)&&words.every(w=>normalize([b.name,b.segment,c.term,c.type,c.plain,c.scope].join(' ')).includes(w)))})).filter(b=>b.concepts.length);
}
if(typeof module!=='undefined'&&module.exports){module.exports={catalog,filter};return;}
const el=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=s=>new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
const options=(vals)=>vals.map(v=>'<option>'+esc(v)+'</option>').join('');
el('brand-concept-brand').insertAdjacentHTML('beforeend',options(catalog.brands.map(b=>b.name)));
el('brand-concept-type').insertAdjacentHTML('beforeend',options([...new Set(catalog.brands.flatMap(b=>b.concepts.map(c=>c.type)))].sort()));
function render(){
 const list=filter(el('brand-concept-brand').value,el('brand-concept-type').value,el('brand-concept-q').value);
 const count=list.reduce((sum,b)=>sum+b.concepts.length,0);
 el('brand-concept-count').textContent=count+' conceptos · '+list.length+' marcas';
 el('brand-concept-cards').innerHTML=list.map(b=>'<article class="brand-profile"><header class="brand-profile-head"><div><h3>'+esc(b.name)+'</h3><p>'+esc(b.segment)+'</p></div><a href="'+esc(b.url)+'" target="_blank" rel="noopener">Sitio oficial ↗</a></header><div class="brand-concepts">'+b.concepts.map(c=>'<article class="brand-concept"><span class="concept-type">'+esc(c.type)+'</span><h4>'+esc(c.term)+'</h4><p>'+esc(c.plain)+'</p><div class="concept-evidence"><span>'+esc(c.scope)+' · '+date(c.checked)+'</span><a href="'+esc(c.source)+'" target="_blank" rel="noopener">Ver fuente ↗</a></div></article>').join('')+'</div></article>').join('')||'<p class="empty">No encontramos conceptos documentados con estos filtros. Prueba otras palabras.</p>';
}
function mode(value){const brands=value==='brands';el('brand-panel').hidden=!brands;el('glossary-panel').hidden=brands;el('mode-brands').setAttribute('aria-pressed',brands);el('mode-glossary').setAttribute('aria-pressed',!brands);}
['brand-concept-brand','brand-concept-type','brand-concept-q'].forEach(id=>el(id).addEventListener('input',render));
el('concept-reset').onclick=()=>{['brand-concept-brand','brand-concept-type','brand-concept-q'].forEach(id=>el(id).value='');render();};
el('mode-brands').onclick=()=>mode('brands');
el('mode-glossary').onclick=()=>mode('glossary');
el('hero-marcas').onclick=()=>{document.querySelector('[data-tab="vocabulario"]').click();mode('brands');};
el('glossary-link').addEventListener('click',()=>mode('glossary'));
document.querySelector('[data-tab="vocabulario"]').addEventListener('click',()=>mode('brands'));
el('channel-cards').innerHTML=catalog.channels.map(c=>'<article class="channel-card"><div><h4>'+esc(c.name)+'</h4><p>'+esc(c.description)+'</p><span class="muted">Consultado: '+date(c.checked)+'</span></div><a href="'+esc(c.url)+'" target="_blank" rel="noopener">Fuente oficial ↗</a></article>').join('');
render();
})(typeof globalThis!=='undefined'?globalThis:this);
