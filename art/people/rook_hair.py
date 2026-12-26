"""A swept field crop. Curved sheets share the head atlas with the face and carry rooted strand coverage."""
import math

import numpy as np

from lib.kit import SURF
from people import base as B

CARD = 4
WHORL = np.array((.27, .83, -.49))
WHORL /= np.linalg.norm(WHORL)


def hairline(angle):
    a = (angle+math.pi) % (2*math.pi)-math.pi
    # The nape narrows into the neck. Leave the ear free at both temples.
    sweep = math.exp(-((a-.34)/.62)**2)
    return B.hairline(a, fringe=.48, nape=-.54, burn=-.16, ear=.22) + .045*math.sin(2*a-.4) - .083*sweep


def guide(azimuth, start, end, lift, curl, phase, tip):
    """Sweep from the offset crown to a point on the hairline, turning about the whorl."""
    radius = math.sqrt(1-end*end)
    edge = np.array((radius*math.sin(azimuth),end,radius*math.cos(azimuth)))
    arc = math.acos(np.clip(WHORL @ edge, -.9999, .9999))
    along = (edge-WHORL*math.cos(arc))/math.sin(arc)
    cross = np.cross(WHORL,along)
    points, normals = [], []
    for t in np.linspace(0, 1, 9):
        u = start + (1-start)*t
        turn = .98*(1-u)**1.4 + curl*math.sin(2*math.pi*u + phase)*math.sin(math.pi*u)
        d = WHORL*math.cos(u*arc) + (along*math.cos(turn)+cross*math.sin(turn))*math.sin(u*arc)
        # A swept lock crosses several azimuths on its way down. Turn it above
        # the ear all along its path, including the middle of a neighbouring sideburn.
        angle = math.atan2(d[0],d[2])
        ear = np.interp(abs(angle),[0,1.31,1.48,1.88,2.08,math.pi],[0,0,1,1,0,0])
        floor = hairline(angle)+.043
        if ear and d[1] < floor:
            y = d[1]+ear*(floor-d[1])
            d[[0,2]] *= math.sqrt((1-y*y)/(1-d[1]*d[1]))
            d[1] = y
        # Locks rise off the crown and bend under their own weight at the nape.
        body = math.sin(math.pi*t)**.84
        p = B.on_skull(*d,out=-.004*(1-t)**3 + .002*t + lift*body + tip*t*t)
        p[1] -= max(0,-d[2])*.012*t**3
        points.append(p)
        normals.append(d)
    return points,normals


def sheet(m, points, normals, width, seed, flyaway):
    verts, faces, across, along = [], [], [], []
    length = 0
    columns = 3 if flyaway else 5
    for i,(p,n) in enumerate(zip(points,normals)):
        if i:
            length += np.linalg.norm(p-points[i-1])
        t = i/(len(points)-1)
        tangent = points[min(i+1,len(points)-1)] - points[max(i-1,0)]
        tangent /= np.linalg.norm(tangent)
        side = np.cross(tangent,n)
        side /= np.linalg.norm(side)
        outward = np.cross(side,tangent)
        section = np.interp(t,[0,.19,.49,.75,1],[.12,.78,1,.76,.20])
        for j,v in enumerate(np.linspace(-1,1,columns)):
            # A shallow trough gives each clump a changing cross-section in grazing light.
            corrugation = .24*(1-v*v) + .050*math.sin(4*v+.50*t+seed)
            verts.append(tuple(p + width*section*(side*v+outward*corrugation)))
            across.append(v*width)
            along.append(length)
            if i and j:
                k = i*columns+j
                faces.append((k-columns-1,k-columns,k,k-1))
    ids = m.mesh(verts,faces,recalc=False)
    B.strand_map(m,ids,across,along,CARD,width,length,seed)


