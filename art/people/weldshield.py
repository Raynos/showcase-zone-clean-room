"""
A shop eye shield worn flipped up: a leather suspension on the head, a pivot bracket at each temple,
and a curved riveted shell with a recessed dark glass cassette hinged between them.

build(m) writes on the bone the caller has set (opt_hatWeldmask) and leaves the brush changed. It
works in the head bone's space, the same as the other hats in folk.py: the origin is the neck joint
and the head centre is at (0, HC, 0). The suspension is laid on the registered skull
(base.on_skull), so it follows the head and not a nominal radius.

Near geometry is lod 0 and 1. A separate lod 2 stand-in (a band and a plain shell) is built last.
"""
import math

import numpy as np

from lib.kit import PI
from people import base as B
from people.base import HC

LIFT = 1.40          # how far the shell is swung up from the working position (radians)
BAND_OUT = 0.006     # the band's outer face above the skull
SHELL_X = 0.164      # half width of the shell at its pivots
SHELL_Z = 0.198      # reach of the shell in front of the pivot axis, working position
STEEL = 0x7b848f
BRACKET = 0x565d66
GLASS = 0x10151a


def _ring(a, dy):
    """Unit direction round the head at angle a from the face, at height fraction dy."""
    c = math.sqrt(max(0.0, 1 - dy * dy))
    return math.sin(a) * c, dy, math.cos(a) * c


def _band_dy(a):
    # high on the forehead, level over the temples, low under the back of the skull
    return 0.33 + 0.07 * math.cos(a) - 0.05 * max(0.0, -math.cos(a)) ** 2


def _band(m, seg, half=0.016, thick=0.0045):
    rings = []
    for i in range(seg + 1):
        a = 2 * PI * i / seg
        d = _ring(a, _band_dy(a))
        o = np.asarray(B.on_skull(*d, BAND_OUT))
        n = np.array([d[0], 0.0, d[2]]); n /= np.linalg.norm(n)
        up = np.array([0.0, half, 0.0]); i_ = o - n * thick
        rings.append([tuple(o + up), tuple(o - up), tuple(i_ - up), tuple(i_ + up)])
    m.loft(rings, close_start=False, close_end=False)


def _crown(m, seg=10, half=0.011, thick=0.004):
    """The strap over the top of the head, from one temple to the other."""
    rings = []
    for i in range(seg + 1):
        b = -1.22 + 2.44 * i / seg
        d = np.array([math.sin(b), math.cos(b), 0.06]); d /= np.linalg.norm(d)
        o = np.asarray(B.on_skull(*d, BAND_OUT)); i_ = o - d * thick
        z = np.array([0.0, 0.0, half])
        rings.append([tuple(o + z), tuple(o - z), tuple(i_ - z), tuple(i_ + z)])
    m.loft(rings)


def pivot():
    """The pivot centre on the wearer's left temple (x > 0), on the band; the right one mirrors it."""
    a = 1.48
    p = np.asarray(B.on_skull(*_ring(a, _band_dy(a)), BAND_OUT))
    return float(p[0]), float(p[1]), float(p[2])


def _edge(a):
    """Top and bottom of the shell at plan angle a (0 = front), working position, about the pivot axis."""
    s = abs(math.sin(a)) ** 5
    return 0.118 * (1 - s) + 0.036 * s, -0.232 * (1 - s) - 0.036 * s


def _shell_point(a, v, inset=0.0):
    """A point of the shell in its own frame: x lateral, y up, z forward of the pivot axis."""
    top, bot = _edge(a)
    y = bot + (top - bot) * v
    # the chin tucks in and the brow leans back; the cheeks stay flat where they meet the pivots
    front = 1 - abs(math.sin(a)) ** 3
    tuck = 1 - front * (0.13 * max(0.0, 0.3 - v) / 0.3 + 0.10 * max(0.0, v - 0.72) / 0.28) ** 1.0
    rx, rz = SHELL_X - inset, (SHELL_Z - inset) * tuck
    p = 2.6   # squarer than a circle in plan: a flat face plate and turned cheeks
    c, s = math.cos(a), math.sin(a)
    k = (abs(c) ** p + abs(s) ** p) ** (-1 / p)
    return rx * s * k, y, rz * c * k


def _shell(m, na, nv, thick=0.0045):
    secs = []
    for i in range(na + 1):
        a = -PI / 2 + PI * i / na
        outer = [_shell_point(a, j / nv) for j in range(nv + 1)]
        inner = [_shell_point(a, j / nv, thick) for j in range(nv, -1, -1)]
        secs.append(outer + inner)
    m.loft(secs)


def _rivet(m, a, v, r=0.0052):
    p = np.array(_shell_point(a, v)); q = np.array(_shell_point(a, v, 0.01))
    n = p - q; n /= np.linalg.norm(n)
    m.bolt(tuple(p), r, tuple(n))


