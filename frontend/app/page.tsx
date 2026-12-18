'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Layers,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  WedayHexMark,
  PlanIllustration,
  BuildIllustration,
  ReviewIllustration,
  ShipIllustration,
} from '../components/ui/weday-illustrations';

const WORKFLOW_CARDS = [
  {
    badge: '1 · PLAN',
    badgeClass: 'bg-[#E6ECFA] text-[#3556A8]',
    title: 'Plan it.',
    subtitle: 'The agent writes the plan. You approve it.',
    Illustration: PlanIllustration,
  },
  {
    badge: '2 · BUILD',
    badgeClass: 'bg-[#E6ECFA] text-[#3556A8]',
    title: 'Build it.',
    subtitle: 'An agent picks the card and does the work.',
    Illustration: BuildIllustration,
  },
  {
    badge: '3 · REVIEW',
    badgeClass: 'bg-[#E6ECFA] text-[#3556A8]',
    title: 'Review it.',
    subtitle: 'A different session checks the work.',
    Illustration: ReviewIllustration,
  },
  {
    badge: '4 · DONE',
    badgeClass: 'bg-[#DFF5E8] text-[#1D7A4E]',
    title: 'Ship it.',
    subtitle: 'Only reviewed work reaches done.',
    Illustration: ShipIllustration,
  },
];

const PREVIEW_TRACES = [
  {
    req: 'FR-01',
    title: 'OAuth session & encrypted PAT vault',
    node: 'ARCH-02 AuthService',
    commit: 'a84c91f',
    ci: 'Passed · 14/14',
    status: 'verified',
  },
  {
    req: 'FR-04',
    title: 'Selective repository tree & PR sync',
    node: 'ARCH-05 GithubEngine',
    commit: 'f219e0b',
    ci: 'Passed · 19/19',
    status: 'verified',
  },
  {
    req: 'FR-07',
    title: 'Human approval gate for AI backlog tasks',
    node: 'ARCH-08 TaskCoordinator',
    commit: 'c07d44a',
    ci: 'Pending review',
    status: 'review',
  },
];

