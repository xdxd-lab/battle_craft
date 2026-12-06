// Flat, isolated, initially east-facing pure movement. Source rows from
// openbw-trio-motion.cpp compare distances, not absolute command-start frames.
import { motionDisplacement, SPEED_WEB_PX as px } from '../../dev02-four-seats/motion.mjs';
import { SHOP_TRIO_CALIBRATION_VERSION as V } from '../../dev02-four-seats/new-shop-trio-stats.mjs';
import {readFileSync} from 'node:fs';
const paths={60:'corsair',17:'goliath',54:'zergling'};
const source=process.argv.slice(2).flatMap(path=>readFileSync(path,'utf8').trim().split('\n').filter(s=>s.startsWith('walk,')).map(s=>s.split(',').slice(1).map(Number)));
for(const [id,kind] of Object.entries(paths)){
  const checkpoints=[100,500,1000,1500];
  const u={kind,x:0,z:0,dx:1,dz:0,seat:'W'}, trace=[[0,0,0]];
  for(let f=1;f<=400;f++){
    const [x,z]=motionDisplacement(u,{mx:1568*px-u.x,mz:-u.z},1,V);
    u.x+=x;u.z+=z;trace.push([f,u.x/px,u.z/px]);
  }
  const a=source.filter(r=>r[0]===+id);
  const print=(rows,ixF,ixX)=>{
    const find=dp=>rows.find(r=>r[ixX]>=dp-1e-6)?.[ixF]??null;
    const f100=find(100);
    return {checkpoints:checkpoints.map(find), relative:checkpoints.map(dp=>{const f=find(dp);return f==null||f100==null?null:f-f100;})};
  };
  console.log(JSON.stringify({id,kind,source:a.length?print(a,1,2):null,web:print(trace,0,1)}));
}
