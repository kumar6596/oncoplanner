import { useStore } from '../../stores/useStore';
import type { ActiveTool } from '../../types';

const tools: { id: ActiveTool; label: string; shortcut: string; icon: string }[] = [
  { id: 'navigate', label: 'Navigate', shortcut: 'V', icon: '🔄' },
  { id: 'needle', label: 'Needle', shortcut: 'N', icon: '💉' },
  { id: 'measure', label: 'Measure', shortcut: 'M', icon: '📏' },
];

export function Toolbar() {
  const activeTool = useStore((s) => s.activeTool);
  const setActiveTool = useStore((s) => s.setActiveTool);
  const needles = useStore((s) => s.needles);
  const reset = useStore((s) => s.reset);

  return (
    <div className="flex items-center gap-1 px-4 py-2 bg-gray-900 border-t border-gray-800">
      {/* Tools */}
      <div className="flex items-center gap-1">
        {tools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors ${
              activeTool === tool.id
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
            }`}
            title={`${tool.label} (${tool.shortcut})`}
          >
            <span>{tool.icon}</span>
            <span>{tool.label}</span>
          </button>
        ))}
      </div>

      <div className="h-6 w-px bg-gray-700 mx-2" />

      {/* Actions */}
      <button
        onClick={reset}
        className="px-3 py-1.5 rounded text-sm bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
      >
        Reset
      </button>

      {/* Status */}
      <div className="ml-auto text-xs text-gray-600">
        {needles.length} needle{needles.length !== 1 ? 's' : ''} placed
      </div>
    </div>
  );
}
