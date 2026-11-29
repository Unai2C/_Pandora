# Procedural PLACEHOLDER for the Zeno Cell pickup (replace with the Meshy model when it exists; keep the file name).
#   blender -b --python scripts/make-zeno-cell.py -- assets/scene/modelos/piezas/Zeno_Cell.glb
# A dark violet capsule with two orange rings and a glowing cyan core, 0.35 m tall, origin at the centre of its base.
import bpy, sys, math
out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, color, emission=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = color
    b.inputs['Metallic'].default_value = 0.6; b.inputs['Roughness'].default_value = 0.35
    if emission:
        b.inputs['Emission Color'].default_value = color; b.inputs['Emission Strength'].default_value = emission
    return m
parts = []
def add(op, name, material, **kw):
    op(**kw); o = bpy.context.active_object; o.name = name; o.data.materials.append(material); parts.append(o); return o
violet, orange, core = mat('Zeno_Violet', (0.16, 0.08, 0.32, 1)), mat('Zeno_Orange', (0.95, 0.45, 0.1, 1)), mat('Zeno_Core', (0.2, 0.95, 1.0, 1), 4.0)
H = 0.35
add(bpy.ops.mesh.primitive_cylinder_add, 'Body', violet, vertices=12, radius=0.085, depth=H * 0.8, location=(0, 0, H * 0.5))
add(bpy.ops.mesh.primitive_uv_sphere_add, 'CapTop', violet, segments=12, ring_count=6, radius=0.085, location=(0, 0, H * 0.9))
add(bpy.ops.mesh.primitive_uv_sphere_add, 'CapBottom', violet, segments=12, ring_count=6, radius=0.085, location=(0, 0, H * 0.1))
for i, z in enumerate((0.28, 0.72)):
    add(bpy.ops.mesh.primitive_torus_add, f'Ring{i}', orange, major_radius=0.09, minor_radius=0.012, major_segments=16, minor_segments=6, location=(0, 0, H * z))
add(bpy.ops.mesh.primitive_uv_sphere_add, 'Core', core, segments=12, ring_count=8, radius=0.045, location=(0, 0, H * 0.5))
for o in parts: o.select_set(True)
bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=False, export_animations=False)
print('DONE', out)
