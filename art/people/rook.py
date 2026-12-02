"""
Rook, the hero: a test-yard technician-adventurer, seen from behind in every frame of the game.

From the back, top to bottom: a swept chestnut crop, a red
scarf wound round the neck (its knot is here; its tail is simulated cloth), an indigo travel coat
with a navy yoke, collar, side panels and arm bands, slate shoulder plates, a russet mantle and a leather dispatch bag, a tool belt, navy
trousers with a thigh pouch and knee guards, and cuffed steel-toed boots. Gloves with
leather bracers and a wrist computer are what first person looks at.

Bones: see people/base.py. No optional pieces: the hero wears all of it.
"""
import math

import numpy as np

from lib.kit import Model, PI, SLOTS
from people import base as B
from people.base import At, HC, SK, SIDES, Y_CHEST, Y_HIPS, Y_NECK, Y_SHOULDER, Y_THIGH

TEX = 2048   # first person looks straight at his hands, forearms and whatever they hold
BUILD = dict(ao_dist=0.14, edge_dist=0.016, edge_w=0.005, scale=1.0, chip=0.45, grime=0.35, ao_min=0.42, edge_other=0.25, quality=80)

PLATE = 0x586363
GREY = 0x8b939d


def gauntlets(m):
    for s, k in SIDES:
        F = 'armF_' + s
        cx = k * SK['shX']
        with At(m, F):
            # glove cuff over the sleeve, then a leather bracer strapped on top of it
            B.leather(m, 'glove', 1.9)
            R = [(-0.415, 0.066), (-0.396, 0.092), (-0.44, 0.085), (-0.5, 0.072), (-0.546, 0.06), (-0.568, 0.044)]
            B.wloft(m, [B.ell(Y_SHOULDER + y, r, r, cx=cx, seg=10) for y, r in R], [(F, 1.0)], close_start=False)
            B.leather(m, 'leather', 1.7)
            R = [(-0.43, 0.086), (-0.412, 0.097), (-0.404, 0.101), (-0.47, 0.087), (-0.518, 0.074), (-0.524, 0.066)]
            B.wloft(m, [B.ell(Y_SHOULDER + y, r, r, cx=cx, seg=10) for y, r in R], [(F, 1.0)], close_start=False, close_end=False)
            B.cloth(m, 'accent', 1.4)
            for y, r in ((-0.46, 0.0895),):
                B.wloft(m, [B.ell(Y_SHOULDER + y + dy, r + dr, r + dr, cx=cx, seg=10) for dy, dr in ((0.008, -0.004), (0.006, 0.0), (-0.006, 0.0), (-0.008, -0.004))], [(F, 1.0)], close_start=False, close_end=False)
            # the animation poses arm bones with +Z toward the elbow point (half a turn from this bind
            # pose), so what must end up on the outside of the arm is modelled on the inside here
            m.steel(texel=1.9)
            m.box(0.026, 0.09, 0.062, at=(cx - k * 0.086, Y_SHOULDER - 0.468, 0), rot=(0, 0, -k * 0.16), bevel=0.009)
            if s == 'L':
                # wrist computer
                m.darkmetal(texel=1.9)
                m.box(0.026, 0.08, 0.074, at=(cx - k * 0.1, Y_SHOULDER - 0.466, 0), rot=(0, 0, -k * 0.16), bevel=0.008)
                m.fixed(0xb39667, surf='metal', metal=0.7, rough=0.32, texel=1.2)
                m.box(0.01, 0.05, 0.048, at=(cx - k * 0.113, Y_SHOULDER - 0.465, 0), rot=(0, 0, -k * 0.16), bevel=0.003)
        m.on(F)
        # armoured glove: a knuckle bar and a plate on the back of the hand (hand frame: +Z knuckles,
        # the back of the hand toward +k X)
        m.on('hand_' + s)
        m.steel(texel=2.6)
        for y in (0.041, 0.0137, -0.0137, -0.04):
            m.box(0.012, 0.021, 0.026, at=(k * 0.0425, y, 0.099), rot=(0, k * 0.12, 0), bevel=0.005)
        B.leather(m, 'leather', 2.6)
        m.box(0.008, 0.068, 0.05, at=(k * 0.0445, 0, 0.052), bevel=0.003)
        m.on(F)


