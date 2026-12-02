"""
A cotton neckerchief: a square folded on the diagonal and rolled into a band, laid round the root of
the neck on the shirt, dropping to a tied knot under the chin with two short unequal tails.

build(m) writes on the bone the caller has set (opt_scarf, a child of the chest at its origin) in the
chest bone's space, the same as the old scarf in folk.py: y = 0 is the chest joint, the neck joint is
at y = SK['neck']. The band is laid on the registered shirt profile (base.TORSO / base.YOKE), so it
sits on the cloth and not at a nominal radius. It uses the 'accent' dye and the 'soft' region, and
leaves the brush changed and the region reset to 'none'.

Near geometry is lod 1 (as the old scarf was). A lod 2 stand-in is built last.
"""
import math

import numpy as np

from lib.kit import PI
from people import base as B
from people.base import Y_CHEST

OUT = 0.007            # the band's inner face above the shirt
THICK = 0.017          # the rolled band, front to back
RX_MAX = 0.104         # the band does not follow the shirt out over the shoulders
Y_BACK, DROP = 0.262, 0.064   # centre height at the nape, and how far the front hangs below it
KNOT_X = 0.012         # the knot sits a little to the wearer's left
_RINGS = B.TORSO + B.YOKE[1:]


def _shirt(y):
    """(rx, rzf, rzb, cz, p) of the shirt at chest-local height y."""
    y = min(max(y + Y_CHEST, _RINGS[0][0]), _RINGS[-1][0])
    for a, b in zip(_RINGS, _RINGS[1:]):
        if y <= b[0]: break
    t = (y - a[0]) / (b[0] - a[0])
    return [a[i] + (b[i] - a[i]) * t for i in range(1, 6)]


def _centre_y(a):
    return Y_BACK - DROP * ((1 + math.cos(a)) / 2) ** 3


def _on_shirt(a, y, out):
    """A point `out` off the shirt at plan angle a (0 = front, +x = sin a) and chest-local height y, and its outward direction."""
    rx, rzf, rzb, cz, p = _shirt(y)
    rx = min(rx, RX_MAX)
    c, s = math.cos(a), math.sin(a)
    rz = rzf if c >= 0 else rzb
    k = (abs(c) ** p + abs(s) ** p) ** (-1 / p)
    n = np.array([s / rx, 0.0, c / rz]); n /= np.linalg.norm(n)
    return np.array([rx * s * k, y, cz + rz * c * k]) + n * out, n


def _band_ring(a, half):
    """One section of the folded band: a rolled fold along the top, two layers stepped at the hemmed lower edge."""
    yc = _centre_y(a)
    sec = [(0.0, half), (THICK * 0.8, half * 0.92), (THICK * 1.1, half * 0.2), (THICK, -half + 0.009),
           (THICK * 0.62, -half + 0.0065), (THICK * 0.55, -half), (0.0, -half * 0.96)]
    ring = []
    for r, dy in sec:
        o, n = _on_shirt(a, yc + dy, OUT)
        ring.append(tuple(o + n * r))
    return ring


def _band(m, seg, half_back=0.021, half_front=0.027):
    rings = []
    for i in range(seg + 1):
        a = 2 * PI * i / seg
        f = ((1 + math.cos(a)) / 2) ** 2
        rings.append(_band_ring(a, half_back + (half_front - half_back) * f))
    m.loft(rings, close_start=False, close_end=False)


def knot_at():
    """The middle of the knot, chest-local."""
    o, n = _on_shirt(0.0, _centre_y(0.0) - 0.004, OUT + THICK * 0.9)
    return o + np.array([KNOT_X, 0.0, 0.0])


