'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Paintbrush,
  Plus,
  Layout,
  Save,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import ScrollableHeader from '../ui/scrollable-header';
import { api } from '../../lib/api';

// Dynamic import of Tldraw to avoid SSR window errors
const TldrawComponent = dynamic(
  () => import('@tldraw/tldraw').then((mod) => mod.Tldraw),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#F5F6FA] text-[#4B5563] space-y-2">
        <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center shadow-xs">
          <Paintbrush className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
        </div>
        <p className="text-xs font-mono text-[#6B7280]">Loading planning whiteboard</p>
      </div>
    ),
  },
);

import '@tldraw/tldraw/tldraw.css';

interface StageBoard {
  id: string;
  name: string;
  slug: string;
  description?: string;
  tlDrawData?: any;
  order: number;
}

export default function StageView() {
  const { activeBand, setActiveTab } = useWorkspaceStore();
  const [boards, setBoards] = useState<StageBoard[]>([]);
  const [activeBoard, setActiveBoard] = useState<StageBoard | null>(null);
  const [isCreateBoardOpen, setIsCreateBoardOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardDesc, setNewBoardDesc] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const editorRef = useRef<any>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!activeBand) return;
    loadStage();
  }, [activeBand]);

  async function loadStage() {
    if (!activeBand) return;
    setIsLoading(true);
    try {
      const stage = await api.get(`/bands/${activeBand.id}/stage`);
      if (stage && stage.boards) {
        setBoards(stage.boards);
        if (stage.boards.length > 0) {
          // Keep current active board if it still exists, otherwise set first
          setActiveBoard((prev) => {
            if (prev) {
              const matched = stage.boards.find((b: any) => b.id === prev.id);
              if (matched) return matched;
            }
            return stage.boards[0];
          });
        }
      }
    } catch (err) {
      console.error('Failed to load stage', err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreateBoard(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !newBoardName.trim()) return;
    try {
      const newBoard = await api.post<StageBoard>(`/bands/${activeBand.id}/stage/boards`, {
        name: newBoardName.trim(),
        description: newBoardDesc.trim(),
      });
      setBoards([...boards, newBoard]);
      setActiveBoard(newBoard);
      setIsCreateBoardOpen(false);
      setNewBoardName('');
      setNewBoardDesc('');
    } catch (err: any) {
      alert(`Failed to create board: ${err.message}`);
    }
  }

  const handleMount = useCallback(
    (editor: any) => {
      editorRef.current = editor;

      if (activeBoard && activeBoard.tlDrawData) {
        try {
          editor.loadSnapshot(activeBoard.tlDrawData);
        } catch {
          // ignore snapshot restore error
        }
      }

      const unlisten = editor.store.listen(
        () => {
          if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
          saveTimeoutRef.current = setTimeout(() => {
            saveCanvasState(editor);
          }, 1500);
        },
        { scope: 'document' },
      );

      return () => {
        unlisten();
        if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      };
    },
    [activeBoard],
  );

  async function saveCanvasState(editor: any) {
    if (!activeBand || !activeBoard) return;
    try {
      const snapshot = editor.getSnapshot();
      await api.patch(`/bands/${activeBand.id}/stage/boards/${activeBoard.id}`, {
        tlDrawData: snapshot,
      });
      // Update in-memory board state
      setBoards((prev) =>
        prev.map((b) => (b.id === activeBoard.id ? { ...b, tlDrawData: snapshot } : b)),
      );
      setSaveStatus('Autosaved');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err) {
      console.error('Failed to autosave board', err);
    }
  }

  async function handleManualSave() {
    if (!editorRef.current || !activeBand || !activeBoard) return;
    try {
      const snapshot = editorRef.current.getSnapshot();
      await api.patch(`/bands/${activeBand.id}/stage/boards/${activeBoard.id}`, {
        tlDrawData: snapshot,
      });
      setBoards((prev) =>
        prev.map((b) => (b.id === activeBoard.id ? { ...b, tlDrawData: snapshot } : b)),
      );
      setSaveStatus('Saved');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Save error: ${err.message}`);
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F5F6FA] overflow-hidden select-text">
      {/* Top Toolbar (Slide Bar + Close) */}
      <ScrollableHeader
        onClose={() => setActiveTab('overview')}
        closeLabel="Close Whiteboard"
      >
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[#111827] font-semibold text-sm">
            <Paintbrush className="w-4 h-4 text-[#6C5CE7]" strokeWidth={1.5} />
            <span>Whiteboard</span>
          </div>

          <span className="text-[#E5E7EB]">|</span>

          <div className="flex items-center gap-1.5">
            {boards.map((b) => {
              const isActive = activeBoard?.id === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setActiveBoard(b)}
                  className={`h-7 px-3 rounded-full text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors duration-150 border ${
                    isActive
                      ? 'bg-[#EEF2FF] text-[#5B4BDF] border-[#C7D2FE] font-semibold'
                      : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] border-transparent'
                  }`}
                >
                  <Layout className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{b.name}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setIsCreateBoardOpen(true)}
            className="p-1.5 rounded-full text-[#6B7280] hover:text-[#5B4BDF] hover:bg-[#EEF2FF] transition-colors duration-150"
            title="Create new board"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {saveStatus && (
            <span className="text-xs text-[#16A34A] flex items-center gap-1 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{saveStatus}</span>
            </span>
          )}

          <button
            onClick={loadStage}
            disabled={isLoading}
            className="h-7 px-3 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 bg-[#F8F9FC] hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] border border-[#E5E7EB] disabled:opacity-50"
            title="Refresh whiteboard"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleManualSave}
            className="h-7 px-3.5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] hover:from-[#6C5CE7] hover:to-[#4F3FD9] text-white text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 shadow-xs"
          >
            <Save className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Save board</span>
          </button>
        </div>
      </ScrollableHeader>

      {/* Main Canvas Area */}
      <div className="flex-1 relative w-full h-full overflow-hidden bg-white">
        {activeBoard ? (
          <TldrawComponent key={activeBoard.id} onMount={handleMount} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center h-full text-[#6B7280] space-y-2">
            <Layout className="w-8 h-8 text-[#9CA3AF]" />
            <p className="text-sm">No active board selected</p>
          </div>
        )}
      </div>

      {/* Modal: Create Board */}
      {isCreateBoardOpen && (
        <div className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
              <span className="text-sm font-semibold text-[#111827] flex items-center space-x-2">
                <Layout className="w-4 h-4 text-[#6C5CE7]" />
                <span>New Stage Board</span>
              </span>
              <button
                onClick={() => setIsCreateBoardOpen(false)}
                className="text-[#6B7280] hover:text-[#111827] text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBoard} className="space-y-3">
              <div>
                <label className="block text-xs font-medium uppercase text-[#6B7280] mb-1">
                  Board Name
                </label>
                <input
                  type="text"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  placeholder="e.g. User Journey, Checkout Flow"
                  required
                  className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-1.5 text-sm text-[#111827] focus:outline-none focus:border-[#6C5CE7]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase text-[#6B7280] mb-1">
                  Description
                </label>
                <textarea
                  value={newBoardDesc}
                  onChange={(e) => setNewBoardDesc(e.target.value)}
                  placeholder="Purpose of this planning board..."
                  rows={2}
                  className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-1.5 text-sm text-[#111827] focus:outline-none focus:border-[#6C5CE7] resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => setIsCreateBoardOpen(false)}
                  className="px-3 py-1.5 rounded-full bg-[#F8F9FC] border border-[#E5E7EB] text-xs text-[#4B5563] hover:bg-[#F3F4F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newBoardName.trim()}
                  className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-xs font-semibold text-white shadow-sm disabled:opacity-50"
                >
                  Create Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
