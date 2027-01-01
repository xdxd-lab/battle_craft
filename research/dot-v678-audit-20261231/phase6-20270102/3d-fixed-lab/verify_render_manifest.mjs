// Compare only explicitly listed, locally authorized non-music render resources.
// No download, no recursive filesystem scan. A real lab must include all loaded render resources.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const fail=(ok,msg)=>{if(!ok)throw Error(msg)};
const changed=new Set(['dev02-four-seats/combat.mjs','dev02-four-seats/combat-reach.mjs','dev02-four-seats/ground-occupancy.mjs']);
const LAB_COMMON=['dev02-four-seats/main.perf-lab.mjs','dev02-four-seats/perf-telemetry-lab.mjs','dev02-four-seats/perf-fixed-scenario-lab.mjs'];
const PINS={
 'dev02-four-seats/combat.mjs':['93fdd413031b48f06eaee9c90273e980db0f38412c11c550f21868ac271c615c','2654e2e42601bc454805f9ea3ac20700affccd7e3a55c534c91b1c61819d7cac'],
 'dev02-four-seats/combat-reach.mjs':['f40dee48237102041408466aa51245f4e2079809abfe293c5941d83f27b7be39','912a438ec2a48b57c52a79d45dc51497d788abd141750c9a62674b8f2ab77b2f'],
 'dev02-four-seats/ground-occupancy.mjs':['256fec3697decf34fe08d62d2bae53ecd0f763df67657eb966376fd58489439c','3ca87caa2f39e902aafe997dc10ba539d2e399413468a4914bde52521353e72b']};
