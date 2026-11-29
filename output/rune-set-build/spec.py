from pathlib import Path
from math import sin,cos,pi,sqrt
from PIL import Image,ImageColor
import numpy as np
import json

scratch=Path("output/rune-set-build")
out=Path("design/runas")
shell=Image.open("output/rune-might-build/Rune_Might_Color.png").convert("RGB")
grid_y,grid_x=np.mgrid[:512,:512]
x=(grid_x-190)/290
y=(185-grid_y)/290
hex_dist=np.maximum(2*abs(x),abs(x)+sqrt(3)*abs(y))
crystal=(grid_y<380)&(grid_x<390)&(hex_dist<.771)
light=.19+np.maximum(0,1-np.sqrt(x*x+y*y)*1.6)*.38
light+=np.maximum(0,1-abs(y-.25)*7)*np.maximum(0,1-abs(x+.22)*3)*.25
light+=np.where(y>x*.65+.22,.06,0)+np.where(y<-.23-x*.36,.047,0)
light+=.064*(np.sin(grid_x*.048+grid_y*.082)*.38+np.sin(grid_x*.105-grid_y*.037)*.3+np.sin(grid_x*.163+grid_y*.075)*.18)

def ellipse(cx,cy,rx,ry,n,start=0,turn=2*pi):
    closed=abs(turn-2*pi)<1e-9
    return [(cx+rx*cos(start+turn*i/(n if closed else n-1)),cy+ry*sin(start+turn*i/(n if closed else n-1))) for i in range(n)]

def shift(poly,dx,dy):
    return [(x+dx,y+dy) for x,y in poly]

def fit(loops):
    pts=[p for loop in loops for p in loop]
    left,right=min(x for x,y in pts),max(x for x,y in pts)
    bottom,top=min(y for x,y in pts),max(y for x,y in pts)
    k=.62/(right-left)
    xy=[[(k*(x-(left+right)/2),k*(y-(top+bottom)/2)) for x,y in loop] for loop in loops]
    ceiling=min((.748-abs(x))/(sqrt(3)*abs(y)) for loop in xy for x,y in loop if abs(y)>1e-7)
    return [[(x,y*min(1,ceiling)) for x,y in loop] for loop in xy]

def spiral():
    theta0=pi*.52
    end=theta0+3*pi
    def edge(offset):
        return [((.29-.214*i/28+offset)*cos(theta0+(end-theta0)*i/28),
                 (.29-.214*i/28+offset)*sin(theta0+(end-theta0)*i/28)) for i in range(29)]
    return edge(.041)+edge(-.041)[::-1]

ward=[(-.31,.192),(-.18,.275),(0,.339),(.18,.275),(.31,.192),(.29,-.055),(.235,-.167),(.124,-.261),(0,-.353),(-.124,-.261),(-.235,-.167),(-.29,-.055)]
ward_cut=[(-.039,.223),(.039,.223),(.039,-.225),(0,-.267),(-.039,-.225)]
harvest=[(-.034,-.34),(-.041,-.108),(-.145,-.084),(-.244,-.036),(-.307,.048),(-.328,.154),(-.232,.15),(-.133,.115),(-.073,.047),(-.032,-.008),(-.014,.109),(.025,.216),(.099,.287),(.207,.325),(.299,.346),(.286,.242),(.247,.139),(.18,.07),(.093,.028),(.044,.013),(.043,-.34)]
chevron=[(-.145,.21),(-.035,.21),(.145,0),(-.035,-.21),(-.145,-.21),(.023,0)]
heart=[(0,.205),(.075,.281),(.171,.302),(.252,.269),(.301,.206),(.324,.111),(.297,.025),(.229,-.059),(.119,-.167),(0,-.280),(-.119,-.167),(-.229,-.059),(-.297,.025),(-.324,.111),(-.301,.206),(-.252,.269),(-.171,.302),(-.075,.281)]
cross=[(-.043,.164),(.043,.164),(.043,.069),(.138,.069),(.138,-.017),(.043,-.017),(.043,-.112),(-.043,-.112),(-.043,-.017),(-.138,-.017),(-.138,.069),(-.043,.069)]
eye=[(-.333,0),(-.278,.080),(-.184,.147),(-.092,.183),(0,.201),(.092,.183),(.184,.147),(.278,.080),(.333,0),(.278,-.080),(.184,-.147),(.092,-.183),(0,-.201),(-.092,-.183),(-.184,-.147),(-.278,-.080)]
eye_cut=[(-.235,0),(-.158,.063),(-.078,.103),(0,.116),(.078,.103),(.158,.063),(.235,0),(.158,-.063),(.078,-.103),(0,-.116),(-.078,-.103),(-.158,-.063)]
star=[(0,.385),(.098,.102),(.326,0),(.098,-.102),(0,-.385),(-.098,-.102),(-.326,0),(-.098,.102)]
horseshoe=[(-.31,-.205)]+ellipse(0,0,.31,.29,15,pi,-pi)+[(.31,-.205),(.161,-.205)]+ellipse(0,0,.161,.15,13,0,pi)+[(-.161,-.205)]
# The rear link stops under the front one to give an over-under reading at icon size.
link=[(-.335,.045),(-.26,.180),(-.163,.226),(-.061,.207),(.025,.156),(.07,.1),(.021,.023),(-.094,.111),(-.169,.128),(-.215,.101),(-.251,.041),(-.245,-.022),(-.2,-.076),(-.13,-.096),(-.029,-.068),(.023,-.029),(.076,-.098),(.018,-.157),(-.115,-.202),(-.222,-.18),(-.297,-.116),(-.338,-.036)]
link2=[(-x,-y) for x,y in link]
def chain_angle(poly):
    a=pi/5.5
    return [(x*cos(a)-.68*y*sin(a),x*sin(a)+.68*y*cos(a)) for x,y in poly]
