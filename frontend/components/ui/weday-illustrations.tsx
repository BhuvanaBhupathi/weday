'use client';

import React from 'react';

interface LogoProps {
  className?: string;
}

/**
 * Twin four-point violet spark brand mark matching WEday's app and taskbar icon.
 */
export function WedaySparkLogo({ className = 'w-8 h-8' }: LogoProps) {
  return (
    <img
      src="/weday-mark.png"
      alt="WEday Logo"
      className={`${className} object-contain shrink-0`}
    />
  );
}

/**
 * Handcrafted developer hero illustration featured on the WEday landing card.
 */
export function HeroDeveloperIllustration({ className = 'w-full max-w-[540px] mx-auto' }: LogoProps) {
  return (
    <div className={`${className} flex items-center justify-center`}>
      <img
        src="/hero-developer.jpg"
        alt="Developer collaborating with WEday AI workspace"
        className="w-full h-auto rounded-2xl mix-blend-multiply select-none"
      />
    </div>
  );
}

interface AgentBotIconProps {
  accent?: string;
  className?: string;
}

/**
 * Crisp outlined bot badge icon used across the 8 AI Agent Center cards.
 */
export function AgentBotIcon({ accent = '#6C5CE7', className = 'w-10 h-10 shrink-0' }: AgentBotIconProps) {
  return (
    <div
      className={`${className} rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center`}
    >
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="14" y1="3" x2="14" y2="7" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        <circle cx="14" cy="3" r="1.5" fill={accent} />
        <rect
          x="5"
          y="7"
          width="18"
          height="14"
          rx="5"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="1.8"
        />
        <circle cx="10.5" cy="13.5" r="1.7" fill={accent} />
        <circle cx="17.5" cy="13.5" r="1.7" fill={accent} />
        <path d="M10.5 17.5H17.5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="3" y1="12" x2="5" y2="12" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="23" y1="12" x2="25" y2="12" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}
