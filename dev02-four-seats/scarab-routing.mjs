// Web ground routing for the SPEED Scarab, not a general unit movement change.
// Source: OpenBW order_ScarabAttack; web routing follows walkable terrain and structure boxes.
import { predictedScarabGoal } from './scarab-prediction.mjs';
import { weaponBoxFromExtents, weaponGapPx, weaponScaleFor } from './combat-reach.mjs';

export const SCARAB_ROUTING_VERSION = 54;
const extents=[2,2,2,2], clear=.04, eps=1e-8;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inside=(p,r)=>p[0]>r.l+eps&&p[0]<r.r-eps&&p[1]>r.t+eps&&p[1]<r.b-eps;
function enters(a,b,r) {
  let lo=0, hi=1;
  for(const [i,min,max] of [[0,r.l,r.r],[1,r.t,r.b]]){
    const d=b[i]-a[i];
    if(Math.abs(d)<eps){if(a[i]<=min+eps||a[i]>=max-eps)return false;continue;}
    const t=(min+eps-a[i])/d, q=(max-eps-a[i])/d;
    lo=Math.max(lo,Math.min(t,q));hi=Math.min(hi,Math.max(t,q));
    if(lo>=hi)return false;
  }
  return true;
}
export function scarabObstacles(records,version){
  const px=weaponScaleFor(version);
  return records.map(({box,id})=>({id,l:(box.l-3)*px,r:(box.r+2)*px,t:(box.t-3)*px,b:(box.b+2)*px}));
}
export function scarabGoalByBox(from,box,px){
  const r={l:(box.l-3)*px,r:(box.r+2)*px,t:(box.t-3)*px,b:(box.b+2)*px};
  const [x,z]=from;
  const bound=(n,a,b)=>Math.min(b,Math.max(a,n));
  return [bound(x,r.l,r.r),bound(z,r.t,r.b)];
}
function visible(a,b,solids,clip){
  if(solids.some(r=>enters(a,b,r)&&!inside(a,r)))return false;
  // Check the whole segment through the union of the road and platform shapes.
  const n=Math.max(1,Math.ceil(distance(a,b)/.22));
  for(let i=1;i<=n;i++){
    const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;
    const q=clip(x,z);
    if(Math.hypot(q[0]-x,q[1]-z)>eps)return false;
  }
  return true;
}
function route(start,goal,solids,clip,budget){
  if(visible(start,goal,solids,clip))return [goal];
  // Bounded, deterministic shortest path around the expanded structure corners.
  const points=[start,goal,[0,0]];
  for(const r of solids)for(const x of [r.l-clear,r.r+clear])for(const z of [r.t-clear,r.b+clear])points.push([x,z]);
  const nodes=points.filter((p,i)=>i<2 || (distance(p,clip(...p))<=eps && !solids.some(r=>inside(p,r)) && distance(start,p)+distance(p,goal)<=budget+eps));
  const costs=nodes.map(()=>Infinity), previous=[], done=new Set();
  costs[0]=0;
  while(true){
    let best=-1;
    for(let i=0;i<nodes.length;i++)if(!done.has(i)&&costs[i]<(costs[best]??Infinity))best=i;
    if(best<0)return null;
    if(best===1){
      const path=[];
      for(let i=1;i!==0;i=previous[i])path.unshift(nodes[i]);
      return path;
    }
    done.add(best);
    for(let i=1;i<nodes.length;i++){
      if(done.has(i))continue;
      const cost=costs[best]+distance(nodes[i],nodes[best]);
      if(cost>=costs[i]||cost+distance(nodes[i],goal)>budget+eps||!visible(nodes[best],nodes[i],solids,clip))continue;
      costs[i]=cost; previous[i]=best;
    }
  }
}
export function stepRoutedScarab(s,target,box,frame,clip,version,obstacles,targetStructure,targetMotion=null){
  if(s.detonate!==undefined)return frame>=s.detonate?'explode':'fly';
  if(frame>=s.expires)return 'fizzle';
  const px=weaponScaleFor(version), stride=16*px, pos=[s.x,s.z];
  if(!target||!box)s.lost=true; // irrevocable; never switch to a new unit or replacement tower
  if(!s.lost){
    s.tx=target.x;s.tz=target.z;
    // The original retains its last movement destination, not a target ID.
    const intercept=predictedScarabGoal(s,box,version,targetMotion,frame);
    // Project the intended point onto this web map's existing walkable field.
    // The impact/contact checks still use the actual target, never its projection.
    s.scarabGoal=intercept?clip(...intercept):scarabGoalByBox(pos,box,px);
  }
  if(!s.scarabGoal)return 'fizzle';
  if(frame<s.moveFrom)return 'fly';
  const budget=(s.expires-frame)*stride;
  const solids=obstacles.filter(r=>distance(pos,[Math.min(r.r,Math.max(r.l,s.x)),Math.min(r.b,Math.max(r.t,s.z))])<=budget);
  const clearContact=(p)=>visible(p,targetMotion&&!s.lost?scarabGoalByBox(p,box,px):s.scarabGoal,solids.filter(r=>r.id!==targetStructure),clip);
  const touching=(p)=>!s.lost&&weaponGapPx(weaponBoxFromExtents(extents,...p,version),box)<=10&&clearContact(p);
  if(touching(pos)){s.detonate=frame+5;return 'fly';}
  const goal=s.scarabGoal;
  const plan=s.scarabRoute;
  let path;
  if(visible(pos,goal,solids,clip)) path=[goal];
  else {
    const key=JSON.stringify([goal,...solids]);
    if(plan?.key===key&&(plan.path===null||(plan.path.length&&visible(pos,plan.path[0],solids,clip))))path=plan.path;
    else {
      path=route(pos,goal,solids,clip,budget);
      s.scarabRoute={key,path};
    }
  }
  if(!path?.length)return 'fly';
  let left=stride, at=pos;
  while(path.length&&left>eps){
    const next=path[0], d=distance(at,next);
    if(d<=left+eps){left-=d;at=next;path.shift();}
    else {at=[at[0]+(next[0]-at[0])*left/d,at[1]+(next[1]-at[1])*left/d];break;}
  }
  if(distance(pos,at)>eps)s.scarabHeading=Math.atan2(at[0]-pos[0],at[1]-pos[1]);
  [s.x,s.z]=at;
  if(touching(at)||(s.lost&&distance(at,goal)<=eps))s.detonate=frame+5;
  return 'fly';
}