def shoulder_plates(m):
    """Hammered shoulder cops with overlapping lames. The inner rim clears the collarbone."""
    for s, k in SIDES:
        m.on('armU_' + s)
        # The sword-side cop is cut shorter for an overhead stroke.
        scale = 0.93 if s == 'R' else 1.0
        m.push(at=(-k*.022,-.004,0), rot=(0,0,k*.28), scale=scale)
        def ring(radius, height, cut):
            out=[]
            for i in range(29):
                a=(PI if k>0 else 0)+(i/28-.5)*PI*1.45
                outside=(1-k*math.cos(a))*.5
                lip=math.sin(a)**2
                # A raised median ridge and swept edges break up the hemispherical highlight.
                y=height + (cut+.045)*(1-outside)**2 - .014*outside**3 + .005*lip
                out.append((radius*math.cos(a),y,1.12*radius*math.sin(a)))
            return out

        for tier in (2,1,0):
            h=-.041*tier
            r=.121-.004*tier
            m.fixed(0x616365 if tier%2==0 else 0x585b5c,surf='metal',metal=.78,rough=.58,texel=1.55)
            if tier:
                rings=[ring(r-.004,h+.020,.034),ring(r+.002,h+.003,.035),
                       ring(r,h-.016,.043),ring(r-.004,h-.020,.043)]
            else:
                rings=[ring(.009,.074,0),ring(.052,.066,0),ring(.090,.045,.006),
                       ring(.113,.017,.014),ring(.122,-.010,.032),ring(.119,-.020,.037)]
            verts=[v for row in rings for v in row]
            faces=[(j*29+i,j*29+i+1,(j+1)*29+i+1,(j+1)*29+i)
                   for j in range(len(rings)-1) for i in range(28)]
            m.mesh(verts,B.oriented(verts,faces,(0,-.05,0)),recalc=False)
            if tier==0:
                m.fixed(0x77684f,surf='metal',metal=.66,rough=.56,texel=1.4)
                m.tube(rings[-1],.0019,seg=5)
            m.fixed(0x938575,surf='metal',metal=.78,rough=.49,texel=1.1)
            for sign in (-1,1):
                a=sign*PI*.30+(PI if k>0 else 0)
                m.sphere(.0045,7,4,at=(r*math.cos(a),h,1.12*r*math.sin(a)))
        m.pop()
        # a navy band stitched round the upper sleeve
        with At(m, 'armU_' + s):
            B.cloth(m, 'cloth2', 1.3); B.region(m, 'band')
            cx = k * SK['shX']
            R = [(-0.168, 0.0815), (-0.166, 0.0885), (-0.206, 0.0835), (-0.208, 0.0775)]
            B.wloft(m, [B.ell(Y_SHOULDER + y, r, r * 1.03, cx=cx, cz=-0.005, seg=10) for y, r in R], [('armU_' + s, 1.0)], close_start=False, close_end=False)
            B.region(m, 'none')


def jacket_extras(m):
    B.hem(m, 'top', drop=0.9, flare=0.014)
    m.on('chest')
    # A flapped map pocket sits below the cross-body harness.
    B.cloth(m, 'cloth2', 0.9)
    m.box(0.088, 0.07, 0.014, at=(-0.098, -0.05, B.chest_z(Y_CHEST - 0.05, 0.098) + 0.004), rot=(-0.08, -0.45, 0), bevel=0.006)
    m.box(0.092, 0.024, 0.018, at=(-0.098, -0.02, B.chest_z(Y_CHEST - 0.02, 0.098) + 0.006), rot=(-0.08, -0.45, 0), bevel=0.006)


def mantle_hem(angle):
    left = (1 - math.cos(angle)) / 2
    back = max(0, -math.sin(angle))
    return .265 - (.085 + .125*left + .19*back + .012*math.sin(5*angle))


