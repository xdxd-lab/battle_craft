"""Reproducible, original BattleCraft Beacon. No external art or add-ons."""
import bpy, math, pathlib, json
from mathutils import Vector, Matrix
O=pathlib.Path(__file__).resolve().parent
tau=math.tau

def material(name, color, metallic, roughness, glow=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(*color,1)
    n.inputs['Metallic'].default_value=metallic
    n.inputs['Roughness'].default_value=roughness
    if glow:
        n.inputs['Emission Color'].default_value=(*color,1);n.inputs['Emission Strength'].default_value=glow
    return m

def profile(name, rings, n, mat, cap=True, phase=0):
    vertices=[(r*math.cos(i*tau/n+phase),r*math.sin(i*tau/n+phase),z) for z,r in rings for i in range(n)]
    faces=[]
    for j in range(len(rings)-1):
        k=j*n
        faces += [(k+i,k+(i+1)%n,k+(i+1)%n+n,k+i+n) for i in range(n)]
    if cap: faces += [tuple(reversed(range(n))),tuple(range(len(vertices)-n,len(vertices)))]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat);return ob

def frame(name, coords, width, angle, mat):
    vx=[(r,s*width/2,z) for s in (-1,1) for r,z in coords]
    rot=Matrix.Rotation(angle,4,'Z'); vx=[rot@Vector(p) for p in vx]
    k=len(coords); ff=[tuple(reversed(range(k))),tuple(range(k,2*k))]
    ff.extend((i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vx,[],[tuple(reversed(f)) for f in ff]);mesh.update();mesh.validate()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat);return ob

def rounded(ob,d,n):
    m=ob.modifiers.new('Machined edges','BEVEL');m.width=d;m.segments=n
    m=ob.modifiers.new('Panel normals','WEIGHTED_NORMAL');m.keep_sharp=True
    return ob

def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def build(level):
    high=level=='high-poly';out=O/level;out.mkdir(exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
    graphite=material('01 Graphite chassis',(.045,.068,.088),.64,.29)
    steel=material('02 Brushed titanium',(.24,.32,.40),.72,.35)
    black=material('03 Insulated recess',(.012,.024,.035),.22,.42)
    warm=material('04 Brass hardware',(.55,.32,.115),.70,.33)
    glow=material('05 Cyan signal',(.038,.66,.88),.24,.26,2.1)
    pale=material('06 Signal facets',(.16,.79,.94),.24,.22,1.1)
    n=32 if high else 8
    geo=[
      profile('Plinth',[(0,.67),(.035,.78),(.12,.78),(.16,.71)],n,graphite),
      profile('Lower metal band',[(.15,.70),(.17,.731),(.218,.731),(.24,.66)],n,steel),
      profile('Isolation groove',[(.236,.658),(.259,.658)],n,black),
      profile('Beacon light belt',[(.258,.656),(.288,.656)],n,glow),
      profile('Upper deck',[(.286,.657),(.315,.681),(.365,.603),(.40,.50)],n,graphite),
      profile('Central pedestal',[(.394,.31),(.53,.27),(.61,.217)],n,steel),
      profile('Emitter mount',[(.595,.235),(.665,.235),(.706,.205)],n,warm),
      profile('Signal crystal',[(.677,.14),(.873,.258),(1.65,.213),(1.93,0.012)],8,glow),
      profile('Axial top tip',[(1.89,.075),(1.977,.06),(2,.024)],8,pale),
    ]
    for j in range(3):
        a=tau*j/3
        geo += [rounded(frame('Outer fork %d'%j,[(.45,.34),(.655,.36),(.60,.61),(.42,1.45),(.242,1.67),(.21,1.56),(.307,1.36),(.374,.62)],.18,a,steel),.015,3 if high else 1),
                frame('Fork face %d'%j,[(.556,.45),(.619,.45),(.565,.66),(.414,1.40),(.362,1.38),(.487,.66)],.191,a,graphite),
                frame('Signal strip %d'%j,[(.508,.59),(.528,.59),(.404,1.31),(.386,1.30)],.196,a,glow),
                rounded(frame('Copper hinge %d'%j,[(.53,.37),(.666,.372),(.65,.56),(.51,.54)],.23,a,warm),.009,3 if high else 1)]
        if high:
            for idx in range(6):
                z=.69+.086*idx;r=.52-.02*idx
                geo.append(rounded(frame('Cooling vent %d-%d'%(j,idx),[(r-.024,z),(r+.02,z),(r+.019,z+.022),(r-.024,z+.022)],.195,a,black),.003,2))
            for ang in (a-.22,a+.22):
                geo.append(frame('Deck clasp',[(.612,.367),(.703,.281),(.719,.301),(.638,.386)],.095,ang,warm))
    for ob in geo: ob.select_set(True)
    bpy.context.view_layer.objects.active=geo[0]
    deps=bpy.context.evaluated_depsgraph_get();tri=0
    for ob in geo:
        eo=ob.evaluated_get(deps);me=eo.to_mesh();me.calc_loop_triangles();tri+=len(me.loop_triangles);eo.to_mesh_clear()
    asset='signal-beacon'
    bpy.ops.export_scene.gltf(filepath=str(out/(asset+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_draco_mesh_compression_enable=False)
    preview=bpy.data.collections.new('Preview rig');s.collection.children.link(preview)
    def rig(o):
        for c in tuple(o.users_collection):c.objects.unlink(o)
        preview.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=200)
    ground=bpy.context.object;ground.name='Preview ground (not exported)';ground.location.z=-.003
    ground.data.materials.append(material('Preview graphite floor',(.10,.137,.17),.10,.46));rig(ground)
    bpy.ops.object.camera_add(location=(3.55,-5.54,3.30));cam=bpy.context.object;aim(cam,(0,0,.93));cam.data.type='ORTHO';cam.data.ortho_scale=2.72;s.camera=cam;rig(cam)
    for name,loc,power,size,col in [
      ('Warm key',(3,-4,5),420,4,(1,.82,.64)),('Cool fill',(-3,-2,2.6),190,3,(.65,.83,1)),('Rim',(0,3.8,4),540,2,(.57,.86,1))]:
        bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.size=size;l.data.color=col;aim(l,(0,0,1));rig(l)
    s.world=bpy.data.worlds.new('World');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.25,.34,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.28
    s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.use_denoising=False
    s.render.threads_mode='FIXED';s.render.threads=4
    s.render.resolution_x=700;s.render.resolution_y=590;s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG';s.render.filepath='//signal-beacon.png'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(asset+'.blend')))
    bpy.ops.render.render(write_still=True)
    data={'version':bpy.app.version_string,'level':level,'evaluatedTriangles':tri}
    (out/'build-result.json').write_text(json.dumps(data,indent=2)+'\n')
    print('BEACON',data,flush=True)
for v in ('standard-poly','high-poly'):build(v)
