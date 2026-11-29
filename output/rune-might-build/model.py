from pathlib import Path
from math import sin, cos, pi, sqrt
from collections import Counter
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt
import bpy

root=Path.cwd()
scratch=root/"output/rune-might-build"
delivery=root/"design/runas/rune_might"
bpy.ops.wm.read_factory_settings(use_empty=True)

# Heights are in authored Z. The bevel begins at the frame plane, Z=0.125.
profile=[(.85,-.225),(.85,-.125),(1,-.125),(1,-.035),(1,.125),
         (.97,.160),(.91,.205),(.77,.205)]
segments=3
ring_size=6*segments
def hexagon(width):
    corners=[Vector((-sin(i*pi/3)*width/sqrt(3),cos(i*pi/3)*width/sqrt(3))) for i in range(6)]
    return [corners[i].lerp(corners[(i+1)%6],j/segments) for i in range(6) for j in range(segments)]

verts=[]
faces=[]
uvs=[]
def add_face(ids,uvs_for_face):
    faces.append(tuple(ids))
    uvs.append(tuple(uvs_for_face))

def front_uv(v):
    return ((190+290*v[0]+.5)/512,1-(185-290*v[1]+.5)/512)
def glyph_uv(v):
    return ((449+v[0]*116+.5)/512,1-(173-v[1]*347+.5)/512)
def side_uv(i,j):
    bands=[393,416,425,451,486,493,499,506]
    return ((10+((i%segments)/segments)*470+.5)/512,1-(bands[j]+.5)/512)
def side_end_uv(i,j):
    return ( (480.5)/512,side_uv(i,j)[1]) if i%segments==0 else side_uv(i,j)

for w,z in profile:
    verts.extend((p.x,p.y,z) for p in hexagon(w))
for r in range(len(profile)-1):
    for i in range(ring_size):
        j=(i+1)%ring_size
        ids=(r*ring_size+i,r*ring_size+j,(r+1)*ring_size+j,(r+1)*ring_size+i)
        if r>=4:
            uv=[front_uv(verts[k]) for k in ids]
        else:
            uv=(side_uv(i,r),side_end_uv(j,r),side_end_uv(j,r+1),side_uv(i,r+1))
        add_face(ids,uv)
back_center=len(verts)
verts.append((0,0,-.225))
for i in range(ring_size):
    j=(i+1)%ring_size
    add_face((j,i,back_center),[(.13+verts[k][0]*.16,.096+verts[k][1]*.08) for k in (j,i,back_center)])

# A filled silhouette derived from the existing vertical lightning icon. Its envelope is 0.62 units wide.
bolt=[(.022,.387),(.076,.388),(.094,.095),(.310,.095),(.303,.034),
      (-.052,-.393),(-.087,-.380),(-.107,-.077),(-.310,-.077),(-.304,-.016)]
