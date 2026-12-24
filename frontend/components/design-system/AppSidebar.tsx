'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  FileBarChart2,
  FileCode,
  FileText,
  FlaskConical,
  Folder,
  FolderKanban,
  FolderOpen,
  GitBranch,
  Home,
  KeyRound,
  Link2,
  Network,
  Paintbrush,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Plus,
  RefreshCw,
  Scale,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useWorkspaceStore, WorkspaceTab } from '../../lib/store';
import { api } from '../../lib/api';
import { WedaySparkLogo } from '../ui/weday-illustrations';
import { Tooltip } from './feedback';
import { UserAvatar } from './avatars';
import { PrimaryButton, SecondaryButton } from './buttons';

interface NavItem {
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'NAVIGATION',
    items: [
      { id: 'overview', label: 'Home', icon: Home },
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'tasks', label: 'Task Board', icon: CheckSquare },
      { id: 'intelligence', label: 'AI Hub', icon: Cpu },
    ],
  },
  {
    title: 'ENGINEERING',
    items: [
      { id: 'architecture', label: 'Architecture', icon: Network },
      { id: 'prd', label: 'PRD', icon: FileText },
      { id: 'stage', label: 'Stage', icon: Paintbrush },
      { id: 'canvas', label: 'Flow Canvas', icon: PenTool },
      { id: 'traceability', label: 'Traceability', icon: GitBranch },
      { id: 'code', label: 'Code Intelligence', icon: Code2 },
      { id: 'testing', label: 'Testing', icon: FlaskConical },
      { id: 'risks', label: 'Risks', icon: ShieldAlert },
      { id: 'decisions', label: 'Decisions', icon: Scale },
    ],
  },
  {
    title: 'COLLABORATION',
    items: [
      { id: 'team', label: 'Crew / Team', icon: Users },
      { id: 'integrations', label: 'Integrations', icon: Link2 },
      { id: 'client_portal', label: 'Client Portal', icon: ExternalLink },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      { id: 'reports', label: 'Reports', icon: FileBarChart2 },
      { id: 'planning', label: 'Weekly Planning', icon: CalendarClock },
    ],
  },
];

interface FileNode {
  name: string;
  path: string;
  type: 'folder' | 'file';
  children?: FileNode[];
}

function buildTreeFromGitItems(items: Array<{ path: string; type: 'blob' | 'tree' }>): FileNode[] {
  const root: { [key: string]: any } = {};
  for (const item of items) {
    if (!item.path || item.path.startsWith('.git/')) continue;
    const parts = item.path.split('/');
    let current = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const currentPath = parts.slice(0, i + 1).join('/');
      if (!current[part]) {
        current[part] = {
          name: part,
          path: currentPath,
          type: isLast && item.type === 'blob' ? 'file' : 'folder',
          childrenMap: {},
        };
      }
      current = current[part].childrenMap;
    }
  }
  function mapToArray(obj: any): FileNode[] {
    return Object.values(obj)
      .map((node: any) => ({
        name: node.name,
        path: node.path,
        type: node.type,
        ...(node.type === 'folder' ? { children: mapToArray(node.childrenMap) } : {}),
      }))
      .sort((a: FileNode, b: FileNode) =>
        a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1,
      );
  }
  return mapToArray(root);
}

/**
 * Single fixed Cloud-Lavender left sidebar consolidating workspace switcher,
 * grouped 18-module navigation, collapse tooltips, mobile drawer, and git explorer.
 */
