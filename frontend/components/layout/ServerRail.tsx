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
        className="w-14 bg-white border-r border-[#E5E7EB] flex flex-col items-center py-3 shrink-0 select-none z-40 h-full overflow-hidden"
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
                ? 'h-7 opacity-100 bg-[#6C5CE7]'
                : hoveredId === 'home'
                ? 'h-4 opacity-100 bg-[#A5B4FC]'
                : 'h-0 opacity-0'
            }`}
          />

          <button
            onClick={() => setIsHomeView(true)}
            title="Crewmates & Projects"
            className={`w-10 h-10 flex items-center justify-center transition-[border-radius,background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] border ${
              isHomeView
                ? 'rounded-xl bg-[#EEF2FF] text-[#5B4BDF] border-[#C7D2FE]'
                : 'rounded-2xl bg-[#F5F6FA] text-[#4B5563] border-transparent hover:rounded-xl hover:bg-[#EEF2FF] hover:text-[#5B4BDF]'
            }`}
          >
            <span className="font-mono font-bold text-sm tracking-tight">
              WE
            </span>
          </button>

          {/* Tooltip */}
          <div className="absolute left-[64px] px-3 py-1.5 rounded-lg bg-white text-[#111827] text-xs font-medium whitespace-nowrap shadow-xl border border-[#E5E7EB] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
            Crewmates
          </div>
        </div>

        {/* Divider */}
        <div className="w-7 h-px bg-[#E5E7EB] my-3 shrink-0" />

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
                      ? 'h-7 opacity-100 bg-[#6C5CE7]'
                      : isHovered
                      ? 'h-4 opacity-100 bg-[#A5B4FC]'
                      : 'h-0 opacity-0'
                  }`}
                />

                <button
                  onClick={() => setActiveBand(b)}
                  className={`w-10 h-10 flex items-center justify-center font-semibold text-xs tabular-nums transition-[border-radius,background-color,color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] border ${
                    isActive
                      ? 'rounded-xl bg-gradient-to-br from-[#7C6FF6] to-[#5B4BDF] text-white border-[#5B4BDF] shadow-sm shadow-[#6C5CE7]/25'
                      : 'rounded-2xl bg-[#F5F6FA] text-[#4B5563] border-[#E5E7EB] hover:rounded-xl hover:bg-[#EEF2FF] hover:text-[#5B4BDF] hover:border-[#C7D2FE]'
                  }`}
                >
                  {initials}
                </button>

                {/* Tooltip & Actions */}
                <div className="absolute left-[64px] px-3 py-2 rounded-xl bg-white text-[#111827] text-xs font-medium whitespace-nowrap shadow-xl border border-[#E5E7EB] opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-150 z-50 flex items-center gap-3">
                  <div>
                    <p className="font-semibold text-[#111827]">{b.name}</p>
                    <p className="text-xs text-[#6B7280] font-mono tabular-nums">Join code {b.joinCode}</p>
                  </div>
                  {b.slug !== 'friday-core' && b.slug !== 'weday-core' && b.name.toLowerCase() !== 'friday core' && b.name.toLowerCase() !== 'weday core' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setBandToDelete(b);
                      }}
                      className="p-1 rounded-md text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors duration-150"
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
              className="w-10 h-10 rounded-2xl bg-[#F5F6FA] text-[#6B7280] border border-[#E5E7EB] hover:rounded-xl hover:bg-[#EEF2FF] hover:text-[#5B4BDF] hover:border-[#C7D2FE] flex items-center justify-center transition-[border-radius,background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <div className="absolute left-[64px] px-3 py-1.5 rounded-lg bg-white text-[#111827] text-xs font-medium whitespace-nowrap shadow-xl border border-[#E5E7EB] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
              New project
            </div>
          </div>

          {/* Join Band with Code */}
          <div className="relative group flex items-center justify-center w-full">
            <button
              onClick={() => setIsJoinModalOpen(true)}
              title="Join project"
              className="w-10 h-10 rounded-2xl bg-[#F5F6FA] text-[#6B7280] border border-[#E5E7EB] hover:rounded-xl hover:bg-[#EEF2FF] hover:text-[#5B4BDF] hover:border-[#C7D2FE] flex items-center justify-center transition-[border-radius,background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
            >
              <KeyRound className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <div className="absolute left-[64px] px-3 py-1.5 rounded-lg bg-white text-[#111827] text-xs font-medium whitespace-nowrap shadow-xl border border-[#E5E7EB] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
              Join with code
            </div>
          </div>
        </div>

        {/* User Mini Avatar at bottom */}
        {user && (
          <div className="pt-3 mt-2 border-t border-[#E5E7EB] w-full flex items-center justify-center shrink-0">
            <div className="relative group">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.displayName}
                  className="w-9 h-9 rounded-full border border-[#E5E7EB]"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#5B4BDF]">
                  <UserIcon className="w-4 h-4" strokeWidth={1.5} />
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#16A34A] border-2 border-white" />
              <div className="absolute left-[64px] bottom-0 px-3 py-1.5 rounded-lg bg-white text-[#111827] text-xs font-medium whitespace-nowrap shadow-xl border border-[#E5E7EB] opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 z-50">
                <p className="font-semibold">{user.displayName}</p>
                <p className="text-xs text-[#16A34A] font-mono">Online</p>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Create Band Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">Create project</h3>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="p-1 rounded text-[#6B7280] hover:text-[#111827]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B7280]">
              A Band is a dedicated project workspace for your specifications, architecture, and repository.
            </p>

            {error && (
              <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateBand} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Project name</label>
                <input
                  type="text"
                  value={newBandName}
                  onChange={(e) => setNewBandName(e.target.value)}
                  placeholder="Phoenix Engine"
                  className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-2 text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Description</label>
                <textarea
                  value={newBandDesc}
                  onChange={(e) => setNewBandDesc(e.target.value)}
                  placeholder="What does this project build?"
                  className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-2 text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7] h-20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="h-8 px-3 rounded-full text-xs text-[#6B7280] hover:text-[#111827]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-xs font-semibold text-white transition-all shadow-sm"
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
        <div className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">Join project</h3>
              <button type="button" onClick={() => setIsJoinModalOpen(false)} className="p-1 rounded text-[#6B7280] hover:text-[#111827]" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B7280]">
              Enter the invite code shared by a team lead.
            </p>

            {error && (
              <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                {error}
              </div>
            )}

            <form onSubmit={handleJoinBand} className="space-y-3">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="A0E3-SVY9"
                className="w-full bg-[#F8F9FC] border border-[#E5E7EB] rounded-lg px-3 py-2 text-sm font-mono tracking-wider text-center text-[#111827] uppercase placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7]"
                required
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsJoinModalOpen(false)}
                  className="h-8 px-3 rounded-full text-xs text-[#6B7280] hover:text-[#111827]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="h-8 px-4 rounded-full bg-gradient-to-r from-[#7C6FF6] to-[#5B4BDF] text-xs font-semibold text-white transition-all shadow-sm"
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
        <div className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#DC2626] shrink-0">
                <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Delete project</h3>
                <p className="text-xs text-[#6B7280]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-[#4B5563] leading-relaxed">
              Permanently delete <strong className="text-[#111827] font-semibold">{bandToDelete.name}</strong> and all associated artifacts?
            </p>

            {deleteError && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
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
                className="h-8 px-3 rounded-full text-xs font-medium text-[#6B7280] hover:text-[#111827] border border-[#E5E7EB] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBand(bandToDelete.id)}
                disabled={isDeletingBand}
                className="h-8 px-4 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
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
