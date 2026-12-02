"""Register MakeHuman system hair to its neutral base. Supply the CC0 asset pack and base.obj."""

import argparse
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image

STYLES = [("curls", "afro01", "afro_diffuse"), ("long", "long01", "long01_diffuse")]


def read_points(lines):
    return np.asarray(
        [list(map(float, line.split()[1:4])) for line in lines if line.startswith("v ")]
    )


def registered_mesh(base, obj, binding):
    count = len(read_points(obj))
    scale = np.ones(3)
    for line in binding:
        if line.startswith(("x_scale ", "y_scale ", "z_scale ")):
            dim, first, second, length = line.split()
            axis = "xyz".index(dim[0])
            scale[axis] = abs(base[int(first), axis] - base[int(second), axis]) / float(
                length
            )
    positions = []
    start = binding.index("verts 0") + 1
    for line in binding[start:]:
        row = line.split()
        if not row or not row[0].isdigit():
            continue
        if len(positions) == count:
            break
        if len(row) == 1:
            positions.append(base[int(row[0])])
        else:
            nearest = base[np.array(row[:3], dtype=int)]
            positions.append(
                np.array(row[3:6], dtype=float) @ nearest
                + scale * np.array(row[6:9], dtype=float)
            )
    if len(positions) != count:
        raise ValueError("Incomplete hair registration")
    uv = np.array(
        [list(map(float, line.split()[1:3])) for line in obj if line.startswith("vt ")]
    )
    # Split geometry only at UV seams, keeping shared normals along each section of hair.
    keys = {}
    faces = []
    for line in obj:
        if not line.startswith("f "):
            continue
        ring = []
        for corner in line.split()[1:]:
            pair = tuple(int(x) - 1 for x in corner.split("/")[:2])
            ring.append(keys.setdefault(pair, len(keys)))
        for i in range(1, len(ring) - 1):
            faces.append((ring[0], ring[i], ring[i + 1]))
    indices = np.array(list(keys))
    return dict(
        pos=np.array(positions, dtype=np.float32)[indices[:, 0]],
        uv=uv[indices[:, 1]].astype(np.float32),
        faces=np.asarray(faces, dtype=np.uint16),
    )


def prepare(read, base, dest):
    dest.mkdir(exist_ok=True, parents=True)
    for label, asset, image in STYLES:
        directory = "hair/" + asset + "/"
        obj = read(directory + asset + ".obj").decode().splitlines()
        binding = read(directory + asset + ".mhclo").decode().splitlines()
        np.savez_compressed(
            dest / (label + ".npz"), **registered_mesh(base, obj, binding)
        )
        original = Image.open(BytesIO(read(directory + image + ".png"))).convert("RGBA")
        rgba = np.asarray(original)
        pigment = np.asarray(original.convert("L"), dtype=float)
        lo, hi = np.percentile(pigment[rgba[..., 3] > 200], [2, 99])
        # Preserve the artist's strand separation, roots and coverage under each actor's dye.
        base_value, contrast = (0.57, 0.37) if label == "curls" else (0.28, 0.61)
        dye = np.uint8(
            255
            * (
                base_value
                + contrast * np.clip((pigment - lo) / max(1, hi - lo), 0, 1) ** 0.7
            )
        )
        shade = Image.fromarray(dye)
        texture = Image.merge(
            "RGBA", (shade, shade, shade, original.getchannel("A"))
        ).resize((512, 512), Image.Resampling.LANCZOS)
        texture.save(dest / (label + ".webp"), quality=93, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pack", type=Path)
    parser.add_argument("base", type=Path)
    args = parser.parse_args()
    with ZipFile(args.pack) as source:
        prepare(
            source.read,
            read_points(args.base.read_text().splitlines()),
            Path(__file__).parent / "mesh" / "hair",
        )
