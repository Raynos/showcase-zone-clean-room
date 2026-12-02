"""Pack four chart-registered skin studies in one shared cast texture."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

from prepare_skin import HERE, HEIGHT, WIDTH, prepare

# Row order is also used by the skinned material. Absolute skin colours are
# supplied independently by the character palette.
STUDIES = [
    ('clear', 'young_lightskinned_female_diffuse2.png', (0,1), (.915,.721,.595,.409,.333,.109,.014)),
    ('weathered', 'middleage_darkskinned_male_diffuse.png', (1,0), (.931,.708,.584,.387,.315,.09,.012)),
    ('fineLines', 'old_lightskinned_female_diffuse.png', (1,1), (.921,.704,.582,.386,.311,.097,.012)),
    ('deepLines', 'old_lightskinned_male_diffuse.png', (0,0), (.952,.722,.598,.381,.310,.093,.014)),
]


def brow_pigment(tile, levels):
    """Use the portrait for the brows. The scan carries the eyelid and cheek."""
    ref = np.median(tile[235*len(tile)//500:265*len(tile)//500,
                         325*len(tile)//500:350*len(tile)//500],axis=(0,1))
    def apply(pigment, xyz):
        x,y,z = np.moveaxis(xyz,-1,0)
        v = np.interp(y,[6.16,6.61,6.85,7.284,7.48,8.02,8.491],levels)
        u = np.clip(.5+x*np.interp(y,[7.18,7.284,7.48,8.02],[.46,.147/.308,.418,.392]),0,1)
        samples = np.stack([map_coordinates(ch,[v*(len(tile)-1),u*(len(tile)-1)],order=1)
                            for ch in np.moveaxis(tile,-1,0)],axis=-1)
        relative = np.clip(samples/np.maximum(ref,.05),.12,1.3)
        brow = np.exp(-((v-levels[4])/.038)**4-((np.abs(u-.5)-.15)/.145)**4)
        ridge = np.clip((z-.78)/.39,0,1)*brow
        return pigment*relative**(.78*ridge[...,None])
    return apply


def build(base, directory):
    cast = np.asarray(Image.open(HERE.parent/'paint/cast.webp').convert('RGB'),dtype=float)/255
    size = cast.shape[0]//2
    atlas = Image.new('RGB',(WIDTH,HEIGHT*len(STUDIES)))
    for i,(name,file,(row,col),levels) in enumerate(STUDIES):
        tile=cast[row*size:(row+1)*size,col*size:(col+1)*size]
        path=next(directory.rglob(file))
        atlas.paste(prepare(base,path,name,portrait=brow_pigment(tile,levels),atlas_only=True),(0,HEIGHT*i))
    dest=HERE.parents[2]/'public/tex'
    atlas.save(dest/'cast-faces.webp',quality=91,method=6)
    atlas.resize((256,512),Image.Resampling.LANCZOS).save(dest/'preview/cast-faces.webp',quality=85,method=6)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base',type=Path)
    parser.add_argument('skins',type=Path)
    args=parser.parse_args()
    build(args.base,args.skins)
