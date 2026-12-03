"""Take stray pigment out of the brows of the packed cast texture.

The brows of each skin study come from a portrait. The oldest study carried a
yellow fleck and a teal cast in its brow hairs. This reads public/tex/cast-faces.webp,
gives the brow hairs of the chosen rows one warm grey hue at their own lightness,
and writes the texture and its preview back. Run once after prepare_cast.py, with numpy
and Pillow; a path reads that file in place of the one in public/tex:

    python3 art/people/clean_brows.py [source.webp]
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

DEST = Path(__file__).resolve().parents[2] / 'public/tex'
ROW_H = 512
# row, and the box that holds both brows (x0, y0, x1, y1) inside that row
BROWS = [(3, (306, 192, 498, 232))]
HAIR = np.array([0.50, 0.46, 0.43])     # warm grey, scaled to each hair's lightness
FLECK_FROM = 18                          # texels along the brow that a covered patch is copied from


def clean(atlas):
    for row, (x0, y0, x1, y1) in BROWS:
        box = atlas[row * ROW_H + y0:row * ROW_H + y1, x0:x1]
        lum = box @ np.array([0.2126, 0.7152, 0.0722])
        skin = np.median(lum)
        chroma = box.max(axis=-1) - box.min(axis=-1)
        # a hair is darker than the skin round it; a fleck is far more coloured than skin or hair
        fleck = (chroma > 0.2) & (box[..., 1] > box[..., 2] * 1.25)
        hair = np.clip((0.86 * skin - lum) / (0.2 * skin), 0, 1)[..., None]
        box[:] = box * (1 - hair) + hair * (lum[..., None] * HAIR / (HAIR @ np.array([0.2126, 0.7152, 0.0722])))
        for _ in range(3):                                  # and the fringe round it
            grown = fleck.copy()
            grown[1:] |= fleck[:-1]; grown[:-1] |= fleck[1:]; grown[:, 1:] |= fleck[:, :-1]; grown[:, :-1] |= fleck[:, 1:]
            fleck = grown
        # the same brow a little way along it stands in for what the fleck covered
        box[fleck] = np.roll(box, FLECK_FROM, axis=1)[fleck]
    return atlas


if __name__ == '__main__':
    path = DEST / 'cast-faces.webp'
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else path
    atlas = clean(np.array(Image.open(source).convert('RGB'), dtype=float) / 255)
    image = Image.fromarray((np.clip(atlas, 0, 1) * 255 + 0.5).astype(np.uint8))
    image.save(path, quality=93, method=6)
    image.resize((256, 512), Image.Resampling.LANCZOS).save(DEST / 'preview/cast-faces.webp', quality=85, method=6)
