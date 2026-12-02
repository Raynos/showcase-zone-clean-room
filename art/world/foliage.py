# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow"]
# ///
"""Bake the yard's four branch cutouts. Run with uv run art/world/foliage.py."""

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

CELL, AA = 512, 2
ROOT = Path(__file__).resolve().parents[2]


class Spray:
    def __init__(self, seed):
        self.rng = random.Random(seed)
        self.tile = Image.new("RGBA", (CELL * AA, CELL * AA))
        self.pen = ImageDraw.Draw(self.tile)

    def line(self, points, tone, width):
        self.pen.line(
            [(round(x * AA), round(y * AA)) for x, y in points],
            fill=(tone, tone, tone, 255),
            width=max(1, round(width * AA)),
        )

    def leaf(self, base, tip, width, light, aspen):
        """A foreshortened blade with folded halves, fine serrations and petiole."""
        dx, dy = tip[0] - base[0], tip[1] - base[1]
        length = math.hypot(dx, dy)
        nx, ny = -dy / length, dx / length
        bend = self.rng.uniform(-0.16, 0.16) * length

        def pt(t, lateral=0):
            w = math.sin(math.pi * t) * bend + lateral
            return base[0] + t * dx + w * nx, base[1] + t * dy + w * ny

        def blade(side, value):
            points = [pt(0.08)]
            for i in range(1, 16):
                t = 0.08 + i / 16 * 0.92
                # Aspen is widest just behind the middle. Rowan leaflets taper at each end.
                section = math.sin((t - 0.08) * math.pi / 0.92) ** (
                    0.78 if aspen else 1.12
                )
                section *= 1.13 - 0.47 * t if aspen else 0.96 + 0.12 * t
                points.append(pt(t, side * width * section * (0.91 if i % 2 else 1)))
            points += [pt(1), pt(0.68), pt(0.36)]
            self.pen.polygon(
                [(round(x * AA), round(y * AA)) for x, y in points],
                fill=(value, value, value, 255),
            )

        light = max(58, min(242, round(light)))
        blade(1, light)
        blade(-1, max(48, light - self.rng.randint(8, 25)))
        self.line(
            [pt(0), pt(0.28), pt(0.59)], min(light + 10, 244), max(0.65, width * 0.075)
        )

    def hardwood(self, species):
        r = self.rng
        limbs, leaves = [], []
        count = 9 if species == "rowan" else 10
        for j in range(count):
            a = -2.65 + 3.92 * j / (count - 1) + r.uniform(-0.13, 0.13)
            root = (238 + r.uniform(-30, 26), 306 + r.uniform(-13, 28))
            reach = r.uniform(146, 206)
            vx, vy = math.sin(a) * reach, -math.cos(a) * reach
            curve = r.uniform(-0.14, 0.14)

            def stem(t):
                c = math.sin(math.pi * t) * curve
                return root[0] + vx * t - vy * c, root[1] + vy * t + vx * c

            branch = [stem(k / 10) for k in range(11)]
            limbs.append((branch, 92 + j % 4 * 5, 2.4))
            for k in range(2, 11):
                t = k / 11
                side = 1 if k % 2 else -1
                branch_angle = a + side * r.uniform(0.63, 1.09)
                sx, sy = stem(t)
                twig_len = r.uniform(41, 75) * (1 - 0.43 * t)

                # A bent rachis carrying paired leaflets, or an aspen spur with alternate petioles.
                def twig(tt):
                    aa = branch_angle - side * 0.14 * tt
                    return sx + math.sin(aa) * twig_len * tt, sy - math.cos(
                        aa
                    ) * twig_len * tt

                limbs.append(([twig(v / 4) for v in range(5)], 108, 1.1))
                if species == "rowan":
                    nodes = [(u, s) for u in (0.21, 0.45, 0.67, 0.85) for s in (-1, 1)]
                else:
                    nodes = [(0.32, -1), (0.56, 1), (0.8, -1), (0.96, 1)]
                for u, flank in nodes:
                    x, y = twig(u)
                    theta = branch_angle + flank * r.uniform(0.53, 1.03)
                    length = (
                        r.uniform(14, 22) if species == "rowan" else r.uniform(19, 31)
                    )
                    if species == "shrub":
                        length *= 0.82
                    tx, ty = x + length * math.sin(theta), y - length * math.cos(theta)
                    val = r.uniform(146, 216) + (260 - y) * 0.095 + r.uniform(-12, 12)
                    leaves.append(
                        (
                            r.random() * 0.6 + (300 - y) / 380,
                            (x, y),
                            (tx, ty),
                            length
                            * r.uniform(0.17, 0.28)
                            * (1.43 if species != "rowan" else 1),
                            val,
                            species == "aspen",
                        )
                    )
        for vertices, v, w in limbs:
            self.line(vertices, v, w)
        for _, base, tip, width, light, aspen in sorted(leaves):
            self.leaf(base, tip, width, light, aspen)

    def needles(self):
        r = self.rng

        def midrib(t):
            return 254 + 18 * math.sin(math.pi * t) - 9 * t, 18 + 450 * t

        self.line([midrib(i / 18) for i in range(19)], 97, 4)
        for node in range(15):
            for side in (-1, 1):
                t = 0.13 + (node + r.uniform(-0.26, 0.26)) / 18
                x, y = midrib(t)
                length = (33 + 174 * (1 - t) ** 0.72) * r.uniform(0.78, 1.10)
                a = side * r.uniform(0.67, 1.14)
                dx, dy = length * math.sin(a), length * math.cos(a)

                def axis(u):
                    return x + dx * u + side * 7 * math.sin(
                        math.pi * u
                    ), y + dy * u + 9 * u * u

                self.line([axis(i / 6) for i in range(7)], 116, 2.2)
                for k in range(12):
                    u = (k + 0.6) / 12
                    bx, by = axis(u)
                    for flank in (-1, 1):
                        theta = a + flank * r.uniform(0.46, 0.96)
                        shoot = r.uniform(24, 44) * (1 - 0.52 * u)
                        ex, ey = math.sin(theta) * shoot, math.cos(theta) * shoot
                        tone = round(142 + 29 * t + 13 * u + r.uniform(-20, 24))
                        self.line([(bx, by), (bx + ex, by + ey)], tone - 9, 1.15)
                        for l in range(13):
                            v = l / 13
                            px, py = bx + ex * v, by + ey * v
                            for facing in (-1, 1):
                                bearing = theta + facing * r.uniform(0.37, 0.97)
                                reach = r.uniform(9, 19) * (1 - 0.42 * v)
                                self.line(
                                    [
                                        (px, py),
                                        (
                                            px + reach * math.sin(bearing),
                                            py + reach * math.cos(bearing),
                                        ),
                                    ],
                                    min(246, tone + r.randint(-30, 37)),
                                    r.uniform(1.0, 1.8),
                                )

    def finish(self):
        # Fit each spray to its tile, keeping needles rooted at the top of the bough UV.
        bounds = self.tile.getbbox()
        img = self.tile.crop(bounds)
        img.thumbnail(
            (round(CELL * AA * 0.94), round(CELL * AA * 0.94)), Image.Resampling.LANCZOS
        )
        tile = Image.new("RGBA", self.tile.size)
        tile.paste(img, ((CELL * AA - img.width) // 2, (CELL * AA - img.height) // 2))
        return tile.resize((384, 384), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    sheet = Image.new("RGBA", (768, 768))
    for i, kind in enumerate(("aspen", "rowan", "pine", "shrub")):
        spray = Spray(8619 + i * 741)
        if kind == "pine":
            spray.needles()
        else:
            spray.hardwood(kind)
        sheet.paste(spray.finish(), ((i % 2) * 384, (i // 2) * 384))
    sheet.save(
        ROOT / "public/tex/foliage.webp",
        quality=82,
        method=6,
        alpha_quality=85,
        exact=True,
    )
