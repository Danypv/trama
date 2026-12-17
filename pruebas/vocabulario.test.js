const test=require('node:test');
const assert=require('node:assert/strict');
const v=require('../sitio/vocabulario.js');
const {productos}=require('../sitio/datos/estado.json');
const [straight,regular]=productos;
test('vocabulario técnico y cotidiano encuentran la misma referencia',()=>{
 for(const q of ['jean recto','jeans bota recta','straight fit','pantalón de mezclilla recto','332H035','cotton','algodón'])assert.equal(v.matches(straight,q),true,q);
 assert.equal(v.matches(regular,'regular fit'),true);
 assert.equal(v.matches(regular,'straight fit'),false);
 assert.equal(v.matches(straight,'regular fit'),false);
});
test('calces y composición no se infieren',()=>{
 assert.equal(v.fitLabel('Slim'),'Calce ajustado');
 assert.equal(v.fitLabel('Skinny'),'Calce muy ceñido');
 assert.equal(v.matches({...straight,name:'Jean Super Slim Fit',fit:'Super Slim'},'slim fit'),false);
 assert.equal(v.matches(regular,'poliéster'),false);
 assert.equal(v.matches(straight,'stretch'),false);
 assert.equal(v.fitLabel('Desconocido'),'');
 assert.equal(v.matches({name:'Pantalón formal',materials:{}},'jean'),false);
 assert.equal(v.matches({name:'Chaqueta denim',materials:{}},'jean'),false);
});
test('no cambia el nombre original',()=>{const original=straight.name;v.matches(straight,'recto');assert.equal(straight.name,original);});