def mantle_radius(y, angle):
    """Radius of the jacket section at the pattern station, plus wool and fold ease."""
    height = np.clip(Y_CHEST+y,B.TORSO[0][0],B.YOKE[-1][0])
    sections = B.TORSO + B.YOKE[1:]
    for lo,hi in zip(sections,sections[1:]):
        if height <= hi[0]:
            break
    t = (height-lo[0])/(hi[0]-lo[0])
    _,rx,front,back,center,p = [a+t*(b-a) for a,b in zip(lo,hi)]
    c,s = math.cos(angle), math.sin(angle)
    rz = front if s>0 else back
    radius = ((abs(c)/rx)**p + (abs(s)/rz)**p)**(-1/p)
    u = np.clip((.265-y)/(.265-mantle_hem(angle)),0,1)
    ease = .013 + u*(.008+.008*math.cos(7*angle+2*u)) + .005*math.sin(PI*u)
    return radius + ease, center


def field_kit(m):
    """Cut the mantle around the actual jacket profile from neck to free hem."""
    m.on('chest')
    rings = []
    for t in (0,.06,.14,.23,.33,.44,.55,.66,.77,.88,.97,1):
        ring = []
        for j in range(48):
            a = 2*PI*j/48
            y = .265 + (mantle_hem(a)-.265)*t
            r,cz = mantle_radius(y,a)
            ring.append((r*math.cos(a),y,cz + r*math.sin(a)))
        rings.append(ring)
    B.cloth(m, 'accent', 1.6)
    m.loft(rings, close_start=False, close_end=False)
    m.fixed(0x795139, surf='cloth', rough=0.95, texel=1)
    m.tube(rings[-1] + [rings[-1][0]], 0.0038, seg=5)

    dispatch_bag(m)


def dispatch_bag(m):
    """A gusseted courier bag with a rolled flap and one continuous cross-body sling."""
    m.on('chest')
    cx, cz = -.145, -.135
    m.fixed(0x594331, surf='leather', rough=.77, texel=2.1)
    shell = []
    for y, width, depth in [(-.313,.066,.031),(-.304,.096,.053),(-.280,.113,.063),
                            (-.226,.119,.067),(-.172,.111,.059),(-.144,.099,.045)]:
        row = B.ell(y,width,depth,cx=cx,cz=cz,seg=28,p=2.6)
        # The loaded base sags between the two side tabs.
        shell.append([(x,h+.06*(x-cx)-.009*(1-((x-cx)/width)**2),z) for x,h,z in row])
    m.loft(shell)

    m.fixed(0x725039, surf='leather', rough=.69, texel=2.6)
    flap = []
    for h, z, width in [(-.168,-.098,.094),(-.144,-.106,.102),(-.137,-.133,.105),
                        (-.145,-.169,.111),(-.167,-.190,.114),(-.196,-.201,.112),
                        (-.227,-.206,.104),(-.246,-.205,.090)]:
        row = []
        for j in range(13):
            u = j/6-1
            row.append((cx+u*width,h+.008*u+.013*u*u,z+.023*u*u-.004*math.cos(3*u)))
        flap.append(row)
    B.grid(m,flap,(cx,-.22,cz))
    # A turned edge follows the same cut as the flap, including the two bottom corners.
    rim=[row[0] for row in flap[2:]]+flap[-1][1:]+[row[-1] for row in reversed(flap[2:-1])]
    m.fixed(0x88654a,surf='leather',rough=.73,texel=1.4)
    m.tube(rim,.0019,seg=5)

    # Front and back legs of the sling pass over the right shoulder and terminate at
    # opposite gussets. The strap is a single loft with a finished edge on either side.
    path=[(-.241,-.172,-.143),(-.209,-.115,-.153),(-.145,-.064,-.171),
          (-.067,.022,-.188),(.019,.098,-.183),(.096,.173,-.159),
          (.133,.231,-.108),(.135,.246,-.046),(.130,.247,.018),
          (.117,.224,.080),(.095,.170,.151),(.053,.102,.181),
          (.003,.040,.184),(-.060,-.028,.175),(-.117,-.084,.146),
          (-.158,-.127,.086),(-.183,-.144,.018),(-.185,-.158,-.055),
          (-.176,-.163,-.094)]
    # Where the sling crosses the wool, seat the leather on the outside of
    # the same pattern. Ease the lift across the hem and over the shoulder.
    dressed=[]
    for x,y,z in path:
        a=math.atan2(z,x)
        r,cz=mantle_radius(y,a)
        weight=B.sm(mantle_hem(a)-.027,mantle_hem(a),y)*B.sm(.275,.250,y)
        radius=math.hypot(x,z-cz)
        extend=weight*max(0,r+.004-radius)/max(.001,radius)
        dressed.append((x*(1+extend),y,z+(z-cz)*extend))
    path=dressed
    sections=[]
    for i,point in enumerate(path):
        p=np.asarray(point)
        t=np.asarray(path[min(i+1,len(path)-1)])-path[max(0,i-1)]
        n=np.array([p[0]*.63,max(0,p[1]-.199)*4.5,p[2]])
        side=np.cross(t,n)
        side*=.019/max(.0001,np.linalg.norm(side))
        norm=np.cross(side,t)
        norm*=.0026/max(.0001,np.linalg.norm(norm))
        sections.append([p-side-norm,p+side-norm,p+side+norm,p-side+norm])
    m.fixed(0x604731,surf='leather',rough=.71,texel=2)
    m.loft(sections)

    # The keeper is stitched to the lower panel. A narrow tongue on the flap
    # passes through the bronze frame and under its bar.
    x=cx+.011
    m.fixed(0x533c2c,surf='leather',rough=.72,texel=2)
    tongue=[[(x-w,y,z+.002),(x+w,y,z+.002),(x+w,y,z-.002),(x-w,y,z-.002)]
            for y,z,w in [(-.224,-.211,.012),(-.242,-.214,.012),(-.259,-.210,.010),
                          (-.278,-.205,.009),(-.285,-.202,.003)]]
    m.loft(tongue)
    m.fixed(0x977c52,surf='metal',metal=.8,rough=.46,texel=1.5)
    rim=[(x-.016,-.262,-.212),(x-.016,-.248,-.215),(x-.013,-.245,-.215),
         (x+.013,-.245,-.215),(x+.016,-.248,-.215),(x+.016,-.262,-.212),
         (x+.013,-.265,-.211),(x-.013,-.265,-.211),(x-.016,-.262,-.212)]
    m.tube(rim,.0022,seg=6)
    m.strut((x,-.264,-.211),(x+.001,-.248,-.217),.0018,.0013,seg=6)


