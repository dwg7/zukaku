"""zk1read — georeference a scanned zukaku sheet from its ZK1 cues.

Reference implementation of the reading side of spec/georef-sheet.md
(ZK1): find the ArUco markers and the QR, decode the bbox, fit image →
map-extent coordinates, report residuals and whether a person should look,
and write the sheet resampled onto its map extent with a world file.
"""

__version__ = "0.1.0"
