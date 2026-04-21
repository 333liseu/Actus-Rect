import { create } from 'zustand';

interface Case {
  id: string;
  processNumber: string;
  plaintiff: string;
  defendant: string;
  currentPhase: number;
  status: string;
  type?: string;
  caseClass?: string;
  court?: string;
  updatedAt: string;
}

interface AppState {
  cases: Case[];
  activeCase: Case | null;
  sidebarOpen: boolean;
  setCases: (cases: Case[]) => void;
  setActiveCase: (caseData: Case | null) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  cases: [],
  activeCase: null,
  sidebarOpen: true,
  setCases: (cases) => set({ cases }),
  setActiveCase: (activeCase) => set({ activeCase }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
