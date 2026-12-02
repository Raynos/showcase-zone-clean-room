"""Draw four highland meadow plants at their in-game scale. Run with uv run --with pillow --with numpy."""
import math
import random
import os
from grass_impostors import GrassStudy
from pathlib import Path
from PIL import Image, ImageDraw

W, H, AA = 384, 512, 3
rng = random.Random(81903)
dest = Path(__file__).resolve().parents[2] / "public/tex"


def quadratic(a, b, c, t):
    v = 1-t
    return (v*v*a[0] + 2*v*t*b[0] + t*t*c[0], v*v*a[1] + 2*v*t*b[1] + t*t*c[1])


def pigment(dark, light, amount):
    return tuple(round(a + (b-a)*amount) for a,b in zip(dark,light))


def pixels(points):
    return [(round(x*AA),round(y*AA)) for x,y in points]


def leaf(draw, a, b, c, width, color, flat=False):
    """Folded blade with a central ridge, a broad lower third and a drawn-out tip."""
    left, mid, right = [], [], []
    for i in range(17):
        t = i/16
        x,y = quadratic(a,b,c,t)
        dx = (1-t)*(b[0]-a[0]) + t*(c[0]-b[0])
        dy = (1-t)*(b[1]-a[1]) + t*(c[1]-b[1])
        half = width*(.41+.59*math.sin((.13+.87*t)*math.pi))*(1-t)**.65/max(.01,math.hypot(dx,dy))
        left.append((x-dy*half,y+dx*half))
        right.append((x+dy*half,y-dx*half))
        mid.append((x+.22*dy*half,y-.22*dx*half))
    draw.polygon(pixels(left+mid[::-1]),fill=pigment(color,(252,240,195),.15))
    draw.polygon(pixels(mid+right[::-1]),fill=color if flat else pigment(color,(73,66,37),.16))


def stalk(draw, a,b,c,width,color):
    draw.line(pixels([quadratic(a,b,c,i/16) for i in range(17)]), fill=color, width=max(1,round(width*AA)))


def fescue(draw, n, tall, dry, base):
    # Individual plants share a loose crown at the soil rather than a row of evenly spaced blades.
    for _ in range(n):
        x = base + rng.gauss(0,16)
        span = rng.uniform(-min(x-9,126),min(W-9-x,128))
        y = H + rng.uniform(-2,17)
        length = rng.uniform(.32,1)*tall
        droop = (.20+.48*abs(span)/128)*length
        end = (x+span*.98, y-length+droop*.44)
        elbow = (x+span*.22,y-length-droop)
        color = pigment((102,116,67) if not dry else (131,116,70),
                        (199,190,121) if not dry else (229,199,136),rng.random())
        leaf(draw,(x,y),elbow,end,rng.uniform(2.4,4.8),color)


def barley(draw, x, length, lean):
    root=(x,H+5)
    bend=(x+lean*.25,H-length*.65)
    tip=(x+lean,H-length)
    stalk(draw,root,bend,tip,2.2,(155,144,83))
    for sign,t in [(-1,.27),(1,.46)]:
        X,Y=quadratic(root,bend,tip,t)
        leaf(draw,(X,Y),(X+sign*14,Y-53),(X+sign*47,Y-65),4.1,(172,159,94))
    # Opposing spikelets lie along the rachis. A long awn springs from each husk.
    for j in range(10):
        t=.80+j*.021
        X,Y=quadratic(root,bend,tip,t)
        for sign in (-1,1):
            spread=sign*(4+5*math.sin(j*math.pi/11))
            head=(X+spread,Y-11)
            leaf(draw,(X,Y+2),(X+spread*.95,Y-2),head,2.5,(201,176+j,110),True)
            stalk(draw,head,(head[0]+spread*.52,head[1]-7),(head[0]+spread*.8,head[1]-19+j*.4),.8,(202,182,125))


