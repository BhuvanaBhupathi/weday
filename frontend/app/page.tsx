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
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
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
      document.documentElement.setAttribute('data-theme', 'dark');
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
        displayName: googleName.trim() || undefined,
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
        isDark ? 'bg-[#0B0D14] text-[#EEF0F5]' : 'bg-[#F5F7FA] text-[#111827]'
      }`}
    >
      {/* Top Navigation */}
      <header className="relative z-30 w-full max-w-[1280px] mx-auto px-6 md:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
          <span
            className="w-2.5 h-2.5 rounded-[3px] bg-[#3B82F6] shrink-0"
            aria-hidden="true"
          />
          <span className="font-sans font-semibold text-base tracking-tight">WEday</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm">
          <button
            onClick={() => setIsAboutOpen(true)}
            className={`transition-colors duration-150 ${
              isDark
                ? 'text-[#A3A9B8] hover:text-[#EEF0F5]'
                : 'text-[#4B5565] hover:text-[#111827]'
            }`}
          >
            Architecture
          </button>
          <Link
            href="/workspace"
            className={`transition-colors duration-150 ${
              isDark
                ? 'text-[#A3A9B8] hover:text-[#EEF0F5]'
                : 'text-[#4B5565] hover:text-[#111827]'
            }`}
          >
            Workspace
          </Link>
          {user ? (
            <Link
              href="/workspace"
              className={`h-8 px-3.5 rounded-lg text-xs font-medium flex items-center border transition-colors duration-150 ${
                isDark
                  ? 'bg-[#1A1E28] border-[rgba(238,240,245,0.12)] text-[#EEF0F5] hover:bg-[#232836]'
                  : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827] hover:bg-[#ECEFF4]'
              }`}
            >
              {user.username}
            </Link>
          ) : (
            <button
              onClick={() => setIsGithubLoginOpen(true)}
              className={`text-sm font-medium transition-colors duration-150 ${
                isDark
                  ? 'text-[#EEF0F5] hover:text-[#3B82F6]'
                  : 'text-[#111827] hover:text-[#2563EB]'
              }`}
            >
              Sign in
            </button>
          )}
        </nav>
      </header>

      {/* Hero Section with Drafting Scene & Product Traceability Preview */}
      <main className="relative flex-1 overflow-hidden">
        {/* Scene Backdrop anchored upper-right with calm dark left side */}
        {isDark && (
          <div className="absolute inset-x-0 top-0 h-[760px] pointer-events-none select-none overflow-hidden">
            <img
              src="/hero-scene.jpg"
              alt="Architectural slate desk with brass drafting compass and schematic roll"
              className="w-full h-full object-cover object-right-top opacity-85"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #0B0D14 0%, rgba(11,13,20,0.92) 42%, rgba(11,13,20,0.35) 75%, rgba(11,13,20,0.6) 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(11,13,20,0.5) 0%, transparent 25%, rgba(11,13,20,0.75) 72%, #0B0D14 100%)',
              }}
            />
          </div>
        )}

        <div className="relative z-20 w-full max-w-[1280px] mx-auto px-6 md:px-8 pt-12 md:pt-24 pb-20">
          {/* Calm Left-Aligned Headline Block */}
          <div className="max-w-2xl space-y-6">
            <p
              className={`font-mono text-xs tracking-normal ${
                isDark ? 'text-[#7A8296]' : 'text-[#6B7487]'
              }`}
            >
              WEday · Week End Day collaborative workspace
            </p>

            <h1 className="text-4xl sm:text-5xl md:text-[56px] font-medium tracking-[-0.025em] leading-[1.06]">
              Track every commit back to the specification that justified it
            </h1>

            <p
              className={`text-base sm:text-lg leading-relaxed max-w-xl ${
                isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'
              }`}
            >
              Connect product requirements, system architecture diagrams, source code reviews, CI build telemetry, and GitHub pull requests inside one persistent engineering ledger.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {user ? (
                <Link
                  href="/workspace"
                  className={`h-11 px-5 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-150 ${
                    isDark
                      ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]'
                      : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                  }`}
                >
                  <span>Open workspace</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
              ) : (
                <button
                  onClick={() => setIsGithubLoginOpen(true)}
                  className={`h-11 px-5 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors duration-150 ${
                    isDark
                      ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]'
                      : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                  }`}
                >
                  <GitBranch className="w-4 h-4" strokeWidth={1.5} />
                  <span>Sign in with GitHub</span>
                </button>
              )}

              <Link
                href="/workspace"
                className={`h-11 px-5 rounded-lg font-medium text-sm flex items-center gap-2 border transition-colors duration-150 ${
                  isDark
                    ? 'bg-[#1A1E28] hover:bg-[#232836] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                    : 'bg-white hover:bg-[#ECEFF4] border-[rgba(17,24,39,0.12)] text-[#111827]'
                }`}
              >
                <span>Explore demo band</span>
              </Link>
            </div>

            {/* Quiet Secondary Sign-In Options */}
            <div
              className={`flex flex-wrap items-center gap-4 text-xs ${
                isDark ? 'text-[#7A8296]' : 'text-[#6B7487]'
              }`}
            >
              <span>Other access methods:</span>
              <button
                onClick={() => setIsGoogleLoginOpen(true)}
                className={`underline underline-offset-4 transition-colors duration-150 ${
                  isDark ? 'hover:text-[#EEF0F5]' : 'hover:text-[#111827]'
                }`}
              >
                Google account
              </button>
              <button
                onClick={() => setIsDevLoginOpen(true)}
                className={`font-mono underline underline-offset-4 transition-colors duration-150 ${
                  isDark ? 'hover:text-[#EEF0F5]' : 'hover:text-[#111827]'
                }`}
              >
                Local dev session
              </button>
            </div>
          </div>

          {/* Coded Product Preview Rising Cleanly Below Hero Copy */}
          <div className="mt-14 md:mt-20">
            <div
              className={`rounded-2xl border overflow-hidden ${
                isDark
                  ? 'bg-[#11141C] border-[rgba(238,240,245,0.1)] shadow-[0_24px_64px_rgba(0,0,0,0.55)]'
                  : 'bg-white border-[rgba(17,24,39,0.1)] shadow-[0_16px_48px_rgba(17,24,39,0.08)]'
              }`}
            >
              {/* Window Top Bar */}
              <div
                className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
                  isDark
                    ? 'bg-[#07080D] border-[rgba(238,240,245,0.08)] text-[#A3A9B8]'
                    : 'bg-[#ECEFF4] border-[rgba(17,24,39,0.08)] text-[#4B5565]'
                }`}
              >
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span className="font-medium text-[#3B82F6]">WEday Core</span>
                  <span>/</span>
                  <span>BhuvanaBhupathi/weday</span>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span>14 source files inspected</span>
                  <span className={isDark ? 'text-[#4CC38A]' : 'text-[#16A34A]'}>
                    CI 94.2% pass
                  </span>
                </div>
              </div>

              {/* Calibrated Traceability Preview Table */}
              <div className="p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-sm font-medium">
                    Requirement-to-commit verification ledger
                  </h2>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isDark ? 'text-[#7A8296]' : 'text-[#6B7487]'
                    }`}
                  >
                    Snapshot telemetry · main branch
                  </span>
                </div>

                <div
                  className={`divide-y ${
                    isDark
                      ? 'divide-[rgba(238,240,245,0.06)]'
                      : 'divide-[rgba(17,24,39,0.06)]'
                  }`}
                >
                  {PREVIEW_TRACES.map((row) => (
                    <div
                      key={row.req}
                      className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center text-xs"
                    >
                      <div className="md:col-span-5 flex items-center gap-3 min-w-0">
                        <span className="font-mono font-medium text-[#3B82F6] shrink-0 tabular-nums">
                          {row.req}
                        </span>
                        <span className="truncate font-normal">{row.title}</span>
                      </div>
                      <div
                        className={`md:col-span-3 font-mono truncate ${
                          isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'
                        }`}
                      >
                        {row.node}
                      </div>
                      <div
                        className={`md:col-span-2 font-mono tabular-nums ${
                          isDark ? 'text-[#7A8296]' : 'text-[#6B7487]'
                        }`}
                      >
                        commit {row.commit}
                      </div>
                      <div className="md:col-span-2 md:text-right font-mono tabular-nums">
                        <span
                          className={
                            row.status === 'verified'
                              ? isDark
                                ? 'text-[#4CC38A]'
                                : 'text-[#16A34A]'
                              : isDark
                              ? 'text-[#D99B26]'
                              : 'text-[#CA8A04]'
                          }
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

          {/* Lower Section: Three Architectural Principles (clean grid, no pill bloat) */}
          <div
            className={`mt-20 pt-12 border-t grid grid-cols-1 md:grid-cols-3 gap-8 ${
              isDark ? 'border-[rgba(238,240,245,0.08)]' : 'border-[rgba(17,24,39,0.08)]'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Layers className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                <span>Persistent project memory</span>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'
                }`}
              >
                Every requirement anchors directly to architectural nodes, code discussions, and Git commits so rationale survives refactors.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <GitBranch className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                <span>Selective GitHub access</span>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'
                }`}
              >
                Connect individual public or private repositories directly. Tokens are encrypted with AES-256-GCM at rest and never exposed in browser storage.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <ShieldCheck className="w-4 h-4 text-[#7A8296]" strokeWidth={1.5} />
                <span>Human-gated task coordination</span>
              </div>
              <p
                className={`text-sm leading-relaxed ${
                  isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'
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
        className={`w-full max-w-[1280px] mx-auto px-6 md:px-8 py-6 border-t flex flex-wrap items-center justify-between gap-4 text-xs ${
          isDark
            ? 'border-[rgba(238,240,245,0.08)] text-[#7A8296]'
            : 'border-[rgba(17,24,39,0.08)] text-[#6B7487]'
        }`}
      >
        <span className="tabular-nums">
          &copy; {new Date().getFullYear()} WEday — Collaborative Software Development Workspace
        </span>
        <div className="flex items-center gap-5">
          <button
            onClick={toggleTheme}
            className={`flex items-center gap-1.5 transition-colors duration-150 ${
              isDark ? 'hover:text-[#EEF0F5]' : 'hover:text-[#111827]'
            }`}
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4" strokeWidth={1.5} />
                <span>Light theme</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" strokeWidth={1.5} />
                <span>Dark theme</span>
              </>
            )}
          </button>
          <Link
            href="/workspace"
            className={`transition-colors duration-150 ${
              isDark ? 'text-[#A3A9B8] hover:text-[#EEF0F5]' : 'text-[#4B5565] hover:text-[#111827]'
            }`}
          >
            Workspace
          </Link>
        </div>
      </footer>

      {/* Philosophy / About Modal */}
      {isAboutOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg p-6 rounded-2xl border shadow-2xl relative space-y-5 ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <button
              onClick={() => setIsAboutOpen(false)}
              className="p-1.5 rounded-lg text-[#7A8296] hover:text-[#EEF0F5] transition-colors duration-150"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div className="flex items-center gap-3">
              <span className="font-semibold text-xl tracking-tight">WEday</span>
              <span
                className={`text-xs font-mono px-2 py-0.5 rounded border ${
                  isDark
                    ? 'bg-[#1A1E28] text-[#A3A9B8] border-[rgba(238,240,245,0.1)]'
                    : 'bg-[#ECEFF4] text-[#4B5565] border-[rgba(17,24,39,0.1)]'
                }`}
              >
                Engineering workflow
              </span>
            </div>

            <p className={`text-sm leading-relaxed ${isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'}`}>
              WEday is a project-centric software engineering workspace linking product specifications, architectural models, source code discussions, and automated testing results across one continuous trace.
            </p>

            <div
              className={`p-3 rounded-lg border font-mono text-xs text-center ${
                isDark
                  ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.08)] text-[#EEF0F5]'
                  : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.08)] text-[#111827]'
              }`}
            >
              Requirement -&gt; Architecture -&gt; Code -&gt; Tests -&gt; Commits
            </div>

            <ul className={`space-y-2.5 text-xs ${isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'}`}>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#4CC38A] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>Encrypted OAuth credentials stored at rest with strict repository permissions</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#4CC38A] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>Deterministic code metrics separated cleanly from LLM-assisted summaries</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Local Dev Login Modal */}
      {isDevLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-sm p-6 rounded-2xl border shadow-2xl relative space-y-4 ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <button
              onClick={() => setIsDevLoginOpen(false)}
              className="p-1.5 rounded-lg text-[#7A8296] hover:text-[#EEF0F5]"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <h3 className="text-base font-medium">Local developer session</h3>
            <p className={`text-xs ${isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'}`}>
              Creates an authenticated workspace session without external OAuth credentials.
            </p>

            <form onSubmit={handleDevLogin} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs text-[#A3A9B8] mb-1">Developer username</label>
                <input
                  type="text"
                  value={devUsername}
                  onChange={(e) => setDevUsername(e.target.value)}
                  className={`w-full border rounded-lg px-3 py-2 text-xs font-mono focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5] focus:border-[#3B82F6]'
                      : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.12)] text-[#111827] focus:border-[#2563EB]'
                  }`}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className={`w-full h-10 rounded-lg text-xs font-medium transition-colors duration-150 ${
                  isDark
                    ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                    : 'bg-[#111827] hover:bg-[#1F2937] text-white'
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
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl relative space-y-4 ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <button
              onClick={() => setIsGithubLoginOpen(false)}
              className="p-1.5 rounded-lg text-[#7A8296] hover:text-[#EEF0F5]"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div>
              <h3 className="text-base font-medium">GitHub account authorization</h3>
              <p className={`text-xs mt-1 ${isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'}`}>
                Sign in with your GitHub username and optional personal access token.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {['BhuvanaBhupathi', 'weday-admin'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGithubUsername(preset)}
                  className={`h-8 px-3 rounded-lg text-xs font-mono border transition-colors duration-150 ${
                    githubUsername === preset
                      ? 'bg-[#1A1E28] border-[#3B82F6] text-[#EEF0F5]'
                      : isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.1)] text-[#A3A9B8] hover:text-[#EEF0F5]'
                      : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.1)] text-[#4B5565]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <form onSubmit={handleGithubDirectLogin} className="space-y-3">
              <div>
                <label className="block text-xs text-[#A3A9B8] mb-1">GitHub username</label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="BhuvanaBhupathi"
                  required
                  className={`w-full border rounded-lg px-3 py-2 text-xs font-mono focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5] focus:border-[#3B82F6]'
                      : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.12)] text-[#111827] focus:border-[#2563EB]'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs text-[#A3A9B8]">Personal access token</label>
                  <span className="text-xs font-mono text-[#7A8296]">Optional</span>
                </div>
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="Encrypted with AES-256-GCM at rest"
                  className={`w-full border rounded-lg px-3 py-2 text-xs font-mono focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5] focus:border-[#3B82F6]'
                      : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.12)] text-[#111827] focus:border-[#2563EB]'
                  }`}
                />
              </div>

              {githubError && (
                <div className="p-2.5 rounded-lg bg-[#E5484D]/10 border border-[#E5484D]/30 text-[#E5484D] text-xs font-mono">
                  {githubError}
                </div>
              )}

              <button
                type="submit"
                disabled={githubAuthLoading}
                className={`w-full h-10 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 ${
                  isDark
                    ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                    : 'bg-[#111827] hover:bg-[#1F2937] text-white'
                }`}
              >
                <span>{githubAuthLoading ? 'Authorizing...' : 'Continue to workspace'}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Google Authentication Modal */}
      {isGoogleLoginOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl relative space-y-4 ${
              isDark
                ? 'bg-[#11141C] border-[rgba(238,240,245,0.12)] text-[#EEF0F5]'
                : 'bg-white border-[rgba(17,24,39,0.1)] text-[#111827]'
            }`}
          >
            <button
              onClick={() => setIsGoogleLoginOpen(false)}
              className="p-1.5 rounded-lg text-[#7A8296] hover:text-[#EEF0F5]"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div>
              <h3 className="text-base font-medium">Google sign in</h3>
              <p className={`text-xs mt-1 ${isDark ? 'text-[#A3A9B8]' : 'text-[#4B5565]'}`}>
                Authenticate via Google OAuth 2.0 or open a local Google workspace session.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleOAuthRedirect}
              className={`w-full h-10 rounded-lg text-xs font-medium transition-colors duration-150 ${
                isDark
                  ? 'bg-[#EEF0F5] hover:bg-white text-[#0B0D14]'
                  : 'bg-[#111827] hover:bg-[#1F2937] text-white'
              }`}
            >
              Continue with Google OAuth 2.0
            </button>

            <div className="text-center text-xs text-[#7A8296]">Or local email session</div>

            <form onSubmit={handleGoogleLocalLogin} className="space-y-3">
              <input
                type="email"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="developer@gmail.com"
                required
                className={`w-full border rounded-lg px-3 py-2 text-xs focus:outline-none ${
                  isDark
                    ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5] focus:border-[#3B82F6]'
                    : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.12)] text-[#111827] focus:border-[#2563EB]'
                }`}
              />
              <input
                type="text"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Full name (optional)"
                className={`w-full border rounded-lg px-3 py-2 text-xs focus:outline-none ${
                  isDark
                    ? 'bg-[#0B0D14] border-[rgba(238,240,245,0.12)] text-[#EEF0F5] focus:border-[#3B82F6]'
                    : 'bg-[#F5F7FA] border-[rgba(17,24,39,0.12)] text-[#111827] focus:border-[#2563EB]'
                }`}
              />
              <button
                type="submit"
                disabled={googleAuthLoading}
                className="w-full h-10 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors duration-150"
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