def _cassette(m, lod):
    """The lens frame: a pressed steel surround standing proud of the shell, the dark glass set back in it."""
    y0, w, h = -0.052, 0.128, 0.058
    z = _shell_point(0, (y0 - _edge(0)[1]) / (_edge(0)[0] - _edge(0)[1]))[2]
    m.fixed(BRACKET, surf='paint', metal=0.6, rough=0.45, texel=1.2, lod=lod)
    for sy in (1, -1): m.box(w + 0.02, 0.012, 0.024, at=(0, y0 + sy * (h / 2 + 0.004), z + 0.004), bevel=0.003)
    for sx in (1, -1): m.box(0.012, h + 0.02, 0.024, at=(sx * (w / 2 + 0.004), y0, z + 0.004), bevel=0.003)
    m.fixed(GLASS, surf='dark', metal=0.2, rough=0.22, texel=0.8, lod=lod)
    m.box(w, h, 0.006, at=(0, y0, z + 0.002), bevel=0.0)
    if lod: return
    m.fixed(STEEL, surf='metal', metal=0.9, rough=0.4, texel=1.0, lod=0)
    for sx in (1, -1):
        for sy in (1, -1): m.bolt((sx * (w / 2 + 0.004), y0 + sy * (h / 2 + 0.004), z + 0.016), 0.0046, (0, 0, 1))
    # the spring clip that holds the glass, across the top bar
    m.box(0.05, 0.006, 0.006, at=(0, y0 + h / 2 + 0.004, z + 0.018), bevel=0.002)


def build(m):
    px, py, pz = pivot()

    # ---- suspension: the band round the head, the strap over the crown, the ratchet at the back
    B.leather(m, 'leather', 0.9).mat(lod=1)
    _band(m, 22)
    _crown(m)
    m.fixed(BRACKET, surf='paint', metal=0.5, rough=0.5, texel=1.0, lod=0)
    back = np.asarray(B.on_skull(*_ring(PI, _band_dy(PI)), BAND_OUT + 0.004))
    m.cyl(0.017, 0.017, 0.012, 10, at=tuple(back), rot=(PI / 2, 0, 0), bevel=0.003)
    m.box(0.05, 0.026, 0.008, at=tuple(back + np.array([0, 0, 0.003])), bevel=0.002)

    # ---- pivot brackets: a plate riveted to the band, a stud through the shell cheek, a friction knob outside
    for k in (1, -1):
        x = k * px
        m.fixed(BRACKET, surf='paint', metal=0.6, rough=0.45, texel=1.2, lod=1)
        m.box(0.006, 0.046, 0.056, at=(x + k * 0.003, py, pz), bevel=0.002)
        m.fixed(STEEL, surf='metal', metal=0.9, rough=0.4, texel=1.0, lod=0)
        for dz in (-0.02, 0.02): m.bolt((x + k * 0.006, py - 0.012, pz + dz), 0.004, (k, 0, 0))
        m.strut((x + k * 0.004, py, pz), (k * (SHELL_X + 0.012), py, pz), 0.006, 0.006, 6)
        m.fixed(0x2c3036, surf='rubber', rough=0.85, texel=0.9, lod=1)
        m.cyl(0.019, 0.019, 0.012, 10, at=(k * (SHELL_X + 0.012), py, pz), rot=(0, 0, PI / 2), bevel=0.003)

    # ---- the shell, swung up about the pivot axis
    m.push(at=(0, py, pz), rot=(-LIFT, 0, 0))
    m.fixed(STEEL, surf='paint', metal=0.5, rough=0.5, texel=1.1, lod=0)
    _shell(m, 18, 8)
    m.fixed(0xa9b0b6, surf='metal', metal=0.9, rough=0.4, texel=1.0, lod=0)
    for i in range(9):                                   # along the brow fold and the chin
        a = -1.05 + 2.1 * i / 8
        _rivet(m, a, 0.93); _rivet(m, a, 0.06)
    for k in (1, -1):                                    # the reinforcing washers round each pivot
        for dy in (-0.022, 0.022): _rivet(m, k * 1.5, 0.5 + dy / 0.072, 0.0046)
    # a turned reinforcing strip along the chin edge
    m.fixed(BRACKET, surf='paint', metal=0.6, rough=0.45, texel=1.0, lod=0)
    m.tube([_shell_point(-1.2 + 2.4 * i / 10, 0.0, -0.002) for i in range(11)], 0.0042, seg=4)
    _cassette(m, 0)
    m.pop()

    # ---- far: the band as a ring, the shell as a plain plate with its dark lens
    B.leather(m, 'leather', 0.5).mat(lod=2)
    _band(m, 8, half=0.018)
    m.push(at=(0, py, pz), rot=(-LIFT, 0, 0))
    m.fixed(STEEL, surf='paint', metal=0.5, rough=0.5, texel=0.5, lod=2)
    _shell(m, 6, 3, thick=0.008)
    m.fixed(GLASS, surf='dark', metal=0.2, rough=0.22, texel=0.5, lod=2)
    m.box(0.128, 0.058, 0.01, at=(0, -0.052, SHELL_Z * 0.99), bevel=0.0)
    m.pop()
