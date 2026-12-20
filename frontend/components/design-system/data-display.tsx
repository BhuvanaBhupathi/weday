'use client';

import React from 'react';
import { GitCommit, Activity, ArrowRight } from 'lucide-react';
import { AvatarGroup, AvatarUser, UserAvatar } from './avatars';
import { PriorityBadge, StatusBadge } from './badges';

/**
 * Smooth SVG circular progress ring.
 */
export function ProgressRing({
  value,
  size = 56,
  strokeWidth = 5,
  color = '#6C5CE7',
  trackColor = '#EEEAFE',
  showLabel = false,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  showLabel?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      {showLabel && (
        <span className="absolute text-sm font-bold tabular-nums text-[#191927]">{pct}%</span>
      )}
    </div>
  );
}

/**
 * Minimal sparkline derived directly from real numeric points (renders flat baseline if empty).
 */
export function Sparkline({
  points,
  color = '#2DBD85',
  className = 'w-16 h-5',
}: {
  points: number[];
  color?: string;
  className?: string;
}) {
  const data = points.length >= 2 ? points : [0, 0];
  const min = Math.min(...data);
  const max = Math.max(...data, min + 1);
  const w = 64;
  const h = 18;
  const d = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * (w - 4) + 2;
      const y = h - 3 - ((val - min) / (max - min)) * (h - 6);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`shrink-0 ${className}`} fill="none">
      <path d={d} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * KPI Metric Card used across Overview, Testing, and Reports.
 */
