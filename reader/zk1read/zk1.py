"""ZK1 QR text and the sheet's coordinate system (spec/georef-sheet.md 2, 4).

Pure Python: no OpenCV here, so this is the part a reader in another
language would port first.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass

import numpy as np

#: Sphere radius of Web Mercator (EPSG:3857), in metres (spec 2).
R = 6378137.0

#: Crockford Base32 alphabet used by atlas IDs (spec 4.2).
CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"

_VERSION = re.compile(r"^ZK(\d+)(?: |$)")
_NUM = r"(-?\d{1,3}\.\d{6})"
_LINE = re.compile(
    r"^ZK1 ([0-9A-HJKMNP-TV-Z]{8}) (IX|[A-Z]+[0-9]+) "
    + " ".join([_NUM] * 4)
    + r"$"
)

#: Web Mercator's latitude limit, in degrees.
MAX_LAT = 85.0511287798


@dataclass(frozen=True)
class Zk1Code:
    """One decoded ZK1 line: `ZK1 <ATLAS> <PAGE> <W> <S> <E> <N>`."""

    text: str
    atlas: str
    page: str
    west: float
    south: float
    east: float
    north: float

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.west, self.south, self.east, self.north)

    @property
    def atlas_display(self) -> str:
        """`7KQ2XMDA` → `7KQ2-XMDA` (spec 4.2; for people only)."""
        return f"{self.atlas[:4]}-{self.atlas[4:]}"

    @property
    def center_lat(self) -> float:
        """Latitude of the map extent's centre, taken in Mercator Y."""
        y = (lat_to_y(self.south) + lat_to_y(self.north)) / 2
        return y_to_lat(y)

    def uv_to_mercator(self) -> np.ndarray:
        """3×3 matrix taking `(u, v, 1)` to EPSG:3857 `(X, Y, 1)` (spec 2.2)."""
        xw, xe = lon_to_x(self.west), lon_to_x(self.east)
        yn, ys = lat_to_y(self.north), lat_to_y(self.south)
        return np.array([[xe - xw, 0.0, xw], [0.0, ys - yn, yn], [0.0, 0.0, 1.0]])


def parse(text: str) -> tuple[str, Zk1Code | None]:
    """Classifies a QR payload.

    Returns `(status, code)`. `status` is one of:

    - `"ok"` — a well-formed ZK1 line; `code` is set.
    - `"unknown_version"` — `ZK<n>` with n ≠ 1. The sheet must go to review
      (spec 4.3).
    - `"not_zk"` — not a zukaku code at all.
    - `"malformed"` — starts `ZK1` but does not match the format, or the bbox
      is impossible.

    Spec 6.1: `not_zk` and `malformed` are both treated as "no QR".
    """
    t = text.strip()
    m = _VERSION.match(t)
    if not m:
        return "not_zk", None
    if m.group(1) != "1":
        return "unknown_version", None
    m = _LINE.match(t)
    if not m:
        return "malformed", None
    w, s, e, n = (float(m.group(i)) for i in range(3, 7))
    if not (-180 <= w < e <= 180 and -MAX_LAT < s < n < MAX_LAT):
        return "malformed", None
    return "ok", Zk1Code(t, m.group(1), m.group(2), w, s, e, n)


def lon_to_x(lon: float) -> float:
    return R * math.radians(lon)


def lat_to_y(lat: float) -> float:
    return R * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


def x_to_lon(x: float) -> float:
    return math.degrees(x / R)


def y_to_lat(y: float) -> float:
    return math.degrees(2 * math.atan(math.exp(y / R)) - math.pi / 2)