bolt=list(reversed([Vector(xy) for xy in bolt]))
core=hexagon(profile[-1][0])
points=core+bolt
edges=[(i,(i+1)%ring_size) for i in range(ring_size)]
edges += [(ring_size+i,ring_size+(i+1)%len(bolt)) for i in range(len(bolt))]
cdt=delaunay_2d_cdt(points,edges,[],0,1e-6)
def inside(x,y,polygon):
    result=False
    for a,b in zip(polygon,polygon[1:]+polygon[:1]):
        if (a.y>y)!=(b.y>y) and x < (b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x:
            result=not result
    return result

base_bolt=len(verts)
verts.extend((p.x,p.y,.205) for p in bolt)
top_bolt=len(verts)
verts.extend((p.x,p.y,.225) for p in bolt)
core_base=(len(profile)-1)*ring_size
for face in cdt[2]:
    origins=[min(range(len(points)),key=lambda i:(points[i]-cdt[0][k]).length_squared) for k in face]
    assert all((points[i]-cdt[0][k]).length<.00002 for i,k in zip(origins,face))
    center=sum((points[k] for k in origins),Vector((0,0)))/len(origins)
    if not inside(center.x,center.y,core):
        continue
    raised=inside(center.x,center.y,bolt)
    ids=[core_base+k if k<ring_size else (top_bolt if raised else base_bolt)+k-ring_size for k in origins]
    add_face(ids,[glyph_uv(verts[k]) if raised else front_uv(verts[k]) for k in ids])
for i in range(len(bolt)):
    j=(i+1)%len(bolt)
    ids=(base_bolt+i,base_bolt+j,top_bolt+j,top_bolt+i)
    add_face(ids,[glyph_uv(verts[k]) for k in ids])

mesh=bpy.data.meshes.new("Rune_Might")
mesh.from_pydata(verts,[],faces)
mesh.update()
assert not mesh.validate(verbose=True)
counts=Counter(tuple(sorted((a,b))) for face in faces for a,b in zip(face,face[1:]+face[:1]))
assert all(n==2 for n in counts.values()),[pair for pair,n in counts.items() if n!=2]
assert len({v for f in faces for v in f})==len(verts)
uv=mesh.uv_layers.new(name='UVMap')
for polygon,coords in zip(mesh.polygons,uvs):
    for i,xy in zip(polygon.loop_indices,coords):
        uv.data[i].uv=xy

material=bpy.data.materials.new("Bronze and orange crystal")
material.use_nodes=True
tree=material.node_tree
shader=tree.nodes.get('Principled BSDF')
shader.inputs['Metallic'].default_value=.27
shader.inputs['Roughness'].default_value=.39
shader.inputs['Emission Strength'].default_value=1.0
for file,socket in [('Rune_Might_Color.png','Base Color'),('Rune_Might_Emissive.png','Emission Color')]:
    node=tree.nodes.new("ShaderNodeTexImage")
    node.image=bpy.data.images.load(str(scratch/file))
    tree.links.new(node.outputs['Color'],shader.inputs[socket])
mesh.materials.append(material)

obj=bpy.data.objects.new("Rune_Might",mesh)
scene=bpy.context.scene
scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
# Normalize face winding without changing the UVs, then export the authored axes as glTF X/Y/Z.
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')
rot=Matrix.Rotation(pi/2,4,'X')
mesh.transform(rot)
mesh.update()
bpy.ops.export_scene.gltf(filepath=str(delivery/'Rune_Might.glb'),export_format="GLB",use_selection=True,export_yup=True)
mesh.transform(rot.inverted())
mesh.update()

scene.render.engine="CYCLES"
scene.cycles.samples=20
scene.cycles.use_denoising=True
scene.render.resolution_x=scene.render.resolution_y=1024
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new("Soft studio")
scene.world.use_nodes=True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value=(.62,.66,.71,1)
scene.world.node_tree.nodes.get("Background").inputs[1].default_value=.28
def setup_rotation(obj,location):
    obj.location=location
    back=Vector(location).normalized()
    right=Vector((0,1,0)).cross(back).normalized()
    up=back.cross(right)
    obj.rotation_euler=Matrix((right,up,back)).transposed().to_euler()
def light(name,loc,power,color,size):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=color
    data.shape='DISK'
    data.size=size
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    setup_rotation(obj,loc)

light("Soft key",(-2,3,5),435,(1,.92,.81),4.0)
light("Frontal fill",(3,1,4),325,(.82,.92,1),4.0)
light("Side fill",(4,2,-1),180,(1,.96,.89),3.2)
light("Top edge",(-2,3,-3),165,(.87,.94,1),3.8)

camera_data=bpy.data.cameras.new("Ortho")
camera_data.type='ORTHO'
camera_data.ortho_scale=1.47
camera=bpy.data.objects.new("Ortho",camera_data)
scene.collection.objects.link(camera)
scene.camera=camera
for label,loc in [('front',(0,0,5)),('34',(3.35,1.6,5)),('side',(5,0,0))]:
    setup_rotation(camera,loc)
    scene.render.filepath=str(scratch/(label+".png"))
    bpy.ops.render.render(write_still=True)

