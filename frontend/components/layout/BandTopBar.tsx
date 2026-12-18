'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Code2,
  Cpu,
  FileText,
  GitBranch,
  Layers,
  LogOut,
  Network,
  Paintbrush,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  Plus,
  Scale,
  Search,
  CheckSquare,
  X,
} from 'lucide-react';
import { useWorkspaceStore, WorkspaceTab } from '../../lib/store';
import { useCanvasStore } from '../../lib/canvas-store';
import { api } from '../../lib/api';

const VIEWS: Array<{ id: WorkspaceTab; label: string; icon: (cls: string) => React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: (cls) => <Layers className={cls} strokeWidth={1.5} /> },
  { id: 'intelligence', label: 'AI Hub', icon: (cls) => <Cpu className={cls} strokeWidth={1.5} /> },
  { id: 'tasks', label: 'Task Board', icon: (cls) => <CheckSquare className={cls} strokeWidth={1.5} /> },
  { id: 'architecture', label: 'Architecture', icon: (cls) => <Network className={cls} strokeWidth={1.5} /> },
  { id: 'traceability', label: 'Traceability', icon: (cls) => <GitBranch className={cls} strokeWidth={1.5} /> },
  { id: 'prd', label: 'Requirements', icon: (cls) => <FileText className={cls} strokeWidth={1.5} /> },
  { id: 'code', label: 'Code Intelligence', icon: (cls) => <Code2 className={cls} strokeWidth={1.5} /> },
  { id: 'decisions', label: 'Decisions', icon: (cls) => <Scale className={cls} strokeWidth={1.5} /> },
  { id: 'stage', label: 'Whiteboard', icon: (cls) => <Paintbrush className={cls} strokeWidth={1.5} /> },
  { id: 'canvas', label: 'Canvas', icon: (cls) => <PenTool className={cls} strokeWidth={1.5} /> },
];

