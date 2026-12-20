'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { PrimaryButton, SecondaryButton } from './buttons';

/**
 * Clean centered empty state matching Light Cloud-Lavender UI.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`p-8 rounded-2xl bg-white border border-[#E8E8F0] text-center space-y-3 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#F4F1FF] border border-[#EEEAFE] text-[#6C5CE7] flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div className="space-y-1 max-w-md mx-auto">
        <h3 className="text-sm font-semibold text-[#191927]">{title}</h3>
        <p className="text-xs text-[#737487] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}

/**
 * Subtle pulsing skeleton block for loading sections.
 */
export function LoadingSkeleton({
  rows = 3,
  className = '',
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 animate-pulse ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 rounded-xl bg-white border border-[#E8E8F0] p-3 flex items-center gap-3"
        >
          <div className="w-8 h-8 rounded-lg bg-[#EEEAFE]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-[#E8E8F0]" />
            <div className="h-2.5 w-2/3 rounded bg-[#F5F6FA]" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Inline or full-panel error notice with optional retry button.
 */
export function ErrorState({
  message,
  onRetry,
  className = '',
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={`p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#191927] flex flex-wrap items-center justify-between gap-3 text-xs ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="w-4 h-4 text-[#EF6675] shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <SecondaryButton size="sm" onClick={onRetry}>
          Retry
        </SecondaryButton>
      )}
    </div>
  );
}

/**
 * Accessible confirmation dialog for destructive or consequential operations.
 */
export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = true,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-[#191927]/35 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E8E8F0] shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                destructive ? 'bg-[#FEE2E2] text-[#EF6675]' : 'bg-[#EEEAFE] text-[#6C5CE7]'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-[#191927]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1 rounded-lg text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[#737487] leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-2 pt-1">
          <SecondaryButton size="sm" onClick={onCancel} disabled={loading}>
            Cancel
          </SecondaryButton>
          {destructive ? (
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className="h-8 px-3.5 rounded-[9px] bg-[#EF6675] hover:bg-[#dc4e5e] text-white text-xs font-semibold disabled:opacity-50"
            >
              {loading ? 'Processing...' : confirmLabel}
            </button>
          ) : (
            <PrimaryButton size="sm" onClick={onConfirm} loading={loading}>
              {confirmLabel}
            </PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Right-side slide-over detail drawer for task editing, agent output, or node inspection.
 */
export function DetailDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#191927]/25 backdrop-blur-[1px]">
      <div className="flex-1" onClick={onClose} />
      <aside className="w-full max-w-md bg-white border-l border-[#E8E8F0] shadow-2xl h-full flex flex-col">
        <div className="px-5 py-4 border-b border-[#E8E8F0] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#191927] truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[#737487] truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-[8px] text-[#737487] hover:text-[#191927] hover:bg-[#F5F6FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}

/**
 * Accessible outside-click dropdown menu.
 */
export function DropdownMenu({
  trigger,
  children,
  align = 'right',
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className={`absolute top-full mt-2 min-w-[180px] rounded-xl bg-white border border-[#E8E8F0] shadow-xl overflow-hidden z-50 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Lightweight hover tooltip for collapsed rail items & icon controls.
 */
export function Tooltip({
  label,
  children,
  side = 'right',
}: {
  label: string;
  children: React.ReactNode;
  side?: 'right' | 'top' | 'bottom';
}) {
  const pos =
    side === 'right'
      ? 'left-full ml-2 top-1/2 -translate-y-1/2'
      : side === 'top'
      ? 'bottom-full mb-1.5 left-1/2 -translate-x-1/2'
      : 'top-full mt-1.5 left-1/2 -translate-x-1/2';

  return (
    <div className="relative group inline-flex">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute ${pos} z-50 px-2.5 py-1 rounded-[8px] bg-[#191927] text-white text-[11px] font-medium whitespace-nowrap shadow-lg`}
      >
        {label}
      </span>
    </div>
  );
}
