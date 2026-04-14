export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface Structure {
  name: string;
  meshUrl: string;
  color: string;
  visible: boolean;
}

export interface Needle {
  id: string;
  entry: Point3D;
  target: Point3D;
  depth_mm: number;
  angle_deg: number;
  proximity: ProximityResult[];
  color: string;
  presetName?: string;
  gauge?: string;
  diameter_mm?: number;
}

export interface ProximityResult {
  organ: string;
  distance_mm: number;
  is_collision: boolean;
}

export type ActiveTool = 'navigate' | 'needle' | 'measure';
export type ModelSource = 'none' | 'builtin' | 'dicom' | 'imported';
