"""End-to-end on synthetic printed-and-scanned sheets (spec 6.2)."""

import json

import numpy as np
import pytest

from synth import Sheet, place_markers, position_error_ratio, scan
from zk1read.cli import EXIT_OK, EXIT_REVIEW, main, process
from zk1read.read import read_sheet
from zk1read.solve import image_to_lonlat

LINE = Sheet().qr_text
SPEC_LIMIT = 0.001  # spec 6.2: < 0.1 % of the map extent's diagonal


def reasons(report):
    return {r["code"] for r in report["review"]["reasons"]}


def read(sc):
    report, code, h = read_sheet(sc.image)
    return report, code, h


# Spec 6.2's acceptance test: rotation ±2°, uneven scale 0.95–1.05, slight
# perspective, noise. Fixed seeds keep it reproducible.
_rng = np.random.default_rng(2026)
CASES = [
    dict(
        rotate_deg=float(_rng.uniform(-2, 2)),
        scale=(float(_rng.uniform(0.95, 1.05)), float(_rng.uniform(0.95, 1.05))),
        perspective=(float(_rng.uniform(-2e-5, 2e-5)), float(_rng.uniform(-2e-5, 2e-5))),
        noise=float(_rng.uniform(2, 8)),
        seed=i,
    )
    for i in range(8)
]


@pytest.mark.parametrize("orientation", ["portrait", "landscape"])
@pytest.mark.parametrize("case", CASES, ids=[f"seed{c['seed']}" for c in CASES])
def test_acceptance(orientation, case):
    sc = scan(Sheet(orientation=orientation, seed=case["seed"]), **case)
    report, code, h = read(sc)
    assert report["qr"]["status"] == "ok" and code.text == LINE
    assert len(report["markers"]) == 8
    assert report["transform"]["kind"] == "homography"
    assert not report["review"]["needed"], report["review"]
    assert position_error_ratio(sc, h) < SPEC_LIMIT


@pytest.mark.parametrize("dpi", [150, 300])
@pytest.mark.parametrize("turns", [1, 2, 3])
def test_sheet_laid_sideways_or_upside_down(dpi, turns):
    sc = scan(Sheet(), dpi=dpi, quarter_turns=turns, rotate_deg=0.8)
    report, code, h = read(sc)
    assert code is not None and not report["review"]["needed"]
    assert position_error_ratio(sc, h) < SPEC_LIMIT


@pytest.mark.parametrize("dpi", [150, 200])
def test_smallest_cue_sizes(dpi):
    """The atlas shrinks cues to 5 mm markers and 0.33 mm QR modules when the
    margin is tight (ZK1 R-2); a 150 dpi scan must still read them."""
    sc = scan(Sheet(marker_mm=5, module_mm=0.33), dpi=dpi, rotate_deg=1.2, noise=6)
    report, code, h = read(sc)
    assert code is not None and len(report["markers"]) == 8 and not report["review"]["needed"]
    assert position_error_ratio(sc, h) < SPEC_LIMIT


def test_photo_like_perspective():
    sc = scan(Sheet(), perspective=(1.5e-4, -1e-4), rotate_deg=-3)
    report, code, h = read(sc)
    assert code is not None and report["transform"]["kind"] == "homography"
    assert position_error_ratio(sc, h) < SPEC_LIMIT


def test_lonlat_of_map_corners():
    sc = scan(Sheet(), rotate_deg=1.1, scale=(1.02, 0.98))
    report, code, h = read(sc)
    m = np.array(report["transform"]["image_to_epsg3857"])
    x, y, w, hh = sc.sheet.map_rect
    import cv2

    se = cv2.perspectiveTransform(np.array([[[x + w, y + hh]]], np.float64), sc.mm_to_scan)[0, 0]
    lon, lat = image_to_lonlat(m, *se)
    tol = 0.001 * np.hypot(code.east - code.west, code.north - code.south)
    assert lon == pytest.approx(code.east, abs=tol)
    assert lat == pytest.approx(code.south, abs=tol)


def test_corner_markers_only():
    sc = scan(Sheet(midpoints=False), rotate_deg=-1.5)
    report, code, h = read(sc)
    assert [m["id"] for m in report["markers"]] == [0, 1, 2, 3]
    assert report["transform"]["kind"] == "homography" and not report["review"]["needed"]
    assert position_error_ratio(sc, h) < SPEC_LIMIT


def test_one_corner_covered_still_automatic():
    rect = Sheet().map_rect
    _, mx, my = place_markers(rect)[2]
    sc = scan(Sheet(blots=[(mx + 4, my + 4, 6, 60)]), rotate_deg=0.7)
    report, code, h = read(sc)
    assert 2 not in [m["id"] for m in report["markers"]]
    assert not report["review"]["needed"]
    assert position_error_ratio(sc, h) < SPEC_LIMIT


