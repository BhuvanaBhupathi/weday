'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Link2,
  RefreshCw,
  ShieldCheck,
  Unlink,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageContainer,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '../design-system';

/**
 * Page 16 — Integrations Management (GitHub Repositories, OAuth Accounts, Google Auth, Webhooks).
 * Never exposes OAuth tokens or secrets in UI state.
 */
export default function IntegrationsView() {
  const { activeBand, setActiveTab } = useWorkspaceStore();

  const [accounts, setAccounts] = useState<any[]>([]);
  const [bandRepo, setBandRepo] = useState<any | null>(null);
  const [userRepos, setUserRepos] = useState<any[]>([]);
  const [repoSearch, setRepoSearch] = useState('');
  const [manualRepo, setManualRepo] = useState('');
  const [ghUser, setGhUser] = useState('');
  const [ghToken, setGhToken] = useState('');

  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<'GITHUB' | 'GOOGLE' | null>(null);
  const [disconnectRepoOpen, setDisconnectRepoOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadIntegrations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadIntegrations() {
    setLoading(true);
    setError(null);
    try {
      const [accRes, repoRes] = await Promise.all([
        api.get('/auth/accounts').catch(() => []),
        activeBand ? api.get(`/github/bands/${activeBand.id}/repository`).catch(() => null) : null,
      ]);
      setAccounts(Array.isArray(accRes) ? accRes : []);
      setBandRepo(repoRes || null);

      const reposRes = await api.get('/github/user/repos').catch(() => null);
      if (Array.isArray(reposRes)) setUserRepos(reposRes);
      else if (Array.isArray(reposRes?.repositories)) setUserRepos(reposRes.repositories);
    } catch (err: any) {
      setError(err.message || 'Failed to load integrations');
    } finally {
      setLoading(false);
    }
  }

  async function handleConnectGithubAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!ghUser.trim()) return;
    setConnecting(true);
    setError(null);
    try {
      await api.post('/auth/accounts/github/connect', {
        username: ghUser.trim(),
        token: ghToken.trim() || undefined,
      });
      setGhToken('');
      setMsg('GitHub account linked and credentials encrypted server-side (AES-256-GCM).');
      await loadIntegrations();
    } catch (err: any) {
      setError(err.message || 'Failed to connect GitHub account');
    } finally {
      setConnecting(false);
    }
  }

  async function handleConfirmDisconnectAccount() {
    if (!disconnectTarget) return;
    try {
      await api.delete(`/auth/accounts/${disconnectTarget}`);
      setMsg(`Disconnected ${disconnectTarget} account.`);
      setDisconnectTarget(null);
      await loadIntegrations();
    } catch (err: any) {
      setError(err.message || 'Failed to disconnect account');
    }
  }

  async function handleBindRepository(fullName: string) {
    if (!activeBand || !fullName.includes('/')) return;
    setConnecting(true);
    setError(null);
    try {
      await api.post(`/github/bands/${activeBand.id}/repository`, { fullName: fullName.trim() });
      setMsg(`Connected repository ${fullName} to ${activeBand.name}.`);
      setManualRepo('');
      await loadIntegrations();
    } catch (err: any) {
      setError(err.message || 'Failed to bind repository');
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnectRepo() {
    if (!activeBand) return;
    try {
      await api.delete(`/github/bands/${activeBand.id}/repository`);
      setBandRepo(null);
      setDisconnectRepoOpen(false);
      setMsg('Disconnected repository from this Band.');
    } catch (err: any) {
      setError(err.message || 'Failed to disconnect repository');
    }
  }

  function handleGoogleOAuth() {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api';
    window.location.href = `${apiBase}/auth/google`;
  }

  const githubAcc = accounts.find((a) => a.provider === 'GITHUB');
  const googleAcc = accounts.find((a) => a.provider === 'GOOGLE');
  const filteredRepos = userRepos.filter((r) =>
    String(r.full_name || r.fullName || '')
      .toLowerCase()
      .includes(repoSearch.trim().toLowerCase()),
  );

  return (
    <PageContainer>
      <PageTitle
        title="Integrations"
        subtitle="Connect GitHub & Google accounts and selectively link repositories per Band workspace"
        actions={
          <SecondaryButton onClick={loadIntegrations} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </SecondaryButton>
        }
      />

      {error && <ErrorState message={error} onRetry={loadIntegrations} />}
      {msg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#2DBD85] flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* OAuth Providers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* GitHub OAuth & Account Link */}
        <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F4F1FF] text-[#6C5CE7] flex items-center justify-center">
                <GitBranch className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#191927]">GitHub Integration</h2>
                <p className="text-xs text-[#737487]">Selective repository access · Tokens encrypted at rest</p>
              </div>
            </div>
            <StatusBadge status={githubAcc ? 'ONLINE' : 'DRAFT'} label={githubAcc ? 'Connected' : 'Not Linked'} />
          </div>

          {githubAcc && (
            <div className="p-3 rounded-[12px] bg-[#F5F6FA] border border-[#E8E8F0] flex items-center justify-between text-xs">
              <span>
                Linked as <strong className="text-[#191927]">@{githubAcc.username || githubAcc.providerUserId}</strong>
              </span>
              <button
                type="button"
                onClick={() => setDisconnectTarget('GITHUB')}
                className="text-[#EF6675] hover:underline font-medium flex items-center gap-1"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </div>
          )}

          <form onSubmit={handleConnectGithubAccount} className="space-y-2.5">
            <p className="text-xs font-medium text-[#737487]">Link / update GitHub username &amp; optional PAT</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={ghUser}
                onChange={(e) => setGhUser(e.target.value)}
                placeholder="GitHub username"
                required
                className="h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
              />
              <input
                type="password"
                value={ghToken}
                onChange={(e) => setGhToken(e.target.value)}
                placeholder="PAT (only for private repos)"
                className="h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
              />
            </div>
            <PrimaryButton type="submit" size="sm" loading={connecting}>
              {githubAcc ? 'Update Connection' : 'Connect GitHub Account'}
            </PrimaryButton>
          </form>
        </div>

        {/* Google OAuth & Security Card */}
        <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#4C91E8] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#191927]">Google Authentication</h2>
                  <p className="text-xs text-[#737487]">OAuth 2.0 account identity &amp; webhook verification</p>
                </div>
              </div>
              <StatusBadge status={googleAcc ? 'ONLINE' : 'DRAFT'} label={googleAcc ? 'Connected' : 'Optional'} />
            </div>

            {googleAcc ? (
              <div className="p-3 rounded-[12px] bg-[#F5F6FA] border border-[#E8E8F0] flex items-center justify-between text-xs">
                <span className="truncate">{googleAcc.email || googleAcc.username || 'Google account linked'}</span>
                <button
                  type="button"
                  onClick={() => setDisconnectTarget('GOOGLE')}
                  className="text-[#EF6675] hover:underline font-medium flex items-center gap-1 shrink-0"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#737487]">
                Link your Google Workspace account using OAuth 2.0 with CSRF state validation.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#F5F6FA]">
            <span className="text-[11px] font-mono text-[#737487]">
              Webhook endpoint: <code className="text-[#191927]">/api/github/webhooks</code>
            </span>
            <SecondaryButton size="sm" onClick={handleGoogleOAuth}>
              <Link2 className="w-3.5 h-3.5" />
              <span>Authorize Google</span>
            </SecondaryButton>
          </div>
        </div>
      </div>

      {/* Selective Repository Binding for Active Band */}
      <div className="p-6 rounded-[16px] bg-white border border-[#E8E8F0] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#191927]">
              Repository Selection — {activeBand?.name || 'Active Band'}
            </h2>
            <p className="text-xs text-[#737487]">
              WEday never auto-analyzes unlinked repositories. Bind one specific repository per Band.
            </p>
          </div>
          {bandRepo && (
            <div className="flex items-center gap-2">
              <a
                href={bandRepo.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#2DBD85]"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{bandRepo.fullName}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <SecondaryButton size="sm" onClick={() => setActiveTab('traceability')}>
                Open Traceability
              </SecondaryButton>
              <button
                type="button"
                onClick={() => setDisconnectRepoOpen(true)}
                className="h-8 px-3 rounded-[9px] bg-[#FEE2E2] text-[#EF6675] text-xs font-semibold"
              >
                Unlink
              </button>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleBindRepository(manualRepo);
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={manualRepo}
            onChange={(e) => setManualRepo(e.target.value)}
            placeholder="Connect by owner/repo (e.g. BhuvanaBhupathi/weday)"
            className="flex-1 min-w-[220px] h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
          />
          <PrimaryButton type="submit" size="sm" disabled={!manualRepo.includes('/')} loading={connecting}>
            Connect Repository
          </PrimaryButton>
        </form>

        {userRepos.length > 0 ? (
          <div className="space-y-2.5">
            <input
              value={repoSearch}
              onChange={(e) => setRepoSearch(e.target.value)}
              placeholder="Filter accessible repositories..."
              className="w-full sm:w-72 h-8 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[8px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {filteredRepos.slice(0, 24).map((r) => {
                const name = r.full_name || r.fullName;
                const isBound = bandRepo?.fullName === name;
                return (
                  <div
                    key={r.id || name}
                    className={`p-3 rounded-[12px] border flex items-center justify-between gap-2 text-xs ${
                      isBound ? 'bg-[#F4F1FF] border-[#6C5CE7]' : 'bg-[#F5F6FA] border-[#E8E8F0]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#191927] truncate">{name}</p>
                      <p className="text-[10px] font-mono text-[#737487]">
                        {r.language || 'Repo'} · {r.private ? 'Private' : 'Public'}
                      </p>
                    </div>
                    <SecondaryButton
                      size="sm"
                      disabled={isBound || connecting}
                      onClick={() => handleBindRepository(name)}
                    >
                      {isBound ? 'Linked' : 'Select'}
                    </SecondaryButton>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<GitBranch className="w-5 h-5" />}
            title="No cached GitHub repository list yet"
            description="Connect your GitHub account above or enter any owner/repo directly."
          />
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(disconnectTarget)}
        title={`Disconnect ${disconnectTarget} Account`}
        description="Remove stored OAuth tokens and unlink this provider from your WEday profile?"
        confirmLabel="Disconnect"
        onConfirm={handleConfirmDisconnectAccount}
        onCancel={() => setDisconnectTarget(null)}
      />

      <ConfirmationDialog
        open={disconnectRepoOpen}
        title="Unlink Repository"
        description={`Unlink ${bandRepo?.fullName || 'this repository'} from ${activeBand?.name}? Existing local records stay intact.`}
        confirmLabel="Unlink Repository"
        onConfirm={handleDisconnectRepo}
        onCancel={() => setDisconnectRepoOpen(false)}
      />
    </PageContainer>
  );
}
