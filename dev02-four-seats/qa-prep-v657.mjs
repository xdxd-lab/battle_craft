import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as L from '../dev05-layout/layout.mjs';
import * as S from './sim.mjs';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const source=read('main.js');
const extract=(first,next)=>source.slice(source.indexOf('function '+first+'('),source.indexOf('function '+next+'('));
const ctl = source.slice(source.indexOf("$('again').onclick"),source.indexOf('const battlecruiserPad'));
assert.match(read('battle_craft-v6-57.html'),/<html[^>]+data-prep-cleanup="true"/);
assert.match(read('battle_craft-v6-57.html'),/<div[^>]*id="match-readout"[^>]*\bhidden\b/);
assert.doesNotMatch(read('battle_craft-v6-56.html'),/data-prep-cleanup|id="match-readout"/);

function setup(enabled){
  const ids=new Map(), node=id=>{
    if(!ids.has(id))ids.set(id,{textContent:'',disabled:false,hidden:false,innerHTML:'',
      focus(){},replaceChildren(){},setAttribute(){},querySelectorAll(selector){
        return id==='card'&&selector==='[data-seat]' ? Array.from(this.innerHTML.matchAll(/data-seat="([^"]+)"/g),
          ([,seat])=>({dataset:{seat}})) : [];
      }});
    return ids.get(id);
  };
  node('match-readout').hidden=enabled; node('clock').textContent='00:00'; node('gold').textContent=enabled?'—':'48';
  const nop=()=>{};
  const realEvents={markers:[],exported:null,blob:null};
  const context=vm.createContext({
    $:node,L,S,W:{buildMarkers:(_g,markerView,seat)=>realEvents.markers.push({markerView,seat}),clear:nop},
    PREP_CLEANUP:enabled,ORBIT_CAMERA:true,TRIO_SHOP:true,MATCH_PADS:S.padsFor(67),ACTIVE_SPECIAL:true,
    USE_MELEE_KEYS:true,EXPANSION:true,MINERALS:true,FIELD_CONTROLS:true,DEFENSE_LAB:true,UNIT_BARS_ONLY:true,
    GLOBAL_POWERS:true,MATCH_VERSION:67,COMPACT_SPECIAL:false,DIRECT_SPECIAL:false,ART_PASS:true,STABLE_PAUSE:true,
    prepView:L.parseView('team:A'),MATCH_DIM:S.dimFor(67),markerGroup:{children:[]},renderer:{},
    mode:'menu',view:L.parseView('team:A'),angles:{},seat:null,state:null,record:null,anim:0,from:null,roadPress:null,
    queue:[],keys:new Set,accumulator:0,speed:0,SPEEDS:[1,2,4],DEFAULT_SPEED:0,logRows:[],inBattle:false,
    orbitBackdrop:null,combatAudio:null,reinforcementFx:null,matchClock:null,specialPowerUi:{close:nop,update:nop},audio:{stopEffects:nop,setPaused:nop,setPhase:nop},
    hash:new URLSearchParams('seed=42'),coreHudOverview:null,pylonModels:null,liveEconomy:S.economyFor(67),speedIncomeText:'',
    MUSIC_CREDITS:['原曲授權'],CREDIT_LINKS:[{href:'#credits',label:'完整署名'}],shopSlots:()=>[],canvas:node('canvas'),dossier:{reset:nop},fallGroup:{},
    time:t=>[Math.floor(t/S.HZ/60),Math.floor(t/S.HZ)%60].map(n=>String(n).padStart(2,'0')).join(':'),
    amount:String,seatName:s=>L.seatById(s).name,document:{hidden:false,createElement:()=>({click(){realEvents.exported=this.download}})},
    Blob,URL:{createObjectURL:b=>{realEvents.blob=b;return 'blob:record'},revokeObjectURL:nop},setTimeout:nop,
    mouse:null,shots:{},puffs:{},prevPos:new Map,prevShots:new Map,prevTurretShots:new Map,
    gaitTravel:new Map,flightBank:new Map,
    setRoadFocus:nop,buildPads:nop,setFraming:nop,resize:nop,placeMsg:nop,pause(){context.mode='paused'},
  });
  vm.runInContext(extract('setView','pose')+extract('start','pause')+source.slice(source.indexOf('function syncMatchReadout('), source.indexOf('// ---------- 顯示設定'))+ctl,context);
  return {context,node,realEvents};
}

const {context:g,node,realEvents}=setup(true);
g.menu(); g.hud();
assert(node('match-readout').hidden && node('pause').disabled && node('speed').disabled);
assert.equal(L.viewKey(g.view),'team:A');
assert.equal(realEvents.markers.at(-1).markerView.kind,'plan');
for(const id of S.SEAT_IDS)assert.equal(L.relation(realEvents.markers.at(-1).markerView,id),null);
const copy=node('card').innerHTML;
assert.match(copy,/共有 18 種可購部隊/);
assert.match(copy,/選席後/);
assert.match(copy,/礦量在兩組按鈕之間/);
assert.doesNotMatch(copy,/新增海盜攻擊機/);
for(const credit of ['3D Garden','Poly Haven','原曲授權','完整署名'])assert(copy.includes(credit));
assert.deepEqual(node('card').querySelectorAll('[data-seat]').map(b=>b.dataset.seat),[...S.SEAT_IDS,'none']);

g.start('N',42);
assert(!node('match-readout').hidden && !node('pause').disabled && !node('speed').disabled);
assert.equal(node('gold').textContent,'0');
assert.equal(node('clock').textContent,'00:00');
for(let tick=0;tick<900;tick++)S.step(g.state,[]);
g.hud();assert(+node('gold').textContent>0);assert.equal(node('clock').textContent,'00:30');
const prev=g.state;const previousRecord=g.record;
node('again').onclick();g.hud();
assert(node('match-readout').hidden && node('pause').disabled && node('speed').disabled);
assert.equal(g.state,prev);assert.equal(g.record,previousRecord);
node('save').onclick();assert.equal(realEvents.exported,'battle_craft-dev02-42.json');
const saved=JSON.parse(await realEvents.blob.text());assert.equal(saved.ticks,900);assert.equal(saved.digest,S.digest(prev));

g.start('E',43); assert.equal(node('gold').textContent,'0'); assert.equal(node('clock').textContent,'00:00');
g.mode='end';g.menu();assert(node('match-readout').hidden);
g.start('none',44);assert(!node('match-readout').hidden);assert.equal(node('gold').textContent,'—');
for(let tick=0;tick<30;tick++)S.step(g.state,[]);g.hud();assert.equal(node('clock').textContent,'00:01');
g.nextView();assert.equal(L.viewKey(g.view),'team:B');
assert.equal(realEvents.markers.at(-1).markerView.kind,'team');

const historical=setup(false);historical.context.menu();historical.context.hud();
assert(!historical.node('match-readout').hidden);
assert.equal(historical.node('gold').textContent,'48');
assert.equal(historical.realEvents.markers.at(-1).markerView.kind,'team');
assert.match(historical.node('card').innerHTML,/新增海盜攻擊機/);
console.log('v6-57 prep: hidden initial and reselect readout, neutral map, live seat and observer, replay export, copy/credits, legacy isolation passed');
