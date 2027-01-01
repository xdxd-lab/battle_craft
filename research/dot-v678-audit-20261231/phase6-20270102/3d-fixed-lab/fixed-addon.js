// Controlled fixed snapshot loader, isolated lab only.
const perfCheck=(c,m)=>{if(!c)throw Error(m)};
const perfDelay=()=>new Promise(r=>setTimeout(r,0));
const perfRaf=()=>new Promise(r=>requestAnimationFrame(r));
function perfVisualSignature(){
  const o=orbitBackdrop?.info?.()??null;
  return {
    quality:display.quality,bars:display.bars,log:display.log,engineering:display.engineering,
    view:view.kind+':'+view.id,overview,geometryTier:actorGeometryTier,portraitAtlas,warbringerStatic,
    viewport:[canvas.clientWidth,canvas.clientHeight],canvas:[renderer.domElement.width,renderer.domElement.height],pixelRatio:renderer.getPixelRatio(),
    camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),projection:camera.projectionMatrix.toArray()},
    surface:SF.surface(),surfaceBusy,props:{status:HS.props.status,count:HS.props.count},sceneHigh:HS.group.visible,
    orbit:o?{id:o.id,wanted:o.wanted,tier:o.tier,width:o.width,busy:o.busy,failed:o.failed}:null,
  };
}
function perfSameVisual(a,b,adaptive=false){
  const x={...a},y={...b};if(adaptive){delete x.warbringerStatic;delete y.warbringerStatic}
  return JSON.stringify(x)===JSON.stringify(y);
}
function perfResourcePaths(){
  return performance.getEntriesByType('resource').map(x=>({url:x.name,initiator:x.initiatorType,decodedBytes:x.decodedBodySize??null}));
}
function perfNoMusicResource(rows){
  return !rows.some(x=>{const z=x.url.toLowerCase().split(/[?#]/)[0];return /(?:web-music[.]mjs|music-data[.]generated[.]js|[.](?:mp3|ogg|m4a|wav|flac|aac|opus))$/.test(z)||z.includes('/assets/music/')});
}
function perfStopFixed(reason='manual'){
  const fixed=PERF_FIXED;
  if(!fixed?.running)return PERF_LAST_FIXED;
  if(PERF_LAB.active)PERF_LAB.stop(reason);
  const r=PERF_LAB.report(),opt=fixed.options,signature=perfVisualSignature(),prefix=fixed.scenario.verify(state,r.summary.events);
  const sameBeginEnd=perfSameVisual(fixed.signature,signature,opt.gait==='adaptive');
  const rowMismatch=r.rows.some(x=>x.quality!==fixed.signature.quality||x.view!==fixed.signature.view||x.overview!==fixed.signature.overview||
    x.canvasW!==fixed.signature.canvas[0]||x.canvasH!==fixed.signature.canvas[1]||x.pixelRatio!==fixed.signature.pixelRatio||
    x.bars!==fixed.signature.bars||x.log!==fixed.signature.log||x.engineering!==fixed.signature.engineering||
    x.geometryTier!==fixed.signature.geometryTier||x.portraitAtlas!==fixed.signature.portraitAtlas||
    (opt.gait!=='adaptive'&&x.warbringerStatic!==fixed.signature.warbringerStatic)||x.surfaceBusy||x.rate!==1);
  const partialDraw=r.rows.some(x=>x.drawCount!==1||x.drawnUnits!==x.unitsEnd);
  const resources=perfResourcePaths(),noMusic=perfNoMusicResource(resources);
  const controlledStop=['time-limit','prefix-limit','frame-limit'].includes(r.reason);
  const expectedMode=fixed.captureKind==='combined'?'play':'paused';
  const modeMismatch=r.rows.some(x=>x.modeStart!==expectedMode);
  let valid=prefix.ok&&sameBeginEnd&&!rowMismatch&&!partialDraw&&noMusic&&controlledStop&&!modeMismatch&&r.summary.invalidArithmeticOrInterrupted===0;
  if(fixed.captureKind==='render-only')valid=valid&&prefix.steps===0&&r.summary.stepCount===0;
  if(fixed.captureKind==='combined')valid=valid&&prefix.steps===r.summary.stepCount;
  PERF_LAST_FIXED={schema:'F79-real3D-fixed-lab-v1',declaredAssetManifestSHA:opt.assetManifestSHA,manifestRequiresExternalByteVerification:true,
    fixture:fixed.scenario.proof,captureKind:fixed.captureKind,reason:r.reason,valid,
    checks:{prefix,sameBeginEnd,rowMismatch,partialDraw,noMusic,modeMismatch,controlledStop},
    visualStart:fixed.signature,visualEnd:signature,initialRender:fixed.initialRender,resources,telemetry:r};
  fixed.running=false;mode='paused';matchClock?.rebase();accumulator=0;queue=[];keys.clear();hud();
  return PERF_LAST_FIXED;
}
function perfDiscardFixed(reason){
  if(PERF_FIXED?.running)perfStopFixed(reason);
  else if(PERF_LAB.active)PERF_LAB.stop(reason);
  ++PERF_GEN;PERF_PREPARING=false;PERF_FIXED=null;PERF_LOD_LOCK=null;PERF_ORBIT_FROZEN=true;PERF_WARM_DRAW=null;
}
async function perfLoadFixed(fixture,options={}){
  perfCheck(!!renderer&&!!camera&&MATCH_VERSION===79,'F79 3D renderer not initialized');
  perfCheck(!document.hidden,'tab must be visible');
  perfDiscardFixed('new-fixture');const token=PERF_GEN;PERF_PREPARING=true;
  if(mode==='play'){mode='paused';matchClock?.rebase();accumulator=0;queue=[];keys.clear();hud()}
  const opt={seat:options.seat??'W',quality:options.quality??'std',view:options.view??'seat:W',overview:!!options.overview,
    bars:options.bars!==false,log:!!options.log,engineering:!!options.engineering,gait:options.gait??'full',
    orbitMotion:options.orbitMotion??'fixed',orbit:options.orbit??hash.get('orbit'),warmFrames:options.warmFrames??90,prefixSteps:options.prefixSteps??300,
    assetManifestSHA:options.assetManifestSHA??''};
  try{
    perfCheck(['N','W','S','E'].includes(opt.seat)&&['std','high'].includes(opt.quality),'bad seat/quality');
    perfCheck(/^(seat:[NWSE]|team:[AB])$/.test(opt.view)&&['full','static','adaptive'].includes(opt.gait)&&['fixed','original'].includes(opt.orbitMotion),'bad view/LOD');
    perfCheck(Number.isInteger(opt.warmFrames)&&opt.warmFrames>=30&&opt.warmFrames<=600,'warmFrames 30..600');
    perfCheck(Number.isInteger(opt.prefixSteps)&&opt.prefixSteps>=120&&opt.prefixSteps<=600,'prefixSteps 120..600');
    perfCheck(/^[0-9a-f]{64}$/.test(opt.assetManifestSHA),'verified non-music asset manifest SHA required');
    perfCheck(!orbitBackdrop||(['earth','volcanic','nebula','city'].includes(opt.orbit)&&hash.get('orbit')===opt.orbit),'fixed #orbit=... required before page load');
    perfCheck(!!globalThis.crypto?.subtle,'SHA256 unavailable; use secure localhost/HTTPS lab');
    const stop=()=>token!==PERF_GEN||!PERF_PREPARING||document.hidden;
    const hashText=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
    const scenario=await prepareFixedScenario(S,fixture,{steps:opt.prefixSteps,hashText,progress:(i,n)=>{PERF_PROGRESS={phase:'sim-prefix',i,n}},yieldTask:perfDelay,shouldStop:stop});
    perfCheck(!stop(),'prepare cancelled');
    display.music=0;display.sfx=0;display.quality=opt.quality;display.bars=opt.bars;display.log=opt.log;display.engineering=opt.engineering;
    PERF_PREP_INSTALL=true;try{start(opt.seat,scenario.proof.seed)}finally{PERF_PREP_INSTALL=false}
    // start() does not run any sim step before this synchronous state replacement.
    state=scenario.cloneInitial();record={version:state.version,seed:state.seed,bots:Object.keys(state.bots),commands:[]};mode='paused';speed=DEFAULT_SPEED;queue=[];keys.clear();accumulator=0;previous=0;matchClock?.reset();
    prevPos=new Map(state.units.map(x=>[x.id,[x.x,x.z]]));prevShots=new Map(state.shots.map(x=>[x.id,[x.x,x.z]]));prevTurretShots=new Map((state.towerShots??[]).map(x=>[x.id,[x.x,x.z]]));
    for(const s of Object.values(state.seats))if(!s.alive)markFallen(s.id);
    mouse=null;$('panel').open=false;PERF_LOD_LOCK=opt.gait==='adaptive'?null:opt.gait==='static';
    PERF_FIXED={scenario,options:opt,ready:false,running:false,signature:null};
    setFraming(opt.overview);setView(L.parseView(opt.view),true);applyDisplay(false);applyQuality();resize();hud();audio.sync();
    PERF_PROGRESS={phase:'assets'};await applySurface();
    const until=performance.now()+30000;
    for(;;){
      perfCheck(!stop(),'prepare cancelled');
      const o=orbitBackdrop?.info?.();
      if(o?.failed||HS.props.status==='failed'&&opt.quality==='high')throw Error('render assets failed; no substitute measurements');
      const ready=!surfaceBusy&&SF.surface()===surfaceTier()&&(!o||(!o.busy&&o.id===opt.orbit&&o.wanted===opt.orbit&&o.tier===surfaceTier()))&&(opt.quality!=='high'||HS.props.status==='ready');
      if(ready)break;
      perfCheck(performance.now()<until,'renderer asset warm timeout');await perfRaf();
    }
    PERF_PROGRESS={phase:'compile'};
    pose();if(renderer.compileAsync)await renderer.compileAsync(scene,camera);else renderer.compile(scene,camera);
    for(let i=0;i<opt.warmFrames;i++){perfCheck(!stop(),'prepare cancelled');PERF_PROGRESS={phase:'shader-frames',i:i+1,n:opt.warmFrames};await perfRaf()}
    perfCheck(S.digest(state)===scenario.proof.marks[0]&&state.tick===scenario.proof.tick0,'warm-up changed controlled state');
    const resources=perfResourcePaths();perfCheck(perfNoMusicResource(resources),'music/audio asset unexpectedly requested');
    perfCheck(PERF_WARM_DRAW&&PERF_WARM_DRAW.drawnUnits===state.units.length,'renderer warm did not draw full snapshot');
    PERF_FIXED.signature=perfVisualSignature();PERF_FIXED.initialRender={...PERF_WARM_DRAW};PERF_FIXED.ready=true;PERF_ORBIT_FROZEN=opt.orbitMotion==='fixed';PERF_PROGRESS={phase:'ready'};PERF_PREPARING=false;
    return {ready:true,proof:scenario.proof,visual:PERF_FIXED.signature,initialRender:PERF_FIXED.initialRender,declaredAssetManifestSHA:opt.assetManifestSHA,resources};
  }catch(e){if(token===PERF_GEN)perfDiscardFixed('prepare-failed');PERF_PROGRESS={phase:'failed',error:String(e.message??e)};throw e;}
}
function perfStartFixed(options={}){
  const fixed=PERF_FIXED;
  perfCheck(fixed?.ready&&!fixed.running&&!PERF_LAB.active&&!PERF_PREPARING&&!document.hidden,'load visible fixed scenario before capture');
  perfCheck(state.tick===fixed.scenario.proof.tick0&&S.digest(state)===fixed.scenario.proof.marks[0],'reload fixed snapshot before another capture');
  perfCheck(perfSameVisual(fixed.signature,perfVisualSignature(),fixed.options.gait==='adaptive'),'visual settings changed after warm-up');
  const kind=options.mode??'combined',duration=Number(options.durationMs??6000),gpuEvery=Number(options.gpuEvery??0);
  perfCheck(['combined','render-only'].includes(kind),'unknown capture mode');
  perfCheck(Number.isFinite(duration)&&duration>=1000&&duration<=20000,'duration 1..20 sec');
  if(kind==='combined')perfCheck(duration<=Math.floor((fixed.scenario.proof.n-12)*1000/30),'prefix too short for duration (reserve 12 ticks)');
  perfCheck(Number.isInteger(gpuEvery)&&gpuEvery>=0&&gpuEvery<=120,'invalid GPU sample interval');
  PERF_LAST_FIXED=null;fixed.running=true;fixed.captureKind=kind;fixed.optionsAtStart={duration,gpuEvery};
  queue=[];keys.clear();speed=DEFAULT_SPEED;accumulator=0;mode=kind==='combined'?'play':'paused';previous=performance.now();
  matchClock?.reset(mode==='play'?previous:null);hud();
  return PERF_LAB.start({fixed:true,kind,fixtureId:fixed.scenario.proof.fixtureId,sourceSHA:fixed.scenario.proof.sourceSHA,
    initialDigest:fixed.scenario.proof.marks[0],tick:state.tick,units:state.units.length,assetManifestSHA:fixed.options.assetManifestSHA,declaredOnly:true,
    visual:fixed.signature,initialRender:fixed.initialRender,gait:fixed.options.gait,orbitMotion:fixed.options.orbitMotion,audio:'muted/no music assets',clockBudgetMs:10,clockMaxSteps:12,rate:1},
    {frames:3600,durationMs:duration,gpuEvery});
}
window.__bc3dPerfFixed={
  load:perfLoadFixed,start:perfStartFixed,stop:()=>perfStopFixed('manual'),
  status:()=>({preparing:PERF_PREPARING,progress:PERF_PROGRESS,ready:!!PERF_FIXED?.ready,running:!!PERF_FIXED?.running,trace:PERF_LAB.status()}),
  receipt:()=>PERF_LAST_FIXED,
  download(){perfCheck(!!PERF_LAST_FIXED,'no completed/partial fixed receipt');const blob=new Blob([JSON.stringify(PERF_LAST_FIXED,null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='BattleCraft_3D_FixedLab_Receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(PERF_FIXED?.running)perfStopFixed('visibility-hidden');if(PERF_PREPARING)perfDiscardFixed('visibility-hidden')}});
canvas.addEventListener('webglcontextlost',()=>{if(PERF_FIXED?.running)perfStopFixed('webgl-context-lost');if(PERF_PREPARING)perfDiscardFixed('webgl-context-lost')});
