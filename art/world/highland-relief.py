# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow", "numpy"]
# ///
"""Bake the Wasatch relief around Provo Canyon from the USGS 3D Elevation Program.
Run with uv run art/world/highland-relief.py [local copy of the service's TIFF].
USGS public-domain source: https://www.usgs.gov/3d-elevation-program/about-3dep-products-services
"""
import io
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np
from PIL import Image

service = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
params = dict(bbox='-111.710,40.298,-111.450,40.488', bboxSR=4326, imageSR=4326,
              adjustAspectRatio='false', size='256,256', format='tiff', pixelType='F32',
              renderingRule='{"rasterFunction":"None"}', interpolation='RSP_BilinearInterpolation', f='image')
raw = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urlopen(service + '?' + urlencode(params), timeout=120).read()
with Image.open(io.BytesIO(raw)) as image:
    if image.mode != 'F' or image.size != (256, 256):
        raise ValueError('Expected the 256 by 256 USGS floating point elevation tile')
    meters = np.asarray(image.resize((144, 144), Image.Resampling.BOX))
if not np.isfinite(meters).all() or meters.min() < 1300 or meters.max() > 3900:
    raise ValueError('Invalid elevation or a missing sample in the service response')
# Nine metres per step in the survey is less than a metre at game scale.
field = np.clip(np.rint((meters - 1370) / 9), 0, 255).astype(np.uint8)
output = Path(__file__).resolve().parents[2] / 'src/world/vista/wasatch.bin'
output.write_bytes(field.tobytes())
