'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import {
  EmptyState,
  ErrorState,
  PageContainer,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '../design-system';

/**
 * Page 17 Workspace Launcher — Configure public slug, publish immutable milestone snapshots,
 * and open the Client Portal (/client/[slug]) without exposing internal developer discussions.
 */
export default function PublicationHubView() {
  const { activeBand } = useWorkspaceStore();

  const [pub, setPub] = useState<any | null>(null);
  const [slugInput, setSlugInput] = useState('');
  const [isProtected, setIsProtected] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [snapTitle, setSnapTitle] = useState('');
  const [snapSummary, setSnapSummary] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activeBand) loadPublication();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadPublication() {
    if (!activeBand) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/bands/${activeBand.id}/publication`);
      setPub(res);
      setSlugInput(res?.publicSlug || activeBand.slug || '');
      setIsProtected(Boolean(res?.isPasswordProtected));
    } catch (err: any) {
      setError(err.message || 'Failed to load Client Portal settings');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !slugInput.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.patch(`/bands/${activeBand.id}/publication`, {
        publicSlug: slugInput.trim(),
        isPasswordProtected: isProtected,
        password: isProtected && passwordInput.trim() ? passwordInput.trim() : undefined,
      });
      setPub(res);
      setPasswordInput('');
      setMsg('Client Portal settings updated.');
    } catch (err: any) {
      setError(err.message || 'Failed to save Client Portal settings');
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishSnapshot(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !snapTitle.trim()) return;
    setPublishing(true);
    setError(null);
    try {
      await api.post(`/bands/${activeBand.id}/publication/publish`, {
        title: snapTitle.trim(),
        summary: snapSummary.trim() || undefined,
      });
      setSnapTitle('');
      setSnapSummary('');
      setMsg('Published immutable milestone snapshot to Client Portal.');
      await loadPublication();
    } catch (err: any) {
      setError(err.message || 'Failed to publish milestone snapshot');
    } finally {
      setPublishing(false);
    }
  }

  const publicUrl =
    typeof window !== 'undefined' && (pub?.publicSlug || slugInput)
      ? `${window.location.origin}/client/${pub?.publicSlug || slugInput}`
      : '';

  function copyPublicUrl() {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const versions = pub?.versions || [];

  return (
    <PageContainer>
      <PageTitle
        title="Client Portal"
        subtitle="Publish immutable milestone snapshots and release notes safely for external stakeholders"
        actions={
          publicUrl ? (
            <div className="flex items-center gap-2">
              <SecondaryButton onClick={copyPublicUrl}>
                {copied ? <Check className="w-3.5 h-3.5 text-[#2DBD85]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied URL' : 'Copy Client Link'}</span>
              </SecondaryButton>
              <a
                href={`/client/${pub?.publicSlug || slugInput}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[9px] bg-[#6C5CE7] hover:bg-[#5B4BDF] text-white text-xs font-semibold"
              >
                <span>Open Client Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : null
        }
      />

      {error && <ErrorState message={error} onRetry={loadPublication} />}
      {msg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#2DBD85] flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Publish New Immutable Snapshot */}
        <form
          onSubmit={handlePublishSnapshot}
          className="p-6 rounded-[16px] bg-white border border-[#E8E8F0] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#6C5CE7]" />
              <span>Publish Milestone Snapshot</span>
            </h2>
            <StatusBadge status={versions.length > 0 ? 'PUBLISHED' : 'DRAFT'} />
          </div>
          <p className="text-xs text-[#737487]">
            Captures approved milestones and completion summary while keeping internal discussions, code comments, and critical concerns private.
          </p>
          <input
            value={snapTitle}
            onChange={(e) => setSnapTitle(e.target.value)}
            placeholder="Release / Milestone title (e.g. v1.2 Client Preview)"
            required
            className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
          />
          <textarea
            value={snapSummary}
            onChange={(e) => setSnapSummary(e.target.value)}
            rows={3}
            placeholder="Release notes for client review..."
            className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] outline-none focus:border-[#6C5CE7] resize-none"
          />
          <PrimaryButton type="submit" loading={publishing}>
            <Plus className="w-3.5 h-3.5" />
            <span>{publishing ? 'Publishing...' : 'Publish Snapshot'}</span>
          </PrimaryButton>
        </form>

        {/* Access & Slug Configuration */}
        <form
          onSubmit={handleSaveSettings}
          className="p-6 rounded-[16px] bg-white border border-[#E8E8F0] space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#6C5CE7]" />
            <span>Portal Access Controls</span>
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#737487] mb-1">Public Slug</label>
            <input
              value={slugInput}
              onChange={(e) => setSlugInput(e.target.value)}
              required
              className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs font-mono text-[#191927] outline-none focus:border-[#6C5CE7]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#191927] cursor-pointer">
            <input
              type="checkbox"
              checked={isProtected}
              onChange={(e) => setIsProtected(e.target.checked)}
              className="rounded border-[#E8E8F0] accent-[#6C5CE7]"
            />
            <span>Require password for client portal access</span>
          </label>
          {isProtected && (
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Set or update portal password"
              className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
            />
          )}
          <SecondaryButton type="submit" disabled={saving || loading}>
            <ShieldCheck className="w-3.5 h-3.5 text-[#2DBD85]" />
            <span>{saving ? 'Saving...' : 'Save Access Rules'}</span>
          </SecondaryButton>
        </form>
      </div>

      {/* Published History */}
      <div className="p-6 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3">
        <h3 className="text-sm font-semibold text-[#191927]">
          Published Snapshots ({versions.length})
        </h3>
        {versions.length === 0 ? (
          <EmptyState
            icon={<Globe className="w-5 h-5" />}
            title="No milestone snapshots published yet"
            description="Publish a milestone snapshot above to make progress visible on your Client Portal URL."
          />
        ) : (
          <div className="divide-y divide-[#F5F6FA]">
            {versions.map((v: any) => (
              <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-[#191927]">
                    v{v.versionNumber} · {v.title}
                  </p>
                  {v.summary && <p className="text-[#737487] mt-0.5">{v.summary}</p>}
                </div>
                <span className="font-mono text-[#A0A1B2]">
                  {new Date(v.publishedAt || v.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
