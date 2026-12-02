"""Bake tapered grass and oat leaves into two cutouts for the wind-animated meadow cards.
Run with Pillow from the repo root: python tools/tex/meadow.py.
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

W, H, AA = 384, 512, 3
image = Image.new("RGBA", (2*W*AA,H*AA))
draw = ImageDraw.Draw(image)
rng = random.Random(81903)

def ribbon(curve, width, colour, edge, start=0):
    left, spine, right = [], [], []
    for i in range(23):
        t=i/22
        x,y=curve(t)
        tx,ty=curve(min(1,t+.001)) if i<22 else curve(t-.001)
        dx,dy=tx-x,ty-y
        if i==22: dx,dy=-dx,-dy
        norm=math.hypot(dx,dy) or 1
        nx,ny=-dy/norm,dx/norm
        r=width*(.82+.18*math.sin(t*math.pi))*(1-t)**.75
        left.append(((x+nx*r+start)*AA,(y+ny*r)*AA))
        right.append(((x-nx*r+start)*AA,(y-ny*r)*AA))
        spine.append(((x+start)*AA,y*AA))
    draw.polygon(left+spine[::-1],fill=colour)
    draw.polygon(spine+right[::-1],fill=edge)

for kind in range(2):
    start=kind*W
    for stem in range(34 if kind==0 else 22):
        base=rng.uniform(.16,.84)*W
        foot=H*(1+rng.uniform(.005,.075))
        tilt=rng.uniform(-.3,.3)
        height=H*rng.uniform(.28,.95 if kind==0 else .78)
        curve_x=rng.uniform(-.1,.1)*W
        leaf_width=rng.uniform(2.2,4.6)
        warm=rng.uniform(.17,.83)
        col=tuple(int(a+(b-a)*warm) for a,b in zip((128,119,77),(217,192,129)))
        lit=tuple(min(255,int(c*1.17)) for c in col)
        def blade(t):
            x=base+W*tilt*t**1.45+curve_x*math.sin(t*math.pi)
            return x,foot-height*t+.18*height*abs(tilt)*t**3
        ribbon(blade,leaf_width,lit,col,start)
    if kind==1:
        for stem in range(6):
            base=W*(.26+stem*.092)+rng.uniform(-.03,.03)*W
            tilt=rng.uniform(-.26,.26)*W
            height=H*rng.uniform(.70,.97)
            def stalk(t):
                return base+tilt*t**1.3,H*1.025-height*t
            ribbon(stalk,1.45,(192,168,104),(145,127,78),start)
            for j in range(10):
                t=.66+.031*j
                x,y=stalk(t)
                side=(-1)**j
                spread=side*(.085-.005*j)*W
                def grain(v):
                    return x+spread*v,y-H*.032*math.sin(v*math.pi)-H*.026*v
                ribbon(grain,2.0,(194,168,109),(147,124,75),start)
                gx,gy=grain(1)
                draw.line([((gx+start)*AA,gy*AA),((gx+start+side*7)*AA,(gy-9)*AA)],fill=(188,164,107),width=AA)
image.resize((2*W,H), Image.Resampling.LANCZOS).save(Path('public/tex/meadow-stems.webp'),lossless=True,method=6)
