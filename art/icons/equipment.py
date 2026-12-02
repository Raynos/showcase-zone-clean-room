"""Replace the thirteen equipment tiles with the front views of Voss's native models.
Run after tools/highland/armoury-turntable.mjs, or after re-keying the painted sheet.
The last row also holds three painted workshop and trophy icons.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2] / "public"
ids = ("shop_blade", "trainer_bow", "rebar_pike", "bolt_driver", "bandsaw",
       "rivet_rifle", "tension_bow", "jack_lance", "twin_driver", "arc_cutter",
       "arcstring", "stormrod", "rail_rifle")
atlas = Image.open(root / "icons/gear.webp").convert("RGBA")
cell = atlas.width // 4
for i, name in enumerate(ids):
    views = Image.open(root / f"ui/armoury/{name}.webp")
    span = views.width // 4
    profile = views.crop((0, 0, span, span)).resize((cell, cell), Image.Resampling.LANCZOS)
    atlas.paste(profile, (cell * (i % 4), cell * (i // 4)))
atlas.save(root / "icons/gear.webp", lossless=True, method=6)
