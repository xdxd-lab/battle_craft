// Candidate v9 ground locomotion. Not a port of Brood War pathfinding; only the
// ground body dimensions below are from its data. Do not call in older simulations.
import { SEATS, corePos, coreRadial } from '../dev05-layout/layout.mjs';
import { WORLD_PER_PX, SPEED_ROAD_PX, SPEED_WEB_PX } from './motion.mjs';
export { SPEED_ROAD_PX, SPEED_WEB_PX };

const EPS = 1e-9;
// units.dat pixel extents: left, up, right, down, measured from the unit centre.
// Source ids: 0 Marine, 66 Dragoon, 38 Hydralisk, 68 Archon. Screen axes stay aligned
// with map axes when the body turns (do not rotate this with the drawn model).
export const GROUND_DAT_EXTENTS = Object.freeze({
  marine: Object.freeze([8, 9, 8, 10]),
  dragoon: Object.freeze([15, 15, 16, 16]),
  hydralisk: Object.freeze([10, 10, 10, 12]),
  archon: Object.freeze([16, 16, 15, 15]),
});
const shapes = Object.freeze(Object.fromEntries(Object.entries({...GROUND_DAT_EXTENTS,warbringer:[16,16,15,15]}).map(([k, b]) =>
  [k, Object.freeze(b.map(v => (v + .5) * WORLD_PER_PX))])));
export const groundExtents = kind => Object.hasOwn(shapes, kind) ? shapes[kind] : null;
const shapeOf = u => groundExtents(u.kind);
// Visible spacing in the movement solver only. Weapons continue using DAT
// dimensions (groundExtents, groundGap), and old records retain the prior solver.
const DRAGOON_LANE_EXTENTS=Object.freeze(shapes.dragoon.map(v=>v * (.89 / (32 * WORLD_PER_PX))));
const WIDER_DRAGOON_EXTENTS = Object.freeze(DRAGOON_LANE_EXTENTS.map(v=>v*1.2));
// 320 walkable source pixels map to the Web corridor's 9.5 units.
import { SHOP_TRIO_STATS } from './new-shop-trio-stats.mjs';
const meleeShapes = Object.freeze(Object.fromEntries(Object.entries({
  zealot:[11,5,11,13], firebat:[11,13,11,14], ultralisk:[19,16,18,15],
  goliath:SHOP_TRIO_STATS.goliath.extents, zergling:SHOP_TRIO_STATS.zergling.extents,
}).map(([kind,box])=>[kind,Object.freeze(box.map(v=>(v+.5)*SPEED_WEB_PX))])));
const ratioShapes = Object.freeze(Object.fromEntries(Object.entries(shapes).map(([kind,box]) =>
  [kind,Object.freeze(box.map(v=>v * (SPEED_WEB_PX / WORLD_PER_PX)))])));
const MAX_RATIO_EXTENT = Math.max(...Object.values(ratioShapes).flat());
export const movementExtents = (kind,dim) => dim?.speedRoadRatio ? ratioShapes[kind]??(dim.meleeTrio ? meleeShapes[kind]??null : null) : dim?.dragoonLaneClearance && kind==='dragoon'
  ? (dim.dragoonClearanceScale===1.2 ? WIDER_DRAGOON_EXTENTS : DRAGOON_LANE_EXTENTS) : groundExtents(kind);
const alive = u => u.hp === undefined || u.hp > 0;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const sq = v => v * v;
const toBox = (shape, x, z) => [x - shape[0], z - shape[1], x + shape[2], z + shape[3]];

export function groundGap(a, b) {
  const as = shapeOf(a), bs = shapeOf(b);
  if (!as || !bs) return null; // not a ground-ground pair
  const [ax, az, ar, ab] = toBox(as, a.x, a.z);
  const [bx, bz, br, bb] = toBox(bs, b.x, b.z);
  return Math.hypot(Math.max(0, ax - br, bx - ar), Math.max(0, az - bb, bz - ab));
}
export function groundOverlap(a, b, dim) {
  const as = movementExtents(a.kind,dim), bs = movementExtents(b.kind,dim);
  if (!as || !bs) return false;
  const [ax, az, ar, ab] = toBox(as, a.x, a.z);
  const [bx, bz, br, bb] = toBox(bs, b.x, b.z);
  return ax < br - EPS && az < bb - EPS && bx < ar - EPS && bz < ab - EPS;
}

