"""
Rook, the hero: a test-yard technician-adventurer, seen from behind in every frame of the game.

From the back, top to bottom: a swept chestnut crop, a red
scarf wound round the neck (its knot is here; its tail is simulated cloth), an indigo travel coat
with a navy yoke, collar, side panels and arm bands, slate shoulder plates, a russet mantle and a leather dispatch bag, a tool belt, navy
trousers with a thigh pouch and knee guards, and cuffed steel-toed boots. Gloves with
leather bracers and a wrist computer are what first person looks at.

The base skeleton comes from people/base.py. The workshop fits the optional armour and boots.
"""
import math

import numpy as np

from lib.kit import Model, PI, SLOTS
from people import base as B, plate_lining, rook_hair, servo_boots, skin_atlas
from people.base import At, HC, SK, SIDES, Y_CHEST, Y_HIPS, Y_NECK, Y_SHOULDER, Y_THIGH

TEX = 2048   # first person looks straight at his hands, forearms and whatever they hold
BUILD = dict(ao_dist=0.14, edge_dist=0.016, edge_w=0.005, scale=1.0, chip=0.45, grime=0.35, ao_min=0.42, edge_other=0.25, quality=80)

IRIS_RADIUS = .0117
PLATE = 0x586363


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
    """A raised shoulder cop over two sliding lames, borne on a leather foundation."""
    for s, k in SIDES:
        m.on('armU_' + s)
        # In animation the upper arm turns half a revolution about its axis.
        # Negative k is the outer side in this space.
        m.push(at=(-k*.019,-.004,0),rot=(0,0,k*.21),scale=.95 if s == 'R' else 1)
        def surface(t, radius, height, coverage):
            a = t*coverage
            front = math.sin(a)
            ridge = max(0,1-abs(t+.12)*4.8)
            # The raised median and fuller outer edge catch separate strips of daylight.
            spread = radius*(1+.063*ridge)
            # The centre is drawn down over the deltoid. Both cutbacks
            # rise clear of the arm when Rook reaches across his chest.
            outer = max(0,math.cos(a))
            return (-k*math.cos(a)*spread,
                    height+.036*t*t+.006*front-.012*outer+.009*ridge,
                    radius*(1.05 if front>0 else 1.10)*front)

        across = [j/12 for j in range(-12,13)]
        def course(profile, coverage):
            return [[surface(t,r,h,coverage) for t in across] for r,h in profile]
        def edge(row, radius):
            m.tube(row,radius,seg=5)

        lining = course([(.058,.044),(.111,-.001),(.119,-.085),(.095,-.196)],2.13)
        B.leather(m,'leather',1.4)
        B.grid(m,lining,(0,-.08,0))
        edge(lining[-1],.003)
        # The top cop wraps all the way round. Keep the inner skirt short
        # against the armpit and roll the lower edge back under the liner.
        # A closed loft also gives the metal an unbroken crown in silhouette.
        def dome(r, h):
            row = []
            for j in range(28):
                a = 2*PI*j/28
                ca, sa = math.cos(a), math.sin(a)
                inner = max(0, -ca)
                ridge = max(0, 1 - abs(sa + .22)*3.3)*max(0, ca)
                rise = (.045*inner + .012*sa*sa) * B.sm(.054, .121, r)
                row.append((-k*r*ca*(1-.39*inner + .034*ridge),
                            h+rise+.006*ridge, r*sa*(1.06-.025*sa)))
            return row

        profile = [(.015,.082),(.054,.077),(.087,.059),(.111,.029),
                   (.122,-.003),(.125,-.034),(.122,-.043),(.115,-.045),
                   (.111,-.033),(.100,.008)]
        crown_rows = [dome(r,h) for r,h in profile]
        m.fixed(0x667079,surf='metal',metal=.69,rough=.51,texel=1.8)
        m.loft(crown_rows)
        m.fixed(0xb49260,surf='metal',metal=.64,rough=.47,texel=1.35)
        edge(crown_rows[6]+[crown_rows[6][0]],.0033)
        for j in (3, 6, 22, 25):
            p = crown_rows[5][j]
            m.bolt(p,.006,(p[0],0,p[2]))
        for i,(crown,lip,base,radius,span) in enumerate([
            (-.129,-.185,-.190,.100,1.64),(-.084,-.137,-.143,.110,1.78),
            (-.037,-.088,-.096,.118,1.92)]):
            profile = [(radius-.015,crown+.016),(radius,crown),(radius+.003,lip),(radius-.004,base)]
            rows = course(profile,span)
            m.fixed((0x444b4c,0x50595a,0x5a6162)[i],surf='metal',metal=.74,rough=.50+i*.024,texel=1.9)
            B.grid(m,rows,(0,-.11,0))
            # The plate rolls under at its lip. The inner tabs carry the slide pins.
            m.fixed(0x86775c,surf='metal',metal=.67,rough=.57,texel=1.2)
            edge(rows[-1],.0022)
            for t in (-.78,.71):
                x,y,z = surface(t,radius+.003,lip+.012,span)
                n=(-k*math.cos(t*span),.05,math.sin(t*span))
                m.bolt((x,y,z),.0052,n)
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
    m.fixed(0xb78751, surf='cloth', rough=0.95, texel=1)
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
    """Two cutaway wool skirts, gathered into the belt and split down the back."""
    for side, sign in SIDES:
        thigh = 'thigh_' + side
        tail = m.bone('coatTail_'+side, thigh, (0,-.035,-.095))
        def weights(u,y):
            leg = B.sm(.925,.635,y)
            loose = leg*B.sm(.82,.57,y)*(1-B.sm(.22,.70,u))
            return [(bone,w) for bone,w in [('hips',1-leg),(thigh,leg-loose),(tail,loose)] if w>0]

        with At(m, 'hips'):
            def station(u, t, inset=0):
                # The upper pattern wraps the pelvis. The free skirt opens around
                # each leg, with more cloth at the seat than above the front pocket.
                angle = -.5*PI + 2.91*u
                c, s = math.cos(angle), math.sin(angle)
                front = B.sm(.38, .96, u)
                hem = .49 + .197*front + .048*(1 - B.sm(0, .16, u))
                hem += .013*math.cos(2*PI*u) + .007*math.sin(3*angle + sign)
                y = .97 + (hem - .97)*t
                ease = B.sm(.06, .94, t)
                hip = .009 + (.099 - .009)*ease
                # Three folds radiate from the waist. Each has a broad face
                # and a narrow shaded return, deepest at the free back hem.
                pleat = (math.sin(6*angle + .5*ease) + .30*math.sin(12*angle + ease))
                fold = (.002 + .015*ease)*(1-.60*front)*pleat
                rx = .167 + (.142 - .167)*ease + fold - inset
                rz = .13 + (.174 - .13)*ease + fold - inset
                return (sign*(hip + rx*c), y, rz*s - .019*ease)

            def panel(us, ts, inset=0, inward=False):
                rows = [[station(u, t, inset) for u in us] for t in ts]
                n = len(us)
                vs = [v for row in rows for v in row]
                fs = []
                for j in range(len(ts)-1):
                    for i in range(n-1):
                        a = j*n+i
                        f = (a, a+1, a+n+1, a+n)
                        fs.append(f if (sign>0) != inward else f[::-1])
                indices = m.mesh(vs, fs, recalc=False)
                for j, v in enumerate(indices):
                    y = vs[j][1]
                    m.weights[v] = weights(us[j % n],y)

            widths = [i/32 for i in range(33)]
            levels = [0, .09, .19, .31, .46, .61, .77, .89, .965, 1]
            B.cloth(m, 'top', 1.65)
            panel(widths, levels)
            # A separate wool facing turns in at the vent. The hem has a
            # doubled band and an enclosed edge, even viewed from horseback.
            B.cloth(m, 'cloth2', 1.2)
            panel(widths, levels, .0042, inward=True)
            panel(widths, [.957, .967, 1], -.0016)
            for u in (0, 1):
                panel([u, u + (.017 if u==0 else -.017)], levels, -.0012)
            def close_edge(uv):
                pts=[]
                for u,t in uv:
                    pts.extend((station(u,t,-.0016),station(u,t,.0042)))
                fs=[(i,i+1,i+3,i+2) for i in range(0,len(pts)-2,2)]
                ids=m.mesh(pts,fs)
                for j, v in enumerate(ids):
                    m.weights[v]=weights(uv[j//2][0],pts[j][1])
            close_edge([(u,1) for u in widths])
            for u in (0,1):
                close_edge([(u,t) for t in levels])


def leg_gear(m):
    for s, k in SIDES:
        m.on('shin_' + s)
        # A dished poleyn above a pointed half-greave. A strap passes behind the
        # knee; the turned sides leave room to flex against the leather boot cuff.
        B.leather(m,'leather',1.1)
        m.loft([B.ell(y,.091,.094,cz=.002,seg=18) for y in (-.028,-.009)],
               close_start=False,close_end=False)
        def knee_row(y, width, reach, angle, dip):
            row=[]
            for j in range(-10,11):
                t=j/10; a=t*angle
                keel=max(0,1-abs(t)*3)
                row.append((width*math.sin(a),y-dip*(1-t*t),
                            .007+math.cos(a)*reach+.008*keel))
            return row
        greave=[knee_row(y,w,r,a,d) for y,w,r,a,d in [
            (-.044,.092,.091,1.52,0),(-.076,.100,.100,1.55,0),
            (-.125,.097,.104,1.48,.009),(-.190,.089,.107,1.35,.021),
            (-.235,.080,.104,.94,.038)]]
        m.fixed(0x56605e,surf='metal',metal=.72,rough=.59,texel=1.4)
        B.grid(m,greave,(0,-.15,0))
        m.fixed(0x8b7659,surf='metal',metal=.66,rough=.58,texel=1.1)
        m.tube(greave[-1],.0025,seg=5)
        cop=[knee_row(y,w,r,a,d) for y,w,r,a,d in [
            (.058,.072,.069,1.38,-.011),(.041,.089,.092,1.66,-.003),
            (.012,.101,.118,1.76,0),(-.027,.105,.121,1.72,.004),
            (-.046,.094,.107,1.51,.018)]]
        m.fixed(0x707673,surf='metal',metal=.72,rough=.51,texel=1.6)
        B.grid(m,cop,(0,0,0))
        m.fixed(0x99835f,surf='metal',metal=.72,rough=.51,texel=1.1)
        m.tube(cop[-1],.0028,seg=5)
        for x in [-.103,.103]:
            m.bolt((x,-.019,.021),.007,(math.copysign(1,x),0,0))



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
            rad_x = .127 - .024*t + bulge
            rad_z = .119 - .019*t + bulge
            y = .220 + .064*t + .015*math.cos(a+.35) - .018*max(0,math.sin(a))*(1-t)
            row.append((rad_x*math.cos(a), y, rad_z*math.sin(a) - .003))
        rings.append(row)
    lip = [(x*.64,y-.018,z*.63) for x,y,z in rings[-1]]
    m.loft([*rings,lip], close_start=False, close_end=False)
    for i in (0,-1):
        m.tube(rings[i]+[rings[i][0]], .0022, seg=5)
    # The gathered end crosses the mantle at the live cloth's attachment.
    m.tube([(.091,.252,-.059),(.102,.250,-.083),(.092,.247,-.119),
            (.081,.235,-.146)], .032, seg=9)
    # A folded keeper binds the live tail to the knot.
    B.leather(m, 'leather', 1.6)
    m.loft([B.ell(y,.044,.029,cx=.081,cz=-.146,seg=12) for y in (.212,.240)])
    m.fixed(0xb99a5c,surf='metal',metal=.61,rough=.48,texel=1.4)
    m.bolt((.081,.226,-.176),.009,(0,0,-1))


def make():
    m = Model('rook')
    m.skin_study = 'rook'
    m.finish_atlas = skin_atlas.finish_atlas
    B.skeleton(m)
    B.pelvis(m, 'bottom')
    B.legs(m, 'bottom')
    B.torso(m, 'top', 'cloth2', collar='cloth2', side='cloth2')
    B.belt(m, glow=False)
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
    plate_lining.build(m)
    servo_boots.fit(m)
    B.head(m)
    B.eyes(m, iris_radius=IRIS_RADIUS)
    rook_hair.build(m)
    scarf(m)
    return B.remember(m)


from people import complexion, workwear


def post(rgba, gb, cover):
    out = B.face_post(B.people_post(rgba, gb, cover), gb, cover, iris_radius=IRIS_RADIUS)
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
    out = complexion.paint(workwear.paint(out,gb,cover,'rook'),gb,cover,'rook')
    return rook_hair.paint(out,gb,cover)
