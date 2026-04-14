"""Approach optimization: find safest needle trajectories to a target."""

from pathlib import Path

import numpy as np
import trimesh

from app.models.schemas import OptimizeResponse, ScoredApproach, Point3D


# Default scoring weights
W_PATH_LENGTH = 0.3
W_MIN_DISTANCE = 0.5
W_SKIN_ANGLE = 0.2


def _generate_hemisphere_directions(n: int) -> np.ndarray:
    """Generate uniformly distributed directions on upper hemisphere."""
    # Fibonacci sphere sampling
    golden_ratio = (1 + np.sqrt(5)) / 2
    indices = np.arange(n)
    theta = 2 * np.pi * indices / golden_ratio
    phi = np.arccos(1 - indices / n)  # upper hemisphere only

    x = np.sin(phi) * np.cos(theta)
    y = np.sin(phi) * np.sin(theta)
    z = np.cos(phi)

    return np.column_stack([x, y, z])


def optimize_approach(
    target: list[float],
    mesh_dir: Path,
    num_candidates: int = 500,
    session_id: str = "",
) -> OptimizeResponse:
    """Find optimal approach directions to reach a target point.

    Casts rays from the target outward, checking for organ collisions.
    Scores safe directions by path length, distance from structures, and skin angle.
    """
    target_pt = np.array(target)

    # Load all organ meshes
    meshes: dict[str, trimesh.Trimesh] = {}
    skin_mesh = None

    for glb_path in mesh_dir.glob("*.glb"):
        name = glb_path.stem
        try:
            mesh = trimesh.load(str(glb_path))
            if isinstance(mesh, trimesh.Scene):
                mesh = trimesh.util.concatenate(
                    [g for g in mesh.geometry.values()]
                )
            meshes[name] = mesh
            if name == "skin":
                skin_mesh = mesh
        except Exception:
            continue

    if not meshes:
        return OptimizeResponse(safe_directions=[], corridor_mesh_url=None)

    # Generate candidate directions
    directions = _generate_hemisphere_directions(num_candidates)
    scored_approaches = []

    for direction in directions:
        ray_origin = target_pt.reshape(1, 3)
        ray_dir = direction.reshape(1, 3)

        is_safe = True
        min_distance_to_organ = float("inf")

        # Check against each non-skin organ
        for name, mesh in meshes.items():
            if name == "skin":
                continue

            locations, _, _ = mesh.ray.intersects_location(
                ray_origins=ray_origin,
                ray_directions=ray_dir,
            )

            if len(locations) > 0:
                is_safe = False
                break

            # Compute distance from ray to mesh surface
            # Sample points along the ray
            ray_points = target_pt + np.outer(
                np.linspace(0, 200, 10), direction
            )
            try:
                closest = mesh.nearest.on_surface(ray_points)
                dist = float(closest[1].min())
                min_distance_to_organ = min(min_distance_to_organ, dist)
            except Exception:
                pass

        if not is_safe:
            continue

        # Find where ray exits through skin
        exit_point = None
        depth_mm = 200.0  # default max

        if skin_mesh is not None:
            locations, _, _ = skin_mesh.ray.intersects_location(
                ray_origins=ray_origin,
                ray_directions=ray_dir,
            )
            if len(locations) > 0:
                # Take the farthest intersection (exit point)
                dists = np.linalg.norm(locations - target_pt, axis=1)
                exit_idx = np.argmax(dists)
                exit_point = locations[exit_idx]
                depth_mm = float(dists[exit_idx])

        # Compute skin angle (angle between ray and skin normal at exit)
        skin_angle_score = 0.5  # default
        if exit_point is not None and skin_mesh is not None:
            try:
                _, _, face_idx = skin_mesh.nearest.on_surface(
                    exit_point.reshape(1, 3)
                )
                normal = skin_mesh.face_normals[face_idx[0]]
                cos_angle = abs(np.dot(direction, normal))
                skin_angle_score = cos_angle  # 1.0 = perpendicular (best)
            except Exception:
                pass

        # Compute score
        path_score = 1.0 / max(depth_mm, 1.0)
        dist_score = min(min_distance_to_organ / 50.0, 1.0)  # normalize to 50mm

        score = (
            W_PATH_LENGTH * path_score
            + W_MIN_DISTANCE * dist_score
            + W_SKIN_ANGLE * skin_angle_score
        )

        ep = exit_point if exit_point is not None else target_pt + direction * depth_mm

        scored_approaches.append(
            ScoredApproach(
                direction=Point3D(x=float(direction[0]), y=float(direction[1]), z=float(direction[2])),
                exit_point=Point3D(x=float(ep[0]), y=float(ep[1]), z=float(ep[2])),
                depth_mm=depth_mm,
                min_distance_mm=min_distance_to_organ if min_distance_to_organ != float("inf") else -1,
                score=score,
            )
        )

    # Sort by score descending, take top 5
    scored_approaches.sort(key=lambda a: a.score, reverse=True)
    top_approaches = scored_approaches[:5]

    return OptimizeResponse(
        safe_directions=top_approaches,
        corridor_mesh_url=None,  # TODO: generate corridor mesh
    )