export default function AppSidebar() {
  const {
    user,
    bands,
    setBands,
    activeBand,
    setActiveBand,
    activeTab,
    setActiveTab,
    activeFilePath,
    setActiveFilePath,
    isLeftExplorerOpen,
    toggleLeftExplorer,
    isMobileNavOpen,
    setMobileNavOpen,
  } = useWorkspaceStore();

  const collapsed = !isLeftExplorerOpen;

  const [repoTree, setRepoTree] = useState<FileNode[]>([]);
  const [connectedRepo, setConnectedRepo] = useState<any | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState(false);

  const [isBandMenuOpen, setIsBandMenuOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [newBandName, setNewBandName] = useState('');
  const [newBandDesc, setNewBandDesc] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeBand) return;
    loadRepoTree();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadRepoTree() {
    if (!activeBand) return;
    try {
      const repoData = await api.get(`/github/bands/${activeBand.id}/repository`).catch(() => null);
      if (repoData) {
        setConnectedRepo(repoData);
        const treeData = await api
          .get(`/github/bands/${activeBand.id}/tree?ref=${repoData.defaultBranch || 'main'}`)
          .catch(() => null);
        if (treeData && Array.isArray(treeData.tree)) {
          setRepoTree(buildTreeFromGitItems(treeData.tree));
        }
      } else {
        setConnectedRepo(null);
        setRepoTree([]);
      }
    } catch {
      setConnectedRepo(null);
      setRepoTree([]);
    }
  }

  async function handleCreateBand(e: React.FormEvent) {
    e.preventDefault();
    if (!newBandName.trim() || busy) return;
    setBusy(true);
    setModalError(null);
    try {
      const created = await api.post('/bands', {
        name: newBandName.trim(),
        description: newBandDesc.trim() || undefined,
      });
      setBands([created, ...bands]);
      setActiveBand(created);
      setIsCreateModalOpen(false);
      setNewBandName('');
      setNewBandDesc('');
    } catch (err: any) {
      setModalError(err.message || 'Failed to create project');
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinBand(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCodeInput.trim() || busy) return;
    setBusy(true);
    setModalError(null);
    try {
      await api.post('/bands/join', { joinCode: joinCodeInput.trim().toUpperCase() });
      const refreshed = await api.get('/bands/my');
      setBands(refreshed || []);
      setIsJoinModalOpen(false);
      setJoinCodeInput('');
    } catch (err: any) {
      setModalError(err.message || 'Failed to join project');
    } finally {
      setBusy(false);
    }
  }

  function copyJoinCode() {
    if (!activeBand?.joinCode) return;
    navigator.clipboard.writeText(activeBand.joinCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  function renderTree(nodes: FileNode[], depth = 0) {
    return nodes.slice(0, 40).map((node) => {
      const isExpanded = Boolean(expandedFolders[node.path]);
      const isSelected = activeFilePath === node.path && activeTab === 'code';
      if (node.type === 'folder') {
        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() =>
                setExpandedFolders((prev) => ({ ...prev, [node.path]: !prev[node.path] }))
              }
              style={{ paddingLeft: `${8 + depth * 12}px` }}
              className="w-full py-1 pr-2 rounded-[8px] flex items-center gap-1.5 text-[11px] text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
            >
              {isExpanded ? <ChevronDown className="w-3 h-3 shrink-0" /> : <ChevronRight className="w-3 h-3 shrink-0" />}
              {isExpanded ? <FolderOpen className="w-3.5 h-3.5 text-[#6C5CE7] shrink-0" /> : <Folder className="w-3.5 h-3.5 text-[#737487] shrink-0" />}
              <span className="truncate">{node.name}</span>
            </button>
            {isExpanded && node.children && renderTree(node.children, depth + 1)}
          </div>
        );
      }
      return (
        <button
          key={node.path}
          type="button"
          onClick={() => {
            setActiveFilePath(node.path);
            setMobileNavOpen(false);
          }}
          style={{ paddingLeft: `${20 + depth * 12}px` }}
          className={`w-full py-1 pr-2 rounded-[8px] flex items-center gap-1.5 text-[11px] font-mono ${
            isSelected
              ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold'
              : 'text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]'
          }`}
        >
          <FileCode className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{node.name}</span>
        </button>
      );
    });
  }

  const sidebarContent = (isMobile = false) => {
    const isMini = collapsed && !isMobile;
    return (
      <aside
        className={`${
          isMini ? 'w-[68px]' : 'w-[228px]'
        } h-full bg-white border-r border-[#E8E8F0] flex flex-col shrink-0 select-none transition-[width] duration-200`}
      >
        {/* Top Brand + Collapse Control */}
        <div className="h-14 px-3.5 border-b border-[#E8E8F0] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('overview');
              setMobileNavOpen(false);
            }}
            className="flex items-center gap-2.5 min-w-0"
          >
            <WedaySparkLogo className="w-8 h-8 shrink-0" />
            {!isMini && (
              <span className="font-bold text-base tracking-tight text-[#191927]">WEday</span>
            )}
          </button>

          {!isMobile ? (
            <button
              type="button"
              onClick={toggleLeftExplorer}
              title={isMini ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isMini ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-[8px] text-[#737487] hover:text-[#6C5CE7] hover:bg-[#F4F1FF]"
            >
              {isMini ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close navigation drawer"
              className="p-1.5 rounded-[8px] text-[#737487] hover:text-[#191927]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Active Project / Band Switcher Pill */}
        {!isMini && activeBand && (
          <div className="px-3 pt-3 pb-1 relative">
            <button
              type="button"
              onClick={() => setIsBandMenuOpen((v) => !v)}
              className="w-full px-3 py-2 rounded-[12px] bg-[#F5F6FA] hover:bg-[#F4F1FF] border border-[#E8E8F0] flex items-center justify-between gap-2 text-left transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#191927] truncate">{activeBand.name}</p>
                <p className="text-[10px] font-mono text-[#737487] truncate">
                  Code {activeBand.joinCode}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#737487] shrink-0" />
            </button>

            {isBandMenuOpen && (
              <div className="absolute left-3 right-3 top-full mt-1 rounded-xl bg-white border border-[#E8E8F0] shadow-xl z-40 overflow-hidden">
                <div className="max-h-48 overflow-y-auto divide-y divide-[#F5F6FA]">
                  {bands.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setActiveBand(b);
                        setIsBandMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between ${
                        b.id === activeBand.id
                          ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold'
                          : 'text-[#191927] hover:bg-[#F5F6FA]'
                      }`}
                    >
                      <span className="truncate">{b.name}</span>
                      {b.id === activeBand.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  ))}
                </div>
                <div className="p-2 bg-[#F5F6FA] border-t border-[#E8E8F0] flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsBandMenuOpen(false);
                      setIsCreateModalOpen(true);
                    }}
                    className="flex-1 h-7 rounded-[8px] bg-white border border-[#E8E8F0] text-[11px] font-semibold text-[#6C5CE7] hover:bg-[#F4F1FF] flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsBandMenuOpen(false);
                      setIsJoinModalOpen(true);
                    }}
                    className="flex-1 h-7 rounded-[8px] bg-white border border-[#E8E8F0] text-[11px] font-medium text-[#737487] hover:text-[#191927] flex items-center justify-center gap-1"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>Join</span>
                  </button>
                  <button
                    type="button"
                    onClick={copyJoinCode}
                    title="Copy Band join code"
                    className="h-7 px-2 rounded-[8px] bg-white border border-[#E8E8F0] text-[#737487] hover:text-[#191927]"
                  >
                    {copiedCode ? <Check className="w-3 h-3 text-[#2DBD85]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Grouped Navigation */}
        <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              {!isMini && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#A0A1B2]">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const btn = (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full h-8 px-2.5 rounded-[10px] flex items-center ${
                      isMini ? 'justify-center' : 'gap-2.5'
                    } text-[13px] transition-colors ${
                      isActive
                        ? 'bg-[#EEEAFE] text-[#6435E9] font-semibold'
                        : 'text-[#737487] hover:text-[#111427] hover:bg-[#FAFAFC]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!isMini && <span className="truncate">{item.label}</span>}
                  </button>
                );
                return isMini ? (
                  <Tooltip key={item.id} label={item.label}>
                    {btn}
                  </Tooltip>
                ) : (
                  btn
                );
              })}
            </div>
          ))}

          {/* Connected Repository Quick Tree */}
          {!isMini && (
            <div className="pt-2.5 border-t border-[#E8E8F0] space-y-1.5">
              <div className="px-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#A0A1B2]">
                <span>Repository Files</span>
                {connectedRepo && (
                  <button
                    type="button"
                    onClick={loadRepoTree}
                    title="Refresh repository tree"
                    className="text-[#737487] hover:text-[#6435E9]"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                )}
              </div>
              {connectedRepo && repoTree.length > 0 ? (
                <div className="max-h-40 overflow-y-auto space-y-0.5">{renderTree(repoTree)}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('integrations');
                    setMobileNavOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-[10px] bg-[#FAFAFC] hover:bg-[#F4F1FF] text-[11px] text-[#737487] hover:text-[#6435E9] text-left"
                >
                  {connectedRepo ? connectedRepo.fullName : 'Connect a GitHub repository ->'}
                </button>
              )}
            </div>
          )}
        </nav>

        {/* Bottom Compact Footer: Settings + User Profile */}
        <div className="px-2.5 py-2 border-t border-[#E8E8F0] space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('settings');
              setMobileNavOpen(false);
            }}
            className={`w-full h-8 px-2.5 rounded-[10px] flex items-center ${
              isMini ? 'justify-center' : 'gap-2.5'
            } text-[13px] transition-colors ${
              activeTab === 'settings'
                ? 'bg-[#EEEAFE] text-[#6435E9] font-semibold'
                : 'text-[#737487] hover:text-[#111427] hover:bg-[#FAFAFC]'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!isMini && <span>Settings</span>}
          </button>

          {!isMini && user && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('settings');
                setMobileNavOpen(false);
              }}
              className="w-full px-2 py-1.5 rounded-[10px] hover:bg-[#FAFAFC] flex items-center justify-between gap-2 text-left transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <UserAvatar user={user} size="xs" />
                <span className="text-xs font-semibold text-[#111427] truncate">
                  {user.displayName || user.username}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#737487] shrink-0" />
            </button>
          )}
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:flex h-full shrink-0">{sidebarContent(false)}</div>

      {/* Mobile Responsive Drawer */}
      {isMobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-[#191927]/35 backdrop-blur-xs">
          {sidebarContent(true)}
          <div className="flex-1" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Create Project / Band Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E8E8F0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#191927]">Create Project</h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-[#737487] hover:text-[#191927]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {modalError && (
              <div className="p-2.5 rounded-[8px] bg-[#FEE2E2] text-xs text-[#EF6675]">{modalError}</div>
            )}
            <form onSubmit={handleCreateBand} className="space-y-3">
              <input
                type="text"
                value={newBandName}
                onChange={(e) => setNewBandName(e.target.value)}
                placeholder="Project name (e.g. Phoenix Engine)"
                required
                className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
              />
              <textarea
                value={newBandDesc}
                onChange={(e) => setNewBandDesc(e.target.value)}
                placeholder="Description (optional)"
                rows={3}
                className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] outline-none focus:border-[#6C5CE7] resize-none"
              />
              <div className="flex justify-end gap-2 pt-1">
                <SecondaryButton type="button" size="sm" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" size="sm" loading={busy}>
                  {busy ? 'Creating...' : 'Create Project'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Project Modal */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-white border border-[#E8E8F0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#191927]">Join Project</h3>
              <button
                type="button"
                onClick={() => setIsJoinModalOpen(false)}
                className="p-1 rounded-lg text-[#737487] hover:text-[#191927]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {modalError && (
              <div className="p-2.5 rounded-[8px] bg-[#FEE2E2] text-xs text-[#EF6675]">{modalError}</div>
            )}
            <form onSubmit={handleJoinBand} className="space-y-3">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="Invite code (e.g. A0E3-SVY9)"
                required
                className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-sm font-mono text-center uppercase text-[#191927] outline-none focus:border-[#6C5CE7]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <SecondaryButton type="button" size="sm" onClick={() => setIsJoinModalOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" size="sm" loading={busy}>
                  {busy ? 'Joining...' : 'Join Project'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
