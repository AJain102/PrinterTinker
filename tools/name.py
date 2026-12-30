"""Slices the name like a first layer and writes src/data/name.json, which the loading screen draws.

  pip install fonttools shapely brotli
  python tools/name.py
"""
import json
from pathlib import Path

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely import LineString, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).parent.parent
WORDS = ['Ansh', 'Jain']
TRACKING = -45  # the same letter spacing as the name on Home
LINE = 27  # width of one printed line. 1000 units are one em.

font = TTFont(ROOT / 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')
instantiateVariableFont(font, {'wght': 800, 'wdth': 125}, inplace=True)
glyphs, cmap, unit = font.getGlyphSet(), font.getBestCmap(), 1000 / font['head'].unitsPerEm
up, down = font['hhea'].ascent * unit, -font['hhea'].descent * unit


class Outline(BasePen):
    def __init__(self, x):
        super().__init__(glyphs)
        self.x, self.rings = x, []

    def at(self, p):
        return (self.x + p[0] * unit, up - p[1] * unit)

    def _moveTo(self, p):
        self.rings.append([self.at(p)])

    def _lineTo(self, p):
        self.rings[-1].append(self.at(p))

    def _curveToOne(self, a, b, c):
        p, a, b, c = self.rings[-1][-1], self.at(a), self.at(b), self.at(c)
        for i in range(1, 9):
            t = i / 8
            self.rings[-1].append(tuple((1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * a[k] + 3 * (1 - t) * t * t * b[k] + t ** 3 * c[k] for k in (0, 1)))


def rings(shape):
    for part in getattr(shape, 'geoms', [shape]):
        if not part.is_empty:
            yield from (r.simplify(1.2) for r in (part.exterior, *part.interiors))


def slice_word(word):
    x, letters = 0, []
    for letter in word:
        pen = Outline(x)
        glyphs[cmap[ord(letter)]].draw(pen)
        # Rings that turn the same way as the largest one are solid, the others are holes.
        loops = sorted((Polygon(r) for r in pen.rings), key=lambda r: -r.area)
        solid = lambda r: r.exterior.is_ccw == loops[0].exterior.is_ccw
        letters.append(unary_union([r.buffer(0) for r in loops if solid(r)]).difference(unary_union([r.buffer(0) for r in loops if not solid(r)])))
        x += glyphs[cmap[ord(letter)]].width * unit + TRACKING
    # Two walls around each letter, then one zigzag of diagonal lines through the whole word.
    paths = [r.coords for shape in letters for n in (0.5, 1.5) for r in rings(shape.buffer(-n * LINE))]
    inside = unary_union([shape.buffer(-1.8 * LINE) for shape in letters])
    left, top, right, bottom = inside.bounds
    step, flip = LINE * 1.12 * 2 ** 0.5, False
    c = left + top + step / 2
    while c < right + bottom:
        cut = inside.intersection(LineString([(c - top + 50, top - 50), (c - bottom - 50, bottom + 50)]))
        parts = sorted((list(p.coords) for p in getattr(cut, 'geoms', [cut]) if p.length > LINE / 2), key=lambda p: p[0][0])
        paths += [p[::-1] if flip else p for p in (parts[::-1] if flip else parts)]
        flip, c = not flip, c + step
    return {'word': word, 'width': round(x), 'paths': [[round(v) for p in path for v in p] for path in paths]}


out = ROOT / 'src/data/name.json'
out.write_text(json.dumps({'line': LINE, 'height': round(up + down), 'words': [slice_word(w) for w in WORDS]}, separators=(',', ':')) + '\n')
print(out, out.stat().st_size, 'bytes')
