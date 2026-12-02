# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "pillow"]
# ///
"""Weave an ear of barley in ochre yarn on a long, madder-dyed gate standard."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

dest = Path(__file__).resolve().parents[2] / "public" / "tex"
width, height = 384, 1024
mask = Image.new("L", (width, height))
draw = ImageDraw.Draw(mask)

# The cloth hangs from a sleeve. The border doubles back along the lower hem.
for inset, weight in [(16, 5), (26, 2)]:
    draw.line(
        [
            (inset, 43),
            (inset, height - inset),
            (width - inset - 1, height - inset),
            (width - inset - 1, 43),
        ],
        fill=214,
        width=weight,
    )
for y in (44, 51, 962, 970):
    draw.line([(16, y), (width - 17, y)], fill=175, width=2)
# Two twisted strands form the stem. Grains open alternately on either side.
for side in (-1, 1):
    draw.line(
        [
            (191 + side * 3, 853),
            (191 + side * 4, 583),
            (192 + side * 2, 310),
            (192, 239),
        ],
        fill=237,
        width=4,
    )
    for rank in range(7):
        y = 704 - 51 * rank + (side + 1) * 9
        spread = 88 - 6.4 * rank
        p = np.array([192 + side * 4, y])
        tip = np.array([192 + side * spread, y - 116 + 5 * rank])
        delta = tip - p
        normal = np.array([-delta[1], delta[0]]) / np.linalg.norm(delta)
        outline = []
        for sign, ts in [(1, np.linspace(0, 1, 13)), (-1, np.linspace(1, 0, 13))]:
            for t in ts:
                belly = (15.5 - rank * 0.68) * np.sin(t * np.pi) ** 0.83
                xy = (
                    p
                    + t * delta
                    + normal * (sign * belly + side * 7 * np.sin(np.pi * t))
                )
                outline.append(tuple(xy))
        draw.polygon(outline, fill=237)
        draw.line([tuple(p + 0.22 * delta), tuple(tip)], fill=133, width=2)
        draw.line([tuple(tip), (tip[0] + side * 18, tip[1] - 43)], fill=209, width=2)
draw.polygon([(192, 322), (181, 294), (192, 231), (202, 288)], fill=230)

rng = np.random.default_rng(4018)
x, y = np.meshgrid(np.arange(width), np.arange(height))
linen = (
    np.asarray(Image.open(dest / "woven-linen.webp").convert("L"), dtype=float) / 255
)
threads = linen[y % linen.shape[0], x % linen.shape[1]]
yarn = threads / np.median(threads)
# Dye varies by bolt and along the warp. Sun and handling fade the lower skirt and hems.
streak = (
    np.asarray(
        Image.fromarray(rng.integers(0, 255, (28, 57), dtype=np.uint8)).resize(
            (width, height), Image.Resampling.BICUBIC
        )
    )
    / 255
)
wear = np.maximum(
    np.maximum(1 - x / 35, 1 - (width - 1 - x) / 35), 1 - (height - 1 - y) / 74
).clip(0, 1)
wear += 0.29 * (y / height) ** 3
field = np.array([132, 65, 46]) * (0.67 + 0.36 * yarn[..., None]) * (
    0.90 + 0.17 * streak[..., None]
) + wear[..., None] * [16, 16, 14]
gold = np.array([203, 172, 103]) * (0.68 + 0.37 * yarn[..., None])
pattern = np.asarray(mask, dtype=float) / 255
pattern *= np.clip(0.79 + 0.24 * threads - 0.24 * wear, 0.30, 1)
rgb = field + (gold - field) * pattern[..., None]
for hem in (7, 36, 982, 1014):
    rgb[hem : hem + 1] *= 0.71
    rgb[hem + 1 : hem + 2] *= 1.06
image = Image.fromarray(np.uint8(rgb.clip(0, 255)))
image.save(dest / "freight-standard.webp", quality=90, method=6)
image.thumbnail((256, 256), Image.Resampling.LANCZOS)
image.save(dest / "preview" / "freight-standard.webp", quality=78, method=6)
