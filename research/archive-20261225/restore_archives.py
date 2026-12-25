#!/usr/bin/env python3
"""Reassemble and verify an archived research file from a checked-out archive."""
import hashlib, json, pathlib, sys
root=pathlib.Path(__file__).resolve().parent
manifest=json.loads((root/'MANIFEST.json').read_text(encoding='utf-8'))
if len(sys.argv)!=3:
    raise SystemExit("Usage: python restore_archives.py NAME OUTPUT_FILE")
name=sys.argv[1]; out=pathlib.Path(sys.argv[2])
row=next((r for r in manifest['files'] if r['name']==name),None)
if row is None: raise SystemExit("Unknown archive name")
if out.exists(): raise SystemExit("Output already exists; choose a new path")
for part in row['parts']:
    p=root/part['path']
    if not p.is_file(): raise SystemExit("Missing part: "+part['path'])
    h=hashlib.sha256(p.read_bytes()).hexdigest()
    if h!=part['sha256']: raise SystemExit("Part SHA mismatch: "+part['path'])
h=hashlib.sha256()
with out.open('xb') as stream:
    for part in row['parts']:
        with (root/part['path']).open('rb') as s:
            for b in iter(lambda:s.read(1024*1024), b''):
                h.update(b); stream.write(b)
if out.stat().st_size!=row['size'] or h.hexdigest()!=row['sha256']:
    raise SystemExit("Whole-file SHA or size mismatch")
print("OK",row['name'],row['size'],h.hexdigest())
