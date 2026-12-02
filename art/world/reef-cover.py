# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow", "numpy"]
# ///
"""Bake slope normals and ground cover for the same Capitan hillside as highland-relief.py.

Sources are the USGS 3D Elevation Program and USDA NAIP, served by The National Map.
Both requests use the same geographic extent without aspect adjustment. Optional local
TIFFs let a previous download be reused: uv run art/world/reef-cover.py [height.tif cover.tif].
"""
import io
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np
from PIL import Image, ImageFilter

bounds = "-104.904,31.849,-104.820,31.916"
params = dict(bbox=bounds, bboxSR=4326, imageSR=4326, adjustAspectRatio='false',
              renderingRule='{"rasterFunction":"None"}', format='tiff', f='image')
dest = Path(__file__).resolve().parents[2]/'public/tex'


def source(service, options, argument):
    if len(sys.argv) > argument:
        return Image.open(sys.argv[argument])
    url = service+'/exportImage?'+urlencode({**params, **options})
    with urlopen(url, timeout=120) as response:
        return Image.open(io.BytesIO(response.read()))


height = source('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer',
                dict(size='768,768', pixelType='F32', interpolation='RSP_BilinearInterpolation'), 1)
bands = source('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer',
               dict(size='1024,1024', bandIds='0,1,2,3'), 2)
if height.mode != 'F' or bands.mode != 'RGBA' or height.size != (768,768) or bands.size != (1024,1024):
    raise ValueError("Expected co-registered elevation and four-band imagery")
n = 768
dem = np.asarray(height)
# Input image columns run along game -Z, rows along +X. Convert true relief to game metres.
dx, minus_dz = np.gradient(dem*.126,419/(n-1),221/(n-1))
normal = np.stack((-dx,np.ones_like(dx),minus_dz),axis=-1)
normal /= np.linalg.norm(normal,axis=2,keepdims=True)
# Resize the four bands independently. Pillow's RGBA path treats NIR as alpha.
r,g,b,nir = [np.asarray(channel.resize((n,n),Image.Resampling.BOX),dtype=float) for channel in bands.split()]
ndvi = (nir-r)/np.maximum(1,nir+r)
cover = np.clip((ndvi-.045)/.33,0,1)
light = .24*r+.55*g+.21*b
broad = np.asarray(Image.fromarray(np.uint8(light)).filter(ImageFilter.GaussianBlur(11)),dtype=float)
# Remove broad photographic shade, leaving small-scale rock and thicket variation.
detail = np.clip((light+32)/(broad+32)-1,-.38,.38)
channels = np.stack((normal[:,:,0]*.5+.5,normal[:,:,2]*.5+.5,cover,.71+detail*.63),axis=2)
paint = Image.fromarray(np.uint8(np.clip(channels*255,0,255).round()))
paint.save(dest/'capitan-cover.webp',quality=88,method=6,exact=True)
paint.resize((192,192),Image.Resampling.BOX).save(dest/'preview/capitan-cover.webp',quality=78,method=6,exact=True)
