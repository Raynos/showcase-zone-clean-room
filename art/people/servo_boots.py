"""
Servo Boots: a sprung ankle brace worn over Rook's boot. Steel heel counter and uprights, a leather
instep strap and calf band, brass spring housing, buckles and damper sleeve.

build(m, tier, part, side) writes on the bone the caller has set, one tier's increment at a time:

  part='foot'  in the foot bone's space: origin at the ankle joint, +z to the toe, the sole at
               y = -SK['ankle']. Use a child bone of foot_L / foot_R at the foot's origin.
  part='shin'  in the shin bone's space: origin at the knee, the ankle joint at y = -SK['shin'].
               Use a child bone of shin_L / shin_R at the shin's origin.
  side         +1 for the leg on +x, -1 for the other: the spring housing goes on the outside.
  tier         1, 2 or 3. Each call builds only what that tier adds, so three optional bones shown
               cumulatively (1, 1+2, 1+2+3) give the three upgrade levels.

  tier 1  foot: heel counter on the welt, instep strap with a brass buckle, a pair of leaf springs
          behind the heel, and the brass clock-spring housing on the ankle axis.
  tier 2  foot: a second leaf and a brass clamp on each spring.
          shin: a bearing ring round the housing, an upright, and a buckled leather calf band.
  tier 3  foot: a damper rod and coil spring standing on a lug behind the heel.
          shin: the brass damper sleeve the rod runs in, on two steel saddles.

Nothing reaches below the top of the sole stack, so the sole and its ground contact are untouched.
Everything that crosses the ankle either turns about the joint axis (housing and bearing ring) or
slides (rod in sleeve); see MOTION at the foot of the file. Near geometry is lod 1; a lod 2 stand-in
is built last. The brush is left changed.
"""
import math

from lib.kit import PI
from people import base as B
from people.base import SK

STEEL, DARK, BRASS = 0x8a8f93, 0x4b4f54, 0xb1883c
SOLE_TOP = -SK['ankle'] + 0.034          # top of the stacked leather sole
PIVOT_Z, PIVOT_X = 0.004, 0.097          # the housing: on the joint axis, outside the boot
ROD_Z = -0.123                           # the damper stands this far behind the joint
# the heel counter's inner face in plan (x, z), outer side first, round the back of the heel
_HEEL = [(.083, .128), (.082, .085), (.080, .035), (.080, -.02), (.075, -.06), (.059, -.088), (.033, -.103), (0, -.107),
         (-.033, -.103), (-.059, -.088), (-.075, -.06), (-.080, -.02), (-.080, .035), (-.082, .085), (-.083, .128)]


def _steel(m, lod=1): m.fixed(STEEL, surf='metal', metal=0.9, rough=0.42, texel=1.0, lod=lod)
def _dark(m, lod=1): m.fixed(DARK, surf='metal', metal=0.8, rough=0.55, texel=1.0, lod=lod)
def _brass(m, lod=1): m.fixed(BRASS, surf='metal', metal=0.9, rough=0.36, texel=1.0, lod=lod)


def _counter(m, lod):
    """A steel band standing on the welt round the heel, leaning in to the upper at its top edge."""
    y0, y1, t = SOLE_TOP + 0.001, SOLE_TOP + 0.036, 0.004
    pts = _HEEL if lod == 1 else _HEEL[::2]
    rings = []
    for x, z in pts:
        n = math.hypot(x, z + 0.02) or 1.0
        nx, nz = x / n, (z + 0.02) / n
        lean = 0.94 if z < 0.03 else 0.985
        rings.append([(x, y0, z), (x + nx * t, y0, z + nz * t), (x * lean + nx * t, y1, z * lean + nz * t), (x * lean, y1, z * lean)])
    m.loft(rings)
    if lod == 1:
        for x, z in (_HEEL[3], _HEEL[5], _HEEL[9], _HEEL[11]):
            n = math.hypot(x, z + 0.02)
            m.bolt((x * 0.97 + x / n * t, SOLE_TOP + 0.02, z * 0.97 + (z + 0.02) / n * t), 0.0045, (x / n, 0, (z + 0.02) / n))


