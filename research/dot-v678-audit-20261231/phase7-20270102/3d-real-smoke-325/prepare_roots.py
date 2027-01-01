from pathlib import Path,PurePosixPath
import hashlib,subprocess,json,re,posixpath,os
root=Path(__file__).resolve().parent
repo=root.parent/'current'
pins={'78':'b104c93031e9f12926502c537b627d218f9bc241','79':'9e79e3a779573577c837c25bc279733fe95959f6'}
assets=['dev02-four-seats/orbit-art/earth-loop-std.webp','dev02-four-seats/orbit-art/earth-std.webp','assets/polyhaven/painted_concrete_02_diff_512.jpg','assets/polyhaven/painted_concrete_02_rough_512.jpg','assets/polyhaven/aerial_asphalt_01_diff_1k.jpg','assets/polyhaven/README.md','research/BC-V6-37-ORBITAL-STATION.md']
vendor=['vendor/THREE-LICENSE.txt','vendor/addons/draco/LICENSE.txt','vendor/addons/draco/draco_decoder.wasm','vendor/addons/draco/draco_wasm_wrapper.js','vendor/addons/loaders/DRACOLoader.js','vendor/addons/loaders/GLTFLoader.js','vendor/addons/utils/BufferGeometryUtils.js','vendor/addons/utils/SkeletonUtils.js','vendor/three.core.js','vendor/three.module.js']
def git(*args):
 return subprocess.check_output(['git','-C',str(repo),*args])
def blobs(pin):
 return {v.split(b'\t',1)[1].decode():v.split(b'\t',1)[0].split()[2].decode() for v in git('ls-tree','-r','-z',pin).split(b'\0') if v}
def blobsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
cache={}
for arm,pin in pins.items():
 dst=root/('labA' if arm=='78' else 'labB')
 dst.mkdir(exist_ok=True)
 src=(root/'pinned'/f'battle_craft-v6-{arm}.html').read_text()
 imp=json.loads(re.search(r'<script\s+type="importmap"[^>]*>(.*?)</script>',src,re.S).group(1))['imports']
 paths=set(assets+vendor+['dev02-four-seats/dossier-shared.css'])
 for t in imp.values():
  if 'music' in t.lower() or 'record-ui' in t: continue
  p=posixpath.normpath(posixpath.join('dev02-four-seats',t.split('?')[0]))
  assert p.startswith(('dev02-four-seats/','dev05-layout/','vendor/')),p
  paths.add(p)
 tree=blobs(pin)
 for p in sorted(paths):
  assert not any(x in p.lower() for x in ('music','mp3','.wav','.ogg','.flac','commercial-assets')),p
  sha=tree[p]
  if sha in cache: b=cache[sha]
  else:
   rp=repo/p
   if rp.is_file() and blobsha(rp.read_bytes())==sha:b=rp.read_bytes()
   else:
    b=git('cat-file','blob',sha)
   assert blobsha(b)==sha,(p,sha)
   cache[sha]=b
  path=dst/p;path.parent.mkdir(parents=True,exist_ok=True)
  if not path.exists():path.write_bytes(b)
  else:assert path.read_bytes()==b
  print(arm,p,len(b),hashlib.sha256(b).hexdigest(),flush=True)
