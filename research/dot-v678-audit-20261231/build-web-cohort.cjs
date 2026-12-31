// Additive preview builder for a released BattleCraft HTML file. Never writes to the input tree.
// Usage: node tools/build-web-cohort.cjs <repo-root> <dev02-four-seats/entry.html> <empty-or-preserved-out-root>
'use strict';
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),{createRequire}=require('node:module');
const [rootArg,htmlArg,outArg]=process.argv.slice(2);if(!rootArg||!htmlArg||!outArg)throw Error('Usage: build-web-cohort.cjs ROOT dev02-four-seats/ENTRY.html OUTPUT_ROOT');
const root=fs.realpathSync(rootArg),html=p.resolve(root,htmlArg),out=p.resolve(outArg),field=p.dirname(html);const rel=(base,file)=>p.relative(base,file).split(p.sep).join('/');const safe=(base,file)=>{const d=rel(base,file);if(!d||d.startsWith('../')||p.isAbsolute(d))throw Error('Outside allowed root or root itself: '+file);return file};safe(root,html);if(out===root||out.startsWith(root+p.sep))throw Error('OUTPUT_ROOT must be outside source tree');const esbuild=createRequire(p.join(root,'package.json'))('esbuild');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');const sri=b=>'sha256-'+crypto.createHash('sha256').update(b).digest('base64');const complete=(outName,buf)=>{let q=safe(out,p.join(out,outName));fs.mkdirSync(p.dirname(q),{recursive:true});if(fs.existsSync(q)){if(!fs.readFileSync(q).equals(buf))throw Error('Refusing to overwrite existing artifact: '+outName);return;}fs.writeFileSync(q,buf,{flag:'wx'})};
const input=fs.readFileSync(html,'utf8'),importsRE=/<script type="importmap">\s*(\{[\s\S]*?\})\s*<\/script>/,im=input.match(importsRE);if(!im)throw Error('Missing browser import map');
const map=JSON.parse(im[1]).imports;const want=Number(input.match(/data-match="(\d+)"/)?.[1]),workerKey=input.match(/data-record-worker="([^"]+)"/)?.[1];if(!Number.isSafeInteger(want)||!workerKey)throw Error('Missing match/worker metadata');
const relativeFromPage=(f)=>{const r=rel(field,f);return r.startsWith('..')?r:'./'+r};const key=(dir,x)=>{const ix=x.indexOf('?'),base=ix<0?x:x.slice(0,ix),q=ix<0?'':x.slice(ix);return relativeFromPage(p.resolve(dir,base))+q};
const workerPath=safe(root,p.resolve(field,workerKey)),worker=fs.readFileSync(workerPath);
const pinnedAux={};for(const f of ['draco_wasm_wrapper.js','draco_decoder.wasm']){const src=safe(root,p.join(root,'vendor/addons/draco',f)),buf=fs.readFileSync(src),h=hash(buf),name=p.parse(f).name+'.bc-'+h+p.extname(f);let outName=rel(root,p.join(p.dirname(src),name));pinnedAux[f]={outName,buf,sha256:h,bytes:buf.length};}
const plugin={name:'exact-web-importmap',setup(build){
 build.onResolve({filter:/.*/},args=>{if(!args.path)return;const a=args.path,dir=args.resolveDir||field;let spec=a.startsWith('.')?key(dir,a):a;const stripped=spec.split('?')[0];let mapped=map[spec]||map[stripped];let target;if(mapped){if(!mapped.startsWith('.'))throw Error('Nonlocal map: '+mapped);target=p.resolve(field,mapped.split('?')[0])}else{if(!a.startsWith('.'))throw Error('Untyped external import: '+a);target=p.resolve(dir,a.split('?')[0])}safe(root,target);if(!fs.statSync(target).isFile())throw Error('Missing: '+target);return {path:target}});
 build.onLoad({filter:/\.[cm]?js$/},args=>{const file=args.path;let src=fs.readFileSync(file,'utf8');if(file.endsWith('/main.js')){const rex=/const MATCH_VERSION = [^\n]+;/g,ms=src.match(rex)||[];if(ms.length!==1)throw Error('MATCH_VERSION guard insertion failed');src=src.replace(rex,m=>m+'\nif(MATCH_VERSION!==requestedMatch || requestedMatch!=='+want+')throw Error("BC_RELEASE_FORMAT_MISMATCH");')}
 if(file===p.join(field,'web-props.mjs')){for(const [f,q] of Object.entries(pinnedAux)){const old='../vendor/addons/draco/'+f;if(src.split(old).length!==2)throw Error('Decoder binding unavailable: '+f);src=src.replace(old,relativeFromPage(p.join(root,q.outName)))}}
 if(file.includes('music-data.generated')||file.includes('surface-data.generated')||file.includes('prop-data.generated'))throw Error('Offline-only payload in web build');
 if(src.includes('import.meta.url')){const from=relativeFromPage(file);src=src.replaceAll('import.meta.url','new URL('+JSON.stringify(from)+', document.baseURI).href')}
 return {contents:src,resolveDir:p.dirname(file),loader:'js'}});
}};
(async()=>{
// The existing build checks whether a historical worker exists. This new release gate also
// proves that this current release's source recreates those exact bytes. Build older cohorts
// only at their original commit; their sealed workers must never be rebuilt in place.
const checked=await esbuild.build({entryPoints:[p.join(field,'verify-record-worker.mjs')],bundle:true,write:false,format:'esm',minify:true,absWorkingDir:root,logLevel:'silent'});
if(checked.outputFiles.length!==1||!worker.equals(Buffer.from(checked.outputFiles[0].contents)))throw Error('Published worker differs from independent source rebuild; refuse to stage');
const b=await esbuild.build({stdin:{contents:'import "./main.js"; import "./record-ui.mjs";',resolveDir:field,sourcefile:'bc-release-entry.mjs'},plugins:[plugin],bundle:true,write:false,metafile:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'inline',charset:'utf8',absWorkingDir:root,logLevel:'silent'});
if(b.outputFiles.length!==1)throw Error('Expected one runtime');let outputs=Object.values(b.metafile.outputs);if(outputs.some(o=>o.imports.length))throw Error('Runtime has unresolved static/dynamic import');
const runtime=Buffer.from(b.outputFiles[0].contents);if(runtime.includes(Buffer.from('data:audio/')))throw Error('Music payload embedded unexpectedly');const rh=hash(runtime),wh=hash(worker);const runtimeFile='bc-runtime.'+rh+'.mjs',workerFile='bc-replay.'+wh+'.mjs',base=rel(root,field);
const manifest={schema:1,format:want,runtime:'./'+runtimeFile,runtimeIntegrity:sri(runtime),worker:'./'+workerFile,workerIntegrity:sri(worker)};const manifestJson=JSON.stringify(manifest);
const earlyRules=`<style>#bc-cohort-alert{position:fixed;z-index:2147483647;inset:1rem 1rem auto;background:#381f22;color:#fff;padding:1rem;border:1px solid #ffa4ae;max-width:36rem}#bc-cohort-alert[hidden]{display:none!important}</style>`;
const boot=`<aside id="bc-cohort-alert" role="alert" hidden><b>遊戲檔案版本不一致，已停止載入。</b> 請重新整理後再試。<button type="button" id="bc-cohort-reload">重新整理</button></aside>
<script type="module">
const m=${manifestJson},box=document.getElementById('bc-cohort-alert');
const stop=()=>{box.hidden=false;document.documentElement.dataset.bcCohortStatus='blocked'};
document.getElementById('bc-cohort-reload').onclick=()=>location.reload();
try{
 if(Number(document.documentElement.dataset.match)!==m.format || !window.isSecureContext || !crypto.subtle)throw Error('release format or HTTPS required');
 // Check the shipped worker bytes, then spawn the exact verified Blob, not a later refetch.
 const r=await fetch(m.worker,{credentials:'same-origin',integrity:m.workerIntegrity});
 if(!r.ok)throw Error('worker status '+r.status);const bytes=await r.arrayBuffer();
 const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 if('sha256-'+btoa(String.fromCharCode(...sum))!==m.workerIntegrity)throw Error('worker checksum');
 const blob=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));document.documentElement.dataset.recordWorker=blob;
 addEventListener('pagehide',e=>{if(!e.persisted)URL.revokeObjectURL(blob)});
 const script=document.createElement('script');script.type='module';script.integrity=m.runtimeIntegrity;script.crossOrigin='anonymous';script.src=m.runtime;
 script.onerror=stop;script.onload=()=>{if(document.documentElement.dataset.bcCohortStatus!=='blocked')document.documentElement.dataset.bcCohortStatus='loaded'};
 window.addEventListener('error',e=>{if(e.message?.includes('BC_RELEASE_FORMAT_MISMATCH'))stop()});document.head.append(script);
}catch{stop()}
</script>`;
const scripts=/<script type="module" src="[^"]+"><\/script>/g;if((input.match(scripts)||[]).length!==2)throw Error('Unexpected entrypoint count');const guarded=input.replace(importsRE,earlyRules).replace(scripts,'').replace('data-record-worker="'+workerKey+'"','data-bc-original-worker="'+p.basename(workerKey)+'"').replace('</body>',boot+'\n</body>');
const htmlBytes=Buffer.from(guarded),entry=p.basename(html,'.html')+'-cohort.'+hash(htmlBytes)+'.html';
for(const a of Object.values(pinnedAux))complete(a.outName,a.buf);complete(base+'/'+runtimeFile,runtime);complete(base+'/'+workerFile,worker);complete(base+'/'+entry,htmlBytes);const meta={sourceEntry:htmlArg,entry:base+'/'+entry,entrySha256:hash(htmlBytes),...manifest,runtimeBytes:runtime.length,workerBytes:worker.length,modules:Object.keys(b.metafile.inputs).sort(),decoderAssets:Object.values(pinnedAux).map(({outName,sha256,bytes})=>({outName,sha256,bytes}))};complete(base+'/'+entry+'.json',Buffer.from(JSON.stringify(meta,null,2)+'\n'));console.log(JSON.stringify(meta));
})().catch(e=>{console.error(e.message);process.exitCode=1});
