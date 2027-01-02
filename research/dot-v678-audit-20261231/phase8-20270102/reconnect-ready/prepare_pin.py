#!/usr/bin/env python3
"""Copy only the 41 manifest-listed pure game modules from your existing BattleCraft repository."""
import hashlib,json,pathlib,subprocess,sys
D=pathlib.Path(__file__).resolve().parent
m=json.loads((D/'pin-manifest.json').read_text())
for p,want in m['blobs'].items():
 b=subprocess.check_output(['git','-C',sys.argv[1],'show',m['commit']+':'+p])
 assert hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==want,p
 dest=D/'pin'/p;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
print('Verified',len(m['blobs']),'pinned game source files; no art or audio.')
