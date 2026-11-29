from pathlib import Path
from math import sin,cos,sqrt
from PIL import Image, ImageDraw, ImageFont, ImageOps
import sys

scratch=Path("output/rune-might-build")
sheet=Image.new("RGB",(512,512))
emission=Image.new("RGB",(512,512))
p=sheet.load()
e=emission.load()

def blend(a,b,t):
    t=max(0,min(1,t))
    return tuple(round(x+(y-x)*t) for x,y in zip(a,b))

def patina(x,y):
    return sin(x*.048+y*.082)*.38+sin(x*.105-y*.037)*.3+sin(x*.163+y*.075)*.18+sin(x*.383-y*.173)*.06

for py in range(512):
    for px in range(512):
        grain=patina(px,py)
        if py<380 and px<390:
            x=(px-190)/290
            y=(185-py)/290
            hexdistance=max(2*abs(x),abs(x)+sqrt(3)*abs(y))
            if hexdistance<.771:
                glow=max(0,1-sqrt(x*x+y*y)*1.6)
                reflected=max(0,1-abs(y-.25)*7)*max(0,1-abs(x+.22)*3)
                faceted=(.06 if y>x*.65+.22 else 0)+(.047 if y<-.23-x*.36 else 0)
                color=blend((69,25,12),(177,77,16),.19+glow*.38+grain*.064+reflected*.25+faceted)
            else:
                if hexdistance<.795: tone=(55,36,23)
                elif hexdistance<.813: tone=(158,109,62)
                elif hexdistance<.887: tone=(117,80,46)
                elif hexdistance<.917: tone=(151,106,64)
                elif hexdistance<.959: tone=(126,85,48)
                elif hexdistance<.985: tone=(91,62,36)
                else: tone=(76,51,30)
                color=blend(tone,(207,166,102),.13+grain*.11+max(0,y)*.16)
                color=blend(color,(74,91,76),max(0,grain-.34)*.28)
        elif py<380:
            level=max(0,min(1,(320-py)/285))
            color=blend((237,109,16),(255,204,111),.24+.55*level)
            e[px,py]=(242,138,26)
        else:
            band=(py-386)/112
            color=blend((72,48,32),(153,105,60),.18+.33*band+grain*.12)
            if 421<=py<=424 or 465<=py<=468:
                color=blend(color,(42,31,26),.53)
            elif 425<=py<=426 or 469<=py<=471:
                color=blend(color,(200,151,96),.40)
            color=blend(color,(78,92,72),max(0,grain-.41)*.23)
        p[px,py]=color
sheet.quantize(colors=128,dither=Image.Dither.NONE).save(scratch/"Rune_Might_Color.png",optimize=True)
emission.save(scratch/"Rune_Might_Emissive.png",optimize=True)

