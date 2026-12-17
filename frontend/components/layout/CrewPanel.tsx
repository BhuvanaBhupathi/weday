'use client';

import React, { useState, useEffect } from 'react';
import { Palette, Users, X } from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import {
  SIGNATURE_COLOR_PALETTE,
  colorMapFromMembers,
  fallbackSignatureColor,
} from '../../lib/signature-colors';

interface CrewPanelProps {
  width?: number;
}

export default function CrewPanel({ width }: CrewPanelProps) {
  const { activeBand, user, setIsHomeView, setActiveDmUser } = useWorkspaceStore();
  const [members, setMembers] = useState<any[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isUpdatingColor, setIsUpdatingColor] = useState(false);

  const colorMap = colorMapFromMembers(members);
  const myMembership = members.find((m) => m.user?.id === user?.id);
  const myColor =
    myMembership?.signatureColor || (user ? fallbackSignatureColor(user.id) : '#3B82F6');

  useEffect(() => {
    if (!activeBand) return;
    loadBandMembers();
  }, [activeBand]);

  async function loadBandMembers() {
    if (!activeBand) return;
    try {
      const membersRes = await api.get(`/bands/${activeBand.id}/members`).catch(() => []);
      setMembers(membersRes || []);
    } catch (err) {
      console.error('Failed to load band members', err);
    }
  }

  function handleStartDmWithMember(targetUser: any) {
    setActiveDmUser(targetUser);
    setIsHomeView(true);
  }

  async function handlePickSignatureColor(color: string) {
    if (!activeBand || !user || isUpdatingColor) return;
    setIsUpdatingColor(true);
    try {
      await api.patch(`/bands/${activeBand.id}/members/${user.id}/signature-color`, { color });
      setIsPickerOpen(false);
      await loadBandMembers();
    } catch (err: any) {
      alert(`Could not update signature color: ${err.message}`);
    } finally {
      setIsUpdatingColor(false);
    }
  }

  const leads = members.filter((m) => m.role === 'CREW_LEAD' || m.role === 'ADMIN');
  const engineers = members.filter((m) => m.role === 'MEMBER' || m.role === 'ENGINEER');
  const clients = members.filter((m) => m.role === 'CLIENT');

  function renderMemberRow(m: any, roleLabel: string) {
    const color = colorMap[m.user?.id] || '#3B82F6';
    const isMe = m.user?.id === user?.id;
    return (
      <div
        key={m.id}
        onClick={() => handleStartDmWithMember(m.user)}
        className="px-2.5 py-2 rounded-lg hover:bg-[#11141C] flex items-center gap-2.5 cursor-pointer transition-colors duration-150"
      >
        <div className="relative shrink-0">
          <img
            src={
              m.user?.avatarUrl ||
              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.user?.displayName || m.user?.username || 'U')}`
            }
            alt={m.user?.displayName || 'Member'}
            className="w-8 h-8 rounded-full border border-[rgba(238,240,245,0.12)] object-cover"
          />
          <span
            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#07080D]"
            style={{ backgroundColor: color }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-medium text-[#EEF0F5] truncate">{m.user?.displayName}</p>
            {isMe && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPickerOpen((v) => !v);
                }}
                className="shrink-0 p-0.5 rounded hover:bg-[#1A1E28] transition-colors duration-150"
                title="Change signature color"
              >
                <span
                  className="block w-2.5 h-2.5 rounded-full border border-[rgba(238,240,245,0.3)]"
                  style={{ backgroundColor: color }}
                />
              </button>
            )}
          </div>
          <p className="text-xs text-[#7A8296] truncate">{roleLabel}</p>
        </div>
      </div>
    );
  }

  return (
    <aside
      style={{ width: width ? `${width}px` : undefined }}
      className="w-64 bg-[#07080D] border-l border-[rgba(238,240,245,0.08)] flex flex-col shrink-0 select-none overflow-hidden"
    >
      {/* Header */}
      <div className="h-14 border-b border-[rgba(238,240,245,0.08)] px-4 flex items-center bg-[#07080D] shrink-0">
        <div className="flex items-center gap-2 text-[#EEF0F5]">
          <Users className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
          <span className="text-xs font-medium tabular-nums">
            Team ({members.length || 1})
          </span>
        </div>
      </div>

      {/* Crew List */}
      <div className="flex-1 p-3 overflow-y-auto space-y-6">
        <div className="space-y-1">
          <span className="text-xs font-medium text-[#7A8296] block px-2 pb-1 tabular-nums">
            Leads — {leads.length > 0 ? leads.length : 1}
          </span>
          {leads.length > 0 ? (
            leads.map((m) => renderMemberRow(m, 'Project lead'))
          ) : (
            <div className="px-2.5 py-2 rounded-lg hover:bg-[#11141C] flex items-center gap-2.5">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#1A1E28] border border-[rgba(238,240,245,0.12)] flex items-center justify-center text-xs font-mono text-[#EEF0F5]">
                  {(user?.displayName || user?.username || 'A').slice(0, 2).toUpperCase()}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#4CC38A] border-2 border-[#07080D]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#EEF0F5] truncate">
                  {user?.displayName || 'Workspace Admin'}
                </p>
                <p className="text-xs text-[#7A8296] truncate">Online</p>
              </div>
            </div>
          )}
        </div>

        {engineers.length > 0 && (
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#7A8296] block px-2 pb-1 tabular-nums">
              Engineers — {engineers.length}
            </span>
            {engineers.map((m) => renderMemberRow(m, 'Engineer'))}
          </div>
        )}

        {clients.length > 0 && (
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#7A8296] block px-2 pb-1 tabular-nums">
              Clients — {clients.length}
            </span>
            {clients.map((m) => renderMemberRow(m, 'Client stakeholder'))}
          </div>
        )}

        {isPickerOpen && (
          <div className="p-3 rounded-xl bg-[#11141C] border border-[rgba(238,240,245,0.1)] space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#EEF0F5] flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#7A8296]" strokeWidth={1.5} />
                <span>Signature color</span>
              </p>
              <button
                onClick={() => setIsPickerOpen(false)}
                className="text-[#7A8296] hover:text-[#EEF0F5]"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {SIGNATURE_COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  onClick={() => handlePickSignatureColor(c)}
                  disabled={isUpdatingColor}
                  className={`w-5 h-5 rounded-full transition-opacity duration-150 disabled:opacity-50 ${
                    myColor.toLowerCase() === c.toLowerCase()
                      ? 'ring-2 ring-[#EEF0F5] ring-offset-2 ring-offset-[#11141C]'
                      : ''
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
            {isUpdatingColor && <p className="text-xs text-[#7A8296]">Updating...</p>}
          </div>
        )}
      </div>
    </aside>
  );
}
