"""Extract just the registered head charts from a MakeHuman CC0 skin and base mesh."""

import argparse
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, map_coordinates

HERE = Path(__file__).parent / "mesh"
WIDTH, HEIGHT = 1024, 512


def read_obj(path):
    vertices, uvs, faces = [], [], []
    for line in path.read_text().splitlines():
        fields = line.split()
        if fields[:1] == ["v"]:
            vertices.append(tuple(map(float, fields[1:4])))
        elif fields[:1] == ["vt"]:
            uvs.append(tuple(map(float, fields[1:3])))
        elif fields[:1] == ["f"]:
            faces.append(
                [tuple(int(v) - 1 for v in p.split("/")[:2]) for p in fields[1:]]
            )
    return np.array(vertices), np.array(uvs), faces


def extend_neck(source_faces, original, cropped):
    # Follow connected edges beyond the exported crop, retaining the same
    # position index at the head/neck boundary. Two loops reach the shirt.
    def edges(face):
        return [tuple(sorted(pair)) for pair in zip(face, face[1:] + face[:1])]

    faces = [[v for v, _ in face] for face in source_faces]
    neighbours = defaultdict(list)
    for i, face in enumerate(faces):
        for edge in edges(face):
            neighbours[edge].append(i)
    local = {v: i for i, v in enumerate(original)}
    included = {tuple(sorted(original[j] for j in face)) for face in cropped}
    selected = {i for i, face in enumerate(faces) if tuple(sorted(face)) in included}
    rim = Counter(e for i in selected for e in edges(faces[i]))
    rows = []
    for depth in (1, 2):
        ring = sorted(
            {
                i
                for e, count in rim.items()
                if count == 1
                for i in neighbours[e]
                if i not in selected
            }
        )
        for i in ring:
            for v in faces[i]:
                if v not in local:
                    local[v] = len(original)
                    original.append(v)
                    rows.append(depth)
            cropped.append([local[v] for v in faces[i]])
            rim.update(edges(faces[i]))
        selected.update(ring)
    return np.array(rows, dtype="uint8")