export function MetricCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  rightSlot,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'info' | 'danger' | 'success';
  rightSlot?: React.ReactNode;
}) {
  const toneWrap =
    tone === 'info'
      ? 'bg-gradient-to-br from-white to-[#F0F7FF] border-[#DBEAFE]'
      : tone === 'danger'
      ? 'bg-gradient-to-br from-white to-[#FFF5F5] border-[#FFE4E6]'
      : 'bg-white border-[#E8E8F0]';

  const hintColor =
    tone === 'danger'
      ? 'text-[#EF6675]'
      : tone === 'success'
      ? 'text-[#2DBD85]'
      : 'text-[#737487]';

  return (
    <div
      className={`p-4 rounded-[14px] border shadow-[0_2px_10px_rgba(25,25,39,0.03)] flex items-center justify-between gap-3 min-w-0 ${toneWrap}`}
    >
      <div className="min-w-0 space-y-2 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          {icon && <span className="shrink-0">{icon}</span>}
          <span className="text-xs font-medium text-[#737487] truncate">{label}</span>
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums text-[#191927] leading-tight">{value}</p>
          {hint && <p className={`text-[11px] font-mono mt-0.5 truncate ${hintColor}`}>{hint}</p>}
        </div>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

/**
 * Reusable Project / Band card for Projects directory.
 */
export function ProjectCard({
  name,
  description,
  status,
  progress,
  repoFullName,
  members,
  updatedAt,
  isActive,
  onOpen,
  onSettings,
}: {
  name: string;
  description?: string | null;
  status: string;
  progress: number;
  repoFullName?: string | null;
  members: AvatarUser[];
  updatedAt?: string;
  isActive?: boolean;
  onOpen: () => void;
  onSettings?: () => void;
}) {
  return (
    <div
      className={`p-5 rounded-[16px] bg-white border transition-colors shadow-[0_2px_12px_rgba(25,25,39,0.03)] flex flex-col justify-between gap-4 ${
        isActive ? 'border-[#6C5CE7] ring-1 ring-[#6C5CE7]/20' : 'border-[#E8E8F0] hover:border-[#8B7CF6]'
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#191927] truncate">{name}</h3>
            <p className="text-xs text-[#737487] line-clamp-2 mt-0.5">
              {description || 'Collaborative software development workspace.'}
            </p>
          </div>
          <StatusBadge status={status} />
        </div>

        {repoFullName && (
          <p className="text-[11px] font-mono px-2.5 py-1 rounded-[8px] bg-[#F4F1FF] text-[#6C5CE7] inline-block truncate max-w-full">
            {repoFullName}
          </p>
        )}
      </div>

      <div className="space-y-3 pt-2 border-t border-[#F5F6FA]">
        <div className="flex items-center justify-between gap-2">
          <AvatarGroup users={members} max={4} size="xs" />
          <div className="flex items-center gap-2 text-xs text-[#737487]">
            <ProgressRing value={progress} size={28} strokeWidth={3} />
            <span className="font-mono tabular-nums font-semibold text-[#191927]">{progress}%</span>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#A0A1B2]">
          <span>{updatedAt ? `Updated ${new Date(updatedAt).toLocaleDateString()}` : 'Active'}</span>
          <div className="flex items-center gap-2">
            {onSettings && (
              <button
                type="button"
                onClick={onSettings}
                className="text-xs font-medium text-[#737487] hover:text-[#191927]"
              >
                Settings
              </button>
            )}
            <button
              type="button"
              onClick={onOpen}
              className="text-xs font-semibold text-[#6C5CE7] hover:text-[#5B4BDF] inline-flex items-center gap-1"
            >
              <span>Open</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Kanban Task Card with drag handle, priority pill, assignee, and requirement link.
 */
export function TaskCard({
  title,
  description,
  priority,
  assignee,
  dueDate,
  requirementId,
  isAiRecommended,
  approvedAt,
  onClick,
  onDragStart,
  footerRight,
}: {
  title: string;
  description?: string | null;
  priority: string;
  assignee?: AvatarUser | null;
  dueDate?: string | null;
  requirementId?: string | null;
  isAiRecommended?: boolean;
  approvedAt?: string | null;
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  footerRight?: React.ReactNode;
}) {
  return (
    <div
      draggable={Boolean(onDragStart)}
      onDragStart={onDragStart}
      onClick={onClick}
      className="p-3.5 rounded-[12px] bg-white border border-[#E8E8F0] shadow-[0_2px_8px_rgba(25,25,39,0.03)] hover:border-[#6C5CE7]/50 transition-colors space-y-2.5 cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-[#191927] leading-snug">{title}</p>
        {isAiRecommended && !approvedAt && (
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#EEEAFE] text-[#6C5CE7] shrink-0">
            AI
          </span>
        )}
      </div>

      {description && (
        <p className="text-[11px] text-[#737487] line-clamp-2 leading-relaxed">{description}</p>
      )}

      {(requirementId || dueDate) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
          {requirementId && (
            <span className="px-2 py-0.5 rounded-[8px] bg-[#F4F1FF] text-[#6C5CE7]">
              {requirementId}
            </span>
          )}
          {dueDate && (
            <span className="px-2 py-0.5 rounded-[8px] bg-[#F5F6FA] text-[#737487]">
              Due {new Date(dueDate).toLocaleDateString()}
            </span>
          )}
        </div>
      )}

      <div
        className="flex items-center justify-between pt-2 border-t border-[#F5F6FA]"
        onClick={(e) => e.stopPropagation()}
      >
        <PriorityBadge priority={priority} />
        <div className="flex items-center gap-1.5">
          {assignee && <UserAvatar user={assignee} size="xs" />}
          {footerRight}
        </div>
      </div>
    </div>
  );
}

/**
 * AI Agent Card showing illustration, description, real execution status, and telemetry sparkline.
 */
export function AgentCard({
  icon,
  name,
  description,
  statusLabel,
  metricLabel,
  lastExecutedAt,
  sparkPoints,
  onClick,
}: {
  icon: React.ReactNode;
  name: string;
  description: string;
  statusLabel: string;
  metricLabel: string;
  lastExecutedAt?: string | null;
  sparkPoints: number[];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left p-4 rounded-[14px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(25,25,39,0.03)] hover:border-[#6C5CE7]/50 transition-colors flex flex-col justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        {icon}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#191927] truncate">{name}</p>
            <StatusBadge status={statusLabel} />
          </div>
          <p className="text-[11px] text-[#737487] line-clamp-1 mt-0.5">{description}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F5F6FA]">
        <div className="min-w-0">
          <p className="text-xs font-semibold font-mono text-[#191927] truncate">{metricLabel}</p>
          <p className="text-[10px] text-[#A0A1B2] truncate">
            {lastExecutedAt ? `Last run ${new Date(lastExecutedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Awaiting trigger'}
          </p>
        </div>
        <Sparkline points={sparkPoints} />
      </div>
    </button>
  );
}

/**
 * Clean container wrapper for charts & analytics cards.
 */
export function ChartCard({
  title,
  subtitle,
  rightSlot,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`p-5 rounded-[16px] bg-white border border-[#E8E8F0] shadow-[0_2px_10px_rgba(25,25,39,0.03)] flex flex-col justify-between ${className}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[#191927] truncate">{title}</h2>
          {subtitle && <p className="text-[11px] text-[#737487] truncate">{subtitle}</p>}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      {children}
    </div>
  );
}

export interface TimelineItem {
  id: string;
  title: string;
  meta: string;
  tone: 'git' | 'warn' | 'ok' | 'task';
}

/**
 * Activity timeline feed for Dashboard & Reports.
 */
export function ActivityTimeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs text-[#737487] py-8">
        No activity recorded yet
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div
          key={item.id}
          className="p-2.5 rounded-[12px] bg-[#F5F6FA] border border-[#E8E8F0] flex items-center gap-3"
        >
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              item.tone === 'git'
                ? 'bg-[#EEEAFE] text-[#6C5CE7]'
                : item.tone === 'warn'
                ? 'bg-[#FEF3C7] text-[#F3A63B]'
                : 'bg-[#ECFDF5] text-[#2DBD85]'
            }`}
          >
            {item.tone === 'git' ? (
              <GitCommit className="w-3.5 h-3.5" />
            ) : (
              <Activity className="w-3.5 h-3.5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#191927] truncate">{item.title}</p>
            <p className="text-[11px] font-mono text-[#737487]">{item.meta || 'Recent'}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
