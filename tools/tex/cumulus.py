"""Bake eight cloud volumes and their six directional light responses for the outdoor sky.

Run with numpy, scipy and Pillow. Positive X is right on the card, Y is up and
Z points towards the viewer. The light samples and optical coverage share a
pair of RGBA images packed into one linear-data atlas.
"""
from pathlib import Path
import math

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2] / 'public' / 'tex'
WIDTH, HEIGHT, DEPTH = 320, 160, 96
SHAPE = (DEPTH,HEIGHT,WIDTH)


def eddies(rng, spacing):
    """Distances to jittered droplet clusters in a 3D cell field."""
    occupied = np.ones(SHAPE,dtype=bool)
    cells = np.indices(tuple(math.ceil(n/spacing)+1 for n in SHAPE),dtype=np.float32)
    sites = ((cells+rng.uniform(.12,.88,cells.shape)) * spacing).astype(int)
    valid = np.logical_and.reduce([(sites[i]<n) for i,n in enumerate(SHAPE)])
    occupied[tuple(axis[valid] for axis in sites)] = False
    return np.minimum(1.3,ndimage.distance_transform_edt(occupied)/spacing).astype(np.float32)


def volume(seed):
    rng = np.random.default_rng(6701+seed)
    z,y,x = np.ogrid[:DEPTH,:HEIGHT,:WIDTH]
    pixels_per_unit=.84*HEIGHT
    x=(x-WIDTH*.5)/pixels_per_unit
    y=(y-HEIGHT*.14)/pixels_per_unit
    z=(z-DEPTH*.5)/pixels_per_unit
    envelope=np.full(SHAPE,-2,dtype=np.float32)
    # A low condensation deck feeds columns of unequal heights. Taller cells
    # lean downwind with height; smaller flank cells break up the bank's edges.
    centre=rng.uniform(-.29,.29)
    height=(.51,.36,.70,.48,.41,.62,.46,.56)[seed]
    lean=rng.uniform(-.21,.24)
    for i in range(14):
        px=rng.uniform(-.71,.71)
        cloud_floor=.017+.033*math.sin(5*px+.7*seed)+.019*math.cos(11*px-1.1*seed)
        tower=height*np.exp(-((px-centre)/.36)**2)*rng.uniform(.72,1.1)
        rx=rng.uniform(.14,.29)
        ry=.12+tower*.30
        rz=rng.uniform(.115,.19)
        pz=rng.uniform(-.048,.048)
        for frac in (0,.45,.85):
            top=cloud_floor+.060+.65*tower*frac
            xx=(x-px-lean*top)/rx
            yy=(y-top)/ry
            zz=(z-pz)/rz
            bubble=1-np.sqrt(xx*xx+yy*yy+zz*zz)
            np.maximum(envelope,bubble,out=envelope)
    # Edge erosion is measured in physical volume coordinates, including depth.
    broad=eddies(rng,37)
    medium=eddies(rng,16)
    fine=eddies(rng,6)
    field=envelope + .57*(.58-broad)+.37*(.56-medium)+.17*(.54-fine)
    floor = .020*np.sin(5*x+.7*seed)+.015*np.cos(11*x-1.1*seed)+.040*np.maximum(0,abs(x)-.4)
    base=np.clip((y-floor+.035-.060*broad-.028*medium)*13,0,1)
    density=np.clip((field+.11)*2.9,0,1)*base
    return (density*(.63+.29*(1-medium)+.18*(1-fine))).astype(np.float32)


def project(rho):
    # Integrate front-to-back extinction on the view ray. Each voxel contributes
    # in proportion to the light it scatters and the visibility of that voxel.
    tau=rho*(21.0/(.84*HEIGHT))
    def optical(axis,positive):
        order=np.flip(tau,axis=axis) if positive else tau
        depth=np.cumsum(order,axis=axis)-.5*order
        return np.flip(depth,axis=axis) if positive else depth
    view=np.exp(-np.maximum(0,optical(0,True)-.5*tau))*(-np.expm1(-tau))
    alpha=view.sum(axis=0)
    results=[]
    for positive in (True,False):
        out=np.empty((HEIGHT,WIDTH,4),dtype=np.float32)
        for channel,axis in enumerate((2,1,0)):
            path=optical(axis,positive)
            incoming=.74*np.exp(-path)+.26*np.exp(-.22*path)
            out[...,channel]=(view*incoming).sum(axis=0)
        out[...,3]=alpha
        results.append(np.uint8(np.clip(out[::-1],0,1)*255+.5))
    return results


def main():
    atlas=Image.new('RGBA',(4*WIDTH,4*HEIGHT))
    for seed in range(8):
        pos,neg=project(volume(seed))
        border=np.concatenate((pos[:2].ravel(),pos[-2:].ravel(),pos[:,:2].ravel(),pos[:,-2:].ravel()))
        if border.max():
            raise ValueError(f'Cloud {seed} reaches the edge of its atlas cell')
        x=WIDTH*(seed%4)
        y=HEIGHT*(seed//4)
        for offset,cell in ((0,pos),(2*HEIGHT,neg)):
            atlas.paste(Image.fromarray(cell),(x,y+offset))
    # RGBA is numerical data with premultiplied radiance. Resize every channel
    # on its own so the filtering does not apply premultiplication a second time.
    small=Image.merge('RGBA',[p.resize((atlas.width//4,atlas.height//4),Image.Resampling.BOX) for p in atlas.split()])
    for directory,image in ((ROOT,atlas),(ROOT/'preview',small)):
        image.save(directory/'cumulus.webp',lossless=True,method=6,exact=True)


if __name__=='__main__':
    main()
