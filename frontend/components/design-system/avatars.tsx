'use client';

import React from 'react';

export interface AvatarUser {
  id?: string;
  displayName?: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  signatureColor?: string | null;
}

/**
 * Single team member avatar with optional status dot and signature tint.
 */
export function UserAvatar({
  user,
  size = 'md',
  showOnline = false,
  className = '',
}: {
  user?: AvatarUser | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showOnline?: boolean;
  className?: string;
}) {
  const sizeClass =
    size === 'xs'
      ? 'w-5 h-5 text-[10px]'
      : size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
      ? 'w-10 h-10 text-sm'
      : 'w-8 h-8 text-xs';

  const label = user?.displayName || user?.username || 'Member';
  const initial = label.slice(0, 1).toUpperCase();

  return (
    <div className={`relative inline-flex shrink-0 ${className}`} title={label}>
      {user?.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt={label}
          className={`${sizeClass} rounded-full object-cover border border-[#E8E8F0] bg-[#F4F1FF]`}
        />
      ) : (
        <span
          className={`${sizeClass} rounded-full bg-[#EEEAFE] text-[#6C5CE7] border border-[#DDD6FE] font-semibold flex items-center justify-center uppercase`}
        >
          {initial}
        </span>
      )}
      {showOnline && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white"
          style={{ backgroundColor: user?.signatureColor || '#2DBD85' }}
        />
      )}
    </div>
  );
}

/**
 * Overlapping horizontal avatar stack with overflow pill.
 */
export function AvatarGroup({
  users,
  max = 4,
  size = 'sm',
}: {
  users: AvatarUser[];
  max?: number;
  size?: 'xs' | 'sm' | 'md';
}) {
  const visible = users.slice(0, max);
  const overflow = Math.max(0, users.length - max);
  if (users.length === 0) return null;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((u, idx) => (
        <UserAvatar
          key={u.id || u.username || idx}
          user={u}
          size={size}
          className="ring-2 ring-white rounded-full"
        />
      ))}
      {overflow > 0 && (
        <span className="w-7 h-7 rounded-full bg-[#F4F1FF] text-[#6C5CE7] border-2 border-white text-[11px] font-semibold flex items-center justify-center">
          +{overflow}
        </span>
      )}
    </div>
  );
}