export default function BandTopBar() {
  const {
    user,
    activeBand,
    activeTab,
    activeFilePath,
    setActiveTab,
    setIsHomeView,
    isLeftExplorerOpen,
    toggleLeftExplorer,
    isRightPanelOpen,
    toggleRightPanel,
  } = useWorkspaceStore();

  const { canvas, activePageId, selectPage, createPage, loadCanvas, dirty } = useCanvasStore();

  const [viewsOpen, setViewsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [newPageDesc, setNewPageDesc] = useState('');
  const [creatingPage, setCreatingPage] = useState(false);

  const viewsRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeBand && activeTab === 'canvas' && !canvas) {
      loadCanvas(activeBand.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id, activeTab, canvas]);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setNotifications(Array.isArray(res) ? res : []))
      .catch(() => setNotifications([]));
  }, [activeBand?.id]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (viewsRef.current && !viewsRef.current.contains(e.target as Node)) setViewsOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const inCanvas = activeTab === 'canvas';
  const pages = canvas?.pages || [];
  const unreadCount = notifications.filter((n) => !n.readAt).length;
  const matchingViews = globalSearch.trim()
    ? VIEWS.filter((v) => v.label.toLowerCase().includes(globalSearch.trim().toLowerCase()))
    : [];

  async function handleMarkAllRead() {
    try {
      await api.patch('/notifications/read-all', {});
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    } catch {
      // non-fatal
    }
  }

  async function handleLogout() {
    try {
      await api.post('/auth/logout', {});
    } finally {
      window.location.href = '/';
    }
  }

  async function handleCreatePage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !newPageName.trim() || creatingPage) return;
    setCreatingPage(true);
    try {
      const page = await createPage(activeBand.id, {
        name: newPageName.trim(),
        description: newPageDesc.trim() || undefined,
        parentPageId: activePageId || undefined,
      });
      setPageModalOpen(false);
      setNewPageName('');
      setNewPageDesc('');
      selectPage(page.id);
    } catch (err: any) {
      alert(`Failed to create page: ${err.message}`);
    } finally {
      setCreatingPage(false);
    }
  }

  return (
    <header className="h-14 border-b border-[rgba(139,92,246,0.14)] bg-[#0B0D18] px-4 flex items-center justify-between gap-3 select-none z-20 shrink-0">
      {/* Left: explorer toggle + band identity */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={toggleLeftExplorer}
          title={isLeftExplorerOpen ? 'Hide navigation sidebar' : 'Show navigation sidebar'}
          className="p-2 rounded-lg text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#171B2C] transition-colors shrink-0"
        >
          {isLeftExplorerOpen ? (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <PanelLeftOpen className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        {inCanvas ? (
          <div className="flex items-center gap-1 overflow-x-auto max-w-[36vw] no-scrollbar">
            {pages.map((p) => {
              const isActive = p.id === activePageId;
              return (
                <button
                  key={p.id}
                  onClick={() => selectPage(p.id)}
                  title={p.description || p.name}
                  className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0 border ${
                    isActive
                      ? 'bg-[#8B5CF6]/20 text-white border-[#8B5CF6]/45'
                      : 'text-[#94A3B8] hover:text-white hover:bg-[#10121E] border-transparent'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5 text-[#A78BFA]" strokeWidth={1.5} />
                  <span className="max-w-[120px] truncate">{p.name}</span>
                </button>
              );
            })}
            <button
              onClick={() => setPageModalOpen(true)}
              title="New canvas page"
              className="p-1.5 rounded-lg text-[#64748B] hover:text-white hover:bg-[#171B2C] shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs px-2.5 py-1 rounded-lg font-medium border bg-[#10121E] text-[#F8FAFC] border-[rgba(139,92,246,0.2)] truncate">
              {activeTab === 'code' && activeFilePath
                ? activeFilePath.split('/').pop()
                : activeBand?.name || 'Workspace'}
            </span>
            {dirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] shrink-0" title="Unsaved changes" />
            )}
          </div>
        )}
      </div>

      {/* Center: Global Search Bar matching Reference Header */}
      <div className="hidden md:block relative flex-1 max-w-md">
        <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={globalSearch}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
          onChange={(e) => setGlobalSearch(e.target.value)}
          placeholder="Search anything..."
          className="w-full h-9 bg-[#10121E] border border-[rgba(139,92,246,0.16)] rounded-xl pl-9 pr-3 text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#8B5CF6]/60 transition-colors"
        />
        {searchFocused && matchingViews.length > 0 && (
          <div className="absolute left-0 right-0 top-10 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.24)] shadow-2xl overflow-hidden z-50">
            {matchingViews.map((v) => (
              <button
                key={v.id}
                type="button"
                onMouseDown={() => {
                  setActiveTab(v.id);
                  setGlobalSearch('');
                }}
                className="w-full text-left px-3 py-2 flex items-center gap-2.5 text-xs text-[#F8FAFC] hover:bg-[#171B2C]"
              >
                {v.icon('w-3.5 h-3.5 text-[#A78BFA]')}
                <span>Jump to {v.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Views switcher, Intelligence Hub, Notifications, User Profile, Crew Toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative" ref={viewsRef}>
          <button
            onClick={() => setViewsOpen((v) => !v)}
            className="h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 border bg-[#10121E] border-[rgba(139,92,246,0.16)] text-[#94A3B8] hover:text-white transition-colors"
          >
            <span>Views</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {viewsOpen && (
            <div className="absolute right-0 top-10 w-56 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.24)] shadow-2xl overflow-hidden z-50">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setActiveTab(v.id);
                    setViewsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2.5 text-xs transition-colors border-b border-[rgba(255,255,255,0.04)] last:border-b-0 ${
                    activeTab === v.id
                      ? 'bg-[#8B5CF6]/20 text-white font-medium'
                      : 'text-[#94A3B8] hover:text-white hover:bg-[#171B2C]'
                  }`}
                >
                  {v.icon(`w-4 h-4 ${activeTab === v.id ? 'text-[#A78BFA]' : 'text-[#64748B]'}`)}
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Intelligence Hub shortcut (title preserved for Playwright E2E) */}
        <button
          onClick={() => setActiveTab('intelligence')}
          title="Open Intelligence hub"
          className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border ${
            activeTab === 'intelligence'
              ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] text-white border-[#8B5CF6]'
              : 'bg-[#10121E] text-[#94A3B8] hover:text-white border-[rgba(139,92,246,0.16)]'
          }`}
        >
          <Cpu className={`w-4 h-4 ${activeTab === 'intelligence' ? 'text-white' : 'text-[#A78BFA]'}`} />
          <span className="hidden lg:inline">Intelligence</span>
        </button>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen((v) => !v)}
            title="Notifications"
            className="relative h-8 w-8 rounded-lg bg-[#10121E] border border-[rgba(139,92,246,0.16)] flex items-center justify-center text-[#94A3B8] hover:text-white transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#8B5CF6] text-[10px] font-mono text-white flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-10 w-80 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.24)] shadow-2xl overflow-hidden z-50">
              <div className="px-3.5 py-2.5 border-b border-[rgba(255,255,255,0.06)] flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={handleMarkAllRead} className="text-[#A78BFA] hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-[rgba(255,255,255,0.04)]">
                {notifications.slice(0, 8).map((n) => (
                  <div key={n.id} className="px-3.5 py-2.5 text-xs space-y-0.5">
                    <p className="font-medium text-[#F8FAFC]">{n.title}</p>
                    <p className="text-[#94A3B8] text-[11px]">{n.body}</p>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="px-3.5 py-6 text-center text-xs text-[#64748B]">No notifications yet</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar Pill */}
        {user && (
          <div className="relative" ref={userRef}>
            <button
              onClick={() => setUserMenuOpen((v) => !v)}
              className="h-8 pl-1.5 pr-2.5 rounded-full bg-[#10121E] border border-[rgba(139,92,246,0.2)] flex items-center gap-2 text-xs text-[#F8FAFC] hover:border-[#8B5CF6]/50 transition-colors"
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-[10px] font-bold text-white flex items-center justify-center uppercase">
                {(user.displayName || user.username || 'W')[0]}
              </span>
              <span className="hidden sm:inline max-w-[90px] truncate">{user.displayName || user.username}</span>
              <ChevronDown className="w-3 h-3 text-[#64748B]" />
            </button>
            {userMenuOpen && (
              <div className="absolute right-0 top-10 w-48 rounded-xl bg-[#10121E] border border-[rgba(139,92,246,0.24)] shadow-2xl overflow-hidden z-50">
                <button
                  onClick={() => {
                    setIsHomeView(true);
                    setUserMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#94A3B8] hover:text-white hover:bg-[#171B2C]"
                >
                  All Projects
                </button>
                <button
                  onClick={() => {
                    setActiveTab('intelligence');
                    setUserMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#94A3B8] hover:text-white hover:bg-[#171B2C]"
                >
                  Accounts &amp; Security
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3.5 py-2 text-xs text-[#EF4444] hover:bg-[#171B2C] flex items-center gap-2 border-t border-[rgba(255,255,255,0.06)]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        )}

        {!inCanvas && (
          <button
            onClick={toggleRightPanel}
            title={isRightPanelOpen ? 'Hide team panel' : 'Show team panel'}
            className="p-2 rounded-lg text-[#64748B] hover:text-white hover:bg-[#171B2C] transition-colors"
          >
            {isRightPanelOpen ? (
              <PanelRightClose className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <PanelRightOpen className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        )}
      </div>

      {/* New Canvas Page Modal */}
      {pageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#10121E] border border-[rgba(139,92,246,0.25)] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">New canvas page</h3>
              <button onClick={() => setPageModalOpen(false)} className="text-[#94A3B8] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePage} className="space-y-3">
              <input
                value={newPageName}
                onChange={(e) => setNewPageName(e.target.value)}
                placeholder="Page name"
                autoFocus
                required
                className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#8B5CF6]"
              />
              <input
                value={newPageDesc}
                onChange={(e) => setNewPageDesc(e.target.value)}
                placeholder="Description (optional)"
                className="w-full bg-[#080912] border border-[rgba(139,92,246,0.2)] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#8B5CF6]"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPageModalOpen(false)}
                  className="h-8 px-3 rounded-lg text-xs text-[#94A3B8] hover:text-white border border-[rgba(255,255,255,0.1)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newPageName.trim() || creatingPage}
                  className="h-8 px-4 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-medium disabled:opacity-50"
                >
                  {creatingPage ? 'Creating...' : 'Create page'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}
