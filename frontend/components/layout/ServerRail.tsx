'use client';

import React, { useState } from 'react';
import {
  Radio,
  Plus,
  KeyRound,
  User as UserIcon,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';

export default function ServerRail() {
  const {
    user,
    bands,
    setBands,
    activeBand,
    setActiveBand,
    isHomeView,
    setIsHomeView,
    setActiveTab,
  } = useWorkspaceStore();

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [newBandName, setNewBandName] = useState('');
  const [newBandDesc, setNewBandDesc] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Band Deletion state
  const [bandToDelete, setBandToDelete] = useState<any | null>(null);
  const [isDeletingBand, setIsDeletingBand] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDeleteBand(bandId: string) {
    setIsDeletingBand(true);
    setDeleteError(null);
    try {
      await api.delete(`/bands/${bandId}`);
      const updated = bands.filter((b) => b.id !== bandId);
      setBands(updated);
      setBandToDelete(null);

      if (activeBand?.id === bandId) {
        if (updated.length > 0) {
          setActiveBand(updated[0]);
        } else {
          setIsHomeView(true);
        }
      }
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete band');
    } finally {
      setIsDeletingBand(false);
    }
  }

  async function handleCreateBand(e: React.FormEvent) {
    e.preventDefault();
    if (!newBandName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const band = await api.post('/bands', {
        name: newBandName.trim(),
        description: newBandDesc.trim() || undefined,
      });
      setBands([...bands, band]);
      setActiveBand(band);
      setActiveTab('prd');
      setIsHomeView(false);
      setIsCreateModalOpen(false);
      setNewBandName('');
      setNewBandDesc('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleJoinBand(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.post('/bands/join', {
        joinCode: joinCodeInput.trim().toUpperCase(),
      });
      const updatedBands = await api.get('/bands/my');
      setBands(updatedBands);
      setIsJoinModalOpen(false);
      setJoinCodeInput('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <nav
        aria-label="Workspaces"
        className="w-16 bg-[#07080D] border-r border-[rgba(238,240,245,0.08)] flex flex-col items-center py-3 shrink-0 select-none z-40 h-full overflow-hidden"
      >
        {/* Direct Messages & Home Icon */}
        <div
          className="relative group flex items-center justify-center w-full"
          onMouseEnter={() => setHoveredId('home')}
          onMouseLeave={() => setHoveredId(null)}
        >
          {/* Active Indicator Pill */}
          <div
            className={`server-pill ${
              isHomeView
                ? 'h-8 opacity-100 bg-[#EEF0F5]'
                : hoveredId === 'home'
                ? 'h-4 opacity-100 bg-[#A3A9B8]'
                : 'h-0 opacity-0'
            }`}
          />

          <button
            onClick={() => setIsHomeView(true)}
            title="Crewmates"
            className={`w-11 h-11 flex items-center justify-center transition-[border-radius,background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] border ${
              isHomeView
                ? 'rounded-xl bg-[#1A1E28] text-[#EEF0F5] border-[rgba(238,240,245,0.16)]'
                : 'rounded-2xl bg-[#11141C] text-[#A3A9B8] border-transparent hover:rounded-xl hover:bg-[#1A1E28] hover:text-[#EEF0F5]'
            }`}
          >
            <span className="font-mono font-semibold text-base tracking-tight text-[#EEF0F5]">
              WE
            </span>
          </button>

          {/* Tooltip */}
          <div className="absolute left-[72px] px-3 py-1.5 rounded-lg bg-[#11141C] text-[#EEF0F5] text-xs font-medium whitespace-nowrap shadow-xl border border-[rgba(238,240,245,0.1)] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
            Crewmates
          </div>
        </div>

        {/* Divider */}
        <div className="w-8 h-px bg-[rgba(238,240,245,0.08)] my-3 shrink-0" />

        {/* Bands List */}
        <div className="flex-1 w-full flex flex-col items-center gap-2 overflow-y-auto no-scrollbar">
          {bands.map((b) => {
            const isActive = !isHomeView && activeBand?.id === b.id;
            const isHovered = hoveredId === b.id;
            const initials = b.name.substring(0, 2).toUpperCase();

            return (
              <div
                key={b.id}
                className="relative group flex items-center justify-center w-full"
                onMouseEnter={() => setHoveredId(b.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                {/* Active Indicator Pill */}
                <div
                  className={`server-pill ${
                    isActive
                      ? 'h-8 opacity-100 bg-[#3B82F6]'
                      : isHovered
                      ? 'h-4 opacity-100 bg-[#A3A9B8]'
                      : 'h-0 opacity-0'
                  }`}
                />

                <button
                  onClick={() => setActiveBand(b)}
                  className={`w-11 h-11 flex items-center justify-center font-medium text-sm tabular-nums transition-[border-radius,background-color,color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] border ${
                    isActive
                      ? 'rounded-xl bg-[#1A1E28] text-[#EEF0F5] border-[#3B82F6]/50'
                      : 'rounded-2xl bg-[#11141C] text-[#A3A9B8] border-transparent hover:rounded-xl hover:bg-[#1A1E28] hover:text-[#EEF0F5]'
                  }`}
                >
                  {initials}
                </button>

                {/* Tooltip & Actions */}
                <div className="absolute left-[72px] px-3 py-2 rounded-xl bg-[#11141C] text-[#EEF0F5] text-xs font-medium whitespace-nowrap shadow-xl border border-[rgba(238,240,245,0.1)] opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-150 z-50 flex items-center gap-3">
                  <div>
                    <p className="font-medium text-[#EEF0F5]">{b.name}</p>
                    <p className="text-xs text-[#7A8296] font-mono tabular-nums">Join code {b.joinCode}</p>
                  </div>
                  {b.slug !== 'friday-core' && b.slug !== 'weday-core' && b.name.toLowerCase() !== 'friday core' && b.name.toLowerCase() !== 'weday core' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setBandToDelete(b);
                      }}
                      className="p-1 rounded-md text-[#7A8296] hover:text-[#E5484D] hover:bg-[#E5484D]/10 transition-colors duration-150"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add Band Button (+) */}
          <div className="relative group flex items-center justify-center w-full">
            <button
              onClick={() => setIsCreateModalOpen(true)}
              title="Create project"
              className="w-11 h-11 rounded-2xl bg-[#11141C] text-[#7A8296] hover:rounded-xl hover:bg-[#1A1E28] hover:text-[#EEF0F5] flex items-center justify-center transition-[border-radius,background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <div className="absolute left-[72px] px-3 py-1.5 rounded-lg bg-[#11141C] text-[#EEF0F5] text-xs font-medium whitespace-nowrap shadow-xl border border-[rgba(238,240,245,0.1)] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
              New project
            </div>
          </div>

          {/* Join Band with Code */}
          <div className="relative group flex items-center justify-center w-full">
            <button
              onClick={() => setIsJoinModalOpen(true)}
              title="Join project"
              className="w-11 h-11 rounded-2xl bg-[#11141C] text-[#7A8296] hover:rounded-xl hover:bg-[#1A1E28] hover:text-[#EEF0F5] flex items-center justify-center transition-[border-radius,background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
            >
              <KeyRound className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <div className="absolute left-[72px] px-3 py-1.5 rounded-lg bg-[#11141C] text-[#EEF0F5] text-xs font-medium whitespace-nowrap shadow-xl border border-[rgba(238,240,245,0.1)] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
              Join with code
            </div>
          </div>
        </div>

        {/* User Mini Avatar at bottom */}
        {user && (
          <div className="pt-3 mt-2 border-t border-[rgba(238,240,245,0.08)] w-full flex items-center justify-center shrink-0">
            <div className="relative group">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="w-9 h-9 rounded-full border border-[rgba(238,240,245,0.12)]"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#1A1E28] flex items-center justify-center text-[#A3A9B8]">
                  <UserIcon className="w-4 h-4" strokeWidth={1.5} />
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#4CC38A] border-2 border-[#07080D]" />
              <div className="absolute left-[72px] bottom-0 px-3 py-1.5 rounded-lg bg-[#11141C] text-[#EEF0F5] text-xs font-medium whitespace-nowrap shadow-xl border border-[rgba(238,240,245,0.1)] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
                <p className="font-medium">{user.displayName}</p>
                <p className="text-xs text-[#4CC38A] font-mono">Online</p>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Create Band Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-[#EEF0F5]">Create project</h3>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="p-1 rounded text-[#7A8296] hover:text-white" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A9B8]">
              A Band is a dedicated project workspace for your specifications, architecture, and repository.
            </p>

            {error && (
              <div className="p-2.5 rounded-lg bg-[#E5484D]/10 border border-[#E5484D]/30 text-xs text-[#E5484D]">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateBand} className="space-y-3">
              <div>
                <label className="block text-xs text-[#A3A9B8] mb-1">Project name</label>
                <input
                  type="text"
                  value={newBandName}
                  onChange={(e) => setNewBandName(e.target.value)}
                  placeholder="Phoenix Engine"
                  className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-xs text-[#EEF0F5] placeholder-[#7A8296] focus:outline-none focus:border-[#3B82F6]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-[#A3A9B8] mb-1">Description</label>
                <textarea
                  value={newBandDesc}
                  onChange={(e) => setNewBandDesc(e.target.value)}
                  placeholder="What does this project build?"
                  className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-xs text-[#EEF0F5] placeholder-[#7A8296] focus:outline-none focus:border-[#3B82F6] h-20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="h-8 px-3 rounded-lg text-xs text-[#A3A9B8] hover:text-[#EEF0F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="h-8 px-4 rounded-lg bg-[#EEF0F5] hover:bg-white text-xs font-medium text-[#0B0D14] transition-colors duration-150"
                >
                  {loading ? 'Creating...' : 'Create project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Band Modal */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-[#11141C] border border-[rgba(238,240,245,0.12)] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-[#EEF0F5]">Join project</h3>
              <button type="button" onClick={() => setIsJoinModalOpen(false)} className="p-1 rounded text-[#7A8296] hover:text-white" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A9B8]">
              Enter the invite code shared by a team lead.
            </p>

            {error && (
              <div className="p-2.5 rounded-lg bg-[#E5484D]/10 border border-[#E5484D]/30 text-xs text-[#E5484D]">
                {error}
              </div>
            )}

            <form onSubmit={handleJoinBand} className="space-y-3">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="A0E3-SVY9"
                className="w-full bg-[#0B0D14] border border-[rgba(238,240,245,0.1)] rounded-lg px-3 py-2 text-sm font-mono tracking-wider text-center text-[#EEF0F5] uppercase placeholder-[#7A8296] focus:outline-none focus:border-[#3B82F6]"
                required
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJoinModalOpen(false)}
                  className="h-8 px-3 rounded-lg text-xs text-[#A3A9B8] hover:text-[#EEF0F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="h-8 px-4 rounded-lg bg-[#EEF0F5] hover:bg-white text-xs font-medium text-[#0B0D14] transition-colors duration-150"
                >
                  {loading ? 'Joining...' : 'Join project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Band Confirmation Modal */}
      {bandToDelete && (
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
              Permanently delete <strong className="text-[#EEF0F5] font-medium">{bandToDelete.name}</strong> and all associated artifacts?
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
                  setBandToDelete(null);
                  setDeleteError(null);
                }}
                disabled={isDeletingBand}
                className="h-8 px-3 rounded-lg text-xs font-medium text-[#A3A9B8] hover:text-[#EEF0F5] border border-[rgba(238,240,245,0.1)] hover:bg-[#1A1E28]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBand(bandToDelete.id)}
                disabled={isDeletingBand}
                className="h-8 px-4 rounded-lg bg-[#E5484D] hover:bg-[#DC2626] text-white text-xs font-medium flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{isDeletingBand ? 'Deleting...' : 'Delete project'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
