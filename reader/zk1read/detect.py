"""Finding the ZK1 cues in an image: ArUco markers (spec 3) and the QR (spec 4)."""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

#: The only marker IDs ZK1 uses (spec 3.2); anything else is ignored.
MARKER_IDS = range(8)
CORNER_IDS = (0, 1, 2, 3)

#: Each marker's reference point in normalized sheet coordinates (spec 3.2).
REF_UV: dict[int, tuple[float, float]] = {
    0: (0.0, 0.0),
    1: (1.0, 0.0),
    2: (1.0, 1.0),
    3: (0.0, 1.0),
    4: (0.5, 0.0),
    5: (1.0, 0.5),
    6: (0.5, 1.0),
    7: (0.0, 0.5),
}

#: A marker is 6 cells; its reference point lies one cell beyond it.
_CELL = 1 / 6


@dataclass
class Marker:
    id: int
    #: The detector's corners c0..c3 (upright TL, TR, BR, BL), image px.
    corners: np.ndarray
    #: The reference point (spec 3.2 table), image px.
    ref: np.ndarray

    @property
    def uv(self) -> tuple[float, float]:
        return REF_UV[self.id]


def reference_point(marker_id: int, c: np.ndarray) -> np.ndarray:
    """Spec 3.2: the map corner or side midpoint, one cell beyond the marker.

    `c` is the 4×2 array of corners as the ArUco detector returns them.
    """
    c = np.asarray(c, dtype=np.float64).reshape(4, 2)

    def mid(i: int, j: int) -> np.ndarray:
        return (c[i] + c[j]) / 2

    if marker_id == 0:
        return c[2] + (c[2] - c[0]) * _CELL
    if marker_id == 1:
        return c[3] + (c[3] - c[1]) * _CELL
    if marker_id == 2:
        return c[0] + (c[0] - c[2]) * _CELL
    if marker_id == 3:
        return c[1] + (c[1] - c[3]) * _CELL
    if marker_id == 4:
        return mid(2, 3) + (mid(2, 3) - mid(0, 1)) * _CELL
    if marker_id == 5:
        return mid(0, 3) + (mid(0, 3) - mid(1, 2)) * _CELL
    if marker_id == 6:
        return mid(0, 1) + (mid(0, 1) - mid(2, 3)) * _CELL
    if marker_id == 7:
        return mid(1, 2) + (mid(1, 2) - mid(0, 3)) * _CELL
    raise ValueError(f"not a ZK1 marker ID: {marker_id}")


def _detector() -> cv2.aruco.ArucoDetector:
    dictionary = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
    params = cv2.aruco.DetectorParameters()
    # Spec 6.2: refine every corner to sub-pixel precision.
    params.cornerRefinementMethod = cv2.aruco.CORNER_REFINE_SUBPIX
    # A photo may show the sheet small within a larger frame.
    params.minMarkerPerimeterRate = 0.01
    return cv2.aruco.ArucoDetector(dictionary, params)


def detect_markers(gray: np.ndarray) -> tuple[list[Marker], list[int]]:
    """Returns the ZK1 markers found, and the IDs seen more than once.

    A duplicated ID is left out of the markers (its position is ambiguous)
    and reported, so the sheet goes to review (spec 6.2).
    """
    corners, ids, _ = _detector().detectMarkers(gray)
    found: dict[int, list[np.ndarray]] = {}
    if ids is not None:
        for c, i in zip(corners, ids.flatten()):
            i = int(i)
            if i in MARKER_IDS:
                found.setdefault(i, []).append(np.asarray(c, dtype=np.float64).reshape(4, 2))
    markers = [
        Marker(i, cs[0], reference_point(i, cs[0])) for i, cs in sorted(found.items()) if len(cs) == 1
    ]
    duplicates = sorted(i for i, cs in found.items() if len(cs) > 1)
    return markers, duplicates


def _decode_all(gray: np.ndarray) -> list[str]:
    out: list[str] = []
    for det in (cv2.QRCodeDetector(), cv2.QRCodeDetectorAruco()):
        try:
            ok, texts, _, _ = det.detectAndDecodeMulti(gray)
        except cv2.error:
            continue
        if ok:
            out.extend(t for t in texts if t)
        if out:
            break
    return out


def read_qr(gray: np.ndarray, image_to_uv: np.ndarray | None = None) -> list[str]:
    """Decodes every QR payload found, in order, without duplicates.

    When the plain image yields no ZK code and the markers already give the
    image → `(u, v)` transform, the margins around the map extent are
    resampled upright and enlarged, and tried again: a small QR in a low-dpi
    scan (the atlas shrinks modules to 0.33 mm when space is tight, which is
    about 2 px at 150 dpi) often decodes only once it is upright and larger.
    The QR's position is not part of ZK1, so every margin band is tried.
    """
    texts = _decode_all(gray)
    if not any(t.startswith("ZK") for t in texts) and image_to_uv is not None:
        for u0, v0, u1, v1, scale in _FALLBACK_REGIONS:
            region = _upright(gray, image_to_uv, (u0, v0, u1, v1), scale)
            if region is not None:
                texts += _decode_all(region)
            if any(t.startswith("ZK") for t in texts):
                break
    seen: list[str] = []
    for t in texts:
        if t not in seen:
            seen.append(t)
    return seen


# (u0, v0, u1, v1, scale): the whole sheet at 2×, then each margin band at 4×.
_M = 0.14
_FALLBACK_REGIONS = [
    (-_M, -_M, 1 + _M, 1 + _M, 2.0),
    (-0.05, 1.0, 1.05, 1 + _M, 4.0),  # bottom (the atlas's choice on portrait sheets)
    (1.0, -0.05, 1 + _M, 1.05, 4.0),  # right (landscape)
    (-0.05, -_M, 1.05, 0.0, 4.0),  # top
    (-_M, -0.05, 0.0, 1.05, 4.0),  # left
]


def _upright(gray: np.ndarray, image_to_uv: np.ndarray, box, scale: float, max_side: int = 8000) -> np.ndarray | None:
    """The `(u, v)` box `box` = (u0, v0, u1, v1), upright, at `scale` × the scan's resolution."""
    try:
        uv_to_image = np.linalg.inv(image_to_uv)
    except np.linalg.LinAlgError:
        return None
    pts = cv2.perspectiveTransform(np.array([[[0, 0], [1, 0], [1, 1], [0, 1]]], dtype=np.float64), uv_to_image)[0]
    w_px = (np.linalg.norm(pts[1] - pts[0]) + np.linalg.norm(pts[2] - pts[3])) / 2
    h_px = (np.linalg.norm(pts[3] - pts[0]) + np.linalg.norm(pts[2] - pts[1])) / 2
    u0, v0, u1, v1 = box
    out_w, out_h = w_px * (u1 - u0) * scale, h_px * (v1 - v0) * scale
    k = min(1.0, max_side / max(out_w, out_h, 1))
    out_w, out_h = int(out_w * k), int(out_h * k)
    if out_w < 10 or out_h < 10:
        return None
    # (u, v) → output px.
    s = np.array([[out_w / (u1 - u0), 0, -u0 * out_w / (u1 - u0)], [0, out_h / (v1 - v0), -v0 * out_h / (v1 - v0)], [0, 0, 1]])
    return cv2.warpPerspective(gray, s @ image_to_uv, (out_w, out_h), flags=cv2.INTER_CUBIC, borderValue=255)