def toolbelt(m, bone='hips', lod=0):
    m.on(bone)
    B.leather(m, 'leather', 1.0).mat(lod=lod)
    m.box(0.074, 0.115, 0.088, at=(0.2, -0.01, 0.01), rot=(0, 0, 0.1), bevel=0.018)
    m.box(0.08, 0.036, 0.094, at=(0.204, 0.034, 0.01), rot=(0, 0, 0.1), bevel=0.01)
    m.box(0.094, 0.094, 0.058, at=(-0.078, -0.005, -0.136), rot=(0.1, -0.25, 0), bevel=0.016)
    m.box(0.098, 0.03, 0.062, at=(-0.078, 0.03, -0.138), rot=(0.1, -0.25, 0), bevel=0.01)
    m.box(0.07, 0.085, 0.05, at=(0.09, -0.005, -0.134), rot=(0.1, 0.25, 0), bevel=0.014)
    m.box(0.06, 0.07, 0.04, at=(-0.115, -0.01, 0.112), rot=(-0.05, -0.5, 0), bevel=0.012)
    m.steel(texel=0.9)
    m.box(0.02, 0.016, 0.01, at=(0.238, 0.018, 0.01), bevel=0)
    # wrench hanging on the right hip
    m.cyl(0.011, 0.011, 0.17, 6, at=(-0.207, -0.07, 0.02), rot=(0.1, 0, 0.06))
    m.box(0.016, 0.046, 0.052, at=(-0.212, -0.16, 0.012), bevel=0)
    B.leather(m, 'leather', 0.8)
    m.box(0.032, 0.046, 0.032, at=(-0.192, 0.02, 0.03), bevel=0)
    if lod == 1:
        B.leather(m, 'leather', 0.4).mat(lod=2)
        m.box(0.074, 0.13, 0.088, at=(0.2, 0.0, 0.01), bevel=0)
        m.box(0.094, 0.1, 0.058, at=(-0.078, 0.0, -0.136), bevel=0)
    m.mat(lod=0)


