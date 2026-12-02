"""Orthographic cutouts of CC0 Grass Medium 01 by Rico Cilliers and Rob Tuytel.
Reads the original glTF and leaf photographs from a local cache. The game ships
only the resulting atlas. Called by meadow.py, with numpy and Pillow installed.
"""
import hashlib
import json
import math
from pathlib import Path
from urllib.request import Request, urlopen
import numpy as np
from PIL import Image

BASE = "https://dl.polyhaven.org/file/ph-assets/Models"
FILES = [
    ("grass_medium_01.gltf", "gltf/1k", "grass_medium_01_1k.gltf", "28dd8247f3faa749bf87a0b84be01e7e"),
    ("grass_medium_01.bin", "gltf/8k", "grass_medium_01.bin", "e0527a0561c2dae5b7b5c1b478d8c6bf"),
    ("green.jpg", "jpg/1k", "grass_medium_01_diff_1k.jpg", "6b18ed50d776fd20c1304d9994bd764e"),
    ("dry.jpg", "jpg/1k", "grass_medium_01_dry_diff_1k.jpg", "df1e82fec31268ecee8c17757115ba32"),
    ("alpha.png", "png/1k", "grass_medium_01_alpha_1k.png", "6b5b251ef1ca9a69ab9f49def66d758a"),
]


class GrassStudy:
    def __init__(self, cache):
        self.cache = Path(cache)
        self.cache.mkdir(exist_ok=True, parents=True)
        for name, fmt, remote, digest in FILES:
            path = self.cache / name
            if not path.exists() or hashlib.md5(path.read_bytes()).hexdigest() != digest:
                url = f"{BASE}/{fmt}/grass_medium_01/{remote}"
                req = Request(url, headers={"User-Agent": "Highland Foundry meadow art bake"})
                with urlopen(req) as f:
                    data = f.read()
                if hashlib.md5(data).hexdigest() != digest:
                    raise ValueError(f"Unexpected source file {remote}")
                path.write_bytes(data)
        self.model = json.loads((self.cache/"grass_medium_01.gltf").read_text())
        self.binary = (self.cache/"grass_medium_01.bin").read_bytes()
        self.alpha = np.array(Image.open(self.cache/"alpha.png").convert("L"))
        self.green = np.asarray(Image.open(self.cache/"green.jpg").convert("RGB"), dtype=float)
        self.dry = np.asarray(Image.open(self.cache/"dry.jpg").convert("RGB"), dtype=float)

    def accessor(self, key):
        a = self.model["accessors"][key]
        b = self.model["bufferViews"][a["bufferView"]]
        dtype = {5126: "<f4", 5123: "<u2", 5125: "<u4"}[a["componentType"]]
        size = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
        offset = b.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(self.binary, dtype, a["count"]*size, offset=offset).reshape(-1,size)

    def paint(self, variant, bearing, dryness, size):
        """Sample the actual leaf UVs, resolving overlaps by depth at each subsample."""
        node = next(n for n in self.model["nodes"] if n["name"] == f"grass_medium_01_{variant}_LOD0")
        p = self.model["meshes"][node["mesh"]]["primitives"][0]
        vertices = self.accessor(p["attributes"]["POSITION"])
        uv = self.accessor(p["attributes"]["TEXCOORD_0"])
        normal = self.accessor(p["attributes"]["NORMAL"])
        tris = self.accessor(p["indices"]).reshape(-1,3)
        width, height = size[0]*2, size[1]*2
        ca,sa = math.cos(bearing), math.sin(bearing)
        x = vertices[:,0]*ca - vertices[:,2]*sa
        depth = vertices[:,0]*sa + vertices[:,2]*ca
        # A shallow downward angle reveals overlapping leaves without painting a soil plane.
        y = vertices[:,1] - .10*depth
        # Normalise each axis separately. Runtime dimensions restore the tussock's aspect.
        sx = width*.47/max(.01,max(abs(x.min()),abs(x.max())))
        sy = height*.94/max(.01,y.max())
        px = width*.5+x*sx
        py = height-3-y*sy
        color = self.green*(1-dryness) + self.dry*dryness
        # The back of a blade transmits the diffuse sky. Keep strong shadows for the live sun.
        soft = .84+.16*np.abs(normal[:,0]*.50 + normal[:,1]*.78 + normal[:,2]*.37)
        zbuf = np.full((height,width), -np.inf, dtype=np.float32)
        out = np.zeros((height,width,4), np.uint8)
        for t in tris:
            ax,bx,cx = px[t]; ay,by,cy = py[t]
            x0,x1 = max(0,math.floor(min(ax,bx,cx))), min(width,math.ceil(max(ax,bx,cx))+1)
            y0,y1 = max(0,math.floor(min(ay,by,cy))), min(height,math.ceil(max(ay,by,cy))+1)
            det = (by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
            if x1<=x0 or y1<=y0 or abs(det)<1e-5:
                continue
            iy,ix = np.ogrid[y0:y1,x0:x1]
            a = ((by-cy)*(ix+.5-cx)+(cx-bx)*(iy+.5-cy))/det
            b = ((cy-ay)*(ix+.5-cx)+(ax-cx)*(iy+.5-cy))/det
            c = 1-a-b
            z = a*depth[t[0]]+b*depth[t[1]]+c*depth[t[2]]
            front = zbuf[y0:y1,x0:x1]
            mask = (a>=0)&(b>=0)&(c>=0)&(z>front)
            if not mask.any(): continue
            pixel = (a[:,:,None]*uv[t[0]]+b[:,:,None]*uv[t[1]]+c[:,:,None]*uv[t[2]])
            uu = np.clip((pixel[:,:,0]*self.alpha.shape[1]).astype(int),0,self.alpha.shape[1]-1)
            vv = np.clip((pixel[:,:,1]*self.alpha.shape[0]).astype(int),0,self.alpha.shape[0]-1)
            cover = self.alpha[vv,uu]
            # Pale/translucent tissue inside a living blade still has surface coverage.
            mask &= cover>27
            front[mask]=z[mask]
            face=out[y0:y1,x0:x1]
            shade=a*soft[t[0]]+b*soft[t[1]]+c*soft[t[2]]
            coverage = np.maximum(.32, cover[mask].astype(float)/255)
            rgb = color[vv[mask],uu[mask]] / coverage[:,None]**.65
            # The dry reference is unlit golden stubble photographed on black.
            # Match its dry blade midtone to the yard's oat awns and retain the venation.
            straw = np.power(np.clip(rgb/255,0,1), .62) * [1.10,1.06,.96]
            face[mask,:3]=np.clip(straw*255*shade[mask,None],0,255)
            face[mask,3]=np.minimum(255,cover[mask].astype(float)*3)
        return Image.fromarray(out).resize(size,Image.Resampling.LANCZOS)