// A straight cross and four core platforms, minus solid cores. Historical
// versions also have a circular hub. Split at the strip boundaries so a
// footprint straddling strips is accepted only if every part is on the deck.
export function createGroundTerrain(dim, rules) {
  const half = dim.laneHalf ?? rules.laneHalf;
  const platform = dim.platformWalkRadius ?? rules.platform;
  const platforms = SEATS.map(({ id, dir }) => [...corePos(id,dim),...dir]);
  const north=coreRadial('N',dim), south=coreRadial('S',dim), west=coreRadial('W',dim), east=coreRadial('E',dim);
  const xsCuts = [-west, -half, half, east], zsCuts = [-north, -half, half, south];
  const inRect = (l,t,r,b) => (l >= -half - EPS && r <= half + EPS && t >= -north - EPS && b <= south + EPS) ||
    (t >= -half - EPS && b <= half + EPS && l >= -west - EPS && r <= east + EPS);
  const insideDisk = (l,t,r,b,x,z,radius) => sq(Math.max(Math.abs(l-x),Math.abs(r-x))) +
    sq(Math.max(Math.abs(t-z),Math.abs(b-z))) <= sq(radius) + EPS;
  const inDisk = (l,t,r,b) => (!dim.centerCross2026 && insideDisk(l,t,r,b,0,0,rules.junction)) ||
    platforms.some(([x,z,dx,dz]) => {
      const outer=(dx>0?r-x:dx<0?x-l:dz>0?b-z:z-t);
      return (dim.coreOuterCut==null || outer<=dim.coreOuterCut+EPS) && insideDisk(l,t,r,b,x,z,platform);
    });
  const cuts = (a,b,dims) => [a,...dims.filter(v => v>a && v<b),b];
  function contains(l,t,r,b) {
    if (!dim.speedFixedDefense && platforms.some(([x,z]) => sq(x-clamp(x,l,r)) + sq(z-clamp(z,t,b)) < sq(rules.coreRadius)-EPS)) return false;
    if (inRect(l,t,r,b) || inDisk(l,t,r,b)) return true;
    const xs = cuts(l,r,xsCuts), zs = cuts(t,b,zsCuts);
    for (let i=0; i<xs.length-1; i++) for (let j=0; j<zs.length-1; j++) {
      if (!inRect(xs[i],zs[j],xs[i+1],zs[j+1]) && !inDisk(xs[i],zs[j],xs[i+1],zs[j+1])) return false;
    }
    return true;
  }
  return { contains, fits(kind,x,z) {
    const shape = movementExtents(kind,dim);
    return !!shape && Number.isFinite(x) && Number.isFinite(z) && contains(...toBox(shape,x,z));
  }};
}

const CELL = .5, pxThreshold = WORLD_PER_PX;
const MAX_EXTENT = Math.max(...Object.values(shapes).flat());
const along = (value, delta, lo, hi) => {
  if (Math.abs(delta) < EPS) return value > lo && value < hi ? [-Infinity,Infinity] : [Infinity,-Infinity];
  const a = (lo-value)/delta, b = (hi-value)/delta;
  return [Math.min(a,b),Math.max(a,b)];
};
// Segment sweeps a translated rectangle; hitting only an edge/corner is legal.
function crosses(m, x, z, dx, dz, other) {
  const a=m.shape,b=other.shape;
  const xlo=other.x-b[0]-a[2]+EPS,xhi=other.x+b[2]+a[0]-EPS;
  let ex,lx;
  if(Math.abs(dx)<EPS){
    if(x>xlo&&x<xhi){ex=-Infinity;lx=Infinity;}else{ex=Infinity;lx=-Infinity;}
  }else{const p=(xlo-x)/dx,q=(xhi-x)/dx;ex=Math.min(p,q);lx=Math.max(p,q);}
  if(!(Math.max(ex,0)<Math.min(lx,1)))return false;
  const zlo=other.z-b[1]-a[3]+EPS,zhi=other.z+b[3]+a[1]-EPS;
  let ez,lz;
  if(Math.abs(dz)<EPS){
    if(z>zlo&&z<zhi){ez=-Infinity;lz=Infinity;}else{ez=Infinity;lz=-Infinity;}
  }else{const p=(zlo-z)/dz,q=(zhi-z)/dz;ez=Math.min(p,q);lz=Math.max(p,q);}
  return Math.max(ex,ez,0)<Math.min(lx,lz,1);
}

