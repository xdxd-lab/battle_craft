import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describeShopChoice,createResponsiveFieldUi} from './responsive-field-ui.js';
const pads=[{kind:'hydralisk',label:'刺蛇',cost:175},{kind:'archon',label:'破壞能',cost:250}];
class El {
  dataset={}; children=[]; attrs={}; style={setProperty(){}}; textContent=''; disabled=false; hidden=false;
  classList={add(){}};
  append(...els){for(const e of els){e.parent=this;this.children.push(e)}}
  before(e){this.parent.insertBefore(e,this)}
  insertBefore(e,after){e.parent=this;this.children.splice(this.children.indexOf(after),0,e)}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(){}
  querySelectorAll(){return this.children.filter(e=>e.dataset.pad!==undefined)}
}
function setup(opt){
  globalThis.document={createElement:()=>new El(),head:new El(),body:new El(),documentElement:new El(),addEventListener(){}};
  globalThis.window=new El();
  const shop=new El();document.body.append(shop);
  for(const i of pads.keys()){const b=new El();b.dataset.pad=String(i);shop.append(b)}
  const context={seat:'N',mode:'play',alive:true,gold:175,pad:-1,shopChoice:null};
  const ui=createResponsiveFieldUi({shop,context:()=>context,trioShop:true,shopPads:opt,
    costs:{clear:4500,control:6000},towerCosts:{photon:500,spore:500,sunken:500},onShop(){}});
  return {ui,context,shop,container:shop.parent.children.find(e=>e.id==='v18-field-shop-meta')};
}
const {ui,context,shop,container}=setup(pads);
const tag=container.children[1];
assert.equal(describeShopChoice([...pads,{kind:'invalid',locked:true}],300,2,2),'');
for(const [gold,choice,pad,paint,summary] of [
  [174,null,-1,['false','false'],''],
  [175,null,-1,['true','false'],''],
  [175,0,-1,['true','false'],'刺蛇｜前往'],
  [175,0,0,['true','false'],'刺蛇｜選購中'],
  [40,0,0,['false','false'],'刺蛇｜等礦'],
  [40,-1,0,['false','false'],''],
  [250,null,1,['true','true'],'破壞能｜選購中'],
]){
  Object.assign(context,{gold,shopChoice:choice,pad,waiting:true});ui.update();
  assert.deepEqual(shop.children.map(b=>b.dataset.affordable),paint);
  assert.equal(tag.children.map(e=>e.textContent).join(''),summary);
  assert.equal(tag.hidden,!summary);
  assert(shop.children.every(b=>!b.disabled),'low balance does not disable the unit choice');
}
context.mode='menu';ui.update();assert(tag.hidden&&ui.root.hidden);
const old=setup(null);old.ui.update();assert.equal(old.container,undefined);
assert(old.shop.children.every(e=>e.dataset.affordable===undefined));
const h=n=>readFileSync(new URL('battle_craft-v6-'+n+'.html',import.meta.url),'utf8');
assert(!h(52).includes('data-shop-affordance'));
assert.equal(h(53),h(52).replaceAll('v6-52','v6-53')
 .replace('data-orbit-pace="slow-ground"','data-orbit-pace="slow-ground" data-shop-affordance="true"')
 .replace('地表環景八分鐘一圈','透明購兵介面'));
// White control is the worst light underlay for this dark compositing.
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const bg=[16,22,27].map(v=>v*(1-.77*.4)+255*.77*.4);
assert((lum([243,246,248])+.05)/(lum(bg)+.05)>=4.5);
console.log('v6-53: affordability, selection lifecycle, unchanged old entry, and bright-background text contrast passed');
