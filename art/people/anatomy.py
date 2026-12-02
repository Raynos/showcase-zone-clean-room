"""Fit the CC0 MakeHuman head to the cast skeleton and weight its actual lip and eyelid loops."""
import math
from pathlib import Path
from functools import lru_cache
from mathutils.bvhtree import BVHTree
import numpy as np
import bpy
from people import head as H

# Shared registration points in the artist's source mesh and the game's head-centred bind frame.
HEIGHTS = (5.92,6.16,6.61,6.84,7.284,7.48,8.02,8.491)
BIND = (-0.210,H.Y_BOT,H.Y_MOUTH,-0.065,H.EYE[1],0.025,0.109,H.Y_TOP)
EYE_X=0.308*0.175
EYE_Z=(1.246-0.56)*0.170
EYE_RADIUS=0.0262
IRIS_RADIUS=0.0134


@lru_cache(maxsize=1)
def skin_surface():
    lines=(Path(__file__).parent/'mesh/head.obj').read_text().splitlines()
    points=np.array([tuple(map(float,line.split()[1:])) for line in lines if line.startswith('v ')])
    faces=[tuple(int(i)-1 for i in line.split()[1:]) for line in lines if line.startswith('f ')]
    verts=np.stack((points[:,0]*.175,np.interp(points[:,1],HEIGHTS,BIND),(points[:,2]-.56)*.170),axis=1)
    return verts, faces, BVHTree.FromPolygons(verts,faces)


def face_point(angle,y):
    # Cast inward so beard roots sit on the outside of the registered jaw and upper lip.
    radial=(math.sin(angle),0,math.cos(angle))
    mesh=skin_surface()[2]
    hit,normal,_,_=mesh.ray_cast((.4*radial[0],y,.4*radial[2]),(-radial[0],0,-radial[2]),.48)
    if hit is None:
        return np.asarray(H.face_pt(angle,y)), np.asarray(radial)
    norm=np.asarray(normal)
    return np.asarray(hit), norm if np.dot(norm,radial)>0 else -norm


@lru_cache(maxsize=1)
def distant_head():
    # Decimation preserves the same outline, eye sockets and jaw at the crowd transition.
    verts,faces,_=skin_surface()
    mesh=bpy.data.meshes.new('crowd head source')
    mesh.from_pydata(verts.tolist(),[],faces)
    obj=bpy.data.objects.new('crowd head',mesh)
    bpy.context.collection.objects.link(obj)
    try:
        mod=obj.modifiers.new('crowd budget','DECIMATE')
        mod.ratio=.115
        graph=bpy.context.evaluated_depsgraph_get()
        reduced=obj.evaluated_get(graph).data
        return np.asarray([tuple(v.co) for v in reduced.vertices]),[tuple(f.vertices) for f in reduced.polygons]
    finally:
        bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.meshes.remove(mesh)


def build(m, base, texel, lod):
    if lod == 2: verts,faces=distant_head()
    else: verts,faces,_=skin_surface()
    if m.name=='odell':
        # The fixed cap covers the scalp above its band.
        band_y=np.interp(7.755,HEIGHTS,BIND)
        faces=[f for f in faces if min(verts[i,1] for i in f)<band_y]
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
        for surface,radial,depth in [('iris',IRIS_RADIUS,1.042),('pupil',.0051,1.075)]:
            if surface=='iris':m.mat(slot='iris',surf='eye',metal=0,rough=.22,emit=0,texel=texel*2.4)
            else:m.fixed(0x181615,surf='eye',rough=.22,texel=texel*1.5)
            rings=[(radial*t,r*depth-(radial*t)**2/(2*r)) for t in (1,.74,.4,0)]
            m.lathe(rings,16,rot=(math.pi/2,0,0),cap=False)
        m.mat(lod=0)
