"""One sheet, end to end: spec 6 steps 1–7 and the report."""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np

from . import __version__
from .detect import detect_markers, read_qr
from .rectify import output_size, rectify
from .solve import DEFAULT_MAX_RESIDUAL, fit, image_to_mercator, residuals, review
from .zk1 import Zk1Code, parse


def _round(m: np.ndarray | None, nd: int = 10):
    return None if m is None else [[round(float(x), nd) for x in row] for row in m]


def read_sheet(image: np.ndarray, max_residual: float = DEFAULT_MAX_RESIDUAL) -> tuple[dict, Zk1Code | None, np.ndarray | None]:
    """Reads one sheet image (BGR or grayscale).

    Returns `(report, code, image_to_uv)`: the JSON-ready report, the decoded
    ZK1 code (or `None`), and the image → `(u, v)` matrix (or `None`).
    """
    gray = image if image.ndim == 2 else cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    markers, duplicates = detect_markers(gray)
    f = fit(markers)

    texts = read_qr(gray, f.image_to_uv)
    parsed = [(t, *parse(t)) for t in texts]
    zk = [p for p in parsed if p[1] in ("ok", "unknown_version", "malformed")]
    oks = [p for p in parsed if p[1] == "ok"]
    if oks:
        qr_text, qr_status, code = oks[0]
    elif zk:
        qr_text, qr_status, code = zk[0]
    else:
        qr_text, qr_status, code = (texts[0] if texts else None), "missing", None
    n_codes = len({p[0] for p in oks})

    res = residuals(f, code)
    reasons = review(f, duplicates, qr_status, n_codes, res, max_residual)
    merc = image_to_mercator(f, code) if code is not None else None

    report = {
        "tool": f"zk1read {__version__}",
        "image_size": [int(gray.shape[1]), int(gray.shape[0])],
        "qr": {
            "status": qr_status,
            "text": qr_text,
            **(
                {"atlas": code.atlas, "page": code.page, "bbox": list(code.bbox)}
                if code is not None
                else {}
            ),
        },
        "markers": [
            {
                "id": m.id,
                "uv": list(m.uv),
                "reference_px": [round(float(v), 3) for v in m.ref],
                "corners_px": [[round(float(v), 3) for v in c] for c in m.corners],
            }
            for m in markers
        ],
        "duplicate_marker_ids": duplicates,
        "transform": {
            "kind": f.kind,
            "image_to_uv": _round(f.image_to_uv, 14),
            # Not rounded: the perspective terms are ~1e-8 while the entries
            # they scale are ~1e7 m, so 10 decimals cost over a metre.
            "image_to_epsg3857": None if merc is None else merc.tolist(),
        },
        "residuals": res,
        "review": {"needed": bool(reasons), "reasons": reasons, "max_residual_ratio": max_residual},
    }
    return report, code, f.image_to_uv


def rectified(image: np.ndarray, image_to_uv: np.ndarray, code: Zk1Code | None) -> np.ndarray:
    return rectify(image, image_to_uv, output_size(image_to_uv, code))


def load(path: Path) -> np.ndarray:
    image = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError(f"not an image OpenCV can read: {path} (convert a PDF scan to PNG or JPEG first)")
    return image
