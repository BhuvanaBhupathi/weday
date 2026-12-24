'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bell, Search } from 'lucide-react';
import { useWorkspaceStore, WorkspaceTab } from '../../lib/store';

/**
 * Standard padded scrolling workspace container.
 */
export function PageContainer({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex-1 p-5 md:p-7 overflow-y-auto bg-[#F5F6FA] text-[#191927] ${className}`}>
      <div className="max-w-[1440px] mx-auto space-y-6">{children}</div>
    </div>
  );
}

/**
 * Consistent page heading block with optional subtitle and right action strip.
 */
export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 space-y-0.5">
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-[#191927] truncate">
          {title}
        </h1>
        {subtitle && <p className="text-xs md:text-sm text-[#737487] truncate">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export interface SearchCommandItem {
  id: WorkspaceTab;
  label: string;
  category: string;
  icon: React.ReactNode;
}

/**
 * Header global quick-jump command input.
 */
export function SearchCommand({ items }: { items: SearchCommandItem[] }) {
  const { setActiveTab } = useWorkspaceStore();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const matches = query.trim()
    ? items.filter((item) =>
        `${item.label} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : [];

  return (
    <div className="relative flex-1 max-w-md">
      <Search className="w-3.5 h-3.5 text-[#737487] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search anything..."
        aria-label="Global workspace search"
        className="w-full h-9 bg-[#FAFAFC] border border-[#E8E8F0] rounded-full pl-9 pr-14 text-xs text-[#111427] placeholder-[#A0A1B2] outline-none focus:border-[#6435E9] focus:bg-white transition-colors"
      />
      <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-[#E8E8F0] text-[10px] font-mono text-[#737487] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
        Ctrl K
      </kbd>
      {focused && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-10 rounded-2xl bg-white border border-[#E8E8F0] shadow-xl overflow-hidden z-50">
          {matches.slice(0, 8).map((item) => (
            <button
              key={item.id}
              type="button"
              onMouseDown={() => {
                setActiveTab(item.id);
                setQuery('');
              }}
              className="w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-[#191927] hover:bg-[#F4F1FF]"
            >
              <span className="flex items-center gap-2.5">
                <span className="text-[#6C5CE7]">{item.icon}</span>
                <span>{item.label}</span>
              </span>
              <span className="text-[10px] font-mono text-[#A0A1B2]">{item.category}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Header notification bell + popover reading live backend notifications.
 */
export function NotificationPanel({
  notifications,
  unreadCount,
  onMarkAllRead,
}: {
  notifications: any[];
  unreadCount: number;
  onMarkAllRead: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Notifications"
        aria-label="Notifications"
        className="relative h-8 w-8 rounded-full bg-[#F5F6FA] border border-[#E8E8F0] flex items-center justify-center text-[#737487] hover:text-[#191927] transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#6C5CE7] text-[10px] font-mono text-white flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-80 rounded-2xl bg-white border border-[#E8E8F0] shadow-xl overflow-hidden z-50">
          <div className="px-3.5 py-2.5 border-b border-[#E8E8F0] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#191927]">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-[#6C5CE7] hover:underline font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-[#F5F6FA]">
            {notifications.slice(0, 8).map((n) => (
              <div key={n.id} className="px-3.5 py-2.5 text-xs space-y-0.5">
                <p className={n.readAt ? 'text-[#737487]' : 'font-semibold text-[#191927]'}>
                  {n.title}
                </p>
                {n.body && <p className="text-[#737487] text-[11px]">{n.body}</p>}
              </div>
            ))}
            {notifications.length === 0 && (
              <p className="px-3.5 py-6 text-center text-xs text-[#737487]">No notifications yet</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
