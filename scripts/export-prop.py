# Prepares a delivered Meshy prop for the scene: orientation, texture size, optional glow, GLB export and a UI icon.
#   blender -b <model>.blend --python scripts/export-prop.py -- <portal|watch|camera> <out.glb> [icon.png]
# Orientation contract (used by the game code):
#   portal  stands on the origin facing +Z in the scene.
#   watch   AvatarAttach left hand: the ring surrounds the wrist (bone Y) and the screen faces the back of the hand.
#   camera  AvatarAttach right hand: with the arm hanging, the lens faces forward and the top faces up.
import bpy, sys, os, mathutils
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
KIND, OUT = argv[0], argv[1]
ICON = argv[2] if len(argv) > 2 else None
TEXTURE = {'portal': 1024, 'watch': 512, 'camera': 512}[KIND]

scene = bpy.context.scene
obj = [o for o in bpy.data.objects if o.type == 'MESH'][0]
for other in [o for o in bpy.data.objects if o != obj]:
    bpy.data.objects.remove(other)
obj.name = {'portal': 'Zeno_Portal', 'watch': 'Smartwatch', 'camera': 'Camera'}[KIND]
obj.data.transform(obj.matrix_world)
obj.matrix_world = Matrix.Identity(4)

image = [i for i in bpy.data.images if i.size[0] > 0][0]
if max(image.size) > TEXTURE:
    image.scale(TEXTURE, TEXTURE)
image.pack()
material = obj.data.materials[0]
nodes, links = material.node_tree.nodes, material.node_tree.links
bsdf = [n for n in nodes if n.type == 'BSDF_PRINCIPLED'][0]
for name in ('Metallic', 'Roughness'):
    for link in list(bsdf.inputs[name].links):
        links.remove(link)
bsdf.inputs['Metallic'].default_value = 0.1
bsdf.inputs['Roughness'].default_value = 0.65

if KIND in ('portal', 'watch'):
    # Glow only where the painted texture is already vivid: the vortex and red crystals, or the teal screen lines.
    w, h = image.size
    px = np.empty(w * h * 4, dtype=np.float32); image.pixels.foreach_get(px); px = px.reshape(-1, 4)
    rgb = px[:, :3]; hi = rgb.max(axis=1); lo = rgb.min(axis=1)
    saturation = np.where(hi > 0, (hi - lo) / np.maximum(hi, 1e-5), 0)
    low, high = (0.28, 0.60) if KIND == 'portal' else (0.40, 0.75)
    mask = np.clip((saturation - 0.45) / 0.3, 0, 1) * np.clip((hi - low) / (high - low), 0, 1)
    glow = bpy.data.images.new(obj.name + '_glow', w, h, alpha=False)
    out = np.ones((w * h, 4), dtype=np.float32); out[:, :3] = rgb * mask[:, None]
    glow.pixels.foreach_set(out.ravel()); glow.pack()
    tex = nodes.new('ShaderNodeTexImage'); tex.image = glow
    links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = 1.0

icon_view = Vector((0.55, -1, 0.45))
if ICON:
    meshes = [obj]
    pts = [Vector(c) for c in obj.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    centre = (lo + hi) / 2; size = max(hi - lo)
    camera = bpy.data.cameras.new('icon'); camera.type = 'ORTHO'; camera.ortho_scale = size * 1.28
    eye = bpy.data.objects.new('icon', camera); scene.collection.objects.link(eye); scene.camera = eye
    if KIND == 'watch':
        icon_view = Vector((0.35, -0.75, 0.75))
    d = icon_view.normalized(); eye.location = centre + d * size * 4; eye.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    scene.render.engine = 'BLENDER_WORKBENCH'; scene.display.shading.light = 'STUDIO'; scene.display.shading.color_type = 'TEXTURE'
    scene.view_settings.view_transform = 'Standard'
    scene.display.shading.studiolight_intensity = 1.35 if hasattr(scene.display.shading, 'studiolight_intensity') else 1.0
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 256
    scene.render.filepath = os.path.abspath(ICON); bpy.ops.render.render(write_still=True)
    scene.render.resolution_x = scene.render.resolution_y = 128
    scene.render.filepath = os.path.abspath(ICON).replace('.png', '-128.png'); bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(eye)

if KIND == 'watch':
    # Source: ring axis +Y, screen +Z, screen width +X.  Target: ring axis +Z, screen +X.
    turn = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_4x4()
    obj.data.transform(turn)
    pts = [v.co for v in obj.data.vertices]
    centre = Vector([(min(p[i] for p in pts) + max(p[i] for p in pts)) / 2 for i in range(3)])
    outer = max(p.y for p in pts) - min(p.y for p in pts)
    # 10 cm across the wrist, slightly flatter from the back of the hand to the palm.
    k = 0.10 / outer
    obj.data.transform(Matrix.Diagonal((k * 0.88, k, k * 0.9, 1)) @ Matrix.Translation(-centre))
elif KIND == 'camera':
    pts = [v.co for v in obj.data.vertices]
    centre = Vector([(min(p[i] for p in pts) + max(p[i] for p in pts)) / 2 for i in range(3)])
    k = 0.2 / (max(p.x for p in pts) - min(p.x for p in pts))
    obj.data.transform(Matrix.Rotation(np.pi, 4, 'X') @ Matrix.Scale(k, 4) @ Matrix.Translation(-centre))
obj.data.update()
obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format='GLB', use_selection=True, export_animations=False,
                          export_image_format='JPEG', export_jpeg_quality=85, export_yup=True)
print('DONE', OUT, len(obj.data.vertices))
