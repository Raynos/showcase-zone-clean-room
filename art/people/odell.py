"""A tailored yard coat and cloth flat cap on the articulated townsfolk skeleton."""
import math
import bpy
from pathlib import Path
from lib.kit import Model, PI
from people import base as B, folk, complexion
from lib.kit import SLOTS
import numpy as np

TEX=1024


def yard_coat(m):
    m.on('chest')
    B.cloth(m,'top',2.0)
    # Open coat fronts meet at the fastened waist and break outward at the lapels.
    sections=[(-.32,.184,.139,.078),(-.23,.19,.14,.042),(-.12,.178,.139,.012),
              (.00,.201,.15,.011),(.10,.221,.165,.041),(.17,.229,.16,.070),
              (.215,.193,.134,.102),(.252,.12,.097,.077)]
    rows=[]
    for y,rx,rz,gap in sections:
        start=math.asin(gap/rx)
        row=[]
        for j in range(33):
            angle=start+(2*PI-2*start)*j/32
            fold=(.0035+.004*max(0,-4*y))*math.sin(9*angle+.8*y)
            row.append(((rx+fold)*math.sin(angle),y,(rz+fold)*math.cos(angle)+.008))
        rows.append(row)
    B.grid(m,rows,(0,0,0))
    # The shirt front is a set-in panel behind the lapel opening. It shares both edge curves.
    B.cloth(m,'cloth2',1.8)
    bib=[]
    for row in rows:
        r,l=row[0],row[-1]
        bib.append([(l[0],l[1],l[2]-.003),(0,r[1],r[2]+.003),(r[0],r[1],r[2]-.003)])
    B.grid(m,bib,(0,0,0))
    def front(x,y):
        levels=[row[0] for row in sections]
        rx=np.interp(y,levels,[row[1] for row in sections])
        rz=np.interp(y,levels,[row[2] for row in sections])
        return rz*math.sqrt(max(0,1-(x/rx)**2))+.017
    B.cloth(m,'top2',2)
    for side in [-1,1]:
        # Faced lapel is a sewn fold of the coat front.
        lp=[(.012,-.012),(.041,.108),(.10,.248),(.139,.218),(.115,.183),(.135,.17)]
        verts=[(side*x,y,front(x,y)) for x,y in lp]
        m.mesh(verts,[tuple(range(len(verts))) if side<0 else tuple(reversed(range(len(verts))))],recalc=False)
        B.cloth(m,'top',1.5)
        folk.slab(m,[side*.123-.044,side*.123,side*.123+.044],[-.118,-.105,-.09],.031)
        B.cloth(m,'top2',1.4)
    for y in [-.16,-.077,.010]:
        m.fixed(0x493e32,surf='leather',metal=.04,rough=.59,texel=1.1)
        m.cyl(.010,.010,.007,10,at=(.022,y,front(.022,y)),rot=(PI/2,0,0))
    # A narrow rolled collar follows the neck; the shirt underneath is visible in the V.
    B.cloth(m,'top2',1.5)
    B.stand_collar(m,'cloth2',1.4)
    for k in (-1,1):
        collar=[(.009,.221),(.047,.252),(.086,.237),(.059,.181)]
        points=[(k*x,y,front(x,y)+.009) for x,y in collar]
        m.mesh(points,[tuple(range(4)) if k>0 else (3,2,1,0)],recalc=False)


def flat_cap(m):
    m.on('head')
    B.cloth(m,'top2',2.3)
    rows=[]
    for y,rx,rz,cz in [(.053,.147,.154,-.002),(.068,.153,.168,.002),(.095,.152,.181,.003),
                        (.125,.127,.153,-.016),(.153,.075,.115,-.038),(.156,.012,.020,-.050)]:
        ring=[]
        for j in range(32):
            a=2*PI*j/32
            ring.append((rx*math.sin(a),B.HC+y+.020*max(0,(y-.06)/.11)-.026*max(0,math.cos(a))**2,cz+rz*math.cos(a)))
        rows.append(ring)
    m.loft(rows,close_start=False)
    B.cloth(m,'top2',1.3)
    peak=[]
    for i in range(15):
        a=(i/14-.5)*1.86;x=math.sin(a);c=math.cos(a)
        back=(.148*x,B.HC+.050-.017*abs(x),.157*c)
        front=(.158*x,B.HC+.044-.021*abs(x),.193*c)
        peak.append([back,front,(front[0],front[1]-.006,front[2]),(back[0],back[1]-.006,back[2])])
    m.loft(peak)


