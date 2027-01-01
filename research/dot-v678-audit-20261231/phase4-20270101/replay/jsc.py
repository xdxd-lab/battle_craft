# Compare a Node probe receipt to the unmodified F79 replay on JavaScriptCoreGTK (not Safari).
import ctypes as C, ctypes.util, hashlib, json, pathlib, sys
source=pathlib.Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(source).hexdigest()=='1355a29af4014e353ffef4ad255cf83cb3be2f419e62c974b26747d8fdefba9b'
L=C.CDLL(ctypes.util.find_library('javascriptcoregtk-4.1'))
def fn(name,ret,*args):
 f=getattr(L,name);f.restype=ret;f.argtypes=list(args);return f
P=C.c_void_p; E=C.POINTER(P); Z=C.c_size_t
ctx=fn('JSGlobalContextCreate',P,P)(None)
mk=fn('JSStringCreateWithUTF8CString',P,C.c_char_p)
ev=fn('JSEvaluateScript',P,P,P,P,P,C.c_int,E)
strv=fn('JSValueToStringCopy',P,P,P,E)
mx=fn('JSStringGetMaximumUTF8CStringSize',Z,P)
copy=fn('JSStringGetUTF8CString',Z,P,P,Z)
release=fn('JSStringRelease',None,P)
def run(js):
 e=P();s=mk(js.encode());v=ev(ctx,s,None,None,1,C.byref(e));release(s)
 out=strv(ctx,e if e.value else v,None);size=mx(out);b=C.create_string_buffer(size);copy(out,b,size);release(out)
 if e.value:raise RuntimeError(b.value.decode())
 return b.value.decode()
run("var self={};"+source.decode())
records=[('long-idle',1077,[],[],54001),('combat',17,['N','W','E'],[dict(seat='S',tick=t,type='shop',index=i) for t,i in [(1,0),(20,2)]],901)]
for t in [127,128,129,300,900]:records.append(('four-AI-'+str(t),1077,['N','W','S','E'],[],t))
def receipt():
 return [{**dict(name=n),**json.loads(run('JSON.stringify((r=>({tick:r.state.tick,final:r.final,events:r.events,eventCount:r.log.length,marks:r.marks,markCount:r.marks.length}))(ys('+json.dumps(dict(version=79,seed=seed,bots=b,commands=c,ticks=t))+')))'))} for n,seed,b,c,t in records]
jsc=receipt()
for r in jsc:
 r['marksSHA256']=hashlib.sha256(json.dumps(r.pop('marks'),separators=(',',':')).encode()).hexdigest()
fn('JSGlobalContextRelease',None,P)(ctx)
print(json.dumps({'library':L._name,'results':jsc},indent=2))