def _instep(m, k):
    """A leather strap over the instep from one arm of the counter to the other, buckled on the outside."""
    rx, ry, cy, p, z0, z1 = 0.081, 0.047, -0.039, 2.4, 0.094, 0.122

    def at(a, out):
        s, c = math.sin(a), math.cos(a)
        return ((rx + out) * math.copysign(abs(s) ** (2 / p), s), cy + (ry + out) * math.copysign(abs(c) ** (2 / p), c))
    B.leather(m, 'leather', 0.8).mat(lod=1)
    rings = []
    for i in range(15):
        a = -1.9 + 3.8 * i / 14
        (xi, yi), (xo, yo) = at(a, 0.002), at(a, 0.0065)
        rings.append([(xi, yi, z0), (xo, yo, z0), (xo, yo, z1), (xi, yi, z1)])
    m.loft(rings)
    _brass(m)
    x, y = at(k * 0.95, 0.008)
    m.box(0.006, 0.03, 0.04, at=(x, y, (z0 + z1) / 2), rot=(0, 0, k * 0.62), bevel=0.002)
    _steel(m)
    m.strut((x, y, z0 - 0.003), (x, y, z1 + 0.003), 0.0022, seg=5)
    for s in (-1, 1):
        x, y = at(s * 1.78, 0.007)
        m.bolt((x, y, (z0 + z1) / 2), 0.0045, (s, 0, 0))


def _leaf(m, x, pts, w, t):
    """A flat spring leaf of width w and thickness t along a curve in the y-z plane."""
    rings = []
    for i, (y, z) in enumerate(pts):
        (ya, za), (yb, zb) = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
        dy, dz = yb - ya, zb - za
        n = math.hypot(dy, dz)
        ny, nz = dz / n * t / 2, -dy / n * t / 2
        rings.append([(x - w / 2, y - ny, z - nz), (x + w / 2, y - ny, z - nz), (x + w / 2, y + ny, z + nz), (x - w / 2, y + ny, z + nz)])
    m.loft(rings)


def _leaf_curve(off=0.0, frac=1.0):
    """The heel spring: riveted low on the counter, bowed out behind the heel, curling in to an eye at the Achilles."""
    ctrl = [(SOLE_TOP + 0.006, -0.1095), (SOLE_TOP + 0.02, -0.119), (-0.025, -0.130), (0.002, -0.126), (0.022, -0.110)]
    out = []
    n = 12
    for i in range(int(n * frac) + 1):
        u = i / n * (len(ctrl) - 1)
        j = min(int(u), len(ctrl) - 2); f = u - j
        p0, p1, p2, p3 = ctrl[max(j - 1, 0)], ctrl[j], ctrl[j + 1], ctrl[min(j + 2, len(ctrl) - 1)]
        c = [0.5 * (2 * p1[q] + (p2[q] - p0[q]) * f + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * f * f + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * f ** 3) for q in (0, 1)]
        out.append((c[0], c[1] - off))
    return out


def _springs(m, tier):
    for x in (-0.031, 0.031):
        if tier == 1:
            _steel(m)
            c = _leaf_curve()
            _leaf(m, x, c, 0.015, 0.0028)
            m.strut((x - 0.0095, c[-1][0], c[-1][1] + 0.003), (x + 0.0095, c[-1][0], c[-1][1] + 0.003), 0.0048, seg=8)     # the rolled eye
            m.bolt((x, SOLE_TOP + 0.011, -0.112), 0.004, (0, 0, -1))
        else:
            _dark(m)
            c = _leaf_curve(0.0032, 0.62)
            _leaf(m, x, c, 0.015, 0.0026)
            _brass(m)
            y, z = _leaf_curve()[4]  # a third of the way up the bow
            m.box(0.021, 0.011, 0.012, at=(x, y, z - 0.0016), rot=(-0.5, 0, 0), bevel=0.0015)
    if tier == 1:
        _steel(m)
        y, z = _leaf_curve()[-1]
        m.strut((-0.031, y, z + 0.003), (0.031, y, z + 0.003), 0.0026, seg=6)     # the pin through both eyes