entries=[
 ("ward","Rune of Ward","B45AD9","a shield with a recessed vertical centre line",[ward,ward_cut]),
 ("harvest","Rune of Harvest","3FE0A0","a two-leaf sprout with a thick stem",[harvest]),
 ("swiftness","Rune of Swiftness","8FE8FF","two bold chevrons pointing right",[shift(chevron,-.172,0),shift(chevron,.172,0)]),
 ("vitality","Rune of Vitality","E0394A","a heart with a recessed cross cutout",[heart,cross]),
 ("renewal","Rune of Renewal","1FB8A8","a thick, one-and-a-half-turn spiral",[spiral()]),
 ("insight","Rune of Insight","5B6CF0","an almond-shaped eye with a round pupil",[eye,eye_cut,ellipse(0,0,.070,.070,12)]),
 ("fortune","Rune of Fortune","FFC933","a four-pointed star",[star]),
 ("reach","Rune of Reach","C9E44A","a horseshoe magnet opening downward",[horseshoe]),
 ("bracelet","Rune of the Bracelet","F0429A","two interlaced chain links",[chain_angle(shift(link,-.078,0)),chain_angle(shift(link2,.078,0))])
]
spec=[]
for key,name,color,symbol,polys in entries:
    tag="rune_"+key
    dest=scratch/tag
    dest.mkdir(parents=True,exist_ok=True)
    (out/tag).mkdir(exist_ok=True)
    rgb=np.array(ImageColor.getrgb("#"+color),dtype=float)
    core=np.clip(17+rgb*(.24+.39*light[...,None]),0,255)
    glyph=np.clip(rgb+(255-rgb)*(.18+.32*np.clip((320-grid_y)/285,0,1)[...,None]),0,255)
    original=np.array(shell)
    alpha_patch=(grid_y<380)&(grid_x>=390)
    remap=original.copy()
    remap[crystal]=np.rint(core[crystal]).astype('uint8')
    remap[alpha_patch]=np.rint(glyph[alpha_patch]).astype('uint8')
    # Preserve the approved bronze pixels byte-for-byte. Quantize only the replacement areas.
    reduced=np.array(Image.fromarray(remap).quantize(160,dither=Image.Dither.NONE).convert('RGB'))
    remap[crystal|alpha_patch]=reduced[crystal|alpha_patch]
    Image.fromarray(remap).save(dest/"color.png",optimize=True)
    em=np.zeros((512,512,3),dtype='uint8')
    em[alpha_patch]=rgb.astype('uint8')
    Image.fromarray(em).save(dest/"emissive.png",optimize=True)
    loops=fit(polys)
    spec.append(dict(key=key,id=tag,name=name,hex="#"+color,symbol=symbol,loops=loops))
(scratch/"spec.json").write_text(json.dumps(spec),encoding="utf-8")

