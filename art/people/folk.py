"""
Brasswick townsfolk: one body, one texture, every local.

The base is a worker in a shirt with a yoke, a standing collar and rolled sleeves, belted trousers
and boots. Everything else is an optional piece on a bone named opt_<piece>;
src/entities/humanoid/fit.ts decides from a HumanLook which pieces an instance wears, what colour
each palette slot is, how broad the frame is and how the face is proportioned. Adding a hat or a
hairstyle is one function here and one name in the look's type.

  hair    hairBase (scalp with the hairline), hairTop (crown and fringe, off under hats), hairShort,
          hairBun, hairLong, hairMohawk, hairPonytail, hairCurly, hairBob, hairSwept, hairBraid
  hats    hatGoggles, hatHardhat, hatCap, hatHood, hatWeldmask, hatStrawhat, hatBandana
  kit     scarf, apron, backpack, toolbelt, cape, pauldron, beard, moustache, goatee, stubble, glasses,
          bracers, kneepads, quiver, bandolier (the last four are adventurers' gear)
  outfit  hem (the shirt's tail, off under overalls), vest, overalls, sleeves (long, over the forearm)

Every piece is built twice where it matters: its near form (brush lod 1) and a far stand-in of a few
dozen triangles (lod 2), so a distant townsperson stays under two thousand triangles.
"""
import json
import math
from pathlib import Path

import numpy as np

from lib.kit import Model, PI
from people import base as B
from people import head as H
from people import rook as K
from people import folk_hair, guild_workwear, neckerchief, weldshield
from people.base import At, HC, HR, SK, SIDES, Y_CHEST, Y_SHOULDER

TEX = 1024
BUILD = dict(ao_dist=0.14, edge_dist=0.016, edge_w=0.005, scale=1.0, chip=0.4, grime=0.3, ao_min=0.42, edge_other=0.25, quality=82)

STRAW = 0x9f8055
APRON = 0x7a5236
PACK = 0x6b5a48
GOLD = 0xe2c15a
CREAM = 0xf3e3c8
PLATE = 0x7f8a97
CROWN = (0.05, 0.88, -0.4)


def opt(m, tag, parent, suffix=''):
    name = 'opt_' + tag + suffix
    if name not in m.bone_ix:
        m.bone(name, parent, (0, 0, 0))
    m.on(name)
    return name


def tab(K, a):
    return H._lerp_tab([k[0] for k in K], [k[1] for k in K], abs(a))


def _weigh(m, rng, W, names):
    if m.weights is None: m.weights = {}
    for v, w in zip(rng, W):
        acc = {}
        for b, x in w:
            n = names.get(b, names['head'])
            acc[n] = acc.get(n, 0.0) + x
        m.weights[v] = sorted(acc.items(), key=lambda t: -t[1])


def face_mass(m, tag, lod, A, y_top, y_bot, rows, grow, drop=None):
    """A shaped mass of hair on the face (people/base.py face_grid), moving as the skin under it does."""
    names = {'head': opt(m, tag, 'head')}
    for b in ('jaw', 'cheek', 'nose'): names[b] = opt(m, tag, b, '_' + b)
    m.on(names['head']); B.hair(m, 1.3).mat(lod=lod)
    V, F, W, across, along = B.face_grid(A, y_top, y_bot, rows, grow, drop)
    rng = m.mesh(B.lift(V), F, recalc=False)
    B.strand_map(m, rng, across, along, B.STRAND_BEARD, 0.2, 0.16)
    _weigh(m, rng, W, names)
    m.mat(lod=0)