def _housing(m, k, lod):
    """The clock-spring housing: a brass drum on the ankle axis, carried by a steel arm off the counter."""
    x0, x1 = k * (PIVOT_X - 0.007), k * (PIVOT_X + 0.006)
    _steel(m, lod)
    m.box(0.005, 0.05, 0.024, at=(k * 0.0865, SOLE_TOP + 0.045, PIVOT_Z - 0.001), rot=(0, 0, -k * 0.16), bevel=0 if lod == 2 else 0.0015)
    _brass(m, lod)
    m.strut((x0, 0, PIVOT_Z), (x1, 0, PIVOT_Z), 0.0255, seg=18 if lod == 1 else 8, bevel=0.0018 if lod == 1 else 0)
    if lod == 2: return
    # the spring itself, seen through the open face: a steel spiral from the arbor out to a post on the rim
    _steel(m)
    xs = x1 + k * 0.0012
    spiral = []
    for i in range(46):
        a = i / 45 * 2.4 * 2 * PI
        r = 0.006 + 0.0135 * i / 45
        spiral.append((xs, r * math.cos(a), PIVOT_Z + r * math.sin(a)))
    m.tube(spiral, 0.0016, seg=5)
    m.strut((xs - k * 0.001, spiral[-1][1], spiral[-1][2]), (xs + k * 0.0035, spiral[-1][1], spiral[-1][2]), 0.003, seg=6)
    m.bolt((x1 + k * 0.001, 0, PIVOT_Z), 0.0058, (k, 0, 0))
    # the inside of the ankle carries only a flat riveted boss, so the two boots pass each other
    m.strut((-k * 0.0845, 0, PIVOT_Z), (-k * 0.0885, 0, PIVOT_Z), 0.012, seg=10)
    m.box(0.004, 0.044, 0.02, at=(-k * 0.0845, SOLE_TOP + 0.046, PIVOT_Z - 0.001), rot=(0, 0, k * 0.1), bevel=0.001)


def _damper_foot(m):
    """Tier 3 on the foot: a lug on the back of the counter, the rod, its coil spring and a brass adjusting nut."""
    _steel(m)
    m.box(0.03, 0.013, 0.02, at=(0, SOLE_TOP + 0.02, ROD_Z + 0.007), bevel=0.002)
    m.strut((0, SOLE_TOP + 0.02, ROD_Z), (0, 0.06, ROD_Z), 0.0042, seg=8)
    coil = []
    y0, y1, turns = SOLE_TOP + 0.03, 0.008, 6.5
    for i in range(int(turns * 10) + 1):
        a = i / 10 * 2 * PI
        coil.append((0.0092 * math.cos(a), y0 + (y1 - y0) * i / (turns * 10), ROD_Z + 0.0092 * math.sin(a)))
    _dark(m)
    m.tube(coil, 0.002, seg=5)
    _brass(m)
    m.strut((0, y0 - 0.006, ROD_Z), (0, y0 - 0.001, ROD_Z), 0.0125, seg=10)
    m.strut((0, y1 + 0.001, ROD_Z), (0, y1 + 0.009, ROD_Z), 0.012, seg=6)


