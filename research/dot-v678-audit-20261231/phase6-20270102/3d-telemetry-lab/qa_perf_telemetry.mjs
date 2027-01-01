import assert from 'node:assert/strict';
export function testTrace(createPerfTrace){
 let t=0,at=x=>{t=x;return t},trace=createPerfTrace({now:()=>t});
 const E={GPU_DISJOINT_EXT:91,TIME_ELAPSED_EXT:92};
 let gl={CURRENT_QUERY:93,QUERY_RESULT_AVAILABLE:94,QUERY_RESULT:95,current:null,created:[],deleted:[],disjoint:false,
 getExtension:n=>n==='EXT_disjoint_timer_query_webgl2'?E:null,getParameter:k=>k===91?gl.disjoint:null,getQuery:()=>gl.current,createQuery(){let q={ready:false,ns:2500000};gl.created.push(q);return q;},
 beginQuery(target,q){assert.equal(target,92);assert.equal(gl.current,null);gl.current=q},endQuery(target){assert.equal(target,92);assert(gl.current);gl.current=null},getQueryParameter(q,k){if(k===94)return q.ready;if(k===95){assert(q.ready);return q.ns}throw Error('unknown query')},deleteQuery(q){gl.deleted.push(q)}};
 const renderer={getContext:()=>gl};
 const meta={calls:87,triangles:123456,drawnUnits:1000,quality:'high',geometryTier:'high',warbringerStatic:false,portraitAtlas:0,canvasW:780,canvasH:1688,pixelRatio:2,bars:true,log:true,engineering:false,view:'seat:W',overview:false,surfaceBusy:false};
 const F=(stamp,tick,units,debt)=>({rafStamp:stamp,rafGapMs:1000/60,tick,units,mode:'play',debt});
 at(100);assert(trace.start({expected:'synthetic'}, {frames:2,gpuEvery:1}).active);assert(trace.frameStart(F(120,1001,1000,0)));
 trace.step(5,1,4,1000,999);trace.add('tickPostMs',2);trace.add('clockWallMs',9.5);
 const q0=trace.gpuStart(renderer);assert(q0);trace.gpuEnd(q0);trace.draw(4,2,meta);trace.add('dossierMs',0.5);
 at(118.5);trace.frameEnd(F(120,1002,999,.25));assert(trace.active);assert.equal(trace.report().gpu.length,0,'must not block waiting for query');
 gl.created[0].ready=true;at(135);assert(trace.frameStart(F(136.6666667,1002,999,.25)));assert.equal(trace.report().gpu.length,1,'collect asynchronous ready result');
 trace.step(3,1,6,999,998);trace.add('tickPostMs',2);trace.step(4,1.2,7,998,997);trace.add('tickPostMs',2.8);trace.add('clockWallMs',15);
 const q1=trace.gpuStart(renderer);assert(q1);trace.gpuEnd(q1);trace.draw(5,3,meta);trace.add('dossierMs',1);
 at(163);trace.frameEnd(F(136.6666667,1004,997,.75));assert(!trace.active);
 let r=trace.report();assert.equal(r.reason,'frame-limit');assert.equal(r.summary.frames,2);assert.equal(r.summary.rafSamples,1);assert(Math.abs(r.summary.rafFPS-60)<1e-6);
 assert.equal(r.summary.stepCount,3);assert.equal(r.summary.events,17);assert.equal(r.summary.startTick,1001);assert.equal(r.summary.endTick,1004);assert.equal(r.summary.peakUnits,1000);
 assert.equal(r.summary.phaseMs.simMs,12);assert.equal(r.rows[0].clockHudResidualMs,1.5);assert.equal(r.rows[0].otherCallbackMs,2.5);
 assert(Math.abs(r.summary.phaseTotalMs-r.summary.callbackTotalMs)<1e-9);assert(Math.abs(Object.values(r.summary.phaseShareOfCallbackWallPct).reduce((a,b)=>a+b,0)-100)<1e-9);assert.equal(r.summary.gpuRender.mean,2.5);assert.equal(r.gpuNotes.unresolved,1);assert.equal(gl.deleted.length,2);assert.equal(r.summary.invalidArithmeticOrInterrupted,0);
 const accounting={summary:r.summary,first:r.rows[0],second:r.rows[1],gpu:r.gpuNotes};
 // Disjoint invalidates pending, unsupported extension is not an error.
 at(200);trace.start({}, {frames:10,gpuEvery:1});trace.frameStart(F(200,1,1,0));let q=trace.gpuStart(renderer);trace.gpuEnd(q);trace.add('clockWallMs',1);at(202);trace.frameEnd(F(200,1,1,0));
 gl.disjoint=true;at(210);trace.frameStart(F(210,1,1,0));assert.equal(trace.gpuStart(renderer),null);const unsupported={getContext:()=>({createQuery(){},beginQuery(){},getExtension:()=>null})};assert.equal(trace.gpuStart(unsupported),null);
 at(212);trace.frameEnd(F(210,1,1,0));trace.hidden();r=trace.report();assert.equal(r.reason,'visibility-hidden');assert.equal(r.gpu.length,0);assert(r.gpuNotes.disjoint>=1);assert.equal(r.gpuNotes.unsupported,1);assert.equal(r.gpuNotes.error,0);
 const invalidGPU={reason:r.reason,gpuNotes:r.gpuNotes};
 // Interrupted frame cannot masquerade as completed; inactive hooks no-op.
 at(300);trace.start({}, {frames:3});assert.throws(()=>trace.start());trace.frameStart(F(300,1,1,0));trace.add('simMs',-1);at(301);trace.stop('manual');r=trace.report();assert.equal(r.summary.frames,0);assert.equal(r.summary.invalidArithmeticOrInterrupted,2);assert.equal(trace.frameStart(F(302,1,1,0)),false);
 return {accounting,invalidGPU,interrupted:r.summary.invalidArithmeticOrInterrupted};
}
if(process.argv[2]){const {pathToFileURL}=await import('node:url'),{createPerfTrace}=await import(pathToFileURL(process.argv[2]).href);console.log(JSON.stringify(testTrace(createPerfTrace),null,1))}
