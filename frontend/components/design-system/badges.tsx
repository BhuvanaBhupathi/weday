'use client';

import React from 'react';

const PRIORITY_MAP: Record<string, string> = {
  CRITICAL: 'bg-[#FEE2E2] text-[#EF6675] border-[#FECACA]',
  HIGH: 'bg-[#FEE2E2] text-[#EF6675] border-[#FECACA]',
  MEDIUM: 'bg-[#FEF3C7] text-[#F3A63B] border-[#FDE68A]',
  LOW: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
};

/**
 * Consistent pastel priority pill badge across Kanban, tables, and detail drawers.
 */
export function PriorityBadge({ priority }: { priority: string }) {
  const key = String(priority || 'MEDIUM').toUpperCase();
  const styles = PRIORITY_MAP[key] || 'bg-[#F4F1FF] text-[#6C5CE7] border-[#EEEAFE]';
  const label = key.charAt(0) + key.slice(1).toLowerCase();
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-[8px] border text-[11px] font-semibold whitespace-nowrap ${styles}`}
    >
      {label}
    </span>
  );
}

const STATUS_MAP: Record<string, string> = {
  VERIFIED: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  DONE: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  COMPLETED: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  PASSED: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  APPROVED: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  PUBLISHED: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  RESOLVED: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  ONLINE: 'bg-[#ECFDF5] text-[#2DBD85] border-[#A7F3D0]',
  IN_PROGRESS: 'bg-[#EEEAFE] text-[#6C5CE7] border-[#DDD6FE]',
  RUNNING: 'bg-[#EEEAFE] text-[#6C5CE7] border-[#DDD6FE]',
  IN_REVIEW: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
  IMPLEMENTED_UNTESTED: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
  TODO: 'bg-[#EFF6FF] text-[#4C91E8] border-[#BFDBFE]',
  BACKLOG: 'bg-[#F5F6FA] text-[#737487] border-[#E8E8F0]',
  DRAFT: 'bg-[#F5F6FA] text-[#737487] border-[#E8E8F0]',
  FAILED: 'bg-[#FEE2E2] text-[#EF6675] border-[#FECACA]',
  FAILURE: 'bg-[#FEE2E2] text-[#EF6675] border-[#FECACA]',
  BLOCKED: 'bg-[#FEE2E2] text-[#EF6675] border-[#FECACA]',
  OPEN: 'bg-[#FEE2E2] text-[#EF6675] border-[#FECACA]',
};

/**
 * Semantic workflow status pill.
 */
export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const key = String(status || 'DRAFT').toUpperCase();
  const styles = STATUS_MAP[key] || 'bg-[#F5F6FA] text-[#737487] border-[#E8E8F0]';
  const text =
    label ||
    key
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/^\w/, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-[8px] border text-[11px] font-medium whitespace-nowrap ${styles}`}
    >
      {text}
    </span>
  );
}
