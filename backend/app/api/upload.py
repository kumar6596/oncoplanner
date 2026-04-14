import uuid
import zipfile
import pickle
import json
import tempfile
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.models.schemas import UploadResponse, StructureInfo
from app.services.dicom import load_and_deidentify_dicom, load_series
from app.services.meshing import extract_surfaces

router = APIRouter()

TEMP_DIR = Path(tempfile.gettempdir()) / "oncoplanner"


@router.post("/upload-dicom")
async def upload_dicom(file: UploadFile = File(...)):
    if not file.filename or not file.filename.endswith(".zip"):
        raise HTTPException(400, "Please upload a .zip archive of DICOM files")

    session_id = str(uuid.uuid4())[:8]
    session_dir = TEMP_DIR / session_id
    session_dir.mkdir(parents=True, exist_ok=True)

    # Save uploaded zip
    zip_path = session_dir / "upload.zip"
    content = await file.read()
    if len(content) > 500 * 1024 * 1024:
        raise HTTPException(413, "File too large. Maximum 500MB.")
    zip_path.write_bytes(content)

    # Extract zip
    dicom_dir = session_dir / "dicom"
    dicom_dir.mkdir(exist_ok=True)
    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(dicom_dir)
    except zipfile.BadZipFile:
        raise HTTPException(422, "Invalid zip file")

    # Process DICOM — discover all series, load the first
    try:
        volume, spacing, origin, series_list = load_and_deidentify_dicom(dicom_dir)
    except Exception as e:
        raise HTTPException(422, f"Failed to read DICOM: {str(e)}")

    # Cache volume + series info
    with open(session_dir / "volume.pkl", "wb") as f:
        pickle.dump({"volume": volume, "spacing": spacing, "origin": origin}, f)
    with open(session_dir / "series.json", "w") as f:
        json.dump(series_list, f)

    # Extract surfaces
    mesh_dir = session_dir / "meshes"
    mesh_dir.mkdir(exist_ok=True)
    try:
        structures = extract_surfaces(volume, spacing, origin, mesh_dir, session_id)
    except Exception as e:
        structures = []  # Don't fail — slices still work

    structure_infos = [
        {"name": s["name"], "mesh_url": f"/meshes/{session_id}/meshes/{s['filename']}", "color": s["color"]}
        for s in structures
    ]

    return {
        "session_id": session_id,
        "structures": structure_infos,
        "slice_base_url": f"/api/slices/{session_id}",
        "series": series_list,
        "active_series": series_list[0]["label"] if series_list else None,
    }


@router.post("/switch-series/{session_id}")
async def switch_series(session_id: str, series_index: int = 0):
    """Switch to a different DICOM series (e.g., T1 -> T2)."""
    session_dir = TEMP_DIR / session_id
    if not session_dir.exists():
        raise HTTPException(404, "Session not found")

    # Load series list
    series_path = session_dir / "series.json"
    if not series_path.exists():
        raise HTTPException(404, "No series info found")
    with open(series_path) as f:
        series_list = json.load(f)

    if series_index < 0 or series_index >= len(series_list):
        raise HTTPException(400, f"Invalid series index. Available: 0-{len(series_list)-1}")

    target = series_list[series_index]

    # Load the selected series
    try:
        volume, spacing, origin = load_series(target["directory"], target["series_id"])
    except Exception as e:
        raise HTTPException(500, f"Failed to load series: {str(e)}")

    # Update cached volume
    with open(session_dir / "volume.pkl", "wb") as f:
        pickle.dump({"volume": volume, "spacing": spacing, "origin": origin}, f)

    # Re-extract surfaces
    mesh_dir = session_dir / "meshes"
    # Clear old meshes
    for old in mesh_dir.glob("*.glb"):
        old.unlink()

    try:
        structures = extract_surfaces(volume, spacing, origin, mesh_dir, session_id)
    except Exception:
        structures = []

    structure_infos = [
        {"name": s["name"], "mesh_url": f"/meshes/{session_id}/meshes/{s['filename']}", "color": s["color"]}
        for s in structures
    ]

    return {
        "structures": structure_infos,
        "active_series": target["label"],
        "shape": {"axial": volume.shape[0], "coronal": volume.shape[1], "sagittal": volume.shape[2]},
    }
