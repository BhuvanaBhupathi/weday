'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  LogOut,
  Moon,
  Shield,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useWorkspaceStore } from '../../lib/store';
import { api } from '../../lib/api';
import {
  ErrorState,
  PageContainer,
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  UserAvatar,
} from '../design-system';

/**
 * Page 18 — Settings: Profile, Band configuration, RBAC summary, Notifications, Theme, Security Audit & Logout.
 */
export default function SettingsView() {
  const { user, activeBand, bands, setBands, setActiveBand, theme, setTheme, setActiveTab } =
    useWorkspaceStore();

  const [bandName, setBandName] = useState(activeBand?.name || '');
  const [bandDesc, setBandDesc] = useState(activeBand?.description || '');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBandName(activeBand?.name || '');
    setBandDesc(activeBand?.description || '');
    loadSettingsData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBand?.id]);

  async function loadSettingsData() {
    try {
      const [logs, notifs, accs] = await Promise.all([
        api.get('/auth/audit-logs').catch(() => []),
        api.get('/notifications').catch(() => []),
        api.get('/auth/accounts').catch(() => []),
      ]);
      setAuditLogs(Array.isArray(logs) ? logs : []);
      setNotifications(Array.isArray(notifs) ? notifs : []);
      setAccounts(Array.isArray(accs) ? accs : []);
    } catch {
      // non-fatal
    }
  }

  async function handleUpdateBand(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBand || !bandName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.patch(`/bands/${activeBand.id}`, {
        name: bandName.trim(),
        description: bandDesc.trim() || undefined,
      });
      setActiveBand(updated);
      setBands(bands.map((b) => (b.id === updated.id ? updated : b)));
      setMsg('Workspace settings updated.');
    } catch (err: any) {
      setError(err.message || 'Only workspace Admins can update Band settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkAllRead() {
    await api.patch('/notifications/read-all', {}).catch(() => null);
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })));
  }

  async function handleLogout() {
    try {
      await api.post('/auth/logout', {});
    } finally {
      window.location.href = '/';
    }
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <PageContainer>
      <PageTitle
        title="Settings"
        subtitle="Profile, workspace preferences, appearance theme, security audit logs, and active sessions"
        actions={
          <button
            type="button"
            onClick={handleLogout}
            className="h-9 px-4 rounded-[9px] bg-[#FEE2E2] hover:bg-[#FECACA] text-[#EF6675] text-xs font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        }
      />

      {error && <ErrorState message={error} />}
      {msg && (
        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#2DBD85] flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Profile */}
        <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-4">
          <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-[#6C5CE7]" />
            <span>Profile &amp; Connected Accounts</span>
          </h2>
          <div className="flex items-center gap-3">
            <UserAvatar user={user} size="lg" showOnline />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#191927] truncate">
                {user?.displayName || 'Workspace User'}
              </p>
              <p className="text-xs font-mono text-[#737487] truncate">
                @{user?.username} {user?.email ? `· ${user.email}` : ''}
              </p>
            </div>
          </div>
          <div className="pt-2 border-t border-[#F5F6FA] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#737487]">
              Linked providers: {accounts.map((a) => a.provider).join(', ') || 'Session auth'}
            </span>
            <SecondaryButton size="sm" onClick={() => setActiveTab('integrations')}>
              Manage Integrations
            </SecondaryButton>
          </div>
        </div>

        {/* Theme & Appearance */}
        <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-4">
          <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
            {theme === 'light' ? <Sun className="w-4 h-4 text-[#6C5CE7]" /> : <Moon className="w-4 h-4 text-[#6C5CE7]" />}
            <span>Theme Preferences</span>
          </h2>
          <p className="text-xs text-[#737487]">
            Light Cloud-Lavender (`#F5F6FA` / `#FFFFFF` / `#6C5CE7`) is the default WEday experience.
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex-1 h-10 rounded-[10px] border text-xs font-semibold flex items-center justify-center gap-2 ${
                theme === 'light'
                  ? 'bg-[#EEEAFE] border-[#6C5CE7] text-[#6C5CE7]'
                  : 'bg-[#F5F6FA] border-[#E8E8F0] text-[#737487]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light Cloud-Lavender</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex-1 h-10 rounded-[10px] border text-xs font-semibold flex items-center justify-center gap-2 ${
                theme === 'dark'
                  ? 'bg-[#EEEAFE] border-[#6C5CE7] text-[#6C5CE7]'
                  : 'bg-[#F5F6FA] border-[#E8E8F0] text-[#737487]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Obsidian Contrast</span>
            </button>
          </div>
        </div>

        {/* Workspace Settings */}
        <form
          onSubmit={handleUpdateBand}
          className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#6C5CE7]" />
              <span>Workspace Settings</span>
            </h2>
            <StatusBadge status={activeBand?.role || 'MEMBER'} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#737487] mb-1">Band Name</label>
            <input
              value={bandName}
              onChange={(e) => setBandName(e.target.value)}
              className="w-full h-9 bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 text-xs text-[#191927] outline-none focus:border-[#6C5CE7]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#737487] mb-1">Description</label>
            <textarea
              value={bandDesc}
              onChange={(e) => setBandDesc(e.target.value)}
              rows={2}
              className="w-full bg-[#F5F6FA] border border-[#E8E8F0] rounded-[9px] px-3 py-2 text-xs text-[#191927] outline-none focus:border-[#6C5CE7] resize-none"
            />
          </div>
          <PrimaryButton type="submit" size="sm" loading={saving}>
            {saving ? 'Saving...' : 'Save Workspace'}
          </PrimaryButton>
        </form>

        {/* Notifications */}
        <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#6C5CE7]" />
              <span>Notifications ({unreadCount} unread)</span>
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-[#6C5CE7] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-44 overflow-y-auto divide-y divide-[#F5F6FA] text-xs">
            {notifications.slice(0, 10).map((n) => (
              <div key={n.id} className="py-2">
                <p className={n.readAt ? 'text-[#737487]' : 'font-semibold text-[#191927]'}>{n.title}</p>
                {n.body && <p className="text-[11px] text-[#A0A1B2]">{n.body}</p>}
              </div>
            ))}
            {notifications.length === 0 && (
              <p className="py-6 text-center text-[#737487]">No notifications</p>
            )}
          </div>
        </div>
      </div>

      {/* Security Audit Log */}
      <div className="p-5 rounded-[16px] bg-white border border-[#E8E8F0] space-y-3">
        <h2 className="text-sm font-semibold text-[#191927] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#6C5CE7]" />
          <span>Security &amp; Session Audit Log</span>
        </h2>
        <div className="max-h-56 overflow-y-auto divide-y divide-[#F5F6FA] font-mono text-xs tabular-nums">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
              <span>
                <span className="text-[#6C5CE7] font-semibold">{log.action}</span> · {log.resourceType}
                {log.resourceId ? `#${log.resourceId}` : ''}
              </span>
              <span className="text-[#A0A1B2]">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
          {auditLogs.length === 0 && (
            <p className="py-4 text-center text-[#737487] font-sans">No audit events recorded yet</p>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
