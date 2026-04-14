"""Collision detection between needle trajectories and organ meshes."""

from pathlib import Path

import numpy as np
import trimesh

from app.models.schemas import TrajectoryResponse, ProximityResult


def check_trajectory(
    entry: list[float],
    target: list[float],
    mesh_dir: Path,
) -> TrajectoryResponse:
    """Check a needle trajectory against all organ meshes.

    Args:
        entry: needle entry point [x, y, z]
        target: needle target point [x, y, z]
        mesh_dir: directory containing .glb mesh files

    Returns:
        TrajectoryResponse with depth, angle, and proximity data
    """
    entry_pt = np.array(entry)
    target_pt = np.array(target)

    # Calculate depth
    direction = target_pt - entry_pt
    depth_mm = float(np.linalg.norm(direction))

    # Calculate angle relative to vertical (approximate skin normal)
    if depth_mm > 0:
        dir_normalized = direction / depth_mm
        # Angle from vertical (z-axis) in degrees
        angle_deg = float(np.degrees(np.arccos(abs(dir_normalized[2]))))
    else:
        angle_deg = 0.0

    # Check proximity to each organ mesh
    proximity = []
    glb_files = list(mesh_dir.glob("*.glb"))

    for glb_path in glb_files:
        organ_name = glb_path.stem
        try:
            mesh = trimesh.load(str(glb_path))
            if isinstance(mesh, trimesh.Scene):
                mesh = trimesh.util.concatenate(
                    [g for g in mesh.geometry.values()]
                )

            # Create ray from entry to target
            ray_origin = entry_pt.reshape(1, 3)
            ray_direction = (direction / depth_mm).reshape(1, 3) if depth_mm > 0 else np.array([[0, 0, 1]])

            # Check ray-mesh intersection
            locations, index_ray, index_tri = mesh.ray.intersects_location(
                ray_origins=ray_origin,
                ray_directions=ray_direction,
            )

            if len(locations) > 0:
                # Filter intersections that are between entry and target
                for loc in locations:
                    t = np.dot(loc - entry_pt, direction) / (depth_mm ** 2) if depth_mm > 0 else 0
                    if 0 <= t <= 1:
                        # Collision!
                        proximity.append(
                            ProximityResult(
                                organ=organ_name,
                                distance_mm=0.0,
                                is_collision=True,
                            )
                        )
                        break
                else:
                    # No collision on the needle path, compute closest distance
                    closest = mesh.nearest.on_surface(
                        np.linspace(entry_pt, target_pt, 20)
                    )
                    min_dist = float(closest[1].min())
                    proximity.append(
                        ProximityResult(
                            organ=organ_name,
                            distance_mm=min_dist,
                            is_collision=False,
                        )
                    )
            else:
                # No intersection at all, compute closest distance
                sample_points = np.linspace(entry_pt, target_pt, 20)
                closest = mesh.nearest.on_surface(sample_points)
                min_dist = float(closest[1].min())
                proximity.append(
                    ProximityResult(
                        organ=organ_name,
                        distance_mm=min_dist,
                        is_collision=False,
                    )
                )
        except Exception:
            continue

    # Sort by distance (collisions first, then closest)
    proximity.sort(key=lambda p: (not p.is_collision, p.distance_mm))

    return TrajectoryResponse(
        depth_mm=depth_mm,
        angle_deg=angle_deg,
        proximity=proximity,
    )