def test_two_corners_missing_needs_review():
    sc = scan(Sheet(midpoints=False, hide={1, 2}))
    report, _, h = read(sc)
    assert h is None and report["transform"]["kind"] is None
    assert {"few_corner_markers", "no_transform"} <= reasons(report)


def test_three_markers_affine():
    sc = scan(Sheet(midpoints=False, hide={2}), rotate_deg=0.5)
    report, _, h = read(sc)
    assert report["transform"]["kind"] == "affine" and not report["review"]["needed"]
    assert position_error_ratio(sc, h) < SPEC_LIMIT


def test_no_qr_needs_review_but_still_fits():
    sc = scan(Sheet(qr_text=None))
    report, code, h = read(sc)
    assert code is None and report["qr"]["status"] == "missing"
    assert reasons(report) == {"qr_missing"}
    assert report["transform"]["image_to_epsg3857"] is None
    assert position_error_ratio(sc, h) < SPEC_LIMIT  # (u, v) is still usable for 7 節


def test_unknown_version_needs_review():
    sc = scan(Sheet(qr_text=LINE.replace("ZK1", "ZK2", 1)))
    report, code, _ = read(sc)
    assert code is None and report["qr"]["status"] == "unknown_version"
    assert "qr_unknown_version" in reasons(report)


def test_foreign_qr_is_no_qr():
    sc = scan(Sheet(qr_text="HTTPS://EXAMPLE.ORG/"))
    report, code, _ = read(sc)
    assert code is None and report["qr"]["status"] == "missing"
    assert report["qr"]["text"] == "HTTPS://EXAMPLE.ORG/"


def test_duplicate_marker_needs_review():
    sc = scan(Sheet(extra_markers=[(5, 40.0, 2.5)]))  # a stray copy of marker 5 in the top margin
    report, _, _ = read(sc)
    assert report["duplicate_marker_ids"] == [5]
    assert "duplicate_marker" in reasons(report)


def test_large_residual_needs_review(monkeypatch):
    sc = scan(Sheet())
    report, _, _ = read_sheet(sc.image, max_residual=1e-6)
    assert "residual_too_large" in reasons(report)
    res = report["residuals"]
    assert res["max_ratio"] >= res["rms_ratio"] > 0 and res["max_m"] > 0


def test_cli_writes_report_and_georeferenced_png(tmp_path):
    import cv2

    sc = scan(Sheet(), rotate_deg=1.3)
    src = tmp_path / "a1.jpg"
    cv2.imwrite(str(src), sc.image)
    out = tmp_path / "out"
    assert main([str(src), "-o", str(out)]) == EXIT_OK

    report = json.loads((out / "a1.zk1.json").read_text(encoding="utf-8"))
    assert report["qr"]["page"] == "A1" and not report["review"]["needed"]
    png = cv2.imread(str(out / "a1.zk1.png"), cv2.IMREAD_GRAYSCALE)
    assert (out / "a1.zk1.prj").read_text().startswith('PROJCS["WGS 84 / Pseudo-Mercator"')
    assert "EPSG" in (out / "a1.zk1.png.aux.xml").read_text()

    # The world file puts the rectified image exactly on the bbox.
    a, d, b, e, c, f = map(float, (out / "a1.zk1.pgw").read_text().split())
    assert d == b == 0 and a > 0 > e
    from zk1read import zk1

    hgt, wid = png.shape
    assert zk1.x_to_lon(c - a / 2) == pytest.approx(102.630012, abs=1e-9)
    assert zk1.y_to_lat(f - e / 2) == pytest.approx(17.980011, abs=1e-9)
    assert zk1.x_to_lon(c - a / 2 + a * wid) == pytest.approx(102.637512, abs=1e-9)
    assert zk1.y_to_lat(f - e / 2 + e * hgt) == pytest.approx(17.970011, abs=1e-9)

    # And the content lands where it belongs: the dark band printed along the
    # map's top edge (synth) is at the top of the rectified image, not below it.
    assert png[: int(hgt * 0.01)].mean() < 120 and png[int(hgt * 0.04) : int(hgt * 0.05)].mean() > 120


def test_cli_sorts_review_sheets_apart(tmp_path):
    import cv2

    src = tmp_path / "noqr.jpg"
    cv2.imwrite(str(src), scan(Sheet(qr_text=None)).image)
    assert main([str(src), "-o", str(tmp_path / "out")]) == EXIT_REVIEW
    assert (tmp_path / "out" / "review" / "noqr.zk1.json").exists()
    assert (tmp_path / "out" / "review" / "noqr.zk1.png").exists()
    assert not (tmp_path / "out" / "review" / "noqr.zk1.pgw").exists()  # no bbox, no world file


def test_cli_unreadable_file(tmp_path, capsys):
    bad = tmp_path / "scan.pdf"
    bad.write_bytes(b"%PDF-1.7\n")
    assert main([str(bad), "-o", str(tmp_path / "out")]) == 1
    assert "PNG or JPEG" in capsys.readouterr().err