# ---- hair ------------------------------------------------------------------------------------
def hair(m):
    opt(m, 'hairBase', 'head')
    B.scalp(m, lod=1); B.scalp(m, lod=2)

    # The welder's close-fitting suspension compresses the hair against the skull.
    opt(m, 'hairUnderBand', 'head')
    for lod in (1, 2):
        B.scalp(m, grow=0.0025, lod=lod)

    # crown and fringe: tousled, combed a little to one side; off under hats
    opt(m, 'hairTop', 'head'); B.hair(m).mat(lod=1)
    B.whorl(m, CROWN, [(5, 0.1, 0.72, 0.054, 0.016, 0.014, 0.3)], seed=1, sweep=0.5, n=4)
    B.whorl(m, CROWN, [(11, 0.6, 1.52, 0.052, 0.015, 0.012, 0.0)], seed=2, sweep=0.3, keep=lambda d: d[2] > -0.1, n=4)

    # short back and sides
    opt(m, 'hairShort', 'head'); B.hair(m).mat(lod=1)
    B.whorl(m, CROWN, [(11, 0.6, 1.45, 0.054, 0.014, 0.008, 0.0)], seed=2, sweep=0.3, keep=lambda d: d[2] <= -0.1, n=4)
    B.whorl(m, CROWN, [(8, 1.0, 1.6, 0.05, 0.01, 0.004, 0.35)], seed=3, sweep=0.15, keep=lambda d: d[2] < 0.1, n=4)

    # swept back off the forehead, long on top: a second way to wear short hair
    opt(m, 'hairSwept', 'head'); B.hair(m).mat(lod=1)
    for i, x in enumerate((-0.62, -0.38, -0.13, 0.12, 0.37, 0.62)):
        B.lock(m, (x, 0.5, 0.82), (x * 1.25 + 0.12, 0.72, -0.62), 0.056, out=(0.004, 0.014), arch=0.024 - 0.008 * abs(x), n=5)
    for k in (1, -1):
        B.lock(m, (k * 0.86, 0.34, 0.4), (k * 0.8, 0.3, -0.62), 0.05, arch=0.008)
        B.lock(m, (k * 0.5, 0.1, -0.85), (k * 0.3, -0.42, -0.86), 0.05, arch=0.008)
    B.lock(m, (0.0, 0.3, -0.95), (0.05, -0.45, -0.9), 0.055, arch=0.008)

    opt(m, 'hairBun', 'head'); B.hair(m).mat(lod=0)
    p = B.on_skull(0, 0.6, -0.8, 0.038)
    m.sphere(0.07, 9, 6, at=tuple(p), scale=(1.05, 0.92, 0.95))
    m.mat(slot='accent', surf='cloth', metal=0, rough=0.8, emit=0, lod=1)
    m.torus(0.042, 0.011, 8, 4, at=tuple(B.on_skull(0, 0.6, -0.8, 0.004)), rot=(-0.9, 0, 0))
    B.hair(m).mat(lod=1)
    for k in (1, -1):
        B.lock(m, (k * 0.8, 0.36, 0.42), (k * 0.2, 0.6, -0.78), 0.052, arch=0.006)
        B.lock(m, (k * 0.6, -0.1, -0.8), (k * 0.1, 0.5, -0.86), 0.05, arch=0.006)

    # A high side part brushed back in overlapping locks. The roots
    # sweep across the temples and the ends disappear under the bun.
    opt(m, 'hairPart', 'head')
    B.hair(m, 2.25).mat(lod=1)
    for i in range(-6,6):
        a = .195*i+.08
        x, z = math.sin(a), math.cos(a)
        B.lock(m, (x,.43+.07*abs(x),z), (.27*x,.65,-.9), .028,
               out=(.002,.013), arch=.021+.004*math.sin(i), n=9, t=.005)
    for k in (-1,1):
        B.lock(m, (-.28,.69,.83), (.86*k,.31,.50), .032,
               out=(.008,.012), arch=.017, n=7, t=.006)
        B.lock(m, (.84*k,.4,.6), (.91*k,.03,.46), .012,
               out=(.013,.01), arch=.012, tip=(0,-.048,.005), n=7, t=.004)

    # Hair tied at the nape stays below the crown and brim of a straw hat.
    opt(m, 'hairLowBun', 'head')
    B.hair(m).mat(lod=0)
    knot = B.on_skull(0, -.34, -.94, .020)
    m.sphere(.049, 14, 9, at=tuple(knot), scale=(1.14,.82,.85))

    opt(m, 'hairLong', 'head')
    folk_hair.build(m, 'long')
    B.scalp(m, grow=.015, lod=2)
    opt(m, 'hairLongLower', 'head')
    folk_hair.build(m, 'long', lower=True)
    B.hair(m).mat(lod=2)
    rows = []
    for y, w, z in ((HC + 0.04, 0.15, -0.17), (HC - 0.12, 0.165, -0.15), (HC - 0.3, 0.12, -0.13)):
        rows.append([(w * math.sin(a), y, z + 0.11 * (1 - math.cos(a))) for a in (-1.5, -0.75, 0.0, 0.75, 1.5)])
    B.grid(m, rows, (0, HC - 0.1, 0.3))

    # a crest of overlapping fins
    opt(m, 'hairMohawk', 'head'); B.hair(m).mat(lod=1)
    for i in range(6):
        a = -0.62 + i * 0.46
        b = B.on_skull(0, math.cos(a), -math.sin(a) + 0.1, -0.01)
        up = np.array([0.0, math.cos(a + 0.3), -math.sin(a + 0.3)])
        h = 0.105 + 0.03 * math.sin((i + 0.5) / 6 * PI)
        B.lockp(m, [b, b + up * h * 0.35, b + up * h * 0.72 + np.array([0, 0, -0.008]), b + up * h + np.array([0, 0, -0.02])], [(1 if i % 2 else -1, 0, 0)] * 4, 0.062, t=0.016)
    B.hair(m).mat(lod=2)
    m.box(0.03, 0.1, 0.3, at=(0, HC + 0.19, -0.02), rot=(-0.15, 0, 0), bevel=0)

    opt(m, 'hairPonytail', 'head')
    b = B.on_skull(0, 0.45, -0.9, 0.0)
    m.mat(slot='accent', surf='cloth', metal=0, rough=0.8, emit=0, lod=0)
    m.sphere(0.03, 6, 4, at=tuple(b + np.asarray((0, 0, -0.012))))
    B.hair(m).mat(lod=1)
    for i, (dx, w, L) in enumerate(((0.0, 0.05, 0.3), (0.022, 0.04, 0.26), (-0.022, 0.04, 0.27))):
        q = b + np.array([dx, 0, -0.02])
        B.lockp(m, [q, q + np.array([dx * 0.5, -0.03, -0.06]), q + np.array([dx, -0.15, -0.085 - 0.01 * i]), q + np.array([dx * 1.5 + 0.01, L * -1.0, -0.05])],
                [(0, 0.5, -1), (0, 0.2, -1), (0, 0, -1), (0, 0, -1)], w, t=w * 0.6)
    for k in (1, -1): B.lock(m, (k * 0.8, 0.36, 0.42), (k * 0.2, 0.5, -0.86), 0.052, arch=0.006)
    B.hair(m).mat(lod=2)
    m.tube([tuple(b), tuple(b + np.asarray((0, -0.02, -0.07))), tuple(b + np.asarray((0.01, -0.28, -0.06)))], 0.04, seg=4, r_end=0.012)

    # a single thick braid down the back, tied at the end
    opt(m, 'hairBraid', 'head'); B.hair(m).mat(lod=0)
    b = B.on_skull(0, 0.2, -0.98, 0.0)
    for i in range(5):
        q = b + np.array([0.012 * (1 if i % 2 else -1), -0.062 * i - 0.01, -0.012 + 0.012 * i - 0.004 * i * i])
        m.sphere(0.036 - 0.003 * i, 6, 4, at=tuple(q), scale=(1.15, 1.0, 0.8))
    m.mat(slot='accent', surf='cloth', metal=0, rough=0.8, emit=0, lod=1)
    m.cyl(0.022, 0.022, 0.02, 6, at=tuple(b + np.array([0, -0.33, -0.03])))
    opt(m, 'hairBraidSides', 'head')
    B.hair(m).mat(lod=1)
    for k in (1, -1):
        B.lock(m, (k * 0.8, 0.36, 0.42), (k * 0.25, 0.3, -0.9), 0.052, arch=0.006)
        B.lock(m, (k * 0.55, -0.2, -0.8), (k * 0.12, 0.1, -0.98), 0.05, arch=0.006)

    opt(m, 'hairCurly', 'head')
    folk_hair.build(m, 'curls')
    B.hair(m).mat(lod=2)
    B.cap(m, lambda a: B.hairline(a), .025, edge=.005, A=B.CAP_A_FAR, rows=(0,.35,.72))

    # a bob: cut straight above the brows, falling past the ears to the jaw, its edge turned under
    opt(m, 'hairBob', 'head')
    bob = lambda a: tab([(0.0, 0.3), (0.62, 0.3), (0.8, 0.24), (0.96, -0.3), (1.2, -0.5), (PI, -0.56)], a)
    B.hair(m).mat(lod=1)
    B.cap(m, bob, 0.026, edge=0.006, roll=0.012, A=[0.0, 0.3, 0.62, 0.8, 0.96, 1.2, 1.6, 2.0, 2.5, PI])
    B.hair(m).mat(lod=2)
    B.cap(m, bob, 0.026, edge=0.012, A=B.CAP_A_FAR, rows=(0.0, 0.4, 0.8))
    m.mat(lod=0)


