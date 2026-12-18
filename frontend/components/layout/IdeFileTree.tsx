'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  FileCode,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Layers,
  Network,
  Paintbrush,
  PenTool,
  RefreshCw,
  Scale,
  Trash2,
} from 'lucide-react';
import { useWorkspaceStore, WorkspaceTab } from '../../lib/store';
import { api } from '../../lib/api';

interface FileNode {
  name: string;
  path: string;
  type: 'folder' | 'file';
  children?: FileNode[];
}

const WORKSPACE_SECTIONS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: (cls: string) => React.ReactNode;
}> = [
  { id: 'overview', label: 'Overview', icon: (cls) => <Layers className={cls} strokeWidth={1.5} /> },
  { id: 'intelligence', label: 'Intelligence hub', icon: (cls) => <Cpu className={cls} strokeWidth={1.5} /> },
  { id: 'prd', label: 'Requirements', icon: (cls) => <FileText className={cls} strokeWidth={1.5} /> },
  { id: 'architecture', label: 'Architecture', icon: (cls) => <Network className={cls} strokeWidth={1.5} /> },
  { id: 'canvas', label: 'Canvas', icon: (cls) => <PenTool className={cls} strokeWidth={1.5} /> },
  { id: 'stage', label: 'Whiteboard', icon: (cls) => <Paintbrush className={cls} strokeWidth={1.5} /> },
  { id: 'tasks', label: 'Tasks', icon: (cls) => <CheckSquare className={cls} strokeWidth={1.5} /> },
  { id: 'decisions', label: 'Decision logs', icon: (cls) => <Scale className={cls} strokeWidth={1.5} /> },
  { id: 'code', label: 'Code viewer', icon: (cls) => <Code2 className={cls} strokeWidth={1.5} /> },
  { id: 'traceability', label: 'Git and traceability', icon: (cls) => <GitBranch className={cls} strokeWidth={1.5} /> },
];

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
    const list: FileNode[] = Object.values(obj).map((node: any) => {
      const result: FileNode = {
        name: node.name,
        path: node.path,
        type: node.type,
      };
      if (node.type === 'folder') {
        result.children = mapToArray(node.childrenMap);
      }
      return result;
    });

    return list.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === 'folder' ? -1 : 1;
    });
  }

  return mapToArray(root);
}

interface IdeFileTreeProps {
  width?: number;
}

