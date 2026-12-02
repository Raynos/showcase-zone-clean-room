"""Fit RehmanPolanski's moustache and beard to the same MakeHuman head as the cast."""

import argparse
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageDraw
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from prepare_hair import read_points, registered_mesh


def root_tile(dest):
    """Short crossing fibres feather into the skin below the longer guide locks."""
    rng = np.random.default_rng(7312)
    size = 768
    image = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(image)
    for _ in range(16400):
        x, y = rng.random(2)
        side = 2 * x - 1
        top = 0.10 + 0.025 * np.sin(13 * x) + 0.075 * np.exp(-64 * side * side)
        bottom = 0.82 + 0.11 * (1 - side * side)
        margin = min(x * 1.7, (1 - x) * 1.7, y - top, bottom - y)
        if rng.random() > np.clip((margin + 0.035) / 0.18, 0, 0.90):
            continue
        length = rng.uniform(0.020, 0.076)
        lean = -0.24 * side + rng.normal(0, 0.21)
        bend = rng.normal(0, 0.004)
        pigment = int(rng.integers(96, 198))
        pts = [
            (
                (x + lean * length * t + bend * np.sin(np.pi * t)) * size,
                (y + t * length) * size,
            )
            for t in (0, 0.33, 0.67, 1)
        ]
        draw.line(
            pts, fill=(pigment, pigment, pigment, 245), width=int(rng.integers(2, 6))
        )
    image.resize((256, 256), Image.Resampling.LANCZOS).save(
        dest / "roots.webp", quality=94, method=6
    )


def prepare(pack, base, mesh):
    dest = mesh / "hair"
    root_tile(dest)
    head = read_points((mesh / "head.obj").read_text().splitlines())
    jaws = np.fromstring((mesh / "jaw-weights.txt").read_text(), sep=" ") / 1000
    tree = cKDTree(head)
    for style in ("beard", "moustache"):
        name = "rehmanpolanski_" + style + "_viking"
        folder = "clothes/" + name + "/"
        lines = lambda file: pack.read(folder + file).decode().splitlines()
        data = registered_mesh(
            base, lines(style + "viking.obj"), lines(name + ".mhclo")
        )
        pos, faces = data["pos"], data["faces"]
        edges = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]]])
        graph = coo_matrix((np.ones(len(edges)), edges.T), shape=(len(pos), len(pos)))
        count, strand = connected_components(graph, directed=False)
        anchors = []
        jaw, chin = np.zeros(len(pos)), np.zeros(len(pos), dtype=bool)
        # Root and tip of a hanging lock must follow the same patch of animated
        # skin. Proximity to the *tip* would attach long moustache hairs to the jaw.
        for i in range(count):
            ids = np.flatnonzero(strand == i)
            points = pos[ids]
            top = points[:, 1].max()
            roots = points[:, 1] >= top - 0.04
            root = points[roots].mean(axis=0)
            anchors.append(root)
            dist, near = tree.query(root, k=3)
            jaw[ids] = np.average(jaws[near], weights=1 / np.maximum(dist, 1e-6) ** 2)
            chin[ids] = abs(root[0]) < 0.305 and root[1] < 6.64
            if style == "beard":
                # Trim the fall below the chin, retaining each root and the direction of growth.
                pos[ids] = root + (points - root) * [0.91, 0.64, 0.77]
        np.savez_compressed(
            dest / (style + ".npz"),
            **data,
            jaw=jaw.astype("f2"),
            chin=chin,
            strand=strand.astype("u2"),
            roots=np.array(anchors, dtype="f4"),
        )
        image = Image.open(
            BytesIO(pack.read(folder + style.title() + "Viking.png"))
        ).convert("RGBA")
        value = np.asarray(image.convert("L"), dtype=float)
        alpha = np.asarray(image)[..., 3]
        lo, hi = np.percentile(value[alpha > 145], [3, 98])
        gray = Image.fromarray(
            np.uint8(
                255 * (0.18 + 0.64 * np.clip((value - lo) / (hi - lo), 0, 1) ** 0.7)
            )
        )
        tile = Image.merge("RGBA", (gray, gray, gray, image.getchannel("A")))
        tile.resize((256, 256), Image.Resampling.LANCZOS).save(
            dest / (style + ".webp"), quality=92, method=6
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pack", type=Path)
    parser.add_argument("base", type=Path)
    args = parser.parse_args()
    with ZipFile(args.pack) as source:
        prepare(
            source,
            read_points(args.base.read_text().splitlines()),
            Path(__file__).parent / "mesh",
        )
