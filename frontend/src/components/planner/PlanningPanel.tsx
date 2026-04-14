import { useStore } from '../../stores/useStore';
import { NeedlePresetSelector } from './NeedlePresetSelector';

export function PlanningPanel() {
  const needles = useStore((s) => s.needles);
  const activeNeedleId = useStore((s) => s.activeNeedleId);
  const setActiveNeedleId = useStore((s) => s.setActiveNeedleId);
  const removeNeedle = useStore((s) => s.removeNeedle);
  const activeTool = useStore((s) => s.activeTool);
  const pendingEntry = useStore((s) => s.pendingEntry);
  const selectedPreset = useStore((s) => s.selectedPreset);

  const activeNeedle = needles.find((n) => n.id === activeNeedleId);

  return (
    <div className="p-3 space-y-4 text-sm">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
        Planning
      </h3>

      {/* Tool status */}
      {activeTool === 'needle' && (
        <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-3 text-sm">
          {pendingEntry ? (
            <span className="text-blue-300">
              Click on the <strong>target</strong> to complete needle placement
            </span>
          ) : (
            <span className="text-blue-300">
              Click on the <strong>entry point</strong> (skin surface)
            </span>
          )}
        </div>
      )}

      {/* Needle list */}
      {needles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs text-gray-500">Needles ({needles.length})</h4>
          {needles.map((needle) => (
            <div
              key={needle.id}
              onClick={() => setActiveNeedleId(needle.id)}
              className={`p-2 rounded-lg cursor-pointer border transition-colors ${
                needle.id === activeNeedleId
                  ? 'bg-gray-800 border-blue-600'
                  : 'bg-gray-900/50 border-gray-800 hover:border-gray-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: needle.color }}
                  />
                  <span className="text-sm text-gray-300">{needle.id}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeNeedle(needle.id);
                  }}
                  className="text-gray-600 hover:text-red-400 text-xs"
                  aria-label={`Remove ${needle.id}`}
                >
                  x
                </button>
              </div>
              {needle.presetName && (
                <div className="text-xs text-gray-600 mt-0.5">{needle.presetName} {needle.gauge && `(${needle.gauge})`}</div>
              )}
              <div className="mt-1 grid grid-cols-2 gap-x-2 text-xs text-gray-500">
                <span>Depth: {needle.depth_mm.toFixed(1)}mm</span>
                <span>Angle: {needle.angle_deg.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active needle details */}
      {activeNeedle && (
        <div className="border-t border-gray-800 pt-3 space-y-3">
          <h4 className="text-xs text-gray-500">Needle Details</h4>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Depth</span>
              <span className="text-gray-200 font-mono">
                {activeNeedle.depth_mm.toFixed(1)} mm
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Angle</span>
              <span className="text-gray-200 font-mono">
                {activeNeedle.angle_deg.toFixed(1)}&deg;
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Entry</span>
              <span className="text-gray-200 font-mono text-xs">
                ({activeNeedle.entry.x.toFixed(1)}, {activeNeedle.entry.y.toFixed(1)},{' '}
                {activeNeedle.entry.z.toFixed(1)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Target</span>
              <span className="text-gray-200 font-mono text-xs">
                ({activeNeedle.target.x.toFixed(1)}, {activeNeedle.target.y.toFixed(1)},{' '}
                {activeNeedle.target.z.toFixed(1)})
              </span>
            </div>
          </div>

          {/* Proximity alerts */}
          {activeNeedle.proximity.length > 0 && (
            <div className="space-y-1">
              <h4 className="text-xs text-gray-500">Proximity</h4>
              {activeNeedle.proximity.map((p) => (
                <div
                  key={p.organ}
                  className={`flex justify-between text-xs px-2 py-1 rounded ${
                    p.is_collision
                      ? 'bg-red-900/30 text-red-300'
                      : p.distance_mm < 10
                      ? 'bg-orange-900/30 text-orange-300'
                      : 'text-gray-400'
                  }`}
                >
                  <span className="capitalize">{p.organ.replace(/_/g, ' ')}</span>
                  <span className="font-mono">
                    {p.is_collision ? 'COLLISION' : `${p.distance_mm.toFixed(1)}mm`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Needle Preset Selector */}
      <div className="border-t border-gray-800 pt-3">
        <NeedlePresetSelector />
      </div>

      {needles.length === 0 && activeTool !== 'needle' && (
        <p className="text-gray-600 text-xs">
          Select a needle type above, then click on the image to place it.
        </p>
      )}
    </div>
  );
}
