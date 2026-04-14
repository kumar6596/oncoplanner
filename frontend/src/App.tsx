import { useEffect } from 'react';
import { Header } from './components/ui/Header';
import { Disclaimer } from './components/ui/Disclaimer';
import { Toolbar } from './components/ui/Toolbar';
import { StructureList } from './components/viewer/StructureList';
import { AnatomyViewer } from './components/viewer/AnatomyViewer';
import { SliceViewer } from './components/viewer/SliceViewer';
import { PlanningPanel } from './components/planner/PlanningPanel';
import { useStore } from './stores/useStore';
import './index.css';

function App() {
  const sessionId = useStore((s) => s.sessionId);
  const isLoading = useStore((s) => s.isLoading);
  const error = useStore((s) => s.error);
  const setError = useStore((s) => s.setError);
  const setActiveTool = useStore((s) => s.setActiveTool);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      switch (e.key.toLowerCase()) {
        case 'v':
          setActiveTool('navigate');
          break;
        case 'n':
          setActiveTool('needle');
          break;
        case 'm':
          setActiveTool('measure');
          break;
        case 'escape':
          setActiveTool('navigate');
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTool]);

  return (
    <div className="flex flex-col w-full h-full">
      <Disclaimer />
      <Header />

      {/* Error toast */}
      {error && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-red-900/90 border border-red-700 text-red-200 px-4 py-2 rounded-lg shadow-xl flex items-center gap-3 text-sm">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200">
            x
          </button>
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/50 z-40 flex items-center justify-center">
          <div className="bg-gray-900 rounded-xl p-6 shadow-2xl flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-300 text-sm">Processing...</span>
          </div>
        </div>
      )}

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar: structure list */}
        <aside className="w-48 bg-gray-950 border-r border-gray-800 overflow-y-auto flex-shrink-0">
          <StructureList />
        </aside>

        {/* Center area */}
        <main className="flex-1 flex relative">
          {/* Left: 3D viewer */}
          <div className={sessionId ? 'w-1/2 border-r border-gray-800' : 'w-full'}>
            <AnatomyViewer />
          </div>
          {/* Right: Slice viewer (full height, when DICOM loaded) */}
          {sessionId && (
            <div className="w-1/2">
              <SliceViewer />
            </div>
          )}
        </main>

        {/* Right panel: planning controls */}
        <aside className="w-64 bg-gray-950 border-l border-gray-800 overflow-y-auto flex-shrink-0">
          <PlanningPanel />
        </aside>
      </div>

      {/* Bottom toolbar */}
      <Toolbar />
    </div>
  );
}

export default App;
