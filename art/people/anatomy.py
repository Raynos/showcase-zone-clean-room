"""Fit the CC0 MakeHuman head to the cast skeleton and weight its actual lip and eyelid loops."""
import math
from pathlib import Path
from functools import lru_cache
from mathutils.bvhtree import BVHTree
import numpy as np
import bpy
from lib.kit import SLOTS, hex_rgb
from people import head as H

# Shared registration points in the artist's source mesh and the game's head-centred bind frame.
HEIGHTS = (5.92,6.16,6.61,6.84,7.284,7.48,8.02,8.491)
BIND = (-0.210,H.Y_BOT,H.Y_MOUTH,-0.065,H.EYE[1],0.025,0.109,H.Y_TOP)
EYE_X=0.308*0.175
EYE_Z=(1.246-0.56)*0.170
EYE_RADIUS=0.0262
IRIS_RADIUS=0.0134


def register(points):
    return np.stack((points[:,0]*.175, np.interp(points[:,1],HEIGHTS,BIND), (points[:,2]-.56)*.170),axis=1)


@lru_cache(maxsize=1)
def skin_surface():
    lines=(Path(__file__).parent/'mesh/head.obj').read_text().splitlines()
    points=np.array([tuple(map(float,line.split()[1:])) for line in lines if line.startswith('v ')])
    faces=[tuple(int(i)-1 for i in line.split()[1:]) for line in lines if line.startswith('f ')]
    verts=register(points)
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
def jaw_weights():
    # One value per vertex of the registered head. The upper lip and lower lip
    # overlap in height near the centre and part cleanly only if their weights follow topology.
    data = (Path(__file__).parent/'mesh/jaw-weights.txt').read_text()
    return np.fromstring(data,sep=' ')/1000


@lru_cache(maxsize=1)
def distant_head():
    # Decimation preserves the same outline, eye sockets and jaw at the crowd transition.
    verts,faces,_=skin_surface()
    mesh=bpy.data.meshes.new('crowd head source')
    mesh.from_pydata(verts.tolist(),[],faces)
    obj=bpy.data.objects.new('crowd head',mesh)
    bpy.context.collection.objects.link(obj)
    group = obj.vertex_groups.new(name='jaw')
    for i,weight in enumerate(jaw_weights()):
        if weight: group.add([i],weight,'REPLACE')
    try:
        mod=obj.modifiers.new('crowd budget','DECIMATE')
        mod.ratio=.115
        graph=bpy.context.evaluated_depsgraph_get()
        reduced=obj.evaluated_get(graph).data
        weights = [sum(g.weight for g in v.groups if g.group==group.index) for v in reduced.vertices]
        return np.asarray([tuple(v.co) for v in reduced.vertices]),[tuple(f.vertices) for f in reduced.polygons],weights
    finally:
        bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.meshes.remove(mesh)