def riding_coat(m):
    """Split, lined skirts allow a full stride. Each panel rides its own thigh."""
    for side, sign in SIDES:
        m.on('thigh_' + side)
        rings = []
        for y, spread, depth in [(0.095, 0.86, 0.135), (0.015, 1.0, 0.15),
                                 (-0.13, 1.12, 0.157), (-0.30, 1.26, 0.172)]:
            # Consecutive stations go from the back vent around the outside to the front cutaway.
            run = [(-0.085, -0.94), (-0.028, -1.09), (0.035, -1.05),
                   (0.099, -0.76), (0.130, -0.15), (0.121, 0.64), (0.072, 0.84)]
            edge = []
            for j, (x, z) in enumerate(run):
                hem = (0.055 * abs(j-2) + 0.016*(j%2)) if y < -0.2 else 0
                edge.append((sign*x*spread, y+hem, z*depth))
            inside = [(x*0.97, yy+0.004, zz*0.97) for x, yy, zz in reversed(edge)]
            rings.append(edge+inside)
        B.cloth(m, 'top', 1.6)
        m.loft(rings)
        # A bound hem and the seam near the vent catch the light from behind.
        B.leather(m, 'leather', 0.9)
        m.tube(rings[-1][:7], 0.005, seg=5)
        B.cloth(m, 'cloth2', 1.1)
        m.tube([row[2] for row in rings], 0.005, seg=5)


def leg_gear(m):
    for s, k in SIDES:
        m.on('thigh_' + s)
        if s == 'R':
            # a pouch strapped to the outside of the right thigh
            B.leather(m, 'leather', 0.9)
            m.box(0.046, 0.12, 0.104, at=(k * 0.112, -0.2, 0.0), bevel=0.014)
            m.box(0.05, 0.036, 0.108, at=(k * 0.113, -0.152, 0.0), bevel=0.009)
            m.cyl(0.115, 0.113, 0.026, 10, at=(k * 0.004, -0.165, 0.002), cap=False)
            m.steel(texel=0.7)
            m.box(0.012, 0.02, 0.026, at=(k * 0.139, -0.168, 0.0), bevel=0.003)
        else:
            B.cloth(m, 'cloth2', 0.9)
            m.box(0.04, 0.12, 0.108, at=(k * 0.104, -0.2, 0.0), bevel=0.012)
            m.box(0.044, 0.034, 0.112, at=(k * 0.104, -0.15, 0.0), bevel=0.008)
        m.on('shin_' + s)
        m.fixed(GREY, surf='paint', metal=0.3, rough=0.55, texel=1.1)
        m.box(0.118, 0.13, 0.06, at=(0, -0.008, 0.07), rot=(0.06, 0, 0), bevel=0.02, seg=2)
        B.cloth(m, 'accent', 0.8)
        m.box(0.122, 0.022, 0.054, at=(0, -0.034, 0.076), rot=(0.06, 0, 0), bevel=0.006)
        B.leather(m, 'leather', 0.6)
        m.cyl(0.092, 0.092, 0.022, 8, at=(0, -0.01, 0.004), cap=False)


def goggles(m, bone='head', lod=0):
    m.on(bone)
    B.leather(m, 'leather', 0.8).mat(lod=lod)
    m.torus(0.168, 0.014, 10, 4, at=(0, HC + 0.078, -0.006), rot=(-0.2, 0, 0), scale=(0.95, 1, 1.03))
    for k in (1, -1):
        p = B.on_skull(k * 0.36, 0.62, 0.7, 0.016)
        m.steel(texel=1.2)
        m.cyl(0.044, 0.048, 0.042, 10, at=tuple(p), rot=(0.98, 0, -k * 0.2), bevel=0.006)
        m.mat(slot='glow', surf='glass', metal=0.2, rough=0.15, emit=0.35, texel=1.2)
        p2 = B.on_skull(k * 0.36, 0.62, 0.7, 0.028)
        m.cyl(0.033, 0.033, 0.024, 10, at=tuple(p2), rot=(0.98, 0, -k * 0.2))
    m.steel(texel=0.8)
    m.box(0.032, 0.02, 0.02, at=tuple(B.on_skull(0, 0.6, 0.76, 0.014)), rot=(-0.6, 0, 0), bevel=0.005)
    if lod == 1:
        B.leather(m, 'leather', 0.4).mat(lod=2)
        m.torus(0.168, 0.016, 6, 3, at=(0, HC + 0.078, -0.006), rot=(-0.2, 0, 0), scale=(0.95, 1, 1.03))
    m.mat(lod=0)


