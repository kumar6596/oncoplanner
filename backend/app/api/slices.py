import io
import json
import tempfile
import pickle
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response

router = APIRouter()

TEMP_DIR = Path(tempfile.gettempdir()) / "oncoplanner"


def _load_volume(session_id: str) -> tuple[np.ndarray, tuple, tuple]:
    vol_path = TEMP_DIR / session_id / "volume.pkl"
    if not vol_path.exists():
        raise HTTPException(404, "Volume data not found. Re-upload DICOM.")
    with open(vol_path, "rb") as f:
        data = pickle.load(f)
    return data["volume"], data["spacing"], data["origin"]


def _draw_needle_artifact(
    img: Image.Image,
    axis: str,
    slice_index: int,
    needle: dict,
    volume_shape: tuple,
    modality: str = "ct",
) -> Image.Image:
    """Draw a simulated needle artifact on the slice image.

    CT: bright white streak (metal artifact)
    MRI: signal void (dark) with bright rim
    """
    draw = ImageDraw.Draw(img)
    w, h = img.size

    entry = needle["entry"]
    target = needle["target"]
    diameter = needle.get("diameter_mm", 1.5)

    # Convert entry/target to pixel coordinates on this slice
    if axis == "axial":
        ez, tz = entry["z"], target["z"]
        minZ, maxZ = min(ez, tz), max(ez, tz)
        if not (minZ - 2 <= slice_index <= maxZ + 2):
            return img
        # Project onto axial plane
        ex_px = int(entry["x"] / volume_shape[2] * w)
        ey_px = int(entry["y"] / volume_shape[1] * h)
        tx_px = int(target["x"] / volume_shape[2] * w)
        ty_px = int(target["y"] / volume_shape[1] * h)

    elif axis == "sagittal":
        ex, tx = entry["x"], target["x"]
        if not (min(ex, tx) - 2 <= slice_index <= max(ex, tx) + 2):
            return img
        ex_px = int(entry["y"] / volume_shape[1] * w)
        ey_px = int(entry["z"] / volume_shape[0] * h)
        tx_px = int(target["y"] / volume_shape[1] * w)
        ty_px = int(target["z"] / volume_shape[0] * h)

    else:  # coronal
        ey, ty = entry["y"], target["y"]
        if not (min(ey, ty) - 2 <= slice_index <= max(ey, ty) + 2):
            return img
        ex_px = int(entry["x"] / volume_shape[2] * w)
        ey_px = int(entry["z"] / volume_shape[0] * h)
        tx_px = int(target["x"] / volume_shape[2] * w)
        ty_px = int(target["z"] / volume_shape[0] * h)

    # Scale diameter to pixels (rough approximation)
    pix_diameter = max(2, int(diameter * w / volume_shape[2]))

    if modality == "ct":
        # CT artifact: bright white core + gray streak
        # Core needle
        draw.line([(ex_px, ey_px), (tx_px, ty_px)], fill=255, width=pix_diameter)
        # Bloom/streak artifact (wider, dimmer)
        draw.line([(ex_px, ey_px), (tx_px, ty_px)], fill=200, width=pix_diameter * 3)
        draw.line([(ex_px, ey_px), (tx_px, ty_px)], fill=255, width=pix_diameter)
    else:
        # MRI artifact: dark signal void with bright rim
        # Bright rim
        draw.line([(ex_px, ey_px), (tx_px, ty_px)], fill=180, width=pix_diameter * 4)
        # Dark void core
        draw.line([(ex_px, ey_px), (tx_px, ty_px)], fill=10, width=pix_diameter * 2)

    # Entry point marker
    r = pix_diameter * 2
    draw.ellipse([ex_px - r, ey_px - r, ex_px + r, ey_px + r], outline=200, width=1)
    # Target point marker
    draw.ellipse([tx_px - r, ty_px - r, tx_px + r, ty_px + r], outline=200, width=1)

    return img


@router.get("/slices/{session_id}")
async def get_slice(
    session_id: str,
    axis: str = Query("axial", pattern="^(axial|sagittal|coronal)$"),
    index: int = Query(0, ge=0),
    needles: str = Query("", description="JSON array of needle objects to overlay"),
):
    """Return a PNG image of a single slice, optionally with needle artifacts."""
    volume, spacing, origin = _load_volume(session_id)

    # Get the slice
    if axis == "axial":
        max_idx = volume.shape[0] - 1
        idx = min(index, max_idx)
        slice_data = volume[idx, :, :]
    elif axis == "sagittal":
        max_idx = volume.shape[2] - 1
        idx = min(index, max_idx)
        slice_data = volume[:, :, idx]
    else:  # coronal
        max_idx = volume.shape[1] - 1
        idx = min(index, max_idx)
        slice_data = volume[:, idx, :]

    # Normalize to 0-255
    vmin, vmax = float(slice_data.min()), float(slice_data.max())
    if vmax > vmin:
        normalized = ((slice_data.astype(np.float32) - vmin) / (vmax - vmin) * 255).astype(np.uint8)
    else:
        normalized = np.zeros_like(slice_data, dtype=np.uint8)

    img = Image.fromarray(normalized, mode="L")

    # Draw needle artifacts if any
    if needles:
        try:
            needle_list = json.loads(needles)
            # Detect modality from volume range
            modality = "ct" if volume.min() < -500 else "mri"
            for n in needle_list:
                img = _draw_needle_artifact(img, axis, idx, n, volume.shape, modality)
        except Exception:
            pass  # Don't fail on bad needle data

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    return Response(content=buf.read(), media_type="image/png")


@router.get("/slices/{session_id}/info")
async def get_slice_info(session_id: str):
    volume, spacing, origin = _load_volume(session_id)
    return {
        "shape": {"axial": volume.shape[0], "coronal": volume.shape[1], "sagittal": volume.shape[2]},
        "spacing": spacing,
        "origin": origin,
    }
