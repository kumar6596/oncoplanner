from pydantic import BaseModel


class Point3D(BaseModel):
    x: float
    y: float
    z: float


class StructureInfo(BaseModel):
    name: str
    mesh_url: str
    color: str


class UploadResponse(BaseModel):
    session_id: str
    structures: list[StructureInfo]
    slice_base_url: str


class ProximityResult(BaseModel):
    organ: str
    distance_mm: float
    is_collision: bool


class TrajectoryRequest(BaseModel):
    session_id: str
    entry: Point3D
    target: Point3D


class TrajectoryResponse(BaseModel):
    depth_mm: float
    angle_deg: float
    proximity: list[ProximityResult]


class OptimizeRequest(BaseModel):
    session_id: str
    target: Point3D
    num_candidates: int = 500


class ScoredApproach(BaseModel):
    direction: Point3D
    exit_point: Point3D
    depth_mm: float
    min_distance_mm: float
    score: float


class OptimizeResponse(BaseModel):
    safe_directions: list[ScoredApproach]
    corridor_mesh_url: str | None = None
