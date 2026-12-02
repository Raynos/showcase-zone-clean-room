"""
Rook, the hero: a test-yard technician-adventurer, seen from behind in every frame of the game.

From the back, top to bottom: tousled chestnut hair in overlapping locks, goggles' strap, a red
scarf wound round the neck (its knot is here; its tail is simulated cloth), an indigo travel coat
with a navy yoke, collar, side panels and arm bands, slate shoulder plates, a russet mantle and a leather dispatch bag, a tool belt, navy
trousers with a thigh pouch and knee guards, cuffed steel-toed boots with a heel light. Gloves with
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


def field_kit(m):
    """A soft shoulder mantle and a leather dispatch bag slung low across the back."""
    m.on('chest')
    # The bias-cut cloth falls farther on the left. Alternating depths form broad folds.
    rings = []
    for t in (0,.1,.18,.28,.41,.55,.7,.85,.96,1):
        ring = []
        for j in range(36):
            a = 2 * math.pi * j / 36
            left = (1 - math.cos(a)) / 2
            back = max(0, -math.sin(a))
            width = 0.098 + t * (0.125 + 0.045 * left)
            depth = 0.097 + t * (0.073 + 0.027*back + 0.024 * math.sin(7*a+2*t))
            width += t*.018*math.cos(6*a+1.8*t)
            y = 0.265 - t * (0.095 + 0.14 * left + 0.19*back + 0.018 * math.sin(5 * a))
            ring.append((width * math.cos(a), y, depth * math.sin(a) - 0.012))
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
    """Tousled: a whorl of thick locks from the crown, their tips lifted; shorter ones to the nape; tufts pushed up by the goggles."""
    m.on('head')
    B.scalp(m, fringe=0.4)
    B.hair(m, 1.0)
    crown = (0.06, 0.9, -0.36)
    clear = lambda d: not (d[2] > 0.42 and d[1] < 0.86)          # nothing through the goggles
    B.whorl(m, crown, [(6, 0.08, 0.74, 0.06, 0.024, 0.032, 0.2)], seed=11, sweep=0.55)
    B.whorl(m, crown, [(12, 0.5, 1.36, 0.06, 0.02, 0.03, 0.1)], seed=12, sweep=0.42, keep=clear)
    B.whorl(m, crown, [(11, 0.95, 1.68, 0.054, 0.014, 0.018, 0.35)], seed=13, sweep=0.25, keep=lambda d: d[2] < 0.3, n=4)
    # the fringe stands up over the goggles' strap, falling to his left
    for x, lean, h in ((-0.42, -0.02, 0.05), (-0.14, 0.03, 0.062), (0.16, 0.06, 0.058), (0.44, 0.07, 0.046)):
        B.lock(m, (x, 0.84, 0.36), (x + 0.1, 0.72, 0.66), 0.054, out=(0.004, 0.034), arch=0.016, tip=(lean, h, 0.035), n=5)
    # in front of each ear
    for k in (1, -1):
        B.lock(m, (k * 0.9, 0.42, 0.2), (k * 0.93, -0.12, 0.22), 0.034, arch=0.004, out=(0.002, 0.006))


def scarf(m):
    """Wound twice round the neck, bunched high at the back, knotted behind the right shoulder where the tail leaves."""
    m.on('chest')
    B.knit(m, 'accent', 1.0); B.region(m, 'soft')
    m.torus(0.1, 0.048, 12, 6, at=(0, 0.245, 0.004), rot=(0.2, 0, 0.04), scale=(1.1, 0.9, 1.05))
    m.torus(0.088, 0.036, 9, 4, at=(0.004, 0.288, -0.008), rot=(-0.04, 0.5, -0.1), scale=(1.08, 0.82, 1.02))
    m.sphere(0.052, 6, 4, at=(-0.07, 0.25, -0.108), scale=(1, 0.84, 1))
    m.box(0.06, 0.1, 0.02, at=(-0.03, 0.2, -0.128), rot=(0.25, 0, 0.5), bevel=0.007)
    B.region(m, 'none')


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
