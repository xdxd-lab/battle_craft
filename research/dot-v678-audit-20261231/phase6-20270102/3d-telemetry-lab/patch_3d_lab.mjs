// Separate lab files only; never overwrite main.js or either official HTML.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const MAIN_SHA='b9fe2b1493654d3db941239e803d9333b6589036b22df55ca697b787a1601acf';
const HTML_SHA={'78':'6b08956232ba7dbdd12185f3afe17a4c4607c8b324b3bfa7bf232ba163da8053','79':'7fa68db11cf5e62f074ac98f8ade0c9ba2dfc27be2fe75c9bc695c7c2a3b93e9'};
function once(s,a,b){assert.equal(s.split(a).length,2,'patch anchor must occur once: '+a.slice(0,85));return s.replace(a,()=>b)}
export function patchMain(src){
  assert.equal(sha(src),MAIN_SHA,'wrong original common main.js pin');
  let s=once(src,"import MUSIC_DATA from './music-data.generated.js';","// Lab takes no music data or audio asset requests. Renderer otherwise unchanged.");
  s=once(s,`const audio = createAudio(display, { trio:TRIO_SHOP, grouped:!!combatAudio, focus:combatAudioFocus, tracks: TRACKS.map(t => {
  const asset = MUSIC_DATA[t.id];
  return asset.startsWith('../') ? { ...t, load: async () => {
    const result = await fetch(asset);
    if (!result.ok) throw new Error(\`HTTP \${result.status}\`);
    return result.arrayBuffer();
  } } : { ...t, data: asset };
}), onTrack: nowPlaying });`,`const audio = createAudio(display, { trio:TRIO_SHOP, grouped:!!combatAudio, focus:combatAudioFocus, tracks: [], onTrack: nowPlaying });`);
  s=once(s,"import { PORTRAIT_OVERVIEW_VERSION, isNarrowPortrait, overviewAngles, syncPortraitOverview, setPortraitOverviewActionInset, setPortraitOverviewFog, ensureDrawingBuffer, overviewPixelRatio, portraitOverviewScale } from './portrait-overview.js';","import { PORTRAIT_OVERVIEW_VERSION, isNarrowPortrait, overviewAngles, syncPortraitOverview, setPortraitOverviewActionInset, setPortraitOverviewFog, ensureDrawingBuffer, overviewPixelRatio, portraitOverviewScale } from './portrait-overview.js';\nimport {createPerfTrace} from './perf-telemetry-lab.mjs';\nconst PERF_LAB=createPerfTrace();");
  s=once(s,"for (const k of ['music', 'sfx']) if (![0, 1, 2, 3].includes(display[k])) display[k] = 2;","for (const k of ['music', 'sfx']) if (![0, 1, 2, 3].includes(display[k])) display[k] = 2;\ndisplay.music=0;display.sfx=0; // lab only, no asset fetches");
  s=once(s,"function tick() {\n  const now = queue;","function tick() {\n  const __perfTick=PERF_LAB.active, __perfTickStart=__perfTick?performance.now():0;\n  const now = queue;");
  s=once(s,"  for (const e of S.step(state, now)) {","  const __perfStepStart=__perfTick?performance.now():0;\n  const __perfEvents=S.step(state,now);\n  const __perfStepEnd=__perfTick?performance.now():0;\n  if(__perfTick)PERF_LAB.step(__perfStepEnd-__perfStepStart,__perfStepStart-__perfTickStart,__perfEvents.length,before.size,state.units.length);\n  for (const e of __perfEvents) {");
  s=once(s,"  if (state.mode === 'end') finish();\n}\nfunction finish()", "  if (state.mode === 'end') finish();\n  if(__perfTick)PERF_LAB.add('tickPostMs',performance.now()-__perfStepEnd);\n}\nfunction finish()");
  s=once(s,"function draw(dt, k, frameMs) {\n  if (ART_PASS)","function draw(dt, k, frameMs) {\n  const __perfDraw=PERF_LAB.active,__perfDrawStart=__perfDraw?performance.now():0;\n  if (ART_PASS)");
  s=once(s,"  renderer.render(scene, camera);\n}\nfunction advance(dt)",`  if(!__perfDraw)renderer.render(scene,camera);
  else{
    const __perfSceneEnd=performance.now(),__query=PERF_LAB.gpuStart(renderer),__perfRenderStart=performance.now();
    try{renderer.render(scene,camera)}finally{
      const __perfRenderEnd=performance.now();PERF_LAB.gpuEnd(__query);
      let drawnUnits=0;for(const si of L.SEATS)for(const kind of KIND_IDS)drawnUnits+=counts[si.id][kind];
      PERF_LAB.draw(__perfSceneEnd-__perfDrawStart,__perfRenderEnd-__perfRenderStart,{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,drawnUnits,quality:display.quality,geometryTier:actorGeometryTier,warbringerStatic,portraitAtlas,canvasW:renderer.domElement.width,canvasH:renderer.domElement.height,pixelRatio:renderer.getPixelRatio(),bars:display.bars,log:display.log,engineering:display.engineering,view:view.kind+':'+view.id,overview,surfaceBusy});
    }
  }
}
function advance(dt)`);
  s=once(s,"function frame(now) {\n  requestAnimationFrame(frame);\n  if (document.hidden) return;","function frame(now) {\n  requestAnimationFrame(frame);\n  if (document.hidden) {PERF_LAB.hidden();return;}");
  s=once(s,"  previous = now;\n  if (CLOCK_RECOVERY) {","  previous = now;\n  const __perfFrame=PERF_LAB.frameStart({rafStamp:now,rafGapMs:frameMs,tick:state?.tick??null,units:state?.units?.length??0,mode,debt:CLOCK_RECOVERY?matchClock.debtTicks:accumulator*S.HZ});\n  const __perfClockStart=__perfFrame?performance.now():0;\n  if (CLOCK_RECOVERY) {");
  s=once(s,"  } else advance(dt);\n  if (anim < 1)","  } else advance(dt);\n  if(__perfFrame)PERF_LAB.add('clockWallMs',performance.now()-__perfClockStart);\n  if (anim < 1)");
  s=once(s,"  dossier?.frame?.(now,frameMs);","  const __perfDossierStart=__perfFrame?performance.now():0;\n  dossier?.frame?.(now,frameMs);\n  if(__perfFrame)PERF_LAB.add('dossierMs',performance.now()-__perfDossierStart);");
  s=once(s,"    dossier.hover(kind);\n  }\n}\n\nconst pauseControl","    dossier.hover(kind);\n  }\n  if(__perfFrame)PERF_LAB.frameEnd({tick:state?.tick??null,units:state?.units?.length??0,mode,debt:CLOCK_RECOVERY?matchClock.debtTicks:accumulator*S.HZ});\n}\n\nconst pauseControl");
  s+=`
 // Only the isolated lab page exposes capture; no state mutation API.
 $('opt-music').disabled=true;$('opt-sfx').disabled=true;
 window.__bc3dPerf={
   start(options={}){
     if(!renderer||!state||mode==='menu'||document.hidden)throw Error('Begin visible 3D match first; capture paused or playing mode');
     display.music=0;display.sfx=0;audio.sync();
     return PERF_LAB.start({matchVersion:MATCH_VERSION,seed:state.seed,initialDigest:S.digest(state),tick:state.tick,units:state.units.length,mode,quality:display.quality,bars:display.bars,log:display.log,engineering:display.engineering,view:view.kind+':'+view.id,overview,screen:[screen.width,screen.height],dpr:devicePixelRatio,ua:navigator.userAgent,canvas:[renderer.domElement.width,renderer.domElement.height],speed:SPEEDS[speed],clockRecovery:CLOCK_RECOVERY,clockBudgetMs:10,clockMaxSteps:12,audio:'muted/no music assets'},options);
   },
   status:()=>PERF_LAB.status(),stop:()=>PERF_LAB.stop(),receipt:()=>PERF_LAB.report(),
   download(){const b=new Blob([JSON.stringify(PERF_LAB.report(),null,1)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='BattleCraft_3D_perf_lab_receipt.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
 };
 canvas.addEventListener('webglcontextlost',()=>{if(PERF_LAB.active)PERF_LAB.stop('webgl-context-lost')});
`;
  return s;
}
export function patchHTML(src,arm){
  assert.equal(sha(src),HTML_SHA[arm],'wrong official HTML pin');
  let h=once(src,'<script type="module" src="./main.js?v=6'+arm+'"></script>','<script type="module" src="./main.perf-lab.mjs?lab=6'+arm+'"></script>');
  h=once(h,'    "./music-data.generated.js": "./web-music.mjs?v=6'+arm+'",\n','');
  h=once(h,'    "./web-music.mjs": "./web-music.mjs?v=6'+arm+'",\n','');
  h=once(h,'<title>BattleCraft v6-'+arm+'｜十字對衝</title>','<title>BattleCraft v6-'+arm+' 3D 效能研究台（僅lab）</title>');
  return h;
}
if(import.meta.url.startsWith('file:')&&process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [main,html,arm,modulePath,dest]=process.argv.slice(2);if(!dest||!['78','79'].includes(arm))throw Error('node patch_3d_lab.mjs <main.js> <official.html> 78|79 <perf-telemetry-lab.mjs> <exclusive output dir>');
  assert(!fs.existsSync(dest),'refusing existing output dir');
  const m=patchMain(fs.readFileSync(main,'utf8')),h=patchHTML(fs.readFileSync(html,'utf8'),arm),t=fs.readFileSync(modulePath,'utf8');
  for(const s of [m,t]){const r=spawnSync(process.execPath,['--input-type=module','--check','-'],{input:s,encoding:'utf8'});assert.equal(r.status,0,r.stderr)}
  fs.mkdirSync(dest);for(const [k,v] of [['main.perf-lab.mjs',m],['battle_craft-v6-'+arm+'-perf-lab.html',h],['perf-telemetry-lab.mjs',t]])fs.writeFileSync(path.join(dest,k),v,{flag:'wx'});
  console.log(JSON.stringify({arm,mainSHA:sha(m),htmlSHA:sha(h),telemetrySHA:sha(t),mode:'isolated lab only; original main and HTML unchanged; assets not fetched'}));
}
