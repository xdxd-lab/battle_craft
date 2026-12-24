import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createSim,step,AIR_WEAPON_FOLLOWUP_VERSION as V} from './sim.mjs';
import {unitStats} from './roster.mjs';
import {weaponScaleFor,weaponBoxPx,pointWeaponGapPx} from './combat-reach.mjs';
const scale=weaponScaleFor(V),seats=['S','E','N','W'];
const kinds={21:'wraith',20:'marine',28:'battlecruiser',44:'guardian',58:'valkyrie',60:'corsair',47:'scourge',55:'mutalisk',88:'scout'};
const lines=fs.readFileSync(new URL('./qa-halo-geometry-source-v675.csv',import.meta.url),'utf8').trim().split('\n'),cols=lines.shift().split(',');
let n=0;
for(const line of lines){
 const r=Object.fromEntries(line.split(',').map((x,i)=>[cols[i],i?+x:x]));
 const s=createSim({version:V,seed:r.seed,bots:[]});
 s.tick=3;s.units=[];s.shots=[];s.serial=0;s.shotSerial=0;
 for(const a of Object.values(s.seats)){a.fixedTowers=[];a.tower=null;}
 function spawn(kind,owner,x,z){
  const seat=seats[owner],u={...unitStats(kind,V),id:++s.serial,seat,team:s.seats[seat].team,kind,x:x*scale,z:z*scale,dx:1,dz:0,foe:0,cd:1e7,lat:0,target:null,motion:{heading:0,direction:0,speed:0,phase:0}};
  s.units.push(u);return u;
 }
 const a=spawn('valkyrie',0,-180,0),primary=spawn('wraith',r.p_owner,r.p_x,r.p_y),side=spawn(kinds[r.side_type],r.side_owner,r.s_x,r.s_y);
 if(r.invincible)side.invincible=true;
 const before=[primary.hp,primary.sh,side.hp,side.sh];
 const rocket={id:1,kind:'valkyrie',from:a.id,seat:a.seat,team:a.team,target:primary.id,hop:0,core:null,specialFlight:'halo',offset:0,visible:true,releaseFrame:0,expires:0,side:1,heading:0,speed:-267,pixelScale:scale,x:0,z:0,tx:0,tz:0};
 s.shots.push(rocket);
 assert.deepEqual([primary,side].map(u=>pointWeaponGapPx(weaponBoxPx(u.kind,u.x,u.z,V),0,0,scale)),[r.primary_gap,r.side_gap],r.case);
 const e=step(s,[]),impact=e.find(o=>o.kind==='valkyrie'&&(o.type==='impact'||o.type==='fizzle'));
 assert(impact&&Math.abs(impact.x)+Math.abs(impact.z)<=1e-8,r.case);
 assert.deepEqual([primary.hp,primary.sh,side.hp,side.sh].map((v,i)=>before[i]-v),[r.primaryHP,r.primarySH,r.sideHP,r.sideSH],r.case);
 n++;
}
assert.equal(n,1152);console.log(n,'pinned OpenBW native-point Halo geometry / invincibility / all air types: OK');
