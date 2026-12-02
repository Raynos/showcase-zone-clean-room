"""Fit the source hairstyles to the registered head and retain their strand texture coordinates."""

from pathlib import Path

import bpy
import numpy as np

from people import anatomy, base as B

SOURCE = Path(__file__).parent / "mesh" / "hair"
STYLES = ("curls", "long")


def build(m, style, lower=False):
    data = np.load(SOURCE / (style + ".npz"))
    source, uv, faces = data["pos"], data["uv"], data["faces"]
    pos = anatomy.register(source)
    y = source[:, 1]
    # The head registration ends at the vertex of the skull. Extend it for the loft of the hair.
    top = anatomy.HEIGHTS[-1]
    pos[:, 1] += (
        np.maximum(y - top, 0)
        * (anatomy.BIND[-1] - anatomy.BIND[-2])
        / (top - anatomy.HEIGHTS[-2])
    )
    # Source quads span a curved skull. Allow for the chord between guide
    # vertices and the thin clearance needed by a fitted hairpiece.
    scalp = anatomy.skin_surface()[2]
    for i in np.flatnonzero(y > 7.18):
        radius = np.linalg.norm(pos[i])
        direction = pos[i] / radius
        hit = scalp.ray_cast(tuple(0.46 * direction), tuple(-direction), 0.52)[0]
        if hit is not None:
            pos[i] = direction * max(radius, np.linalg.norm(hit) + 0.0055)
    if style == "long":
        # Cut the waist-length source to the shoulder blades. The lower lengths
        # fall behind the collar; the upper section can be tucked inside a hood.
        level = 6.84
        nape = y < level
        depth = np.maximum(level - y, 0)
        # Keep the natural downward fall beside the ear before shortening the ends.
        pos[nape, 1] = (
            anatomy.BIND[3]
            - 0.10 * np.minimum(depth[nape], 1.4)
            - 0.030 * np.maximum(depth[nape] - 1.4, 0)
        )
        fall = np.clip((level - y) / 2.0, 0, 1)
        pos[:, 0] *= 1 - 0.23 * fall
        pos[:, 2] += 0.043 * fall
        faces = faces[(y[faces].mean(axis=1) < level) == lower]
    used, indices = np.unique(faces, return_inverse=True)
    B.hair(m, 0.18).mat(lod=1, rough=0.80)
    ids = m.mesh(B.lift(pos[used]), indices.reshape(faces.shape).tolist(), recalc=False)
    for vertex, source_uv in zip(ids, uv[used]):
        m.v_tco[vertex] = (source_uv[0], source_uv[1], STYLES.index(style))
    m.p_type[m.v_prim[ids.start]] = 6


def finish_atlas(m, mesh, rgba):
    """The face keeps its original density. A pair of 512px tiles carries the fibre silhouettes."""
    half = rgba.shape[1] // 2
    strip = np.zeros((half, half * 2, 4), dtype=np.float32)
    vertex = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", vertex)
    coords = np.asarray(m.v_tco)[vertex]
    source = np.asarray(m.p_type)[np.asarray(m.v_prim)[vertex]] == 6
    uv_layer = mesh.uv_layers.active.data
    uv = np.empty((len(vertex), 2), dtype=np.float32)
    uv_layer.foreach_get("uv", uv.ravel())
    total = rgba.shape[0] + half
    uv[:, 1] *= rgba.shape[0] / total
    for i, style in enumerate(STYLES):
        where = source & (coords[:, 2] == i)
        if not where.any():
            continue
        img = bpy.data.images.load(str(SOURCE / (style + ".webp")))
        try:
            img.colorspace_settings.name = "Non-Color"
            img.alpha_mode = "CHANNEL_PACKED"
            assert tuple(img.size) == (half, half)
            pixels = np.empty(half * half * 4, dtype=np.float32)
            img.pixels.foreach_get(pixels)
            strip[:, i * half : (i + 1) * half] = pixels.reshape(half, half, 4)[::-1]
        finally:
            bpy.data.images.remove(img)
        uv[where, 0] = (
            i * half + 0.5 + np.clip(coords[where, 0], 0, 1) * (half - 1)
        ) / rgba.shape[1]
        uv[where, 1] = (
            rgba.shape[0] + 0.5 + np.clip(coords[where, 1], 0, 1) * (half - 1)
        ) / total
    uv_layer.foreach_set("uv", uv.ravel())
    return np.concatenate((strip, rgba), axis=0)