def hairdo(m):
    """A sideways crown whorl lies over the shorter hair of the temples and nape."""
    m.on('head')
    B.hair(m, 1.55)
    def undercut(a):
        return (B.hairline(a, fringe=.48, nape=-.45, burn=-.04)
                + .035*math.sin(5*a+.3) + .021*math.sin(13*a))
    B.cap(m, undercut, grow=lambda u,a: .003 + .013*math.sin(u*PI*.84)**.8,
          A=[j*PI/33 for j in range(34)])
    B.hair(m, 1.8)
    rng = np.random.default_rng(103)
    # Each wavy lock follows the scanned skull. The two courses overlap at the
    # parietal ridge. Short, split tips soften the outline behind the ears.
    for layer, count in enumerate((33, 21, 17)):
        for j in range(count):
            a = (j + rng.uniform(-.35,.35)) * 2*PI/count + [.0,.18,.31][layer]
            az = (a + PI) % (2*PI) - PI
            edge = B.hairline(az, fringe=.39, nape=-.69, burn=-.13) + .076*math.sin(a*4+.34)
            start = [.68,.98,.74][layer] + rng.uniform(-.025,.012)
            end = [edge, .27+.19*math.cos(a), edge+.12][layer] + rng.uniform(-.06,.06)
            sweep = [.60,1.08,.62][layer] + .21*math.sin(a) + rng.uniform(-.12,.10)
            wave, spread = rng.uniform(.045,.11), rng.uniform(.82,1.17)
            pts, normals = [], []
            for i in range(7):
                t = i/6
                angle = a - (1-t)*sweep + wave*math.sin(PI*2*t)
                lat = math.asin(min(.999,start))*(1-t) + math.asin(end)*t
                direction = np.array((math.sin(angle)*math.cos(lat), math.sin(lat), math.cos(angle)*math.cos(lat)))
                lift = [.011,.016,.018][layer] + (.010+.010*(.5+.5*math.cos(a+.8)))*math.sin(PI*t)
                if layer == 2:
                    lift += .014*t*t
                point = B.on_skull(*direction, out=lift)
                point[1] -= [.006,.004,.017][layer]*t*t
                pts.append(point)
                normals.append(direction)
            width = [.025,.030,.0065][layer]*spread
            B.lockp(m, pts, normals, width, t=width*.20, prof=(.4,.94,1,.72,.30,.025))
    # Paired wisps curl away from the whorl; the denser locks underneath stay
    # close to the scalp. At the nape, the last few centimetres fall under gravity.
    for j in range(21):
        a = .9 + j*.225 + rng.uniform(-.09,.09)
        low = B.hairline((a+PI)%(2*PI)-PI, fringe=.38, nape=-.71)
        start = rng.uniform(.28,.51)
        end = low + rng.uniform(-.08,.06)
        for fork in (0,1):
            pts, normals = [], []
            for i in range(6):
                t = i/5
                az = a - .51*(1-t) + .08*math.sin(4*t) + fork*.05*t
                h = start + (end-start)*t
                d = np.array((math.sqrt(1-h*h)*math.sin(az),h,math.sqrt(1-h*h)*math.cos(az)))
                p = B.on_skull(*d,out=.013+.012*math.sin(PI*t)+.009*t)
                p[1] -= (.011 + .008*math.cos(4*a))*t*t
                pts.append(p); normals.append(d)
            B.lockp(m,pts,normals,.005 if fork else .0085,t=.0015,prof=(.35,.9,1,.56,.18,.015))