def make():
    m=Model('odell')
    B.skeleton(m)
    B.pelvis(m);B.legs(m);B.belt(m)
    B.neck(m)
    B.arms(m,sleeve='top',fore='top',seg=16,cuff=False,texel=1.8)
    B.hands(m,'skin',seg=7)
    B.boots(m,'boots',cuff=('leather',),strap=True)
    B.head(m);B.eyes(m)
    yard_coat(m);flat_cap(m)
    return B.remember(m)


def post(rgba,gb,cover):
    out=complexion.paint(B.face_post(B.people_post(rgba,gb,cover),gb,cover),gb,cover,'odell')
    # Shallow drape from each shoulder towards the placket, plus the broken twill of the wool.
    x,y,z=np.moveaxis(gb['pos'],2,0)
    ids=np.rint(gb['ids'][...,1])
    wool=cover & ((ids==SLOTS.index('top'))|(ids==SLOTS.index('top2')))
    h=y-B.Y_CHEST
    crease=.020*np.sin(88*h+48*np.abs(x)+2.2*np.sin(23*x+12*h))
    crease+=.011*np.sin(133*z+37*y+3*np.cos(x*17))
    twill=np.sin(1600*(x+.45*z)+880*h)*np.cos(750*h-1050*z)
    out[...,:3][wool]*=(.96+crease+.034*twill)[wool,None]
    # Register the photographed wool and linen to the finished cut. They remain independently lit.
    study=bpy.data.images.load(str(Path(__file__).parent/'paint'/'wardrobe.webp'))
    w,hp=study.size
    pixels=np.empty(w*hp*4,dtype=np.float32)
    study.pixels.foreach_get(pixels)
    bpy.data.images.remove(study)
    tile=pixels.reshape(hp,w,4)[::-1,:w//2,:3]
    panel=cover & ((ids==SLOTS.index('cloth2'))|wool) & (y>.82)&(y<1.445)
    xx=x[panel]; yy=y[panel]; zz=z[panel]
    linen=ids[panel]==SLOTS.index('cloth2')
    side=np.sign(xx)
    # Stay on the coat side of the lapel and carry the same nap around the back.
    v=np.clip((1.437-yy)/.594,.045,.96)
    u=np.clip(.50+xx*1.22,.13,.87)
    opening=np.interp(v,[0,.10,.19,.31,.60,1],[.09,.075,.05,.015,.007,.004])
    u=.50+side*np.maximum(np.abs(u-.50),opening+.015)
    u=np.where(zz<.0,.25+.065*np.sin(xx*12+zz*15),u)
    u=np.where(linen,.50+xx*.58,u); v=np.where(linen,np.clip((1.435-yy)*.72+.045,.045,.29),v)
    sample=tile[(v*(hp-1)).astype(int),(u*(w//2-1)).astype(int)]
    # Normalize against fabric from this same decoded study. The bake is already sRGB.
    jac=tile[int(.49*hp):int(.61*hp),int(.63*w/2):int(.74*w/2)]
    shirt=tile[int(.13*hp):int(.17*hp),int(.486*w/2):int(.511*w/2)]
    ref=np.where(linen[:,None],np.median(shirt,axis=(0,1)),np.median(jac,axis=(0,1)))
    shade=np.clip(sample/np.maximum(.005,ref),.14,2.0)**.48
    out[...,:3][panel]=np.clip(out[...,:3][panel]*shade*.81,.045,1.)
    return out