def _shin_brace(m, k, lod):
    """Tier 2 on the shin: a bearing ring round the housing, an upright, and a buckled calf band."""
    ya = -SK['shin']
    _steel(m, lod)
    if lod == 1:
        ring = [(k * PIVOT_X, ya + 0.0295 * math.cos(i / 20 * 2 * PI), PIVOT_Z + 0.0295 * math.sin(i / 20 * 2 * PI)) for i in range(21)]
        m.tube(ring, 0.0042, seg=6)
    # the upright leans back as it climbs, clear of the boot's own strap buckle
    a, b = (k * (PIVOT_X + 0.001), ya + 0.03, PIVOT_Z - 0.012), (k * 0.097, ya + 0.15, -0.026)
    d = [b[i] - a[i] for i in range(3)]
    L = math.sqrt(sum(v * v for v in d))
    m.box(0.005, L, 0.017, at=tuple((a[i] + b[i]) / 2 for i in range(3)), rot=(math.atan2(d[2], d[1]), 0, -math.atan2(d[0], d[1])), bevel=0 if lod == 2 else 0.0015)
    B.leather(m, 'leather', 0.8).mat(lod=lod)
    R = [(0.128, 0.0905), (0.13, 0.0985), (0.164, 0.0995), (0.166, 0.0915)]
    seg = 16 if lod == 1 else 8
    m.loft([B.ell(ya + y, r, r * 1.04, cz=0.004, seg=seg) for y, r in R], close_start=False, close_end=False)
    if lod == 2: return
    _steel(m)
    for dy in (-0.009, 0.009): m.bolt((k * 0.1005, ya + 0.147 + dy, -0.026), 0.004, (k, 0, 0))
    _brass(m)
    zf = 0.004 + 0.0995 * 1.04
    m.box(0.034, 0.042, 0.005, at=(k * 0.02, ya + 0.147, zf + 0.0045), bevel=0.0015)
    _steel(m)
    m.strut((k * 0.02, ya + 0.127, zf + 0.0075), (k * 0.02, ya + 0.167, zf + 0.0075), 0.0022, seg=5)


def _damper_shin(m):
    """Tier 3 on the shin: the brass sleeve the rod runs in, bell-mouthed below, on two steel saddles."""
    ya = -SK['shin']
    _brass(m)
    m.strut((0, ya + 0.046, ROD_Z), (0, ya + 0.162, ROD_Z), 0.0108, seg=12, bevel=0.0015)
    m.strut((0, ya + 0.03, ROD_Z), (0, ya + 0.047, ROD_Z), 0.0165, 0.0108, seg=12)
    m.strut((0, ya + 0.162, ROD_Z), (0, ya + 0.17, ROD_Z), 0.008, 0.005, seg=8)
    _steel(m)
    m.box(0.036, 0.013, 0.034, at=(0, ya + 0.147, -0.111), bevel=0.002)      # to the calf band
    m.box(0.03, 0.012, 0.034, at=(0, ya + 0.094, -0.107), bevel=0.002)       # onto the boot's ankle strap
    for y in (0.147, 0.094):
        for s in (-1, 1): m.bolt((s * 0.011, ya + y + 0.0065, -0.103), 0.003, (0, 1, 0))


def build(m, tier=1, part='foot', side=1):
    k = 1 if side >= 0 else -1
    if part == 'foot':
        if tier == 1:
            _steel(m); _counter(m, 1)
            _instep(m, k)
            _springs(m, 1)
            _housing(m, k, 1)
            _steel(m, 2); _counter(m, 2)
            _housing(m, k, 2)
        elif tier == 2:
            _springs(m, 2)
        else:
            _damper_foot(m)
    else:
        if tier == 2:
            _shin_brace(m, k, 1)
            _shin_brace(m, k, 2)
        elif tier == 3:
            _damper_shin(m)
    m.mat(lod=0)


# MOTION. The ankle turns about x through the foot bone's origin.
#  - housing and bearing ring are concentric with that axis, so they turn in each other at any angle.
#  - counter, strap, leaf springs: all on the foot. The spring eyes stand 0.110 behind the joint at
#    y = +0.022; toe-down by 25 degrees brings them 0.010 forward, to 0.014 off the boot shaft.
#  - damper: the rod (foot) stands 0.123 behind the joint, so ankle pitch moves it almost purely along
#    its length, 0.021 for every 10 degrees. Its tip is 0.030 inside the sleeve mouth at rest. It
#    stays inside, and inside the bore, from about 14 degrees toe-up to 15 degrees toe-down; past
#    that the tip leaves the bell mouth (toe-up) or leans through the sleeve wall (toe-down).
#  - ankle roll and twist are not accommodated: both halves assume a hinge.
