CUSTOM = "core=hexagon(profile[-1][0])\nloops=[[Vector(xy) for xy in poly] for poly in spec['loops']]\npoints=core+[p for loop in loops for p in loop]\ncorners=[]\noffset=ring_size\nfor loop in loops:\n    corners.extend((offset+i,offset+(i+1)%len(loop)) for i in range(len(loop)))\n    offset+=len(loop)\nedges=[(i,(i+1)%ring_size) for i in range(ring_size)]+corners\ncdt=delaunay_2d_cdt(points,edges,[],0,1e-6)\ndef inside(x,y,polygon):\n    result=False\n    for a,b in zip(polygon,polygon[1:]+polygon[:1]):\n        if (a.y>y)!=(b.y>y) and x < (b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x:\n            result=not result\n    return result\n\nstamp=points[ring_size:]\nbase_bolt=len(verts)\nverts.extend((p.x,p.y,.205) for p in stamp)\ntop_bolt=len(verts)\nverts.extend((p.x,p.y,.225) for p in stamp)\ncore_base=(len(profile)-1)*ring_size\nfor face in cdt[2]:\n    origins=[min(range(len(points)),key=lambda i:(points[i]-cdt[0][k]).length_squared) for k in face]\n    assert all((points[i]-cdt[0][k]).length<.00002 for i,k in zip(origins,face)), \"contour crossing in \"+spec['id']\n    center=sum((points[k] for k in origins),Vector((0,0)))/len(origins)\n    if not inside(center.x,center.y,core):\n        continue\n    raised=sum(inside(center.x,center.y,loop) for loop in loops)%2==1\n    ids=[core_base+k if k<ring_size else (top_bolt if raised else base_bolt)+k-ring_size for k in origins]\n    add_face(ids,[glyph_uv(verts[k]) if raised else front_uv(verts[k]) for k in ids])\nfor i,j in corners:\n    i-=ring_size\n    j-=ring_size\n    ids=(base_bolt+i,base_bolt+j,top_bolt+j,top_bolt+i)\n    add_face(ids,[glyph_uv(verts[k]) for k in ids])\n\n"
import json, traceback
from pathlib import Path
root=Path.cwd()
scratch=root/"output/rune-set-build"
base=(root/"output/rune-might-build/model.py").read_text(encoding="utf-8-sig")
base=base[:base.index('scene.render.engine=')]
base=base[base.index('bpy.ops.wm.read_factory_settings'):].replace("read_factory_settings(use_empty=True)","read_factory_settings(use_empty=True)")
base=base[:base.index("# A filled silhouette")] + CUSTOM + base[base.index('mesh=bpy.data.meshes.new'):]
base=base.replace('"Rune_Might"', 'model_name').replace("'Rune_Might.glb'", "(model_name+'.glb')").replace("'Rune_Might_Color.png'","'color.png'").replace("'Rune_Might_Emissive.png'","'emissive.png'").replace('scratch/file','source/file').replace("Bronze and orange crystal","Aged bronze and emissive crystal")
base=base.replace("mesh.transform(rot.inverted())","mesh.transform(rot.inverted())")
from math import sin,cos,pi,sqrt
from collections import Counter
from mathutils import Vector,Matrix
from mathutils.geometry import delaunay_2d_cdt
import bpy
for spec in json.loads((scratch/"spec.json").read_text()):
    if spec['key']!='bracelet': continue
    print("START "+spec['id'],flush=True)
    model_name="Rune_"+spec['key'].capitalize()
    source=scratch/spec['id']
    delivery=root/"design/runas"/spec['id']
    try:
        exec(base,dict(globals()))
    except Exception:
        traceback.print_exc()
        continue
    print("GLB READY "+spec['id'],flush=True)

