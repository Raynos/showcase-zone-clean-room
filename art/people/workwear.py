"""Place wool and canvas grain along the cut of shirts, upper sleeves and coat skirts."""
from pathlib import Path

import bpy
import numpy as np

from lib.kit import SLOTS


def paint(out, gb, cover, character):
    image = bpy.data.images.load(str(Path(__file__).parent / 'paint' / 'wardrobe.webp'))
    w, h = image.size
    pixels = np.empty(w*h*4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    source = pixels.reshape(h,w,4)[::-1,:,:3]
    fabric = source[:,w//2:] if character in ('rook','adv') else source[:,:w//2]
    width = fabric.shape[1]
    slot = np.rint(gb['ids'][...,1])
    x,y,z = np.moveaxis(gb['pos'],2,0)
    panels = ('top','top2','cloth2','accent') if character == 'rook' else ('top','top2','cloth2')
    cloth = np.isin(slot, [SLOTS.index(s) for s in panels])
    if character == 'adv':
        # Guild wool uses the accent dye. Restrict the photographic grain to
        # the overgarment on the body, clear of helmets, gloves and the sash knot.
        cloth |= (slot == SLOTS.index('accent')) & (np.abs(x)<.18) & (np.abs(z)>.10)
    suit = cover & cloth & (y > .52) & (y < 1.45)
    xx,yy,zz=x[suit],y[suit],z[suit]
    sleeve = np.abs(xx) > .183
    v = np.clip((1.44-yy)/.71,.10,.92)
    u = .5+np.sign(xx)*(.085+np.minimum(abs(xx),.185)*.98)
    # Use the sleeve of the photographed garment for the sleeve of the rig; avoid the studio backdrop.
    sleeve_u = .114 + .018*np.sin(yy*7.5) + .045*np.tanh(zz*15)
    u = np.where(sleeve,np.where(xx<0,sleeve_u,1-sleeve_u),u)
    # A separate continuous panel wraps the back, with the grain following the centre seam.
    u = np.where((zz<-.025)&~sleeve,.28+.065*np.sin(xx*8+zz*3),u)
    value = fabric[(v*(h-1)).astype(int),(u*(width-1)).astype(int)]
    ref = np.median(fabric[int(.53*h):int(.67*h),int(.62*width):int(.73*width)],axis=(0,1))
    relative = np.clip(value/np.maximum(ref,.006),.20,2.2)
    # Retain the established dyes; the study supplies drape, stitch wear and variation in the weave.
    luminance = relative @ np.array([.24,.65,.11])
    out[...,:3][suit] = np.clip(out[...,:3][suit] * (.89*luminance**.36)[:,None],.023,1.)
    return out