export default function LandingPage() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [user, setUser] = useState<any | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);

  // Local Dev Login State
  const [isDevLoginOpen, setIsDevLoginOpen] = useState(false);
  const [devUsername, setDevUsername] = useState('weday-admin');
  const [loggingIn, setLoggingIn] = useState(false);

  // GitHub Direct Authorization State
  const [isGithubLoginOpen, setIsGithubLoginOpen] = useState(false);
  const [githubUsername, setGithubUsername] = useState('BhuvanaBhupathi');
  const [githubToken, setGithubToken] = useState('');
  const [githubAuthLoading, setGithubAuthLoading] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);

  // Google Authentication State
  const [isGoogleLoginOpen, setIsGoogleLoginOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('github_login') === 'true') {
        setIsGithubLoginOpen(true);
      } else if (urlParams.get('google_login') === 'true') {
        setIsGoogleLoginOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('weday-theme') as 'dark' | 'light' | null;
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    } else {
      setTheme('light');
      document.documentElement.setAttribute('data-theme', 'light');
    }
    checkAuth();
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('weday-theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  async function checkAuth() {
    try {
      const me = await api.get('/auth/me');
      setUser(me);
    } catch {
      setUser(null);
    }
  }

  async function handleDevLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await api.post('/auth/dev-login', { username: devUsername });
      setUser(res.user);
      setIsDevLoginOpen(false);
      window.location.href = '/workspace';
    } catch (err: any) {
      alert(`Login failed: ${err.message}`);
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleGithubDirectLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!githubUsername.trim()) return;
    setGithubAuthLoading(true);
    setGithubError(null);
    try {
      const res: any = await api.post('/auth/github-direct', {
        username: githubUsername.trim(),
        token: githubToken.trim() || undefined,
      });
      setUser(res.user);
      setIsGithubLoginOpen(false);
      window.location.href = '/workspace';
    } catch (err: any) {
      setGithubError(err.message || 'Failed to authenticate with GitHub');
    } finally {
      setGithubAuthLoading(false);
    }
  }

  async function handleGoogleLocalLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!googleEmail.trim()) return;
    setGoogleAuthLoading(true);
    try {
      const res: any = await api.post('/auth/google-local', {
        email: googleEmail.trim(),
        name: googleName.trim() || undefined,
      });
      setUser(res.user);
      setIsGoogleLoginOpen(false);
      window.location.href = '/workspace';
    } catch (err: any) {
      alert(err.message || 'Google login failed');
    } finally {
      setGoogleAuthLoading(false);
    }
  }

  function handleGoogleOAuthRedirect() {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api';
    window.location.href = `${apiBase}/auth/google`;
  }

  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen w-full font-sans flex flex-col justify-between transition-colors duration-200 ${
        isDark ? 'bg-[#0B0D14] text-[#EEF0F5]' : 'bg-[#F8F7F4] text-[#141418]'
      }`}
    >
      {/* Top Navigation */}
      <header className="relative z-30 w-full max-w-[1320px] mx-auto px-6 md:px-10 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
          <WedayHexMark className="w-6 h-6 shrink-0" />
          <span className="font-mono font-semibold text-sm tracking-[0.14em] uppercase">
            WEDAY.
          </span>
        </Link>

        <nav className="flex items-center gap-5 md:gap-7 text-sm">
          <a
            href="#workflow"
            className={`hidden sm:inline transition-colors duration-150 ${
              isDark
                ? 'text-[#A3A9B8] hover:text-[#EEF0F5]'
                : 'text-[#6E717C] hover:text-[#141418]'
            }`}
          >
            Workflow
          </a>
          <button
            onClick={() => setIsAboutOpen(true)}
            className={`transition-colors duration-150 ${
              isDark
                ? 'text-[#A3A9B8] hover:text-[#EEF0F5]'
                : 'text-[#6E717C] hover:text-[#141418]'
            }`}
          >
            Architecture
          </button>
          <Link
            href="/workspace"
            className={`transition-colors duration-150 ${
              isDark
                ? 'text-[#A3A9B8] hover:text-[#EEF0F5]'
                : 'text-[#6E717C] hover:text-[#141418]'
            }`}
          >
            Workspace
          </Link>

          <button
            onClick={toggleTheme}
            title={isDark ? 'Switch to light paper theme' : 'Switch to dark slate theme'}
            className={`h-9 w-9 rounded-full border flex items-center justify-center transition-colors duration-150 ${
              isDark
                ? 'border-[rgba(238,240,245,0.12)] bg-[#11141C] text-[#A3A9B8] hover:text-white'
                : 'border-[rgba(20,20,24,0.1)] bg-white text-[#6E717C] hover:text-[#141418]'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" strokeWidth={1.5} /> : <Moon className="w-4 h-4" strokeWidth={1.5} />}
          </button>

          {user ? (
            <Link
              href="/workspace"
              className={`h-9 px-4 rounded-full text-[11px] font-mono font-semibold uppercase tracking-[0.06em] flex items-center transition-colors duration-150 ${
                isDark
                  ? 'bg-[#EEF0F5] text-[#0B0D14] hover:bg-white'
                  : 'bg-[#141418] text-white hover:bg-[#27272F]'
              }`}
            >
              {user.username}
            </Link>
          ) : (
            <button
              onClick={() => setIsGithubLoginOpen(true)}
              className={`h-9 px-4 rounded-full text-[11px] font-mono font-semibold uppercase tracking-[0.06em] transition-colors duration-150 ${
                isDark
                  ? 'bg-[#EEF0F5] text-[#0B0D14] hover:bg-white'
                  : 'bg-[#141418] text-white hover:bg-[#27272F]'
              }`}
            >
              Sign in
            </button>
          )}
        </nav>
      </header>

      {/* Main Content */}
      <main className="relative flex-1">
        <div className="w-full max-w-[1320px] mx-auto px-6 md:px-10 pt-8 md:pt-14 pb-20">
          {/* Editorial Hero Block */}
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-medium uppercase tracking-[0.08em] bg-[#E6ECFA] text-[#3556A8]">
              <span>WEday · Collaborative Engineering Studio</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl md:text-[62px] leading-[1.03] tracking-[-0.02em]">
              Plan it. Build it. Review it. Ship it.
            </h1>

            <p
              className={`text-base sm:text-lg leading-relaxed max-w-xl ${
                isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'
              }`}
            >
              The agent writes the plan, connects requirements to GitHub code and CI telemetry, and waits for your approval before anything ships to done.
            </p>

            {/* Charcoal Pill Primary & Secondary Actions */}
            <div className="pt-1 flex flex-wrap items-center gap-3">
              {user ? (
                <Link
                  href="/workspace"
                  className={`h-11 px-6 rounded-full font-mono text-xs font-semibold uppercase tracking-[0.06em] flex items-center gap-2 transition-transform duration-150 hover:scale-[1.01] ${
                    isDark
                      ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                      : 'bg-[#141418] hover:bg-[#27272F] text-white'
                  }`}
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </Link>
              ) : (
                <button
                  onClick={() => setIsGithubLoginOpen(true)}
                  className={`h-11 px-6 rounded-full font-mono text-xs font-semibold uppercase tracking-[0.06em] flex items-center gap-2 transition-transform duration-150 hover:scale-[1.01] ${
                    isDark
                      ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                      : 'bg-[#141418] hover:bg-[#27272F] text-white'
                  }`}
                >
                  <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Create your free account</span>
                </button>
              )}

              <Link
                href="/workspace"
                className={`h-11 px-6 rounded-full font-mono text-xs font-semibold uppercase tracking-[0.06em] flex items-center gap-2 border transition-colors duration-150 ${
                  isDark
                    ? 'bg-[#11141C] hover:bg-[#1A1E28] border-[rgba(238,240,245,0.14)] text-[#EEF0F5]'
                    : 'bg-white hover:bg-[#F2F1EC] border-[rgba(20,20,24,0.12)] text-[#141418]'
                }`}
              >
                <span>Explore Demo Band</span>
              </Link>
            </div>

            {/* Quiet Access Links */}
            <div
              className={`flex flex-wrap items-center gap-4 text-xs ${
                isDark ? 'text-[#7A8296]' : 'text-[#6E717C]'
              }`}
            >
              <span>Direct access:</span>
              <button
                onClick={() => setIsGoogleLoginOpen(true)}
                className={`underline underline-offset-4 transition-colors duration-150 ${
                  isDark ? 'hover:text-[#EEF0F5]' : 'hover:text-[#141418]'
                }`}
              >
                Google account
              </button>
              <button
                onClick={() => setIsDevLoginOpen(true)}
                className={`font-mono underline underline-offset-4 transition-colors duration-150 ${
                  isDark ? 'hover:text-[#EEF0F5]' : 'hover:text-[#141418]'
                }`}
              >
                Local dev session
              </button>
            </div>
          </div>

          {/* 4-Panel Editorial Workflow Story Cards (Inspired by Officium UI) */}
          <section id="workflow" className="mt-12 md:mt-16">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {WORKFLOW_CARDS.map((card) => {
                const CardArt = card.Illustration;
                return (
                  <div
                    key={card.badge}
                    className={`rounded-[28px] border p-6 flex flex-col justify-between min-h-[410px] transition-transform duration-200 hover:-translate-y-0.5 ${
                      isDark
                        ? 'bg-[#11141C] border-[rgba(238,240,245,0.1)]'
                        : 'bg-[#FAF9F5] border-[rgba(20,20,24,0.08)] shadow-[0_8px_28px_rgba(20,20,24,0.04)]'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-[0.06em] ${card.badgeClass}`}
                      >
                        {card.badge}
                      </span>

                      <h2 className="font-display text-[34px] leading-[1.05]">
                        {card.title}
                      </h2>

                      <p
                        className={`text-xs leading-relaxed ${
                          isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'
                        }`}
                      >
                        {card.subtitle}
                      </p>

                      <div className="pt-1">
                        {user ? (
                          <Link
                            href="/workspace"
                            className={`inline-flex items-center h-8 px-4 rounded-full font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                              isDark
                                ? 'bg-[#EEF0F5] text-[#0B0D14] hover:bg-white'
                                : 'bg-[#141418] text-white hover:bg-[#27272F]'
                            }`}
                          >
                            Open Workspace
                          </Link>
                        ) : (
                          <button
                            onClick={() => setIsGithubLoginOpen(true)}
                            className={`inline-flex items-center h-8 px-4 rounded-full font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                              isDark
                                ? 'bg-[#EEF0F5] text-[#0B0D14] hover:bg-white'
                                : 'bg-[#141418] text-white hover:bg-[#27272F]'
                            }`}
                          >
                            Create your free account
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-5 space-y-4">
                      <CardArt />
                      <div className="flex items-center gap-2 pt-1">
                        <WedayHexMark className="w-4 h-4 shrink-0" />
                        <span
                          className={`font-display text-xs tracking-[0.08em] uppercase ${
                            isDark ? 'text-[#A3A9B8]' : 'text-[#141418]'
                          }`}
                        >
                          WEDAY.
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Coded Requirement-to-Commit Ledger */}
          <div className="mt-12 md:mt-16">
            <div
              className={`rounded-[24px] border overflow-hidden ${
                isDark
                  ? 'bg-[#11141C] border-[rgba(238,240,245,0.1)]'
                  : 'bg-white border-[rgba(20,20,24,0.08)] shadow-[0_10px_36px_rgba(20,20,24,0.04)]'
              }`}
            >
              <div
                className={`px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
                  isDark
                    ? 'bg-[#07080D] border-[rgba(238,240,245,0.08)] text-[#A3A9B8]'
                    : 'bg-[#FAF9F5] border-[rgba(20,20,24,0.07)] text-[#6E717C]'
                }`}
              >
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span className="font-semibold text-[#3556A8]">WEday Core</span>
                  <span>/</span>
                  <span>BhuvanaBhupathi/weday</span>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span>14 files inspected</span>
                  <span className={isDark ? 'text-[#4CC38A]' : 'text-[#1D7A4E]'}>
                    CI 94.2% pass
                  </span>
                </div>
              </div>

              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-lg">
                    Requirement-to-commit verification ledger
                  </h2>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isDark ? 'text-[#7A8296]' : 'text-[#6E717C]'
                    }`}
                  >
                    Snapshot telemetry · main branch
                  </span>
                </div>

                <div
                  className={`divide-y ${
                    isDark
                      ? 'divide-[rgba(238,240,245,0.06)]'
                      : 'divide-[rgba(20,20,24,0.06)]'
                  }`}
                >
                  {PREVIEW_TRACES.map((row) => (
                    <div
                      key={row.req}
                      className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center text-xs"
                    >
                      <div className="md:col-span-5 flex items-center gap-3 min-w-0">
                        <span className="px-2 py-0.5 rounded-full font-mono font-semibold bg-[#E6ECFA] text-[#3556A8] shrink-0 tabular-nums">
                          {row.req}
                        </span>
                        <span className="truncate font-medium">{row.title}</span>
                      </div>
                      <div
                        className={`md:col-span-3 font-mono truncate ${
                          isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'
                        }`}
                      >
                        {row.node}
                      </div>
                      <div
                        className={`md:col-span-2 font-mono tabular-nums ${
                          isDark ? 'text-[#7A8296]' : 'text-[#6E717C]'
                        }`}
                      >
                        commit {row.commit}
                      </div>
                      <div className="md:col-span-2 md:text-right font-mono tabular-nums">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full ${
                            row.status === 'verified'
                              ? 'bg-[#DFF5E8] text-[#1D7A4E]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                          }`}
                        >
                          {row.ci}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Lower Section: Three Architectural Principles */}
          <div
            className={`mt-16 pt-10 border-t grid grid-cols-1 md:grid-cols-3 gap-8 ${
              isDark ? 'border-[rgba(238,240,245,0.08)]' : 'border-[rgba(20,20,24,0.08)]'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Layers className="w-4 h-4 text-[#3556A8]" strokeWidth={1.5} />
                <span>Persistent project memory</span>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'
                }`}
              >
                Every requirement anchors directly to architectural nodes, code discussions, and Git commits so rationale survives refactors.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GitBranch className="w-4 h-4 text-[#3556A8]" strokeWidth={1.5} />
                <span>Selective GitHub access</span>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'
                }`}
              >
                Connect individual public or private repositories directly. Tokens are encrypted with AES-256-GCM at rest and never exposed in browser storage.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#1D7A4E]" strokeWidth={1.5} />
                <span>Human-gated shipping</span>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'
                }`}
              >
                AI project analysis, risk assessments, and weekly sprint proposals stay in review queues until an authorized engineer approves them.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        className={`w-full max-w-[1320px] mx-auto px-6 md:px-10 py-6 border-t flex flex-wrap items-center justify-between gap-4 text-xs ${
          isDark
            ? 'border-[rgba(238,240,245,0.08)] text-[#7A8296]'
            : 'border-[rgba(20,20,24,0.08)] text-[#6E717C]'
        }`}
      >
        <span className="tabular-nums font-mono">
          &copy; {new Date().getFullYear()} WEDAY. · Collaborative Software Engineering Workspace
        </span>
        <div className="flex items-center gap-5">
          <button
            onClick={toggleTheme}
            className={`flex items-center gap-1.5 transition-colors duration-150 ${
              isDark ? 'hover:text-[#EEF0F5]' : 'hover:text-[#141418]'
            }`}
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4" strokeWidth={1.5} />
                <span>Paper light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" strokeWidth={1.5} />
                <span>Ink dark</span>
              </>
            )}
          </button>
          <Link
            href="/workspace"
            className={`transition-colors duration-150 ${
              isDark ? 'text-[#A3A9B8] hover:text-[#EEF0F5]' : 'text-[#6E717C] hover:text-[#141418]'
            }`}
          >
            Workspace
          </Link>
        </div>
      </footer>

      {/* Philosophy / About Modal */}
      {isAboutOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl relative space-y-5 max-h-[calc(100vh-2rem)] overflow-y-auto ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-[#FAF9F5] border-[rgba(20,20,24,0.1)] text-[#141418]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <WedayHexMark className="w-5 h-5" />
                <span className="font-display text-xl">WEDAY.</span>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[#E6ECFA] text-[#3556A8]">
                  Plan · Build · Review · Ship
                </span>
              </div>
              <button
                onClick={() => setIsAboutOpen(false)}
                className="p-1.5 rounded-full text-[#6E717C] hover:text-[#141418] transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <p className={`text-sm leading-relaxed ${isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'}`}>
              WEday is a project-centric software engineering workspace linking product specifications, architectural models, source code discussions, and automated testing results across one verified trace.
            </p>

            <div
              className={`p-3.5 rounded-2xl border font-mono text-xs text-center ${
                isDark
                  ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.08)] text-[#EEF0F5]'
                  : 'bg-white border-[rgba(20,20,24,0.08)] text-[#141418]'
              }`}
            >
              Requirement -&gt; Architecture -&gt; Code -&gt; Review -&gt; Ship
            </div>

            <ul className={`space-y-2.5 text-xs ${isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'}`}>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D7A4E] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>Encrypted OAuth credentials stored at rest with strict Band membership enforcement</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1D7A4E] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>Deterministic secret/dependency scans separated cleanly from AI recommendations</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Local Dev Login Modal */}
      {isDevLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm p-6 rounded-3xl border shadow-2xl relative space-y-4 ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-[#FAF9F5] border-[rgba(20,20,24,0.1)] text-[#141418]'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg">Local developer session</h3>
              <button
                onClick={() => setIsDevLoginOpen(false)}
                className="p-1.5 rounded-full text-[#6E717C] hover:text-[#141418]"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <p className={`text-xs ${isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'}`}>
              Creates an authenticated workspace session without external OAuth credentials.
            </p>

            <form onSubmit={handleDevLogin} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs text-[#6E717C] mb-1">Developer username</label>
                <input
                  type="text"
                  value={devUsername}
                  onChange={(e) => setDevUsername(e.target.value)}
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                      : 'bg-white border-[rgba(20,20,24,0.12)] text-[#141418]'
                  }`}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className={`w-full h-10 rounded-full font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors ${
                  isDark
                    ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                    : 'bg-[#141418] hover:bg-[#27272F] text-white'
                }`}
              >
                {loggingIn ? 'Authenticating...' : 'Enter workspace'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* GitHub Direct Authorization Modal */}
      {isGithubLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl relative space-y-4 max-h-[calc(100vh-2rem)] overflow-y-auto ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-[#FAF9F5] border-[rgba(20,20,24,0.1)] text-[#141418]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl">GitHub authorization</h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'}`}>
                  Sign in with your GitHub username and optional personal access token.
                </p>
              </div>
              <button
                onClick={() => setIsGithubLoginOpen(false)}
                className="p-1.5 rounded-full text-[#6E717C] hover:text-[#141418]"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {['BhuvanaBhupathi', 'weday-admin'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGithubUsername(preset)}
                  className={`h-8 px-3.5 rounded-full text-xs font-mono border transition-colors duration-150 ${
                    githubUsername === preset
                      ? 'bg-[#E6ECFA] border-[#3556A8] text-[#3556A8] font-semibold'
                      : isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.1)] text-[#A3A9B8]'
                      : 'bg-white border-[rgba(20,20,24,0.1)] text-[#6E717C]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleGithubDirectLogin} className="space-y-3">
              <div>
                <label className="block text-xs text-[#6E717C] mb-1">GitHub username</label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="BhuvanaBhupathi"
                  required
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                      : 'bg-white border-[rgba(20,20,24,0.12)] text-[#141418]'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs text-[#6E717C]">Personal access token</label>
                  <span className="text-xs font-mono text-[#6E717C]">Optional</span>
                </div>
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="Encrypted with AES-256-GCM at rest"
                  className={`w-full border rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                      : 'bg-white border-[rgba(20,20,24,0.12)] text-[#141418]'
                  }`}
                />
              </div>

              {githubError && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-mono">
                  {githubError}
                </div>
              )}

              <button
                type="submit"
                disabled={githubAuthLoading}
                className={`w-full h-10 rounded-full font-mono text-xs font-semibold uppercase tracking-[0.06em] flex items-center justify-center gap-2 transition-colors ${
                  isDark
                    ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                    : 'bg-[#141418] hover:bg-[#27272F] text-white'
                }`}
              >
                <span>{githubAuthLoading ? 'Authorizing...' : 'Continue to workspace'}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Google Authentication Modal */}
      {isGoogleLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl relative space-y-4 ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-[#FAF9F5] border-[rgba(20,20,24,0.1)] text-[#141418]'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-xl">Google sign in</h3>
                <p className={`text-xs mt-1 ${isDark ? 'text-[#A3A9B8]' : 'text-[#6E717C]'}`}>
                  Authenticate via Google OAuth 2.0 or open a local Google workspace session.
                </p>
              </div>
              <button
                onClick={() => setIsGoogleLoginOpen(false)}
                className="p-1.5 rounded-full text-[#6E717C] hover:text-[#141418]"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleGoogleOAuthRedirect}
              className={`w-full h-10 rounded-full font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors ${
                isDark
                  ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                  : 'bg-[#141418] hover:bg-[#27272F] text-white'
              }`}
            >
              Continue with Google OAuth 2.0
            </button>

            <div className="text-center text-xs text-[#6E717C]">Or local email session</div>

            <form onSubmit={handleGoogleLocalLogin} className="space-y-3">
              <input
                type="email"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="developer@gmail.com"
                required
                className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none ${
                  isDark
                    ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                    : 'bg-white border-[rgba(20,20,24,0.12)] text-[#141418]'
                }`}
              />
              <input
                type="text"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Full name (optional)"
                className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none ${
                  isDark
                    ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                    : 'bg-white border-[rgba(20,20,24,0.12)] text-[#141418]'
                }`}
              />
              <button
                type="submit"
                disabled={googleAuthLoading}
                className="w-full h-10 rounded-full bg-[#3556A8] hover:bg-[#2A458A] text-white font-mono text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
              >
                {googleAuthLoading ? 'Signing in...' : 'Sign in locally'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
