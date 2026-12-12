# /// script
# dependencies = ["numpy", "opencv-python-headless", "scikit-image", "scipy", "fast-simplification"]
# ///
"""Carve convex reliefs from the hand-drawn silhouettes on the castle elevations."""

import json
import cv2, numpy as np
from pathlib import Path
from skimage.measure import marching_cubes
from scipy.ndimage import distance_transform_edt, gaussian_filter
import fast_simplification
import argparse

root = Path(__file__).resolve().parents[1] / "public/rebuilt/castle-study"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("drawing", type=Path, nargs="?", default=root / "elevations.webp")
opts = parser.parse_args()
im = cv2.imread(str(opts.drawing))
if im is None or im.shape[:2] != (1024, 1536):
    raise SystemExit("Expected the 1536 x 1024 four-view castle drawing.")
result = {}
for name, (x0, y0, x1, y1), depth in [
    ("blue", (359, 39, 456, 146), 44),
    ("pink", (510, 62, 602, 147), 44),
    ("clock", (620, 82, 739, 196), 9),
    ("sun", (100, 25, 157, 90), 7),
    ("crown", (457, 298, 510, 348), 3),
]:
    crop = im[y0:y1, x0:x1].copy()
    bg = im[8, 5].astype(float)
    if name == "crown":
        b, g, r = cv2.split(crop)
        mask = ((g.astype(float) - b > 35) & (r.astype(float) - b > 63)).astype("uint8")
    else:
        mask = (np.linalg.norm(crop.astype(float) - bg, axis=2) > 46).astype("uint8")
    if name == "clock":
        yy, xx = np.indices(mask.shape)
        mask[((xx - 59) / 59) ** 2 + ((yy - 53) / 55) ** 2 > 1] = 0
    if name == "sun":
        yy, xx = np.indices(mask.shape)
        mask[((xx - 30) / 31) ** 2 + ((yy - 31) / 33) ** 2 > 1] = 0
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
    mask = (labels == (1 + np.argmax(stats[1:, 4]))).astype("uint8")
    mask = np.pad(mask, 2)
    sdf = distance_transform_edt(mask) - distance_transform_edt(1 - mask)
    zz = np.arange(-depth - 2, depth + 3)
    radius = np.sqrt(np.clip(sdf / np.max(sdf), 0, 1)) * depth
    field = np.minimum(sdf[:, :, None], radius[:, :, None] - np.abs(zz))
    if name in ("blue", "pink"):
        side_x, top, foot, orientation = (
            (491, 538, 627, 1) if name == "blue" else (998, 553, 625, -1)
        )
        sy = np.rint(
            top + (np.arange(mask.shape[0]) - 2) * (foot - top) / (y1 - y0 - 1)
        ).astype(int)
        sx = side_x + orientation * zz
        profile = (
            np.linalg.norm(im[sy[:, None], sx[None, :]].astype(float) - bg, axis=2) > 46
        ).astype("uint8")
        profile[:2, :] = 0
        profile[-2:, :] = 0
        profile[:, :2] = 0
        profile[:, -2:] = 0
        lateral = distance_transform_edt(profile) - distance_transform_edt(1 - profile)
        a = sdf[:, :, None]
        b = lateral[:, None, :]
        field = np.minimum(a, b) - np.maximum(6 - np.abs(a - b), 0) ** 2 / 24
    v, f, _, _ = marching_cubes(gaussian_filter(field, 0.55), 0)
    v, f = fast_simplification.simplify(
        v.astype(float), f.astype("int32"), target_reduction=0.84
    )
    v = np.stack([x0 + v[:, 1] - 2, y0 + v[:, 0] - 2, v[:, 2] - depth - 2], axis=1)
    result[name] = [np.round(v, 2).flatten().tolist(), f.astype(int).flatten().tolist()]
(root / "ornaments.json").write_text(json.dumps(result, separators=(",", ":")))
