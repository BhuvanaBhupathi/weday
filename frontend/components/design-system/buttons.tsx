'use client';

import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs rounded-[9px]',
  md: 'h-9 px-4 text-xs font-semibold rounded-[9px]',
  lg: 'h-11 px-6 text-sm font-semibold rounded-full',
};

/**
 * Brand primary action button styled in WEday violet (#6435E9).
 */
export function PrimaryButton({
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 bg-[#6435E9] hover:bg-[#5328D4] text-white font-semibold transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Soft bordered secondary action button matching WEday Light Cloud-Lavender cards.
 */
export function SecondaryButton({
  size = 'md',
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#F4F1FF] text-[#111427] hover:text-[#6435E9] border border-[#E8E8F0] hover:border-[#6435E9]/30 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Compact square/rounded icon button for toolbars and card controls.
 */
export function IconButton({
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center w-8 h-8 rounded-[8px] bg-white hover:bg-[#F4F1FF] text-[#737487] hover:text-[#6C5CE7] border border-[#E8E8F0] transition-colors disabled:opacity-40 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
