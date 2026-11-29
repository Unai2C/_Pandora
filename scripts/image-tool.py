# Resizes an image with Blender and saves it as PNG or JPEG (by the output extension).
#   blender -b --python scripts/image-tool.py -- <in> <out> <max_side_px> [jpeg_quality]
import bpy, sys
args = sys.argv[sys.argv.index('--') + 1:]
src, dst, side = args[0], args[1], int(args[2])
quality = int(args[3]) if len(args) > 3 else 85
img = bpy.data.images.load(src)
w, h = img.size
k = min(1.0, side / max(w, h))
if k < 1.0: img.scale(max(1, round(w * k)), max(1, round(h * k)))
scene = bpy.context.scene
jpeg = dst.lower().endswith('.jpg') or dst.lower().endswith('.jpeg')
scene.render.image_settings.file_format = 'JPEG' if jpeg else 'PNG'
scene.render.image_settings.quality = quality
scene.render.image_settings.color_mode = 'RGB' if jpeg else 'RGBA'
img.save_render(dst, scene=scene)
print('DONE', dst, img.size[0], img.size[1])
