"""Synthetic printed-and-scanned zukaku sheets, for tests.

The sheet is drawn the way @dwg7/maplibre-gl-atlas prints it (src/georef.ts
at dwg7/maplibre-gl-atlas a39368b): the same marker bit patterns, the same
placement rule (`placeMarkers`), the QR at the same spot (`buildCueOverlay`),
and the map image where zukaku's A4 layout puts it (spec 5.4). Nothing here
uses the reader's own code, so the tests check the reader against the
printer, not against itself.

"Scanning" = draw the paper at 20 px/mm, blur, warp it into the scan with a
known homography (rotation, uneven scale, slight perspective), add noise and
JPEG compression. The known homography gives the ground truth.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

import cv2
import numpy as np

#: Copied from dwg7/maplibre-gl-atlas src/georef.ts (`ARUCO_4X4_50`): the
#: 4×4 inner bits of markers 0–7, row-major, `1` = white.
ATLAS_ARUCO_4X4_50 = [
    "1011010100110010",
    "0000111110011010",
    "0011001100101101",
    "1001100101000110",
    "0101010010011110",
    "0111100111001101",
    "1001111000101110",
    "1100010011110010",
]

PX_PER_MM = 20  # paper raster
MARKER_MM = 8.0
MODULE_MM = 0.4
QR_QUIET_MODULES = 4
QR_MAP_GAP_MM = 0.5


@dataclass
class Sheet:
    orientation: str = "portrait"
    qr_text: str | None = "ZK1 7KQ2XMDA A1 102.630012 17.970011 102.637512 17.980011"
    midpoints: bool = True
    hide: set[int] = field(default_factory=set)  # marker IDs not printed
    extra_markers: list[tuple[int, float, float]] = field(default_factory=list)  # (id, x mm, y mm)
    blots: list[tuple[float, float, float, int]] = field(default_factory=list)  # (x mm, y mm, r mm, grey)
    marker_mm: float = MARKER_MM  # the atlas's CUE_SIZES: 8 / 6.5 / 5
    module_mm: float = MODULE_MM  # 0.4 / 0.36 / 0.33
    seed: int = 0

    @property
    def page_mm(self) -> tuple[float, float]:
        return (210.0, 297.0) if self.orientation == "portrait" else (297.0, 210.0)

    @property
    def map_rect(self) -> tuple[float, float, float, float]:
        """x, y, w, h in mm: the 15 mm-margin box with `object-fit: contain` of an A4-aspect image."""
        pw, ph = self.page_mm
        bw, bh = pw - 30, ph - 30
        aspect = 3508 / 2480  # long/short of the A4 snapshot
        if self.orientation == "portrait":
            w, h = bw, bw * aspect
        else:
            w, h = bh * aspect, bh
        return (15 + (bw - w) / 2, 15 + (bh - h) / 2, w, h)


def place_markers(rect, s=MARKER_MM, midpoints=True):
    """`placeMarkers()` from the atlas: (id, x, y) top-left corners in mm."""
    g = s / 6
    x, y, w, h = rect
    out = [(0, x - g - s, y - g - s), (1, x + w + g, y - g - s), (2, x + w + g, y + h + g), (3, x - g - s, y + h + g)]
    if midpoints:
        out += [
            (4, x + w / 2 - s / 2, y - g - s),
            (5, x + w + g, y + h / 2 - s / 2),
            (6, x + w / 2 - s / 2, y + h + g),
            (7, x - g - s, y + h / 2 - s / 2),
        ]
    return out


def _px(v: float) -> int:
    return int(round(v * PX_PER_MM))


def _fill(paper, x0, y0, x1, y1, value):
    paper[_px(y0) : _px(y1), _px(x0) : _px(x1)] = value


def _draw_marker(paper, mid, x, y, s=MARKER_MM):
    c = s / 6
    _fill(paper, x, y, x + s, y + s, 0)
    bits = ATLAS_ARUCO_4X4_50[mid]
    for r in range(4):
        for k in range(4):
            if bits[r * 4 + k] == "1":
                _fill(paper, x + (k + 1) * c, y + (r + 1) * c, x + (k + 2) * c, y + (r + 2) * c, 255)


def _qr_modules(text: str) -> np.ndarray:
    p = cv2.QRCodeEncoder.Params()
    p.correction_level = cv2.QRCodeEncoder_CORRECT_LEVEL_Q
    m = cv2.QRCodeEncoder.create(p).encode(text)
    ys, xs = np.where(m < 128)
    return m[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1] < 128


def draw_paper(sheet: Sheet) -> np.ndarray:
    """The printed page, 8-bit grey, `PX_PER_MM` px per mm."""
    rng = np.random.default_rng(sheet.seed)
    pw, ph = sheet.page_mm
    paper = np.full((_px(ph), _px(pw)), 250, np.uint8)
    x, y, w, h = sheet.map_rect

    # The map image: light ground, dark edges (water/forest right up to the
    # map edge, as spec 3.1 warns), random blocks and roads.
    sub = paper[_px(y) : _px(y + h), _px(x) : _px(x + w)]
    sub[:] = 225
    sub[: _px(6), :] = 70
    sub[:, -_px(5) :] = 90
    for _ in range(250):
        bx, by = rng.uniform(0, w - 6), rng.uniform(0, h - 6)
        bw_, bh_ = rng.uniform(1, 6), rng.uniform(1, 6)
        sub[_px(by) : _px(by + bh_), _px(bx) : _px(bx + bw_)] = rng.integers(40, 200)
    for _ in range(25):
        p0 = (int(rng.uniform(0, sub.shape[1])), int(rng.uniform(0, sub.shape[0])))
        p1 = (int(rng.uniform(0, sub.shape[1])), int(rng.uniform(0, sub.shape[0])))
        cv2.line(sub, p0, p1, int(rng.integers(0, 120)), int(rng.integers(6, 30)))

    for mid, mx, my in place_markers(sheet.map_rect, sheet.marker_mm, sheet.midpoints):
        if mid not in sheet.hide:
            _draw_marker(paper, mid, mx, my, sheet.marker_mm)
    for mid, mx, my in sheet.extra_markers:
        _draw_marker(paper, mid, mx, my, sheet.marker_mm)

    if sheet.qr_text:
        mods = _qr_modules(sheet.qr_text)
        n = mods.shape[0]
        mod = sheet.module_mm
        qr_mm, quiet = n * mod, QR_QUIET_MODULES * mod
        if sheet.orientation == "portrait":  # qrSide "bottom"
            qx, qy = x + w - qr_mm - quiet, y + h + QR_MAP_GAP_MM + quiet
        else:  # qrSide "right"
            qx, qy = x + w + QR_MAP_GAP_MM + quiet, y + h - qr_mm - quiet
        for r, k in zip(*np.nonzero(mods)):
            _fill(paper, qx + k * mod, qy + r * mod, qx + (k + 1) * mod, qy + (r + 1) * mod, 0)

    for bx, by, br, grey in sheet.blots:
        cv2.circle(paper, (_px(bx), _px(by)), _px(br), int(grey), -1)
    return paper


#: mm → paper raster px (pixel centres at integers).
MM_TO_PAPER = np.array([[PX_PER_MM, 0, -0.5], [0, PX_PER_MM, -0.5], [0, 0, 1]], dtype=np.float64)


@dataclass
class Scan:
    image: np.ndarray
    #: mm on paper → scan px.
    mm_to_scan: np.ndarray
    sheet: Sheet


def scan(
    sheet: Sheet,
    dpi: float = 200,
    rotate_deg: float = 0.0,
    scale: tuple[float, float] = (1.0, 1.0),
    perspective: tuple[float, float] = (0.0, 0.0),
    quarter_turns: int = 0,
    noise: float = 4.0,
    jpeg: int | None = 85,
    seed: int = 0,
) -> Scan:
    """Prints `sheet` and "scans" it.

    `scale` multiplies the scan resolution along paper x and y (printer and
    scanner both stretch), `perspective` is the projective term per mm
    (≈1e-5 is a slightly tilted photo), `quarter_turns` lays the sheet on
    the glass sideways or upside down.
    """
    paper = draw_paper(sheet)
    paper = cv2.GaussianBlur(paper, (0, 0), 0.35 * PX_PER_MM * 25.4 / dpi)
    pw, ph = sheet.page_mm
    k = dpi / 25.4
    # mm about the page centre → scaled, rotated, projected → scan px.
    centre = np.array([[1, 0, -pw / 2], [0, 1, -ph / 2], [0, 0, 1]])
    s = np.diag([k * scale[0], k * scale[1], 1.0])
    a = math.radians(rotate_deg + 90 * quarter_turns)
    rot = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
    proj = np.array([[1, 0, 0], [0, 1, 0], [perspective[0] / k, perspective[1] / k, 1]])
    m = proj @ rot @ s @ centre
    corners = cv2.perspectiveTransform(np.array([[[0, 0], [pw, 0], [pw, ph], [0, ph]]], np.float64), m)[0]
    lo, hi = corners.min(axis=0), corners.max(axis=0)
    pad = 0.3 * k * 25.4  # 0.3 inch of scanner lid around the paper
    shift = np.array([[1, 0, -lo[0] + pad], [0, 1, -lo[1] + pad], [0, 0, 1]])
    mm_to_scan = shift @ m
    size = (int(hi[0] - lo[0] + 2 * pad), int(hi[1] - lo[1] + 2 * pad))
    img = cv2.warpPerspective(
        paper, mm_to_scan @ np.linalg.inv(MM_TO_PAPER), size, flags=cv2.INTER_LINEAR, borderValue=170
    )
    rng = np.random.default_rng(seed)
    img = np.clip(img.astype(np.float32) + rng.normal(0, noise, img.shape), 0, 255).astype(np.uint8)
    img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    if jpeg:
        ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, jpeg])
        img = cv2.imdecode(buf, cv2.IMREAD_COLOR)
    return Scan(img, mm_to_scan, sheet)


def position_error_ratio(sc: Scan, image_to_uv: np.ndarray, n: int = 11) -> float:
    """Max error over an n×n grid on the map extent, as a share of its diagonal (spec 6.2)."""
    x, y, w, h = sc.sheet.map_rect
    uv = np.array([[i / (n - 1), j / (n - 1)] for j in range(n) for i in range(n)])
    mm = np.column_stack([x + uv[:, 0] * w, y + uv[:, 1] * h])
    px = cv2.perspectiveTransform(mm.reshape(-1, 1, 2), sc.mm_to_scan)
    uv_hat = cv2.perspectiveTransform(px, image_to_uv).reshape(-1, 2)
    err_mm = np.hypot((uv_hat[:, 0] - uv[:, 0]) * w, (uv_hat[:, 1] - uv[:, 1]) * h)
    return float(err_mm.max() / math.hypot(w, h))
