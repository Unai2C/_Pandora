import io, json, struct, math
from collections import Counter
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
scratch=Path('output/rune-might-build')
out=Path('design/runas/rune_might')
binary=(out/'Rune_Might.glb').read_bytes()
n=struct.unpack_from('<I',binary,12)[0]
doc=json.loads(binary[20:20+n])
def buffer_view(i):
    v=doc['bufferViews'][i]
    a=28+n+v.get('byteOffset',0)
    return binary[a:a+v['byteLength']]
def read(i):
    a=doc['accessors'][i]
    f={5123:'H',5125:'I',5126:'fff'}[a['componentType']]
    b=a.get('byteOffset',0)
    return list(struct.iter_unpack('<'+f,buffer_view(a['bufferView'])[b:b+a['count']*struct.calcsize('<'+f)]))
part=doc['meshes'][0]['primitives'][0]
verts=read(part['attributes']['POSITION'])
ids=[i for i, in read(part['indices'])]
assert 300<=len(ids)//3<=600 and len(binary)<150000
assert len(doc['nodes'])==len(doc['meshes'])==len(doc['materials'])==1
for values,target in zip(zip(*verts),(1,2/math.sqrt(3),.45)):
    assert abs(max(values)-min(values)-target)<1e-6 and abs(min(values)+max(values))<1e-6
assert {.225,-.225,.205,.125,-.125}<={round(v[2],5) for v in verts}
for z,width in ((.225,.62),(-.225,.85)):
    xs=[v[0] for v in verts if round(v[2],5)==z]
    assert abs(max(xs)-min(xs)-width)<1e-6
points=[tuple(round(c,6) for c in p) for p in verts]
edges=Counter()
for j in range(0,len(ids),3):
    face=[points[k] for k in ids[j:j+3]]
    assert len(set(face))==3
    edges.update(tuple(sorted((a,b))) for a,b in zip(face,face[1:]+face[:1]))
assert set(edges.values())=={2}
assert 'emissiveTexture' in doc['materials'][0]
for embedded in doc['images']:
    with Image.open(io.BytesIO(buffer_view(embedded['bufferView']))) as im:
        assert im.size==(512,512)

def flatten(im):
    bg=Image.new('RGBA',im.size,(225,225,225,255))
    return Image.alpha_composite(bg,im).convert("RGB")
for label in ('front','34','side'):
    with Image.open(scratch/(label+".png")) as raw:
        assert raw.size==(1024,1024) and raw.mode=="RGBA"
        flatten(raw).save(out/('rune_might_'+label+'.png'),optimize=True)

with Image.open(scratch/'front.png') as raw:
    for size in (256,128):
        icon=raw.resize((size,size),Image.Resampling.LANCZOS)
        icon.save(out/f'rune_might_icon_{size}.png',optimize=True)
        assert icon.getchannel('A').getextrema()==(0,255)
    small=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',19)
    title=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',26)
    grey=ImageOps.grayscale(raw.convert("RGB"))
    for greyscale in (False,True):
        sheet=Image.new("RGB",(716,410),"#e1e1e1")
        draw=ImageDraw.Draw(sheet)
        draw.text((30,20),"Rune of Might",fill="#191919",font=title)
        draw.text((30,67),"Vista frontal",fill="#353535",font=small)
        draw.text((392,67),"Tamaño en inventario",fill="#353535",font=small)
        source=Image.merge("RGBA",(grey,grey,grey,raw.getchannel('A'))) if greyscale else raw
        front=source.resize((310,310),Image.Resampling.LANCZOS)
        tile=source.resize((48,48),Image.Resampling.LANCZOS)
        sheet.paste(flatten(front),(26,93))
        draw.rectangle((397,108,492,203),fill="#17202a" if not greyscale else "#1b1b1b")
        sheet.paste(tile,(421,132),tile)
        sheet.paste(flatten(tile),(536,132))
        for x in (404,528):
            draw.text((x,226),"48 × 48 px",fill="#353535",font=small)
        sheet.save(out/('prueba-legibilidad-grises.png' if greyscale else 'prueba-legibilidad.png'),optimize=True)

prompt="""# Rune of Might · Meshy image-to-3D prompt

Regular pointy-top hexagonal rune insert, shallow hexagonal prism, flat bevelled front face, slightly narrower back, aged bronze hexagonal bezel, glowing orange (#F28A1A) crystal core with one large thick vertical lightning-bolt emblem in low relief, perfectly symmetrical body, clean stylized hand-painted game asset, single closed object, no base, no spikes, no text, front view. Match the uploaded front, three-quarter and side references. The bolt spans at least 60% of the insert width. Keep the inset darker burnt orange and the bolt emissive. The relief rises 0.02 units above the flat face and stays inside the hexagonal outline.

## Reference images and finish

- Generate one rune. Use rune_might_front.png as the main input and the other two views as shape references.
- Use X for width, Y for height and +Z for the front. Set the origin at the centre of the full insert. Width across flats 1.0. Height tip to tip 2/√3 (≈1.155). Overall depth 0.45.
- From frontmost to backmost, use 0.02 for the low relief, 0.08 for the bevel, 0.25 for the straight main body and 0.10 for the rear insert (0.85 across flats). Place the seating plane at the base of the bevel for a maximum protrusion of 0.10.
- Export Rune_Might.glb. Target 300–600 triangles, one 512 × 512 colour atlas plus a 512 × 512 emissive mask and less than 150 KB. Confirm the profile dimensions after generation against the supplied reference GLB.
"""
(out/'rune_might_meshy.md').write_text(prompt,encoding='utf-8')
manifest={
 'status':'prototype_for_approval',
 'shared_geometry':{'outline':'regular pointy-top hexagon','width_across_flats':1,'tip_to_tip_height':2/math.sqrt(3),
 'depth':.45,'front_bevel_depth':.08,'front_relief_depth':.02,'straight_body_depth':.25,'rear_insert_depth':.10,
 'rear_insert_width':.85,'max_protrusion_from_seating_plane':.10,'origin':'center of bounding dimensions',
 'front_axis':'+Z','up_axis':'+Y'},
 'runes':[{'id':'rune_might','name':'Rune of Might','core_color_hex':'#F28A1A',
 'symbol':'Large thick vertical lightning bolt in low relief','symbol_width':.62,
 'triangles':len(ids)//3,'glb_bytes':len(binary),'embedded_texture_resolution':[512,512],
 'files':{'front':'rune_might_front.png','three_quarter':'rune_might_34.png','side':'rune_might_side.png',
 'meshy_prompt':'rune_might_meshy.md','icon_256':'rune_might_icon_256.png','icon_128':'rune_might_icon_128.png',
 'reference_model':'Rune_Might.glb','legibility':'prueba-legibilidad.png','legibility_greyscale':'prueba-legibilidad-grises.png'}}]
}
assert all((out/name).is_file() for name in manifest['runes'][0]['files'].values())
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f"Checked geometry, maps, icons and {len(ids)//3} triangles, GLB {len(binary)} bytes")

