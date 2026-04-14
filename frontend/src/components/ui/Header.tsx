import { useRef, useState } from 'react';
import { useStore } from '../../stores/useStore';

// Built-in demo models
const BUILTIN_MODELS = [
  { name: 'Demo: Pelvic Anatomy', id: 'demo-spheres' },
];

export function Header() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const setStructures = useStore((s) => s.setStructures);
  const setModelSource = useStore((s) => s.setModelSource);
  const setLoading = useStore((s) => s.setLoading);

  const loadDemoModel = () => {
    setStructures([
      { name: 'tumor', meshUrl: '', color: '#ef4444', visible: true },
      { name: 'bladder', meshUrl: '', color: '#3b82f6', visible: true },
      { name: 'rectum', meshUrl: '', color: '#f59e0b', visible: true },
      { name: 'skin', meshUrl: '', color: '#FFE0BD', visible: true },
    ]);
    setModelSource('builtin');
    setShowDropdown(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload-dicom', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Upload failed');
      }

      const data = await res.json();
      setStructures(
        (data.structures || []).map((s: any) => ({
          name: s.name,
          meshUrl: s.mesh_url,
          color: s.color,
          visible: true,
        }))
      );
      useStore.getState().setSessionId(data.session_id);
      // Store series info for SliceViewer
      (window as any).__oncoplanner_series = data.series || [];
      setModelSource('dicom');
    } catch (err: any) {
      useStore.getState().setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="flex items-center justify-between px-4 py-2 bg-gray-950 border-b border-gray-800">
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-bold text-white tracking-tight">
          OncoPlanner
        </h1>
        <span className="text-xs bg-blue-600/20 text-blue-400 px-2 py-0.5 rounded-full">
          MVP
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Upload DICOM */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 rounded text-sm bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700"
        >
          Upload DICOM (.zip)
        </button>

        {/* Built-in models */}
        <div className="relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="px-3 py-1.5 rounded text-sm bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700"
          >
            Load Model ▾
          </button>
          {showDropdown && (
            <>
              {/* Backdrop to close dropdown */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowDropdown(false)}
              />
              <div className="absolute right-0 top-full mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50 min-w-48">
                {BUILTIN_MODELS.map((model) => (
                  <button
                    key={model.id}
                    onClick={loadDemoModel}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 first:rounded-t-lg last:rounded-b-lg"
                  >
                    {model.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
