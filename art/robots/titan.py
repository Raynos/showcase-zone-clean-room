"""
Crate Titan: fifteen metres of freight strapped onto a dark steel skeleton. Real plank crates
for limbs, hydraulic rams and red cables at the joints, a teal-grey head with eye slits and a
toothed mouth, a brick-lined firebox and a pinned drawbar at the waist.

Bones (driven by src/entities/robots/titan.ts). The game keeps its own detached skeleton and
writes every bone's transform in rig space each frame, so the bones are flat children of
`root`, one per rigid piece, each pivoting where the game's joint is:
  shinL/R, thighL/R, pelvis, chest, head, jaw, upperL/R, foreL/R
  shellA    front chest armour, torn off in phase 2
  shellB    pauldrons, back hump and skirt, torn off in phase 3
  seams     orange cracks that light once the armour is gone
  furnace   the core running away in phase 3
The four phase pieces rest far from the body, so they do not shadow it in the occlusion bake;
the game places them on the chest.
"""
import math
import random

from mathutils import Vector

from lib.kit import Model, PI
from robots import foundry

TEX = 2048
BUILD = dict(ao_dist=1.6, edge_dist=0.2, edge_w=0.010, scale=7.0, chip=0.8)

HIP, LT, LS = 6.3, 2.7, 3.6
CHY = HIP + 1.3
CORE = (0.0, 2.25, 0.3)          # relative to the chest pivot
TEAL = 0x555e57
TEAL2 = 0x3d4744
RED = 0x784832
INK = 0x0d0b0a
TOOTH = 0xe8e2d0

_rnd = random.Random(11)


def jit(t):
    return ((_rnd.random() - 0.5) * t, (_rnd.random() - 0.5) * t * 2, (_rnd.random() - 0.5) * t)


