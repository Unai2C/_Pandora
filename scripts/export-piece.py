# Exports a static Meshy pickup as a game-ready GLB: scaled so its longest side is SIZE metres, origin at the centre of its base,
# 1024 px JPEG texture.   blender -b <piece>.blend --python scripts/export-piece.py -- <out.glb> [size_m] [preview.png]
import bpy, sys, mathutils
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]; SIZE = float(argv[1]) if len(argv) > 1 else 0.35; PREVIEW = argv[2] if len(argv) > 2 else None
ob = [o for o in bpy.data.objects if o.type == 'MESH'][0]
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
f = SIZE / max(ob.dimensions)
ob.scale = (f, f, f); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bb = [ob.matrix_world @ mathutils.Vector(c) for c in ob.bound_box]
cx = sum(v.x for v in bb) / 8; cy = sum(v.y for v in bb) / 8; zmin = min(v.z for v in bb)
ob.location = (-cx, -cy, -zmin); bpy.ops.object.transform_apply(location=True)
for img in bpy.data.images:
    if img.size[0] > 1024: img.scale(1024, 1024)
if PREVIEW:
    sc = bpy.context.scene; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = SIZE * 1.8; c = mathutils.Vector((0, 0, SIZE * .4))
    cam.location = c + mathutils.Vector((SIZE * 2, -SIZE * 3, SIZE * 1.2)); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'FLAT'; sc.display.shading.color_type = 'TEXTURE'
    sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.filepath = PREVIEW; bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=85)
print('DONE', OUT, [round(x, 3) for x in ob.dimensions], len(ob.data.polygons))
