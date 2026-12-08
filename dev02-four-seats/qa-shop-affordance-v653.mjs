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
function setup(opt,compactSpending=false){
  globalThis.document={createElement:()=>new El(),head:new El(),body:new El(),documentElement:new El(),addEventListener(){}};
  globalThis.window=new El();
  const shop=new El();document.body.append(shop);
  for(const i of pads.keys()){const b=new El();b.dataset.pad=String(i);shop.append(b)}
  const context={seat:'N',mode:'play',alive:true,gold:175,pad:-1,shopChoice:null};
  const events=[];
  const ui=createResponsiveFieldUi({shop,context:()=>context,trioShop:true,shopPads:opt,
    costs:{clear:4500,control:6000},towerCosts:{photon:500,spore:500,sunken:500},onShop(){},
    compactSpending,repairCost:5000,repair:()=>events.push("repair"),notice:()=>events.push("insufficient"),
    purchaseTower:k=>events.push(k),cast:k=>events.push(k)});
  return {ui,context,shop,events,container:shop.parent.children.find(e=>e.id==='v18-field-shop-meta')};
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

const compact=setup(pads,true);
assert.equal(compact.ui.root.dataset.compactSpending,'');
assert(!('compactSpending' in ui.root.dataset));
const actions=compact.ui.root.children.find(e=>e.id==='v18-field-actions').children.flatMap(row=>row.children);
assert.equal(actions.length,6);
for(const [balance,expected] of [[499,'ffffff'],[500,'fffttt'],[4500,'tffttt'],[5000,'tftttt'],[6000,'tttttt']]){
  compact.context.gold=balance;compact.ui.update();
  assert.equal(actions.map(b=>b.dataset.affordable[0]).join(''),expected);
  assert(actions.every(b=>!('aria-pressed' in b.attrs)));
}
compact.context.gold=499;actions[3].onclick({detail:0});
compact.context.gold=500;actions[3].onclick({detail:0});
assert.deepEqual(compact.events,['insufficient','photon']);
assert.equal(h(54),h(53).replaceAll('v6-53','v6-54')
 .replace('data-shop-affordance="true"','data-shop-affordance="true" data-compact-spending="true"')
 .replace('透明購兵介面','精簡消費按鈕'));
console.log('v6-54: six momentary controls, threshold colors, command dispatch and unchanged previous HTML passed');

assert.equal(h(55),h(54).replaceAll('v6-54','v6-55').replace('src="./main.js"','src="./main.js?v=655"'));
const fieldStamp=readFileSync(new URL('main.js',import.meta.url),'utf8')
  .match(/from '\.\/responsive-field-ui\.js\?v=(\d+)'/)?.[1];
assert(Number(fieldStamp)>=656, 'shared field UI must retain a fresh module URL');
console.log('v6-55: both the entry and its field UI module use fresh URLs');

assert.equal(h(56),h(55).replaceAll('v6-55','v6-56')
 .replace('data-compact-spending="true"','data-compact-spending="true" data-centered-spending="true"')
 .replace('src="./main.js?v=655"','src="./main.js?v=656"')
 .replace('精簡消費按鈕','32 像素消費按鈕'));
const css=readFileSync(new URL('responsive-field-ui.js',import.meta.url),'utf8').split('/* v6-56:')[1];
assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
assert.match(css,/grid-column:2 \/ 5/);
assert.match(css,/height:32px;min-height:32px;max-height:32px/);
console.log('v6-56: 32 CSS px rules, centered columns, fresh assets and old HTML isolation passed');

assert.match(h(57), /data-tight-spending="true" data-prep-cleanup="true" data-reinforcement-fx="true"/);
assert.match(h(57), /src="\.\/main\.js\?v=657"/);
assert.match(css.split('/* v6-57:')[1], /height:36px;min-height:36px;max-height:36px/);