def crate(m, w, h, d, at=(0, 0, 0), rot=(0, 0, 0), n=3, tone=0, hero=True, texel=1.0, braces='fb', top=False):
    """
    A shipping crate: plank walls over a dark inside, battens round the top and bottom, a post
    at each corner and a diagonal brace on the faces named in `braces` (f, b, s). `top` planks
    the lid too, for crates seen from above; the others get one board. A filler crate
    (hero=False) is a single block with the battens and posts only.
    """
    k = min(w, h, d)
    tb, tp, bh, pw, g = 0.06 * k, 0.035 * k, 0.14 * k, 0.13 * k, 0.014 * k
    main, trim = ('wood', 'woodDark') if tone == 0 else ('woodDark', 'wood')
    m.push(at=at, rot=rot)
    if hero:
        m.fixed(INK, surf='dark', rough=0.95, texel=0.12)
        m.box(w - tb, h - tb, d - tb, bevel=0)
        m.wood(slot=main, texel=texel)
        row = h / n
        for i in range(n):
            y = -h / 2 + row * (i + 0.5)
            for s in (-1, 1):
                m.box(w, row - g, tb, at=(0, y, s * (d / 2 - tb / 2)), bevel=0)
                m.box(tb, row - g, d - 2 * tb, at=(s * (w / 2 - tb / 2), y, 0), bevel=0)
        col = w / n
        if top:
            for i in range(n):
                m.box(col - g, tb, d, at=(-w / 2 + col * (i + 0.5), h / 2 - tb / 2, 0), bevel=0)
        else:
            m.box(w, tb, d, at=(0, h / 2 - tb / 2, 0), bevel=0)
        m.box(w, tb, d, at=(0, -h / 2 + tb / 2, 0), bevel=0)
    else:
        m.wood(slot=main, texel=texel * 0.7)
        m.box(w, h, d, bevel=0)
    m.wood(slot=trim, texel=texel * 0.85)
    for s in (-1, 1):
        m.box(w + 2 * tp, bh, d + 2 * tp, at=(0, s * (h / 2 - bh / 2 - 0.012 * k), 0), bevel=0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.box(pw, h + 0.02 * k, pw, at=(sx * (w / 2 - pw / 2 + 1.3 * tp), 0, sz * (d / 2 - pw / 2 + 1.3 * tp)), bevel=0)
    if hero:
        ih = h - 2 * bh
        if 'f' in braces or 'b' in braces:
            iw = w - 2 * pw
            L, ang = math.hypot(iw, ih) * 0.97, math.atan2(iw, ih)
            for s, tag in ((1, 'f'), (-1, 'b')):
                if tag in braces:
                    m.box(pw * 0.9, L, tp, at=(0, 0, s * (d / 2 + 0.4 * tp)), rot=(0, 0, s * ang), bevel=0)
        if 's' in braces:
            idp = d - 2 * pw
            L, ang = math.hypot(idp, ih) * 0.97, math.atan2(idp, ih)
            for s in (-1, 1):
                m.box(tp, L, pw * 0.9, at=(s * (w / 2 + 0.4 * tp), 0, 0), rot=(-s * ang, 0, 0), bevel=0)
    m.pop()


def band(m, w, h, d, at, hazard=False, texel=0.7):
    """A steel strap (or hazard strap) round a crate of footprint w x d."""
    if hazard: m.stripe(texel=texel + 0.2)
    else: m.darkmetal(texel=texel)
    m.box(w, h, d, at=at, bevel=min(0.04, h * 0.2))


def ram(m, a, b, r, texel=0.6):
    """A hydraulic ram from a to b: dark sleeve, bright rod, an eye at each end."""
    a, b = Vector(a), Vector(b)
    mid = a + (b - a) * 0.56
    m.darkmetal(texel=texel)
    m.strut(a, mid, r, r, 8)
    m.sphere(r * 1.05, 6, 4, at=tuple(a))
    m.sphere(r * 0.85, 6, 4, at=tuple(b))
    m.steel(texel=texel)
    m.strut(mid, b, r * 0.55, r * 0.55, 6)
    m.strut(mid - (b - a).normalized() * r * 0.3, mid + (b - a).normalized() * r * 0.3, r * 1.15, r * 1.15, 8)


def cable(m, pts, r=0.11, color=RED):
    m.fixed(color, surf='rubber', rough=0.75, texel=0.5)
    m.tube(pts, r, 6)


def bolts(m, pts, r, axis):
    m.steel(texel=0.4)
    for p in pts: m.bolt(p, r=r, axis=axis)


def firebox(m):
    """Firebrick throat, a bank of incandescent clinker and replaceable grate bars."""
    cy = CORE[1]
    # The back of the chamber shows through the joints between the fuel pieces.
    m.fixed(0x8f492d, surf='metal', rough=.91, emit=.33, texel=1.1)
    m.cyl(1.08, 1.08, .11, 28, at=(0, cy, .18), rot=(PI/2, 0, 0))
    brick = (0xb77d53, 0xa76e4b, 0xbd8b60, 0x946745)
    for i in range(15):
        a, b = (i+.027)*2*PI/15, (i+.973)*2*PI/15
        corners = [(r*math.cos(t), cy+r*math.sin(t)) for r,t in
                   ((.83,a),(1.09,a),(1.09,b),(.83,b))]
        m.fixed(brick[i%4], surf='metal', rough=.95, emit=.16, texel=1.25)
        m.prism(corners, .32, at=(0,0,.49), bevel=.016)

    # A fractured fuel bed slopes forward toward the bottom of the grate. Split
    # the circular surface between irregular seed points so neighbouring pieces
    # share a fissure. The bright split faces show beneath the oxidized top.
    rng = random.Random(843)
    seeds = []
    while len(seeds) < 34:
        x, y = rng.uniform(-.89, .89), rng.uniform(-.89, .89)
        if x*x+y*y < .89**2 and all(math.hypot(x-i, y-j) > .118 for i, j in seeds):
            seeds.append((x, y))
    rim = [(.91*math.cos(i*PI/16), .91*math.sin(i*PI/16)) for i in range(32)]
    for x, y in seeds:
        face = rim
        for nx, ny in seeds:
            if (nx, ny) == (x, y):
                continue
            # Clip at the perpendicular bisector between the two pieces.
            dx, dy = nx-x, ny-y
            limit = (nx*nx + ny*ny - x*x - y*y) / 2
            clipped = []
            prev = face[-1]
            d0 = prev[0]*dx + prev[1]*dy - limit
            for cur in face:
                d1 = cur[0]*dx + cur[1]*dy - limit
                if (d0 < 0) != (d1 < 0):
                    t = d0/(d0-d1)
                    clipped.append((prev[0]+t*(cur[0]-prev[0]), prev[1]+t*(cur[1]-prev[1])))
                if d1 <= 0:
                    clipped.append(cur)
                prev, d0 = cur, d1
            face = clipped
        hill = .51 - y*.15 + rng.uniform(-.055,.065)
        slope = rng.uniform(-.20,.20)
        def layer(scale, z):
            return [(x+(u-x)*scale, cy+y+(v-y)*scale, z+(u-x)*slope) for u,v in face]
        lower = layer(.98,hill-.115)
        shoulder = layer(.78,hill+.016)
        hot = rng.choice((0xffb951,0xffce78,0xffa440,0xf88d32))
        m.fixed(hot,surf='glow',rough=.86,emit=rng.uniform(.88,1.5),texel=.98)
        m.loft([lower,shoulder],close_end=False,smooth=False)
        cap = layer(rng.uniform(.41,.65),hill+.062)
        m.fixed(rng.choice((0xbe642e,0xfc973c,0xdb7332,0x914d35)),
                surf='metal',rough=.89,emit=rng.uniform(.40,.85),texel=1.2)
        m.loft([shoulder,cap],close_start=False,close_end=False,smooth=False)
        m.fixed(rng.choice((0x875342,0xb76538,0x714a37,0xd28347)),
                surf='dark',rough=.96,emit=.25,texel=1)
        m.mesh(cap,[tuple(range(len(cap)))],smooth=False)

    for y in (-.52,0,.52):
        end = math.sqrt(1.14**2-y*y)
        m.fixed(0x6a5142,surf='metal',metal=.58,rough=.73,texel=1.15)
        m.tube([(-end,cy+y,.80),(-end*.55,cy+y,.96),(0,cy+y,1.01),
                (end*.55,cy+y,.96),(end,cy+y,.80)],.076,8)


def axle_guard(m, width, height, y, z):
    """A pressed shield with bent returns, mounted on spacers ahead of the timber."""
    for side in (-1,1):
        m.darkmetal(texel=.8)
        m.strut((side*width*.36,y+height*.17,z-.25),
                (side*width*.36,y+height*.17,z-.025),.13,.14,8)
    m.fixed(0x68675b,surf='paint',metal=.52,rough=.65,texel=1.28)
    sections = [(.53,.72,.04),(.40,.98,.14),(-.18,1,.18),(-.48,.64,.07)]
    rings=[]
    for h,w,camber in sections:
        half=width*w/2
        rings.append([(-half,y+h*height,z-.06),(-half*.80,y+h*height,z+camber),
                      (0,y+h*height,z+camber+.055),(half*.80,y+h*height,z+camber),
                      (half,y+h*height,z-.06),(half*.84,y+h*height,z-.16),
                      (-half*.84,y+h*height,z-.16)])
    m.loft(rings,smooth=False)
    for side in (-1,1):
        foundry.bronze(m)
        m.bolt((side*width*.36,y+height*.17,z+.18),.075,(0,0,1))


# ---- limbs -------------------------------------------------------------------------------------
def thigh(m, s):
    m.darkmetal(texel=0.8)
    m.sphere(0.98, 12, 7)
    m.box(0.85, 2.5, 0.85, at=(0, -1.35, 0), bevel=0.1)
    m.steel(texel=0.6)
    m.cyl(0.5, 0.5, 0.3, 12, at=(s * 0.92, 0, 0), rot=(0, 0, PI / 2), bevel=0.05)
    crate(m, 2.35, 1.45, 2.35, at=(0, -0.98, 0.05), rot=jit(0.06), texel=1.0, braces='fbs')
    crate(m, 2.0, 1.2, 2.0, at=(0, -2.05, 0), rot=jit(0.08), tone=1, texel=0.95)
    band(m, 2.56, 0.2, 2.56, (0, -0.98, 0.05))
    ram(m, (s * 0.55, -0.15, -1.3), (s * 0.55, -2.62, -1.12), 0.2)
    ram(m, (-s * 0.55, -0.15, -1.3), (-s * 0.55, -2.62, -1.12), 0.2)
    # knee: a through-axle with capped ends
    m.steel(texel=0.7)
    m.cyl(0.62, 0.62, 2.5, 12, at=(0, -LT, 0), rot=(0, 0, PI / 2))
    m.darkmetal(texel=0.6)
    for sx in (-1, 1):
        m.cyl(0.8, 0.8, 0.22, 12, at=(sx * 1.2, -LT, 0), rot=(0, 0, PI / 2))


def shin(m, s):
    m.darkmetal(texel=0.7)
    m.box(0.75, 2.5, 0.75, at=(0, -1.45, 0), bevel=0.1)
    crate(m, 1.9, 1.4, 1.9, at=(0, -0.98, 0), rot=jit(0.06), texel=1.0)
    crate(m, 2.3, 1.25, 2.3, at=(0, -2.1, 0.05), rot=jit(0.05), tone=1, texel=1.0, braces='fs')
    band(m, 2.5, 0.18, 2.5, (0, -2.1, 0.05))
    axle_guard(m, 2.14, 1.8, -1.45, 1.28)
    ram(m, (0, -0.5, -1.05), (0, -3.05, -1.55), 0.17)
    # ankle and foot: toe and heel crates on a steel chassis with rollers
    m.darkmetal(texel=0.6)
    m.cyl(0.46, 0.46, 2.7, 10, at=(0, -2.78, 0.1), rot=(0, 0, PI / 2))
    crate(m, 2.7, 1.05, 2.3, at=(0, -2.98, 1.3), rot=jit(0.03), texel=1.05, braces='fs', top=True)
    crate(m, 2.5, 1.05, 1.7, at=(0, -2.98, -0.6), rot=jit(0.03), tone=1, texel=0.95, braces='bs')
    m.darkmetal(texel=0.8)
    m.box(2.95, 0.3, 4.5, at=(0, -3.45, 0.4), bevel=0.08)
    m.steel(texel=0.8)
    m.box(2.85, 0.8, 0.5, at=(0, -3.1, 2.52), bevel=0.14)
    for i in (-1, 0, 1):
        m.cone(0.22, 0.6, 6, at=(i * 0.8, -3.3, 2.95), rot=(PI / 2, 0, 0))
    m.rubber(texel=0.5)
    for sx in (-1, 1):
        for z in (-1.2, 0.3, 1.7):
            m.cyl(0.3, 0.3, 0.26, 8, at=(sx * 1.52, -3.3, z), rot=(0, 0, PI / 2))


def upper(m, s):
    m.darkmetal(texel=0.7)
    m.box(0.7, 3.0, 0.7, at=(0, -1.5, 0), bevel=0.09)
    crate(m, 1.9, 1.5, 1.9, at=(0, -1.0, 0), rot=jit(0.07), texel=1.05, braces='fbs')
    band(m, 2.08, 0.2, 2.08, (0, -1.0, 0))
    # below it the arm is bare: the girder, a collar, three rams and a cable
    m.darkmetal(texel=0.7)
    m.box(1.05, 0.34, 1.05, at=(0, -1.95, 0), bevel=0.06)
    ram(m, (s * 0.52, -1.7, -0.5), (s * 0.5, -2.9, -0.55), 0.2)
    ram(m, (-s * 0.52, -1.7, -0.5), (-s * 0.5, -2.9, -0.55), 0.2)
    ram(m, (0, -1.7, 0.6), (0, -2.9, 0.6), 0.22)
    cable(m, [(s * 0.3, 0.3, 0.75), (s * 0.85, -0.3, 1.08), (s * 0.95, -1.5, 1.0), (s * 0.8, -2.2, 0.5), (s * 0.7, -2.8, 0.2)], 0.1)
    m.steel(texel=0.7)
    m.cyl(0.58, 0.58, 1.9, 12, at=(0, -3.0, 0), rot=(0, 0, PI / 2))
    m.darkmetal(texel=0.5)
    for sx in (-1, 1):
        m.cyl(0.74, 0.74, 0.2, 12, at=(sx * 0.95, -3.0, 0), rot=(0, 0, PI / 2))


def fore(m, s):
    crate(m, 1.55, 1.2, 1.55, at=(0, -0.82, 0), rot=jit(0.07), texel=1.0, braces='fbs')
    # the forearm is hydraulics: twin rams from the elbow crate to the wrist
    for dx in (-0.42, 0.42):
        m.darkmetal(texel=0.6)
        m.strut((dx, -0.1, 0), (dx, -1.62, 0), 0.27, 0.27, 10, bevel=0.04)
        m.steel(texel=0.6)
        m.strut((dx, -1.6, 0), (dx, -2.0, 0), 0.16, 0.16, 8)
    band(m, 1.72, 0.24, 1.72, (0, -1.5, 0), hazard=True)
    m.darkmetal(texel=0.6)
    m.cyl(0.72, 0.8, 0.34, 12, at=(0, -1.82, 0), bevel=0.05)
    if s < 0:
        # The signal hammer has a captured telescopic plunger and a rocking
        # shoe. Keep these bones under the freight arm as it joins the heap.
        m.bone('slideR', 'foreR', (0, -1.91, 0))
        m.fixed(0x79664e, surf='metal', metal=.78, rough=.42, texel=.9)
        m.lathe([(.51, -.03), (.62, .02), (.62, .18), (.53, .23),
                 (.53, 1.89), (.46, 1.94)], 16)
        m.fixed(0x352e28, surf='rubber', rough=.8)
        m.torus(.53, .06, 16, 6, at=(0, .04, 0))
        m.bone('pistonR', 'foreR', (0, -2.22, 0))
        m.fixed(0xa7a397, surf='metal', metal=.85, rough=.31, texel=.8)
        m.lathe([(.43, -.11), (.44, .27), (.38, .32), (.38, 1.98)], 14)
        foundry.casting(m)
        m.cyl(.39, .39, 1.43, 12, rot=(0, 0, PI/2))
        m.bone('shoeR', 'pistonR')
        m.push(at=(0, 2.22, 0))
    # A drop-forged pile hammer on the wrist pin. The steel wear shoe spreads
    # to full width at the ground face and the hydraulic neck tapers upwards.
    m.paint('body2',texel=1.4)
    m.lathe([(.81,-4.15),(1.27,-3.99),(1.42,-3.67),(1.42,-2.94),
             (1.30,-2.61),(.94,-2.16),(.79,-2.04)],12)
    foundry.casting(m)
    m.lathe([(1.28,-4.26),(1.44,-4.15),(1.49,-3.92),(1.32,-3.80)],12)
    for i in range(6):
        a=i*PI/3
        x,z=math.sin(a)*1.25,math.cos(a)*1.25
        m.paint('body',texel=1)
        m.prism([(-.29,.46),(.31,.42),(.33,-.53),(.19,-.71),(-.28,-.64)],.28,
                at=(x,-3.2,z),rot=(.065,a,0),bevel=.055)
        foundry.bronze(m)
        m.bolt((x*1.14,-3.17,z*1.14),.10,(math.sin(a),0,math.cos(a)))
    if s < 0:
        m.pop()
        # Each side of the shoe carries an armoured oil sight with an amber
        # pilot behind it. The sight remains readable around the whole drum.
        for i in range(6):
            a = (i + .5) * PI/3
            m.push(at=(1.38*math.sin(a), -1.07, 1.38*math.cos(a)), rot=(0, a, 0))
            foundry.casting(m)
            m.prism([(-.44, -.34), (.44, -.34), (.54, -.18), (.54, .20),
                     (.39, .36), (-.39, .36), (-.54, .20), (-.54, -.18)], .22, bevel=.045)
            foundry.bronze(m)
            m.box(.79, .51, .11, at=(0, 0, .13), bevel=.074)
            m.fixed(0x724025, surf='glass', rough=.24, metal=.27, emit=.035)
            m.box(.65, .35, .10, at=(0, 0, .18), bevel=.055)
            m.pop()
        m.bone('plantGlass', 'shoeR')
        for i in range(6):
            a = (i + .5) * PI/3
            m.push(at=(1.38*math.sin(a), -1.07, 1.38*math.cos(a)), rot=(0, a, 0))
            m.fixed(0xd9943d, surf='glass', rough=.2, metal=.22, emit=.66)
            m.box(.65, .35, .10, at=(0, 0, .195), bevel=.057)
            m.fixed(0xffce78, surf='glass', rough=.17, metal=.19, emit=.95)
            for x in (-.19, 0, .19):
                m.box(.105, .21, .038, at=(x, 0, .245), bevel=.024)
            m.pop()


def make():
    m = Model('titan')
    m.bone('root', None, (0, 0, 0))

    # ======================================================================================
    for name, s in (('shinL', 1), ('shinR', -1)):
        m.bone(name, 'root', (s * 1.6, HIP - LT, 0))
        shin(m, s)
    for name, s in (('thighL', 1), ('thighR', -1)):
        m.bone(name, 'root', (s * 1.6, HIP, 0))
        thigh(m, s)

    # ======================================================================================
    m.bone('pelvis', 'root', (0, HIP, 0))
    m.darkmetal(texel=0.7)
    m.box(4.4, 0.7, 0.9, bevel=0.1)
    m.box(1.7, 1.5, 1.7, at=(0, 0.2, 0), bevel=0.14)
    for i, x in enumerate((-1.58, 0.0, 1.58)):
        crate(m, 1.5, 1.55, 1.3, at=(x, 0.5, 0.72), rot=jit(0.05), tone=i % 2, texel=1.0, braces='fs' if x else 's')
        crate(m, 1.5, 1.55, 1.3, at=(x, 0.5, -0.72), rot=jit(0.05), tone=(i + 1) % 2, hero=False)
    band(m, 5.0, 0.3, 3.0, (0, 0.5, 0))
    crate(m, 1.3, 1.1, 0.9, at=(0, -0.78, 0.1), rot=jit(0.04), tone=1, texel=0.8, braces='f')
    # Drawbar clevis: the pin runs through both forged ears. A keeper
    # drops through the far end so the pin cannot shake out of the bolster.
    foundry.casting(m)
    m.prism([(-1.17,.48),(-.88,.73),(.88,.73),(1.17,.48),(1.04,-.43),(-1.04,-.43)],
            .23,at=(0,.34,1.46),bevel=.055)
    for side in (-1,1):
        m.paint('body2',texel=1.2)
        m.prism([(-.43,-.25),(-.12,-.39),(.38,-.22),(.45,.14),(.18,.29),(-.43,.31)],
                .24,at=(side*.59,.37,1.78),rot=(0,-PI/2,0),bevel=.043)
    m.steel(texel=.9)
    m.strut((-.91,.39,1.97),(.91,.39,1.97),.15,.15,12)
    foundry.bronze(m)
    m.strut((-.86,.39,1.97),(-.78,.39,1.97),.22,.22,10)
    m.strut((.81,.14,1.97),(.81,.60,1.97),.042,.042,6)
    bolts(m, [(sx*.93,.34+sy*.40,1.59) for sx in (-1,1) for sy in (-1,1)],.075,(0,0,1))
    # waist: bellows over the spine, cables up into the chest
    m.rubber(texel=0.6)
    prof = [(0.74, 0.95)]
    for i in range(4):
        y = 1.0 + i * 0.2
        prof += [(0.94, y), (0.94, y + 0.09), (0.76, y + 0.15)]
    m.lathe(prof, 14, cap=False)
    for s in (-1, 1):
        cable(m, [(s * 1.3, 0.6, 1.45), (s * 1.15, 1.2, 1.6), (s * 0.95, 1.55, 1.2), (s * 0.8, 1.75, 0.6)], 0.1)
        ram(m, (s * 0.7, 0.5, -1.45), (s * 0.55, 1.85, -0.75), 0.15)

    # ======================================================================================
    m.bone('chest', 'root', (0, CHY, 0))
    # girder ribcage
    m.darkmetal(texel=0.75)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.box(0.42, 3.5, 0.42, at=(sx * 2.35, 2.35, sz * 1.1 - 0.1), bevel=0.06)
        for y in (0.8, 3.95):
            m.box(0.42, 0.42, 2.6, at=(sx * 2.35, y, -0.1), bevel=0.06)
    for sz in (-1, 1):
        for y in (0.8, 3.95):
            m.box(5.1, 0.42, 0.42, at=(0, y, sz * 1.1 - 0.1), bevel=0.06)
    m.steel(texel=0.5)
    for sx in (-1, 1):
        m.strut((sx * 2.35, 0.95, 0.95), (sx * 2.35, 3.8, -1.15), 0.13, 0.13, 6)
    # a plate wall behind the core so the cradle is closed
    m.mat(slot='dark', surf='panel', metal=0.6, rough=0.6, emit=0, texel=0.9)
    m.box(4.3, 2.9, 0.22, at=(0, 2.37, -0.3), bevel=0.04)
    # freight packed behind, beside and under the core
    for ix in range(3):
        for iy in range(3):
            crate(m, 1.36, 0.96, 1.3, at=((ix - 1) * 1.4, 1.37 + iy * 1.0, -1.02), rot=jit(0.06), tone=(ix + iy) % 2, hero=False, texel=0.9)
    for s in (-1, 1):
        crate(m, 0.92, 1.42, 1.3, at=(s * 2.02, 1.62, 0.18), rot=jit(0.04), tone=0, texel=1.1, braces='f')
        crate(m, 0.92, 1.42, 1.3, at=(s * 2.02, 3.1, 0.18), rot=jit(0.04), tone=1, texel=1.1, braces='f')
        crate(m, 1.6, 0.85, 2.0, at=(s * 0.84, 0.33, 0.0), rot=jit(0.05), tone=(s + 1) // 2, texel=1.0, braces='f')
    firebox(m)
    m.steel(texel=1.4)
    m.lathe([(1.08, 0.0), (1.08, 0.5), (1.2, 0.64), (1.42, 0.64), (1.5, 0.52), (1.5, 0.0)], 24,
            at=(CORE[0], CORE[1], CORE[2] - 0.08), rot=(PI / 2, 0, 0), cap=False)
    m.darkmetal(texel=1.0)
    m.torus(1.1, 0.09, 24, 6, at=(CORE[0], CORE[1], CORE[2] + 0.56), rot=(PI / 2, 0, 0))
    bolts(m, [(CORE[0] + math.cos(i / 12 * 2 * PI + 0.26) * 1.32, CORE[1] + math.sin(i / 12 * 2 * PI + 0.26) * 1.32, CORE[2] + 0.56) for i in range(12)], 0.075, (0, 0, 1))
    m.darkmetal(texel=0.9)
    for i in range(4):
        a = i * PI / 2 + PI / 4
        m.box(0.46, 0.8, 0.7, at=(CORE[0] + math.cos(a) * 1.52, CORE[1] + math.sin(a) * 1.52, CORE[2] + 0.3), rot=(0, 0, a - PI / 2), bevel=0.08)
    # ---- shoulders: a yoke across the top, ball sockets, rams and red cables ------------------
    m.darkmetal(texel=0.8)
    m.box(7.0, 0.62, 0.8, at=(0, 3.42, -0.15), bevel=0.1)
    for s in (-1, 1):
        m.darkmetal(texel=0.9)
        m.sphere(1.05, 12, 7, at=(s * 3.55, 3.3, 0))
        m.steel(texel=0.6)
        m.cyl(0.62, 0.62, 0.3, 12, at=(s * 2.72, 3.3, 0), rot=(0, 0, PI / 2), bevel=0.05)
        ram(m, (s * 2.1, 1.3, -1.35), (s * 3.35, 2.75, -0.75), 0.2)
        ram(m, (s * 2.55, 1.5, 0.9), (s * 3.45, 2.6, 0.55), 0.15)
        m.rubber(texel=0.5)
        m.tube([(s * 0.8, 3.0, 0.2), (s * 1.6, 3.75, 0.45), (s * 2.6, 3.85, 0.4), (s * 3.3, 3.7, 0.5)], 0.16, 6)
        cable(m, [(s * 1.3, 4.1, 0.3), (s * 2.2, 4.5, 0.55), (s * 3.1, 4.35, 0.75), (s * 3.75, 3.9, 0.85), (s * 4.0, 3.3, 0.8)], 0.11)
        cable(m, [(s * 1.5, 4.05, -0.6), (s * 2.5, 4.4, -0.9), (s * 3.5, 4.2, -0.95), (s * 4.05, 3.5, -0.75)], 0.11)
        cable(m, [(s * 2.6, 0.9, 1.1), (s * 3.0, 1.6, 1.25), (s * 3.2, 2.4, 0.95)], 0.09)
    # neck
    m.rubber(texel=0.5)
    m.lathe([(0.72, 3.95), (0.9, 4.02), (0.9, 4.12), (0.74, 4.2), (0.9, 4.28), (0.9, 4.38), (0.7, 4.46)], 12, cap=False)

    # ======================================================================================
    # phase pieces: authored on the chest, rested far away (see the header)
    m.bone('shellA', 'root', (0, CHY, 40))
    # A split cast-iron chest door lifts off in phase two. Through its
    # grid the player can see the same firebox that will become vulnerable.
    m.paint('body2',texel=1.5)
    m.lathe([(1.53,-.24),(1.78,-.11),(1.81,.10),(1.70,.30),(1.43,.32),
             (1.34,.23),(1.34,-.16)],28,at=(0,2.24,1.46),rot=(PI/2,0,0),cap=False)
    for side in (-1,1):
        m.paint('body',texel=1.35)
        m.prism([(side*.81,3.10),(side*1.47,4.25),(side*2.67,4.08),
                 (side*2.63,2.23),(side*1.73,.74),(side*1.30,.91),(side*1.63,2.13)],.30,
                at=(0,0,1.35),rot=(0,side*.09,0),bevel=.08)
        foundry.casting(m)
        m.strut((side*1.62,.91,1.55),(side*2.34,3.88,1.54),.09,.13,7)
    foundry.casting(m)
    for x in (-1.02,-.61,-.20,.20,.61,1.02):
        dy=math.sqrt(1.39**2-x*x)
        m.strut((x,2.24-dy,1.64),(x,2.24+dy,1.64),.083,.083,7)
    foundry.bronze(m)
    for i in range(12):
        a=i*PI/6
        m.bolt((math.sin(a)*1.56,2.24+math.cos(a)*1.56,1.81),.095,(0,0,1))

    m.bone('shellB', 'root', (0, CHY, -40))
    for s in (-1, 1):
        m.push(at=(s*3.56,4.60,0),rot=(0,0,-s*.23))
        m.paint('body2',texel=1.5)
        foundry.oval_housing(m,[(-1.51,1.13,.57,.05),(-1.18,1.61,.76,.13),
                                (-.24,1.82,.83,.23),(.84,1.71,.72,.18),
                                (1.31,1.42,.53,.08),(1.49,.97,.30,.04)])
        for z in (-.87,.30,.99):
            foundry.casting(m)
            m.tube([(-1.28,.44,z),(-.78,.86,z),(0,1.01,z),(.78,.86,z),(1.29,.43,z)],.067,6)
        m.pop()
        crate(m, 1.5, 1.25, 0.8, at=(s * 1.05, 0.25, 1.38), rot=jit(0.08), tone=0, texel=1.0, braces='f')
        crate(m, 1.7, 1.6, 1.0, at=(s * 0.88, 3.7, -2.1), rot=jit(0.1), tone=(s + 1) // 2, texel=0.9, braces='b')
        cable(m, [(s * 2.6, 4.2, 1.2), (s * 3.2, 5.0, 1.42), (s * 4.2, 5.56, 1.2), (s * 4.9, 5.2, 0.6)], 0.1)
    crate(m, 1.3, 1.0, 0.9, at=(0.4, 2.3, -2.1), rot=jit(0.12), tone=1, texel=0.8, braces='b')

    m.bone('seams', 'root', (40, CHY, 0))
    # The opened door exposes two refractory joints and six hot retaining tabs.
    # The heat belongs to the throat; the carrier frame stays dark under load.
    for side in (-1,1):
        m.fixed(0xb96d38,surf='metal',rough=.74,emit=.38,texel=1)
        m.tube([(side*.93,CORE[1]-.58,.79),(side*1.045,CORE[1]-.22,.82),
                (side*1.035,CORE[1]+.24,.82),(side*.94,CORE[1]+.55,.79)],.045,7)
    for i in range(6):
        a=(i+.5)*PI/3
        m.fixed(0x97684b,surf='metal',metal=.43,rough=.68,emit=.12,texel=1)
        m.box(.18,.35,.13,at=(1.18*math.cos(a),CORE[1]+1.18*math.sin(a),.94),rot=(0,0,a-PI/2),bevel=.035)

    m.bone('furnace', 'root', (-40, CHY, 0))
    # The last stage exposes the hot iron around the gaping fire mouth
    # and both exhaust manifolds after the shoulder jackets have come off.
    # Dark joints and burnt lips interrupt the firelight around the breach.
    m.fixed(0xb34f28,surf='metal',rough=.77,metal=.37,emit=.19,texel=1.1)
    m.lathe([(.96,-.06),(1.13,.02),(1.18,.17),(1.11,.30),(.90,.34),(.85,.27),(.89,.04)],
            24,at=(0,CORE[1],.98),rot=(PI/2,0,0),cap=False)
    # The breach still looks into the same fuel bed. Only the inner lip is at red heat.
    m.fixed(0xc67841,surf='metal',rough=.65,emit=.49,texel=1)
    m.torus(.876,.044,24,6,at=(0,CORE[1],1.23),rot=(PI/2,0,0))
    for i in range(8):
        a = i * PI / 4 + .12
        x, y = math.cos(a), math.sin(a)
        foundry.casting(m)
        m.strut((x*.84, CORE[1]+y*.84, 1.35), (x*1.11, CORE[1]+y*1.11, 1.32), .071, .15, 7)
        if i % 2 == 0:
            m.strut((x*1.08, CORE[1]+y*1.08, 1.30), (x*1.40, CORE[1]+y*1.40, 1.00), .12, .16, 7)
    for side in (-1,1):
        m.push(at=(side*3.35,3.55,-.24),rot=(-.12,0,-side*.29))
        foundry.casting(m)
        m.lathe([(.36,-.14),(.48,.04),(.49,.19),(.34,.24),(.34,1.33),
                 (.45,1.39),(.45,1.55),(.32,1.59),(.27,1.50),(.27,1.17)],16,cap=False)
        m.fixed(0xe59850,surf='glow',rough=.67,emit=.72,texel=.9)
        m.cyl(.27,.27,.04,16,at=(0,1.24,0))
        for y in (.57,.93):
            m.fixed(0xad623c,surf='metal',rough=.66,metal=.48,emit=.14,texel=.7)
            m.torus(.354,.050,16,5,at=(0,y,0))
        m.pop()

    # ======================================================================================
    m.bone('head', 'root', (0, CHY + 4.25, 0.3))
    m.darkmetal(texel=0.8)
    m.cyl(0.62, 0.7, 0.5, 12, at=(0, 0.2, -0.3))
    m.box(2.36, 0.5, 2.3, at=(0, 0.82, 0.0), bevel=0.08)
    # Pressed head casting, sloped from the jaw hinge down over the single
    # recessed inspection optic. Its socket and lens have separate flanges.
    m.fixed(TEAL,surf='paint',metal=.48,rough=.60,texel=1.5)
    foundry.oval_housing(m,[(-1.25,.81,.60,1.47),(-.88,1.31,.84,1.50),
                            (.23,1.45,.87,1.51),(.91,1.37,.62,1.45),
                            (1.28,1.01,.45,1.43)])
    m.fixed(INK,surf='dark',rough=.78,texel=1.15)
    m.lathe([(.65,0),(.70,.13),(.68,.25),(.50,.30),(.46,.23)],18,
            at=(0,1.52,1.20),rot=(PI/2,0,0))
    foundry.bronze(m)
    m.torus(.48,.068,20,6,at=(0,1.52,1.51),rot=(PI/2,0,0))
    m.fixed(0xa97943,surf='glass',rough=.23,metal=.22,emit=.23,texel=1.3)
    m.cyl(.42,.42,.04,18,at=(0,1.52,1.49),rot=(PI/2,0,0))
    for y in (-.22,.20):
        foundry.casting(m)
        m.box(.74,.076,.14,at=(0,1.52+y,1.53),rot=(-.17,0,0),bevel=.016)
    # mouth: a dark cavity, a lit gullet, a row of teeth
    m.fixed(INK, surf='dark', rough=0.95, texel=0.3)
    m.box(2.1, 0.5, 1.9, at=(0, 0.4, 0.1), bevel=0)
    m.glow(emit=1.1, texel=0.8)
    m.box(1.7, 0.26, 0.08, at=(0, 0.36, 1.02), bevel=0)
    m.fixed(TOOTH, surf='flat', rough=0.5, texel=0.6)
    for i in range(5):
        m.cone(0.18, 0.46, 4, at=(-0.84 + i * 0.42, 0.36, 1.2), rot=(PI, PI / 4, 0))
    m.steel(texel=0.7)
    m.box(2.5, 0.2, 0.3, at=(0, 0.66, 1.14), bevel=0.05)
    for s in (-1, 1):
        m.cyl(0.36, 0.36, 0.2, 12, at=(s * 1.52, 1.62, -0.1), rot=(0, 0, PI / 2), bevel=0.04)
    m.vent(texel=1.0)
    m.box(1.6, 0.8, 0.06, at=(0, 1.7, -1.26), bevel=0)
    m.bone('jaw', 'root', (0, CHY + 4.5, -0.6))
    m.fixed(TEAL, surf='panel', metal=0.35, rough=0.55, texel=1.3)
    m.box(2.5, 0.8, 2.2, at=(0, -0.32, 1.02), bevel=0.12)
    m.steel(texel=0.7)
    m.box(2.6, 0.3, 0.3, at=(0, -0.02, 2.05), bevel=0.06)
    m.fixed(TOOTH, surf='flat', rough=0.5, texel=0.6)
    for i in range(4):
        m.cone(0.19, 0.46, 4, at=(-0.66 + i * 0.44, 0.32, 2.02), rot=(0, PI / 4, 0))
    m.darkmetal(texel=0.5)
    for s in (-1, 1):
        m.cyl(0.3, 0.3, 0.16, 10, at=(s * 1.3, -0.1, 0.2), rot=(0, 0, PI / 2), bevel=0.03)

    # ======================================================================================
    for name, s in (('upperL', 1), ('upperR', -1)):
        m.bone(name, 'root', (s * 4.15, CHY + 3.3, 0))
        upper(m, s)
    for name, s in (('foreL', 1), ('foreR', -1)):
        m.bone(name, 'root', (s * 4.15, CHY + 0.3, 0))
        fore(m, s)
    m.mat(lod=0)
    foundry.titan(m)
    return m