export function safeRelative(raw){
  fail(typeof raw==='string'&&raw.length>0&&!raw.startsWith('/')&&!raw.includes('\\')&&!raw.includes('\0')&&!/^[a-z]+:/i.test(raw),'not portable relative path');
  fail(raw.split('/').every(x=>x&&x!=='.'&&x!=='..'),'path traversal or empty segment');
  const s=raw.toLowerCase();fail(!/(?:web-music[.]mjs|music-data[.]generated[.]js|[.](mp3|ogg|oga|m4a|wav|aiff|flac|aac|opus|weba|mid|midi|mp4|m4v))$/.test(s)&&!s.split('/').some(x=>['music','audio','sound','songs'].includes(x)),'music/audio/video resources excluded');
  fail(!changed.has(raw),'changed simulation file requires separate pin, not renderer manifest');
  return raw;
}
function fileAt(root,rel){const r=fs.realpathSync(root),p=fs.realpathSync(path.join(r,rel));fail(p.startsWith(r+path.sep),'symlink escaped lab root');fail(fs.statSync(p).isFile(),'manifest target is not file');return fs.readFileSync(p)}
export function verifySimPins(rootA,rootB){
 const rows=[];for(const [rel,expected] of Object.entries(PINS)){const actual=[sha(fileAt(rootA,rel)),sha(fileAt(rootB,rel))];fail(actual[0]===expected[0]&&actual[1]===expected[1],'simulation pin mismatch: '+rel);rows.push({path:rel,old:actual[0],new:actual[1]})}return {ok:true,rows};
}
export function compareFiles(rootA,rootB,relativePaths){
 const refs=[...new Set(relativePaths.map(safeRelative))].sort();fail(refs.length>0,'empty explicit manifest');
 const rows=[];for(let rel of refs){let a=fileAt(rootA,rel),b=fileAt(rootB,rel),h=sha(a),k=sha(b);fail(h===k&&a.length===b.length,'render resource mismatch: '+rel);rows.push({path:rel,bytes:a.length,sha256:h})}
 return {schema:'BC-3D-nonmusic-assets-manifest-v1',sha256:sha(JSON.stringify(rows)),files:rows,coverage:'manifest only covers listed bytes; compare browser resources before a real run'};
}
export function coverage(manifest,resources,rootURL){
 const root=new URL(rootURL);fail(root.pathname.endsWith('/'),'root URL must end slash');
 const set=new Set(manifest.files.map(x=>x.path)),loaded=new Set(),missing=new Set(),directOutside=[],generated=[],changedLoaded=[];
 for(const x of resources){const url=new URL(x.url);if(url.protocol==='data:'||url.protocol==='blob:'){generated.push({scheme:url.protocol,initiator:x.initiator??null});continue}
   if(url.protocol!==root.protocol||url.host!==root.host||!url.pathname.startsWith(root.pathname)){directOutside.push(x.url);continue}
   const rel=decodeURIComponent(url.pathname.slice(root.pathname.length));if(changed.has(rel)){changedLoaded.push(rel);continue}
   safeRelative(rel);loaded.add(rel);if(!set.has(rel))missing.add(rel);
 }
 return {ok:missing.size===0&&directOutside.length===0,loaded:[...loaded].sort(),missing:[...missing].sort(),directOutside,changedLoaded:[...new Set(changedLoaded)].sort(),generated,policy:'known 3 sim deltas require verifySimPins; lab modules must be included in common byte manifest; generated blob/data reported, not mistaken for payload file'};
}
export function compareReady(a,b,manifest,rootA,rootB,simPins){
 fail(a?.ready&&b?.ready,'both isolated renderers must declare ready');
 fail(rootA!==rootB&&!rootA.startsWith(rootB)&&!rootB.startsWith(rootA),'two URL roots overlap');
 fail(simPins?.ok&&simPins.rows?.length===3,'verify simulation pins from both exact local trees first');
 const manifestFiles=new Set(manifest.files.map(f=>f.path));fail(LAB_COMMON.every(p=>manifestFiles.has(p)),'common lab module not byte verified');
 fail(a.declaredAssetManifestSHA===manifest.sha256&&b.declaredAssetManifestSHA===manifest.sha256,'declared asset manifest mismatch');
 const p=a.proof,q=b.proof;fail(p?.strongSeal&&q?.strongSeal&&p.stateSHA.length===p.n+1&&p.eventSHA.length===p.n,'strong step seals required');
 fail(JSON.stringify(p)===JSON.stringify(q),'full fixed-prefix state/event seal mismatch');
 fail(JSON.stringify(a.visual)===JSON.stringify(b.visual),'initial 3D settings/camera/quality/LOD/surface mismatch');
 fail(JSON.stringify(a.initialRender)===JSON.stringify(b.initialRender)&&a.initialRender.drawnUnits===p.initialUnits,'initial real renderer workload mismatch');
 const ca=coverage(manifest,a.resources,rootA),cb=coverage(manifest,b.resources,rootB);
 fail(ca.ok&&cb.ok,'asset manifest coverage incomplete or outside lab root');
 fail(JSON.stringify(ca.loaded)===JSON.stringify(cb.loaded),'renderer resource set mismatch');
 const changedPaths=Object.keys(PINS).sort();fail(JSON.stringify(ca.changedLoaded)===JSON.stringify(changedPaths)&&JSON.stringify(cb.changedLoaded)===JSON.stringify(changedPaths),'expected sim modules not independently loaded');
 const gen=x=>x.generated.map(y=>y.scheme+'|'+y.initiator).sort();fail(JSON.stringify(gen(ca))===JSON.stringify(gen(cb)),'generated resource signature mismatch');
 return {ok:true,steps:p.n,orderedEvents:p.events,initialDigest:p.marks[0],assetManifestSHA:manifest.sha256,requiredByteVerifiedResources:ca.loaded.length,simPins:simPins.rows,generatedResourceCount:ca.generated.length,policy:'pre-capture gate only; compare dynamic actual workload and receipt validity after capture'};
}
if(process.argv[1]&&import.meta.url.startsWith('file:')&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,list]=process.argv.slice(2);if(!a||!b||!list)throw Error('node verify_render_manifest.mjs <local labA root> <local labB root> <explicit relative-path TXT>');
 const entries=fs.readFileSync(list,'utf8').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));console.log(JSON.stringify({manifest:compareFiles(a,b,entries),simPins:verifySimPins(a,b)},null,1));
}
