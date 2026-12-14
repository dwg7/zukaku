"""Command line: `zk1read scan.jpg [scan2.png ...] -o out/`."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .read import load, read_sheet, rectified
from .rectify import write_rectified
from .solve import DEFAULT_MAX_RESIDUAL

EXIT_OK, EXIT_ERROR, EXIT_REVIEW = 0, 1, 3


def process(path: Path, outdir: Path, max_residual: float = DEFAULT_MAX_RESIDUAL, write_image: bool = True) -> dict:
    """Reads one scan and writes its outputs.

    Sheets that need review go to `outdir/review/` (spec 6 step 7: kept
    apart from the automatic results); the rest go to `outdir/`.
    """
    image = load(path)
    report, code, image_to_uv = read_sheet(image, max_residual)
    report["input"] = str(path)
    dest = outdir / "review" if report["review"]["needed"] else outdir
    dest.mkdir(parents=True, exist_ok=True)
    outputs: list[str] = []
    if write_image and image_to_uv is not None:
        png = dest / f"{path.stem}.zk1.png"
        outputs += [str(p) for p in write_rectified(png, rectified(image, image_to_uv, code), code)]
    report_path = dest / f"{path.stem}.zk1.json"
    outputs.insert(0, str(report_path))
    report["outputs"] = outputs
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def _summary(r: dict) -> str:
    qr = r["qr"]
    who = f"{qr['atlas']} {qr['page']}" if "page" in qr else "QR なし"
    res = r["residuals"]
    err = f"残差 最大 {res['max_ratio'] * 100:.3f}%" if res else "変換なし"
    if res and "max_m" in res:
        err += f"({res['max_m']:.2f} m)"
    state = "要確認: " + "、".join(x["message"] for x in r["review"]["reasons"]) if r["review"]["needed"] else "OK"
    return f"{r['input']}: {who}、目印 {len(r['markers'])} 個、{err} — {state}"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        prog="zk1read",
        description="Georeference scanned zukaku sheets from their ZK1 cues (spec/georef-sheet.md).",
    )
    ap.add_argument("images", nargs="+", type=Path, help="scans or photos (PNG, JPEG, TIFF …)")
    ap.add_argument("-o", "--outdir", type=Path, default=Path("zk1-out"), help="output folder (default: zk1-out)")
    ap.add_argument(
        "--max-residual",
        type=float,
        default=DEFAULT_MAX_RESIDUAL,
        help=f"review threshold: max residual / map diagonal (default {DEFAULT_MAX_RESIDUAL})",
    )
    ap.add_argument("--no-image", action="store_true", help="write the JSON report only")
    args = ap.parse_args(argv)

    status = EXIT_OK
    for path in args.images:
        try:
            r = process(path, args.outdir, args.max_residual, not args.no_image)
        except (OSError, ValueError) as e:
            print(f"{path}: {e}", file=sys.stderr)
            status = EXIT_ERROR
            continue
        print(_summary(r))
        if r["review"]["needed"] and status == EXIT_OK:
            status = EXIT_REVIEW
    return status
