import math

import cv2
import numpy as np
import pytest

from zk1read import zk1
from zk1read.detect import REF_UV, reference_point
from synth import ATLAS_ARUCO_4X4_50

LINE = "ZK1 7KQ2XMDA A1 102.630012 17.970011 102.637512 17.980011"


def test_parse_ok():
    status, code = zk1.parse(LINE)
    assert status == "ok"
    assert code.atlas == "7KQ2XMDA" and code.atlas_display == "7KQ2-XMDA"
    assert code.page == "A1"
    assert code.bbox == (102.630012, 17.970011, 102.637512, 17.980011)


@pytest.mark.parametrize("page", ["IX", "C10", "AA3", "P2"])
def test_parse_page_ids(page):
    status, code = zk1.parse(LINE.replace(" A1 ", f" {page} "))
    assert status == "ok" and code.page == page


def test_parse_negative_coordinates():
    status, code = zk1.parse("ZK1 0123ABCD B2 -0.100000 -12.500000 0.100000 -12.400000")
    assert status == "ok" and code.west == -0.1 and code.north == -12.4


@pytest.mark.parametrize(
    "text, status",
    [
        ("ZK2 7KQ2XMDA A1 1.000000 1.000000 2.000000 2.000000", "unknown_version"),
        ("ZK10 anything", "unknown_version"),
        ("https://example.org/", "not_zk"),
        ("ZK1X 7KQ2XMDA", "not_zk"),
        ("ZK1 7KQ2XMDA A1 102.63 17.97 102.6375 17.98", "malformed"),  # not 6 decimals
        ("ZK1 7KQ2XMDI A1 1.000000 1.000000 2.000000 2.000000", "malformed"),  # I is not Crockford
        ("ZK1 7KQ2XMDA a1 1.000000 1.000000 2.000000 2.000000", "malformed"),
        ("ZK1 7KQ2XMDA A1 2.000000 1.000000 1.000000 2.000000", "malformed"),  # W > E
        ("ZK1 7KQ2XMDA A1 1.000000 89.000000 2.000000 89.500000", "malformed"),  # beyond Mercator
        ("ZK1  7KQ2XMDA A1 1.000000 1.000000 2.000000 2.000000", "malformed"),
    ],
)
def test_parse_rejects(text, status):
    assert zk1.parse(text) == (status, None)


def test_mercator_round_trip():
    for lon, lat in [(0, 0), (139.7, 35.68), (-70.6, -33.4), (102.63, 17.97)]:
        assert zk1.x_to_lon(zk1.lon_to_x(lon)) == pytest.approx(lon, abs=1e-12)
        assert zk1.y_to_lat(zk1.lat_to_y(lat)) == pytest.approx(lat, abs=1e-12)


def test_uv_to_mercator_corners():
    _, code = zk1.parse(LINE)
    m = code.uv_to_mercator()
    for (u, v), (lon, lat) in [
        ((0, 0), (code.west, code.north)),
        ((1, 1), (code.east, code.south)),
        ((1, 0), (code.east, code.north)),
    ]:
        x, y, w = m @ [u, v, 1]
        assert zk1.x_to_lon(x / w) == pytest.approx(lon, abs=1e-9)
        assert zk1.y_to_lat(y / w) == pytest.approx(lat, abs=1e-9)


def test_atlas_marker_bits_are_opencv_dict_4x4_50():
    """The patterns the atlas prints decode as the same IDs in OpenCV."""
    d = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
    for i, bits in enumerate(ATLAS_ARUCO_4X4_50):
        img = cv2.aruco.generateImageMarker(d, i, 6)
        assert "".join("1" if v > 127 else "0" for v in img[1:5, 1:5].flatten()) == bits


@pytest.mark.parametrize("mid", range(8))
@pytest.mark.parametrize("angle", [0, 30, 90, 180, 250])
def test_reference_point_is_one_cell_beyond(mid, angle):
    """Spec 3.2's formulas, on an ideal marker at any rotation: the reference
    point is where the atlas's placement puts the map corner / side midpoint."""
    from synth import place_markers

    rect = (10.0, 20.0, 60.0, 90.0)
    _, x, y = next(m for m in place_markers(rect) if m[0] == mid)
    s = 8.0
    upright = np.array([[x, y], [x + s, y], [x + s, y + s], [x, y + s]])  # c0..c3
    a = math.radians(angle)
    rot = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]])
    got = reference_point(mid, upright @ rot.T)
    u, v = REF_UV[mid]
    want = np.array([rect[0] + u * rect[2], rect[1] + v * rect[3]]) @ rot.T
    assert got == pytest.approx(want, abs=1e-9)