def locate_charts(base):
    source, uvs, faces = read_obj(base)
    head, _, head_faces = read_obj(HERE / "head.obj")
    vertices = {tuple(row): i for i, row in enumerate(source.round(4))}
    original = [vertices[tuple(row)] for row in head.round(4)]
    corners = {tuple(sorted(v for v, _ in face)): dict(face) for face in faces}
    head_faces = [[corner[0] for corner in face] for face in head_faces]
    depth = extend_neck(faces, original, head_faces)
    head = source[original]
    charts = []
    parent = list(range(len(uvs)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for face in head_faces:
        ids = [original[i] for i in face]
        registered = corners[tuple(sorted(ids))]
        chart = [registered[i] for i in ids]
        charts.append(chart)
        for i in chart[1:]:
            parent[root(i)] = root(chart[0])
    islands = {}
    for i, chart in enumerate(charts):
        islands.setdefault(root(chart[0]), []).append(i)
    return (
        head,
        head_faces,
        depth,
        uvs,
        charts,
        sorted(islands.values(), key=len, reverse=True),
    )


def face_positions(points, vertices, target):
    """Interpolate the neutral head in image space at each texel of a face."""
    for i in range(1, len(points) - 1):
        tri = [0, i, i + 1]
        a, b, c = points[tri]
        basis = np.array([b - a, c - a])
        if abs(np.linalg.det(basis)) < 1e-7:
            continue
        lower = np.maximum(np.floor(np.min(points[tri], axis=0)).astype(int), 0)
        upper = np.minimum(
            np.ceil(np.max(points[tri], axis=0)).astype(int) + 1, target.shape[1::-1]
        )
        x, y = np.meshgrid(np.arange(lower[0], upper[0]), np.arange(lower[1], upper[1]))
        samples = np.stack([x, y], axis=-1)
        bary = (samples - a) @ np.linalg.inv(basis)
        weights = np.concatenate([(1 - bary.sum(axis=-1))[..., None], bary], axis=-1)
        inside = np.all(weights >= -1e-5, axis=-1)
        target[y[inside], x[inside]] = weights[inside] @ vertices[tri]


def cast_pigment(pigment, xyz, label):
    """Register each actor’s eyebrows and beard area to the surface of the skull."""
    image = (
        np.asarray(
            Image.open(HERE.parent / "paint" / "cast.webp").convert("RGB"), dtype=float
        )
        / 255
    )
    size = image.shape[0] // 2
    hero = label == "rook"
    study = image[size:, :size] if hero else image[:size, :size]
    x, y, z = xyz.transpose(2, 0, 1)
    # The source and portrait share these landmarks from chin to brow to crown.
    stations = [6.16, 6.61, 6.85, 7.284, 7.48, 8.02, 8.491]
    landmarks = ([.931, .708, .584, .387, .315, .09, .012] if hero else
                 [.952, .722, .598, .381, .31, .093, .014])
    v = np.interp(y, stations, landmarks)
    u = np.clip(
        0.5
        + x
        * 0.175
        * np.interp(
            y, stations, [2.2, 3.1, 2.67, 0.147 / (0.308 * 0.175), 2.38, 2.24, 2.2]
        ),
        0.015,
        0.985,
    )
    sample = np.stack(
        [
            map_coordinates(
                ch, [v * (size - 1), u * (size - 1)], order=1, mode="nearest"
            )
            for ch in study.transpose(2, 0, 1)
        ],
        axis=2,
    )
    reference = np.median(
        study[int(0.47 * size) : int(0.53 * size), int(0.65 * size) : int(0.7 * size)],
        axis=(0, 1),
    )
    relative = np.clip(sample / reference, 0.12, 1.65)
    # Restrict projected hair to the beard and brows. The freckles, eyelids,
    # ears, temples and lips retain the skin registered to the original mesh.
    brow = np.exp(-(((v - 0.316) / 0.032) ** 4)) * np.exp(
        -(((np.abs(u - 0.5) - 0.15) / 0.137) ** 4)
    )
    beard = np.clip((v - 0.565) / 0.07, 0, 1) * np.clip((0.967 - v) / 0.065, 0, 1)
    lip = np.exp(-(((v - 0.716) / 0.041) ** 2) - ((u - 0.5) / 0.111) ** 4)
    face = np.clip((z - 0.78) / 0.39, 0, 1) * np.clip((0.88 - np.abs(x)) / 0.18, 0, 1)
    if hero:
        # The source skin supplies the pores, wet lid rims, ears and mouth.
        # The portrait supplies Rook's dark brows and pigmentation around the
        # cheekbones, orbital sockets, upper lip and jaw.
        aperture = ((np.abs(u-.5)-.147)/.077)**2 + ((v-.387)/.030)**2
        forehead = np.clip((v-.14)/.12,0,1)
        tint = np.clip((1.-np.abs(u-.5)/.46)*2.8,0,1)*forehead
        tint *= np.clip((aperture-.48)/.64,0,1)
        side_fade = np.clip((.88-np.abs(x))/.37,0,1)
        weight = face * side_fade * np.maximum(.36*tint, np.maximum(.78*brow, .44*beard*(1.-lip)))
        # Temper the saturated vermilion of the stock diffuse with the
        # mouth of the same portrait, still preserving the native lip lines.
        pigment *= 1-.16*(face*lip)[...,None]*np.array([1.,0.,0.])
        return np.clip(pigment*relative**weight[...,None],.025,1)
    weight = face * np.maximum(brow, beard * (1 - lip))
    return np.clip(
        pigment * np.clip(relative, 0.18, 1.32) ** (0.50 * weight[..., None]), 0.025, 1
    )


def prepare(base, source, label, *, portrait=None, atlas_only=False):
    head, faces, depth, uv, charts, islands = locate_charts(base)
    # The cheek and ear share the largest chart. The other four cover the inner
    # lips, the two orbital openings and the lower neck.
    placements = [
        (6, 6, 1160, True),
        (795, 7, 1200, False),
        (795, 175, 1160, False),
        (892, 175, 1160, False),
        (792, 298, 980, False),
    ]
    if len(islands) != len(placements):
        raise ValueError("Unexpected head topology")
    source_rgb = np.asarray(Image.open(source).convert("RGB"), dtype=np.float32) / 255
    swatches = []
    for face, chart in zip(faces, charts):
        x, y, z = head[face].mean(axis=0)
        if 0.34 < abs(x) < 0.55 and 6.84 < y < 7.04 and z > 0.97:
            u, v = uv[chart].mean(axis=0)
            swatches.append(
                source_rgb[
                    round((1 - v) * (source_rgb.shape[0] - 1)),
                    round(u * (source_rgb.shape[1] - 1)),
                ]
            )
    if not swatches:
        raise ValueError("Could not locate cheek pigmentation")
    cheek = np.median(swatches, axis=0)
    packed = [None] * len(faces)
    tile = np.full((HEIGHT, WIDTH, 3), 0.78, dtype=np.float32)
    used = np.zeros(tile.shape[:2], dtype=bool)
    for group, (left, top, density, rotated) in zip(islands, placements):
        indices = sorted({j for i in group for j in charts[i]})
        lo, hi = uv[indices].min(axis=0), uv[indices].max(axis=0)
        if group is islands[-1]:
            density = min(
                density,
                (WIDTH - left - 8) / (hi[0] - lo[0]),
                (HEIGHT - top - 8) / (hi[1] - lo[1]),
            )
        size = np.ceil((hi - lo) * density).astype(int) + 1
        w, h = size[::-1] if rotated else size
        x = np.arange(w) / density
        y = np.arange(h) / density
        sx, sy = np.meshgrid(x, y)
        u, v = (sy + lo[0], sx + lo[1]) if rotated else (sx + lo[0], hi[1] - sy)
        src_coords = [
            (1 - v) * (source_rgb.shape[0] - 1),
            u * (source_rgb.shape[1] - 1),
        ]
        sampled = np.stack(
            [
                map_coordinates(ch, src_coords, order=1, mode="nearest")
                for ch in source_rgb.transpose(2, 0, 1)
            ],
            axis=2,
        )
        pigment = np.clip(0.82 * (sampled / cheek.clip(0.08)) ** 0.87, 0.055, 1)
        mask_img = Image.new("1", (w, h))
        draw = ImageDraw.Draw(mask_img)
        xyz = (
            np.zeros((h, w, 3))
            if (label in ("yardmaster", "rook") or portrait is not None) and group is islands[0]
            else None
        )
        for i in group:
            su, sv = uv[charts[i]].T
            px, py = (
                ((sv - lo[1]) * density, (su - lo[0]) * density)
                if rotated
                else ((su - lo[0]) * density, (hi[1] - sv) * density)
            )
            draw.polygon(list(zip(px.tolist(), py.tolist())), fill=1)
            if xyz is not None:
                face_positions(np.stack([px, py], axis=1), head[faces[i]], xyz)
            packed[i] = np.stack(
                ((left + px + 0.5) / WIDTH, 1 - (top + py + 0.5) / HEIGHT), axis=1
            )
        if xyz is not None:
            pigment = portrait(pigment, xyz) if portrait else cast_pigment(pigment, xyz, label)
        # Copy only the head through its chart. Pad using interior texels so
        # bilinear filtering at the ears or inner lip cannot pick up other anatomy.
        mask = np.pad(np.asarray(mask_img), 4)
        distance, closest = distance_transform_edt(~mask, return_indices=True)
        add = distance <= 4
        dst = np.s_[top - 4 : top + h + 4, left - 4 : left + w + 4]
        if used[dst].shape != mask.shape or np.any(used[dst] & add):
            raise ValueError("Head texture charts overlap or fall outside the atlas")
        used[dst] |= add
        tile[dst][add] = pigment[closest[0][add] - 4, closest[1][add] - 4]
    image = Image.fromarray(np.uint8(tile * 255))
    if atlas_only:
        return image
    dest = HERE / "skin"
    dest.mkdir(exist_ok=True)
    np.savez_compressed(
        dest / "charts.npz",
        extension=head[-len(depth) :].astype("float32"),
        collar_depth=depth,
        collar_faces=np.asarray(faces[-len(depth) :], dtype="uint16"),
        vertices=np.concatenate(faces).astype("uint16"),
        counts=np.array(list(map(len, faces)), dtype="uint8"),
        uv=np.concatenate(packed).astype("float32"),
    )
    image.save(dest / (label + ".webp"), quality=95, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path)
    parser.add_argument("source", type=Path)
    parser.add_argument("label")
    args = parser.parse_args()
    prepare(args.base, args.source, args.label)