def build(m):
    m.on('head')
    B.hair(m,1.7).mat(rough=.74)
    B.cap(m,lambda a: hairline(a)+.012+.026*math.sin(7*a),grow=lambda t,a: .003+.010*math.sin(t*math.pi*.76),
          A=[j*math.pi/35 for j in range(36)])
    rng = np.random.default_rng(318)
    # Broad underlocks carry the shape at distance. Finer overlapping locks follow the same
    # flow but start at different distances from the part and turn out of the mass at the tips.
    for layer,count in enumerate((44,34,24,14)):
        m.mat(lod=0 if layer<2 else 1,texel=2.4 if layer<3 else 2.0)
        for j in range(count):
            a = (2*math.pi*(j+rng.uniform(-.33,.33))/count + layer*.32 + math.pi)%(2*math.pi)-math.pi
            fringe = max(0,math.cos(a))
            back = max(0,-math.cos(a))
            # Short regrowth turns into the neck and lies tight above the ears.
            # The hair over the crown finishes higher, with staggered overlaps at the back.
            start = rng.uniform(*[(.54,.72),(.075,.29),(.19,.42),(.40,.68)][layer])
            length = rng.uniform(*[(-.055,.040),(.03,.21),(.13,.40),(-.01,.27)][layer])
            end = hairline(a) + length + .115*back*min(1,layer)
            end -= .088*fringe*max(0,math.sin(a+.55))
            end = np.clip(end,-.72,.83)
            height = rng.uniform(*[(.004,.009),(.009,.016),(.012,.021),(.010,.018)][layer])
            lift = height + (.002 if layer==0 else .007)*fringe
            tip = rng.uniform(*[(.001,.004),(.002,.005),(.003,.009),(.003,.008)][layer])
            curl = rng.uniform(.05,.21)
            points,normals = guide(a,start,end,lift,curl,rng.uniform(0,6.28),tip)
            width = rng.uniform(*[(.007,.014),(.012,.023),(.009,.015),(.0035,.007)][layer])
            sheet(m,points,normals,width,j+layer*73,layer in (0,3))
    # A part just behind the temple feeds a few long forelocks across the
    # hairline. Their roots overlap the main groom; the tips turn close to
    # the forehead, with a little space between neighbouring locks.
    for i in range(9):
        fraction = i/8
        angle0 = .81 + .26*fraction
        angle1 = -.94 + 1.37*fraction
        high = .72 + .12*math.sin(math.pi*fraction)
        low = .235 + .20*fraction + .054*math.sin(2.4*i)
        points, normals = [], []
        for t in np.linspace(0,1,12):
            a = angle0 + (angle1-angle0)*t + .095*math.sin(math.pi*t)
            y = high + (low-high)*t**1.42
            radius = math.sqrt(1-y*y)
            n = np.array([radius*math.sin(a),y,radius*math.cos(a)])
            stand = .002 + (.023+.006*math.sin(i*3.3))*math.sin(math.pi*t) + .004*t
            points.append(B.on_skull(*n,out=stand))
            normals.append(n)
        m.mat(lod=0 if i%3 == 0 else 1,texel=2.7)
        sheet(m,points,normals,.017+.008*math.sin(math.pi*fraction),260+i,False)
    m.mat(lod=0)


def paint(rgba,gb,cover):
    """Resolve the fibre ends on the existing atlas. Roots and the scalp remain fully covered."""
    use = cover & (np.rint(gb['ids'][...,0])==SURF['hair']) & (np.rint(gb['pinfo'][...,1])==3) & (np.rint(gb['tsz'][...,2])==CARD)
    tc, size = gb['tco'][use], gb['tsz'][use]
    across = np.clip(tc[:,0]/np.maximum(.00001,size[:,0]),-1,1)
    t = np.clip(tc[:,1]/np.maximum(.00001,size[:,1]),0,1)
    seed = tc[:,2]
    # Neighbouring fibres share a wave, but split into unequal tips. The broad diffuse
    # variation follows them even in the small streaming texture.
    strand = (across + .033*np.sin(7*t+.31*seed) + .014*np.sin(14*t-3*across+seed))*8.7
    index = np.floor(strand)
    def random(lane):
        return np.mod(np.sin(index*79.17+seed*13.33+lane)*3216.71,1)
    ends = 1.09 - .26*abs(across)**1.32 - .142*random(17)
    edge = 1.03 - .068*(.5+.5*np.sin(9*t+seed))
    interior = np.clip((edge-abs(across))/.055+.5,0,1)
    coverage = interior*np.clip((ends-t)/.055+.5,0,1)
    fibres = B.tile(B.swatches()['hair'],tc[:,0]/.047+seed*.37,tc[:,1]/.19+seed*.23)
    # Lower the opacity at the edges and between irregular groups of fine strands.
    gaps = np.clip((abs(across)-.45)*2.8 + (t-.48)*1.3,0,1)
    coverage *= 1-.62*gaps*np.clip((np.cos(2*math.pi*strand)-.40)*2.4,0,1)
    grain = .88 + .12*random(43) + .06*t + .06*np.cos(2*math.pi*strand) + .95*fibres
    rgba[use,:3] = np.clip(rgba[use,:3]*grain[:,None],0,1)
    rgba[use,3] = coverage
    return rgba
