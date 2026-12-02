# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow", "numpy"]
# ///
"""Bake the Wasatch or Capitan relief from the USGS 3D Elevation Program.
Run with uv run art/world/highland-relief.py [--capitan] [local TIFF].
USGS public-domain source: https://www.usgs.gov/3d-elevation-program/about-3dep-products-services
"""
import argparse
import io
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np
from PIL import Image

service = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
parser = argparse.ArgumentParser()
parser.add_argument('--capitan', action='store_true')
parser.add_argument('tiff', type=Path, nargs='?')
args = parser.parse_args()
bounds = '-104.904,31.849,-104.820,31.916' if args.capitan else '-111.710,40.298,-111.450,40.488'
width, datum, step, name = (96,1280,6,'capitan') if args.capitan else (144,1370,9,'wasatch')
params = dict(bbox=bounds, bboxSR=4326, imageSR=4326,
              adjustAspectRatio='false', size='256,256', format='tiff', pixelType='F32',
              renderingRule='{"rasterFunction":"None"}', interpolation='RSP_BilinearInterpolation', f='image')
raw = args.tiff.read_bytes() if args.tiff else urlopen(service + '?' + urlencode(params), timeout=120).read()
with Image.open(io.BytesIO(raw)) as image:
    if image.mode != 'F' or image.size != (256, 256):
        raise ValueError('Expected the 256 by 256 USGS floating point elevation tile')
    meters = np.asarray(image.resize((width, width), Image.Resampling.BOX))
if not np.isfinite(meters).all() or meters.min() < (1280 if args.capitan else 1300) or meters.max() > 3900:
    raise ValueError('Invalid elevation or a missing sample in the service response')
# Each quantization step is less than a metre at game scale.
field = np.clip(np.rint((meters - datum) / step), 0, 255).astype(np.uint8)
output = Path(__file__).resolve().parents[2] / f'src/world/vista/{name}.bin'
output.write_bytes(field.tobytes())
