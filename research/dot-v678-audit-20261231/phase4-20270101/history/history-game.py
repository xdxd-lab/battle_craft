"""Read-only, Node 20/24 full-sim probe. python history-game.py ARCHIVES PIN_ROOT NODE_BIN HISTORY_PROBE"""
import ast,zipfile,gzip,pathlib,glob
import ctypes as c,sys,json,subprocess,hashlib
P=c.c_void_p; C=c.c_char_p; S=c.c_size_t
l=c.CDLL('libjavascriptcoregtk-4.1.so.0')
def fn(n,args,r):
 f=getattr(l,n);f.argtypes=args;f.restype=r;return f
ctx=fn('JSGlobalContextCreate',[P],P)(None);strnew=fn('JSStringCreateWithUTF8CString',[C],P);tostr=fn('JSValueToStringCopy',[P,P,c.POINTER(P)],P);run=fn('JSEvaluateScript',[P,P,P,P,c.c_int,c.POINTER(P)],P)
def jscore(src):
 err=P();v=run(ctx,strnew(src.encode()),None,None,1,c.byref(err));s=tostr(ctx,err.value or v,None);size=fn('JSStringGetMaximumUTF8CStringSize',[P],S)(s);buf=c.create_string_buffer(size);fn('JSStringGetUTF8CString',[P,P,S],S)(s,buf,size)
 if err.value: raise ValueError(buf.value.decode())
 return buf.value.decode()

def pack(x):return json.dumps(x,ensure_ascii=True,separators=(',',':'),allow_nan=False)
root=pathlib.Path(sys.argv[1]);A=zipfile.ZipFile(next(root.glob('00_*.zip')));B=zipfile.ZipFile(next(root.glob('06_*.zip')))
fixture=B.read('raw/tie-runtime-fixture.json.gz');F=json.loads(gzip.decompress(fixture));scriptPath=pathlib.Path(sys.argv[4]);kernel=next(ast.literal_eval(a.value) for a in ast.parse(scriptPath.read_text()).body if isinstance(a,ast.Assign) and isinstance(a.targets[0],ast.Name) and a.targets[0].id=='kernel')
sparse=A.read('scripts/sparse-tie.mjs').decode().replace('export class SparseTie','class SparseTie')
for f in F:
 f['anchor']=hashlib.sha256(pack(f['state']).encode()).hexdigest()
 prefix=kernel[:kernel.index('const result=[];')]
 s='(()=>{'+sparse+';return '+prefix+'const f=F[0],c=capture(f);return J([restore(f,JSON.parse(J(c))).dump(),now(f.state)])})(['+pack(f)+'])})()'
 f['recovered'],f['now']=json.loads(jscore(s));assert f['recovered']==f['index']
# Read four pairs of exact string edits from the already verified historical study, never execute its file I/O.
patches=[[ast.literal_eval(n.value.args[0]),ast.literal_eval(n.value.args[1])] for n in ast.parse(A.read('scripts/prepare-tie.py').decode()).body if isinstance(n,ast.Expr) and isinstance(n.value,ast.Call) and isinstance(n.value.func,ast.Name) and n.value.func.id=='sub'];assert len(patches)==4
needle='  const plan = units.map(u => {'
src="const {SourceTextModule,createContext}=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),zlib=require('node:zlib');\nconst arg=JSON.parse(fs.readFileSync(0,'utf8')),root=arg.root;const memo=new Map,ctx=createContext({});\nfunction mod(rel){if(memo.has(rel))return memo.get(rel);\nlet s;if(rel.startsWith('scripts/'))s=arg.scripts[rel];else s=fs.readFileSync(path.join(root,rel),'utf8');\nfor(const [a,b] of arg.patches[rel]||[]){assert.equal(s.split(a).length,2);s=s.replace(a,b)}\nlet m=new SourceTextModule(s,{identifier:rel,context:ctx});memo.set(rel,m);return m}\nconst resolve=(s,r)=>{let p=path.posix.normalize(path.posix.join(path.dirname(r.identifier),s));if(p.startsWith('web/'))p=p.slice(4);return mod(p)};\n(async()=>{let S=mod('dev02-four-seats/sim.mjs'),T=mod('scripts/tie.mjs'),I=mod('scripts/sparse-tie.mjs');\nfor(const m of [S,T,I]){if(m.status==='unlinked')await m.link(resolve);if(m.status==='linked')await m.evaluate()}\nS=S.namespace;T=T.namespace;I=I.namespace.SparseTie;let result=[];\nconst H=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');\nfor(const f of arg.fixtures){let states={},contexts={},first={},end={},trace={},names=['history','capsule','cold','edgesOnly','oneUnit'];\nif(f.seed!==9719)names=names.slice(0,3);T.installTie();\nfor(let tag of names){let s=states[tag]=structuredClone(f.state),c=contexts[tag]=T.tieCtx(s,'sparse');if(tag==='history')c.ix=I.load(f.index);if(tag==='capsule')c.ix=I.load(f.recovered);if(tag==='edgesOnly')for(const e of f.index.edges)c.ix.add(...e);if(tag==='oneUnit')for(const e of f.now)c.ix.add(...(e[0]===700?f.index.edges.find(t=>t[0]===700):e));first[tag]=[null,null];trace[tag]=[crypto.createHash('sha256'),crypto.createHash('sha256')]}\nfor(let j=0;j<90;j++){let check={};for(let tag of names){let s=states[tag],e=S.step(s),st=JSON.stringify(s),ev=JSON.stringify(e);for(let [k,x] of [st,ev].entries()){trace[tag][k].update(x+'\\n');if(tag==='history')check[k]=x;else if(x!==check[k]&&first[tag][k]===null)first[tag][k]=s.tick}}}\nfor(let tag of names)end[tag]={state:H(states[tag]),orderedHashes:trace[tag].map(a=>a.digest('hex')),firstDifference:first[tag],firstInterventions:contexts[tag].ledger.slice(0,2)};assert.deepEqual(end.capsule,end.history);result.push({seed:f.seed,t:f.t,steps:90,end})}\nprocess.stdout.write(JSON.stringify(result))})().catch(e=>{console.error(e);process.exitCode=1})"
# Feed only the three research modules the archived hook requires; all simulation modules remain unchanged on disk.
jsarg=dict(root=str(pathlib.Path(sys.argv[2]).resolve()),scripts={p:A.read(p).decode() for p in ['scripts/tie.mjs','scripts/sparse-tie.mjs','scripts/index.mjs']},patches={'dev02-four-seats/scourge-pursuit.mjs':patches,'dev02-four-seats/combat.mjs':[[needle,'  globalThis.targetStudyBegin?.(state,units,boxes);\n'+needle]]},fixtures=F)
rows=json.loads(subprocess.check_output([sys.argv[3],'--experimental-vm-modules','-e',src],input=pack(jsarg).encode()))
ref=get=lambda tag:json.loads(B.read('raw/tie-live-history-9719.json'))['causal'][tag]
case=next(r for r in rows if r['seed']==9719)
assert case['end']['history']['state']==ref('warmHash') and case['end']['cold']['state']==ref('coldHash')
print(json.dumps(dict(runtime=subprocess.check_output([sys.argv[3],'-v']).decode().strip(),shaFixture=hashlib.sha256(fixture).hexdigest(),rows=rows),indent=2))
