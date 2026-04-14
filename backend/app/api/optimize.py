import tempfile
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.models.schemas import OptimizeRequest, OptimizeResponse
from app.services.optimizer import optimize_approach

router = APIRouter()

TEMP_DIR = Path(tempfile.gettempdir()) / "oncoplanner"


@router.post("/optimize-approach", response_model=OptimizeResponse)
async def optimize_approach_endpoint(req: OptimizeRequest):
    session_dir = TEMP_DIR / req.session_id
    if not session_dir.exists():
        raise HTTPException(404, "Session not found")

    mesh_dir = session_dir / "meshes"
    if not mesh_dir.exists():
        raise HTTPException(404, "No meshes found for this session")

    result = optimize_approach(
        target=[req.target.x, req.target.y, req.target.z],
        mesh_dir=mesh_dir,
        num_candidates=req.num_candidates,
        session_id=req.session_id,
    )

    return result
