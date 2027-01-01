// Lab-only phase recorder. Does not change simulation, rendering, or clock budgets.
// Timings are JavaScript/main-thread wall duration, NOT hardware CPU/GPU utilization.
export function createPerfTrace({now=()=>performance.now(),maxAllowedFrames=3600}={}){
  const PHASES=['simMs','tickPrepMs','tickPostMs','clockWallMs','scenePrepMs','renderDispatchMs','dossierMs'];
  const EXCLUSIVE=['simMs','tickPrepMs','tickPostMs','clockHudResidualMs','scenePrepMs','renderDispatchMs','dossierMs','otherCallbackMs'];
  let active=false,frame=null,rows=[],stepRows=[],metadata=null,startWall=0,endWall=0,reason=null,limit=600,gpuEvery=0,durationMs=null;
  let pending=[],gpu=[],contexts=new WeakMap(),gpuNotes={unsupported:0,disjoint:0,error:0,skippedBusy:0,unresolved:0},cpuInvalid=0;
  const stat=xs=>{xs=xs.filter(Number.isFinite);const a=xs.slice().sort((x,y)=>x-y),n=a.length;return {n,mean:n?a.reduce((x,y)=>x+y,0)/n:null,p50:n?a[Math.ceil(n*.5)-1]:null,p95:n?a[Math.ceil(n*.95)-1]:null,p99:n?a[Math.ceil(n*.99)-1]:null,max:n?a[n-1]:null}};
  const sum=(k,rr=rows)=>rr.reduce((n,r)=>n+(Number.isFinite(r[k])?r[k]:0),0);
  const forget=q=>{try{q.gl.deleteQuery(q.query)}catch{}};
  function pollGpu(){
    if(!pending.length)return;
    const keep=[],bad=new Set();
    for(const q of pending){
      try{
        if(bad.has(q.gl)||q.gl.getParameter(q.ext.GPU_DISJOINT_EXT)){bad.add(q.gl);gpuNotes.disjoint++;forget(q);continue}
        if(!q.gl.getQueryParameter(q.query,q.gl.QUERY_RESULT_AVAILABLE)){keep.push(q);continue}
        const ns=q.gl.getQueryParameter(q.query,q.gl.QUERY_RESULT);
        if(Number.isFinite(ns)&&ns>=0)gpu.push({frame:q.frame,ms:ns/1e6});else gpuNotes.error++;
        forget(q);
      }catch{gpuNotes.error++;forget(q)}
    }
    pending=keep.filter(q=>{if(!bad.has(q.gl))return true;gpuNotes.disjoint++;forget(q);return false});
  }
  function getContext(renderer){
    const gl=renderer?.getContext?.();if(!gl)return null;
    if(contexts.has(gl))return contexts.get(gl);
    let ext=null;
    try{ext=gl.createQuery&&gl.beginQuery&&gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch{}
    const ctx=ext?{gl,ext}:null;contexts.set(gl,ctx);if(!ctx)gpuNotes.unsupported++;return ctx;
  }
  function gpuStart(renderer){
    if(!active||!frame||!gpuEvery||frame.index%gpuEvery!==0)return null;
    if(pending.length>=8){gpuNotes.skippedBusy++;return null}
    let c=null,q=null,began=false;
    try{
      c=getContext(renderer);if(!c)return null;
      const {gl,ext}=c;if(gl.getParameter(ext.GPU_DISJOINT_EXT)){gpuNotes.disjoint++;return null}
      if(gl.getQuery?.(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){gpuNotes.skippedBusy++;return null}
      q=gl.createQuery();if(!q){gpuNotes.error++;return null}
      gl.beginQuery(ext.TIME_ELAPSED_EXT,q);began=true;return {gl,ext,query:q,frame:frame.index};
    }catch{
      gpuNotes.error++;
      if(q&&c){try{if(began)c.gl.endQuery(c.ext.TIME_ELAPSED_EXT)}catch{};forget({gl:c.gl,query:q})}
      return null;
    }
  }
  function gpuEnd(q){
    if(!q)return;
    try{q.gl.endQuery(q.ext.TIME_ELAPSED_EXT);pending.push(q)}catch{gpuNotes.error++;forget(q)}
  }
  function stop(why='manual'){
    if(active){active=false;reason=why;endWall=now()}
    if(frame){frame=null;cpuInvalid++}
    pollGpu();gpuNotes.unresolved+=pending.length;pending.forEach(forget);pending=[];
    return report();
  }
  function start(meta={},options={}){
    if(active)throw Error('capture already active');
    limit=Math.min(maxAllowedFrames,Math.max(1,Math.trunc(options.frames??600)));
    gpuEvery=Math.min(120,Math.max(0,Math.trunc(options.gpuEvery??0)));
    durationMs=options.durationMs==null?null:Number(options.durationMs);
    if(!Number.isFinite(limit)||!Number.isFinite(gpuEvery)||(durationMs!==null&&(!Number.isFinite(durationMs)||durationMs<500||durationMs>120000)))throw Error('invalid capture config');
    rows=[];stepRows=[];gpu=[];pending=[];contexts=new WeakMap();gpuNotes={unsupported:0,disjoint:0,error:0,skippedBusy:0,unresolved:0};cpuInvalid=0;frame=null;metadata=meta;reason=null;startWall=now();endWall=0;active=true;return status();
  }
  function frameStart(meta){
    if(!active)return false;
    if(frame){cpuInvalid++;frame=null}
    frame={index:rows.length,begin:now(),rafStamp:meta.rafStamp,rafGapMs:rows.length?meta.rafGapMs:null,tickStart:meta.tick,unitsStart:meta.units,modeStart:meta.mode,debtStart:meta.debt,stepCount:0,eventCount:0,drawCount:0};
    for(const k of PHASES)frame[k]=0;
    pollGpu();return true;
  }
  function add(name,ms){
    if(!active||!frame)return;
    if(!PHASES.includes(name)||!Number.isFinite(ms)||ms<0){cpuInvalid++;return}
    frame[name]+=ms;
  }
  function step(ms,prepMs,events,unitsBefore,unitsAfter){
    if(!active||!frame)return;
    add('simMs',ms);add('tickPrepMs',prepMs);frame.stepCount++;frame.eventCount+=events;
    stepRows.push({frame:frame.index,ms,events,unitsBefore,unitsAfter});
  }
  function draw(sceneMs,renderMs,meta){
    if(!active||!frame)return;
    add('scenePrepMs',sceneMs);add('renderDispatchMs',renderMs);
    frame.drawCount++;frame.drawCalls=meta.calls;frame.triangles=meta.triangles;frame.drawnUnits=meta.drawnUnits;
    frame.quality=meta.quality;frame.geometryTier=meta.geometryTier;frame.warbringerStatic=meta.warbringerStatic;frame.portraitAtlas=meta.portraitAtlas;frame.canvasW=meta.canvasW;frame.canvasH=meta.canvasH;
    frame.pixelRatio=meta.pixelRatio;frame.bars=meta.bars;frame.log=meta.log;frame.engineering=meta.engineering;frame.view=meta.view;frame.overview=meta.overview;frame.surfaceBusy=meta.surfaceBusy;frame.rate=meta.rate;
  }
  function frameEnd(meta){
    if(!active||!frame)return;
    const row=frame;frame=null;row.callbackMs=now()-row.begin;delete row.begin;row.tickEnd=meta.tick;row.unitsEnd=meta.units;row.modeEnd=meta.mode;row.debtEnd=meta.debt;
    row.clockHudResidualMs=row.clockWallMs-row.simMs-row.tickPrepMs-row.tickPostMs;
    row.otherCallbackMs=row.callbackMs-row.clockWallMs-row.scenePrepMs-row.renderDispatchMs-row.dossierMs;
    if(row.clockHudResidualMs<-.2||row.otherCallbackMs<-.2||row.callbackMs<0)cpuInvalid++;
    rows.push(row);if(rows.length>=limit)stop('frame-limit');else if(durationMs!==null&&now()-startWall>=durationMs)stop('time-limit');
  }
  function status(){return {active,frames:rows.length,limit,gpuEvery,durationMs,reason}}
  function report(){
    const gap=rows.map(r=>r.rafGapMs).filter(x=>Number.isFinite(x)&&x>0),wall=sum('callbackMs'),phaseMs=Object.fromEntries(EXCLUSIVE.map(k=>[k,sum(k)]));
    const first=rows[0],last=rows.at(-1),gapSum=gap.reduce((a,b)=>a+b,0);
    const summary={frames:rows.length,rafSamples:gap.length,rafFPS:gapSum?gap.length*1e3/gapSum:null,frameGap:stat(gap),slow16:gap.filter(x=>x>1000/60).length,slow33:gap.filter(x=>x>1000/30).length,slow50:gap.filter(x=>x>50).length,callback:stat(rows.map(x=>x.callbackMs)),step:stat(stepRows.map(x=>x.ms)),stepCount:sum('stepCount'),events:sum('eventCount'),startTick:first?.tickStart??null,endTick:last?.tickEnd??null,
      startUnits:first?.unitsStart??null,endUnits:last?.unitsEnd??null,peakUnits:rows.length?Math.max(...rows.flatMap(x=>[x.unitsStart,x.unitsEnd]).filter(Number.isFinite)):null,
      simDebtStart:first?.debtStart??null,simDebtEnd:last?.debtEnd??null,simDebtMax:rows.length?Math.max(...rows.map(x=>x.debtEnd).filter(Number.isFinite)):null,
      phaseMs,phaseShareOfCallbackWallPct:Object.fromEntries(Object.entries(phaseMs).map(([k,v])=>[k,wall?v*100/wall:null])),phaseTotalMs:Object.values(phaseMs).reduce((a,b)=>a+b,0),callbackTotalMs:wall,clockWallTotalMs:sum('clockWallMs'),
      gpuRender:stat(gpu.map(x=>x.ms)),drawCalls:stat(rows.map(x=>x.drawCalls)),triangles:stat(rows.map(x=>x.triangles)),drawnUnits:stat(rows.map(x=>x.drawnUnits)),
      invalidArithmeticOrInterrupted:cpuInvalid};
    return {schema:'battlecraft-3d-wall-telemetry-lab-v1',policy:'phase fractions are main-thread callback wall, not hardware CPU percent; GPU query samples asynchronous, cannot add to CPU wall; GPU scope only renderer.render',metadata,reason,active,elapsedMs:(active?now():endWall)-startWall,status:status(),summary,gpuNotes:{...gpuNotes},rows:rows.map(x=>({...x})),stepRows:stepRows.map(x=>({...x})),gpu:gpu.map(x=>({...x}))};
  }
  return {get active(){return active},start,stop,status,report,frameStart,frameEnd,add,step,draw,gpuStart,gpuEnd,hidden:()=>{if(active)stop('visibility-hidden')}}
}
