'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ChevronDown,
  Code2,
  Cpu,
  PenTool,
  Layers,
  FileText,
  Paintbrush,
  Network,
  Scale,
  CheckSquare,
  GitBranch,
  Plus,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { useCanvasStore } from '../../lib/canvas-store';

const VIEWS: Array<{ id: any; label: string; icon: (cls: string) => React.ReactNode }> = [
  { id: 'overview', label: 'Product overview', icon: (cls) => <Layers className={cls} strokeWidth={1.5} /> },
  { id: 'intelligence', label: 'Intelligence hub', icon: (cls) => <Cpu className={cls} strokeWidth={1.5} /> },
  { id: 'prd', label: 'Product requirements', icon: (cls) => <FileText className={cls} strokeWidth={1.5} /> },
  { id: 'stage', label: 'Stage whiteboard', icon: (cls) => <Paintbrush className={cls} strokeWidth={1.5} /> },
  { id: 'architecture', label: 'Architecture', icon: (cls) => <Network className={cls} strokeWidth={1.5} /> },
  { id: 'decisions', label: 'Decision logs', icon: (cls) => <Scale className={cls} strokeWidth={1.5} /> },
  { id: 'code', label: 'Code viewer', icon: (cls) => <Code2 className={cls} strokeWidth={1.5} /> },
  { id: 'tasks', label: 'Tasks', icon: (cls) => <CheckSquare className={cls} strokeWidth={1.5} /> },
  { id: 'traceability', label: 'Git and traceability', icon: (cls) => <GitBranch className={cls} strokeWidth={1.5} /> },
];

