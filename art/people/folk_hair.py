"""Fit the source hairstyles to the registered head and retain their strand texture coordinates."""

from pathlib import Path

import bpy
import numpy as np

from people import anatomy, base as B

SOURCE = Path(__file__).parent / "mesh" / "hair"
STYLES = ("curls", "long", "beard", "moustache", "roots")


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


def short_beard(m, tag, opt):
    """An undercoat hugs the cheek and chin; free locks break the lower silhouette."""
    wide = tag == "beard"
    limit = 1.33 if wide else 0.40
    angles = np.linspace(-limit, limit, 43 if wide else 23)
    rows = 14

    def top(a):
        return (
            np.interp(
                a, [0, 0.16, 0.38, 0.68, 1.33], [-0.103, -0.107, -0.090, -0.072, -0.036]
            )
            if wide
            else -0.106 - 0.004 * (a / limit) ** 2
        )

    def bottom(a):
        return -0.158 + (0.077 if wide else 0.026) * (a / limit) ** 1.8

    points, faces, weights, _, _ = B.face_grid(
        angles, top, bottom, rows, lambda a, v: 0.0028
    )
    names = {
        b: opt(m, tag, b, "" if b == "head" else "_" + b)
        for b in ("head", "jaw", "cheek", "nose")
    }
    m.on(names["head"])
    B.hair(m, 0.18).mat(lod=1, rough=0.90)
    ids = m.mesh(B.lift(points), faces, recalc=False)
    for i, v in enumerate(ids):
        row, col = divmod(i, len(angles))
        m.v_tco[v] = (
            col / (len(angles) - 1),
            1 - row / (rows - 1),
            STYLES.index("roots"),
        )
        m.weights[v] = [(names.get(b, names["head"]), w) for b, w in weights[i]]
    m.p_type[m.v_prim[ids.start]] = 6


def facial_hair(m, style, tag, opt):
    with np.load(SOURCE / (style + ".npz")) as data:
        source, uv, faces, jaw = (data[key] for key in ("pos", "uv", "faces", "jaw"))
        strand, roots = data["strand"], anatomy.register(data["roots"])
        if tag == "goatee":
            faces = faces[data["chin"][faces].all(axis=1)]
        pos = anatomy.register(source)
        # The longest ends sit below the registered extent of the neck.
        pos[:, 1] -= 0.13 * np.maximum(anatomy.HEIGHTS[0] - source[:, 1], 0)
    if style == "beard":
        short_beard(m, tag, opt)
        # The source has one continuous lining connecting both ears. Only
        # independent locks can be transplanted by a single root.
        locks = np.bincount(strand) <= 16
        faces = faces[locks[strand[faces[:, 0]]]]
        # Comb each lock from the visible cheek or chin. Source roots underneath
        # the jaw disappear inside short collars when the actor turns his head.
        for index, root in enumerate(roots):
            if not locks[index]:
                continue
            ids = np.flatnonzero(strand == index)
            bearing = np.arctan2(root[0], root[2])
            height = np.clip(root[1] + 0.046, -0.130, -0.040)
            height = min(height, -0.107 + 0.044 * min(abs(bearing), 1.5))
            skin, normal = anatomy.face_point(bearing, height)
            offsets = pos[ids] - root
            if tag == "goatee":
                # A barber rounds the sides and retains length directly below the chin.
                offsets[:, 1] *= 0.50 + 0.26 * np.exp(-((bearing / 0.27) ** 2))
                height += 0.006 * np.exp(-((bearing / 0.16) ** 2))
                skin, normal = anatomy.face_point(bearing, height)
            else:
                offsets[:, 1] *= 0.68
            pos[ids] = skin + 0.0018 * normal + offsets
            # The chin curves away below the lower lip. Short locks hug that
            # curve, with free tips permitted to hang below the chin.
            for i in ids:
                if pos[i, 1] < -0.158:
                    continue
                angle = np.arctan2(pos[i, 0], pos[i, 2])
                face, out = anatomy.face_point(angle, pos[i, 1])
                distance = np.dot(pos[i] - face, out)
                pos[i] += out * (np.clip(distance, 0.001, 0.009) - distance)
    else:
        # Leave a narrow break under the philtrum and keep the free ends
        # above the lip line as the mouth opens.
        for index, root in enumerate(roots):
            ids = np.flatnonzero(strand == index)
            pos[ids, 1] = root[1] + 0.66 * (pos[ids, 1] - root[1])
            pos[ids, 0] += 0.0017 * np.tanh(root[0] / 0.008)
    head_bone = opt(m, tag, "head")
    jaw_bone = opt(m, tag, "jaw", "_jaw")
    m.on(head_bone)
    B.hair(m, 0.18).mat(lod=1, rough=0.86)
    used, indices = np.unique(faces, return_inverse=True)
    ids = m.mesh(B.lift(pos[used]), indices.reshape(faces.shape).tolist(), recalc=False)
    for i, v in zip(used, ids):
        m.v_tco[v] = (uv[i, 0], uv[i, 1], STYLES.index(style))
        w = float(jaw[i])
        m.weights[v] = [(head_bone, 1 - w), (jaw_bone, w)]
    m.p_type[m.v_prim[ids.start]] = 6
    m.mat(lod=0)


def finish_atlas(m, mesh, rgba):
    """Append UV-preserving strand tiles above the unscaled wardrobe atlas."""
    half = rgba.shape[1] // 2
    small = half // 2
    strip = np.zeros((half + small, 2 * half, 4), dtype=np.float32)
    vertex = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", vertex)
    coords = np.asarray(m.v_tco)[vertex]
    source = np.asarray(m.p_type)[np.asarray(m.v_prim)[vertex]] == 6
    uv_layer = mesh.uv_layers.active.data
    uv = np.empty((len(vertex), 2), dtype=np.float32)
    uv_layer.foreach_get("uv", uv.ravel())
    total = rgba.shape[0] + len(strip)
    uv[:, 1] *= rgba.shape[0] / total
    for i, style in enumerate(STYLES):
        where = source & (coords[:, 2] == i)
        if not where.any():
            continue
        size = half if i < 2 else small
        left = (i if i < 2 else i - 2) * size
        bottom = 0 if i < 2 else half
        top = len(strip) - bottom - size
        img = bpy.data.images.load(str(SOURCE / (style + ".webp")))
        try:
            img.colorspace_settings.name = "Non-Color"
            img.alpha_mode = "CHANNEL_PACKED"
            assert tuple(img.size) == (size, size)
            pixels = np.empty((size, size, 4), dtype=np.float32)
            img.pixels.foreach_get(pixels.ravel())
            strip[top : top + size, left : left + size] = pixels[::-1]
        finally:
            bpy.data.images.remove(img)
        uv[where, 0] = (
            left + 0.5 + np.clip(coords[where, 0], 0, 1) * (size - 1)
        ) / rgba.shape[1]
        uv[where, 1] = (
            rgba.shape[0] + bottom + 0.5 + np.clip(coords[where, 1], 0, 1) * (size - 1)
        ) / total
    uv_layer.foreach_set("uv", uv.ravel())
    return np.concatenate((strip, rgba), axis=0)
