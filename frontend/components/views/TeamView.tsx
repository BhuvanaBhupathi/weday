'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  Palette,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import { SIGNATURE_COLOR_PALETTE } from '../../lib/signature-colors';
import {
  EmptyState,
  ErrorState,
  PageContainer,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  UserAvatar,
} from '../design-system';
import HomeView from './HomeView';

/**
 * Page 15 — Crew & Team Management + Collaborator DMs.
 */
export default function TeamView() {
  const { user, activeBand } = useWorkspaceStore();

  const [tab, setTab] = useState<'members' | 'collaborators'>('members');
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState(activeBand?.joinCode || '');
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setJoinCode(activeBand?.joinCode || '');
    if (activeBand) loadMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadMembers() {
    if (!activeBand) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/bands/${activeBand.id}/members`);
      setMembers(Array.isArray(res) ? res : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  }

  const myRecord = members.find((m) => m.user?.id === user?.id || m.userId === user?.id);
  const isAdmin = myRecord?.role === 'ADMIN' || myRecord?.role === 'CREW_LEAD';

  async function handleRoleChange(targetUserId: string, role: string) {
    if (!activeBand) return;
    try {
      await api.patch(`/bands/${activeBand.id}/members/${targetUserId}/role`, { role });
      setMsg(`Updated role to ${role}`);
      await loadMembers();
    } catch (err: any) {
      setError(err.message || 'Failed to update role');
    }
  }

  async function handleSignatureColor(color: string) {
    if (!activeBand || !user) return;
    try {
      await api.patch(`/bands/${activeBand.id}/members/${user.id}/signature-color`, { color });
      setMsg('Signature color saved.');
      await loadMembers();
    } catch (err: any) {
      setError(err.message || 'Failed to save signature color');
    }
  }

  async function handleRegenerateCode() {
    if (!activeBand) return;
    try {
      const res: any = await api.post(`/bands/${activeBand.id}/join-code/regenerate`, {});
      if (res?.joinCode) setJoinCode(res.joinCode);
      setMsg('Generated a fresh workspace invite code.');
    } catch (err: any) {
      setError(err.message || 'Only workspace Admins can regenerate the join code.');
    }
  }

  function copyCode() {
    if (!joinCode) return;
    navigator.clipboard.writeText(joinCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#F5F6FA] overflow-hidden">
      <div className="px-6 pt-5 pb-3 border-b border-[#E8E8F0] bg-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#191927]">Crew &amp; Team</h1>
          <p className="text-xs text-[#737487]">
            Manage Band members, ADMIN / MEMBER / VIEWER roles, signature colors, and direct messages.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-[#F5F6FA] p-1 rounded-[10px] border border-[#E8E8F0] text-xs">
          <button
            type="button"
            onClick={() => setTab('members')}
            className={`h-7 px-3 rounded-[8px] font-medium flex items-center gap-1.5 ${
              tab === 'members' ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold' : 'text-[#737487]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Workspace Roster ({members.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('collaborators')}
            className={`h-7 px-3 rounded-[8px] font-medium flex items-center gap-1.5 ${
              tab === 'collaborators' ? 'bg-[#EEEAFE] text-[#6C5CE7] font-semibold' : 'text-[#737487]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Direct Messages &amp; Tasks</span>
          </button>
        </div>
      </div>

      {tab === 'collaborators' ? (
        <HomeView />
      ) : (
        <PageContainer>
          {error && <ErrorState message={error} onRetry={loadMembers} />}
          {msg && (
            <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#2DBD85] flex items-center justify-between">
              <span>{msg}</span>
              <button type="button" onClick={() => setMsg(null)} className="underline">
                Dismiss
              </button>
            </div>
          )}

          {/* Invite & Signature Color Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#191927]">Invite Teammates</h2>
                <StatusBadge status={myRecord?.role || 'MEMBER'} />
              </div>
              <p className="text-xs text-[#737487]">
                Share this workspace invite code with teammates so they can join{' '}
                <strong className="text-[#191927]">{activeBand?.name}</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="px-3.5 py-2 rounded-[9px] bg-[#F4F1FF] border border-[#EEEAFE] text-sm font-mono font-semibold text-[#6C5CE7]">
                  {joinCode || '—'}
                </code>
                <SecondaryButton size="sm" onClick={copyCode}>
                  {copied ? <Check className="w-3.5 h-3.5 text-[#2DBD85]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Code'}</span>
                </SecondaryButton>
                {isAdmin && (
                  <PrimaryButton size="sm" onClick={handleRegenerateCode}>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate</span>
                  </PrimaryButton>
                )}
              </div>
            </div>

            <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3">
              <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#6C5CE7]" />
                <span>Your Signature Color</span>
              </h2>
              <p className="text-xs text-[#737487]">
                Used on live cursors, Stage annotations, and anchored code discussion markers.
              </p>
              <div className="flex flex-wrap gap-2">
                {SIGNATURE_COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleSignatureColor(c)}
                    style={{ backgroundColor: c }}
                    title={c}
                    className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                      myRecord?.signatureColor?.toLowerCase() === c.toLowerCase()
                        ? 'border-[#191927] scale-110'
                        : 'border-white shadow-xs'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Roster Table */}
          <div className="rounded-[16px] bg-white border border-[#E8E8F0] overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E8F0] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#191927]">Band Members</h3>
              <span className="text-xs font-mono text-[#737487]">{members.length} total</span>
            </div>

            {members.length === 0 && !loading ? (
              <div className="p-6">
                <EmptyState
                  icon={<Users className="w-5 h-5" />}
                  title="No members loaded"
                  description="Select a workspace or invite collaborators using the code above."
                />
              </div>
            ) : (
              <div className="divide-y divide-[#F5F6FA]">
                {members.map((m) => {
                  const memberUser = m.user || m;
                  const targetId = memberUser.id;
                  return (
                    <div
                      key={m.id || targetId}
                      className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar
                          user={{ ...memberUser, signatureColor: m.signatureColor }}
                          showOnline
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#191927] truncate">
                            {memberUser.displayName || memberUser.username}
                          </p>
                          <p className="text-[11px] font-mono text-[#737487] truncate">
                            @{memberUser.username}
                            {memberUser.email ? ` · ${memberUser.email}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full border border-[#E8E8F0]"
                          style={{ backgroundColor: m.signatureColor || '#6C5CE7' }}
                          title="Signature color"
                        />
                        {isAdmin && targetId !== user?.id ? (
                          <select
                            value={m.role || 'MEMBER'}
                            onChange={(e) => handleRoleChange(targetId, e.target.value)}
                            className="h-8 px-2.5 rounded-[8px] bg-[#F5F6FA] border border-[#E8E8F0] text-xs font-medium text-[#191927] outline-none focus:border-[#6C5CE7]"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="MEMBER">MEMBER</option>
                            <option value="VIEWER">VIEWER</option>
                          </select>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#F5F6FA] border border-[#E8E8F0] text-[11px] font-mono text-[#737487]">
                            <Shield className="w-3 h-3 text-[#6C5CE7]" />
                            <span>{m.role || 'MEMBER'}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </PageContainer>
      )}
    </div>
  );
}
