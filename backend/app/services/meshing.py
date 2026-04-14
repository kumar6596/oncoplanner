"""Surface extraction from 3D volumes using marching cubes."""

from pathlib import Path

import numpy as np
from skimage import measure
import trimesh


def _auto_thresholds(volume: np.ndarray) -> dict:
    """Auto-detect thresholds based on volume intensity range."""
    vmin = float(volume.min())

    if vmin < -500:
        # CT data (Hounsfield units)
        return {
            "body_surface": {"value": -300, "color": "#FFE0BD"},
            "soft_tissue": {"value": 0, "color": "#FF6B6B"},
            "dense_tissue": {"value": 200, "color": "#F5F5DC"},
        }
    else:
        # MRI data
        vmax = float(volume.max())
        bg_threshold = vmin + (vmax - vmin) * 0.05
        foreground = volume[volume > bg_threshold]
        if len(foreground) == 0:
            foreground = volume[volume > vmin]

        p25 = float(np.percentile(foreground, 25))
        p50 = float(np.percentile(foreground, 50))
        p75 = float(np.percentile(foreground, 75))
        return {
            "outer_surface": {"value": p25, "color": "#FFE0BD"},
            "mid_tissue": {"value": p50, "color": "#FF6B6B"},
            "bright_tissue": {"value": p75, "color": "#F5F5DC"},
        }


def _downsample_volume(volume: np.ndarray, max_dim: int = 256) -> tuple[np.ndarray, float]:
    """Downsample volume so no dimension exceeds max_dim. Returns (volume, scale_factor)."""
    max_size = max(volume.shape)
    if max_size <= max_dim:
        return volume, 1.0

    factor = max_dim / max_size
    new_shape = tuple(max(1, int(s * factor)) for s in volume.shape)

    # Simple block-mean downsampling
    from scipy.ndimage import zoom
    downsampled = zoom(volume.astype(np.float32), factor, order=1).astype(volume.dtype)
    return downsampled, factor


def extract_surfaces(
    volume: np.ndarray,
    spacing: tuple[float, ...],
    origin: tuple[float, ...],
    output_dir: Path,
    session_id: str,
) -> list[dict]:
    """Extract organ surfaces using marching cubes and save as glTF.

    Uses scikit-image marching cubes (much faster than PyVista for large volumes).
    Downsamples large volumes to keep processing time under 30s.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    structures = []

    thresholds = _auto_thresholds(volume)

    # Downsample large volumes for faster processing
    vol_down, scale = _downsample_volume(volume, max_dim=200)
    # Adjust spacing for downsampled volume
    sp = (spacing[0] / scale, spacing[1] / scale, spacing[2] / scale)

    print(f"Volume: {volume.shape} -> downsampled: {vol_down.shape} (scale={scale:.2f})")

    for name, params in thresholds.items():
        try:
            # scikit-image marching cubes (much faster than PyVista)
            verts, faces, normals, _ = measure.marching_cubes(
                vol_down,
                level=params["value"],
                spacing=(sp[2], sp[1], sp[0]),  # z, y, x -> match volume axis order
            )

            if len(verts) == 0:
                continue

            # Transform vertices to world coordinates
            verts[:, 0] += origin[2]  # z
            verts[:, 1] += origin[1]  # y
            verts[:, 2] += origin[0]  # x

            # Swap to x, y, z order for Three.js
            verts = verts[:, [2, 1, 0]]

            print(f"  {name}: {len(verts)} vertices, {len(faces)} faces")

            mesh = trimesh.Trimesh(vertices=verts, faces=faces)

            # Decimate if too many faces
            if len(faces) > 100_000:
                try:
                    # trimesh quadric decimation (needs fast_simplification)
                    ratio = 100_000 / len(faces)
                    mesh = mesh.simplify_quadric_decimation(int(len(faces) * ratio))
                except Exception:
                    # Fallback: subsample faces uniformly
                    step = max(1, len(faces) // 100_000)
                    subset_faces = faces[::step]
                    mesh = trimesh.Trimesh(vertices=verts, faces=subset_faces)
                print(f"    decimated to {len(mesh.faces)} faces")

            # Export as glTF
            filename = f"{name}.glb"
            filepath = output_dir / filename
            mesh.export(str(filepath), file_type="glb")

            structures.append({
                "name": name,
                "filename": filename,
                "color": params["color"],
            })
            print(f"    saved: {filepath.stat().st_size / 1024:.0f} KB")

        except Exception as e:
            print(f"Warning: Failed to extract {name}: {e}")
            continue

    if not structures:
        raise ValueError(
            "Could not extract any surfaces. Try adjusting thresholds."
        )

    return structures