// OpenBW 4b046d5, bwgame.h:10951-10968 / 11741-11878. Use separated
// DAT box faces, not the two points' centre-to-centre angle. X wins when
// separated on both axes. North in the web map is decreasing z.
function obstacleFace(m,b) {
  const [ml,mt,mr,mb]=toBox(m.shape,m.x,m.z), [bl,bt,br,bb]=toBox(b.shape,b.x,b.z);
  if(br<=ml+EPS)return 3; if(bl>=mr-EPS)return 1;
  if(bb<=mt+EPS)return 0; if(bt>=mb-EPS)return 2;
  return -1; // no new response for already interpenetrating historic fixtures
}
const parallelOrAway=(face,d)=>face===0 ? d.dz<=EPS : face===1 ? d.dx>=-EPS :
  face===2 ? d.dz>=-EPS : face===3 && d.dx<=EPS;
const SOURCE_RECHECK_COUNT=25;

const STEER = [
  [Math.cos(Math.PI*7/18), Math.sin(Math.PI*7/18)],
  [0, 1],
  [Math.cos(Math.PI/4), Math.sin(Math.PI/4)],
  [Math.cos(Math.PI*11/18), Math.sin(Math.PI*11/18)],
  [-Math.SQRT1_2, Math.SQRT1_2],
];
// New positions are private. Callers choose which actually apply; for simultaneous
// resolution they must apply the whole returned batch, not just winners.
export function createGroundOccupancy(units, dim, rules, buildings=[]) {
  const terrain = createGroundTerrain(dim,rules), cells = new Map(), bodies = new Map();
  const local=!!dim.sourceLocalCollision;
  let moving=null;
  const usedShape = u => u.shape ?? movementExtents(u.kind,dim);
  const unitMax = dim.speedRoadRatio ? (dim.meleeTrio ? 19.5*SPEED_WEB_PX : MAX_RATIO_EXTENT) : dim.dragoonLaneClearance ? Math.max(MAX_EXTENT,...movementExtents('dragoon',dim)) : MAX_EXTENT;
  const maxExtent = buildings.reduce((max,b)=>Math.max(max,...b.shape),unitMax);
  // Floor is unchanged. Pack the normal 512×512 cell domain bijectively;
  // the historical string fallback cannot collide with a numeric Map key.
  const key = (cx,cz) => cx >= -256 && cx < 256 && cz >= -256 && cz < 256
    ? (cx + 256) * 512 + (cz + 256) : `${cx},${cz}`;
  const at = (x,z) => key(Math.floor(x/CELL),Math.floor(z/CELL));
  function put(u) {
    const body = { id:u.id, x:u.x, z:u.z, kind:u.kind, shape:usedShape(u) };
    if(local && u.team!=null && !u.shape) {body.team=u.team; body.wait=u.motion?.localWait;}
    if (bodies.has(body.id)) throw new RangeError(`Duplicate ground id: ${body.id}`);
    if (!Number.isFinite(body.x) || !Number.isFinite(body.z)) throw new TypeError(`Invalid ground coordinate: ${body.id}`);
    const index = at(body.x,body.z);
    if (!cells.has(index)) cells.set(index,new Set());
    cells.get(index).add(body);
    bodies.set(body.id,body);
    return body;
  }
  function leaveCell(u) {
    const index = at(u.x,u.z), cell = cells.get(index);
    cell.delete(u); if (!cell.size) cells.delete(index);
  }
  function insertCell(u,x,z) {
    const index = at(x,z);
    if (!cells.has(index)) cells.set(index,new Set());
    cells.get(index).add(u);
  }
  function change(u,x,z) {
    if (at(u.x,u.z) !== at(x,z)) { leaveCell(u); insertCell(u,x,z); }
    u.x=x; u.z=z;
  }
  function blocked(m,x,z,dx,dz,envelope,identify=false,ignore=null) {
    let hit=null;
    const [l,t,r,b] = envelope;
    for (let cx=Math.floor((l-maxExtent)/CELL); cx<=Math.floor((r+maxExtent)/CELL); cx++)
      for (let cz=Math.floor((t-maxExtent)/CELL); cz<=Math.floor((b+maxExtent)/CELL); cz++) {
        const cell = cells.get(key(cx,cz));
        if (cell) for (const u of cell) if (u !== m && u !== ignore && crosses(m,x,z,dx,dz,u)) {
          if(!identify || hit)return true; // ambiguous pile-up: keep established steering
          hit=u;
        }
      }
    return hit;
  }
  function envelope(m,x,z,dx,dz) {
    const [l,t,r,b] = m.shape;
    return [Math.min(x,x+dx)-l,Math.min(z,z+dz)-t,Math.max(x,x+dx)+r,Math.max(z,z+dz)+b];
  }
  function clear(m,x,z,dx,dz,ignore=null) {
    // Conservative envelope: every swept rectangle is inside this box. A diagonal
    // along a terrain corner can be shortened or given a legal axial fallback.
    const box = envelope(m,x,z,dx,dz);
    return terrain.contains(...box) && !blocked(m,x,z,dx,dz,box,false,ignore);
  }
  const paid = [];
  for (const b of buildings) {
    const body=put(b);
    if(b.escape) paid.push(body);
  }
  // F78: choose the nearer face on each axis of the expanded tower.
  // Even a fully enclosed unit makes progress without deepening overlap.
  function towerExit(id) {
    const u=bodies.get(id);
    if(!u)return null;
    for(const t of paid) {
      if(!crosses(u,u.x,u.z,0,0,t))continue;
      const [l,top,r,b]=toBox(t.shape,t.x,t.z), a=u.shape;
      const left=u.x+a[2]-l, right=r+a[0]-u.x;
      const up=u.z+a[3]-top, down=b+a[1]-u.z;
      const exits=[{mx:left<=right?-left:right,mz:0},{mx:0,mz:up<=down?-up:down}];
      // A fully covered axis can also leave by its far face without
      // increasing overlap. Only take that detour with a clear route.
      const free=e=>clear(u,u.x,u.z,e.mx,e.mz,t);
      if(Math.min(left,right)>=Math.min(a[0]+a[2],r-l)-EPS) {
        const far={mx:left<=right?right:-left,mz:0};
        if(free(far))exits.push(far);
      }
      if(Math.min(up,down)>=Math.min(a[1]+a[3],b-top)-EPS) {
        const far={mx:0,mz:up<=down?down:-up};
        if(free(far))exits.push(far);
      }
      exits.sort((a,b)=>Math.hypot(a.mx,a.mz)-Math.hypot(b.mx,b.mz));
      const first=exits.findIndex(free);
      if(first>0)exits.unshift(...exits.splice(first,1));
      if(first<0) {
        // A core and a fixed cannon can pinch both near faces. Slide just
        // to a blocking building's edge, staying on this side of the tower,
        // only when both legs of the resulting L-shaped path are clear.
        let slide=null, shortest=Infinity;
        for(const e of exits)for(const wall of buildings) {
          if(wall.id===t.id || !crosses(u,u.x,u.z,e.mx,e.mz,wall))continue;
          const [x0,z0,x1,z1]=toBox(wall.shape,wall.x,wall.z);
          const offsets=e.mx ? [z0-a[3]-u.z,z1+a[1]-u.z] : [x0-a[2]-u.x,x1+a[0]-u.x];
          const center=e.mx ? (down-up)/2 : (right-left)/2;
          for(const offset of offsets) {
            if(Math.abs(offset)<=EPS || Math.abs(offset)>Math.abs(center)+EPS || offset*center<0)continue;
            const cost=Math.abs(offset)+Math.hypot(e.mx,e.mz);
            const mx=e.mx?0:offset, mz=e.mx?offset:0;
            if(cost<shortest && free({mx,mz}) && clear(u,u.x+mx,u.z+mz,e.mx,e.mz,t)) {
              slide={mx,mz}; shortest=cost;
            }
          }
        }
        // Without a clear route, keep normal combat aim and retry next frame.
        if(!slide)return null;
        exits.unshift(slide);
      }
      return {tower:t,exits};
    }
    return null;
  }
  for (const u of units) if (usedShape(u) && alive(u)) put(u);

  function result(u,dx,dz,side,isBlocked,mode) {
    change(u,u.x+dx,u.z+dz);
    return { x:u.x, z:u.z, dx,dz,side, blocked:isBlocked, mode };
  }
  function resolveOne({id,dx,dz,side=0,allowSidestep=true,lookAhead=.62,goalX,goalZ,escape}) {
    const u = bodies.get(id);
    if (!u) return null; // air/removed unit
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) throw new TypeError(`Invalid ground displacement: ${id}`);
    side = Math.sign(side) || 0;
    if (Math.abs(dx)+Math.abs(dz)<EPS) return result(u,0,0,side,false,'hold');
    if(escape) {
      // Use this frame's normal stride, including turn/acceleration delays.
      // Check the actual step again in resolution order against every other body.
      const stride=Math.hypot(dx,dz);
      for(const e of escape.exits) {
        const k=Math.min(1,stride/Math.hypot(e.mx,e.mz));
        const sx=e.mx*k, sz=e.mz*k;
        if(clear(u,u.x,u.z,sx,sz,escape.tower))return result(u,sx,sz,0,false,'exit');
      }
      return result(u,0,0,side,true,'blocked');
    }
    const candidate=local && allowSidestep && u.team!=null && Number.isFinite(goalX) && Number.isFinite(goalZ);
    const stepBox=envelope(u,u.x,u.z,dx,dz);
    const floor=terrain.contains(...stepBox);
    const hit=floor && blocked(u,u.x,u.z,dx,dz,stepBox,candidate);
    const direct=floor && !hit, length=Math.hypot(dx,dz);
    const k = allowSidestep && length >= pxThreshold ? Math.max(1,lookAhead/length) : 1;
    // Stand off far enough to move around the entire body, rather than grazing
    // back into its front edge on each frame. Only bodies, not terrain, use this probe.
    const trafficAhead = k>1 && blocked(u,u.x,u.z,dx*k,dz*k,envelope(u,u.x,u.z,dx*k,dz*k));
    // Actual swept contact, never a future probe. No shared right of way,
    // order rewrite or RNG. Leave static, ambiguous and occupied-waypoint
    // cases to the prior solver unless this mover was already waiting here.
    if(candidate && hit && hit!==true && hit.team===u.team && !crosses(u,goalX,goalZ,0,0,hit)) {
      const od=moving.get(hit.id), same=u.wait?.id===hit.id;
      if(same || (od && od.allowSidestep!==false && Math.abs(od.dx)+Math.abs(od.dz)>EPS &&
          parallelOrAway(obstacleFace(u,hit),od))) {
        const count=(u.wait?.count??0)+1;
        if(count<SOURCE_RECHECK_COUNT) {
          const p=result(u,0,0,side,true,'wait-free');
          p.localWait={id:hit.id,count}; return p;
        }
        // At the source counter threshold the mover reconsiders the path.
        // The two source RNG alternatives are NOT ported: try the existing
        // collision-checked steering below (it may still fail).
      }
    }
    // WaitFree rechecks the ACTUAL step and can resume as soon as it clears.
    if(candidate && u.wait?.id!=null && direct) return result(u,dx,dz,side,false,'straight');
    if (direct && !trafficAhead) return result(u,dx,dz,side,false,'straight');
    if (allowSidestep) {
      // Choose the mover's local right first in a head-on encounter (not global east/west).
      // Retain that choice in subsequent frames, including between short straight advances.
      for (const sign of [side || 1,-(side || 1)]) for (const [forward,lateral] of STEER) {
        const sx=dx*forward-dz*lateral*sign, sz=dz*forward+dx*lateral*sign;
        if (clear(u,u.x,u.z,sx,sz)) return result(u,sx,sz,sign,true,'sidestep');
      }
      const axes = Math.abs(dx)>=Math.abs(dz) ? [[dx,0],[0,dz]] : [[0,dz],[dx,0]];
      for (const [sx,sz] of axes) {
        if (Math.abs(sx)+Math.abs(sz)>EPS && clear(u,u.x,u.z,sx,sz)) return result(u,sx,sz,side,true,'axis');
      }
    }
    if (direct) return result(u,dx,dz,side,false,'straight');
    // Stop as close as is practical without entering the obstacle. No lateral
    // motion is allowed for a braking or stationary attack intent.
    for (const f of [.75,.5,.25]) if (clear(u,u.x,u.z,dx*f,dz*f)) return result(u,dx*f,dz*f,side,true,'short');
    return result(u,0,0,side,true,'blocked');
  }

  return {
    terrain, towerExit,
    coveredByTower(id) {
      const u=bodies.get(id);
      return !!u && paid.some(t=>crosses(u,u.x,u.z,0,0,t));
    },
    // All-or-nothing wave placement. The caller should debit and allocate IDs only
    // after success; failed waves stay unpurchased and can retry on later ticks.
    // F75 caller passes a Set to opt into per-draft partial results. Failed
    // candidates can only become less available as this pass adds bodies.
    reserveWave(drafts,overflow=[],partial=null) {
      const reserved = [], placed = [];
      const rollback = () => { for (const u of reserved) { leaveCell(u); bodies.delete(u.id); } return null; };
      const ids = new Set();
      for (const d of drafts) {
        if (ids.has(d.id) || bodies.has(d.id)) return null;
        ids.add(d.id);
      }
      for (const d of drafts) {
        const stamp=partial&&`${d.seat}:${d.kind}:${d.x}:${d.z}`;
        if(partial?.has(stamp)) {placed.push(null);continue;}
        const shape = usedShape(d);
        if (!Number.isFinite(d.x) || !Number.isFinite(d.z)) return rollback();
        if (!shape) { placed.push({x:d.x,z:d.z}); continue; }
        const dir = SEATS.find(s=>s.id===d.seat)?.dir;
        if (!dir) return rollback();
        const [rx,rz] = dir, sx=-rz, sz=rx;
        let found = null;
        const stride=dim.dragoonLaneClearance && d.kind==='dragoon' ? .46*(dim.dragoonClearanceScale??1) : .43;
        // Row-major, centre-out. Rows alternate away from and towards the arena.
        // Bounded to ~3 world units around the requested entrance, not a teleport.
        for (let i=0; i<=14 && !found; i++) {
          const f = i===0 ? 0 : Math.ceil(i/2)*(i%2 ? 1 : -1)*stride;
          for (let j=0; j<=14 && !found; j++) {
            const k = j===0 ? 0 : Math.ceil(j/2)*(j%2 ? 1 : -1)*stride;
            const x=d.x+rx*f+sx*k, z=d.z+rz*f+sz*k;
            if (clear({shape},x,z,0,0)) found={x,z};
          }
        }
        if (!found) found=overflow.find(({x,z})=>clear({shape},x,z,0,0));
        if (!found) {
          if(!partial)return rollback();
          // Each draft has its own anchor/footprint. Keep trying later drafts;
          // an unavailable position does not imply a whole wave cannot move.
          partial.add(stamp);placed.push(null);continue;
        }
        reserved.push(put({...d,...found}));
        placed.push(found);
      }
      return placed;
    },
    resolve(intents, frame=0) {
      const sorted = [...intents].filter(d=>bodies.has(d.id)).sort((a,b)=>a.id-b.id);
      for (let i=1;i<sorted.length;i++) if (sorted[i].id===sorted[i-1].id) throw new RangeError(`Duplicate mover: ${sorted[i].id}`);
      const positions = new Map();
      if (!sorted.length) return positions;
      if(local) moving=new Map(sorted.map(d=>[d.id,d]));
      const start = ((Math.trunc(frame)%sorted.length)+sorted.length)%sorted.length;
      for (let i=0;i<sorted.length;i++) {
        const d=sorted[(start+i)%sorted.length];
        // Earlier movers may have opened or closed the route this frame.
        if(d.prepareEscape)d.prepareEscape(towerExit(d.id));
        const p=resolveOne(d);
        // OpenBW FollowPath reduces accumulated contact pressure on actual
        // progress (>2 -> 2, otherwise -1). Do not turn 25 into a timer.
        if(local && p && !p.localWait && d.allowSidestep!==false && (p.dx || p.dz)) {
          const old=bodies.get(d.id).wait?.count||0, count=old>2 ? 2 : old-1;
          if(count>0)p.localWait={id:null,count};
        }
        if (p) positions.set(d.id,p);
      }
      return positions;
    },
  };
}
