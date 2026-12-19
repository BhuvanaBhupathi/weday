'use client';

import React from 'react';

interface LogoProps {
  className?: string;
}

/**
 * Rounded violet sparkle badge matching WEday's Light Cloud-Lavender brand mark.
 */
export function WedaySparkLogo({ className = 'w-8 h-8' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="WEday Logo"
    >
      <defs>
        <linearGradient id="wedaySparkGrad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B7EFF" />
          <stop offset="100%" stopColor="#5B4BDF" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="10" fill="url(#wedaySparkGrad)" />
      <path
        d="M18 8.5L20.1 15.9L27.5 18L20.1 20.1L18 27.5L15.9 20.1L8.5 18L15.9 15.9L18 8.5Z"
        fill="#FFFFFF"
      />
      <circle cx="26.5" cy="9.5" r="1.5" fill="#E0E7FF" />
    </svg>
  );
}

/**
 * Playful ink-line hero illustration: developer at laptop, rising rocket, `</>` badge,
 * checkmark pill, and soft cloud-lavender backdrop.
 */
export function HeroDeveloperIllustration({ className = 'w-full max-w-[520px] mx-auto' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 520 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Developer collaborating with WEday AI agents"
    >
      {/* Soft lavender cloud backdrop */}
      <ellipse cx="280" cy="215" rx="200" ry="135" fill="#EEF2FF" />
      <ellipse cx="185" cy="180" rx="95" ry="75" fill="#F5F3FF" />
      <circle cx="395" cy="125" r="46" fill="#E0E7FF" opacity="0.65" />

      {/* Dashed trajectory arc */}
      <path
        d="M118 148C145 96 205 64 268 78"
        stroke="#A5B4FC"
        strokeWidth="2"
        strokeDasharray="5 6"
        strokeLinecap="round"
      />

      {/* Rocket */}
      <g transform="translate(150 42) rotate(32)">
        <path
          d="M22 4C30 14 33 28 31 44H13C11 28 14 14 22 4Z"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M13 31L5 41L13 42Z" fill="#C7D2FE" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M31 31L39 41L31 42Z" fill="#C7D2FE" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="22" cy="23" r="4.5" fill="#6C5CE7" stroke="#1E293B" strokeWidth="2" />
        <path d="M18 45L22 54L26 45" stroke="#6C5CE7" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Floating </> code card */}
      <g transform="translate(66 154)">
        <rect
          x="0"
          y="0"
          width="74"
          height="50"
          rx="14"
          fill="#FFFFFF"
          stroke="#1E293B"
          strokeWidth="2.4"
        />
        <text
          x="37"
          y="32"
          textAnchor="middle"
          fill="#5B4BDF"
          fontSize="18"
          fontWeight="700"
          fontFamily="monospace"
        >
          &lt;/&gt;
        </text>
      </g>

      {/* Floating check badge */}
      <g transform="translate(392 104)">
        <circle cx="24" cy="24" r="22" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
        <path
          d="M15 24.5L21 30.5L33 18.5"
          stroke="#16A34A"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Developer torso & head */}
      <circle cx="308" cy="148" r="42" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" />
      {/* Hair */}
      <path
        d="M266 146C265 112 292 94 322 100C345 104 358 122 352 146C342 132 325 126 306 128C288 130 276 138 266 146Z"
        fill="#1E293B"
      />
      <path
        d="M292 102C298 92 316 90 324 98"
        stroke="#1E293B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Eyes & smile */}
      <circle cx="295" cy="152" r="3" fill="#1E293B" />
      <circle cx="321" cy="152" r="3" fill="#1E293B" />
      <path
        d="M299 166C304 172 312 172 317 166"
        stroke="#1E293B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Shoulders */}
      <path
        d="M242 252C246 210 274 196 308 196C342 196 370 210 374 252"
        fill="#FFFFFF"
        stroke="#1E293B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Laptop */}
      <rect
        x="156"
        y="224"
        width="156"
        height="104"
        rx="14"
        fill="#FFFFFF"
        stroke="#1E293B"
        strokeWidth="2.6"
      />
      <rect
        x="166"
        y="234"
        width="136"
        height="84"
        rx="8"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1.5"
      />
      {/* Spark on laptop lid */}
      <path
        d="M234 258L237.2 268.8L248 272L237.2 275.2L234 286L230.8 275.2L220 272L230.8 268.8L234 258Z"
        fill="#6C5CE7"
      />
      {/* Desk line */}
      <path d="M126 328H394" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />

      {/* Sparkle dots */}
      <path d="M98 108L100 114L106 116L100 118L98 124L96 118L90 116L96 114L98 108Z" fill="#6C5CE7" />
      <path d="M438 228L440 233L445 235L440 237L438 242L436 237L431 235L436 233L438 228Z" fill="#6C5CE7" />
      <circle cx="422" cy="274" r="4" fill="#A5B4FC" />
      <circle cx="118" cy="276" r="4" fill="#C7D2FE" />
    </svg>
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
