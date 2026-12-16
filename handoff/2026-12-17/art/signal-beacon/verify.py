import bpy, bmesh, json, pathlib, math
from mathutils import Vector
R=pathlib.Path(__file__).resolve().parent
result={}
for name in ('standard-poly','high-poly'):
 p=R/name
 bpy.ops.wm.open_mainfile(filepath=str(p/'signal-beacon.blend'))
 obs=[x for x in bpy.context.scene.objects if x.type=='MESH' and x.name!='Preview ground (not exported)']
 assert bpy.context.scene.camera and len(obs)>=20
 for ob in obs:
  bm=bmesh.new();bm.from_mesh(ob.data)
  assert bm.calc_volume(signed=True)>0, (name, ob.name, bm.calc_volume(signed=True))
  bm.free()
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(p/'signal-beacon.glb'))
 imported=[o for o in bpy.context.scene.objects if o.type=='MESH']
 assert all(o.type=='MESH' for o in bpy.context.scene.objects), 'unexpected camera/light in GLB'
 tris=0; box=[]
 for o in imported:
  o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles)
  box.extend(o.matrix_world@Vector(v) for v in o.bound_box)
 low=[min(v[i] for v in box) for i in range(3)];high=[max(v[i] for v in box) for i in range(3)]
 assert max(abs(low[0]+.78),abs(low[1]+.78),abs(low[2]),abs(high[0]-.78),abs(high[1]-.78),abs(high[2]-2))<1e-5,(low,high)
 expected=json.loads((p/'build-result.json').read_text())['evaluatedTriangles'];assert expected==tris,(expected,tris)
 png=p/'signal-beacon.png'; im=bpy.data.images.load(str(png));assert tuple(im.size)==(700,590)
 result[name]={'triangles':tris,'meshes':len(imported),'bounds_m':[low,high],'glb_bytes':(p/'signal-beacon.glb').stat().st_size}
assert result['high-poly']['triangles']>result['standard-poly']['triangles']
print('VERIFIED',json.dumps(result),flush=True)
(R/'verified.json').write_text(json.dumps(result,indent=2)+'\n')
