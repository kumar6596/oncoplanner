import tempfile
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.models.schemas import TrajectoryRequest, TrajectoryResponse
from app.services.collision import check_trajectory

router = APIRouter()

TEMP_DIR = Path(tempfile.gettempdir()) / "oncoplanner"


@router.post("/check-trajectory", response_model=TrajectoryResponse)
async def check_trajectory_endpoint(req: TrajectoryRequest):
    session_dir = TEMP_DIR / req.session_id
    if not session_dir.exists():
        raise HTTPException(404, "Session not found")

    mesh_dir = session_dir / "meshes"
    if not mesh_dir.exists():
        raise HTTPException(404, "No meshes found for this session")

    result = check_trajectory(
        entry=[req.entry.x, req.entry.y, req.entry.z],
        target=[req.target.x, req.target.y, req.target.z],
        mesh_dir=mesh_dir,
    )

    return result
