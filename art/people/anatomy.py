"""Fit the CC0 MakeHuman head to the cast skeleton and weight its actual lip and eyelid loops."""
import math
from pathlib import Path
import numpy as np
from people import head as H

# Shared registration points in the artist's source mesh and the game's head-centred bind frame.
HEIGHTS = (5.92,6.16,6.61,6.84,7.284,7.48,8.02,8.491)
BIND = (-0.210,H.Y_BOT,H.Y_MOUTH,-0.065,H.EYE[1],0.025,0.109,H.Y_TOP)
EYE_X=0.308*0.175
EYE_Z=(1.246-0.56)*0.170
EYE_RADIUS=0.0262


def build(m, base, texel, lod):
    lines=(Path(__file__).parent/'mesh/head.obj').read_text().splitlines()
    points=np.array([tuple(map(float,line.split()[1:])) for line in lines if line.startswith('v ')])
    faces=[tuple(int(i)-1 for i in line.split()[1:]) for line in lines if line.startswith('f ')]
    if m.name=='odell':
        # The flat cap is sewn to this costume. Its head opening conceals the scalp above the band.
        faces=[f for f in faces if min(points[i,1] for i in f)<7.755]
    verts=np.stack((points[:,0]*.175,np.interp(points[:,1],HEIGHTS,BIND),(points[:,2]-.56)*.170),axis=1)
    m.on('head')
    base.skin(m,texel*2.3).mat(lod=lod)
    ids=m.mesh(base.lift(verts),faces,recalc=False)
    if m.weights is None:m.weights={}
    for idx,(x,y,z) in zip(ids,verts):
        side='L' if x>0 else 'R'
        dx,dy=abs(x)-EYE_X,y-H.EYE[1]
        ca=z/max(.01,math.hypot(x,z))
        weights=H.weights(x,y,z,ca,y<H.Y_MOUTH and z>.12)
        if abs(dx)<.032 and -.021<dy<.027 and z>EYE_Z+.007:
            # The top ring rolls over the globe during a blink. Falloff anchors the two canthi.
            lid=math.exp(-(dx/.024)**4)*math.exp(-((dy-(.007 if dy>=0 else -.007))/.010)**2)
            lid*=min(1,(z-EYE_Z-.007)/.011)
            bone=('lid_' if dy>=0 else 'lidLo_')+side
            weights=[(bone,lid)]+[(n,w*(1-lid)) for n,w in weights]
        ws=sorted(weights,key=lambda t:-t[1])[:4]
        total=sum(w for _,w in ws)
        m.weights[idx]=[(n,w/total) for n,w in ws]
    m.mat(lod=0)


def eyes(m,base,texel,lod):
    r=EYE_RADIUS
    for s,k in base.SIDES:
        m.on('eye_'+s)
        m.mat(lod=lod)
        # The skin surface contains the eye aperture and lids. Only the globe belongs to the gaze bone.
        m.fixed(0xd1c6ba,surf='eye',rough=.35,texel=1.2,lod=lod)
        m.sphere(r,18,12,scale=(1.02,0.94,1.04))
        for surface,radial,depth in [('iris',.0134,1.042),('pupil',.0051,1.075)]:
            if surface=='iris':m.mat(slot='iris',surf='eye',metal=0,rough=.34,emit=0,texel=texel)
            else:m.fixed(0x181615,surf='eye',rough=.32,texel=texel)
            rings=[(radial*t,r*depth-(radial*t)**2/(2*r)) for t in (1,.74,.4,0)]
            m.lathe(rings,16,rot=(math.pi/2,0,0),cap=False)
        m.mat(lod=0)
