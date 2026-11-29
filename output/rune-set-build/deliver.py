from pathlib import Path
from collections import Counter
from PIL import Image, ImageDraw,ImageFont,ImageOps,ImageColor,ImageFilter
import json, struct, io
import numpy as np
import math

root=Path("design/runas")
scratch=Path("output/rune-set-build")
might=Path("output/rune-might-build")
spec=json.loads((scratch/"spec.json").read_text())
old_manifest=json.loads((root/"rune_might/manifest.json").read_text())
resolution=1024
scale=resolution/1.47

def flatten(im,color=(225,225,225)):
    return Image.alpha_composite(Image.new("RGBA",im.size,(*color,255)),im).convert("RGB")

def glb_geometry(path):
    data=path.read_bytes()
    n=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+n])
    def blob(i):
        b=doc['bufferViews'][i]
        x=28+n+b.get("byteOffset",0)
        return data[x:x+b["byteLength"]]
    def accessor(i,num):
        a=doc["accessors"][i]
        b=a.get("byteOffset",0)
        dtype={5123:"<u2",5125:"<u4",5126:"<f4"}[a["componentType"]]
        return np.frombuffer(blob(a["bufferView"]),dtype=dtype,count=a["count"]*num,offset=b).reshape(-1,num)
    primitive=doc["meshes"][0]["primitives"][0]
    pos=accessor(primitive["attributes"]["POSITION"],3)
    uv=accessor(primitive["attributes"]["TEXCOORD_0"],2)
    idx=accessor(primitive["indices"],1).reshape(-1,3)
    points=[tuple(map(float,p)) for p in np.round(pos,6)]
    incidence=Counter()
    for tri in idx:
        poly=[points[i] for i in tri]
        assert len(set(poly))==3
        incidence.update(tuple(sorted((a,b))) for a,b in zip(poly,poly[1:]+poly[:1]))
    assert set(incidence.values())=={2},path
    assert len(doc['nodes'])==len(doc['meshes'])==len(doc['materials'])==1
    assert np.allclose(np.ptp(pos,axis=0),(1,2/math.sqrt(3),.45))
    assert np.allclose(pos.min(axis=0),-pos.max(axis=0))
    rear=pos[np.isclose(pos[:,2],-.225)]
    raised=pos[np.isclose(pos[:,2],.225)]
    assert abs(np.ptp(rear,axis=0)[0]-.85)<1e-6
    assert abs(np.ptp(raised,axis=0)[0]-.62)<1e-6
    assert 300<=len(idx)<=600 and len(data)<150000,(path,len(idx),len(data))
    assert 'emissiveTexture' in doc['materials'][0]
    for item in doc['images']:
        with Image.open(io.BytesIO(blob(item['bufferView']))) as im:
            assert im.size==(512,512)
    return pos.astype(float),uv.astype(float),idx,len(data)

def project_core(pos,uv,idx,texture,color,view,base):
    right=np.cross([0,1,0],view)
    right/=np.linalg.norm(right)
    up=np.cross(view,right)
    flat=np.stack((512+pos@right*scale,512-pos@up*scale,pos@view),axis=1)
    rgba=np.zeros((resolution,resolution,4),dtype=np.uint8)
    hit=np.zeros((resolution,resolution),dtype=np.uint8)
    depth=np.full((resolution,resolution),-1e4,dtype=np.float32)
    distance=np.maximum(2*np.abs(pos[:,0]),np.abs(pos[:,0])+np.sqrt(3)*np.abs(pos[:,1]))
    region=(pos[:,2]>=.20499)&(distance<=.77001)
    for face in idx[np.all(region[idx],axis=1)]:
        p=flat[face]
        q=uv[face]
        x0,y0=np.floor(p[:,:2].min(axis=0)).astype(int)
        x1,y1=np.ceil(p[:,:2].max(axis=0)).astype(int)+1
        u,v=p[1,:2]-p[0,:2],p[2,:2]-p[0,:2]
        det=u[0]*v[1]-v[0]*u[1]
        if abs(det)<1e-6:
            continue
        yy,xx=np.ogrid[y0+.5:y1+.5,x0+.5:x1+.5]
        sx,sy=xx-p[0,0],yy-p[0,1]
        a=(sx*v[1]-sy*v[0])/det
        b=(u[0]*sy-u[1]*sx)/det
        z=p[0,2]+a*(p[1,2]-p[0,2])+b*(p[2,2]-p[0,2])
        section=depth[y0:y1,x0:x1]
        m=(a>=-1e-7)&(b>=-1e-7)&(a+b<=1.0000001)&(z>section)
        if not m.any():
            continue
        section[m]=z[m]
        aa,bb=a[m],b[m]
        t=q[0]+aa[:,None]*(q[1]-q[0])+bb[:,None]*(q[2]-q[0])
        loc=np.clip(np.rint(t*512-.5).astype(int),0,511)
        shade=texture[loc[:,1],loc[:,0]].astype(float)
        glyph=(q[:,0]>.78).all()
        if glyph:
            face_on=np.all(pos[face,2]>.2249)
            fade=.31 if face_on else .12
            shade=shade+(255-shade)*fade
            if not face_on:
                shade*=.90
        else:
            shade=shade*.95+np.array([20,16,13])
        rgba[y0:y1,x0:x1,:3][m]=np.clip(shade,0,255).astype(np.uint8)
        rgba[y0:y1,x0:x1,3][m]=255
        hit[y0:y1,x0:x1][m]=2 if glyph else 1
    target=np.array(base)
    if abs(view[2])<1e-8:
        face_column=math.floor(512-.205*scale)
        target[:,:face_column]=0
    else:
        glyph_mask=Image.fromarray((hit==2).astype(np.uint8)*255)
        halo=np.array(glyph_mask.filter(ImageFilter.GaussianBlur(10)),dtype=float)/255
        mask=hit==1
        glow=(.15*halo[mask,None])
        crystal=rgba[:,:,:3][mask]
        rgba[:,:,:3][mask]=np.rint(crystal*(1-glow)+np.array(color)*glow).astype('uint8')
    target[hit>0]=rgba[hit>0]
    return Image.fromarray(target)

