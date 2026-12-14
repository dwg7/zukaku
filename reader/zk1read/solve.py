"""Spec 6 steps 3–7: the transform from image to sheet, its residuals, and review."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from itertools import combinations

import cv2
import numpy as np

from .detect import CORNER_IDS, Marker
from .zk1 import Zk1Code, x_to_lon, y_to_lat

#: Spec 6 step 7: initial review threshold, max residual / map-extent diagonal.
DEFAULT_MAX_RESIDUAL = 0.002


@dataclass
class Fit:
    #: `"homography"`, `"affine"`, or `None` when too few markers were found.
    kind: str | None
    #: Image px → `(u, v)`, 3×3, or `None`.
    image_to_uv: np.ndarray | None
    #: The markers the fit used.
    markers: list[Marker] = field(default_factory=list)


def _collinear(uv: np.ndarray) -> bool:
    (x1, y1), (x2, y2), (x3, y3) = uv
    return abs((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1)) < 1e-9


def _affine_lstsq(src: np.ndarray, dst: np.ndarray) -> np.ndarray:
    a = np.hstack([src, np.ones((len(src), 1))])
    sol, *_ = np.linalg.lstsq(a, dst, rcond=None)
    return np.vstack([sol.T, [0.0, 0.0, 1.0]])


def fit(markers: list[Marker]) -> Fit:
    """Spec 6 step 4.

    4 or more reference points → least-squares homography; 3 → affine.
    When the points cannot fix a homography (exactly 4 with three on one map
    edge) an affine least-squares fit is used instead. Points that all lie
    on one edge give no transform.
    """
    if len(markers) < 3:
        return Fit(None, None, markers)
    src = np.array([m.ref for m in markers], dtype=np.float64)
    dst = np.array([m.uv for m in markers], dtype=np.float64)
    general = not any(_collinear(dst[list(t)]) for t in combinations(range(len(dst)), 3))
    if len(markers) >= 5 or (len(markers) == 4 and general):
        h, _ = cv2.findHomography(src, dst, 0)
        if h is not None:
            return Fit("homography", h / h[2, 2], markers)
    if all(_collinear(dst[list(t)]) for t in combinations(range(len(dst)), 3)):
        return Fit(None, None, markers)
    return Fit("affine", _affine_lstsq(src, dst), markers)


def apply(h: np.ndarray, pts: np.ndarray) -> np.ndarray:
    pts = np.asarray(pts, dtype=np.float64).reshape(-1, 1, 2)
    return cv2.perspectiveTransform(pts, h).reshape(-1, 2)


def image_to_mercator(f: Fit, code: Zk1Code) -> np.ndarray | None:
    """Spec 6 step 5: image px → EPSG:3857, as a 3×3 matrix (last entry 1)."""
    if f.image_to_uv is None:
        return None
    m = code.uv_to_mercator() @ f.image_to_uv
    return m / m[2, 2]


def image_to_lonlat(m: np.ndarray, x: float, y: float) -> tuple[float, float]:
    """One image point to `(lon, lat)`, given `image_to_mercator`'s matrix."""
    (mx, my), = apply(m, [[x, y]])
    return x_to_lon(mx), y_to_lat(my)


def map_diagonal_px(image_to_uv: np.ndarray) -> float:
    """Mean length of the map extent's two diagonals in the image, px."""
    c = apply(np.linalg.inv(image_to_uv), [[0, 0], [1, 0], [1, 1], [0, 1]])
    return float((np.linalg.norm(c[2] - c[0]) + np.linalg.norm(c[3] - c[1])) / 2)


def residuals(f: Fit, code: Zk1Code | None) -> dict | None:
    """Spec 6 step 6: each point's residual as a share of the map diagonal and, with a QR, in ground metres."""
    if f.image_to_uv is None:
        return None
    inv = np.linalg.inv(f.image_to_uv)
    diag = map_diagonal_px(f.image_to_uv)
    ref = np.array([m.ref for m in f.markers])
    uv = np.array([m.uv for m in f.markers], dtype=np.float64)
    expected_px = apply(inv, uv)
    uv_hat = apply(f.image_to_uv, ref)
    if code is not None:
        merc = code.uv_to_mercator()
        sx, sy = merc[0, 0], merc[1, 1]
        cos_lat = math.cos(math.radians(code.center_lat))
    points = []
    for m, e_px, u_hat in zip(f.markers, expected_px, uv_hat):
        d_px = float(np.linalg.norm(m.ref - e_px))
        p = {"id": m.id, "px": round(d_px, 3), "ratio": d_px / diag}
        if code is not None:
            du, dv = u_hat - np.array(m.uv)
            p["ground_m"] = math.hypot(du * sx, dv * sy) * cos_lat
        points.append(p)
    ratios = [p["ratio"] for p in points]
    out = {
        "points": points,
        "rms_ratio": math.sqrt(sum(r * r for r in ratios) / len(ratios)),
        "max_ratio": max(ratios),
        "map_diagonal_px": diag,
    }
    if code is not None:
        ms = [p["ground_m"] for p in points]
        out["rms_m"] = math.sqrt(sum(x * x for x in ms) / len(ms))
        out["max_m"] = max(ms)
    return out


REASONS = {
    "few_corner_markers": "四隅の目印が 3 個未満",
    "no_transform": "変換を求められるだけの目印がない",
    "duplicate_marker": "同じ ID の目印が複数ある",
    "qr_missing": "QR が読めない(7 節の手作業復旧へ)",
    "qr_unknown_version": "知らない版数の QR",
    "qr_multiple": "ZK1 の QR が複数ある",
    "residual_too_large": "最大残差が閾値を超える",
}


def review(
    f: Fit,
    duplicates: list[int],
    qr_status: str,
    n_codes: int,
    res: dict | None,
    max_residual: float = DEFAULT_MAX_RESIDUAL,
) -> list[dict]:
    """Spec 6 step 7: the reasons this sheet needs a person; empty means automatic."""
    codes = []
    if sum(1 for m in f.markers if m.id in CORNER_IDS) < 3:
        codes.append("few_corner_markers")
    if f.image_to_uv is None:
        codes.append("no_transform")
    if duplicates:
        codes.append("duplicate_marker")
    if qr_status == "unknown_version":
        codes.append("qr_unknown_version")
    elif qr_status != "ok":
        codes.append("qr_missing")
    if n_codes > 1:
        codes.append("qr_multiple")
    if res is not None and res["max_ratio"] > max_residual:
        codes.append("residual_too_large")
    return [{"code": c, "message": REASONS[c]} for c in codes]