export default function IdeFileTree({ width }: IdeFileTreeProps) {
  const {
    bands,
    setBands,
    activeBand,
    setActiveBand,
    setIsHomeView,
    activeTab,
    setActiveTab,
    activeFilePath,
    setActiveFilePath,
  } = useWorkspaceStore();

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isProtectedBand =
    activeBand?.slug === 'friday-core' ||
    activeBand?.slug === 'weday-core' ||
    activeBand?.name?.toLowerCase() === 'friday core' ||
    activeBand?.name?.toLowerCase() === 'weday core';

  async function handleDeleteBand() {
    if (!activeBand || isProtectedBand) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/bands/${activeBand.id}`);
      const updatedBands = bands.filter((b) => b.id !== activeBand.id);
      setBands(updatedBands);
      setIsDeleteModalOpen(false);

      if (updatedBands.length > 0) {
        setActiveBand(updatedBands[0]);
      } else {
        setIsHomeView(true);
      }
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete project');
    } finally {
      setIsDeleting(false);
    }
  }

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    backend: true,
    'backend/src': true,
    'backend/src/modules': true,
    frontend: true,
    src: true,
    app: true,
  });

  const [copiedCode, setCopiedCode] = useState(false);

  function toggleFolder(path: string) {
    setExpandedFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  }

  function handleFileClick(filePath: string) {
    setActiveFilePath(filePath);
    setActiveTab('code');
  }

  function copyJoinCode() {
    if (activeBand?.joinCode) {
      navigator.clipboard.writeText(activeBand.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  }

  const [connectedRepo, setConnectedRepo] = useState<any | null>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('main');
  const [gitTree, setGitTree] = useState<FileNode[]>([]);
  const [isLoadingTree, setIsLoadingTree] = useState(false);

  React.useEffect(() => {
    if (!activeBand) return;
    loadRepoData();
    const handleRepoUpdated = () => loadRepoData();
    window.addEventListener('weday:repo-updated', handleRepoUpdated);
    return () => window.removeEventListener('weday:repo-updated', handleRepoUpdated);
  }, [activeBand]);

  async function fetchTree(branchName?: string) {
    if (!activeBand) return;
    setIsLoadingTree(true);
    try {
      const branch = branchName || selectedBranch || 'main';
      const items = await api.get(
        `/github/bands/${activeBand.id}/tree?ref=${encodeURIComponent(branch)}`,
      );
      if (Array.isArray(items) && items.length > 0) {
        const built = buildTreeFromGitItems(items);
        setGitTree(built);
        setExpandedFolders((prev) => {
          const next = { ...prev };
          for (const node of built) {
            if (node.type === 'folder') {
              next[node.path] = true;
              if (node.children) {
                for (const child of node.children) {
                  if (child.type === 'folder') {
                    next[child.path] = true;
                  }
                }
              }
            }
          }
          return next;
        });
      } else {
        setGitTree([]);
      }
    } catch {
      setGitTree([]);
    } finally {
      setIsLoadingTree(false);
    }
  }

  async function loadRepoData() {
    if (!activeBand) return;
    try {
      const repo = await api.get(`/github/bands/${activeBand.id}/repository`).catch(() => null);
      setConnectedRepo(repo);
      if (repo) {
        const defBranch = repo.defaultBranch || 'main';
        setSelectedBranch(defBranch);
        const b = await api.get(`/github/bands/${activeBand.id}/branches`).catch(() => []);
        setBranches(b || []);
        await fetchTree(defBranch);
      } else {
        setGitTree([]);
      }
    } catch {
      setGitTree([]);
    }
  }

  function handleBranchChange(b: string) {
    setSelectedBranch(b);
    fetchTree(b);
  }

  function renderTree(nodes: FileNode[], depth = 0) {
    return nodes.map((node) => {
      const isFolder = node.type === 'folder';
      const isExpanded = expandedFolders[node.path];
      const isSelectedFile = activeTab === 'code' && activeFilePath === node.path;

      return (
        <div key={node.path}>
          <button
            onClick={() => (isFolder ? toggleFolder(node.path) : handleFileClick(node.path))}
            style={{ paddingLeft: `${depth * 12 + 12}px` }}
            className={`w-full text-left h-8 pr-3 flex items-center gap-2 text-xs transition-colors duration-150 rounded-md ${
              isSelectedFile
                ? 'bg-[#1A1E28] text-[#EEF0F5] font-medium'
                : 'text-[#A3A9B8] hover:text-[#EEF0F5] hover:bg-[#11141C]'
            }`}
          >
            {isFolder ? (
              <>
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#7A8296] shrink-0" strokeWidth={1.5} />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[#7A8296] shrink-0" strokeWidth={1.5} />
                )}
                {isExpanded ? (
                  <FolderOpen className="w-4 h-4 text-[#A3A9B8] shrink-0" strokeWidth={1.5} />
                ) : (
                  <Folder className="w-4 h-4 text-[#7A8296] shrink-0" strokeWidth={1.5} />
                )}
              </>
            ) : (
              <>
                <span className="w-3.5 shrink-0" />
                <FileCode className="w-4 h-4 text-[#7A8296] shrink-0" strokeWidth={1.5} />
              </>
            )}
            <span className="truncate">{node.name}</span>
          </button>

          {isFolder && isExpanded && node.children && (
            <div>{renderTree(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  }

  return (
    <aside
      style={{ width: width ? `${width}px` : undefined }}
      className="w-64 bg-[#0B0D18] border-r border-[rgba(139,92,246,0.14)] flex flex-col shrink-0 select-none overflow-hidden"
    >
      {/* WEday Brand & Active Band Header */}
      <div className="h-14 border-b border-[rgba(139,92,246,0.14)] px-4 flex items-center justify-between bg-[#0B0D18] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm shadow-violet-500/25">
            W
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-xs text-[#F8FAFC] truncate">
              {activeBand?.name || 'WEday'}
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
                {activeBand?.joinCode}
              </span>
              <button
                onClick={copyJoinCode}
                className="text-[#64748B] hover:text-[#F8FAFC] transition-colors p-0.5"
                title="Copy invite code"
              >
                {copiedCode ? (
                  <Check className="w-3 h-3 text-[#22C55E]" strokeWidth={1.5} />
                ) : (
                  <Copy className="w-3 h-3" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>
        </div>

        {!isProtectedBand && activeBand && (
          <button
            onClick={() => setIsDeleteModalOpen(true)}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#EF4444] hover:bg-[#171B2C] transition-colors ml-2 shrink-0"
            title="Delete project"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Scrollable Navigation + Repository Tree */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div>
          <p className="px-2 pb-2 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
            Workspace
          </p>
          <div className="space-y-1">
            <button
              onClick={() => setIsHomeView(true)}
              className="w-full h-8 px-2.5 rounded-lg flex items-center gap-2.5 text-xs text-[#94A3B8] hover:text-white hover:bg-[#10121E] transition-colors"
            >
              <span className="w-4 flex items-center justify-center shrink-0">
                <Folder className="w-4 h-4 text-[#64748B]" strokeWidth={1.5} />
              </span>
              <span className="truncate">Projects</span>
            </button>
            {WORKSPACE_SECTIONS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full h-8 px-2.5 rounded-lg flex items-center gap-2.5 text-xs transition-colors border ${
                    isActive
                      ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/35 text-white font-medium'
                      : 'border-transparent text-[#94A3B8] hover:text-white hover:bg-[#10121E]'
                  }`}
                >
                  <span className="w-4 flex items-center justify-center shrink-0">
                    {item.icon(`w-4 h-4 ${isActive ? 'text-[#A78BFA]' : 'text-[#64748B]'}`)}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Repository Explorer Section (24px separation from section above) */}
        <div className="mt-6 pt-4 border-t border-[rgba(238,240,245,0.08)]">
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-[#7A8296]">Repository files</span>
              {isLoadingTree && (
                <RefreshCw className="w-3.5 h-3.5 text-[#7A8296] animate-spin" strokeWidth={1.5} />
              )}
            </div>
            {connectedRepo ? (
              <button
                onClick={() => setActiveTab('traceability')}
                className="text-xs font-mono text-[#4CC38A] hover:underline truncate max-w-[110px]"
                title={connectedRepo.fullName}
              >
                {connectedRepo.name || connectedRepo.fullName}
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('traceability')}
                className="text-xs text-[#3B82F6] hover:underline"
              >
                Connect
              </button>
            )}
          </div>

          {connectedRepo && branches.length > 0 && (
            <div className="px-1 pb-2">
              <div className="flex items-center justify-between gap-1.5 bg-[#11141C] border border-[rgba(238,240,245,0.08)] rounded-lg px-2.5 h-8 text-xs text-[#EEF0F5]">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <GitBranch className="w-3.5 h-3.5 text-[#7A8296] shrink-0" strokeWidth={1.5} />
                  <select
                    value={selectedBranch}
                    onChange={(e) => handleBranchChange(e.target.value)}
                    className="bg-transparent text-xs text-[#EEF0F5] outline-none w-full cursor-pointer truncate font-mono"
                  >
                    {branches.map((b) => (
                      <option key={b.name} value={b.name} className="bg-[#11141C] text-[#EEF0F5]">
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => fetchTree()}
                  className="text-[#7A8296] hover:text-[#EEF0F5] p-0.5 transition-colors duration-150"
                  title="Refresh repository files"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoadingTree ? 'animate-spin' : ''}`}
                    strokeWidth={1.5}
                  />
                </button>
              </div>
            </div>
          )}

          <div className="py-1">
            {connectedRepo && gitTree.length > 0 ? (
              renderTree(gitTree)
            ) : (
              <div className="px-2 py-4 rounded-lg bg-[#11141C] border border-[rgba(238,240,245,0.06)] space-y-2">
                <p className="text-xs text-[#A3A9B8]">
                  {connectedRepo
                    ? 'No files loaded for this branch'
                    : 'No repository linked to this project'}
                </p>
                {!connectedRepo && (
                  <button
                    onClick={() => setActiveTab('traceability')}
                    className="text-xs font-medium text-[#3B82F6] hover:underline"
                  >
                    Link a GitHub repository
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Project Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <div className="bg-[#11141C] border border-[rgba(238,240,245,0.12)] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#E5484D]/10 border border-[#E5484D]/25 flex items-center justify-center text-[#E5484D] shrink-0">
                <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-base font-medium text-[#EEF0F5]">Delete project</h3>
                <p className="text-xs text-[#7A8296]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-[#A3A9B8] leading-relaxed">
              Delete <strong className="text-[#EEF0F5] font-medium">{activeBand?.name}</strong> and all associated PRDs, canvases, tasks, and discussions?
            </p>

            {deleteError && (
              <div className="p-3 rounded-lg bg-[#E5484D]/10 border border-[#E5484D]/30 text-xs text-[#E5484D]">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteError(null);
                }}
                disabled={isDeleting}
                className="h-9 px-3.5 rounded-lg text-xs font-medium text-[#A3A9B8] hover:text-[#EEF0F5] border border-[rgba(238,240,245,0.1)] hover:bg-[#1A1E28] transition-colors duration-150"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteBand}
                disabled={isDeleting}
                className="h-9 px-4 rounded-lg bg-[#E5484D] hover:bg-[#DC2626] text-white text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{isDeleting ? 'Deleting...' : 'Delete project'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