bases={label:Image.open(might/(label+".png")).convert("RGBA") for label in ('front','34','side')}
icons={'rune_might':bases['front']}
all_runes=[]
first=old_manifest["runes"][0].copy()
first['files']={k:'rune_might/'+v for k,v in first['files'].items()}
all_runes.append(first)
for item in spec:
    tag=item['id']
    folder=root/tag
    model_name='Rune_'+item['key'].capitalize()+'.glb'
    pos,uv,idx,weight=glb_geometry(folder/model_name)
    tex=np.asarray(Image.open(scratch/tag/"color.png").convert("RGB"))
    color=ImageColor.getrgb(item["hex"])
    files={'reference_model':model_name}
    for label,kind,coords in [('front','front',(0,0,5)),('34','three_quarter',(3.35,1.6,5)),('side','side',(5,0,0))]:
        vector=np.array(coords,dtype=float)
        vector/=np.linalg.norm(vector)
        art=project_core(pos,uv,idx,tex,color,vector,bases[label])
        name=f'{tag}_{label}.png'
        flatten(art).save(folder/name,optimize=True)
        files[kind]=name
        if label=='front':
            assert art.getchannel('A').tobytes()==bases['front'].getchannel('A').tobytes(),tag
            icons[tag]=art
            for size in (128,256):
                name=f'{tag}_icon_{size}.png'
                icon=art.resize((size,size),Image.Resampling.LANCZOS)
                assert icon.getchannel('A').getextrema()==(0,255)
                icon.save(folder/name,optimize=True)
                files['icon_'+str(size)]=name
    name=tag+'_meshy.md'
    text=f"""# {item['name']} · Meshy image-to-3D prompt

Regular pointy-top hexagonal rune insert, shallow hexagonal prism, flat bevelled front face, slightly narrower back, aged bronze hexagonal bezel, glowing crystal core in {item['hex']} with one large thick emblem in low relief: {item['symbol']}. Perfectly symmetrical hexagonal body, clean stylized hand-painted game asset, single closed object, no base, no spikes, no text, front view. The emblem spans at least 60% of the insert width. Make the emblem emissive and the remaining crystal darker in the same hue. Reuse the bronze bezel from Rune of Might at the same scale.

## References and export

- Generate one rune. Use {tag}_front.png as primary input, with {tag}_34.png and {tag}_side.png as shape references.
- Use +Z for the front and +Y for up, with the origin at the centre of the insert. Across flats 1.0, tip to tip 2/√3 (≈1.155), total depth 0.45.
- Front to back, use 0.02 relief, 0.08 bevel, 0.25 straight body and 0.10 rear insert. Rear width 0.85. Place the seating plane at the base of the bevel so the maximum protrusion is 0.10.
- Export {model_name}. Target 300–600 triangles, one 512 × 512 colour atlas plus a 512 × 512 emissive mask and under 150 KB. Check the profile against the supplied reference GLB after generation.
"""
    (folder/name).write_text(text,encoding="utf-8")
    files["meshy_prompt"]=name
    all_runes.append({'id':tag,'name':item['name'],'core_color_hex':item['hex'],'symbol':item['symbol'],
                      'symbol_width':.62,'triangles':len(idx),'glb_bytes':weight,'embedded_texture_resolution':[512,512],
                      'files':{k:tag+'/'+v for k,v in files.items()}})
    print(tag,len(idx),weight,flush=True)

font=lambda n,b=False:ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib.ttf' if b else 'segoeui.ttf'),n)
for gray in (False,True):
    paper=(225,225,225)
    sheet=Image.new('RGB',(1536,886),paper)
    draw=ImageDraw.Draw(sheet)
    draw.text((36,26),'Pangea Agents · Runas',font=font(36,True),fill='#242424')
    draw.text((36,76),'Vista frontal y prueba real a 48 × 48 px'+(' · escala de grises' if gray else ''),font=font(21),fill='#434343')
    for i,item in enumerate(all_runes):
        x=36+(i%5)*296
        y=118+(i//5)*369
        art=icons[item['id']]
        if gray:
            g=ImageOps.grayscale(art)
            art=Image.merge("RGBA",(g,g,g,art.getchannel("A")))
        large=art.resize((255,255),Image.Resampling.LANCZOS)
        thumb=art.resize((48,48),Image.Resampling.LANCZOS)
        sheet.paste(large,(x+19,y),large)
        draw.text((x+146,y+262),item['name'],anchor='mt',font=font(20,True),fill='#232323')
        draw.rounded_rectangle((x+100,y+293,x+192,y+355),radius=9,fill='#242424' if gray else '#17202a')
        sheet.paste(thumb,(x+122,y+300),thumb)
    sheet.save(root/('hoja-conjunto-grises.png' if gray else 'hoja-conjunto.png'),optimize=True)
manifest={'status':'design_ready','shared_geometry':old_manifest['shared_geometry'],
          'contact_sheets':{'color':'hoja-conjunto.png','grayscale':'hoja-conjunto-grises.png'},'runes':all_runes}
assert len(all_runes)==10
assert all((root/f).is_file() for item in all_runes for f in item['files'].values())
(root/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')