export default function BandTopBar() {
  const {
    activeBand,
    activeTab,
    activeFilePath,
    setActiveTab,
    isLeftExplorerOpen,
    toggleLeftExplorer,
    isRightPanelOpen,
    toggleRightPanel,
  } = useWorkspaceStore();

  const {
    canvas,
    activePageId,
    selectPage,
    createPage,
    loadCanvas,
    dirty,
  } = useCanvasStore();


  const [viewsOpen, setViewsOpen] = useState(false);
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [newPageDesc, setNewPageDesc] = useState('');
  const [creatingPage, setCreatingPage] = useState(false);
  const viewsRef = useRef<HTMLDivElement>(null);

  // Ensure canvas pages are loaded for the top navigation
  useEffect(() => {
    if (activeBand && activeTab === 'canvas' && !canvas) {
      loadCanvas(activeBand.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id, activeTab, canvas]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (viewsRef.current && !viewsRef.current.contains(e.target as Node)) {
        setViewsOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const inCanvas = activeTab === 'canvas';
  const pages = canvas?.pages || [];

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
    <header className="h-14 border-b border-[rgba(238,240,245,0.08)] bg-[#07080D] px-4 flex items-center justify-between select-none z-20 shrink-0">
      {/* Left: explorer toggle + band identity */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={toggleLeftExplorer}
          title={isLeftExplorerOpen ? 'Hide file explorer' : 'Show file explorer'}
          className="p-2 rounded-lg text-[#7A8296] hover:text-[#EEF0F5] hover:bg-[#1A1E28] transition-colors duration-150 shrink-0"
        >
          {isLeftExplorerOpen ? (
            <PanelLeftClose className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <PanelLeftOpen className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#11141C] border border-[rgba(238,240,245,0.1)] flex items-center justify-center shrink-0">
            <PenTool className="w-3.5 h-3.5 text-[#A3A9B8]" strokeWidth={1.5} />
          </div>
          <span className="text-sm font-medium text-[#EEF0F5] truncate">
            {activeBand?.name || 'Workspace'}
          </span>
          {dirty && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#D99B26] shrink-0"
              title="Unsaved canvas changes"
            />
          )}
        </div>
      </div>

      {/* Center: canvas page tabs or current view label */}
      <div className="flex items-center gap-2 min-w-0">
        {inCanvas ? (
          <div className="flex items-center gap-1 overflow-x-auto max-w-[52vw] no-scrollbar">
            {pages.map((p) => {
              const isActive = p.id === activePageId;
              return (
                <button
                  key={p.id}
                  onClick={() => selectPage(p.id)}
                  title={p.description || p.name}
                  className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-2 transition-[background-color,color,border-color] duration-150 shrink-0 border ${
                    isActive
                      ? 'bg-[#1A1E28] text-[#EEF0F5] border-[rgba(238,240,245,0.16)]'
                      : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#11141C] border-transparent'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5 text-[#7A8296]" strokeWidth={1.5} />
                  <span className="max-w-[128px] truncate">{p.name}</span>
                </button>
              );
            })}
            <button
              onClick={() => setPageModalOpen(true)}
              title="New canvas page"
              className="p-1.5 rounded-lg text-[#7A8296] hover:text-[#EEF0F5] hover:bg-[#11141C] transition-colors duration-150 shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <span className="text-xs px-2.5 py-1 rounded-md font-medium border bg-[#11141C] text-[#A3A9B8] border-[rgba(238,240,245,0.08)]">
            {activeTab === 'code' && activeFilePath
              ? activeFilePath.split('/').pop()
              : (VIEWS.find((v) => v.id === activeTab)?.label || activeTab)}
          </span>
        )}
      </div>

      {/* Right: views menu, intelligence hub, code view, crew toggle */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative" ref={viewsRef}>
          <button
            onClick={() => setViewsOpen((v) => !v)}
            className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 border ${
              viewsOpen
                ? 'bg-[#1A1E28] text-[#EEF0F5] border-[rgba(238,240,245,0.2)]'
                : 'bg-[#11141C] text-[#A3A9B8] hover:text-[#EEF0F5] border-[rgba(238,240,245,0.08)]'
            }`}
          >
            <span>Views</span>
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          {viewsOpen && (
            <div className="absolute right-0 top-10 w-56 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.1)] shadow-xl overflow-hidden z-50 animate-fade-in">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setActiveTab(v.id);
                    setViewsOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2.5 text-xs transition-colors duration-150 border-b border-[rgba(238,240,245,0.05)] last:border-b-0 ${
                    activeTab === v.id
                      ? 'bg-[#1A1E28] text-[#EEF0F5] font-medium'
                      : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#1A1E28]/60'
                  }`}
                >
                  {v.icon('w-4 h-4 text-[#7A8296]')}
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Intelligence Hub shortcut */}
        <button
          onClick={() => setActiveTab('intelligence')}
          title="Open Intelligence hub"
          className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 border ${
            activeTab === 'intelligence'
              ? 'bg-[#3B82F6] text-white border-[#3B82F6]'
              : 'bg-[#11141C] text-[#A3A9B8] hover:text-[#EEF0F5] border-[rgba(238,240,245,0.08)]'
          }`}
        >
          <Cpu className={`w-4 h-4 ${activeTab === 'intelligence' ? 'text-white' : 'text-[#7A8296]'}`} strokeWidth={1.5} />
          <span className="hidden lg:inline">Intelligence</span>
        </button>

        {/* Code viewer shortcut */}
        <button
          onClick={() => setActiveTab('code')}
          title="Open code viewer"
          className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 border ${
            activeTab === 'code'
              ? 'bg-[#1A1E28] text-[#EEF0F5] border-[rgba(238,240,245,0.2)]'
              : 'bg-[#11141C] text-[#A3A9B8] hover:text-[#EEF0F5] border-[rgba(238,240,245,0.08)]'
          }`}
        >
          <Code2 className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
          <span className="hidden lg:inline">Code</span>
        </button>

        {/* Toggle Right Crew Panel */}
        {!inCanvas && (
          <button
            onClick={toggleRightPanel}
            title={isRightPanelOpen ? 'Hide crew panel' : 'Show crew panel'}
            className="p-2 rounded-lg text-[#7A8296] hover:text-[#EEF0F5] hover:bg-[#1A1E28] transition-colors duration-150"
          >
            {isRightPanelOpen ? (
              <PanelRightClose className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <PanelRightOpen className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        )}
      </div>

      {/* New page modal */}
      {pageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11141C] border border-[rgba(238,240,245,0.12)] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#EEF0F5]">New canvas page</h3>
              <button onClick={() => setPageModalOpen(false)} className="text-[#7A8296] hover:text-[#EEF0F5]">
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <p className="text-xs text-[#A3A9B8] leading-relaxed">
              Pages are separate canvases inside this workspace, listed as tabs in the top bar.
            </p>
            <form onSubmit={handleCreatePage} className="space-y-3">
              <input
                value={newPageName}
                onChange={(e) => setNewPageName(e.target.value)}
                placeholder="Page name"
                autoFocus
                required
                className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-xs text-[#EEF0F5] outline-none focus:border-[#3B82F6]"
              />
              <input
                value={newPageDesc}
                onChange={(e) => setNewPageDesc(e.target.value)}
                placeholder="Description (optional)"
                className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-xs text-[#EEF0F5] outline-none focus:border-[#3B82F6]"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPageModalOpen(false)}
                  className="h-8 px-3 rounded-lg text-xs text-[#A3A9B8] hover:text-[#EEF0F5] border border-[rgba(238,240,245,0.08)] hover:bg-[#1A1E28] transition-colors duration-150"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newPageName.trim() || creatingPage}
                  className="h-8 px-4 rounded-lg bg-[#EEF0F5] hover:bg-white text-[#0B0D14] text-xs font-medium disabled:opacity-50"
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
