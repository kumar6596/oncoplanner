import { create } from 'zustand';
import type { Structure, Needle, ActiveTool, ModelSource, Point3D } from '../types';
import type { NeedlePreset } from '../types/needles';

interface OncoStore {
  // Session
  sessionId: string | null;
  isLoading: boolean;
  error: string | null;

  // Anatomy
  structures: Structure[];
  modelSource: ModelSource;

  // Planning
  needles: Needle[];
  activeNeedleId: string | null;
  activeTool: ActiveTool;
  pendingEntry: Point3D | null;
  selectedPreset: NeedlePreset | null;

  // Actions
  setSessionId: (id: string | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  setStructures: (structures: Structure[]) => void;
  toggleStructureVisibility: (name: string) => void;
  setModelSource: (source: ModelSource) => void;

  setActiveTool: (tool: ActiveTool) => void;
  setPendingEntry: (point: Point3D | null) => void;
  setSelectedPreset: (preset: NeedlePreset | null) => void;

  addNeedle: (needle: Needle) => void;
  updateNeedle: (id: string, updates: Partial<Needle>) => void;
  removeNeedle: (id: string) => void;
  setActiveNeedleId: (id: string | null) => void;

  reset: () => void;
}

const initialState = {
  sessionId: null,
  isLoading: false,
  error: null,
  structures: [],
  modelSource: 'none' as ModelSource,
  needles: [],
  activeNeedleId: null,
  activeTool: 'navigate' as ActiveTool,
  pendingEntry: null,
  selectedPreset: null as NeedlePreset | null,
};

export const useStore = create<OncoStore>((set) => ({
  ...initialState,

  setSessionId: (id) => set({ sessionId: id }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),

  setStructures: (structures) => set({ structures }),
  toggleStructureVisibility: (name) =>
    set((state) => ({
      structures: state.structures.map((s) =>
        s.name === name ? { ...s, visible: !s.visible } : s
      ),
    })),
  setModelSource: (source) => set({ modelSource: source }),

  setActiveTool: (tool) => set({ activeTool: tool, pendingEntry: null }),
  setPendingEntry: (point) => set({ pendingEntry: point }),
  setSelectedPreset: (preset) => set({ selectedPreset: preset }),

  addNeedle: (needle) =>
    set((state) => ({
      needles: [...state.needles, needle],
      activeNeedleId: needle.id,
      pendingEntry: null,
    })),
  updateNeedle: (id, updates) =>
    set((state) => ({
      needles: state.needles.map((n) =>
        n.id === id ? { ...n, ...updates } : n
      ),
    })),
  removeNeedle: (id) =>
    set((state) => ({
      needles: state.needles.filter((n) => n.id !== id),
      activeNeedleId: state.activeNeedleId === id ? null : state.activeNeedleId,
    })),
  setActiveNeedleId: (id) => set({ activeNeedleId: id }),

  reset: () => set(initialState),
}));
