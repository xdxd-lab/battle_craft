// Presentation only. No timers, no deferred sound queue and no simulation writes.
export const COMBAT_AUDIO = Object.freeze({gapMs:80, maxAgeMs:100, recentTicks:2, area:8, lastRadius:6});
const {gapMs,maxAgeMs,recentTicks,area,lastRadius}=COMBAT_AUDIO;
const cell=(x,z)=>Math.floor(x/area)+':'+Math.floor(z/area);
const location=e=>Number.isFinite(e.x)&&Number.isFinite(e.z);
const aliases={guardian:'hydralisk',valkyrie:'wraith',warbringer:'archon',firebat:'archon',zealot:'dragoon',ultralisk:'scourge'};

export function viewportSound(px,py,pz) {
  const depth = pz>=-1 && pz<=1;
  const off = depth ? Math.max(0, Math.abs(px)-1, Math.abs(py)-1) : 4;
  return {visible:depth&&off===0, pan:Math.max(-1,Math.min(1,px))*.75,
    gain:Math.max(.25,1/(1+off*1.75))};
}
export function createCombatAudio({focus=false}={}){
  const pending=new Map(), lastPlayed=new Map(), deaths=new Map(), alternatives=new Map();
  let merged=0, stale=0, played=0, important=0, lastUnit=0;
  function offer(group,sound,e,at,priority=0,id=''){
    if(!sound)return;
    const zone=location(e)?cell(e.x,e.z):'global';
    const key=priority>=2?group+':'+id:group+':'+sound+':'+zone;
    const old=pending.get(key);
    if(old) merged++;
    const next={key,sound,x:e.x,z:e.z,team:e.team,kind:e.kind,tick:e.tick,at,priority};
    if(!old||priority>old.priority||(priority===old.priority&&e.tick>=old.tick)){
      pending.set(key,next);
      if(focus&&old&&priority===0){
        if(!alternatives.has(key))alternatives.set(key,[]);
        alternatives.get(key).push(old);
      }
    }else if(focus&&priority===0&&old.priority===0){
      if(!alternatives.has(key))alternatives.set(key,[]);
      alternatives.get(key).push(next);
    }
  }
  return {
    hasPending:()=>pending.size>0,
    clear(){pending.clear();deaths.clear();lastPlayed.clear();alternatives.clear();},
    event(e,before,player,at){
      if(e.type==='fall'){
        offer('fall','coreBreak',e,at,4,e.seat);
      }else if(e.type==='tower-fall'){
        offer('tower','coreBreak',e,at,2,e.seat+':'+(e.towerId??'extra'));
      }else if((e.type==='special'||e.type==='building-repair')&&e.seat===player&&e.status==='applied'){
        offer('special','abilityCue',e,at,3,(e.power??e.type)+':'+e.tick);
      }else if(e.type==='death'&&location(e)){
        offer('death','unitBurst',e,at);
        const key=e.team+':'+cell(e.x,e.z);
        // Keep a representative per team and area. Later deaths in the same area
        // replace earlier ones, so the last visible explosion wins the sound.
        if(deaths.has(key))deaths.get(key).push({event:e,at});
        else deaths.set(key,[{event:e,at}]);
      }else if(e.type==='launch'&&!e.secondary&&e.kind!=='scourge'){
        const u=before.get(e.from);
        if(u)offer('fire',aliases[e.kind]??e.kind,{...e,x:u.x,z:u.z},at);
      }else if(e.type==='shot'){
        const u=before.get(e.from),kind=u?.kind;
        if(kind&&kind!=='scourge')offer('fire',aliases[kind]??kind,focus?{...e,x:u.x,z:u.z}:e,at);
      }else if(e.type==='impact'||e.type==='tower-impact'){
        if(e.body>0||e.shield>0)offer('hit','hitTick',e.type==='tower-impact'?{...e,x:e.tx,z:e.tz}:e,at);
      }
    },
    flush({now,tick,units,project,play,ended=false}){
      // Find the last visible death in each cluster. A nearby visible ally of
      // the dying unit, even across a cell edge, means the local group survives.
      for(const group of deaths.values()){
        for(let i=group.length-1;i>=0;i--){
          const {event:e,at}=group[i];
          if(tick-e.tick>=recentTicks||!project(e.x,e.z,e.kind).visible)continue;
          const hasSurvivor=units.some(u=>u.hp>0&&u.team===e.team&&
            (u.x-e.x)**2+(u.z-e.z)**2<=lastRadius**2&&project(u.x,u.z,u.kind).visible);
          if(!hasSurvivor)offer('death','unitBurst',e,at,1);
          break;
        }
      }
      deaths.clear();
      for(const [key,at] of lastPlayed)if(now-at>=gapMs)lastPlayed.delete(key);
      if(!pending.size)return;
      const ranked=[...pending.values()];
      pending.clear();
      const expired=e=>ended||tick-e.tick>=recentTicks||now-e.at>=maxAgeMs;
      if(focus){
        const position=e=>location(e)?project(e.x,e.z,e.kind):null;
        for(let i=0;i<ranked.length;i++){
          let e=ranked[i];
          if(e.priority===0&&(ended||lastPlayed.has(e.key)))continue;
          e.position=position(e);
          // Use one camera pose for the flush. If the latest cue is visible
          // and fresh, it already wins; only project alternatives if needed.
          if(e.priority!==0||(!expired(e)&&e.position?.visible))continue;
          const extra=alternatives.get(e.key);
          if(!extra)continue;
          for(let j=extra.length-1;j>=0;j--){
            const c=extra[j];
            if(expired(c))continue;
            c.position=position(c);
            if(expired(e)
              || (c.position?.visible&&!e.position?.visible)
              || (!!c.position?.visible===!!e.position?.visible&&c.tick>e.tick))e=c;
          }
          ranked[i]=e;
        }
        alternatives.clear();
      }
      ranked.sort((a,b)=>b.priority-a.priority || (focus
        ? Number(!!b.position?.visible)-Number(!!a.position?.visible)
          || (b.position?.gain??1)-(a.position?.gain??1) : 0));
      for(const e of ranked){
        // Critical cues describe the current result. Ordinary events from
        // earlier catch-up ticks or an expired frame are never played later.
        if(e.priority===0&&expired(e)){stale++;continue;}
        if(e.priority===0&&lastPlayed.has(e.key)){merged++;continue;}
        const position=e.position??(location(e)?project(e.x,e.z,e.kind):null);
        const options={priority:e.priority,pan:position?.pan??0};
        if(focus){options.gain=e.priority?1:position?.gain??1;options.inView=position?.visible??false;}
        if(!play(e.sound,options))continue;
        if(e.priority<2)lastPlayed.set(e.key,now);
        played++;
        if(e.priority===1)lastUnit++;
        if(e.priority>=2)important++;
      }
    },
    info:()=>({merged,stale,played,important,lastUnit}),
  };
}
