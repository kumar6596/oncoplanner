import tempfile
import shutil
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.upload import router as upload_router
from app.api.slices import router as slices_router
from app.api.trajectory import router as trajectory_router
from app.api.optimize import router as optimize_router

TEMP_DIR = Path(tempfile.gettempdir()) / "oncoplanner"


@asynccontextmanager
async def lifespan(app: FastAPI):
    TEMP_DIR.mkdir(exist_ok=True)
    yield
    # Cleanup on shutdown
    if TEMP_DIR.exists():
        shutil.rmtree(TEMP_DIR, ignore_errors=True)


app = FastAPI(
    title="OncoPlanner API",
    description="Virtual procedure planning for brachytherapy & interventional oncology",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload_router, prefix="/api", tags=["upload"])
app.include_router(slices_router, prefix="/api", tags=["slices"])
app.include_router(trajectory_router, prefix="/api", tags=["trajectory"])
app.include_router(optimize_router, prefix="/api", tags=["optimize"])

# Serve generated meshes as static files
# Mount static files for mesh serving (create dir if needed)
TEMP_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/meshes", StaticFiles(directory=str(TEMP_DIR)), name="meshes")


@app.get("/api/health")
async def health():
    return {"status": "ok", "version": "0.1.0"}