def wild_oat(draw,x,length,lean):
    base=(x,H+3)
    bend=(x+lean*.14,H-length*.78)
    top=(x+lean,H-length)
    stalk(draw,base,bend,top,1.8,(154,147,96))
    for j in range(5):
        at=.69+.065*j
        X,Y=quadratic(base,bend,top,at)
        for sign in (-1,1):
            span=sign*rng.uniform(18,39)*(1-j*.12)
            end=(X+span,Y+rng.uniform(-9,4))
            stalk(draw,(X,Y),(X+span*.64,Y-23+j*2),end,1.1,(174,157,100))
            tip=(end[0]+span*.18,end[1]+rng.uniform(8,16))
            leaf(draw,end,(end[0]+span*.28,end[1]+7),tip,2.15,(205,183,124),True)
            stalk(draw,tip,(tip[0]+span*.08,tip[1]+2),(tip[0]+span*.12,tip[1]+8),.75,(197,179,126))


def flower(draw,x,y,size):
    for j in range(11):
        t=2*math.pi*j/11
        dx,dy=math.cos(t),math.sin(t)*.62
        end=(x+dx*size,y+dy*size)
        leaf(draw,(x,y),(x+dx*size*.52-dy,y+dy*size*.52),end,size*.17,(221,213,177),True)
    draw.ellipse(pixels([(x-size*.25,y-size*.18),(x+size*.25,y+size*.18)]),fill=(218,171,74))


def flowering_stem(draw,x,height):
    tip=(x+rng.uniform(-25,25),H-height)
    root=(x,H+5)
    bend=(x+rng.uniform(-14,14),H-height*.64)
    stalk(draw,root,bend,tip,2.3,(122,133,70))
    flower(draw,*tip,rng.uniform(7,11))
    for j,t in enumerate((.26,.41,.53,.65,.75)):
        X,Y=quadratic(root,bend,tip,t)
        sign=(-1)**j
        span=sign*rng.uniform(19,45)
        end=(X+span,Y-rng.uniform(21,36))
        if j>=3:
            stalk(draw,(X,Y),(X+span*.75,Y-7),end,1.55,(126,134,73))
            flower(draw,*end,rng.uniform(5,9))
        else:
            leaf(draw,(X,Y),(X+span*.46,Y-2),end,3,(128,142,79))
            for k in range(1,5):
                u=k/6
                lx,ly=quadratic((X,Y),(X+span*.46,Y-2),end,u)
                leaf(draw,(lx,ly),(lx+span*.15,ly-9),(lx+span*.13,ly-15),1.65,(136,146,81))


atlas=Image.new("RGBA",(4*W,2*H))
study=GrassStudy(os.environ.get("HIGHLAND_GRASS_CACHE",Path.home()/".cache"/"highland-grass"))
# Each column keeps its ecological role in both rows. Half the clumps take the
# other profile rather than repeating a single cutout all along the roadside.
for column, variants in [(0,[("mid_c",.72,.88),("large_c",2.46,.93)]),
                         (2,[("small_a",1.90,.55),("large_a",-.61,.68)])]:
    for row,(model,yaw,dryness) in enumerate(variants):
        atlas.paste(study.paint(model,yaw,dryness,(W,H)),(column*W,row*H))

for row in range(2):
    for kind in (1,3):
        rng.seed(81903+73*row+37*kind)
        cell=Image.new("RGBA",(W*AA,H*AA))
        draw=ImageDraw.Draw(cell)
        for x in (112,211,270):
            fescue(draw,6,238,kind==1,x)
        if kind==1:
            for x,h,lean in [(112,369,-24),(232,403,48)]:
                barley(draw,x,h,lean)
            for x,h,lean in [(73,304,-8),(145,420,-34),(187,440,23),(277,335,21)]:
                wild_oat(draw,x,h,lean)
        else:
            for x,h in [(94,260),(130,325),(181,396),(208,310),(259,365),(294,248)]:
                flowering_stem(draw,x,h)
        atlas.paste(cell.resize((W,H),Image.Resampling.LANCZOS),(kind*W,row*H))
atlas.save(dest/'meadow-stems.webp',quality=88,method=6,exact=True)
# Match boot-paint.py so rebuilding the meadow and rebuilding all first-paint
# maps produce the same 384-pixel preview from the shipping atlas.
with Image.open(dest/'meadow-stems.webp') as preview:
    preview.thumbnail((384,384),Image.Resampling.LANCZOS)
    preview.save(dest/'preview/meadow-stems.webp',quality=78,method=6,exact=True)