def build(m, base, texel, lod):
    if lod == 2: verts,faces,jaw=distant_head()
    else:
        verts,faces,_=skin_surface()
        jaw=jaw_weights()
    sculpted = m.name in ('rook', 'folk')
    collar_start=len(verts)
    if lod!=2 and hasattr(m,'skin_study'):
        from people import skin_atlas
        with np.load(skin_atlas.DIRECTORY/'charts.npz') as chart:
            source=chart['extension']
            depth=chart['collar_depth']/2
            extension=register(source)
            extension[:,1]-=.18*np.maximum(HEIGHTS[0]-source[:,1],0)
            # The last ring sits within the linen collar. Keep the nape
            # tucked as the upper neck turns and the shoulder stays still.
            extension[:,0]*=1-.43*depth
            extension[:,2]=extension[:,2]*(1-.48*depth)+.004*depth
            verts=np.concatenate([verts,extension])
            faces=[*faces,*chart['collar_faces'].tolist()]
            jaw=np.r_[jaw,np.zeros(len(depth))]
    if m.name == 'rook':
        # Keep the eyelid margins and mouth opening registered to their moving
        # parts. Model the bone and tissue around them in the same bind frame.
        verts = verts.copy()
        x, y, z = verts.T.copy()
        ax = np.abs(x)
        def hill(px, py, wx, wy):
            return np.exp(-((ax-px)/wx)**2-((y-py)/wy)**2)
        front = np.clip((z-.03)/.085,0,1)
        ridge = .009*hill(.057,.028,.039,.014)
        bridge = .007*hill(0,-.012,.018,.049)
        cheek = .005*hill(.082,-.040,.028,.017)-.006*hill(.085,-.086,.027,.032)
        chin = .008*hill(0,-.139,.038,.021)
        verts[:,2] += front*(ridge+bridge+cheek+chin)
        verts[:,0] += np.sign(x)*.005*hill(.092,-.102,.032,.036)
    assert len(verts)==len(jaw)
    if m.name=='odell':
        # The fixed cap covers the scalp above its band.
        band_y=np.interp(7.755,HEIGHTS,BIND)
        faces=[f for f in faces if min(verts[i,1] for i in f)<band_y]
    m.on('head')
    base.skin(m,texel*2.3).mat(lod=lod)
    first=len(m.F)
    ids=m.mesh(base.lift(verts),faces,recalc=False)
    if lod!=2 and hasattr(m,'skin_study'):
        from people.skin_atlas import HEAD_PRIMITIVE
        m.p_type[m.v_prim[ids.start]]=HEAD_PRIMITIVE
        # Softer highlights across the cheeks, a tighter lobe on the nose
        # and lips. Set roughness on the registered face, in head bind space.
        for i in range(first,len(m.F)):
            x,y,z=verts[np.array(m.F[i])-ids.start].mean(axis=0)
            facing=np.clip((z-.065)/.056,0,1)
            lip=np.exp(-(x/.051)**4-((y-H.Y_MOUTH)/.013)**2)
            nose=np.exp(-(x/.032)**2-((y+.057)/.033)**2)
            m.f_rough[i]=.68-.04*round(facing*(.26*lip+.14*nose)/.04)
        for source, vertex in enumerate(ids):
            m.v_tco[vertex]=(source,0,0)
    if m.weights is None:m.weights={}
    for idx,(x,y,z),jaw_weight in zip(ids,verts,jaw):
        side='L' if x>0 else 'R'
        dx,dy=abs(x)-EYE_X,y-H.EYE[1]
        ca=z/max(.01,math.hypot(x,z))
        # (the fitted head's mouth is wider than the skeleton's: its corners are 43 mm out, and corner bones weighted
        # round 33 mm took hold of the lips a centimetre inside them, so a lifted corner was a pinched lip)
        rest=[(n,w) for n,w in H.weights(x,y,z,ca,False,.043 if sculpted else None) if n!='jaw']
        total=sum(w for _,w in rest)
        weights=[(n,(1-jaw_weight)*w/total) for n,w in rest] if total else [('head',1-jaw_weight)]
        if jaw_weight: weights.append(('jaw',jaw_weight))
        if sculpted:
            # Keep jaw articulation intact. Both lower lip and chin descend
            # from jaw. Roll the vermilion border with the syllable.
            lip = H.G(y, H.Y_MOUTH, .012)*H.sm(.046, .025, abs(x))*H.sm(.112, .135, z)
            chin = H.sm(-.109, -.137, y)*H.sm(.105, .047, abs(x))*H.sm(.015, .098, z)
            wing = H.sm(.006, .019, abs(x))*H.G(y,-.057,.012)
            ear = H.sm(.122,.142,abs(x))*H.sm(.032,.006,z)*H.sm(-.102,-.057,z)
            expanded = {}
            for bone, weight in weights:
                shares = []
                if bone == 'jaw': shares = [('chin', chin), ('lowerLip', lip)]
                if bone == 'head': shares = [('upperLip', lip), ('ear_'+side, ear)]
                if bone == 'nose': shares = [('ala', wing)]
                for name, part in shares:
                    if part > .005:
                        expanded[name] = weight * part
                        weight *= 1-part
                expanded[bone] = weight
            weights = list(expanded.items())
        if abs(dx)<.032 and -.021<dy<.027 and z>EYE_Z+.007:
            # The top ring rolls over the globe during a blink. Falloff anchors the two canthi.
            lid=math.exp(-(dx/.024)**4)*math.exp(-((dy-(.007 if dy>=0 else -.007))/.010)**2)
            lid*=min(1,(z-EYE_Z-.007)/.011)
            bone=('lid_' if dy>=0 else 'lidLo_')+side
            weights=[(bone,lid)]+[(n,w*(1-lid)) for n,w in weights]
        if idx-ids.start>=collar_start:
            follow=1-depth[idx-ids.start-collar_start]
            weights=[('head',follow),('chest',1-follow)]
        ws=sorted(weights,key=lambda t:-t[1])[:4]
        total=sum(w for _,w in ws)
        m.weights[idx]=[(n,w/total) for n,w in ws]
    m.mat(lod=0)


def teeth(m, base):
    """Model the exposed part of the bite at conversation scale."""
    if m.name in ('folk', 'rook'):
        # A continuous edge under the upper lip survives reduction to a
        # couple of pixels. Recess the canines and hide the lower teeth.
        m.on('upperLip')
        m.fixed(0xeee0cc, surf='flat', rough=.54, texel=1.8, lod=1)
        rows = []
        for y, z in ((.008,.013), (.000,.017), (-.004,.0165), (-.0055,.014), (-.004,.011)):
            row = []
            for i in range(-8,9):
                u = i/8
                row.append((u*.034, y+.003*u*u, z-.014*u*u))
            rows.append(row)
        base.grid(m, rows, (0, .006, 0))
        # The tongue stays behind the incisal edge and drops with the jaw.
        m.on('jaw')
        m.fixed(0x934f4b, surf='flat', rough=.66, texel=1.2)
        m.sphere(.020, 12, 6, at=(0, H.Y_MOUTH-H.JAW_PIVOT[1]-.014,.135), scale=(1.65,.46,.69))
        m.mat(lod=0)
        return
    points = []
    arches = {}
    for line in (Path(__file__).parent/'mesh/dentition.obj').read_text().splitlines():
        fields = line.split()
        if fields[0]=='g':
            arch = []
            arches[fields[1]] = arch
        elif fields[0]=='v': points.append(tuple(map(float,fields[1:])))
        elif fields[0]=='f': arch.append([int(v)-1 for v in fields[1:]])
    points = np.asarray(points)
    points = register(points)
    m.on('head')
    m.fixed(0xc2b294,surf='skin',rough=.36,texel=.75,lod=1)
    for name,faces in arches.items():
        used = sorted({v for f in faces for v in f})
        local = {v:i for i,v in enumerate(used)}
        ids = m.mesh(base.lift(points[used]),[[local[v] for v in f] for f in faces],recalc=False)
        if name=='lower': m.weights.update((i,[('jaw',1.)]) for i in ids)
    m.mat(lod=0)


