import { create } from 'zustand';

export type WorkspaceTab =
  | 'overview'
  | 'projects'
  | 'intelligence'
  | 'tasks'
  | 'architecture'
  | 'prd'
  | 'stage'
  | 'code'
  | 'traceability'
  | 'testing'
  | 'risks'
  | 'decisions'
  | 'team'
  | 'integrations'
  | 'client_portal'
  | 'reports'
  | 'planning'
  | 'settings'
  | 'canvas';

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  email?: string;
}

export interface Band {
  id: string;
  name: string;
  slug: string;
  description?: string;
  joinCode: string;
  role?: string;
}

export interface CodeInspectionContext {
  type: 'commit' | 'pr';
  id: string;
  title: string;
  author?: string;
  files?: Array<{
    filename: string;
    patch?: string;
    status: string;
    additions?: number;
    deletions?: number;
  }>;
}

interface WorkspaceState {
  user: User | null;
  bands: Band[];
  activeBand: Band | null;
  isHomeView: boolean;
  activeDmUser: User | null;
  activeTab: WorkspaceTab;
  activeFilePath: string | null;
  isRightPanelOpen: boolean;
  isLeftExplorerOpen: boolean;
  isMobileNavOpen: boolean;
  theme: 'light' | 'dark';
  activeChannelId: string | null;
  inspectionContext: CodeInspectionContext | null;

  setUser: (user: User | null) => void;
  setBands: (bands: Band[]) => void;
  setActiveBand: (band: Band | null) => void;
  setIsHomeView: (isHome: boolean) => void;
  setActiveDmUser: (user: User | null) => void;
  setActiveTab: (tab: WorkspaceTab) => void;
  setActiveFilePath: (path: string | null) => void;
  toggleRightPanel: () => void;
  toggleLeftExplorer: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setActiveChannelId: (id: string | null) => void;
  setInspectionContext: (ctx: CodeInspectionContext | null) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  user: null,
  bands: [],
  activeBand: null,
  isHomeView: false,
  activeDmUser: null,
  activeTab: 'overview',
  activeFilePath: null,
  isRightPanelOpen: false,
  isLeftExplorerOpen: true,
  isMobileNavOpen: false,
  theme: 'light',
  activeChannelId: null,
  inspectionContext: null,

  setUser: (user) => set({ user }),
  setBands: (bands) => set({ bands }),
  setActiveBand: (activeBand) =>
    set({
      activeBand,
      isHomeView: false,
    }),
  setIsHomeView: (isHomeView) =>
    set({
      isHomeView,
    }),
  setActiveDmUser: (activeDmUser) => set({ activeDmUser }),
  setActiveTab: (activeTab) => set({ activeTab, isHomeView: false }),
  setActiveFilePath: (activeFilePath) => set({ activeFilePath, activeTab: 'code', isHomeView: false }),
  toggleRightPanel: () => set((state) => ({ isRightPanelOpen: !state.isRightPanelOpen })),
  toggleLeftExplorer: () => set((state) => ({ isLeftExplorerOpen: !state.isLeftExplorerOpen })),
  setMobileNavOpen: (isMobileNavOpen) => set({ isMobileNavOpen }),
  setTheme: (theme) => set({ theme }),
  setActiveChannelId: (activeChannelId) => set({ activeChannelId }),
  setInspectionContext: (inspectionContext) => set({ inspectionContext }),
}));
