# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow"]
# ///
"""Prepare the CC0 quarry, masonry and yard materials from their original 1K Poly Haven downloads.

Run uv run tools/tex/quarry-materials.py /path/to/downloads [asset IDs], then npx tsx tools/tex/ktx.ts.
The input directory may contain extracted Poly Haven archives, or asset-role.png files.
Brown Mud Dry (Rob Tuytel): https://polyhaven.com/a/brown_mud_dry
Stony Dirt Path (eye-candy.xyz): https://polyhaven.com/a/stony_dirt_path
White Sandstone Blocks 02 (Rob Tuytel): https://polyhaven.com/a/white_sandstone_blocks_02
Sandstone Cracks (Rob Tuytel): https://polyhaven.com/a/sandstone_cracks
Weathered Brown Planks (Dimitrios Savva, Rico Cilliers): https://polyhaven.com/a/weathered_brown_planks
Rough Wood (Rob Tuytel): https://polyhaven.com/a/rough_wood
Damaged Concrete Floor 01 (Rob Tuytel): https://polyhaven.com/a/concrete_floor_damaged_01
White Plaster 02 (Rob Tuytel): https://polyhaven.com/a/white_plaster_02
Roof Slates 03 (Rob Tuytel): https://polyhaven.com/a/roof_slates_03
Rough Linen (colormass, Rico Cilliers): https://polyhaven.com/a/rough_linen
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

source = Path(sys.argv[1])
dest = Path(__file__).resolve().parents[2] / "public/tex"
materials = {
    "brown_mud_dry": "quarry-loam",
    "stony_dirt_path": "quarry-trackbed",
    "white_sandstone_blocks_02": "foundry-masonry",
    "sandstone_cracks": "foundry-freestone",
    "weathered_brown_planks": "yard-planks",
    "rough_wood": "hewn-timber",
    "white_plaster_02": "foundry-limewash",
    "roof_slates_03": "quarry-slates",
    "rough_linen": "woven-linen",
    "concrete_floor_damaged_01": "yard-concrete",
}
for asset in sys.argv[2:] or materials:
    name = materials[asset]
    def read(role, suffix):
        for pattern in (f"{asset}-{role}.*", f"{asset}_{suffix}_1k.*"):
            for p in sorted(source.rglob(pattern)):
                if p.suffix.lower() in (".jpg", ".png"):
                    with Image.open(p) as image:
                        scan = image.convert("RGB")
                        if asset == "roof_slates_03":
                            # Select eight intact courses below the ridge, bounded by nail laps.
                            # The roof UV climbs upwards from the eave.
                            scan = scan.crop((180, 281, 686, 564)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
                        return scan.resize((512,512), Image.Resampling.LANCZOS)
        raise FileNotFoundError(f"{asset} {role}")
    color = read("Diffuse", "diff")
    color.save(dest / (name + ".webp"), quality=91, method=6)
    # Row zero is v=0 in the game's texture array, the opposite of the scanned GL normal's v.
    nx, ny, _ = read("nor_gl", "nor_gl").split()
    rough = read("Rough", "rough").getchannel("R")
    packed = Image.merge("RGB", (nx, ny if asset == "roof_slates_03" else ImageOps.invert(ny), rough))
    packed.save(dest / (name + "-surface.webp"), lossless=True, method=6)
