# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "pillow"]
# ///
"""Bake a repeatable 0.7 m tile of cut cereal stems and their tangent normals."""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

dest = Path(__file__).resolve().parents[2] / "public/tex"
size = 1024
rng = random.Random(58213)
color = Image.new("RGB", (size, size), (82, 70, 47))
height = Image.new("L", color.size, 40)
albedo, relief = ImageDraw.Draw(color), ImageDraw.Draw(height)

for stem in range(5200):
    x, y = rng.uniform(0, size), rng.uniform(0, size)
    angle = rng.gauss(0.0, 0.40 if stem % 6 else 0.91)
    length = rng.uniform(29, 220) * (0.68 if stem % 4 else 1)
    dx, dy = math.cos(angle) * length, math.sin(angle) * length
    bow = rng.uniform(-0.1, 0.1) * length
    width = rng.choice([2, 2, 3, 3, 4, 5, 6])
    age = rng.uniform(0.60, 1.14)
    tone = [int(c * age + rng.uniform(-6, 6)) for c in (180, 151, 102)]
    if stem % 11 == 0:
        tone = [int(c * age) for c in (146, 143, 101)]
    stem_height = rng.randrange(83, 166)
    joint = rng.uniform(0.24, 0.8)
    def point(t):
        curve = math.sin(math.pi * t) * bow
        return (x + t * dx - curve * math.sin(angle), y + t * dy + curve * math.cos(angle))
    path = [point(i / 4) for i in range(5)]
    xmin, xmax = min(p[0] for p in path) - 5, max(p[0] for p in path) + 5
    ymin, ymax = min(p[1] for p in path) - 5, max(p[1] for p in path) + 5
    for ox in [0] + ([-size] if xmax >= size else []) + ([size] if xmin < 0 else []):
        for oy in [0] + ([-size] if ymax >= size else []) + ([size] if ymin < 0 else []):
            pts = [(px + ox, py + oy) for px, py in path]
            albedo.line(pts, fill=tuple(tone), width=width)
            relief.line(pts, fill=stem_height - 17, width=width + 1)
            relief.line(pts, fill=stem_height + 22, width=max(1, width - 2))
            if width >= 4:
                # A waxed ridge and a short darker sheath at a node.
                albedo.line(pts, fill=tuple(c + 7 for c in tone), width=1)
                a, b = point(joint), point(joint + 0.025)
                node = [(a[0] + ox, a[1] + oy), (b[0] + ox, b[1] + oy)]
                albedo.line(node, fill=tuple(int(c * 0.82) for c in tone), width=width + 1)
                relief.line(node, fill=stem_height + 27, width=width + 1)

color.resize((512,512), Image.Resampling.LANCZOS).save(dest / "baled-straw.webp", quality=91, method=6)
h = np.asarray(height.resize((512,512), Image.Resampling.LANCZOS), dtype=float) / 255
dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 1.55
dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 1.55
inv = 1 / np.sqrt(1 + dx * dx + dy * dy)
rough = np.clip(0.91 - 0.10 * h, 0, 1)
packed = np.stack((0.5 - 0.5 * dx * inv, 0.5 - 0.5 * dy * inv, rough), axis=2)
Image.fromarray(np.uint8(np.rint(packed * 255))).save(dest / "baled-straw-surface.webp", lossless=True, method=6)
