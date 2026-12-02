"""Bake the warp, woven borders, repairs and cut threads of Rook's madder neckcloth."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

W, H = 192, 576
rng = np.random.default_rng(317)
y, x = np.mgrid[:H, :W]
def noise(cols, rows):
    tile = Image.fromarray(rng.integers(0, 256, (rows, cols), dtype=np.uint8))
    return np.asarray(tile.resize((W,H), Image.Resampling.BICUBIC)) / 255 - .5

# The warp runs from the knot to the unbound hem. Slubs and faded lengths
# stay in the yarn wherever the animated cloth folds.
warp = rng.normal(0, .045, W)[None,:]
weft = rng.normal(0, .045, H)[:,None]
twill = ((x//2 - y//2) % 4 < 2) * .065
wear = noise(9,19)*.24 + noise(36,39)*.10
pigment = np.clip(.84 + warp + weft + twill + wear, .53, 1.0)
rgb = pigment[...,None]*np.array([250,229,210])
edge = np.minimum(x, W-1-x)
rgb[(edge >= 7)&(edge <= 8)] *= .61
rgb[(edge >= 11)&(edge <= 14)] = (pigment[(edge >= 11)&(edge <= 14),None] * [309,292,243]).clip(0,255)
end = H-y-.15*x
for lo,hi in [(39,42),(48,49),(64,66)]:
    band=(end >= lo)&(end <= hi)&(edge>14)
    rgb[band]=np.clip(pigment[band,None]*[306,267,219],0,255)
# Herringbone darning in the band, with interrupted threads from abrasion.
needle=np.abs(((x+7)%18)-9)*.72
stitch=(np.abs(end-53-needle)<1.2)&(edge>15)&(noise(33,73)>-.35)
rgb[stitch]=np.clip(pigment[stitch,None]*[332,303,241],0,255)
img=Image.fromarray(rgb.clip(0,255).astype(np.uint8)).convert('RGBA')
alpha=Image.new('L',(W,H),255)
pen=ImageDraw.Draw(alpha)
for i in range(W):
    loss=rng.integers(0,8)+max(0,10-abs(i-37))*.7+max(0,18-abs(i-152))
    pen.line((i,H-int(loss),i,H),fill=0)
for side in [0,W-1]:
    for _ in range(33):
        yy=int(rng.integers(H//3,H)); deep=int(rng.integers(1,5))
        inward=deep if side==0 else -deep
        pen.polygon([(side,yy-2),(side+inward,yy),(side,yy+int(rng.integers(1,12)))],fill=0)
img.putalpha(alpha)
img.save(Path(__file__).resolve().parents[2]/'public/tex/rook-neckcloth.webp',quality=80,method=6)
