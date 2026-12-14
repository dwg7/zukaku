"""The scan resampled onto the map extent, with a world file (EPSG:3857).

Inside the map extent, paper position is linear in Web Mercator (spec 2.2),
so once the scan is resampled onto a grid aligned with the extent, a plain
world file (an affine transform) georeferences it exactly.
"""

from __future__ import annotations

import math
from pathlib import Path

import cv2
import numpy as np

from .solve import apply
from .zk1 import Zk1Code

#: EPSG:3857 in WKT1, as GDAL writes it.
EPSG_3857_WKT = (
    'PROJCS["WGS 84 / Pseudo-Mercator",GEOGCS["WGS 84",DATUM["WGS_1984",'
    'SPHEROID["WGS 84",6378137,298.257223563,AUTHORITY["EPSG","7030"]],AUTHORITY["EPSG","6326"]],'
    'PRIMEM["Greenwich",0,AUTHORITY["EPSG","8901"]],'
    'UNIT["degree",0.0174532925199433,AUTHORITY["EPSG","9122"]],AUTHORITY["EPSG","4326"]],'
    'PROJECTION["Mercator_1SP"],PARAMETER["central_meridian",0],PARAMETER["scale_factor",1],'
    'PARAMETER["false_easting",0],PARAMETER["false_northing",0],'
    'UNIT["metre",1,AUTHORITY["EPSG","9001"]],AXIS["Easting",EAST],AXIS["Northing",NORTH],'
    'EXTENSION["PROJ4","+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 '
    '+units=m +nadgrids=@null +wktext +no_defs"],AUTHORITY["EPSG","3857"]]'
)


def output_size(image_to_uv: np.ndarray, code: Zk1Code | None, max_side: int = 12000) -> tuple[int, int]:
    """Keeps about the scan's own resolution.

    The width follows the map extent's width in the scan; the height follows
    the extent's aspect from the bbox when there is one (so pixels come out
    square on the ground), else from the scan.
    """
    c = apply(np.linalg.inv(image_to_uv), [[0, 0], [1, 0], [1, 1], [0, 1]])
    w = (np.linalg.norm(c[1] - c[0]) + np.linalg.norm(c[2] - c[3])) / 2
    h = (np.linalg.norm(c[3] - c[0]) + np.linalg.norm(c[2] - c[1])) / 2
    if code is not None:
        merc = code.uv_to_mercator()
        h = w * abs(merc[1, 1]) / abs(merc[0, 0])
    k = min(1.0, max_side / max(w, h))
    return max(1, round(w * k)), max(1, round(h * k))


def rectify(image: np.ndarray, image_to_uv: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    """The map extent, upright and north up, `size` = (width, height) px.

    Output pixel (i, j) covers `u ∈ [i/W, (i+1)/W]`, `v ∈ [j/H, (j+1)/H]`;
    OpenCV puts pixel centres at integers, hence the half-pixel shift.
    """
    w, h = size
    to_px = np.array([[w, 0, -0.5], [0, h, -0.5], [0, 0, 1]], dtype=np.float64)
    fill = (255,) * (1 if image.ndim == 2 else image.shape[2])
    return cv2.warpPerspective(
        image, to_px @ image_to_uv, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=fill
    )


def world_file(code: Zk1Code, size: tuple[int, int]) -> str:
    """ESRI world file lines (A, D, B, E, C, F) for a rectified image."""
    w, h = size
    merc = code.uv_to_mercator()
    a = merc[0, 0] / w  # metres per pixel, eastwards
    e = merc[1, 1] / h  # negative: rows run south
    c = merc[0, 2] + a / 2  # centre of the top-left pixel
    f = merc[1, 2] + e / 2
    return "\n".join(f"{x:.10f}" for x in (a, 0.0, 0.0, e, c, f)) + "\n"


def write_rectified(path: Path, image: np.ndarray, code: Zk1Code | None) -> list[Path]:
    """Writes `path` (PNG), and with a code also `.pgw`, `.prj` and `.png.aux.xml`.

    QGIS/GDAL take the CRS from `.aux.xml`; `.prj` is for other GIS tools.
    """
    if not cv2.imwrite(str(path), image):
        raise OSError(f"could not write {path}")
    written = [path]
    if code is not None:
        size = (image.shape[1], image.shape[0])
        pairs = [
            (path.with_suffix(".pgw"), world_file(code, size)),
            (path.with_suffix(".prj"), EPSG_3857_WKT + "\n"),
            (path.with_name(path.name + ".aux.xml"), f"<PAMDataset>\n  <SRS>{EPSG_3857_WKT}</SRS>\n</PAMDataset>\n"),
        ]
        for p, text in pairs:
            p.write_text(text, encoding="utf-8")
            written.append(p)
    return written


def ground_resolution_m(code: Zk1Code, size: tuple[int, int]) -> float:
    """Approximate ground size of one rectified pixel, metres."""
    merc = code.uv_to_mercator()
    return abs(merc[0, 0]) / size[0] * math.cos(math.radians(code.center_lat))
