"""Apply the head's original per-corner charts after packing the wardrobe."""

from functools import lru_cache
from pathlib import Path

import bpy
import numpy as np

DIRECTORY = Path(__file__).parent / "mesh" / "skin"
HEAD_PRIMITIVE = 8


@lru_cache(maxsize=1)
def face_charts():
    with np.load(DIRECTORY / "charts.npz") as atlas:
        # At a seam the position is shared but each adjacent face owns its UV.
        ids, uv = atlas["vertices"], atlas["uv"]
        boundaries = np.r_[0, np.cumsum(atlas["counts"])]
    result = {}
    for start, end in zip(boundaries[:-1], boundaries[1:]):
        corners = ids[start:end]
        result[tuple(sorted(corners))] = dict(zip(corners, uv[start:end]))
    return result


def finish_atlas(model, mesh, rgba):
    image = bpy.data.images.load(str(DIRECTORY / (model.skin_study + ".webp")))
    try:
        image.colorspace_settings.name = "Non-Color"
        w, h = image.size
        pixels = np.empty((h, w, 4), dtype=np.float32)
        image.pixels.foreach_get(pixels.ravel())
        strip = pixels[::-1]
    finally:
        bpy.data.images.remove(image)
    atlas_width = rgba.shape[1]
    if w > atlas_width:
        raise ValueError("Skin charts are wider than the wardrobe atlas")
    if w < atlas_width:
        # Keep the head charts at native texel density on the larger hero sheet.
        # Extend their edge colour for filtering into the unused half.
        strip = np.pad(strip, ((0, 0), (0, atlas_width - w), (0, 0)), mode="edge")
    h0 = rgba.shape[0]
    layer = mesh.uv_layers.active.data
    uv = np.empty((len(mesh.loops), 2), dtype=np.float32)
    layer.foreach_get("uv", uv.ravel())
    uv[:, 1] *= h0 / (h0 + h)
    ids = np.array(model.v_tco)[:, 0].astype(int)
    registered = np.asarray(model.p_type)[model.v_prim] == HEAD_PRIMITIVE
    charts = face_charts()
    for poly in mesh.polygons:
        if not registered[poly.vertices[0]]:
            continue
        corners = ids[list(poly.vertices)]
        chart = charts[tuple(sorted(corners))]
        head_uv = np.asarray([chart[i] for i in corners])
        head_uv[:, 0] *= w / atlas_width
        head_uv[:, 1] = (h0 + h * head_uv[:, 1]) / (h0 + h)
        uv[poly.loop_start : poly.loop_start + poly.loop_total] = head_uv
    layer.foreach_set("uv", uv.ravel())
    return np.concatenate([strip, rgba])
