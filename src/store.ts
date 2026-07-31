import { create } from "zustand";
import { api, type CaseRecord, type SystemStatus } from "./api/client";

interface Toast {
  id: string;
  tone: "info" | "success" | "warning" | "error";
  title: string;
  message?: string;
}

export interface Piece {
  id: string;
  tipo: string;
  kind: string;
  parte: string;
  pages: string;
  pageStart: number;
  pageEnd: number;
  totalPages: number;
  confianca: number;
  status: string;
  icon: string;
  color: string;
  date: string;
  relevant: boolean;
  readStatus: string;
}

interface AppState {
  cases: CaseRecord[];
  activeCase: CaseRecord | null;
  status: SystemStatus | null;
  loadingCases: boolean;
  toasts: Toast[];
  pieces: Piece[];
  activePieceId: string | null;

  setCases: (cases: CaseRecord[]) => void;
  setActiveCase: (c: CaseRecord | null) => void;
  setStatus: (s: SystemStatus) => void;
  setPieces: (pieces: Piece[]) => void;
  setActivePieceId: (id: string | null) => void;

  refreshCases: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  loadCase: (id: string) => Promise<CaseRecord | null>;

  pushToast: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  cases: [],
  activeCase: null,
  status: null,
  loadingCases: false,
  toasts: [],
  pieces: [],
  activePieceId: null,

  setCases: (cases) => set({ cases }),
  setActiveCase: (activeCase) => set({ activeCase }),
  setStatus: (status) => set({ status }),
  setPieces: (pieces) => set({ pieces }),
  setActivePieceId: (activePieceId) => set({ activePieceId }),

  refreshCases: async () => {
    set({ loadingCases: true });
    try {
      const list = await api.listCases();
      set({ cases: list });
    } catch (err) {
      console.error("[store] refreshCases failed", err);
    } finally {
      set({ loadingCases: false });
    }
  },

  refreshStatus: async () => {
    try {
      const s = await api.systemStatus();
      set({ status: s });
    } catch (err) {
      console.warn("[store] status failed", err);
    }
  },

  loadCase: async (id: string) => {
    try {
      const c = await api.getCase(id);
      set({ activeCase: c });
      return c;
    } catch (err) {
      console.error("[store] loadCase failed", err);
      get().pushToast({
        tone: "error",
        title: "Caso não encontrado",
        message: "Volte ao painel e selecione outro processo.",
      });
      return null;
    }
  },

  pushToast: (toast) => {
    const id = crypto.randomUUID();
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 5500);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
