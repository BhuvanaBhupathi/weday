'use client';

import React from 'react';

export function WedayHexMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
        fill="#A5B4FC"
        stroke="#141418"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.5" r="1.6" fill="#141418" />
      <path
        d="M9.5 14.8C9.5 13.4 10.6 12.4 12 12.4C13.4 12.4 14.5 13.4 14.5 14.8"
        stroke="#141418"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 1. Plan it. — Checklist pill stack on soft periwinkle-aqua panel + clipboard character
 */
export function PlanIllustration() {
  return (
    <div className="relative h-44 w-full select-none flex items-end">
      <div
        className="w-[78%] h-36 rounded-2xl p-3 flex flex-col justify-center gap-2 border border-[rgba(20,20,24,0.06)]"
        style={{ background: 'linear-gradient(135deg, #B5B8F8 0%, #99F0FF 100%)' }}
      >
        {['FR-01 Auth Spec', 'FR-02 Repo Sync', 'FR-03 QA Gate'].map((item) => (
          <div
            key={item}
            className="h-7 px-3 rounded-full bg-white/95 border border-[rgba(20,20,24,0.08)] flex items-center gap-2.5 shadow-[0_1px_2px_rgba(20,20,24,0.05)]"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none">
              <polygon
                points="8,1.5 14,5.8 11.7,13 4.3,13 2,5.8"
                stroke="#141418"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-[11px] font-mono text-[#141418] truncate">{item}</span>
          </div>
        ))}
      </div>

      <svg
        viewBox="0 0 120 140"
        className="w-28 h-36 -ml-8 relative z-10 shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M36 42C33 25 46 14 62 15C76 16 86 24 85 40C89 35 90 27 83 22C80 12 65 8 53 12C45 7 35 12 37 21C29 22 27 32 34 38Z"
          fill="#141418"
        />
        <circle cx="36" cy="48" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <circle cx="84" cy="48" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <path
          d="M39 40C39 58 47 67 60 67C73 67 81 58 81 40C74 42 68 39 63 33C59 38 48 41 39 40Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="51" cy="49" r="2.2" fill="#141418" />
        <circle cx="69" cy="49" r="2.2" fill="#141418" />
        <path d="M56 57C58.5 59.5 61.5 59.5 64 57" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M33 96C34 78 44 70 60 70C76 70 86 78 87 96V128H33V96Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect x="63" y="82" width="32" height="40" rx="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <rect x="72" y="78" width="14" height="7" rx="2" fill="#141418" />
        <path d="M69 94L72 97L77 91" stroke="#141418" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="81" y1="94" x2="89" y2="94" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <path d="M69 104L72 107L77 101" stroke="#141418" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="81" y1="104" x2="89" y2="104" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <rect x="69" y="112" width="6" height="5" rx="1" stroke="#141418" strokeWidth="1.8" />
        <line x1="81" y1="115" x2="89" y2="115" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <circle cx="57" cy="96" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.2" />
        <line x1="59" y1="95" x2="66" y2="92" stroke="#141418" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/**
 * 2. Build it. — Advancing execution pill on pastel card + coder at laptop
 */
export function BuildIllustration() {
  return (
    <div className="relative h-44 w-full select-none flex items-end">
      <div
        className="w-[70%] h-32 rounded-2xl p-3 flex items-end border border-[rgba(20,20,24,0.06)] relative"
        style={{ background: 'linear-gradient(135deg, #B5B8F8 0%, #99F0FF 100%)' }}
      >
        <div className="w-[106%] h-9 px-4 rounded-full bg-white border border-[rgba(20,20,24,0.1)] flex items-center justify-between shadow-sm translate-x-4">
          <span className="text-[11px] font-mono text-[#6E717C]">branch/feat-oauth</span>
          <span className="text-base font-medium text-[#141418]">-&gt;</span>
        </div>
      </div>

      <svg
        viewBox="0 0 120 140"
        className="w-28 h-36 -ml-4 relative z-10 shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <line x1="25" y1="30" x2="31" y2="36" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <line x1="21" y1="40" x2="29" y2="41" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M39 45C36 28 49 18 65 19C79 20 88 28 87 43C91 38 92 30 85 25C82 15 67 11 55 15C47 10 38 15 40 24C32 25 30 35 37 41Z"
          fill="#141418"
        />
        <path
          d="M42 43C42 60 50 68 62 68C74 68 82 60 82 43C75 45 69 42 64 36C60 41 50 44 42 43Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
        />
        <circle cx="53" cy="52" r="2.2" fill="#141418" />
        <circle cx="71" cy="52" r="2.2" fill="#141418" />
        <path d="M59 59C61 61 64 61 66 59" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M35 94C36 78 46 72 62 72C78 72 88 78 89 94V128H35V94Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
        />
        <path
          d="M27 89H97L91 122H33L27 89Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="34" cy="108" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.2" />
        <circle cx="90" cy="108" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.2" />
      </svg>
    </div>
  );
}

/**
 * 3. Review it. — Dual pastel verification panels + analytical reviewer character
 */
export function ReviewIllustration() {
  return (
    <div className="relative h-44 w-full select-none flex items-end justify-center">
      <div className="w-full h-32 grid grid-cols-2 gap-3 items-end">
        <div
          className="h-30 rounded-2xl border border-[rgba(20,20,24,0.06)]"
          style={{ background: 'linear-gradient(135deg, #B5B8F8 0%, #99F0FF 100%)' }}
        />
        <div
          className="h-30 rounded-2xl border border-[rgba(20,20,24,0.06)]"
          style={{ background: 'linear-gradient(135deg, #99F0FF 0%, #B5B8F8 100%)' }}
        />
      </div>

      <svg
        viewBox="0 0 120 140"
        className="w-32 h-38 absolute bottom-0 z-10"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M36 42C33 24 47 13 62 14C76 15 86 24 85 40C89 35 90 27 83 22C80 11 65 7 53 11C45 6 35 12 37 21C29 22 27 32 34 38Z"
          fill="#141418"
        />
        <circle cx="36" cy="48" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <circle cx="84" cy="48" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <path
          d="M39 40C39 58 47 67 60 67C73 67 81 58 81 40C74 42 68 39 63 33C59 38 48 41 39 40Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
        />
        <line x1="47" y1="45" x2="54" y2="47" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <line x1="73" y1="45" x2="66" y2="47" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <circle cx="51" cy="51" r="2.2" fill="#141418" />
        <circle cx="69" cy="51" r="2.2" fill="#141418" />
        <line x1="56" y1="59" x2="63" y2="59" stroke="#141418" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M30 98C31 79 42 71 60 71C78 71 89 79 90 98V128H30V98Z"
          fill="#141418"
          stroke="#141418"
          strokeWidth="2.5"
        />
        <path d="M51 72L60 89L69 72Z" fill="#FFFFFF" />
        <line x1="42" y1="86" x2="42" y2="124" stroke="#FFFFFF" strokeWidth="2" opacity="0.6" />
        <line x1="78" y1="86" x2="78" y2="124" stroke="#FFFFFF" strokeWidth="2" opacity="0.6" />
        <circle cx="56" cy="70" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.2" />
      </svg>
    </div>
  );
}

/**
 * 4. Ship it. — Verified completed rows + celebrating flag character
 */
export function ShipIllustration() {
  return (
    <div className="relative h-44 w-full select-none flex items-end">
      <div
        className="w-[78%] h-36 rounded-2xl p-3 flex flex-col justify-center gap-2 border border-[rgba(20,20,24,0.06)]"
        style={{ background: 'linear-gradient(135deg, #B5B8F8 0%, #99F0FF 100%)' }}
      >
        {['Tests Verified', 'Risk Cleared', 'PR Merged'].map((item) => (
          <div
            key={item}
            className="h-7 px-3 rounded-full bg-white/95 border border-[rgba(20,20,24,0.08)] flex items-center justify-between shadow-[0_1px_2px_rgba(20,20,24,0.05)]"
          >
            <span className="text-[11px] font-mono text-[#141418] truncate">{item}</span>
            <span className="w-3 h-3 rounded-[3px] bg-[#141418] shrink-0" />
          </div>
        ))}
      </div>

      <svg
        viewBox="0 0 130 140"
        className="w-30 h-36 -ml-8 relative z-10 shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <line x1="75" y1="125" x2="90" y2="55" stroke="#141418" strokeWidth="3" strokeLinecap="round" />
        <g transform="rotate(14 88 58)">
          <rect x="86" y="54" width="32" height="22" rx="2" fill="#FFFFFF" stroke="#141418" strokeWidth="2.4" />
          <rect x="86" y="54" width="8" height="7.5" fill="#141418" />
          <rect x="102" y="54" width="8" height="7.5" fill="#141418" />
          <rect x="94" y="61.5" width="8" height="7.5" fill="#141418" />
          <rect x="110" y="61.5" width="8" height="7.5" fill="#141418" />
          <rect x="86" y="69" width="8" height="7" fill="#141418" />
          <rect x="102" y="69" width="8" height="7" fill="#141418" />
        </g>

        <path
          d="M36 42C33 25 46 14 62 15C76 16 86 24 85 40C89 35 90 27 83 22C80 12 65 8 53 12C45 7 35 12 37 21C29 22 27 32 34 38Z"
          fill="#141418"
        />
        <circle cx="36" cy="48" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <circle cx="84" cy="48" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.5" />
        <path
          d="M39 40C39 58 47 67 60 67C73 67 81 58 81 40C74 42 68 39 63 33C59 38 48 41 39 40Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
        />
        <path d="M47 49C49 46 53 46 55 49" stroke="#141418" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M65 49C67 46 71 46 73 49" stroke="#141418" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M54 55H66C66 61 54 61 54 55Z" fill="#141418" />
        <path
          d="M33 96C34 78 44 70 60 70C76 70 86 78 87 96V128H33V96Z"
          fill="#FFFFFF"
          stroke="#141418"
          strokeWidth="2.5"
        />
        <circle cx="79" cy="100" r="5" fill="#FFFFFF" stroke="#141418" strokeWidth="2.2" />
      </svg>
    </div>
  );
}