def iris_paint(x,y,iris_radius=IRIS_RADIUS):
    """Pigment follows the rotating iris. Its hue still comes from the actor's eye colour."""
    image = bpy.data.images.load(str(Path(__file__).parent/'paint/iris.webp'))
    try:
        w,h = image.size
        values = np.empty(w*h*4,dtype=np.float32)
        image.pixels.foreach_get(values)
        tile = values.reshape(h,w,4)[::-1,:,:3] @ np.array([.26,.64,.10])
    finally: bpy.data.images.remove(image)
    # Both axes are calibrated to the boundary of the limbus on the source disc.
    u = np.clip(np.rint(.49*w+.447*w*x/iris_radius),0,w-1).astype(int)
    v = np.clip(np.rint(.502*h-.461*h*y/iris_radius),0,h-1).astype(int)
    # The stroma scatters light inside the disc. Pigment gathers at its outer
    # circumference and along the pupillary ruff. Keep the scanned fibres
    # visible between those two darker bands, even on pale iris dyes.
    r = np.hypot(x, y) / iris_radius
    fibre = np.sqrt(np.clip(tile[v,u],0,1))
    limbus = np.clip((r-.79)/.20,0,1)
    ruff = np.exp(-((r-.40)/.075)**2)
    return (.20+.86*fibre) * (1-.62*limbus**2) * (1-.25*ruff)


def eyes(m, base, texel, lod, iris_radius=IRIS_RADIUS):
    """A single gaze-bound surface carries the sclera, limbus, iris and pupil."""
    radius = EYE_RADIUS
    pupil = (.0058 if m.name in ('folk','rook') else .0049) * (iris_radius / IRIS_RADIUS)
    # Rings are shared at the colour boundaries. This keeps the tear-film highlight
    # continuous over the iris and prevents a dark disc cutting through the white at oblique angles.
    front = [.48*pupil, pupil, .55*iris_radius, .76*iris_radius, iris_radius]
    angles = [math.asin(r/radius) for r in front] + [.69,.91,1.18,math.pi/2,1.97,2.39,2.79]
    if lod == 2 and m.name == 'folk':
        # The crowd's eyes cover only a few pixels. Keep the iris edge
        # and the cap, spend no rings on the buried back of the globe.
        angles = [angles[i] for i in (0, 1, 3, 4, 5, 7, 9)]
        front = front[:4]
        sectors = 10
    else:
        sectors = 16 if lod==2 else 28
    bulge = .00085
    verts = [(0,0,radius*1.04+bulge)]
    faces = []
    for row,angle in enumerate(angles):
        r = radius*math.sin(angle)
        blend = np.clip((r-iris_radius)/(radius-iris_radius),0,1)
        z = radius*1.04*math.cos(angle)
        if angle < math.pi/2:
            z += bulge*max(0,1-(r/iris_radius)**2)**2
        start = 1+row*sectors
        for j in range(sectors):
            a = 2*math.pi*j/sectors
            verts.append((r*math.cos(a)*(1+.02*blend),r*math.sin(a)*(1-.06*blend),z))
            i, k = start+j, start+(j+1)%sectors
            faces.append((0,i,k) if row==0 else (i-sectors,i,k,k-sectors))
    end = len(verts)
    verts.append((0,0,-radius*1.04))
    for j in range(sectors):
        faces.append((end-sectors+j,end,end-sectors+(j+1)%sectors))

    for side,_ in base.SIDES:
        m.on('eye_'+side)
        m.fixed(0xc8c4be,surf='eye',rough=.21,texel=1.6,lod=lod)
        first_face = len(m.F)
        ids = m.mesh(verts,faces,recalc=False)
        for i in range(first_face,len(m.F)):
            ring = (max(m.F[i])-ids.start-1)//sectors
            if ring < len(front):
                m.f_rough[i] = .14
                if ring < 2:
                    m.f_col[i] = hex_rgb(0x141419)
                else:
                    m.f_slot[i] = SLOTS.index('iris')
                    m.f_texel[i] = texel*2.4
        m.mat(lod=0)
