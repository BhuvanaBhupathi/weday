'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  Code2,
  Cpu,
  ExternalLink,
  FileBarChart2,
  FileText,
  FlaskConical,
  FolderKanban,
  GitBranch,
  Home,
  Link2,
  LogOut,
  Menu,
  Moon,
  Network,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  Plus,
  Scale,
  Settings,
  ShieldAlert,
  Sun,
  Users,
} from 'lucide-react';
import { useWorkspaceStore, WorkspaceTab } from '../../lib/store';
import { api } from '../../lib/api';
import { AvatarGroup, UserAvatar } from './avatars';
import { DropdownMenu } from './feedback';
import { NotificationPanel, SearchCommand, SearchCommandItem } from './chrome';

const TAB_LABELS: Record<WorkspaceTab, string> = {
  overview: 'Home',
  projects: 'Projects',
  intelligence: 'AI Hub',
  tasks: 'Task Board',
  architecture: 'Architecture Studio',
  prd: 'Product Requirements',
  stage: 'Stage Whiteboard',
  canvas: 'Flow Canvas',
  code: 'Code Intelligence',
  traceability: 'Traceability Center',
  testing: 'Testing Center',
  risks: 'Risk Management',
  decisions: 'Decisions & Discussions',
  team: 'Crew / Team',
  integrations: 'Integrations',
  client_portal: 'Client Portal',
  reports: 'Reports & Analytics',
  planning: 'Weekly Planning',
  settings: 'Settings',
};

