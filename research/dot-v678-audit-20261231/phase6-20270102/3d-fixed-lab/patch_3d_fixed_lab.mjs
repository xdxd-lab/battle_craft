// v2 fixed scenario integration applied to the already SHA-verified v1 lab main.
// Produces separate files only; no official page/module/worker writes.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const V1_MAIN='8c6e04d8916f0817cfb6d3c4296b0d998ab0d2013fc039c7fff352e60e64f6bb';
const V1_HTML={'78':'155202fd54daaa8d180abdec7063113bf7b2b90bacc18d7a9e5f7fdd59775ed1','79':'38e6aa6cdbab052c65b446958b09bf76b7f52699fd03b21edf529a2692e51c4b'};
function once(s,a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,110));return s.replace(a,()=>b)}
export function patchFixedMain(v1,addon){
  assert.equal(sha(v1),V1_MAIN,'wrong silent v1 telemetry lab source');
  let s=once(v1,'const PERF_LAB=createPerfTrace();','const PERF_LAB=createPerfTrace();\nimport {prepareFixedScenario} from "./perf-fixed-scenario-lab.mjs";\nlet PERF_FIXED=null,PERF_LAST_FIXED=null,PERF_PREPARING=false,PERF_GEN=0,PERF_PREP_INSTALL=false,PERF_LOD_LOCK=null,PERF_ORBIT_FROZEN=true,PERF_PROGRESS=null,PERF_WARM_DRAW=null;\nperformance.setResourceTimingBufferSize?.(5000);');
  s=once(s,"function command(c) {\n  if(mode!=='play'","function command(c) {\n  if(PERF_FIXED||PERF_PREPARING)return;\n  if(mode!=='play'");
  s=once(s,"function start(id, seed = (Date.now() ^ (Math.random() * 2 ** 32)) >>> 0) {\n  reinforcementFx","function start(id, seed = (Date.now() ^ (Math.random() * 2 ** 32)) >>> 0) {\n  if(!PERF_PREP_INSTALL)perfDiscardFixed('new-match');\n  reinforcementFx");
  s=once(s,"function menu() {\n  reinforcementFx","function menu() {\n  perfDiscardFixed('menu-transition');\n  reinforcementFx");
  s=once(s,"function pause() { if(COMPACT_SPECIAL)","function pause() { if(PERF_FIXED||PERF_PREPARING){if(PERF_FIXED?.running)perfStopFixed('manual-pause');return;} if(COMPACT_SPECIAL)");
  s=once(s,"  const now = queue; queue = [];\n  for (const c of now) record.commands.push","  const now = PERF_FIXED?PERF_FIXED.scenario.commandsAt(state.tick+1):queue; queue = [];\n  for (const c of now) record.commands.push");
  s=once(s,"  if (state.mode === 'end') finish();\n  if(__perfTick)PERF_LAB.add","  if (state.mode === 'end') finish();\n  if(PERF_FIXED?.running&&state.tick>=PERF_FIXED.scenario.proof.tick0+PERF_FIXED.scenario.proof.n&&mode==='play')mode='paused';\n  if(__perfTick)PERF_LAB.add");
  s=once(s,"  const limited=warbringerBudget.sample(warbringerCount,frameMs,mode==='play'&&!document.hidden&&!portraitAtlas);","  const limited=PERF_LOD_LOCK===null?warbringerBudget.sample(warbringerCount,frameMs,mode==='play'&&!document.hidden&&!portraitAtlas):PERF_LOD_LOCK;");
  s=once(s,"  if(ORBIT_DRIFT && mode!=='paused' && !reducedOrbitMotion.matches)","  if(ORBIT_DRIFT && mode!=='paused' && !reducedOrbitMotion.matches && !PERF_ORBIT_FROZEN)");
  s=once(s,"  if (document.hidden) {PERF_LAB.hidden();return;}","  if (document.hidden) {PERF_LAB.hidden();if(PERF_FIXED?.running)perfStopFixed('visibility-hidden');return;}");
  s=once(s,"  if(__perfFrame)PERF_LAB.frameEnd({tick:state?.tick??null,units:state?.units?.length??0,mode,debt:CLOCK_RECOVERY?matchClock.debtTicks:accumulator*S.HZ});","  if(__perfFrame)PERF_LAB.frameEnd({tick:state?.tick??null,units:state?.units?.length??0,mode,debt:CLOCK_RECOVERY?matchClock.debtTicks:accumulator*S.HZ});\n  if(PERF_FIXED?.running&&(!PERF_LAB.active||state.tick>=PERF_FIXED.scenario.proof.tick0+PERF_FIXED.scenario.proof.n||state.mode!=='play'))perfStopFixed(state.mode!=='play'?'terminal':'prefix-limit');");
  s=once(s,"  if(!__perfDraw)renderer.render(scene,camera);\n  else{","  if(!__perfDraw){renderer.render(scene,camera);if(PERF_PREPARING&&PERF_FIXED){let drawn=0;for(const si of L.SEATS)for(const kind of KIND_IDS)drawn+=counts[si.id][kind];PERF_WARM_DRAW={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,drawnUnits:drawn};}}\n  else{");
  s=once(s,"view:view.kind+':'+view.id,overview,surfaceBusy});","view:view.kind+':'+view.id,overview,surfaceBusy,rate:SPEEDS[speed]});");
  s=once(s,"function setView(v, jump) {\n  const hadPersonalNearPitch","function setView(v, jump) {\n  if(PERF_FIXED?.running)return;\n  const hadPersonalNearPitch");
  s=once(s,"function setFraming(full) {\n  roadPress","function setFraming(full) {\n  if(PERF_FIXED?.running)return;\n  roadPress");
  s=once(s,"$('opt-quality').onclick = e => {\n  display.quality","$('opt-quality').onclick = e => {\n  if(PERF_FIXED?.running||PERF_PREPARING)return;\n  display.quality");
  for(const k of ['bars','log','engineering'])s=once(s,"$('opt-"+k+"').onclick = e => { display."+k,"$('opt-"+k+"').onclick = e => { if(PERF_FIXED?.running||PERF_PREPARING)return;display."+k);
  s=once(s,"$('speed').onclick = () => { if (CLOCK_RECOVERY)","$('speed').onclick = () => { if(PERF_FIXED||PERF_PREPARING)return;if (CLOCK_RECOVERY)");
  s=once(s,"$('save').onclick = () => { if (!record) return;","$('save').onclick = () => { if (PERF_FIXED||PERF_PREPARING||!record) return;");
  s=once(s,"   start(options={}){\n     if(!renderer","   start(options={}){\n     if(PERF_FIXED||PERF_PREPARING)throw Error('Use __bc3dPerfFixed.start for loaded fixed scenarios');\n     if(!renderer");
  return s+'\n'+addon+'\n';
}
export function patchFixedHTML(v1,arm){
 assert.equal(sha(v1),V1_HTML[arm],'wrong telemetry v1 HTML');
 let h=once(v1,'<script type="module" src="./record-ui.mjs?v=6'+arm+'"></script>','<!-- fixed snapshot lab cannot export a valid from-zero match record -->');
 h=once(h,'<title>BattleCraft v6-'+arm+' 3D 效能研究台（僅lab）</title>','<title>BattleCraft v6-'+arm+' 3D 固定負載研究台（僅lab）</title>');
 return h;
}
if(import.meta.url.startsWith('file:')&&process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [v1main,v1html,arm,trace,scenario,addon,dest]=process.argv.slice(2);if(!dest||!['78','79'].includes(arm))throw Error('node patch_3d_fixed_lab.mjs <v1 main.perf-lab.mjs> <v1 lab.html> 78|79 <telemetry-v2.mjs> <fixed-scenario.mjs> <addon.js> <exclusive output dir>');
 assert(!fs.existsSync(dest),'refusing existing destination');const m=patchFixedMain(fs.readFileSync(v1main,'utf8'),fs.readFileSync(addon,'utf8')),h=patchFixedHTML(fs.readFileSync(v1html,'utf8'),arm),t=fs.readFileSync(trace,'utf8'),u=fs.readFileSync(scenario,'utf8');
 for(const x of [m,t,u]){const r=spawnSync(process.execPath,['--input-type=module','--check','-'],{input:x,encoding:'utf8'});assert.equal(r.status,0,r.stderr);}
 fs.mkdirSync(dest);for(const [k,v]of [['main.perf-lab.mjs',m],['battle_craft-v6-'+arm+'-fixed-lab.html',h],['perf-telemetry-lab.mjs',t],['perf-fixed-scenario-lab.mjs',u]])fs.writeFileSync(path.join(dest,k),v,{flag:'wx'});
 console.log(JSON.stringify({mainSHA:sha(m),htmlSHA:sha(h),traceSHA:sha(t),scenarioSHA:sha(u),arm}));
}
