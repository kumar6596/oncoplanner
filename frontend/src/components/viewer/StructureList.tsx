import { useStore } from '../../stores/useStore';

export function StructureList() {
  const structures = useStore((s) => s.structures);
  const toggleVisibility = useStore((s) => s.toggleStructureVisibility);

  if (structures.length === 0) {
    return (
      <div className="p-4 text-gray-500 text-sm">
        No anatomy loaded. Upload DICOM or select a built-in model.
      </div>
    );
  }

  return (
    <div className="p-2 space-y-1">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">
        Structures
      </h3>
      {structures.map((structure) => (
        <label
          key={structure.name}
          className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-800 cursor-pointer"
        >
          <input
            type="checkbox"
            checked={structure.visible}
            onChange={() => toggleVisibility(structure.name)}
            className="rounded border-gray-600"
          />
          <span
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: structure.color }}
          />
          <span className="text-sm text-gray-300 capitalize">
            {structure.name.replace(/_/g, ' ')}
          </span>
        </label>
      ))}
    </div>
  );
}