# ---- hats ------------------------------------------------------------------------------------
def yardmaster(m):
    """Odell's battered felt hat and leather shoulder cape carry the guild's brass seal."""
    opt(m, 'hatFelt', 'head')
    for lod, seg in [(1,32),(2,12)]:
        m.fixed(0x494239,surf='cloth',rough=0.98,texel=1.3,lod=lod)
        rows=[]
        for h,rx,rz in [(0.067,0.26,0.28),(0.073,0.261,0.28),(0.081,0.202,0.217),
                         (0.084,0.166,0.183),(0.129,0.165,0.179),(0.212,0.136,0.135),
                         (0.233,0.104,0.11),(0.211,0.077,0.087),(0.209,0.015,0.022)]:
            row=[]
            for j in range(seg):
                a=2*PI*j/seg
                lift=max(0,rx-0.168)*(0.38*math.sin(a)**2-0.13*math.cos(a)+0.24*math.sin(2*a))
                pinch=max(0,(h-0.125)/0.11) * max(0,math.cos(a)) * math.sin(a)**2
                indent=0.026*pinch+0.011*math.cos(a*3+0.4)*max(0,(h-0.16)/0.07)
                row.append(((rx-indent)*math.sin(a)+0.008*(h/0.23),HC+h+lift,
                            (rz-indent)*math.cos(a)-0.012))
            rows.append(row)
        m.loft(rows,close_start=False)
        m.fixed(0x563d2e,surf='leather',rough=0.79,texel=1.1,lod=lod)
        m.loft([B.ell(HC+y,rx,rz,cz=-0.012,seg=seg) for y,rx,rz in
                [(0.083,0.171,0.186),(0.095,0.172,0.187),(0.121,0.168,0.183)]],close_start=False,close_end=False)
    m.fixed(0xb89459,surf='metal',metal=0.65,rough=0.55,texel=1,lod=1)
    m.cyl(0.022,0.022,0.01,10,at=(0.103,HC+0.105,0.134),rot=(PI/2,0,0.58))
    opt(m,'mantle','chest')
    for lod,seg in [(1,40),(2,12)]:
        rows=[]
        cuts=(0,.07,.14,.23,.40,.58,.74,.87,.95,1) if lod==1 else (0,.14,.40,.74,1)
        for t in cuts:
            row=[]
            for j in range(seg):
                a=2*PI*j/seg
                # Long folds radiate from the collar. The overlap falls to
                # one side of the clasp and pulls the front hem down.
                sa,ca=math.sin(a),math.cos(a)
                lap=max(0,ca)**14*max(0,1-abs(sa+.14)*3.4)
                roll=.012*math.exp(-((t-.08)/.055)**2)
                fold=t*(.009*math.sin(7*a+.72*t)+.005*math.sin(13*a-t))+.016*t*lap+roll
                rx=.107+.224*math.sin(t*PI/2)+fold
                rz=.106+.118*math.sin(t*PI/2)+fold
                drop=.164+.016*sa+.044*(1-ca)+.049*lap
                shoulder=.047*sa*sa*math.sin(PI*t)
                row.append((rx*sa,.283+shoulder-drop*t**1.62+fold*.34,rz*ca-.003))
            rows.append(row)
        m.fixed(0x68503a,surf='leather',rough=0.82,texel=1.4,lod=lod)
        # A folded hem closes the garment surface so its underside has a consistent winding.
        lining=[(x*0.975,y+0.001,z*0.97) for x,y,z in rows[-1]]
        m.loft(list(reversed(rows)),close_start=False,close_end=False)
        m.loft([lining,rows[-1]],close_start=False,close_end=False)
        if lod==1:
            m.fixed(0xb18a59,surf='leather',rough=.79,texel=1)
            for row,radius in ((rows[-1],.0045),(rows[-2],.002),(rows[1],.003)):
                m.tube(row+[row[0]],radius,seg=5)
            m.tube([(row[-1][0],row[-1][1],row[-1][2]+.002) for row in rows],.0035,seg=5)
    m.fixed(0xb59968,surf='metal',metal=0.67,rough=0.51,texel=1,lod=1)
    for x in (-0.039,0.039):
        m.sphere(.014,8,5,at=(x,.18,.221),scale=(1,1,.75))
    m.tube([(-.039,.18,.226),(-.018,.161,.232),(0,.156,.234),(.018,.161,.232),(.039,.18,.226)],.004,seg=5)
    m.bolt((0,.154,.235),.012,(0,0,1))
    # His waistcoat carries two fastening rows and a pocket-watch chain.
    for x in (-0.064,0.064):
        for y in (0.053,-0.011,-0.075):
            m.sphere(0.009,7,4,at=(x,y,B.chest_z(Y_CHEST+y,x)+0.016),scale=(1,1,0.45))
    points=[]
    for j in range(16):
        t=j/15
        x=-0.062+0.196*t
        y=-0.074+0.035*t-0.067*math.sin(t*PI)
        points.append((x,y,B.chest_z(Y_CHEST+y,x)+0.021))
    m.tube(points,0.0045,seg=5)
    m.mat(lod=0)


