"""Bake small first-paint maps for the authored model and Highland loaders. uv run --with pillow tools/tex/boot-paint.py"""
from pathlib import Path
from PIL import Image

public = Path(__file__).resolve().parents[2] / "public"
world = ["meadow-stems", "highland-herbs", "quarry-pines",
         "foundry-standards", "freight-standard", "highland-range", "highland-escarpment",
         "highland-flags", "highland-tracery"]
models = sorted(p for p in (public / "models").glob("*.webp") if p.stem not in {"warden", "titan"})
for src in [*models, *(public / "tex" / (name + ".webp") for name in world)]:
    first = src.parent / "preview"
    first.mkdir(exist_ok=True)
    # Vegetation cards retain enough area for thin stems during the first frame.
    dimension = 384 if src.stem in {"meadow-stems", "highland-herbs", "quarry-pines"} else 256
    with Image.open(src) as im:
        im.thumbnail((dimension, dimension), Image.Resampling.LANCZOS)
        im.save(first / src.name, quality=78, method=6, exact=True)
