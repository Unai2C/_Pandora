# Lowers the triangle count of static GLB models (trees, rocks...) with Blender's Decimate modifier, keeping UVs, materials and the
# shared texture. With DECIMATE_FIT=1 it also rescales the result to the original bounding box (this inflates thin crowns, which can
# break path-clearance checks, so the default keeps the decimated shape as it is).
# Models already at or under the target are copied unchanged. Afterwards run scripts/externalize-glb-texture.cjs if the model must
# reference the shared textures instead of embedding them.
#   blender -b --python scripts/decimate-glb.py -- <target_tris> <in.glb> <out.glb>
import bpy, sys, os
from mathutils import Vector
target, src, dst = int(sys.argv[sys.argv.index('--') + 1]), sys.argv[sys.argv.index('--') + 2], sys.argv[sys.argv.index('--') + 3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
total = sum(len(o.data.polygons) for o in meshes)   # imported GLB meshes are triangles
ratio = min(1.0, target / max(1, total))
def bbox(objs):
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in objs:
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    return lo, hi
if ratio < 1.0:
    original = bbox(meshes)
    for obj in meshes:
        mod = obj.modifiers.new('Decimate', 'DECIMATE')
        mod.decimate_type = 'COLLAPSE'; mod.ratio = ratio; mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    lo, hi = bbox(meshes)
    if not os.environ.get('DECIMATE_FIT'): original = (lo, hi)
    scale = Vector(((original[1][i] - original[0][i]) / (hi[i] - lo[i]) if hi[i] - lo[i] > 1e-6 else 1.0 for i in range(3)))
    for obj in meshes:
        inverse = obj.matrix_world.inverted()
        for v in obj.data.vertices:
            w = obj.matrix_world @ v.co
            fitted = Vector((original[0][i] + (w[i] - lo[i]) * scale[i] for i in range(3)))
            v.co = inverse @ fitted
        obj.data.update()
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True, export_animations=False, export_image_format='AUTO')
print('DONE', dst, total, '->', sum(len(o.data.polygons) for o in meshes), 'ratio', round(ratio, 3))