def hats(m):
    b = opt(m, 'hatGoggles', 'head')
    K.goggles(m, b, lod=1)

    # hard hat: a shell with a crest, a brim all round that juts in front, a badge; it sits down over the brow
    opt(m, 'hatHardhat', 'head')
    m.mat(slot='accent', surf='paint', metal=0.1, rough=0.5, emit=0, texel=1.2, lod=1)
    m.push(at=(0, HC + 0.062, -0.004), rot=(-0.07, 0, 0))
    # (round enough that a close-up shows a pressed shell, not its panels)
    R = [(0.006, 0.177, 0.197), (0.03, 0.1775, 0.1975), (0.05, 0.176, 0.196), (0.073, 0.170, 0.190), (0.094, 0.160, 0.180), (0.114, 0.145, 0.164), (0.132, 0.126, 0.144),
         (0.146, 0.101, 0.117), (0.157, 0.072, 0.086), (0.163, 0.049, 0.059), (0.166, 0.026, 0.032)]
    m.loft([B.ell(y, rx, rz, seg=26, p=2.15) for y, rx, rz in R], close_start=False)
    R = [(0.012, 0.176, 0.194, 0.194), (0.004, 0.198, 0.236, 0.21), (-0.002, 0.213, 0.264, 0.224), (-0.011, 0.209, 0.259, 0.22), (-0.012, 0.168, 0.186, 0.186)]
    m.loft([B.ell(y, rx, rz, seg=26, p=2.1, rzb=rb) for y, rx, rz, rb in R], close_start=False, close_end=False)
    m.mat(slot='accent', surf='flat', metal=0.0, rough=0.6, emit=0, texel=1.2, lod=1)      # the crest: plain, so no chipped edge runs down it
    m.tube([(0, 0.02, 0.2), (0, 0.1, 0.176), (0, 0.158, 0.09), (0, 0.172, 0.0), (0, 0.158, -0.09), (0, 0.1, -0.176), (0, 0.02, -0.198)], 0.016, seg=8)
    m.fixed(0x2a2a2e, surf='rubber', rough=0.9, texel=0.5)
    m.cyl(0.171, 0.171, 0.018, 12, at=(0, -0.004, 0), scale=(1, 1, 1.1), cap=False)          # the band inside, seen under the brim
    m.fixed(CREAM, surf='flat', rough=0.7, texel=0.8)
    m.box(0.052, 0.042, 0.01, at=(0, 0.062, 0.194), rot=(-0.12, 0, 0), bevel=0.003)
    m.mat(slot='accent', surf='paint', metal=0.1, rough=0.5, emit=0, texel=0.5, lod=2)
    R = [(-0.006, 0.21, 0.26, 0.22), (0.01, 0.176, 0.196, 0.196), (0.09, 0.160, 0.180, 0.18), (0.15, 0.08, 0.09, 0.09)]
    m.loft([B.ell(y, rx, rz, seg=8, p=2.1, rzb=rb) for y, rx, rz, rb in R], close_start=False)
    m.pop()

    # cap: a soft crown, a stiff curved bill, a button on top
    opt(m, 'hatCap', 'head')
    line = lambda a: tab([(0.0, 0.37), (0.9, 0.33), (1.6, 0.2), (2.4, 0.03), (PI, 0.0)], a)
    B.cloth(m, 'accent', 1.1).mat(lod=1)
    B.cap(m, line, 0.021, edge=0.014, roll=0.004, A=[0.0, 0.18, 0.36, 0.56, 0.76, 0.96, 1.16, 1.38, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 2.97, PI],
          rows=(0.0, 0.08, 0.2, 0.34, 0.48, 0.62, 0.74, 0.85, 0.94))
    secs = []
    for i in range(13):
        a = -0.78 + 1.56 * i / 12
        c = math.sqrt(1 - line(a) ** 2)
        d = np.array([math.sin(a) * c, line(a), math.cos(a) * c])
        p = np.asarray(B.skull_point(d[0], d[1], d[2], 0.016))
        reach = 0.115 * math.cos(a * 1.35) ** 0.6
        q = p + np.array([math.sin(a) * 0.35 * reach, -0.022 - 0.02 * (a / 0.78) ** 2, reach])
        secs.append([tuple(p + np.array([0, 0.006, -0.01])), tuple(q + np.array([0, 0.004, 0])), tuple(q - np.array([0, 0.004, 0])), tuple(p - np.array([0, 0.006, 0.01]))])
    m.loft(secs)
    m.sphere(0.016, 6, 3, at=tuple(B.on_skull(0, 1, -0.05, 0.022)), scale=(1, 0.6, 1))
    m.fixed(CREAM, surf='flat', rough=0.7, texel=0.8)
    m.box(0.055, 0.044, 0.008, at=tuple(B.on_skull(0, 0.62, 0.78, 0.021)), rot=(-0.62, 0, 0), bevel=0.003)
    B.cloth(m, 'accent', 0.5).mat(lod=2)
    B.cap(m, line, 0.021, edge=0.014, A=B.CAP_A_FAR, rows=(0.0, 0.4, 0.8))
    m.box(0.17, 0.012, 0.11, at=(0, HC + 0.05, 0.2), rot=(0.2, 0, 0), bevel=0)

    # hood: frames the face, a rolled edge, a cowl lying on the shoulders
    opt(m, 'hatHood', 'head')
    # Cut the opening from the forehead to the throat. Below the neck the same
    # two panels flare over the cape, with extra cloth gathered at the nape.
    # Each station gives height, half-width, front/back depths and face opening.
    cut = [
        (-.204,.220,.178,.220,.25),(-.198,.223,.180,.225,.28),
        (-.177,.207,.155,.208,.41),(-.148,.178,.133,.194,.57),
        (-.119,.169,.144,.203,.76),(-.080,.175,.163,.213,.91),
        (-.028,.178,.173,.225,.98),(.022,.181,.189,.232,.98),
        (.068,.179,.203,.235,.87),(.100,.172,.207,.231,.65),
        (.123,.161,.187,.223,.38),(.139,.151,.179,.212,0),
        (.156,.131,.154,.198,0),(.174,.103,.116,.168,0),
        (.184,.072,.073,.136,0),(.186,.039,.034,.116,0),
        (.183,.008,.009,.099,0)]
    for lod,segments in ((1,40),(2,16)):
        B.cloth(m,'top',1.35).mat(lod=lod)
        rows=[]
        for y,rx,front,back,opening in cut:
            row=[]
            for j in range(segments+1):
                a=opening+(2*PI-2*opening)*j/segments
                ca,sa=math.cos(a),math.sin(a)
                # Gathered fullness at the shoulders flattens towards the crown.
                gathers=1+(.055*math.cos(9*a+6*y)+.028*math.cos(5*a-8*y))*max(0,min(1,(-y+.052)/.18))
                row.append((rx*sa*gathers, HC+y-.006*sa*sa,
                            (front if ca>0 else back)*ca*gathers-.012))
            rows.append(row)
        shell = B.grid(m,rows,(0,HC,-.025))
        m.p_type[m.v_prim[shell.start]]=7
        # The lining turns back at the opening. Its inward-facing surface is
        # visible above the far temple and behind the neck as the head turns.
        lining=[(x*.978,HC+(y-HC)*.98,z*.976) for row in rows for x,y,z in row]
        inward=[tuple(reversed([v-shell.start for v in f])) for f in m.F[-(len(rows)-1)*segments:]]
        m.fixed(0x3a3930,surf='cloth',rough=.95,texel=.50,lod=lod)
        m.mesh(lining,inward,recalc=False)
        B.cloth(m,'top',1.35).mat(lod=lod)
        # A narrow folded facing returns inside the opening. The seam runs up
        # around the brow in one continuous piece and an underlayer shows at its edge.
        last=next(i for i,station in enumerate(cut) if station[-1]==0)
        edge=[r[0] for r in rows[:last+1]]+[r[-1] for r in reversed(rows[:last])]
        inner=[(x*.97,y+.002,z-.009) for x,y,z in edge]
        B.grid(m,[edge,inner],(0,HC,-.02))
        m.tube(edge,.0038 if lod==1 else .004,seg=6 if lod==1 else 4)
        if lod==1:
            seam=[r[segments//2] for r in rows]
            m.tube(seam,.0025,seg=5)
            m.tube(rows[0],.0035,seg=5)

    opt(m, 'hatWeldmask', 'head')
    weldshield.build(m)

    # Plaited straw flares outward at the brim, then turns back up a pinched
    # crown. The ribbon is fitted to exactly the same oval at both hems.
    opt(m, 'hatStrawhat', 'head')
    for lod, segments in [(1, 40), (2, 14)]:
        m.fixed(STRAW, surf='knit', rough=.91, texel=1.4, lod=lod)
        def straw_ring(rx, rz, y, curl=0, pinch=0):
            row = []
            for j in range(segments):
                a = j*2*PI/segments
                roll = curl*(.7*math.sin(a)**2-.35*math.cos(a)+.18*math.sin(2*a))
                dent = pinch*max(0,math.cos(a))*math.sin(2*a)**2
                row.append(((rx-dent)*math.sin(a), HC+y+roll, (rz-dent)*math.cos(a)-.012))
            return row
        profile = [(.149,.171,.060,0,0),(.244,.278,.042,.018,0),(.256,.291,.040,.024,0),
                   (.258,.293,.043,.024,0),(.255,.290,.047,.024,0),(.231,.267,.051,.015,0),
                   (.165,.185,.074,0,0),(.162,.182,.102,0,0),(.158,.178,.133,0,0),
                   (.146,.163,.170,0,.014),(.123,.148,.199,0,.016),(.095,.118,.204,0,.014),
                   (.071,.090,.182,0,.01),(.018,.024,.178,0,0)]
        m.loft([straw_ring(*v) for v in profile],close_start=False)
        B.cloth(m,'accent',1.1).mat(lod=lod)
        # The 2.5 mm stand-off is measured from the crown at the same heights.
        m.loft([straw_ring(rx+.0025,rz+.0025,y) for rx,rz,y in [
            (.165,.185,.075),(.162,.182,.102),(.159,.179,.124)]], close_start=False,close_end=False)

    # bandana: tied tight over the crown, knotted behind with two tails
    opt(m, 'hatBandana', 'head')
    line = lambda a: tab([(0.0, 0.41), (1.0, 0.37), (1.6, 0.27), (2.4, 0.0), (PI, -0.06)], a)
    B.cloth(m, 'accent', 1.0).mat(lod=1)
    B.cap(m, line, 0.018, edge=0.013, roll=0.004, A=[0.0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, PI])
    for k in (1, -1):
        p = B.on_skull(k * 0.12, 0.05, -0.99, 0.012)
        m.box(0.04, 0.13, 0.01, at=tuple(p + np.asarray((k * 0.016, -0.062, -0.014))), rot=(0.3, 0, k * 0.3), bevel=0.003)
    m.sphere(0.028, 6, 4, at=tuple(B.on_skull(0, 0.02, -1.0, 0.018)))
    B.cloth(m, 'accent', 0.5).mat(lod=2)
    B.cap(m, line, 0.018, edge=0.013, A=B.CAP_A_FAR, rows=(0.0, 0.4, 0.8))
    m.mat(lod=0)


# ---- kit -------------------------------------------------------------------------------------
def slab(m, xs, ys, out, back=False):
    """A panel on the chest whose edges turn down to it, so it has thickness from every side."""
    e = 0.006
    X = [xs[0] - e] + list(xs) + [xs[-1] + e]; Y = [ys[0] - e] + list(ys) + [ys[-1] + e]
    rows = []
    for j, y in enumerate(Y):
        row = []
        for i, x in enumerate(X):
            o = 0.0005 if j in (0, len(Y) - 1) or i in (0, len(X) - 1) else out
            row.append((x, y, B.chest_z(Y_CHEST + y, x, back) + (-o if back else o)))
        rows.append(row)
    return B.grid(m, rows, (0, Y[len(Y) // 2], 0))


def kit(m):
    # scarf: wound twice round the neck, knotted at the front with two ends hanging
    opt(m, 'scarf', 'chest')
    neckerchief.build(m)

    # apron: a leather bib on a neck strap, a skirt to the knee with a pocket, tied at the back
    opt(m, 'apron', 'chest')
    m.fixed(APRON, surf='leather', rough=0.75, texel=1.0, lod=1)
    # The bib narrows under the arms. Its rolled lip and brass eyes take the
    # load of the neck strap. Follow each side of the belt up over the yoke.
    for far in (False, True):
        m.fixed(APRON, surf='leather', rough=.79, texel=.6 if far else 1.3, lod=2 if far else 1)
        rows = []
        for y, width in ((-.175,.143),(-.09,.142),(.0,.129),(.068,.111),(.103,.094),(.109,.094)):
            row = []
            for u in (-1.,-.65,0.,.65,1.):
                x = u*width
                turn = .004 if y==.103 else 0.
                z = B.chest_z(Y_CHEST+y,x)+.017+turn+.003*(1.-u*u)
                row.append((x,y,z))
            rows.append(row)
        B.grid(m, rows, (0,0,0))
        if far: continue
        for sign in (-1,1):
            rows = []
            for y,x,back in ((.085,.077,False),(.111,.077,False),(.155,.09,False),
                             (.188,.1,False),(.218,.098,False),(.244,.085,False),
                             (.261,.065,False),(.262,.064,True),(.238,.076,True),
                             (.202,.081,True),(.158,.087,True)):
                across = []
                for side in (-1,0,1):
                    px = sign*x+side*.010
                    z = B.chest_z(Y_CHEST+y,px,back)
                    across.append((px,y,z+(-1 if back else 1)*(.015+(.002 if side==0 else 0))))
                rows.append(across)
            m.fixed(0x694c35,surf='leather',rough=.72,texel=1.3)
            B.grid(m,rows,(0,.18,0))
            y=.098
            m.fixed(0xa48652,surf='metal',metal=.67,rough=.49,texel=.8)
            m.cyl(.0045,.005,.0035,9,at=(sign*.077,y,B.chest_z(Y_CHEST+y,.077)+.024),rot=(PI/2,0,0))
        m.fixed(0x684831,surf='leather',rough=.78,texel=1.2)
        pocket = []
        for y,w,bulge in ((-.083,.046,.001),(-.072,.065,.004),(-.014,.067,.013),(-.009,.067,.015)):
            pocket.append([(x*w,y,B.chest_z(Y_CHEST+y,x*w)+.021+bulge*(1.-abs(x)*.65)) for x in (-1.,-.60,0.,.60,1.)])
        B.grid(m,pocket,(0,-.04,0))
    opt(m, 'apron', 'hips', '_skirt')
    m.fixed(APRON, surf='leather', rough=0.75, texel=1.0, lod=0)
    rows = []
    for y, w, z in ((0.1, 0.165, 0.132), (-0.05, 0.19, 0.161), (-0.2, 0.2, 0.186), (-0.34, 0.2, 0.21)):
        rows.append([(w * math.sin(a), y, z - 0.047 * (1 - math.cos(a))) for a in (-1.25, -0.8, -0.4, 0.0, 0.4, 0.8, 1.25)])
    B.grid(m, rows, (0, -0.1, -1.0))
    m.mat(lod=1)
    B.grid(m, [[(x, y, z - 0.008) for x, y, z in r] for r in rows], (0, -0.1, 2.0))
    m.fixed(0x5e3e28, surf='leather', rough=0.75, texel=0.9)
    m.box(0.15, 0.09, 0.026, at=(0, -0.12, 0.184), rot=(-0.04, 0, 0), bevel=0.009)
    B.leather(m, 'leather', 0.6)
    R = [(0.998, 0.184, 0.135), (1.03, 0.184, 0.135)]
    with At(m, 'hips'):
        m.on('opt_apron_skirt')
        m.loft([B.ell(y, rx, rz, seg=12, p=2.25) for y, rx, rz in R], close_start=False, close_end=False)
    m.mat(lod=0)

    opt(m, 'backpack', 'chest')
    z = -0.2
    m.fixed(PACK, surf='cloth', rough=0.85, texel=1.0, lod=1); B.region(m, 'pack')
    m.box(0.27, 0.3, 0.15, at=(0, 0.02, z), bevel=0.035, seg=2)
    m.fixed(0x86735c, surf='cloth', rough=0.85, texel=1.0)
    m.box(0.26, 0.11, 0.166, at=(0, 0.135, z - 0.003), bevel=0.03)
    m.steel(texel=0.8)
    m.box(0.05, 0.04, 0.02, at=(0, 0.092, z - 0.086), bevel=0.006)
    B.knit(m, 'accent', 0.9)
    m.cyl(0.058, 0.058, 0.3, 9, at=(0, 0.232, z + 0.01), rot=(0, 0, PI / 2), bevel=0.014)
    m.fixed(PACK, surf='cloth', rough=0.85, texel=0.8)
    m.box(0.055, 0.13, 0.1, at=(0.15, -0.05, z + 0.005), bevel=0.018)
    m.steel(texel=0.8)
    m.cyl(0.037, 0.037, 0.12, 8, at=(-0.157, -0.04, z + 0.005), bevel=0.012)
    B.region(m, 'none')
    B.leather(m, 'leather', 0.8)
    for k in (1, -1):
        B.strap(m, [(k * (0.13 - 0.09 * max(0.0, y - 0.02)), y) for y in (-0.12, -0.05, 0.02, 0.09, 0.15, 0.2, 0.235, 0.257, 0.268)], 0.04, over=[(k * 0.108, y) for y in (0.268, 0.255, 0.225, 0.18)])
    m.fixed(PACK, surf='cloth', rough=0.85, texel=0.5, lod=2)
    m.box(0.27, 0.34, 0.15, at=(0, 0.04, z), bevel=0)
    B.knit(m, 'accent', 0.4)
    m.box(0.3, 0.1, 0.1, at=(0, 0.24, z + 0.01), bevel=0)
    m.mat(lod=0)

    b = opt(m, 'toolbelt', 'hips')
    K.toolbelt(m, b, lod=1)

    opt(m, 'cape', 'chest')
    B.cloth(m, 'accent', 1.0).mat(lod=1); B.region(m, 'drape')
    # a mantle over the shoulders and a drape down the back
    # (the hem stands clear of a broad chest: any closer and a heavy build's jacket comes through it in patches)
    R = [(0.25, 0.085, 0.152), (0.225, 0.15, 0.172), (0.205, 0.215, 0.18), (0.15, 0.262, 0.2), (0.09, 0.275, 0.212)]
    m.loft([B.ell(y, rx, rz, seg=20, p=2.2) for y, rx, rz in R], close_start=False, close_end=False)
    edge = B.ell(.091,.275,.212,seg=20,p=2.2)
    m.fixed(0xdaa55d,surf='metal',metal=.52,rough=.57)
    m.tube(edge+[edge[0]],.0045,seg=5)
    B.cloth(m,'accent',1.0)
    rows = []
    for y, w, z in ((0.12, 0.25, -0.15), (-0.1, 0.27, -0.17), (-0.32, 0.29, -0.19), (-0.52, 0.3, -0.2)):
        rows.append([(w * math.sin(a), y, z + 0.1 * (1 - math.cos(a)) + (0.012 * math.sin(a * 5.3) * (0.12 - y) if y < 0 else 0.0)) for a in (-1.3, -0.85, -0.4, 0.0, 0.4, 0.85, 1.3)])
    B.grid(m, rows, (0, -0.2, 2.0))
    B.grid(m, [[(x, y, z + 0.01) for x, y, z in r] for r in rows], (0, -0.2, -3.0))
    B.region(m, 'none')
    m.fixed(GOLD, surf='metal', metal=0.9, rough=0.35, texel=0.8)
    for k in (1, -1):
        m.sphere(0.028, 6, 4, at=(k * 0.125, 0.19, 0.166))
    B.cloth(m, 'accent', 0.5).mat(lod=2)
    R = [(0.25, 0.085, 0.152), (0.205, 0.215, 0.176), (0.09, 0.275, 0.168)]
    m.loft([B.ell(y, rx, rz, seg=6, p=2.2) for y, rx, rz in R], close_start=False, close_end=False)
    B.grid(m, [[r[0], r[3], r[6]] for r in rows[::3]], (0, -0.2, 2.0))
    B.grid(m, [[r[0], r[3], r[6]] for r in rows[::3]], (0, -0.2, -3.0))
    m.mat(lod=0)

    # arm bones are posed with +Z toward the elbow point, so on an arm the outside is -X for the left
    # pauldron: a domed cop over the shoulder, a lame under it, riveted; a strap across the chest holds it on
    opt(m, 'pauldron', 'armU_L')
    m.fixed(PLATE, surf='paint', metal=0.7, rough=0.42, texel=1.3, lod=1)
    m.push(at=(-0.03, -0.005, 0), rot=(0, 0, 0.4))
    # (a shallow cop with a raised boss and two lames under it: a full dome this size reads as a helmet
    # set down on the shoulder)
    m.lathe([(0.096, -0.03), (0.114, -0.034), (0.118, -0.024), (0.11, 0.01), (0.092, 0.03), (0.07, 0.041), (0.063, 0.049), (0.04, 0.058), (0.0, 0.062)], 10, scale=(1.04, 1, 1.12), cap=False)
    m.lathe([(0.092, -0.082), (0.104, -0.084), (0.108, -0.075), (0.108, -0.036), (0.098, -0.032)], 10, scale=(1.04, 1, 1.12), cap=False)
    m.lathe([(0.086, -0.128), (0.097, -0.13), (0.101, -0.121), (0.101, -0.086), (0.092, -0.082)], 10, scale=(1.04, 1, 1.12), cap=False)
    m.fixed(GOLD, surf='metal', metal=0.9, rough=0.35, texel=0.6)
    for a in (-1.0, 0.0, 1.0):
        m.sphere(0.011, 5, 3, at=(-0.113 * math.cos(a) * 1.04, -0.058, 0.113 * math.sin(a) * 1.12))
    m.fixed(PLATE, surf='paint', metal=0.7, rough=0.42, texel=0.5, lod=2)
    m.lathe([(0.1, -0.128), (0.118, -0.024), (0.092, 0.03), (0.0, 0.062)], 6, scale=(1.04, 1, 1.12), cap=False)
    m.pop()
    opt(m, 'pauldron', 'chest', '_strap')
    B.leather(m, 'leather', 0.8).mat(lod=1)
    B.strap(m, [(0.2 - 0.34 * t, 0.2 - 0.2 * t) for t in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)], 0.034)
    B.strap(m, [(0.2 - 0.34 * t, 0.2 - 0.2 * t) for t in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)], 0.034, back=True)
    m.steel(texel=0.8)
    m.box(0.044, 0.04, 0.012, at=(0.07, 0.124, B.chest_z(Y_CHEST + 0.124, 0.07) + 0.01), rot=(0, 0.2, 0.53), bevel=0.004)
    m.mat(lod=0)

    # facial hair: shaped masses with a clean line, moving with the jaw; stubble and the marks of age are layers on the skin
    cheek = lambda aa: tab([(0.0, -0.109), (0.16, -0.107), (0.3, -0.095), (0.42, -0.079), (0.6, -0.068), (0.9, -0.05), (1.2, -0.03), (1.42, -0.018)], aa)
    under = lambda aa: -0.159
    full_g = lambda aa, v: 0.0008 + B.sm(0.0, 0.25, v) * B.sm(1.0, 0.82, v) * (0.004 + 0.008 * B.sm(1.42, 1.0, aa) + 0.014 * math.exp(-(aa / 0.6) ** 2))
    full_d = lambda aa, v: (-0.042 * math.exp(-(aa / 0.6) ** 2) * B.sm(0.3, 0.75, v) * (1 - B.sm(0.86, 1.0, v)), 0.014 * math.exp(-(aa / 0.6) ** 2) * B.sm(0.3, 0.75, v) * (1 - B.sm(0.86, 1.0, v)))
    FULL = [-1.42, -1.2, -0.95, -0.7, -0.48, -0.3, -0.15, 0.0, 0.15, 0.3, 0.48, 0.7, 0.95, 1.2, 1.42]
    t_top = lambda aa: -0.0655 - 0.006 * B.sm(0.2, 0.42, aa)
    t_bot = lambda aa: -0.0845 - 0.012 * B.sm(0.16, 0.42, aa)
    t_g = lambda aa, v: 0.0008 + 0.0055 * math.sin(v * PI) ** 0.7 * (1 - 0.55 * B.sm(0.24, 0.42, aa)) * (0.6 + 0.4 * B.sm(0.0, 0.07, aa))
    TACHE = [-0.42, -0.31, -0.2, -0.1, -0.03, 0.03, 0.1, 0.2, 0.31, 0.42]
    chin = lambda aa: -0.108 + 0.016 * (aa / 0.46) ** 2
    goat_g = lambda aa, v: 0.0008 + B.sm(0.0, 0.3, v) * B.sm(1.0, 0.82, v) * 0.017 * B.sm(0.46, 0.2, aa)
    goat_d = lambda aa, v: (-0.036 * B.sm(0.46, 0.1, aa) * B.sm(0.3, 0.75, v) * (1 - B.sm(0.86, 1.0, v)), 0.012 * B.sm(0.46, 0.1, aa) * B.sm(0.3, 0.75, v) * (1 - B.sm(0.86, 1.0, v)))
    GOAT = [-0.46, -0.3, -0.15, 0.0, 0.15, 0.3, 0.46]
    folk_hair.facial_hair(m, 'beard', 'beard', opt)
    folk_hair.facial_hair(m, 'beard', 'goatee', opt)
    folk_hair.facial_hair(m, 'moustache', 'moustache', opt)
    face_mass(m, 'beard', 2, FULL[::2], cheek, under, 4, full_g, full_d)
    face_mass(m, 'moustache', 2, TACHE[1::3], t_top, t_bot, 3, t_g)
    face_mass(m, 'goatee', 2, GOAT[::2], chin, under, 4, goat_g, goat_d)
    spectacles(m)
    m.mat(lod=0)


def spectacles(m):
    """Rolled bronze eyewires, a saddle following the nose and hooked temple ends."""
    opt(m, 'glasses', 'head')
    profile = Path(__file__).resolve().parents[2] / 'src/entities/humanoid/spectacle-fit.json'
    fit = json.loads(profile.read_text())
    cx, cy, cz = (fit[key] for key in ('eyeX', 'eyeY', 'eyeZ'))
    rx, ry = fit['radiusX'], fit['radiusY']
    rim = lambda side, dx, dy: (side * (cx + dx), cy + dy, cz - fit['wrap']*dx + fit['tilt']*dy)
    m.fixed(0x846746, surf='metal', metal=0.77, rough=0.31, texel=0.6, lod=1)
    for side in (1, -1):
        # The bevelled eyeglass seats inside this wire. Its optical face uses the
        # same ellipse and rake at runtime, where the eye remains visible behind it.
        path = [rim(side, rx*math.cos(i*PI/16), ry*math.sin(i*PI/16)) for i in range(33)]
        m.tube(path, .00205, 6, closed_ends=False)
        # Riveted hinge, then an arm shaped to the temple and dipped behind the ear.
        end = rim(side, rx*math.cos(.18), ry*math.sin(.18))
        points = [(side*x, HC+y, z) for x, y, z in [
            (.104,-.007,.151),(.112,-.006,.134),(.119,-.004,.094),
            (.125,-.001,.052),(.129,.006,.015),(.132,.009,-.012),
            (.132,.008,-.025),(.130,.001,-.036),(.126,-.013,-.042),(.123,-.021,-.043)]]
        m.tube([end]+points, .00195, 6)
        m.cyl(.0031,.0031,.007,8,at=points[0])
        # Leather sleeves soften the end where the wire bears on the ear.
        m.fixed(0x4b342c, surf='leather', metal=0, rough=.62, texel=.55)
        m.tube(points[-4:], .0029, 6, r_end=.0023)
        m.fixed(0x846746, surf='metal', metal=.77, rough=.31, texel=.6)
    # Each foot is soldered to the inner upper quadrant of its eyewire.
    dx, dy = -rx*math.cos(.34), ry*math.sin(.34)
    x, y, z = rim(1,dx,dy)
    m.tube([(-x,y,z),(-.014,HC+.000,.165),(-.009,HC+.004,.163),
            (0,HC+.005,.163),(.009,HC+.004,.163),(.014,HC+.000,.165),(x,y,z)],.0021,6)


def adventurer(m):
    """Gear for the simulated adventurers of the living zone: each is one optional piece."""
    for s, k in SIDES:
        # bracers: leather over the forearm, strapped twice (worn over bare arms or long sleeves)
        opt(m, 'bracers', 'armF_' + s, '_' + s)
        B.leather(m, 'leather', 0.9).mat(lod=1)
        R = [(-0.125, 0.071), (-0.13, 0.078), (-0.19, 0.068), (-0.238, 0.054), (-0.242, 0.047)]
        m.loft([B.ell(y, r, r * 0.95, seg=8) for y, r in R], close_start=False, close_end=False)
        m.steel(texel=0.6)
        for y, r in ((-0.15, 0.0775), (-0.215, 0.064)):
            m.loft([B.ell(y + dy, r + dr, (r + dr) * 0.95, seg=8) for dy, dr in ((0.008, -0.003), (0.006, 0.0), (-0.006, 0.0), (-0.008, -0.003))], close_start=False, close_end=False)
        # knee pads: a hard cap on a strap
        opt(m, 'kneepads', 'shin_' + s, '_' + s)
        m.fixed(PLATE, surf='paint', metal=0.5, rough=0.5, texel=1.0, lod=1)
        m.sphere(0.07, 7, 5, at=(0, 0.004, 0.06), scale=(0.95, 1.1, 0.62))
        B.leather(m, 'leather', 0.6)
        m.cyl(0.094, 0.094, 0.024, 8, at=(0, -0.012, 0.004), cap=False)
    # quiver: slung across the back, fletchings showing over the right shoulder
    opt(m, 'quiver', 'chest')
    B.leather(m, 'leather', 0.9).mat(lod=0)
    m.push(at=(-0.06, 0.04, -0.19), rot=(0.12, 0, 0.42))
    m.cyl(0.05, 0.042, 0.4, 8, bevel=0.008)
    m.mat(lod=1)
    m.cyl(0.054, 0.054, 0.03, 8, at=(0, 0.17, 0), cap=False)
    m.mat(slot='accent', surf='cloth', metal=0, rough=0.8, emit=0)
    for i, (dx, dz) in enumerate(((0.0, 0.0), (0.02, 0.014), (-0.018, 0.012), (0.004, -0.02))):
        m.box(0.008, 0.07, 0.034, at=(dx, 0.245 + 0.01 * i, dz), rot=(0, i * 0.8, 0), bevel=0)
    m.pop()
    B.leather(m, 'leather', 0.7).mat(lod=1)
    B.strap(m, [(-0.2 + 0.36 * t, 0.2 - 0.26 * t) for t in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)], 0.03)
    # bandolier: a belt of pouches from the left shoulder to the right hip
    opt(m, 'bandolier', 'chest')
    B.leather(m, 'leather', 0.9).mat(lod=1)
    pts = [(0.2 - 0.36 * t, 0.2 - 0.3 * t) for t in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)]
    B.strap(m, pts, 0.046)
    B.strap(m, pts, 0.046, back=True)
    for t in (0.3, 0.52, 0.74):
        x, y = 0.2 - 0.36 * t, 0.2 - 0.3 * t
        m.box(0.05, 0.056, 0.03, at=(x, y, B.chest_z(Y_CHEST + y, x) + 0.02), rot=(0, x * 2.2, 0.69), bevel=0.008)
    m.mat(lod=0)


# ---- outfits ---------------------------------------------------------------------------------
def outfits(m):
    opt(m, 'hem', 'hips')
    m.mat(lod=1)
    B.hem(m, 'top', seg=14, bone='opt_hem')
    m.mat(lod=0)

    opt(m, 'vest', 'chest')
    guild_workwear.waistcoat(m)
    opt(m, 'overalls', 'chest')
    guild_workwear.overalls(m)

    for s, k in SIDES:
        opt(m, 'sleeves', 'armF_' + s, '_' + s)
        B.cloth(m, 'top', 1.0).mat(lod=1); B.region(m, 'none')
        R = [(-.062,.079),(-.117,.082),(-.129,.084),(-.144,.079),
             (-.173,.077),(-.194,.069),(-.218,.063),(-.239,.058)]
        m.loft([B.ell(y, r, r * 0.96, seg=10) for y, r in R], close_start=False, close_end=False)
        B.cloth(m, 'top2', 0.8)
        R = [(-0.232, 0.054), (-0.234, 0.062), (-0.262, 0.061), (-0.266, 0.047)]
        m.loft([B.ell(y, r, r * 0.96, seg=10) for y, r in R], close_start=False, close_end=False)
        # Turned cuff with a topstitched ridge, a closure and a dull brass stud.
        B.cloth(m, 'accent', 1.2)
        m.cyl(.0625,.0625,.005,12,at=(0,-.255,0),cap=False)
        B.leather(m,texel=1.3)
        m.box(.01,.052,.03,at=(-k*.061,-.24,0),bevel=.004)
        m.fixed(0xb2915b,surf='metal',metal=.61,rough=.49,texel=1.2)
        m.cyl(.007,.007,.006,8,at=(-k*.067,-.248,0),rot=(0,0,PI/2))
        B.cloth(m, 'top', 0.5).mat(lod=2)
        m.loft([B.ell(y, r, r * 0.96, seg=6) for y, r in ((-0.055, 0.083), (-0.16, 0.082), (-0.262, 0.058))], close_start=False, close_end=False)
    m.mat(lod=0)


def placket(m):
    """The strip the shirt buttons through, from the open collar to the belt (the collar itself is part of the shirt: base.torso)."""
    # A bib covers the lower fasteners. Each visible run follows the edge of
    # the overlapping shirt fronts instead of cutting the front of the apron.
    for tag, levels, buttons in (
        ('shirtFront',(-.19,-.12,-.04,.04,.08,.11),(-.146,-.058,.03)),
        ('shirtThroat',(.11,.13,.168,.2,.226,.24),(.147,.207)),
    ):
        opt(m,tag,'chest')
        B.cloth(m,'top',1.25); B.region(m,'band')
        rows = []
        for y in levels:
            xs = (-.013,.004,.012,.016)
            rows.append([(x,y,B.chest_z(Y_CHEST+y,x)+out) for x,out in zip(xs,(.010,.0115,.013,.009))])
        B.grid(m,rows,(0,.1,0))
        m.fixed(0x796754,surf='wood',rough=.48,texel=.8)
        for y in buttons:
            m.cyl(.0065,.0068,.0035,10,at=(.004,y,B.chest_z(Y_CHEST+y,.004)+.014),rot=(PI/2,0,0))
    B.region(m,'none')


def make():
    from people import cast_charts, trades
    m = Model('folk')
    m.skin_study = 'cast'
    m.finish_atlas = cast_charts.finish_atlas
    B.skeleton(m)
    # the body twice: full detail for near instances, and a stand-in with a sixth of the triangles
    # that far instances and the baked crowd copies use instead (kit brush `lod`)
    B.pelvis(m, 'bottom', lod=1); B.pelvis(m, 'bottom', seg=8, texel=0.5, lod=2)
    B.legs(m, 'bottom', lod=1); B.legs(m, 'bottom', seg=6, texel=0.5, lod=2)
    B.torso(m, 'top', 'top2', lod=1, collar='top2'); B.torso(m, 'top', 'top2', seg=8, texel=0.5, lod=2)
    B.belt(m, lod=1); B.belt(m, seg=8, lod=2)
    B.neck(m, seg=6, lod=2)
    B.arms(m, sleeve='top', fore='skin', seg=14, cuff=True, lod=1, cap='top2', round_cap=True); B.arms(m, sleeve='top', fore='skin', seg=6, texel=0.5, lod=2, cap='top2')
    B.hands(m, 'skin', texel=1.75, seg=7)
    B.boots(m, 'boots', cuff=('leather',), strap=True, seg=12, lod=1); B.boots(m, 'boots', cuff=('leather',), seg=6, texel=0.5, lod=2)
    m.mat(lod=1); placket(m); m.mat(lod=0)
    B.head(m, lod=1); B.head(m, texel=0.7, lod=2)
    B.eyes(m, lod=1, iris_radius=.0117); B.eyes(m, lod=2, iris_radius=.0117)
    
    hair(m)
    hats(m)
    yardmaster(m)
    kit(m)
    adventurer(m)
    outfits(m)
    trades.build(m, opt)
    guild_workwear.tailor(m, opt)
    return B.remember(m)


from people import complexion, workwear


def post(rgba, gb, cover):
    out = B.face_post(B.people_post(rgba,gb,cover),gb,cover,iris_radius=.0117)
    # Undyed warp shows through the faded green of the hood's weather side.
    hood=cover & (np.rint(gb['pinfo'][...,1])==7)
    if hood.any():
        xyz=gb['pos'][hood]
        grain=.014*np.sin(1930*xyz[:,0]+680*xyz[:,1]) * np.sin(1510*xyz[:,2]-910*xyz[:,1])
        warm=np.array([.81,.73,.65])
        out[...,:3][hood]=warm*(.88+.12*gb['ao'][...,0][hood]+grain)[:,None]
    return complexion.paint(workwear.paint(out,gb,cover,'folk'),gb,cover,'folk')