def scarf(m):
    """Bias-cut neck wrap: a full central fold, turned lips and a gathered tail."""
    m.on('chest')
    B.cloth(m, 'accent', 1.55)
    rings = []
    for t in (0,.045,.16,.28,.43,.58,.73,.88,.96,1):
        row = []
        for i in range(40):
            a = i*2*PI/40
            # The diagonal pleats gather on the side of the knot. They flatten
            # where the neck bears against the wrap and overlap at the front.
            fold = (.009*math.cos(4.1*PI*t + .88*math.sin(a-.4))
                    + .004*math.sin(2*a + 6*t))
            bulge = .014*math.sin(PI*t) + fold
            rad_x = .128 - .022*t + bulge
            rad_z = .119 - .014*t + bulge
            y = .224 + .083*t + .016*math.cos(a+.35) - .018*max(0,math.sin(a))*(1-t)
            row.append((rad_x*math.cos(a), y, rad_z*math.sin(a) - .003))
        rings.append(row)
    lip = [(x*.73,y-.004,z*.74) for x,y,z in rings[-1]]
    m.loft([*rings,lip], close_start=False, close_end=False)
    for i in (0,-1):
        m.tube(rings[i]+[rings[i][0]], .0022, seg=5)
    # The gathered end crosses the mantle at the live cloth's attachment.
    m.tube([(-.101,.266,-.065),(-.108,.257,-.089),(-.092,.247,-.119),
            (-.081,.235,-.146)], .024, seg=9)


def make():
    m = Model('rook')
    B.skeleton(m)
    B.pelvis(m, 'bottom')
    B.legs(m, 'bottom')
    B.torso(m, 'top', 'cloth2', collar='cloth2', side='cloth2')
    B.belt(m, glow=False)
    B.neck(m)
    B.arms(m, sleeve='top', fore='top', cuff=False, texel=1.5, cap='cloth2')
    gauntlets(m)
    B.hands(m, 'glove', texel=2.6, seg=8)
    B.boots(m, 'boots', cuff=('fixed', 0x625042), toe=('fixed', 0x646160), welt='leather', strap=True)
    jacket_extras(m)
    shoulder_plates(m)
    field_kit(m)
    toolbelt(m)
    leg_gear(m)
    riding_coat(m)
    B.head(m)
    B.eyes(m)
    hairdo(m)
    scarf(m)
    return B.remember(m)


from people import complexion, workwear


def post(rgba, gb, cover):
    out = B.face_post(B.people_post(rgba, gb, cover), gb, cover)
    # jacket: a zip down the front, and the seams of its panels down the back, each with its row of stitches
    P = gb['pos'].astype(np.float64)
    slot = np.rint(gb['ids'][..., 1]).astype(np.int32)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    top = slot == SLOTS.index('top')
    body = top & (np.abs(x) < 0.17) & (y > 0.9) & (y < 1.3)
    zipm = body & (z > 0.05) & (np.abs(x) < 0.011) & (y > 0.98)
    teeth = 0.5 + 0.3 * (np.sin(y * 520.0) > 0)
    out[..., :3] = np.where(zipm[..., None], out[..., :3] * (0.42 * teeth)[..., None], out[..., :3])
    edge = body & (z > 0.05) & (np.abs(np.abs(x) - 0.0145) < 0.0025) & (y > 0.98)
    out[..., :3] = np.where(edge[..., None], np.clip(out[..., :3] * 1.18, 0, 1), out[..., :3])
    back = body & (z < -0.04)
    curve = 0.085 + 0.03 * np.clip((y - 1.0) / 0.3, 0, 1) ** 1.5              # seams that spread toward the shoulder blades
    d = np.minimum(np.abs(np.abs(x) - curve), np.abs(x) + 0.004)
    seam = back & (d < 0.0022)
    stitch = back & (np.abs(d - 0.007) < 0.0013) & (np.sin(y * (2 * PI / 0.011)) > -0.15)
    out[..., :3] = np.where(seam[..., None], out[..., :3] * 0.62, out[..., :3])
    out[..., :3] = np.where(stitch[..., None], np.clip(out[..., :3] * 1.22 + 0.03, 0, 1), out[..., :3])
    return complexion.paint(workwear.paint(out,gb,cover,'rook'),gb,cover,'rook')