const SEARCH_ITEMS: SearchCommandItem[] = [
  { id: 'overview', label: 'Home Overview', category: 'MAIN', icon: <Home className="w-3.5 h-3.5" /> },
  { id: 'projects', label: 'Projects Directory', category: 'MAIN', icon: <FolderKanban className="w-3.5 h-3.5" /> },
  { id: 'intelligence', label: 'AI Hub', category: 'MAIN', icon: <Cpu className="w-3.5 h-3.5" /> },
  { id: 'tasks', label: 'Task Board', category: 'MAIN', icon: <CheckSquare className="w-3.5 h-3.5" /> },
  { id: 'architecture', label: 'Architecture Studio', category: 'ENGINEERING', icon: <Network className="w-3.5 h-3.5" /> },
  { id: 'prd', label: 'Product Requirements (PRD)', category: 'ENGINEERING', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'stage', label: 'Stage Whiteboard', category: 'ENGINEERING', icon: <Paintbrush className="w-3.5 h-3.5" /> },
  { id: 'canvas', label: 'Flow Canvas', category: 'ENGINEERING', icon: <PenTool className="w-3.5 h-3.5" /> },
  { id: 'code', label: 'Code Intelligence', category: 'ENGINEERING', icon: <Code2 className="w-3.5 h-3.5" /> },
  { id: 'traceability', label: 'Traceability Center', category: 'ENGINEERING', icon: <GitBranch className="w-3.5 h-3.5" /> },
  { id: 'testing', label: 'Testing Center', category: 'ENGINEERING', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  { id: 'risks', label: 'Risk Management', category: 'ENGINEERING', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
  { id: 'decisions', label: 'Decisions & Concerns', category: 'ENGINEERING', icon: <Scale className="w-3.5 h-3.5" /> },
  { id: 'team', label: 'Crew & Team', category: 'COLLABORATION', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'integrations', label: 'Integrations', category: 'COLLABORATION', icon: <Link2 className="w-3.5 h-3.5" /> },
  { id: 'client_portal', label: 'Client Portal', category: 'COLLABORATION', icon: <ExternalLink className="w-3.5 h-3.5" /> },
  { id: 'reports', label: 'Reports & Analytics', category: 'INSIGHTS', icon: <FileBarChart2 className="w-3.5 h-3.5" /> },
  { id: 'planning', label: 'Weekly Planning', category: 'INSIGHTS', icon: <CalendarClock className="w-3.5 h-3.5" /> },
  { id: 'settings', label: 'Settings', category: 'PREFERENCES', icon: <Settings className="w-3.5 h-3.5" /> },
];

/**
 * Compact Cloud-Lavender Top Navigation Header featuring breadcrumbs, global search,
 * team avatars, live notification drawer trigger, theme toggle, and profile menu.
 */
export default function AppHeader() {
  const {
    user,
    activeBand,
    activeTab,
    setActiveTab,
    setMobileNavOpen,
    isRightPanelOpen,
    toggleRightPanel,
    theme,
    setTheme,
  } = useWorkspaceStore();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setNotifications(Array.isArray(res) ? res : []))
      .catch(() => setNotifications([]));
  }, [activeBand?.id]);

  useEffect(() => {
    if (!activeBand?.id) return;
    api
      .get(`/bands/${activeBand.id}/members`)
      .then((res) => setMembers(Array.isArray(res) ? res.map((m: any) => m.user || m) : []))
      .catch(() => setMembers([]));
  }, [activeBand?.id]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  async function handleMarkAllRead() {
    try {
      await api.patch('/notifications/read-all', {});
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    } catch {
      // non-fatal
    }
  }

  async function handleLogout() {
    try {
      await api.post('/auth/logout', {});
    } finally {
      window.location.href = '/';
    }
  }

  return (
    <header className="h-14 border-b border-[#E8E8F0] bg-white px-4 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Mobile Drawer Trigger & Page Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="md:hidden p-2 rounded-[8px] text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-xs">
          {activeBand && (
            <>
              <span className="hidden sm:inline font-medium text-[#737487] truncate max-w-[140px]">
                {activeBand.name}
              </span>
              <span className="hidden sm:inline text-[#A0A1B2]">/</span>
            </>
          )}
          <span className="font-semibold text-[#191927] truncate">{TAB_LABELS[activeTab] || 'Workspace'}</span>
        </div>
      </div>

      {/* Center: Global Search Command */}
      <div className="hidden md:flex flex-1 justify-center px-2">
        <SearchCommand items={SEARCH_ITEMS} />
      </div>

      {/* Right: Team Avatars, AI Hub shortcut, Notifications, Theme Toggle, Profile Menu */}
      <div className="flex items-center gap-2 shrink-0">
        {members.length > 0 && (
          <div className="hidden lg:block mr-1">
            <AvatarGroup users={members} max={3} size="xs" />
          </div>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('intelligence')}
          title="Open Intelligence hub"
          className={`h-8 px-3 rounded-[10px] text-xs font-medium flex items-center gap-1.5 border transition-colors ${
            activeTab === 'intelligence'
              ? 'bg-[#6435E9] text-white border-[#6435E9]'
              : 'bg-[#F4F1FF] text-[#6435E9] border-[#EEEAFE] hover:bg-[#EEEAFE]'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">AI Hub</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className="hidden sm:inline-flex h-8 px-3.5 rounded-[10px] bg-[#6435E9] hover:bg-[#5328D4] text-white text-xs font-semibold items-center gap-1.5 shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New project</span>
        </button>

        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkAllRead={handleMarkAllRead}
        />

        <button
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          aria-label="Toggle theme"
          className="h-8 w-8 rounded-full bg-[#FAFAFC] border border-[#E8E8F0] flex items-center justify-center text-[#737487] hover:text-[#111427]"
        >
          {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
        </button>

        {user && (
          <DropdownMenu
            trigger={
              <button
                type="button"
                className="h-8 pl-1 pr-2.5 rounded-full bg-[#F5F6FA] border border-[#E8E8F0] flex items-center gap-2 text-xs text-[#191927] hover:border-[#6C5CE7]/40"
              >
                <UserAvatar user={user} size="xs" />
                <span className="hidden sm:inline max-w-[90px] truncate font-medium">
                  {user.displayName || user.username}
                </span>
              </button>
            }
          >
            <div className="px-3.5 py-2 border-b border-[#E8E8F0]">
              <p className="text-xs font-semibold text-[#191927] truncate">{user.displayName}</p>
              <p className="text-[11px] font-mono text-[#737487] truncate">@{user.username}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className="w-full text-left px-3.5 py-2 text-xs text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="w-full text-left px-3.5 py-2 text-xs text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full text-left px-3.5 py-2 text-xs text-[#EF6675] hover:bg-[#FEF2F2] flex items-center gap-2 border-t border-[#E8E8F0]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </DropdownMenu>
        )}

        {activeTab !== 'canvas' && (
          <button
            type="button"
            onClick={toggleRightPanel}
            title={isRightPanelOpen ? 'Hide crew drawer' : 'Show crew drawer'}
            className="hidden sm:inline-flex p-2 rounded-[8px] text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
          >
            {isRightPanelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        )}
      </div>
    </header>
  );
}