def _strip(m, pts, widths, thick, normal=(0, 0, 1), skew=0.0, hem=0.0028, across=None):
    """
    A flat length of cloth through `pts`, `widths` wide, with a rolled hem down both edges and across the
    end. skew drops one corner of the end below the other (the corner of the square). `across` fixes the
    direction of the width (a wrap round a bundle) in place of deriving it from `normal`.
    """
    P = [np.asarray(p, float) for p in pts]
    nz = np.asarray(normal, float)
    rings, left, right = [], [], []
    for i, p in enumerate(P):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t)
        side = np.asarray(across, float) if across is not None else np.cross(t, nz); side /= np.linalg.norm(side)
        nrm = np.cross(side, t)
        w = widths[i] / 2
        end = t * skew * (1.0 if i == len(P) - 1 else 0.0)
        a, b = p - side * w + end, p + side * w - end
        rings.append([tuple(a + nrm * thick / 2), tuple(b + nrm * thick / 2), tuple(b - nrm * thick / 2), tuple(a - nrm * thick / 2)])
        left.append(tuple(a + nrm * thick * 0.35)); right.append(tuple(b + nrm * thick * 0.35))
    m.loft(rings)
    if hem:
        m.tube(left, hem, seg=4); m.tube(right, hem, seg=4)
        m.tube([left[-1], right[-1]], hem, seg=4)


def _tail(m, k0, dx, length, w0, w1, skew, hem=0.0028):
    """A tail falling from the knot down the chest: it leaves the knot gathered, spreads, and ends in a corner."""
    pts, widths = [], []
    n = 5
    for i in range(n):
        u = i / (n - 1)
        x = k0[0] + dx * (0.25 + 0.75 * u ** 0.8)
        y = k0[1] - 0.012 - length * u
        z = B.chest_z(y + Y_CHEST, x) + 0.011 + 0.012 * (1 - u) ** 2 + 0.004 * math.sin(u * PI)
        pts.append((x, y, z)); widths.append(w0 + (w1 - w0) * u ** 0.7)
    _strip(m, pts, widths, 0.006, skew=skew, hem=hem)


def build(m):
    k = knot_at()

    B.cloth(m, 'accent', 1.0).mat(lod=1); B.region(m, 'soft')
    _band(m, 20)

    # the tails first, so the knot closes over their roots: the wearer's left one longer
    _tail(m, k, 0.036, 0.104, 0.03, 0.058, 0.018)
    _tail(m, k, -0.03, 0.072, 0.028, 0.05, -0.014)

    # the knot: the two ends cross as a gathered bundle, and one is passed round and pulled down through
    m.push(at=tuple(k), rot=(-0.18, 0, 0.12))
    m.sphere(0.021, 10, 7, scale=(1.25, 0.95, 0.78))                                  # the gathered crossing
    arc = lambda u, r, x: (x + 0.004 * math.sin(u), r * math.sin(u), 0.004 + r * math.cos(u) * 0.8)
    for x, w, tilt in ((-0.008, 0.021, 0.28), (0.011, 0.018, -0.22)):                  # two turns of the wrap, lapped
        m.push(rot=(0, 0, tilt))
        pts = [arc(-2.05 + 4.1 * i / 8, 0.0235, x) for i in range(9)]
        _strip(m, pts, [w] * 9, 0.0055, across=(1, 0, 0), hem=0.0022)
        m.pop()
    # where each side of the band runs into the knot it is pinched to a rope
    for s in (1, -1):
        a = s * 0.3
        o, n = _on_shirt(a, _centre_y(a), OUT + THICK * 0.3)
        q = o - k
        m.strut((s * 0.014, 0.004, -0.002), tuple(q), 0.012, 0.013, 7)
    m.pop()

    # ---- far: the band as a coarse ring, the knot and the longer tail as plain shapes
    B.cloth(m, 'accent', 0.5).mat(lod=2)
    _band(m, 8)
    m.box(0.05, 0.042, 0.03, at=tuple(k), bevel=0.01)
    y = k[1] - 0.07
    m.box(0.06, 0.1, 0.008, at=(k[0] + 0.02, y, B.chest_z(y + Y_CHEST, k[0] + 0.02) + 0.012), rot=(-0.1, 0, -0.18), bevel=0.002)
    B.region(m, 'none')
