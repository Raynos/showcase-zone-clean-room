"""Register the cast's diffuse skin studies to the jaw, nose and orbit in the head bind pose."""
import os
import bpy
import numpy as np
from lib.kit import SLOTS
from people import base as B, head as H

# Each photograph is registered independently at chin, lips, nostrils, eyes, brow and crown.
# Coordinates run top-down in each square. The rendering atlas itself can be freely repacked.
STUDIES = {
    'odell': (0, 0, (0.952, 0.722, 0.598, 0.381, 0.31, 0.093, 0.014), 0.147),
    'rook':  (1, 0, (0.931, 0.708, 0.584, 0.387, 0.315, 0.09, 0.012), 0.147),
    'folk':  (0, 1, (0.915, 0.721, 0.595, 0.409, 0.333, 0.109, 0.014), 0.144),
    'adv':   (1, 1, (0.921, 0.704, 0.582, 0.386, 0.311, 0.097, 0.012), 0.148),
}


def paint(output, gb, cover, character):
    row, col, stations, half_eye = STUDIES[character]
    image = bpy.data.images.load(os.path.join(os.path.dirname(__file__), 'paint', 'cast.webp'))
    size = image.size[0] // 2
    data = np.empty(size * size * 16, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    tile = data.reshape(size*2, size*2, 4)[::-1][row*size:(row+1)*size,col*size:(col+1)*size,:3]
    pos = gb['pos']
    x, y, z = pos[...,0], pos[...,1]-B.Y_NECK-H.HC, pos[...,2]
    skin = np.rint(gb['ids'][...,1]) == SLOTS.index('skin')
    mask = cover & skin & (y > -0.169) & (y < 0.125) & (z > 0.038) & (np.abs(x)<0.151)
    if not np.any(mask): return output
    x,y,z=x[mask],y[mask],z[mask]
    levels=[H.Y_BOT,H.Y_MOUTH,-0.063,H.EYE[1],0.025,0.112,H.Y_TOP]
    v = np.interp(y,levels,stations)
    # The mouth is narrower than the distance between pupils. Calibrate the two independently.
    scale=np.interp(y,levels,[2.20,3.10,2.67,half_eye/B.EYE[0],2.38,2.24,2.20])
    u=np.clip(0.5+x*scale,0.04,0.96)
    px,py=u*(size-1),v*(size-1)
    ix,iy=px.astype(int),py.astype(int)
    fx,fy=(px-ix)[:,None],(py-iy)[:,None]
    sample=(tile[iy,ix]*(1-fx)+tile[iy,ix+1]*fx)*(1-fy)+(tile[iy+1,ix]*(1-fx)+tile[iy+1,ix+1]*fx)*fy
    # Recover relative albedo from a cheek swatch; the actor's own complexion supplies absolute colour.
    ref=np.median(tile[int(.47*size):int(.53*size),int(.65*size):int(.70*size)],axis=(0,1))
    pigment=np.clip(sample/np.maximum(0.04,ref),0.22,1.55)**0.57
    feather=np.clip((z-.038)/.07,0,1)*np.clip((.15-np.abs(x))/.045,0,1)*np.clip((.126-y)/.035,0,1)
    # Eyelids close and the eye looks around. Leave the aperture to the eyeball itself.
    aperture=((np.abs(x)-B.EYE[0])/.027)**2+((y-H.EYE[1])/.013)**2
    feather*=np.clip((aperture-.55)/0.60,0,1)
    weight=(0.92*feather)[:,None]
    existing=output[...,:3][mask]
    tone=np.clip(.77*pigment*(.87+.13*np.clip(gb['ao'][...,0][mask],0,1))[:,None],0,1)
    output[...,:3][mask]=existing*(1-weight)+tone*weight
    return output
