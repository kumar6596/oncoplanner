"""DICOM loading, de-identification, and volume construction."""

from pathlib import Path

import numpy as np
import pydicom
import SimpleITK as sitk


def _find_dicom_files(dicom_dir: Path) -> list[Path]:
    """Recursively find all DICOM files in directory."""
    dcm_files = []
    for ext in ("*.dcm", "*.DCM", "*.ima", "*.IMA"):
        dcm_files.extend(dicom_dir.rglob(ext))

    if not dcm_files:
        for f in dicom_dir.rglob("*"):
            if f.is_file() and f.name != ".DS_Store" and not f.name.startswith("._"):
                try:
                    pydicom.dcmread(f, stop_before_pixels=True, force=True)
                    dcm_files.append(f)
                except Exception:
                    continue
    return dcm_files


def _deidentify_file(filepath: Path) -> None:
    """Strip PHI from a single DICOM file."""
    phi_tags = [
        "PatientName", "PatientID", "PatientBirthDate",
        "PatientSex", "PatientAge", "InstitutionName",
        "InstitutionAddress", "ReferringPhysicianName",
        "PerformingPhysicianName", "StudyDescription",
        "AccessionNumber",
    ]
    try:
        ds = pydicom.dcmread(filepath, force=True)
        for tag in phi_tags:
            if hasattr(ds, tag):
                setattr(ds, tag, "ANONYMIZED")
        ds.save_as(filepath)
    except Exception:
        pass


def discover_series(dicom_dir: Path) -> list[dict]:
    """Discover all DICOM series in directory tree.

    Returns list of dicts with: series_id, description, directory, num_slices
    """
    series_list = []
    seen_dirs = set()

    for f in dicom_dir.rglob("*"):
        if not f.is_file() or f.name.startswith("._") or f.name == ".DS_Store":
            continue
        parent = f.parent
        if parent in seen_dirs:
            continue

        try:
            reader = sitk.ImageSeriesReader()
            series_ids = reader.GetGDCMSeriesIDs(str(parent))
            if series_ids:
                seen_dirs.add(parent)
                for sid in series_ids:
                    file_names = reader.GetGDCMSeriesFileNames(str(parent), sid)
                    if len(file_names) < 3:
                        continue

                    # Read description from first file
                    try:
                        ds = pydicom.dcmread(file_names[0], stop_before_pixels=True, force=True)
                        desc = getattr(ds, "SeriesDescription", "")
                        modality = getattr(ds, "Modality", "")
                    except Exception:
                        desc = ""
                        modality = ""

                    # Build a human-readable label from the folder name
                    folder_name = parent.name
                    label = desc if desc else folder_name
                    if modality:
                        label = f"{modality}: {label}"

                    series_list.append({
                        "series_id": sid,
                        "label": label,
                        "directory": str(parent),
                        "num_slices": len(file_names),
                    })
        except Exception:
            continue

    # Sort by slice count (most slices first)
    series_list.sort(key=lambda s: s["num_slices"], reverse=True)
    return series_list


def load_series(directory: str, series_id: str) -> tuple[np.ndarray, tuple[float, ...], tuple[float, ...]]:
    """Load a specific DICOM series by directory and series ID.

    Returns: (volume, spacing, origin)
    """
    reader = sitk.ImageSeriesReader()
    file_names = reader.GetGDCMSeriesFileNames(directory, series_id)
    if not file_names:
        raise ValueError(f"Series {series_id} not found in {directory}")

    reader.SetFileNames(file_names)
    image = reader.Execute()

    volume = sitk.GetArrayFromImage(image)
    spacing = image.GetSpacing()
    origin = image.GetOrigin()

    return volume, spacing, origin


def load_and_deidentify_dicom(
    dicom_dir: Path,
) -> tuple[np.ndarray, tuple[float, ...], tuple[float, ...], list[dict]]:
    """Load DICOM, return volume of first series + list of all available series.

    Returns: (volume, spacing, origin, series_list)
    """
    series_list = discover_series(dicom_dir)

    if not series_list:
        raise ValueError("No DICOM series found in uploaded archive")

    # Load the first (largest) series
    first = series_list[0]
    volume, spacing, origin = load_series(first["directory"], first["series_id"])

    # De-identify after reading
    all_dcm_files = _find_dicom_files(dicom_dir)
    for f in all_dcm_files:
        _deidentify_file(f)

    return volume, spacing, origin, series_list
