import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as S from './sim.mjs';
import {artShopSlots} from './art-shop-order.mjs';
import {shopFaction} from './visual-polish.mjs';
const main=readFileSync(new URL('./main.js',import.meta.url),'utf8');
const handler=main.slice(main.indexOf("addEventListener('keydown', e => {"),main.indexOf("addEventListener('keyup', e =>"));
const buttons=main.slice(main.indexOf('function shopButtons() {'),main.indexOf('function shopUi() {'));
const toggle=main.slice(main.indexOf('function toggleShopPad(index)'),main.indexOf('// ---------- 事件文字 ----------'));
assert.ok(handler.includes('SHOP_HOTKEYS.indexOf'));
const MATCH_VERSION=S.MELEE_TRIO_VERSION,MATCH_PADS=S.padsFor(MATCH_VERSION),SHOP_HOTKEYS='1234567890-=jkl';
for(const columns of [3,5]){
 const order=artShopSlots(MATCH_PADS,SHOP_HOTKEYS,columns);
 assert.equal(order.map(s=>s.key).join(''),SHOP_HOTKEYS);
 assert.equal(new Set(order.map(s=>s.index)).size,15);
 assert.deepEqual(order.slice(columns,columns+3).map(s=>s.kind),['zealot','firebat','ultralisk']);
 assert.ok(order.findIndex(s=>s.kind==='hydralisk')<order.findIndex(s=>s.kind==='mutalisk'));
 let keydown,queued=[];
 const shop={innerHTML:'',querySelectorAll:()=>[]};
 const ctx=vm.createContext({addEventListener:(_type,cb)=>{keydown=cb;},$ : ()=>shop,seat:'N',
  shopSlots:()=>order,artShopSlots,MATCH_PADS,SHOP_HOTKEYS,USE_MELEE_KEYS:true,ART_SHOP:true,FIELD_CONTROLS:true,VISUAL_POLISH:true,shopFaction,
  MATCH_VERSION,S,placeMsg(){},price:n=>n,deploymentUnit:k=>k,mode:'play',document:{},
  KEY:{},keys:new Set(),specialPowerUi:null,command:c=>queued.push(c),gotoPad(){throw Error('Not a shop command');}});
 vm.runInContext(toggle+buttons+handler+';shopButtons();',ctx);
 const shown=[...shop.innerHTML.matchAll(/data-pad="(\d+)" data-faction="(?:terran|protoss|zerg)" aria-keyshortcuts="(.)"/g)].map(m=>[+m[1],m[2]]);
 assert.equal(shown.length,15);
 for(const [i,code] of shown){
   const cmdForKeyboard=()=>{queued=[];keydown({key:code,preventDefault(){}});return queued[0];};
   const cmd=cmdForKeyboard();assert.equal(cmd.index,i);
   queued=[];vm.runInContext(`toggleShopPad(${i})`,ctx);
   assert.equal(queued[0].index,cmd.index);
   const state=S.createSim({seed:1212,bots:[],version:MATCH_VERSION});
   const seat=state.seats.N;
   seat.gold=20000;
   S.step(state,[{seat:'N',...cmd}]);assert.equal(seat.shopChoice,i);
   for(let t=0;t<330&&!state.units.length;t++)S.step(state);
   assert.equal(state.units.length,MATCH_PADS[i].count,`batch ${columns} ${code}`);
   assert.ok(state.units.every(u=>u.kind===MATCH_PADS[i].kind && u.seat==='N'));
   S.step(state,[{seat:'N',...cmd}]);assert.equal(seat.shopChoice,-1);
 }
 console.log(columns,order.map(s=>s.key.toUpperCase()+':'+s.kind).join(' '));
}
