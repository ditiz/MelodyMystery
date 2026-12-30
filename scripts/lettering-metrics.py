# /// script
# dependencies = ["fonttools", "brotli"]
# ///
"""Writes lib/lettering-metrics.json, the glyph sizes lib/lettering.ts needs.

Only useful again if the display font changes: uv run scripts/lettering-metrics.py
"""

import io
import json
import re
import urllib.request
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

CSS = "https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900"
# Google only sends the variable font to browsers it knows
BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
PLAIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&+-!?.,'/#%"
ACCENTED = "ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝŒ"
# Letters that do not fit between the baseline and the height of the capitals
TALLER = ACCENTED + "Q"


def get(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": BROWSER})
    return urllib.request.urlopen(request).read()


latin = re.findall(r"url\((.*?)\)", get(CSS).decode())[-1]
font = TTFont(io.BytesIO(get(latin)))
em = font["head"].unitsPerEm
cap = font["OS/2"].sCapHeight
names = font.getBestCmap()


def bounds(char: str, wdth: int):
    glyphs = font.getGlyphSet(location={"wdth": wdth, "wght": 900})
    pen = BoundsPen(glyphs)
    glyphs[names[ord(char)]].draw(pen)
    return pen.bounds


def ems(value: float) -> float:
    return round(value / em, 4)


glyphs = {}
for char in PLAIN + ACCENTED:
    left, _, right, _ = bounds(char, 50)
    wide_left, low, wide_right, high = bounds(char, 150)
    glyphs[char] = [ems(v) for v in (left, right, wide_left, wide_right)]
    if char in TALLER:
        # How far it goes above the capitals and below the baseline
        glyphs[char] += [ems(max(0, high - cap)), ems(max(0, -low))]

out = Path(__file__).parent.parent / "lib" / "lettering-metrics.json"
out.write_text(json.dumps({"capHeight": ems(cap), "glyphs": glyphs}, ensure_ascii=False))
print(f"{len(glyphs)} glyphs written to {out}")
