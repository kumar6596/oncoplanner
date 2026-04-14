import { useState } from 'react';
import { useStore } from '../../stores/useStore';
import { NEEDLE_PRESETS, NEEDLE_CATEGORIES, type NeedlePreset } from '../../types/needles';

export function NeedlePresetSelector() {
  const selectedPreset = useStore((s) => s.selectedPreset);
  const setSelectedPreset = useStore((s) => s.setSelectedPreset);
  const setActiveTool = useStore((s) => s.setActiveTool);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const selectPreset = (preset: NeedlePreset) => {
    setSelectedPreset(preset);
    setActiveTool('needle');
  };

  return (
    <div className="space-y-1">
      <h4 className="text-xs text-gray-500 px-2">Select Needle/Device</h4>

      {/* Selected preset indicator */}
      {selectedPreset && (
        <div className="mx-2 p-2 bg-blue-900/30 border border-blue-700/50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedPreset.color }} />
              <span className="text-xs text-blue-300 font-medium">{selectedPreset.name}</span>
            </div>
            <button
              onClick={() => setSelectedPreset(null)}
              className="text-blue-500 hover:text-blue-300 text-xs"
            >
              x
            </button>
          </div>
          <div className="text-xs text-blue-400/60 mt-0.5">
            {selectedPreset.gauge} | {selectedPreset.length_mm}mm
          </div>
        </div>
      )}

      {/* Category accordion */}
      {NEEDLE_CATEGORIES.map((cat) => {
        const presets = NEEDLE_PRESETS.filter((p) => p.category === cat.id);
        const isExpanded = expandedCategory === cat.id;

        return (
          <div key={cat.id}>
            <button
              onClick={() => setExpandedCategory(isExpanded ? null : cat.id)}
              className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-gray-400 hover:bg-gray-800 rounded"
            >
              <span>{cat.icon}</span>
              <span className="font-medium">{cat.label}</span>
              <span className="text-gray-600 ml-auto">{presets.length}</span>
              <span className="text-gray-600">{isExpanded ? '▾' : '▸'}</span>
            </button>

            {isExpanded && (
              <div className="ml-2 space-y-0.5">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => selectPreset(preset)}
                    className={`w-full text-left px-2 py-1.5 rounded text-xs transition-colors ${
                      selectedPreset?.id === preset.id
                        ? 'bg-blue-900/40 text-blue-300 border border-blue-700/50'
                        : 'text-gray-400 hover:bg-gray-800 hover:text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: preset.color }}
                      />
                      <span>{preset.name}</span>
                    </div>
                    <div className="text-gray-600 ml-4 mt-0.5">
                      {preset.gauge} | {preset.length_mm}mm | {preset.description.slice(0, 40)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
