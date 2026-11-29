import hashlib
import json
import math
import struct
from pathlib import Path
import numpy as np
from PIL import Image

root=Path("design/runas")
manifest=json.loads((root/"manifest.json").read_text())
assert len(manifest["runes"])==10
expected=None
for item in manifest["runes"]:
    files=item["files"]
    model=root/files["reference_model"]
    file=model.read_bytes()
    n=struct.unpack_from("<I",file,12)[0]
    doc=json.loads(file[20:20+n])
    prim=doc["meshes"][0]["primitives"][0]
    ac=doc["accessors"][prim["attributes"]["POSITION"]]
    view=doc["bufferViews"][ac["bufferView"]]
    pos=np.frombuffer(file,dtype="<f4",count=ac["count"]*3,offset=28+n+view.get("byteOffset",0)+ac.get("byteOffset",0)).reshape(-1,3)
    x,y,z=pos.T
    outer=np.maximum(2*abs(x),abs(x)+math.sqrt(3)*abs(y))
    same_geometry=frozenset(tuple(p) for p in np.round(pos[(z<.2049)|(outer>=.76999)],6))
    if expected is None:
        expected=same_geometry
    assert same_geometry==expected,item["id"]
    assert len(file)==item["glb_bytes"]
    assert doc["accessors"][prim["indices"]]["count"]//3==item["triangles"]
    for k,size in [('front',1024),('three_quarter',1024),('side',1024),('icon_128',128),('icon_256',256)]:
        with Image.open(root/files[k]) as image:
            assert image.size==(size,size) and image.format=="PNG"
            if k.startswith("icon"):
                assert image.mode=="RGBA"
    assert (root/files["meshy_prompt"]).is_file()
print("Ten runes have matching bezel and seating vertices; all 50 reference and icon PNG dimensions verified.")

color=Image.open(root/manifest["contact_sheets"]["color"]).convert("RGB")
gray=Image.open(root/manifest["contact_sheets"]["grayscale"]).convert("RGB")
preview=Image.new("RGB",(1536,1792),"#c9c3bb")
preview.paste(color,(0,0))
preview.paste(gray,(0,906))
preview.save("output/rune-set-preview-delivery/Pangea-Agents-Runas.png",optimize=True)

