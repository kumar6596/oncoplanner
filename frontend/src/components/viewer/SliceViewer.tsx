import { useState, useEffect, useRef, useCallback } from 'react';
import { useStore } from '../../stores/useStore';

type Axis = 'axial' | 'sagittal' | 'coronal';

interface SeriesInfo {
  series_id: string;
  label: string;
  num_slices: number;
}

interface SliceInfo {
  shape: { axial: number; coronal: number; sagittal: number };
}

export function SliceViewer() {
  const sessionId = useStore((s) => s.sessionId);
  const activeTool = useStore((s) => s.activeTool);
  const pendingEntry = useStore((s) => s.pendingEntry);
  const setPendingEntry = useStore((s) => s.setPendingEntry);
  const addNeedle = useStore((s) => s.addNeedle);
  const needles = useStore((s) => s.needles);
  const selectedPreset = useStore((s) => s.selectedPreset);

  const [axis, setAxis] = useState<Axis>('axial');
  const [index, setIndex] = useState(0);
  const [maxIndex, setMaxIndex] = useState(100);
  const [sliceInfo, setSliceInfo] = useState<SliceInfo | null>(null);
  const [series, setSeries] = useState<SeriesInfo[]>([]);
  const [activeSeriesIdx, setActiveSeriesIdx] = useState(0);
  const [activeSeries, setActiveSeries] = useState('');
  const [switching, setSwitching] = useState(false);

  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch volume info
  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/slices/${sessionId}/info`)
      .then((r) => r.json())
      .then((info: SliceInfo) => {
        setSliceInfo(info);
        const max = info.shape[axis] - 1;
        setMaxIndex(max);
        setIndex(Math.floor(max / 2));
      })
      .catch(() => {});
  }, [sessionId, activeSeries]);

  useEffect(() => {
    const stored = (window as any).__oncoplanner_series;
    if (stored) {
      setSeries(stored);
      setActiveSeries(stored[0]?.label || '');
    }
  }, [sessionId]);

  useEffect(() => {
    if (!sliceInfo) return;
    const max = sliceInfo.shape[axis] - 1;
    setMaxIndex(max);
    setIndex(Math.floor(max / 2));
  }, [axis, sliceInfo]);

  // Draw needle overlays on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !sliceInfo || needles.length === 0) {
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const rect = img.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect) return;

    canvas.width = containerRect.width;
    canvas.height = containerRect.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Image offset within container
    const imgOffX = rect.left - containerRect.left;
    const imgOffY = rect.top - containerRect.top;
    const imgW = rect.width;
    const imgH = rect.height;

    const shape = sliceInfo.shape;

    for (const needle of needles) {
      // Convert needle entry/target to image pixel coordinates for current axis/slice
      let entryPx: [number, number] | null = null;
      let targetPx: [number, number] | null = null;

      if (axis === 'axial') {
        // Show if needle crosses this axial slice (z = index)
        const ez = needle.entry.z;
        const tz = needle.target.z;
        const minZ = Math.min(ez, tz);
        const maxZ = Math.max(ez, tz);
        if (index >= minZ - 3 && index <= maxZ + 3) {
          entryPx = [
            imgOffX + (needle.entry.x / shape.sagittal) * imgW,
            imgOffY + (needle.entry.y / shape.coronal) * imgH,
          ];
          targetPx = [
            imgOffX + (needle.target.x / shape.sagittal) * imgW,
            imgOffY + (needle.target.y / shape.coronal) * imgH,
          ];
        }
      } else if (axis === 'sagittal') {
        const ex = needle.entry.x;
        const tx = needle.target.x;
        if (index >= Math.min(ex, tx) - 3 && index <= Math.max(ex, tx) + 3) {
          entryPx = [
            imgOffX + (needle.entry.y / shape.coronal) * imgW,
            imgOffY + (needle.entry.z / shape.axial) * imgH,
          ];
          targetPx = [
            imgOffX + (needle.target.y / shape.coronal) * imgW,
            imgOffY + (needle.target.z / shape.axial) * imgH,
          ];
        }
      } else {
        // coronal
        const ey = needle.entry.y;
        const ty = needle.target.y;
        if (index >= Math.min(ey, ty) - 3 && index <= Math.max(ey, ty) + 3) {
          entryPx = [
            imgOffX + (needle.entry.x / shape.sagittal) * imgW,
            imgOffY + (needle.entry.z / shape.axial) * imgH,
          ];
          targetPx = [
            imgOffX + (needle.target.x / shape.sagittal) * imgW,
            imgOffY + (needle.target.z / shape.axial) * imgH,
          ];
        }
      }

      if (entryPx && targetPx) {
        // Draw needle line
        ctx.beginPath();
        ctx.moveTo(entryPx[0], entryPx[1]);
        ctx.lineTo(targetPx[0], targetPx[1]);
        ctx.strokeStyle = needle.color;
        ctx.lineWidth = needle.diameter_mm ? Math.max(2, needle.diameter_mm) : 2;
        ctx.setLineDash([]);
        ctx.stroke();

        // Draw entry point (green circle)
        ctx.beginPath();
        ctx.arc(entryPx[0], entryPx[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#22c55e';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Draw target point (red circle)
        ctx.beginPath();
        ctx.arc(targetPx[0], targetPx[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Label
        ctx.font = '10px system-ui';
        ctx.fillStyle = needle.color;
        ctx.fillText(
          needle.presetName || needle.id,
          entryPx[0] + 8,
          entryPx[1] - 4
        );
      }
    }

    // Draw pending entry point
    if (pendingEntry && activeTool === 'needle') {
      let px: [number, number] | null = null;
      if (axis === 'axial') {
        px = [
          imgOffX + (pendingEntry.x / shape.sagittal) * imgW,
          imgOffY + (pendingEntry.y / shape.coronal) * imgH,
        ];
      } else if (axis === 'sagittal') {
        px = [
          imgOffX + (pendingEntry.y / shape.coronal) * imgW,
          imgOffY + (pendingEntry.z / shape.axial) * imgH,
        ];
      } else {
        px = [
          imgOffX + (pendingEntry.x / shape.sagittal) * imgW,
          imgOffY + (pendingEntry.z / shape.axial) * imgH,
        ];
      }
      if (px) {
        ctx.beginPath();
        ctx.arc(px[0], px[1], 6, 0, Math.PI * 2);
        ctx.fillStyle = '#3b82f6';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pulsing ring
        ctx.beginPath();
        ctx.arc(px[0], px[1], 10, 0, Math.PI * 2);
        ctx.strokeStyle = '#3b82f680';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }, [needles, pendingEntry, activeTool, axis, index, sliceInfo]);

  // Switch series
  const switchSeries = async (idx: number) => {
    if (!sessionId || switching) return;
    setSwitching(true);
    try {
      const res = await fetch(`/api/switch-series/${sessionId}?series_index=${idx}`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setActiveSeriesIdx(idx);
        setActiveSeries(data.active_series);
        if (data.shape) {
          setSliceInfo({ shape: data.shape });
        }
      }
    } finally {
      setSwitching(false);
    }
  };

  // Handle click on slice for needle placement
  const handleSliceClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (activeTool !== 'needle' || !sliceInfo || !imgRef.current) return;

      const img = imgRef.current;
      const rect = img.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;

      if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return;

      const shape = sliceInfo.shape;
      let point = { x: 0, y: 0, z: 0 };

      if (axis === 'axial') {
        point = { x: relX * shape.sagittal, y: relY * shape.coronal, z: index };
      } else if (axis === 'sagittal') {
        point = { x: index, y: relX * shape.coronal, z: relY * shape.axial };
      } else {
        point = { x: relX * shape.sagittal, y: index, z: relY * shape.axial };
      }

      if (!pendingEntry) {
        setPendingEntry(point);
      } else {
        const entry = pendingEntry;
        const dx = point.x - entry.x;
        const dy = point.y - entry.y;
        const dz = point.z - entry.z;
        const depth = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const angle = depth > 0 ? Math.acos(Math.abs(dz) / depth) * (180 / Math.PI) : 0;

        addNeedle({
          id: `needle-${Date.now()}`,
          entry,
          target: point,
          depth_mm: Math.round(depth * 10) / 10,
          angle_deg: Math.round(angle * 10) / 10,
          proximity: [],
          color: selectedPreset?.color || ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'][needles.length % 4],
          presetName: selectedPreset?.name,
          gauge: selectedPreset?.gauge,
          diameter_mm: selectedPreset?.diameter_mm,
        });
      }
    },
    [activeTool, axis, index, sliceInfo, pendingEntry, setPendingEntry, addNeedle, needles.length, selectedPreset]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      setIndex((prev) => Math.max(0, Math.min(maxIndex, prev + (e.deltaY > 0 ? 1 : -1))));
    },
    [maxIndex]
  );

  if (!sessionId) return null;

  // Build needle data for server-side artifact rendering
  const needleParam = needles.length > 0
    ? `&needles=${encodeURIComponent(JSON.stringify(needles.map(n => ({
        entry: n.entry,
        target: n.target,
        diameter_mm: n.diameter_mm || 1.5,
      }))))}`
    : '';
  const imgSrc = `/api/slices/${sessionId}?axis=${axis}&index=${index}&_t=${activeSeries}${needleParam}`;

  return (
    <div className="flex flex-col h-full bg-black">
      {/* Top bar */}
      <div className="flex items-center gap-2 p-1.5 bg-gray-900 border-b border-gray-800">
        {series.length > 1 && (
          <select
            value={activeSeriesIdx}
            onChange={(e) => switchSeries(Number(e.target.value))}
            disabled={switching}
            className="bg-gray-800 text-gray-300 text-xs rounded px-2 py-1 border border-gray-700 max-w-56"
          >
            {series.map((s, i) => (
              <option key={i} value={i}>
                {s.label} ({s.num_slices})
              </option>
            ))}
          </select>
        )}

        {switching && <span className="text-xs text-blue-400 animate-pulse">Loading...</span>}

        <div className="flex gap-1 ml-auto">
          {(['axial', 'sagittal', 'coronal'] as Axis[]).map((a) => (
            <button
              key={a}
              onClick={() => setAxis(a)}
              className={`px-2 py-0.5 rounded text-xs capitalize ${
                axis === a ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              {a}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-500 pr-1 tabular-nums">
          {index + 1}/{maxIndex + 1}
        </span>
      </div>

      {/* Slice image + needle overlay canvas */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-hidden bg-black relative"
        onWheel={handleWheel}
        onClick={handleSliceClick}
      >
        <img
          ref={imgRef}
          src={imgSrc}
          alt={`${axis} slice ${index}`}
          className={`max-w-full max-h-full object-contain ${
            activeTool === 'needle' ? 'cursor-crosshair' : ''
          }`}
          draggable={false}
        />
        {/* Overlay canvas for needle drawing */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 pointer-events-none"
        />

        {activeTool === 'needle' && (
          <div className="absolute top-2 left-2 bg-blue-900/80 text-blue-300 text-xs px-2 py-1 rounded">
            {pendingEntry ? 'Click target point' : 'Click entry point'}
            {selectedPreset && <span className="text-blue-400/60 ml-1">({selectedPreset.name})</span>}
          </div>
        )}
      </div>

      {/* Slider */}
      <div className="px-2 py-1.5 bg-gray-900 flex items-center gap-2">
        <span className="text-xs text-gray-500 w-8 tabular-nums">{index}</span>
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
          className="flex-1 h-1.5 accent-blue-500 cursor-pointer"
        />
        <span className="text-xs text-gray-500 w-8 text-right tabular-nums">{maxIndex}</span>
      </div>
    </div>
  );
}
